import { SessionComplete, sessionCompleteTimeline } from "@/components/library/session-complete/session-complete";
import type { Format, Media, MotionSpec } from "../types";

/** The component's own defaults, so the code only says what differs. */
const own = {
  result: "58.42s",
  title: "Session Complete.",
  brand: "TOM",
  stats: ["Distance: 400m", "Time: 58.42s", "Pace: 2:26 / km", "HR avg: 172 bpm"],
  track: true,
  color: "#e8230c",
  onColor: "#f4f4f4",
  titleSize: 17,
  titleWeight: 700,
  grain: 0.25,
  dim: 0.28,
  stride: 720,
  dark: 650,
  wall: 1050,
  hold: 950,
  scan: 500,
  rest: 2950,
};
type Own = typeof own;
type V = Own & { media: Media | null };
const keys = Object.keys(own) as (keyof Own)[];

const q = (s: unknown) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`)}'`;
const dartColor = (hex: string) => `const Color(0xFF${hex.slice(1).toUpperCase()})`;
const LENGTHS = ["stride", "dark", "wall", "hold", "scan", "rest"];

export const sessionComplete: MotionSpec<V> = {
  defaults: { ...own, media: { kind: "video", url: "/videos/nader.mp4", name: "nader.mp4" } as Media | null },
  format: "4:5",

  layers: [
    { id: "title", name: "Title", kind: "text" },
    { id: "result", name: "Result", kind: "text" },
    { id: "stats", name: "Stats", kind: "text" },
    { id: "track", name: "Track", kind: "shape", toggle: "track" },
    { id: "film", name: "Film", kind: "media" },
  ],

  fields: [
    { key: "title", label: "Title", layer: "title", group: "design", type: "text" },
    { key: "brand", label: "Name above", layer: "title", group: "design", type: "text" },
    { key: "titleSize", label: "Size", layer: "title", group: "design", type: "number", min: 6, max: 24, step: 0.5, unit: "%" },
    { key: "titleWeight", label: "Weight", layer: "title", group: "design", type: "number", min: 100, max: 900, step: 100 },
    { key: "onColor", label: "Colour of the text", layer: "title", group: "design", type: "color" },
    { key: "hold", label: "Stays in the middle", layer: "title", group: "animate", type: "number", min: 300, max: 4000, step: 50, unit: "ms" },

    { key: "result", label: "Result", layer: "result", group: "design", type: "text" },
    { key: "wall", label: "Fills the frame for", layer: "result", group: "animate", type: "number", min: 300, max: 4000, step: 50, unit: "ms" },

    { key: "stats", label: "Stats", layer: "stats", group: "design", type: "list", hint: "Label: value" },
    { key: "rest", label: "Stays at the end", layer: "stats", group: "animate", type: "number", min: 1000, max: 8000, step: 50, unit: "ms" },

    { key: "track", label: "Show the track", layer: "track", group: "design", type: "toggle" },

    { key: "media", label: "Your film or photo", layer: "film", group: "design", type: "media" },
    { key: "color", label: "Printed in", layer: "film", group: "design", type: "color" },
    { key: "grain", label: "Grain", layer: "film", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "dim", label: "Darker behind the stats", layer: "film", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "stride", label: "Runner, two steps", layer: "film", group: "animate", type: "number", min: 300, max: 3000, step: 10, unit: "ms" },
    { key: "dark", label: "Black first", layer: "film", group: "animate", type: "number", min: 0, max: 2000, step: 50, unit: "ms" },
    { key: "scan", label: "Tracking shot", layer: "film", group: "animate", type: "number", min: 0, max: 2000, step: 50, unit: "ms" },
  ],

  duration: (v) => sessionCompleteTimeline(v).total,

  tracks: (v) => {
    const { titleAt, scanAt, statsAt, total } = sessionCompleteTimeline(v);
    return [
      {
        layer: "film",
        name: "Film",
        segments: [
          ...(v.dark > 0 ? [{ label: "Black", start: 0, end: v.dark, field: "dark" }] : []),
          { label: "Film", start: v.dark, end: scanAt },
          ...(v.scan > 0 ? [{ label: "Tracking", start: scanAt, end: statsAt, field: "scan" }] : []),
          { label: "Darker", start: statsAt, end: total },
        ],
      },
      { layer: "result", name: "Result", segments: [{ label: "Fills, then wipes", start: v.dark, end: titleAt, field: "wall" }] },
      {
        layer: "title",
        name: "Title",
        segments: [
          { label: "Middle", start: titleAt, end: scanAt, field: "hold" },
          { label: "Top", start: scanAt, end: total },
        ],
      },
      { layer: "stats", name: "Stats", segments: [{ label: "Typed out", start: statsAt, end: total, field: "rest" }] },
    ];
  },

  render: ({ media, ...v }, time) => (
    <SessionComplete {...v} className="h-full w-full" time={time}>
      {media?.kind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={media.url} alt="" className="h-full w-full object-cover" />
      ) : media ? (
        <video src={media.url} data-motion-start={v.dark} muted playsInline loop preload="auto" className="h-full w-full object-cover" />
      ) : undefined}
    </SessionComplete>
  ),

  code: (v, format: Format) => {
    const [fw, fh] = format.id.split(":");
    const changed = keys.filter((k) => q(v[k]) !== q(own[k]));
    const tsx = changed.map((k) => `\n  ${k}={${q(v[k])}}`).join("");
    const film = v.media && `/${v.media.name}`;
    const inside = film && (v.media!.kind === "image" ? `<img src=${q(film)} alt="" className="h-full w-full object-cover" />` : `<video src=${q(film)} autoPlay muted loop playsInline className="h-full w-full object-cover" />`);
    const dart = changed.map((k) => {
      const value = v[k];
      const written = LENGTHS.includes(k)
        ? `const Duration(milliseconds: ${value})`
        : k === "color" || k === "onColor"
          ? dartColor(String(value))
          : k === "titleWeight"
            ? `FontWeight.w${value}`
            : Array.isArray(value)
              ? `const [${value.map(dartString).join(", ")}]`
              : typeof value === "string"
                ? dartString(value)
                : value;
      return `  ${k}: ${written},\n`;
    });
    if (film) dart.push(`  child: ${v.media!.kind === "image" ? `Image.asset(${dartString(`assets${film}`)}, fit: BoxFit.cover)` : "const YourVideo()"},\n`);
    return {
      tsx: `import { SessionComplete } from "tomm-ui";\n\n<SessionComplete\n  className="aspect-[${fw}/${fh}] w-full"${tsx}\n${inside ? `>\n  ${inside}\n</SessionComplete>` : "/>"}\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\nSessionComplete(\n${dart.join("")})\n`,
    };
  },
};
