"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { Animal } from "./Animal";
import { ANIMALS } from "@/lib/animals";
import { BACKGROUND } from "@/lib/palette";

/** Dev page (/gallery): every animal side by side, for checking cuteness. */
export default function Gallery() {
  const cols = 5;
  const rows = Math.ceil(ANIMALS.length / cols);
  const rowY = (r: number) => ((rows - 1) / 2 - r) * 2.3 - 0.7;
  return (
    <main className="stage">
      <Canvas camera={{ position: [0, 0, 12.5], fov: 50 }} dpr={[1, 2]}>
        <color attach="background" args={[BACKGROUND]} />
        <hemisphereLight args={["#ffffff", "#ffe5ec", 1.6]} />
        <directionalLight position={[4, 8, 8]} intensity={1.6} />
        {ANIMALS.map((a, i) => (
          <group key={a} position={[((i % cols) - (cols - 1) / 2) * 2.6, rowY(Math.floor(i / cols)), 0]}>
            <Suspense fallback={null}>
              <Animal animal={a} clip="static" />
            </Suspense>
          </group>
        ))}
      </Canvas>
    </main>
  );
}
