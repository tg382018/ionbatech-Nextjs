import {
  DEFAULT_PACK_SETTINGS,
  type CellKey,
  type PackSettings,
} from "@/lib/battery-pack/settings";
import { storeBaseUrl } from "@/lib/constants";

/**
 * Batarya paketi hesaplayıcı — saf hesaplama modülü (UI bağımsız).
 *
 * Hücre kapasiteleri ve fiziksel ölçüler `CELLS` içinde; holder aralığı,
 * yükseklik ve ağırlık gibi değiştirilebilir değerler `PackSettings`
 * (admin panelden düzenlenir) içinden gelir.
 */

export type { CellKey } from "@/lib/battery-pack/settings";
export type Chemistry = "li-ion" | "lifepo4";
export type HolderMode = "holder" | "none";
export type Layers = 1 | 2;

export const VOLTAGES = [12, 24, 36, 48, 60, 72] as const;
export type TargetVoltage = (typeof VOLTAGES)[number];

const MAX_PACK_AH = 120;

export type CellSpec = {
  key: CellKey;
  label: string;
  chemistry: Chemistry;
  /** Hücre kapasitesi (Ah) — sabit. */
  ah: number;
  /** Hücre çapı (mm). */
  diameterMm: number;
  /** Hücre boyu (mm). */
  lengthMm: number;
  /** Tutucu eklediği toplam yükseklik (mm) — ayarlarda yükseklik yoksa kullanılır. */
  holderExtraHeightMm: number;
  /** Mağaza kategori adresi (hücre). */
  storeHref: string;
};

export const CHEMISTRY_SPEC: Record<
  Chemistry,
  { label: string; nominalV: number; chargeV: number }
> = {
  "li-ion": { label: "Li-ion", nominalV: 3.7, chargeV: 4.2 },
  lifepo4: { label: "LiFePO4", nominalV: 3.2, chargeV: 3.65 },
};

export const CELLS: readonly CellSpec[] = [
  {
    key: "18650",
    label: "18650",
    chemistry: "li-ion",
    ah: 3,
    diameterMm: 18.4,
    lengthMm: 65,
    holderExtraHeightMm: 3,
    storeHref: `${storeBaseUrl}/lityum-ion-piller`,
  },
  {
    key: "21700",
    label: "21700",
    chemistry: "li-ion",
    ah: 5,
    diameterMm: 21.2,
    lengthMm: 70.5,
    holderExtraHeightMm: 3,
    storeHref: `${storeBaseUrl}/lityum-ion-piller`,
  },
  {
    key: "32700",
    label: "32700",
    chemistry: "lifepo4",
    ah: 6,
    diameterMm: 32.5,
    lengthMm: 70.5,
    holderExtraHeightMm: 3,
    storeHref: `${storeBaseUrl}/lifepo4-piller`,
  },
  {
    key: "32140",
    label: "32140",
    chemistry: "lifepo4",
    ah: 15,
    diameterMm: 32.5,
    lengthMm: 140.5,
    holderExtraHeightMm: 3,
    storeHref: `${storeBaseUrl}/lifepo4-piller`,
  },
];

export function getCell(key: CellKey): CellSpec {
  return CELLS.find((c) => c.key === key) ?? CELLS[0];
}

/** Paket kapasitesi, seçilen hücrenin Ah değeri kadar artar. */
export function packAhOptions(key: CellKey): number[] {
  const cellAh = getCell(key).ah;
  return Array.from(
    { length: Math.floor(MAX_PACK_AH / cellAh) },
    (_, index) => (index + 1) * cellAh
  );
}

/** Hedef voltaja karşılık gelen standart seri hücre sayıları. */
const SERIES_TABLE: Record<Chemistry, Record<TargetVoltage, number>> = {
  "li-ion": { 12: 3, 24: 7, 36: 10, 48: 13, 60: 16, 72: 20 },
  lifepo4: { 12: 4, 24: 8, 36: 12, 48: 16, 60: 20, 72: 24 },
};

/** Çıplak hücre dizilimi için hücreler arası pay (yalıtım / makaron), mm. */
const HOLDERLESS_GAP_MM = 0.6;
/** Nikel şerit kalınlığı (mm) — iki uçta. */
const NICKEL_MM = 0.15;
/** Çıplak paket için yalıtım/makaron payı (toplam, mm). */
const WRAP_MM = 1;

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Hücre başına adım (mm): tutuculuda tutucu pitch'i, tutucusuzda çap + pay. */
export function cellPitch(
  cell: CellSpec,
  holder: HolderMode,
  settings: PackSettings = DEFAULT_PACK_SETTINGS
): number {
  return holder === "holder"
    ? settings.cells[cell.key].holderPitchMm
    : cell.diameterMm + HOLDERLESS_GAP_MM;
}

export type PackInput = {
  voltage: TargetVoltage;
  packAh: number;
  cell: CellKey;
  holder: HolderMode;
  /** 1 veya 2 kat. 2 katta hücreler iki katman halinde üst üste dizilir. */
  layers?: Layers;
  /** Fiziksel yerleşim [sütun, satır]; çarpımı katman başına hücre sayısına eşit olmalı. */
  grid?: readonly [number, number];
};

/** Bir katmandaki hücre sayısı. */
export function footprintCount(cellCount: number, layers: Layers): number {
  return layers === 2 ? Math.ceil(cellCount / 2) : cellCount;
}

/** Katman başına hücre sayısının tam bölenlerinden oluşan yerleşimler (küçük × büyük). */
export function gridOptions(count: number): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 1; a * a <= count; a++) {
    if (count % a === 0) out.push([a, count / a]);
  }
  return out;
}

/** Dengeli yerleşim: karekökü geçmeyen en büyük bölen × karşılığı (Excel mantığı). */
export function defaultGrid(count: number): [number, number] {
  const opts = gridOptions(count);
  return opts[opts.length - 1];
}

export type PackResult = {
  cell: CellSpec;
  chemistry: Chemistry;
  series: number;
  parallel: number;
  label: string; // ör. 3S4P
  cellCount: number;
  layers: Layers;
  /** Katman başına hücre sayısı (yerleşim bunun bölenleridir). */
  footprint: number;
  nominalV: number;
  chargeV: number;
  actualAh: number;
  energyWh: number;
  /** Net ölçü (mm): en, boy, yükseklik. */
  widthMm: number;
  lengthMm: number;
  heightMm: number;
  /** Ağırlık (kg); ayarlarda ağırlık yoksa null. */
  weightKg: number | null;
  /** Fiziksel yerleşim: sütun × satır (tek katman). */
  gridCols: number;
  gridRows: number;
  /** Hedef Ah tam karşılanmadıysa açıklama. */
  note: string | null;
};

export function calcPack(
  input: PackInput,
  settings: PackSettings = DEFAULT_PACK_SETTINGS
): PackResult {
  const cell = getCell(input.cell);
  const cs = settings.cells[cell.key];
  const chem = CHEMISTRY_SPEC[cell.chemistry];
  const layers: Layers = input.layers === 2 ? 2 : 1;
  const series = SERIES_TABLE[cell.chemistry][input.voltage];
  const parallel = Math.max(1, Math.ceil(input.packAh / cell.ah));
  const actualAh = parallel * cell.ah;
  const chargeV = Math.round(series * chem.chargeV * 100) / 100;

  const count = series * parallel;
  const footprint = footprintCount(count, layers);
  const [gridCols, gridRows] =
    input.grid && input.grid[0] * input.grid[1] === footprint
      ? input.grid
      : defaultGrid(footprint);
  const pitch = cellPitch(cell, input.holder, settings);
  const holder = input.holder === "holder";

  const widthMm = round1(gridCols * pitch + (holder ? settings.extraWidthMm : WRAP_MM));
  const lengthMm = round1(gridRows * pitch + (holder ? 0 : WRAP_MM));
  const heightMm = round1(
    holder && cs.heightMm
      ? cs.heightMm[layers - 1]
      : layers * (cell.lengthMm + (holder ? cell.holderExtraHeightMm : NICKEL_MM * 2))
  );

  return {
    cell,
    chemistry: cell.chemistry,
    series,
    parallel,
    label: `${series}S${parallel}P`,
    cellCount: count,
    layers,
    footprint,
    nominalV: Math.round(series * chem.nominalV * 10) / 10,
    chargeV,
    actualAh,
    energyWh: Math.round(series * chem.nominalV * actualAh),
    widthMm,
    lengthMm,
    heightMm,
    weightKg: cs.weight
      ? Math.round(((count * cs.weight.perCellG + cs.weight.baseG) / 1000) * 100) / 100
      : null,
    gridCols,
    gridRows,
    note:
      actualAh !== input.packAh
        ? `Hedef ${input.packAh} Ah: ${cell.ah} Ah hücrelerle en yakın üst değer ${parallel} paralel = ${actualAh} Ah.`
        : null,
  };
}
