"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { Pop, POP_LIFETIME, type PopData } from "./Pop";
import { BackgroundShift, Warmup } from "./Effects";
import { useKidInput, type KidHit } from "@/lib/input";
import { BACKGROUND, randomItem } from "@/lib/palette";
import { ANIMALS } from "@/lib/animals";
import { playRandomNote } from "@/lib/sound";

const MAX_POPS = 12;
const CAMERA_Z = 10;
const FOV = 50;

/** Half-size of the area the camera sees at z = 0. */
function visibleHalfSize() {
  const halfH = CAMERA_Z * Math.tan(((FOV / 2) * Math.PI) / 180);
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  return { x: halfH * aspect, y: halfH };
}

function positionFor(hit: KidHit): [number, number, number] {
  const half = visibleHalfSize();
  if (hit.screen) {
    // Place taps roughly under the finger (feet slightly below it).
    return [(hit.screen.x - 0.5) * half.x * 2, (0.5 - hit.screen.y) * half.y * 2 - 0.7, 0];
  }
  return [
    (Math.random() - 0.5) * half.x * 1.6,
    (Math.random() - 0.5) * half.y * 1.4 - 0.5,
    (Math.random() - 0.5) * 2,
  ];
}

type Props = {
  /** Only react to input while the child is playing. */
  playing: boolean;
  /** Called once every animal model has loaded. */
  onReady: () => void;
};

export default function Stage({ playing, onReady }: Props) {
  const [pops, setPops] = useState<PopData[]>([]);
  const nextId = useRef(0);

  const onHit = useCallback((hit: KidHit) => {
    playRandomNote();
    const pop: PopData = {
      id: nextId.current++,
      position: positionFor(hit),
      animal: randomItem(ANIMALS),
      turn: (Math.random() - 0.5) * 0.6,
      seed: Math.random(),
      bornAt: performance.now(),
    };
    // Oldest animals make room for new ones.
    setPops((prev) => [...prev.slice(-(MAX_POPS - 1)), pop]);
  }, []);

  useKidInput(onHit, playing);

  // Drop animals once they have floated away.
  useEffect(() => {
    const timer = setInterval(() => {
      const now = performance.now();
      setPops((prev) => {
        const alive = prev.filter((p) => now - p.bornAt < POP_LIFETIME * 1000);
        return alive.length === prev.length ? prev : alive;
      });
    }, 500);
    return () => clearInterval(timer);
  }, []);

  return (
    <Canvas shadows camera={{ position: [0, 0, CAMERA_Z], fov: FOV }} dpr={[1, 2]}>
      <color attach="background" args={[BACKGROUND]} />
      <BackgroundShift />
      <hemisphereLight args={["#ffffff", "#ffe5ec", 1.6]} />
      <directionalLight position={[4, 8, 8]} intensity={1.6} castShadow />
      <Suspense fallback={null}>
        <Warmup onReady={onReady} />
      </Suspense>
      {pops.map((p) => (
        <Suspense key={p.id} fallback={null}>
          <Pop data={p} />
        </Suspense>
      ))}
      <ContactShadows position={[0, -4, 0]} opacity={0.2} scale={24} blur={2.5} far={8} />
    </Canvas>
  );
}
