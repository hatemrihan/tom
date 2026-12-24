"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn } from "../_lib/cn";

export interface MenuReelItem {
  /** Repeated behind the picture. It breaks into lines by itself, or where you put a new line. */
  name: string;
  /** An address, or your own element sized to fill its box (a film, a framework's image). Best with no background. */
  picture?: ReactNode;
  /** Colour of this one screen. */
  color?: string;
}

export interface MenuReelProps {
  items: MenuReelItem[];
  /** The opening words. They come in pairs, one line after the other. */
  tagline?: string[];
  /** Small words at the bottom of the opening. A new line in the text is a new line there. */
  left?: string;
  right?: string;
  /** Typeface of the tagline and the names, as in CSS. A heavy one suits it. */
  font?: string;
  /** The screens take turns between these two colours. */
  color?: string;
  altColor?: string;
  /** Colour of the names. */
  onColor?: string;
  /** Colour of the opening and the end, and of the words on it. */
  paper?: string;
  ink?: string;
  /** Size of the tagline. This, `footerSize` and `margin` are percentages of the shorter side. */
  taglineSize?: number;
  footerSize?: number;
  margin?: number;
  /** Size of the names. A long one is made to fit. This and the sizes below are percentages of the width, or of 4/5 of the height in a wide frame. */
  nameSize?: number;
  /** From one row of names to the next, and from one column to the next. */
  rowGap?: number;
  columnGap?: number;
  /** Size of the picture, and how far below the middle it sits. */
  pictureSize?: number;
  pictureY?: number;
  /** How far the names slide in a second. Negative goes up. */
  drift?: number;
  /** How far a picture turns while it is on screen, in degrees. For a film that turns by itself, use 0. */
  turn?: number;
  /** How far a screen slides, as a percentage of the shorter side. Never less than out of the frame. */
  travel?: number;
  /** How long the opening shows before it leaves, in ms. */
  intro?: number;
  /** Time between one screen leaving and the next, in ms. */
  every?: number;
  /** How long a screen takes to leave, in ms. */
  push?: number;
  /** How long the empty screen stays at the end, in ms. */
  rest?: number;
  loop?: boolean;
  /** Play only while the block is on screen. */
  startInView?: boolean;
  /** Drive it yourself: the moment to show, in ms. */
  time?: number;
  className?: string;
}

/** When each line of the tagline comes and each screen starts to leave, in ms. The last one uncovers the empty screen. */
export function menuReelTimeline({ items = 0, lines = 0, intro = 1350, every = 1280, push = 1060, rest = 300 } = {}) {
  const linesAt = Array.from({ length: lines }, (_, i) => 67 + i * 67 + Math.floor(i / 2) * 500);
  const pushAt = Array.from({ length: items + 1 }, (_, i) => intro + i * every);
  const restAt = pushAt[items] + push;
  return { linesAt, pushAt, restAt, total: Math.round(restAt + rest) };
}

// People who ask for less motion get the first product, standing still.
const STILL = "(prefers-reduced-motion: reduce)";
const prefersStill = () => window.matchMedia(STILL).matches;
function watchMotion(onChange: () => void) {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Every screen leaves on one curve: (0.55, 0.08, 0.1, 0.83). */
function ease(p: number) {
  if (p <= 0 || p >= 1) return Math.min(1, Math.max(0, p));
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i++) {
    const s = (low + high) / 2;
    const x = 3 * (1 - s) ** 2 * s * 0.55 + 3 * (1 - s) * s * s * 0.1 + s ** 3;
    if (x < p) low = s;
    else high = s;
  }
  return 3 * (1 - low) ** 2 * low * 0.08 + 3 * (1 - low) * low * low * 0.83 + low ** 3;
}

// Arabic letters join, so they are not pulled together, and the lines need more air.
const joins = (text: string) => /[\u0600-\u08ff]/.test(text);

// Seven rows and five columns cover any frame, from a tall phone to a wide screen.
const ROWS = [-3, -2, -1, 0, 1, 2, 3];
/** Each column: its place, how far it is moved down (in rows), and how fast it slides. */
const COLUMNS = [
  [-2, 1 / 3, 0.9],
  [-1, 0, 2],
  [0, 0, 1],
  [1, 1 / 3, 0.9],
  [2, 0, 2],
];

/** A percentage of the width, or of 4/5 of the height in a wide frame. */
const u = (n: number) => `${n < 0 ? "max" : "min"}(${n.toFixed(4)}cqw, ${(n * 0.8).toFixed(4)}cqh)`;

/**
 * A tagline, then a screen for each product with its name repeated behind it.
 * Each screen slides up and uncovers the next, which is already standing there.
 * Every frame is worked out from the time.
 */
export function MenuReel({
  items,
  tagline = [],
  left,
  right,
  font,
  color = "#0c1493",
  altColor = "#0b1b95",
  onColor = "#ffffff",
  paper = "#ffffff",
  ink = "#0c1493",
  taglineSize = 15,
  footerSize = 2.9,
  margin = 9.2,
  nameSize = 13.6,
  rowGap = 43,
  columnGap = 69,
  pictureSize = 69,
  pictureY = 5,
  drift = 13.5,
  turn = 24,
  travel = 182.5,
  intro = 1350,
  every = 1280,
  push = 1060,
  rest = 300,
  loop = true,
  startInView = true,
  time,
  className,
}: MenuReelProps) {
  const root = useRef<HTMLDivElement>(null);
  const controlled = time !== undefined;
  const count = items.length;
  const { linesAt, pushAt, total } = menuReelTimeline({ items: count, lines: tagline.length, intro, every, push, rest });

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

  // Words that are too long are set smaller: a name until it fits its place in the pattern, the tagline until it fits the frame.
  const words = [tagline.join("\n"), ...items.map((item) => item.name)].join("\n\n");
  useBrowserLayoutEffect(() => {
    const frame = root.current;
    if (!frame) return;
    const fit = () => {
      frame.querySelectorAll<HTMLElement>("[data-fit]").forEach((el) => {
        const name = `--fit-${el.dataset.fit}`;
        const box = el.parentElement!;
        let size = 1;
        frame.style.setProperty(name, "1");
        for (let i = 0; i < 10; i++) {
          const over = Math.max(el.offsetWidth / Math.max(1, box.clientWidth), Math.sqrt(el.offsetHeight / Math.max(1, box.clientHeight)));
          if (over <= 1.002 || size < 0.05) break;
          size *= Math.min(0.99, 1 / over);
          frame.style.setProperty(name, size.toFixed(4));
        }
      });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(frame);
    // A font that arrives late changes the width of the words.
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, [words, font, taglineSize, nameSize, rowGap, columnGap, margin]);

  const t = still ? pushAt[0] + push + (every - push) / 2 : Math.max(0, controlled ? time : clock);
  const pushed = pushAt.map((at) => ease((t - at) / Math.max(1, push)));

  // The screens lie in a pile, the opening on top. Each is a little longer than the frame.
  const far = `max(${travel}cqmin, 100cqh + 5cqmin)`;
  const pile = (i: number): CSSProperties => ({
    height: "calc(100% + 5cqmin)",
    zIndex: count - i,
    transform: `translateY(calc(${far} * -${pushed[i].toFixed(5)}))`,
    // Kept in the page, so pictures and films are ready when their turn comes.
    visibility: (i === 0 || pushed[i - 1] > 0) && pushed[i] < 1 ? undefined : "hidden",
  });

  const nameStyle = (name: string, i: number): CSSProperties => ({
    fontFamily: font,
    fontSize: `calc(${u(nameSize)} * var(--fit-${i}, 1))`,
    letterSpacing: joins(name) ? undefined : "-0.01em",
    lineHeight: joins(name) ? 1.2 : 0.86,
  });
  // The heaviest weight the typeface has. One with a single weight is left as it is drawn.
  const heavy = "block text-center font-black uppercase whitespace-pre-line [font-synthesis:none] [text-wrap:balance]";
  const joinedTagline = joins(tagline.join(""));
  const taglineStyle: CSSProperties = {
    fontFamily: font,
    fontSize: `calc(${taglineSize}cqmin * var(--fit-tagline, 1))`,
    letterSpacing: joinedTagline ? undefined : "-0.01em",
    lineHeight: joinedTagline ? 1.2 : 0.86,
  };

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden", className)} style={{ background: paper, containerType: "size" }}>
      <p className="sr-only">{[tagline.join(" "), left, right, ...items.map((item) => item.name)].filter(Boolean).join(". ")}</p>

      <div aria-hidden className="absolute inset-0 select-none">
        {/* The opening. */}
        <div className="absolute inset-x-0 top-0" style={{ background: paper, color: ink, ...pile(0) }}>
          <div className="absolute inset-x-0 top-0 h-[100cqh]">
            <div dir="auto" className="absolute font-black uppercase [font-synthesis:none]" style={{ ...taglineStyle, insetInline: `${margin}cqmin`, top: `${margin}cqmin` }}>
              {tagline.map((line, i) => {
                const wait = t < linesAt[i] ? 1 : 2 ** ((-10 * (t - linesAt[i])) / 920);
                return (
                  <span key={i} className="block whitespace-nowrap" style={{ opacity: t < linesAt[i] ? 0 : 1, transform: wait > 0.001 ? `translateY(${(wait * 0.32).toFixed(4)}em)` : undefined }}>
                    {line}
                  </span>
                );
              })}
            </div>
            <div className="absolute flex items-end justify-between gap-[5cqmin] font-semibold uppercase leading-[1.1]" style={{ insetInline: `${margin}cqmin`, bottom: `${margin}cqmin`, fontSize: `${footerSize}cqmin` }}>
              <span dir="auto" className="whitespace-pre-line">
                {left}
              </span>
              <span dir="auto" className="whitespace-pre-line">
                {right}
              </span>
            </div>
          </div>
        </div>

        {items.map((item, i) => {
          const at = pushAt[i];
          const shown = pushed[i] > 0 && pushed[i + 1] < 1;
          // The names are in the middle of their slide halfway through the screen's time.
          const slid = (drift * (t - at - (push + every) / 2)) / 1000;
          const angle = turn * (0.5 - Math.min(1, Math.max(0, (t - at) / Math.max(1, every + push))));
          return (
            <div key={i} className="absolute inset-x-0 top-0 overflow-hidden" style={{ background: item.color ?? (i % 2 ? altColor : color), color: onColor, ...pile(i + 1) }}>
              <div className="absolute inset-x-0 top-0 h-[100cqh]">
                {shown &&
                  COLUMNS.map(([column, down, speed]) => {
                    // The rows are all the same, so a column can slide forever by going back one row at a time.
                    const y = down * rowGap + slid * speed;
                    const shift = y - Math.round(y / rowGap) * rowGap;
                    return (
                      <div key={column} className="absolute left-1/2 top-1/2" style={{ transform: `translate(${u(column * columnGap)}, ${u(shift)})` }}>
                        {ROWS.map((row) => (
                          <span key={row} dir="auto" className={cn(heavy, "absolute w-max")} style={{ ...nameStyle(item.name, i), maxWidth: u(columnGap * 0.88), transform: `translate(-50%, -50%) translateY(${u(row * rowGap)})` }}>
                            {item.name}
                          </span>
                        ))}
                      </div>
                    );
                  })}
                {item.picture && (
                  <div className="absolute left-1/2 top-1/2" style={{ width: u(pictureSize), height: u(pictureSize), transform: `translate(-50%, -50%) translateY(${u(pictureY)}) perspective(${u(200)}) rotateY(${angle.toFixed(3)}deg)` }}>
                    {typeof item.picture === "string" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.picture} alt="" draggable={false} className="block size-full object-contain" />
                    ) : (
                      item.picture
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Out of sight, only to measure: how large each name can be. */}
        <div className="invisible absolute inset-0 overflow-hidden">
          <div className="absolute" style={{ width: `calc(100cqw - ${margin * 2}cqmin)`, height: `calc(100cqh - ${margin * 2 + 12}cqmin)` }}>
            <span data-fit="tagline" className="absolute w-max font-black uppercase [font-synthesis:none]" style={taglineStyle}>
              {tagline.map((line, i) => (
                <span key={i} className="block whitespace-nowrap">
                  {line}
                </span>
              ))}
            </span>
          </div>
          {items.map((item, i) => (
            <div key={i} className="absolute" style={{ width: u(columnGap * 0.88), height: u(rowGap * 0.6) }}>
              <span data-fit={i} className={cn(heavy, "absolute w-min min-w-full")} style={nameStyle(item.name, i)}>
                {item.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
