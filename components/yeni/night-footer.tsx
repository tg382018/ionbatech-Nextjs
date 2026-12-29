import Link from "next/link";

import { CookiePreferencesButton } from "@/components/analytics/analytics-consent";
import { brandName, company, footerContent, googleReviewsUrl, instagramUrl, legalLinks, solarCalculatorHref, storeBaseUrl } from "@/lib/constants";

/** Koyu temalı alt bilgi gövdesi (ana sayfa kapanışı ve iç sayfalar için ortak). */
export function NightFooterBody() {
  return (
      <div className="bg-[#0c1230] px-[clamp(1.25rem,6vw,6rem)] pb-10 pt-6">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <p className="font-[family-name:var(--font-yeni-serif)] text-3xl">{brandName}</p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/60">{footerContent.tagline}</p>
          </div>
          <div>
            <p className="text-sm font-semibold">Keşfet</p>
            <ul className="mt-3 space-y-2 text-sm text-white/65">
              <li><Link href="/#cozumler" className="hover:text-white">Çözümler</Link></li>
              <li><Link href={solarCalculatorHref} className="hover:text-white">Tasarruf hesaplayıcı</Link></li>
              <li><Link href="/blog" className="hover:text-white">Blog</Link></li>
              <li><Link href="/sss" className="hover:text-white">Sıkça sorulan sorular</Link></li>
              <li><a href={storeBaseUrl} className="hover:text-white">Mağaza</a></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">{footerContent.contact.title}</p>
            <ul className="mt-3 space-y-2 text-sm text-white/65">
              {footerContent.contact.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
              <li><a href={instagramUrl} className="hover:text-white" rel="me noopener">Instagram</a></li>
              <li><a href={googleReviewsUrl} className="hover:text-white" rel="noopener" target="_blank">Google yorumlarımız</a></li>
            </ul>
          </div>
        </div>
        <nav aria-label="Yasal bilgiler" className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/10 pt-5 text-xs text-white/65">
          {legalLinks.map((l) => (
            <a key={l.href} href={l.href} className="hover:text-white">{l.label}</a>
          ))}
          <CookiePreferencesButton className="hover:text-white" />
        </nav>
        <p className="mt-4 text-xs text-white/45">{company.legalName} · MERSİS {company.mersis}</p>
        <p className="mt-1 text-xs text-white/45">{footerContent.legal}</p>
      </div>
  );
}

/** İç sayfalar (blog, hesaplayıcı) için tam alt bilgi. */
export function NightFooter() {
  return (
    <footer id="iletisim" className="border-t border-white/10">
      <NightFooterBody />
    </footer>
  );
}
