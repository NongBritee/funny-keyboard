"use client";

import { useEffect, useRef } from "react";

/** One "hit" from the child: a key press or a finger/mouse press. */
export type KidHit = {
  source: "key" | "pointer";
  /** KeyboardEvent.key for key hits, "pointer" for taps. */
  key: string;
  /** Normalized screen position (0..1) for pointer hits, null for keys. */
  screen: { x: number; y: number } | null;
  time: number;
};

/** Elements marked with this attribute (and their children) never make hits. */
export const NO_HIT_ATTR = "data-no-hit";

const prevent = (e: Event) => e.preventDefault();

/**
 * Global "baby-proofing": no context menu, text selection, dragging,
 * pinch / double-tap zoom or pull-to-refresh. Always on.
 */
export function useBabyProofing() {
  useEffect(() => {
    const opts: AddEventListenerOptions = { passive: false };
    const events = ["contextmenu", "selectstart", "dragstart", "gesturestart", "gesturechange"];
    for (const ev of events) document.addEventListener(ev, prevent, opts);
    // Pull-to-refresh / overscroll on mobile.
    document.addEventListener("touchmove", prevent, opts);
    // Ctrl + wheel zoom.
    const onWheel = (e: WheelEvent) => e.ctrlKey && e.preventDefault();
    document.addEventListener("wheel", onWheel, opts);
    return () => {
      for (const ev of events) document.removeEventListener(ev, prevent);
      document.removeEventListener("touchmove", prevent);
      document.removeEventListener("wheel", onWheel);
    };
  }, []);
}

/**
 * While `enabled`, every key press and every finger/mouse press calls onHit.
 * All keydowns are swallowed (preventDefault) so browser shortcuts that can
 * be blocked do nothing. Held keys don't repeat. Each finger in a multi-touch
 * gets its own hit (one pointerdown per pointer).
 */
export function useKidInput(onHit: (hit: KidHit) => void, enabled: boolean) {
  const handler = useRef(onHit);
  const on = useRef(enabled);
  useEffect(() => {
    handler.current = onHit;
    on.current = enabled;
  }, [onHit, enabled]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!on.current) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      handler.current({ source: "key", key: e.key, screen: null, time: performance.now() });
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (on.current) e.preventDefault();
    };
    const onPointer = (e: PointerEvent) => {
      if (!on.current) return;
      if (e.target instanceof Element && e.target.closest(`[${NO_HIT_ATTR}]`)) return;
      handler.current({
        source: "pointer",
        key: "pointer",
        screen: { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight },
        time: performance.now(),
      });
    };

    // Capture phase so nothing else sees the keys first.
    window.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("keyup", onKeyUp, { capture: true });
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
      window.removeEventListener("keyup", onKeyUp, { capture: true });
      window.removeEventListener("pointerdown", onPointer);
    };
  }, []);
}
