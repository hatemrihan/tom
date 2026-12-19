import { HatoomGallery, hatoomGalleryLoop, type HatoomGalleryProps } from "@/components/library/hatoom-gallery/hatoom-gallery";
import type { Media, MotionSpec } from "../types";

/** What the component does when a prop is left out, so the code only says what differs. */
const own = {
  place: "middle",
  titleFont: "sans",
  titleSize: 56,
  titleWeight: 500,
  titleSpacing: -0.03,
  uppercase: false,
  textSize: 13,
  labelSize: 11,
  labelOpacity: 0.6,
  cardSize: 30,
  ratio: 1,
  radius: 7,
  border: 0,
  shadow: 0,
  grayscale: 0,
  cards: 16,
  turn: 6000,
  turns: 2,
  inward: false,
  clockwise: false,
  start: 13,
  pull: 1.25,
  depth: 1,
  blur: 8,
  spin: 1,
  lean: 6,
  burst: false,
  reveal: "rise",
  intro: 900,
};
type Own = typeof own;
const keys = Object.keys(own) as (keyof Own)[];

type V = Own & {
  images: Media[];
  links: string[];
  borderColor: string;
  rounds: number;
  kicker: string;
  title: string;
  subtitle: string;
  color: string;
  onColor: string;
  showButton: boolean;
  button: string;
  buttonColor: string;
  onButton: string;
  left: string;
  middle: string;
  right: string;
  yearColor: string;
  labelColor: string;
};

/** Public-domain portraits of physicists, via Wikimedia Commons, and Hatem. */
const PHOTOS = ["people/einstein.jpg", "people/curie.jpg", "people/feynman.jpg", "people/bohr.jpg", "art/hatoom/hatem.webp", "people/dirac.jpg", "people/schrodinger.jpg", "people/oppenheimer.jpg", "people/tesla.jpg"];

const defaults: V = {
  ...own,
  images: PHOTOS.map((path) => ({ kind: "image", url: `/${path}`, name: path.split("/").pop()! })),
  links: [],
  borderColor: "#ffffff",
  rounds: 2,
  kicker: "",
  title: "A whole new universe",
  titleSize: 64,
  subtitle: "Article — The Design Process",
  color: "#f5f5f4",
  onColor: "#1c1917",
  showButton: true,
  button: "Explore",
  buttonColor: "#dbdbda",
  onButton: "#1c1917",
  left: "Blur Effect",
  middle: "Template — 01",
  right: "Year 26",
  yearColor: "#1c1917",
  labelColor: "#1c1917",
};

/** Whole rounds of the pictures, so the film always ends where it began. */
const duration = (v: V) => hatoomGalleryLoop({ images: v.images.length, cards: v.cards, turn: v.turn, turns: v.turns }) * v.rounds;

const q = (s: string) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`)}'`;
const dartColor = (hex: string) => `Color(0xFF${hex.replace("#", "").toUpperCase().padEnd(6, "0").slice(0, 6)})`;
/** A visitor's own file lives only in their browser, so the code points to where they would put it. */
const address = (m: Media) => (m.url.startsWith("blob:") ? `/${m.name}` : m.url);

export const hatoomGallery: MotionSpec<V> = {
  defaults,

  layers: [
    { id: "cards", name: "Cards", kind: "media" },
    { id: "title", name: "Title", kind: "text" },
    { id: "button", name: "Button", kind: "shape", toggle: "showButton" },
    { id: "labels", name: "Labels", kind: "text" },
    { id: "background", name: "Background", kind: "shape" },
  ],

  fields: [
    { key: "images", label: "Images", layer: "cards", group: "design", type: "images" },
    { key: "links", label: "Links, for the code", layer: "cards", group: "design", type: "list", hint: "One per image, - for none" },
    { key: "cardSize", label: "Size", layer: "cards", group: "design", type: "number", min: 10, max: 60, step: 1, unit: "%" },
    { key: "ratio", label: "Shape, tall to wide", layer: "cards", group: "design", type: "number", min: 0.5, max: 2, step: 0.05 },
    { key: "radius", label: "Corners", layer: "cards", group: "design", type: "number", min: 0, max: 50, step: 1, unit: "%" },
    { key: "border", label: "Border", layer: "cards", group: "design", type: "number", min: 0, max: 20, step: 1, unit: "px" },
    { key: "borderColor", label: "Border colour", layer: "cards", group: "design", type: "color" },
    { key: "shadow", label: "Shadow", layer: "cards", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "grayscale", label: "Black and white", layer: "cards", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "turn", label: "One full turn", layer: "cards", group: "animate", type: "number", min: 2000, max: 20000, step: 100, unit: "ms" },
    { key: "turns", label: "Tightness of the spiral", layer: "cards", group: "animate", type: "number", min: 0.5, max: 4, step: 0.05 },
    { key: "cards", label: "Cards at once", layer: "cards", group: "animate", type: "number", min: 4, max: 24, step: 1 },
    { key: "inward", label: "Travel inward", layer: "cards", group: "animate", type: "toggle" },
    { key: "clockwise", label: "Clockwise", layer: "cards", group: "animate", type: "toggle" },
    { key: "burst", label: "Burst out at the start", layer: "cards", group: "animate", type: "toggle" },
    { key: "start", label: "Empty centre", layer: "cards", group: "animate", type: "number", min: 0, max: 60, step: 1, unit: "%" },
    { key: "pull", label: "Speeds up", layer: "cards", group: "animate", type: "number", min: 0.5, max: 3, step: 0.05 },
    { key: "depth", label: "Depth", layer: "cards", group: "animate", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "blur", label: "Blur", layer: "cards", group: "animate", type: "number", min: 0, max: 20, step: 1, unit: "%" },
    { key: "spin", label: "Turns with the spiral", layer: "cards", group: "animate", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "lean", label: "Own lean", layer: "cards", group: "animate", type: "number", min: 0, max: 45, step: 1, unit: "°" },
    { key: "rounds", label: "Loop: rounds of the images", layer: "cards", group: "animate", type: "number", min: 1, max: 6, step: 1 },

    { key: "kicker", label: "Line above", layer: "title", group: "design", type: "text" },
    { key: "title", label: "Title", layer: "title", group: "design", type: "text" },
    { key: "subtitle", label: "Subtitle", layer: "title", group: "design", type: "text" },
    { key: "place", label: "Place", layer: "title", group: "design", type: "select", options: [["top", "Top"], ["middle", "Middle"], ["bottom", "Bottom"]] },
    { key: "titleFont", label: "Font", layer: "title", group: "design", type: "select", options: [["sans", "Sans"], ["serif", "Serif"], ["mono", "Mono"]] },
    { key: "titleSize", label: "Size", layer: "title", group: "design", type: "number", min: 24, max: 140, step: 1, unit: "px" },
    { key: "titleWeight", label: "Weight", layer: "title", group: "design", type: "number", min: 100, max: 900, step: 100 },
    { key: "titleSpacing", label: "Letter spacing", layer: "title", group: "design", type: "number", min: -0.1, max: 0.3, step: 0.01, unit: "em" },
    { key: "uppercase", label: "Capitals", layer: "title", group: "design", type: "toggle" },
    { key: "textSize", label: "Small text size", layer: "title", group: "design", type: "number", min: 10, max: 32, step: 1, unit: "px" },
    { key: "onColor", label: "Colour", layer: "title", group: "design", type: "color" },
    {
      key: "reveal",
      label: "Arrives",
      layer: "title",
      group: "animate",
      type: "select",
      options: [["rise", "Rising"], ["fade", "Fading"], ["blur", "Out of a blur"], ["words", "Word by word"], ["letters", "Letter by letter"]],
    },
    { key: "intro", label: "Takes", layer: "title", group: "animate", type: "number", min: 0, max: 3000, step: 50, unit: "ms" },

    { key: "button", label: "Text", layer: "button", group: "design", type: "text" },
    { key: "buttonColor", label: "Colour", layer: "button", group: "design", type: "color" },
    { key: "onButton", label: "Text colour", layer: "button", group: "design", type: "color" },
    { key: "showButton", label: "Show the button", layer: "button", group: "design", type: "toggle" },

    { key: "left", label: "Left", layer: "labels", group: "design", type: "text" },
    { key: "middle", label: "Middle", layer: "labels", group: "design", type: "text" },
    { key: "right", label: "Right (year)", layer: "labels", group: "design", type: "text" },
    { key: "labelSize", label: "Size", layer: "labels", group: "design", type: "number", min: 8, max: 28, step: 1, unit: "px" },
    { key: "yearColor", label: "Year colour", layer: "labels", group: "design", type: "color" },
    { key: "labelColor", label: "Label colour", layer: "labels", group: "design", type: "color" },
    { key: "labelOpacity", label: "Label opacity", layer: "labels", group: "design", type: "number", min: 0, max: 1, step: 0.01 },

    { key: "color", label: "Colour", layer: "background", group: "design", type: "color" },
  ],

  duration,

  tracks: (v) => {
    const total = duration(v);
    // The subtitle and the button follow the title, each a little later.
    const shown = Math.min(total, v.intro * 1.5);
    return [
      { layer: "cards", name: "Cards", segments: [{ label: "Swirl", start: 0, end: total, field: "turn", per: total / v.turn }] },
      {
        layer: "title",
        name: "Title",
        segments: [...(shown > 0 ? [{ label: "Arrives", start: 0, end: shown, field: "intro", per: 1.5 }] : []), ...(total > shown ? [{ label: "Stays", start: shown, end: total }] : [])],
      },
    ];
  },

  render: (v, time) => (
    <HatoomGallery
      {...(Object.fromEntries(keys.map((k) => [k, v[k]])) as Pick<HatoomGalleryProps, keyof Own>)}
      className="h-full w-full"
      time={time}
      images={v.images.map((m) => m.url)}
      kicker={v.kicker}
      title={v.title}
      subtitle={v.subtitle}
      button={v.showButton ? v.button : ""}
      labels={[v.left, v.middle, v.right]}
      color={v.color}
      onColor={v.onColor}
      buttonColor={v.buttonColor}
      onButton={v.onButton}
      labelColor={v.labelColor}
      yearColor={v.yearColor}
      borderColor={v.borderColor}
    />
  ),

  code: (v) => {
    const changed = keys.filter((k) => v[k] !== own[k]);
    const labels = [v.left, v.middle, v.right];
    const button = v.showButton && v.button;
    // Colours that only follow another one are left out.
    const colors: [string, string, boolean][] = [
      ["color", v.color, v.color !== defaults.color],
      ["onColor", v.onColor, v.onColor !== defaults.onColor],
      ["buttonColor", v.buttonColor, Boolean(button) && v.buttonColor !== defaults.buttonColor],
      ["onButton", v.onButton, Boolean(button) && v.onButton !== v.onColor],
      ["labelColor", v.labelColor, v.labelColor !== v.onColor],
      ["yearColor", v.yearColor, v.yearColor !== v.onColor],
      ["borderColor", v.borderColor, v.border > 0 && v.borderColor !== defaults.borderColor],
    ];

    const tsx = [
      `images={[\n${v.images.map((m, i) => (v.links[i] && v.links[i] !== "-" ? `    { src: ${q(address(m))}, href: ${q(v.links[i])} },` : `    ${q(address(m))},`)).join("\n")}\n  ]}`,
      v.kicker && `kicker={${q(v.kicker)}}`,
      `title={${q(v.title)}}`,
      v.subtitle && `subtitle={${q(v.subtitle)}}`,
      button && `button={${q(button)}}`,
      labels.some(Boolean) && `labels={[${labels.map(q).join(", ")}]}`,
      ...colors.filter(([, , on]) => on).map(([k, c]) => `${k}=${q(c)}`),
      ...changed.map((k) => (v[k] === true ? k : `${k}={${q(v[k] as string)}}`)),
    ].filter(Boolean);

    const ms = (n: number) => `const Duration(milliseconds: ${Math.round(n)})`;
    // Flutter has its own words for a few of these.
    const inDart = (k: keyof Own) => {
      if (k === "turn" || k === "intro") return `${k}: ${ms(v[k])},`;
      if (k === "place") return `place: Alignment.${v.place === "top" ? "topCenter" : "bottomCenter"},`;
      if (k === "reveal") return `reveal: HatoomReveal.${v.reveal},`;
      return `${k}: ${v[k]},`;
    };
    const style = [
      v.titleFont !== own.titleFont && `fontFamily: '${v.titleFont === "mono" ? "monospace" : "serif"}'`,
      v.titleWeight !== own.titleWeight && `fontWeight: FontWeight.w${v.titleWeight}`,
      v.titleSpacing !== own.titleSpacing && `letterSpacing: ${(v.titleSpacing * v.titleSize).toFixed(1)}`,
    ].filter(Boolean);
    const dart = [
      `images: const [\n${v.images.map((m) => `    AssetImage(${dartString(`assets/${address(m).split("/").pop()}`)}),`).join("\n")}\n  ],`,
      v.kicker && `kicker: ${dartString(v.kicker)},`,
      `title: ${dartString(v.title)},`,
      v.subtitle && `subtitle: ${dartString(v.subtitle)},`,
      button && `button: ${dartString(button)},`,
      button && `onButtonPressed: () {},`,
      labels.some(Boolean) && `labels: const (${labels.map(dartString).join(", ")}),`,
      style.length > 0 && `titleStyle: const TextStyle(${style.join(", ")}),`,
      ...colors.filter(([, , on]) => on).map(([k, c]) => `${k}: const ${dartColor(c)},`),
      ...changed.filter((k) => !["titleFont", "titleWeight", "titleSpacing"].includes(k)).map(inDart),
    ].filter(Boolean);

    return {
      tsx: `import { HatoomGallery } from "tomm-ui";\n\n<HatoomGallery\n  className="h-screen w-full"\n${tsx.map((l) => `  ${l}`).join("\n")}\n/>\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\nHatoomGallery(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
