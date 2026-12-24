import { Gasoek_One } from "next/font/google";
import { MenuReel, menuReelTimeline } from "@/components/library/menu-reel/menu-reel";
import type { Format, Media, MotionSpec } from "../types";

const gasoek = Gasoek_One({ weight: "400", subsets: ["latin"], preload: false, adjustFontFallback: false, fallback: ["system-ui", "sans-serif"] });

/** The component's own defaults, so the code only says what differs. */
const own = {
  color: "#0c1493",
  altColor: "#0b1b95",
  onColor: "#ffffff",
  paper: "#ffffff",
  ink: "#0c1493",
  taglineSize: 15,
  footerSize: 2.9,
  margin: 9.2,
  nameSize: 13.6,
  rowGap: 43,
  columnGap: 69,
  pictureSize: 69,
  pictureY: 5,
  drift: 13.5,
  turn: 24,
  travel: 182.5,
  intro: 1350,
  every: 1280,
  push: 1060,
  rest: 300,
};
type Own = typeof own;
type V = Own & { font: string; tagline: string[]; left: string[]; right: string[]; names: string[]; pictures: Media[] };
const keys = Object.keys(own) as (keyof Own)[];

const FONTS: Record<string, string | undefined> = { "Gasoek One": gasoek.style.fontFamily, Geist: "var(--font-geist-sans)", "Geist Mono": "var(--font-geist-mono)" };

const q = (s: unknown) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`).replace(/\n/g, "\\n")}'`;
const dartColor = (hex: string) => `const Color(0xFF${hex.slice(1).toUpperCase()})`;
/** A visitor's own file lives only in their browser, so the code points to where they would put it. */
const address = (m: Media) => (m.url.startsWith("blob:") ? `/${m.name}` : m.url);
const LENGTHS = ["intro", "every", "push", "rest"];
const COLORS = ["color", "altColor", "onColor", "paper", "ink"];

/** One screen for each name or picture, whichever there are more of. */
const screens = (v: V) => {
  const names = v.names.filter((name) => name.trim());
  return Array.from({ length: Math.max(names.length, v.pictures.length) }, (_, i) => ({ name: names[i] ?? "", picture: v.pictures[i] as Media | undefined }));
};
const lines = (v: V) => v.tagline.filter((line) => line.trim());
const timeline = (v: V) => menuReelTimeline({ ...v, items: screens(v).length, lines: lines(v).length });

const PICTURES = ["pink-heart", "sunshine", "garden-of-angels", "sofitel-calla"];

export const menuReel: MotionSpec<V> = {
  // Warda the Florist: the names and the photos are from the shop's latest arrivals.
  defaults: {
    ...own,
    font: "Gasoek One",
    tagline: ["Latest", "Arrivals", "From", "Warda"],
    left: ["Giza,", "Egypt"],
    right: ["Order at", "shopwarda.com"],
    names: ["Pink Heart", "Sunshine", "Garden of Angels", "Sofitel Calla"],
    pictures: PICTURES.map((name) => ({ kind: "image", url: `/art/menu/${name}.webp`, name: `${name}.webp` })),
  },
  format: "4:5",

  layers: [
    { id: "tagline", name: "Tagline", kind: "text" },
    { id: "pictures", name: "Pictures", kind: "media" },
    { id: "names", name: "Names", kind: "text" },
    { id: "background", name: "Background", kind: "shape" },
  ],

  fields: [
    { key: "tagline", label: "Tagline", layer: "tagline", group: "design", type: "list", hint: "One line each" },
    { key: "left", label: "Bottom left", layer: "tagline", group: "design", type: "list", hint: "One line each" },
    { key: "right", label: "Bottom right", layer: "tagline", group: "design", type: "list", hint: "One line each" },
    { key: "font", label: "Typeface, also of the names", layer: "tagline", group: "design", type: "select", options: Object.keys(FONTS).map((name) => [name, name]) },
    { key: "taglineSize", label: "Size", layer: "tagline", group: "design", type: "number", min: 4, max: 40, step: 0.1, unit: "%" },
    { key: "footerSize", label: "Size of the small words", layer: "tagline", group: "design", type: "number", min: 1, max: 8, step: 0.1, unit: "%" },
    { key: "margin", label: "Space at the sides", layer: "tagline", group: "design", type: "number", min: 0, max: 20, step: 0.1, unit: "%" },
    { key: "ink", label: "Colour", layer: "tagline", group: "design", type: "color" },
    { key: "intro", label: "Shows for", layer: "tagline", group: "animate", type: "number", min: 0, max: 8000, step: 10, unit: "ms" },

    { key: "pictures", label: "Photos or films, one for each screen, best with no background", layer: "pictures", group: "design", type: "images", films: true },
    { key: "pictureSize", label: "Size", layer: "pictures", group: "design", type: "number", min: 10, max: 160, step: 1, unit: "%" },
    { key: "pictureY", label: "Up and down", layer: "pictures", group: "design", type: "number", min: -60, max: 60, step: 0.5, unit: "%" },
    { key: "every", label: "Each screen shows for", layer: "pictures", group: "animate", type: "number", min: 300, max: 6000, step: 10, unit: "ms" },
    { key: "push", label: "Leaves in", layer: "pictures", group: "animate", type: "number", min: 200, max: 4000, step: 10, unit: "ms" },
    { key: "travel", label: "Slides by (0: just out of the frame)", layer: "pictures", group: "animate", type: "number", min: 0, max: 400, step: 0.5, unit: "%" },
    { key: "turn", label: "Turns by (0 for a film that turns)", layer: "pictures", group: "animate", type: "number", min: -120, max: 120, step: 1, unit: "°" },

    { key: "names", label: "Names", layer: "names", group: "design", type: "list", hint: "One for each screen" },
    { key: "nameSize", label: "Size", layer: "names", group: "design", type: "number", min: 3, max: 40, step: 0.1, unit: "%" },
    { key: "rowGap", label: "Between rows", layer: "names", group: "design", type: "number", min: 15, max: 100, step: 0.5, unit: "%" },
    { key: "columnGap", label: "Between columns", layer: "names", group: "design", type: "number", min: 20, max: 150, step: 0.5, unit: "%" },
    { key: "onColor", label: "Colour", layer: "names", group: "design", type: "color" },
    { key: "drift", label: "Slides down, each second", layer: "names", group: "animate", type: "number", min: -100, max: 100, step: 0.5, unit: "%" },

    { key: "color", label: "First colour", layer: "background", group: "design", type: "color" },
    { key: "altColor", label: "Second colour, in turns", layer: "background", group: "design", type: "color" },
    { key: "paper", label: "Opening and end", layer: "background", group: "design", type: "color" },
    { key: "rest", label: "Stays empty at the end", layer: "background", group: "animate", type: "number", min: 0, max: 6000, step: 10, unit: "ms" },
  ],

  duration: (v) => timeline(v).total,

  tracks: (v) => {
    const { linesAt, pushAt, restAt, total } = timeline(v);
    const shown = screens(v);
    const last = pushAt[shown.length];
    const first = linesAt[0] ?? 0;
    return [
      { layer: "tagline", name: "Tagline", segments: v.intro > first ? [{ label: "Line by line", start: first, end: v.intro }] : [] },
      ...(shown.length
        ? [
            { layer: "pictures", name: "Pictures", segments: shown.map((s, i) => ({ label: `${i + 1}`, start: pushAt[i], end: pushAt[i + 1], field: "every" })) },
            { layer: "names", name: "Names", segments: shown.map((s, i) => ({ label: `${i + 1}. ${s.name}`, start: pushAt[i], end: pushAt[i + 1] })) },
          ]
        : []),
      {
        layer: "background",
        name: "Background",
        segments: [
          { label: "Opening", start: 0, end: v.intro, field: "intro" },
          { label: "Last one leaves", start: last, end: restAt, field: "push" },
          ...(v.rest > 0 ? [{ label: "Empty", start: restAt, end: total, field: "rest" }] : []),
        ],
      },
    ];
  },

  render: (v, time) => {
    const { pushAt } = timeline(v);
    return (
      <MenuReel
        {...(Object.fromEntries(keys.map((k) => [k, v[k]])) as Own)}
        font={FONTS[v.font]}
        tagline={lines(v)}
        left={v.left.join("\n")}
        right={v.right.join("\n")}
        items={screens(v).map(({ name, picture }, i) => ({
          name,
          picture: picture?.kind === "video" ? <video src={picture.url} data-motion-start={pushAt[i]} muted playsInline loop preload="auto" className="h-full w-full object-contain" /> : picture?.url,
        }))}
        className="h-full w-full"
        time={time}
      />
    );
  },

  code: (v, format: Format) => {
    const [fw, fh] = format.id.split(":");
    const changed = keys.filter((k) => v[k] !== own[k]);
    const shown = screens(v);
    const tagline = lines(v);
    const left = v.left.join("\n");
    const right = v.right.join("\n");
    const item = ({ name, picture }: (typeof shown)[number]) => {
      const source = picture && (picture.kind === "video" ? `<video src=${q(address(picture))} autoPlay muted loop playsInline className="h-full w-full object-contain" />` : q(address(picture)));
      return `    { name: ${q(name)}${source ? `, picture: ${source}` : ""} },\n`;
    };
    // Geist is the page's own typeface here, so there it is simply whatever the page uses.
    const gasoekCode = v.font === "Gasoek One";
    const tsx = [
      `className="aspect-[${fw}/${fh}] w-full"`,
      gasoekCode ? "font={gasoek.style.fontFamily}" : v.font === "Geist Mono" ? 'font="var(--font-mono)"' : null,
      `tagline={${q(tagline)}}`,
      left && `left={${q(left)}}`,
      right && `right={${q(right)}}`,
      `items={[\n${shown.map(item).join("")}  ]}`,
      ...changed.map((k) => `${k}={${q(v[k])}}`),
    ].filter(Boolean);
    const inDart = (k: keyof Own) => {
      const value = v[k];
      if (LENGTHS.includes(k)) return `const Duration(milliseconds: ${value})`;
      if (COLORS.includes(k)) return dartColor(String(value));
      return value;
    };
    const widget = (m: Media) => (m.kind === "video" ? "const YourVideo()" : `Image.asset(${dartString(`assets/${address(m).split("/").pop()}`)}, fit: BoxFit.contain)`);
    const dart = [
      v.font !== "Geist" && `font: ${dartString(v.font)}, // add the font to pubspec.yaml`,
      `tagline: const [${tagline.map(dartString).join(", ")}],`,
      left && `left: ${dartString(left)},`,
      right && `right: ${dartString(right)},`,
      `items: [\n${shown.map(({ name, picture }) => `    MenuReelItem(\n      name: ${dartString(name)},\n${picture ? `      picture: ${widget(picture)},\n` : ""}    ),\n`).join("")}  ],`,
      ...changed.map((k) => `${k}: ${inDart(k)},`),
    ].filter(Boolean);
    const load = gasoekCode ? `import { Gasoek_One } from "next/font/google";\nimport { MenuReel } from "tomm-ui";\n\nconst gasoek = Gasoek_One({ weight: "400", subsets: ["latin"], adjustFontFallback: false, fallback: ["system-ui", "sans-serif"] });\n` : `import { MenuReel } from "tomm-ui";\n`;
    return {
      tsx: `${load}\n<MenuReel\n${tsx.map((l) => `  ${l}`).join("\n")}\n/>\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\nMenuReel(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
