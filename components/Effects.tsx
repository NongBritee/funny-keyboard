"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Color, InstancedMesh, MeshStandardMaterial, Object3D, Vector3 } from "three";
import { ANIMALS, animalUrl } from "@/lib/animals";
import { POP_COLORS } from "@/lib/palette";

/** Suspends until every animal model is loaded, then calls onReady once. */
export function Warmup({ onReady }: { onReady: () => void }) {
  useGLTF(ANIMALS.map(animalUrl));
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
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
