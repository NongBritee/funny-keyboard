"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { Pop, POP_LIFETIME, type PopData } from "./Pop";
import { useKidInput, type KidHit } from "@/lib/input";
import { BACKGROUND, POP_COLORS, randomItem } from "@/lib/palette";

const MAX_POPS = 40;

/** Half-size of the area roughly visible to the camera at z = 0. */
const AREA = { x: 6, y: 3 };

function positionFor(hit: KidHit): [number, number, number] {
  if (hit.screen) {
    // Place taps roughly under the finger.
    return [(hit.screen.x - 0.5) * AREA.x * 2, (0.5 - hit.screen.y) * AREA.y * 2, 0];
  }
  return [
    (Math.random() - 0.5) * AREA.x * 2,
    (Math.random() - 0.5) * AREA.y * 2,
    (Math.random() - 0.5) * 2,
  ];
}

export default function Stage() {
  const [pops, setPops] = useState<PopData[]>([]);
  const nextId = useRef(0);

  const onHit = useCallback((hit: KidHit) => {
    const pop: PopData = {
      id: nextId.current++,
      position: positionFor(hit),
      color: randomItem(POP_COLORS),
      bornAt: performance.now(),
    };
    setPops((prev) => [...prev.slice(-(MAX_POPS - 1)), pop]);
    // Hook point: play a random note here (Tone.js) in the next step.
  }, []);

  useKidInput(onHit);

  // Drop pops once their animation is finished.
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
    <Canvas shadows camera={{ position: [0, 0, 10], fov: 50 }} dpr={[1, 2]}>
      <color attach="background" args={[BACKGROUND]} />
      <hemisphereLight args={["#ffffff", "#ffe5ec", 1.2]} />
      <directionalLight position={[4, 8, 6]} intensity={1.4} castShadow />
      {pops.map((p) => (
        <Pop key={p.id} data={p} />
      ))}
      <ContactShadows position={[0, -AREA.y - 0.6, 0]} opacity={0.25} scale={20} blur={2.5} far={8} />
    </Canvas>
  );
}
