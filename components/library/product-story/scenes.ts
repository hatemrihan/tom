/**
 * The scenes of Product Story. Each is a function of the moment alone, drawn on
 * a stage 720 units high (or 720 wide, when the frame is tall).
 */

/** One line of a screen: a patient, a medicine, an order, a message. */
export interface StoryRow {
  title: string;
  note?: string;
  /** A small label at the end of the row, and what it changes to once the row is picked. */
  tag?: string;
  then?: string;
  /** A switch at the end of the row. Picking the row turns it on. */
  on?: boolean;
}

/** A screen of your product. Describe it in words, or give a screenshot. */
export interface StoryScreen {
  kind?: "phone" | "window";
  title?: string;
  note?: string;
  /** The sidebar of a window, the bar at the foot of a phone. The first is the open one. */
  menu?: string[];
  /** The main button of a window. */
  button?: string;
  /** Figures above the rows of a window. */
  counts?: [label: string, value: string][];
  rows?: StoryRow[];
  /** A screenshot, shown in place of all that. */
  image?: string;
}

interface Length {
  /** How long it lasts, in beats. Its usual length when left out. */
  beats?: number;
}

export type StoryScene = Length &
  (
    | { scene: "logo" }
    /** One big jumbled word that tidies itself into a title. The accent runs through the colours. */
    | { scene: "title"; big: string; text?: string; accent: string }
    /** A line that arrives word by word. */
    | { scene: "words"; text: string }
    /** One word, over and over, that turns into the next scene. */
    | { scene: "wall"; word: string }
    /** A question around a screen. */
    | { scene: "ask"; before: string; after?: string; screen: StoryScreen }
    /** What to do about it, shown on the screen, and what comes of it. */
    | {
        scene: "act";
        text: string;
        gesture?: "circle" | "squiggle" | "tap";
        screen: StoryScreen;
        /** Which row is picked, from 0. */
        pick?: number;
        /** What is picked on a screenshot: left, top, width and height, from 0 to 1. */
        spot?: [number, number, number, number];
        answer?: string;
        detail?: string;
      }
    /** A line that gets selected. */
    | { scene: "mark"; text: string }
    /** Reminders that come in one by one. */
    | { scene: "remind"; text?: string; alerts: { title: string; note?: string; time?: string }[] }
    /** A heart that becomes the logo, a last line and an address. */
    | { scene: "end"; line?: string; address?: string }
  );
export type StorySceneName = StoryScene["scene"];

/** Seconds in a beat, at the tempo the movements were made for. */
export const BEAT = 0.6;
/** How many beats each scene lasts when it does not say. */
export const BEATS: Record<StorySceneName, number> = { logo: 2, title: 6, words: 4, wall: 4, ask: 5, act: 9, mark: 4, remind: 8, end: 8 };

export interface StoryStage {
  width: number;
  height: number;
  ink: string;
  paper: string;
  /** The dark behind the questions. */
  deep: string;
  /** Buttons, switches and ticks. */
  accent: string;
  colors: string[];
  font: string;
  name: string;
  logo: CanvasImageSource | null;
  /** How wide the logo is for its height. */
  logoShape: number;
  photo: HTMLImageElement | null;
  picture: (url: string) => HTMLImageElement | null;
  before?: StorySceneName;
}

/* ---------------------------------- time ---------------------------------- */

const TAU = Math.PI * 2;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ramp = (q: number, from: number, to: number) => clamp((q - from) / (to - from));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const out = (x: number) => 1 - (1 - clamp(x)) ** 3;
const inOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
/** Goes a little past the end and settles. `x` is in seconds. */
const spring = (x: number) => (x <= 0 ? 0 : 1 - Math.exp(-7.5 * x) * Math.cos(11 * x));

/* --------------------------------- colours -------------------------------- */

type Rgb = [number, number, number];
const seen = new Map<string, Rgb>();
function rgb(hex: string): Rgb {
  let c = seen.get(hex);
  if (!c) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length < 6 ? h.replace(/./g, "$&$&") : h.slice(0, 6), 16) || 0;
    seen.set(hex, (c = [n >> 16, (n >> 8) & 255, n & 255]));
  }
  return c;
}
const css = ([r, g, b]: Rgb, a = 1) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
const blend = (a: Rgb, b: Rgb, k: number): Rgb => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
/** A place in the run of colours, which begins again where it ends. */
function run(colors: string[], at: number): Rgb {
  if (!colors.length) return [120, 120, 120];
  const p = (((at % 1) + 1) % 1) * colors.length;
  const i = Math.floor(p) % colors.length;
  return blend(rgb(colors[i]), rgb(colors[(i + 1) % colors.length]), p - Math.floor(p));
}

/* ---------------------------------- words --------------------------------- */

const JOINED = /[\u0600-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;
const RIGHT = /^[^A-Za-z\u00c0-\u024f\u0370-\u052f]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
export const rightToLeft = (text: string) => RIGHT.test(text);

/** What moves on its own: letters, or whole words where the letters are joined. */
export function pieces(text: string): string[] {
  if (JOINED.test(text)) return text.split(/(?<=\s)/).filter((p) => p.trim());
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) return Array.from(new Intl.Segmenter().segment(text), (s) => s.segment);
  return Array.from(text);
}

let widths = new Map<string, number>();
/** Call this when a font arrives. */
export const forgetWidths = () => void (widths = new Map());

interface Piece {
  text: string;
  /** Its middle, from the middle of the line. */
  x: number;
  wide: number;
}

interface Kit {
  c: CanvasRenderingContext2D;
  s: StoryStage;
  W: number;
  H: number;
  wide: boolean;
}

function widthOf({ c, s }: Kit, text: string, size: number, weight: number) {
  const key = `${weight}|${s.font}|${text}`;
  let w = widths.get(key);
  if (w === undefined) {
    c.font = `${weight} 100px ${s.font}`;
    widths.set(key, (w = c.measureText(text).width));
  }
  return (w * size) / 100;
}

const TIGHT = -0.025;
function lineOf(k: Kit, text: string, size: number, weight: number): { list: Piece[]; wide: number } {
  const parts = pieces(text);
  const joined = JOINED.test(text);
  const total = widthOf(k, text, size, weight) + (joined ? 0 : TIGHT * size * (parts.length - 1));
  let before = "";
  const list = parts.map((part, i): Piece => {
    // Measured as part of the line, so pairs such as "To" stay close.
    const from = widthOf(k, before, size, weight) + (joined ? 0 : TIGHT * size * i);
    const own = widthOf(k, joined ? part.trimEnd() : part, size, weight);
    before += part;
    const middle = from + own / 2;
    return { text: joined ? part.trimEnd() : part, x: rightToLeft(text) ? total / 2 - middle : middle - total / 2, wide: own };
  });
  return { list, wide: total };
}

/** The size at which a line still fits. */
const fitted = (k: Kit, text: string, size: number, weight: number, room: number) => Math.min(size, (size * room) / Math.max(1, lineOf(k, text, size, weight).wide));

interface Look {
  dx?: number;
  dy?: number;
  turn?: number;
  sx?: number;
  sy?: number;
  alpha?: number;
  color?: string;
}

function glyph({ c, s }: Kit, text: string, x: number, y: number, size: number, weight: number, look: Look) {
  const { dx = 0, dy = 0, turn = 0, sx = 1, sy = 1, alpha = 1, color = s.ink } = look;
  if (alpha <= 0.003 || Math.abs(sx) < 0.004 || Math.abs(sy) < 0.004) return;
  c.save();
  c.globalAlpha *= clamp(alpha);
  c.translate(x + dx, y + dy);
  if (turn) c.rotate(turn);
  c.scale((sx * size) / 100, (sy * size) / 100);
  c.font = `${weight} 100px ${s.font}`;
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.direction = rightToLeft(text) ? "rtl" : "ltr";
  c.fillStyle = color;
  c.fillText(text, 0, 35);
  c.restore();
}

function line(k: Kit, text: string, x: number, y: number, size: number, each: (i: number, piece: Piece, n: number) => Look, weight = 500) {
  const { list, wide } = lineOf(k, text, size, weight);
  list.forEach((p, i) => glyph(k, p.text, x + p.x, y, size, weight, each(i, p, list.length)));
  return wide;
}

/** Plain text of a screen. */
function put({ c, s }: Kit, text: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = "left", room = Infinity) {
  c.font = `${weight} ${size}px ${s.font}`;
  c.textAlign = align;
  c.textBaseline = "alphabetic";
  c.direction = rightToLeft(text) ? "rtl" : "ltr";
  c.fillStyle = color;
  let shown = text;
  if (room < Infinity) {
    while (shown.length > 1 && c.measureText(shown).width > room) shown = `${shown.replace(/…$/, "").slice(0, -1).trimEnd()}…`;
  }
  c.fillText(shown, x, y);
}

/** Breaks a text into lines that fit. */
function wrap(k: Kit, text: string, size: number, weight: number, room: number) {
  const broken = (within: number) => {
    const lines: string[] = [];
    for (const word of text.split(/\s+/)) {
      const longer = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
      if (lines.length && widthOf(k, longer, size, weight) <= within) lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    return lines;
  };
  // As narrow as it gets without another line, so no word is left alone at the end.
  let best = broken(room);
  for (let within = room * 0.95; within > room * 0.5; within -= room * 0.05) {
    const next = broken(within);
    if (next.length > best.length) break;
    best = next;
  }
  return best;
}

/* --------------------------------- drawing -------------------------------- */

function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + q, y);
  c.arcTo(x + w, y, x + w, y + h, q);
  c.arcTo(x + w, y + h, x, y + h, q);
  c.arcTo(x, y + h, x, y, q);
  c.arcTo(x, y, x + w, y, q);
  c.closePath();
}
function fillBox(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, color: string) {
  box(c, x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}
function dot(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.fillStyle = color;
  c.fill();
}
/** A soft shadow, laid under a card as a few faint outlines. It looks the same everywhere. */
function shade(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, far: number, strength: number) {
  for (let i = 0; i < 9; i++) {
    const g = ((i + 1) / 9) * far;
    fillBox(c, x - g, y - g + far * 0.45, w + g * 2, h + g * 2, r + g, `rgba(10,20,40,${(strength * (1 - i / 9)) / 5})`);
  }
}

/** A thick line of running colour, from `a` to `b` of a path. */
function ribbon(k: Kit, path: (at: number) => [number, number], a: number, b: number, wide: (at: number) => number, shift: number, stretch = 1) {
  if (b - a < 0.002) return;
  const { c, s } = k;
  const n = Math.max(8, Math.ceil((b - a) * 110));
  c.lineCap = "round";
  let [px, py] = path(a);
  for (let i = 1; i <= n; i++) {
    const at = mix(a, b, i / n);
    const [x, y] = path(at);
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(x, y);
    c.lineWidth = Math.max(0.01, wide(at));
    c.strokeStyle = css(run(s.colors, at * stretch + shift));
    c.stroke();
    px = x;
    py = y;
  }
}

/** The bright point that does things: white, in a ring of colour. */
function spark({ c, s }: Kit, x: number, y: number, r: number, q: number, alpha = 1) {
  if (alpha <= 0 || r <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  for (let i = 0; i < 5; i++) {
    const a = q * 2.4 + (i / 5) * TAU;
    const gx = x + Math.cos(a) * r * 0.9;
    const gy = y + Math.sin(a) * r * 0.9;
    const g = c.createRadialGradient(gx, gy, 0, gx, gy, r * 2);
    const color = run(s.colors, i / 5);
    g.addColorStop(0, css(color, 0.85));
    g.addColorStop(1, css(color, 0));
    c.fillStyle = g;
    c.fillRect(gx - r * 2, gy - r * 2, r * 4, r * 4);
  }
  dot(c, x, y, r, "#fff");
  c.restore();
}

function cover(c: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, zoom = 1, top = 0.5) {
  const f = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const iw = img.naturalWidth * f;
  const ih = img.naturalHeight * f;
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.drawImage(img, x + (w - iw) / 2, y + (h - ih) * top, iw, ih);
  c.restore();
}

/** Your photo, or a dark room with slow coloured light in it. */
function backdrop({ c, s, W, H }: Kit, q: number, veil = 0.32) {
  // Larger than the frame, so it can turn.
  const R = Math.hypot(W, H) * 0.62;
  if (s.photo) {
    cover(c, s.photo, 0, 0, W, H, 1.04 + q * 0.012, 0.15);
    c.fillStyle = css(rgb(s.deep), veil);
    c.fillRect(-R, -R, W + R * 2, H + R * 2);
    return;
  }
  c.fillStyle = css(rgb(s.deep));
  c.fillRect(-R, -R, W + R * 2, H + R * 2);
  const lights: [number, number, number, number][] = [
    [0.12, 0.2, 0.62, 0.02],
    [0.88, 0.1, 0.55, 0.3],
    [0.8, 0.95, 0.66, 0.45],
    [0.2, 0.98, 0.5, 0.17],
  ];
  lights.forEach(([x, y, r, color], i) => {
    const gx = W * (x + 0.05 * Math.sin(q * 0.7 + i * 2));
    const gy = H * (y + 0.06 * Math.cos(q * 0.6 + i * 1.7));
    const gr = r * Math.max(W, H);
    const g = c.createRadialGradient(gx, gy, 0, gx, gy, gr);
    const tint = run(s.colors, color);
    g.addColorStop(0, css(tint, 0.5));
    g.addColorStop(0.5, css(tint, 0.17));
    g.addColorStop(1, css(tint, 0));
    c.fillStyle = g;
    c.fillRect(-R, -R, W + R * 2, H + R * 2);
  });
}

/** The logo, or the first letter of the name on a tile. `h` is its height. */
function mark(k: Kit, x: number, y: number, h: number, alpha = 1) {
  const { c, s } = k;
  if (alpha <= 0 || h <= 0.2) return;
  c.save();
  c.globalAlpha *= alpha;
  if (s.logo) c.drawImage(s.logo, x - (h * s.logoShape) / 2, y - h / 2, h * s.logoShape, h);
  else {
    fillBox(c, x - h / 2, y - h / 2, h, h, h * 0.26, s.accent);
    glyph(k, pieces(s.name.trim())[0]?.toUpperCase() ?? "", x, y, h * 0.6, 700, { color: "#fff" });
  }
  c.restore();
}

/* --------------------------------- screens -------------------------------- */

const GREY = "#7b818c";
const LINE = "#e9ebee";
const PHONE: [number, number] = [390, 800];
const WINDOW: [number, number] = [780, 600];
const sizeOf = (screen: StoryScreen) => (screen.kind === "window" ? WINDOW : PHONE);

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function rowBox(screen: StoryScreen, i: number): Rect {
  if (screen.kind === "window") {
    const flip = rightToLeft(screen.title ?? "");
    return { x: flip ? 28 : 212, y: (screen.counts?.length ? 206 : 118) + i * 76, w: 540, h: 66 };
  }
  return { x: 24, y: 212 + i * 104, w: 342, h: 92 };
}

/** What the gesture goes around. */
function target(screen: StoryScreen, pick: number, spot?: [number, number, number, number]): Rect {
  const [w, h] = sizeOf(screen);
  if (spot || screen.image) {
    const [x, y, sw, sh] = spot ?? [0.1, 0.35, 0.8, 0.2];
    return { x: x * w, y: y * h, w: sw * w, h: sh * h };
  }
  return rowBox(screen, Math.min(pick, Math.max(0, (screen.rows?.length ?? 1) - 1)));
}

function toggle({ c, s }: Kit, x: number, y: number, on: number) {
  fillBox(c, x, y - 14, 50, 28, 14, css(blend(rgb("#d5d9df"), rgb(s.accent), on)));
  dot(c, x + 14 + on * 22, y, 11, "#fff");
}

/** A screen of the product, at its own size, from its top left corner. `done` is how far the picked row has changed. */
function drawScreen(k: Kit, screen: StoryScreen, pick: number, done: number) {
  const { c, s } = k;
  const [w, h] = sizeOf(screen);
  const phone = screen.kind !== "window";
  const r = phone ? 54 : 18;
  shade(c, 0, 0, w, h, r, phone ? 46 : 38, 0.2);
  if (phone) {
    // Only the rim, so nothing dark lies under a screen that fills the card.
    for (const [at, thick, color] of [[-5, 12, "#0c0f14"], [-7.75, 1.5, "#2a2f38"]] as const) {
      box(c, at, at, w - at * 2, h - at * 2, r - at);
      c.strokeStyle = color;
      c.lineWidth = thick;
      c.stroke();
    }
  }
  fillBox(c, 0, 0, w, h, r, "#fff");
  c.save();
  box(c, 0, 0, w, h, r);
  c.clip();
  const img = screen.image ? s.picture(screen.image) : null;
  if (img) cover(c, img, 0, 0, w, h, 1, 0);
  else {
    const flip = rightToLeft(screen.title ?? "");
    /** Text from the side the reading begins on. */
    const from = (text: string, x: number, y: number, size: number, weight: number, color: string, room?: number) => put(k, text, flip ? w - x : x, y, size, weight, color, flip ? "right" : "left", room);
    const to = (x: number, wide: number) => (flip ? w - x - wide : x);
    const rows = screen.rows ?? [];

    if (phone) {
      put(k, "9:41", 34, 38, 16, 600, s.ink);
      box(c, 330, 26, 26, 13, 4);
      c.strokeStyle = s.ink;
      c.lineWidth = 1.5;
      c.stroke();
      fillBox(c, 332.5, 28.5, 17, 8, 2, s.ink);
      mark(k, flip ? w - 42 : 42, 92, 32);
      from(screen.title ?? "", 24, 154, 27, 650, s.ink, 342);
      from(screen.note ?? "", 24, 182, 15.5, 400, GREY, 342);
    } else {
      // The sidebar.
      c.fillStyle = LINE;
      c.fillRect(to(184, 1), 0, 1, h);
      mark(k, flip ? w - 36 : 36, 40, 28);
      from(s.name, 60, 46, 16.5, 650, s.ink, 118);
      (screen.menu ?? []).slice(0, 9).forEach((item, i) => {
        const y = 100 + i * 42;
        if (!i) fillBox(c, to(14, 156), y - 17, 156, 34, 8, "#f0f2f4");
        fillBox(c, to(26, 11), y - 5.5, 11, 11, 3.5, i ? "#c3c8d0" : s.accent);
        from(item, 48, y + 5, 14.5, i ? 450 : 600, i ? "#565d69" : s.ink, 118);
      });
      from(screen.title ?? "", 212, 50, 25, 650, s.ink, 330);
      from(screen.note ?? "", 212, 74, 14, 400, GREY, 330);
      if (screen.button) {
        const wide = widthOf(k, screen.button, 14.5, 550) + 34;
        const x = flip ? 28 : w - 28 - wide;
        fillBox(c, x, 28, wide, 40, 10, s.ink);
        put(k, screen.button, x + wide / 2, 53, 14.5, 550, "#fff", "center");
      }
      c.fillStyle = LINE;
      c.fillRect(to(184, w - 184), 94, w - 184, 1);
      const counts = (screen.counts ?? []).slice(0, 4);
      counts.forEach(([label, value], i) => {
        const each = 540 / counts.length;
        const x = 212 + i * each;
        from(value, x, 146, 29, 650, css(run(s.colors, i / Math.max(1, counts.length))));
        from(label, x, 170, 13, 450, GREY, each - 12);
      });
    }

    rows.slice(0, 5).forEach((row, i) => {
      const b = rowBox(screen, i);
      const change = i === pick ? done : 0;
      if (phone) {
        fillBox(c, b.x, b.y, b.w, b.h, 20, "#f6f7f9");
        if (change > 0) fillBox(c, b.x, b.y, b.w, b.h, 20, css(rgb(s.accent), 0.13 * change));
      } else {
        if (change > 0) fillBox(c, b.x - 8, b.y, b.w + 16, b.h, 12, css(rgb(s.accent), 0.13 * change));
        c.fillStyle = LINE;
        c.fillRect(b.x, b.y + b.h + 4.5, b.w, 1);
      }
      const near = phone ? 18 : 0;
      const y = b.y + b.h / 2;
      const at = flip ? w - b.x - b.w : b.x;
      const tint = run(s.colors, i * 0.23 + 0.05);
      const mid = flip ? w - at - near - 22 : at + near + 22;
      dot(c, mid, y, 22, css(blend(tint, [255, 255, 255], 0.72)));
      const initials = row.title
        .replace(/^(Dr\.?|د\.)\s*/, "")
        .split(/\s+/)
        .filter((word) => !/^[\d\u0660-\u0669]/.test(word))
        .slice(0, JOINED.test(row.title) ? 1 : 2)
        .map((word) => pieces(JOINED.test(word) ? word[0] : word)[0] ?? "")
        .join("");
      glyph(k, initials, mid, y, 15, 650, { color: css(blend(tint, rgb(s.ink), 0.55)) });
      const tagged = change > 0.5 && row.then ? row.then : row.tag;
      const end = row.on !== undefined ? 60 : tagged ? widthOf(k, tagged, 13, 600) + 34 : 0;
      from(row.title, at + near + 58, row.note ? y - 3 : y + 6, 17, 600, s.ink, b.w - near * 2 - 58 - end);
      if (row.note) from(row.note, at + near + 58, y + 19, 14, 400, GREY, b.w - near * 2 - 58 - end);
      if (row.on !== undefined) toggle(k, to(at + b.w - near - 50, 50), y, Math.max(row.on ? 1 : 0, change));
      else if (tagged) {
        const wide = widthOf(k, tagged, 13, 600) + 24;
        const tone = change > 0.5 ? rgb(s.accent) : run(s.colors, i * 0.23 + 0.35);
        const pop = change > 0.5 ? 1 + 0.12 * Math.sin(Math.PI * ramp(change, 0.5, 1)) : 1;
        const x = to(at + b.w - near - wide, wide) + wide / 2;
        fillBox(c, x - (wide / 2) * pop, y - 14 * pop, wide * pop, 28 * pop, 14 * pop, css(tone, 0.16));
        put(k, tagged, x, y + 4.7, 13, 600, css(blend(tone, rgb(s.ink), 0.45)), "center");
      }
    });

    if (phone && screen.menu?.length) {
      c.fillStyle = "#fff";
      c.fillRect(0, h - 92, w, 92);
      c.fillStyle = LINE;
      c.fillRect(0, h - 92, w, 1);
      const menu = screen.menu.slice(0, 4);
      menu.forEach((item, i) => {
        const x = (flip ? menu.length - 1 - i + 0.5 : i + 0.5) * (w / menu.length);
        fillBox(c, x - 11, h - 76, 22, 22, 7, i ? "#cfd4db" : s.accent);
        put(k, item, x, h - 34, 12.5, i ? 450 : 650, i ? GREY : s.accent, "center", w / menu.length - 6);
      });
    }
  }
  if (phone) fillBox(c, w / 2 - 54, 12, 108, 31, 16, "#0c0f14");
  c.restore();
  if (!phone) {
    box(c, 0, 0, w, h, r);
    c.strokeStyle = "rgba(10,20,40,.1)";
    c.lineWidth = 1;
    c.stroke();
  }
}

/** Coloured light over a screen that is listening. */
function haze(k: Kit, w: number, h: number, r: number, q: number, amount: number) {
  if (amount <= 0) return;
  const { c, s } = k;
  c.save();
  box(c, 0, 0, w, h, r);
  c.clip();
  c.globalAlpha *= amount;
  c.fillStyle = css(run(s.colors, 0.42), 0.4);
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const x = w * (0.5 + 0.55 * Math.cos(q * 1.3 + (i * TAU) / 4));
    const y = h * (0.5 + 0.45 * Math.sin(q * 1.1 + (i * TAU) / 4));
    const g = c.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.55);
    const tint = run(s.colors, i / 4 + q * 0.05);
    g.addColorStop(0, css(tint, 0.62));
    g.addColorStop(1, css(tint, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  c.restore();
}

/** The way the point goes over what is picked. */
function gesturePath(kind: "circle" | "squiggle" | "tap", b: Rect): (at: number) => [number, number] {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  if (kind === "squiggle") return (at) => [b.x + b.w * mix(0.1, 0.92, at), cy + Math.sin(at * TAU * 4.5) * b.h * 0.3 * (0.75 + 0.25 * Math.sin(at * 7))];
  // By hand: it starts a little inside and overshoots.
  return (at) => {
    const a = -2.2 + at * TAU * 1.08;
    const r = 0.94 + at * 0.12;
    return [cx + Math.cos(a) * (b.w / 2 + 4) * r, cy + Math.sin(a) * (b.h / 2 + 15) * r];
  };
}

/* ---------------------------------- scenes --------------------------------- */

/** A colour of the run that turns into another as `to` goes to 1. */
const settle = (k: Kit, x: number, q: number, to: number, color: string) => css(blend(run(k.s.colors, x / 900 - q * 0.45), rgb(color), to));

type Draw<S extends StorySceneName> = (k: Kit, scene: Extract<StoryScene, { scene: S }>, q: number, end: number) => void;

const paper = ({ c, s, W, H }: Kit) => {
  c.fillStyle = s.paper;
  c.fillRect(-W, -H, W * 3, H * 3);
};

const logo: Draw<"logo"> = (k, _, q, end) => {
  paper(k);
  const { W, H } = k;
  const away = inOut(ramp(q, end - 0.3, end));
  // Two soft beats of a heart.
  const beat = 0.09 * (Math.exp(-(((q - 0.42) / 0.07) ** 2)) + 0.7 * Math.exp(-(((q - 0.62) / 0.08) ** 2)));
  mark(k, W / 2, H / 2, 120 * (spring(q + 0.12) + beat) * (1 - away));
  const a = q * 6.5 - 2;
  spark(k, W / 2 + Math.cos(a) * 112, H / 2 + Math.sin(a) * 96, 7 * ramp(q, 0.1, 0.3) * (1 - away), q);
};

const title: Draw<"title"> = (k, scene, q, end) => {
  paper(k);
  const { W, H, wide } = k;
  const whole = [scene.big, scene.text, scene.accent].filter(Boolean).join(" ");
  const size = fitted(k, whole, wide ? 68 : 60, 500, W * 0.88);
  const huge = fitted(k, scene.big, 330, 550, W * 0.74);
  const small = lineOf(k, whole, size, 500);
  const big = lineOf(k, scene.big, huge, 550);
  const n = big.list.length;
  const joined = JOINED.test(whole);
  const away = ramp(q, end - 0.22, end);
  // In joined writing the pieces are words and the spaces are not counted.
  const accentFrom = small.list.length - pieces(scene.accent).length;
  small.list.forEach((p, i) => {
    const here = W / 2 + p.x;
    if (i < n && (joined || p.text === big.list[i]?.text)) {
      // The big letters tumble in, then fly to their place in the line.
      const b = big.list[i];
      const go = inOut(ramp(q, 0.95 + i * 0.03, 1.45 + i * 0.03));
      const come = spring(q + 0.05 - i * 0.035);
      const lift = Math.sin(i * 2.4 + 0.6);
      const x = mix(W / 2 + b.x * 0.94, here, go);
      const y = mix(H / 2 + lift * huge * 0.14 + Math.sin(q * 3 + i) * 6, H / 2, go);
      glyph(k, p.text, x, y - Math.sin(go * Math.PI) * 40, mix(huge, size, go), 500 + Math.round((1 - go) * 50), { turn: (1 - go) * (Math.cos(i * 1.9) * 0.2 + (1 - come) * 0.9), sx: come, sy: come, alpha: 1 - away });
      return;
    }
    const late = 1.25 + (i - n) * 0.028;
    const come = spring(q - late);
    const color = i >= accentFrom ? settle(k, here, q, 0, k.s.ink) : k.s.ink;
    glyph(k, p.text, here, H / 2, size, 500, { dy: (1 - come) * 46, turn: (1 - come) * 0.5, sx: come, sy: come, alpha: ramp(q, late, late + 0.1) * (1 - away), color });
  });
  // The point goes round the finished line, then lands at its end.
  const around = ramp(q, 1.1, 2.9);
  if (around > 0) {
    const a = -2.6 + inOut(around) * TAU * 1.42;
    const land = inOut(ramp(q, 2.5, 3));
    const rx = small.wide / 2 + 36;
    const path = (at: number): [number, number] => [W / 2 + Math.cos(at) * rx, H / 2 + Math.sin(at) * size * 1.25];
    const [x, y] = path(a);
    if (land < 1) ribbon(k, (at) => path(mix(a - 1.5 * (1 - land), a, at)), 0, 1, (at) => 5 * at * (1 - land), q * 0.3);
    spark(k, x, y, 8 * ramp(q, 1.1, 1.3) * (1 - land), q);
  }
};

const words: Draw<"words"> = (k, scene, q, end) => {
  paper(k);
  const { W, H, wide } = k;
  const list = scene.text.trim().split(/\s+/);
  const flip = rightToLeft(scene.text);
  const size = fitted(k, scene.text, wide ? 68 : 58, 500, W * 0.88);
  const gap = widthOf(k, " ", size, 500) + size * 0.01;
  const wides = list.map((w) => lineOf(k, w, size, 500).wide);
  const each = Math.min(0.3, (end - 0.7) / list.length);
  // The line keeps itself in the middle as it grows.
  const grown = wides.map((_, i) => out(ramp(q, i * each - 0.04, i * each + 0.24)));
  const total = wides.reduce((sum, w, i) => sum + (w + (i ? gap : 0)) * grown[i], 0);
  let x = 0;
  list.forEach((word, i) => {
    x += (i ? gap : 0) * grown[i];
    const middle = x + (wides[i] * grown[i]) / 2;
    x += wides[i] * grown[i];
    const at = W / 2 + (flip ? total / 2 - middle : middle - total / 2);
    line(k, word, at, H / 2, size, (_, p) => ({
      dx: (1 - grown[i]) * (flip ? -60 : 60),
      alpha: grown[i] ** 2,
      color: settle(k, at + p.x, q, 1 - ramp(q, end - 0.75, end - 0.15) * ramp((flip ? W - at - p.x : at + p.x) / W, 0.15, 0.85), k.s.ink),
    }));
  });
};

const wall: Draw<"wall"> = (k, scene, q, end) => {
  paper(k);
  const { c, W, H } = k;
  const turn = -1.35 * inOut(ramp(q, end * 0.3, end)) ** 1.35;
  const size = Math.max(70, Math.min(150, H * 0.17));
  const ink = inOut(ramp(q, end * 0.32, end * 0.62));
  const text = scene.word;
  const { list, wide } = lineOf(k, text, size, 500);
  const step = wide + size * 0.42;
  const R = Math.hypot(W, H) * 0.62;
  c.save();
  c.translate(W / 2, H / 2);
  c.rotate(turn);
  const near = 1.12 - 0.12 * out(ramp(q, 0, 0.5)) + 0.35 * ramp(q, end * 0.6, end) ** 2;
  c.scale(near, near);
  const rows = Math.ceil(R / (size * 1.08));
  for (let row = -rows; row <= rows; row++) {
    const slide = (((q * 150 * (row % 2 ? 1 : -1) + row * step * 0.37) % step) + step) % step;
    for (let at = -Math.ceil(R / step) - 1; at <= Math.ceil(R / step); at++) {
      for (const p of list) {
        const x = at * step + slide + p.x;
        const wave = Math.sin(x / 260 + row * 0.35 + q * 1.6);
        const y = row * size * 1.12 + wave * size * 0.3;
        if (Math.abs(x) > R + size || Math.abs(y) > R + size) continue;
        glyph(k, p.text, x, y, size, 500, { turn: Math.cos(x / 260 + row * 0.35 + q * 1.6) * ((size * 0.3) / 260), color: settle(k, x + row * 130, q, ink, k.s.ink) });
      }
    }
  }
  c.restore();
};

/** The screen in the middle of a frame, `h` high. */
function placed(k: Kit, screen: StoryScreen, x: number, y: number, h: number, inside: (w: number, h: number) => void, turn = 0) {
  const [w, tall] = sizeOf(screen);
  k.c.save();
  k.c.translate(x, y);
  k.c.rotate(turn);
  k.c.scale(h / tall, h / tall);
  k.c.translate(-w / 2, -tall / 2);
  inside(w, tall);
  k.c.restore();
}

const ask: Draw<"ask"> = (k, scene, q, end) => {
  const { c, s, W, H, wide } = k;
  const spin = s.before === "wall" ? 1 - out(ramp(q, 0, 0.85)) : 0;
  c.save();
  c.translate(W / 2, H / 2);
  c.rotate(spin * 1.3);
  c.scale(1 + spin * 0.45, 1 + spin * 0.45);
  c.translate(-W / 2, -H / 2);
  backdrop(k, q);
  const [sw, sh] = sizeOf(scene.screen);
  const room = scene.screen.kind === "window" ? Math.min(W * (wide ? 0.54 : 0.86), H * 0.76 * (sw / sh)) * (sh / sw) : H * (wide ? 0.84 : 0.56);
  const rise = spring(q + 0.08);
  const x = W / 2;
  const away = ramp(q, end - 0.24, end) ** 2;
  const y = H / 2 + (1 - rise) * H * 0.5 + away * H + Math.sin(q * 1.5) * 5;
  const half = ((room * sw) / sh) * 0.5;

  // One turn around the screen: behind it above, in front of it below.
  const rx = Math.min(W * 0.46, half + W * 0.2);
  const ry = Math.min(H * 0.34, room * 0.42);
  const path = (at: number): [number, number] => {
    const a = -0.5 + at * TAU * 1.5;
    return [x + Math.cos(a) * rx * (1.35 - at * 0.35), H / 2 + Math.sin(a) * ry + Math.cos(a) * 60];
  };
  const head = inOut(ramp(q, 0.12, 1.5)) * 1.02;
  const tail = inOut(ramp(q, 0.55, 1.9)) * 1.03;
  const around = (front: boolean) => {
    const cuts = 48;
    for (let i = 0; i < cuts; i++) {
      const from = Math.max(tail, i / cuts);
      const to = Math.min(head, (i + 1) / cuts);
      if (to <= from) continue;
      if (Math.sin(-0.5 + ((i + 0.5) / cuts) * TAU * 1.5) > 0 === front) ribbon(k, path, from, to, (at) => mix(78, 12, at) * (0.8 + 0.3 * Math.sin(-0.5 + at * TAU * 1.5)), -q * 0.2, 0.9);
    }
  };
  around(false);
  placed(k, scene.screen, x, y, room, (w, h) => {
    drawScreen(k, scene.screen, -1, 0);
    haze(k, w, h, scene.screen.kind === "window" ? 18 : 54, q, 0.85 * inOut(ramp(q, end - 0.85, end - 0.35)));
  }, (1 - rise) * 0.2);
  around(true);

  const say = (text: string, side: -1 | 1, late: number) => {
    if (!text) return;
    const space = wide ? W / 2 - half - 50 : W * 0.86;
    const size = fitted(k, text, wide ? 66 : 62, 500, space);
    const cx = wide ? x + side * (half + (W / 2 - half) / 2) : W / 2;
    const cy = wide ? H / 2 : H / 2 + side * (room / 2 + (H - room) / 4);
    line(k, text, cx, cy, size, (i) => {
      const come = spring(q - late - i * 0.035);
      return { dy: (1 - come) * 90, turn: (1 - come) * (i % 2 ? 0.7 : -0.5), alpha: ramp(q, late + i * 0.035, late + i * 0.035 + 0.14) * (1 - away), color: "#fff" };
    });
  };
  const flip = wide && rightToLeft(scene.before);
  say(scene.before, flip ? 1 : -1, 0.85);
  say(scene.after ?? "", flip ? -1 : 1, 1.1);
  c.restore();
};

const act: Draw<"act"> = (k, scene, q, end) => {
  const { c, s, W, H, wide } = k;
  const cut = 0.36;
  const gesture = scene.gesture ?? "circle";
  const pick = scene.pick ?? 0;
  const text = scene.text;
  if (q < cut) backdrop(k, q);
  else paper(k);

  // The words sit in the middle, then make room for the screen.
  const open = inOut(ramp(q, 0.85, 1.35));
  const mirrored = wide && (gesture === "squiggle") !== rightToLeft(text);
  const card: Rect = wide ? { x: mirrored ? 34 : W * 0.5, y: 34, w: W * 0.5 - 34, h: H - 68 } : { x: 34, y: H * 0.37, w: W - 68, h: H * 0.63 - 34 };
  const tx = wide ? mix(W / 2, W * (mirrored ? 0.75 : 0.25), open) : W / 2;
  const ty = wide ? H / 2 : mix(H / 2, H * 0.185, open);
  const size = fitted(k, text, 76, 500, mix(W * 0.8, wide ? W * 0.4 : W * 0.8, open));

  const snake = (at: number): [number, number] => [W * (0.86 - 0.62 * Math.sin(at * 2.6) + 0.3 * at * at), H * (1.15 - 1.5 * at + 0.16 * Math.sin(at * 7))];
  ribbon(k, snake, out(ramp(q, 0.26, 0.75)) * 1.02, out(ramp(q, 0, 0.42)), () => H * 0.42, q * 0.4, 0.55);

  /* Where something is circled, the words go round too: they become a line that leaves them in a ring. */
  const ringFrom = gesture === "circle" ? 2 : 1e6;
  const melt = inOut(ramp(q, ringFrom, ringFrom + 0.28));
  const spread = Math.sin(Math.PI * ramp(q, 0.8, 1.45));
  if (melt < 1) {
    line(k, text, tx, ty, size, (i, p) => {
      const come = spring(q - 0.08 - i * 0.02);
      return {
        dx: p.x * spread * 0.3 + melt * (size * 1.2 - p.x),
        dy: (1 - come) * 50,
        sx: 1 - melt * 0.85,
        turn: (1 - come) * 0.5,
        alpha: ramp(q, 0.08 + i * 0.02, 0.18 + i * 0.02) * (1 - melt ** 4),
        color: q < cut ? "#fff" : settle(k, tx + p.x, q, 1 - Math.max(spread, melt), s.ink),
      };
    });
  }
  const rx = Math.min(wide ? W * 0.185 : W * 0.32, 235);
  const ry = Math.min(rx * 0.62, wide ? H * 0.3 : H * 0.12);
  const tilt = -0.32;
  const ring = (a: number): [number, number] => {
    const px = Math.cos(a) * rx;
    const py = Math.sin(a) * ry;
    return [tx + px * Math.cos(tilt) - py * Math.sin(tilt), ty + px * Math.sin(tilt) + py * Math.cos(tilt)];
  };
  const loop = ramp(q, ringFrom + 0.12, ringFrom + 1.05);
  if (loop > 0) {
    const flip = rightToLeft(text);
    // The near side, below, is the one that can be read.
    const way = flip ? 1 : -1;
    // As many times as fit, set apart evenly.
    const small = Math.min(size, rx * 0.29);
    const round = TAU * Math.sqrt((rx * rx + ry * ry) / 2);
    const { list, wide: long } = lineOf(k, text, small, 500);
    const times = Math.max(1, Math.floor(round / (long + small * 0.5)));
    const turned = (3.9 - q) * 0.3 * way;
    const start = Math.PI / 2 - (way * TAU * 0.5) / times;
    const head = inOut(ramp(loop, 0, 0.8));
    const tail = inOut(ramp(loop, 0.25, 1));
    if (tail < 1) ribbon(k, (at) => ring(start + way * at * TAU), tail, head, (at) => 44 * (0.55 + 0.45 * Math.sin(at * 5 + 1)), q * 0.3, 0.8);
    const inked = ramp(q, ringFrom + 0.95, ringFrom + 1.5);
    for (let t = 0; t < times; t++) {
      for (const p of list) {
        const along = (t + 0.5) / times + ((flip ? -p.x : p.x) / round);
        if (((along % 1) + 1) % 1 > tail) continue;
        const a = start + way * along * TAU + turned;
        const [x, y] = ring(a);
        // The letters stand on the ring, so they turn away at its sides and show their backs in front.
        c.save();
        c.translate(x, y);
        c.rotate(tilt);
        const dx = -Math.sin(a) * way;
        const dy = (Math.cos(a) * way * ry) / rx;
        c.transform(dx * (flip ? -1 : 1), dy * (flip ? -1 : 1), 0, 1, 0, 0);
        glyph(k, p.text, 0, 0, small, 500, { color: settle(k, x, q, inked, s.ink), alpha: 0.6 + 0.4 * Math.sin(a) });
        c.restore();
      }
    }
  }

  /* The screen. */
  if (open > 0) {
    c.save();
    c.translate(wide ? (1 - open) * W * (mirrored ? -0.55 : 0.55) : 0, wide ? 0 : (1 - open) * H * 0.7);
    shade(c, card.x, card.y, card.w, card.h, 34, 34, 0.13);
    box(c, card.x, card.y, card.w, card.h, 34);
    c.clip();
    const inner: Kit = { ...k, W: W + card.x * 2, H: H + card.y * 2 };
    c.save();
    // A hair inside the card, so it does not show around a screen that fills it.
    box(c, card.x + 1.5, card.y + 1.5, card.w - 3, card.h - 3, 32.5);
    c.clip();
    c.translate(wide ? 0 : -card.x, 0);
    backdrop({ ...inner, W: wide ? W * 1.4 : W, H }, q + 3, 0.12);
    c.restore();

    const [sw, sh] = sizeOf(scene.screen);
    const b = target(scene.screen, pick, scene.spot);
    const zoom = inOut(ramp(q, 2.95, 3.6));
    const far = scene.screen.kind === "window" ? (card.w * 1.16) / sw : Math.min((card.h * 0.93) / sh, (card.w * 0.8) / sw);
    const close = Math.min((card.w * 0.9) / b.w, (card.h * 0.4) / b.h, far * 2.6);
    const scale = Math.exp(mix(Math.log(far), Math.log(Math.max(far, close)), zoom));
    // What is in the middle of the card: the screen, then what was picked.
    const flipped = rightToLeft(scene.screen.title ?? "");
    const restX = scene.screen.kind === "window" ? sw * (flipped ? 0.45 : 0.55) : sw / 2;
    // Never past the edge of a screen that is wide enough to fill the card.
    const half = card.w / 2 / scale;
    const middle = b.x + b.w / 2;
    const fx = mix(restX, sw > half * 2 ? Math.min(sw - half, Math.max(half, middle)) : middle, zoom);
    const fy = mix(sh / 2, b.y + b.h / 2, zoom);
    const done = ramp(q, 3.75, 4.05);
    const centre = card.y + card.h * mix(0.5, scene.answer ? 0.33 : 0.5, zoom);
    c.translate(card.x + card.w / 2, centre);
    c.rotate((1 - zoom) * (0.13 - 0.05 * open));
    c.scale(scale, scale);
    c.translate(-fx, -fy);
    drawScreen(k, scene.screen, pick, done);
    const listening = inOut(ramp(q, 1.35, 1.7)) * (1 - inOut(ramp(q, 3.35, 3.8)));
    haze(k, sw, sh, scene.screen.kind === "window" ? 18 : 54, q, listening * 0.9);

    const path = gesturePath(gesture, b);
    const drawn = gesture === "tap" ? 0 : inOut(ramp(q, 1.7, 2.75));
    const fade = 1 - ramp(q, 3.05, 3.35);
    const unit = 1 / far;
    if (drawn > 0 && fade > 0) {
      c.save();
      c.globalAlpha *= fade;
      c.beginPath();
      for (let i = 0; i <= 90; i++) c.lineTo(...path((i / 90) * drawn));
      c.lineJoin = c.lineCap = "round";
      c.strokeStyle = "#fff";
      c.lineWidth = 6.5 * unit;
      c.stroke();
      c.restore();
    }
    const [hx, hy] = gesture === "tap" ? [b.x + b.w / 2, b.y + b.h / 2] : path(drawn);
    const press = gesture === "tap" ? 1 - 0.35 * Math.sin(Math.PI * ramp(q, 2.3, 2.6)) : 1;
    spark(k, hx, hy, 12 * unit * press * out(ramp(q, 1.45, 1.75)) * fade, q);
    if (gesture === "tap") {
      const wave = ramp(q, 2.4, 3.1);
      if (wave > 0 && wave < 1) {
        c.beginPath();
        c.arc(hx, hy, (12 + 70 * out(wave)) * unit, 0, TAU);
        c.strokeStyle = `rgba(255,255,255,${1 - wave})`;
        c.lineWidth = 4 * unit;
        c.stroke();
      }
    }
    // Corners close in on what was picked.
    const corners = spring(q - 3.2);
    if (q > 3.2) {
      const g = mix(46, 9, corners);
      const [x0, y0, x1, y1] = [b.x - g, b.y - g, b.x + b.w + g, b.y + b.h + g];
      const arm = Math.min(26, b.h * 0.34);
      const r = 14;
      c.beginPath();
      for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]]) {
        c.moveTo(x, y + dy * (arm + r));
        c.lineTo(x, y + dy * r);
        c.quadraticCurveTo(x, y, x + dx * r, y);
        c.lineTo(x + dx * (arm + r), y);
      }
      c.strokeStyle = css(rgb(s.accent), ramp(q, 3.2, 3.4));
      c.lineWidth = 4;
      c.lineCap = "round";
      c.stroke();
    }
    c.restore();

    if (scene.answer) {
      const up = spring((q - 3.6) * 0.85);
      if (q > 3.6) {
        const flip = rightToLeft(scene.answer);
        const pad = 34;
        const notes = scene.detail ? wrap(k, scene.detail, 21, 400, card.w - pad * 2) : [];
        // High enough to hide where the screen ends.
        const tall = Math.max(168 + notes.length * 29, Math.min(card.h * 0.6, card.y + card.h - centre - (sh - fy) * scale + 40));
        const y = card.y + card.h - tall * up;
        c.save();
        box(c, card.x, card.y, card.w, card.h, 34);
        c.clip();
        shade(c, card.x, y, card.w, tall + 80, 32, 36, 0.16);
        fillBox(c, card.x, y, card.w, tall + 80, 32, "#fff");
        fillBox(c, card.x + card.w / 2 - 24, y + 14, 48, 5, 2.5, "#cfd4db");
        const side = (at: number) => (flip ? card.x + card.w - at : card.x + at);
        const tick = spring(q - 3.95);
        dot(c, side(pad + 24), y + 68, 24 * tick, s.accent);
        const t = ramp(q, 4.05, 4.3);
        if (t > 0) {
          const ox = side(pad + 24);
          c.beginPath();
          c.moveTo(ox - 10, y + 69);
          c.lineTo(ox - 10 + 7 * Math.min(1, t * 2.5), y + 69 + 7 * Math.min(1, t * 2.5));
          if (t > 0.4) c.lineTo(ox - 3 + 13 * ((t - 0.4) / 0.6), y + 76 - 15 * ((t - 0.4) / 0.6));
          c.strokeStyle = "#fff";
          c.lineWidth = 4.2;
          c.lineCap = c.lineJoin = "round";
          c.stroke();
        }
        const titled = fitted(k, scene.answer, 30, 650, card.w - pad * 2 - 66);
        put(k, scene.answer, side(pad + 64), y + 79, titled, 650, s.ink, flip ? "right" : "left");
        notes.forEach((n, i) => put(k, n, side(pad), y + 135 + i * 29, 21, 400, GREY, flip ? "right" : "left"));
        c.restore();
      }
    }
  }
  const last = ramp(q, end - 0.14, end);
  if (last > 0) {
    c.fillStyle = css(rgb(s.deep), last * 0.35);
    c.fillRect(0, 0, W, H);
  }
};

const markScene: Draw<"mark"> = (k, scene, q, end) => {
  const { c, s, W, H, wide } = k;
  backdrop(k, q + 1, 0.5);
  const size = fitted(k, scene.text, wide ? 84 : 66, 500, W * 0.8);
  const { wide: long } = lineOf(k, scene.text, size, 500);
  const flip = rightToLeft(scene.text);
  // Pulled open from the side the reading begins on.
  const open = inOut(ramp(q, 0.35, 1.15));
  const pad = size * 0.32;
  const w = (long + pad * 2) * open;
  const x = flip ? W / 2 + long / 2 + pad - w : W / 2 - long / 2 - pad;
  const h = size * 1.5;
  if (open > 0) {
    c.save();
    box(c, x, H / 2 - h / 2, w, h, h * 0.36);
    c.clip();
    const g = c.createLinearGradient(W / 2 - long / 2, 0, W / 2 + long / 2, 0);
    for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, css(run(s.colors, (i / 6) * 0.7 - q * 0.12), 0.62));
    c.fillStyle = g;
    c.fillRect(x, H / 2 - h / 2, w, h);
    c.restore();
  }
  line(k, scene.text, W / 2, H / 2, size, (i, p, n) => {
    const late = 0.02 + (i / n) * 0.4;
    const come = out(ramp(q, late, late + 0.3));
    return { sx: come, dy: (1 - come) * 16, alpha: come, color: "#fff", dx: -(1 - come) * p.wide * 0.4 };
  });
  // The two drops under a selection.
  const r = size * 0.17;
  if (open > 0) {
    for (const side of [-1, 1]) {
      const hx = side < 0 ? x + 4 : x + w - 4;
      const grown = r * spring(q - 0.3);
      c.save();
      c.translate(hx + side * grown * 0.35, H / 2 + h / 2 + grown * 0.75);
      c.beginPath();
      c.moveTo(-side * grown, -grown);
      c.lineTo(0, -grown);
      c.arc(0, 0, Math.max(0, grown), -Math.PI / 2, side > 0 ? Math.PI : 0, side < 0);
      c.closePath();
      c.fillStyle = css(rgb(s.accent));
      c.fill();
      c.beginPath();
      c.arc(0, 0, Math.max(0, grown), 0, TAU);
      c.fill();
      c.restore();
    }
    const heart = flip ? x : x + w;
    spark(k, heart, H / 2, 11 * (1 - ramp(q, 1.1, 1.35)) * ramp(q, 0.3, 0.45), q);
  }
  const last = ramp(q, end - 0.12, end);
  if (last > 0) {
    c.fillStyle = css(rgb(s.deep), last * 0.5);
    c.fillRect(0, 0, W, H);
  }
};

/** When each reminder comes in. */
export const alertAt = (i: number, count: number, end: number) => 0.55 + i * Math.min(0.85, (end - 1.6) / Math.max(1, count));

const remind: Draw<"remind"> = (k, scene, q, end) => {
  const { c, s, W, H, wide } = k;
  backdrop(k, q + 5, 0.4);
  const alerts = scene.alerts.slice(0, 4);
  const w = Math.min(640, W - 72);
  const h = 118;
  const gap = 18;
  const text = scene.text ?? "";
  const size = text ? fitted(k, text, wide ? 62 : 56, 500, W * 0.86) : 0;
  const all = alerts.length * (h + gap) - gap + (text ? size * 1.9 : 0);
  // On a low stage everything gets a little smaller.
  const fit = Math.min(1, (H * 0.88) / all);
  c.save();
  c.translate(W / 2, H / 2);
  c.scale(fit, fit);
  const top = -all / 2;
  if (text) {
    line(k, text, 0, top + size * 0.5, size, (i) => {
      const come = spring(q - 0.05 - i * 0.022);
      return { dy: (1 - come) * 40, alpha: ramp(q, 0.05 + i * 0.022, 0.17 + i * 0.022), color: "#fff" };
    });
  }
  alerts.forEach((alert, i) => {
    const since = q - alertAt(i, alerts.length, end);
    if (since <= 0) return;
    const come = spring(since);
    const flip = rightToLeft(alert.title);
    const y = top + (text ? size * 1.9 : 0) + i * (h + gap) - (1 - come) * 130;
    c.save();
    c.globalAlpha *= ramp(since, 0, 0.16);
    c.translate(0, y + h / 2);
    c.scale(0.9 + 0.1 * come, 0.9 + 0.1 * come);
    c.translate(0, -h / 2);
    shade(c, -w / 2, 0, w, h, 30, 34, 0.22);
    fillBox(c, -w / 2, 0, w, h, 30, "rgba(255,255,255,.97)");
    const side = (at: number) => (flip ? w / 2 - at : at - w / 2);
    // A ring goes out from the logo, as from a bell.
    for (const late of [0, 0.22]) {
      const wave = ramp(since, 0.08 + late, 0.8 + late);
      if (wave > 0 && wave < 1) {
        c.beginPath();
        c.arc(side(62), h / 2, 32 + 34 * out(wave), 0, TAU);
        c.strokeStyle = css(rgb(s.accent), (1 - wave) * 0.6);
        c.lineWidth = 3;
        c.stroke();
      }
    }
    fillBox(c, side(62) - 34, h / 2 - 34, 68, 68, 19, "#f1f4f6");
    c.save();
    c.translate(side(62), h / 2);
    c.rotate(Math.sin(since * 26) * 0.24 * Math.exp(-since * 3.4));
    mark(k, 0, 0, 40);
    c.restore();
    const timeWide = alert.time ? widthOf(k, alert.time, 17, 450) + 14 : 0;
    put(k, alert.title, side(116), alert.note ? h / 2 - 6 : h / 2 + 8, 24, 620, s.ink, flip ? "right" : "left", w - 116 - 30 - timeWide);
    if (alert.note) put(k, alert.note, side(116), h / 2 + 25, 19, 400, "#626975", flip ? "right" : "left", w - 116 - 30);
    if (alert.time) put(k, alert.time, side(w - 30), h / 2 - 7, 17, 450, GREY, flip ? "left" : "right");
    c.restore();
  });
  c.restore();
};

const endScene: Draw<"end"> = (k, scene, q) => {
  paper(k);
  const { c, s, W, H, wide } = k;
  const cx = W / 2;
  const cy = H * (wide ? 0.4 : 0.42);
  const R = Math.min(W, H) * 0.0165;
  // The heart, from the notch round to the notch.
  const heart = (at: number): [number, number] => {
    const a = at * TAU;
    return [cx + R * 16 * Math.sin(a) ** 3, cy - R * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) - R * 1.5];
  };
  const beat = 0.07 * (Math.exp(-(((q - 1.22) / 0.07) ** 2)) + 0.7 * Math.exp(-(((q - 1.42) / 0.08) ** 2)));
  const shrink = inOut(ramp(q, 1.6, 2));
  if (shrink < 1) {
    c.save();
    c.translate(cx, cy);
    c.scale((1 + beat) * (1 - shrink), (1 + beat) * (1 - shrink));
    c.translate(-cx, -cy);
    const drawn = inOut(ramp(q, 0, 1.1));
    ribbon(k, heart, 0, drawn, (at) => 26 + 8 * Math.sin(at * 9 + q), q * 0.25);
    const [x, y] = heart(drawn);
    spark(k, x, y, 12 * (1 - ramp(q, 1, 1.2)), q);
    c.restore();
  }
  const pop = spring(q - 1.82);
  mark(k, cx, cy, 132 * pop);
  const burst = ramp(q, 1.86, 2.5);
  if (burst > 0 && burst < 1) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + 0.3;
      const far = 80 + 90 * out(burst);
      dot(c, cx + Math.cos(a) * far, cy + Math.sin(a) * far, 6 * (1 - burst), css(run(s.colors, i / 10)));
    }
  }
  const text = scene.line ?? "";
  const size = text ? fitted(k, text, wide ? 58 : 50, 500, W * 0.88) : 0;
  const ty = cy + 66 + (wide ? 92 : 96);
  if (text) {
    const all = lineOf(k, text, size, 500).list.length;
    line(k, text, cx, ty, size, (i, p) => {
      const late = 2.05 + (i / all) * 0.5;
      const come = spring(q - late);
      return { dy: (1 - come) * 34, alpha: ramp(q, late, late + 0.16), color: settle(k, cx + p.x, q, ramp(q, late + 0.25, late + 1), s.ink) };
    });
  }
  if (scene.address) {
    const come = out(ramp(q, 2.8, 3.2));
    put({ ...k, c }, scene.address, cx, ty + (text ? size * 0.5 + 42 : 0) + (1 - come) * 12, 25, 450, css(rgb(GREY), come), "center");
  }
};

const DRAW: { [S in StorySceneName]: Draw<S> } = { logo, title, words, wall, ask, act, mark: markScene, remind, end: endScene };

/** Draws a scene at `q` seconds, as if it had its usual length. */
export function drawStory(c: CanvasRenderingContext2D, s: StoryStage, scene: StoryScene, q: number) {
  const wide = s.width / s.height >= 1.2;
  const u = wide ? Math.min(s.width / 1280, s.height / 720) : Math.min(s.width / 720, s.height / 900);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.clearRect(0, 0, s.width, s.height);
  c.setTransform(u, 0, 0, u, 0, 0);
  const k: Kit = { c, s, W: s.width / u, H: s.height / u, wide };
  (DRAW[scene.scene] as (k: Kit, scene: StoryScene, q: number, end: number) => void)(k, scene, q, BEATS[scene.scene] * BEAT);
}
