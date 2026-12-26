export type CatalogItem = {
  id: number;
  source: string;
  category: string;
  code: string;
  name: string;
  unit: string;
  /** İskonto uygulanmış, KDV hariç USD */
  price: number;
};

/** Türkçe harf ve büyük/küçük farkını yok sayan arama metni. */
export const fold = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Güneş paneli satırı mı? "Panel Set Kurulum Malzemeleri" gibi satırlar sayılmaz. */
export function isPanelName(name: string): boolean {
  const n = fold(name);
  return (
    n.includes("panel") &&
    !/kurulum|malzeme|montaj|\bset|kablo|baglanti|konstr|pompa|driver|surucu|pano\b/.test(n)
  );
}

export function searchCatalog(items: CatalogItem[], source: string, query: string) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return items.filter((i) => {
    if (source && i.source !== source) return false;
    if (words.length === 0) return true;
    const text = fold(`${i.name} ${i.code} ${i.category} ${i.source}`);
    return words.every((w) => text.includes(w));
  });
}
