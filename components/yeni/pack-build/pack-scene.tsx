"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { stepProgress } from "@/components/yeni/pack-build/steps";
import { DustPoints } from "@/components/yeni/webgl/dust";

// 8S3P'ye yakın bir düzen: 6 × 4 = 24 silindirik LiFePO₄ hücre.
const COLS = 6;
const ROWS = 4;
const N = COLS * ROWS;
const PITCH = 0.74;
const R = 0.33;
const H = 1.5;
const W = COLS * PITCH;
const D = ROWS * PITCH;
const HERO = 1 * COLS + 2;
/** Kamera duraklarının bakış noktasına uzaklık çarpanı. */
const DIST = 1.55;
/** Shirink kaplamanın üst yüzeyi (BMS çiplerini de örter). */
const SHRINK_TOP = H / 2 + 0.34;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** [a,b] aralığını 0..1'e taşır. */
const span = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));

const cellPos = (i: number) =>
  new THREE.Vector3((i % COLS - (COLS - 1) / 2) * PITCH, 0, (Math.floor(i / COLS) - (ROWS - 1) / 2) * PITCH);

/** Kamera durakları: her adımın sonunda kameranın bulunduğu yer ve baktığı nokta. */
const CAMERA: { pos: [number, number, number]; look: [number, number, number] }[] = [
  { pos: [0.2, 0.7, 3.4], look: [0, 0.15, 0] },
  { pos: [2.8, 4.4, 6.4], look: [0, 0, 0] },
  { pos: [0.9, 4.9, 3.4], look: [0, 0.6, 0] },
  { pos: [-3.0, 3.6, 5.4], look: [0, 0.4, 0] },
  { pos: [0, 2.3, 7.6], look: [0, 0.05, 0] },
];

function Environment() {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [get]);
  return null;
}

/** Paket etiketi: tek seferlik çizilen canvas dokusu. */
function useLabelTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 384;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#f4f1ea";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#126458";
      ctx.fillRect(0, 0, 22, c.height);
      ctx.fillStyle = "#0c1230";
      ctx.font = "600 96px Georgia, serif";
      ctx.fillText("IonBATech", 70, 140);
      ctx.font = "500 54px system-ui, sans-serif";
      ctx.fillStyle = "#2b3350";
      ctx.fillText("LiFePO₄  ·  25,6 V  ·  18 Ah", 72, 238);
      ctx.font = "400 34px ui-monospace, monospace";
      ctx.fillStyle = "#6b7280";
      ctx.fillText("8S3P · 32700 · BMS 40A", 72, 316);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);
}

function Pack({ progress }: { progress: MotionValue<number> }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);

  const group = useRef<THREE.Group>(null);
  const cells = useRef<THREE.InstancedMesh>(null);
  const caps = useRef<THREE.InstancedMesh>(null);
  const bands = useRef<THREE.InstancedMesh>(null);
  const holderTop = useRef<THREE.Mesh>(null);
  const holderBottom = useRef<THREE.Mesh>(null);
  const strips = useRef<(THREE.Mesh | null)[]>([]);
  const bms = useRef<THREE.Group>(null);
  const cableRed = useRef<THREE.Mesh>(null);
  const cableBlack = useRef<THREE.Mesh>(null);
  const shrink = useRef<THREE.Mesh>(null);
  const label = useRef<THREE.Mesh>(null);
  const led = useRef<THREE.Mesh>(null);
  const sparkLight = useRef<THREE.PointLight>(null);
  const sparkCore = useRef<THREE.Mesh>(null);
  const sparks = useRef<THREE.Points>(null);

  const smooth = useRef(0);
  const look = useMemo(() => new THREE.Vector3(), []);
  const tmp = useMemo(
    () => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(), p: new THREE.Vector3() }),
    []
  );
  const homes = useMemo(() => Array.from({ length: N }, (_, i) => cellPos(i)), []);
  // Hücrelerin iniş sırası: merkezden dışa doğru.
  const order = useMemo(() => {
    const idx = homes.map((h, i) => ({ i, d: h.length() }));
    idx.sort((a, b) => a.d - b.d);
    const o = new Array<number>(N);
    idx.forEach((x, rank) => (o[x.i] = rank / N));
    return o;
  }, [homes]);

  const labelTex = useLabelTexture();
  const shrinkGeo = useMemo(() => new RoundedBoxGeometry(W + 0.34, H + 0.68, D + 0.34, 6, 0.16), []);

  const cables = useMemo(() => {
    const mk = (z: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(W / 2 - 0.5, H / 2 + 0.3, z),
          new THREE.Vector3(W / 2 + 0.2, H / 2 + 0.35, z),
          new THREE.Vector3(W / 2 + 0.75, 0.2, z * 1.4),
          new THREE.Vector3(W / 2 + 1.4, -0.4, z * 2.2),
        ]),
        48,
        0.045,
        10
      );
    return { red: mk(-0.18), black: mk(0.18), indexCount: 48 * 10 * 6 };
  }, []);

  const sparkGeo = useMemo(() => {
    const n = 90;
    const pos = new Float32Array(n * 3);
    const seed = new Float32Array(n * 4);
    let s = 3;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      seed[i * 4] = rnd();
      seed[i * 4 + 1] = (rnd() - 0.5) * 2;
      seed[i * 4 + 2] = (rnd() - 0.5) * 2;
      seed[i * 4 + 3] = 0.6 + rnd() * 1.4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return { g, seed, n };
  }, []);

  useEffect(() => () => {
    cables.red.dispose();
    cables.black.dispose();
    sparkGeo.g.dispose();
    labelTex.dispose();
    shrinkGeo.dispose();
  }, [cables, sparkGeo, labelTex, shrinkGeo]);

  useFrame((state, dt) => {
    const target = progress.get();
    smooth.current += (target - smooth.current) * Math.min(1, dt * 5);
    const p = smooth.current;
    const t = state.clock.elapsedTime;
    const s1 = stepProgress(p, 1);
    const s2 = stepProgress(p, 2);
    const s3 = stepProgress(p, 3);
    const s4 = stepProgress(p, 4);

    // ── Kamera ────────────────────────────────────────────────
    const f = clamp01(p) * (CAMERA.length - 1);
    const k = Math.min(CAMERA.length - 2, Math.floor(f));
    const kt = ease(f - k);
    const a = CAMERA[k];
    const b = CAMERA[k + 1];
    const aspect = size.width / Math.max(1, size.height);
    const pull = aspect < 1 ? Math.min(2.1, 0.95 / aspect) : 1;
    look.set(lerp(a.look[0], b.look[0], kt), lerp(a.look[1], b.look[1], kt), lerp(a.look[2], b.look[2], kt));
    const dist = DIST * pull;
    camera.position.set(
      look.x + (lerp(a.pos[0], b.pos[0], kt) - look.x) * dist + Math.sin(t * 0.6) * 0.04,
      look.y + (lerp(a.pos[1], b.pos[1], kt) - look.y) * dist + Math.sin(t * 0.9) * 0.03,
      look.z + (lerp(a.pos[2], b.pos[2], kt) - look.z) * dist
    );
    camera.lookAt(look);
    // Masaüstünde sahne sağa kayar, sol taraf metne kalır.
    // Dikey ekranda metin altta durur, sahne üst yarıya çıkar.
    const shift = aspect > 1.15 ? -size.width * 0.16 : 0;
    const lift = aspect < 0.9 ? size.height * 0.2 : 0;
    camera.setViewOffset(size.width, size.height, shift, lift, size.width, size.height);

    // ── Paket dönüşü ──────────────────────────────────────────
    if (group.current) {
      group.current.rotation.y = -0.5 + 0.85 * clamp01(p * 1.25) + Math.PI * 2 * ease(span(s4, 0.35, 1));
    }

    // ── Hücreler ──────────────────────────────────────────────
    const { m, q, e, s, p: v } = tmp;
    for (let i = 0; i < N; i++) {
      const home = homes[i];
      let scale = 1;
      if (i === HERO) {
        // Yakın plan: eğik, yavaşça dönen tek hücre; sonra yerine iner.
        const back = ease(span(s1, 0, 0.45));
        v.set(lerp(0, home.x, back), lerp(0.25 + Math.sin(t * 1.2) * 0.04, 0, back), lerp(0, home.z, back));
        e.set(lerp(0.35, 0, back), lerp(t * 0.35, 0, back), lerp(-0.5, 0, back));
      } else {
        const d = order[i] * 0.6;
        const tt = easeOut(span(s1, 0.1 + d, 0.4 + d));
        scale = tt <= 0 ? 0.0001 : lerp(0.7, 1, tt);
        v.set(home.x, lerp(4.2, 0, tt), home.z);
        e.set(0, (1 - tt) * 2.5, (1 - tt) * 0.6);
      }
      q.setFromEuler(e);
      s.setScalar(scale);
      m.compose(v, q, s);
      cells.current?.setMatrixAt(i, m);
      bands.current?.setMatrixAt(i, m);
      // Kapaklar: hücre matrisine göre üst/alt.
      for (let c = 0; c < 2; c++) {
        const off = new THREE.Vector3(0, (c === 0 ? 1 : -1) * (H / 2 + 0.012), 0).applyQuaternion(q).multiplyScalar(scale);
        m.compose(v.clone().add(off), q, s);
        caps.current?.setMatrixAt(i * 2 + c, m);
      }
    }
    if (cells.current) cells.current.instanceMatrix.needsUpdate = true;
    if (bands.current) bands.current.instanceMatrix.needsUpdate = true;
    if (caps.current) caps.current.instanceMatrix.needsUpdate = true;

    // ── Holder ────────────────────────────────────────────────
    const hv = ease(span(s1, 0.55, 1));
    for (const [ref, sign] of [
      [holderTop, 1],
      [holderBottom, -1],
    ] as const) {
      const mesh = ref.current;
      if (!mesh) continue;
      mesh.visible = hv > 0.001;
      mesh.position.y = sign * (H / 2 - 0.16) + sign * (1 - hv) * 1.2;
      (mesh.material as THREE.MeshStandardMaterial).opacity = hv;
    }

    // ── Nikel şeritler ve kaynak ──────────────────────────────
    strips.current.forEach((mesh, r) => {
      if (!mesh) return;
      const st = ease(span(s2, r * 0.08, 0.3 + r * 0.08));
      mesh.visible = st > 0.001;
      mesh.position.x = (1 - st) * 6;
      (mesh.material as THREE.MeshStandardMaterial).opacity = st;
    });
    const weldPhase = span(s2, 0.38, 0.98);
    const welding = weldPhase > 0 && weldPhase < 1;
    const wi = Math.min(N - 1, Math.floor(weldPhase * N));
    const wp = homes[wi];
    const flicker = welding ? 0.55 + 0.45 * Math.sin(t * 60) * Math.sin(t * 23) : 0;
    if (sparkLight.current) {
      sparkLight.current.position.set(wp.x, H / 2 + 0.25, wp.z);
      sparkLight.current.intensity = flicker * 6;
    }
    if (sparkCore.current) {
      sparkCore.current.visible = welding;
      sparkCore.current.position.set(wp.x, H / 2 + 0.06, wp.z);
      sparkCore.current.scale.setScalar(0.05 + flicker * 0.08);
    }
    if (sparks.current) {
      sparks.current.visible = welding;
      const pos = sparks.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sparkGeo.n; i++) {
        const sd = sparkGeo.seed;
        const age = (t * sd[i * 4 + 3] + sd[i * 4]) % 1;
        pos.setXYZ(
          i,
          wp.x + sd[i * 4 + 1] * age * 0.9,
          H / 2 + 0.06 + age * 1.1 * sd[i * 4 + 3] - age * age * 1.6,
          wp.z + sd[i * 4 + 2] * age * 0.9
        );
      }
      pos.needsUpdate = true;
    }

    // ── BMS ve kablolar ───────────────────────────────────────
    const bv = ease(span(s3, 0, 0.55));
    if (bms.current) {
      bms.current.visible = bv > 0.001;
      bms.current.position.y = H / 2 + 0.16 + (1 - bv) * 2.6;
      bms.current.rotation.z = (1 - bv) * 0.4;
    }
    const cv = Math.floor(ease(span(s3, 0.5, 1)) * cables.indexCount);
    for (const c of [cableRed.current, cableBlack.current]) {
      if (!c) continue;
      c.visible = cv > 0;
      c.geometry.setDrawRange(0, cv - (cv % 3));
    }

    // ── Shirink, etiket, test LED'i ───────────────────────────
    const sv = ease(span(s4, 0, 0.45));
    if (shrink.current) {
      shrink.current.visible = sv > 0.001;
      shrink.current.scale.setScalar(lerp(1.22, 1, sv));
      (shrink.current.material as THREE.MeshPhysicalMaterial).opacity = sv * 0.94;
    }
    if (label.current) {
      const lv = span(s4, 0.3, 0.55);
      label.current.visible = lv > 0;
      (label.current.material as THREE.MeshBasicMaterial).opacity = lv;
    }
    if (led.current) {
      const on = span(s4, 0.55, 0.7);
      led.current.visible = on > 0;
      (led.current.material as THREE.MeshBasicMaterial).color.setRGB(0.2 * on, (0.6 + 0.4 * Math.sin(t * 4)) * on, 0.35 * on);
    }
  });

  return (
    <group ref={group}>
      {/* Hücreler: gövde, etiket bandı, kapaklar */}
      <instancedMesh ref={cells} args={[undefined, undefined, N]} castShadow receiveShadow frustumCulled={false}>
        <cylinderGeometry args={[R, R, H, 48, 1]} />
        <meshPhysicalMaterial color="#0f6a5e" roughness={0.32} metalness={0.1} clearcoat={1} clearcoatRoughness={0.18} />
      </instancedMesh>
      <instancedMesh ref={bands} args={[undefined, undefined, N]} frustumCulled={false}>
        <cylinderGeometry args={[R * 1.006, R * 1.006, 0.16, 48, 1, true]} />
        <meshStandardMaterial color="#e9e3d3" roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={caps} args={[undefined, undefined, N * 2]} frustumCulled={false}>
        <cylinderGeometry args={[R * 0.92, R * 0.92, 0.03, 40, 1]} />
        <meshStandardMaterial color="#d4d7dd" metalness={1} roughness={0.22} />
      </instancedMesh>

      {/* Holder plakaları */}
      <mesh ref={holderTop} visible={false} castShadow receiveShadow>
        <boxGeometry args={[W + 0.22, 0.14, D + 0.22]} />
        <meshStandardMaterial color="#1a1e2b" roughness={0.75} transparent opacity={0} />
      </mesh>
      <mesh ref={holderBottom} visible={false} castShadow receiveShadow>
        <boxGeometry args={[W + 0.22, 0.14, D + 0.22]} />
        <meshStandardMaterial color="#1a1e2b" roughness={0.75} transparent opacity={0} />
      </mesh>

      {/* Nikel şeritler (her sıra için) */}
      {Array.from({ length: ROWS }, (_, r) => (
        <mesh
          key={r}
          ref={(el) => {
            strips.current[r] = el;
          }}
          visible={false}
          position={[0, H / 2 + 0.035, (r - (ROWS - 1) / 2) * PITCH]}
          castShadow
        >
          <boxGeometry args={[W - 0.18, 0.025, 0.4]} />
          <meshStandardMaterial color="#dadde3" metalness={1} roughness={0.28} transparent opacity={0} />
        </mesh>
      ))}

      {/* Kaynak kıvılcımı */}
      <pointLight ref={sparkLight} color="#b9dcff" intensity={0} distance={4} decay={2} />
      <mesh ref={sparkCore} visible={false}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial color="#e8f4ff" toneMapped={false} />
      </mesh>
      <points ref={sparks} geometry={sparkGeo.g} visible={false} frustumCulled={false}>
        <pointsMaterial color="#ffd38a" size={0.05} sizeAttenuation transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>

      {/* BMS kartı */}
      <group ref={bms} visible={false} position={[W / 2 - 1.5, H / 2 + 0.16, 0]}>
        <mesh castShadow>
          <boxGeometry args={[2.4, 0.06, 1.15]} />
          <meshStandardMaterial color="#0b3d30" roughness={0.45} />
        </mesh>
        {[
          [-0.7, 0.2, 0.42, 0.42],
          [0.05, -0.25, 0.6, 0.3],
          [0.7, 0.18, 0.3, 0.3],
          [-0.2, 0.32, 0.22, 0.16],
        ].map(([x, z, w, d], i) => (
          <mesh key={i} position={[x, 0.07, z]} castShadow>
            <boxGeometry args={[w, 0.08, d]} />
            <meshStandardMaterial color="#111318" roughness={0.4} />
          </mesh>
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={`p${i}`} position={[-1.05 + i * 0.3, 0.045, -0.48]}>
            <boxGeometry args={[0.12, 0.03, 0.08]} />
            <meshStandardMaterial color="#c9a25a" metalness={1} roughness={0.3} />
          </mesh>
        ))}
      </group>
      <mesh ref={cableRed} geometry={cables.red} visible={false} castShadow>
        <meshStandardMaterial color="#c8323a" roughness={0.45} />
      </mesh>
      <mesh ref={cableBlack} geometry={cables.black} visible={false} castShadow>
        <meshStandardMaterial color="#15171c" roughness={0.45} />
      </mesh>

      {/* Shirink kaplama, etiket ve durum LED'i */}
      <mesh ref={shrink} geometry={shrinkGeo} visible={false} position={[0, 0.13, 0]} castShadow>
        <meshPhysicalMaterial color="#0e4f6e" roughness={0.22} metalness={0.05} clearcoat={1} clearcoatRoughness={0.1} transparent opacity={0} />
      </mesh>
      <mesh ref={label} visible={false} position={[0, 0.13, D / 2 + 0.176]}>
        <planeGeometry args={[2.7, 1.01]} />
        <meshBasicMaterial map={labelTex} transparent opacity={0} toneMapped={false} />
      </mesh>
      <mesh ref={led} visible={false} position={[W / 2 - 0.25, SHRINK_TOP + 0.01, D / 2 - 0.25]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshBasicMaterial color="#000000" toneMapped={false} />
      </mesh>
    </group>
  );
}

type SceneProps = {
  progress: MotionValue<number>;
  /** Ekranda değilken çizimi durdurur. */
  active: boolean;
  lowPower: boolean;
};

/** "Hücreden pakete" WebGL sahnesi. Kaydırma ilerlemesi doğrudan useFrame içinde okunur. */
export function PackScene({ progress, active, lowPower }: SceneProps) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={lowPower ? [1, 1.25] : [1, 1.75]}
      shadows={!lowPower}
      camera={{ fov: 34, near: 0.1, far: 80, position: [0.3, 1, 5.2] }}
      gl={{ antialias: !lowPower, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      aria-hidden
    >
      <fog attach="fog" args={["#060a1c", 13, 30]} />
      <Environment />
      <ambientLight intensity={0.12} color="#9fb4ff" />
      <directionalLight
        position={[4, 7, 3.5]}
        intensity={2.4}
        color="#ffdcb0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-6, 3, -5]} intensity={2.2} color="#5f8dff" />
      <spotLight position={[0, 9, 0]} angle={0.45} penumbra={0.9} intensity={18} color="#ffe9c8" distance={20} />
      <Pack progress={progress} />
      <mesh rotation-x={-Math.PI / 2} position={[0, -H / 2 - 0.24, 0]} receiveShadow>
        <circleGeometry args={[14, 64]} />
        <meshStandardMaterial color="#0a0f24" roughness={0.92} />
      </mesh>
      <DustPoints count={lowPower ? 140 : 320} box={[12, 7, 9]} opacity={0.45} size={0.8} />
    </Canvas>
  );
}
