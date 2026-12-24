"use client";

import { Syne } from "next/font/google";
import { GradientPoster } from "../gradient-poster/gradient-poster";

// Letters it does not have, Arabic for one, are set in the device's own font.
const syne = Syne({ subsets: ["latin"], preload: false, adjustFontFallback: false, fallback: ["system-ui", "sans-serif"] });

// The highest temperature of each day in Los Angeles, 16 to 22 March 2026 (Open-Meteo).
const week = [
  ["Monday – 33°", "Tuesday – 37°", "Wednesday – 35°"],
  ["Thursday – 36°", "Friday – 36°", "Saturday – 31°", "Sunday – 29°"],
  ["16.03 – 22.03", "34°N / 118°W"],
];

export default function GradientPosterDemo() {
  return <GradientPoster className="mx-auto aspect-square w-[min(100%,560px)]" font={syne.style.fontFamily} title="Los Angeles (USA*) Weekly" columns={week} />;
}
