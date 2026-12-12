"use client";

import { type MotionValue, useMotionValueEvent } from "framer-motion";
import { useRef } from "react";

type Props<T extends number | string> = {
  value: MotionValue<T>;
  format: (v: T) => string;
  className?: string;
};

/** Hareket değerini React render'ı tetiklemeden doğrudan metne yazar (her kare güncellenen sayaçlar için). */
export function MotionText<T extends number | string>({ value, format, className }: Props<T>) {
  const ref = useRef<HTMLSpanElement>(null);
  useMotionValueEvent(value, "change", (v) => {
    if (ref.current) ref.current.textContent = format(v);
  });
  return (
    <span ref={ref} className={className} suppressHydrationWarning>
      {format(value.get())}
    </span>
  );
}
