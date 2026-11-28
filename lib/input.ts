"use client";

import { useEffect, useRef } from "react";

/** One "hit" from the child: a key press or a tap/click anywhere. */
export type KidHit = {
  source: "key" | "pointer";
  /** KeyboardEvent.key for key hits, "pointer" for taps. */
  key: string;
  /** Normalized screen position (0..1) for pointer hits, null for keys. */
  screen: { x: number; y: number } | null;
  time: number;
};

/**
 * Listens to keyboard + pointer input on the whole window and calls onHit
 * for every press. Held keys do not auto-repeat. Shortcuts that use
 * Ctrl/Meta/Alt are left alone so parents can still close the tab.
 */
export function useKidInput(onHit: (hit: KidHit) => void) {
  const handler = useRef(onHit);
  useEffect(() => {
    handler.current = onHit;
  }, [onHit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      handler.current({ source: "key", key: e.key, screen: null, time: performance.now() });
    };
    const onPointer = (e: PointerEvent) => {
      handler.current({
        source: "pointer",
        key: "pointer",
        screen: { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight },
        time: performance.now(),
      });
    };
    const onContext = (e: Event) => e.preventDefault();

    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("contextmenu", onContext);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("contextmenu", onContext);
    };
  }, []);
}
