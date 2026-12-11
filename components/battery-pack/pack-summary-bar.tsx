"use client";

import { MotionConfig, motion } from "framer-motion";

import { AnimatedNumber } from "@/components/battery-pack/animated-number";
import type { PackResult } from "@/lib/battery-pack/pack";
import type { PackPricing } from "@/lib/battery-pack/pricing";

type Props = { result: PackResult; pricing: PackPricing | null };

function Stat({
  label,
  value,
  decimals,
  unit,
}: {
  label: string;
  value: number;
  decimals: number;
  unit: string;
}) {
  return (
    <div className="flex flex-col leading-tight">
      <span className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <span className="text-sm font-semibold tabular-nums">
        <AnimatedNumber value={value} decimals={decimals} />
        <span className="ml-1 text-xs font-medium text-muted-foreground">{unit}</span>
      </span>
    </div>
  );
}

/** Sayfa kaydırılırken üstte sabit kalan, değerleri sayarak güncellenen sonuç şeridi. */
export function PackSummaryBar({ result, pricing }: Props) {
  return (
    <MotionConfig reducedMotion="user">
      <div
        role="status"
        aria-label="Paket özeti"
        className="sticky top-2 z-30 mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border bg-background/90 px-4 py-2.5 shadow-sm backdrop-blur"
      >
        <div className="overflow-hidden">
          <motion.p
            key={result.label}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="font-[family-name:var(--font-hero-serif)] text-2xl font-semibold leading-none tracking-tight"
          >
            {result.label}
          </motion.p>
        </div>
        <Stat label="Gerilim" value={result.nominalV} decimals={1} unit="V" />
        <Stat label="Kapasite" value={result.actualAh} decimals={0} unit="Ah" />
        <Stat label="Enerji" value={result.energyWh / 1000} decimals={2} unit="kWh" />
        {result.weightKg !== null ? (
          <Stat label="Ağırlık" value={result.weightKg} decimals={2} unit="kg" />
        ) : null}
        {pricing ? (
          <div className="ml-auto flex flex-col items-end leading-tight">
            <span className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
              Web satış fiyatı
            </span>
            <span className="text-sm font-semibold tabular-nums">
              <AnimatedNumber value={pricing.webUsd} decimals={2} />
              <span className="ml-1 text-xs font-medium text-muted-foreground">$</span>
              <span className="mx-1.5 text-muted-foreground">·</span>
              <AnimatedNumber value={pricing.webUsd * pricing.usdTry} decimals={0} />
              <span className="ml-1 text-xs font-medium text-muted-foreground">₺</span>
            </span>
          </div>
        ) : null}
      </div>
    </MotionConfig>
  );
}
