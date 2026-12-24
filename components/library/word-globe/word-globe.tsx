"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "../_lib/cn";

export interface WordGlobeProps {
  /** The words on the ball. A new line in the text is a new line on the ball. */
  text: string;
  /** Colour of the background, the ball and the words. */
  paper?: string;
  ball?: string;
  ink?: string;
  /** Width of the ball, as a percentage of the shorter side. */
  ballSize?: number;
  /** The typeface, and how thick it is. */
  font?: string;
  weight?: number;
  /** Size of the words, in degrees around the ball. Words that are too long are made to fit. */
  size?: number;
  /** Space between the letters, in em. */
  tracking?: number;
  /** Distance between the lines, as a share of the size of the words. */
  leading?: number;
  /** From the middle of the words to the middle of the next time they appear, in degrees. */
  spacing?: number;
  /** How far the ball tips back, and how far it leans to the side, in degrees. */
  tilt?: number;
  lean?: number;
  /** How close you stand. 0 is far away, 1 is very near. */
  perspective?: number;
  /** How much the words pale towards the edge, from 0 to 1. */
  fade?: number;
  /** How dark the soft shadow around the ball is, from 0 to 1, and how far it reaches, in times the size of the ball. */
  shadow?: number;
  shadowSize?: number;
  /** How much grain the background has, from 0 to 1. */
  grain?: number;
  /** How long until the words are back where they began, in ms. Longer is slower. */
  turn?: number;
  /** Turn the other way. */
  reverse?: boolean;
  /** Where the words begin, in degrees from the middle. */
  from?: number;
  /** Turn only while the block is on screen. */
  startInView?: boolean;
  /** Drive it yourself: the moment to show, in ms. */
  time?: number;
  /** Pixels drawn for each pixel of the page. The screen's own when left out. */
  pixelRatio?: number;
  className?: string;
}

/** The moment `time` as a place: how many degrees the words stand from the middle. */
export const wordGlobeAngle = (time: number, { turn = 6000, spacing = 160, from = 60, reverse = false } = {}) => from + (((time / Math.max(1, turn)) % 1) * spacing * (reverse ? 1 : -1));

// People who ask for less motion get the ball standing still, with the words in front.
const STILL = "(prefers-reduced-motion: reduce)";
const prefersStill = () => window.matchMedia(STILL).matches;
function watchMotion(onChange: () => void) {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const never = () => () => {};
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const RAD = Math.PI / 180;
// Arabic letters join, so they are not pulled together, and the lines need more air.
const joins = (text: string) => /[\u0600-\u08ff]/.test(text);
const fromRight = (text: string) => /^[^A-Za-z\u00c0-\u024f\u0370-\u052f]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(text);

/** A square of grey noise, the same one every time, so the grain stands still. */
const TILE = 256;
let tile: string | undefined;
function grainTile() {
  if (tile !== undefined) return tile;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TILE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return (tile = "");
  const pixels = ctx.createImageData(TILE, TILE);
  let seed = 7;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = seed >>> 24;
    pixels.data[i + 3] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return (tile = `url(${canvas.toDataURL()})`);
}

/**
 * For every pixel of the ball: which spot of its surface is seen there, and is
 * there ink on it? The words are a ribbon that repeats, and where it ends is
 * always behind the ball.
 */
const SHADER = `#version 300 es
precision highp float;
uniform sampler2D words;
uniform vec3 ball;
uniform vec3 ink;
uniform vec2 area;     // size of the words, in radians
uniform float side;    // of the picture, in pixels
uniform float angle, every, tilt, lean, far, fade;
out vec4 color;

void main() {
  float radius = side * 0.5 - 1.0;
  vec2 p = (gl_FragCoord.xy - side * 0.5) / radius;
  float edge = clamp((1.0 - length(p)) * radius + 0.5, 0.0, 1.0);
  p /= max(1.0, length(p) * 1.0001);

  // Look from the eye, \`far\` away, to the first point of the ball.
  vec2 d = p / sqrt(far * far - 1.0);
  float a = dot(d, d) + 1.0;
  float s = (far - sqrt(max(0.0, far * far - a * (far * far - 1.0)))) / a;
  vec3 at = vec3(d * s, far - s);
  float depth = at.z;

  at.xy = mat2(cos(lean), -sin(lean), sin(lean), cos(lean)) * at.xy;
  at.yz = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * at.yz;
  vec2 place = vec2(atan(at.x, at.z) - angle, asin(clamp(at.y, -1.0, 1.0)));
  vec2 dx = dFdx(place) / area, dy = dFdy(place) / area;
  place.x = mod(place.x + every * 0.5, every) - every * 0.5;

  float written = textureGrad(words, place / area + 0.5, dx, dy).a;
  float pale = fade > 0.0 ? mix(1.0, pow(clamp(depth / 0.62, 0.0, 1.0), 1.5), fade) : 1.0;
  color = vec4(mix(ball, ink, written * pale), 1.0) * edge;
}`;

const NUMBERS = ["side", "angle", "every", "tilt", "lean", "far", "fade"] as const;
type Look = Record<(typeof NUMBERS)[number], number> & { ball: string; ink: string };
interface Words {
  picture: HTMLCanvasElement;
  /** In radians. */
  width: number;
  height: number;
}

/** One drawing machine for every ball on the page: browsers allow only a few. */
let machine: { gl: WebGL2RenderingContext; at: (name: string) => WebGLUniformLocation | null; written: WeakMap<Words, WebGLTexture> } | null | undefined;
function getMachine() {
  if (machine && !machine.gl.isContextLost()) return machine;
  if (machine === null) return null;
  const gl = document.createElement("canvas").getContext("webgl2", { premultipliedAlpha: true, preserveDrawingBuffer: true });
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
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const places = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    return places.get(name)!;
  };
  return (machine = { gl, at, written: new WeakMap() });
}

/** Any CSS colour, as three numbers from 0 to 1. */
const colors = new Map<string, number[]>();
function rgb(color: string) {
  let known = colors.get(color);
  if (!known) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    known = Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3), (n) => n / 255);
    colors.set(color, known);
  }
  return known;
}

function drawBall(target: HTMLCanvasElement, words: Words, look: Look) {
  const { side } = look;
  if (target.width !== side || target.height !== side) target.width = target.height = side;
  const ctx = target.getContext("2d");
  if (!ctx || side < 2) return;
  ctx.clearRect(0, 0, side, side);

  const m = getMachine();
  if (!m) {
    // Without WebGL the words pass by flat.
    const unit = side / 2;
    ctx.save();
    ctx.beginPath();
    ctx.arc(unit, unit, unit - 1, 0, 7);
    ctx.fillStyle = look.ball;
    ctx.fill();
    ctx.clip();
    for (const turn of [-1, 0, 1]) ctx.drawImage(words.picture, unit + (look.angle + turn * look.every - words.width / 2) * unit, unit - (words.height / 2) * unit, words.width * unit, words.height * unit);
    ctx.restore();
    return;
  }

  const { gl, at } = m;
  // Only ever grows, so balls of different sizes do not fight over it.
  if (gl.canvas.width < side) gl.canvas.width = gl.canvas.height = side;
  gl.viewport(0, 0, side, side);
  const known = m.written.get(words);
  if (known) gl.bindTexture(gl.TEXTURE_2D, known);
  else {
    const fresh = gl.createTexture()!;
    m.written.set(words, fresh);
    gl.bindTexture(gl.TEXTURE_2D, fresh);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words.picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    // Keeps the letters sharp where the ball curves away.
    const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
  }
  for (const name of NUMBERS) gl.uniform1f(at(name), look[name]);
  gl.uniform3fv(at("ball"), rgb(look.ball));
  gl.uniform3fv(at("ink"), rgb(look.ink));
  gl.uniform2f(at("area"), words.width, words.height);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.drawImage(gl.canvas, 0, gl.canvas.height - side, side, side, 0, 0, side, side);
}

/** Writes the words flat, large enough for the ball they go on. */
function write({ text, font, ink, size, tracking, leading, spacing, side }: { text: string; font: (px: number) => string; ink: string; size: number; tracking: number; leading: number; spacing: number; side: number }): Words {
  const picture = document.createElement("canvas");
  const ctx = picture.getContext("2d")!;
  const lines = text.split("\n").map((line) => line.trim());
  const joined = joins(text);
  const gap = joined ? 0 : tracking;
  const step = joined ? Math.max(1.2, leading) : leading;

  // Everything is measured in ems first.
  ctx.font = font(100);
  const wide = (line: string) => ctx.measureText(line).width / 100 + Math.max(0, Array.from(line).length - 1) * gap;
  const across = Math.max(0.1, ...lines.map(wide));
  const down = (lines.length - 1) * step + 1.1;
  // The words keep a little room before they come round again, and stay off the poles.
  const em = Math.min(size, (spacing * 0.94) / across, 130 / down) * RAD;

  // Room for accents and tails, and an empty edge all around.
  const width = across + 0.6;
  const height = down + 1.2;
  const px = Math.max(4, Math.min(em * side * 0.62, 4096 / width, 4096 / height));
  picture.width = Math.ceil(width * px);
  picture.height = Math.ceil(height * px);
  ctx.font = font(px);
  ctx.fillStyle = ink;
  ctx.direction = fromRight(text) ? "rtl" : "ltr";
  const spaces = "letterSpacing" in CanvasRenderingContext2D.prototype;
  if (spaces) ctx.letterSpacing = `${gap * px}px`;
  lines.forEach((line, i) => {
    const y = (height / 2 + (i - (lines.length - 1) / 2) * step + (joined ? 0.3 : 0.39)) * px;
    if (spaces || gap === 0) {
      ctx.textAlign = "center";
      // The space after the last letter is not part of the line.
      ctx.fillText(line, (width / 2 + (ctx.direction === "rtl" ? -gap : gap) / 2) * px, y);
      return;
    }
    // Older browsers cannot space letters here, so each is placed on its own.
    ctx.textAlign = "left";
    let before = "";
    Array.from(line).forEach((letter, n) => {
      const x = ctx.measureText(before + letter).width - ctx.measureText(letter).width;
      ctx.fillText(letter, ((width - wide(line)) / 2 + n * gap) * px + x, y);
      before += letter;
    });
  });
  return { picture, width: (picture.width / px) * em, height: (picture.height / px) * em };
}

/**
 * A ball with words around it, turning at an even pace. It is a true ball: the
 * words bend, narrow and pale as they go round the edge. Every frame is worked
 * out from the time, and the last one meets the first.
 */
export function WordGlobe({
  text,
  paper = "#e2e2e2",
  ball = "#ffffff",
  ink = "#111111",
  ballSize = 72,
  font,
  weight = 400,
  size = 23,
  tracking = -0.02,
  leading = 0.79,
  spacing = 160,
  tilt = 7.5,
  lean = 0,
  perspective = 0.14,
  fade = 1,
  shadow = 0.05,
  shadowSize = 1.4,
  grain = 0.12,
  turn = 6000,
  reverse,
  from = 60,
  startInView = true,
  time,
  pixelRatio,
  className,
}: WordGlobeProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const written = useRef<{ key: string; words: Words } | null>(null);
  const controlled = time !== undefined;

  const [inView, setInView] = useState(false);
  const [clock, setClock] = useState(0);
  const [side, setSide] = useState(0);
  const [fonts, setFonts] = useState(0);
  const noise = useSyncExternalStore(never, grainTile, () => "");
  // Someone driving it frame by frame gets the movement as designed, whatever the device prefers.
  const calm = useSyncExternalStore(watchMotion, prefersStill, () => false);
  const still = calm && !controlled;
  const playing = !controlled && !still && (inView || !startInView);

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
      setClock((t) => (t + passed) % Math.max(1, turn));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, turn]);

  useBrowserLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const measure = () => setSide(Math.min(4096, Math.round(el.clientWidth * (pixelRatio ?? window.devicePixelRatio ?? 1))));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pixelRatio]);

  // A font that arrives late is drawn as soon as it is here.
  useEffect(() => {
    if (!root.current || !document.fonts) return;
    let here = true;
    document.fonts.load(`${weight} 40px ${getComputedStyle(root.current).fontFamily}`, text).then(
      (faces) => here && faces.length > 0 && setFonts((n) => n + 1),
      () => {},
    );
    return () => void (here = false);
  }, [font, weight, text]);

  // Arabic is read from the right, so it comes round from the other side.
  const backwards = fromRight(text) !== Boolean(reverse);
  const apart = Math.min(360, Math.max(20, spacing));
  const angle = still ? 0 : wordGlobeAngle(controlled ? time : clock, { turn, spacing: apart, from: backwards ? -from : from, reverse: backwards });

  useBrowserLayoutEffect(() => {
    if (!canvas.current || !root.current || side < 2) return;
    const family = getComputedStyle(root.current).fontFamily;
    const key = [text, family, weight, size, tracking, leading, apart, side, fonts, ink].join("|");
    if (written.current?.key !== key)
      written.current = { key, words: write({ text, font: (px) => `${weight} ${px}px ${family}`, ink, size, tracking, leading, spacing: apart, side }) };
    drawBall(canvas.current, written.current.words, {
      side,
      angle: angle * RAD,
      every: apart * RAD,
      tilt: tilt * RAD,
      lean: lean * RAD,
      far: 1 / Math.min(0.9, Math.max(0.01, perspective)),
      fade,
      ball,
      ink,
    });
  }, [text, weight, font, size, tracking, leading, apart, side, fonts, angle, tilt, lean, perspective, fade, ball, ink]);

  const reach = (ballSize / 2) * shadowSize;
  return (
    <div ref={root} role="img" aria-label={text.replace(/\s+/g, " ").trim()} className={cn("relative isolate overflow-hidden", className)} style={{ background: paper, containerType: "size", fontFamily: font }}>
      {shadow > 0 && shadowSize > 1 && (
        <div
          className="absolute inset-0"
          style={{ background: `radial-gradient(circle at center, rgb(0 0 0 / ${shadow}) ${ballSize / 2}cqmin, rgb(0 0 0 / ${shadow / 2}) ${((ballSize / 2 + reach) / 2).toFixed(3)}cqmin, transparent ${reach.toFixed(3)}cqmin)` }}
        />
      )}
      {grain > 0 && noise && <div className="absolute inset-0 mix-blend-overlay" style={{ backgroundImage: noise, backgroundSize: `${TILE * 0.14}cqmin`, opacity: grain }} />}
      <canvas ref={canvas} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: `${ballSize}cqmin`, height: `${ballSize}cqmin` }} />
    </div>
  );
}
