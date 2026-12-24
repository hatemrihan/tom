import { AnimatedQuote, animatedQuoteTimeline } from "@/components/library/animated-quote/animated-quote";
import type { Format, Media, MotionSpec } from "../types";

/** The component's own defaults, so the code only says what differs. */
const own = {
  name: "",
  role: "",
  color: "#e92600",
  onColor: "#f4f4f4",
  tint: true,
  light: 1,
  pictureSize: 100,
  pictureX: 0,
  pictureY: 0,
  stepBack: false,
  drift: 4,
  glass: "#000000",
  glassOpacity: 0.22,
  blur: 4.5,
  radius: 7,
  margin: 5.4,
  padding: 7.4,
  quoteSize: 10.2,
  quoteWeight: 700,
  tracking: -0.045,
  authorSize: 3,
  delay: 500,
  rise: 780,
  stagger: 80,
  land: 800,
  grow: 800,
  rest: 2400,
};
type Own = typeof own;
type V = Own & { quote: string[]; picture: Media | null; avatar: Media | null; logo: Media | null };
const keys = Object.keys(own) as (keyof Own)[];

const q = (s: unknown) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`).replace(/\n/g, "\\n")}'`;
const dartColor = (hex: string) => `const Color(0xFF${hex.slice(1).toUpperCase()})`;
/** A visitor's own file lives only in their browser, so the code points to where they would put it. */
const address = (m: Media) => (m.url.startsWith("blob:") ? `/${m.name}` : m.url);
const LENGTHS = ["delay", "rise", "stagger", "land", "grow", "rest"];
const COLORS = ["color", "onColor", "glass"];

const show = (media: Media | null, className: string) =>
  media?.kind === "video" ? <video src={media.url} data-motion-start={0} muted playsInline loop preload="auto" className={className} /> : media?.url;

const timeline = (v: V) => animatedQuoteTimeline({ ...v, quote: v.quote.join("\n"), author: !!(v.name || v.role || v.avatar || v.logo) });

export const animatedQuote: MotionSpec<V> = {
  // Tesla, in the second of his articles for Electrical Experimenter.
  defaults: {
    ...own,
    quote: ['" My method', "is different. I do", "not rush into", 'actual work. "'],
    name: "Nikola Tesla,",
    role: "My Inventions, 1919.",
    picture: { kind: "image", url: "/art/teaser/tesla-cutout.webp", name: "tesla-cutout.webp" },
    avatar: { kind: "image", url: "/art/quote/tesla-face.webp", name: "tesla-face.webp" },
    logo: { kind: "image", url: "/art/quote/mark.svg", name: "mark.svg" },
    pictureSize: 68,
    pictureY: -5,
    stepBack: true,
    light: 0.8,
  },
  format: "4:5",

  layers: [
    { id: "quote", name: "Quote", kind: "text" },
    { id: "author", name: "Author", kind: "text" },
    { id: "glass", name: "Glass", kind: "shape" },
    { id: "picture", name: "Picture", kind: "media" },
    { id: "background", name: "Background", kind: "shape" },
  ],

  fields: [
    { key: "quote", label: "Quote", layer: "quote", group: "design", type: "list", hint: "One line each" },
    { key: "quoteSize", label: "Size", layer: "quote", group: "design", type: "number", min: 3, max: 20, step: 0.1, unit: "%" },
    { key: "quoteWeight", label: "Weight", layer: "quote", group: "design", type: "number", min: 100, max: 900, step: 100 },
    { key: "tracking", label: "Letter spacing", layer: "quote", group: "design", type: "number", min: -0.1, max: 0.2, step: 0.005, unit: "em" },
    { key: "onColor", label: "Colour", layer: "quote", group: "design", type: "color" },
    { key: "stagger", label: "Between words", layer: "quote", group: "animate", type: "number", min: 0, max: 500, step: 5, unit: "ms" },
    { key: "land", label: "Each settles in", layer: "quote", group: "animate", type: "number", min: 0, max: 3000, step: 20, unit: "ms" },

    { key: "name", label: "Name", layer: "author", group: "design", type: "text" },
    { key: "role", label: "Second line", layer: "author", group: "design", type: "text" },
    { key: "avatar", label: "Small picture", layer: "author", group: "design", type: "media" },
    { key: "logo", label: "Logo", layer: "author", group: "design", type: "media" },
    { key: "authorSize", label: "Size", layer: "author", group: "design", type: "number", min: 1.5, max: 6, step: 0.1, unit: "%" },
    { key: "grow", label: "Makes room in", layer: "author", group: "animate", type: "number", min: 200, max: 3000, step: 20, unit: "ms" },
    { key: "rest", label: "Stays at the end", layer: "author", group: "animate", type: "number", min: 0, max: 10000, step: 50, unit: "ms" },

    { key: "glass", label: "Colour", layer: "glass", group: "design", type: "color" },
    { key: "glassOpacity", label: "Strength", layer: "glass", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "blur", label: "Blur", layer: "glass", group: "design", type: "number", min: 0, max: 15, step: 0.1, unit: "%" },
    { key: "radius", label: "Corners", layer: "glass", group: "design", type: "number", min: 0, max: 20, step: 0.1, unit: "%" },
    { key: "margin", label: "Space outside", layer: "glass", group: "design", type: "number", min: 0, max: 15, step: 0.1, unit: "%" },
    { key: "padding", label: "Space inside", layer: "glass", group: "design", type: "number", min: 1, max: 15, step: 0.1, unit: "%" },
    { key: "delay", label: "Waits first", layer: "glass", group: "animate", type: "number", min: 0, max: 5000, step: 20, unit: "ms" },
    { key: "rise", label: "Rises in", layer: "glass", group: "animate", type: "number", min: 200, max: 3000, step: 20, unit: "ms" },

    { key: "picture", label: "Photo or film, best with no background (PNG)", layer: "picture", group: "design", type: "media" },
    { key: "pictureSize", label: "Size", layer: "picture", group: "design", type: "number", min: 20, max: 250, step: 1, unit: "%" },
    { key: "pictureX", label: "Sideways", layer: "picture", group: "design", type: "number", min: -100, max: 100, step: 0.5, unit: "%" },
    { key: "pictureY", label: "Up and down", layer: "picture", group: "design", type: "number", min: -100, max: 100, step: 0.5, unit: "%" },
    { key: "tint", label: "Print in the background colour", layer: "picture", group: "design", type: "toggle" },
    { key: "light", label: "Light", layer: "picture", group: "design", type: "number", min: 0, max: 2, step: 0.01 },
    { key: "stepBack", label: "Fills the frame, then steps back", layer: "picture", group: "animate", type: "toggle" },
    { key: "drift", label: "Comes closer", layer: "picture", group: "animate", type: "number", min: 0, max: 40, step: 0.5, unit: "%" },

    { key: "color", label: "Colour", layer: "background", group: "design", type: "color" },
  ],

  duration: (v) => timeline(v).total,

  tracks: (v) => {
    const { wordsAt, lastAt, growAt, authorAt, restAt, total } = timeline(v);
    const author = !!(v.name || v.role || v.avatar || v.logo);
    const said = Math.min(total, lastAt + v.land);
    return [
      {
        layer: "quote",
        name: "Quote",
        segments: [
          { label: "Word by word", start: wordsAt, end: said },
          ...(total > said ? [{ label: "Stays", start: said, end: total }] : []),
        ],
      },
      ...(author
        ? [
            {
              layer: "author",
              name: "Author",
              segments: [
                { label: "Arrives", start: authorAt, end: restAt },
                ...(v.rest > 0 ? [{ label: "Stays", start: restAt, end: total, field: "rest" }] : []),
              ],
            },
          ]
        : []),
      {
        layer: "glass",
        name: "Glass",
        segments: [
          ...(v.delay > 0 ? [{ label: "Waits", start: 0, end: v.delay, field: "delay" }] : []),
          { label: "Rises", start: v.delay, end: v.delay + v.rise, field: "rise" },
          ...(author ? [{ label: "Makes room", start: growAt, end: growAt + v.grow, field: "grow" }] : []),
        ],
      },
      {
        layer: "picture",
        name: "Picture",
        segments: v.stepBack
          ? [
              { label: "Fills the frame", start: 0, end: v.delay + v.rise * 0.25 },
              { label: "Steps back", start: v.delay + v.rise * 0.25, end: v.delay + v.rise * 1.85 },
              ...(total > v.delay + v.rise * 1.85 ? [{ label: "Stays", start: v.delay + v.rise * 1.85, end: total }] : []),
            ]
          : [{ label: "Comes closer", start: 0, end: total }],
      },
    ];
  },

  render: (v, time) => (
    <AnimatedQuote
      {...(Object.fromEntries(keys.map((k) => [k, v[k]])) as Own)}
      quote={v.quote.join("\n")}
      picture={show(v.picture, "h-full w-full object-cover object-top")}
      avatar={show(v.avatar, "h-full w-full object-cover")}
      logo={show(v.logo, "h-full w-auto")}
      className="h-full w-full"
      time={time}
    />
  ),

  code: (v, format: Format) => {
    const [fw, fh] = format.id.split(":");
    const changed = keys.filter((k) => v[k] !== own[k]);
    const source = (m: Media, className: string) => (m.kind === "video" ? `{<video src=${q(address(m))} autoPlay muted loop playsInline className="${className}" />}` : q(address(m)));
    const tsx = [
      `className="aspect-[${fw}/${fh}] w-full"`,
      `quote={${q(v.quote.join("\n"))}}`,
      v.picture && `picture=${source(v.picture, "h-full w-full object-cover object-top")}`,
      v.avatar && `avatar=${source(v.avatar, "h-full w-full object-cover")}`,
      v.logo && `logo=${source(v.logo, "h-full w-auto")}`,
      ...changed.map((k) => `${k}={${q(v[k])}}`),
    ].filter(Boolean);
    const inDart = (k: keyof Own) => {
      const value = v[k];
      if (LENGTHS.includes(k)) return `const Duration(milliseconds: ${value})`;
      if (COLORS.includes(k)) return dartColor(String(value));
      if (k === "quoteWeight") return `FontWeight.w${value}`;
      return typeof value === "string" ? dartString(value) : value;
    };
    const widget = (m: Media, fit: string) => (m.kind === "video" ? "const YourVideo()" : `Image.asset(${dartString(`assets/${address(m).split("/").pop()}`)}, ${fit})`);
    const dart = [
      `quote: ${dartString(v.quote.join("\n"))},`,
      v.picture && `picture: ${widget(v.picture, "fit: BoxFit.cover, alignment: Alignment.topCenter")},`,
      v.avatar && `avatar: ${widget(v.avatar, "fit: BoxFit.cover")},`,
      v.logo && `logo: ${widget(v.logo, "fit: BoxFit.contain")},`,
      ...changed.map((k) => `${k}: ${inDart(k)},`),
    ].filter(Boolean);
    return {
      tsx: `import { AnimatedQuote } from "tomm-ui";\n\n<AnimatedQuote\n${tsx.map((l) => `  ${l}`).join("\n")}\n/>\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\nAnimatedQuote(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
