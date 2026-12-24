"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "../_lib/cn";
import { BEAT, BEATS, drawStory, forgetWidths, type StoryScene, type StorySceneName, type StoryScreen } from "./scenes";
import { mixStory, storyCues, type StoryAudio } from "./sounds";

export type { StoryRow, StoryScene, StoryScreen } from "./scenes";
export type { StoryAudio, StoryCue, StorySound } from "./sounds";

export interface ProductStoryProps {
  /** The film, scene by scene. Leave some out, repeat them or put them in another order. */
  scenes?: StoryScene[];
  /** The name of your product. Its first letter stands in when there is no logo. */
  name?: string;
  /** Address of your logo. */
  logo?: string;
  /** Your photos, behind the questions and the reminders. Without any, the light is drawn. */
  photos?: string[];
  /** The colours the ribbon and the words run through. */
  colors?: string[];
  /** Colours of the switches and ticks, the words, the light background and the dark one. */
  accent?: string;
  ink?: string;
  paper?: string;
  deep?: string;
  font?: string;
  /** The tempo. Every scene is cut to it, so a higher number makes the whole film faster. */
  bpm?: number;
  /** Shows a button that turns the sound on. Browsers keep a page quiet until someone presses something. */
  sound?: boolean;
  /** How loud everything is, and the warm tone below it. From 0 to 1. */
  volume?: number;
  music?: number;
  /** Begin again at the end. */
  loop?: boolean;
  /** Play only while the block is on screen. */
  startInView?: boolean;
  /** Drive it yourself: the moment to show, in ms. It is silent then. */
  time?: number;
  /** Pixels drawn for each pixel of the page. The screen's own when left out. */
  pixelRatio?: number;
  onEnd?: () => void;
  className?: string;
}

const RECEPTION: StoryScreen = {
  kind: "window",
  title: "Reception",
  note: "Walk-ins and live waiting room",
  button: "+ Walk-in",
  menu: ["Dashboard", "Appointments", "Patients", "Doctors", "Finance", "Analytics", "Prints", "Settings"],
  counts: [["Upcoming", "6"], ["Waiting room", "3"], ["With doctor", "2"], ["Completed", "14"]],
  rows: [
    { title: "Mariam Fouad", note: "Follow-up, 10:20", tag: "With doctor" },
    { title: "Omar Khaled", note: "First visit, walk-in", tag: "Just arrived", then: "Waiting room" },
    { title: "Salma Tarek", note: "Follow-up, 10:40", tag: "Upcoming" },
    { title: "Hana Mostafa", note: "First visit, 11:00", tag: "Upcoming" },
    { title: "Karim Adel", note: "Follow-up, 11:20", tag: "Upcoming" },
  ],
};
const MEDICINE: StoryScreen = {
  title: "My medicine",
  note: "From your last visit",
  menu: ["Home", "My care", "Map", "Profile"],
  rows: [
    { title: "Vitamin D", note: "Once a week, Friday", on: true },
    { title: "Paracetamol 500 mg", note: "Twice a day, after food", on: false },
    { title: "Eye drops", note: "Before sleep", on: true },
    { title: "Follow-up visit", note: "Sunday, 5:00 pm", on: true },
  ],
};

/** The film you get when you pass no scenes: HealNote, a system for clinics and an app for their patients. */
export const healnoteStory: StoryScene[] = [
  { scene: "logo" },
  { scene: "title", big: "Care", text: "that", accent: "remembers." },
  { scene: "words", text: "A calmer way to run your" },
  { scene: "wall", word: "clinic" },
  { scene: "ask", before: "Who’s", after: "next?", screen: RECEPTION },
  { scene: "act", text: "Check them in.", gesture: "circle", screen: RECEPTION, pick: 1, answer: "Omar is checked in", detail: "He’s in the waiting room, and the doctor can already see him." },
  { scene: "ask", before: "Did I", after: "take it?", screen: MEDICINE },
  { scene: "act", text: "Remind me.", gesture: "squiggle", screen: MEDICINE, pick: 1, answer: "Reminder is on", detail: "Every day at 8:00 am and 8:00 pm, until 10 January." },
  { scene: "mark", text: "Nobody is forgotten." },
  {
    scene: "remind",
    text: "Right on time.",
    alerts: [
      { title: "Time for your medicine", note: "Paracetamol 500 mg, after food", time: "8:00 am" },
      { title: "Your visit is tomorrow", note: "Sunday, 5:00 pm", time: "6:30 pm" },
      { title: "Salma got her reminder", note: "Sent on WhatsApp", time: "now" },
    ],
  },
  { scene: "end", line: "Everything is in your hands.", address: "healnote.health" },
];

const RECEPTION_AR: StoryScreen = {
  kind: "window",
  title: "الاستقبال",
  note: "الحضور وغرفة الانتظار",
  button: "+ حضور",
  menu: ["الرئيسية", "المواعيد", "المرضى", "الأطباء", "المالية", "التحليلات", "الطباعة", "الإعدادات"],
  counts: [["قادم", "٦"], ["في الانتظار", "٣"], ["مع الطبيب", "٢"], ["مكتمل", "١٤"]],
  rows: [
    { title: "مريم فؤاد", note: "متابعة، ١٠:٢٠", tag: "مع الطبيب" },
    { title: "عمر خالد", note: "زيارة أولى، بدون موعد", tag: "وصل الآن", then: "في الانتظار" },
    { title: "سلمى طارق", note: "متابعة، ١٠:٤٠", tag: "قادم" },
    { title: "هنا مصطفى", note: "زيارة أولى، ١١:٠٠", tag: "قادم" },
    { title: "كريم عادل", note: "متابعة، ١١:٢٠", tag: "قادم" },
  ],
};
const MEDICINE_AR: StoryScreen = {
  title: "أدويتي",
  note: "من زيارتك الأخيرة",
  menu: ["الرئيسية", "رعايتي", "الخريطة", "حسابي"],
  rows: [
    { title: "فيتامين د", note: "مرة في الأسبوع، الجمعة", on: true },
    { title: "باراسيتامول ٥٠٠ مجم", note: "مرتين يوميًا بعد الأكل", on: false },
    { title: "قطرة للعين", note: "قبل النوم", on: true },
    { title: "زيارة متابعة", note: "الأحد، ٥:٠٠ م", on: true },
  ],
};

/** The same film in Arabic, reading from right to left. */
export const healnoteStoryArabic: StoryScene[] = [
  { scene: "logo" },
  { scene: "title", big: "رعاية", accent: "تتذكرك." },
  { scene: "words", text: "طريقة أهدأ لإدارة" },
  { scene: "wall", word: "عيادتك" },
  { scene: "ask", before: "مين", after: "التالي؟", screen: RECEPTION_AR },
  { scene: "act", text: "سجّل حضوره.", gesture: "circle", screen: RECEPTION_AR, pick: 1, answer: "تم تسجيل حضور عمر", detail: "هو الآن في غرفة الانتظار، والطبيب يراه في القائمة." },
  { scene: "ask", before: "أخدت", after: "الدواء؟", screen: MEDICINE_AR },
  { scene: "act", text: "فكّرني.", gesture: "squiggle", screen: MEDICINE_AR, pick: 1, answer: "تم تشغيل التذكير", detail: "كل يوم ٨:٠٠ ص و٨:٠٠ م حتى ١٠ يناير." },
  { scene: "mark", text: "لا أحد يُنسى." },
  {
    scene: "remind",
    text: "في وقته تمامًا.",
    alerts: [
      { title: "حان وقت الدواء", note: "باراسيتامول ٥٠٠ مجم بعد الأكل", time: "٨:٠٠ ص" },
      { title: "موعدك غدًا", note: "الأحد، ٥:٠٠ م", time: "٦:٣٠ م" },
      { title: "وصل التذكير إلى سلمى", note: "عبر واتساب", time: "الآن" },
    ],
  },
  { scene: "end", line: "كل شيء بين يديك.", address: "healnote.health" },
];

/** When each scene begins and how long it lasts, in ms. */
export function storyTimeline(scenes: StoryScene[] = healnoteStory, bpm = 100) {
  const beat = 60000 / Math.max(20, bpm);
  let start = 0;
  const placed = scenes.map((scene) => {
    const ms = Math.max(0.5, scene.beats ?? BEATS[scene.scene]) * beat;
    const one = { scene, start, ms };
    start += ms;
    return one;
  });
  return { scenes: placed, duration: start };
}

/** The sound of the whole film as stereo samples, to play or save. */
export function storyAudio(scenes: StoryScene[] = healnoteStory, { bpm = 100, music = 0.7, volume = 1 }: { bpm?: number; music?: number; volume?: number } = {}): StoryAudio {
  const line = storyTimeline(scenes, bpm);
  return mixStory(storyCues(line.scenes, Math.max(20, bpm), music), line.duration, volume);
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

const COLORS = ["#3bb79f", "#4fb3e8", "#7a8cf4", "#ee86b7", "#ff9f7f", "#f6cf7a"];
const NONE: string[] = [];
const WITH_PHOTO: StorySceneName[] = ["ask", "mark", "remind"];

/** The words of the film in a sentence, for people who cannot see it. */
const said = (scenes: StoryScene[]) =>
  Array.from(
    new Set(
      scenes.flatMap((s) => {
        switch (s.scene) {
          case "logo":
            return [];
          case "title":
            return [[s.big, s.text, s.accent].filter(Boolean).join(" ")];
          case "wall":
            return [s.word];
          case "ask":
            return [`${s.before} ${s.after ?? ""}`.trim()];
          case "act":
            return [s.text, s.answer ?? "", s.detail ?? ""];
          case "remind":
            return [s.text ?? "", ...s.alerts.map((a) => a.title)];
          case "end":
            return [s.line ?? "", s.address ?? ""];
          default:
            return [s.text];
        }
      }),
    ),
  )
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ");

/**
 * A product film. Words tumble, a ribbon of colour runs through, your screens
 * are circled and answer, and reminders ring. Every frame is worked out from the
 * time alone, and the sound is made in code.
 */
export function ProductStory({
  scenes = healnoteStory,
  name = "HealNote",
  logo = "https://tomm.one/art/story/healnote.webp",
  photos = NONE,
  colors = COLORS,
  accent = "#2f9e8a",
  ink = "#16202c",
  paper = "#fdfdfc",
  deep = "#12283d",
  font,
  bpm = 100,
  sound = true,
  volume = 0.85,
  music = 0.7,
  loop = true,
  startInView = true,
  time,
  pixelRatio,
  onEnd,
  className,
}: ProductStoryProps) {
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

  const film = useMemo(() => storyTimeline(scenes, bpm), [scenes, bpm]);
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
    const { left, right, rate } = storyAudio(scenes, { bpm, music });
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
  }, [heard, sound, playing, scenes, bpm, music, loop, duration]);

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
    void Promise.all([400, 500, 650].map((w) => document.fonts.load(`${w} 40px ${family}`, words))).then(
      () => {
        if (!here) return;
        forgetWidths();
        setLoaded((n) => n + 1);
      },
      () => {},
    );
    return () => void (here = false);
  }, [font, scenes]);

  const [width, height] = size;
  const pictures = useMemo(() => Array.from(new Set([logo, ...photos, ...scenes.flatMap((s) => ("screen" in s && s.screen.image ? [s.screen.image] : []))].filter(Boolean))), [logo, photos, scenes]);

  // The still picture is the end, once it has settled.
  const title = film.scenes.findLast((s) => s.scene.scene === "end") ?? film.scenes[film.scenes.length - 1];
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
    const index = Math.max(0, film.scenes.findLastIndex((s) => moment >= s.start));
    const one = film.scenes[index];
    if (!one) return ctx.clearRect(0, 0, width, height);
    const kept = Array.from(store.current.children) as HTMLImageElement[];
    const picture = (url: string) => {
      const img = kept.find((i) => i.dataset.picture === url);
      return img?.complete && img.naturalWidth > 0 ? img : null;
    };
    const mark = logo ? picture(logo) : null;
    // The photos are taken in turn by the scenes that have one behind them.
    const turn = film.scenes.slice(0, index).filter((s) => WITH_PHOTO.includes(s.scene.scene)).length;
    drawStory(
      ctx,
      {
        width,
        height,
        ink,
        paper,
        deep,
        accent,
        colors,
        name,
        font: getComputedStyle(root.current).fontFamily,
        logo: mark,
        logoShape: mark ? mark.naturalWidth / mark.naturalHeight : 1,
        photo: photos.length ? picture(photos[turn % photos.length]) : null,
        picture,
        before: film.scenes[index - 1]?.scene.scene,
      },
      one.scene,
      ((moment - one.start) / one.ms) * BEATS[one.scene.scene] * BEAT,
    );
  });

  const arrived = () => setLoaded((n) => n + 1);
  return (
    <div ref={root} className={cn("relative overflow-hidden", className)} style={{ background: paper, fontFamily: font }}>
      <canvas ref={canvas} data-motion-whole="" role="img" aria-label={said(scenes)} className="absolute inset-0 h-full w-full" />
      <div ref={store} hidden data-motion-skip="">
        {pictures.map((src) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} data-picture={src} src={src} alt="" onLoad={arrived} />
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
