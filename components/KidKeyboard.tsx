"use client";

import dynamic from "next/dynamic";

// three.js needs the browser, so render the stage on the client only.
const Stage = dynamic(() => import("./Stage"), { ssr: false });

export default function KidKeyboard() {
  return (
    <main className="stage">
      <Stage />
      <p className="hint">Press any key or tap the screen!</p>
    </main>
  );
}
