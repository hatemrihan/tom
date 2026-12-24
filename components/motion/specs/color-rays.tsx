import { ColorRays } from "@/components/library/color-rays/color-rays";
import type { Format, Media, MotionSpec } from "../types";

/** The component's own defaults, so the code only says what differs. */
const own = {
  calm: 0.17,
  seed: 8,
  rays: 4,
  bands: 0.55,
  wave: 0.38,
  bend: 0.5,
  angle: 0,
  x: 50,
  y: 50,
  spray: 0.08,
  grain: 0.14,
  grainSize: 0.2,
  grainRate: 10,
  duration: 8000,
  flow: 0,
  turns: 0,
  ink: "#1b1718",
  weight: 900,
  stretch: 1.2,
  uppercase: true,
  titleSize: 51,
  noteSize: 5.9,
  noteWeight: 500,
  tracking: -0.03,
  gap: 0.1,
};
type Own = typeof own;
const keys = Object.keys(own) as (keyof Own)[];
const COLORS = ["#fdeedd", "#fa6496", "#fc5c82", "#ffa05f", "#fcd650", "#b0f06e", "#ecf4d6"];
const SMALL = "to, of, the, and, in, for, a, &";
type V = Own & { words: boolean; title: string[]; note: string; small: string; font: string; mark: Media | null; markSize: number; count: number } & Record<`color${number}`, string>;

const FONTS: Record<string, string | undefined> = { Geist: undefined, "Arial Black": '"Arial Black", "Archivo Black", sans-serif', Helvetica: '"Helvetica Neue", Helvetica, Arial, sans-serif', "Geist Mono": "var(--font-geist-mono)" };

const colorsOf = (v: V) => COLORS.slice(0, v.count).map((_, i) => v[`color${i + 1}`]);
const smallOf = (v: V) => v.small.split(/[,\s]+/).filter(Boolean);
const q = (s: unknown) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`).replace(/\n/g, "\\n")}'`;
const dartColor = (hex: string) => `Color(0xFF${hex.slice(1).toUpperCase()})`;

// The drawing depends on these lists staying the same from frame to frame.
const kept = new WeakMap<V, { colors: string[]; small: string[] }>();
function lists(v: V) {
  let found = kept.get(v);
  if (!found) kept.set(v, (found = { colors: colorsOf(v), small: smallOf(v) }));
  return found;
}

export const colorRays: MotionSpec<V> = {
  defaults: {
    ...own,
    words: true,
    title: ["made to", "move"],
    note: "2026",
    small: SMALL,
    font: "Geist",
    mark: null,
    markSize: 40,
    count: COLORS.length,
    ...Object.fromEntries(COLORS.map((color, i) => [`color${i + 1}`, color])),
  } as V,
  format: "16:9",

  layers: [
    { id: "words", name: "Words", kind: "text", toggle: "words" },
    { id: "mark", name: "Your logo", kind: "media" },
    { id: "rays", name: "Rays", kind: "shape" },
    { id: "colors", name: "Colours", kind: "shape" },
    { id: "grain", name: "Grain", kind: "shape" },
  ],

  fields: [
    { key: "title", label: "Title", layer: "words", group: "design", type: "list", hint: "One line each" },
    { key: "note", label: "Line below", layer: "words", group: "design", type: "text" },
    { key: "small", label: "Set these small", layer: "words", group: "design", type: "text" },
    { key: "font", label: "Typeface", layer: "words", group: "design", type: "select", options: Object.keys(FONTS).map((name) => [name, name]) },
    { key: "weight", label: "Weight", layer: "words", group: "design", type: "number", min: 100, max: 900, step: 100 },
    { key: "stretch", label: "Width of the letters", layer: "words", group: "design", type: "number", min: 0.5, max: 2, step: 0.01, unit: "×" },
    { key: "titleSize", label: "Size", layer: "words", group: "design", type: "number", min: 10, max: 170, step: 0.5, unit: "%" },
    { key: "tracking", label: "Letter spacing", layer: "words", group: "design", type: "number", min: -0.1, max: 0.3, step: 0.005, unit: "em" },
    { key: "gap", label: "Space between lines", layer: "words", group: "design", type: "number", min: -0.1, max: 1, step: 0.01 },
    { key: "noteSize", label: "Size of the line below", layer: "words", group: "design", type: "number", min: 1, max: 30, step: 0.1, unit: "%" },
    { key: "noteWeight", label: "Weight of the line below", layer: "words", group: "design", type: "number", min: 100, max: 900, step: 100 },
    { key: "uppercase", label: "Capitals", layer: "words", group: "design", type: "toggle" },
    { key: "ink", label: "Colour", layer: "words", group: "design", type: "color" },

    { key: "mark", label: "In place of the words", layer: "mark", group: "design", type: "media" },
    { key: "markSize", label: "Size", layer: "mark", group: "design", type: "number", min: 5, max: 100, step: 0.5, unit: "%" },

    { key: "seed", label: "Pattern", layer: "rays", group: "design", type: "number", min: 1, max: 200, step: 1 },
    { key: "rays", label: "Rays", layer: "rays", group: "design", type: "number", min: 1, max: 16, step: 1 },
    { key: "bands", label: "Colours side by side", layer: "rays", group: "design", type: "number", min: 0.05, max: 2, step: 0.01 },
    { key: "wave", label: "Waves outward", layer: "rays", group: "design", type: "number", min: 0, max: 2, step: 0.01 },
    { key: "bend", label: "Crowd together", layer: "rays", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "angle", label: "Turned", layer: "rays", group: "design", type: "number", min: -180, max: 180, step: 1, unit: "°" },
    { key: "x", label: "Middle, across", layer: "rays", group: "design", type: "number", min: -20, max: 120, step: 0.5, unit: "%" },
    { key: "y", label: "Middle, down", layer: "rays", group: "design", type: "number", min: -20, max: 120, step: 0.5, unit: "%" },
    { key: "duration", label: "Loop", layer: "rays", group: "animate", type: "number", min: 2000, max: 30000, step: 100, unit: "ms" },
    { key: "turns", label: "Turns in a loop", layer: "rays", group: "animate", type: "number", min: -4, max: 4, step: 1 },
    { key: "flow", label: "Colours run through", layer: "colors", group: "animate", type: "number", min: -6, max: 6, step: 1, unit: "×" },

    { key: "count", label: "How many", layer: "colors", group: "design", type: "number", min: 2, max: COLORS.length, step: 1 },
    ...COLORS.map((_, i) => ({ key: `color${i + 1}`, label: i ? `Colour ${i + 1}` : "Calm colour", layer: "colors", group: "design" as const, type: "color" as const })),
    { key: "calm", label: "Room for the calm one", layer: "colors", group: "design", type: "number", min: 0, max: 0.9, step: 0.01 },

    { key: "spray", label: "Scattered edges", layer: "grain", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "grain", label: "Grain", layer: "grain", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "grainSize", label: "Size", layer: "grain", group: "design", type: "number", min: 0.05, max: 1, step: 0.01, unit: "%" },
    { key: "grainRate", label: "Changes a second", layer: "grain", group: "animate", type: "number", min: 0, max: 30, step: 1 },
  ],

  // One loop, so the end meets the beginning.
  duration: (v) => v.duration,

  tracks: (v) => [{ layer: "rays", name: "Rays", segments: [{ label: "Loop", start: 0, end: v.duration, field: "duration" }] }],

  render: (v, time, pixels) => (
    <ColorRays
      {...(Object.fromEntries(keys.map((k) => [k, v[k]])) as Own)}
      {...lists(v)}
      title={v.words ? v.title.join("\n") : ""}
      note={v.words ? v.note : ""}
      font={FONTS[v.font]}
      pixelRatio={pixels}
      className="h-full w-full"
      time={time}
    >
      {v.mark &&
        (v.mark.kind === "video" ? (
          <video src={v.mark.url} muted playsInline style={{ width: `${v.markSize}%` }} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.mark.url} alt="" style={{ width: `${v.markSize}%`, maxHeight: "90%", objectFit: "contain" }} />
        ))}
    </ColorRays>
  ),

  code: (v, format: Format) => {
    const [fw, fh] = format.id.split(":");
    const changed = keys.filter((k) => v[k] !== own[k]);
    const colors = colorsOf(v);
    const newColors = colors.join() !== COLORS.join();
    const newSmall = v.small !== SMALL;
    const title = v.title.join("\n");
    const file = v.mark?.name ?? "";
    const text = v.words && !v.mark;
    const tsx = [
      `className="aspect-[${fw}/${fh}] w-full"`,
      text && `title={${q(title)}}`,
      text && v.note && `note=${v.note.includes('"') || v.note.includes("\\") ? `{${q(v.note)}}` : `"${v.note}"`}`,
      text && newSmall && "small={small}",
      newColors && "colors={colors}",
      v.font === "Geist" ? null : v.font === "Geist Mono" ? 'font="var(--font-mono)"' : `font='${FONTS[v.font]}'`,
      ...changed.map((k) => `${k}={${q(v[k])}}`),
    ].filter(Boolean);
    const lead = [newColors && `const colors = ${q(colors)};`, text && newSmall && `const small = ${q(smallOf(v))};`].filter(Boolean);
    const inDart = (k: keyof Own) => {
      if (k === "duration") return `const Duration(milliseconds: ${v[k]})`;
      if (k === "ink") return `const ${dartColor(v[k])}`;
      if (k === "weight" || k === "noteWeight") return `FontWeight.w${v[k]}`;
      return v[k];
    };
    const dart = [
      text && `title: ${dartString(title)},`,
      text && v.note && `note: ${dartString(v.note)},`,
      text && newSmall && `small: const {${smallOf(v).map(dartString).join(", ")}},`,
      newColors && `colors: const [${colors.map(dartColor).join(", ")}],`,
      v.font !== "Geist" && `font: ${dartString(v.font === "Helvetica" ? "Helvetica Neue" : v.font)}, // add the font to pubspec.yaml where the device has none`,
      ...changed.map((k) => `${k}: ${inDart(k)},`),
      v.mark && `child: FractionallySizedBox(widthFactor: ${v.markSize / 100}, child: Image.asset(${dartString(`assets/${file}`)})),`,
    ].filter(Boolean);
    const props = tsx.map((l) => `  ${l}`).join("\n");
    const inside = v.mark && (v.mark.kind === "video" ? `  <video src=${q(`/${file}`)} autoPlay muted loop playsInline style={{ width: "${v.markSize}%" }} />` : `  <img src=${q(`/${file}`)} alt="" style={{ width: "${v.markSize}%" }} />`);
    return {
      tsx: `import { ColorRays } from "tomm-ui";\n\n${lead.length ? `${lead.join("\n")}\n\n` : ""}<ColorRays\n${props}\n${inside ? `>\n${inside}\n</ColorRays>` : "/>"}\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\nColorRays(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
