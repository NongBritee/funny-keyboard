"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { Animal, setOpacity } from "./Animal";
import { Burst, Hearts } from "./Effects";
import { HAPPY_CLIPS, type Animal as AnimalName } from "@/lib/animals";

export type PopData = {
  id: number;
  position: [number, number, number];
  animal: AnimalName;
  /** Small random turn (radians) so they do not all look identical. */
  turn: number;
  /** Random seed for the sparkle burst and little choices (spin, clip). */
  seed: number;
  bornAt: number;
};

export const POP_LIFETIME = 3.8; // seconds
const FLOAT_START = 2.6; // seconds: when the animal starts drifting away

/** Smooth ease-out-back: overshoots a little, then settles at 1. */
const easeOutBack = (p: number) => 1 + 2.4 * Math.pow(p - 1, 3) + 1.4 * Math.pow(p - 1, 2);

/**
 * One animal per hit: it pops in like jelly, does happy hops (sometimes a
 * little spin), dances, then floats up and fades away.
 */
export function Pop({ data }: { data: PopData }) {
  const outer = useRef<Group>(null);
  const body = useRef<Group>(null);
  const spins = data.seed > 0.55; // about 45% do a little twirl
  const clip = HAPPY_CLIPS[Math.floor(data.seed * 997) % HAPPY_CLIPS.length];

  useFrame(() => {
    const g = outer.current;
    const b = body.current;
    if (!g || !b) return;
    const age = (performance.now() - data.bornAt) / 1000;

    // Pop-in.
    const grow = easeOutBack(Math.min(age / 0.5, 1));

    // Happy hops: three bounces getting smaller.
    const hopT = age * 4.2;
    const hop = Math.abs(Math.sin(hopT)) * Math.exp(-age * 1.3) * 0.75;

    // Jelly squash & stretch: squash on landing, stretch in the air.
    const landing = Math.pow(Math.max(Math.cos(hopT), 0), 6) * Math.exp(-age * 1.3);
    const airborne = Math.abs(Math.sin(hopT)) * Math.exp(-age * 1.3);
    const jiggle = Math.sin(age * 16) * Math.exp(-age * 3) * 0.12;
    const sy = 1 - landing * 0.28 + airborne * 0.12 + jiggle;
    const sxz = 1 + landing * 0.22 - airborne * 0.06 - jiggle * 0.6;
    const s = Math.max(grow, 0.001);
    b.scale.set(s * sxz, s * sy, s * sxz);

    // Float up and fade at the end.
    const float = Math.max(age - FLOAT_START, 0);
    g.position.y = data.position[1] + hop + float * float * 1.5;

    // Face the child, wiggle gently, optional one-time twirl during pop-in.
    const twirl = spins ? Math.PI * 2 * easeOutBack(Math.min(Math.max((age - 0.15) / 0.8, 0), 1)) : 0;
    g.rotation.y = data.turn + twirl + Math.sin(age * 2.2) * 0.14;
    g.rotation.z = Math.sin(age * 3.1) * 0.06 * Math.exp(-age * 0.5);

    const fade = float > 0 ? Math.max(1 - float / (POP_LIFETIME - FLOAT_START), 0) : 1;
    setOpacity(g, fade);
  });

  return (
    <>
      <group ref={outer} position={data.position}>
        <group ref={body} scale={0.001}>
          <Animal animal={data.animal} clip={clip} />
        </group>
      </group>
      <Burst position={data.position} seed={data.seed} bornAt={data.bornAt} />
      <Hearts position={data.position} seed={data.seed} bornAt={data.bornAt} />
    </>
  );
}
