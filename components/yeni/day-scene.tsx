"use client";

import {
  type MotionValue,
  motion,
  useMotionTemplate,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import Link from "next/link";
import { useEffect, useRef } from "react";

import { MotionText } from "@/components/yeni/motion-text";
import { flowAt, formatClock } from "@/components/yeni/energy-model";
import { contactHref, solarCalculatorHref, storeBaseUrl } from "@/lib/constants";

const SERIF = "font-[family-name:var(--font-yeni-serif)]";

/** Gökyüzü ve manzara renkleri için anahtar saatler. */
const KEY_HOURS = [0, 4.5, 6, 7.2, 10, 13, 16.5, 18.3, 19.4, 20.6, 22, 24];
const at = (hours: number[]) => hours.map((x) => x / 24);

const SKY_TOP = ["#070a1c", "#0c1230", "#26306b", "#3a62b0", "#2a6bc0", "#1f5fb0", "#2f66b4", "#4a4a9c", "#2b2263", "#12143a", "#090c20", "#070a1c"];
const SKY_BOTTOM = ["#141a3e", "#1d2552", "#b4577a", "#f2a45f", "#8ec9ee", "#9fd3f2", "#86bfe8", "#f0883f", "#c4527a", "#2b2a66", "#151a3f", "#141a3e"];
const HILL_FAR = ["#060a1c", "#0a1030", "#2a2a5a", "#4a5f94", "#3b7da6", "#3a7fa8", "#3a6f9c", "#6b3f78", "#3d2260", "#141943", "#0a0f28", "#060a1c"];
const HILL_NEAR = ["#04060f", "#070b1f", "#1c1e44", "#2b4a73", "#1f5273", "#1f5578", "#22507a", "#4a2a5e", "#2a1848", "#0c1030", "#070a1c", "#04060f"];
const WALL = ["#232b57", "#232b57", "#3b3f73", "#e9c9b0", "#e6edf6", "#eef2f8", "#e6e9f0", "#e8b894", "#7a5a86", "#2a2f60", "#232b57", "#232b57"];

/** Yıldızlar: sunucu ve istemcide aynı çıkması için sabit tohumlu üretim. */
const STARS = (() => {
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 96 }, () => ({
    x: rnd() * 100,
    y: rnd() * 58,
    r: 1 + rnd() * 1.6,
    o: 0.35 + rnd() * 0.65,
  }));
})();

const fmtKw = (v: number) => `${v.toFixed(1).replace(".", ",")} kW`;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Bir bölümün hızlı metin penceresi: saat aralığında görünür, kenarlarda solar. */
function Chapter({
  h,
  from,
  to,
  className,
  children,
}: {
  h: MotionValue<number>;
  from: number;
  to: number;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const range = [from - 0.7, from, to, to + 0.7];
  const opacity = useTransform(h, range, [0, 1, 1, 0]);
  const y = useTransform(h, range, [28, 0, 0, -28]);

  // Görünmeyen bölüm odak almasın / ekran okuyucuya çıkmasın.
  useEffect(() => {
    if (ref.current) ref.current.inert = opacity.get() < 0.05;
  }, [opacity]);
  useMotionValueEvent(opacity, "change", (v) => {
    if (ref.current) ref.current.inert = v < 0.05;
  });

  return (
    <motion.div
      ref={ref}
      style={{ opacity, y }}
      className={`absolute left-[clamp(1.25rem,6vw,6rem)] top-[clamp(5.5rem,15svh,9.5rem)] max-w-[min(34rem,88vw)] ${className ?? ""}`}
    >
      {children}
    </motion.div>
  );
}

const titleCls = `${SERIF} text-[clamp(2.4rem,6.2vw,5.5rem)] leading-[0.95] tracking-[-0.01em]`;
const bodyCls = "mt-5 max-w-[30rem] text-[clamp(1rem,1.2vw,1.15rem)] leading-relaxed text-white/85";
const linkCls =
  "pointer-events-auto mt-6 inline-flex w-fit items-center rounded-full border border-white/40 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-[#0c1230] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function Neighbour({
  x,
  w,
  h: height,
  wall,
  lit,
}: {
  x: number;
  w: number;
  h: number;
  wall: MotionValue<string>;
  lit: MotionValue<number>;
}) {
  const top = 470 - height;
  const win = Math.max(10, w * 0.17);
  return (
    <g>
      <motion.rect x={x} y={top} width={w} height={height} style={{ fill: wall }} />
      <motion.polygon points={`${x - 6},${top} ${x + w / 2},${top - 34} ${x + w + 6},${top}`} style={{ fill: wall }} />
      <rect x={x + w * 0.18} y={top + 16} width={win} height={win + 4} fill="#0b1030" opacity={0.6} />
      <rect x={x + w * 0.6} y={top + 16} width={win} height={win + 4} fill="#0b1030" opacity={0.6} />
      <motion.rect x={x + w * 0.18} y={top + 16} width={win} height={win + 4} fill="#ffd98a" style={{ opacity: lit }} />
      <motion.rect x={x + w * 0.6} y={top + 16} width={win} height={win + 4} fill="#ffd98a" style={{ opacity: lit }} />
    </g>
  );
}

export function DayScene() {
  const reduce = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: stageRef, offset: ["start start", "end end"] });
  const spring = useSpring(scrollYProgress, { stiffness: 110, damping: 26, mass: 0.35, restDelta: 0.00005 });
  const p = reduce ? scrollYProgress : spring;

  const h = useTransform(p, (v) => v * 24);
  const flow = useTransform(h, (hh) => flowAt(hh));

  // Gökyüzü ve manzara
  const skyTop = useTransform(p, at(KEY_HOURS), SKY_TOP);
  const skyBottom = useTransform(p, at(KEY_HOURS), SKY_BOTTOM);
  const sky = useMotionTemplate`linear-gradient(to bottom, ${skyTop} 0%, ${skyBottom} 80%)`;
  const hillFar = useTransform(p, at(KEY_HOURS), HILL_FAR);
  const hillNear = useTransform(p, at(KEY_HOURS), HILL_NEAR);
  const wall = useTransform(p, at(KEY_HOURS), WALL);

  const night = useTransform(h, [0, 5, 7.2, 18.5, 20.6, 24], [1, 1, 0, 0, 1, 1]);
  const outage = useTransform(h, [20.9, 21.1, 22.75, 22.95], [0, 1, 1, 0]);
  const gridUp = useTransform(outage, (v) => 1 - v);

  // Güneş ve ay
  const theta = useTransform(h, (hh) => (Math.PI * (hh - 6)) / 13);
  const sunX = useTransform(theta, (t) => `${50 - 46 * Math.cos(t)}%`);
  const sunY = useTransform(theta, (t) => `${64 - 54 * Math.sin(t)}%`);
  const sunHeight = useTransform(theta, (t) => Math.max(0, Math.sin(t)));
  const sunColor = useTransform(sunHeight, [0, 0.45, 1], ["#ff8a4c", "#ffd36b", "#fff6c8"]);
  const sunOpacity = useTransform(h, [4.6, 6, 7, 18, 19.4, 20.6], [0, 0.9, 1, 1, 0.9, 0]);
  const moonPhase = useTransform(h, (hh) => (Math.PI * ((hh < 12 ? hh + 24 : hh) - 18.5)) / 12.5);
  const moonOpacity = useTransform(night, (v) => v * 0.9);
  const moonX = useTransform(moonPhase, (m) => `${56 + 38 * (m / Math.PI)}%`);
  const moonY = useTransform(moonPhase, (m) => `${78 - 30 * Math.sin(m)}%`);

  // Ev
  const windowLit = useTransform(() => {
    const f = flow.get();
    return clamp01(0.1 + night.get() * 0.78 + clamp01(f.load / 4) * 0.12);
  });
  const neighbourLit = useTransform(() => clamp01(0.06 + night.get() * gridUp.get() * 0.86));
  const lampGlow = useTransform(() => night.get() * gridUp.get() * 0.8);
  const panelGlow = useTransform(flow, (f) => clamp01(f.pv / 6.2) * 0.65);
  const wireColor = useTransform(outage, [0, 1], ["#6a79b5", "#ff4d55"]);
  const vignette = useTransform(outage, (v) => v * 0.9);
  const batteryH = useTransform(flow, (f) => f.soc * 106);
  const batteryY = useTransform(flow, (f) => 458 - f.soc * 106);

  // Akış çizgileri (kW → görünürlük)
  const sig = (v: number, ref: number) => clamp01(Math.sqrt(Math.max(0, v) / ref));
  const fPv = useTransform(flow, (f) => sig(f.pv, 5));
  const fHouse = useTransform(flow, (f) => sig(f.load - f.gridImport, 2.5));
  const fCharge = useTransform(flow, (f) => sig(f.charge, 4));
  const fDischarge = useTransform(flow, (f) => sig(f.discharge, 3));
  const fImport = useTransform(flow, (f) => sig(f.gridImport, 2));
  const fExport = useTransform(flow, (f) => sig(f.gridExport, 4));

  // Başlık (ilk ekran)
  const heroOpacity = useTransform(h, [0, 3.2, 4.4], [1, 1, 0]);
  const heroY = useTransform(h, [0, 4.4], [0, -60]);
  const heroRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (heroRef.current) heroRef.current.inert = heroOpacity.get() < 0.05;
  }, [heroOpacity]);
  useMotionValueEvent(heroOpacity, "change", (v) => {
    if (heroRef.current) heroRef.current.inert = v < 0.05;
  });

  const pvValue = useTransform(flow, (f) => f.pv);
  const loadValue = useTransform(flow, (f) => f.load);
  const playhead = useTransform(p, (v) => `${v * 100}%`);
  const gridText = useTransform(flow, (f) =>
    f.outage ? "Kesinti" : f.gridExport > 0.05 ? `Veriyor ${fmtKw(f.gridExport)}` : f.gridImport > 0.05 ? `Çekiyor ${fmtKw(f.gridImport)}` : "Bağlı"
  );
  const gridColor = useTransform(outage, [0, 1], ["#ffffff", "#ff6b72"]);
  const batteryText = useTransform(flow, (f) =>
    `%${Math.round(f.soc * 100)} ${f.charge > 0.05 ? `· doluyor +${f.charge.toFixed(1).replace(".", ",")}` : f.discharge > 0.05 ? `· veriyor −${f.discharge.toFixed(1).replace(".", ",")}` : "· hazır"}`
  );

  return (
    <section id="gun" aria-label="24 saatlik enerji günü" ref={stageRef} className="relative h-[1000svh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.div className="absolute inset-0" style={{ background: sky }} />

        {/* Metin okunurluğu için üst gölge (güneşin altında kalır, onu karartmaz) */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[46svh] bg-gradient-to-b from-black/40 to-transparent" />

        {/* Yıldızlar */}
        <motion.div className="absolute inset-0" style={{ opacity: night }} aria-hidden>
          {STARS.map((s, i) => (
            <span
              key={i}
              className="absolute rounded-full bg-white"
              style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.r, height: s.r, opacity: s.o }}
            />
          ))}
        </motion.div>

        {/* Ay */}
        <motion.div
          aria-hidden
          className="absolute size-[clamp(2.5rem,6vmin,4.5rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#dfe6ff] shadow-[0_0_60px_10px_rgba(190,205,255,0.35),inset_-10px_-6px_0_rgba(120,135,190,0.35)]"
          style={{ left: moonX, top: moonY, opacity: moonOpacity }}
        />

        {/* Güneş */}
        <motion.div
          aria-hidden
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: sunX, top: sunY, opacity: sunOpacity }}
        >
          <motion.div className="absolute left-1/2 top-1/2 size-[clamp(5rem,12vmin,9rem)] -translate-x-1/2 -translate-y-1/2 scale-[2.6] rounded-full opacity-50 blur-2xl" style={{ background: sunColor }} />
          <motion.div className="relative size-[clamp(3.5rem,9vmin,6.5rem)] rounded-full" style={{ background: sunColor }} />
        </motion.div>

        {/* Tepeler */}
        <svg aria-hidden viewBox="0 0 1440 300" preserveAspectRatio="none" className="absolute inset-x-0 bottom-[clamp(5.5rem,11svh,7.5rem)] h-[34svh] w-full">
          <motion.path style={{ fill: hillFar }} d="M0 170 C 180 110, 340 150, 520 120 S 860 60, 1040 110 S 1320 150, 1440 100 L1440 300 L0 300 Z" />
          <motion.path style={{ fill: hillNear }} d="M0 230 C 240 190, 420 240, 700 205 S 1180 170, 1440 215 L1440 300 L0 300 Z" />
        </svg>
        <motion.div className="absolute inset-x-0 bottom-0 h-[clamp(5.5rem,11svh,7.5rem)]" style={{ background: hillNear }} aria-hidden />

        {/* Ev sahnesi */}
        <svg
          aria-hidden
          viewBox="0 0 1200 520"
          preserveAspectRatio="xMidYMax meet"
          className="absolute bottom-[clamp(5.5rem,11svh,7.5rem)] left-1/2 w-[max(100%,900px)] -translate-x-1/2"
        >
          <motion.rect x={0} y={468} width={1200} height={52} style={{ fill: hillNear }} />

          <Neighbour x={36} w={120} h={86} wall={hillNear} lit={neighbourLit} />
          <Neighbour x={930} w={110} h={78} wall={hillNear} lit={neighbourLit} />
          <Neighbour x={1074} w={104} h={92} wall={hillNear} lit={neighbourLit} />

          {/* Direk ve şebeke hattı */}
          <motion.path d="M0 282 Q 100 304 200 278" fill="none" strokeWidth={2} style={{ stroke: wireColor }} />
          <rect x={226} y={262} width={6} height={208} fill="#2a3355" />
          <rect x={198} y={274} width={62} height={5} rx={2} fill="#2a3355" />
          <motion.path d="M252 278 Q 330 318 412 338" fill="none" strokeWidth={2} style={{ stroke: wireColor }} />
          <motion.circle cx={229} cy={252} r={13} fill="none" stroke="#ff4d55" strokeWidth={3} style={{ opacity: outage }} />
          <motion.text x={229} y={257} textAnchor="middle" fontSize={16} fontWeight={800} fill="#ff4d55" style={{ opacity: outage }}>
            !
          </motion.text>

          {/* Sokak lambası */}
          <rect x={369} y={392} width={4} height={78} fill="#2a3355" />
          <rect x={369} y={390} width={30} height={4} rx={2} fill="#2a3355" />
          <motion.circle cx={394} cy={398} r={46} fill="#ffcf7a" style={{ opacity: lampGlow }} filter="url(#yn-blur)" />
          <motion.circle cx={394} cy={397} r={5} fill="#ffe7b0" style={{ opacity: lampGlow }} />

          <defs>
            <filter id="yn-blur" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="14" />
            </filter>
            <filter id="yn-soft" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
          </defs>

          {/* Ev */}
          <motion.rect x={440} y={336} width={260} height={134} style={{ fill: wall }} />
          <polygon points="412,336 728,336 662,246 478,246" fill="#262e52" />
          {[0, 1, 2, 3].map((i) => (
            <rect key={`a${i}`} x={482 + i * 45} y={254} width={41} height={36} fill="#14214a" stroke="#3a4a7a" strokeWidth={1} />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={`b${i}`} x={450 + i * 49} y={296} width={45} height={34} fill="#14214a" stroke="#3a4a7a" strokeWidth={1} />
          ))}
          <motion.polygon points="482,254 658,254 692,330 448,330" fill="#ffb627" style={{ opacity: panelGlow }} filter="url(#yn-soft)" />
          <rect x={552} y={400} width={36} height={70} rx={2} fill="#0f1430" opacity={0.85} />
          {[462, 622].map((x) => (
            <g key={x}>
              <rect x={x} y={370} width={56} height={52} fill="#0b1030" opacity={0.7} />
              <motion.rect x={x} y={370} width={56} height={52} fill="#ffd98a" style={{ opacity: windowLit }} />
              <rect x={x} y={370} width={56} height={52} fill="none" stroke="#0f1430" strokeWidth={3} />
              <line x1={x + 28} y1={370} x2={x + 28} y2={422} stroke="#0f1430" strokeWidth={2} />
            </g>
          ))}

          {/* Kablolar */}
          <g fill="none" stroke="#39467a" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <path d="M728 300 L765 300 L765 366" />
            <path d="M742 400 L700 400" />
            <path d="M788 398 L806 398" />
            <path d="M806 420 L788 420" />
          </g>

          {/* İnvertör */}
          <rect x={742} y={366} width={46} height={62} rx={5} fill="#222a49" stroke="#4a5a8f" strokeWidth={1.5} />
          <circle cx={765} cy={380} r={3.5} fill="#3ddc97" />
          <rect x={751} y={394} width={28} height={4} rx={2} fill="#3a4676" />
          <rect x={751} y={404} width={28} height={4} rx={2} fill="#3a4676" />

          {/* Batarya */}
          <rect x={806} y={340} width={78} height={130} rx={8} fill="#1b2342" stroke="#4a5a8f" strokeWidth={1.5} />
          <rect x={816} y={352} width={58} height={106} rx={3} fill="#0e1430" />
          <motion.rect x={816} width={58} rx={3} fill="#22c3a6" y={batteryY} height={batteryH} />
          {[1, 2, 3, 4].map((i) => (
            <line key={i} x1={816} x2={874} y1={352 + i * 21.2} y2={352 + i * 21.2} stroke="#1b2342" strokeWidth={2} />
          ))}

          {/* Akış çizgileri */}
          <g fill="none" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
            <motion.path className="yn-flow" d="M728 300 L765 300 L765 366" stroke="#ffb627" style={{ opacity: fPv }} />
            <motion.path className="yn-flow" d="M742 400 L700 400" stroke="#ffd98a" style={{ opacity: fHouse }} />
            <motion.path className="yn-flow" d="M788 398 L806 398" stroke="#4be3c6" style={{ opacity: fCharge }} />
            <motion.path className="yn-flow" d="M806 420 L788 420" stroke="#9af2e0" style={{ opacity: fDischarge }} />
            <motion.path className="yn-flow" d="M252 278 Q 330 318 412 338" stroke="#a9b8ff" style={{ opacity: fImport }} />
            <motion.path className="yn-flow" d="M412 338 Q 330 318 252 278" stroke="#ffb627" style={{ opacity: fExport }} />
          </g>
        </svg>

        {/* Kesinti anı: kırmızı kenar */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ opacity: vignette, background: "radial-gradient(ellipse at 50% 62%, transparent 38%, rgba(229,72,77,0.38) 100%)" }}
        />
        {/* Sinema dokusu: tane ve üst gölge */}
        <div aria-hidden className="yn-grain pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay" />

        {/* İlk ekran */}
        <motion.div
          ref={heroRef}
          style={{ opacity: heroOpacity, y: heroY }}
          className="absolute left-[clamp(1.25rem,6vw,6rem)] top-[clamp(5.5rem,14svh,9rem)] max-w-[min(46rem,90vw)]"
        >
          <h1 className={`${SERIF} text-[clamp(3.4rem,11.5vw,10.5rem)] leading-[0.88] tracking-[-0.02em]`}>
            Güneşi
            <br />
            saklıyoruz.
          </h1>
          <p className="mt-6 max-w-[27rem] text-[clamp(1rem,1.25vw,1.2rem)] leading-relaxed text-white/85">
            Konut, çiftlik ve ticari binalar için solar ve LiFePO₄ depolama sistemleri. Tasarım Kayseri&apos;de, kurulum Türkiye genelinde.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a
              href={contactHref}
              className="pointer-events-auto inline-flex rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0c1230] transition-transform hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Teklif al
            </a>
            <Link href={solarCalculatorHref} className="pointer-events-auto text-sm font-medium text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
              Tüketimimi hesapla
            </Link>
          </div>
        </motion.div>

        <motion.div
          aria-hidden
          style={{ opacity: heroOpacity }}
          className="pointer-events-none absolute bottom-[clamp(6.5rem,13svh,9rem)] right-[clamp(1.25rem,6vw,6rem)] flex items-center gap-3 text-xs text-white/75"
        >
          Kaydırdıkça gün ilerler
          <span className="yn-cue block h-10 w-px bg-white/75" />
        </motion.div>

        {/* Bölümler */}
        <Chapter h={h} from={5.2} to={8.6}>
          <h2 className={titleCls}>Her sistem bir hesapla başlar.</h2>
          <p className={bodyCls}>Yük listesi, çalışma süresi ve şarj kaynakları birlikte ele alınır. Ürün listesinden önce ihtiyaç analizi gelir.</p>
          <Link href={solarCalculatorHref} className={linkCls}>Tüketiminizi hesaplayın</Link>
        </Chapter>
        <Chapter h={h} from={9.4} to={12.4}>
          <h2 className={titleCls}>Gün boyu üretim, doğru boyutta.</h2>
          <p className={bodyCls}>Panel gücü, inverter ve batarya tek bütün olarak boyutlanır. Üretim tahmini sahanıza göre yapılır.</p>
        </Chapter>
        <Chapter h={h} from={13.2} to={16.8}>
          <h2 className={titleCls}>Fazlası kaybolmaz, saklanır.</h2>
          <p className={bodyCls}>LiFePO₄ hücreler, BMS koruması ve hücre dengesiyle öğle üretimi akşama taşınır.</p>
          <a href={`${storeBaseUrl}/lityum-bataryalar`} className={linkCls}>Batarya sistemlerine bakın</a>
        </Chapter>
        <Chapter h={h} from={17.2} to={20.4}>
          <h2 className={titleCls}>Akşam yükünü batarya taşır.</h2>
          <p className={bodyCls}>Tüketimin en yüksek olduğu saatlerde evi şebekeden değil, gün içinde doldurduğunuz bataryadan beslersiniz.</p>
        </Chapter>
        <Chapter h={h} from={21.15} to={22.75}>
          <h2 className={`${titleCls} text-[clamp(2.8rem,7.4vw,6.6rem)]`}>Şebeke kesildi.</h2>
          <p className={`${bodyCls} text-white`}>Işıklar yanmaya devam ediyor. Hibrit inverter ve batarya kesintide devreye girer.</p>
        </Chapter>
        <Chapter h={h} from={23.1} to={24.5}>
          <h2 className={titleCls}>Sabaha kadar sizinle.</h2>
          <p className={bodyCls}>Yarın güneş yeniden doğduğunda bataryanız yine dolacak.</p>
        </Chapter>

        {/* Kontrol paneli ve zaman çizelgesi */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[clamp(5.5rem,11svh,7.5rem)] px-[clamp(1.25rem,6vw,6rem)]">
          <div className="relative h-5 border-b border-white/25">
            {Array.from({ length: 25 }, (_, i) => (
              <span
                key={i}
                className={`absolute bottom-0 w-px bg-white/40 ${i % 6 === 0 ? "h-3" : "h-1.5"}`}
                style={{ left: `${(i / 24) * 100}%` }}
              />
            ))}
            {[0, 6, 12, 18, 24].map((x) => (
              <span
                key={x}
                className="absolute -top-0.5 -translate-x-1/2 font-mono text-[0.6rem] text-white/55"
                style={{ left: `${(x / 24) * 100}%` }}
              >
                {String(x).padStart(2, "0")}
              </span>
            ))}
            <motion.span className="absolute -bottom-px h-5 w-0.5 -translate-x-1/2 bg-white" style={{ left: playhead }} />
          </div>
          <div className="mt-2 flex items-center justify-between gap-4">
            <MotionText value={h} format={formatClock} className="font-mono text-[clamp(1.6rem,3.4vw,2.6rem)] tabular-nums leading-none" />
            <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs sm:grid-cols-4 sm:gap-x-10">
              <div>
                <dt className="text-white/55">Güneş</dt>
                <dd className="font-mono tabular-nums"><MotionText value={pvValue} format={fmtKw} /></dd>
              </div>
              <div>
                <dt className="text-white/55">Ev</dt>
                <dd className="font-mono tabular-nums"><MotionText value={loadValue} format={fmtKw} /></dd>
              </div>
              <div>
                <dt className="text-white/55">Batarya</dt>
                <dd className="font-mono tabular-nums"><MotionText value={batteryText} format={(v) => v} /></dd>
              </div>
              <div>
                <dt className="text-white/55">Şebeke</dt>
                <dd className="font-mono tabular-nums">
                  <motion.span style={{ color: gridColor }}>
                    <MotionText value={gridText} format={(v) => v} />
                  </motion.span>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <p className="sr-only">
          Bir günün enerji akışı: sabah güneş doğar, panelden gelen enerji ev ve bataryaya gider; akşam ev bataryadan beslenir; gece şebeke kesilse
          de ışıklar yanmaya devam eder.
        </p>
      </div>
    </section>
  );
}
