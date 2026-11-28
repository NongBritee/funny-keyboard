"use client";

import { NO_HIT_ATTR } from "@/lib/input";

const R = 20;
const C = 2 * Math.PI * R;

type Props = {
  progress: number;
  onHoldStart: () => void;
  onHoldEnd: () => void;
};

/**
 * Small, low-contrast corner button for grown-ups. Press and hold for
 * 3 seconds to leave baby mode; the ring fills while holding (it also
 * shows progress when Escape is being held).
 */
export function ParentExit({ progress, onHoldStart, onHoldEnd }: Props) {
  return (
    <button
      className="parent-exit"
      aria-label="Grown-ups: press and hold to exit"
      {...{ [NO_HIT_ATTR]: "" }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onHoldStart();
      }}
      onPointerUp={onHoldEnd}
      onPointerCancel={onHoldEnd}
      onLostPointerCapture={onHoldEnd}
    >
      <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden>
        <circle cx="24" cy="24" r={R} className="ring-bg" />
        <circle
          cx="24"
          cy="24"
          r={R}
          className="ring-fg"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - progress)}
          transform="rotate(-90 24 24)"
        />
        {/* little padlock */}
        <rect x="17" y="23" width="14" height="10" rx="2" className="lock" />
        <path d="M19.5 23v-3a4.5 4.5 0 0 1 9 0v3" className="lock-shackle" />
      </svg>
    </button>
  );
}
