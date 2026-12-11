"use client";

import { Maximize2, Printer } from "lucide-react";
import { useRef, useState } from "react";

import { PackModal, PackModalLayout } from "@/components/battery-pack/pack-modal";

import {
  POLARITY_COLOR,
  cellGroup,
  groupColor,
  groupTopPolarity,
} from "@/lib/battery-pack/layout";
import { PRISMATIC_SEPARATOR_MM, type PackResult } from "@/lib/battery-pack/pack";

type Props = { result: PackResult; controls?: React.ReactNode };

/**
 * Üstten 2D hücre haritası: her hücrede seri grup numarası ve üst yüz kutbu.
 * Atölyede yazdırılıp tezgâhta dizilim kılavuzu olarak kullanılır.
 */
export function PackCellMap({ result, controls }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <MapBody result={result} onExpand={() => setOpen(true)} />
      <PackModal open={open} onClose={() => setOpen(false)} title={`${result.label} · hücre haritası`}>
        <PackModalLayout controls={controls} result={result}>
          <MapBody result={result} large />
        </PackModalLayout>
      </PackModal>
    </>
  );
}

function MapBody({
  result,
  large,
  onExpand,
}: Props & { large?: boolean; onExpand?: () => void }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const { cell, gridCols: cols, gridRows: rows, layers, cellCount, parallel } = result;
  const prismatic = cell.form === "prismatic";

  const stepX = prismatic ? cell.thicknessMm + PRISMATIC_SEPARATOR_MM : result.pitchXMm;
  const stepZ = prismatic ? cell.faceMm + PRISMATIC_SEPARATOR_MM : result.pitchZMm;
  const w = cols * stepX;
  const h = rows * stepZ;
  const cellW = prismatic ? cell.thicknessMm : cell.diameterMm;
  const cellH = prismatic ? cell.faceMm : cell.diameterMm;
  const fs = Math.min(cellW, cellH) * 0.42;

  const maps = Array.from({ length: layers }, (_, layer) => {
    const items: React.ReactNode[] = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const index = layer * cols * rows + j * cols + i;
        if (index >= cellCount) continue;
        const g = cellGroup(index, parallel);
        const pol = groupTopPolarity(g);
        const cx = (i + 0.5) * stepX;
        const cy = (j + 0.5) * stepZ;
        items.push(
          <g key={index}>
            {prismatic ? (
              <rect
                x={cx - cellW / 2}
                y={cy - cellH / 2}
                width={cellW}
                height={cellH}
                rx={2}
                fill={groupColor(g, 62)}
                stroke="#334155"
                strokeWidth={0.8}
              />
            ) : (
              <circle
                cx={cx}
                cy={cy}
                r={cellW / 2}
                fill={groupColor(g, 62)}
                stroke="#334155"
                strokeWidth={0.6}
              />
            )}
            <text
              x={cx}
              y={cy - fs * 0.28}
              fontSize={fs}
              fontWeight={700}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#0f172a"
            >
              {g + 1}
            </text>
            <text
              x={cx}
              y={cy + fs * 0.62}
              fontSize={fs * 1.05}
              fontWeight={800}
              textAnchor="middle"
              dominantBaseline="central"
              fill={POLARITY_COLOR[pol]}
              stroke="#fff"
              strokeWidth={fs * 0.1}
              paintOrder="stroke"
            >
              {pol === "+" ? "+" : "−"}
            </text>
          </g>
        );
      }
    }
    return items;
  });

  function print() {
    const el = mapRef.current;
    if (!el) return;
    const win = window.open("", "_blank", "width=900,height=700");
    if (!win) return;
    const doc = win.document;
    doc.title = `${result.label} hücre haritası`;
    const style = doc.createElement("style");
    style.textContent =
      "body{font-family:system-ui,sans-serif;margin:24px;color:#0f172a}h1{font-size:18px;margin:0 0 4px}p{margin:0 0 12px;font-size:13px;color:#475569}h2{font-size:13px;margin:16px 0 4px}svg{width:100%;height:auto;max-height:70vh;border:1px solid #cbd5e1}";
    doc.head.appendChild(style);
    const title = doc.createElement("h1");
    title.textContent = `${result.label} · ${result.nominalV} V · ${result.actualAh} Ah · ${cell.label}`;
    const sub = doc.createElement("p");
    sub.textContent = `${cellCount} hücre, ${cols} × ${rows} yerleşim, ${layers} kat. Sayı = seri grup, işaret = üst yüz kutbu.`;
    doc.body.append(title, sub);
    el.querySelectorAll("figure").forEach((fig) => {
      const caption = fig.querySelector("figcaption")?.textContent;
      const svg = fig.querySelector("svg");
      if (!svg) return;
      if (caption) {
        const h2 = doc.createElement("h2");
        h2.textContent = caption;
        doc.body.appendChild(h2);
      }
      doc.body.appendChild(doc.importNode(svg, true));
    });
    win.focus();
    win.print();
  }

  return (
    <div className="mt-3 rounded-xl bg-accent/50 p-3 ring-1 ring-border">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Hücre haritası (üstten)</h3>
        <div className="flex gap-1.5">
        {onExpand ? (
          <button
            type="button"
            onClick={onExpand}
            aria-label="Hücre haritasını büyüt"
            className="inline-flex items-center gap-1.5 rounded-md bg-background px-2 py-1 text-xs ring-1 ring-border"
          >
            <Maximize2 className="size-3.5" aria-hidden />
            Büyüt
          </button>
        ) : null}
        <button
          type="button"
          onClick={print}
          className="inline-flex items-center gap-1.5 rounded-md bg-background px-2 py-1 text-xs ring-1 ring-border"
        >
          <Printer className="size-3.5" aria-hidden />
          Yazdır
        </button>
        </div>
      </div>
      <div ref={mapRef} className="mt-2 space-y-3">
        {maps.map((items, layer) => (
          <figure key={layer}>
            <figcaption className="mb-1 text-xs text-muted-foreground">
              {layers === 2 ? `${layer === 0 ? "Alt" : "Üst"} kat` : "Tek kat"}
              {" · "}
              {cols} × {rows}
            </figcaption>
            <svg
              viewBox={`0 0 ${w} ${h}`}
              role="img"
              aria-label={`${layer + 1}. kat hücre haritası`}
              className={`w-full rounded-md bg-white ${large ? "max-h-[70vh]" : "max-h-80"}`}
            >
              {items}
            </svg>
          </figure>
        ))}
      </div>
    </div>
  );
}
