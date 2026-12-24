import { ProjectShowcase, projectShowcaseTimeline } from "@/components/library/project-showcase/project-showcase";
import type { Format, Media, MotionSpec } from "../types";

/** The component's own defaults, so the code only says what differs. */
const own = {
  first: "NEW",
  second: "PROJECT",
  color: "#ffffff",
  onColor: "#001713",
  wordSize: 13,
  wordWeight: 400,
  tracking: -0.03,
  lineGap: 1,
  margin: 5,
  radius: 0,
  grayscale: 0,
  enter: 1000,
  swap: 780,
  turn: 980,
  leave: 555,
  fade: 150,
  hold: 0,
  rest: 210,
};
type Own = typeof own;
type V = Own & { pictures: Media[] };
const keys = Object.keys(own) as (keyof Own)[];

/** Taken from the projects on this site. */
const PICTURES = ["warda", "nader", "jayash", "ocasoo", "target", "deya", "warda-footer", "jayash-collection"];

const q = (s: unknown) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`)}'`;
const dartColor = (hex: string) => `const Color(0xFF${hex.slice(1).toUpperCase()})`;
/** A visitor's own file lives only in their browser, so the code points to where they would put it. */
const address = (m: Media) => (m.url.startsWith("blob:") ? `/${m.name}` : m.url);
const LENGTHS = ["enter", "swap", "turn", "leave", "fade", "hold", "rest"];
const COLORS = ["color", "onColor"];

export const projectShowcase: MotionSpec<V> = {
  defaults: { ...own, pictures: PICTURES.map((name) => ({ kind: "image", url: `/art/showcase/${name}.webp`, name: `${name}.webp` })) },
  format: "4:3",

  layers: [
    { id: "words", name: "Words", kind: "text" },
    { id: "pictures", name: "Pictures", kind: "media" },
    { id: "background", name: "Background", kind: "shape" },
  ],

  fields: [
    { key: "pictures", label: "Eight pictures: top left, top right, bottom left, bottom right, two of each", layer: "pictures", group: "design", type: "images" },
    { key: "radius", label: "Corners", layer: "pictures", group: "design", type: "number", min: 0, max: 10, step: 0.1, unit: "%" },
    { key: "grayscale", label: "Black and white", layer: "pictures", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "enter", label: "Arrive in", layer: "pictures", group: "animate", type: "number", min: 300, max: 4000, step: 20, unit: "ms" },
    { key: "swap", label: "First change", layer: "pictures", group: "animate", type: "number", min: 200, max: 4000, step: 20, unit: "ms" },
    { key: "turn", label: "Second change", layer: "pictures", group: "animate", type: "number", min: 200, max: 4000, step: 20, unit: "ms" },
    { key: "leave", label: "Go in", layer: "pictures", group: "animate", type: "number", min: 200, max: 4000, step: 5, unit: "ms" },
    { key: "hold", label: "Stand still between", layer: "pictures", group: "animate", type: "number", min: 0, max: 4000, step: 20, unit: "ms" },
    { key: "rest", label: "Only words at the end", layer: "pictures", group: "animate", type: "number", min: 0, max: 4000, step: 10, unit: "ms" },
    { key: "fade", label: "Each fades in", layer: "pictures", group: "animate", type: "number", min: 0, max: 800, step: 10, unit: "ms" },

    { key: "first", label: "Starts on the left", layer: "words", group: "design", type: "text" },
    { key: "second", label: "Starts on the right", layer: "words", group: "design", type: "text" },
    { key: "wordSize", label: "Size", layer: "words", group: "design", type: "number", min: 4, max: 40, step: 0.5, unit: "%" },
    { key: "wordWeight", label: "Weight", layer: "words", group: "design", type: "number", min: 100, max: 900, step: 100 },
    { key: "tracking", label: "Letter spacing", layer: "words", group: "design", type: "number", min: -0.1, max: 0.3, step: 0.005, unit: "em" },
    { key: "lineGap", label: "Distance between the lines", layer: "words", group: "design", type: "number", min: 0, max: 3, step: 0.05 },
    { key: "margin", label: "Space at the sides", layer: "words", group: "design", type: "number", min: 0, max: 25, step: 0.5, unit: "%" },
    { key: "onColor", label: "Colour", layer: "words", group: "design", type: "color" },

    { key: "color", label: "Colour", layer: "background", group: "design", type: "color" },
  ],

  duration: (v) => projectShowcaseTimeline(v).total,

  tracks: (v) => {
    const { swapAt, turnAt, leaveAt, restAt, total } = projectShowcaseTimeline(v);
    // The bars show when the pictures move. The second change starts a little into its own length.
    const turnFrom = turnAt + v.turn * 0.102;
    const turnTo = turnAt + v.turn * 0.908;
    return [
      {
        layer: "pictures",
        name: "Pictures",
        segments: [
          { label: "Arrive", start: 0, end: v.enter, field: "enter" },
          ...(v.hold > 0 ? [{ label: "Still", start: v.enter, end: swapAt }] : []),
          { label: "First change", start: swapAt, end: swapAt + v.swap, field: "swap" },
          { label: "Second change", start: turnFrom, end: turnTo, field: "turn", per: 0.806 },
          { label: "Go", start: leaveAt, end: restAt, field: "leave" },
          ...(v.rest > 0 ? [{ label: "Gone", start: restAt, end: total, field: "rest" }] : []),
        ],
      },
      {
        layer: "words",
        name: "Words",
        segments: [
          { label: "Change sides", start: 0, end: v.enter },
          { label: "Change lines", start: swapAt + v.swap * 0.141, end: swapAt + v.swap * 0.869 },
          { label: "Back to their sides", start: turnAt, end: turnAt + v.turn },
          { label: "Back to their lines", start: leaveAt, end: restAt },
        ],
      },
    ];
  },

  render: (v, time) => (
    <ProjectShowcase {...(Object.fromEntries(keys.map((k) => [k, v[k]])) as Own)} pictures={v.pictures.map((p) => p.url)} className="h-full w-full" time={time} />
  ),

  code: (v, format: Format) => {
    const [fw, fh] = format.id.split(":");
    const changed = keys.filter((k) => v[k] !== own[k]);
    const pictures = v.pictures.slice(0, 8).map(address);
    const tsx = [`className="aspect-[${fw}/${fh}] w-full"`, `pictures={[\n${pictures.map((p) => `    ${q(p)},\n`).join("")}  ]}`, ...changed.map((k) => `${k}={${q(v[k])}}`)];
    const inDart = (k: keyof Own) => {
      const value = v[k];
      if (LENGTHS.includes(k)) return `const Duration(milliseconds: ${value})`;
      if (COLORS.includes(k)) return dartColor(String(value));
      if (k === "wordWeight") return `FontWeight.w${value}`;
      return typeof value === "string" ? dartString(value) : value;
    };
    const dart = [
      `pictures: [\n${pictures.map((p) => `    Image.asset(${dartString(`assets/${p.split("/").pop()}`)}, fit: BoxFit.cover),\n`).join("")}  ],`,
      ...changed.map((k) => `${k}: ${inDart(k)},`),
    ];
    return {
      tsx: `import { ProjectShowcase } from "tomm-ui";\n\n<ProjectShowcase\n${tsx.map((l) => `  ${l}`).join("\n")}\n/>\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\nProjectShowcase(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
