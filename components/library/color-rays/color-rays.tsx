"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "../_lib/cn";

export interface ColorRaysProps {
  /** The words in the middle. A new line in the text is a new line of the block, and every line is made equally wide. */
  title?: string;
  /** Words that are set at half size beside the others. */
  small?: string[];
  /** A line under the title. */
  note?: string;
  /** Your own mark in place of the words. */
  children?: ReactNode;
  /** The run of colours, from one ray to the next. The first is the calm one, and the last goes over into it. */
  colors?: string[];
  /** How much of the run the first colour holds, from 0 to 0.9. */
  calm?: number;
  /** Another number is another pattern. */
  seed?: number;
  /** How finely the picture is divided around the middle. A whole number, from 1. */
  rays?: number;
  /** How many colours lie side by side. */
  bands?: number;
  /** How much the rays swell and wave on their way out. 0 is dead straight. */
  wave?: number;
  /** How much the rays crowd together on one side. */
  bend?: number;
  /** Turns the picture, in degrees. */
  angle?: number;
  /** Where the rays come from, as a percentage of the frame. */
  x?: number;
  y?: number;
  /** How far the grain scatters the edges of the colours, and how much of it lies over them, from 0 to 1. */
  spray?: number;
  grain?: number;
  /** Size of a grain, as a percentage of the shorter side. */
  grainSize?: number;
  /** How often the grain changes, in times a second. 0 holds it still. */
  grainRate?: number;
  /** Length of the loop, in ms. Longer is slower. */
  duration?: number;
  /** How many times the colours run through in one loop, and how many times the picture turns round. Whole numbers, so the loop has no seam. Negative goes the other way. */
  flow?: number;
  turns?: number;
  /** Colour of the words. */
  ink?: string;
  /** The typeface, how thick it is, and how wide the letters are drawn. 1 is as designed. */
  font?: string;
  weight?: number;
  stretch?: number;
  uppercase?: boolean;
  /** Width of the title and size of the note, as percentages of the shorter side. Words that are too long are made to fit. */
  titleSize?: number;
  noteSize?: number;
  noteWeight?: number;
  /** Space between the letters of the title, in em. */
  tracking?: number;
  /** Space between the lines, as a share of the height of the capitals. */
  gap?: number;
  /** Move only while the block is on screen. */
  startInView?: boolean;
  /** Drive it yourself: the moment to show, in ms. */
  time?: number;
  /** Pixels drawn for each pixel of the page. The screen's own when left out. */
  pixelRatio?: number;
  className?: string;
}

const COLORS = ["#fdeedd", "#fa6496", "#fc5c82", "#ffa05f", "#fcd650", "#b0f06e", "#ecf4d6"];
const SMALL = ["to", "of", "the", "and", "in", "for", "a", "&"];

// People who ask for less motion get the picture standing still.
const STILL = "(prefers-reduced-motion: reduce)";
const prefersStill = () => window.matchMedia(STILL).matches;
function watchMotion(onChange: () => void) {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

// Arabic letters join, so they are not pulled together, and the lines need more air.
const joins = (text: string) => /[\u0600-\u08ff]/.test(text);
const fromRight = (text: string) => /^[^A-Za-z\u00c0-\u024f\u0370-\u052f]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(text);

/* --------------------------------- pattern -------------------------------- */

/** The same row of numbers for the same seed, every time. */
function dice(seed: number) {
  let n = seed >>> 0;
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const TURN = Math.PI * 2;
/** How often each wave goes round the middle, for four rays. */
const ROUND = [0, 1, 2, 3, 1, 2, 0, 3, 1, 2, 4, 1];
const WAVES = ROUND.length;

/**
 * The picture is a sum of waves around the middle. Each goes round a whole
 * number of times and comes back a whole number of times in the loop, so there
 * is no seam anywhere.
 */
function makeWaves(seed: number, rays: number) {
  const roll = dice(Math.round(seed) * 7919 + 7);
  for (let i = 0; i < 3; i++) roll();
  const waves = ROUND.map((times, i) => {
    const side = roll() < 0.5 ? -1 : 1;
    const out = (roll() * 2 - 1) * 2;
    const back = i < 6 ? (i % 2 ? -1 : 1) : Math.floor(roll() * 5) - 2;
    const from = roll() * TURN;
    return { round: side * (times && Math.max(1, Math.round((times * rays) / 4))), out, back, from, height: 1 / (1 + 0.3 * times + 0.3 * Math.abs(back)) };
  });
  const all = Math.sqrt(waves.reduce((sum, w) => sum + w.height ** 2, 0) / 2);
  for (const w of waves) w.height /= all;
  return { waves, bends: [roll() * TURN, roll() * TURN] };
}

/** For every pixel: how high do the waves stand there? The height picks the colour. */
const SHADER = `#version 300 es
precision highp float;
uniform sampler2D run, noise;
uniform vec2 size, middle, shift;
uniform vec4 waves[${WAVES}];  // round, out, from, height
uniform vec2 bends;
uniform float bend, base, turned, cell, spray, grain;
out vec4 color;

void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 p = (at - middle) / min(size.x, size.y);
  float far = dot(p, p);
  float around = atan(p.x, -p.y) - turned;
  float out_ = 0.5 * log(far + 0.01);
  float hold = (far + 0.01) / (far + 0.022);
  around += bend * sin(around + bends.x) + bend * 0.5 * sin(2.0 * around + bends.y);
  float v = base;
  for (int i = 0; i < ${WAVES}; i++) {
    vec4 w = waves[i];
    v += w.w * (w.x == 0.0 ? 1.0 : hold) * cos(w.x * around + w.y * out_ + w.z);
  }
  // Taken before the grain, so the grain stays crisp.
  float dx = dFdx(v), dy = dFdy(v);
  vec2 spot = at / (cell * 256.0) + shift;
  float one = texture(noise, spot).r, two = texture(noise, spot * 0.83 + 0.37).r;
  vec3 c = textureGrad(run, vec2(v + (one - 0.5) * spray, 0.5), vec2(dx, 0), vec2(dy, 0)).rgb;
  c += (two - 0.5) * grain * 0.5 - smoothstep(0.97, 1.0, one * two + 0.06) * grain;
  color = vec4(c, 1);
}`;

const TILE = 256;
const RUN = 1024;

/** Any CSS colours, as one line of pixels that begins again where it ends. */
function drawRun(colors: string[], calm: number) {
  const canvas = document.createElement("canvas");
  canvas.width = RUN;
  canvas.height = 1;
  const ctx = canvas.getContext("2d")!;
  const line = ctx.createLinearGradient(0, 0, RUN, 0);
  const all = colors.length ? colors : COLORS;
  const held = Math.min(0.9, Math.max(0, calm));
  line.addColorStop(0, all[0]);
  all.forEach((color, i) => line.addColorStop(held + ((1 - held) * i) / all.length, color));
  line.addColorStop(1, all[0]);
  ctx.fillStyle = line;
  ctx.fillRect(0, 0, RUN, 1);
  return canvas;
}

/** One drawing machine for every picture on the page: browsers allow only a few. */
let machine: { gl: WebGL2RenderingContext; at: (name: string) => WebGLUniformLocation | null; run: WebGLTexture; key: string } | null | undefined;
function getMachine() {
  if (machine && !machine.gl.isContextLost()) return machine;
  if (machine === null) return null;
  const gl = document.createElement("canvas").getContext("webgl2", { alpha: false, preserveDrawingBuffer: true });
  if (!gl) return (machine = null);
  const program = gl.createProgram()!;
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, "#version 300 es\nin vec2 corner;void main(){gl_Position=vec4(corner,0,1);}"],
    [gl.FRAGMENT_SHADER, SHADER],
  ] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "corner");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return (machine = null);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const places = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name)!;
  };

  // A square of grey noise, the same one every time.
  const roll = dice(7);
  const grey = new Uint8Array(TILE * TILE).map(() => roll() * 256);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, TILE, TILE, 0, gl.RED, gl.UNSIGNED_BYTE, grey);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(at("noise"), 1);
  gl.activeTexture(gl.TEXTURE0);
  const run = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, run);
  gl.uniform1i(at("run"), 0);
  return (machine = { gl, at, run, key: "" });
}

interface Look {
  width: number;
  height: number;
  /** How far into the loop, from 0 to 1, and which grain. */
  part: number;
  step: number;
  colors: string[];
  calm: number;
  seed: number;
  rays: number;
  bands: number;
  wave: number;
  bend: number;
  angle: number;
  x: number;
  y: number;
  spray: number;
  grain: number;
  grainSize: number;
  flow: number;
  turns: number;
}

function drawRays(ctx: CanvasRenderingContext2D, look: Look) {
  const { width, height, part } = look;
  const middle = [(width * look.x) / 100, (height * look.y) / 100] as const;
  const turned = (look.angle / 360 + Math.round(look.turns) * part) * TURN;
  const m = getMachine();
  if (!m) {
    // Without WebGL the run of colours simply goes round.
    const round = ctx.createConicGradient(turned, ...middle);
    const twice = [...look.colors, ...look.colors, look.colors[0]];
    twice.forEach((color, i) => round.addColorStop(i / (twice.length - 1), color));
    ctx.fillStyle = round;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  const { gl, at } = m;
  // Only ever grows, so pictures of different sizes do not fight over it.
  if (gl.canvas.width < width || gl.canvas.height < height) {
    gl.canvas.width = Math.max(gl.canvas.width, width);
    gl.canvas.height = Math.max(gl.canvas.height, height);
  }
  gl.viewport(0, 0, width, height);
  const key = [look.calm, ...look.colors].join("|");
  if (m.key !== key) {
    m.key = key;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drawRun(look.colors, look.calm));
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  }
  const { waves, bends } = makeWaves(look.seed, Math.max(1, Math.round(look.rays)));
  gl.uniform4fv(at("waves"), waves.flatMap((w) => [w.round, w.out * look.wave, w.from + w.back * part * TURN, w.height * look.bands]));
  gl.uniform2f(at("bends"), bends[0] + part * TURN, bends[1] - part * TURN);
  gl.uniform2f(at("size"), width, height);
  gl.uniform2f(at("middle"), ...middle);
  gl.uniform2f(at("shift"), (look.step * 0.618034) % 1, (look.step * 0.414214) % 1);
  gl.uniform1f(at("bend"), look.bend);
  gl.uniform1f(at("base"), 0.5 - Math.round(look.flow) * part);
  gl.uniform1f(at("turned"), turned);
  gl.uniform1f(at("cell"), Math.max(0.5, (Math.min(width, height) * look.grainSize) / 100));
  gl.uniform1f(at("spray"), look.spray);
  gl.uniform1f(at("grain"), look.grain);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.drawImage(gl.canvas, 0, gl.canvas.height - height, width, height, 0, 0, width, height);
}

/* ---------------------------------- words --------------------------------- */

interface Type {
  title: string;
  note: string;
  small: string[];
  ink: string;
  family: string;
  weight: number;
  stretch: number;
  titleSize: number;
  noteSize: number;
  noteWeight: number;
  tracking: number;
  gap: number;
}

/** Between a large word and a small one, for letters of 100 pixels. */
const BETWEEN = 4;

/** The title is a block: every line as wide as the others, the capitals close together. */
function drawWords(ctx: CanvasRenderingContext2D, width: number, height: number, type: Type) {
  const short = Math.min(width, height);
  const spaces = "letterSpacing" in CanvasRenderingContext2D.prototype;
  const set = (weight: number, px: number, tracking: number) => {
    ctx.font = `${weight} ${px}px ${type.family}`;
    if (spaces) ctx.letterSpacing = `${tracking * px}px`;
  };
  ctx.fillStyle = type.ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // Neighbours of the same size are written in one go. Measured for letters of 100 pixels.
  const small = new Set(type.small.map((word) => word.toLowerCase()));
  const lines = type.title
    .split("\n")
    .map((line) => line.split(/\s+/).filter(Boolean))
    .filter((words) => words.length > 0)
    .map((words) => {
      const mixed = words.some((word) => !small.has(word.toLowerCase()));
      const runs: { text: string; scale: number; wide: number }[] = [];
      for (const word of words) {
        const scale = mixed && small.has(word.toLowerCase()) ? 0.5 : 1;
        const last = runs[runs.length - 1];
        if (last?.scale === scale) last.text += ` ${word}`;
        else runs.push({ text: word, scale, wide: 0 });
      }
      const text = words.join(" ");
      const joined = joins(text);
      const tracking = joined ? 0 : type.tracking;
      ctx.direction = fromRight(text) ? "rtl" : "ltr";
      for (const run of runs) {
        set(type.weight, 100, tracking);
        run.wide = (ctx.measureText(run.text).width - tracking * 100) * run.scale * type.stretch;
      }
      const wide = Math.max(1, runs.reduce((sum, run) => sum + run.wide, 0) + (runs.length - 1) * BETWEEN * type.stretch);
      return { runs, wide, tracking, rtl: fromRight(text), up: joined ? 0.95 : 0, down: joined ? 0.35 : 0 };
    });

  set(type.weight, 100, 0);
  const capital = (ctx.measureText("H").actualBoundingBoxAscent || 71) / 100;
  let block = 0;
  let em: number[] = [];
  if (lines.length) {
    const across = Math.min((type.titleSize / 100) * short, width * 0.92);
    em = lines.map((line) => across / line.wide);
    // A very short line does not tower over the others.
    const least = Math.min(...em);
    em = em.map((n) => Math.min(n, least * 2.5) * 100);
    const tall = () => em.reduce((sum, n, i) => sum + n * ((lines[i].up || capital) + lines[i].down) + (i ? type.gap * capital * n : 0), 0);
    const fit = Math.min(1, (height * (type.note ? 0.66 : 0.86)) / tall());
    em = em.map((n) => n * fit);
    block = tall();
  }

  let y = (height - block) / 2;
  lines.forEach((line, i) => {
    const size = em[i];
    if (i) y += type.gap * capital * size;
    y += size * (line.up || capital);
    const whole = (line.wide * size) / 100;
    let x = (width - whole) / 2;
    for (const run of line.rtl ? [...line.runs].reverse() : line.runs) {
      const wide = (run.wide * size) / 100;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(type.stretch, 1);
      ctx.direction = line.rtl ? "rtl" : "ltr";
      set(type.weight, size * run.scale, line.tracking);
      ctx.fillText(run.text, 0, 0);
      ctx.restore();
      x += wide + (BETWEEN * type.stretch * size) / 100;
    }
    y += size * line.down;
  });

  if (!type.note) return;
  ctx.direction = fromRight(type.note) ? "rtl" : "ltr";
  set(type.noteWeight, 100, 0);
  const px = Math.min((type.noteSize / 100) * short, ((width * 0.92) / Math.max(1, ctx.measureText(type.note).width)) * 100);
  set(type.noteWeight, px, 0);
  ctx.textAlign = "center";
  ctx.fillText(type.note, width / 2, lines.length ? y + px * 0.55 + px * capital : (height + px * capital) / 2);
}

/**
 * Rays of colour that stream out from behind a title, breathing slowly, with
 * the grain of an old print. Every frame is worked out from the time, and the
 * last one meets the first.
 */
export function ColorRays({
  title = "",
  small = SMALL,
  note = "",
  children,
  colors = COLORS,
  calm = 0.17,
  seed = 8,
  rays = 4,
  bands = 0.55,
  wave = 0.38,
  bend = 0.5,
  angle = 0,
  x = 50,
  y = 50,
  spray = 0.08,
  grain = 0.14,
  grainSize = 0.2,
  grainRate = 10,
  duration = 8000,
  flow = 0,
  turns = 0,
  ink = "#1b1718",
  font,
  weight = 900,
  stretch = 1.2,
  uppercase = true,
  titleSize = 51,
  noteSize = 5.9,
  noteWeight = 500,
  tracking = -0.03,
  gap = 0.1,
  startInView = true,
  time,
  pixelRatio,
  className,
}: ColorRaysProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const controlled = time !== undefined;
  const length = Math.max(1, duration);

  const [inView, setInView] = useState(false);
  const [clock, setClock] = useState(0);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const [fonts, setFonts] = useState(0);
  // Someone driving it frame by frame gets the movement as designed, whatever the device prefers.
  const calmer = useSyncExternalStore(watchMotion, prefersStill, () => false);
  const playing = !controlled && !calmer && (inView || !startInView);

  useEffect(() => {
    if (controlled || !root.current) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.05 });
    io.observe(root.current);
    return () => io.disconnect();
  }, [controlled]);

  // Its own clock, when nobody else is driving. It picks up where it stopped.
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const passed = Math.max(0, now - last);
      last = now;
      setClock((t) => (t + passed) % length);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, length]);

  useBrowserLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const { clientWidth: w, clientHeight: h } = el;
      const ratio = Math.min(pixelRatio ?? window.devicePixelRatio ?? 1, 4096 / Math.max(1, w, h));
      setSize([Math.round(w * ratio), Math.round(h * ratio)]);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pixelRatio]);

  // A font that arrives late is drawn as soon as it is here.
  const words = uppercase ? title.toLocaleUpperCase() : title;
  useEffect(() => {
    if (!root.current || !document.fonts) return;
    let here = true;
    const { fontFamily } = getComputedStyle(root.current);
    Promise.all([document.fonts.load(`${weight} 40px ${fontFamily}`, words || "a"), document.fonts.load(`${noteWeight} 40px ${fontFamily}`, note || "a")]).then(
      (faces) => here && faces.flat().length > 0 && setFonts((n) => n + 1),
      () => {},
    );
    return () => void (here = false);
  }, [font, weight, noteWeight, words, note]);

  const t = Math.max(0, controlled ? time : clock) % length;
  const own = children !== undefined && children !== null && children !== false;

  useBrowserLayoutEffect(() => {
    const el = canvas.current;
    const [width, height] = size;
    if (!el || !root.current || width < 2 || height < 2) return;
    if (el.width !== width || el.height !== height) {
      el.width = width;
      el.height = height;
    }
    const ctx = el.getContext("2d");
    if (!ctx) return;
    drawRays(ctx, { width, height, part: t / length, step: Math.floor((t / 1000) * grainRate), colors: colors.length ? colors : COLORS, calm, seed, rays, bands, wave, bend, angle, x, y, spray, grain, grainSize, flow, turns });
    if (!own) drawWords(ctx, width, height, { title: words, note, small, ink, family: getComputedStyle(root.current).fontFamily, weight, stretch, titleSize, noteSize, noteWeight, tracking, gap });
  }, [size, t, length, grainRate, colors, calm, seed, rays, bands, wave, bend, angle, x, y, spray, grain, grainSize, flow, turns, own, words, note, small, ink, font, fonts, weight, stretch, titleSize, noteSize, noteWeight, tracking, gap]);

  const label = [title, note].join(" ").replace(/\s+/g, " ").trim();
  return (
    <div ref={root} className={cn("relative isolate overflow-hidden", className)} style={{ background: colors[0], fontFamily: font }}>
      <canvas ref={canvas} data-motion-whole={own ? undefined : ""} {...(own || !label ? { "aria-hidden": true } : { role: "img", "aria-label": label })} className="absolute inset-0 size-full" />
      {own && <div className="absolute inset-0 grid place-items-center">{children}</div>}
    </div>
  );
}
