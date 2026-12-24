"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn } from "../_lib/cn";

export interface AnimatedQuoteProps {
  /** What was said. A new line in the text is a new line in the card. */
  quote: string;
  /** Who said it. */
  name?: string;
  /** A second line under the name. */
  role?: string;
  /** The person: an address, or your own element sized to fill its box (a film, a framework's image). Best with no background. */
  picture?: ReactNode;
  /** Describes the picture to people who cannot see it. */
  alt?: string;
  /** The small picture beside the name. */
  avatar?: ReactNode;
  /** Bottom right corner of the card. */
  logo?: ReactNode;
  /** Colour of the background. The picture is printed on it. */
  color?: string;
  /** Colour of the words. */
  onColor?: string;
  /** Print the picture in the background colour. Off, it keeps its own colours. */
  tint?: boolean;
  /** How light the printed picture is, from 0 to 2. */
  light?: number;
  /** Size of the picture, as a percentage of the frame. */
  pictureSize?: number;
  /** Moves the picture sideways and down, as a percentage of the frame. */
  pictureX?: number;
  pictureY?: number;
  /** Let the picture fill the frame first and step back to that size and place as the glass rises. For a photo that is not full length. */
  stepBack?: boolean;
  /** How much the picture comes closer over the whole length, as a percentage. */
  drift?: number;
  /** Colour of the glass, and how much of it there is, from 0 to 1. */
  glass?: string;
  glassOpacity?: number;
  /** Blur behind the glass. This and the sizes below are percentages of the shorter side. */
  blur?: number;
  radius?: number;
  margin?: number;
  padding?: number;
  /** Size of the quote. A long one is made to fit. */
  quoteSize?: number;
  /** Thickness of the quote, from 100 to 900. */
  quoteWeight?: number;
  /** Space between the letters of the quote, in em. */
  tracking?: number;
  /** Size of the name. */
  authorSize?: number;
  /** How long only the picture shows first, in ms. */
  delay?: number;
  /** How long the card takes to rise, in ms. */
  rise?: number;
  /** Time between one word and the next, in ms. */
  stagger?: number;
  /** How long each word takes to settle, in ms. */
  land?: number;
  /** How long the card takes to make room for the name, in ms. */
  grow?: number;
  /** How long it all stays at the end, in ms. */
  rest?: number;
  loop?: boolean;
  /** Play only while the block is on screen. */
  startInView?: boolean;
  /** Drive it yourself: the moment to show, in ms. */
  time?: number;
  className?: string;
}

const linesOf = (quote: string) =>
  quote
    .split("\n")
    .map((line) => line.split(/\s+/).filter(Boolean))
    .filter((line) => line.length > 0);

/** When each part begins, in ms. The first word comes while the card is still rising. */
export function animatedQuoteTimeline({ quote = "", author = true, delay = 500, rise = 780, stagger = 80, land = 800, grow = 800, rest = 2400 } = {}) {
  const words = linesOf(quote).flat().length;
  const wordsAt = delay + rise * 0.36;
  const lastAt = wordsAt + Math.max(0, words - 1) * stagger;
  const growAt = Math.max(lastAt + 150, delay + rise);
  // The picture, the name, the second line, then the logo.
  const authorAt = growAt + grow * 0.39;
  const restAt = author ? Math.max(growAt + grow, authorAt + stagger * 5 + land * 0.6) : Math.max(delay + rise, lastAt + land * 0.8);
  return { wordsAt, lastAt, growAt, authorAt, restAt, total: Math.round(restAt + rest) };
}

// People who ask for less motion get the finished card, standing still.
const STILL = "(prefers-reduced-motion: reduce)";
const prefersStill = () => window.matchMedia(STILL).matches;
function watchMotion(onChange: () => void) {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** The card moves on one curve: (0.6, 0, 0.2, 1). */
function ease(p: number) {
  if (p <= 0 || p >= 1) return clamp(p);
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i++) {
    const s = (low + high) / 2;
    const x = 3 * (1 - s) ** 2 * s * 0.6 + 3 * (1 - s) * s * s * 0.2 + s ** 3;
    if (x < p) low = s;
    else high = s;
  }
  return 3 * (1 - low) * low * low + low ** 3;
}

const fill = (source: ReactNode, className: string, alt = "") =>
  typeof source === "string" ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={source} alt={alt} draggable={false} className={cn("block size-full object-cover", className)} />
  ) : (
    source
  );

/**
 * A quote card: a person printed on one colour, a pane of frosted glass that
 * rises over them, the words dropping into place one by one, then the pane makes
 * room for who said it. Every frame is worked out from the time.
 */
export function AnimatedQuote({
  quote,
  name,
  role,
  picture,
  alt = "",
  avatar,
  logo,
  color = "#e92600",
  onColor = "#f4f4f4",
  tint = true,
  light = 1,
  pictureSize = 100,
  pictureX = 0,
  pictureY = 0,
  stepBack = false,
  drift = 4,
  glass = "#000000",
  glassOpacity = 0.22,
  blur = 4.5,
  radius = 7,
  margin = 5.4,
  padding = 7.4,
  quoteSize = 10.2,
  quoteWeight = 700,
  tracking = -0.045,
  authorSize = 3,
  delay = 500,
  rise = 780,
  stagger = 80,
  land = 800,
  grow = 800,
  rest = 2400,
  loop = true,
  startInView = true,
  time,
  className,
}: AnimatedQuoteProps) {
  const root = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLQuoteElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const controlled = time !== undefined;
  const lines = linesOf(quote);
  const hasPicture = !!picture;
  // Arabic letters join, so they are not pulled together, and the lines need more air.
  const joined = /[\u0600-\u08ff]/.test(quote);
  const author = !!(name || role || avatar || logo);
  const { wordsAt, growAt, authorAt, restAt, total } = animatedQuoteTimeline({ quote, author, delay, rise, stagger, land, grow, rest });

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

  // A long quote is set smaller until the finished card leaves some of the picture showing.
  useBrowserLayoutEffect(() => {
    const frame = root.current;
    const el = text.current;
    if (!frame || !el) return;
    const fit = () => {
      const pane = el.parentElement!;
      const inside = getComputedStyle(pane);
      // How far a wide frame is from a portrait one, for the picture to step back further.
      frame.style.setProperty("--wide", Math.min(1, (0.8 * frame.clientHeight) / Math.max(1, frame.clientWidth)).toFixed(4));
      const room = frame.clientHeight * (hasPicture ? 0.56 : 0.8) - parseFloat(inside.paddingTop) - parseFloat(inside.paddingBottom) - (foot.current?.offsetHeight ?? 0);
      let size = 1;
      el.style.setProperty("--fit", "1");
      for (let i = 0; i < 8; i++) {
        const over = Math.max(el.offsetHeight / Math.max(1, room), (el.scrollWidth / Math.max(1, el.clientWidth)) ** 2);
        if (over <= 1.001 || size < 0.05) break;
        size *= Math.min(0.98, Math.sqrt(1 / over));
        el.style.setProperty("--fit", size.toFixed(4));
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(frame);
    // A font that arrives late changes the width of the words.
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [quote, name, role, author, quoteSize, quoteWeight, tracking, authorSize, padding, margin, hasPicture]);

  const t = still ? restAt : Math.max(0, controlled ? time : clock);
  const risen = ease((t - delay) / Math.max(1, rise));
  const grown = author ? ease((t - growAt) / Math.max(1, grow)) : 0;

  /** Something that is suddenly there, a little low, and settles. */
  const drop = (at: number, distance: string): CSSProperties => {
    const left = t < at ? 1 : t >= at + land ? 0 : 2 ** ((-10 * (t - at)) / Math.max(1, land));
    return { opacity: t < at ? 0 : 1, transform: left > 0 ? `translateY(calc(${distance} * ${left.toFixed(4)}))` : undefined };
  };

  // It starts after the glass, and its edges melt into the colour as soon as it lifts.
  const back = stepBack ? ease((t - delay - rise * 0.25) / Math.max(1, rise * 1.6)) : 1;
  const size = stepBack ? `${pictureSize / 100} * var(--wide, 1)` : pictureSize / 100;
  const zoom = `calc((1 + (${size} - 1) * ${back.toFixed(5)}) * ${(1 + (drift / 100) * clamp(t / total)).toFixed(5)})`;
  const soft = Math.min(1, back * 8);
  const melt =
    stepBack && back > 0
      ? `linear-gradient(to top, transparent, #000 ${(35 * soft).toFixed(3)}%), linear-gradient(to right, transparent, #000 ${(12 * soft).toFixed(3)}%, #000 ${(100 - 12 * soft).toFixed(3)}%, transparent)`
      : undefined;
  const scene = (label: string) => (
    <div className="absolute inset-0 isolate" style={{ background: color }}>
      <div
        className="absolute inset-x-0 top-0 origin-top"
        style={{
          // In a wide frame the whole photo is kept, below the frame, so stepping back has more to show.
          height: stepBack ? "calc(100% / var(--wide, 1))" : "100%",
          transform: `translate(${(pictureX * back).toFixed(4)}cqw, ${(pictureY * back).toFixed(4)}cqh) scale(${zoom})`,
          mixBlendMode: tint ? "multiply" : undefined,
          filter: tint ? `grayscale(1) brightness(${light})` : undefined,
          maskImage: melt,
          maskComposite: melt && "intersect",
        }}
      >
        {fill(picture, "object-top", label)}
      </div>
    </div>
  );

  // Whether each word has been said, counted over all the lines.
  const before = lines.map((_, i) => lines.slice(0, i).flat().length);
  const edge = `${margin}cqmin`;
  const wait = (1 - risen).toFixed(5);

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden", className)} style={{ background: color, color: onColor, containerType: "size" }}>
      {picture && scene(alt)}

      <figure
        className="absolute overflow-hidden"
        style={{
          left: edge,
          right: edge,
          bottom: edge,
          margin: 0,
          borderRadius: `${radius}cqmin`,
          transform: risen < 1 ? `translateY(calc((100% + ${edge}) * ${wait}))` : undefined,
          visibility: risen > 0 ? undefined : "hidden",
        }}
      >
        {/* The same scene again, blurred, held in place while the pane moves over it. */}
        <div aria-hidden className="absolute inset-0" style={{ background: color, transform: risen < 1 ? `translateY(calc((100% + ${edge}) * -${wait}))` : undefined }}>
          {picture && (
            <div className="absolute h-[100cqh] w-[100cqw]" style={{ left: `-${edge}`, bottom: `-${edge}`, filter: blur > 0 ? `blur(${blur}cqmin)` : undefined }}>
              {scene("")}
            </div>
          )}
        </div>
        <div aria-hidden className="absolute inset-0" style={{ background: glass, opacity: glassOpacity }} />
        {/* A little light along the lower edge of the glass. */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[8cqmin] bg-linear-to-t from-white/6 to-transparent" />

        <div className="relative" style={{ padding: `${padding}cqmin` }}>
          <blockquote
            ref={text}
            dir="auto"
            className="m-0"
            style={{ fontSize: `calc(${quoteSize}cqmin * var(--fit, 1))`, fontWeight: quoteWeight, letterSpacing: joined ? undefined : `${tracking}em`, lineHeight: joined ? 1.2 : 0.95, marginBlock: "-0.1em" }}
          >
            {lines.map((line, i) => (
              <span key={i} className="block">
                {line.map((word, j) => (
                  <span key={j}>
                    {j > 0 && " "}
                    <span className="inline-block" style={drop(wordsAt + (before[i] + j) * stagger, "0.42em")}>
                      {word}
                    </span>
                  </span>
                ))}
              </span>
            ))}
          </blockquote>

          {author && (
            <div className="grid" style={{ gridTemplateRows: `${grown.toFixed(5)}fr` }}>
              <div className="min-h-0">
                <figcaption ref={foot} dir="auto" className="flex items-end justify-between gap-[4cqmin] pt-[8cqmin]">
                  <span className="flex min-w-0 items-center gap-[2.9cqmin]">
                    {avatar && (
                      <span className="block size-[5.9cqmin] shrink-0 overflow-hidden" style={drop(authorAt, "2.6cqmin")}>
                        {fill(avatar, "")}
                      </span>
                    )}
                    <span className="min-w-0 font-mono uppercase leading-[1.2]" style={{ fontSize: `${authorSize}cqmin` }}>
                      {[name, role].map(
                        (line, i) =>
                          line && (
                            <span key={i} className="block" style={drop(authorAt + stagger * 1.25 * (i + 1), "2.6cqmin")}>
                              {line}
                            </span>
                          ),
                      )}
                    </span>
                  </span>
                  {logo && (
                    <span className="flex h-[5.9cqmin] shrink-0 items-end" style={drop(authorAt + stagger * 5, "2.6cqmin")}>
                      {typeof logo === "string" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={logo} alt="" className="h-full w-auto" />
                      ) : (
                        logo
                      )}
                    </span>
                  )}
                </figcaption>
              </div>
            </div>
          )}
        </div>
      </figure>
    </div>
  );
}
