import { Instrument_Serif } from "next/font/google";

import { Atmosphere } from "@/components/yeni/atmosphere";
import { YeniHeader } from "@/components/yeni/yeni-header";

import "./yeni.css";

const display = Instrument_Serif({
  variable: "--font-yeni-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

/** Ana sayfa, blog ve hesaplayıcı için ortak sinematik koyu tema + header. */
export default function NightLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${display.variable} theme-night relative flex-1 bg-[#060a1c] text-white [overflow-x:clip]`}>
      <YeniHeader />
      {children}
      <Atmosphere />
    </div>
  );
}
