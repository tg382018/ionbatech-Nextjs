import type { Metadata } from "next";

import { Closing } from "@/components/yeni/closing";
import { DayScene } from "@/components/yeni/day-scene";
import { Manifesto } from "@/components/yeni/manifesto";
import { PackBuildSection } from "@/components/yeni/pack-build/pack-build-section";
import { Process } from "@/components/yeni/proof-process";
import { SolutionsReel } from "@/components/yeni/solutions-reel";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <>
      <main>
        <DayScene />
        <PackBuildSection />
        <Manifesto />
        <SolutionsReel />
        <Process />
      </main>
      <Closing />
    </>
  );
}
