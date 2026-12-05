import { storeBaseUrl } from "@/lib/constants";

/**
 * Batarya paketi hesaplayıcı — saf hesaplama modülü (UI bağımsız).
 *
 * ÖNEMLİ: `CELLS` içindeki hücre kapasiteleri ve `holderPitchMm` değerleri
 * tipik katalog değerleridir. Mağazada sattığınız gerçek hücre/tutucu
 * ürünlerine göre burada güncelleyin; arayüz ve hesap otomatik uyum sağlar.
 */

export type Chemistry = "li-ion" | "lifepo4";
export type CellKey = "18650" | "21700" | "32700" | "32140";
export type HolderMode = "holder" | "none";

export const VOLTAGES = [12, 24, 36, 48, 60, 72] as const;
export type TargetVoltage = (typeof VOLTAGES)[number];

/** Paket Ah seçenekleri (hücre Ah'ı sabit; paralel sayısı buradan çıkar). */
export const PACK_AH_OPTIONS = [6, 12, 18, 24, 30, 36, 48, 60, 72, 96, 120] as const;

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
  /** Tutuculu dizilimde hücre başına adım (mm). */
  holderPitchMm: number;
  /** Tutucu eklediği toplam yükseklik (mm). */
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
    holderPitchMm: 20.3,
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
    holderPitchMm: 22.8,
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
    holderPitchMm: 33.8,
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
    holderPitchMm: 33.8,
    holderExtraHeightMm: 3,
    storeHref: `${storeBaseUrl}/lifepo4-piller`,
  },
];

export function getCell(key: CellKey): CellSpec {
  return CELLS.find((c) => c.key === key) ?? CELLS[0];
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
/** Tutuculu paket için çerçeve payı (her iki kenar toplamı, mm). */
const HOLDER_FRAME_MM = 2;
/** Çıplak paket için yalıtım/makaron payı (toplam, mm). */
const WRAP_MM = 1;

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Hücre başına adım (mm): tutuculuda tutucu pitch'i, tutucusuzda çap + pay. */
export function cellPitch(cell: CellSpec, holder: HolderMode): number {
  return holder === "holder"
    ? cell.holderPitchMm
    : cell.diameterMm + HOLDERLESS_GAP_MM;
}

export type PackInput = {
  voltage: TargetVoltage;
  packAh: number;
  cell: CellKey;
  holder: HolderMode;
  /** Fiziksel yerleşim [sütun, satır]; çarpımı hücre sayısına eşit olmalı. */
  grid?: readonly [number, number];
};

/** Hücre sayısının tam bölenlerinden oluşan yerleşimler (küçük × büyük). */
export function gridOptions(count: number): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 1; a * a <= count; a++) {
    if (count % a === 0) out.push([a, count / a]);
  }
  return out;
}

/** Elektriksel S×P dizilimine karşılık gelen varsayılan yerleşim. */
export function defaultGrid(series: number, parallel: number): [number, number] {
  return series <= parallel ? [series, parallel] : [parallel, series];
}

export type PackResult = {
  cell: CellSpec;
  chemistry: Chemistry;
  series: number;
  parallel: number;
  label: string; // ör. 3S4P
  cellCount: number;
  nominalV: number;
  chargeV: number;
  actualAh: number;
  energyWh: number;
  /** Net ölçü (mm): en (S yönü), boy (P yönü), yükseklik. */
  widthMm: number;
  lengthMm: number;
  heightMm: number;
  /** Fiziksel yerleşim: sütun × satır. */
  gridCols: number;
  gridRows: number;
  /** Hedef Ah tam karşılanmadıysa açıklama. */
  note: string | null;
};

export function calcPack(input: PackInput): PackResult {
  const cell = getCell(input.cell);
  const chem = CHEMISTRY_SPEC[cell.chemistry];
  const series = SERIES_TABLE[cell.chemistry][input.voltage];
  const parallel = Math.max(1, Math.ceil(input.packAh / cell.ah));
  const actualAh = parallel * cell.ah;
  const chargeV = Math.round(series * chem.chargeV * 100) / 100;

  const count = series * parallel;
  const [gridCols, gridRows] =
    input.grid && input.grid[0] * input.grid[1] === count
      ? input.grid
      : defaultGrid(series, parallel);
  const pitch = cellPitch(cell, input.holder);
  const margin = input.holder === "holder" ? HOLDER_FRAME_MM : WRAP_MM;
  const heightExtra =
    input.holder === "holder" ? cell.holderExtraHeightMm : NICKEL_MM * 2;

  return {
    cell,
    chemistry: cell.chemistry,
    series,
    parallel,
    label: `${series}S${parallel}P`,
    cellCount: series * parallel,
    nominalV: Math.round(series * chem.nominalV * 10) / 10,
    chargeV,
    actualAh,
    energyWh: Math.round(series * chem.nominalV * actualAh),
    widthMm: round1(gridCols * pitch + margin),
    lengthMm: round1(gridRows * pitch + margin),
    gridCols,
    gridRows,
    heightMm: round1(cell.lengthMm + heightExtra),
    note:
      actualAh !== input.packAh
        ? `Hedef ${input.packAh} Ah: ${cell.ah} Ah hücrelerle en yakın üst değer ${parallel} paralel = ${actualAh} Ah.`
        : null,
  };
}
