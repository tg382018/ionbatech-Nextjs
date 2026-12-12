"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { solutionsSection } from "@/lib/constants";

/** Dikey kaydırmayı yatay harekete çeviren çözüm şeridi. */
export function SolutionsReel() {
  const ref = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [max, setMax] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0.04, 0.96], [0, -max]);
  const bar = useTransform(scrollYProgress, [0.04, 0.96], ["0%", "100%"]);

  useEffect(() => {
    const measure = () => {
      const t = trackRef.current;
      if (t) setMax(Math.max(0, t.scrollWidth - window.innerWidth));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <section
      id="cozumler"
      ref={ref}
      aria-label={solutionsSection.title}
      className="relative bg-[#060a1c]"
      style={{ height: `${solutionsSection.items.length * 70 + 100}svh` }}
    >
      <div className="sticky top-0 flex h-svh flex-col justify-center overflow-hidden">
        <motion.div ref={trackRef} style={{ x }} className="flex w-max items-stretch gap-[clamp(1rem,3vw,2.5rem)] px-[clamp(1.25rem,6vw,6rem)]">
          <div className="flex w-[min(80vw,26rem)] shrink-0 flex-col justify-center pr-6">
            <h2 className="font-[family-name:var(--font-yeni-serif)] text-[clamp(2.6rem,5.6vw,5rem)] leading-[0.95]">{solutionsSection.title}</h2>
            <p className="mt-5 text-[clamp(1rem,1.2vw,1.1rem)] leading-relaxed text-white/75">{solutionsSection.subtitle}</p>
          </div>
          {solutionsSection.items.map((item) => (
            <article
              key={item.title}
              className="yn-card group flex h-[min(66svh,38rem)] w-[min(86vw,60rem)] shrink-0 flex-col overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#111a3d] to-[#0b1130] md:flex-row"
            >
              <div className="relative h-[38%] shrink-0 md:h-auto md:w-[52%]">
                <Image
                  src={item.imageSrc}
                  alt={item.imageAlt}
                  fill
                  sizes="(min-width: 768px) 32rem, 86vw"
                  className="object-cover saturate-[0.85] transition-transform duration-[1.4s] ease-out group-hover:scale-[1.06]"
                />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0e1430] via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-[#0e1430]" />
              </div>
              <div className="flex min-h-0 flex-1 flex-col justify-center gap-4 p-[clamp(1.25rem,2.4vw,2.25rem)]">
                <h3 className="font-[family-name:var(--font-yeni-serif)] text-[clamp(1.7rem,2.8vw,2.5rem)] leading-[1.02]">{item.title}</h3>
                <p className="text-sm leading-relaxed text-white/75">{item.description}</p>
                <ul className="hidden divide-y divide-white/10 border-y border-white/10 text-sm text-white/80 lg:block">
                  {item.benefits.map((b) => (
                    <li key={b} className="py-2">{b}</li>
                  ))}
                </ul>
                <a
                  href={item.href}
                  className="mt-1 inline-flex w-fit rounded-full border border-white/35 bg-white/[0.04] px-5 py-2 backdrop-blur-sm text-sm font-medium transition-colors hover:bg-white hover:text-[#0c1230] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Mağazada incele
                </a>
              </div>
            </article>
          ))}
        </motion.div>
        <div aria-hidden className="absolute inset-x-[clamp(1.25rem,6vw,6rem)] bottom-8 h-px bg-white/15">
          <motion.div className="h-px bg-white" style={{ width: bar }} />
        </div>
      </div>
    </section>
  );
}
