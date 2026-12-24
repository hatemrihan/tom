"use client";

import { WordGlobe } from "../word-globe/word-globe";

export default function WordGlobeDemo() {
  return <WordGlobe className="mx-auto aspect-square w-[min(100%,560px)]" font='"Helvetica Neue", Helvetica, Arial, sans-serif' text={"the world\nis yours"} />;
}
