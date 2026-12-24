import { ProductStory, healnoteStory, healnoteStoryArabic, storyAudio, storyTimeline, type StoryRow, type StoryScene, type StoryScreen } from "@/components/library/product-story/product-story";
import { BEATS } from "@/components/library/product-story/scenes";
import type { Field, Format, Layer, Media, MotionSpec, Value } from "../types";

/** The component's own defaults, so the code only says what differs. */
const own = {
  name: "HealNote",
  accent: "#2f9e8a",
  ink: "#16202c",
  paper: "#fdfdfc",
  deep: "#12283d",
  bpm: 100,
  volume: 0.85,
  music: 0.7,
};
type Own = typeof own;
const keys = Object.keys(own) as (keyof Own)[];
const COLORS = ["#3bb79f", "#4fb3e8", "#7a8cf4", "#ee86b7", "#ff9f7f", "#f6cf7a"];
const LOGO: Media = { kind: "image", url: "/art/story/healnote.webp", name: "healnote.webp" };

type V = Own & { font: string; arabic: boolean; sound: boolean; logo: Media | null; photos: Media[] } & Record<string, Value>;

const FONTS: Record<string, string> = { Geist: "var(--font-geist-sans)", Helvetica: '"Helvetica Neue", Helvetica, Arial, sans-serif', Georgia: "Georgia, serif" };

/** What each kind of scene is called, and what can be written in it. */
type Part = [key: string, label: string];
const PARTS: Record<StoryScene["scene"], [name: string, ...Part[]]> = {
  logo: ["Logo"],
  title: ["Title", ["big", "Big word"], ["text", "Then"], ["accent", "In colour"]],
  words: ["Word by word", ["text", "Text"]],
  wall: ["Wall", ["word", "Word"]],
  ask: ["Question", ["before", "Before the screen"], ["after", "After it"]],
  act: ["Action", ["text", "What to do"], ["answer", "Answer"], ["detail", "Below it"]],
  mark: ["Selected line", ["text", "Text"]],
  remind: ["Reminders", ["text", "Text"]],
  end: ["End", ["line", "Line"], ["address", "Address"]],
};
const at = (i: number, key: string) => `s${i}_${key}`;
const read = (from: object, key: string) => (from as Record<string, unknown>)[key];

/* A row is written on one line: "Omar Khaled | First visit | Just arrived > Waiting room", or ending in "on" or "off" for a switch. */
const writeRow = (r: StoryRow) => [r.title, r.note ?? "", r.on === undefined ? [r.tag, r.then].filter(Boolean).join(" > ") : r.on ? "on" : "off"].join(" | ").replace(/( \| )+$/, "");
function readRow(text: string): StoryRow {
  const [title, note, end] = text.split("|").map((t) => t.trim());
  const row: StoryRow = { title };
  if (note) row.note = note;
  if (end === "on" || end === "off") row.on = end === "on";
  else if (end) {
    const [tag, then] = end.split(">").map((t) => t.trim());
    row.tag = tag;
    if (then) row.then = then;
  }
  return row;
}
const writeCount = ([label, value]: [string, string]) => `${label} | ${value}`;
const readCount = (text: string): [string, string] => [text.split("|")[0].trim(), (text.split("|")[1] ?? "").trim()];
type Alert = { title: string; note?: string; time?: string };
const writeAlert = (a: Alert) => [a.title, a.note ?? "", a.time ?? ""].join(" | ").replace(/( \| )+$/, "");
function readAlert(text: string): Alert {
  const [title, note, time] = text.split("|").map((t) => t.trim());
  return { title, ...(note ? { note } : {}), ...(time ? { time } : {}) };
}

/** Everything a film says, as the values of the panel. */
function valuesOf(film: StoryScene[]) {
  const values: Record<string, Value> = {};
  film.forEach((scene, i) => {
    for (const [key] of PARTS[scene.scene].slice(1) as Part[]) values[at(i, key)] = (read(scene, key) as string | undefined) ?? "";
    if (scene.scene === "remind") values[at(i, "alerts")] = scene.alerts.map(writeAlert);
  });
  SCREENS.forEach((n, i) => {
    const screen = (film[n] as { screen: StoryScreen }).screen;
    values[`p${i}_title`] = screen.title ?? "";
    values[`p${i}_note`] = screen.note ?? "";
    values[`p${i}_button`] = screen.button ?? "";
    values[`p${i}_menu`] = screen.menu ?? [];
    values[`p${i}_counts`] = (screen.counts ?? []).map(writeCount);
    values[`p${i}_rows`] = (screen.rows ?? []).map(writeRow);
  });
  return values;
}
/** The scenes whose screens are set in the panel. Others with the same screen follow them. */
const SCREENS = healnoteStory.flatMap((s, i) => (s.scene === "ask" ? [i] : []));
const screenOf = (i: number) => {
  const scene = healnoteStory[i];
  return "screen" in scene ? SCREENS.findIndex((n) => (healnoteStory[n] as { screen: StoryScreen }).screen === scene.screen) : -1;
};

const english = valuesOf(healnoteStory);
const arabic = valuesOf(healnoteStoryArabic);
/** In Arabic, whatever has not been changed by hand is read from the Arabic film. */
const said = (v: V, key: string) => (v.arabic && JSON.stringify(v[key]) === JSON.stringify(english[key]) ? arabic[key] : v[key]);

const values: Record<string, Value> = { ...english };
const fields: Field[] = [];
const layers: Layer[] = [];
SCREENS.forEach((n, i) => {
  const layer = `p${i}`;
  layers.push({ id: layer, name: `Screen ${i + 1}`, kind: "media" });
  values[`p${i}_kind`] = (healnoteStory[n] as { screen: StoryScreen }).screen.kind ?? "phone";
  values[`p${i}_image`] = null;
  const base = { layer, group: "design" as const };
  fields.push(
    { ...base, key: `p${i}_kind`, label: "Shape", type: "select", options: [["phone", "Phone"], ["window", "Window"]] },
    { ...base, key: `p${i}_image`, label: "Your screenshot", type: "media" },
    { ...base, key: `p${i}_title`, label: "Title", type: "text" },
    { ...base, key: `p${i}_note`, label: "Below it", type: "text" },
    { ...base, key: `p${i}_rows`, label: "Rows", type: "list", hint: "Name | note | label > new label. End with on or off for a switch" },
    { ...base, key: `p${i}_menu`, label: "Menu", type: "list", hint: "One line each. The first is open" },
    { ...base, key: `p${i}_button`, label: "Button, on a window", type: "text" },
    { ...base, key: `p${i}_counts`, label: "Figures, on a window", type: "list", hint: "Label | number" },
  );
});
healnoteStory.forEach((scene, i) => {
  const [name, ...parts] = PARTS[scene.scene];
  const layer = `s${i}`;
  layers.push({ id: layer, name: `${i + 1} ${name}`, kind: scene.scene === "logo" ? "shape" : "text", toggle: at(i, "on") });
  values[at(i, "on")] = true;
  values[at(i, "place")] = i + 1;
  values[at(i, "beats")] = scene.beats ?? BEATS[scene.scene];
  const base = { layer, group: "design" as const };
  for (const [key, label] of parts as Part[]) fields.push({ ...base, key: at(i, key), label, type: "text" });
  if (scene.scene === "remind") fields.push({ ...base, key: at(i, "alerts"), label: "Reminders", type: "list", hint: "Title | note | time. Up to four" });
  if (scene.scene === "act") {
    values[at(i, "gesture")] = scene.gesture ?? "circle";
    values[at(i, "pick")] = (scene.pick ?? 0) + 1;
    Object.assign(values, { [at(i, "left")]: 0.1, [at(i, "top")]: 0.35, [at(i, "across")]: 0.8, [at(i, "down")]: 0.2 });
    fields.push(
      { ...base, key: at(i, "gesture"), label: "Gesture", type: "select", options: [["circle", "Circle"], ["squiggle", "Squiggle"], ["tap", "Tap"]] },
      { ...base, key: at(i, "pick"), label: "Picked row", type: "number", min: 1, max: 5, step: 1 },
      ...([["left", "On a screenshot: left"], ["top", "Top"], ["across", "Width"], ["down", "Height"]] as Part[]).map(([key, label]): Field => ({ ...base, key: at(i, key), label, type: "number", min: 0, max: 1, step: 0.01 })),
    );
  }
  fields.push(
    { key: at(i, "beats"), label: "Length, in beats", layer, group: "animate", type: "number", min: 1, max: 24, step: 0.5 },
    { key: at(i, "place"), label: "Place in the film", layer, group: "animate", type: "number", min: 1, max: healnoteStory.length, step: 1 },
  );
});

interface Made {
  index: number[];
  scenes: StoryScene[];
  photos: string[];
  colors: string[];
}
const films = new WeakMap<object, Made>();
/** The film as it is set. The same one comes back until a value changes. */
function film(v: V): Made {
  let made = films.get(v);
  if (made) return made;
  const screens = SCREENS.map((_, i): StoryScreen => {
    const image = v[`p${i}_image`] as Media | null;
    const kind = v[`p${i}_kind`] as "phone" | "window";
    if (image) return { kind, image: image.url };
    const counts = (said(v, `p${i}_counts`) as string[]).filter(Boolean).map(readCount);
    const button = said(v, `p${i}_button`) as string;
    return {
      ...(kind === "window" ? { kind } : {}),
      title: said(v, `p${i}_title`) as string,
      note: said(v, `p${i}_note`) as string,
      menu: (said(v, `p${i}_menu`) as string[]).filter(Boolean),
      ...(kind === "window" && button ? { button } : {}),
      ...(kind === "window" && counts.length ? { counts } : {}),
      rows: (said(v, `p${i}_rows`) as string[]).filter((r) => r.trim()).map(readRow),
    };
  });
  const list = healnoteStory
    .map((scene, index) => ({ scene, index, place: v[at(index, "place")] as number }))
    .filter(({ index }) => v[at(index, "on")])
    // One that was moved goes in front of the scene whose place it takes when it moves up, and behind it when it moves down.
    .sort((a, b) => a.place - b.place || Math.sign(a.place - a.index - 1) - Math.sign(b.place - b.index - 1) || a.index - b.index);
  const scenes = list.map(({ scene, index }) => {
    const set: Record<string, unknown> = { scene: scene.scene };
    for (const [key] of PARTS[scene.scene].slice(1) as Part[]) {
      const value = said(v, at(index, key));
      if (value || key === "big" || key === "accent" || key === "before") set[key] = value;
    }
    if (scene.scene === "remind") set.alerts = (said(v, at(index, "alerts")) as string[]).filter((a) => a.trim()).map(readAlert);
    if ("screen" in scene) set.screen = screens[screenOf(index)];
    if (scene.scene === "act") {
      set.gesture = v[at(index, "gesture")];
      if ((set.screen as StoryScreen).image) set.spot = ["left", "top", "across", "down"].map((key) => v[at(index, key)]);
      else set.pick = (v[at(index, "pick")] as number) - 1;
    }
    const beats = v[at(index, "beats")] as number;
    if (beats !== BEATS[scene.scene]) set.beats = beats;
    return set as unknown as StoryScene;
  });
  made = { index: list.map((p) => p.index), scenes, photos: v.photos.map((p) => p.url), colors: COLORS.map((_, i) => v[`color${i + 1}`] as string) };
  films.set(v, made);
  return made;
}

/* ---------------------------------- code ---------------------------------- */

const q = (s: unknown) => JSON.stringify(s);
const dartString = (s: string) => `'${s.replace(/[\\'$]/g, (c) => `\\${c}`).replace(/\n/g, "\\n")}'`;
const address = (m: Media) => (m.url.startsWith("blob:") ? `/${m.name}` : m.url);
const asset = (url: string) => `AssetImage(${dartString(`assets/${url.split("/").pop()}`)})`;
/** An object as code, without the quotes that keys do not need. */
const js = (value: unknown): string =>
  Array.isArray(value) ? `[${value.map(js).join(", ")}]` : value && typeof value === "object" ? `{ ${Object.entries(value).map(([k, x]) => `${k}: ${js(x)}`).join(", ")} }` : q(value);
const dartRow = (r: StoryRow) => `StoryRow(${Object.entries(r).map(([k, x]) => `${k}: ${typeof x === "string" ? dartString(x) : x}`).join(", ")})`;

export const productStory: MotionSpec<V> = {
  defaults: {
    ...values,
    ...own,
    ...Object.fromEntries(COLORS.map((c, i) => [`color${i + 1}`, c])),
    font: "Geist",
    arabic: false,
    sound: true,
    logo: LOGO,
    photos: [],
  } as V,

  layers: [{ id: "look", name: "Brand", kind: "shape" }, { id: "photos", name: "Photos", kind: "media" }, { id: "sound", name: "Sound", kind: "shape", toggle: "sound" }, ...layers],

  fields: [
    { key: "arabic", label: "In Arabic", layer: "look", group: "design", type: "toggle" },
    { key: "logo", label: "Logo", layer: "look", group: "design", type: "media" },
    { key: "name", label: "Name", layer: "look", group: "design", type: "text" },
    { key: "font", label: "Typeface", layer: "look", group: "design", type: "select", options: Object.keys(FONTS).map((f) => [f, f]) },
    ...COLORS.map((_, i): Field => ({ key: `color${i + 1}`, label: `Ribbon ${i + 1}`, layer: "look", group: "design", type: "color" })),
    { key: "accent", label: "Switches and ticks", layer: "look", group: "design", type: "color" },
    { key: "ink", label: "Words", layer: "look", group: "design", type: "color" },
    { key: "paper", label: "Light background", layer: "look", group: "design", type: "color" },
    { key: "deep", label: "Dark background", layer: "look", group: "design", type: "color" },
    { key: "bpm", label: "Tempo", layer: "look", group: "animate", type: "number", min: 60, max: 160, step: 1, unit: "bpm" },
    { key: "photos", label: "Behind the questions", layer: "photos", group: "design", type: "images" },
    { key: "volume", label: "Volume", layer: "sound", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "music", label: "Warm tone", layer: "sound", group: "design", type: "number", min: 0, max: 1, step: 0.01 },
    ...fields,
  ],

  duration: (v) => Math.max(100, storyTimeline(film(v).scenes, v.bpm).duration),

  tracks: (v) => {
    const { index, scenes } = film(v);
    return storyTimeline(scenes, v.bpm).scenes.map(({ scene, start, ms }, i) => {
      const name = PARTS[scene.scene][0];
      return { layer: `s${index[i]}`, name: `${index[i] + 1} ${name}`, segments: [{ label: name, start, end: start + ms, field: at(index[i], "beats"), per: 60000 / v.bpm }] };
    });
  },

  render: (v, time, pixels) => {
    const { scenes, photos, colors } = film(v);
    return (
      <ProductStory
        {...(Object.fromEntries(keys.map((k) => [k, v[k]])) as Own)}
        scenes={scenes}
        photos={photos}
        colors={colors}
        logo={v.logo?.url ?? ""}
        font={FONTS[v.font]}
        pixelRatio={pixels}
        className="h-full w-full"
        time={time}
      />
    );
  },

  sound: (v) => (v.sound ? storyAudio(film(v).scenes, { bpm: v.bpm, music: v.music, volume: v.volume }) : null),

  code: (v, format: Format) => {
    const [fw, fh] = format.id.split(":");
    const { scenes, colors } = film(v);
    const changed = keys.filter((k) => v[k] !== own[k]);
    const plain = (list: StoryScene[]) => JSON.stringify(list, (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
    const ready = plain(scenes) === plain(healnoteStory) ? "healnoteStory" : plain(scenes) === plain(healnoteStoryArabic) ? "healnoteStoryArabic" : null;
    const first = ready === "healnoteStory";
    const recolored = plain(colors as never) !== plain(COLORS as never);
    const logo = v.logo?.url === LOGO.url ? null : v.logo ? address(v.logo) : "";
    const photos = v.photos.map(address);
    // Screens that are used twice are written once.
    const shown = Array.from(new Set(scenes.flatMap((s) => ("screen" in s ? [s.screen] : []))));
    const names = shown.map((_, i) => `screen${i + 1}`);
    const shot = (screen: StoryScreen) => (screen.image ? { ...screen, image: address(v[`p${SCREENS.findIndex((_, n) => (v[`p${n}_image`] as Media | null)?.url === screen.image)}_image`] as Media) } : screen) as StoryScreen;
    const list = scenes.map((s) => `  { ${Object.entries(s).map(([k, x]) => (k === "screen" ? `screen: ${names[shown.indexOf(x as StoryScreen)]}` : `${k}: ${js(x)}`)).join(", ")} },`);
    const above = [
      ready ? null : [...shown.map((s, i) => `const ${names[i]}: StoryScreen = ${js(shot(s))};`), `const scenes: StoryScene[] = [\n${list.join("\n")}\n];`].join("\n"),
      recolored ? `const colors = ${q(colors)};` : null,
      photos.length ? `const photos = ${q(photos)};` : null,
    ].filter(Boolean);
    const tsx = [
      `className="aspect-[${fw}/${fh}] w-full"`,
      first ? null : `scenes={${ready ?? "scenes"}}`,
      logo === null ? null : `logo=${q(logo)}`,
      photos.length ? "photos={photos}" : null,
      recolored ? "colors={colors}" : null,
      v.font === "Geist" ? null : `font='${FONTS[v.font]}'`,
      v.sound ? null : "sound={false}",
      ...changed.map((k) => `${k}=${typeof v[k] === "string" ? q(v[k]) : `{${v[k]}}`}`),
    ].filter(Boolean);
    const from = ["ProductStory", ...(ready && !first ? [ready] : []), ...(ready ? [] : ["type StoryScene", "type StoryScreen"])];

    const color = (c: string) => `Color(0xFF${c.slice(1).toUpperCase()})`;
    const dartScreen = (screen: StoryScreen) => {
      const s = shot(screen);
      return `StoryScreen${s.kind === "window" ? ".window" : ""}(${[
        s.image ? `image: ${asset(s.image)}` : null,
        ...(["title", "note", "button"] as const).map((k) => (s[k] ? `${k}: ${dartString(s[k])}` : null)),
        s.menu?.length ? `menu: [${s.menu.map(dartString).join(", ")}]` : null,
        s.counts?.length ? `counts: [${s.counts.map(([a, b]) => `(${dartString(a)}, ${dartString(b)})`).join(", ")}]` : null,
        s.rows?.length ? `rows: [${s.rows.map(dartRow).join(", ")}]` : null,
      ]
        .filter(Boolean)
        .join(", ")})`;
    };
    const dartValue = (key: string, x: unknown): string =>
      key === "screen"
        ? names[shown.indexOf(x as StoryScreen)]
        : key === "gesture"
          ? `StoryGesture.${x}`
          : key === "spot"
            ? `Rect.fromLTWH(${(x as number[]).join(", ")})`
            : key === "alerts"
              ? `[${(x as Alert[]).map((a) => `StoryAlert(${Object.entries(a).map(([k, t]) => `${k}: ${dartString(t)}`).join(", ")})`).join(", ")}]`
              : typeof x === "string"
                ? dartString(x)
                : String(x);
    const dartAbove = ready ? "" : `${shown.map((s, i) => `const ${names[i]} = ${dartScreen(s)};`).join("\n")}\nconst scenes = [\n${scenes.map((s) => `  StoryScene.${s.scene}(${Object.entries(s).filter(([k]) => k !== "scene").map(([k, x]) => `${k}: ${dartValue(k, x)}`).join(", ")}),`).join("\n")}\n];\n\n`;
    const dart = [
      first ? null : `scenes: ${ready ?? "scenes"},`,
      logo === null ? null : `logo: ${logo ? `const ${asset(logo)}` : "null"},`,
      photos.length ? `photos: const [${photos.map(asset).join(", ")}],` : null,
      recolored ? `colors: const [${colors.map(color).join(", ")}],` : null,
      v.font === "Geist" ? null : `font: ${dartString(v.font === "Helvetica" ? "Helvetica Neue" : v.font)}, // add the font to pubspec.yaml`,
      ...changed.map((k) => `${k}: ${typeof v[k] !== "string" ? v[k] : k === "name" ? dartString(v[k]) : `const ${color(v[k])}`},`),
      v.sound ? "onSound: (wav) {}, // the film's sound as a WAV file, to play with the audio package you use" : null,
    ].filter(Boolean);
    return {
      tsx: `import { ${from.join(", ")} } from "tomm-ui";\n\n${above.length ? `${above.join("\n\n")}\n\n` : ""}<ProductStory\n${tsx.map((l) => `  ${l}`).join("\n")}\n/>\n`,
      dart: `import 'package:flutter/material.dart';\nimport 'package:tomm/tomm.dart';\n\n${dartAbove}ProductStory(\n${dart.map((l) => `  ${l}`).join("\n")}\n)\n`,
    };
  },
};
