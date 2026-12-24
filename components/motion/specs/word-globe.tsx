import { WordGlobe } from "@/components/library/word-globe/word-globe";
import type { Format, MotionSpec } from "../types";

/** The component's own defaults, so the code only says what differs. */
const own = {
  paper: "#e2e2e2",
  ball: "#ffffff",
  ink: "#111111",
  ballSize: 72,
  weight: 400,
  size: 23,
  tracking: -0.02,
  leading: 0.79,
  spacing: 160,
  tilt: 7.5,
  lean: 0,
  perspective: 0.14,
  fade: 1,
  shadow: 0.05,
  shadowSize: 1.4,
  grain: 0.12,
  turn: 6000,
  reverse: false,
  from: 60,
};
type Own = typeof own;
type V = Own & { font: string; text: string[] };
const keys = Object.keys(own) as (keyof Own)[];

const HELVETICA = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const FONTS: Record<string, string> = { Helvetica: HELVETICA, Geist: "var(--font-geist-sans)", "Geist Mono": "var(--font-geist-mono)" };

const q = (s: unknown) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`).replace(/\n/g, "\\n")}'`;

export const wordGlobe: MotionSpec<V> = {
  defaults: { ...own, font: "Helvetica", text: ["the world", "is yours"] },
  format: "1:1",

  layers: [
    { id: "words", name: "Words", kind: "text" },
    { id: "ball", name: "Ball", kind: "shape" },
    { id: "background", name: "Background", kind: "shape" },
  ],

  fields: [
    { key: "text", label: "Words", layer: "words", group: "design", type: "list", hint: "One line each" },
    { key: "font", label: "Typeface", layer: "words", group: "design", type: "select", options: Object.keys(FONTS).map((name) => [name, name]) },
    { key: "size", label: "Size", layer: "words", group: "design", type: "number", min: 4, max: 80, step: 0.5, unit: "°" },
    { key: "weight", label: "Weight", layer: "words", group: "design", type: "number", min: 100, max: 900, step: 100 },
    { key: "tracking", label: "Letter spacing", layer: "words", group: "design", type: "number", min: -0.1, max: 0.3, step: 0.005, unit: "em" },
    { key: "leading", label: "Line distance", layer: "words", group: "design", type: "number", min: 0.6, max: 1.8, step: 0.01 },
    { key: "spacing", label: "Until they come again", layer: "words", group: "design", type: "number", min: 40, max: 360, step: 1, unit: "°" },
    { key: "fade", label: "Pale at the edge", layer: "words", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "ink", label: "Colour", layer: "words", group: "design", type: "color" },
    { key: "from", label: "Begin at", layer: "words", group: "animate", type: "number", min: -180, max: 180, step: 1, unit: "°" },

    { key: "ball", label: "Colour", layer: "ball", group: "design", type: "color" },
    { key: "ballSize", label: "Size", layer: "ball", group: "design", type: "number", min: 10, max: 140, step: 0.5, unit: "%" },
    { key: "tilt", label: "Tips back", layer: "ball", group: "design", type: "number", min: -60, max: 60, step: 0.5, unit: "°" },
    { key: "lean", label: "Leans to the side", layer: "ball", group: "design", type: "number", min: -90, max: 90, step: 0.5, unit: "°" },
    { key: "perspective", label: "Perspective", layer: "ball", group: "design", type: "number", min: 0, max: 0.8, step: 0.01 },
    { key: "turn", label: "Comes round in", layer: "ball", group: "animate", type: "number", min: 1000, max: 30000, step: 100, unit: "ms" },
    { key: "reverse", label: "Turn the other way", layer: "ball", group: "animate", type: "toggle" },

    { key: "paper", label: "Colour", layer: "background", group: "design", type: "color" },
    { key: "shadow", label: "Shadow", layer: "background", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "shadowSize", label: "Reach of the shadow", layer: "background", group: "design", type: "number", min: 1, max: 3, step: 0.01, unit: "×" },
    { key: "grain", label: "Grain", layer: "background", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
  ],

  // One round of the words, so the end meets the beginning.
  duration: (v) => v.turn,

  tracks: (v) => [{ layer: "ball", name: "Ball", segments: [{ label: "Turns", start: 0, end: v.turn, field: "turn" }] }],

  // Drawn at three times the size of the stage, which is what 4K needs.
  render: (v, time) => <WordGlobe {...(Object.fromEntries(keys.map((k) => [k, v[k]])) as Own)} font={FONTS[v.font]} text={v.text.join("\n")} pixelRatio={3} className="h-full w-full" time={time} />,

  code: (v, format: Format) => {
    const [fw, fh] = format.id.split(":");
    const changed = keys.filter((k) => v[k] !== own[k]);
    const text = v.text.join("\n");
    const tsx = [
      `className="aspect-[${fw}/${fh}] w-full"`,
      v.font === "Helvetica" ? `font='${HELVETICA}'` : v.font === "Geist Mono" ? 'font="var(--font-mono)"' : null,
      `text={${q(text)}}`,
      ...changed.map((k) => `${k}={${q(v[k])}}`),
    ].filter(Boolean);
    const inDart = (k: keyof Own) => {
      if (k === "turn") return `const Duration(milliseconds: ${v[k]})`;
      if (k === "paper" || k === "ball" || k === "ink") return `const Color(0xFF${v[k].slice(1).toUpperCase()})`;
      if (k === "weight") return `FontWeight.w${v[k]}`;
      return v[k];
    };
    const dart = [v.font === "Helvetica" ? "font: 'Helvetica Neue', // on Apple devices; add a font for others" : v.font === "Geist Mono" && "font: 'Geist Mono', // add the font to pubspec.yaml", `text: ${dartString(text)},`, ...changed.map((k) => `${k}: ${inDart(k)},`)].filter(Boolean);
    return {
      tsx: `import { WordGlobe } from "tomm-ui";\n\n<WordGlobe\n${tsx.map((l) => `  ${l}`).join("\n")}\n/>\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\nWordGlobe(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
