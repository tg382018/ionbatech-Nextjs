import { getPublishedPosts } from "@/lib/blog-data";
import { company, storeBaseUrl } from "@/lib/constants";
import { faqGroups } from "@/lib/faq";
import { siteUrl } from "@/lib/seo";

export const revalidate = 3600;

/** Yapay zekâ arama araçları için siteyi özetleyen düz metin (llmstxt.org biçimi). */
export async function GET() {
  const posts = await getPublishedPosts();

  const lines = [
    "# IonBATech",
    "",
    "> Kayseri merkezli enerji mühendisliği firması. LiFePO₄ batarya paketleri tasarlar ve üretir; güneş enerjisi, enerji depolama, inverter, tarımsal solar sulama ve elektrikli araç şarj sistemleri kurar ve satar. Türkiye genelinde hizmet verir.",
    "",
    `Şirket: ${company.legalName}. Adres: ${company.address}. Telefon: ${company.phone}. E-posta: ${company.email}. MERSİS: ${company.mersis}.`,
    "Garanti: aksi belirtilmedikçe ürünler 2 yıl garantilidir. Standart ürünlerde 14 gün cayma hakkı vardır; ölçüye veya isteğe özel üretilen ürünlerde cayma hakkı yoktur.",
    "",
    "## Ana sayfalar",
    `- [Ana sayfa](${siteUrl}/): hizmetler, batarya paketi üretim süreci ve çözümler`,
    `- [Sıkça sorulan sorular](${siteUrl}/sss): güneş paneli, batarya, inverter, kurulum, garanti ve iade`,
    `- [Tüketim ve tasarruf hesaplayıcısı](${siteUrl}/quiz): cihazlara göre enerji ihtiyacı tahmini`,
    `- [İletişim ve şirket bilgileri](${siteUrl}/iletisim)`,
    "",
    "## Mağaza (aynı şirket)",
    `- [Online mağaza](${storeBaseUrl}/): batarya, inverter, güneş paneli, solar paket, sulama ve şarj ürünleri`,
    `- [Bataryalar](${storeBaseUrl}/bataryalar)`,
    `- [İnverterler](${storeBaseUrl}/inverterler)`,
    `- [Güneş panelleri](${storeBaseUrl}/gunes-panelleri)`,
    `- [Solar paket sistemler](${storeBaseUrl}/solar-paket-sistemler)`,
    `- [Tarımsal sulama sistemleri](${storeBaseUrl}/tarimsal-sulama-sistemleri)`,
    `- [Teslimat, iade ve garanti](${storeBaseUrl}/teslimat-ve-iade)`,
    "",
    "## Blog",
    ...posts.map((p) => `- [${p.title}](${siteUrl}/blog/${p.slug}): ${p.excerpt}`),
    "",
    "## Sık sorulan sorular (özet)",
    ...faqGroups.flatMap((g) => g.items.map((i) => `- ${i.question} ${i.answer}`)),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
