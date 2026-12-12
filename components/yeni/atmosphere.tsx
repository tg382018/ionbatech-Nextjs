"use client";

import { useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { canUseWebGL } from "@/components/yeni/webgl/support";

const AtmosphereCanvas = dynamic(() => import("@/components/yeni/webgl/atmosphere-canvas").then((m) => m.AtmosphereCanvas), {
  ssr: false,
});

/**
 * Tüm sayfanın üstünde duran sinematik katman: WebGL ışık tozu, film greni ve vinyet.
 * Tıklamaları engellemez; hareket azaltılmışsa yalnızca gren ve vinyet kalır.
 */
export function Atmosphere() {
  const reduce = useReducedMotion();
  const [webgl, setWebgl] = useState(false);

  useEffect(() => {
    // Yetenek kontrolü yalnızca istemcide yapılabilir.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWebgl(!reduce && canUseWebGL());
  }, [reduce]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40">
      {webgl ? (
        <div className="absolute inset-0 opacity-70 mix-blend-screen">
          <AtmosphereCanvas />
        </div>
      ) : null}
      <div className="yn-vignette absolute inset-0" />
      <div className="yn-grain yn-grain-move absolute -inset-[50%] opacity-[0.07] mix-blend-overlay" />
    </div>
  );
}
