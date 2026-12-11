"use client";

import { useEffect, useState } from "react";

import type { PackPricing } from "@/lib/battery-pack/pricing";

const PALETTE = ["#126458", "#2f5fc4", "#1f9a8a", "#f59e0b", "#a855f7", "#64748b"];
const PROFIT_COLOR = "#16a34a";
const R = 38;
const C = 2 * Math.PI * R;
/** Dilim sayısı bundan fazlaysa küçükler "Diğer"de toplanır. */
const MAX_COST_SLICES = 5;

type Slice = { key: string; label: string; usd: number; color: string };

function buildSlices(p: PackPricing): Slice[] {
  const items = p.lines.filter((l) => l.usd > 0).sort((a, b) => b.usd - a.usd);
  const head = items.slice(0, MAX_COST_SLICES);
  const rest = items.slice(MAX_COST_SLICES).reduce((s, l) => s + l.usd, 0);
  const slices: Slice[] = head.map((l, i) => ({
    key: l.key,
    label: l.label.replace(/\s*\(.*\)$/, ""),
    usd: l.usd,
    color: PALETTE[i % PALETTE.length],
  }));
  if (rest > 0) slices.push({ key: "other", label: "Diğer", usd: rest, color: "#94a3b8" });
  const markup = Math.max(0, p.webUsd - p.costUsd);
  if (markup > 0) {
    slices.push({ key: "margin", label: "Marj (kâr)", usd: markup, color: PROFIT_COLOR });
  }
  return slices;
}

/** Web satış fiyatının maliyet kalemlerine ve marja dağılımı; çizim ve geçişler animasyonlu. */
export function PackPriceDonut({ pricing }: { pricing: PackPricing }) {
  const [ready, setReady] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const slices = buildSlices(pricing);
  const total = slices.reduce((s, x) => s + x.usd, 0) || 1;
  const usd = (n: number) =>
    n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const arcs = slices.map((s, i) => ({
    ...s,
    len: (s.usd / total) * C,
    start: (slices.slice(0, i).reduce((sum, x) => sum + x.usd, 0) / total) * C,
  }));
  const active = arcs.find((a) => a.key === hover) ?? null;

  return (
    <div className="mt-3 flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative size-44 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label="Fiyat dağılımı">
          <circle cx={50} cy={50} r={R} fill="none" stroke="var(--border)" strokeWidth={12} />
          {arcs.map((a) => {
            const gap = arcs.length > 1 ? Math.min(0.8, a.len / 2) : 0;
            return (
              <circle
                key={a.key}
                cx={50}
                cy={50}
                r={R}
                fill="none"
                stroke={a.color}
                strokeWidth={hover === a.key ? 15 : 12}
                strokeDasharray={`${ready ? Math.max(0, a.len - gap) : 0} ${C}`}
                strokeDashoffset={-a.start}
                opacity={hover && hover !== a.key ? 0.3 : 1}
                style={{
                  transition:
                    "stroke-dasharray 0.7s cubic-bezier(0.22,0.61,0.36,1), stroke-dashoffset 0.7s cubic-bezier(0.22,0.61,0.36,1), stroke-width 0.15s, opacity 0.15s",
                }}
                onMouseEnter={() => setHover(a.key)}
                onMouseLeave={() => setHover(null)}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
            {active ? active.label : "Web fiyatı"}
          </span>
          <span className="text-lg font-semibold tabular-nums">
            {usd(active ? active.usd : pricing.webUsd)} $
          </span>
          <span className="text-xs tabular-nums text-muted-foreground">
            {active
              ? `%${((active.usd / total) * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`
              : `${Math.round(pricing.webUsd * pricing.usdTry).toLocaleString("tr-TR")} ₺`}
          </span>
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 divide-y text-sm">
        {arcs.map((a) => (
          <li
            key={a.key}
            onMouseEnter={() => setHover(a.key)}
            onMouseLeave={() => setHover(null)}
            className={`flex items-center gap-2 py-1.5 transition-opacity ${
              hover && hover !== a.key ? "opacity-40" : ""
            }`}
          >
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: a.color }} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{a.label}</span>
            <span className="tabular-nums text-muted-foreground">
              %{((a.usd / total) * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}
            </span>
            <span className="w-20 text-right font-medium tabular-nums">{usd(a.usd)} $</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
