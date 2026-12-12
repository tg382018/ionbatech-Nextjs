"use client";

import { type MotionValue, motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

const TEXT =
  "Katalogdan parça seçmek ile mühendislik tasarımı aynı şey değildir. Yanlış boyutlandırma kısa ömür, kesinti ve güvenlik riskine yol açar. Biz önce ihtiyacı hesaplarız, sonra ürünü seçeriz.";

function Word({ word, progress, from, to }: { word: string; progress: MotionValue<number>; from: number; to: number }) {
  const opacity = useTransform(progress, [from, to], [0.14, 1]);
  return (
    <>
      <motion.span style={{ opacity }}>{word}</motion.span>{" "}
    </>
  );
}

/** Kaydırdıkça kelime kelime aydınlanan manifesto. */
export function Manifesto() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const words = TEXT.split(" ");
  return (
    <section ref={ref} aria-label="Yaklaşımımız" className="relative h-[260svh] bg-[#060a1c]">
      <div className="sticky top-0 flex h-svh items-center px-[clamp(1.25rem,6vw,6rem)]">
        <p className="max-w-[24em] font-[family-name:var(--font-yeni-serif)] text-[clamp(2rem,5.2vw,4.6rem)] leading-[1.1] tracking-[-0.01em]">
          {words.map((w, i) => {
            const from = (i / words.length) * 0.78;
            return <Word key={i} word={w} progress={scrollYProgress} from={from} to={from + 0.1} />;
          })}
        </p>
      </div>
    </section>
  );
}
