"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import {
  Color,
  ExtrudeGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  Shape,
  Vector3,
} from "three";
import { ANIMALS, animalUrl, isDino } from "@/lib/animals";
import { POP_COLORS } from "@/lib/palette";
import { analyzeFace } from "@/lib/face";
import { Animal } from "./Animal";

/**
 * Suspends until every animal model is loaded, pre-computes each face
 * (eye / cheek spots) so play never stutters, then calls onReady once.
 */
export function Warmup({ onReady }: { onReady: () => void }) {
  const gltfs = useGLTF(ANIMALS.map(animalUrl));
  const [compiled, setCompiled] = useState(false);
  // analyzeFace caches per model, so this is cheap after the first time.
  const analyzed = useMemo(() => gltfs.every((g, i) => isDino(ANIMALS[i]) || analyzeFace(g.scene)), [gltfs]);
  const done = useCallback(() => {
    setCompiled(true);
    onReady();
  }, [onReady]);
  return analyzed && !compiled ? <ShaderWarmup onDone={done} /> : null;
}

/**
 * Mounts one of everything far off-screen, compiles all shaders up front
 * (so the first hit never stutters), then unmounts.
 */
function ShaderWarmup({ onDone }: { onDone: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let cancelled = false;
    const id = requestAnimationFrame(() => {
      const compile = gl.compileAsync ? gl.compileAsync(scene, camera) : Promise.resolve(gl.compile(scene, camera));
      compile.finally(() => !cancelled && onDone());
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [gl, scene, camera, onDone]);
  return (
    <group position={[1000, 1000, 0]}>
      {ANIMALS.map((a) => (
        <Animal key={a} animal={a} />
      ))}
      <Burst position={[0, 0, 0]} seed={0.5} bornAt={0} />
      <Hearts position={[0, 0, 0]} seed={0.5} bornAt={0} />
    </group>
  );
}

/** Very slow pastel hue drift of the background (one loop ≈ 90 s). */
export function BackgroundShift() {
  const target = useMemo(() => new Color(), []);
  useFrame(({ scene, clock }) => {
    const bg = scene.background;
    if (!(bg instanceof Color)) return;
    const hue = (0.08 + clock.elapsedTime / 90) % 1;
    target.setHSL(hue, 0.75, 0.94);
    bg.lerp(target, 0.05);
  });
  return null;
}

/** Tiny deterministic PRNG so bursts are random but render-pure. */
function mulberry32(seed: number) {
  let a = Math.floor(seed * 2 ** 32) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A chunky little heart, centered, about 1 unit wide. */
function heartGeometry() {
  const s = new Shape();
  s.moveTo(0, -0.45);
  s.bezierCurveTo(-0.15, -0.3, -0.5, -0.1, -0.5, 0.15);
  s.bezierCurveTo(-0.5, 0.4, -0.25, 0.5, -0.12, 0.45);
  s.bezierCurveTo(-0.05, 0.42, 0, 0.35, 0, 0.3);
  s.bezierCurveTo(0, 0.35, 0.05, 0.42, 0.12, 0.45);
  s.bezierCurveTo(0.25, 0.5, 0.5, 0.4, 0.5, 0.15);
  s.bezierCurveTo(0.5, -0.1, 0.15, -0.3, 0, -0.45);
  const g = new ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 10 });
  g.center();
  return g;
}
const HEART = heartGeometry();
const HEART_COLORS = ["#ff8fab", "#ff6f9c", "#ffb3c7", "#f79ad3"];
const HEART_COUNT = 3;
const HEART_LIFE = 1.8;

/** A few soft pink hearts that drift up and sway, then fade. */
export function Hearts({ position, seed, bornAt }: { position: [number, number, number]; seed: number; bornAt: number }) {
  const mesh = useRef<InstancedMesh>(null);
  const mat = useRef<MeshStandardMaterial>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const parts = useMemo(() => {
    const rnd = mulberry32(seed + 0.5);
    return Array.from({ length: HEART_COUNT }, (_, i) => ({
      x: (i - 1) * 0.55 + (rnd() - 0.5) * 0.3,
      delay: i * 0.12 + rnd() * 0.1,
      rise: 1.4 + rnd() * 0.6,
      sway: rnd() * Math.PI * 2,
      size: 0.16 + rnd() * 0.08,
      color: new Color(HEART_COLORS[Math.floor(rnd() * HEART_COLORS.length)]),
    }));
  }, [seed]);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    parts.forEach((p, i) => m.setColorAt(i, p.color));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [parts]);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const age = (performance.now() - bornAt) / 1000;
    if (age > HEART_LIFE + 0.4) {
      m.visible = false;
      return;
    }
    parts.forEach((p, i) => {
      const t = Math.max(age - p.delay, 0);
      const k = Math.min(t / 0.25, 1); // pop in
      dummy.position.set(
        position[0] + p.x + Math.sin(t * 3 + p.sway) * 0.15,
        position[1] + 1.3 + t * p.rise * 0.8,
        position[2] + 0.4,
      );
      dummy.rotation.set(0, 0, Math.sin(t * 2.5 + p.sway) * 0.3);
      dummy.scale.setScalar(p.size * k * (1 + Math.sin(t * 8) * 0.06));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    if (mat.current) mat.current.opacity = Math.max(1 - Math.max(age - 0.8, 0) / HEART_LIFE, 0);
  });

  return (
    <instancedMesh ref={mesh} args={[HEART, undefined, HEART_COUNT]} frustumCulled={false}>
      <meshStandardMaterial ref={mat} transparent roughness={0.35} emissive="#ff8fab" emissiveIntensity={0.25} />
    </instancedMesh>
  );
}

const BURST_COUNT = 10;
const BURST_LIFE = 1.1; // seconds

/** A soft puff of little pastel stars around each new animal. */
export function Burst({
  position,
  seed,
  bornAt,
}: {
  position: [number, number, number];
  seed: number;
  bornAt: number;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const mat = useRef<MeshStandardMaterial>(null);

  const parts = useMemo(() => {
    const rnd = mulberry32(seed);
    return Array.from({ length: BURST_COUNT }, () => {
      const a = rnd() * Math.PI * 2;
      const speed = 1.2 + rnd() * 1.4;
      return {
        dir: new Vector3(Math.cos(a) * speed, Math.sin(a) * speed + 0.8, (rnd() - 0.5) * 0.8),
        spin: rnd() * 6,
        size: 0.12 + rnd() * 0.1,
        color: new Color(POP_COLORS[Math.floor(rnd() * POP_COLORS.length)]),
      };
    });
  }, [seed]);

  const dummy = useMemo(() => new Object3D(), []);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    parts.forEach((p, i) => m.setColorAt(i, p.color));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [parts]);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const t = (performance.now() - bornAt) / 1000;
    if (t > BURST_LIFE) {
      m.visible = false;
      return;
    }
    const k = 1 - Math.exp(-t * 3); // ease out
    parts.forEach((p, i) => {
      dummy.position.set(
        position[0] + p.dir.x * k,
        position[1] + 0.8 + p.dir.y * k - t * t * 0.8,
        position[2] + p.dir.z * k,
      );
      dummy.rotation.set(t * p.spin, t * p.spin, 0);
      dummy.scale.setScalar(p.size * (1 - t / BURST_LIFE * 0.5));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    if (mat.current) mat.current.opacity = Math.max(1 - t / BURST_LIFE, 0);
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, BURST_COUNT]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial ref={mat} transparent roughness={0.4} emissive="#ffffff" emissiveIntensity={0.3} />
    </instancedMesh>
  );
}
