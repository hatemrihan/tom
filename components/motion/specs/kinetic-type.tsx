import { KineticType, kineticAudio, kineticScenes, kineticTimeline, type KineticScene } from "@/components/library/kinetic-type/kinetic-type";
import { STEPS } from "@/components/library/kinetic-type/scenes";
import type { Field, Format, Layer, Media, MotionSpec, Value } from "../types";

/** The component's own defaults, so the code only says what differs. */
const own = {
  bpm: 128,
  ink: "#141214",
  paper: "#f5f3f5",
  bright: "#ffffff",
  folder: "#5cc8fa",
  select: "#0a63ea",
  volume: 0.8,
  beat: 0.55,
};
type Own = typeof own;
const keys = Object.keys(own) as (keyof Own)[];

type V = Own & { font: string; serif: string; hand: string; sound: boolean; photos: Media[]; focusX: number; focusY: number; focusZoom: number } & Record<string, Value>;

const FONTS: Record<string, string> = { Geist: "var(--font-geist-sans)", Helvetica: '"Helvetica Neue", Helvetica, Arial, sans-serif', "Geist Mono": "var(--font-geist-mono)" };
const SERIFS: Record<string, string> = { Times: '"Times New Roman", Times, "Noto Serif", serif', Georgia: "Georgia, serif", Didot: 'Didot, "Bodoni 72", "Times New Roman", serif' };
const HANDS: Record<string, string> = { Handwriting: '"Bradley Hand", "Segoe Print", "Farah", "Comic Neue", cursive', Brush: '"Brush Script MT", "Segoe Script", "Farah", cursive', Marker: '"Marker Felt", "Segoe Print", "Farah", fantasy' };
const names = (list: Record<string, string>): [string, string][] => Object.keys(list).map((name) => [name, name]);
const OBJECTS: [string, string][] = [["can", "Can"], ["rook", "Rook"], ["pawn", "Pawn"], ["lemon", "Lemon"], ["key", "Key"], ["lens", "Magnifier"]];

/** What each kind of scene is called, and what can be changed in it. "lines" is one text with line breaks. */
type Part = [key: string, label: string, type: "text" | "lines" | "list" | "object"];
const PARTS: Record<KineticScene["scene"], [name: string, ...Part[]]> = {
  object: ["Object", ["before", "Before it", "text"], ["object", "Object", "object"], ["after", "After it", "text"]],
  desktop: ["Desktop", ["word", "Selected word", "text"]],
  typing: ["Typing", ["text", "Typed", "text"]],
  stack: ["Pile", ["top", "Upper word", "text"], ["bottom", "Lower word", "text"]],
  balls: ["Balls", ["text", "Letters", "lines"], ["word", "Word around them", "text"]],
  rings: ["Rings", ["text", "Text", "text"], ["label", "On the key", "lines"]],
  assemble: ["Odd letters", ["word", "Word", "text"], ["badge", "Badge", "text"], ["stamp", "Stamp", "text"]],
  build: ["Braces", ["start", "Start", "text"], ["object", "Object", "object"], ["word", "Whole word", "text"]],
  smear: ["Tear", ["word", "Word", "text"], ["emoji", "Emoji", "text"]],
  symbols: ["Signs", ["symbols", "Signs", "list"], ["object", "Object", "object"]],
  script: ["Three words", ["words", "Words", "list"], ["label", "On the key", "text"]],
  orbit: ["Bubble", ["text", "Message", "text"]],
  blocks: ["Tiles", ["letters", "Letters", "text"]],
  keys: ["Keys", ["letters", "On the keys", "text"], ["word", "Then", "text"]],
  huge: ["Huge", ["word", "Word", "text"]],
  tags: ["Name tags", ["before", "First word", "text"], ["word", "Word", "text"], ["tags", "Tags", "list"]],
  title: ["Title", ["title", "Title", "text"], ["line", "Line below", "text"]],
  lines: ["Lines", ["lines", "Lines", "list"]],
  credit: ["Photo key", ["lines", "Lines", "list"]],
};

const at = (i: number, key: string) => `s${i}_${key}`;
const read = (scene: KineticScene, key: string) => (scene as unknown as Record<string, string | string[] | undefined>)[key];

const values: Record<string, Value> = {};
const fields: Field[] = [];
const layers: Layer[] = [];
kineticScenes.forEach((scene, i) => {
  const [name, ...parts] = PARTS[scene.scene];
  const layer = `s${i}`;
  layers.push({ id: layer, name: `${i + 1} ${name}`, kind: scene.scene === "credit" || scene.scene === "desktop" ? "media" : "text", toggle: at(i, "on") });
  values[at(i, "on")] = true;
  values[at(i, "place")] = i + 1;
  values[at(i, "steps")] = scene.steps ?? STEPS[scene.scene];
  for (const [key, label, type] of parts) {
    const value = read(scene, key) ?? "";
    values[at(i, key)] = type === "lines" ? String(value).split("\n") : value;
    const base = { key: at(i, key), label, layer, group: "design" as const };
    fields.push(type === "object" ? { ...base, type: "select", options: OBJECTS } : type === "text" ? { ...base, type: "text" } : { ...base, type: "list", hint: "One line each" });
  }
  fields.push(
    { key: at(i, "steps"), label: "Length, 4 is a beat", layer, group: "animate", type: "number", min: 1, max: 32, step: 0.5 },
    { key: at(i, "place"), label: "Place in the film", layer, group: "animate", type: "number", min: 1, max: kineticScenes.length, step: 1 },
  );
});

interface Placed {
  index: number;
  scene: KineticScene;
}
const films = new WeakMap<object, { placed: Placed[]; scenes: KineticScene[]; photos: string[] }>();
/** The scenes as they are set, in their order. The same list comes back until a value changes. */
function film(v: V) {
  let made = films.get(v);
  if (!made) {
    const placed = kineticScenes
      .map((scene, index) => ({ scene, index, place: v[at(index, "place")] as number }))
      .filter(({ index }) => v[at(index, "on")])
      // One that was moved goes in front of the scene whose place it takes when it moves up, and behind it when it moves down.
      .sort((a, b) => a.place - b.place || Math.sign(a.place - a.index - 1) - Math.sign(b.place - b.index - 1) || a.index - b.index)
      .map(({ scene, index }) => {
        const [, ...parts] = PARTS[scene.scene];
        const set: Record<string, unknown> = { scene: scene.scene };
        for (const [key, , type] of parts) {
          const value = v[at(index, key)];
          set[key] = type === "lines" ? (value as string[]).join("\n") : value;
        }
        const steps = v[at(index, "steps")] as number;
        if (steps !== STEPS[scene.scene]) set.steps = steps;
        return { index, scene: set as unknown as KineticScene };
      });
    made = { placed, scenes: placed.map((p) => p.scene), photos: v.photos.map((p) => p.url) };
    films.set(v, made);
  }
  return made;
}

const q = (s: unknown) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`).replace(/\n/g, "\\n")}'`;
const address = (m: Media) => (m.url.startsWith("blob:") ? `/${m.name}` : m.url);

export const kineticType: MotionSpec<V> = {
  defaults: {
    ...values,
    ...own,
    font: "Geist",
    serif: "Times",
    hand: "Handwriting",
    sound: true,
    photos: [{ kind: "image", url: "/art/hatoom/hatem.webp", name: "hatem.webp" }],
    focusX: 0.49,
    focusY: 0.17,
    focusZoom: 2.4,
  } as V,
  format: "4:3",

  layers: [
    { id: "look", name: "Look", kind: "shape" },
    { id: "photos", name: "Photos", kind: "media" },
    { id: "sound", name: "Sound", kind: "shape", toggle: "sound" },
    ...layers,
  ],

  fields: [
    { key: "font", label: "Typeface", layer: "look", group: "design", type: "select", options: names(FONTS) },
    { key: "serif", label: "Mixed with", layer: "look", group: "design", type: "select", options: names(SERIFS) },
    { key: "hand", label: "And with", layer: "look", group: "design", type: "select", options: names(HANDS) },
    { key: "ink", label: "Words", layer: "look", group: "design", type: "color" },
    { key: "paper", label: "Background", layer: "look", group: "design", type: "color" },
    { key: "bright", label: "Brighter background", layer: "look", group: "design", type: "color" },
    { key: "folder", label: "Folders", layer: "look", group: "design", type: "color" },
    { key: "select", label: "Selected word", layer: "look", group: "design", type: "color" },
    { key: "bpm", label: "Tempo", layer: "look", group: "animate", type: "number", min: 60, max: 200, step: 1, unit: "bpm" },

    { key: "photos", label: "Pictures", layer: "photos", group: "design", type: "images" },
    { key: "focusX", label: "Face, across", layer: "photos", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "focusY", label: "Face, down", layer: "photos", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "focusZoom", label: "How near", layer: "photos", group: "design", type: "number", min: 1, max: 6, step: 0.1, unit: "×" },

    { key: "volume", label: "Volume", layer: "sound", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "beat", label: "Drums and bass", layer: "sound", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    ...fields,
  ],

  duration: (v) => Math.max(100, kineticTimeline(film(v).scenes, v.bpm).duration),

  tracks: (v) => {
    const { placed, scenes } = film(v);
    return kineticTimeline(scenes, v.bpm).scenes.map(({ scene, start, ms }, i) => {
      const { index } = placed[i];
      const name = PARTS[scene.scene][0];
      return { layer: `s${index}`, name: `${index + 1} ${name}`, segments: [{ label: name, start, end: start + ms, field: at(index, "steps"), per: 60000 / v.bpm / 4 }] };
    });
  },

  render: (v, time, pixels) => {
    const { scenes, photos } = film(v);
    return (
      <KineticType
        {...(Object.fromEntries(keys.map((k) => [k, v[k]])) as Own)}
        scenes={scenes}
        photos={photos}
        focus={[v.focusX, v.focusY, v.focusZoom]}
        font={FONTS[v.font]}
        serif={SERIFS[v.serif]}
        hand={HANDS[v.hand]}
        assets="/art/kinetic"
        pixelRatio={pixels}
        className="h-full w-full"
        time={time}
      />
    );
  },

  sound: (v) => (v.sound ? kineticAudio(film(v).scenes, { bpm: v.bpm, beat: v.beat, volume: v.volume }) : null),

  code: (v, format: Format) => {
    const [fw, fh] = format.id.split(":");
    const { scenes } = film(v);
    const changed = keys.filter((k) => v[k] !== own[k]);
    // Only what is filled in is written down.
    const parts = (scene: KineticScene) => Object.entries(scene).filter(([key, value]) => key !== "scene" && value !== "" && !(Array.isArray(value) && !value.length));
    const same = JSON.stringify(scenes.map((s) => [s.scene, parts(s).sort()])) === JSON.stringify(kineticScenes.map((s) => [s.scene, parts(s).sort()]));
    const list = scenes.map((s) => `  { ${[`scene: ${q(s.scene)}`, ...parts(s).map(([key, value]) => `${key}: ${Array.isArray(value) ? `[${value.map(q).join(", ")}]` : q(value)}`)].join(", ")} },`);
    const photos = v.photos.map(address);
    const focus = `[${v.focusX}, ${v.focusY}, ${v.focusZoom}]`;
    const tsx = [
      `className="aspect-[${fw}/${fh}] w-full"`,
      same ? null : "scenes={scenes}",
      photos.length ? "photos={photos}" : null,
      photos.length ? "focus={focus}" : null,
      v.font === "Helvetica" ? `font='${FONTS.Helvetica}'` : v.font === "Geist Mono" ? 'font="var(--font-mono)"' : null,
      v.serif === "Times" ? null : `serif='${SERIFS[v.serif]}'`,
      v.hand === "Handwriting" ? null : `hand='${HANDS[v.hand]}'`,
      v.sound ? null : "sound={false}",
      ...changed.map((k) => `${k}={${q(v[k])}}`),
    ].filter(Boolean);
    const above = [
      same ? null : `const scenes: KineticScene[] = [\n${list.join("\n")}\n];`,
      photos.length ? `const photos = ${q(photos)};\nconst focus: [number, number, number] = ${focus};` : null,
    ].filter(Boolean);

    const dartValue = (key: string, value: unknown): string =>
      Array.isArray(value) ? `[${value.map((one) => dartString(String(one))).join(", ")}]` : key === "object" ? `KineticObject.${value}` : typeof value === "number" ? String(value) : dartString(String(value));
    const dartScenes = scenes.map((s) => `    KineticScene.${s.scene}(${parts(s).map(([key, value]) => `${key}: ${dartValue(key, value)}`).join(", ")}),`);
    const dart = [
      same ? null : `scenes: const [\n${dartScenes.join("\n")}\n  ],`,
      photos.length ? `photos: const [${photos.map((p) => `AssetImage(${dartString(`assets/${p.split("/").pop()}`)})`).join(", ")}],` : null,
      photos.length ? `focus: const (${v.focusX}, ${v.focusY}, ${v.focusZoom}),` : null,
      v.font === "Geist" ? null : `font: ${dartString(v.font === "Helvetica" ? "Helvetica Neue" : v.font)}, // add the font to pubspec.yaml`,
      v.serif === "Times" ? null : `serif: ${dartString(v.serif)},`,
      v.hand === "Handwriting" ? null : `hand: ${dartString(v.hand === "Brush" ? "Brush Script MT" : "Marker Felt")},`,
      ...changed.map((k) => `${k}: ${typeof v[k] === "string" ? `const Color(0xFF${(v[k] as string).slice(1).toUpperCase()})` : v[k]},`),
      v.sound ? "onSound: (wav) {}, // the film's sound as a WAV file, to play with the audio package you use" : null,
    ].filter(Boolean);
    return {
      tsx: `import { KineticType${same ? "" : ", type KineticScene"} } from "tomm-ui";\n\n${above.length ? `${above.join("\n\n")}\n\n` : ""}<KineticType\n${tsx.map((l) => `  ${l}`).join("\n")}\n/>\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\nKineticType(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
