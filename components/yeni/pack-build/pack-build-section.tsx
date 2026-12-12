"use client";

import {
  type MotionValue,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import { PACK_STEPS, stepAt, stepProgress } from "@/components/yeni/pack-build/steps";
import { canUseWebGL } from "@/components/yeni/webgl/support";
import { contactHref, storeBaseUrl } from "@/lib/constants";

const PackScene = dynamic(() => import("@/components/yeni/pack-build/pack-scene").then((m) => m.PackScene), {
  ssr: false,
});

const SERIF = "font-[family-name:var(--font-yeni-serif)]";
const PAD = "px-[clamp(1.25rem,6vw,6rem)]";

function Segment({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const width = useTransform(progress, (v) => `${stepProgress(v, index) * 100}%`);
  return (
    <span className="relative h-px flex-1 overflow-hidden bg-white/20">
      <motion.span className="absolute inset-y-0 left-0 bg-white" style={{ width }} />
    </span>
  );
}

const ctaPrimary =
  "inline-flex items-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0c1230] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const ctaGhost =
  "inline-flex items-center rounded-full border border-white/40 px-6 py-3 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-[#0c1230] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function Ctas() {
  return (
    <div className="mt-7 flex flex-wrap gap-3">
      <a href={contactHref} className={ctaPrimary}>
        Paketinizi birlikte tasarlayalım
      </a>
      <a href={`${storeBaseUrl}/lityum-bataryalar`} className={ctaGhost}>
        Hazır bataryalar
      </a>
    </div>
  );
}

/** WebGL yoksa veya hareket azaltılmışsa: aynı içerik, sade bir adım listesi. */
function StaticSteps() {
  return (
    <section id="uretim" aria-label="Hücreden pakete: batarya üretimi" className={`relative bg-[#060a1c] ${PAD} py-[clamp(5rem,14svh,10rem)]`}>
      <p className="text-xs uppercase tracking-[0.28em] text-white/55">Hücreden pakete · Üretim</p>
      <h2 className={`${SERIF} mt-4 max-w-[14em] text-[clamp(2.6rem,5.6vw,5rem)] leading-[0.95]`}>Bataryayı hücresinden biz kuruyoruz.</h2>
      <ol className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-5">
        {PACK_STEPS.map((s, i) => (
          <li key={s.key} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <span className="font-mono text-xs text-white/50">{String(i + 1).padStart(2, "0")} · {s.label}</span>
            <h3 className={`${SERIF} mt-3 text-2xl leading-tight`}>{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/70">{s.body}</p>
          </li>
        ))}
      </ol>
      <Ctas />
    </section>
  );
}

/** Kaydırmayla ilerleyen 3D üretim hattı: hücre → eşleştirme → kaynak → BMS → test. */
export function PackBuildSection() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<"pending" | "webgl" | "static">("pending");
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  // Sahne ilk görünüşte yüklenir, sonra bellekte kalır (geri kaydırınca yeniden kurulmaz).
  const [mounted, setMounted] = useState(false);
  const [lowPower, setLowPower] = useState(false);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const bar = useTransform(scrollYProgress, [0, 0.05, 0.95, 1], ["0svh", "7svh", "7svh", "0svh"]);
  const fadeIn = useTransform(scrollYProgress, [0, 0.04], [0, 1]);

  useEffect(() => {
    const ok = !reduce && canUseWebGL();
    // Mod tarayıcı yeteneğine göre bir kez belirlenir.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMode(ok ? "webgl" : "static");
    setLowPower(window.matchMedia("(max-width: 767px), (pointer: coarse)").matches);
  }, [reduce]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting);
      if (e.isIntersecting) setMounted(true);
    }, { rootMargin: "200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [mode]);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const i = stepAt(v).index;
    setActive((prev) => (prev === i ? prev : i));
  });

  if (mode === "static") return <StaticSteps />;

  return (
    <section
      id="uretim"
      ref={ref}
      aria-label="Hücreden pakete: batarya üretimi"
      className="relative h-[620svh] bg-[radial-gradient(ellipse_at_62%_45%,#14204a_0%,#0a1030_38%,#060a1c_72%)]"
    >
      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.div className="absolute inset-0" style={{ opacity: fadeIn }}>
          {mode === "webgl" && mounted ? <PackScene progress={scrollYProgress} active={visible} lowPower={lowPower} /> : null}
        </motion.div>

        {/* Okunurluk gölgesi: masaüstünde sol, mobilde alt */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060a1c] via-[#060a1c]/30 to-transparent md:bg-gradient-to-r md:from-[#060a1c]/85 md:via-[#060a1c]/20 md:to-transparent" />

        {/* Sinema bantları */}
        <motion.div aria-hidden className="absolute inset-x-0 top-0 z-10 bg-black" style={{ height: bar }} />
        <motion.div aria-hidden className="absolute inset-x-0 bottom-0 z-10 bg-black" style={{ height: bar }} />

        <div className={`absolute inset-x-0 bottom-[calc(7svh+3.25rem)] md:bottom-auto md:top-1/2 md:-translate-y-1/2 ${PAD}`}>
          <p className="text-xs uppercase tracking-[0.28em] text-white/60">Hücreden pakete · Üretim</p>
          <div className="relative mt-4 min-h-[21rem] md:min-h-[clamp(17rem,36svh,21rem)] max-w-[min(32rem,88vw)]">
            {PACK_STEPS.map((s, i) => {
              const on = i === active;
              return (
                <div
                  key={s.key}
                  aria-hidden={!on}
                  inert={!on}
                  className={`absolute inset-x-0 top-0 transition-[opacity,transform,filter] duration-700 ease-out ${
                    on ? "translate-y-0 opacity-100 blur-0" : i < active ? "-translate-y-6 opacity-0 blur-sm" : "translate-y-6 opacity-0 blur-sm"
                  }`}
                >
                  <span className="font-mono text-xs tabular-nums text-white/55">
                    {String(i + 1).padStart(2, "0")} / {String(PACK_STEPS.length).padStart(2, "0")} · {s.label}
                  </span>
                  <h2 className={`${SERIF} mt-3 text-[clamp(2.3rem,5.4vw,4.8rem)] leading-[0.95] tracking-[-0.01em]`}>{s.title}</h2>
                  <p className="mt-5 max-w-[28rem] text-[clamp(1rem,1.15vw,1.1rem)] leading-relaxed text-white/80">{s.body}</p>
                  {i === PACK_STEPS.length - 1 ? <Ctas /> : null}
                </div>
              );
            })}
          </div>
        </div>

        {/* Adım ilerlemesi */}
        <div aria-hidden className={`absolute inset-x-0 bottom-[calc(7svh+1.5rem)] z-20 flex items-center gap-2 ${PAD}`}>
          {PACK_STEPS.map((s, i) => (
            <Segment key={s.key} progress={scrollYProgress} index={i} />
          ))}
        </div>

      </div>
    </section>
  );
}
