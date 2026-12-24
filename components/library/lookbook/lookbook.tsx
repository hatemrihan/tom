"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../_lib/cn";

export interface LookbookItem {
  /** Its address, or your own element sized to fill its box: a film, a live demo. */
  picture: ReactNode;
  name: string;
  /** One more word about it: its type, its price. */
  note?: string;
  /** Where its link goes, shown when it is open. */
  href?: string;
}

export interface LookbookProps {
  items: LookbookItem[];
  /** The big word in the corner when a picture is open. A long one is made to fit. */
  name?: string;
  /** The line that moves along when a picture opens. */
  title?: string;
  /** A few words under it. */
  text?: string;
  /** Top left, and top right. Strings, or your own links. */
  links?: ReactNode[];
  actions?: ReactNode[];
  /** Pairs of a label and a value, shown when a picture is open. */
  facts?: [label: string, value: string][];
  /** The line at the bottom. */
  footer?: string[];
  /** The words of the component itself. */
  labels?: { name?: string; note?: string; view?: string; close?: string; count?: string };
  /** Colour of the background, and of the words. */
  color?: string;
  onColor?: string;
  /** Font of the small words, and of the big one. */
  font?: string;
  nameFont?: string;
  /** Size of the small words and of the big one. 1 is as designed. */
  textSize?: number;
  nameSize?: number;
  /** Width of the open picture. 1 is as designed. */
  pictureSize?: number;
  /** Space around everything. 1 is as designed. */
  margin?: number;
  /** Roundness of the pictures, in px. */
  radius?: number;
  /** Show itself round and round, until someone touches it. */
  play?: boolean;
  /** The picture it opens then, counted from 0, and how many it goes through. */
  pick?: number;
  views?: number;
  /** How long the pictures take to arrive, in ms. */
  enter?: number;
  /** How long the row stands still, in ms. */
  look?: number;
  /** How long a picture takes to open, in ms. */
  open?: number;
  /** How long each open picture stands still, in ms. */
  hold?: number;
  /** How long it takes to go to the next, in ms. */
  move?: number;
  /** How long it takes to close, in ms. */
  close?: number;
  /** How long everything takes to go, in ms. */
  leave?: number;
  /** How long it stays empty at the end, in ms. */
  rest?: number;
  /** Drive it yourself: the moment of the film to show, in ms. */
  time?: number;
  className?: string;
}

/** Everything that is needed to draw one moment. */
interface Pose {
  /** How far it has arrived, and gone, from 0 to 1. */
  enter: number;
  leave: number;
  /** 0 is the row, 1 is one picture open. */
  open: number;
  /** The picture that is open. Between two while it moves. */
  at: number;
}

/** When each part of the film begins, in ms. */
export function lookbookTimeline({ enter = 1500, look = 900, open = 1400, hold = 900, move = 1000, close = 1300, leave = 900, rest = 200, views = 3, pick = 1 } = {}, count = 7) {
  const first = Math.min(Math.max(0, Math.round(pick)), Math.max(0, count - 1));
  const shown = Math.min(Math.max(1, Math.round(views)), Math.max(1, count - first));
  const openAt = enter + look;
  const openedAt = openAt + open;
  const closeAt = openedAt + hold + (shown - 1) * (move + hold);
  const rowAt = closeAt + close;
  const leaveAt = rowAt + look;
  const goneAt = leaveAt + leave;
  return { first, shown, openAt, openedAt, closeAt, rowAt, leaveAt, goneAt, total: Math.round(goneAt + rest) };
}

const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
/** How far along something is that begins at `from` and takes `length`. */
const part = (p: number, from: number, length: number) => clamp((p - from) / length);

function curve(x1: number, y1: number, x2: number, y2: number) {
  return (p: number) => {
    if (p <= 0 || p >= 1) return clamp(p);
    let low = 0;
    let high = 1;
    for (let i = 0; i < 24; i++) {
      const s = (low + high) / 2;
      if (3 * (1 - s) ** 2 * s * x1 + 3 * (1 - s) * s * s * x2 + s ** 3 < p) low = s;
      else high = s;
    }
    return 3 * (1 - low) ** 2 * low * y1 + 3 * (1 - low) * low * low * y2 + low ** 3;
  };
}
/** For things that travel, and for things that arrive. */
const travel = curve(0.72, 0, 0.12, 1);
const arrive = curve(0.16, 1, 0.3, 1);

/** Shapes of a picture, width to height: in the row, and open. */
const SMALL = 0.845;
const LARGE = 0.77;
/** About how wide a small letter is, in em. */
const LETTER = 0.62;
/** Letters that join must stay together. */
const JOINED = /[\u0590-\u08ff\ufb1d-\ufefc]/;

const two = (n: number) => String(n).padStart(2, "0");

/** Where everything goes, in px, for a frame of this size. */
function arrange(W: number, H: number, count: number, text: string, { textSize, nameSize, pictureSize, margin }: { textSize: number; nameSize: number; pictureSize: number; margin: number }) {
  const shape = W / H;
  const tall = shape < 0.95;
  const size = Math.sqrt(W * H);
  const m = size * 0.017 * margin;
  const fs = Math.max(9, size * (0.0122 + 0.0035 * clamp(1.5 - shape))) * textSize;
  const line = fs * 1.4;

  const columns = Math.max(1, tall && count > 4 ? (count % 3 === 0 ? 3 : 4) : count);
  const rows = Math.max(1, Math.ceil(count / columns));
  // A long text pushes the row down.
  const textWidth = tall ? W - m * 2 : W * 0.36;
  const textLines = Math.ceil((text.length * fs * LETTER * 1.08) / textWidth);
  const top = Math.max(H * (tall ? 0.4 : 0.515), H * 0.252 + line * (textLines + 4.4));
  const between = line * 2.6;
  const room = H - m - line * 2.5 - top;
  const w = Math.max(8, Math.min((W - m * 2) / (columns + 0.25 * (columns - 1)), ((room - between * (rows - 1)) / rows) * SMALL));
  const small = (i: number) => ({ x: m + (i % columns) * w * 1.25, y: top + Math.floor(i / columns) * (w / SMALL + between), w });

  const cw = Math.min(W * clamp(0.397 + (1.5 - shape) * 0.17, 0.397, 0.56), H * 0.785 * LARGE) * pictureSize;
  const large = { x: W - m - cw, w: cw, h: cw / LARGE };
  return { W, H, m, fs, line, tall, small, large, textWidth, mid: tall ? m : W * 0.2606, name: size * 0.075 * nameSize };
}

// People who ask for less motion get the pictures without the travelling.
const STILL = "(prefers-reduced-motion: reduce)";
const prefersStill = () => window.matchMedia(STILL).matches;
function watchMotion(onChange: () => void) {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Words that slide in from below and out at the top. `off` is how far below (1) or above (-1) they are. */
function Slide({ off, style, className, children }: { off: number; style?: CSSProperties; className?: string; children: ReactNode }) {
  const hidden = Math.abs(off) >= 0.999;
  return (
    <div className={cn("overflow-hidden", className)} style={{ ...style, visibility: hidden ? "hidden" : undefined }}>
      <div style={{ transform: off ? `translateY(${(off * 102).toFixed(3)}%)` : undefined }}>{children}</div>
    </div>
  );
}

/** One line out of many. It rolls along with the pictures. */
function Roll({ lines, at }: { lines: string[]; at: number }) {
  return (
    <span className="inline-block overflow-hidden align-top" style={{ height: "1.4em" }}>
      <span className="block" style={{ transform: `translateY(${(-1.4 * at).toFixed(4)}em)` }}>
        {lines.map((l, i) => (
          <span key={i} aria-hidden={Math.round(at) !== i} className="block whitespace-nowrap" style={{ height: "1.4em" }}>
            {l || "\u00a0"}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * A collection as a row of small numbered pictures. The one you choose grows
 * into a tall column at the side, the others line up above and below it, and
 * the words move to their new places. Every frame is worked out from four
 * numbers, so it can also play as a film.
 */
export function Lookbook({
  items,
  name = "",
  title = "",
  text = "",
  links = [],
  actions = [],
  facts = [],
  footer = [],
  labels = {},
  color = "#f6f6f6",
  onColor = "#1b1b1b",
  font,
  nameFont,
  textSize = 1,
  nameSize = 1,
  pictureSize = 1,
  margin = 1,
  radius = 0,
  play = false,
  pick = 1,
  views = 3,
  enter = 1500,
  look = 900,
  open = 1400,
  hold = 900,
  move = 1000,
  close = 1300,
  leave = 900,
  rest = 200,
  time,
  className,
}: LookbookProps) {
  const root = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLSpanElement>(null);
  const count = items.length;
  const controlled = time !== undefined;
  const calm = useSyncExternalStore(watchMotion, prefersStill, () => false);
  const still = calm && !controlled;
  const say = { name: "Piece", note: "Type", view: "View", close: "Index", count: "N.", ...labels };

  /* ---------------------------------- size --------------------------------- */

  const [frame, setFrame] = useState<{ W: number; H: number; rtl: boolean } | null>(null);
  const [nameWidth, setNameWidth] = useState(0);
  useBrowserLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const [W, H] = [el.clientWidth, el.clientHeight];
      if (W && H) setFrame({ W, H, rtl: getComputedStyle(el).direction === "rtl" });
      if (ruler.current) setNameWidth(ruler.current.offsetWidth / 100);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (ruler.current) ro.observe(ruler.current);
    return () => ro.disconnect();
  }, [name, nameFont]);

  /* ---------------------------------- film --------------------------------- */

  const line = lookbookTimeline({ enter, look, open, hold, move, close, leave, rest, views, pick }, count);
  const film = (t: number): Pose => {
    const { first, shown, openAt, openedAt, closeAt, leaveAt } = line;
    let at = first;
    for (let i = 0; i < shown - 1; i++) at += travel(part(t, openedAt + hold + i * (move + hold), Math.max(1, move)));
    return {
      enter: part(t, 0, Math.max(1, enter)),
      leave: part(t, leaveAt, Math.max(1, leave)),
      open: t < closeAt ? part(t, openAt, Math.max(1, open)) : 1 - part(t, closeAt, Math.max(1, close)),
      at,
    };
  };

  /* ----------------------------------- use ---------------------------------- */

  const [inView, setInView] = useState(false);
  const [mine, setMine] = useState(false);
  const [turn, setTurn] = useState(0);
  const [over, setOver] = useState<number | null>(null);
  const [pose, setPose] = useState<Pose>({ enter: 0, leave: 0, open: 0, at: 0 });
  const [goal, setGoal] = useState({ open: 0, at: 0 });
  const live = useRef({ pose, goal, clock: 0, film });
  useBrowserLayoutEffect(() => {
    live.current.film = film;
  });
  const filming = play && !mine;

  useEffect(() => {
    if (controlled || !root.current) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.15 });
    io.observe(root.current);
    return () => io.disconnect();
  }, [controlled]);

  // It moves while there is somewhere to go, and rests the rest of the time.
  useEffect(() => {
    if (controlled || still || !inView) return;
    const now = live.current;
    let last = performance.now();
    let id = 0;
    const tick = (stamp: number) => {
      const passed = clamp(stamp - last, 0, 100);
      last = stamp;
      if (filming) {
        now.clock = (now.clock + passed) % line.total;
        now.pose = now.film(now.clock);
      } else {
        const p = now.pose;
        const g = now.goal;
        const step = g.open > p.open ? passed / Math.max(1, open) : -passed / Math.max(1, close);
        const gap = g.at - p.at;
        now.pose = {
          enter: Math.min(1, p.enter + passed / Math.max(1, enter)),
          leave: Math.max(0, p.leave - passed / 400),
          open: p.open === g.open ? p.open : g.open > p.open ? Math.min(g.open, p.open + step) : Math.max(g.open, p.open + step),
          at: Math.abs(gap) < 0.0005 ? g.at : p.at + gap * (1 - Math.exp((-passed / Math.max(1, move)) * 7)),
        };
      }
      setPose(now.pose);
      const { pose: p, goal: g } = now;
      if (filming || p.enter < 1 || p.leave > 0 || p.open !== g.open || p.at !== g.at) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [controlled, still, inView, filming, turn, line.total, enter, open, close, move]);

  const go = (next: { open: number; at: number }) => {
    const now = live.current;
    now.goal = next;
    // From the row it opens where it is. There is no travelling through the others.
    if (now.pose.open === 0) now.pose = { ...now.pose, at: next.at };
    setGoal(next);
    setMine(true);
    setTurn((n) => n + 1);
  };
  /** Where it is heading. While the film plays, that is where the film is. */
  const heading = () => {
    if (!filming) return live.current.goal;
    const p = still ? { open: 1, at: line.first } : live.current.pose;
    return { open: p.open > 0.5 ? 1 : 0, at: Math.round(p.at) };
  };
  const choose = (i: number) => {
    const g = heading();
    if (g.open && Math.round(g.at) === i) go({ open: 1, at: (i + 1) % count });
    else go({ open: 1, at: i });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const g = heading();
    if (!g.open) return;
    if (e.key === "Escape") go({ ...g, open: 0 });
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      go({ open: 1, at: clamp(Math.round(g.at) + (e.key === "ArrowDown" ? 1 : -1), 0, count - 1) });
    }
  };

  // The wheel goes through the pictures while the pointer is on them. At either end the page scrolls on.
  const wheel = useRef<(e: WheelEvent) => boolean>(() => false);
  const box = frame && arrange(frame.W, frame.H, count, text, { textSize, nameSize, pictureSize, margin });
  const reach = box ? box.large.h + box.m : 1;
  useBrowserLayoutEffect(() => {
    wheel.current = (e) => {
      const g = heading();
      if (!g.open || !box || !root.current || controlled) return false;
      const edge = root.current.getBoundingClientRect();
      const from = frame?.rtl ? edge.right - e.clientX : e.clientX - edge.left;
      if (from < box.large.x) return false;
      const at = clamp(g.at + e.deltaY / reach, 0, count - 1);
      if (at === g.at) return false;
      go({ open: 1, at });
      return true;
    };
  });
  useEffect(() => {
    const el = root.current;
    if (!el || controlled) return;
    let settle: ReturnType<typeof setTimeout>;
    const onWheel = (e: WheelEvent) => {
      if (!wheel.current(e)) return;
      e.preventDefault();
      clearTimeout(settle);
      // Then it comes to rest on a whole picture, in the direction it was going.
      settle = setTimeout(() => {
        const now = live.current;
        const at = e.deltaY > 0 ? Math.ceil(now.goal.at - 0.12) : Math.floor(now.goal.at + 0.12);
        now.goal = { ...now.goal, at };
        setGoal(now.goal);
        setTurn((n) => n + 1);
      }, 140);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      clearTimeout(settle);
      el.removeEventListener("wheel", onWheel);
    };
  }, [controlled]);

  /* ---------------------------------- draw --------------------------------- */

  const now: Pose = controlled ? film(clamp(time, 0, line.total)) : still ? (filming ? { enter: 1, leave: 0, open: 1, at: line.first } : { enter: 1, leave: 0, ...goal }) : pose;
  const near = clamp(Math.round(now.at), 0, Math.max(0, count - 1));
  const opened = travel(now.open);
  const away = travel(part(now.leave, 0, 0.75));
  /** Words that belong to the row, to the open picture, or to both. */
  const off = (come: number, gone: number) => 1 - come * (1 + gone);
  const both = (k: number) => off(arrive(part(now.enter, k * 0.05, 0.55)), away);
  const inRow = (k: number) => off(arrive(part(now.enter, k * 0.05, 0.55)), Math.max(away, travel(part(now.open, k * 0.03, 0.4))));
  const inOpen = (k: number) => off(arrive(part(now.open, 0.48 + k * 0.045, 0.34)), away);
  const between = now.open > 0.5;

  const picture = (source: ReactNode) =>
    typeof source === "string" ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={source} alt="" draggable={false} className="block size-full object-cover" />
    ) : (
      source
    );

  const draw = (b: NonNullable<typeof box>, rtl: boolean) => {
    const { m, fs, line: lh, W, H, mid, tall } = b;
    const at = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", insetInlineStart: x, top: y, ...more });
    const furthest = Math.max(1, near, count - 1 - near);
    const lag = Math.min(0.07, 0.34 / furthest);
    const bottom = H - m - lh;
    const letters = JOINED.test(name) ? [name] : Array.from(name);
    const nameRoom = (tall ? b.large.x : mid) - m * 2;
    const nameSizePx = nameWidth > 0 ? Math.min(b.name, nameRoom / nameWidth) : b.name;
    const titleY = H * 0.312;
    const fields = [[say.name, items.map((i) => i.name)] as const, ...(items.some((i) => i.note) ? [[say.note, items.map((i) => i.note ?? "")] as const] : [])];
    const link = items[near]?.href;
    // Both menus must fit on one line. What doesn't is left out, the right one first.
    const [left, right] = [[...links], [...actions]];
    const menuWidth = () => [...left, ...right].reduce<number>((sum, l) => sum + ((typeof l === "string" ? l.length : 8) * LETTER + 2.4) * fs, 0);
    while (menuWidth() > W - m * 2 && left.length + right.length > 2) {
      if (right.length > 1) right.shift();
      else left.pop();
    }
    // In a narrow frame a long line would run behind the pictures. What comes after its first "/" steps aside.
    const space = b.large.x - mid - m;
    const parts = (words: string[]) => words.map((w, i) => ({ w, seen: i && words.join(" / ").length * fs * LETTER > space ? 1 - part(now.open, 0, 0.2) : 1 }));

    return (
      <div className="absolute inset-0 uppercase" style={{ fontSize: fs, lineHeight: 1.4 }}>
        {/* the row at the top */}
        <Slide off={tall ? inRow(0) : both(0)} style={at(m, m, { display: "flex" })}>
          <div className="flex whitespace-nowrap" style={{ gap: "2.4em" }}>
            {left.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </div>
        </Slide>
        <Slide off={inRow(1)} style={{ position: "absolute", insetInlineEnd: m, top: m }}>
          <div className="flex whitespace-nowrap" style={{ gap: "2.4em" }}>
            {right.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </div>
        </Slide>
        <Slide off={inOpen(0)} style={tall ? at(m, m) : { position: "absolute", insetInlineEnd: W - b.large.x + m, top: m }}>
          <button type="button" onClick={() => go({ ...heading(), open: 0 })} className="cursor-pointer uppercase outline-none hover:underline focus-visible:underline" style={{ textUnderlineOffset: "0.3em" }}>
            {say.close}
          </button>
        </Slide>

        {/* the words */}
        <Slide off={both(1)} style={at(0, 0, { transform: `translate(${(mix(m, mid, opened) * (rtl ? -1 : 1)).toFixed(2)}px, ${mix(H * 0.252, titleY, opened).toFixed(2)}px)` })}>
          <h2 className="whitespace-nowrap">
            {parts(title.split(" / ")).map(({ w, seen }, i) => (
              <span key={i} style={{ opacity: seen }}>
                {i > 0 && " / "}
                {w}
              </span>
            ))}
          </h2>
        </Slide>
        <Slide off={inRow(2)} style={at(m, H * 0.252 + lh * 2.2, { width: b.textWidth })}>
          <p style={{ textWrap: "pretty" }}>{text}</p>
        </Slide>
        {facts.map(([label, value], i) => (
          <Slide key={i} off={inOpen(1 + i)} style={at(m, H * 0.2153 - (tall ? lh : 0) + i * lh * 3)}>
            <div className="whitespace-nowrap">{label}</div>
            <div className="whitespace-nowrap">{value}</div>
          </Slide>
        ))}
        {fields.map(([label, values], i) => (
          <Slide key={i} off={inOpen(2 + i)} style={at(tall ? m : mid + i * Math.max(W * 0.114, fs * 11), titleY + lh * 1.9 + (tall ? i * lh * 2.8 : 0))}>
            <div className="whitespace-nowrap">{label}</div>
            <Roll lines={values} at={now.at} />
          </Slide>
        ))}
        <Slide off={inOpen(4)} style={at(mid, H * 0.632)}>
          <div className="flex whitespace-nowrap tabular-nums" style={{ gap: "0.6em" }}>
            <Roll lines={items.map((_, i) => two(i + 1))} at={now.at} />
            <span>({two(count)})</span>
          </div>
          {link && (
            <a href={link} className="mt-[1.4em] inline-block outline-none hover:underline focus-visible:underline" style={{ textUnderlineOffset: "0.3em" }}>
              {say.view} ↗
            </a>
          )}
        </Slide>

        {/* the row at the bottom */}
        <Slide off={both(3)} style={at(0, 0, { transform: `translate(${(mix(m, mid, opened) * (rtl ? -1 : 1)).toFixed(2)}px, ${bottom.toFixed(2)}px)` })}>
          <div className="flex whitespace-nowrap" style={{ gap: "1.6em" }}>
            {parts(footer).map(({ w, seen }, i) => (
              <span key={i} className="flex" style={{ gap: "1.6em", opacity: seen }}>
                {i > 0 && <span>/</span>}
                <span>{w}</span>
              </span>
            ))}
          </div>
        </Slide>
        <Slide off={inRow(4)} style={{ position: "absolute", insetInlineEnd: m, top: bottom }}>
          <div className="flex whitespace-nowrap tabular-nums" style={{ gap: "2em" }}>
            <span>{say.count}</span>
            <span>{two(over === null ? count : over + 1)}</span>
          </div>
        </Slide>

        {/* the big word */}
        {name && (
          <div
            className="flex overflow-hidden whitespace-pre"
            role="img"
            aria-label={name}
            style={{ ...at(m, 0, { top: undefined, bottom: tall ? m + lh * 1.8 : m }), height: nameSizePx * (JOINED.test(name) ? 1.4 : 0.76), alignItems: "center", fontFamily: nameFont, fontWeight: nameFont ? 400 : 700, fontSize: nameSizePx, lineHeight: 1, letterSpacing: nameFont || JOINED.test(name) ? undefined : "-0.05em", visibility: now.open > 0.4 && away < 1 ? undefined : "hidden" }}
          >
            {letters.map((l, i) => (
              <span key={i} aria-hidden className="block" style={{ transform: `translateY(${(off(arrive(part(now.open, 0.46 + (i / Math.max(1, letters.length)) * 0.2, 0.34)), away) * 110).toFixed(3)}%)` }}>
                {l}
              </span>
            ))}
          </div>
        )}

        {/* the pictures */}
        {items.map((item, i) => {
          const small = b.small(i);
          const far = Math.abs(i - near);
          const p = travel(part(now.open, far * lag, 1 - furthest * lag));
          const w = mix(small.w, b.large.w, p);
          const h = mix(small.w / SMALL, b.large.h, p);
          const x = mix(small.x, b.large.x, p);
          const y = mix(small.y, m + (i - now.at) * (b.large.h + m), p);
          const scale = w / b.large.w;
          const full = b.large.h * scale;
          // Laid out at its largest and scaled down from there, so it moves smoothly and stays sharp.
          const cut = (1 - h / full) / 2;
          const step = 0.4 / Math.max(1, count - 1);
          const here = arrive(part(now.enter, 0.12 + i * step, 0.48));
          const gone = travel(part(now.leave, i * step * 0.8, 0.68));
          const outside = y > H || y + h < 0 || here <= 0 || gone >= 1;
          const side = (n: number) => (n * 100).toFixed(3) + "%";
          return (
            <div key={i}>
              <Slide off={inRow(1 + i * 0.5)} style={at(small.x, small.y - lh * 1.35)}>
                <span className="tabular-nums">{two(i + 1)}</span>
              </Slide>
              <button
                type="button"
                aria-label={between && i === near ? `${item.name}. ${two(i + 1)} / ${two(count)}` : item.name}
                onClick={() => choose(i)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setOver(i)}
                onPointerLeave={() => setOver(null)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOver(i)}
                onBlur={() => setOver(null)}
                className="absolute top-0 block cursor-pointer overflow-hidden p-0 outline-none transition-opacity duration-300"
                style={{
                  insetInlineStart: 0,
                  width: b.large.w,
                  height: b.large.h,
                  transformOrigin: rtl ? "top right" : "top left",
                  transform: `translate(${(x * (rtl ? -1 : 1)).toFixed(3)}px, ${(y - cut * full).toFixed(3)}px) scale(${scale.toFixed(5)})`,
                  clipPath: `inset(${side(cut + (1 - cut * 2) * gone)} 0 ${side(cut + (1 - cut * 2) * (1 - here))} 0${radius ? ` round ${(radius / scale).toFixed(2)}px` : ""})`,
                  zIndex: count - far,
                  opacity: over !== null && over !== i && now.open === 0 && !controlled ? 0.35 : 1,
                  visibility: outside ? "hidden" : undefined,
                }}
              >
                <span className="pointer-events-none block size-full" style={{ transform: `scale(${(1.18 - 0.18 * here + 0.1 * gone).toFixed(4)})` }}>
                  {picture(item.picture)}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div ref={root} role="group" aria-label={name || title || undefined} onKeyDown={onKeyDown} className={cn("relative isolate overflow-hidden", !font && "font-mono", className)} style={{ background: color, color: onColor, fontFamily: font }}>
      {/* measured, never seen */}
      <span ref={ruler} aria-hidden className="invisible absolute left-0 top-0 w-max whitespace-pre" style={{ fontSize: 100, lineHeight: 1, fontFamily: nameFont, fontWeight: nameFont ? 400 : 700, letterSpacing: nameFont || JOINED.test(name) ? undefined : "-0.05em" }}>
        {name}
      </span>
      {box && frame && count > 0 && draw(box, frame.rtl)}
    </div>
  );
}
