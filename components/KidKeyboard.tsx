"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { StartOverlay } from "./StartOverlay";
import { ParentExit } from "./ParentExit";
import { useBabyProofing } from "@/lib/input";
import { useHold } from "@/lib/useHold";
import { enterBabyMode, exitBabyMode } from "@/lib/fullscreen";
import { loadSound, startAudio } from "@/lib/sound";

// three.js needs the browser, so render the stage on the client only.
const Stage = dynamic(() => import("./Stage"), { ssr: false });

const ESC_HOLD_MS = 2000;
const BUTTON_HOLD_MS = 3000;

export default function KidKeyboard() {
  const [playing, setPlaying] = useState(false);
  const [soundReady, setSoundReady] = useState(false);
  const [modelsReady, setModelsReady] = useState(false);
  const wasFullscreen = useRef(false);

  useBabyProofing();

  useEffect(() => {
    loadSound().then(() => setSoundReady(true));
  }, []);

  const start = useCallback(() => {
    setPlaying(true);
    startAudio().catch(() => {});
    enterBabyMode().then(({ fullscreen }) => {
      wasFullscreen.current = fullscreen;
    });
  }, []);

  const stop = useCallback(() => {
    wasFullscreen.current = false;
    exitBabyMode();
    setPlaying(false);
  }, []);

  const hold = useHold(stop);
  const { start: holdStart, cancel: holdCancel } = hold;

  // Parent exit #1: hold Escape. (With keyboard lock Chrome also exits
  // fullscreen itself after a ~2s Esc hold; both paths end up here.)
  useEffect(() => {
    if (!playing) return;
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.repeat) holdStart(ESC_HOLD_MS);
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "Escape") holdCancel();
    };
    window.addEventListener("keydown", down, { capture: true });
    window.addEventListener("keyup", up, { capture: true });
    window.addEventListener("blur", holdCancel);
    return () => {
      window.removeEventListener("keydown", down, { capture: true });
      window.removeEventListener("keyup", up, { capture: true });
      window.removeEventListener("blur", holdCancel);
      holdCancel();
    };
  }, [playing, holdStart, holdCancel]);

  // If fullscreen ends some other way (browser Esc without keyboard lock),
  // pause back to the start screen so a grown-up has to press Play again.
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement && wasFullscreen.current) stop();
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [stop]);

  const onModelsReady = useCallback(() => setModelsReady(true), []);

  return (
    <main className="stage">
      <Stage playing={playing} onReady={onModelsReady} />
      {playing ? (
        <ParentExit
          progress={hold.progress}
          onHoldStart={() => holdStart(BUTTON_HOLD_MS)}
          onHoldEnd={holdCancel}
        />
      ) : (
        <StartOverlay ready={soundReady && modelsReady} onStart={start} />
      )}
    </main>
  );
}
