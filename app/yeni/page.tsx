import { Atmosphere } from "@/components/yeni/atmosphere";
import { Closing } from "@/components/yeni/closing";
import { DayScene } from "@/components/yeni/day-scene";
import { Manifesto } from "@/components/yeni/manifesto";
import { PackBuildSection } from "@/components/yeni/pack-build/pack-build-section";
import { Process, Proof } from "@/components/yeni/proof-process";
import { SolutionsReel } from "@/components/yeni/solutions-reel";
import { YeniHeader } from "@/components/yeni/yeni-header";

export default function YeniPage() {
  return (
    <>
      <YeniHeader />
      <main>
        <DayScene />
        <PackBuildSection />
        <Manifesto />
        <SolutionsReel />
        <Proof />
        <Process />
      </main>
      <Closing />
      <Atmosphere />
    </>
  );
}
