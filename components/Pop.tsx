"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh, MeshStandardMaterial } from "three";

export type PopData = {
  id: number;
  position: [number, number, number];
  color: string;
  bornAt: number;
};

export const POP_LIFETIME = 2.4; // seconds

/**
 * Placeholder "thing that appears" on each hit: a sphere that pops in,
 * bounces, and fades out. Later this can be swapped for an animal GLTF.
 */
export function Pop({ data }: { data: PopData }) {
  const mesh = useRef<Mesh>(null);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const age = (performance.now() - data.bornAt) / 1000;
    const t = Math.min(age / POP_LIFETIME, 1);

    // Springy pop-in: overshoot then settle.
    const grow = Math.min(age / 0.35, 1);
    const scale = grow < 1 ? Math.sin(grow * Math.PI * 0.75) * 1.25 : 1 - t * 0.2;
    m.scale.setScalar(Math.max(scale, 0.001));

    // Decaying bounce.
    const bounce = Math.abs(Math.sin(age * 7)) * Math.exp(-age * 1.6) * 0.9;
    m.position.y = data.position[1] + bounce;

    const mat = m.material as MeshStandardMaterial;
    mat.opacity = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
  });

  return (
    <mesh ref={mesh} position={data.position} castShadow>
      <sphereGeometry args={[0.6, 32, 32]} />
      <meshStandardMaterial color={data.color} roughness={0.35} transparent />
    </mesh>
  );
}
