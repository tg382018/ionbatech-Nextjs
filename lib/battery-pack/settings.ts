/**
 * Batarya paketi hesaplayıcı ayarları: birim fiyatlar, katsayılar, reçete
 * kalemleri ve ölçü parametreleri. Varsayılanlar "araç batarya fiyatları.xlsx"
 * dosyasından alındı. Admin panelden düzenlenir (Supabase'te saklanır).
 *
 * Bu dosya saf veri ve doğrulama içerir; hem sunucuda hem istemcide kullanılır.
 */

export type CellKey = "18650" | "21700" | "32700" | "32140" | "gf100" | "eve105";
export const CELL_KEYS: readonly CellKey[] = [
  "18650",
  "21700",
  "32700",
  "32140",
  "gf100",
  "eve105",
];

/** Reçetedeki doğrusal maliyet kalemi: sabit + hücre başı × adet (USD). */
export type RecipeLine = {
  key: string;
  label: string;
  fixed: number;
  perCell: number;
  /** Fire hesabına dahil mi? */
  inFire: boolean;
};

export type CellPriceSettings = {
  /** Hücre maliyeti (USD, KDV'siz). */
  costUsd: number;
  /** Sarf (USD / hücre) — liste fiyatında kullanılır. */
  sarfUsd: number;
  /** Kâr (USD / hücre) — liste fiyatında kullanılır. */
  profitUsd: number;
  /** Web satış katsayısı (maliyet × katsayı). */
  webMargin: number;
  /** Pazaryeri katsayısı (web fiyatı × katsayı). */
  marketMargin: number;
  /** Pazaryeri komisyonu (0,15 = %15). */
  commission: number;
  /** Excel'in 32140/33140 sayfasındaki gibi genel gider fireyi de içerir. */
  overheadIncludesFire: boolean;
};

export type CellSettings = {
  /** Tutuculu dizilimde hücre başına adım (mm). */
  holderPitchMm: number;
  /** Tutuculu net yükseklik [1 kat, 2 kat] (mm); boşsa hücre boyundan hesaplanır. */
  heightMm: [number, number] | null;
  /** Ağırlık: hücre başı gram + sabit gram; boşsa gösterilmez. */
  weight: { perCellG: number; baseG: number } | null;
  /** Fiyat verisi; boşsa fiyat hesaplanmaz. */
  price: CellPriceSettings | null;
};

export type PackSettings = {
  /** Dolar kuru (TL). */
  usdTry: number;
  /** KDV katsayısı (1,2 = %20). */
  kdv: number;
  /** Fire oranı. */
  fireRate: number;
  /** Genel gider (USD). */
  overheadUsd: number;
  /** BMS: TL fiyat / sabit kur (Excel: 2400/51). */
  bmsTl: number;
  bmsRate: number;
  /** Tutuculu paketin genişliğine eklenen pay (mm). */
  extraWidthMm: number;
  /** Liste fiyatı BMS bedeli: küçük / büyük paket (USD) ve eşik (Ah). */
  bmsListSmallUsd: number;
  bmsListLargeUsd: number;
  bmsListThresholdAh: number;
  recipe: RecipeLine[];
  cells: Record<CellKey, CellSettings>;
};

export const DEFAULT_PACK_SETTINGS: PackSettings = {
  usdTry: 50.9355,
  kdv: 1.2,
  fireRate: 0.1,
  overheadUsd: 20,
  bmsTl: 2400,
  bmsRate: 51,
  extraWidthMm: 25,
  bmsListSmallUsd: 35,
  bmsListLargeUsd: 70,
  bmsListThresholdAh: 30,
  recipe: [
    { key: "holder", label: "Holder", fixed: 0, perCell: 0.22, inFire: true },
    { key: "arpa", label: "Arpa kâğıdı", fixed: 1, perCell: 1 / 70, inFire: true },
    { key: "nikel", label: "Nikel", fixed: 1, perCell: 0.11, inFire: true },
    { key: "shirink", label: "Shirink", fixed: 2, perCell: 0.065, inFire: true },
    { key: "bant", label: "Bant", fixed: 1, perCell: 0.01, inFire: true },
    { key: "konnektor", label: "Konnektör", fixed: 1.5, perCell: 0, inFire: true },
    { key: "kablo", label: "Kablo", fixed: 2, perCell: 0.033, inFire: true },
    { key: "fr4", label: "FR4 / PP", fixed: 1, perCell: 0.07, inFire: false },
    { key: "paketleme", label: "Paketleme", fixed: 2, perCell: 0, inFire: true },
    { key: "kargo", label: "Kargo", fixed: 4, perCell: 1 / 40, inFire: false },
    { key: "iscilik", label: "İşçilik", fixed: 0, perCell: 0.5, inFire: true },
  ],
  cells: {
    "18650": { holderPitchMm: 20.3, heightMm: null, weight: null, price: null },
    "21700": { holderPitchMm: 22.8, heightMm: null, weight: null, price: null },
    "32700": {
      holderPitchMm: 36,
      heightMm: [80, 150],
      weight: { perCellG: 150, baseG: 300 },
      price: {
        costUsd: 2.3,
        sarfUsd: 0.82,
        profitUsd: 0.86,
        webMargin: 1.15,
        marketMargin: 1.12,
        commission: 0.15,
        overheadIncludesFire: false,
      },
    },
    // Excel'de bu hücre "33140" olarak hesaplanıyor; ürün adı 32140.
    "32140": {
      holderPitchMm: 36,
      heightMm: [150, 290],
      weight: { perCellG: 315, baseG: 500 },
      price: {
        costUsd: 5.5,
        sarfUsd: 1.1,
        profitUsd: 1.3,
        webMargin: 1.15,
        marketMargin: 1.15,
        commission: 0.15,
        overheadIncludesFire: true,
      },
    },
    // Prizmatik hücreler tutucu aralığı kullanmaz. Ağırlık hücre katalog değeridir.
    gf100: { holderPitchMm: 50, heightMm: null, weight: { perCellG: 2300, baseG: 600 }, price: null },
    eve105: {
      holderPitchMm: 38.4,
      heightMm: null,
      weight: { perCellG: 1980, baseG: 600 },
      price: null,
    },
  },
};

function num(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function mergePrice(
  raw: unknown,
  base: CellPriceSettings | null
): CellPriceSettings | null {
  if (raw === null) return null;
  if (!isObj(raw)) return base;
  const b: CellPriceSettings = base ?? {
    costUsd: 0,
    sarfUsd: 0,
    profitUsd: 0,
    webMargin: 1.15,
    marketMargin: 1.12,
    commission: 0.15,
    overheadIncludesFire: false,
  };
  return {
    costUsd: num(raw.costUsd, b.costUsd),
    sarfUsd: num(raw.sarfUsd, b.sarfUsd),
    profitUsd: num(raw.profitUsd, b.profitUsd),
    webMargin: num(raw.webMargin, b.webMargin),
    marketMargin: num(raw.marketMargin, b.marketMargin),
    commission: num(raw.commission, b.commission),
    overheadIncludesFire: bool(raw.overheadIncludesFire, b.overheadIncludesFire),
  };
}

function mergeCell(raw: unknown, base: CellSettings): CellSettings {
  if (!isObj(raw)) return base;
  let heightMm = base.heightMm;
  if (raw.heightMm === null) heightMm = null;
  else if (Array.isArray(raw.heightMm) && raw.heightMm.length === 2) {
    heightMm = [
      num(raw.heightMm[0], base.heightMm?.[0] ?? 0),
      num(raw.heightMm[1], base.heightMm?.[1] ?? 0),
    ];
  }
  let weight = base.weight;
  if (raw.weight === null) weight = null;
  else if (isObj(raw.weight)) {
    weight = {
      perCellG: num(raw.weight.perCellG, base.weight?.perCellG ?? 0),
      baseG: num(raw.weight.baseG, base.weight?.baseG ?? 0),
    };
  }
  return {
    holderPitchMm: num(raw.holderPitchMm, base.holderPitchMm),
    heightMm,
    weight,
    price: "price" in raw ? mergePrice(raw.price, base.price) : base.price,
  };
}

/**
 * Veritabanından gelen (güvenilmeyen) JSON'u varsayılanlarla birleştirir.
 * Sayı olmayan veya eksik alanlar varsayılana düşer.
 */
export function mergePackSettings(raw: unknown): PackSettings {
  const d = DEFAULT_PACK_SETTINGS;
  if (!isObj(raw)) return d;

  const recipeRaw = Array.isArray(raw.recipe) ? raw.recipe : [];
  const recipe = d.recipe.map((line) => {
    const r = recipeRaw.find((x) => isObj(x) && x.key === line.key);
    if (!isObj(r)) return line;
    return {
      ...line,
      fixed: num(r.fixed, line.fixed),
      perCell: num(r.perCell, line.perCell),
      inFire: bool(r.inFire, line.inFire),
    };
  });

  const cellsRaw = isObj(raw.cells) ? raw.cells : {};
  const cells = Object.fromEntries(
    CELL_KEYS.map((k) => [k, mergeCell(cellsRaw[k], d.cells[k])])
  ) as Record<CellKey, CellSettings>;

  return {
    usdTry: num(raw.usdTry, d.usdTry),
    kdv: num(raw.kdv, d.kdv),
    fireRate: num(raw.fireRate, d.fireRate),
    overheadUsd: num(raw.overheadUsd, d.overheadUsd),
    bmsTl: num(raw.bmsTl, d.bmsTl),
    bmsRate: num(raw.bmsRate, d.bmsRate) || d.bmsRate,
    extraWidthMm: num(raw.extraWidthMm, d.extraWidthMm),
    bmsListSmallUsd: num(raw.bmsListSmallUsd, d.bmsListSmallUsd),
    bmsListLargeUsd: num(raw.bmsListLargeUsd, d.bmsListLargeUsd),
    bmsListThresholdAh: num(raw.bmsListThresholdAh, d.bmsListThresholdAh),
    recipe,
    cells,
  };
}
