"use client";

import { useState } from "react";

import { parseTr } from "@/lib/ges-proforma/format";
import { cn } from "@/lib/utils";

export const inputClass =
  "h-9 w-full min-w-0 rounded-md border border-stone-300 bg-white px-2.5 text-sm text-stone-900 outline-none focus:border-[#126458] focus:ring-2 focus:ring-[#126458]/20";

/** Excel'de turuncu olan, elle girilen hücreler. */
export const orangeClass = "border-amber-400 bg-amber-100";

export function NumField({
  value,
  onChange,
  label,
  grouped = true,
  integer = false,
  blankZero = false,
  className,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  grouped?: boolean;
  integer?: boolean;
  blankZero?: boolean;
  className?: string;
}) {
  /** Odaktayken yazılan ham metin; odak dışında biçimlenmiş değer gösterilir. */
  const [text, setText] = useState<string | null>(null);
  const shown =
    blankZero && value === 0
      ? ""
      : value.toLocaleString("tr-TR", { maximumFractionDigits: 4, useGrouping: grouped });

  return (
    <input
      type="text"
      inputMode={integer ? "numeric" : "decimal"}
      aria-label={label}
      value={text ?? shown}
      onFocus={() => setText(shown)}
      onBlur={() => setText(null)}
      onChange={(e) => {
        setText(e.target.value);
        const n = parseTr(e.target.value, grouped);
        if (n !== null) onChange(integer ? Math.round(n) : n);
      }}
      className={cn(inputClass, "tabular-nums", className)}
    />
  );
}

export function Card({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-xl border border-stone-200 bg-white p-5", className)}>
      <h2 className="text-base font-semibold text-stone-900">{title}</h2>
      {description ? <p className="mt-0.5 text-sm text-stone-500">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export const buttonClass =
  "inline-flex h-9 items-center gap-2 rounded-md border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700 hover:bg-stone-50";
