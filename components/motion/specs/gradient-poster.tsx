import { Syne } from "next/font/google";
import { GradientPoster, gradientPosterTimeline } from "@/components/library/gradient-poster/gradient-poster";
import type { Format, Media, MotionSpec } from "../types";

const syne = Syne({ subsets: ["latin"], preload: false, adjustFontFallback: false, fallback: ["system-ui", "sans-serif"] });

/** The component's own defaults, so the code only says what differs. */
const own = {
  paper: "#ffffff",
  ink: "#000000",
  gradientSize: 100,
  gradientX: 0,
  gradientY: 0,
  gradientAngle: 0,
  softness: 1,
  grain: 0.21,
  grainSize: 0.14,
  wander: 0,
  weight: 400,
  uppercase: true,
  titleSize: 11.1,
  textSize: 2.96,
  tracking: -0.02,
  leading: 0.8,
  margin: 9.26,
  gap: 7.4,
  rule: 0.185,
  wordEvery: 150,
  delay: 100,
  columnEvery: 200,
  lineEvery: 100,
  draw: 800,
  rise: 600,
  stay: 1710,
  leave: 400,
  rest: 310,
};
type Own = typeof own;
type V = Own & { font: string; title: string[]; column1: string[]; column2: string[]; column3: string[]; column4: string[]; color1: string; color2: string; color3: string; color4: string; picture: Media | null };
const keys = Object.keys(own) as (keyof Own)[];
const COLORS = ["#f02fa5", "#fc6e73", "#ffc4a3", "#ffbe44"];

const FONTS: Record<string, string | undefined> = { Syne: syne.style.fontFamily, Geist: "var(--font-geist-sans)", "Geist Mono": "var(--font-geist-mono)" };

const q = (s: unknown) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`).replace(/\n/g, "\\n")}'`;
const dartColor = (hex: string) => `Color(0xFF${hex.slice(1).toUpperCase()})`;
/** A visitor's own file lives only in their browser, so the code points to where they would put it. */
const address = (m: Media) => (m.url.startsWith("blob:") ? `/${m.name}` : m.url);
const LENGTHS = ["wordEvery", "delay", "columnEvery", "lineEvery", "draw", "rise", "stay", "leave", "rest"];

/** An empty column leaves its place to the others. */
const columnsOf = (v: V) => [v.column1, v.column2, v.column3, v.column4].filter((column) => column.length > 0);
const colorsOf = (v: V) => [v.color1, v.color2, v.color3, v.color4];
const timeline = (v: V) => gradientPosterTimeline({ ...v, title: v.title.join("\n"), columns: columnsOf(v) });

export const gradientPoster: MotionSpec<V> = {
  // The highest temperature of each day in Los Angeles, 16 to 22 March 2026 (Open-Meteo).
  defaults: {
    ...own,
    font: "Syne",
    title: ["Los Angeles (USA*) Weekly"],
    column1: ["Monday – 33°", "Tuesday – 37°", "Wednesday – 35°"],
    column2: ["Thursday – 36°", "Friday – 36°", "Saturday – 31°", "Sunday – 29°"],
    column3: ["16.03 – 22.03", "34°N / 118°W"],
    column4: [],
    color1: COLORS[0],
    color2: COLORS[1],
    color3: COLORS[2],
    color4: COLORS[3],
    picture: null,
  },
  format: "1:1",

  layers: [
    { id: "title", name: "Headline", kind: "text" },
    { id: "columns", name: "Columns", kind: "text" },
    { id: "gradient", name: "Gradient", kind: "shape" },
    { id: "background", name: "Background", kind: "shape" },
  ],

  fields: [
    { key: "title", label: "Headline", layer: "title", group: "design", type: "list", hint: "Wraps by itself" },
    { key: "font", label: "Typeface, all words", layer: "title", group: "design", type: "select", options: Object.keys(FONTS).map((name) => [name, name]) },
    { key: "titleSize", label: "Size", layer: "title", group: "design", type: "number", min: 3, max: 30, step: 0.1, unit: "%" },
    { key: "weight", label: "Weight, all words", layer: "title", group: "design", type: "number", min: 400, max: 800, step: 100 },
    { key: "tracking", label: "Letter spacing, all words", layer: "title", group: "design", type: "number", min: -0.1, max: 0.2, step: 0.005, unit: "em" },
    { key: "leading", label: "Line distance", layer: "title", group: "design", type: "number", min: 0.6, max: 1.6, step: 0.01 },
    { key: "uppercase", label: "Capitals, all words", layer: "title", group: "design", type: "toggle" },
    { key: "ink", label: "Colour, words and rules", layer: "title", group: "design", type: "color" },
    { key: "wordEvery", label: "Between words", layer: "title", group: "animate", type: "number", min: 0, max: 1000, step: 10, unit: "ms" },
    { key: "stay", label: "Finished poster stays", layer: "title", group: "animate", type: "number", min: 0, max: 10000, step: 10, unit: "ms" },
    { key: "leave", label: "Leaves in (0 to stay)", layer: "title", group: "animate", type: "number", min: 0, max: 2000, step: 10, unit: "ms" },

    { key: "column1", label: "First column", layer: "columns", group: "design", type: "list", hint: "One line each" },
    { key: "column2", label: "Second column", layer: "columns", group: "design", type: "list", hint: "One line each" },
    { key: "column3", label: "Third column", layer: "columns", group: "design", type: "list", hint: "One line each" },
    { key: "column4", label: "Fourth column", layer: "columns", group: "design", type: "list", hint: "Empty to leave out" },
    { key: "textSize", label: "Size", layer: "columns", group: "design", type: "number", min: 1, max: 10, step: 0.02, unit: "%" },
    { key: "rule", label: "Thickness of the rules", layer: "columns", group: "design", type: "number", min: 0, max: 2, step: 0.005, unit: "%" },
    { key: "gap", label: "Between columns", layer: "columns", group: "design", type: "number", min: 0, max: 20, step: 0.1, unit: "%" },
    { key: "delay", label: "Waits first", layer: "columns", group: "animate", type: "number", min: 0, max: 5000, step: 10, unit: "ms" },
    { key: "columnEvery", label: "Between columns", layer: "columns", group: "animate", type: "number", min: 0, max: 2000, step: 10, unit: "ms" },
    { key: "lineEvery", label: "Between lines", layer: "columns", group: "animate", type: "number", min: 0, max: 1000, step: 10, unit: "ms" },
    { key: "draw", label: "Rules drawn in", layer: "columns", group: "animate", type: "number", min: 0, max: 4000, step: 20, unit: "ms" },
    { key: "rise", label: "Lines rise in", layer: "columns", group: "animate", type: "number", min: 0, max: 4000, step: 20, unit: "ms" },

    { key: "color1", label: "Top", layer: "gradient", group: "design", type: "color" },
    { key: "color2", label: "Upper middle", layer: "gradient", group: "design", type: "color" },
    { key: "color3", label: "Lower middle", layer: "gradient", group: "design", type: "color" },
    { key: "color4", label: "Bottom", layer: "gradient", group: "design", type: "color" },
    { key: "gradientSize", label: "Size", layer: "gradient", group: "design", type: "number", min: 10, max: 400, step: 1, unit: "%" },
    { key: "gradientX", label: "Sideways", layer: "gradient", group: "design", type: "number", min: -100, max: 100, step: 0.5, unit: "%" },
    { key: "gradientY", label: "Up and down", layer: "gradient", group: "design", type: "number", min: -100, max: 100, step: 0.5, unit: "%" },
    { key: "gradientAngle", label: "Angle", layer: "gradient", group: "design", type: "number", min: -180, max: 180, step: 1, unit: "°" },
    { key: "softness", label: "Softness", layer: "gradient", group: "design", type: "number", min: 0, max: 3, step: 0.01 },
    { key: "grain", label: "Grain", layer: "gradient", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "grainSize", label: "Size of the grain", layer: "gradient", group: "design", type: "number", min: 0.05, max: 1, step: 0.01, unit: "%" },
    { key: "picture", label: "Your own photo or film instead", layer: "gradient", group: "design", type: "media" },
    { key: "wander", label: "Wanders (0 stands still)", layer: "gradient", group: "animate", type: "number", min: 0, max: 30, step: 0.5, unit: "%" },
    { key: "rest", label: "Alone at the end", layer: "gradient", group: "animate", type: "number", min: 0, max: 5000, step: 10, unit: "ms" },

    { key: "paper", label: "Colour", layer: "background", group: "design", type: "color" },
    { key: "margin", label: "Space around", layer: "background", group: "design", type: "number", min: 0, max: 25, step: 0.1, unit: "%" },
  ],

  duration: (v) => timeline(v).total,

  tracks: (v) => {
    const { wordsAt, wordsOut, columnsAt, settledAt, leaveAt, goneAt, total } = timeline(v);
    const said = wordsAt.at(-1) ?? 0;
    const off = v.leave > 0;
    return [
      {
        layer: "title",
        name: "Headline",
        segments: [
          ...(said > 0 ? [{ label: "Word by word", start: 0, end: said }] : []),
          { label: "Stays", start: said, end: off ? (wordsOut[0] ?? leaveAt) : total },
          ...(off && wordsOut.length > 0 ? [{ label: "Leaves", start: wordsOut[0], end: Math.max(wordsOut[0] + 50, wordsOut.at(-1)!) }] : []),
        ],
      },
      ...(columnsAt.length > 0
        ? [
            {
              layer: "columns",
              name: "Columns",
              segments: [
                ...(v.delay > 0 ? [{ label: "Waits", start: 0, end: v.delay, field: "delay" }] : []),
                { label: "Drawn", start: v.delay, end: settledAt },
                ...(v.stay > 0 ? [{ label: "Stays", start: settledAt, end: leaveAt, field: "stay" }] : []),
                ...(off ? [{ label: "Leaves", start: leaveAt, end: goneAt }] : []),
              ],
            },
          ]
        : []),
      {
        layer: "gradient",
        name: v.picture ? "Picture" : "Gradient",
        segments: [{ label: v.wander > 0 && !v.picture ? "Wanders" : "Stays", start: 0, end: off ? goneAt : total }, ...(off && v.rest > 0 ? [{ label: "Alone", start: goneAt, end: total, field: "rest" }] : [])],
      },
    ];
  },

  render: (v, time) => (
    <GradientPoster
      {...(Object.fromEntries(keys.map((k) => [k, v[k]])) as Own)}
      font={FONTS[v.font]}
      title={v.title.join("\n")}
      columns={columnsOf(v)}
      colors={colorsOf(v)}
      picture={v.picture?.kind === "video" ? <video src={v.picture.url} data-motion-start={0} muted playsInline loop preload="auto" className="h-full w-full object-cover" /> : v.picture?.url}
      className="h-full w-full"
      time={time}
    />
  ),

  code: (v, format: Format) => {
    const [fw, fh] = format.id.split(":");
    const changed = keys.filter((k) => v[k] !== own[k]);
    const columns = columnsOf(v);
    const colors = colorsOf(v);
    const painted = !v.picture && colors.some((color, i) => color !== COLORS[i]);
    const tsx = [
      `className="aspect-[${fw}/${fh}] w-full"`,
      v.font === "Syne" ? "font={syne.style.fontFamily}" : v.font === "Geist Mono" ? 'font="var(--font-mono)"' : null,
      `title={${q(v.title.join("\n"))}}`,
      ...(columns.length > 0 ? ["columns={[", ...columns.map((column) => `  [${column.map(q).join(", ")}],`), "]}"] : []),
      painted && `colors={[${colors.map(q).join(", ")}]}`,
      v.picture && `picture=${v.picture.kind === "video" ? `{<video src=${q(address(v.picture))} autoPlay muted loop playsInline className="h-full w-full object-cover" />}` : `{${q(address(v.picture))}}`}`,
      ...changed.map((k) => `${k}={${q(v[k])}}`),
    ].filter(Boolean);
    const inDart = (k: keyof Own) => {
      const value = v[k];
      if (LENGTHS.includes(k)) return `const Duration(milliseconds: ${value})`;
      if (k === "paper" || k === "ink") return `const ${dartColor(String(value))}`;
      if (k === "weight") return `FontWeight.w${value}`;
      return value;
    };
    const dart = [
      v.font !== "Geist" && `font: ${dartString(v.font)}, // add the font to pubspec.yaml`,
      `title: ${dartString(v.title.join("\n"))},`,
      ...(columns.length > 0 ? ["columns: const [", ...columns.map((column) => `  [${column.map(dartString).join(", ")}],`), "],"] : []),
      painted && `colors: const [${colors.map(dartColor).join(", ")}],`,
      v.picture && `picture: ${v.picture.kind === "video" ? "const YourVideo()" : `Image.asset(${dartString(`assets/${address(v.picture).split("/").pop()}`)}, fit: BoxFit.cover)`},`,
      ...changed.map((k) => `${k}: ${inDart(k)},`),
    ].filter(Boolean);
    const load =
      v.font === "Syne"
        ? `import { Syne } from "next/font/google";\nimport { GradientPoster } from "tomm-ui";\n\nconst syne = Syne({ subsets: ["latin"], adjustFontFallback: false, fallback: ["system-ui", "sans-serif"] });\n`
        : `import { GradientPoster } from "tomm-ui";\n`;
    return {
      tsx: `${load}\n<GradientPoster\n${tsx.map((l) => `  ${l}`).join("\n")}\n/>\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\nGradientPoster(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
