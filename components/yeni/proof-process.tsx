"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

import { CountUp } from "@/components/ui/count-up";
import { processSection, statsSection } from "@/lib/constants";

const SERIF = "font-[family-name:var(--font-yeni-serif)]";

export function Proof() {
  return (
    <section aria-label="Rakamlarla IonBATech" className="bg-[#060a1c] px-[clamp(1.25rem,6vw,6rem)] py-[clamp(5rem,14svh,10rem)]">
      <dl className="grid gap-12 md:grid-cols-3 md:gap-0 md:divide-x md:divide-white/15">
        {statsSection.stats.map((s) => (
          <div key={s.key} className="md:px-10 md:first:pl-0 md:last:pr-0">
            <dd className={`${SERIF} text-[clamp(4.5rem,11vw,9rem)] leading-none tabular-nums`}>
              <CountUp end={s.value} />
              {s.format === "plus" ? "+" : null}
              {s.format === "unit" ? <span className="ml-2 text-[0.4em]">{s.unit}</span> : null}
            </dd>
            <dt className="mt-3 text-sm text-white/65">{s.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Process() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const line = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <section id="surec" aria-label={processSection.title} className="bg-[#060a1c] px-[clamp(1.25rem,6vw,6rem)] pb-[clamp(5rem,14svh,10rem)]">
      <div className="grid gap-10 md:grid-cols-[minmax(0,22rem)_1fr] md:gap-16">
        <h2 className={`${SERIF} text-[clamp(2.6rem,5.6vw,5rem)] leading-[0.95] md:sticky md:top-28 md:self-start`}>{processSection.title}</h2>
        <div ref={ref} className="relative">
          <div aria-hidden className="absolute bottom-3 left-[1.1rem] top-3 w-px bg-white/15" />
          <motion.div aria-hidden className="absolute bottom-3 left-[1.1rem] top-3 w-px origin-top bg-white" style={{ scaleY: line }} />
          <ol className="space-y-[clamp(2.5rem,9svh,5rem)]">
            {processSection.steps.map((step, i) => (
              <li key={step.title} className="relative pl-14">
                <span className="absolute left-0 top-0 flex size-9 items-center justify-center rounded-full border border-white/40 bg-[#060a1c] font-mono text-sm tabular-nums">
                  {i + 1}
                </span>
                <h3 className={`${SERIF} text-[clamp(1.7rem,3vw,2.6rem)] leading-tight`}>{step.title}</h3>
                <p className="mt-2 max-w-md text-white/70">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
