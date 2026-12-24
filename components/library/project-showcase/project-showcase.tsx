"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn } from "../_lib/cn";

export interface ProjectShowcaseProps {
  /**
   * Eight pictures: addresses, or your own elements sized to fill their box. They
   * go two by two: top left, top right, bottom left, bottom right. With fewer,
   * they are used again.
   */
  pictures: ReactNode[];
  /** The word that starts on the left. */
  first?: string;
  /** The word that starts on the right. */
  second?: string;
  /** Colour of the background. */
  color?: string;
  /** Colour of the words. */
  onColor?: string;
  /** Size of the words, as a percentage of the shorter side. A long word is made to fit. */
  wordSize?: number;
  /** Thickness of the words, from 100 to 900. */
  wordWeight?: number;
  /** Space between the letters, in em. */
  tracking?: number;
  /** Distance between the two lines. 1 is as designed. */
  lineGap?: number;
  /** Space between the words and the sides, as a percentage of the width. */
  margin?: number;
  /** Roundness of the pictures, as a percentage of the shorter side. */
  radius?: number;
  /** How black and white the pictures are, from 0 to 1. */
  grayscale?: number;
  /** How long the pictures take to arrive, in ms. */
  enter?: number;
  /** How long the first change of places takes, in ms. */
  swap?: number;
  /** How long the second change of places takes, in ms. */
  turn?: number;
  /** How long the pictures take to go, in ms. */
  leave?: number;
  /** How long each picture takes to fade in or out, in ms. */
  fade?: number;
  /** How long each arrangement stands still, in ms. */
  hold?: number;
  /** How long only the words show at the end, in ms. */
  rest?: number;
  /** Start again at the end. When off, it stops on the last arrangement. */
  loop?: boolean;
  /** Play only while the block is on screen. */
  startInView?: boolean;
  /** Drive it yourself: the moment to show, in ms. */
  time?: number;
  className?: string;
}

/** When each move begins, in ms. The words set off for the second change before the pictures have settled. */
export function projectShowcaseTimeline({ enter = 1000, swap = 780, turn = 980, leave = 555, hold = 0, rest = 210 } = {}) {
  const swapAt = enter + 10 + hold;
  const turnAt = swapAt + swap * 0.878 + hold;
  const leaveAt = turnAt + turn + 60 + hold;
  const restAt = leaveAt + leave;
  return { swapAt, turnAt, leaveAt, restAt, total: Math.round(restAt + rest) };
}

/** Where a picture is in each of the five arrangements: left, top, width and height, in percent of the frame. */
type Place = [x: number, y: number, w: number, h: number];
/** The part of a move something takes, from 0 to 1. */
type Span = [from: number, to: number];

interface Slot {
  /** As it appears, the three arrangements, and as it goes. */
  places: [Place, Place, Place, Place, Place];
  /** When it moves, within each of the four moves. */
  moves: [Span, Span, Span, Span];
  /** When it starts to fade in, as a share of the first move, and out, as a share of the last. */
  fades: [number, number];
}

const WHOLE: Span = [0, 1];
const EARLY: Slot["moves"] = [[0.02, 0.775], WHOLE, [0.102, 0.908], WHOLE];
const LATE: Slot["moves"] = [[0.115, 0.87], [0.068, 0.936], [0.102, 0.908], WHOLE];

/** The pictures go in pairs, and the two of a pair touch at a corner. */
const SLOTS: Slot[] = [
  // top left
  { places: [[0, 17.83, 15.2, 20.27], [0, 4.72, 15.2, 20.27], [0, 4.72, 20.82, 27.76], [0, 5.86, 20.82, 27.76], [0, 20.92, 9.52, 12.7]], moves: LATE, fades: [0.065, 0.49] },
  { places: [[15.2, 2.93, 10, 13.33], [15.2, 24.99, 10, 13.33], [20.82, 32.48, 4.39, 5.86], [20.82, 0, 4.39, 5.86], [9.52, 0, 15.69, 20.92]], moves: LATE, fades: [0.27, 0.43] },
  // top right
  { places: [[61.11, 20.11, 11.4, 8.3], [61.11, 4.6, 32.69, 23.81], [49.57, 4.6, 32.69, 23.81], [49.57, 1.02, 11.78, 8.58], [49.57, 24.42, 11.78, 8.58]], moves: EARLY, fades: [0.167, 0.24] },
  { places: [[28.42, 28.41, 32.69, 23.81], [49.6, 28.41, 11.51, 8.38], [82.26, 28.41, 11.51, 8.38], [61.35, 8.95, 32.69, 23.81], [77.84, 12.37, 32.69, 23.81]], moves: EARLY, fades: [0.245, 0.6] },
  // bottom left
  { places: [[5.01, 94.83, 6.59, 5.49], [5.01, 81.73, 21.92, 18.27], [5.01, 69.15, 21.92, 18.27], [26.17, 66.3, 6.62, 5.52], [26.17, 77.5, 6.62, 5.52]], moves: LATE, fades: [0.44, 0.15] },
  { places: [[11.6, 66.42, 21.31, 28.41], [26.93, 69.11, 9.46, 12.62], [26.93, 87.42, 9.46, 12.62], [5.01, 71.82, 21.16, 28.21], [5.01, 57.7, 21.16, 28.21]], moves: LATE, fades: [0.11, 0.49] },
  // bottom right
  { places: [[60.45, 56.29, 18.12, 15.1], [58.09, 61.42, 35.04, 29.2], [58.09, 70.75, 35.04, 29.2], [58.09, 89.86, 14.16, 11.8], [94.46, 89.86, 14.16, 11.8]], moves: LATE, fades: [0.17, 0.34] },
  { places: [[78.57, 71.39, 21.43, 28.57], [93.13, 90.62, 6.87, 9.16], [93.13, 61.59, 6.87, 9.16], [72.25, 61.11, 21.56, 28.75], [36.3, 61.11, 21.56, 28.75]], moves: LATE, fades: [0.065, 0.24] },
];

/** Which side each word is on (0 left, 1 right), and how far from the middle, in em. */
const WORDS = [
  { sides: [0, 0.985, 0.985, 0, 0], lines: [-0.465, -0.43, 0.405, 0.405, -0.465] },
  { sides: [1, 0, 0, 1, 1], lines: [0.465, 0.455, -0.38, -0.38, 0.465] },
];
const WORD_MOVES: Slot["moves"] = [WHOLE, [0.141, 0.869], WHOLE, WHOLE];

// People who ask for less motion get the last arrangement, standing still.
const STILL = "(prefers-reduced-motion: reduce)";
const prefersStill = () => window.matchMedia(STILL).matches;
function watchMotion(onChange: () => void) {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Everything moves on one curve: (0.5, 0, 0.05, 1). */
function ease(p: number) {
  if (p <= 0 || p >= 1) return clamp(p);
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i++) {
    const s = (low + high) / 2;
    const x = 3 * (1 - s) ** 2 * s * 0.5 + 3 * (1 - s) * s * s * 0.05 + s ** 3;
    if (x < p) low = s;
    else high = s;
  }
  return 3 * (1 - low) * low * low + low ** 3;
}

/**
 * Presents a project: two words change sides and lines while eight pictures,
 * paired corner to corner, trade places and sizes around them. It ends as it
 * began, so it loops without a seam. Every frame is worked out from the time.
 */
export function ProjectShowcase({
  pictures,
  first = "NEW",
  second = "PROJECT",
  color = "#ffffff",
  onColor = "#001713",
  wordSize = 13,
  wordWeight = 400,
  tracking = -0.03,
  lineGap = 1,
  margin = 5,
  radius = 0,
  grayscale = 0,
  enter = 1000,
  swap = 780,
  turn = 980,
  leave = 555,
  fade = 150,
  hold = 0,
  rest = 210,
  loop = true,
  startInView = true,
  time,
  className,
}: ProjectShowcaseProps) {
  const root = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const controlled = time !== undefined;
  const { swapAt, turnAt, leaveAt, total } = projectShowcaseTimeline({ enter, swap, turn, leave, hold, rest });
  const end = loop ? total : leaveAt;

  const [inView, setInView] = useState(false);
  const [clock, setClock] = useState(0);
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
      setClock((t) => (loop ? (t + passed) % end : Math.min(t + passed, end)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, loop, end]);

  // The longer word is measured in whatever font it ends up in, so it can be kept inside the frame. In em.
  const [longest, setLongest] = useState(Math.max(first.length, second.length, 1) * 0.62);
  useBrowserLayoutEffect(() => {
    const el = ruler.current;
    if (!el) return;
    const measure = () => {
      const next = el.offsetWidth / parseFloat(getComputedStyle(el).fontSize) - tracking;
      if (next > 0.1) setLongest(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [first, second, wordWeight, tracking]);

  const t = still ? leaveAt : Math.max(0, controlled ? time : clock);
  const starts = [0, swapAt, turnAt, leaveAt];
  const lengths = [enter, swap, turn, leave];
  /** How far along each of the four moves is, for something that takes these parts of them. */
  const progress = (moves: Slot["moves"]) => moves.map(([from, to], i) => ease((t - starts[i] - from * lengths[i]) / Math.max(1, (to - from) * lengths[i])));
  /** One number on its way through the five arrangements. */
  const along = (values: number[], done: number[]) => done.reduce((sum, p, i) => sum + (values[i + 1] - values[i]) * p, values[0]);

  const picture = (source: ReactNode) =>
    typeof source === "string" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={source} alt="" draggable={false} className="block size-full object-cover" />
    ) : (
      source
    );

  const type: CSSProperties = { fontWeight: wordWeight, letterSpacing: `${tracking}em` };

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden", className)} style={{ background: color, color: onColor, containerType: "size" }}>
      {/* measured, never seen */}
      <div ref={ruler} aria-hidden className="invisible absolute left-0 top-0 w-max whitespace-pre text-[200px] leading-none" style={type}>
        <div>{first}</div>
        <div>{second}</div>
      </div>

      {pictures.length > 0 &&
        SLOTS.map(({ places, moves, fades }, i) => {
          const done = progress(moves);
          const [x, y, w] = [0, 1, 2].map((side) =>
            along(
              places.map((place) => place[side]),
              done,
            ),
          );
          const inAt = fades[0] * enter;
          const outAt = leaveAt + fades[1] * leave;
          const seen = clamp((t - inAt) / Math.max(1, Math.min(fade, enter - inAt))) * (1 - clamp((t - outAt) / Math.max(1, Math.min(fade, (1 - fades[1]) * leave))));
          // Laid out at its largest and scaled down from there, so it moves smoothly and stays sharp.
          const [, , width, height] = places.reduce((a, b) => (b[2] > a[2] ? b : a));
          const scale = w / width;
          return (
            <div
              key={i}
              className="absolute left-0 top-0 origin-top-left overflow-hidden"
              style={{
                width: `${width}%`,
                height: `${height}%`,
                transform: `translate(${x.toFixed(4)}cqw, ${y.toFixed(4)}cqh) scale(${scale.toFixed(5)})`,
                opacity: seen,
                visibility: seen > 0 ? undefined : "hidden",
                borderRadius: radius > 0 ? `${(radius / scale).toFixed(3)}cqmin` : undefined,
                filter: grayscale > 0 ? `grayscale(${grayscale})` : undefined,
              }}
            >
              {picture(pictures[i % pictures.length])}
            </div>
          );
        })}

      <h2
        aria-label={`${first} ${second}`}
        className="absolute inset-0 whitespace-pre leading-none"
        style={{ ...type, fontSize: `min(${wordSize}cqmin, ${100 - margin * 2}cqw / ${Math.max(0.1, longest).toFixed(4)})` }}
      >
        {WORDS.map(({ sides, lines }, i) => {
          const done = progress(WORD_MOVES);
          const side = along(sides, done);
          return (
            <span
              key={i}
              aria-hidden
              className="absolute block"
              style={{
                left: `${(margin + (100 - margin * 2) * side).toFixed(4)}%`,
                top: "49.8%",
                // the space after the last letter is not part of the word
                transform: `translate(calc(${(-100 * side).toFixed(4)}% + ${(tracking * side).toFixed(4)}em), ${(along(lines, done) * lineGap - 0.5).toFixed(4)}em)`,
              }}
            >
              {i === 0 ? first : second}
            </span>
          );
        })}
      </h2>
    </div>
  );
}
