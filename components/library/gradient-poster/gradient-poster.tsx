"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn } from "../_lib/cn";

export interface GradientPosterProps {
  /** The headline. It comes and goes word by word. A new line in the text is a new line on the poster. */
  title: string;
  /** The columns at the bottom, each a list of lines under a rule. */
  columns?: string[][];
  /** The colours of the gradient, from top to bottom. As many as you like. */
  colors?: string[];
  /** Your own photo or film in place of the gradient: an address, or an element sized to fill its box. */
  picture?: ReactNode;
  /** Colour of the background. */
  paper?: string;
  /** Colour of the words and the rules. */
  ink?: string;
  /** Size of the gradient, as a percentage of its own. */
  gradientSize?: number;
  /** Moves the gradient sideways and down, as a percentage of the frame. */
  gradientX?: number;
  gradientY?: number;
  /** Turns the gradient, in degrees. */
  gradientAngle?: number;
  /** How soft its edges are. 1 is as designed, 0 is sharp. */
  softness?: number;
  /** How much grain there is, from 0 to 1, and how coarse. It shows on the colours, not on pure black or white. */
  grain?: number;
  grainSize?: number;
  /** How far the gradient wanders while it plays. It ends where it began. 0 stands still. */
  wander?: number;
  /** The typeface of all the words, and how thick they are. */
  font?: string;
  weight?: number;
  /** Set everything in capitals. */
  uppercase?: boolean;
  /** Size of the headline and of the columns. These and the sizes below are percentages of the shorter side. Words that are too long are made to fit. */
  titleSize?: number;
  textSize?: number;
  /** Space between the letters, in em. */
  tracking?: number;
  /** Distance between the lines of the headline, as a share of its size. */
  leading?: number;
  margin?: number;
  /** Space between the columns. */
  gap?: number;
  /** Thickness of the rules. */
  rule?: number;
  /** Time between one word of the headline and the next, in ms. */
  wordEvery?: number;
  /** How long before the first column starts, in ms. */
  delay?: number;
  /** Time between one column and the next, and between one line and the next, in ms. */
  columnEvery?: number;
  lineEvery?: number;
  /** How long a rule takes to draw, and a line to rise, in ms. */
  draw?: number;
  rise?: number;
  /** How long the finished poster stays, in ms. */
  stay?: number;
  /** How quickly it all leaves, in ms. With 0 it does not leave. */
  leave?: number;
  /** How long only the gradient shows before it starts again, in ms. */
  rest?: number;
  loop?: boolean;
  /** Play only while the block is on screen. */
  startInView?: boolean;
  /** Drive it yourself: the moment to show, in ms. */
  time?: number;
  className?: string;
}

const linesOf = (title: string) =>
  title
    .split("\n")
    .map((line) => line.split(/\s+/).filter(Boolean))
    .filter((line) => line.length > 0);

const NO_COLUMNS: string[][] = [];

/** When each part comes and goes, in ms. */
export function gradientPosterTimeline({
  title = "",
  columns = NO_COLUMNS,
  wordEvery = 150,
  delay = 100,
  columnEvery = 200,
  lineEvery = 100,
  draw = 800,
  rise = 600,
  stay = 1710,
  leave = 400,
  rest = 310,
} = {}) {
  const words = linesOf(title).flat().length;
  const wordsAt = Array.from({ length: words }, (_, i) => i * wordEvery);
  const columnsAt = columns.map((_, i) => delay + i * columnEvery);
  const settledAt = Math.max(0, ...wordsAt, ...columns.map((lines, i) => columnsAt[i] + Math.max(draw, (lines.length - 1) * lineEvery + rise)));
  const leaveAt = settledAt + stay;

  // Everything leaves faster than it came. The last line of a column goes first.
  const pace = leave / 400;
  const wordsOut = wordsAt.map((_, i) => leaveAt + (275 + i * 50) * pace);
  const columnsOut = columns.map((_, i) => leaveAt + i * 100 * pace);
  const goneAt = leave > 0 ? Math.max(leaveAt, ...wordsOut, ...columns.map((lines, i) => columnsOut[i] + Math.max(480, (lines.length - 1) * 50 + 300) * pace)) : leaveAt;
  return { wordsAt, columnsAt, settledAt, leaveAt, wordsOut, columnsOut, pace, goneAt, total: Math.max(1, Math.round(goneAt + (leave > 0 ? rest : 0))) };
}

// People who ask for less motion get the finished poster, standing still.
const STILL = "(prefers-reduced-motion: reduce)";
const prefersStill = () => window.matchMedia(STILL).matches;
function watchMotion(onChange: () => void) {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const part = (t: number, at: number, length: number) => (length > 0 ? Math.min(1, Math.max(0, (t - at) / length)) : t >= at ? 1 : 0);
const slowDown = (p: number) => 1 - (1 - p) ** 3;
const speedUp = (p: number) => p ** 3;

/** A square of grey noise, the same one every time, so the grain stands still from frame to frame. */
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
const never = () => () => {};

/** The gradient is two soft shapes, a wide one and a smaller, sharper one near its top. Middle, radii, angle and blur, in percent. */
const SHAPES = [
  [-0.8, 5.6, 23.6, 29.4, 30.1, 7.2],
  [4.6, -12.2, 19.5, 15.9, -6.1, 4.6],
];
/** Both are coloured by the same run of colours, between these two heights. */
const TOP = -27.1;
const BOTTOM = 44.8;

// Arabic letters join, so they are not pulled together, and the lines need more air.
const joins = (text: string) => /[\u0600-\u08ff]/.test(text);
const fromRight = (text: string) => /^[^A-Za-z\u00c0-\u024f\u0370-\u052f]*[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/.test(text);

/**
 * A poster that plays: a soft, grainy gradient, a headline that lands word by
 * word, and columns that rise from under rules as they are drawn. Then it all
 * leaves the way it came. Every frame is worked out from the time.
 */
export function GradientPoster({
  title,
  columns = NO_COLUMNS,
  colors = ["#f02fa5", "#fc6e73", "#ffc4a3", "#ffbe44"],
  picture,
  paper = "#ffffff",
  ink = "#000000",
  gradientSize = 100,
  gradientX = 0,
  gradientY = 0,
  gradientAngle = 0,
  softness = 1,
  grain = 0.21,
  grainSize = 0.14,
  wander = 0,
  font,
  weight = 400,
  uppercase = true,
  titleSize = 11.1,
  textSize = 2.96,
  tracking = -0.02,
  leading = 0.8,
  margin = 9.26,
  gap = 7.4,
  rule = 0.185,
  wordEvery = 150,
  delay = 100,
  columnEvery = 200,
  lineEvery = 100,
  draw = 800,
  rise = 600,
  stay = 1710,
  leave = 400,
  rest = 310,
  loop = true,
  startInView = true,
  time,
  className,
}: GradientPosterProps) {
  const root = useRef<HTMLDivElement>(null);
  const controlled = time !== undefined;
  const lines = linesOf(title);
  const { wordsAt, columnsAt, settledAt, wordsOut, columnsOut, pace, total } = gradientPosterTimeline({ title, columns, wordEvery, delay, columnEvery, lineEvery, draw, rise, stay, leave, rest });

  const [inView, setInView] = useState(false);
  const [clock, setClock] = useState(0);
  const noise = useSyncExternalStore(never, grainTile, () => "");
  // Someone driving it frame by frame gets the movement as designed, whatever the device prefers.
  const calm = useSyncExternalStore(watchMotion, prefersStill, () => false);
  const still = calm && !controlled;
  const playing = !controlled && !still && (inView || !startInView);

  useEffect(() => {
    if (controlled || !root.current) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 });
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
      setClock((t) => (loop ? (t + passed) % total : Math.min(t + passed, total)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, loop, total]);

  // Words that are too long are set smaller: first the columns, until no line runs into the next one, then the headline, in the room that is left.
  const words = [title, ...columns.map((column) => column.join("\n"))].join("\n\n");
  useBrowserLayoutEffect(() => {
    const frame = root.current;
    if (!frame) return;
    const shrink = (name: string, over: () => number) => {
      let size = 1;
      frame.style.setProperty(name, "1");
      for (let i = 0; i < 12; i++) {
        const by = over();
        if (by <= 1.002 || size < 0.05) break;
        size *= Math.min(0.99, 1 / by);
        frame.style.setProperty(name, size.toFixed(4));
      }
    };
    const fit = () => {
      const block = frame.querySelector<HTMLElement>("[data-columns]");
      const heading = frame.querySelector<HTMLElement>("[data-title]");
      const edge = (margin / 100) * Math.min(frame.clientWidth, frame.clientHeight);
      const between = ((gap / 100) * Math.min(frame.clientWidth, frame.clientHeight)) * 0.7;
      if (block)
        shrink("--fit-text", () => {
          const last = block.children.length - 1;
          const wide = Array.from(block.children).map((column, i) =>
            Math.max(0, ...Array.from(column.querySelectorAll<HTMLElement>("[data-line]")).map((line) => line.offsetWidth / Math.max(1, column.clientWidth + (i < last ? between : 0)))),
          );
          return Math.max(...wide, block.offsetHeight / Math.max(1, frame.clientHeight * 0.45));
        });
      if (heading) {
        const room = frame.clientHeight - edge * 2 - (block ? block.offsetHeight + edge * 0.5 : 0);
        shrink("--fit-title", () => Math.max(heading.scrollWidth / Math.max(1, heading.clientWidth), Math.sqrt(heading.offsetHeight / Math.max(1, room))));
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(frame);
    // A font that arrives late changes the width of the words.
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [words, font, weight, uppercase, titleSize, textSize, tracking, leading, margin, gap, rule]);

  const t = still ? settledAt : Math.max(0, controlled ? time : clock);
  const leaves = leave > 0;
  const rtl = fromRight(title || columns.flat().join(""));

  // One slow round, back to where it started.
  const round = (t / total) * 2 * Math.PI;
  const driftX = wander * Math.sin(round);
  const driftY = wander * (Math.cos(round) - 1);
  const run = colors.length > 1 ? colors : [colors[0] ?? "transparent", colors[0] ?? "transparent"];
  const scale = gradientSize / 100;
  const cq = (n: number) => `${(n * scale).toFixed(4)}cqmin`;

  const before = lines.map((_, i) => lines.slice(0, i).flat().length);
  const type = (text: string, spaced: number): CSSProperties => (joins(text) ? { lineHeight: 1.25 } : { lineHeight: spaced, letterSpacing: `${tracking}em` });

  return (
    <div
      ref={root}
      dir={rtl ? "rtl" : "ltr"}
      className={cn("relative isolate overflow-hidden", uppercase && "uppercase", className)}
      style={{ background: paper, color: ink, containerType: "size", fontFamily: font, fontWeight: weight }}
    >
      {picture ? (
        <div className="absolute inset-0">
          {typeof picture === "string" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picture} alt="" draggable={false} className="block size-full object-cover" />
          ) : (
            picture
          )}
        </div>
      ) : (
        <div
          aria-hidden
          className="absolute size-0"
          style={{ left: `${50 + gradientX}%`, top: `${50 + gradientY}%`, transform: `translate(${driftX.toFixed(4)}cqmin, ${driftY.toFixed(4)}cqmin) rotate(${gradientAngle}deg)` }}
        >
          {SHAPES.map(([x, y, rx, ry, angle, blur]) => (
            <div
              key={angle}
              className="absolute rounded-[50%]"
              style={{
                left: cq(x - rx),
                top: cq(y - ry),
                width: cq(rx * 2),
                height: cq(ry * 2),
                transform: `rotate(${angle}deg)`,
                // The shape is turned, its colours still run straight down.
                background: `linear-gradient(${180 - angle}deg, ${run.map((color, i) => `${color} calc(50% + ${cq(TOP + ((BOTTOM - TOP) * i) / (run.length - 1) - y)})`).join(", ")})`,
                filter: softness > 0 ? `blur(${cq(blur * softness)})` : undefined,
              }}
            />
          ))}
        </div>
      )}
      {grain > 0 && noise && <div aria-hidden className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ backgroundImage: noise, backgroundSize: `${(TILE * grainSize).toFixed(3)}cqmin`, opacity: grain }} />}

      {lines.length > 0 && (
        <div
          data-title=""
          className="absolute"
          style={{ insetInline: `${margin}cqmin`, top: `${margin}cqmin`, fontSize: `calc(${titleSize}cqmin * var(--fit-title, 1))`, paddingTop: joins(title) ? undefined : "0.18em", ...type(title, leading) }}
        >
          {lines.map((line, i) => (
            <span key={i} className="block">
              {line.map((word, j) => {
                const n = before[i] + j;
                const here = t >= wordsAt[n] && (!leaves || still || t < wordsOut[n]);
                return (
                  <span key={j}>
                    {j > 0 && " "}
                    <span className="inline-block" style={{ opacity: here ? 1 : 0 }}>
                      {word}
                    </span>
                  </span>
                );
              })}
            </span>
          ))}
        </div>
      )}

      {columns.length > 0 && (
        <div
          data-columns=""
          className="absolute grid"
          style={{
            insetInline: `${margin}cqmin`,
            bottom: `${margin}cqmin`,
            columnGap: `${gap}cqmin`,
            gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
            fontSize: `calc(${textSize}cqmin * var(--fit-text, 1))`,
          }}
        >
          {columns.map((column, i) => {
            const drawn = slowDown(part(t, columnsAt[i], draw));
            const wiped = leaves && !still ? speedUp(part(t, columnsOut[i] + 80 * pace, 400 * pace)) : 0;
            const width = wiped > 0 ? 1 - wiped : drawn;
            return (
              <div key={i} className="min-w-0">
                {/* It is drawn from the start of the line and wiped away from there too. */}
                <div aria-hidden style={{ height: `${rule}cqmin`, marginBottom: "0.53em", background: ink, transformOrigin: wiped > 0 !== rtl ? "right" : "left", transform: `scaleX(${width.toFixed(5)})` }} />
                {column.map((line, j) => {
                  const risen = slowDown(part(t, columnsAt[i] + j * lineEvery, rise));
                  const sunk = leaves && !still ? speedUp(part(t, columnsOut[i] + (column.length - 1 - j) * 50 * pace, 300 * pace)) : 0;
                  const down = Math.max(1 - risen, sunk);
                  return (
                    // Open at the sides, so a line may be a little longer than its rule.
                    <div key={j} className="whitespace-nowrap" style={{ ...type(line, 1), clipPath: "inset(-0.1em -100cqw)" }}>
                      <span data-line="" className="inline-block" style={{ transform: down > 0 ? `translateY(${(down * (joins(line) ? 1.4 : 1.17)).toFixed(4)}em)` : undefined, visibility: down < 1 ? undefined : "hidden" }}>
                        {line}
                      </span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
