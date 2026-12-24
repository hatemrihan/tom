"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn } from "../_lib/cn";

export interface CollectionTeaserProps {
  /** The photo: an address, or your own element sized to fill its box (a film, a framework's image). */
  image: ReactNode;
  /** The same photo with only the person left in it, on a clear background. It stands in front of the name. */
  cutout?: ReactNode;
  /** Describes the photo to people who cannot see it. */
  alt?: string;
  /** Set as wide as the frame. Rises in letter by letter. */
  name?: string;
  /** The two labels the photo pushes apart. */
  left?: string;
  right?: string;
  /** The two labels in the bottom corners. */
  bottomLeft?: string;
  bottomRight?: string;
  /** Colour of the background. */
  color?: string;
  /** Colour of the name and the labels. */
  onColor?: string;
  /** Colour of the bottom labels once the photo is behind them. */
  onPhoto?: string;
  /** Thickness of the name, from 100 to 900. */
  nameWeight?: number;
  /** Size of the labels, as a percentage of the shorter side. */
  labelSize?: number;
  /** Height of the photo while it is small, as a percentage of the frame. */
  photoSize?: number;
  /** How black and white the photo is, from 0 to 1. */
  grayscale?: number;
  /** How long only the labels show first, in ms. */
  delay?: number;
  /** How long the name takes to rise, in ms. */
  rise?: number;
  /** How long the photo takes to open, in ms. */
  open?: number;
  /** How long the photo stays small, in ms. */
  hold?: number;
  /** How long the photo takes to fill the frame, in ms. */
  fill?: number;
  /** How long it all stays at the end, in ms. */
  rest?: number;
  loop?: boolean;
  /** Play only while the block is on screen. */
  startInView?: boolean;
  /** Drive it yourself: the moment to show, in ms. */
  time?: number;
  className?: string;
}

/** When each part begins, in ms. The photo starts to open while the name is still rising. */
export function collectionTeaserTimeline({ delay = 180, open = 1200, hold = 0, fill = 1600, rest = 800 } = {}) {
  const openAt = delay + 220;
  const fillAt = openAt + open + hold;
  const restAt = fillAt + fill;
  return { nameAt: delay, openAt, fillAt, restAt, total: restAt + rest };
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

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (p: number) => (p >= 1 ? 1 : 1 - 2 ** (-10 * Math.max(0, p)));
const easeInOut = (p: number) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2);
/** Quick to open and slow to settle: the curve (0.27, 0, 0.1, 1). */
function easeOpen(p: number) {
  if (p <= 0 || p >= 1) return clamp(p);
  let low = 0;
  let high = 1;
  for (let i = 0; i < 20; i++) {
    const s = (low + high) / 2;
    const x = 3 * (1 - s) ** 2 * s * 0.27 + 3 * (1 - s) * s * s * 0.1 + s ** 3;
    if (x < p) low = s;
    else high = s;
  }
  return 3 * (1 - low) * low * low + low ** 3;
}

/** Space around everything, as a percentage of the shorter side. */
const MARGIN = 2;
/** Room for round letters, which reach a little past the flat ones. In em. */
const OVER = 0.03;
/** Room under the baseline for letters with tails. In em. */
const TAIL = 0.26;
/** Letters sit closer together than usual. In em. */
const TIGHT = -0.035;
/** The tallest the name may get, as a percentage of the frame's height. */
const TALLEST = 26;

/** Joined scripts rise as one piece, because taking them apart would break the word. */
const lettersOf = (name: string) => (/[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Devanagari}]/u.test(name) ? [name] : Array.from(name));

/**
 * A fashion teaser: the name rises in letter by letter, the photo opens in the
 * middle and pushes two labels apart, then it grows to fill the frame and the
 * person steps in front of the name. Every frame is worked out from the time.
 */
export function CollectionTeaser({
  image,
  cutout,
  alt = "",
  name = "TOM",
  left = "FW26",
  right = "Collection",
  bottomLeft = "",
  bottomRight = "",
  color = "#ffffff",
  onColor = "#000000",
  onPhoto = "#ffffff",
  nameWeight = 900,
  labelSize = 2,
  photoSize = 49,
  grayscale = 1,
  delay = 180,
  rise = 1400,
  open = 1200,
  hold = 0,
  fill = 1600,
  rest = 800,
  loop = true,
  startInView = true,
  time,
  className,
}: CollectionTeaserProps) {
  const root = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLSpanElement>(null);
  const controlled = time !== undefined;
  const { nameAt, openAt, fillAt, total } = collectionTeaserTimeline({ delay, open, hold, fill, rest });
  const letters = lettersOf(name);
  // Capitals and figures are cut right at the baseline. Anything else may reach below it.
  const tail = /[^\p{Lu}\p{N}\s.&'’!-]/u.test(name) ? TAIL : 0;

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
      setClock((t) => (loop ? (t + passed) % total : Math.min(t + passed, total)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, loop, total]);

  // The name is measured once at a known size, in whatever font it ends up in, and set to fit from that. In em.
  const [type, setType] = useState({ width: letters.length * 0.7, top: 0.15, cap: 0.71 });
  useBrowserLayoutEffect(() => {
    const el = ruler.current;
    if (!el) return;
    const measure = () => {
      const capital = el.lastElementChild as HTMLElement;
      const size = parseFloat(getComputedStyle(el).fontSize);
      const next = { width: capital.offsetLeft / size, top: capital.offsetTop / size, cap: capital.offsetHeight / size };
      if (next.width > 0 && next.cap > 0) setType((old) => (old.width === next.width && old.top === next.top && old.cap === next.cap ? old : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [name, nameWeight]);

  const t = still ? total : Math.max(0, controlled ? time : clock);

  const opened = easeOpen((t - openAt) / Math.max(1, open));
  const grown = easeInOut(clamp((t - fillAt) / Math.max(1, fill)));

  // The photo is always laid out as large as the frame. A window opens onto it, and it grows from behind.
  const span = (small: number) => (small + (100 - small) * grown) * opened;
  const inset = (small: number) => `${((100 - span(small)) / 2).toFixed(3)}%`;
  const photo: CSSProperties = {
    clipPath: `inset(${inset(photoSize)} ${inset(photoSize * 0.9)})`,
    visibility: opened > 0 ? undefined : "hidden",
  };
  const from = Math.min(1, (photoSize * 1.18) / 100);
  const scaled: CSSProperties = {
    transform: `scale(${(from + (1 - from) * grown).toFixed(4)})`,
    filter: grayscale > 0 ? `grayscale(${grayscale})` : undefined,
  };
  const picture = (source: ReactNode, text: string) =>
    typeof source === "string" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={source} alt={text} draggable={false} className="block size-full object-cover object-[50%_15%]" />
    ) : (
      source
    );

  const pace = Math.min(45, 400 / Math.max(1, letters.length));
  const line = (extra?: CSSProperties) => (
    <div className="absolute flex justify-between leading-none" style={{ insetInline: `${MARGIN}cqmin`, bottom: `${MARGIN}cqmin`, ...extra }}>
      <span>{bottomLeft}</span>
      <span>{bottomRight}</span>
    </div>
  );
  const labels: CSSProperties = { fontSize: `${labelSize}cqmin` };
  const tight = (i: number) => (i > 0 ? `${TIGHT}em` : undefined);

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden", className)} style={{ background: color, color: onColor, containerType: "size" }}>
      {/* measured, never seen: the name, then a mark as tall as a capital */}
      <span ref={ruler} aria-hidden className="invisible absolute left-0 top-0 whitespace-pre text-[200px] leading-none" style={{ fontWeight: nameWeight }}>
        {letters.map((letter, i) => (
          <span key={i} className="inline-block" style={{ marginLeft: tight(i) }}>
            {letter}
          </span>
        ))}
        <i className="inline-block h-[1cap] w-0" />
      </span>

      <div className="absolute inset-0 font-mono uppercase" style={labels}>
        {line()}
      </div>

      <div className="absolute inset-0" style={photo}>
        <div className="size-full" style={scaled}>
          {picture(image, alt)}
        </div>
      </div>

      <h2
        aria-label={name}
        className="absolute flex justify-between whitespace-pre leading-none"
        style={{
          insetInline: `${MARGIN}cqmin`,
          top: `${MARGIN}cqmin`,
          fontSize: `min((100cqw - ${MARGIN * 2}cqmin) / ${type.width.toFixed(4)}, ${TALLEST}cqh / ${type.cap.toFixed(4)})`,
          fontWeight: nameWeight,
          height: `${(type.cap + OVER * 2 + tail).toFixed(4)}em`,
          // The edge the letters come out from climbs with them.
          transform: `translateY(${((1 - easeOut((t - nameAt) / Math.max(1, rise))) * 0.58).toFixed(4)}em)`,
          // Cut only below, so accents and the sides stay whole.
          clipPath: "inset(-1em -1em 0 -1em)",
        }}
      >
        {letters.map((letter, i) => (
          <span
            key={i}
            aria-hidden
            className="block shrink-0"
            style={{
              marginLeft: tight(i),
              marginTop: `${(OVER - type.top).toFixed(4)}em`,
              transform: `translateY(${((1 - easeOut((t - nameAt - i * pace) / Math.max(1, rise * 0.72))) * (type.cap + OVER * 2 + tail)).toFixed(4)}em)`,
            }}
          >
            {letter}
          </span>
        ))}
      </h2>

      {cutout && (
        <div aria-hidden className="absolute inset-0" style={photo}>
          <div className="size-full" style={scaled}>
            {picture(cutout, "")}
          </div>
        </div>
      )}

      {/* the photo opens between the two labels and pushes them to the sides */}
      <div className="absolute flex -translate-y-1/2 font-mono uppercase leading-none" style={{ ...labels, insetInline: `${MARGIN}cqmin`, top: "50%" }}>
        <span style={{ flexGrow: (1 - opened) / 2 }} />
        <span>{left}</span>
        <span style={{ flexGrow: opened, minWidth: "1ch" }} />
        <span>{right}</span>
        <span style={{ flexGrow: (1 - opened) / 2 }} />
      </div>

      {/* the bottom labels again, in the colour that reads on the photo, seen only where the photo is */}
      <div aria-hidden className="absolute inset-0 font-mono uppercase" style={{ ...labels, ...photo, color: onPhoto }}>
        {line()}
      </div>
    </div>
  );
}
