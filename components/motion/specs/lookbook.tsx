import { Lookbook, lookbookTimeline, type LookbookItem } from "@/components/library/lookbook/lookbook";
import { condensed } from "@/lib/condensed";
import type { Format, Media, MotionSpec } from "../types";

/** The component's own defaults, so the code only says what differs. */
const own = {
  color: "#f6f6f6",
  onColor: "#1b1b1b",
  textSize: 1,
  nameSize: 1,
  pictureSize: 1,
  margin: 1,
  radius: 0,
  pick: 1,
  views: 3,
  enter: 1500,
  look: 900,
  open: 1400,
  hold: 900,
  move: 1000,
  close: 1300,
  leave: 900,
  rest: 200,
};
type Own = typeof own;
type V = Own & {
  pictures: Media[];
  names: string[];
  name: string;
  narrow: boolean;
  title: string;
  text: string;
  links: string[];
  actions: string[];
  facts: string[];
  footer: string[];
  nameLabel: string;
  noteLabel: string;
  closeLabel: string;
};
const keys = Object.keys(own) as (keyof Own)[];
const LENGTHS = ["enter", "look", "open", "hold", "move", "close", "leave", "rest"];
const COLORS = ["color", "onColor"];

const PICTURES = ["pleats", "white-hood", "two-looks", "on-stone", "black-hood", "cairo-coat", "rue-de-saintonge"];

const q = (s: unknown) => JSON.stringify(s);
const d = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`)}'`;
const dartColor = (hex: string) => `const Color(0xFF${hex.slice(1).toUpperCase()})`;
/** A visitor's own file lives only in their browser, so the code points to where they would put it. */
const address = (m: Media) => (m.url.startsWith("blob:") ? `/${m.name}` : m.url);
/** "Left | right", as it is typed in a list. */
const halves = (s: string): [string, string] => {
  const [a = "", ...b] = s.split("|");
  return [a.trim(), b.join("|").trim()];
};
const filled = (list: string[]) => list.map((s) => s.trim()).filter(Boolean);
const factsOf = (v: V) => filled(v.facts).map(halves);
const itemsOf = (v: V) =>
  v.pictures.map((p, i) => {
    const [name, note] = halves(v.names[i] ?? "");
    return { media: p, name, note };
  });
/** The editor counts from 1, code from 0. */
const settings = (v: V) => ({ ...(Object.fromEntries(keys.map((k) => [k, v[k]])) as Own), pick: v.pick - 1 });

export const lookbook: MotionSpec<V> = {
  defaults: {
    ...own,
    pick: 2,
    pictures: PICTURES.map((name) => ({ kind: "image", url: `/art/lookbook/${name}.webp`, name: `${name}.webp` })),
    names: ["Pleats and boots | Lookbook", "White hood | Campaign", "Two looks | Collection", "On stone | Campaign", "Black hood | Lookbook", "Cairo coat | Ready to wear", "Rue de Saintonge | Campaign"],
    name: "JAYASH",
    narrow: true,
    title: "Collection ( Fashion ) / W26 Paris",
    text: "Jayash makes each piece to order, in limited, numbered editions. A quiet page that lets the photographs lead.",
    links: ["Shop", "Collections", "Journal", "About"],
    actions: ["Search", "Contact", "Bag 0"],
    facts: ["Curated by | Jayash Atelier"],
    footer: ["Jayash Atelier", "Made to order", "2026"],
    nameLabel: "Piece",
    noteLabel: "Type",
    closeLabel: "Index",
  },
  format: "16:9",

  layers: [
    { id: "pictures", name: "Pictures", kind: "media" },
    { id: "brand", name: "Big word", kind: "text" },
    { id: "words", name: "Small words", kind: "text" },
    { id: "background", name: "Background", kind: "shape" },
  ],

  fields: [
    { key: "pictures", label: "Pictures, in order", layer: "pictures", group: "design", type: "images", films: true },
    { key: "names", label: "Their names", layer: "pictures", group: "design", type: "list", hint: "Name | note, one line for each picture" },
    { key: "pictureSize", label: "Size when open", layer: "pictures", group: "design", type: "number", min: 0.5, max: 1.5, step: 0.01 },
    { key: "radius", label: "Corners", layer: "pictures", group: "design", type: "number", min: 0, max: 60, step: 1, unit: "px" },
    { key: "pick", label: "Opens number", layer: "pictures", group: "animate", type: "number", min: 1, max: 12, step: 1 },
    { key: "views", label: "Goes through", layer: "pictures", group: "animate", type: "number", min: 1, max: 12, step: 1 },
    { key: "enter", label: "Arrive in", layer: "pictures", group: "animate", type: "number", min: 300, max: 5000, step: 20, unit: "ms" },
    { key: "look", label: "The row stands still", layer: "pictures", group: "animate", type: "number", min: 0, max: 5000, step: 20, unit: "ms" },
    { key: "open", label: "Open in", layer: "pictures", group: "animate", type: "number", min: 300, max: 5000, step: 20, unit: "ms" },
    { key: "hold", label: "Each stands still", layer: "pictures", group: "animate", type: "number", min: 0, max: 5000, step: 20, unit: "ms" },
    { key: "move", label: "To the next in", layer: "pictures", group: "animate", type: "number", min: 200, max: 4000, step: 20, unit: "ms" },
    { key: "close", label: "Close in", layer: "pictures", group: "animate", type: "number", min: 300, max: 5000, step: 20, unit: "ms" },
    { key: "leave", label: "Go in", layer: "pictures", group: "animate", type: "number", min: 200, max: 4000, step: 20, unit: "ms" },
    { key: "rest", label: "Empty at the end", layer: "pictures", group: "animate", type: "number", min: 0, max: 3000, step: 20, unit: "ms" },

    { key: "name", label: "Word", layer: "brand", group: "design", type: "text" },
    { key: "nameSize", label: "Size", layer: "brand", group: "design", type: "number", min: 0.3, max: 4, step: 0.05 },
    { key: "narrow", label: "Tall, narrow letters", layer: "brand", group: "design", type: "toggle" },

    { key: "title", label: "Title", layer: "words", group: "design", type: "text" },
    { key: "text", label: "Text", layer: "words", group: "design", type: "text" },
    { key: "links", label: "Top left", layer: "words", group: "design", type: "list" },
    { key: "actions", label: "Top right", layer: "words", group: "design", type: "list" },
    { key: "facts", label: "Facts, when open", layer: "words", group: "design", type: "list", hint: "Label | value" },
    { key: "footer", label: "Bottom line", layer: "words", group: "design", type: "list" },
    { key: "nameLabel", label: "Label of the name", layer: "words", group: "design", type: "text" },
    { key: "noteLabel", label: "Label of the note", layer: "words", group: "design", type: "text" },
    { key: "closeLabel", label: "Label to close", layer: "words", group: "design", type: "text" },
    { key: "textSize", label: "Size", layer: "words", group: "design", type: "number", min: 0.5, max: 3, step: 0.05 },
    { key: "onColor", label: "Colour", layer: "words", group: "design", type: "color" },

    { key: "color", label: "Colour", layer: "background", group: "design", type: "color" },
    { key: "margin", label: "Space around", layer: "background", group: "design", type: "number", min: 0, max: 4, step: 0.05 },
  ],

  duration: (v) => lookbookTimeline(settings(v), v.pictures.length).total,

  tracks: (v) => {
    const { shown, first, openAt, openedAt, closeAt, rowAt, leaveAt, goneAt, total } = lookbookTimeline(settings(v), v.pictures.length);
    return [
      {
        layer: "pictures",
        name: "Pictures",
        segments: [
          { label: "Arrive", start: 0, end: v.enter, field: "enter" },
          { label: "Row", start: v.enter, end: openAt, field: "look" },
          { label: "Open", start: openAt, end: openedAt, field: "open" },
          ...Array.from({ length: shown }, (_, i) => {
            const at = openedAt + i * (v.hold + v.move);
            return [
              ...(i ? [{ label: "Next", start: at - v.move, end: at, field: "move" }] : []),
              { label: String(first + i + 1).padStart(2, "0"), start: at, end: at + v.hold, field: "hold" },
            ];
          }).flat(),
          { label: "Close", start: closeAt, end: rowAt, field: "close" },
          { label: "Row", start: rowAt, end: leaveAt },
          { label: "Go", start: leaveAt, end: goneAt, field: "leave" },
          ...(v.rest > 0 ? [{ label: "Empty", start: goneAt, end: total, field: "rest" }] : []),
        ],
      },
      { layer: "brand", name: "Big word", segments: [{ label: v.name, start: openAt + v.open * 0.46, end: closeAt + v.close * 0.54 }] },
      {
        layer: "words",
        name: "Small words",
        segments: [
          { label: "With the row", start: 0, end: openAt },
          { label: "With the picture", start: openAt, end: rowAt },
          { label: "With the row", start: rowAt, end: goneAt },
        ],
      },
    ];
  },

  render: (v, time) => (
    <Lookbook
      {...settings(v)}
      className="h-full w-full"
      items={itemsOf(v).map(
        ({ media, name, note }): LookbookItem => ({
          name,
          note,
          picture: media.kind === "video" ? <video src={media.url} muted playsInline preload="auto" className="block size-full object-cover" /> : media.url,
        }),
      )}
      name={v.name}
      nameFont={v.narrow ? condensed.style.fontFamily : undefined}
      title={v.title}
      text={v.text}
      links={filled(v.links)}
      actions={filled(v.actions)}
      facts={factsOf(v)}
      footer={filled(v.footer)}
      labels={{ name: v.nameLabel, note: v.noteLabel, close: v.closeLabel }}
      time={time}
    />
  ),

  code: (v, format: Format) => {
    const [fw, fh] = format.id.split(":");
    const all = settings(v);
    const changed = keys.filter((k) => all[k] !== own[k]);
    const items = itemsOf(v);
    const words = (list: string[]) => `[${filled(list).map(q).join(", ")}]`;
    const labels = [v.nameLabel !== "Piece" && ["name", v.nameLabel], v.noteLabel !== "Type" && ["note", v.noteLabel], v.closeLabel !== "Index" && ["close", v.closeLabel]].filter((l) => l !== false) as [string, string][];
    const tsx = [
      `className="aspect-[${fw}/${fh}] w-full"`,
      `items={[\n${items
        .map(({ media, name, note }) => {
          const src = address(media);
          const picture = media.kind === "video" ? `<video src=${q(src)} autoPlay muted loop playsInline className="size-full object-cover" />` : q(src);
          return `    { picture: ${picture}, name: ${q(name)}${note ? `, note: ${q(note)}` : ""} },\n`;
        })
        .join("")}  ]}`,
      ...(v.name ? [`name={${q(v.name)}}`] : []),
      ...(v.name && v.narrow ? [`nameFont="Bebas Neue, Impact, sans-serif" // free on Google Fonts`] : []),
      ...(v.title ? [`title={${q(v.title)}}`] : []),
      ...(v.text ? [`text={${q(v.text)}}`] : []),
      `links={${words(v.links)}}`,
      `actions={${words(v.actions)}}`,
      `facts={${q(factsOf(v))}}`,
      `footer={${words(v.footer)}}`,
      ...(labels.length ? [`labels={{ ${labels.map(([k, s]) => `${k}: ${q(s)}`).join(", ")} }}`] : []),
      ...changed.map((k) => `${k}={${q(all[k])}}`),
      "play",
    ];
    const inDart = (k: keyof Own) => {
      const value = all[k];
      if (LENGTHS.includes(k)) return `const Duration(milliseconds: ${value})`;
      if (COLORS.includes(k)) return dartColor(String(value));
      return value;
    };
    const dartWords = (list: string[]) => `const [${filled(list).map(d).join(", ")}]`;
    const dart = [
      `items: [\n${items
        .map(({ media, name, note }) => {
          const file = address(media).split("/").pop() ?? "";
          const picture = media.kind === "video" ? `YourVideo(${d(`assets/${file}`)})` : `Image.asset(${d(`assets/${file}`)}, fit: BoxFit.cover)`;
          return `    LookbookItem(picture: ${picture}, name: ${d(name)}${note ? `, note: ${d(note)}` : ""}),\n`;
        })
        .join("")}  ],`,
      ...(v.name ? [`name: ${d(v.name)},`] : []),
      ...(v.name && v.narrow ? [`nameFont: 'BebasNeue', // free on Google Fonts, add it to pubspec.yaml`] : []),
      ...(v.title ? [`title: ${d(v.title)},`] : []),
      ...(v.text ? [`text: ${d(v.text)},`] : []),
      `links: ${dartWords(v.links)},`,
      `actions: ${dartWords(v.actions)},`,
      `facts: const [${factsOf(v)
        .map(([a, b]) => `(${d(a)}, ${d(b)})`)
        .join(", ")}],`,
      `footer: ${dartWords(v.footer)},`,
      ...labels.map(([k, s]) => `${k}Label: ${d(s)},`),
      ...changed.map((k) => `${k}: ${inDart(k)},`),
      "play: true,",
    ];
    return {
      tsx: `import { Lookbook } from "tomm-ui";\n\n<Lookbook\n${tsx.map((l) => `  ${l}`).join("\n")}\n/>\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\nLookbook(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
