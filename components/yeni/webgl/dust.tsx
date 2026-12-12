"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform vec3 uBox;
  attribute float aSeed;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float h = uBox.y;
    p.y = mod(p.y + uTime * 0.05 * (0.4 + aSeed) + uScroll * (0.3 + aSeed) + h * 0.5, h) - h * 0.5;
    p.x += sin(uTime * 0.3 + aSeed * 12.0) * 0.25;
    p.z += cos(uTime * 0.2 + aSeed * 7.0) * 0.15;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (1.5 + aSeed * 4.5) * uSize * uPixelRatio * (6.0 / max(0.5, -mv.z));
    vAlpha = (0.25 + 0.75 * fract(aSeed * 7.0)) * (0.55 + 0.45 * sin(uTime * (0.5 + aSeed) + aSeed * 20.0));
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, a * vAlpha * uOpacity);
  }
`;

type Props = {
  count?: number;
  /** Parçacıkların dağıldığı kutu (genişlik, yükseklik, derinlik). */
  box?: [number, number, number];
  color?: string;
  opacity?: number;
  size?: number;
  /** Sayfa kaydırması (ekran yüksekliği cinsinden) okunur; parçacıklar paralaks yapar. */
  scrollRef?: React.RefObject<number>;
};

/** Yumuşak, ışıkta süzülen toz parçacıkları (tek draw call, GPU'da hareket). */
export function DustPoints({
  count = 400,
  box = [16, 10, 8],
  color = "#ffeccc",
  opacity = 0.55,
  size = 1,
  scrollRef,
}: Props) {
  const gl = useThree((s) => s.gl);
  const material = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    let s = 11;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rnd() - 0.5) * box[0];
      pos[i * 3 + 1] = (rnd() - 0.5) * box[1];
      pos[i * 3 + 2] = (rnd() - 0.5) * box[2];
      seed[i] = rnd();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count, box]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uPixelRatio: { value: 1 },
      uSize: { value: size },
      uBox: { value: new THREE.Vector3(...box) },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    }),
    [box, color, opacity, size]
  );

  useFrame((state) => {
    const m = material.current;
    if (!m) return;
    m.uniforms.uTime.value = state.clock.elapsedTime;
    m.uniforms.uPixelRatio.value = gl.getPixelRatio();
    if (scrollRef) m.uniforms.uScroll.value = scrollRef.current ?? 0;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

