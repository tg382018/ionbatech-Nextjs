"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { brandName, contactHref, solarCalculatorHref, storeBaseUrl } from "@/lib/constants";

const navLink =
  "hidden rounded-full px-3 py-1.5 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white md:inline";

/** Sabit üst çubuk; kaydırınca cam efektli kapsüle dönüşür. */
export function YeniHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-[clamp(0.75rem,3vw,2.5rem)] pt-3">
      <div
        className={`mx-auto flex items-center justify-between rounded-full px-[clamp(0.9rem,2.4vw,1.6rem)] py-2.5 text-white transition-[background-color,border-color,box-shadow,backdrop-filter] duration-500 ${
          scrolled
            ? "border border-white/12 bg-[#0a1030]/45 shadow-[0_20px_60px_-30px_rgba(0,0,0,0.8)] backdrop-blur-xl backdrop-saturate-150"
            : "border border-transparent bg-transparent"
        }`}
      >
        <Link
          href="/yeni"
          className="group pointer-events-auto relative block h-[clamp(1.75rem,3.4vw,2.25rem)] aspect-[1263/240] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {/* Eski logonun koyu zemin sürümü (aynı simge ve harfler; gri yazı açık tona çekildi). */}
          <Image
            src="/logo-yeni.webp"
            alt={brandName}
            fill
            priority
            sizes="(max-width: 640px) 150px, 190px"
            className="object-contain object-left drop-shadow-[0_0_14px_rgba(110,200,40,0.28)] transition-[filter] duration-500 group-hover:drop-shadow-[0_0_20px_rgba(130,220,60,0.5)]"
          />
        </Link>
        <nav aria-label="Ana gezinme" className="pointer-events-auto flex items-center gap-1 text-sm">
          <a href="#gun" className={navLink}>Enerji günü</a>
          <a href="#uretim" className={navLink}>Üretim</a>
          <a href="#cozumler" className={navLink}>Çözümler</a>
          <Link href={solarCalculatorHref} className={navLink}>Hesaplayıcı</Link>
          <a href={storeBaseUrl} className={navLink}>Mağaza</a>
          <a
            href={contactHref}
            className="ml-2 rounded-full bg-white px-4 py-1.5 font-semibold text-[#0c1230] transition-transform hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Teklif al
          </a>
        </nav>
      </div>
    </header>
  );
}
