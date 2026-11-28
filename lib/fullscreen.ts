"use client";

/** Keyboard Lock API (Chromium only, needs fullscreen). Not in TS's DOM lib yet. */
type KeyboardLock = { lock?: (keys?: string[]) => Promise<void>; unlock?: () => void };
const keyboardApi = () => (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;

/**
 * Enter fullscreen and, where supported, lock the keyboard so keys like
 * Escape, Tab, Alt+Tab-ish shortcuts and the Windows key reach the page
 * instead of the browser / OS. Must be called from a user gesture.
 * Returns which protections are active.
 */
export async function enterBabyMode(): Promise<{ fullscreen: boolean; keyboardLock: boolean }> {
  let fullscreen = false;
  let keyboardLock = false;
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    }
    fullscreen = true;
  } catch {
    // Not allowed (iframe, iOS Safari on iPhone, headless...). Play anyway.
  }
  try {
    const kb = keyboardApi();
    if (fullscreen && kb?.lock) {
      await kb.lock();
      keyboardLock = true;
    }
  } catch {
    // Keyboard lock unsupported or refused.
  }
  return { fullscreen, keyboardLock };
}

export function exitBabyMode() {
  try {
    keyboardApi()?.unlock?.();
  } catch {}
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
