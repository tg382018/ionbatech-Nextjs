"use client";

import { Maximize2, Pause, Play, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { PackModal, PackModalLayout } from "@/components/battery-pack/pack-modal";

import {
  POLARITY_COLOR,
  cellGroup,
  groupColor,
  groupTopPolarity,
} from "@/lib/battery-pack/layout";
import { PRISMATIC_SEPARATOR_MM, type HolderMode, type PackResult } from "@/lib/battery-pack/pack";

/** Montaj animasyonu: toplam süre (ms) ve aşama aralıkları (0–1 ilerleme). */
const ASM_MS = 9000;
const ASM = {
  slab: [0, 0.12],
  cells: [0.12, 0.62],
  links: [0.62, 0.82],
  bms: [0.82, 0.92],
  badges: [0.92, 0.98],
} as const;
const stage = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

const INITIAL_YAW = -0.62;
const INITIAL_TILT = 0.55;
const MIN_TILT = 0.05;
const MAX_TILT = Math.PI / 2;

type ViewMode = "material" | "groups" | "polarity";
const MODES: { key: ViewMode; label: string }[] = [
  { key: "material", label: "Malzeme" },
  { key: "groups", label: "Seri gruplar" },
  { key: "polarity", label: "Kutup yönü" },
];

const CAMERAS: { label: string; yaw: number; tilt: number }[] = [
  { label: "Perspektif", yaw: INITIAL_YAW, tilt: INITIAL_TILT },
  { label: "Üst", yaw: 0, tilt: MAX_TILT },
  { label: "Ön", yaw: 0, tilt: MIN_TILT },
  { label: "Yan", yaw: Math.PI / 2, tilt: MIN_TILT },
];
/** Bu hücre sayısının üstünde otomatik dönüş kapalı (performans). */
const AUTO_ROTATE_MAX_CELLS = 120;

/** Holder yakasının yüksekliği (mm) — hücrenin her iki ucunda. */
const COLLAR_H = 7;

type Props = {
  result: PackResult;
  holder: HolderMode;
  /** Modal açıkken yanda gösterilecek filtreler. */
  controls?: React.ReactNode;
};

/** Sahne + kontroller + açıklama; modalda `large` ile büyük çizilir. */
type SceneProps = Props & { large?: boolean; onExpand?: () => void };

export function Pack3DView({ controls, ...props }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PackScene {...props} onExpand={() => setOpen(true)} />
      <PackModal
        open={open}
        onClose={() => setOpen(false)}
        title={`${props.result.label} · 3D görünüm`}
      >
        <PackModalLayout controls={controls} result={props.result}>
          <PackScene {...props} large />
        </PackModalLayout>
      </PackModal>
    </>
  );
}

type P = { x: number; y: number };

function PackScene({ result, holder, large, onExpand }: SceneProps) {
  const [yaw, setYaw] = useState(INITIAL_YAW);
  const [tilt, setTilt] = useState(INITIAL_TILT);
  const [mode, setMode] = useState<ViewMode>("groups");
  const [selected, setSelected] = useState<number | null>(null);
  const [showLinks, setShowLinks] = useState(true);
  const [animate, setAnimate] = useState(true);
  /** Montaj ilerlemesi (0–1); null = montaj modu kapalı, paket tam görünür. */
  const [asm, setAsm] = useState<number | null>(null);
  const [asmPlaying, setAsmPlaying] = useState(false);
  const asmRef = useRef(0);
  const cameraRaf = useRef(0);
  const interacted = useRef(false);
  const drag = useRef<{ x: number; y: number; yaw: number; tilt: number; moved: boolean } | null>(
    null
  );
  useEffect(() => () => cancelAnimationFrame(cameraRaf.current), []);

  // Montaj oynatıcı
  useEffect(() => {
    if (!asmPlaying) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const next = Math.min(1, asmRef.current + (now - last) / ASM_MS);
      last = now;
      asmRef.current = next;
      setAsm(next);
      if (next >= 1) {
        setAsmPlaying(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [asmPlaying]);
  const SIN = Math.sin(tilt);
  const COS = Math.cos(tilt);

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

  // Montaj: aşama ilerlemeleri (montaj kapalıyken P = 1 → her şey yerinde)
  const P = asm ?? 1;
  const liftH = cellH * 1.1;
  const cellStart = (index: number) =>
    ASM.cells[0] + (index / Math.max(1, cellCount - 1)) * (ASM.cells[1] - ASM.cells[0] - 0.12);
  const cellT = (index: number) => stage(P, cellStart(index), cellStart(index) + 0.12);
  const eSlab = easeOut(stage(P, ASM.slab[0], ASM.slab[1]));
  const eBms = easeOut(stage(P, ASM.bms[0], ASM.bms[1]));
  const fadeBadges = stage(P, ASM.badges[0], ASM.badges[1]);

  // Hücre merkezleri (katman başına cols × rows; 2 katta üst katman kalan hücreler)
  const layers = result.layers;
  const cells: { x: number; z: number; layer: number; group: number; index: number }[] = [];
  for (let layer = 0; layer < layers; layer++) {
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const index = layer * cols * rows + j * cols + i;
        if (index >= cellCount) continue;
        cells.push({
          index,
          group: cellGroup(index, result.parallel),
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
  // Montajda hücreler yukarıdan iner, BMS önden gelir: görünüm kutusu sabit kalsın diye genişlet.
  const extZ = asm !== null ? 40 : 0;
  const extY = asm !== null ? liftH : 0;
  const boundCorners = [...corners, [-W / 2, L / 2 + extZ], [W / 2, L / 2 + extZ]];
  const bleedX = prismatic ? 0 : r;
  const bleedY = prismatic ? 0 : r * SIN;
  const stackH = prismatic
    ? layers * cellH + Math.max(0, layers - 1) * PRISMATIC_SEPARATOR_MM
    : layers * cellH + slab;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [cx, cz] of boundCorners) {
    for (const y of [0, stackH + extY]) {
      const p = project(cx, y, cz);
      minX = Math.min(minX, p.x - bleedX);
      maxX = Math.max(maxX, p.x + bleedX);
      minY = Math.min(minY, p.y - bleedY);
      maxY = Math.max(maxY, p.y + bleedY);
    }
  }
  const pad = Math.max(maxX - minX, maxY - minY) * 0.06 + 4;
  // B+ / B− rozetleri için üstte ek boşluk
  const linkPad = showLinks ? Math.max(16, r * 1.8) : 0;
  const vb = `${minX - pad} ${minY - pad - linkPad} ${maxX - minX + pad * 2} ${
    maxY - minY + pad * 2 + linkPad
  }`;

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

  /**
   * Seri bağlantı şeritleri. g. grubun − ucu (çift g: alt, tek g: üst) g+1. grubun + ucuna bağlanır:
   * çift g → alt yüz, tek g → üst yüz. Akım yönü (deşarj): son grup (B−) → ilk grup (B+).
   * Çok katlı pakette şerit, grupların merkezinden paketin üst/alt yüzüne çizilir (yaklaşık).
   */
  const renderLinks = () => {
    const groups = new Map<number, { x: number; z: number; n: number }>();
    for (const c of cells) {
      const g = groups.get(c.group) ?? { x: 0, z: 0, n: 0 };
      g.x += c.x;
      g.z += c.z;
      g.n += 1;
      groups.set(c.group, g);
    }
    const center = (g: number) => {
      const v = groups.get(g);
      return v ? { x: v.x / v.n, z: v.z / v.n } : null;
    };
    const yTop = stackH + 0.5;
    const yBottom = prismatic ? -0.5 : slab - 0.5;
    const w = prismatic ? cell.thicknessMm * 0.3 : Math.max(r * 0.5, 2);
    const period = w * 3.2;
    const nodes: React.ReactNode[] = [];

    for (let g = 0; g < result.series - 1; g++) {
      const a = center(g + 1);
      const b = center(g);
      if (!a || !b) continue;
      const onTop = g % 2 === 1;
      const y = onTop ? yTop : yBottom;
      const p1 = project(a.x, y, a.z);
      const p2 = project(b.x, y, b.z);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const len = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
      const ux = (p2.x - p1.x) / len;
      const uy = (p2.y - p1.y) / len;
      const sz = w * 1.5;
      const d = `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
      const faded = selected !== null && selected !== g && selected !== g + 1;
      const ls = ASM.links[0] + (g / Math.max(1, result.series)) * (ASM.links[1] - ASM.links[0] - 0.08);
      const tl = stage(P, ls, ls + 0.08);
      if (tl <= 0) continue;
      nodes.push(
        <g
          key={`link-${g}`}
          opacity={(faded ? 0.15 : onTop ? 1 : 0.65) * tl}
          pointerEvents="none"
        >
          <path d={d} stroke="#0b1220" strokeWidth={w + 1} strokeLinecap="round" fill="none" />
          <path
            d={d}
            stroke={onTop ? "#e2e8f0" : "#94a3b8"}
            strokeWidth={w}
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={d}
            className="pack-flow"
            stroke="#f59e0b"
            strokeWidth={w * 0.55}
            strokeLinecap="butt"
            strokeDasharray={`${period * 0.35} ${period * 0.65}`}
            fill="none"
            style={
              {
                "--period": period,
                animationPlayState: animate ? "running" : "paused",
              } as React.CSSProperties
            }
          />
          <polygon
            points={`${mx + ux * sz},${my + uy * sz} ${mx - ux * sz * 0.6 - uy * sz * 0.8},${
              my - uy * sz * 0.6 + ux * sz * 0.8
            } ${mx - ux * sz * 0.6 + uy * sz * 0.8},${my - uy * sz * 0.6 - ux * sz * 0.8}`}
            fill="#f59e0b"
            stroke="#0b1220"
            strokeWidth={0.4}
          />
        </g>
      );
    }

    /** Paket çıkış rozeti: B+ ilk grubun üst yüzü, B− son grubun serbest ucu. */
    const badge = (g: number, onTop: boolean, text: string, fill: string) => {
      const c = center(g);
      if (!c || fadeBadges <= 0) return null;
      const base = project(c.x, onTop ? yTop : yBottom, c.z);
      const lift = Math.max(r * 1.5, 12);
      const by = onTop ? base.y - lift : base.y + lift;
      const br = Math.max(r * 0.95, 6);
      return (
        <g key={`badge-${text}`} pointerEvents="none" opacity={fadeBadges}>
          <line x1={base.x} y1={base.y} x2={base.x} y2={by} stroke={fill} strokeWidth={1.2} />
          <circle cx={base.x} cy={by} r={br} fill={fill} stroke="#fff" strokeWidth={0.8} />
          <text
            x={base.x}
            y={by}
            fontSize={br * 0.95}
            fontWeight={800}
            fill="#fff"
            textAnchor="middle"
            dominantBaseline="central"
          >
            {text}
          </text>
        </g>
      );
    };
    const last = result.series - 1;
    nodes.push(
      badge(0, true, "B+", POLARITY_COLOR["+"]),
      badge(last, last % 2 === 1, "B−", POLARITY_COLOR["-"])
    );
    return <g>{nodes}</g>;
  };

  /**
   * BMS kartı (montajda): paketin ön yüzüne dik duran yeşil kart, çipli. Yüzler derinliğe göre
   * sıralanır. `after` = kamera tarafındaysa hücrelerden sonra çizilir.
   */
  const bms = (() => {
    if (asm === null || eBms <= 0) return null;
    const x0 = -W * 0.4;
    const x1 = W * 0.4;
    const y0 = stackH * 0.16;
    const y1 = stackH * 0.74;
    const zIn = L / 2 + 2 + (1 - eBms) * 30;
    const zOut = zIn + 3;
    const quad = (pts4: [number, number, number][]) => pts4.map(([x, y, z]) => project(x, y, z));
    const faces = [
      { k: "out", q: quad([[x0, y0, zOut], [x1, y0, zOut], [x1, y1, zOut], [x0, y1, zOut]]), fill: "#166534" },
      { k: "in", q: quad([[x0, y0, zIn], [x1, y0, zIn], [x1, y1, zIn], [x0, y1, zIn]]), fill: "#14532d" },
      { k: "top", q: quad([[x0, y1, zIn], [x1, y1, zIn], [x1, y1, zOut], [x0, y1, zOut]]), fill: "#0f3d22" },
      { k: "bot", q: quad([[x0, y0, zIn], [x1, y0, zIn], [x1, y0, zOut], [x0, y0, zOut]]), fill: "#0f3d22" },
      { k: "l", q: quad([[x0, y0, zIn], [x0, y0, zOut], [x0, y1, zOut], [x0, y1, zIn]]), fill: "#0f3d22" },
      { k: "r", q: quad([[x1, y0, zIn], [x1, y0, zOut], [x1, y1, zOut], [x1, y1, zIn]]), fill: "#0f3d22" },
    ]
      .map((f) => ({ ...f, d: f.q.reduce((a, p) => a + p.depth, 0) / 4 }))
      .sort((a, b) => a.d - b.d);
    const cw = (x1 - x0) / 7;
    const chip = (i: number, row: number) => {
      const cx0 = x0 + cw * (0.6 + i * 1.9);
      const cy0 = y0 + (y1 - y0) * (0.2 + row * 0.38);
      const ch = (y1 - y0) * 0.22;
      return (
        <polygon
          key={`chip-${i}-${row}`}
          points={pts(
            quad([
              [cx0, cy0, zOut + 0.2],
              [cx0 + cw * 1.3, cy0, zOut + 0.2],
              [cx0 + cw * 1.3, cy0 + ch, zOut + 0.2],
              [cx0, cy0 + ch, zOut + 0.2],
            ])
          )}
          fill="#111827"
          stroke="#4ade80"
          strokeWidth={0.3}
        />
      );
    };
    const node = (
      <g key="bms" opacity={eBms} pointerEvents="none">
        {faces.map((f) => (
          <g key={f.k}>
            <polygon points={pts(f.q)} fill={f.fill} stroke="#4ade80" strokeWidth={0.4} />
            {f.k === "out" ? [0, 1].flatMap((row) => [0, 1, 2].map((i) => chip(i, row))) : null}
          </g>
        ))}
      </g>
    );
    const depth = project(0, (y0 + y1) / 2, zOut).depth;
    return { node, after: depth > 0 };
  })();

  /** Hücre belirme gecikmesi: sırayla "yağar" (en fazla ~0,7 sn). */
  const popDelay = (index: number): React.CSSProperties => ({
    animationDelay: `${Math.min(index, 70) * 10}ms`,
  });

  const dim = (group: number) => (selected === null || selected === group ? 1 : 0.18);

  /** Hücre üstü etiket: seri grupta grup no, kutup modunda + / −. */
  const label = (x: number, y: number, size: number, group: number) => {
    const text = mode === "polarity" ? (groupTopPolarity(group) === "+" ? "+" : "−") : String(group + 1);
    return (
      <text
        x={x}
        y={y}
        fontSize={size * (mode === "polarity" ? 1.3 : 0.95)}
        fontWeight={700}
        textAnchor="middle"
        dominantBaseline="central"
        fill="#fff"
        stroke="#0b1220"
        strokeWidth={size * 0.12}
        paintOrder="stroke"
        pointerEvents="none"
      >
        {text}
      </text>
    );
  };

  const placed = Math.round(
    Array.from({ length: cellCount }, (_, i) => cellT(i)).filter((t) => t >= 1).length
  );
  const assemblyCaption =
    P < ASM.slab[1]
      ? `1/4 · ${hasHolder ? "Tutucu tabanı yerleştiriliyor" : "Yerleşim hazırlanıyor"}`
      : P < ASM.cells[1]
        ? `2/4 · Hücreler yerleşiyor (${placed}/${cellCount})`
        : P < ASM.links[1]
          ? `3/4 · Nikel şeritlerle seri bağlantı (${result.series} grup)`
          : P < 1
            ? "4/4 · BMS ve çıkış kabloları"
            : `Tamamlandı · ${result.label}, ${cellCount} hücre`;

  const gradBody = `body-${chemistry}`;
  const wrapA = chemistry === "lifepo4" ? "#0f5f55" : "#1b3a80";
  const wrapB = chemistry === "lifepo4" ? "#3fc4b2" : "#5b8fe8";

  function onPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    interacted.current = true;
    cancelAnimationFrame(cameraRaf.current);
    drag.current = { x: e.clientX, y: e.clientY, yaw, tilt, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    setYaw(d.yaw + dx * 0.01);
    setTilt(Math.min(MAX_TILT, Math.max(MIN_TILT, d.tilt + dy * 0.008)));
  }
  function onPointerUp(e: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    drag.current = null;
    // Sürükleme olmadıysa tıklama: hücrenin grubunu vurgula (yakalama olduğu için hedef elle bulunur).
    if (d && !d.moved && e.type === "pointerup") {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-group]");
      const g = el ? Number(el.getAttribute("data-group")) : null;
      setSelected((cur) => (g === null || cur === g ? null : g));
    }
  }
  /** Kamerayı yumuşak geçişle hedefe taşır (yaw için en kısa yol). */
  function applyCamera(c: { yaw: number; tilt: number }) {
    interacted.current = true;
    cancelAnimationFrame(cameraRaf.current);
    const fromYaw = yaw;
    const fromTilt = tilt;
    const TAU = Math.PI * 2;
    const dYaw = ((((c.yaw - fromYaw) % TAU) + TAU + Math.PI) % TAU) - Math.PI;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setYaw(fromYaw + dYaw);
      setTilt(c.tilt);
      return;
    }
    let start: number | null = null;
    const DURATION = 550;
    const step = (now: number) => {
      start ??= now;
      const t = Math.min(1, (now - start) / DURATION);
      const e = 1 - Math.pow(1 - t, 3); // easeOutCubic
      setYaw(fromYaw + dYaw * e);
      setTilt(fromTilt + (c.tilt - fromTilt) * e);
      if (t < 1) cameraRaf.current = requestAnimationFrame(step);
    };
    cameraRaf.current = requestAnimationFrame(step);
  }
  function startAssembly() {
    asmRef.current = 0;
    setAsm(0);
    setAsmPlaying(true);
    applyCamera({ yaw, tilt: INITIAL_TILT });
  }
  function toggleAssembly() {
    if (asmPlaying) {
      setAsmPlaying(false);
      return;
    }
    if (asmRef.current >= 1) {
      asmRef.current = 0;
      setAsm(0);
    }
    setAsmPlaying(true);
  }
  function stopAssembly() {
    setAsmPlaying(false);
    setAsm(null);
  }
  function scrubAssembly(v: number) {
    setAsmPlaying(false);
    asmRef.current = v;
    setAsm(v);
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
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 pt-3">
        <div role="group" aria-label="Görünüm modu" className="flex gap-1">
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMode(m.key)}
              aria-pressed={mode === m.key}
              className={`rounded-md px-2 py-1 text-xs ring-1 ring-border ${
                mode === m.key ? "bg-primary text-primary-foreground" : "bg-background"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Kamera" className="flex gap-1">
          {CAMERAS.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={() => applyCamera(c)}
              className="rounded-md bg-background px-2 py-1 text-xs ring-1 ring-border"
            >
              {c.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Bağlantılar" className="flex gap-1">
          <button
            type="button"
            onClick={() => setShowLinks((v) => !v)}
            aria-pressed={showLinks}
            className={`rounded-md px-2 py-1 text-xs ring-1 ring-border ${
              showLinks ? "bg-primary text-primary-foreground" : "bg-background"
            }`}
          >
            Bağlantılar
          </button>
          <button
            type="button"
            onClick={() => setAnimate((v) => !v)}
            aria-pressed={animate}
            disabled={!showLinks}
            className={`rounded-md px-2 py-1 text-xs ring-1 ring-border disabled:opacity-40 ${
              animate ? "bg-primary text-primary-foreground" : "bg-background"
            }`}
          >
            Akım animasyonu
          </button>
        </div>
        <div role="group" aria-label="Montaj" className="flex gap-1">
          {asm === null ? (
            <button
              type="button"
              onClick={startAssembly}
              className="inline-flex items-center gap-1.5 rounded-md bg-background px-2 py-1 text-xs ring-1 ring-border"
            >
              <Play className="size-3.5" aria-hidden />
              Montaj
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleAssembly}
                className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2 py-1 text-xs text-primary-foreground ring-1 ring-border"
              >
                {asmPlaying ? (
                  <Pause className="size-3.5" aria-hidden />
                ) : P >= 1 ? (
                  <RotateCcw className="size-3.5" aria-hidden />
                ) : (
                  <Play className="size-3.5" aria-hidden />
                )}
                {asmPlaying ? "Duraklat" : P >= 1 ? "Tekrar" : "Oynat"}
              </button>
              <button
                type="button"
                onClick={stopAssembly}
                aria-label="Montajı kapat"
                className="rounded-md bg-background px-1.5 py-1 ring-1 ring-border"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </>
          )}
        </div>
        {onExpand ? (
          <button
            type="button"
            onClick={onExpand}
            aria-label="3D görünümü büyüt"
            className="ml-auto inline-flex items-center gap-1.5 rounded-md bg-background px-2 py-1 text-xs ring-1 ring-border"
          >
            <Maximize2 className="size-3.5" aria-hidden />
            Büyüt
          </button>
        ) : null}
      </div>
      <svg
        viewBox={vb}
        role="img"
        tabIndex={0}
        aria-label={`${result.label} batarya paketi, ${cols} × ${rows} yerleşim, ${layers} kat, 3 boyutlu görünüm. Sol ve sağ ok tuşlarıyla veya sürükleyerek döndürün.`}
        className={`w-full cursor-grab touch-pan-y select-none active:cursor-grabbing ${
          large ? "h-[62vh]" : "h-64 sm:h-72"
        }`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <style>{`
          @keyframes pack-pop {
            from { opacity: 0; transform: translateY(-16px) scale(0.82); }
            to { opacity: 1; transform: none; }
          }
          .pack-cell {
            animation: pack-pop 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
            transform-box: fill-box;
            transform-origin: center;
          }
          @media (prefers-reduced-motion: reduce) { .pack-cell { animation: none; } }
          @keyframes pack-flow { to { stroke-dashoffset: calc(var(--period) * -1); } }
          .pack-flow { animation: pack-flow 0.9s linear infinite; }
          @media (prefers-reduced-motion: reduce) { .pack-flow { animation: none; } }
        `}</style>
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
          <linearGradient id="shade" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#000" stopOpacity={0.35} />
            <stop offset="0.35" stopColor="#fff" stopOpacity={0.28} />
            <stop offset="0.6" stopColor="#000" stopOpacity={0.1} />
            <stop offset="1" stopColor="#000" stopOpacity={0.55} />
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

        {bms && !bms.after ? bms.node : null}
        {hasHolder && eSlab > 0 ? (
          <g opacity={eSlab}>{renderSlab(slab - (1 - eSlab) * 18, slab, "base", false)}</g>
        ) : null}

        {/* Hücre tipi / tutucu değişince sahne yeniden kurulur ve hücreler sırayla belirir;
            voltaj / kapasite değişince yalnızca yeni eklenen hücreler belirir (anahtar = hücre no). */}
        <g key={`${cell.key}-${hasHolder}-${layers}`}>
        {sorted.map((c) => {
          const t = cellT(c.index);
          if (asm !== null && t <= 0) return null;
          const fade = Math.min(1, t * 4);
          const lift = (1 - easeOut(t)) * liftH;
          if (cell.form === "prismatic") {
            const tx = cell.thicknessMm;
            const tz = cell.faceMm;
            const y0 = c.layer * layerPitch + lift;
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
            const color = mode === "polarity" ? POLARITY_COLOR[groupTopPolarity(c.group)] : groupColor(c.group);
            const colored = mode !== "material";
            const center = project(c.x, y1, c.z);
            return (
              <g
                key={c.index}
                data-group={c.group}
                opacity={dim(c.group) * fade}
                className="pack-cell"
                style={popDelay(c.index)}
              >
                {sides.map(({ side, next }) => (
                  <polygon
                    key={side}
                    points={pts([top[side], top[next], bottom[next], bottom[side]])}
                    fill={colored ? color : sideFill[side]}
                    stroke="#0b1220"
                    strokeWidth={0.4}
                  />
                ))}
                <polygon
                  points={pts(top)}
                  fill={colored ? color : wrapB}
                  stroke="#e2e8f0"
                  strokeWidth={0.45}
                />
                {colored ? (
                  <polygon points={pts(top)} fill="#fff" opacity={0.22} />
                ) : null}
                {colored ? (
                  label(center.x, center.y, Math.min(tx, tz) * 0.45, c.group)
                ) : null}
                {!colored ? <polygon
                  points={pts([
                    project(c.x - tx * 0.18, y1, c.z - tz * 0.12),
                    project(c.x + tx * 0.18, y1, c.z - tz * 0.12),
                    project(c.x + tx * 0.18, y1, c.z + tz * 0.12),
                    project(c.x - tx * 0.18, y1, c.z + tz * 0.12),
                  ])}
                  fill="#f8fafc"
                  stroke="#94a3b8"
                  strokeWidth={0.3}
                /> : null}
              </g>
            );
          }

          const base = project(c.x, slab + c.layer * cellH + lift, c.z);
          const topY = base.y - cellH * COS;
          const ry = r * SIN;
          const colored = mode !== "material";
          const color =
            mode === "polarity" ? POLARITY_COLOR[groupTopPolarity(c.group)] : groupColor(c.group);
          const capY = topY + (hasHolder ? 0.8 * COS : 0);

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
            <g
                key={c.index}
                data-group={c.group}
                opacity={dim(c.group) * fade}
                className="pack-cell"
                style={popDelay(c.index)}
              >
              <path
                d={`M ${base.x - r} ${topY} L ${base.x - r} ${base.y} A ${r} ${ry} 0 0 0 ${base.x + r} ${base.y} L ${base.x + r} ${topY} Z`}
                fill={colored ? color : `url(#${gradBody})`}
              />
              {colored ? (
                <path
                  d={`M ${base.x - r} ${topY} L ${base.x - r} ${base.y} A ${r} ${ry} 0 0 0 ${base.x + r} ${base.y} L ${base.x + r} ${topY} Z`}
                  fill="url(#shade)"
                />
              ) : null}
              {hasHolder ? collar(slab, "c-bottom") : null}
              {hasHolder ? collar(slab + cellH - COLLAR_H, "c-top") : null}
              {/* Uç kapağı: yakanın içinde hafif gömülü */}
              <ellipse
                cx={base.x}
                cy={capY}
                rx={r}
                ry={ry}
                fill={colored ? color : "url(#cap-top)"}
                stroke={colored ? "#fff" : "#475569"}
                strokeWidth={colored ? 0.5 : 0.3}
              />
              {colored ? (
                <ellipse cx={base.x} cy={capY} rx={r} ry={ry} fill="#fff" opacity={0.22} />
              ) : (
                <ellipse
                  cx={base.x}
                  cy={capY}
                  rx={r * 0.45}
                  ry={ry * 0.45}
                  fill="#e2e8f0"
                  stroke="#94a3b8"
                  strokeWidth={0.25}
                />
              )}
              {colored ? label(base.x, capY, r, c.group) : null}
            </g>
          );
        })}
        </g>
        {bms?.after ? bms.node : null}
        {showLinks ? renderLinks() : null}
      </svg>
      <div className="mx-3 mb-3 rounded-lg bg-background/70 px-3 py-2 text-xs leading-relaxed text-muted-foreground ring-1 ring-border">
        {asm !== null ? (
          <div className="mb-2 border-b pb-2">
            <p className="font-medium text-foreground">{assemblyCaption}</p>
            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round(asm * 1000)}
              onChange={(e) => scrubAssembly(Number(e.target.value) / 1000)}
              aria-label="Montaj ilerlemesi"
              className="mt-1.5 w-full cursor-pointer accent-[var(--primary)]"
            />
          </div>
        ) : null}
        {mode === "polarity" ? (
          <>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: POLARITY_COLOR["+"] }} />
                Üst yüz +
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full" style={{ background: POLARITY_COLOR["-"] }} />
                Üst yüz −
              </span>
            </p>
            <p className="mt-1">
              Komşu gruplar ters dizilir. Nikel şerit üstte + ile −&apos;yi, altta da aynı şekilde
              seri bağlar.
            </p>
          </>
        ) : mode === "groups" ? (
          <>
            <p className="text-foreground">
              {result.series} seri grup × {result.parallel} paralel hücre
            </p>
            <p className="mt-1">
              {selected !== null
                ? `Seçili: ${selected + 1}. grup · ${result.parallel} hücre · üst yüz ${
                    groupTopPolarity(selected) === "+" ? "+" : "−"
                  }`
                : "Hücre üzerindeki numara seri grubu gösterir. Grubu vurgulamak için bir hücreye tıklayın."}
            </p>
          </>
        ) : (
          <p>
            Malzeme görünümü. Dizilimi görmek için “Seri gruplar” veya “Kutup yönü”nü seçin.
          </p>
        )}
        {showLinks ? (
          <p className="mt-1">
            Gri şeritler seri bağlantıdır: düz şerit üst yüzde, soluk şerit alt yüzde. Turuncu
            hareket deşarj akım yönünü gösterir ({`B−`} → {`B+`}). B+ ilk grubun üst yüzünden,
            B− son grubun serbest ucundan çıkar.
          </p>
        ) : null}
        <p className="mt-1 text-[0.7rem] uppercase tracking-wider">
          Sürükle: döndür · Tıkla: grubu vurgula
        </p>
      </div>
    </div>
  );
}
