"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Press-and-hold helper: start(ms) begins a hold, cancel() aborts it,
 * onComplete fires once the hold lasted `ms`. `progress` (0..1) drives a ring.
 */
export function useHold(onComplete: () => void) {
  const [progress, setProgress] = useState(0);
  const raf = useRef(0);
  const done = useRef(onComplete);
  useEffect(() => {
    done.current = onComplete;
  }, [onComplete]);

  const cancel = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    setProgress(0);
  }, []);

  const start = useCallback((ms: number) => {
    if (raf.current) return;
    const t0 = performance.now();
    const tick = () => {
      const p = Math.min((performance.now() - t0) / ms, 1);
      if (p >= 1) {
        raf.current = 0;
        setProgress(0);
        done.current();
        return;
      }
      setProgress(p);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return { progress, start, cancel };
}
