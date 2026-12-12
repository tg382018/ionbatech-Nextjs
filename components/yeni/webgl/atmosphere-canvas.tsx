"use client";

import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";

import { DustPoints } from "@/components/yeni/webgl/dust";

/** Sayfa boyunca süzülen ışık tozu; kaydırmayla hafif paralaks yapar. */
export function AtmosphereCanvas() {
  const scroll = useRef(0);
  const [visible, setVisible] = useState(true);
  const [small, setSmall] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      scroll.current = window.scrollY / Math.max(1, window.innerHeight);
    };
    const onVis = () => setVisible(document.visibilityState === "visible");
    onScroll();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSmall(window.matchMedia("(max-width: 767px), (pointer: coarse)").matches);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <Canvas
      frameloop={visible ? "always" : "never"}
      dpr={[1, 1.25]}
      camera={{ fov: 50, position: [0, 0, 6] }}
      gl={{ antialias: false, alpha: true, powerPreference: "low-power" }}
    >
      <DustPoints count={small ? 90 : 220} box={[16, 10, 6]} opacity={0.5} size={1.1} scrollRef={scroll} />
    </Canvas>
  );
}
