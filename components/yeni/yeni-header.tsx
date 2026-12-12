"use client";

import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import {
  ArrowUpRight,
  BatteryCharging,
  Calculator,
  ChevronDown,
  Droplets,
  Newspaper,
  PlugZap,
  Sun,
  Warehouse,
  Zap,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  brandName,
  contactHref,
  solarCalculatorHref,
  solutionsSection,
  storeBaseUrl,
  type SolutionIconKey,
} from "@/lib/constants";

const SOLUTION_ICONS: Record<SolutionIconKey, LucideIcon> = {
  battery: BatteryCharging,
  storage: Warehouse,
  inverter: Zap,
  solar: Sun,
  irrigation: Droplets,
  ev: PlugZap,
};

type NavItem = { key: string; label: string; href: string; external?: boolean; mega?: boolean };

const NAV: NavItem[] = [
  { key: "gun", label: "Enerji günü", href: "/#gun" },
  { key: "uretim", label: "Üretim", href: "/#uretim" },
  { key: "cozumler", label: "Çözümler", href: "/#cozumler", mega: true },
  { key: "hesaplayici", label: "Hesaplayıcı", href: solarCalculatorHref },
  { key: "blog", label: "Blog", href: "/blog" },
  { key: "magaza", label: "Mağaza", href: storeBaseUrl, external: true },
];

const SECTION_IDS = ["gun", "uretim", "cozumler"] as const;
const EASE = [0.22, 1, 0.36, 1] as const;

/** Sayfada hangi nav öğesinin etkin olduğunu bulur (rota + kaydırma konumu). */
function useActiveKey(pathname: string) {
  const [section, setSection] = useState<string | null>(null);

  useEffect(() => {
    if (pathname !== "/") return;
    const els = SECTION_IDS.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setSection(e.target.id);
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  if (pathname.startsWith("/blog")) return "blog";
  if (pathname.startsWith("/quiz")) return "hesaplayici";
  return section;
}

/** Sabit, cam efektli kapsül header: açılır çözüm paneli, mobil akordeon menü ve kaydırma ilerleme çizgisi. */
export function YeniHeader() {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const active = useActiveKey(pathname);

  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mega, setMega] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [mobileSolutions, setMobileSolutions] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const lastY = useRef(0);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });

  const closeAll = useCallback(() => {
    setMega(false);
    setMobile(false);
    setMobileSolutions(false);
  }, []);

  // Rota değişince menüleri kapat.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    closeAll();
  }, [pathname, closeAll]);

  // Kaydırma: kapsül efekti + aşağı inerken gizle, yukarı çıkarken göster.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      const delta = y - lastY.current;
      if (Math.abs(delta) > 8) {
        setHidden(delta > 0 && y > 320);
        lastY.current = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Dışarı tıklama / Escape.
  useEffect(() => {
    if (!mega && !mobile) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) closeAll();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [mega, mobile, closeAll]);

  const openMega = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setMega(true);
  };
  const scheduleCloseMega = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setMega(false), 140);
  };

  const open = mega || mobile;
  const solid = scrolled || open;

  return (
    <motion.header
      initial={reduce ? false : { y: -24, opacity: 0 }}
      animate={{ y: hidden && !open ? "-130%" : 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: EASE }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 px-[clamp(0.6rem,3vw,2.5rem)] pt-3"
    >
      <div ref={rootRef} className="pointer-events-auto relative mx-auto max-w-[78rem]">
        <div
          className={`relative flex items-center justify-between gap-3 overflow-hidden rounded-[1.75rem] px-[clamp(0.85rem,2vw,1.4rem)] py-2.5 text-white transition-[background-color,border-color,box-shadow,backdrop-filter] duration-500 ${
            solid
              ? "border border-white/12 bg-[#0a1030]/60 shadow-[0_24px_70px_-30px_rgba(0,0,0,0.85)] backdrop-blur-xl backdrop-saturate-150"
              : "border border-transparent bg-transparent"
          }`}
        >
          <Link
            href="/"
            aria-label={`${brandName} ana sayfa`}
            className="group relative block aspect-[1263/240] h-[clamp(1.7rem,3.2vw,2.15rem)] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <Image
              src="/logo-yeni.webp"
              alt={brandName}
              fill
              priority
              sizes="(max-width: 640px) 150px, 190px"
              className="object-contain object-left drop-shadow-[0_0_14px_rgba(110,200,40,0.28)] transition-[filter] duration-500 group-hover:drop-shadow-[0_0_20px_rgba(130,220,60,0.5)]"
            />
          </Link>

          {/* Masaüstü gezinme */}
          <nav aria-label="Ana gezinme" className="hidden items-center gap-0.5 text-sm lg:flex">
            {NAV.map((item) => {
              const isActive = active === item.key;
              const cls =
                "relative inline-flex items-center gap-1 rounded-full px-3.5 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-white " +
                (isActive ? "text-white" : "text-white/70 hover:text-white");
              const pill = isActive ? (
                <motion.span
                  layoutId="yn-nav-pill"
                  className="absolute inset-0 -z-10 rounded-full bg-white/12 ring-1 ring-white/15"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              ) : null;

              if (item.mega) {
                return (
                  <div key={item.key} onMouseEnter={openMega} onMouseLeave={scheduleCloseMega} className="relative">
                    <button
                      type="button"
                      aria-expanded={mega}
                      aria-controls="yn-mega"
                      onClick={() => setMega((v) => !v)}
                      className={cls}
                    >
                      {pill}
                      {item.label}
                      <ChevronDown className={`size-3.5 transition-transform duration-300 ${mega ? "rotate-180" : ""}`} aria-hidden />
                    </button>
                  </div>
                );
              }
              return item.external ? (
                <a key={item.key} href={item.href} className={cls}>
                  {item.label}
                  <ArrowUpRight className="size-3 opacity-60" aria-hidden />
                </a>
              ) : (
                <Link key={item.key} href={item.href} className={cls}>
                  {pill}
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={contactHref}
              className="group relative hidden overflow-hidden rounded-full bg-white px-5 py-2 text-sm font-semibold text-[#0c1230] transition-transform hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:inline-flex"
            >
              <span className="relative z-10">Teklif al</span>
              <span
                aria-hidden
                className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#b6f26a]/60 to-transparent transition-transform duration-700 group-hover:translate-x-full"
              />
            </a>

            {/* Mobil menü düğmesi */}
            <button
              type="button"
              aria-label={mobile ? "Menüyü kapat" : "Menüyü aç"}
              aria-expanded={mobile}
              aria-controls="yn-mobile"
              onClick={() => {
                setMega(false);
                setMobile((v) => !v);
              }}
              className="relative grid size-10 place-items-center rounded-full border border-white/15 bg-white/5 transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-white lg:hidden"
            >
              <span className="sr-only">{mobile ? "Kapat" : "Menü"}</span>
              <span
                aria-hidden
                className={`absolute h-0.5 w-4 rounded bg-white transition-transform duration-300 ${mobile ? "rotate-45" : "-translate-y-[3px]"}`}
              />
              <span
                aria-hidden
                className={`absolute h-0.5 w-4 rounded bg-white transition-transform duration-300 ${mobile ? "-rotate-45" : "translate-y-[3px]"}`}
              />
            </button>
          </div>

          {/* Kaydırma ilerlemesi */}
          <motion.span
            aria-hidden
            style={{ scaleX: progress }}
            className={`absolute inset-x-4 bottom-0 h-px origin-left bg-gradient-to-r from-[#7ed321] via-[#ffd27a] to-[#ff8aa8] transition-opacity duration-500 ${solid ? "opacity-90" : "opacity-0"}`}
          />
        </div>

        {/* Çözümler paneli (masaüstü) */}
        <AnimatePresence>
          {mega ? (
            <motion.div
              id="yn-mega"
              key="mega"
              onMouseEnter={openMega}
              onMouseLeave={scheduleCloseMega}
              initial={reduce ? false : { opacity: 0, y: -10, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.985 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="absolute inset-x-0 top-full mt-2 hidden origin-top rounded-[1.75rem] border border-white/12 bg-[#0a1030]/80 p-3 text-white shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl lg:block"
            >
              <div className="grid grid-cols-[1.6fr_1fr] gap-3">
                <ul className="grid grid-cols-2 gap-1.5">
                  {solutionsSection.items.map((s) => {
                    const Icon = SOLUTION_ICONS[s.iconKey];
                    return (
                      <li key={s.title}>
                        <a
                          href={s.href}
                          className="group flex h-full gap-3 rounded-2xl p-3 transition-colors hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-white"
                        >
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/8 text-[#b6f26a] ring-1 ring-white/10 transition-colors group-hover:bg-[#b6f26a]/15">
                            <Icon className="size-5" aria-hidden />
                          </span>
                          <span className="min-w-0">
                            <span className="flex items-center gap-1 text-sm font-semibold">
                              {s.title}
                              <ArrowUpRight className="size-3 opacity-0 transition-opacity group-hover:opacity-70" aria-hidden />
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-white/55">{s.description}</span>
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
                <div className="flex flex-col gap-3">
                  <Link
                    href={solarCalculatorHref}
                    className="group relative flex-1 overflow-hidden rounded-2xl bg-gradient-to-br from-[#2a2a66] via-[#3a2f6e] to-[#c4527a] p-5 focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <Calculator className="size-6 text-white/90" aria-hidden />
                    <p className="mt-3 font-[family-name:var(--font-yeni-serif)] text-2xl leading-tight">Tüketimini hesapla</p>
                    <p className="mt-1 text-xs leading-relaxed text-white/75">Cihazlarını seç, yıllık ihtiyacını ve tasarrufunu gör.</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold">
                      Başla <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
                    </span>
                  </Link>
                  <Link
                    href="/blog"
                    className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
                  >
                    <Newspaper className="size-5 text-[#ffd27a]" aria-hidden />
                    <span className="text-sm font-semibold">Teknik yazılar</span>
                    <ArrowUpRight className="ml-auto size-4 opacity-50 transition-opacity group-hover:opacity-100" aria-hidden />
                  </Link>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Mobil akordeon menü */}
        <AnimatePresence>
          {mobile ? (
            <motion.div
              id="yn-mobile"
              key="mobile"
              initial={reduce ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="mt-2 overflow-hidden rounded-[1.75rem] border border-white/12 bg-[#0a1030]/85 text-white shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl lg:hidden"
            >
              <ul className="max-h-[calc(100svh-6.5rem)] overflow-y-auto p-2.5">
                {NAV.map((item, i) => {
                  const row =
                    "flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-left text-base font-medium transition-colors hover:bg-white/8 focus-visible:outline-2 focus-visible:outline-white " +
                    (active === item.key ? "bg-white/10 text-white" : "text-white/80");
                  return (
                    <motion.li
                      key={item.key}
                      initial={reduce ? false : { opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 + i * 0.04, duration: 0.35, ease: EASE }}
                    >
                      {item.mega ? (
                        <>
                          <button
                            type="button"
                            aria-expanded={mobileSolutions}
                            onClick={() => setMobileSolutions((v) => !v)}
                            className={row}
                          >
                            {item.label}
                            <ChevronDown className={`size-4 transition-transform duration-300 ${mobileSolutions ? "rotate-180" : ""}`} aria-hidden />
                          </button>
                          <AnimatePresence initial={false}>
                            {mobileSolutions ? (
                              <motion.ul
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.3, ease: EASE }}
                                className="overflow-hidden"
                              >
                                {solutionsSection.items.map((s) => {
                                  const Icon = SOLUTION_ICONS[s.iconKey];
                                  return (
                                    <li key={s.title}>
                                      <a
                                        href={s.href}
                                        className="flex items-center gap-3 rounded-xl py-2.5 pl-6 pr-3 text-sm text-white/70 transition-colors hover:bg-white/8 hover:text-white"
                                      >
                                        <Icon className="size-4 text-[#b6f26a]" aria-hidden />
                                        {s.title}
                                      </a>
                                    </li>
                                  );
                                })}
                                <li>
                                  <Link href="/#cozumler" className="block py-2.5 pl-[3.25rem] text-xs font-semibold text-white/60 hover:text-white">
                                    Tüm çözümleri gör →
                                  </Link>
                                </li>
                              </motion.ul>
                            ) : null}
                          </AnimatePresence>
                        </>
                      ) : item.external ? (
                        <a href={item.href} className={row}>
                          {item.label}
                          <ArrowUpRight className="size-4 opacity-60" aria-hidden />
                        </a>
                      ) : (
                        <Link href={item.href} className={row}>
                          {item.label}
                        </Link>
                      )}
                    </motion.li>
                  );
                })}
              </ul>
              <div className="border-t border-white/10 p-3">
                <a
                  href={contactHref}
                  className="block rounded-full bg-white py-3 text-center text-sm font-semibold text-[#0c1230] transition-transform active:scale-[0.98]"
                >
                  Teklif al
                </a>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}
