import type { Metadata } from "next";
import { Instrument_Serif } from "next/font/google";

import "./yeni.css";

const display = Instrument_Serif({
  variable: "--font-yeni-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "IonBATech — Güneşi saklıyoruz",
  description:
    "Solar ve LiFePO₄ depolama sistemleri: bir günün enerji akışını kaydırarak izleyin. Tasarım Kayseri'de, kurulum 81 ilde.",
  robots: { index: false, follow: false },
};

export default function YeniLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${display.variable} relative bg-[#060a1c] text-white [overflow-x:clip]`}>{children}</div>;
}
