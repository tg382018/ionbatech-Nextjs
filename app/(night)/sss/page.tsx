import type { Metadata } from "next";
import Link from "next/link";

import { Container } from "@/components/layout/container";
import { JsonLd } from "@/components/seo/site-json-ld";
import { NightFooter } from "@/components/yeni/night-footer";
import { contactHref, solarCalculatorHref, storeBaseUrl } from "@/lib/constants";
import { faqGroups, faqStoreLinks } from "@/lib/faq";

const description =
  "Güneş paneli sistemleri, LiFePO₄ batarya, inverter seçimi, kurulum, garanti ve iade hakkında sık sorulan sorular ve kısa yanıtlar.";

export const metadata: Metadata = {
  title: "Sıkça sorulan sorular: güneş enerjisi, batarya ve inverter",
  description,
  alternates: { canonical: "/sss" },
  openGraph: { url: "/sss", title: "Sıkça sorulan sorular | IonBATech", description, images: "/opengraph-image" },
};

export default function FaqPage() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqGroups.flatMap((g) =>
      g.items.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      }))
    ),
  };

  return (
    <>
      <JsonLd data={faqLd} />
      <main className="min-h-svh pb-20 pt-24 sm:pt-28">
        <Container>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">SSS</p>
          <h1 className="mt-4 max-w-3xl font-[family-name:var(--font-yeni-serif)] text-[clamp(2.4rem,5.5vw,4.4rem)] font-normal leading-[1] text-foreground">
            Sıkça sorulan sorular
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground">{description}</p>

          <nav aria-label="Konular" className="mt-8 flex flex-wrap gap-2 text-sm">
            {faqGroups.map((g) => (
              <a
                key={g.id}
                href={`#${g.id}`}
                className="rounded-full border border-white/15 px-4 py-1.5 text-white/75 hover:border-primary/50 hover:text-white"
              >
                {g.title}
              </a>
            ))}
          </nav>

          <div className="mt-12 max-w-3xl space-y-14">
            {faqGroups.map((g) => (
              <section key={g.id} id={g.id} className="scroll-mt-28">
                <h2 className="text-2xl font-semibold text-white">{g.title}</h2>
                <div className="mt-5 divide-y divide-white/10 border-y border-white/10">
                  {g.items.map((item) => (
                    <details key={item.id} id={item.id} className="group py-4">
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-base font-medium text-white marker:hidden">
                        <h3>{item.question}</h3>
                        <span aria-hidden className="mt-1 text-primary transition-transform group-open:rotate-45">+</span>
                      </summary>
                      <p className="mt-3 leading-relaxed text-white/75">{item.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-14 max-w-3xl rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-sm text-white/75">
            <p className="font-semibold text-white">Sorunuzun yanıtı burada yok mu?</p>
            <p className="mt-2">
              <a href={contactHref} className="text-primary underline">WhatsApp</a> üzerinden yazabilir,{" "}
              <Link href={solarCalculatorHref} className="text-primary underline">tüketim hesaplayıcısıyla</Link>{" "}
              ön tahmin alabilir veya{" "}
              <a href={storeBaseUrl} className="text-primary underline">mağazadaki ürünleri</a> inceleyebilirsiniz.
              Teslimat ve iade koşullarının tamamı{" "}
              <a href={faqStoreLinks.delivery} className="text-primary underline">bu sayfadadır</a>.
            </p>
          </div>
        </Container>
      </main>
      <NightFooter />
    </>
  );
}
