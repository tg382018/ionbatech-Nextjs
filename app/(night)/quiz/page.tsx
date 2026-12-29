import type { Metadata } from "next";

import { NightFooter } from "@/components/yeni/night-footer";
import { SolarCalculatorWizard } from "@/components/solar-calculator/solar-calculator-wizard";

export const metadata: Metadata = {
  title: "Güneş enerjisi tasarruf hesaplayıcısı",
  description:
    "Cihazlarınıza göre tahmini elektrik ihtiyacını ve yıllık tasarruf potansiyelini ücretsiz hesaplayın.",
  alternates: { canonical: "/quiz" },
};

export default function QuizPage() {
  return (
    <>
      <main className="min-h-svh pt-24 sm:pt-28">
        <SolarCalculatorWizard />
      </main>
      <NightFooter />
    </>
  );
}
