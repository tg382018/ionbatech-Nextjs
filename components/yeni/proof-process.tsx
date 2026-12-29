"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { useRef, useState } from "react";

import { processSection } from "@/lib/constants";

const SERIF = "font-[family-name:var(--font-yeni-serif)]";

/** Sade, editoryal adım listesi: ince çizgiler, büyük numaralar; ilerledikçe satırlar öne çıkar. */
export function Process() {
  const ref = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 65%"] });
  const total = processSection.steps.length;
  const [reached, setReached] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setReached(v <= 0.01 ? 0 : Math.min(total, Math.floor(v * total) + 1));
  });

  return (
    <section id="surec" aria-label={processSection.title} className="bg-[#060a1c] px-[clamp(1.25rem,6vw,6rem)] pb-[clamp(5rem,14svh,10rem)]">
      <div className="grid gap-10 md:grid-cols-[minmax(0,22rem)_1fr] md:gap-16">
        <h2 className={`${SERIF} text-[clamp(2.6rem,5.6vw,5rem)] leading-[0.95] md:sticky md:top-28 md:self-start`}>
          {processSection.title}
        </h2>
        <ol ref={ref} className="border-t border-white/20">
          {processSection.steps.map((step, i) => {
            const on = reached > i;
            return (
              <motion.li
                key={step.title}
                initial={reduce ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="relative grid grid-cols-[3.5rem_1fr] items-baseline gap-x-4 border-b border-white/20 py-[clamp(1.5rem,4.5svh,2.5rem)] sm:grid-cols-[6rem_1fr]"
              >
                <span
                  aria-hidden
                  className="absolute -bottom-px left-0 h-px bg-white transition-[width] duration-700 ease-out"
                  style={{ width: on ? "100%" : "0%" }}
                />
                <span className={`${SERIF} text-[clamp(2.6rem,6vw,4.5rem)] leading-none tabular-nums transition-colors duration-500 ${on ? "text-white" : "text-white/25"}`}>
                  {i + 1}
                </span>
                <div className={`transition-opacity duration-500 ${on ? "opacity-100" : "opacity-45"}`}>
                  <h3 className={`${SERIF} text-[clamp(1.7rem,3vw,2.6rem)] leading-tight`}>{step.title}</h3>
                  <p className="mt-2 max-w-md text-white/70">{step.description}</p>
                </div>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
