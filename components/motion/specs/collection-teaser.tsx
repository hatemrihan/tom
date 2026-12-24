import { CollectionTeaser, collectionTeaserTimeline } from "@/components/library/collection-teaser/collection-teaser";
import type { Format, Media, MotionSpec } from "../types";

/** The component's own defaults, so the code only says what differs. */
const own = {
  name: "TOM",
  left: "FW26",
  right: "Collection",
  bottomLeft: "",
  bottomRight: "",
  color: "#ffffff",
  onColor: "#000000",
  onPhoto: "#ffffff",
  nameWeight: 900,
  labelSize: 2,
  photoSize: 49,
  grayscale: 1,
  delay: 180,
  rise: 1400,
  open: 1200,
  hold: 0,
  fill: 1600,
  rest: 800,
};
type Own = typeof own;
type V = Own & { photo: Media | null; person: Media | null; inFront: boolean };
const keys = Object.keys(own) as (keyof Own)[];

const PHOTO: Media = { kind: "image", url: "/art/teaser/tesla.webp", name: "tesla.webp" };
const PERSON: Media = { kind: "image", url: "/art/teaser/tesla-cutout.webp", name: "tesla-cutout.webp" };

/** The cutout has to be of the same photo, so ours goes when the visitor brings their own. */
const personOf = (v: V) => (v.inFront && v.photo && v.person && (v.person.url === PERSON.url) === (v.photo.url === PHOTO.url) ? v.person : null);

const q = (s: unknown) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`)}'`;
const dartColor = (hex: string) => `const Color(0xFF${hex.slice(1).toUpperCase()})`;
/** A visitor's own file lives only in their browser, so the code points to where they would put it. */
const address = (m: Media) => (m.url.startsWith("blob:") ? `/${m.name}` : m.url);
const LENGTHS = ["delay", "rise", "open", "hold", "fill", "rest"];
const COLORS = ["color", "onColor", "onPhoto"];

const show = (media: Media, start: number) =>
  media.kind === "image" ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={media.url} alt="" className="h-full w-full object-cover object-[50%_15%]" />
  ) : (
    <video src={media.url} data-motion-start={start} muted playsInline loop preload="auto" className="h-full w-full object-cover object-[50%_15%]" />
  );

export const collectionTeaser: MotionSpec<V> = {
  defaults: { ...own, name: "TESLA", left: "1890", right: "Portrait", bottomLeft: "Smiljan | New York", bottomRight: "Born 1856", photo: PHOTO, person: PERSON, inFront: true },
  format: "4:5",

  layers: [
    { id: "person", name: "Person", kind: "media", toggle: "inFront" },
    { id: "name", name: "Name", kind: "text" },
    { id: "labels", name: "Labels", kind: "text" },
    { id: "photo", name: "Photo", kind: "media" },
    { id: "background", name: "Background", kind: "shape" },
  ],

  fields: [
    { key: "photo", label: "Your photo or film", layer: "photo", group: "design", type: "media" },
    { key: "photoSize", label: "Size while small", layer: "photo", group: "design", type: "number", min: 15, max: 80, step: 1, unit: "%" },
    { key: "grayscale", label: "Black and white", layer: "photo", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "open", label: "Opens in", layer: "photo", group: "animate", type: "number", min: 200, max: 4000, step: 50, unit: "ms" },
    { key: "hold", label: "Stays small for", layer: "photo", group: "animate", type: "number", min: 0, max: 4000, step: 50, unit: "ms" },
    { key: "fill", label: "Fills the frame in", layer: "photo", group: "animate", type: "number", min: 200, max: 4000, step: 50, unit: "ms" },
    { key: "rest", label: "Stays at the end", layer: "photo", group: "animate", type: "number", min: 0, max: 8000, step: 50, unit: "ms" },

    { key: "person", label: "Same photo, background removed (PNG)", layer: "person", group: "design", type: "media" },
    { key: "inFront", label: "In front of the name", layer: "person", group: "design", type: "toggle" },

    { key: "name", label: "Name", layer: "name", group: "design", type: "text" },
    { key: "nameWeight", label: "Weight", layer: "name", group: "design", type: "number", min: 100, max: 900, step: 100 },
    { key: "onColor", label: "Colour of the text", layer: "name", group: "design", type: "color" },
    { key: "delay", label: "Waits first", layer: "name", group: "animate", type: "number", min: 0, max: 2000, step: 20, unit: "ms" },
    { key: "rise", label: "Rises in", layer: "name", group: "animate", type: "number", min: 200, max: 4000, step: 50, unit: "ms" },

    { key: "left", label: "Left", layer: "labels", group: "design", type: "text" },
    { key: "right", label: "Right", layer: "labels", group: "design", type: "text" },
    { key: "bottomLeft", label: "Bottom left", layer: "labels", group: "design", type: "text" },
    { key: "bottomRight", label: "Bottom right", layer: "labels", group: "design", type: "text" },
    { key: "labelSize", label: "Size", layer: "labels", group: "design", type: "number", min: 1, max: 6, step: 0.1, unit: "%" },
    { key: "onPhoto", label: "Bottom labels on the photo", layer: "labels", group: "design", type: "color" },

    { key: "color", label: "Colour", layer: "background", group: "design", type: "color" },
  ],

  duration: (v) => collectionTeaserTimeline(v).total,

  tracks: (v) => {
    const { nameAt, openAt, fillAt, restAt, total } = collectionTeaserTimeline(v);
    const risen = Math.min(total, nameAt + v.rise);
    const opened = openAt + v.open;
    return [
      {
        layer: "name",
        name: "Name",
        segments: [
          ...(v.delay > 0 ? [{ label: "Waits", start: 0, end: nameAt, field: "delay" }] : []),
          { label: "Rises", start: nameAt, end: risen, field: "rise" },
          ...(total > risen ? [{ label: "Stays", start: risen, end: total }] : []),
        ],
      },
      {
        layer: "photo",
        name: "Photo",
        segments: [
          { label: "Opens", start: openAt, end: opened, field: "open" },
          ...(v.hold > 0 ? [{ label: "Small", start: opened, end: fillAt, field: "hold" }] : []),
          { label: "Fills the frame", start: fillAt, end: restAt, field: "fill" },
          ...(v.rest > 0 ? [{ label: "Stays", start: restAt, end: total, field: "rest" }] : []),
        ],
      },
      {
        layer: "labels",
        name: "Labels",
        segments: [
          { label: "Together", start: 0, end: openAt },
          { label: "Pushed apart", start: openAt, end: opened },
          { label: "At the sides", start: opened, end: total },
        ],
      },
    ];
  },

  render: (v, time) => {
    const { openAt } = collectionTeaserTimeline(v);
    const person = personOf(v);
    return (
      <CollectionTeaser
        {...(Object.fromEntries(keys.map((k) => [k, v[k]])) as Own)}
        className="h-full w-full"
        time={time}
        image={v.photo ? show(v.photo, openAt) : <div className="h-full w-full bg-neutral-300" />}
        cutout={person && show(person, openAt)}
      />
    );
  },

  code: (v, format: Format) => {
    const [fw, fh] = format.id.split(":");
    const changed = keys.filter((k) => v[k] !== own[k]);
    const person = personOf(v);
    const film = (m: Media) => `{<video src=${q(address(m))} autoPlay muted loop playsInline className="h-full w-full object-cover" />}`;
    const source = (m: Media) => (m.kind === "video" ? film(m) : q(address(m)));
    const tsx = [
      `className="aspect-[${fw}/${fh}] w-full"`,
      `image=${v.photo ? source(v.photo) : q("/your-photo.jpg")}`,
      person && `cutout=${source(person)}`,
      ...changed.map((k) => `${k}={${q(v[k])}}`),
    ].filter(Boolean);

    const inDart = (k: keyof Own) => {
      const value = v[k];
      if (LENGTHS.includes(k)) return `const Duration(milliseconds: ${value})`;
      if (COLORS.includes(k)) return dartColor(String(value));
      if (k === "nameWeight") return `FontWeight.w${value}`;
      return typeof value === "string" ? dartString(value) : value;
    };
    const widget = (m: Media | null) =>
      m?.kind === "video" ? "const YourVideo()" : `Image.asset(${dartString(`assets/${(m ? address(m) : "/your-photo.jpg").split("/").pop()}`)}, fit: BoxFit.cover)`;
    const dart = [`image: ${widget(v.photo)},`, person && `cutout: ${widget(person)},`, ...changed.map((k) => `${k}: ${inDart(k)},`)].filter(Boolean);

    return {
      tsx: `import { CollectionTeaser } from "tomm-ui";\n\n<CollectionTeaser\n${tsx.map((l) => `  ${l}`).join("\n")}\n/>\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\nCollectionTeaser(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
