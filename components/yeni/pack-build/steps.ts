/**
 * "Hücreden pakete" bölümünün adımları ve kaydırma zaman çizelgesi.
 * Saf veri: hem WebGL sahnesi hem metin katmanı aynı çizelgeyi kullanır.
 */

export type PackStep = {
  key: "cell" | "match" | "weld" | "bms" | "test";
  label: string;
  title: string;
  body: string;
};

export const PACK_STEPS: readonly PackStep[] = [
  {
    key: "cell",
    label: "Hücre",
    title: "Her paket tek bir hücreyle başlar.",
    body: "18650'den 32140'a, prizmatik LiFePO₄'e kadar: kullanım senaryosuna göre doğru hücreyi seçiyoruz.",
  },
  {
    key: "match",
    label: "Eşleştirme",
    title: "Eşleşen hücreler, dengeli paket.",
    body: "Hücreler voltaj ve iç dirence göre gruplanır, holder içinde seri–paralel düzende dizilir.",
  },
  {
    key: "weld",
    label: "Kaynak",
    title: "Nikel şerit, nokta kaynak.",
    body: "Her bağlantı nokta kaynakla yapılır. Akım yolu kısa, ısınma düşük tutulur.",
  },
  {
    key: "bms",
    label: "BMS",
    title: "Paketin beyni yerine oturur.",
    body: "BMS her hücre grubunu izler; aşırı şarj, derin deşarj, aşırı akım ve sıcaklığa karşı korur.",
  },
  {
    key: "test",
    label: "Test",
    title: "Kapanır, test edilir, yola çıkar.",
    body: "Arpa kâğıdı, FR4 ve shirink ile yalıtılan paket teste girer; geçen paket etiketlenip paketlenir.",
  },
];

export const STEP_COUNT = PACK_STEPS.length;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Bölüm ilerlemesini (0..1) aktif adıma ve adım içi ilerlemeye (0..1) çevirir. */
export function stepAt(progress: number): { index: number; local: number } {
  const scaled = clamp01(progress) * STEP_COUNT;
  const index = Math.min(STEP_COUNT - 1, Math.floor(scaled));
  return { index, local: clamp01(scaled - index) };
}

/** Belirli bir adımın [0..1] içindeki tamamlanma oranı (önceki adımlar 1, sonrakiler 0). */
export function stepProgress(progress: number, index: number): number {
  return clamp01(clamp01(progress) * STEP_COUNT - index);
}
