/**
 * Paket içi seri grup / kutup yönü eşlemesi (3D görünüm ve 2D hücre haritası ortak kullanır).
 *
 * Varsayılan dizilim: hücreler katman → satır → sütun sırasıyla numaralanır ve
 * her ardışık `parallel` hücre bir seri grubu (1S, 2S, …) oluşturur.
 * Komşu gruplar ters yönde dizilir (nikel şeritle seri bağlanabilsin diye),
 * yani üst yüzde + ve − dönüşümlü gelir.
 */

/** Hücrenin yerleşim sırası (0'dan) → seri grup indeksi (0'dan). */
export function cellGroup(index: number, parallel: number): number {
  return Math.floor(index / Math.max(1, parallel));
}

/** Grup için üst yüzün kutbu: çift gruplar + yukarı, tek gruplar − yukarı. */
export function groupTopPolarity(group: number): "+" | "-" {
  return group % 2 === 0 ? "+" : "-";
}

/** Gruplar için ayırt edilebilir renk (altın açı ile dağıtılmış ton). */
export function groupColor(group: number, lightness = 48): string {
  return `hsl(${Math.round((group * 137.508) % 360)} 62% ${lightness}%)`;
}

export const POLARITY_COLOR = { "+": "#dc2626", "-": "#2563eb" } as const;
