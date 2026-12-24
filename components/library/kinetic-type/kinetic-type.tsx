"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "../_lib/cn";
import { NOTE, STEPS, drawScene, forgetWidths, type KineticObject, type KineticScene } from "./scenes";
import { kineticCues, mixKineticCues, type KineticAudio } from "./sounds";

export type { KineticObject, KineticScene } from "./scenes";
export type { KineticAudio, KineticCue, KineticSound } from "./sounds";

export interface KineticTypeProps {
  /** The film, scene by scene. Leave some out, repeat them or put them in another order. */
  scenes?: KineticScene[];
  /** Your pictures, for the photos on the desktop and the key at the end. One is enough. */
  photos?: string[];
  /** What matters most in your pictures, a face perhaps: across and down from 0 to 1, and how near to go. */
  focus?: [x: number, y: number, zoom: number];
  /** The tempo. Every scene is cut to it, so a higher number makes the whole film faster. */
  bpm?: number;
  /** Colours of the words, the background, the brighter background of some scenes, the folders and the selected words. */
  ink?: string;
  paper?: string;
  bright?: string;
  folder?: string;
  select?: string;
  /** The typeface of most words, and the ones it is mixed with. */
  font?: string;
  serif?: string;
  hand?: string;
  /** Shows a button that turns the sound on. Browsers keep a page quiet until someone presses something. */
  sound?: boolean;
  /** How loud everything is, and the drums and bass in it. From 0 to 1. */
  volume?: number;
  beat?: number;
  /** Begin again at the end. */
  loop?: boolean;
  /** Play only while the block is on screen. */
  startInView?: boolean;
  /** Drive it yourself: the moment to show, in ms. It is silent then. */
  time?: number;
  /** Pixels drawn for each pixel of the page. The screen's own when left out. */
  pixelRatio?: number;
  /** Where the pictures of the keys, the can and the other objects are. */
  assets?: string;
  onEnd?: () => void;
  className?: string;
}

/** The film you get when you pass no scenes. */
export const kineticScenes: KineticScene[] = [
  { scene: "object", before: "i", object: "can", after: "do" },
  { scene: "desktop", word: "motion" },
  { scene: "typing", text: "with..." },
  { scene: "stack", top: "only", bottom: "code" },
  { scene: "balls", text: "NOT A\nVIDEO", word: "motion" },
  { scene: "rings", text: "Keep it moving.", label: "keep\ngoing" },
  { scene: "assemble", word: "motion", badge: "+", stamp: "ON" },
  { scene: "build", start: "Every", object: "rook", word: "Everything" },
  { scene: "smear", word: "MOVES", emoji: "👉" },
  { scene: "symbols", symbols: ["*", "?", "@"], object: "pawn" },
  { scene: "script", words: ["كل", "شيء", "يتحرك"], label: "«" },
  { scene: "orbit", text: "one more?" },
  { scene: "blocks", letters: "PLAY" },
  { scene: "keys", letters: "it", word: "again" },
  { scene: "huge", word: "LOUD" },
  { scene: "object", before: "i", object: "can", after: "do", steps: 7 },
  { scene: "assemble", word: "motion", badge: "+", stamp: "ON", steps: 7 },
  { scene: "build", start: "Every", object: "lemon", word: "Everything" },
  { scene: "tags", before: "for", word: "everyone", tags: ["makers", "you", "studios", "poets", "coders", "teams", "shops", "friends"] },
  { scene: "title", title: "motion:", line: "kinetic type, drawn in code" },
  { scene: "lines", lines: ["Every frame is worked out from the time.", "Every sound is made on the spot.", "Nothing here is a recording."] },
  { scene: "credit", lines: ["Put your own picture on it", "tomm.one"] },
];

/** When each scene begins and how long it lasts, in ms. */
export function kineticTimeline(scenes: KineticScene[] = kineticScenes, bpm = 128) {
  const note = 60000 / Math.max(20, bpm) / 4;
  let start = 0;
  const placed = scenes.map((scene) => {
    const ms = Math.max(0.25, scene.steps ?? STEPS[scene.scene]) * note;
    const one = { scene, start, ms };
    start += ms;
    return one;
  });
  return { scenes: placed, duration: start };
}

/** The sound of the whole film as stereo samples, to play or save. */
export function kineticAudio(scenes: KineticScene[] = kineticScenes, { bpm = 128, beat = 0.55, volume = 1 }: { bpm?: number; beat?: number; volume?: number } = {}): KineticAudio {
  const line = kineticTimeline(scenes, bpm);
  return mixKineticCues(kineticCues(line.scenes, Math.max(20, bpm), beat), line.duration, volume);
}

// People who ask for less motion get the title, standing still.
const STILL = "(prefers-reduced-motion: reduce)";
const prefersStill = () => window.matchMedia(STILL).matches;
function watchMotion(onChange: () => void) {
  const query = window.matchMedia(STILL);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const SERIF = '"Times New Roman", Times, "Noto Serif", serif';
const MIDDLE: [number, number, number] = [0.5, 0.4, 1.4];
const HAND = '"Bradley Hand", "Segoe Print", "Farah", "Comic Neue", cursive';

/** The words of the film in a sentence, for people who cannot see it. */
const said = (scenes: KineticScene[]) =>
  Array.from(
    new Set(
      scenes.flatMap((s) =>
        Object.entries(s)
          .filter(([key]) => !["scene", "steps", "object", "badge", "label", "symbols"].includes(key))
          .flatMap(([, value]) => value as string | string[]),
      ),
    ),
  )
    .join(", ")
    .replace(/\s+/g, " ");

/**
 * An 18 second type film. Words come as letters, objects, folders, balls, rings
 * and keys, all cut to one beat. Every frame is worked out from the time alone
 * and every sound is made on the spot.
 */
export function KineticType({
  scenes = kineticScenes,
  photos = [],
  focus = MIDDLE,
  bpm = 128,
  ink = "#141214",
  paper = "#f5f3f5",
  bright = "#ffffff",
  folder = "#5cc8fa",
  select = "#0a63ea",
  font,
  serif = SERIF,
  hand = HAND,
  sound = true,
  volume = 0.8,
  beat = 0.55,
  loop = true,
  startInView = true,
  time,
  pixelRatio,
  assets = "https://tomm.one/art/kinetic",
  onEnd,
  className,
}: KineticTypeProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const store = useRef<HTMLDivElement>(null);
  const controlled = time !== undefined;

  const [inView, setInView] = useState(false);
  const [clock, setClock] = useState(0);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  const [, setLoaded] = useState(0);
  const [heard, setHeard] = useState(false);
  // Someone driving it frame by frame gets the movement as designed, whatever the device prefers.
  const calm = useSyncExternalStore(watchMotion, prefersStill, () => false);
  const still = calm && !controlled;

  const film = useMemo(() => kineticTimeline(scenes, bpm), [scenes, bpm]);
  const duration = Math.max(1, film.duration);
  const over = !controlled && !loop && clock >= duration;
  const playing = !controlled && !still && !over && (inView || !startInView);

  useEffect(() => {
    if (controlled || !root.current) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.05 });
    io.observe(root.current);
    return () => io.disconnect();
  }, [controlled]);

  // Its own clock, when nobody else is driving. It picks up where it stopped.
  const ended = useRef(onEnd);
  const now = useRef(0);
  useEffect(() => void (ended.current = onEnd), [onEnd]);
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let frame = 0;
    const tick = (at: number) => {
      // After a pause of the whole page it goes on from the same place.
      const passed = Math.min(250, Math.max(0, at - last));
      last = at;
      let next = now.current + passed;
      if (next >= duration) {
        ended.current?.();
        next = loop ? next % duration : duration;
      }
      now.current = next;
      setClock(next);
      if (next < duration) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration, loop]);

  /* --------------------------------- sound -------------------------------- */

  const audio = useRef<AudioContext | null>(null);
  const loud = useRef<GainNode | null>(null);
  useEffect(() => () => void audio.current?.close().catch(() => {}), []);
  useEffect(() => {
    if (loud.current && audio.current) loud.current.gain.setTargetAtTime(volume, audio.current.currentTime, 0.02);
  }, [volume]);

  useEffect(() => {
    const ctx = audio.current;
    if (!heard || !sound || !playing || !ctx || !loud.current) return;
    const { left, right, rate } = kineticAudio(scenes, { bpm, beat });
    const track = ctx.createBuffer(2, left.length, rate);
    track.copyToChannel(left, 0);
    track.copyToChannel(right, 1);
    let source: AudioBufferSourceNode | null = null;
    let from = 0;
    const play = () => {
      source?.stop();
      source = ctx.createBufferSource();
      source.buffer = track;
      source.loop = loop;
      source.connect(loud.current!);
      const at = Math.min(now.current / 1000, track.duration);
      source.start(0, at);
      from = ctx.currentTime - at;
    };
    // The picture leads. Should the two drift apart, the sound catches up.
    // While the picture is held, as in a tab nobody is looking at, it waits quietly.
    let seen = -1;
    let held = 0;
    const watch = setInterval(() => {
      // The speakers take a moment to wake up.
      if (ctx.state !== "running" || !ctx.currentTime) return;
      held = now.current === seen ? held + 1 : 0;
      seen = now.current;
      if (held) {
        if (held > 3) {
          source?.stop();
          source = null;
        }
        return;
      }
      if (!source) return play();
      const gap = Math.abs((((ctx.currentTime - from) * 1000) % duration) - now.current);
      if (Math.min(gap, duration - gap) > 90) play();
    }, 100);
    return () => {
      clearInterval(watch);
      source?.stop();
    };
  }, [heard, sound, playing, scenes, bpm, beat, loop, duration]);

  const listen = () => {
    if (!audio.current) {
      const ctx = (audio.current = new AudioContext());
      loud.current = ctx.createGain();
      loud.current.gain.value = volume;
      loud.current.connect(ctx.destination);
    }
    void audio.current.resume();
    setHeard((on) => !on);
  };

  /* -------------------------------- picture ------------------------------- */

  useBrowserLayoutEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const measure = () => {
      const ratio = Math.min(pixelRatio ?? window.devicePixelRatio ?? 1, 4096 / Math.max(1, el.clientWidth, el.clientHeight));
      setSize([Math.round(el.clientWidth * ratio), Math.round(el.clientHeight * ratio)]);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pixelRatio]);

  // A font that arrives late is measured and drawn again as soon as it is here.
  useEffect(() => {
    if (!root.current || !document.fonts) return;
    let here = true;
    const family = getComputedStyle(root.current).fontFamily;
    const words = said(scenes);
    void Promise.all([400, 700, 900].map((w) => document.fonts.load(`${w} 40px ${family}`, words)).concat(document.fonts.load(`700 40px ${serif}`, words), document.fonts.load(`700 40px ${hand}`, words))).then(
      () => {
        if (!here) return;
        forgetWidths();
        setLoaded((n) => n + 1);
      },
      () => {},
    );
    return () => void (here = false);
  }, [font, serif, hand, scenes]);

  const [width, height] = size;
  // Small pictures of the objects on a page, large ones for a big screen or an export.
  const large = Math.min(width, height) > 1150 ? "-large" : "";
  const objects = useMemo(() => {
    const all = new Set<KineticObject>();
    for (const s of scenes) {
      if (s.scene === "object") all.add(s.object ?? "can");
      if (s.scene === "build") all.add(s.object ?? "rook");
      if (s.scene === "symbols" && s.object) all.add(s.object);
      if (s.scene === "assemble") all.add("lens");
      if (s.scene === "rings" || s.scene === "script" || s.scene === "keys" || s.scene === "credit") all.add("key");
    }
    return Array.from(all);
  }, [scenes]);

  // The still picture is the title once it has settled, or the last scene.
  const title = film.scenes.find((s) => s.scene.scene === "title") ?? film.scenes[film.scenes.length - 1];
  const moment = still ? (title ? title.start + title.ms * 0.9 : 0) : Math.min(Math.max(0, controlled ? time : clock), duration - 0.01);

  useBrowserLayoutEffect(() => {
    const el = canvas.current;
    if (!el || !root.current || !store.current || width < 2 || height < 2) return;
    if (el.width !== width || el.height !== height) {
      el.width = width;
      el.height = height;
    }
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const one = film.scenes.findLast((s) => moment >= s.start) ?? film.scenes[0];
    if (!one) return ctx.clearRect(0, 0, width, height);
    const ready = (img: Element | null | undefined) => (img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0 ? img : null);
    const kept = Array.from(store.current.children) as HTMLImageElement[];
    drawScene(
      ctx,
      {
        width,
        height,
        ink,
        paper,
        bright,
        focus,
        folder,
        select,
        serif,
        hand,
        font: getComputedStyle(root.current).fontFamily,
        photos: kept.filter((i) => i.dataset.photo !== undefined).map(ready),
        sprite: (name) => ready(kept.find((i) => i.dataset.object === name)),
      },
      one.scene,
      ((moment - one.start) / one.ms) * STEPS[one.scene.scene] * NOTE,
    );
  });

  const arrived = () => setLoaded((n) => n + 1);
  return (
    <div ref={root} className={cn("relative overflow-hidden", className)} style={{ background: paper, fontFamily: font }}>
      <canvas ref={canvas} role="img" aria-label={said(scenes)} className="absolute inset-0 h-full w-full" />
      <div ref={store} hidden data-motion-skip="">
        {objects.map((name) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={name} data-object={name} src={`${assets}/${name}${large}.webp`} alt="" onLoad={arrived} />
        ))}
        {photos.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={`${i}${src}`} data-photo="" src={src} alt="" onLoad={arrived} />
        ))}
      </div>
      {sound && !controlled && !still && (
        <button
          type="button"
          onClick={listen}
          aria-pressed={heard}
          aria-label={heard ? "Turn the sound off" : "Turn the sound on"}
          className="absolute bottom-3 right-3 grid size-10 cursor-pointer place-items-center rounded-full bg-black/80 text-white backdrop-blur-sm transition active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" />
            {heard ? <path d="M15 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
          </svg>
        </button>
      )}
    </div>
  );
}
