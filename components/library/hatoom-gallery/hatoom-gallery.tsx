"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { cn } from "../_lib/cn";
import { createNoise3D } from "../_lib/noise";

/** A picture: its address alone, or with a description and a link to open when it is clicked. */
export type HatoomImage = string | { src: string; alt?: string; href?: string };

export interface HatoomGalleryProps {
  /** The pictures on the cards. They are cropped to fit. */
  images: HatoomImage[];
  className?: string;

  /* ---------------------------------- text --------------------------------- */
  /** Small line above the title. */
  kicker?: string;
  title?: string;
  subtitle?: string;
  /** Text of the button. Leave it empty for no button. */
  button?: string;
  /** Turns the button into a link. */
  href?: string;
  onButtonClick?: () => void;
  /** Three small labels along the bottom: left, middle and right. */
  labels?: [string, string, string];
  /** Where the title sits. */
  place?: "top" | "middle" | "bottom";
  titleFont?: "sans" | "serif" | "mono";
  /** Size of the title, in px. It shrinks on narrow screens. */
  titleSize?: number;
  /** Thickness of the title, from 100 to 900. */
  titleWeight?: number;
  /** Space between the letters of the title, in em. */
  titleSpacing?: number;
  uppercase?: boolean;
  /** Size of the kicker, the subtitle and the button, in px. */
  textSize?: number;
  /** Size of the labels, in px. */
  labelSize?: number;

  /* --------------------------------- colours -------------------------------- */
  /** Colour of the background, and of what is written on it. */
  color?: string;
  onColor?: string;
  /** Colour of the button, and of its text. */
  buttonColor?: string;
  onButton?: string;
  /** Colour of the left and middle labels, and how solid it is, from 0 to 1. */
  labelColor?: string;
  labelOpacity?: number;
  /** Colour of the label on the right. */
  yearColor?: string;

  /* ---------------------------------- cards --------------------------------- */
  /** Size of a card as it leaves, as a percentage of the shorter side. */
  cardSize?: number;
  /** Shape of a card: its width divided by its height. */
  ratio?: number;
  /** Roundness of the corners, as a percentage of the card. */
  radius?: number;
  /** Thickness of a line around each card, in px, and its colour. */
  border?: number;
  borderColor?: string;
  /** How strong the shadow under a card is, from 0 to 1. */
  shadow?: number;
  /** How black and white the pictures are, from 0 to 1. */
  grayscale?: number;

  /* -------------------------------- movement -------------------------------- */
  /** How many cards are out at once, up to 24. */
  cards?: number;
  /** How long a card takes to go once around, in ms. */
  turn?: number;
  /** How tight the spiral is: the times a card goes around on its way. */
  turns?: number;
  /** Cards travel to the centre instead of out of it. */
  inward?: boolean;
  clockwise?: boolean;
  /** Where the spiral begins, as a percentage of the way to the corner. */
  start?: number;
  /** How the cards speed up on the way out. 1 is steady, more is slow first. */
  pull?: number;
  /** How much smaller the far cards are, from 0 (all one size) to 1. */
  depth?: number;
  /** How blurred a card is at the centre, as a percentage of its size. */
  blur?: number;
  /** How much a card turns along the way, from 0 (stays upright) to 1 (follows the spiral). */
  spin?: number;
  /** Each card also leans by its own fixed angle, up to this many degrees. */
  lean?: number;
  /** The cards burst out of the centre at the start. */
  burst?: boolean;
  /** How the title arrives. */
  reveal?: "rise" | "fade" | "blur" | "words" | "letters";
  /** How long the title takes to arrive, in ms. */
  intro?: number;

  /* ------------------------------- interaction ------------------------------ */
  /** A card without a link opens large when it is clicked. */
  zoom?: boolean;
  onCardClick?: (index: number) => void;
  /** Slow to a stop while a card is pointed at, so it is easy to click. */
  pauseOnHover?: boolean;
  /** Play only while the block is on screen. */
  startInView?: boolean;
  /** Drive it yourself: the moment to show, in ms. Cards cannot be clicked then. */
  time?: number;
}

const MAX_CARDS = 24;
const onStage = (cards: number) => Math.min(MAX_CARDS, Math.max(1, Math.round(cards)));

/** How long until the swirl is back where it began, in ms. A film of this length loops without a seam. */
export function hatoomGalleryLoop({ images, cards = 16, turn = 6000, turns = 2 }: { images: number; cards?: number; turn?: number; turns?: number }) {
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

/** A card is sharp from this point of its life on, and fully there from the next. */
const SHARP = 0.5;
const SOLID = 0.35;

const FONTS = { sans: undefined, serif: "ui-serif, Georgia, serif", mono: "ui-monospace, Menlo, monospace" };
const PLACES = { top: "justify-start pt-14", middle: "justify-center", bottom: "justify-end pb-14" };
/** Letters in these scripts join up, so they are never pulled apart. */
const JOINED = /[\u0600-\u08ff\ufb50-\ufeff]/;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const random = createNoise3D(7);

/**
 * Pictures spiral out from the centre, blurred while they are far away and
 * sharp as they come close, around a title and a button. Click one to open it.
 * Every frame is worked out from one number, the time, so it can play on its
 * own or be scrubbed.
 */
export function HatoomGallery({
  images,
  className,
  kicker = "",
  title = "A whole new universe",
  subtitle = "",
  button = "",
  href,
  onButtonClick,
  labels = ["", "", ""],
  place = "middle",
  titleFont = "sans",
  titleSize = 56,
  titleWeight = 500,
  titleSpacing = -0.03,
  uppercase = false,
  textSize = 13,
  labelSize = 11,
  color = "#f5f5f4",
  onColor = "#1c1917",
  buttonColor = `color-mix(in srgb, ${onColor} 12%, ${color})`,
  onButton = onColor,
  labelColor = onColor,
  labelOpacity = 0.6,
  yearColor = onColor,
  cardSize = 30,
  ratio = 1,
  radius = 7,
  border = 0,
  borderColor = "#ffffff",
  shadow = 0,
  grayscale = 0,
  cards = 16,
  turn = 6000,
  turns = 2,
  inward = false,
  clockwise = false,
  start = 13,
  pull = 1.25,
  depth = 1,
  blur = 8,
  spin = 1,
  lean = 6,
  burst = false,
  reveal = "rise",
  intro = 900,
  zoom = true,
  onCardClick,
  pauseOnHover = true,
  startInView = true,
  time,
}: HatoomGalleryProps) {
  const root = useRef<HTMLDivElement>(null);
  const controlled = time !== undefined;

  const [inView, setInView] = useState(false);
  const [clock, setClock] = useState(0);
  const [opened, setOpened] = useState<number | null>(null);
  // Someone driving it frame by frame gets the movement as designed, whatever the device prefers.
  const calm = useSyncExternalStore(watchMotion, prefersStill, () => false);
  const still = calm && !controlled;
  const playing = !controlled && !still && opened === null && (inView || !startInView);

  useEffect(() => {
    if (controlled || !root.current) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    io.observe(root.current);
    return () => io.disconnect();
  }, [controlled]);

  // Its own clock, when nobody else is driving. It picks up where it stopped,
  // and eases to a halt while a card is held by the pointer or the keyboard.
  const held = useRef(false);
  const speed = useRef(1);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const passed = Math.max(0, now - last);
      last = now;
      speed.current += ((held.current ? 0 : 1) - speed.current) * Math.min(1, passed / 120);
      if (speed.current > 0.002) setClock((t) => t + passed * speed.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const t = still ? 0 : Math.max(0, controlled ? time : clock);
  const photos = images.map((image) => (typeof image === "string" ? { src: image } : image) as { src: string; alt?: string; href?: string });
  const count = photos.length;
  const out = onStage(cards);
  // Each element keeps one picture for good, so nothing has to load halfway through.
  const slots = count * Math.ceil(out / Math.max(1, count));
  const released = ((t * out) / (turn * turns)) * (inward ? -1 : 1);
  const ages = Array.from({ length: slots }, (_, slot) => ((((released + slot) % slots) + slots) % slots) / out);
  // A picture can be out twice. The keyboard stops once for each, at the one in best view.
  const front = photos.map((_, index) => {
    let best = index;
    for (let slot = index; slot < slots; slot += count) if (Math.abs(ages[slot] - 0.6) < Math.abs(ages[best] - 0.6)) best = slot;
    return best;
  });

  const from = start / 100;
  const blast = burst && !still && intro > 0 ? easeOut(clamp(t / (intro * 1.5))) : 1;

  /** One card at one moment of its life: `age` runs from 0 (the centre) to 1 (out of the frame). */
  const cardStyle = (age: number, index: number): CSSProperties => {
    const reach = from + (1 - from) * age ** pull;
    const angle = age * turns * Math.PI * (clockwise ? 2 : -2);
    const x = (Math.sin(angle) * reach * blast).toFixed(5);
    const y = (-Math.cos(angle) * reach * blast).toFixed(5);
    const rotate = ((angle * 180) / Math.PI) * spin + (random(index, 0, 0, 1) * 2 - 1) * lean;
    const scale = (1 - depth * (1 - reach)) * (0.3 + 0.7 * blast);
    const soft = still ? 0 : ((1 - clamp(age / SHARP)) ** 1.2 * blur * cardSize) / 100;
    return {
      width: `${cardSize * Math.sqrt(ratio)}cqmin`,
      height: `${cardSize / Math.sqrt(ratio)}cqmin`,
      zIndex: Math.floor(Math.min(age, 1) * out),
      opacity: still ? 1 : clamp(age / SOLID) * Math.min(1, blast * 2),
      filter: soft > 0.01 ? `blur(${soft.toFixed(3)}cqmin)` : undefined,
      transform: `translate(-50%, -50%) translate(calc(var(--reach) * ${x}), calc(var(--reach) * ${y})) rotate(${rotate.toFixed(3)}deg) scale(${scale.toFixed(5)})`,
      willChange: still ? undefined : "transform",
    };
  };

  /** How something looks on its way in: `p` runs from 0 to 1. */
  const arrive = (p: number): CSSProperties => {
    const e = still || intro <= 0 ? 1 : easeOut(clamp(p));
    if (e >= 1) return {};
    if (reveal === "fade") return { opacity: e };
    if (reveal === "blur") return { opacity: e, filter: `blur(${((1 - e) * 16).toFixed(2)}px)` };
    return { opacity: e, transform: `translateY(${((1 - e) * 12).toFixed(2)}px)` };
  };
  const appear = (delay: number) => arrive((t - delay * intro) / Math.max(1, intro));

  const words = title.split(/\s+/).filter(Boolean);
  const pieces = reveal === "letters" && !JOINED.test(title) ? words.map((w) => Array.from(w)) : words.map((w) => [w]);
  const last = Math.max(1, pieces.flat().length - 1);
  const inPieces = reveal === "words" || reveal === "letters";
  /** Each piece of the title starts a little after the one before, and all are in by the end of the intro. */
  const pieceStyle = (n: number) => arrive((t / Math.max(1, intro) - (0.6 * n) / last) / 0.4);

  const hold = (on: boolean) => () => void (held.current = on);
  const pill: CSSProperties = { color: onButton, background: buttonColor, outlineColor: onColor };
  const pillClass = "pointer-events-auto mt-6 inline-flex cursor-pointer items-center rounded-full px-[1.2em] py-[0.65em] font-medium leading-none transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2";

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden", className)} style={{ background: color, color: onColor, containerType: "size" }}>
      {/* the distance from the centre to just past a corner, which is how far every card travels */}
      <div className="absolute inset-0 isolate" style={{ "--reach": `calc(hypot(50cqw, 50cqh) + ${cardSize * 0.75}cqmin)` } as CSSProperties}>
        {ages.map((age, slot) => {
          const index = slot % count;
          const photo = photos[index];
          const clickable = !controlled && Boolean(photo.href || zoom || onCardClick);
          // Standing still, only the outer cards stay, so the title has room.
          const hidden = age >= 1 || (still && age < 0.45);
          const style: CSSProperties = { ...cardStyle(Math.min(age, 1), index), outlineColor: onColor, visibility: hidden ? "hidden" : undefined, pointerEvents: age < 0.15 ? "none" : undefined };
          const base = "group absolute left-1/2 top-1/2 block focus-visible:outline-2 focus-visible:outline-offset-4";
          const picture = (
            <span
              className={cn("block size-full overflow-hidden", clickable && "transition-transform duration-300 ease-out group-hover:scale-[1.06]")}
              style={{
                borderRadius: `${radius}%`,
                border: border > 0 ? `${border}px solid ${borderColor}` : undefined,
                boxShadow: shadow > 0 ? `0 2cqmin 5cqmin -1cqmin rgb(0 0 0 / ${(shadow * 0.6).toFixed(2)})` : undefined,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.src}
                alt={clickable ? "" : (photo.alt ?? "")}
                decoding="async"
                draggable={false}
                className="size-full max-w-none object-cover"
                style={{ filter: grayscale > 0 ? `grayscale(${grayscale})` : undefined }}
              />
            </span>
          );
          if (!clickable) {
            return (
              <div key={slot} className={base} style={style}>
                {picture}
              </div>
            );
          }
          const shared = {
            className: cn(base, "cursor-pointer"),
            style,
            tabIndex: front[index] === slot ? 0 : -1,
            "aria-hidden": front[index] === slot ? undefined : true,
            "aria-label": photo.alt || `Photo ${index + 1} of ${count}`,
            onPointerEnter: pauseOnHover ? hold(true) : undefined,
            onPointerLeave: hold(false),
            onFocus: (e: React.FocusEvent<HTMLElement>) => {
              if (e.currentTarget.matches(":focus-visible")) held.current = true;
            },
            onBlur: hold(false),
          };
          return photo.href ? (
            <a key={slot} href={photo.href} onClick={() => onCardClick?.(index)} {...shared}>
              {picture}
            </a>
          ) : (
            <button
              key={slot}
              type="button"
              onClick={() => {
                onCardClick?.(index);
                if (zoom) {
                  held.current = false;
                  setOpened(index);
                }
              }}
              {...shared}
            >
              {picture}
            </button>
          );
        })}
      </div>

      <div className={cn("pointer-events-none absolute inset-0 flex flex-col items-center px-6 text-center", PLACES[place])} style={{ fontSize: textSize }}>
        {kicker && (
          <p className="mb-3 leading-[1.35]" style={appear(0)}>
            {kicker}
          </p>
        )}
        {title && (
          <h2
            className={cn("max-w-[14em] text-balance leading-[1.05]", uppercase && "uppercase")}
            style={{ fontSize: `min(${titleSize}px, 12cqw)`, fontFamily: FONTS[titleFont], fontWeight: titleWeight, letterSpacing: `${titleSpacing}em`, ...(inPieces ? {} : appear(0)) }}
          >
            {inPieces ? (
              <>
                <span className="sr-only">{title}</span>
                <span aria-hidden>
                  {pieces.map((word, w) => {
                    const before = pieces.slice(0, w).flat().length;
                    return (
                      <span key={w}>
                        {w > 0 && " "}
                        <span className="inline-block whitespace-nowrap">
                          {word.map((piece, i) => (
                            <span key={i} className="inline-block" style={pieceStyle(before + i)}>
                              {piece}
                            </span>
                          ))}
                        </span>
                      </span>
                    );
                  })}
                </span>
              </>
            ) : (
              title
            )}
          </h2>
        )}
        {subtitle && (
          <p className="mt-4 max-w-[40em] leading-[1.35]" style={appear(0.25)}>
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
        <div className="pointer-events-none absolute inset-x-5 bottom-4 grid grid-cols-3 items-end font-medium uppercase leading-[1.35] tracking-[0.01em]" style={{ fontSize: labelSize }}>
          <span style={{ color: labelColor, opacity: labelOpacity }}>{labels[0]}</span>
          <span className="text-center" style={{ color: labelColor, opacity: labelOpacity }}>
            {labels[1]}
          </span>
          <span className="text-right" style={{ color: yearColor }}>
            {labels[2]}
          </span>
        </div>
      )}

      {/* the browser's own dialog: it keeps the keyboard inside, closes on Escape and hands focus back */}
      {opened !== null && photos[opened] && (
        <dialog
          ref={(dialog) => {
            if (dialog && !dialog.open) dialog.showModal();
          }}
          aria-label={photos[opened].alt || `Photo ${opened + 1} of ${count}`}
          onClose={() => setOpened(null)}
          onClick={(e) => e.currentTarget.close()}
          className="fixed inset-0 m-0 grid h-dvh max-h-none w-screen max-w-none cursor-zoom-out place-items-center border-0 p-6 transition-opacity duration-300 motion-reduce:transition-none starting:opacity-0"
          style={{ background: `color-mix(in srgb, ${color} 92%, transparent)`, color: onColor }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photos[opened].src} alt={photos[opened].alt ?? ""} className="max-h-[80dvh] max-w-full rounded-xl object-contain" />
          <button type="button" className="absolute right-5 top-4 cursor-pointer p-2 text-[13px] font-medium focus-visible:outline-2">
            Close
          </button>
        </dialog>
      )}
    </div>
  );
}
