"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { PackPriceDonut } from "@/components/battery-pack/pack-price-donut";
import { PackSummaryBar } from "@/components/battery-pack/pack-summary-bar";
import { PackCellMap } from "@/components/battery-pack/pack-cell-map";
import { Pack3DView } from "@/components/battery-pack/pack-3d-view";
import {
  CELLS,
  CHEMISTRY_SPEC,
  VOLTAGES,
  calcPack,
  defaultGrid,
  getCell,
  gridOptions,
  packAhOptions,
  type Layers,
  type CellForm,
  type CellKey,
  type Chemistry,
  type HolderMode,
  type PackInput,
  type TargetVoltage,
} from "@/lib/battery-pack/pack";
import { calcPricing } from "@/lib/battery-pack/pricing";
import type { PackSettings } from "@/lib/battery-pack/settings";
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

function Money({ usd, rate }: { usd: number; rate: number }) {
  return (
    <span className="tabular-nums">
      {usd.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $
      <span className="ml-2 text-muted-foreground">
        {Math.round(usd * rate).toLocaleString("tr-TR")} ₺
      </span>
    </span>
  );
}

export function BatteryPackCalculator({ settings }: { settings: PackSettings }) {
  const [voltage, setVoltage] = useState<TargetVoltage>(12);
  const [packAh, setPackAh] = useState<number>(12);
  const [cell, setCell] = useState<CellKey>("32700");
  const [holder, setHolder] = useState<HolderMode>("holder");
  const [layers, setLayers] = useState<Layers>(1);
  const [gridPick, setGridPick] = useState<string | null>(null);
  const [join, setJoin] = useState<"en" | "boy">("en");

  const form = getCell(cell).form;
  const capacityOptions = packAhOptions(cell);
  const packHolder: HolderMode = form === "prismatic" ? "none" : holder;

  const selectForm = (next: CellForm) => {
    if (next === form) return;
    const first = CELLS.find((c) => c.form === next);
    if (!first) return;
    setCell(first.key);
    setPackAh(first.ah);
    setGridPick(null);
  };

  const base: PackInput = { voltage, packAh, cell, holder: packHolder, layers };
  const baseResult = calcPack(base, settings);
  const options = gridOptions(baseResult.footprint);
  const [dc, dr] = defaultGrid(baseResult.footprint);
  // Seçili yerleşim mevcut hücre sayısına uymuyorsa dengeli yerleşime dön.
  const picked = options.find(([a, b]) => `${a}x${b}` === gridPick);
  const layout = picked ?? ([dc, dr] as const);
  const grid =
    form === "prismatic" && join === "boy"
      ? ([layout[1], layout[0]] as const)
      : layout;
  const input: PackInput = { ...base, grid };
  const result = calcPack(input, settings);
  const pricing = calcPricing(result, packHolder, settings);
  const chem = CHEMISTRY_SPEC[result.chemistry];
  const tr = (n: number) => n.toLocaleString("tr-TR");

  const specs: [string, string][] = [
    ["Nominal gerilim", `${tr(result.nominalV)} V`],
    ["Şarj gerilimi", `${tr(result.chargeV)} V`],
    ["Kapasite", `${result.actualAh} Ah`],
    ["Enerji", `${tr(result.energyWh)} Wh`],
    [
      "Yerleşim",
      form === "prismatic"
        ? `${result.gridCols} × ${result.gridRows} hücre, ${join === "en" ? "enine" : "boyuna"}${result.layers === 2 ? ", 2 kat" : ""}`
        : `${result.gridCols} × ${result.gridRows} hücre${result.layers === 2 ? ", 2 kat" : ""}`,
    ],
    [
      "Net ölçü",
      `${tr(result.widthMm)} × ${tr(result.lengthMm)} × ${tr(result.heightMm)} mm`,
    ],
  ];
  if (result.weightKg !== null) specs.push(["Ağırlık", `${tr(result.weightKg)} kg`]);

  const formTabs = (
      <div
        role="tablist"
        aria-label="Hücre formu"
        className="mb-6 grid max-w-sm grid-cols-2 rounded-lg border p-1"
      >
        {(
          [
            ["cylindrical", "Silindirik"],
            ["prismatic", "Prizmatik"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={form === key}
            onClick={() => selectForm(key)}
            className={cn(
              "rounded-md px-3 py-2 text-sm font-semibold transition-colors",
              form === key
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>
  );

  const controls = (
        <div>
          <Section title="Hücre tipi">
            <div className="grid grid-cols-2 gap-2">
              {CELLS.filter((c) => c.form === form).map((c) => (
                <Choice
                  key={c.key}
                  active={c.key === cell}
                  onClick={() => {
                    setCell(c.key);
                    setPackAh(c.ah);
                    setGridPick(null);
                  }}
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
            aside={<span className="text-sm font-semibold tabular-nums">{voltage} V</span>}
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
            aside={<span className="text-sm font-semibold tabular-nums">{packAh} Ah</span>}
          >
            <div className="relative">
              <select
                aria-label="Paket kapasitesi"
                value={packAh}
                onChange={(event) => {
                  setPackAh(Number(event.target.value));
                  setGridPick(null);
                }}
                className="h-10 w-full appearance-none rounded-lg border border-border bg-background py-0 pl-3 pr-10 text-sm font-medium tabular-nums outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {capacityOptions.map((capacity) => (
                  <option key={capacity} value={capacity}>
                    {capacity} Ah
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Seçenekler, seçilen hücrenin kapasitesi kadar artar.
            </p>
          </Section>

          <Section title="Kat">
            <div className="grid grid-cols-2 gap-2">
              {([1, 2] as const).map((l) => (
                <Choice
                  key={l}
                  active={layers === l}
                  onClick={() => {
                    setLayers(l);
                    setGridPick(null);
                  }}
                >
                  <span className="block font-semibold">{l} kat</span>
                  <span className="text-xs text-muted-foreground">
                    {l === 1 ? "Tek sıra, alçak" : "Yarı alan, üst üste"}
                  </span>
                </Choice>
              ))}
            </div>
          </Section>

          {form === "prismatic" ? (
            <Section
              title="Birleşim"
              aside={
                <span className="text-xs text-muted-foreground">
                  {result.footprint} hücre / kat
                </span>
              }
            >
              <div className="grid grid-cols-2 gap-2">
                <Choice active={join === "en"} onClick={() => setJoin("en")}>
                  <span className="block font-semibold">Yan yana enine</span>
                  <span className="text-xs text-muted-foreground">
                    İlk sayı en boyunca
                  </span>
                </Choice>
                <Choice active={join === "boy"} onClick={() => setJoin("boy")}>
                  <span className="block font-semibold">Yan yana boyuna</span>
                  <span className="text-xs text-muted-foreground">
                    İlk sayı boy boyunca
                  </span>
                </Choice>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {options.map(([a, b]) => {
                  const oriented = join === "boy" ? ([b, a] as const) : ([a, b] as const);
                  const r = calcPack({ ...base, grid: oriented }, settings);
                  const key = `${a}x${b}`;
                  const isDefault = a === dc && b === dr;
                  const active = key === (gridPick ?? `${dc}x${dr}`);
                  return (
                    <Choice
                      key={key}
                      active={active}
                      onClick={() => setGridPick(isDefault ? null : key)}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold tabular-nums">
                          {oriented[0]} × {oriented[1]}
                        </span>
                        {isDefault ? (
                          <span className="text-[0.65rem] text-muted-foreground">dengeli</span>
                        ) : null}
                      </span>
                      <span className="mt-0.5 block text-xs tabular-nums text-muted-foreground">
                        {tr(r.widthMm)} × {tr(r.lengthMm)} mm
                      </span>
                    </Choice>
                  );
                })}
              </div>
            </Section>
          ) : (
          <Section
            title="Hücre yerleşimi"
            aside={
              <span className="text-xs text-muted-foreground">
                {result.footprint} hücre / kat
              </span>
            }
          >
            <div className="grid grid-cols-2 gap-2">
              {options.map(([a, b]) => {
                const r = calcPack({ ...base, grid: [a, b] }, settings);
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
                        <span className="text-[0.65rem] text-muted-foreground">dengeli</span>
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
          )}

          {form === "cylindrical" ? (
          <Section title="Pil tutucu">
            <div className="grid grid-cols-2 gap-2">
              <Choice active={holder === "holder"} onClick={() => setHolder("holder")}>
                <span className="block font-semibold">Tutuculu</span>
                <span className="text-xs text-muted-foreground">Braketle sabitlenir</span>
              </Choice>
              <Choice active={holder === "none"} onClick={() => setHolder("none")}>
                <span className="block font-semibold">Tutucusuz</span>
                <span className="text-xs text-muted-foreground">Çıplak, makaronlu</span>
              </Choice>
            </div>
          </Section>
          ) : (
            <p className="border-t pt-5 text-xs text-muted-foreground">
              Hücreler arasında 1 mm separatör var. Boya BMS için 30 mm, yüksekliğe 20 mm eklenir.
            </p>
          )}
        </div>
  );

  return (
    <div>
      <PackSummaryBar result={result} pricing={pricing} />
      {formTabs}
      <div className="grid gap-8 lg:grid-cols-[340px_1fr] lg:gap-10">
        {controls}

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
              holder={packHolder}
              controls={
                <>
                  {formTabs}
                  {controls}
                </>
              }
            />
          </div>

          <PackCellMap
            result={result}
            controls={
              <>
                {formTabs}
                {controls}
              </>
            }
          />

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

          <div className="mt-6 border-t pt-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-semibold">Maliyet ve fiyat</h2>
              <span className="text-xs text-muted-foreground">
                Kur: {tr(pricing?.usdTry ?? settings.usdTry)} ₺
              </span>
            </div>
            {pricing ? (
              <>
                <PackPriceDonut pricing={pricing} />
                <dl className="mt-4 divide-y text-sm">
                  {(
                    [
                      ["Maliyet", pricing.costUsd],
                      ["Web satış fiyatı", pricing.webUsd],
                      ["Pazaryeri satış fiyatı", pricing.marketUsd],
                      ["Net kâr (web)", pricing.profitWebUsd],
                      ["Net kâr (pazaryeri)", pricing.profitMarketUsd],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 py-2">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="font-medium">
                        <Money usd={v} rate={pricing.usdTry} />
                      </dd>
                    </div>
                  ))}
                  <div className="flex justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">Liste fiyatı (maliyet / satış)</dt>
                    <dd className="text-right font-medium tabular-nums">
                      {pricing.listCostUsd.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} $ /{" "}
                      {pricing.listSaleUsd.toLocaleString("tr-TR", { maximumFractionDigits: 2 })} $
                    </dd>
                  </div>
                </dl>
                <details className="mt-3 text-sm">
                  <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                    Reçete kalemleri
                  </summary>
                  <table className="mt-2 w-full">
                    <tbody className="divide-y">
                      {pricing.lines.map((l) => (
                        <tr key={l.key}>
                          <td className="py-1.5">
                            {l.label}
                            {l.hint ? (
                              <span className="ml-2 text-xs text-muted-foreground">{l.hint}</span>
                            ) : null}
                          </td>
                          <td className="py-1.5 text-right tabular-nums">
                            {l.usd.toLocaleString("tr-TR", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            $
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                {result.cell.label} için fiyat verisi tanımlı değil. Fiyat ve
                katsayılar sayfasından açabilirsiniz.
              </p>
            )}
          </div>

          <p className="mt-4 text-xs text-muted-foreground">
            {form === "prismatic"
              ? "Prizmatik ölçü ve ağırlık katalog hücre verisinden hesaplanır."
              : "Değerler tipik hücre verisinden hesaplanır. Üretici veri sayfasından doğrulayın."}
          </p>
        </div>
      </div>
    </div>
  );
}
