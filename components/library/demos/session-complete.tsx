"use client";

import { SessionComplete } from "../session-complete/session-complete";

export default function SessionCompleteDemo() {
  return (
    <SessionComplete className="mx-auto aspect-[4/5] w-[min(100%,480px)]">
      <video src="/videos/nader.mp4" poster="/videos/nader-poster.jpg" autoPlay muted loop playsInline preload="auto" className="h-full w-full object-cover" />
    </SessionComplete>
  );
}
