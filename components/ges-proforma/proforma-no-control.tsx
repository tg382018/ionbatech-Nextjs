"use client";

import { Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { buttonClass, inputClass } from "@/components/ges-proforma/fields";
import { formatProformaNo, type ProformaNo } from "@/lib/ges-proforma/proforma-no";
import { cn } from "@/lib/utils";

export function ProformaNoControl({
  current,
  pending,
  error,
  onIncrement,
  onSet,
}: {
  current: ProformaNo | null;
  pending: boolean;
  error: string | null;
  onIncrement: () => void;
  /** Kaydedildiyse true döner. */
  onSet: (no: number) => Promise<boolean>;
}) {
  /** null: alan kapalı */
  const [text, setText] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={pending} onClick={onIncrement} className={cn(buttonClass, "disabled:opacity-50")}>
          <Plus className="size-4" aria-hidden />
          Proforma no&apos;yu arttır
        </button>
        <span className="text-sm text-stone-600" aria-live="polite">
          Son no:{" "}
          <strong className="tabular-nums text-stone-900">
            {current ? formatProformaNo(current) : "okunamadı"}
          </strong>
        </span>
        <button
          type="button"
          disabled={pending}
          onClick={() => setText(text === null ? String(current?.no ?? "") : null)}
          aria-expanded={text !== null}
          className={cn(buttonClass, "disabled:opacity-50")}
        >
          <Pencil className="size-4" aria-hidden />
          Elle değiştir
        </button>
      </div>
      {text !== null ? (
        <form
          className="flex items-center gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await onSet(Number(text || NaN))) setText(null);
          }}
        >
          <label className="flex items-center gap-2 text-sm text-stone-600">
            {current ? `PF-${current.year}-` : "No"}
            <input
              autoFocus
              inputMode="numeric"
              aria-label="Yeni proforma numarası"
              value={text}
              onChange={(e) => setText(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className={cn(inputClass, "w-28 tabular-nums")}
            />
          </label>
          <button type="submit" disabled={pending || text === ""} className={cn(buttonClass, "disabled:opacity-50")}>
            Kaydet
          </button>
          <button type="button" onClick={() => setText(null)} className={buttonClass}>
            Vazgeç
          </button>
        </form>
      ) : null}
      {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    </div>
  );
}
