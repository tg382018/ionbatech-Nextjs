"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";

import type { PackResult } from "@/lib/battery-pack/pack";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
};

/** Yerel <dialog> tabanlı tam ekrana yakın modal (Esc, odak tuzağı ve arka plan tıklaması dahil). */
export function PackModal({ open, onClose, title, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        // Dialog'un kendisine (arka plan) tıklandıysa kapat.
        if (e.target === e.currentTarget) onClose();
      }}
      aria-label={title}
      className="m-auto max-h-[94vh] w-[min(96vw,1280px)] overflow-auto rounded-xl bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/60"
    >
      {open ? (
        <div className="flex flex-col">
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b bg-background px-4 py-2.5">
            <h2 className="text-sm font-semibold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="rounded-md p-1.5 ring-1 ring-border hover:bg-accent"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
          <div className="p-3">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}

/** Modal içi düzen: solda filtreler (kendi içinde kayar), sağda özet + görünüm. */
export function PackModalLayout({
  controls,
  result,
  children,
}: {
  controls?: React.ReactNode;
  result: PackResult;
  children: React.ReactNode;
}) {
  const tr = (n: number) => n.toLocaleString("tr-TR");
  const chips = [
    result.label,
    `${tr(result.nominalV)} V`,
    `${result.actualAh} Ah`,
    `${tr(result.energyWh)} Wh`,
    `${result.cellCount} × ${result.cell.label}`,
    `${tr(result.widthMm)} × ${tr(result.lengthMm)} × ${tr(result.heightMm)} mm`,
    ...(result.weightKg !== null ? [`${tr(result.weightKg)} kg`] : []),
  ];
  return (
    <div
      className={
        controls ? "grid gap-4 lg:h-[calc(94vh-5rem)] lg:grid-cols-[320px_1fr]" : undefined
      }
    >
      {controls ? (
        <aside
          aria-label="Filtreler"
          className="min-w-0 rounded-lg border bg-background p-4 lg:overflow-y-auto"
        >
          {controls}
        </aside>
      ) : null}
      <div className="min-w-0 lg:overflow-y-auto">
        <ul className="mb-3 flex flex-wrap gap-1.5" aria-label="Paket özeti">
          {chips.map((c, i) => (
            <li
              key={c}
              className={`rounded-md px-2 py-1 text-xs tabular-nums ring-1 ring-border ${
                i === 0 ? "bg-primary font-semibold text-primary-foreground" : "bg-accent/50"
              }`}
            >
              {c}
            </li>
          ))}
        </ul>
        {children}
      </div>
    </div>
  );
}
