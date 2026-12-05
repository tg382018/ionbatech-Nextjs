"use client";

import { useState } from "react";

import { Pack3DView } from "@/components/battery-pack/pack-3d-view";
import {
  CELLS,
  CHEMISTRY_SPEC,
  PACK_AH_OPTIONS,
  VOLTAGES,
  calcPack,
  cellPitch,
  defaultGrid,
  gridOptions,
  type CellKey,
  type Chemistry,
  type HolderMode,
  type PackInput,
  type TargetVoltage,
} from "@/lib/battery-pack/pack";
import { cn } from "@/lib/utils";

/** Hücre kılıf renkleri 3B görünümle aynı. */
const CHEM_DOT: Record<Chemistry, string> = {
  "li-ion": "bg-[#2f5fc4]",
  lifepo4: "bg-[#1f9a8a]",
};

function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t py-5 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {aside}
      </div>
      {children}
    </div>
  );
}

/** Adımlı slider: seçenekler arasında kayar, işaretlerden de seçilebilir. */
function StepSlider<T extends number>({
  label,
  value,
  options,
  onChange,
  unit,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  unit: string;
}) {
  const index = Math.max(0, options.indexOf(value));
  const max = options.length - 1;
  const pct = (index / max) * 100;
  return (
    <div>
      <input
        type="range"
        min={0}
        max={max}
        step={1}
        value={index}
        aria-label={label}
        aria-valuetext={`${value} ${unit}`}
        onChange={(e) => onChange(options[Number(e.target.value)])}
        style={{
          background: `linear-gradient(to right, var(--primary) ${pct}%, var(--border) ${pct}%)`,
        }}
        className={cn(
          "h-1 w-full cursor-pointer appearance-none rounded-full outline-none",
          "[&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full",
          "[&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-background",
          "[&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2",
          "[&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-background",
          "focus-visible:[&::-webkit-slider-thumb]:ring-2 focus-visible:[&::-webkit-slider-thumb]:ring-primary/40"
        )}
      />
      <div className="relative mt-2 h-4">
        {options.map((o, i) => (
          <button
            key={o}
            type="button"
            tabIndex={-1}
            onClick={() => onChange(o)}
            style={{ left: `${(i / max) * 100}%` }}
            className={cn(
              "absolute -translate-x-1/2 text-xs tabular-nums transition-colors",
              o === value
                ? "font-semibold text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

function Choice({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-lg border px-3 py-2.5 text-left transition-colors",
        active
          ? "border-primary bg-primary/[0.06]"
          : "border-border hover:border-foreground/30"
      )}
    >
      {children}
    </button>
  );
}

export function BatteryPackCalculator() {
  const [voltage, setVoltage] = useState<TargetVoltage>(12);
  const [packAh, setPackAh] = useState<number>(12);
  const [cell, setCell] = useState<CellKey>("21700");
  const [holder, setHolder] = useState<HolderMode>("holder");

  const [gridPick, setGridPick] = useState<string | null>(null);

  const base: PackInput = { voltage, packAh, cell, holder };
  const baseResult = calcPack(base);
  const options = gridOptions(baseResult.cellCount);
  const [dc, dr] = defaultGrid(baseResult.series, baseResult.parallel);
  // Seçili yerleşim mevcut hücre sayısına uymuyorsa varsayılana dön.
  const picked = options.find(([a, b]) => `${a}x${b}` === gridPick);
  const grid = picked ?? ([dc, dr] as const);
  const input: PackInput = { ...base, grid };
  const result = calcPack(input);
  const chem = CHEMISTRY_SPEC[result.chemistry];
  const tr = (n: number) => n.toLocaleString("tr-TR");

  const specs: [string, string][] = [
    ["Nominal gerilim", `${tr(result.nominalV)} V`],
    ["Şarj gerilimi", `${tr(result.chargeV)} V`],
    ["Kapasite", `${result.actualAh} Ah`],
    ["Enerji", `${tr(result.energyWh)} Wh`],
    ["Yerleşim", `${result.gridCols} × ${result.gridRows} hücre`],
    [
      "Net ölçü",
      `${tr(result.widthMm)} × ${tr(result.lengthMm)} × ${tr(result.heightMm)} mm`,
    ],
  ];

  return (
    <div>
        <div className="grid gap-8 lg:grid-cols-[340px_1fr] lg:gap-10">
          <div>
            <Section title="Hücre tipi">
              <div className="grid grid-cols-2 gap-2">
                {CELLS.map((c) => (
                  <Choice
                    key={c.key}
                    active={c.key === cell}
                    onClick={() => setCell(c.key)}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={cn("size-2.5 rounded-full", CHEM_DOT[c.chemistry])}
                        aria-hidden
                      />
                      <span className="font-semibold">{c.label}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {CHEMISTRY_SPEC[c.chemistry].label}, {c.ah} Ah
                    </span>
                  </Choice>
                ))}
              </div>
            </Section>

            <Section
              title="Gerilim"
              aside={
                <span className="text-sm font-semibold tabular-nums">{voltage} V</span>
              }
            >
              <StepSlider
                label="Gerilim"
                options={VOLTAGES}
                value={voltage}
                onChange={setVoltage}
                unit="V"
              />
            </Section>

            <Section
              title="Paket kapasitesi"
              aside={
                <span className="text-sm font-semibold tabular-nums">{packAh} Ah</span>
              }
            >
              <StepSlider
                label="Paket kapasitesi"
                options={PACK_AH_OPTIONS}
                value={packAh as (typeof PACK_AH_OPTIONS)[number]}
                onChange={setPackAh}
                unit="Ah"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Hücre kapasitesi sabit olduğu için paralel sayısı buna göre
                yukarı yuvarlanır.
              </p>
            </Section>

            <Section
              title="Hücre yerleşimi"
              aside={
                <span className="text-xs text-muted-foreground">
                  {result.cellCount} hücre
                </span>
              }
            >
              <div className="grid grid-cols-2 gap-2">
                {options.map(([a, b]) => {
                  const r = calcPack({ ...base, grid: [a, b] });
                  const key = `${a}x${b}`;
                  const isDefault = a === dc && b === dr;
                  return (
                    <Choice
                      key={key}
                      active={a === grid[0] && b === grid[1]}
                      onClick={() => setGridPick(isDefault ? null : key)}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold tabular-nums">
                          {a} × {b}
                        </span>
                        {isDefault ? (
                          <span className="text-[0.65rem] text-muted-foreground">
                            {result.label}
                          </span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground">
                        {tr(r.widthMm)} × {tr(r.lengthMm)} mm
                      </span>
                    </Choice>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Hücre sayısı sabit; tam bölenlerine göre farklı yerleşimler
                seçebilirsiniz. Elektriksel {result.label} bağlantısı değişmez,
                nikel şerit yönü yerleşime göre planlanır.
              </p>
            </Section>

            <Section title="Pil tutucu">
              <div className="grid grid-cols-2 gap-2">
                <Choice active={holder === "holder"} onClick={() => setHolder("holder")}>
                  <span className="block font-semibold">Tutuculu</span>
                  <span className="text-xs text-muted-foreground">
                    Braketle sabitlenir
                  </span>
                </Choice>
                <Choice active={holder === "none"} onClick={() => setHolder("none")}>
                  <span className="block font-semibold">Tutucusuz</span>
                  <span className="text-xs text-muted-foreground">
                    Çıplak, makaronlu
                  </span>
                </Choice>
              </div>
            </Section>
          </div>

          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-4">
              <p className="font-[family-name:var(--font-hero-serif)] text-5xl font-semibold tracking-tight">
                {result.label}
              </p>
              <p className="text-sm text-muted-foreground">
                {result.cellCount} adet {result.cell.label} · {chem.label}
              </p>
            </div>

            <div className="mt-3 rounded-xl bg-accent/50 ring-1 ring-border">
              <Pack3DView
                result={result}
                holder={holder}
                pitchMm={cellPitch(result.cell, holder)}
              />
            </div>

            <dl className="mt-4 divide-y text-sm">
              {specs.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-medium tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>

            {result.note ? (
              <p className="mt-3 text-sm text-muted-foreground">{result.note}</p>
            ) : null}

            <p className="mt-4 text-xs text-muted-foreground">
              Değerler tipik hücre verisinden hesaplanır. Üretici veri
              sayfasından doğrulayın.
            </p>
          </div>
        </div>
    </div>
  );
}
