const two = new Intl.NumberFormat("tr-TR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const fmt = (n: number) => two.format(n);
export const usd = (n: number) => `$ ${two.format(n)}`;
export const tl = (n: number) => `₺ ${two.format(n)}`;

/**
 * Türkçe sayı girişi: "2.700,50" ve "2700.5" kabul edilir.
 * grouped: "2.700" binlik ayraç sayılır; kur ve kâr oranı gibi alanlarda kapatılır.
 */
export function parseTr(text: string, grouped = true): number | null {
  const t = text.replace(/[\s₺$]/g, "");
  if (t === "") return 0;
  let s = t;
  if (t.includes(",")) s = t.replace(/\./g, "").replace(",", ".");
  else if (grouped && /^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) s = t.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
