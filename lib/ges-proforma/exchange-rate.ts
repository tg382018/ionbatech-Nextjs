import "server-only";

export type UsdRate = { value: number; date: string };

/** TCMB günlük bülteni, USD efektif satış (Excel'deki Sayfa4!E2). */
export async function fetchUsdRate(): Promise<UsdRate | null> {
  try {
    const res = await fetch("https://www.tcmb.gov.tr/kurlar/today.xml", {
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const xml = await res.text();
    const block = /<Currency[^>]*CurrencyCode="USD"[^>]*>([\s\S]*?)<\/Currency>/.exec(xml)?.[1];
    const value = Number(/<BanknoteSelling>([\d.]+)</.exec(block ?? "")?.[1]);
    const date = /Tarih="([\d.]+)"/.exec(xml)?.[1] ?? "";
    return value > 0 ? { value, date } : null;
  } catch {
    return null;
  }
}
