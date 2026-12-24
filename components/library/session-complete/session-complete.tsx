"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { cn } from "../_lib/cn";
import { runner } from "./runner";

export interface SessionCompleteProps {
  /** Your own film or photo, sized to fill the frame. Leave it out and a drawn runner runs. */
  children?: ReactNode;
  /** The result that fills the frame at the start. */
  result?: string;
  /** Arrives one word at a time. */
  title?: string;
  /** Small name above the title. */
  brand?: string;
  /** Typed out at the bottom, each as "Label: value". */
  stats?: string[];
  /** Draw the running track in the corner. */
  track?: boolean;
  /** The film is printed in this colour on black. */
  color?: string;
  /** Colour of everything written on it. */
  onColor?: string;
  /** Size of the title, as a percentage of the shorter side. */
  titleSize?: number;
  /** Thickness of the title, from 100 to 900. */
  titleWeight?: number;
  /** How strong the film grain is, from 0 to 1. */
  grain?: number;
  /** How much the film darkens behind the stats, from 0 to 1. */
  dim?: number;
  /** How long the runner takes for two steps, in ms. */
  stride?: number;
  /** How long the frame stays black first, in ms. */
  dark?: number;
  /** How long the result fills the frame, in ms. */
  wall?: number;
  /** How long the title stays in the middle, in ms. */
  hold?: number;
  /** How long the grey tracking shot lasts, in ms. 0 leaves it out. */
  scan?: number;
  /** How long it all stays at the end, in ms. */
  rest?: number;
  loop?: boolean;
  /** Play only while the block is on screen. */
  startInView?: boolean;
  /** Drive it yourself: the moment to show, in ms. */
  time?: number;
  className?: string;
}

/** When each part begins, in ms. */
export function sessionCompleteTimeline({ dark = 650, wall = 1050, hold = 950, scan = 500, rest = 2950 } = {}) {
  const titleAt = dark + wall;
  const scanAt = titleAt + hold;
  const statsAt = scanAt + scan;
  return { wallAt: dark + 80, titleAt, scanAt, statsAt, total: statsAt + rest };
}

// People who ask for less motion get the finished poster, standing still.
const STILL = "(prefers-reduced-motion: reduce)";
const prefersStill = () => window.matchMedia(STILL).matches;
function watchMotion(onChange: () => void) {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const ROWS = 12;
/** Enough to run off both sides of a very wide frame. */
const COLUMNS = 7;
const RINGS = 8;
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 2.4 0 0 0 -1.1"/></filter><rect width="240" height="240" filter="url(#n)"/></svg>',
)}")`;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (p: number) => 1 - (1 - clamp(p)) ** 4;
const easeInOut = (p: number) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2);

/**
 * A finish-line poster that plays: the result fills the frame and wipes away,
 * the title lands word by word, a tracking shot flashes past and the stats are
 * typed out. Every frame is worked out from one number, the time.
 */
export function SessionComplete({
  children,
  result = "58.42s",
  title = "Session Complete.",
  brand = "TOM",
  stats = ["Distance: 400m", "Time: 58.42s", "Pace: 2:26 / km", "HR avg: 172 bpm"],
  track = true,
  color = "#e8230c",
  onColor = "#f4f4f4",
  titleSize = 17,
  titleWeight = 700,
  grain = 0.25,
  dim = 0.28,
  stride = 720,
  dark = 650,
  wall = 1050,
  hold = 950,
  scan = 500,
  rest = 2950,
  loop = true,
  startInView = true,
  time,
  className,
}: SessionCompleteProps) {
  const root = useRef<HTMLDivElement>(null);
  const id = useId().replace(/\W/g, "");
  const controlled = time !== undefined;
  const { wallAt, titleAt, scanAt, statsAt, total } = sessionCompleteTimeline({ dark, wall, hold, scan, rest });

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

  const t = still ? total : Math.max(0, controlled ? time : clock);
  const lit = t >= dark;
  const scanning = t >= scanAt && t < statsAt;
  const body = runner(t, stride);

  // The title waits in the middle, then climbs to the top.
  const climb = easeInOut(clamp((t - scanAt + 100) / 600));
  const words = title.split(/\s+/).filter(Boolean);
  const pace = Math.min(250, (hold * 0.6) / Math.max(1, words.length));

  // The stats are typed as one long line.
  const rows = stats.map((line) => {
    const at = line.indexOf(":") + 1;
    return [line.slice(0, at), line.slice(at).trim()];
  });
  const typed = Math.floor((t - statsAt) / 22);
  const before = rows.map((_, i) => rows.slice(0, i).reduce((n, [a, b]) => n + a.length + b.length, 0));
  const type = (text: string, from: number) => (
    <>
      {text.slice(0, Math.max(0, typed - from))}
      <span className="opacity-0">{text.slice(Math.max(0, typed - from))}</span>
    </>
  );

  // The track is a ring first, then stretches.
  const ring = easeOut((t - scanAt - scan * 0.4) / 500);
  const stretch = 34 * easeInOut(clamp((t - statsAt + 100) / 600));

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden bg-black", className)} style={{ color: onColor, containerType: "size" }}>
      {lit && (
        <>
          {/* the film, black and white, multiplied onto the colour; the tracking shot is its negative */}
          <div aria-hidden={!children} className="absolute inset-0 isolate" style={{ background: scanning ? "#d4d4d4" : color }}>
            <div className="absolute inset-0 mix-blend-multiply" style={{ filter: scanning ? "grayscale(1) invert(0.8)" : children ? "grayscale(1) contrast(1.3)" : undefined }}>
              {children ?? (
                <svg viewBox="0 0 720 900" preserveAspectRatio="xMidYMid slice" className="block size-full bg-white">
                  <filter id={`${id}trail`} x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="17" />
                  </filter>
                  <filter id={`${id}soft`} x="-10%" y="-10%" width="120%" height="120%">
                    <feGaussianBlur stdDeviation="5" />
                  </filter>
                  {/* where the limbs have just been */}
                  <g filter={`url(#${id}trail)`}>
                    {[75, 50, 25].map((ago, i) => {
                      const past = runner(t - ago, stride);
                      return <path key={ago} d={past.near + past.far} opacity={0.18 + i * 0.1} />;
                    })}
                  </g>
                  <g filter={`url(#${id}soft)`}>
                    <path d={body.far} opacity={0.8} />
                    <path d={body.near + body.body} />
                    <path d={body.head.d} transform={`translate(${body.head.x} ${body.head.y})`} />
                  </g>
                </svg>
              )}
            </div>
          </div>

          <div className="absolute inset-0 bg-black" style={{ opacity: scanning ? 0 : dim * clamp((t - statsAt) / 100) }} />
          {grain > 0 && <div aria-hidden className="absolute inset-0" style={{ backgroundImage: GRAIN, opacity: grain * 0.5, backgroundPosition: `${(Math.floor(t / 80) * 97) % 240}px ${(Math.floor(t / 80) * 61) % 240}px` }} />}

          {scanning && <Marks points={body.points} shown={clamp((t - scanAt) / (scan * 0.7))} />}

          {t >= wallAt && t < titleAt && (
            <div aria-hidden className="absolute inset-0 flex flex-col justify-center font-bold leading-[7.2cqh] tracking-[-0.05em] tabular-nums" style={{ fontSize: "min(10.6cqw, 8.4cqh)" }}>
              {Array.from({ length: ROWS }, (_, row) => {
                // Two blocks. Each fills from the top and wipes away from the bottom, right to left.
                const line = row % (ROWS / 2);
                const wipe = clamp(((t - wallAt) / (titleAt - wallAt) - 0.28 - (ROWS / 2 - 1 - line) * 0.065) / 0.38);
                const cell: CSSProperties = { clipPath: wipe > 0 ? `inset(0 ${(wipe * 100).toFixed(2)}% 0 0)` : undefined };
                return (
                  <div key={row} className={cn("flex h-[7.2cqh] shrink-0 justify-center gap-[0.75em]", row === ROWS / 2 && "mt-[4.6cqh]")} style={{ visibility: t < wallAt + row * 14 ? "hidden" : undefined }}>
                    {Array.from({ length: COLUMNS }, (_, i) => (
                      <span key={i} className="shrink-0 whitespace-nowrap" style={cell}>
                        {result}
                      </span>
                    ))}
                  </div>
                );
              })}
            </div>
          )}

          {brand && t >= titleAt + pace * words.length && (
            <p className="absolute inset-x-0 top-[6.2cqh] text-center text-[3.6cqmin] font-semibold leading-none tracking-[-0.03em]">{brand}</p>
          )}

          <div className="absolute inset-x-0 flex justify-center px-[4cqmin]" style={{ top: `${50 - climb * 39}cqh`, transform: `translateY(${(climb - 1) * 50}%)` }}>
            <h2 className="max-w-[5.4em] text-center leading-[0.9] tracking-[-0.05em]" style={{ fontSize: `${titleSize}cqmin`, fontWeight: titleWeight }}>
              {words.map((word, i) => {
                const p = (t - titleAt - i * pace) / 350;
                return (
                  <span key={i}>
                    {i > 0 && " "}
                    <span className="inline-block" style={{ opacity: p < 0 ? 0 : 1, transform: p < 1 ? `translateY(${((1 - easeOut(p)) * 0.18).toFixed(3)}em)` : undefined }}>
                      {word}
                    </span>
                  </span>
                );
              })}
            </h2>
          </div>

          <div className="absolute inset-x-[10cqmin] bottom-[8cqmin] flex items-end justify-between gap-[4cqmin]">
            <dl className="grid grid-cols-[auto_1fr] gap-x-[1.5ch] font-mono text-[3cqmin] uppercase leading-[1.35]">
              {rows.map(([label, value], i) => (
                <div key={i} className="contents">
                  <dt>{type(label, before[i])}</dt>
                  <dd>{type(value, before[i] + label.length)}</dd>
                </div>
              ))}
            </dl>
            {track && (
              <svg aria-hidden viewBox="0 0 84 50" className="w-[23cqmin] shrink-0 overflow-visible" fill="none" stroke="currentColor" strokeWidth={0.9} opacity={ring > 0 ? 1 : 0}>
                {Array.from({ length: RINGS }, (_, i) => {
                  const r = (24 - i * 1.7) * easeOut(ring * 1.6 - i * 0.08);
                  return r > 0.5 && <rect key={i} x={42 - stretch / 2 - r} y={25 - r} width={stretch + r * 2} height={r * 2} rx={r} />;
                })}
              </svg>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** A box, a dot and a reading on each joint, joined by a dashed line. */
function Marks({ points, shown }: { points: [number, number][]; shown: number }) {
  const seen = points.slice(0, Math.ceil(points.length * shown));
  return (
    <svg aria-hidden viewBox="0 0 720 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full font-mono" fill="none" stroke="#fff">
      <polyline points={seen.map((p) => p.map((n) => n.toFixed(1)).join()).join(" ")} strokeDasharray="7 6" opacity={0.45} />
      {seen.map(([x, y], i) => {
        const w = 16 + ((i * 37) % 46);
        const h = 14 + ((i * 53) % 60);
        return (
          <g key={i}>
            <rect x={x - w / 2} y={y - h / 2} width={w} height={h} opacity={0.5} />
            <circle cx={x} cy={y} r={3} fill="#fff" stroke="none" />
            <text x={x - w / 2} y={y - h / 2 - 7} fontSize={13} fill="#fff" stroke="none">
              x: {Math.round(x)} y: {Math.round(y)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
