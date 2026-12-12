import Link from "next/link";

import { brandName, contactHref, solarCalculatorHref, storeBaseUrl } from "@/lib/constants";

/** Sabit üst çubuk; sayfa boyunca koyu zemin üzerinde beyaz metin. */
export function YeniHeader() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50">
      <div className="flex items-center justify-between px-[clamp(1.25rem,6vw,6rem)] py-5 text-white">
        <Link
          href="/yeni"
          className="pointer-events-auto font-[family-name:var(--font-yeni-serif)] text-2xl leading-none tracking-tight"
        >
          {brandName}
        </Link>
        <nav aria-label="Ana gezinme" className="pointer-events-auto flex items-center gap-5 text-sm sm:gap-7">
          <a href="#cozumler" className="hidden hover:underline underline-offset-4 md:inline">Çözümler</a>
          <Link href={solarCalculatorHref} className="hidden hover:underline underline-offset-4 md:inline">Hesaplayıcı</Link>
          <Link href="/blog" className="hidden hover:underline underline-offset-4 md:inline">Blog</Link>
          <a href={storeBaseUrl} className="hidden hover:underline underline-offset-4 md:inline">Mağaza</a>
          <a
            href={contactHref}
            className="rounded-full border border-white px-4 py-1.5 font-medium transition-colors hover:bg-white hover:text-black"
          >
            Teklif al
          </a>
        </nav>
      </div>
    </header>
  );
}
