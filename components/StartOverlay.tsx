"use client";

import { NO_HIT_ATTR } from "@/lib/input";

type Props = {
  ready: boolean;
  onStart: () => void;
};

/** Parent-facing start screen: waits for assets, then one big Play button. */
export function StartOverlay({ ready, onStart }: Props) {
  return (
    <div className="overlay" {...{ [NO_HIT_ATTR]: "" }}>
      <h1 className="title">
        <span>Funny</span> <span>Keyboard</span>
      </h1>
      <button className="play" onClick={onStart} disabled={!ready} autoFocus>
        {ready ? "▶ Play!" : (
          <span className="loading">
            Waking up the animals
            <span className="dots"><i>.</i><i>.</i><i>.</i></span>
          </span>
        )}
      </button>
      <p className="grownups">
        For grown-ups: Play goes full screen and locks the keyboard where the browser allows it.
        <br />
        To exit, <b>hold Esc for 2 seconds</b> or <b>press and hold the 🔒 corner button for 3 seconds</b>.
      </p>
    </div>
  );
}
