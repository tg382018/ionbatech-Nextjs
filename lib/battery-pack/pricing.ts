import type { HolderMode, PackResult } from "@/lib/battery-pack/pack";
import type { PackSettings } from "@/lib/battery-pack/settings";

/**
 * Maliyet ve fiyat hesabı (Excel "Reçete" ve "Sayfa2" sayfalarının karşılığı).
 * Tüm tutarlar USD; TL karşılıkları `settings.usdTry` ile çevrilir.
 */

export type CostLine = {
  key: string;
  label: string;
  /** Tutar (USD). */
  usd: number;
  /** Alt not (formül özeti vb.). */
  hint?: string;
};

export type PackPricing = {
  lines: CostLine[];
  /** Fire (USD). */
  fireUsd: number;
  /** Genel gider (USD). */
  overheadUsd: number;
  /** Toplam maliyet (USD). */
  costUsd: number;
  /** Web satış fiyatı (USD). */
  webUsd: number;
  /** Pazaryeri satış fiyatı (USD). */
  marketUsd: number;
  /** Net kâr web (USD) / pazaryeri (komisyon sonrası, USD). */
  profitWebUsd: number;
  profitMarketUsd: number;
  /** Liste fiyatı (Sayfa2): maliyet ve satış (USD). */
  listCostUsd: number;
  listSaleUsd: number;
  usdTry: number;
};

/** Hücre fiyat verisi tanımlı değilse null döner. */
export function calcPricing(
  result: PackResult,
  holder: HolderMode,
  settings: PackSettings
): PackPricing | null {
  const price = settings.cells[result.cell.key].price;
  if (!price) return null;

  const n = result.cellCount;
  const kdvli = price.costUsd * settings.kdv;

  const lines: CostLine[] = [
    {
      key: "cell",
      label: `Pil (${n} × ${kdvli.toFixed(2)} $)`,
      usd: n * kdvli,
    },
  ];

  let fireBase = 0;
  for (const r of settings.recipe) {
    // Tutucusuz pakette holder kalemi yok.
    if (r.key === "holder" && holder === "none") continue;
    const usd = r.fixed + r.perCell * n;
    lines.push({ key: r.key, label: r.label, usd });
    if (r.inFire) fireBase += usd;
  }

  lines.splice(1, 0, {
    key: "bms",
    label: "BMS",
    usd: settings.bmsTl / settings.bmsRate,
    hint: `${settings.bmsTl} TL / ${settings.bmsRate}`,
  });

  const fireUsd = settings.fireRate * fireBase;
  const overheadUsd =
    settings.overheadUsd + (price.overheadIncludesFire ? fireUsd : 0);

  const costUsd =
    lines.reduce((s, l) => s + l.usd, 0) + fireUsd + overheadUsd;
  const webUsd = costUsd * price.webMargin;
  const marketUsd = webUsd * price.marketMargin;

  const fireBack = price.overheadIncludesFire ? fireUsd : 0;
  const profitWebUsd = webUsd - costUsd + fireBack;
  const profitMarketUsd =
    marketUsd * (1 - price.commission) - costUsd + fireBack;

  const bmsList =
    result.actualAh <= settings.bmsListThresholdAh
      ? settings.bmsListSmallUsd
      : settings.bmsListLargeUsd;
  const listCostUsd = n * (kdvli + price.sarfUsd) + bmsList;
  const listSaleUsd = n * (kdvli + price.sarfUsd + price.profitUsd) + bmsList;

  return {
    lines: [
      ...lines,
      { key: "fire", label: "Fire", usd: fireUsd },
      { key: "overhead", label: "Genel gider", usd: overheadUsd },
    ],
    fireUsd,
    overheadUsd,
    costUsd,
    webUsd,
    marketUsd,
    profitWebUsd,
    profitMarketUsd,
    listCostUsd,
    listSaleUsd,
    usdTry: settings.usdTry,
  };
}
