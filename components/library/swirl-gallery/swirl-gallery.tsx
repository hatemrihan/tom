"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { cn } from "../_lib/cn";
import { createNoise3D } from "../_lib/noise";

export interface SwirlGalleryProps {
  /** The pictures on the cards. They are cropped to a square. */
  images: string[];
  /** What is written in the middle. */
  title?: string;
  subtitle?: string;
  /** Text of the button. Leave it empty for no button. */
  button?: string;
  /** Turns the button into a link. */
  href?: string;
  onButtonClick?: () => void;
  /** Three small labels along the bottom: left, middle and right. */
  labels?: [string, string, string];
  /** Colour of the background, and of what is written on it. */
  color?: string;
  onColor?: string;
  /** Colour of the left and middle labels, and how solid it is, from 0 to 1. */
  labelColor?: string;
  labelOpacity?: number;
  /** Colour of the label on the right. */
  yearColor?: string;
  /** Size of the title, in px. It shrinks on narrow screens. */
  titleSize?: number;
  /** Size of a card as it leaves, as a percentage of the shorter side. */
  cardSize?: number;
  /** Roundness of the corners, as a percentage of the card. */
  radius?: number;
  /** How many cards are out at once, up to 24. */
  cards?: number;
  /** How long a card takes to go once around, in ms. */
  turn?: number;
  /** How tight the spiral is: the times a card goes around on its way out. */
  turns?: number;
  /** How blurred a card is at the centre, as a percentage of its size. */
  blur?: number;
  /** How much a card turns along the way, from 0 (stays upright) to 1 (follows the spiral). */
  spin?: number;
  /** Each card also leans by its own fixed angle, up to this many degrees. */
  lean?: number;
  /** How long the title takes to fade in, in ms. */
  intro?: number;
  /** Drive it yourself: the moment to show, in ms. Leave it out and it plays on its own. */
  time?: number;
  /** Play only while the block is on screen. */
  startInView?: boolean;
  className?: string;
}

const MAX_CARDS = 24;
const onStage = (cards: number) => Math.min(MAX_CARDS, Math.max(1, Math.round(cards)));

/** How long until the swirl is back where it began, in ms. A film of this length loops without a seam. */
export function swirlGalleryLoop({ images, cards = 20, turn = 6000, turns = 2 }: { images: number; cards?: number; turn?: number; turns?: number }) {
  return (Math.max(1, images) * turn * turns) / onStage(cards);
}

// People who ask for less motion get the cards still and sharp around the title.
const STILL = "(prefers-reduced-motion: reduce)";
const prefersStill = () => window.matchMedia(STILL).matches;
function watchMotion(onChange: () => void) {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Where a card starts, as a share of the way to the corner. */
const START = 0.13;
/** A card is sharp from this point of its life on, and fully there from the next. */
const SHARP = 0.5;
const SOLID = 0.35;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const random = createNoise3D(7);

/** One card at one moment of its life: `age` runs from 0 (the centre) to 1 (out of the frame). */
function place(age: number, index: number, turns: number, spin: number, lean: number) {
  const reach = START + (1 - START) * age ** 1.25;
  const angle = -age * turns * Math.PI * 2;
  return {
    x: Math.sin(angle) * reach,
    y: -Math.cos(angle) * reach,
    rotate: ((angle * 180) / Math.PI) * spin + (random(index, 0, 0, 1) * 2 - 1) * lean,
    scale: reach,
    blur: (1 - clamp(age / SHARP)) ** 1.2,
    opacity: clamp(age / SOLID),
  };
}

/**
 * Pictures spiral out from the centre, blurred while they are far away and
 * sharp as they come close, around a title and a button. Every frame is worked
 * out from one number, the time, so it can play on its own or be scrubbed.
 */
export function SwirlGallery({
  images,
  title = "A whole new universe",
  subtitle = "",
  button = "",
  href,
  onButtonClick,
  labels = ["", "", ""],
  color = "#f5f5f4",
  onColor = "#1c1917",
  labelColor = onColor,
  labelOpacity = 0.6,
  yearColor = onColor,
  titleSize = 56,
  cardSize = 30,
  radius = 7,
  cards = 20,
  turn = 6000,
  turns = 2,
  blur = 8,
  spin = 1,
  lean = 6,
  intro = 900,
  time,
  startInView = true,
  className,
}: SwirlGalleryProps) {
  const root = useRef<HTMLDivElement>(null);
  const controlled = time !== undefined;

  const [inView, setInView] = useState(false);
  const [clock, setClock] = useState(0);
  // Someone driving it frame by frame gets the movement as designed, whatever the device prefers.
  const calm = useSyncExternalStore(watchMotion, prefersStill, () => false);
  const still = calm && !controlled;
  const playing = !controlled && !still && (inView || !startInView);

  useEffect(() => {
    if (controlled || !root.current) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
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
      setClock((t) => t + passed);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const t = still ? 0 : Math.max(0, controlled ? time : clock);
  const out = onStage(cards);
  // Each element keeps one picture for good, so nothing has to load halfway through.
  const slots = images.length * Math.ceil(out / Math.max(1, images.length));
  const released = (t * out) / (turn * turns);

  const appear = (delay: number): CSSProperties => {
    const e = still || intro <= 0 ? 1 : easeOut(clamp((t - delay * intro) / intro));
    return e < 1 ? { opacity: e, transform: `translateY(${(1 - e) * 12}px)` } : {};
  };
  const pill: CSSProperties = { color: onColor, background: `color-mix(in srgb, ${onColor} 12%, ${color})`, outlineColor: onColor };
  const pillClass = "pointer-events-auto mt-6 inline-flex cursor-pointer items-center rounded-full px-4 py-2 text-[13px] font-medium leading-none transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2";

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden", className)} style={{ background: color, color: onColor, containerType: "size" }}>
      {/* the distance from the centre to just past a corner, which is how far every card travels */}
      <div aria-hidden className="absolute inset-0 isolate" style={{ "--reach": `calc(hypot(50cqw, 50cqh) + ${cardSize * 0.75}cqmin)` } as CSSProperties}>
        {Array.from({ length: slots }, (_, slot) => {
          const index = slot % images.length;
          const age = ((((released + slot) % slots) + slots) % slots) / out;
          // Standing still, only the outer cards stay, so the title has room.
          const hidden = age >= 1 || (still && age < 0.45);
          const card = place(Math.min(age, 1), index, turns, spin, lean);
          const soft = still ? 0 : (card.blur * blur * cardSize) / 100;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={slot}
              src={images[index]}
              alt=""
              decoding="async"
              draggable={false}
              className="absolute left-1/2 top-1/2 max-w-none object-cover"
              style={{
                width: `${cardSize}cqmin`,
                height: `${cardSize}cqmin`,
                borderRadius: `${radius}%`,
                visibility: hidden ? "hidden" : undefined,
                zIndex: Math.floor(Math.min(age, 1) * out),
                opacity: still ? 1 : card.opacity,
                filter: soft > 0.01 ? `blur(${soft.toFixed(3)}cqmin)` : undefined,
                transform: `translate(-50%, -50%) translate(calc(var(--reach) * ${card.x.toFixed(5)}), calc(var(--reach) * ${card.y.toFixed(5)})) rotate(${card.rotate.toFixed(3)}deg) scale(${card.scale.toFixed(5)})`,
                willChange: still ? undefined : "transform",
              }}
            />
          );
        })}
      </div>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
        {title && (
          <h2 className="max-w-[14em] text-balance font-medium leading-[1.05] tracking-[-0.03em]" style={{ fontSize: `min(${titleSize}px, 12cqw)`, ...appear(0) }}>
            {title}
          </h2>
        )}
        {subtitle && (
          <p className="mt-4 text-[13px] leading-[1.35]" style={appear(0.25)}>
            {subtitle}
          </p>
        )}
        {button && (
          <div style={appear(0.5)}>
            {href ? (
              <a href={href} onClick={onButtonClick} className={pillClass} style={pill}>
                {button}
              </a>
            ) : (
              <button type="button" onClick={onButtonClick} className={pillClass} style={pill}>
                {button}
              </button>
            )}
          </div>
        )}
      </div>

      {labels.some(Boolean) && (
        <div className="pointer-events-none absolute inset-x-5 bottom-4 grid grid-cols-3 items-end text-[11px] font-medium uppercase leading-[1.35] tracking-[0.01em]">
          <span style={{ color: labelColor, opacity: labelOpacity }}>{labels[0]}</span>
          <span className="text-center" style={{ color: labelColor, opacity: labelOpacity }}>
            {labels[1]}
          </span>
          <span className="text-right" style={{ color: yearColor }}>
            {labels[2]}
          </span>
        </div>
      )}
    </div>
  );
}
