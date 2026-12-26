"use client";

import { X } from "lucide-react";
import { useDeferredValue, useEffect, useRef, useState } from "react";

import { buttonClass, inputClass } from "@/components/ges-proforma/fields";
import { searchCatalog, type CatalogItem } from "@/lib/ges-proforma/catalog";
import { usd } from "@/lib/ges-proforma/format";
import { cn } from "@/lib/utils";

const LIMIT = 100;

/** Açıkken bağlanır; seçimde veya Esc ile kapanır. */
export function CatalogDialog({
  items,
  title,
  onPick,
  onClose,
}: {
  items: CatalogItem[] | null;
  title: string;
  onPick: (item: CatalogItem) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [source, setSource] = useState("");
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const all = items ?? [];
  const sources = [...new Set(all.map((i) => i.source))];
  const found = searchCatalog(all, source, deferred);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-[min(56rem,calc(100vw-2rem))] rounded-xl bg-white p-0 text-stone-900 shadow-xl backdrop:bg-black/40"
    >
      <div className="flex h-[min(42rem,85svh)] flex-col">
        <div className="flex items-center justify-between gap-4 px-5 pt-4">
          <h2 className="text-base font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Kapat" className={cn(buttonClass, "px-2")}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <div className="grid gap-2 border-b border-stone-200 px-5 py-4 sm:grid-cols-[12rem_1fr]">
          <select
            aria-label="Fiyat listesi"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className={inputClass}
          >
            <option value="">Tüm listeler</option>
            {sources.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <input
            type="search"
            autoFocus
            aria-label="Ürün ara"
            placeholder="Ürün, model veya kategori ara"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={inputClass}
          />
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {found.slice(0, LIMIT).map((i) => (
            <li key={i.id} className="border-b border-stone-100">
              <button
                type="button"
                onClick={() => onPick(i)}
                className="flex w-full items-center justify-between gap-4 px-5 py-2.5 text-left text-sm hover:bg-stone-50 focus-visible:bg-[#126458]/10 focus-visible:outline-none"
              >
                <span className="min-w-0">
                  <span className="block break-words font-medium">{i.name}</span>
                  <span className="block break-words text-xs text-stone-500">
                    {[i.source, i.category, i.code].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums">
                  {usd(i.price)} / {i.unit}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="border-t border-stone-200 px-5 py-2.5 text-xs text-stone-500" aria-live="polite">
          {items === null
            ? "Fiyat listesi okunamadı. Sayfayı yenileyin."
            : found.length === 0
              ? "Eşleşen ürün yok. Aramayı kısaltın veya tüm listeleri seçin."
              : found.length > LIMIT
                ? `${found.length} üründen ilk ${LIMIT} tanesi gösteriliyor. Daraltmak için arayın.`
                : `${found.length} ürün. Fiyatlar iskontolu ve KDV hariçtir.`}
        </p>
      </div>
    </dialog>
  );
}
