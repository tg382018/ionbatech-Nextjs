"use client";

import { animate, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

type Props = {
  value: number;
  decimals?: number;
  duration?: number;
  className?: string;
};

/** Değer değişince eski değerden yenisine kayarak sayar (tr-TR biçimli). */
export function AnimatedNumber({ value, decimals = 0, duration = 0.6, className }: Props) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    // Hareket azaltma açıksa süre 0: değer anında yazılır (onUpdate üzerinden).
    const controls = animate(from.current, value, {
      duration: reduceMotion ? 0 : duration,
      ease: [0.22, 0.61, 0.36, 1],
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value, duration, reduceMotion]);

  return (
    <span className={className}>
      {shown.toLocaleString("tr-TR", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
    </span>
  );
}
