/**
 * The scenes of Kinetic Type, drawn on a canvas. Each one is a function of the
 * time alone, so any moment can be asked for in any order.
 *
 * Inside a scene, time runs in seconds at its usual length: a scene that is made
 * longer or shorter plays the same movements, slower or faster. Places are in
 * units from the middle of the frame, which is always at least 680 × 644.
 */

export type KineticObject = "can" | "rook" | "pawn" | "lemon" | "key" | "lens";

export type KineticScene = {
  /** How long it lasts, in sixteenth notes. 4 is one beat. */
  steps?: number;
} & (
  /** A letter, an object standing in for a word, and the rest: i [can] do. */
  | { scene: "object"; before?: string; object?: KineticObject; after?: string }
  /** A selected word on a messy desktop of folders and photos. */
  | { scene: "desktop"; word: string }
  /** Words typed at a cursor. */
  | { scene: "typing"; text: string }
  /** Two words piled up, every letter in another typeface. */
  | { scene: "stack"; top: string; bottom: string }
  /** Letters on black balls that drop into a pile. Start a new line for the lower row. */
  | { scene: "balls"; text: string; word?: string }
  /** Rings of text turning around a keyboard key. */
  | { scene: "rings"; text: string; label?: string }
  /** A word put together from odd letters, with a magnifier, a badge and a stamp. */
  | { scene: "assemble"; word: string; badge?: string; stamp?: string }
  /** The start of a word, an object in braces, then the whole word. */
  | { scene: "build"; start: string; object?: KineticObject; word: string }
  /** A word that tears in and out, then an emoji. */
  | { scene: "smear"; word: string; emoji?: string }
  /** Quick single signs, then an object in braces. */
  | { scene: "symbols"; symbols: string[]; object?: KineticObject }
  /** Three words, each arriving its own way, around a key. */
  | { scene: "script"; words: string[]; label?: string }
  /** A chat bubble with folders circling it. */
  | { scene: "orbit"; text: string }
  /** Four letters on tiles that echo outwards. */
  | { scene: "blocks"; letters: string }
  /** A word spelled on keys, then a word that hops. */
  | { scene: "keys"; letters: string; word: string }
  /** One word, far too big. */
  | { scene: "huge"; word: string }
  /** Two words that get covered in name tags. */
  | { scene: "tags"; before: string; word: string; tags: string[] }
  /** A title whose letters try on typefaces until they settle. */
  | { scene: "title"; title: string; line?: string }
  /** Small lines of text. */
  | { scene: "lines"; lines: string[] }
  /** A key with your picture on it, and a line or more beneath. */
  | { scene: "credit"; lines: string[] }
);

export type KineticSceneName = KineticScene["scene"];

/** How long each scene lasts when it does not say, in sixteenth notes. */
export const STEPS: Record<KineticSceneName, number> = {
  object: 8,
  desktop: 5,
  typing: 4,
  stack: 5,
  balls: 10,
  rings: 8,
  assemble: 8,
  build: 6,
  smear: 3,
  symbols: 6,
  script: 8,
  orbit: 6,
  blocks: 8,
  keys: 5,
  huge: 6,
  tags: 10,
  title: 7,
  lines: 7,
  credit: 14,
};
/** The length of a sixteenth note at the tempo the movements were made for (128 beats a minute), in seconds. */
export const NOTE = 60 / 128 / 4;

type Picture = HTMLImageElement;
export interface Look {
  /** Of the canvas, in pixels. */
  width: number;
  height: number;
  ink: string;
  paper: string;
  bright: string;
  folder: string;
  select: string;
  font: string;
  serif: string;
  hand: string;
  photos: (Picture | null | undefined)[];
  /** What matters most in the pictures: its place, from 0 to 1, and how near to go. */
  focus: [x: number, y: number, zoom: number];
  sprite: (name: KineticObject) => Picture | null | undefined;
}

/* ------------------------------- small maths ------------------------------ */

const TAU = Math.PI * 2;
const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** From 0 to 1, starting at `a` and taking `d`: fast, then slow. */
const out = (q: number, a: number, d: number, p = 4) => 1 - (1 - clamp((q - a) / d)) ** p;
/** The same, slow then fast. */
const into = (q: number, a: number, d: number, p = 3) => clamp((q - a) / d) ** p;
/** The same, going a little too far and coming back. */
const pop = (q: number, a: number, d: number, over = 1.7) => {
  const x = clamp((q - a) / d) - 1;
  return q <= a ? 0 : 1 + (over + 1) * x ** 3 + over * x * x;
};
/** A number that passes through a list of [time, value], easing between them. */
const track = (q: number, ...at: [number, number][]) => {
  if (q <= at[0][0]) return at[0][1];
  for (let i = 1; i < at.length; i++) {
    if (q > at[i][0]) continue;
    const t = clamp((q - at[i - 1][0]) / (at[i][0] - at[i - 1][0]));
    return mix(at[i - 1][1], at[i][1], t * t * (3 - 2 * t));
  }
  return at[at.length - 1][1];
};
/** Chance that is the same every time. */
export const chance = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
/** Time between one letter and the next: `usual`, or less when there are many, so all have come after `most`. */
export const every = (count: number, usual: number, most: number) => Math.min(usual, most / Math.max(1, count));
const pick = <T>(list: T[], i: number) => list[((i % list.length) + list.length) % list.length];

/* ---------------------------------- text ---------------------------------- */

export const fromRight = (text: string) => /^[^A-Za-z\u00c0-\u024f\u0370-\u052f]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(text);
const joins = (text: string) => /[\u0600-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/.test(text);

/** The letters of a word. Arabic letters join, so there it is whole words. */
export function pieces(text: string): string[] {
  if (joins(text)) return text.split(/\s+/).filter(Boolean);
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  return Array.from(text);
}

type Face = "sans" | "black" | "light" | "slant" | "serif" | "serifItalic" | "hand" | "pixel" | "outline";
const FACES: Face[] = ["serifItalic", "black", "pixel", "serif", "slant", "light", "outline", "sans"];

class Kit {
  readonly hw: number;
  readonly hh: number;
  readonly unit: number;
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly look: Look,
  ) {
    this.unit = Math.min(look.width / 680, look.height / 644);
    this.hw = look.width / 2 / this.unit;
    this.hh = look.height / 2 / this.unit;
  }

  /** Runs `draw` with the canvas moved, turned and resized. */
  at(x: number, y: number, draw: () => void, { rot = 0, sx = 1, sy = sx, skew = 0, alpha = 1 }: { rot?: number; sx?: number; sy?: number; skew?: number; alpha?: number } = {}) {
    if (alpha <= 0.002 || Math.abs(sx) < 0.002 || Math.abs(sy) < 0.002) return;
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (skew) ctx.transform(1, 0, skew, 1, 0, 0);
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    if (alpha < 1) ctx.globalAlpha *= alpha;
    draw();
    ctx.restore();
  }

  family(face: Face, size: number) {
    const { font, serif, hand } = this.look;
    if (face === "serif") return `700 ${size}px ${serif}`;
    if (face === "serifItalic") return `italic 700 ${size}px ${serif}`;
    if (face === "hand") return `700 ${size}px ${hand}`;
    return `${face === "light" ? 400 : face === "black" || face === "slant" || face === "outline" ? 900 : 700} ${size}px ${font}`;
  }

  /** Width of the words at a size of 1. */
  wide(text: string, face: Face = "sans") {
    const font = this.family(face, 100);
    const key = `${font}|${text}`;
    let known = widths.get(key);
    if (known === undefined) {
      this.ctx.save();
      this.ctx.font = font;
      known = this.ctx.measureText(text).width / 100;
      this.ctx.restore();
      if (widths.size > 4000) widths.clear();
      widths.set(key, known);
    }
    return known;
  }

  /** Where each letter goes: its middle, from the middle of the word. Reads from the right when the words do. */
  row(text: string, size: number, { face = "sans", gap = 0, faces }: { face?: Face; gap?: number; faces?: (i: number) => Face } = {}) {
    const list = pieces(text);
    const joined = joins(text);
    const space = joined ? 0.25 : gap;
    const w = list.map((t, i) => this.wide(t, faces ? faces(i) : face) * size);
    const width = w.reduce((a, b) => a + b, 0) + Math.max(0, list.length - 1) * space * size;
    let x = -width / 2;
    const back = fromRight(text) ? -1 : 1;
    const letters = list.map((t, i) => {
      const letter = { t, x: back * (x + w[i] / 2), w: w[i] };
      x += w[i] + space * size;
      return letter;
    });
    return { letters, width };
  }

  /** The largest size, up to `size`, at which the words are no wider than `max`. */
  fit(text: string, size: number, max: number, face: Face = "sans", gap = 0) {
    const width = this.row(text, size, { face, gap }).width;
    return width > max ? (size * max) / width : size;
  }

  /** One piece of text, with its middle at `x` and standing on `y`. */
  put(text: string, x: number, y: number, size: number, face: Face = "sans", { color = this.look.ink, rot = 0, sx = 1, sy = sx, skew = 0, alpha = 1 }: { color?: string; rot?: number; sx?: number; sy?: number; skew?: number; alpha?: number } = {}) {
    if (!text || size <= 0) return;
    const mid = size * 0.3;
    this.at(
      x,
      y - mid,
      () => {
        const { ctx } = this;
        if (face === "pixel" || face === "outline") {
          const DOTS = face === "outline" ? FINE : COARSE;
          const dots = pixels(text, this.family(face, DOTS), color, face === "outline");
          if (!dots) return;
          const k = size / DOTS;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(dots.picture, (-dots.picture.width / 2) * k, mid - dots.base * k, dots.picture.width * k, dots.picture.height * k);
          return;
        }
        ctx.font = this.family(face, size);
        ctx.fillStyle = color;
        ctx.textAlign = "center";
        ctx.direction = fromRight(text) ? "rtl" : "ltr";
        ctx.fillText(text, 0, mid);
      },
      { rot, sx, sy, skew: skew + (face === "slant" ? -0.2 : 0), alpha },
    );
  }

  /** A whole word at once, letter by letter so they can stand close. */
  line(text: string, x: number, y: number, size: number, { face = "sans" as Face, gap = -0.045, color = this.look.ink } = {}) {
    for (const l of this.row(text, size, { face, gap }).letters) this.put(l.t, x + l.x, y, size, face, { color });
  }

  /* -------------------------------- things -------------------------------- */

  /** An object drawn in 3D beforehand, turned to `turn` (0 to 1). `size` is the side of its picture. */
  thing(name: KineticObject, x: number, y: number, size: number, turn = 0.5, { rot = 0, sx = 1, sy = 1, alpha = 1 }: { rot?: number; sx?: number; sy?: number; alpha?: number } = {}) {
    if (name === "key") return this.key(x, y, size, mix(-40, 40, turn), { rot, alpha });
    if (name === "lens") rot += 0.6;
    const { count, across } = SHEETS[name];
    this.at(x, y, () => this.frames(name, clamp(turn) * (count - 1), count, across, size), { rot, sx, sy, alpha });
  }

  /** Between two frames, both are drawn, so slow turns stay smooth. */
  private frames(name: KineticObject, at: number, count: number, across: number, size: number) {
    const sheet = this.look.sprite(name);
    if (!sheet) return;
    const cell = sheet.naturalWidth / across;
    const { ctx } = this;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const one = (i: number) => ctx.drawImage(sheet, (i % across) * cell, Math.floor(i / across) * cell, cell, cell, -size / 2, -size / 2, size, size);
    const first = Math.floor(at);
    one(Math.min(count - 1, first));
    const rest = at - first;
    if (rest > 0.02 && first + 1 < count) {
      ctx.save();
      ctx.globalAlpha *= rest;
      one(first + 1);
      ctx.restore();
    }
  }

  /** A keyboard key, `yaw` degrees round, with words or a picture on top. */
  key(x: number, y: number, size: number, yaw: number, { rot = 0, sx = 1, alpha = 1, label = "", photo = null as Picture | null | undefined } = {}) {
    // It has four sides alike, so a quarter turn looks the same.
    const quarter = yaw - 90 * Math.round(yaw / 90);
    this.at(
      x,
      y,
      () => {
        this.frames("key", ((quarter + 47) / 94) * 47, 48, 8, size);
        const { ctx } = this;
        const a = (yaw * Math.PI) / 180;
        const tip = (52 * Math.PI) / 180;
        const k = size / 3;
        ctx.save();
        ctx.transform(Math.cos(a) * k, -Math.sin(tip) * Math.sin(a) * k, Math.sin(a) * k, Math.sin(tip) * Math.cos(a) * k, 0, -Math.cos(tip) * 0.56 * k);
        ctx.translate(0, -0.07);
        if (photo) {
          ctx.beginPath();
          ctx.roundRect(-0.46, -0.46, 0.92, 0.92, 0.17);
          ctx.clip();
          cover(ctx, photo, -0.46, -0.46, 0.92, 0.92, this.look.focus);
        } else if (label) {
          const lines = label.split("\n");
          // Drawn large and shrunk, because browsers round very small type.
          ctx.scale(0.01, 0.01);
          const size = Math.min(62, 78 / lines.length, ...lines.map((l) => 84 / Math.max(0.1, this.row(l, 1, { gap: -0.045 }).width)));
          lines.forEach((l, i) => this.line(l, 0, (i - (lines.length - 1) / 2) * size * 0.95 + size * 0.34, size, { color: "#111111" }));
        }
        ctx.restore();
      },
      { rot, sx, alpha },
    );
  }

  folder(x: number, y: number, w: number, { rot = 0, sx = 1, sy = 1, lean = 0, shade = 0, alpha = 1 }: { rot?: number; sx?: number; sy?: number; lean?: number; shade?: number; alpha?: number } = {}) {
    this.at(
      x,
      y,
      () => {
        const { ctx, look } = this;
        if (lean) ctx.transform(1, lean, 0, 1, 0, 0);
        const h = w * 0.83;
        const r = w * 0.045;
        const [dark, light] = tones(look.folder, shade);
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w * 0.4, h * 0.4, r);
        ctx.roundRect(-w / 2, -h / 2 + h * 0.09, w, h * 0.5, r);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-w * 0.12, -h / 2 + h * 0.004);
        ctx.quadraticCurveTo(-w * 0.07, -h / 2, -w * 0.02, -h / 2 + h * 0.092);
        ctx.lineTo(-w * 0.14, -h / 2 + h * 0.092);
        ctx.fill();
        const front = ctx.createLinearGradient(0, -h * 0.3, 0, h / 2);
        front.addColorStop(0, light);
        front.addColorStop(1, tones(look.folder, shade)[2]);
        ctx.fillStyle = front;
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h * 0.31, w, h * 0.81, r);
        ctx.fill();
      },
      { rot, sx, sy, alpha },
    );
  }

  photo(i: number, x: number, y: number, side: number, count: number, s = 1) {
    const { ctx, look } = this;
    const list = look.photos;
    const picture = list.length ? list[i % list.length] : null;
    this.at(
      x,
      y,
      () => {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-side / 2, -side / 2, side, side);
        const e = side * 0.022;
        if (picture) cover(ctx, picture, -side / 2 + e, -side / 2 + e, side - e * 2, side - e * 2, pick(views(look.focus), Math.floor(i / list.length)));
        else {
          ctx.fillStyle = pick(["#2b2a2c", "#c9c4c7", "#8d888b", "#e0a9b4"], i);
          ctx.fillRect(-side / 2 + e, -side / 2 + e, side - e * 2, side - e * 2);
        }
        const r = side * 0.19;
        ctx.fillStyle = "#1c1b1d";
        ctx.beginPath();
        ctx.arc(side / 2 - r * 0.25, -side / 2 + r * 0.2, r, 0, TAU);
        ctx.fill();
        this.put(String(count), side / 2 - r * 0.25, -side / 2 + r * 0.2 + r * 0.33, r * 0.95, "light", { color: "#ffffff" });
      },
      { sx: s },
    );
  }

  /** A selected word whose letters are still arriving. `q` counts from when it begins. */
  selection(word: string, x: number, y: number, size: number, q: number) {
    if (q < 0) return;
    const { ctx, look } = this;
    const near = out(q, 0, 0.13, 3);
    const calm = 1 - out(q, 0.03, 0.13, 3);
    const { letters, width } = this.row(word, size, { gap: -0.03 });
    const list = letters.map((l, i) => ({ ...l, x: l.x * mix(2.1, 1, near), y: (i % 2 ? -1 : 1) * calm * size * 0.32, on: q > chance(i + 3) * 0.05 }));
    const wide = width * mix(2, 1, near);
    this.at(x, y, () => {
      ctx.globalAlpha *= mix(0.35, 1, near);
      ctx.fillStyle = tones(look.select, 0)[3];
      ctx.fillRect(-wide / 2 - size * 0.06, -size * 0.6, wide + size * 0.12, size * 0.92);
      ctx.fillStyle = look.select;
      for (const side of [-1, 1]) {
        const bx = side * (wide / 2 + size * 0.06);
        const end = side < 0 ? -size * 0.72 : size * 0.46;
        ctx.fillRect(bx - size * 0.017, Math.min(-size * 0.6, end), size * 0.034, size * 1.1);
        ctx.beginPath();
        ctx.arc(bx, end, size * 0.115, 0, TAU);
        ctx.fill();
      }
    });
    for (const l of list) if (l.on) this.put(l.t, x + l.x, y + size * 0.14 + l.y, size, "sans");
  }

  /** Rings of text, from the inside out. `turn` says how far each ring has gone. */
  rings(text: string, first: number, size: number, turn: (ring: number) => number, zoom: number) {
    const reach = Math.hypot(this.hw, this.hh) / zoom;
    const { ctx, look } = this;
    const list = pieces(text).map((t) => (t === " " ? "" : t));
    const space = joins(text) ? 0.25 : -0.06;
    const w = list.map((t) => (t ? this.wide(t, "black") + space : 0.2));
    const once = w.reduce((a, b) => a + b, 0) + 0.26;
    const back = fromRight(text) ? -1 : 1;
    ctx.save();
    ctx.fillStyle = look.ink;
    ctx.textAlign = "center";
    ctx.direction = back < 0 ? "rtl" : "ltr";
    let r = first;
    for (let ring = 0; r - size < reach && ring < 14; ring++) {
      // The words go round a whole number of times, and the letters are sized to fill the ring.
      const times = Math.max(1, Math.round((TAU * r) / (once * size)));
      const px = Math.min(size * 1.25, (TAU * r) / (times * once));
      const per = TAU / (times * once);
      ctx.font = this.family("black", px);
      let a = turn(ring);
      for (let n = 0; n < times; n++) {
        for (let i = 0; i < list.length; i++) {
          a += (back * w[i] * per) / 2;
          if (list[i]) {
            ctx.save();
            ctx.rotate(a);
            ctx.fillText(list[i], 0, -r);
            ctx.restore();
          }
          a += (back * w[i] * per) / 2;
        }
        a += back * 0.26 * per;
      }
      r += px * 0.55 + size * 0.36;
    }
    ctx.restore();
  }
}

const widths = new Map<string, number>();
/** Sizes are measured again when a font arrives late. */
export const forgetWidths = () => {
  widths.clear();
  dotted.clear();
};

/** How each object's pictures are laid out. */
const SHEETS: Record<KineticObject, { count: number; across: number }> = {
  key: { count: 48, across: 8 },
  can: { count: 24, across: 6 },
  lens: { count: 1, across: 1 },
  rook: { count: 12, across: 4 },
  pawn: { count: 12, across: 4 },
  lemon: { count: 12, across: 4 },
};

/** Letters made of squares: written very small, then shown with hard edges. */
const COARSE = 22;
const FINE = 34;
const dotted = new Map<string, { picture: HTMLCanvasElement; base: number } | null>();
function pixels(text: string, font: string, color: string, outline: boolean) {
  const DOTS = outline ? FINE : COARSE;
  const key = `${font}|${text}|${color}|${outline}`;
  const known = dotted.get(key);
  if (known !== undefined) return known;
  const picture = document.createElement("canvas");
  const ctx = picture.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.font = font;
  picture.width = Math.ceil(ctx.measureText(text).width) + 6;
  picture.height = Math.ceil(DOTS * 1.5);
  const base = Math.round(DOTS * 1.05);
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.direction = fromRight(text) ? "rtl" : "ltr";
  ctx.fillText(text, picture.width / 2, base);
  const shot = ctx.getImageData(0, 0, picture.width, picture.height);
  const on = (i: number) => shot.data[i] > 0;
  for (let i = 3; i < shot.data.length; i += 4) shot.data[i] = shot.data[i] > 118 ? 255 : 0;
  if (outline) {
    // Only the squares on the edge stay.
    const line = picture.width * 4;
    const inside = [];
    for (let i = 3; i < shot.data.length; i += 4) if (on(i) && on(i - 4) && on(i + 4) && on(i - line) && on(i + line)) inside.push(i);
    for (const i of inside) shot.data[i] = 0;
  }
  ctx.putImageData(shot, 0, 0);
  const made = { picture, base };
  if (dotted.size > 300) dotted.clear();
  dotted.set(key, made);
  return made;
}

/** Where to look in a picture that is shown more than once, so it is not the same view each time. */
const views = ([x, y, zoom]: Look["focus"]) => [
  [0.5, 0.5, 1],
  [x, y, zoom],
  [x + 0.05, y + 0.1, mix(1, zoom, 0.4)],
  [x - 0.04, y + 0.05, mix(1, zoom, 0.7)],
];
function cover(ctx: CanvasRenderingContext2D, picture: Picture, x: number, y: number, w: number, h: number, [cx, cy, zoom]: number[]) {
  const pw = picture.naturalWidth;
  const ph = picture.naturalHeight;
  const k = Math.min(pw / w, ph / h) / zoom;
  const sw = w * k;
  const sh = h * k;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(picture, clamp(cx * pw - sw / 2, 0, pw - sw), clamp(cy * ph - sh / 2, 0, ph - sh), sw, sh, x, y, w, h);
}

/** A colour's dark, light, middle and very pale tones. */
const toned = new Map<string, string[]>();
function tones(color: string, shade: number) {
  const step = Math.round(shade * 20) / 20;
  const key = `${color}|${step}`;
  let known = toned.get(key);
  if (!known) {
    const hex = /^#[0-9a-f]{6}$/i.test(color) ? color : "#5cc8fa";
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) * (1 - step * 0.22));
    const to = (target: number, t: number) => `rgb(${c.map((v) => Math.round(mix(v, target, t))).join(" ")})`;
    known = [to(0, 0.26), to(255, 0.1), to(0, 0.04), to(255, 0.58)];
    if (toned.size > 400) toned.clear();
    toned.set(key, known);
  }
  return known;
}

/* --------------------------------- scenes --------------------------------- */

type Draw<S extends KineticSceneName> = (k: Kit, q: number, s: Extract<KineticScene, { scene: S }>, end: number) => void;

const SCENES: { [S in KineticSceneName]: Draw<S> } = {
  object(k, q, { before = "", object = "can", after = "" }) {
    const S = 390;
    const gap = 46;
    const wb = before ? k.wide(before, "serifItalic") * S : 0;
    const wa = after ? k.row(after, S, { face: "serifItalic", gap: -0.02 }).width : 0;
    const wo = 218;
    // First two stand in the middle, then the last word pushes in and it all steps back.
    const g = after ? out(q, 0.55, 0.1) : 0;
    const pair = wb + wo + gap;
    const total = pair + wa + gap;
    const small = Math.min(0.68, 600 / total);
    const zoom = track(q, [0, 1], [0.55, 1], [0.61, small * 1.02], [0.79, small * 0.94], [0.94, small * 0.62]);
    const back = fromRight(before + after) ? -1 : 1;
    const bx = back * mix(before ? mix(40, -pair / 2 + wb / 2, out(q, 0.13, 0.13)) : 0, -total / 2 + wb / 2, g);
    const ox = back * mix(pair / 2 - wo / 2, -total / 2 + wb + gap + wo / 2, g);
    k.at(
      0,
      0,
      () => {
        if (before) k.put(before, bx, 125, S, "serifItalic", { skew: track(q, [0, 0.62], [0.05, 0.62], [0.12, -0.04], [0.2, 0.2], [0.3, 0.22], [0.42, 0]) });
        const come = out(q, 0.15, 0.09, 2);
        if (q > 0.15)
          k.thing(object, mix(ox + back * 130, ox, come), track(q, [0.15, 30], [0.24, -56], [0.33, -40], [0.42, 14], [0.6, 4]), track(q, [0.22, 420], [0.34, 390], [0.42, 335], [0.56, 345]), track(q, [0.18, 0.3], [0.3, 0], [0.42, 0.45], [0.58, 0.85], [0.9, 1]), {
            rot: track(q, [0.15, -0.5], [0.24, -0.33], [0.32, 0], [0.4, 0.17], [0.58, 0.25], [0.7, 0.06]),
            sx: mix(0.07, 1, come),
            sy: mix(0.07, 1, come),
          });
        if (q > 0.55)
          k.row(after, S, { face: "serifItalic", gap: -0.02 }).letters.forEach((l, i, all) => {
            const e = pop(q, 0.55 + i * every(all.length, 0.03, 0.12), 0.13);
            k.put(l.t, back * (total / 2 - wa / 2 + (1 - e) * 170) + l.x, 125 + (i % 2 ? 1 : -1) * 16 * (1 - out(q, 0.62, 0.2)), S, "serifItalic", { sx: mix(0.5, 1, e), alpha: e > 0 ? 1 : 0 });
          });
      },
      { sx: zoom },
    );
  },

  desktop(k, q, { word }, end) {
    const zoom = mix(1.55, 1, out(q, 0, 0.17, 4)) * mix(1.02, 0.92, q / end);
    k.at(
      0,
      0,
      () => {
        const px = clamp(k.hw / 450, 0.74, 1.5);
        const py = clamp(k.hh / 322, 0.8, 1.7);
        const folders = [
          [-53, -170, 134, 0.09],
          [185, -95, 76, 0.17],
          [-318, -14, 96, 0.07],
          [315, 31, 107, 0],
          [-124, 140, 101, 0],
        ];
        folders.forEach(([x, y, w, from]) => k.folder(x * px, y * py, w, { sx: from ? pop(q, from, 0.11, 2.4) : 1, sy: from ? pop(q, from, 0.11, 2.4) : 1 }));
        const photos = [
          [-236, -130, 88, 30, 64, 0],
          [261, -150, 108, 4, 9, 0],
          [-280, 150, 78, 16, 41, 0.02],
          [180, 150, 108, 35, 69, 0],
        ];
        photos.forEach(([x, y, w, a, b, from], i) => k.photo(i, x * px, y * py, w, Math.round(mix(a, b, clamp(q / end))), from ? pop(q, from, 0.1) : 1));
        k.selection(word, 0, 0, k.fit(word, 74, 230), q);
      },
      { sx: zoom },
    );
  },

  typing(k, q, { text }, end) {
    const letters = Array.from(text);
    const shown = text ? letters.slice(0, Math.max(1, Math.min(letters.length, 1 + Math.floor((q / (end * 0.72)) * letters.length)))).join("") : "";
    const size = k.fit(text, 46, 330);
    const zoom = track(q, [0, 1.9], [0.12, 1.2], [0.26, 0.98], [0.36, 1.12], [end, 2.1]);
    const back = fromRight(text);
    k.at(
      0,
      0,
      () => {
        const width = joins(shown) ? k.wide(shown) * size : k.row(shown, size, { gap: -0.03 }).width;
        if (joins(shown)) k.put(shown, 0, size * 0.32, size);
        else k.line(shown, 0, size * 0.32, size, { gap: -0.03 });
        k.ctx.fillStyle = k.look.ink;
        k.ctx.fillRect((back ? -1 : 1) * (width / 2 + size * 0.09) - size * 0.03, -size * 0.52, size * 0.06, size * 1.04);
      },
      { sx: zoom },
    );
  },

  stack(k, q, { top, bottom }, end) {
    const last = pieces(bottom).length - 1;
    const FIRST: Face[] = ["serif", "serif", "serifItalic", "black"];
    const SECOND: Face[] = ["serifItalic", "pixel", "serif", "slant"];
    const faces = [(i: number) => pick(FIRST, i), (i: number) => (i === last && last > 1 ? "light" : pick(SECOND, i))];
    let order = 0;
    const apart = every(pieces(top).length + last + 1, 0.026, 0.24);
    k.at(
      0,
      0,
      () => {
        [top, bottom].forEach((text, r) => {
          const gap = -0.075;
          const size = Math.min(196, (196 * (r ? 470 : 430)) / Math.max(1, k.row(text, 196, { gap, faces: faces[r] }).width));
          k.row(text, size, { gap, faces: faces[r] }).letters.forEach((l, i) => {
            const n = order++;
            const from = n * apart;
            const e = pop(q, from, 0.12, 1.4);
            if (q <= from) return;
            const raised = r === 1 && i === last && last > 1;
            const side = l.x < 0 ? -1 : 1;
            k.put(l.t, l.x + (raised ? 14 : 0) + side * (1 - e) * 210, (r ? 142 : 0) + (raised ? -32 : (chance(n + 5) - 0.5) * 26) + (1 - e) * (r ? 40 : -40), size * (raised ? 1.12 : 1), faces[r](i), {
              rot: (chance(n + 40) - 0.5) * 0.16 + (1 - e) * 0.5 * side,
              skew: (1 - out(q, from, 0.1)) * -1.1 * side,
              sx: mix(2.3, 1, out(q, from, 0.1)) * (raised ? 1 : 0.94),
              sy: mix(0.35, 1, out(q, from, 0.12)),
            });
          });
        });
      },
      { sx: track(q, [0, 1], [end * 0.8, 1.05], [end, 1.2]) },
    );
  },

  balls(k, q, { text, word = "" }, end) {
    const rows = lines(text);
    const [upper, lower] = rows;
    const r = Math.min(41, 300 / Math.max(upper.length + 1, lower.length, 1));
    const floor = 34;
    const whirl = into(q, end - 0.21, 0.21, 2.4);
    const zoom = track(q, [0, 1.16], [0.3, 1.04], [0.7, 0.84], [end - 0.2, 0.8]) * (1 + whirl * 0.25);
    k.at(
      0,
      mix(430, 0, out(q, 0, 0.15, 3)),
      () => {
        const px = clamp(k.hw / 450, 0.72, 1.5);
        const py = clamp(k.hh / 322, 0.85, 1.6);
        k.folder(322 * px, -178 * py, 170, {});
        k.folder(-420 * px, 50 * py, 158, { sx: pop(q, 0.42, 0.14) || 0.001, sy: pop(q, 0.42, 0.14) || 0.001 });
        k.folder(-150 * px, 230 * py, 126, { sx: pop(q, 0.08, 0.14) || 0.001, sy: pop(q, 0.08, 0.14) || 0.001 });
        if (word) {
          k.selection(word, -290 * px, -146 * py, k.fit(word, 66, 190), q - 0.34);
          k.selection(word, 318 * px, 190 * py, k.fit(word, 48, 140), q - 0.54);
        }
        const place = (letter: string, i: number, n: number, up: boolean) => {
          const id = i + (up ? 0 : 31);
          const middle = i - (n - 1) / 2;
          // Loose, floating.
          const lx = middle * r * 2.35 + (chance(id + 1) - 0.5) * r * 1.2;
          const ly = (up ? -r * 2.2 : r * 1.5) + (chance(id + 2) - 0.5) * r * 1.7 - Math.sin(q * 5 + id) * 4;
          // Resting in the pile. The upper row lies in the dents of the lower one.
          const odd = up && (n - lower.length) % 2 === 0 ? r : 0;
          let x = middle * r * 2 + odd;
          let y = up ? floor - r * 1.76 : floor;
          const from = 0.2 + chance(id + 3) * 0.07 + (up ? 0.05 : 0);
          const fall = clamp((q - from) / 0.13);
          const land = q - from - 0.13;
          y = mix(ly, y, fall * fall) - (land > 0 ? Math.abs(Math.sin(land * 22)) * 20 * Math.exp(-land * 15) : 0);
          let rot = mix((chance(id + 4) - 0.5) * 1.2, (chance(id + 6) - 0.5) * 0.7, fall);
          x = mix(lx, x, fall);
          // The last ball on top loses its balance and rolls away.
          if (up && i === n - 1 && n > 1) {
            const go = q - 0.5;
            if (go > 0) {
              const far = mix(x, (Math.max(lower.length, n) / 2) * 2 * r + r * 2.6, out(go, 0, 0.36, 2.2));
              const edge = ((lower.length - 1) / 2) * 2 * r;
              const over = clamp((far - edge) / (r * 2));
              rot += (far - x) / r / 2;
              y = far <= edge ? y : floor - r * 1.76 * Math.sqrt(Math.max(0, 1 - over * over));
              x = far;
            }
          }
          k.at(
            x,
            y,
            () => {
              k.ctx.fillStyle = k.look.ink;
              k.ctx.beginPath();
              k.ctx.arc(0, 0, r * 0.985, 0, TAU);
              k.ctx.fill();
              k.put(letter, 0, r * 0.31, Math.min(r * 0.86, (r * 1.5) / Math.max(0.1, k.wide(letter))), "sans", { color: k.look.bright });
            },
            { rot },
          );
        };
        lower.forEach((l, i) => place(l, i, lower.length, false));
        upper.forEach((l, i) => place(l, i, upper.length, true));
      },
      { sx: zoom, rot: -whirl * 2.1 },
    );
  },

  rings(k, q, { text, label = "" }, end) {
    const zoom = track(q, [0, 1.75], [0.16, 1.18], [0.32, 1.08], [end - 0.12, 0.96], [end, 0.74]);
    k.at(
      0,
      0,
      () => {
        const spin = -2.6 * (1 - out(q, 0, 0.34, 3.4));
        k.rings(text, 236, 100, (n) => spin * (1 + n * 0.22) + (n % 2 ? 1 : -1) * (0.7 + n * 1.1 + q * (0.34 - n * 0.02)), zoom);
        k.key(0, 0, 300 * pop(q, 0.01, 0.16, 1.2), track(q, [0, -150], [0.14, -34], [0.34, -16], [end - 0.1, 6], [end, 18]), { label, rot: track(q, [0, -0.6], [0.16, -0.12], [end, 0.02]) });
      },
      { sx: zoom },
    );
  },

  assemble(k, q, { word, badge = "", stamp = "" }, end) {
    const FIT: Face[] = ["outline", "sans", "black", "sans", "serifItalic", "slant", "pixel", "sans"];
    const list = pieces(word);
    const face = (i: number) => (i === 0 && list.length > 1 && !joins(word) ? "outline" : pick(FIT, i));
    const size = Math.min(164, (164 * 430) / Math.max(1, k.row(word, 164, { gap: -0.055, faces: face }).width));
    const { letters, width } = k.row(word, size, { gap: -0.055, faces: face });
    const wave = pop(q, 0.41, 0.12, 2.2);
    const wide = 1 + 0.1 * pop(q, 0.66, 0.12, 2);
    k.at(
      -70 * into(q, end - 0.08, 0.08, 2),
      34,
      () => {
        letters.forEach((l, i) => {
          const n = letters.length;
          // The second and the last come first, then the rest.
          const from = i === 1 || i === n - 1 ? 0 : 0.045 + ((i * 7) % 5) * 0.022;
          if (q < from) return;
          const e = out(q, from, 0.11, 3);
          const big = i % 3 === 2 ? 2.4 : 1.25;
          const skew = i === n - 1 ? -1.7 * (1 - e) : 0;
          k.put(l.t, l.x * wide + (1 - e) * (i % 2 ? -60 : 70), size * 0.34 + (1 - e) * 30 + pick([14, -6, 30, 2, -26, 8], i) * wave * (n > 2 ? 1 : 0.4) * (size / 150), size, face(i), {
            rot: pick([-0.3, 0.06, 0.24, -0.24, -0.2, 0.16], i) * wave + (1 - e) * (i % 2 ? -0.5 : 0.4),
            sx: mix(big, 1, e) * (i === n - 1 ? mix(1.6, 1, e) : 1),
            sy: mix(big * (i === n - 1 ? 0.4 : 1), 1, e),
            skew,
          });
        });
        const side = fromRight(word) ? -1 : 1;
        if (q > 0.12) {
          const e = pop(q, 0.12, 0.14);
          // It swings around its glass, not its middle.
          k.at(
            side * (Math.min(64, width * 0.2) - width / 2) * wide,
            -size * 0.74 - (1 - e) * 60 - 14 * wave,
            () => {
              const glass = 210;
              k.thing("lens", 0, glass * 0.222, glass, 0, { rot: -0.6 });
            },
            { rot: side * track(q, [0.12, 1.3], [0.2, 2.5], [0.26, 3.14], [0.33, 4], [0.43, 4.9], [0.64, 4.75], [0.74, 3.95], [end, 3.8]), sx: mix(0.5, 1, e) * track(q, [0.64, 1], [0.74, 0.8]), sy: mix(0.5, 1, e) },
          );
        }
        if (badge && q > 0.42) {
          const b = pop(q, 0.42, 0.12, 2.6);
          k.at(
            side * width * 0.03,
            -size * 0.62 - 12 * (wide - 1) * 10,
            () => {
              disc(k, 48);
              k.put(badge, 0, 19, k.fit(badge, 56, 66), "sans", { color: k.look.paper });
            },
            { sx: b, rot: into(q, end - 0.1, 0.1, 1.5) * 0.7 },
          );
        }
        if (stamp && q > 0.66) {
          k.at(
            side * width * 0.24 * wide,
            size * 0.56,
            () => {
              const { ctx, look } = k;
              ctx.beginPath();
              ctx.arc(0, 0, 43, 0, TAU);
              ctx.fillStyle = look.paper;
              ctx.fill();
              ctx.lineWidth = 5;
              ctx.strokeStyle = look.ink;
              ctx.stroke();
              k.put(stamp, 0, 13, k.fit(stamp, 38, 62), "sans");
            },
            { sx: mix(1.9, 1, out(q, 0.66, 0.08)), rot: mix(-0.5, -0.04, out(q, 0.66, 0.1)) },
          );
        }
      },
      { sx: track(q, [0, 1.04], [0.4, 1], [0.7, 0.98], [end, 0.92]) },
    );
  },

  build(k, q, { start, object = "rook", word }) {
    const size = k.fit(word || start, 126, 570, "sans", -0.045);
    const y = size * 0.33;
    const typed = pieces(word);
    const begun = pieces(start);
    const back = fromRight(word || start) ? -1 : 1;
    if (q < 0.36 || !word) {
      // The start of the word, then the braces open to its side.
      const open = out(q, 0.2, 0.07, 3);
      const brace = k.wide("{") * size;
      const room = size * 0.62 * pop(q, 0.2, 0.13, 1.2);
      const { letters, width } = k.row(start, size, { gap: mix(0.02, -0.045, out(q, 0.06, 0.16)) });
      const all = width + (size * 0.08 + brace * 2 + room) * open;
      const x = back * (-all / 2 + width / 2);
      letters.forEach((l, i) => {
        const from = i * 0.02;
        const e = pop(q, from, 0.09, 1.3);
        if (q >= from) k.put(l.t, x + l.x, y + (1 - e) * 60, size, "sans", { sx: mix(1.35, 1, e), sy: mix(1.35, 1, e) });
      });
      if (q > 0.2) {
        const left = back * (-all / 2 + width + size * 0.08 * open + brace / 2);
        const right = left + back * (brace + room);
        k.put(back > 0 ? "{" : "}", left, y - size * 0.02, size, "sans");
        k.put(back > 0 ? "}" : "{", right, y - size * 0.02, size, "sans");
        k.thing(object, (left + right) / 2, -2, size * 1.18 * pop(q, 0.21, 0.12, 1.6), track(q, [0.2, 0], [0.36, 1]), { rot: track(q, [0.2, -0.35], [0.28, 0.05], [0.36, 0.12]) });
      }
      return;
    }
    // The rest arrives one letter at a time, each with a little room that closes behind it.
    const have = word.startsWith(start) ? begun.length : 0;
    const apart = every(typed.length - have, 0.04, 0.2);
    const count = Math.min(typed.length, have + 1 + Math.floor((q - 0.36) / apart));
    const shown = joins(word) ? typed.slice(0, count).join(" ") : typed.slice(0, count).join("");
    const { letters } = k.row(shown, size, { gap: -0.045 });
    const done = 0.36 + apart * (typed.length - have);
    const zoom = track(q, [done, 1], [done + 0.16, 0.97]);
    letters.forEach((l, i) => {
      const since = q - 0.36 - (i - have) * apart;
      const push = i >= have ? (1 - out(since, 0, 0.06, 2)) * size * 0.24 : 0;
      k.put(l.t, (l.x + back * push) * zoom, y, size * zoom, "sans");
    });
  },

  smear(k, q, { word, emoji = "" }, end) {
    const leave = emoji ? 0.19 : end - 0.08;
    if (word && q < leave + 0.09) {
      const size = k.fit(word, 222, 590, "slant", -0.05);
      const width = k.row(word, size, { face: "slant", gap: -0.05 }).width + size * 0.5;
      const height = size * 1.1;
      const COLS = 12;
      const ROWS = 9;
      if (q > 0.115 && q < leave) k.line(word, 0, size * 0.36, size, { face: "slant", gap: -0.05 });
      else
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const order = ((ROWS - r) / ROWS) * 0.55 + (c / COLS) * 0.3 + chance(r * 13 + c) * 0.15;
          const come = clamp((q / 0.09) * 1.7 - order * 1.2);
          const go = clamp(((q - leave) / 0.09) * 1.7 - (1.05 - order) * 1.2);
          if (come <= 0 || go >= 1) continue;
          const shift = (1 - out(come, 0, 1, 2)) * (chance(r * 7 + 3) * 130 + 20) - go * (chance(r * 5 + 9) * 170 + 30);
          k.ctx.save();
          k.ctx.beginPath();
          k.ctx.rect(-width / 2 + (c * width) / COLS + shift, -height / 2 + (r * height) / ROWS, width / COLS + 0.6, height / ROWS + 0.6);
          k.ctx.clip();
          k.line(word, shift, size * 0.36, size, { face: "slant", gap: -0.05 });
          k.ctx.restore();
        }
      }
    }
    if (emoji && q > 0.21) {
      k.at(0, 0, () => k.put(emoji, 0, 50, 140, "sans"), { sx: mix(0.55, 1, pop(q, 0.21, 0.07, 2)) * mix(1, 1.1, clamp((q - 0.27) / 0.08)) });
    }
  },

  symbols(k, q, { symbols, object }, end) {
    const { slot, count } = symbolSlots(symbols, object, end);
    const i = Math.floor(q / slot);
    if (i < count) {
      const e = out(q - i * slot, 0, 0.05, 2);
      k.put(symbols[i], 0, 29, k.fit(symbols[i], 84, 420), "sans", { color: i % 2 ? k.look.bright : k.look.ink, sx: mix(1.12, 1, e) });
      return;
    }
    if (!object) return;
    const p = q - count * slot;
    const open = pop(p, 0, 0.09, 2);
    const x = mix(14, 84, open);
    k.put("{", -x, 26, 84);
    k.put("}", x, 26, 84);
    k.thing(object, 0, 0, 178 * mix(0.15, 1, pop(p, 0, 0.1, 1.6)), track(p, [0, 0], [0.35, 1]), { rot: track(p, [0, 0.9], [0.09, 0.22], [0.2, 0.05], [0.35, -0.1]) });
  },

  script(k, q, { words, label = "" }) {
    const [one = "", two = "", three = ""] = words;
    const back = fromRight(one) ? -1 : 1;
    const S = 148;
    const w1 = k.wide(one, "black") * S;
    const w2 = k.wide(two, "hand") * S * 1.08;
    const w3 = k.wide(three, "black") * S;
    const key = label ? 126 : 0;
    const gap = 14;
    const top = w1 + (two ? w2 + gap : 0);
    const low = key + (three ? w3 + (key ? gap : 0) : 0);
    const scale = Math.min(1, 540 / Math.max(top, low, 1));
    const pair = two ? out(q, 0.27, 0.12) : 0;
    const both = low ? out(q, 0.56, 0.12) : 0;
    const y1 = mix(48, -26, both);
    const y2 = y1 + 142;
    k.at(
      0,
      0,
      () => {
        // The first is poured in from the side.
        const wide = mix(2.3, 1, out(q, 0.0, 0.2, 3));
        const x1 = back * mix(0, -top / 2 + w1 / 2, pair);
        wipe(k, x1 - (back * w1) / 2, y1 - S * 1.1, w1 * wide * 1.15 * back * out(q, 0, 0.16, 2), S * 1.7, () => k.put(one, x1 + (back * w1 * (wide - 1)) / 2, y1, S, "black", { sx: wide, sy: 1 }));
        // The second is written.
        if (two && q > 0.27) {
          const x2 = back * (top / 2 - w2 / 2);
          wipe(k, x2 - back * w2 * 0.62, y1 - S * 1.3, back * w2 * 1.3 * clamp((q - 0.27) / 0.22), S * 2.1, () => k.put(two, x2, y1 - 6, S * 1.08, "hand", { rot: -0.09 * back }));
        }
        if (label && q > 0.58) k.key(back * (-low / 2 + key / 2), y2 - 48, 200 * pop(q, 0.58, 0.12, 1.6), track(q, [0.58, 70], [0.7, 14], [0.94, 2]), { label, rot: track(q, [0.58, 0.8], [0.7, 0.05], [0.94, 0.12]) });
        if (three && q > 0.66) {
          const e = out(q, 0.66, 0.1, 3);
          k.put(three, back * (low / 2 - w3 / 2), y2 + (1 - e) * 60, S, "black", { sy: mix(1.9, 1, e) });
        }
      },
      { sx: scale },
    );
  },

  orbit(k, q, { text }, end) {
    const wide = clamp(Math.hypot(k.hw, k.hh) / 500, 1, 1.5);
    const near = track(q, [0, 380], [0.07, 262], [0.2, 222], [end - 0.13, 178], [end, 88]);
    const far = track(q, [0, 1000], [0.07, 560], [0.2, 470], [end - 0.13, 400], [end, 200]) * wide;
    for (const [r, w, off] of [
      [far, track(q, [0, 330], [0.12, 232], [end - 0.13, 200], [end, 92]), 0.42],
      [near, track(q, [0, 150], [0.12, 96], [end - 0.13, 80], [end, 44]), 0],
    ]) {
      for (let i = 0; i < 6; i++) {
        const a = off + (i / 6) * TAU + q * 0.72;
        const facing = Math.sin(a + 0.6);
        k.folder(Math.cos(a) * r, Math.sin(a) * r * 0.86, w, { lean: 0.075 * Math.cos(a * 1 + 1) - 0.02, sx: 1 - 0.08 * Math.abs(facing), shade: clamp(facing * 0.5 + 0.35) * 1.1 });
      }
    }
    const s = track(q, [0, 1.35], [0.08, 1.04], [end - 0.12, 0.86], [end, 0.66]);
    k.at(
      0,
      0,
      () => {
        const { ctx } = k;
        const size = k.fit(text, 30, 250);
        const width = Math.max(150, (joins(text) ? k.wide(text) * size : k.row(text, size, { gap: -0.03 }).width) + 84);
        const back = fromRight(text) ? -1 : 1;
        ctx.fillStyle = "#d8d4d3";
        ctx.beginPath();
        ctx.roundRect(-width / 2, -29, width, 58, 29);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(back * (-width / 2 + 2), -4);
        ctx.quadraticCurveTo(back * (-width / 2 + 2), 24, back * (-width / 2 - 13), 31);
        ctx.quadraticCurveTo(back * (-width / 2 + 12), 34, back * (-width / 2 + 30), 24);
        ctx.fill();
        if (joins(text)) k.put(text, 0, size * 0.33, size);
        else k.line(text, 0, size * 0.33, size, { gap: -0.03 });
      },
      { sx: s },
    );
  },

  blocks(k, q, { letters }, end) {
    const list = pieces(letters).slice(0, 4);
    if (!list.length) return;
    const { ctx, look } = k;
    const spread = out(q, 0.02, 0.17, 3) * (1 - into(q, end - 0.17, 0.13, 1.6));
    const shrink = track(q, [end - 0.14, 1], [end - 0.045, 0.42]);
    const size = 172 * mix(0.96, 1, out(q, 0, 0.1));
    const turn = track(q, [0, -0.5], [0.16, -0.12], [end - 0.12, 0.42], [end, 0.6]);
    if (q > end - 0.045) return;
    k.at(
      track(q, [0, 40], [0.16, 24], [end - 0.12, -30], [end, 0]),
      track(q, [0, 0], [end, 14]),
      () => {
        for (let echo = 6; echo >= 0; echo--) {
          list.forEach((t, i) => {
            const a = -Math.PI * 0.75 + (i / list.length) * TAU + turn;
            const grow = 1 + echo * 0.46 * spread;
            const reach = 122 * (1 + echo * 0.86 * spread);
            const s = size * grow;
            const x = Math.cos(a) * reach;
            const y = Math.sin(a) * reach;
            const dark = i % 2 === 0;
            ctx.fillStyle = dark ? look.ink : i % 4 === 1 ? look.paper : look.bright;
            ctx.fillRect(x - s / 2, y - s / 2, s, s);
            const wide = Math.max(0.2, k.wide(t, "black"));
            // Every letter fills its tile, whatever its shape.
            const h = s * 0.92;
            k.put(t, x, y + h * 0.355, h, "black", { color: dark ? look.bright : look.ink, sx: Math.min(1.5, (s * 0.8) / (wide * h)), sy: 1 });
          });
        }
      },
      { sx: shrink },
    );
  },

  keys(k, q, { letters, word }, end) {
    const list = pieces(letters);
    if (q < 0.25 || !word) {
      const step = Math.min(118, 560 / Math.max(1, list.length));
      const back = fromRight(letters) ? -1 : 1;
      list.forEach((t, i) => {
        const from = i * every(list.length, 0.045, 0.1);
        const e = pop(q, from, 0.11, 1.7);
        const x = back * (i - (list.length - 1) / 2) * step;
        k.key(x, (i % 2 ? 22 : -20) + (1 - e) * 46, step * 1.62 * mix(0.5, 1, e), track(q, [0, i % 2 ? 80 : -80], [0.12, i % 2 ? -26 : 20], [0.25, i % 2 ? -14 : 8]), { label: t, rot: (i % 2 ? 0.2 : -0.16) + (1 - e) * (i % 2 ? 1.2 : -1.2), alpha: q >= from ? 1 : 0 });
      });
      return;
    }
    const p = q - 0.25;
    const size = k.fit(word, 80, 460, "black", -0.05);
    k.row(word, size, { face: "black", gap: -0.05 }).letters.forEach((l, i) => {
      const hop = Math.abs(Math.sin(p * 13 - i * 0.55)) * 15 * Math.exp(-p * 5);
      const e = track(p, [0, 1.2], [0.06, 1], [end - 0.32, 1], [end - 0.25, 1.14]);
      k.put(l.t, l.x * e, size * 0.33 - hop, size * e, "black", { rot: Math.sin(p * 13 - i * 0.55) * 0.05 * Math.exp(-p * 6) });
    });
  },

  huge(k, q, { word }, end) {
    if (q > end - 0.045) return;
    const list = pieces(word);
    const n = list.length;
    const wide = clamp(k.hw / 440, 0.62, 1.5);
    const S = Math.min(470, (470 * 3.6) / Math.max(1, n)) * Math.min(1.15, Math.max(wide, 0.72));
    const e = out(q, 0, 0.12, 3);
    const FOUR = [
      [-306, -96, 0.3, 0.78],
      [-128, 96, 0.12, 0.19],
      [128, -112, -0.32, -0.46],
      [306, 100, 0.5, 0.62],
    ];
    const back = fromRight(word) ? -1 : 1;
    k.at(
      0,
      0,
      () =>
        list.forEach((t, i) => {
          const [x, y, a, b] = n === 4 ? FOUR[i] : [(i - (n - 1) / 2) * (n < 4 ? 600 / n : 640 / (n - 1)), n < 2 ? 0 : (i % 2 ? 1 : -1) * (n > 5 ? 46 : 98), 0, (chance(i + 2) - 0.5) * 1.1 * (joins(word) ? 0.3 : 1)];
          const size = Math.min(S, S / Math.max(1, k.wide(t, "black") * 0.8), n === 4 ? S : ((900 / n) * wide) / Math.max(0.5, k.wide(t, "black")));
          k.put(t, back * x * wide, y + size * 0.3, size, "black", { rot: mix(a, b, out(q, 0, 0.35, 3)) });
        }),
      { sx: mix(0.5, 1, e) * mix(1, 1.07, q / end) * (1 + into(q, end - 0.13, 0.1, 3) * 0.5) },
    );
  },

  tags(k, q, { before, word, tags }, end) {
    const S = 80;
    const wb = k.wide(before, "serifItalic") * S * 1.12;
    const loose = track(q, [0.2, -0.05], [0.33, 0.07], [0.46, -0.01], [0.56, 0.05], [0.68, -0.03]);
    const { letters, width } = k.row(word, S, { gap: loose });
    const back = fromRight(before + word) ? -1 : 1;
    const gap = track(q, [0.2, 80], [0.33, 30], [0.46, 12], [0.6, 24]);
    const all = wb + gap + width;
    const come = out(q, 0.21, 0.12, 3);
    const fit = Math.min(1, 520 / all);
    const zoom = fit * track(q, [0, 0.9], [0.3, 0.98], [0.62, 0.98], [0.86, 1.3], [1.02, 1.27], [end, 0.86]);
    k.at(
      0,
      0,
      () => {
        const bx = back * mix(0, -all / 2 + wb / 2, come);
        k.put(before, bx, 30, S * 1.12, "serifItalic", { sx: q < 0.21 ? 1 + 0.03 * Math.sin(q * 30) : 1 });
        const wx = back * (all / 2 - width / 2);
        if (q > 0.21) for (const l of letters) k.put(l.t, wx + l.x + back * (1 - come) * 190, 28, S, "sans");
        const at = [
          [31, -53],
          [58, 44],
          [-94, 62],
          [-73, -44],
          [82, 0],
          [-128, 2],
          [-26, 2],
          [-24, 76],
        ];
        const spread = clamp(width / 290, 0.8, 1.5);
        tags.forEach((text, i) => {
          const from = 0.37 + i * every(tags.length, 0.048, 0.38);
          if (q < from) return;
          const [x, y] = at[i % at.length];
          const round = Math.floor(i / at.length);
          tag(k, text, wx + x * spread + (round ? (chance(i) - 0.5) * 120 : 0), y + (round ? (chance(i + 9) - 0.5) * 90 : 0), 0.95 * pop(q, from, 0.09, 1.9));
        });
      },
      { sx: zoom },
    );
  },

  title(k, q, { title, line = "" }) {
    const settle = 0.34;
    const n = pieces(title).length;
    const face = (i: number): Face => {
      if (q > settle + (i / Math.max(1, n)) * 0.03) return "black";
      const beat = Math.floor(q / 0.075 + i * 0.37);
      return FACES[Math.floor(chance(beat * 17 + i * 5) * FACES.length)];
    };
    const size = k.fit(title, 84, 520, "black", -0.055);
    for (const l of k.row(title, size, { gap: -0.055, faces: face }).letters.map((l, i) => ({ ...l, f: face(i) }))) k.put(l.t, l.x, 12, size, l.f);
    if (line) {
      const under = k.row(title, size, { face: "black", gap: -0.055 }).width;
      const small = clamp((under * 0.97) / Math.max(0.1, k.row(line, 1, { gap: -0.03 }).width), 11, 24);
      if (joins(line)) k.put(line, 0, 12 + small * 1.45, small);
      else k.line(line, 0, 12 + small * 1.2, small, { gap: -0.03 });
    }
  },

  lines(k, q, { lines: list }) {
    const size = Math.min(20, ...list.map((l) => k.fit(l, 20, 600, "sans", -0.03)));
    list.forEach((l, i) => {
      if (q < i * 0.035) return;
      const y = (i - (list.length - 1) / 2) * size * (joins(l) ? 1.5 : 1.02) + size * 0.33;
      if (joins(l)) k.put(l, 0, y, size);
      else k.line(l, 0, y, size, { gap: -0.03 });
    });
  },

  credit(k, q, { lines: list }, end) {
    const e = pop(q, 0, 0.16, 1.5);
    k.key(0, -34, 270 * mix(0.6, 1, e), track(q, [0, -70], [0.16, -8], [end * 0.45, 12], [end * 0.6, 24], [end, 34]), { photo: k.look.photos[0], label: "", rot: mix(-0.4, 0, out(q, 0, 0.2)) });
    const at = Math.min(list.length - 1, Math.floor((q / end) * list.length));
    const text = list[at];
    if (!text) return;
    const size = k.fit(text, 22, 560, "sans", -0.03);
    const s = mix(1.08, 1, out(q - (at * end) / list.length, 0, 0.06));
    if (joins(text)) k.put(text, 0, 112, size, "sans", { sx: s });
    else k.at(0, 106, () => k.line(text, 0, 7, size, { gap: -0.03 }), { sx: s });
  },
};

/** The two rows of balls: at the new line, or at the space nearest the middle, or halfway. */
function lines(text: string): [string[], string[]] {
  const clean = text.trim();
  let cut = clean.indexOf("\n");
  if (cut < 0) {
    const goal = clean.length * 0.45;
    for (let i = 0; i < clean.length; i++) if (clean[i] === " " && (cut < 0 || Math.abs(i - goal) < Math.abs(cut - goal))) cut = i;
  }
  const split = (t: string) => pieces(t).filter((l) => l.trim());
  if (cut < 0) return [[], split(clean)];
  return [split(clean.slice(0, cut)), split(clean.slice(cut + 1))];
}

export function symbolSlots(symbols: string[], object: KineticObject | undefined, end: number) {
  const count = symbols.length;
  return { count, slot: count ? (object ? end * 0.52 : end) / count : 1 };
}

function disc(k: Kit, r: number) {
  k.ctx.fillStyle = k.look.ink;
  k.ctx.beginPath();
  k.ctx.arc(0, 0, r, 0, TAU);
  k.ctx.fill();
}

/** Shows only what lies in a box that may grow to either side. */
function wipe(k: Kit, x: number, y: number, w: number, h: number, draw: () => void) {
  if (Math.abs(w) < 0.5) return;
  k.ctx.save();
  k.ctx.beginPath();
  k.ctx.rect(Math.min(x, x + w), y, Math.abs(w), h);
  k.ctx.clip();
  draw();
  k.ctx.restore();
}

function tag(k: Kit, text: string, x: number, y: number, s: number) {
  k.at(
    x,
    y,
    () => {
      const { ctx } = k;
      const size = 25;
      const width = (joins(text) ? k.wide(text) * size : k.row(text, size, { gap: -0.02 }).width) + 50;
      ctx.fillStyle = "rgb(40 38 41 / 0.95)";
      ctx.beginPath();
      ctx.roundRect(-width / 2, -30, width, 60, 6);
      ctx.moveTo(-8, -29.5);
      ctx.lineTo(0, -38);
      ctx.lineTo(8, -29.5);
      ctx.fill();
      if (joins(text)) k.put(text, 0, 9, size, "light", { color: "#ffffff" });
      else k.line(text, 0, 8, size, { gap: -0.02, color: "#ffffff" });
    },
    { sx: s },
  );
}

/** Draws one moment of one scene: `q` is seconds into it, at its usual length. */
export function drawScene(ctx: CanvasRenderingContext2D, look: Look, scene: KineticScene, q: number) {
  const k = new Kit(ctx, look);
  const end = STEPS[scene.scene] * NOTE;
  let paper = scene.scene === "balls" || scene.scene === "rings" ? look.bright : look.paper;
  if (scene.scene === "symbols") {
    const { slot, count } = symbolSlots(scene.symbols, scene.object, end);
    const i = Math.floor(q / slot);
    if (i < count && i % 2) paper = look.ink;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, look.width, look.height);
  ctx.translate(look.width / 2, look.height / 2);
  ctx.scale(k.unit, k.unit);
  (SCENES[scene.scene] as Draw<KineticSceneName>)(k, q, scene as never, end);
}
