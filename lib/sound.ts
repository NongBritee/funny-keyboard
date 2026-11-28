"use client";

import type { Sampler } from "tone";
import { randomItem } from "./palette";

/** C major pentatonic (C D E G A) from C4 up to A5: always sounds nice. */
export const NOTES = ["C4", "D4", "E4", "G4", "A4", "C5", "D5", "E5", "G5", "A5"] as const;

/** A few Salamander Grand Piano samples; Tone.Sampler pitches between them. */
const SAMPLE_URLS: Record<string, string> = {
  C4: "C4.mp3",
  "D#4": "Ds4.mp3",
  "F#4": "Fs4.mp3",
  A4: "A4.mp3",
  C5: "C5.mp3",
  "D#5": "Ds5.mp3",
  "F#5": "Fs5.mp3",
  A5: "A5.mp3",
  C6: "C6.mp3",
};

/** Max notes started within NOTE_WINDOW_MS, so mashing stays gentle. */
const MAX_VOICES = 6;
const NOTE_WINDOW_MS = 1500;

let sampler: Sampler | null = null;
let loadPromise: Promise<void> | null = null;
const recent: number[] = [];

/**
 * Download and decode the piano samples. Safe to call before any user
 * gesture (the audio context just stays suspended until startAudio()).
 * Resolves even if loading fails, so the app still works silently.
 */
export function loadSound(): Promise<void> {
  if (!loadPromise) {
    loadPromise = (async () => {
      const Tone = await import("tone");
      const limiter = new Tone.Limiter(-6).toDestination();
      const volume = new Tone.Volume(-8).connect(limiter);
      await new Promise<void>((resolve, reject) => {
        sampler = new Tone.Sampler({
          urls: SAMPLE_URLS,
          baseUrl: "/sounds/piano/",
          release: 0.8,
          onload: () => resolve(),
          onerror: reject,
        }).connect(volume);
      });
    })().catch((err) => {
      console.warn("Piano samples failed to load", err);
    });
  }
  return loadPromise;
}

/** Unlock audio. Must be called from a user gesture (tap / key / click). */
export async function startAudio() {
  const Tone = await import("tone");
  await Tone.start();
}

/** Play one random pentatonic note (if audio is ready). Returns the note. */
export function playRandomNote(): string {
  const note = randomItem(NOTES);
  const now = performance.now();
  while (recent.length && now - recent[0] > NOTE_WINDOW_MS) recent.shift();
  if (recent.length >= MAX_VOICES) return note;

  if (sampler?.loaded && sampler.context.state === "running") {
    recent.push(now);
    const velocity = 0.45 + Math.random() * 0.25;
    sampler.triggerAttackRelease(note, 1.2, undefined, velocity);
  }
  return note;
}
