# Funny Keyboard 🎹🐣

A just-for-fun web "keyboard" for babies and toddlers. Every key press or tap plays a
soft random piano note and pops up a cute 3D animal that bounces, dances and floats away.
Notes come from the C major pentatonic scale, so random mashing always sounds pleasant.

![Playing](docs/screenshots/step-4-play.png)

Built with Next.js (App Router, TypeScript), three.js via @react-three/fiber + drei, and Tone.js.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. For a production build: `npm run build && npm start`.

## Baby mode (for grown-ups)

1. Wait for the **▶ Play!** button to light up (sounds and animals are preloaded first).
2. Press **Play**. The page goes full screen and, in Chrome / Edge, locks the keyboard so
   keys like Esc, Tab, F-keys, Backspace, arrows and most browser shortcuts only make
   music. Every finger on a touch screen counts as its own tap. Right-click, text
   selection, dragging, pinch / double-tap zoom and pull-to-refresh are disabled.
3. **To exit:** hold **Esc for 2 seconds**, or **press and hold the faint 🔒 button in the
   top-right corner for 3 seconds** (a ring fills while you hold).

If full screen ends some other way, the app pauses back to the Play screen.

### What a web page can't block

- **Ctrl+Alt+Del**, **Win+L** and other OS-level / secure-attention shortcuts.
- **Alt+Tab, Alt+F4 and the Windows key** are only captured in Chromium browsers
  (Chrome, Edge) in full screen with keyboard lock; in Firefox / Safari they still work.
- In Firefox / Safari a single **Esc** press leaves full screen (the app then pauses).
- iPhone Safari has no full screen API for pages: use *Guided Access*
  (Settings → Accessibility) to keep the child in the app. On Android, *App pinning*.
- Touch-screen system gestures (swipe from the edge, home bar) are handled by the OS.

For the tightest lock on a Windows PC, use Chrome/Edge, or a kiosk-style browser window.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on port 3000 |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npm run shot -- <name>` | Playwright screenshots of the running dev server → `docs/screenshots/<name>-start.png` and `<name>-play.png` (1280×800). First time: `npx playwright install chromium` |

## Code map

- `components/KidKeyboard.tsx`: start screen ↔ play mode, fullscreen, parent exit
- `components/Stage.tsx`: the three.js canvas; one animal per hit (max 12 on screen)
- `components/Pop.tsx`: one hit: jelly pop-in, happy hops (sometimes a twirl), dance clip, float + fade
- `components/Animal.tsx`: a Cube Pets model made cuter: pastel glow, blush cheeks, sparkly eyes
- `lib/face.ts`: finds each model's eyes (ray grid + texture colors) to place blush and eye sparkles
- `/gallery` page (`components/Gallery.tsx`): all animals side by side, for checking how they look
- `components/Effects.tsx`: preloading + shader warm-up, star bursts, floating hearts, background drift
- `lib/input.ts`: key / multi-touch input and baby-proofing of browser gestures
- `lib/sound.ts`: Tone.js piano sampler, random pentatonic notes, limiter + rate cap
- `lib/fullscreen.ts`, `lib/useHold.ts`: fullscreen + keyboard lock, press-and-hold helper

## Credits & licenses

- **3D animals:** [Cube Pets](https://kenney.nl/assets/cube-pets) by Kenney.
  [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) (public domain).
  See `public/models/animals/LICENSE-Kenney-Cube-Pets.txt`.
- **Piano samples:** Salamander Grand Piano by Alexander Holm, via the
  [Tone.js audio repo](https://tonejs.github.io/audio/salamander/).
  [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- Details: `public/models/CREDITS.md`.
