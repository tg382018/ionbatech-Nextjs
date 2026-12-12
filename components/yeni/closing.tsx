import Link from "next/link";

import { brandName, contactHref, ctaSection, footerContent, solarCalculatorHref, storeBaseUrl } from "@/lib/constants";

/** Sayfayı şafakla kapatır: gün yeniden başlıyor. */
export function Closing() {
  return (
    <footer id="iletisim">
      <div className="relative overflow-hidden bg-gradient-to-b from-[#060a1c] via-[#2a2a66] to-[#c4527a] px-[clamp(1.25rem,6vw,6rem)] pb-[clamp(10rem,30svh,18rem)] pt-[clamp(5rem,14svh,10rem)]">
        <h2 className="max-w-[16em] font-[family-name:var(--font-yeni-serif)] text-[clamp(2.6rem,6.4vw,5.8rem)] leading-[0.98] tracking-[-0.01em]">
          {ctaSection.title}
        </h2>
        <p className="mt-6 max-w-xl text-[clamp(1rem,1.2vw,1.15rem)] leading-relaxed text-white/85">{ctaSection.subtitle}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
          <a href={contactHref} className="rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#0c1230] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Teklif al
          </a>
          <Link href={solarCalculatorHref} className="text-sm font-medium underline decoration-white/50 underline-offset-4 hover:decoration-white">
            Tüketimimi hesapla
          </Link>
        </div>
        {/* Doğan güneş */}
        <div aria-hidden className="pointer-events-none absolute bottom-0 left-1/2 size-[min(70vw,34rem)] -translate-x-1/2 translate-y-[55%] rounded-full bg-[#ffcf7a] shadow-[0_0_160px_60px_rgba(255,170,90,0.55)]" />
        <svg aria-hidden viewBox="0 0 1440 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[clamp(4rem,10svh,7rem)] w-full">
          <path fill="#0c1230" d="M0 70 C 240 20, 460 80, 720 50 S 1180 10, 1440 60 L1440 120 L0 120 Z" />
        </svg>
      </div>
      <div className="bg-[#0c1230] px-[clamp(1.25rem,6vw,6rem)] pb-10 pt-6">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <p className="font-[family-name:var(--font-yeni-serif)] text-3xl">{brandName}</p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/60">{footerContent.tagline}</p>
          </div>
          <div>
            <p className="text-sm font-semibold">Keşfet</p>
            <ul className="mt-3 space-y-2 text-sm text-white/65">
              <li><a href="#cozumler" className="hover:text-white">Çözümler</a></li>
              <li><Link href={solarCalculatorHref} className="hover:text-white">Tasarruf hesaplayıcı</Link></li>
              <li><Link href="/blog" className="hover:text-white">Blog</Link></li>
              <li><a href={storeBaseUrl} className="hover:text-white">Mağaza</a></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">{footerContent.contact.title}</p>
            <ul className="mt-3 space-y-2 text-sm text-white/65">
              {footerContent.contact.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-10 border-t border-white/10 pt-5 text-xs text-white/45">{footerContent.legal}</p>
      </div>
    </footer>
  );
}
