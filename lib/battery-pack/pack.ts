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
export type CellForm = "cylindrical" | "prismatic";
export type HolderMode = "holder" | "none";
export type Layers = 1 | 2;

export const VOLTAGES = [12, 24, 36, 48, 60, 72] as const;
export type TargetVoltage = (typeof VOLTAGES)[number];

const MAX_PACK_AH = 120;

type CellSpecBase = {
  key: CellKey;
  label: string;
  chemistry: Chemistry;
  /** Hücre kapasitesi (Ah) — sabit. */
  ah: number;
  /** Silindirikte boy, prizmatikte yükseklik (mm). */
  lengthMm: number;
  /** Tutucu eklediği toplam yükseklik (mm) — ayarlarda yükseklik yoksa kullanılır. */
  holderExtraHeightMm: number;
  /** Mağaza kategori adresi (hücre). */
  storeHref: string;
};

export type CellSpec = CellSpecBase &
  (
    | {
        form: "cylindrical";
        /** Hücre çapı (mm). */
        diameterMm: number;
      }
    | {
        form: "prismatic";
        /** İstif yönündeki kalınlık (mm). */
        thicknessMm: number;
        /** Geniş yüz (mm). */
        faceMm: number;
      }
  );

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
    form: "cylindrical",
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
    form: "cylindrical",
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
    form: "cylindrical",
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
    form: "cylindrical",
    ah: 15,
    diameterMm: 32.5,
    lengthMm: 140.5,
    holderExtraHeightMm: 3,
    storeHref: `${storeBaseUrl}/lifepo4-piller`,
  },
  {
    key: "gf100",
    label: "Ganfeng 100",
    form: "prismatic",
    chemistry: "lifepo4",
    ah: 100,
    thicknessMm: 48,
    faceMm: 173.9,
    lengthMm: 132.2,
    holderExtraHeightMm: 0,
    storeHref: "https://hdapower.com/urun/ganfeng-3-2v-100-ah/",
  },
  {
    key: "eve105",
    label: "EVE 105",
    form: "prismatic",
    chemistry: "lifepo4",
    ah: 105,
    thicknessMm: 36.35,
    faceMm: 130.3,
    lengthMm: 200.5,
    holderExtraHeightMm: 0,
    storeHref: "https://hdapower.com/urun/eve-3-2v-105-ah-lifepo4/",
  },
];

export function getCell(key: CellKey): CellSpec {
  return CELLS.find((c) => c.key === key) ?? CELLS[0];
}

/** Paket kapasitesi, seçilen hücrenin Ah değeri kadar artar. */
export function packAhOptions(key: CellKey): number[] {
  const cell = getCell(key);
  const maxAh = cell.form === "prismatic" ? cell.ah * 8 : MAX_PACK_AH;
  return Array.from(
    { length: Math.floor(maxAh / cell.ah) },
    (_, index) => (index + 1) * cell.ah
  );
}

/** Hedef voltaja karşılık gelen standart seri hücre sayıları. */
const SERIES_TABLE: Record<Chemistry, Record<TargetVoltage, number>> = {
  "li-ion": { 12: 3, 24: 7, 36: 10, 48: 13, 60: 16, 72: 20 },
  lifepo4: { 12: 4, 24: 8, 36: 12, 48: 16, 60: 20, 72: 24 },
};

/** Çıplak hücre dizilimi için hücreler arası pay (yalıtım / makaron), mm. */
const HOLDERLESS_GAP_MM = 0.6;
/** Prizmatik hücreler arasındaki separatör (mm). */
export const PRISMATIC_SEPARATOR_MM = 1;
/** Prizmatik paketin yüksekliğine eklenen pay (kapak / bara), mm. */
const PRISMATIC_HEIGHT_EXTRA_MM = 20;
/** Prizmatik paketin önüne eklenen pay (BMS), mm. Boy ölçüsüne eklenir. */
const PRISMATIC_FRONT_EXTRA_MM = 30;
/** Nikel şerit kalınlığı (mm) — iki uçta. */
const NICKEL_MM = 0.15;
/** Çıplak paket için yalıtım/makaron payı (toplam, mm). */
const WRAP_MM = 1;

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Yerleşim adımı (mm). Prizmatikte X kalınlık, Z geniş yüz yönüdür. */
export function cellFootprint(
  cell: CellSpec,
  holder: HolderMode,
  settings: PackSettings = DEFAULT_PACK_SETTINGS
): { pitchX: number; pitchZ: number } {
  if (cell.form === "prismatic") {
    return {
      pitchX: cell.thicknessMm + PRISMATIC_SEPARATOR_MM,
      pitchZ: cell.faceMm + PRISMATIC_SEPARATOR_MM,
    };
  }
  const pitch =
    holder === "holder"
      ? settings.cells[cell.key].holderPitchMm
      : cell.diameterMm + HOLDERLESS_GAP_MM;
  return { pitchX: pitch, pitchZ: pitch };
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
  /** Hücre merkezleri arasındaki adım (mm). */
  pitchXMm: number;
  pitchZMm: number;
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
  const { pitchX, pitchZ } = cellFootprint(cell, input.holder, settings);
  const holder = cell.form === "cylindrical" && input.holder === "holder";

  const between = (count: number) => Math.max(0, count - 1) * PRISMATIC_SEPARATOR_MM;
  const widthMm = round1(
    cell.form === "prismatic"
      ? gridCols * cell.thicknessMm + between(gridCols)
      : gridCols * pitchX + (holder ? settings.extraWidthMm : WRAP_MM)
  );
  const lengthMm = round1(
    cell.form === "prismatic"
      ? gridRows * cell.faceMm + between(gridRows) + PRISMATIC_FRONT_EXTRA_MM
      : gridRows * pitchZ + (holder ? 0 : WRAP_MM)
  );
  const heightMm = round1(
    cell.form === "prismatic"
      ? layers * cell.lengthMm + between(layers) + PRISMATIC_HEIGHT_EXTRA_MM
      : holder && cs.heightMm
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
    pitchXMm: pitchX,
    pitchZMm: pitchZ,
    note:
      actualAh !== input.packAh
        ? `Hedef ${input.packAh} Ah: ${cell.ah} Ah hücrelerle en yakın üst değer ${parallel} paralel = ${actualAh} Ah.`
        : null,
  };
}
