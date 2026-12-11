"use client";

import { useEffect, useRef, useState } from "react";

import { PRISMATIC_SEPARATOR_MM, type HolderMode, type PackResult } from "@/lib/battery-pack/pack";

/** Kamera eğimi (rad). Sabit; yalnızca yaw (yatay dönüş) kullanıcıdan gelir. */
const TILT = 0.55;
const SIN = Math.sin(TILT);
const COS = Math.cos(TILT);
const INITIAL_YAW = -0.62;
/** Bu hücre sayısının üstünde otomatik dönüş kapalı (performans). */
const AUTO_ROTATE_MAX_CELLS = 120;

/** Holder yakasının yüksekliği (mm) — hücrenin her iki ucunda. */
const COLLAR_H = 7;

type Props = {
  result: PackResult;
  holder: HolderMode;
};

type P = { x: number; y: number };

export function Pack3DView({ result, holder }: Props) {
  const [yaw, setYaw] = useState(INITIAL_YAW);
  const interacted = useRef(false);
  const drag = useRef<{ x: number; yaw: number } | null>(null);

  const { cell, chemistry, cellCount } = result;
  const cols = result.gridCols;
  const rows = result.gridRows;
  const pitchX = result.pitchXMm;
  const pitchZ = result.pitchZMm;
  const prismatic = cell.form === "prismatic";

  // Yavaş otomatik dönüş (kullanıcı dokunana kadar, hareket azaltma tercihine saygılı).
  useEffect(() => {
    if (cellCount > AUTO_ROTATE_MAX_CELLS) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (!interacted.current) {
        setYaw((y) => y + (now - last) * 0.00018);
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cellCount]);

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  /** Dünya (x: seri yönü, z: paralel yönü, y: yukarı; mm) → ekran. */
  const project = (x: number, y: number, z: number): P & { depth: number } => {
    const xr = x * cosY - z * sinY;
    const zr = x * sinY + z * cosY;
    return { x: xr, y: zr * SIN - y * COS, depth: zr };
  };

  const W =
    cell.form === "prismatic"
      ? cols * cell.thicknessMm + Math.max(0, cols - 1) * PRISMATIC_SEPARATOR_MM
      : cols * pitchX;
  const L =
    cell.form === "prismatic"
      ? rows * cell.faceMm + Math.max(0, rows - 1) * PRISMATIC_SEPARATOR_MM
      : rows * pitchZ;
  const r = cell.form === "cylindrical" ? cell.diameterMm / 2 : 0;
  const hasHolder = holder === "holder" && cell.form === "cylindrical";
  const slab = hasHolder ? 2.5 : 0;
  const cellH = cell.lengthMm;
  const layerPitch = prismatic ? cellH + PRISMATIC_SEPARATOR_MM : cellH;

  // Hücre merkezleri (katman başına cols × rows; 2 katta üst katman kalan hücreler)
  const layers = result.layers;
  const cells: { x: number; z: number; layer: number }[] = [];
  for (let layer = 0; layer < layers; layer++) {
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        if (layer * cols * rows + j * cols + i >= cellCount) continue;
        cells.push({
          x:
            cell.form === "prismatic"
              ? i * (cell.thicknessMm + PRISMATIC_SEPARATOR_MM) + cell.thicknessMm / 2 - W / 2
              : (i + 0.5) * pitchX - W / 2,
          z:
            cell.form === "prismatic"
              ? j * (cell.faceMm + PRISMATIC_SEPARATOR_MM) + cell.faceMm / 2 - L / 2
              : (j + 0.5) * pitchZ - L / 2,
          layer,
        });
      }
    }
  }
  const sorted = cells
    .map((c) => ({ ...c, d: project(c.x, 0, c.z).depth }))
    .sort((a, b) => a.d - b.d || a.layer - b.layer);

  // Görünüm kutusu
  const corners = [
    [-W / 2, -L / 2],
    [W / 2, -L / 2],
    [W / 2, L / 2],
    [-W / 2, L / 2],
  ];
  const bleedX = prismatic ? 0 : r;
  const bleedY = prismatic ? 0 : r * SIN;
  const stackH = prismatic
    ? layers * cellH + Math.max(0, layers - 1) * PRISMATIC_SEPARATOR_MM
    : layers * cellH + slab;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [cx, cz] of corners) {
    for (const y of [0, stackH]) {
      const p = project(cx, y, cz);
      minX = Math.min(minX, p.x - bleedX);
      maxX = Math.max(maxX, p.x + bleedX);
      minY = Math.min(minY, p.y - bleedY);
      maxY = Math.max(maxY, p.y + bleedY);
    }
  }
  const pad = Math.max(maxX - minX, maxY - minY) * 0.06 + 4;
  const vb = `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`;

  const pts = (arr: P[]) => arr.map((p) => `${p.x},${p.y}`).join(" ");

  /** Kalın plaka: kenar paralelkenarları + üst yüz. */
  const renderSlab = (yTop: number, thickness: number, key: string, holes: boolean) => {
    const top = corners.map(([cx, cz]) => project(cx, yTop, cz));
    const bottom = corners.map(([cx, cz]) => project(cx, yTop - thickness, cz));
    const sides = [0, 1, 2, 3].map((i) => {
      const j = (i + 1) % 4;
      return (
        <polygon
          key={`${key}-s${i}`}
          points={pts([top[i], top[j], bottom[j], bottom[i]])}
          fill="#1d2026"
          stroke="#2a2f3a"
          strokeWidth={0.4}
        />
      );
    });
    let d = `M ${top.map((p) => `${p.x} ${p.y}`).join(" L ")} Z`;
    if (holes) {
      for (const c of cells) {
        const o = project(c.x, yTop, c.z);
        const rr = r * 1.02;
        d += ` M ${o.x - rr} ${o.y} A ${rr} ${rr * SIN} 0 1 0 ${o.x + rr} ${o.y} A ${rr} ${rr * SIN} 0 1 0 ${o.x - rr} ${o.y} Z`;
      }
    }
    return (
      <g key={key}>
        {sides}
        <path d={d} fill="#2a2e36" fillRule="evenodd" stroke="#4a5060" strokeWidth={0.5} />
      </g>
    );
  };

  const gradBody = `body-${chemistry}`;
  const wrapA = chemistry === "lifepo4" ? "#0f5f55" : "#1b3a80";
  const wrapB = chemistry === "lifepo4" ? "#3fc4b2" : "#5b8fe8";

  function onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    interacted.current = true;
    drag.current = { x: e.clientX, yaw };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!drag.current) return;
    setYaw(drag.current.yaw + (e.clientX - drag.current.x) * 0.01);
  }
  function onPointerUp() {
    drag.current = null;
  }
  function onKeyDown(e: React.KeyboardEvent<SVGSVGElement>) {
    if (e.key === "ArrowLeft") {
      interacted.current = true;
      setYaw((y) => y - 0.12);
    } else if (e.key === "ArrowRight") {
      interacted.current = true;
      setYaw((y) => y + 0.12);
    }
  }

  return (
    <div className="relative">
      <svg
        viewBox={vb}
        role="img"
        tabIndex={0}
        aria-label={`${result.label} batarya paketi, ${cols} × ${rows} yerleşim, ${layers} kat, 3 boyutlu görünüm. Sol ve sağ ok tuşlarıyla veya sürükleyerek döndürün.`}
        className="h-64 w-full cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-72"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <defs>
          <linearGradient id={gradBody} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={wrapA} />
            <stop offset="0.35" stopColor={wrapB} />
            <stop offset="0.6" stopColor={wrapA} />
            <stop offset="1" stopColor="#0b1220" />
          </linearGradient>
          <linearGradient id="collar-body" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#23262c" />
            <stop offset="0.4" stopColor="#4a4f59" />
            <stop offset="1" stopColor="#15171b" />
          </linearGradient>
          <radialGradient id="cap-top" cx="0.4" cy="0.4" r="0.8">
            <stop offset="0" stopColor="#fafafa" />
            <stop offset="0.7" stopColor="#d4d4d8" />
            <stop offset="1" stopColor="#8b8f98" />
          </radialGradient>
        </defs>

        {/* Zemin gölgesi */}
        <ellipse
          cx={(minX + maxX) / 2}
          cy={maxY - (maxY - minY) * 0.04}
          rx={(maxX - minX) / 2}
          ry={(maxY - minY) * 0.05}
          fill="#1f3a2a"
          opacity={0.16}
        />

        {hasHolder ? renderSlab(slab, slab, "base", false) : null}

        {sorted.map((c, i) => {
          if (cell.form === "prismatic") {
            const tx = cell.thicknessMm;
            const tz = cell.faceMm;
            const y0 = c.layer * layerPitch;
            const y1 = y0 + cellH;
            const x0 = c.x - tx / 2;
            const x1 = c.x + tx / 2;
            const z0 = c.z - tz / 2;
            const z1 = c.z + tz / 2;
            const top = [
              project(x0, y1, z0),
              project(x1, y1, z0),
              project(x1, y1, z1),
              project(x0, y1, z1),
            ];
            const bottom = [
              project(x0, y0, z0),
              project(x1, y0, z0),
              project(x1, y0, z1),
              project(x0, y0, z1),
            ];
            const sideFill = [wrapA, wrapB, wrapA, "#0b1220"];
            const sides = [0, 1, 2, 3]
              .map((side) => {
                const next = (side + 1) % 4;
                const depth =
                  (top[side].depth +
                    top[next].depth +
                    bottom[side].depth +
                    bottom[next].depth) /
                  4;
                return { side, next, depth };
              })
              .sort((a, b) => a.depth - b.depth);
            return (
              <g key={i}>
                {sides.map(({ side, next }) => (
                  <polygon
                    key={side}
                    points={pts([top[side], top[next], bottom[next], bottom[side]])}
                    fill={sideFill[side]}
                    stroke="#0b1220"
                    strokeWidth={0.4}
                  />
                ))}
                <polygon points={pts(top)} fill={wrapB} stroke="#e2e8f0" strokeWidth={0.45} />
                <polygon
                  points={pts([
                    project(c.x - tx * 0.18, y1, c.z - tz * 0.12),
                    project(c.x + tx * 0.18, y1, c.z - tz * 0.12),
                    project(c.x + tx * 0.18, y1, c.z + tz * 0.12),
                    project(c.x - tx * 0.18, y1, c.z + tz * 0.12),
                  ])}
                  fill="#f8fafc"
                  stroke="#94a3b8"
                  strokeWidth={0.3}
                />
              </g>
            );
          }

          const base = project(c.x, slab + c.layer * cellH, c.z);
          const topY = base.y - cellH * COS;
          const ry = r * SIN;

          /** Hücreye oturan yaka (collar): gövde + halka şeklinde üst yüz. */
          const collar = (yBottom: number, key: string) => {
            const rc = Math.min(pitchX / 2 - 0.15, r + 2.2);
            const rcy = rc * SIN;
            const yb = base.y - (yBottom - slab) * COS;
            const yt = yb - COLLAR_H * COS;
            const ring =
              `M ${base.x - rc} ${yt} A ${rc} ${rcy} 0 1 0 ${base.x + rc} ${yt} A ${rc} ${rcy} 0 1 0 ${base.x - rc} ${yt} Z` +
              ` M ${base.x - r} ${yt} A ${r} ${ry} 0 1 0 ${base.x + r} ${yt} A ${r} ${ry} 0 1 0 ${base.x - r} ${yt} Z`;
            return (
              <g key={key}>
                <path
                  d={`M ${base.x - rc} ${yt} L ${base.x - rc} ${yb} A ${rc} ${rcy} 0 0 0 ${base.x + rc} ${yb} L ${base.x + rc} ${yt} Z`}
                  fill="url(#collar-body)"
                />
                <path
                  d={ring}
                  fill="#30343d"
                  fillRule="evenodd"
                  stroke="#4a5163"
                  strokeWidth={0.35}
                />
              </g>
            );
          };

          return (
            <g key={i}>
              <path
                d={`M ${base.x - r} ${topY} L ${base.x - r} ${base.y} A ${r} ${ry} 0 0 0 ${base.x + r} ${base.y} L ${base.x + r} ${topY} Z`}
                fill={`url(#${gradBody})`}
              />
              {hasHolder ? collar(slab, "c-bottom") : null}
              {hasHolder ? collar(slab + cellH - COLLAR_H, "c-top") : null}
              {/* Uç kapağı: yakanın içinde hafif gömülü */}
              <ellipse
                cx={base.x}
                cy={topY + (hasHolder ? 0.8 * COS : 0)}
                rx={r}
                ry={ry}
                fill="url(#cap-top)"
                stroke="#475569"
                strokeWidth={0.3}
              />
              <ellipse
                cx={base.x}
                cy={topY + (hasHolder ? 0.8 * COS : 0)}
                rx={r * 0.45}
                ry={ry * 0.45}
                fill="#e2e8f0"
                stroke="#94a3b8"
                strokeWidth={0.25}
              />
            </g>
          );
        })}
      </svg>
      <p className="pointer-events-none absolute bottom-1 right-2 text-[0.65rem] uppercase tracking-wider text-muted-foreground">
        Sürükleyerek döndürün
      </p>
    </div>
  );
}
