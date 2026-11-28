"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { Box3, Group, Mesh, Material, Vector3 } from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { animalUrl, HAPPY_CLIPS, type Animal } from "@/lib/animals";
import { randomItem } from "@/lib/palette";
import { Burst } from "./Effects";

export type PopData = {
  id: number;
  position: [number, number, number];
  animal: Animal;
  /** Small random turn (radians) so they do not all look identical. */
  turn: number;
  /** Random seed for the sparkle burst. */
  seed: number;
  bornAt: number;
};

export const POP_LIFETIME = 3.6; // seconds
const TARGET_HEIGHT = 1.5;
const FLOAT_START = 2.4; // seconds: when the animal starts drifting away

/**
 * One animal per hit: it pops in with a squash-and-stretch bounce,
 * dances, then floats up and fades away.
 */
export function Pop({ data }: { data: PopData }) {
  const { scene, animations } = useGLTF(animalUrl(data.animal));
  const outer = useRef<Group>(null);
  const inner = useRef<Group>(null);

  // Own copy of the model + materials so each animal can fade on its own.
  const { model, baseScale } = useMemo(() => {
    const model = cloneSkinned(scene) as Group;
    model.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const m = (mesh.material as Material).clone();
      m.transparent = true;
      mesh.material = m;
      mesh.castShadow = true;
    });
    // Normalize size and sit the model on its local origin.
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    model.position.set(-center.x, -box.min.y, -center.z);
    return { model, baseScale: TARGET_HEIGHT / Math.max(size.y, 0.001) };
  }, [scene]);

  // Free the per-animal material copies when the animal leaves.
  useEffect(
    () => () =>
      model.traverse((o) => {
        const mesh = o as Mesh;
        if (mesh.isMesh) (mesh.material as Material).dispose();
      }),
    [model],
  );

  const { actions } = useAnimations(animations, inner);
  useEffect(() => {
    const available = HAPPY_CLIPS.filter((c) => actions[c]);
    const action = available.length ? actions[randomItem(available)] : undefined;
    action?.reset().fadeIn(0.2).play();
    return () => {
      action?.fadeOut(0.2);
    };
  }, [actions]);

  useFrame(() => {
    const g = outer.current;
    if (!g) return;
    const age = (performance.now() - data.bornAt) / 1000;

    // Pop-in: grow with overshoot (ease-out-back).
    const p = Math.min(age / 0.45, 1);
    const grow = 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);

    // Squash & stretch on each bounce, decaying over time.
    const wobble = Math.sin(age * 9) * Math.exp(-age * 2.2) * 0.22;
    const sy = 1 + wobble;
    const sxz = 1 - wobble * 0.6;
    const s = baseScale * Math.max(grow, 0.001);
    g.scale.set(s * sxz, s * sy, s * sxz);

    // Hop, then drift up and fade.
    const hop = Math.abs(Math.sin(age * 6)) * Math.exp(-age * 1.8) * 0.8;
    const float = Math.max(age - FLOAT_START, 0);
    g.position.y = data.position[1] + hop + float * float * 1.6;
    g.rotation.y = data.turn + Math.sin(age * 2) * 0.15;

    const fade = float > 0 ? Math.max(1 - float / (POP_LIFETIME - FLOAT_START), 0) : 1;
    g.traverse((o) => {
      const mesh = o as Mesh;
      if (mesh.isMesh) (mesh.material as Material).opacity = fade;
    });
  });

  return (
    <>
      <group ref={outer} position={data.position}>
        <group ref={inner}>
          <primitive object={model} />
        </group>
      </group>
      <Burst position={data.position} seed={data.seed} bornAt={data.bornAt} />
    </>
  );
}
