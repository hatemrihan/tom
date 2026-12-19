import { SwirlGallery, swirlGalleryLoop } from "@/components/library/swirl-gallery/swirl-gallery";
import type { Media, MotionSpec } from "../types";

type V = {
  color: string;
  images: Media[];
  cardSize: number;
  radius: number;
  cards: number;
  turn: number;
  turns: number;
  blur: number;
  spin: number;
  lean: number;
  rounds: number;
  title: string;
  titleSize: number;
  onColor: string;
  subtitle: string;
  intro: number;
  showButton: boolean;
  button: string;
  left: string;
  middle: string;
  right: string;
  yearColor: string;
  labelColor: string;
  labelOpacity: number;
};

const PHOTOS = ["hood", "dress", "bouquet", "street", "navy-tee", "crowd", "horse", "white-shirt", "nuts", "paris", "lilies", "crew", "coat", "hand", "peonies", "swing", "floor"];

const defaults: V = {
  color: "#f5f5f4",
  images: PHOTOS.map((name) => ({ kind: "image", url: `/art/swirl/${name}.webp`, name: `${name}.webp` })),
  cardSize: 30,
  radius: 7,
  cards: 20,
  turn: 6000,
  turns: 2,
  blur: 8,
  spin: 1,
  lean: 6,
  rounds: 1,
  title: "A whole new universe",
  titleSize: 64,
  onColor: "#1c1917",
  subtitle: "Article — The Design Process",
  intro: 900,
  showButton: true,
  button: "Explore",
  left: "Blur Effect",
  middle: "Template — 01",
  right: "Year 26",
  yearColor: "#1c1917",
  labelColor: "#1c1917",
  labelOpacity: 0.6,
};

/** What the component does when a prop is left out, so the code only says what differs. */
const own = { color: "#f5f5f4", onColor: "#1c1917", titleSize: 56, cardSize: 30, radius: 7, cards: 20, turn: 6000, turns: 2, blur: 8, spin: 1, lean: 6, intro: 900, labelOpacity: 0.6 };

/** Whole rounds of the pictures, so the film always ends where it began. */
const duration = (v: V) => swirlGalleryLoop({ images: v.images.length, cards: v.cards, turn: v.turn, turns: v.turns }) * v.rounds;

const q = (s: string) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`)}'`;
const dartColor = (hex: string) => `Color(0xFF${hex.replace("#", "").toUpperCase().padEnd(6, "0").slice(0, 6)})`;
/** A visitor's own file lives only in their browser, so the code points to where they would put it. */
const address = (m: Media) => (m.url.startsWith("blob:") ? `/${m.name}` : m.url);

export const swirlGallery: MotionSpec<V> = {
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
    { key: "cardSize", label: "Size", layer: "cards", group: "design", type: "number", min: 10, max: 60, step: 1, unit: "%" },
    { key: "radius", label: "Corners", layer: "cards", group: "design", type: "number", min: 0, max: 50, step: 1, unit: "%" },
    { key: "turn", label: "One full turn", layer: "cards", group: "animate", type: "number", min: 2000, max: 20000, step: 100, unit: "ms" },
    { key: "turns", label: "Tightness of the spiral", layer: "cards", group: "animate", type: "number", min: 0.5, max: 4, step: 0.05 },
    { key: "cards", label: "Cards at once", layer: "cards", group: "animate", type: "number", min: 4, max: 24, step: 1 },
    { key: "blur", label: "Blur", layer: "cards", group: "animate", type: "number", min: 0, max: 20, step: 1, unit: "%" },
    { key: "spin", label: "Turns with the spiral", layer: "cards", group: "animate", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "lean", label: "Own lean", layer: "cards", group: "animate", type: "number", min: 0, max: 45, step: 1, unit: "°" },
    { key: "rounds", label: "Loop: rounds of the images", layer: "cards", group: "animate", type: "number", min: 1, max: 6, step: 1 },

    { key: "title", label: "Title", layer: "title", group: "design", type: "text" },
    { key: "titleSize", label: "Size", layer: "title", group: "design", type: "number", min: 24, max: 140, step: 1, unit: "px" },
    { key: "onColor", label: "Colour", layer: "title", group: "design", type: "color" },
    { key: "subtitle", label: "Subtitle", layer: "title", group: "design", type: "text" },
    { key: "intro", label: "Fade in", layer: "title", group: "animate", type: "number", min: 0, max: 3000, step: 50, unit: "ms" },

    { key: "button", label: "Text", layer: "button", group: "design", type: "text" },
    { key: "showButton", label: "Show the button", layer: "button", group: "design", type: "toggle" },

    { key: "left", label: "Left", layer: "labels", group: "design", type: "text" },
    { key: "middle", label: "Middle", layer: "labels", group: "design", type: "text" },
    { key: "right", label: "Right (year)", layer: "labels", group: "design", type: "text" },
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
        segments: [...(shown > 0 ? [{ label: "Fades in", start: 0, end: shown, field: "intro", per: 1.5 }] : []), ...(total > shown ? [{ label: "Stays", start: shown, end: total }] : [])],
      },
    ];
  },

  render: (v, time) => (
    <SwirlGallery
      className="h-full w-full"
      time={time}
      images={v.images.map((m) => m.url)}
      title={v.title}
      subtitle={v.subtitle}
      button={v.showButton ? v.button : ""}
      labels={[v.left, v.middle, v.right]}
      color={v.color}
      onColor={v.onColor}
      labelColor={v.labelColor}
      labelOpacity={v.labelOpacity}
      yearColor={v.yearColor}
      titleSize={v.titleSize}
      cardSize={v.cardSize}
      radius={v.radius}
      cards={v.cards}
      turn={v.turn}
      turns={v.turns}
      blur={v.blur}
      spin={v.spin}
      lean={v.lean}
      intro={v.intro}
    />
  ),

  code: (v) => {
    const numbers = (["labelOpacity", "titleSize", "cardSize", "radius", "cards", "turns", "blur", "spin", "lean"] as const).filter((k) => v[k] !== own[k]);
    const labels = [v.left, v.middle, v.right];
    const button = v.showButton && v.button;

    const tsx = [
      `images={[\n${v.images.map((m) => `    ${q(address(m))},`).join("\n")}\n  ]}`,
      `title={${q(v.title)}}`,
      v.subtitle && `subtitle={${q(v.subtitle)}}`,
      button && `button={${q(button)}}`,
      labels.some(Boolean) && `labels={[${labels.map(q).join(", ")}]}`,
      v.color !== own.color && `color=${q(v.color)}`,
      v.onColor !== own.onColor && `onColor=${q(v.onColor)}`,
      v.labelColor !== v.onColor && `labelColor=${q(v.labelColor)}`,
      v.yearColor !== v.onColor && `yearColor=${q(v.yearColor)}`,
      ...numbers.map((k) => `${k}={${v[k]}}`),
      v.turn !== own.turn && `turn={${v.turn}}`,
      v.intro !== own.intro && `intro={${v.intro}}`,
    ].filter(Boolean);

    const ms = (n: number) => `const Duration(milliseconds: ${Math.round(n)})`;
    const dart = [
      `images: const [\n${v.images.map((m) => `    AssetImage(${dartString(`assets/${address(m).split("/").pop()}`)}),`).join("\n")}\n  ],`,
      `title: ${dartString(v.title)},`,
      v.subtitle && `subtitle: ${dartString(v.subtitle)},`,
      button && `button: ${dartString(button)},`,
      button && `onButtonPressed: () {},`,
      labels.some(Boolean) && `labels: const (${labels.map(dartString).join(", ")}),`,
      v.color !== own.color && `color: const ${dartColor(v.color)},`,
      v.onColor !== own.onColor && `onColor: const ${dartColor(v.onColor)},`,
      v.labelColor !== v.onColor && `labelColor: const ${dartColor(v.labelColor)},`,
      v.yearColor !== v.onColor && `yearColor: const ${dartColor(v.yearColor)},`,
      ...numbers.map((k) => `${k}: ${v[k]},`),
      v.turn !== own.turn && `turn: ${ms(v.turn)},`,
      v.intro !== own.intro && `intro: ${ms(v.intro)},`,
    ].filter(Boolean);

    return {
      tsx: `import { SwirlGallery } from "tomm-ui";\n\n<SwirlGallery\n  className="h-screen w-full"\n${tsx.map((l) => `  ${l}`).join("\n")}\n/>\n`,
      dart: `import 'package:tomm/tomm.dart';\n\nSwirlGallery(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
