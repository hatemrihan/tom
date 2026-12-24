import { BEAT, BEATS, alertAt, pieces, type StoryScene, type StorySceneName } from "./scenes";

/**
 * The sound of Product Story: a heartbeat, soft bells, a warm tone below, and the
 * small sounds of what happens on screen. Nothing is a recording. Every note is
 * worked out in code, so there is nothing to load and nothing to license.
 */

export type StorySound = "pad" | "heart" | "whoosh" | "pop" | "pen" | "bell" | "tick" | "glow" | "low";

/** One sound at one moment. */
export interface StoryCue {
  /** ms from the start. */
  at: number;
  sound: StorySound;
  gain: number;
  /** From -1, left, to 1, right. */
  pan: number;
  /** 1 is usual, 2 an octave higher. */
  pitch: number;
}

/** Two channels of sound, `rate` samples a second. */
export interface StoryAudio {
  left: Float32Array<ArrayBuffer>;
  right: Float32Array<ArrayBuffer>;
  rate: number;
}

type Hit = [q: number, sound: StorySound, gain?: number, pan?: number, pitch?: number];
const note = (half: number) => 2 ** (half / 12);

/** What is heard in each scene, in seconds at its usual length. */
const HITS: { [S in StorySceneName]: (s: Extract<StoryScene, { scene: S }>, end: number) => Hit[] } = {
  logo: () => [
    [0, "glow", 0.6],
    [0.36, "heart", 1],
    [0.56, "heart", 0.7, 0, 1.15],
  ],
  title: (s) => [
    ...pieces(s.big).map((_, i): Hit => [i * 0.035, "pop", 0.5, i % 2 ? 0.3 : -0.3, 0.7 + i * 0.09]),
    [0.95, "whoosh", 0.5, -0.2, 1.1],
    [1.3, "glow", 0.7, 0.2, 1.5],
    [2.85, "tick", 0.5, 0.4, 1.3],
  ],
  words: (s, end) => {
    const list = s.text.trim().split(/\s+/);
    return list.map((_, i): Hit => [i * Math.min(0.3, (end - 0.7) / list.length), "tick", 0.45, (i % 3) * 0.2 - 0.2, 1 + (i % 4) * 0.12]);
  },
  wall: (_, end) => [
    [0, "low", 0.6],
    [0, "whoosh", 0.45, 0, 1.3],
    [end - 0.42, "whoosh", 0.85, 0, 0.75],
  ],
  ask: (s, end) => [
    [0.05, "low", 0.5],
    [0.12, "whoosh", 0.6, 0.5, 0.9],
    [0.7, "whoosh", 0.35, -0.5, 1.3],
    [0.85, "pop", 0.45, -0.5, 0.9],
    ...(s.after ? ([[1.1, "pop", 0.45, 0.5, 1.1]] as Hit[]) : []),
    [end - 0.8, "glow", 0.55],
  ],
  act: (s) => [
    [0, "whoosh", 0.8, 0.2, 0.8],
    [0.9, "whoosh", 0.35, 0.6, 1.4],
    [1.45, "glow", 0.5, 0.4],
    ...(s.gesture === "tap" ? ([[2.4, "tick", 1, 0.4, 0.8]] as Hit[]) : ([[1.75, "pen", 0.75, 0.3], [2.2, "pen", 0.75, 0.5, 1.15]] as Hit[])),
    [3, "whoosh", 0.3, 0.4, 1.7],
    [3.24, "tick", 0.7, 0.4],
    ...(s.answer ? ([[3.95, "bell", 0.6, 0.35], [4.1, "bell", 0.75, 0.35, note(5)]] as Hit[]) : []),
  ],
  mark: () => [
    [0.3, "pen", 0.55, -0.3, 0.9],
    [0.6, "pen", 0.45, 0.3, 1.1],
    [1.15, "tick", 0.7, 0.4, 1.2],
  ],
  remind: (s, end) =>
    s.alerts.slice(0, 4).flatMap((_, i, all): Hit[] => {
      const at = alertAt(i, all.length, end);
      return [
        [at, "pop", 0.4, 0, 0.7],
        [at + 0.04, "bell", 0.85, -0.2, note([-7, -5, -3, 0][i])],
        [at + 0.2, "bell", 0.7, 0.2, note([0, 2, 5, 9][i])],
      ];
    }),
  end: (s) => [
    [0, "pen", 0.5, -0.3, 0.8],
    [0.5, "pen", 0.45, 0.3, 0.95],
    [1.16, "heart", 1.2],
    [1.36, "heart", 0.85, 0, 1.15],
    [1.84, "bell", 0.6, -0.2, note(-7)],
    [1.9, "bell", 0.6, 0.2],
    ...(s.line ? ([[2.05, "glow", 0.8]] as Hit[]) : []),
  ],
};

/** Four soft chords, a bar each: home, a little sadder, open, hopeful. In half steps from the D below middle C. */
const CHORDS = [
  [0, 7, 12],
  [-3, 4, 9],
  [-7, 5, 9],
  [-5, 7, 11],
];

/** How full the tone below is in each scene: it opens quietly, swells at the wall, holds its breath at the selected line, and comes home at the end. */
const SWELL: Record<StorySceneName, number> = { logo: 0.4, title: 0.6, words: 0.75, wall: 1.15, ask: 0.8, act: 1, mark: 0.45, remind: 0.85, end: 1 };

/** Every sound of a film, in order. `music` is how loud the warm tone below is. */
export function storyCues(placed: { scene: StoryScene; start: number; ms: number }[], bpm: number, music: number): StoryCue[] {
  const cues: StoryCue[] = [];
  const beat = 60000 / bpm;
  const total = placed.length ? placed[placed.length - 1].start + placed[placed.length - 1].ms : 0;
  for (const { scene, start, ms } of placed) {
    const end = BEATS[scene.scene] * BEAT;
    for (const [q, sound, gain = 1, pan = 0, pitch = 1] of (HITS[scene.scene] as (s: StoryScene, end: number) => Hit[])(scene, end)) cues.push({ at: start + (q / end) * ms, sound, gain, pan, pitch });
  }
  if (music <= 0) return cues.sort((a, b) => a.at - b.at);
  const add = (at: number, sound: StorySound, gain: number, half: number, pan = 0) => cues.push({ at, sound, gain: gain * music, pan, pitch: note(half) });
  const last = placed[placed.length - 1];
  const closing = last?.scene.scene === "end" ? last.start + (1.84 / (BEATS.end * BEAT)) * last.ms : total;
  for (let bar = 0; bar * beat * 4 < closing - beat; bar++) {
    const at = bar * beat * 4;
    const now = placed.findLast((p) => at >= p.start - 1)?.scene.scene;
    for (const half of CHORDS[bar % 4]) add(at, "pad", 0.55 * SWELL[now ?? "act"], half, half % 2 ? 0.3 : -0.3);
  }
  // Home again.
  if (last?.scene.scene === "end") for (const half of [0, 7, 16]) add(closing, "pad", 0.7, half);
  return cues.sort((a, b) => a.at - b.at);
}

/* -------------------------------- the maker ------------------------------- */

const RATE = 44100;
const TAU = Math.PI * 2;
const D3 = 146.83;
const LENGTH: Record<StorySound, number> = { pad: 4.2, heart: 0.34, whoosh: 0.62, pop: 0.13, pen: 0.5, bell: 2.2, tick: 0.09, glow: 1.5, low: 1.1 };
/** How much of each goes into the room around it. */
const ROOM: Record<StorySound, number> = { pad: 0.4, heart: 0.12, whoosh: 0.25, pop: 0.2, pen: 0.12, bell: 0.45, tick: 0.22, glow: 0.6, low: 0.2 };

function make(sound: StorySound, p: number): Float32Array {
  const samples = new Float32Array(Math.ceil(LENGTH[sound] * RATE));
  let seed = 9001;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  let low = 0;
  let band = 0;
  /** Only the part of the noise around one frequency. */
  const around = (input: number, hz: number, narrow: number) => {
    const f = 2 * Math.sin(Math.PI * Math.min(0.16, hz / RATE));
    low += f * band;
    band += f * (input - low - narrow * band);
    return band;
  };
  let phase = 0;
  const tone = (hz: number) => Math.sin((phase += (TAU * hz) / RATE));
  const ring = (t: number, hz: number, fade: number) => (hz > 16000 ? 0 : Math.sin(TAU * hz * t) * Math.exp(-t * fade));
  const hump = (t: number) => Math.sin(Math.PI * Math.min(1, t / LENGTH[sound]));
  const at: Record<StorySound, (t: number) => number> = {
    pad: (t) => {
      const hz = D3 * p;
      const slow = hump(t) ** 1.2;
      return slow * (Math.sin(TAU * hz * t) + 0.7 * Math.sin(TAU * hz * 1.0035 * t) + 0.35 * Math.sin(TAU * hz * 2 * t + Math.sin(t * 2.2) * 0.6) + 0.12 * Math.sin(TAU * hz * 3.002 * t)) * 0.2;
    },
    heart: (t) => tone(p * (44 + 46 * Math.exp(-t * 34))) * Math.exp(-t * 15) * Math.min(1, t * 320) * 1.15,
    whoosh: (t) => {
      const x = t / LENGTH.whoosh;
      around(noise(), p * (200 + 1300 * Math.sin(Math.PI * x) ** 2), 0.8);
      return low * Math.sin(Math.PI * x ** 0.85) ** 2 * 0.7;
    },
    pop: (t) => tone(p * (290 + 480 * (1 - Math.exp(-t * 55)))) * Math.exp(-t * 40) * Math.min(1, t * 900) * 0.7,
    pen: (t) => around(noise(), p * (1900 + 600 * Math.sin(t * 31)), 0.5) * (0.55 + 0.45 * Math.sin(t * 27)) * hump(t) * 0.2,
    bell: (t) => {
      const hz = 880 * p;
      return (ring(t, hz, 2.6) + 0.45 * ring(t, hz * 2.0, 4.2) + 0.2 * ring(t, hz * 3.01, 7) + 0.1 * ring(t, hz * 5.4, 15)) * Math.min(1, t * 700) * 0.3;
    },
    tick: (t) => (ring(t, 1150 * p, 80) * 0.45 + ring(t, 1720 * p, 110) * 0.25) * Math.min(1, t * 2500),
    // Four notes that open one after another.
    glow: (t) => [587.33, 880, 1174.66, 1479.98].reduce((sum, hz, i) => (t < i * 0.07 ? sum : sum + ring(t - i * 0.07, hz * p, 3.6) * Math.min(1, (t - i * 0.07) * 60) * 0.1), 0),
    low: (t) => Math.tanh(tone(p * (48 + 34 * Math.exp(-t * 9))) * 1.2) * Math.exp(-t * 3.6) * Math.min(1, t * 90) * 0.7,
  };
  const voice = at[sound];
  const last = samples.length - 1;
  for (let i = 0; i <= last; i++) samples[i] = voice(i / RATE) * Math.min(1, (last - i) / 900);
  return samples;
}

/** A small, warm room. */
function room(send: Float32Array, spread: number): Float32Array {
  const heard = new Float32Array(send.length);
  for (const [size, back] of [[1557, 0.8], [1617, 0.79], [1491, 0.81], [1422, 0.82]]) {
    const line = new Float32Array(size * 2 + spread);
    let at = 0;
    let dull = 0;
    for (let i = 0; i < send.length; i++) {
      const was = line[at];
      // The echo loses its brightness each time round.
      dull = was * 0.62 + dull * 0.38;
      line[at] = send[i] + dull * back;
      heard[i] += was * 0.25;
      if (++at === line.length) at = 0;
    }
  }
  for (const size of [225 + spread, 556 + spread]) {
    const line = new Float32Array(size);
    let at = 0;
    for (let i = 0; i < heard.length; i++) {
      const was = line[at];
      const now = heard[i];
      line[at] = now + was * 0.5;
      heard[i] = was - now * 0.5;
      if (++at === size) at = 0;
    }
  }
  return heard;
}

const made = new Map<string, Float32Array>();

/** Mixes all the sounds of a film into one stereo recording, `duration` ms long. */
export function mixStory(cues: StoryCue[], duration: number, volume = 1): StoryAudio {
  const length = Math.max(1, Math.round((duration / 1000) * RATE));
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  const send = new Float32Array(length);
  for (const cue of cues) {
    const pitch = Math.round(cue.pitch * 10000) / 10000;
    const key = `${cue.sound}|${pitch}`;
    let voice = made.get(key);
    if (!voice) made.set(key, (voice = make(cue.sound, pitch)));
    const from = Math.max(0, Math.round((cue.at / 1000) * RATE));
    const angle = ((cue.pan + 1) * Math.PI) / 4;
    const l = Math.cos(angle) * cue.gain * 0.62;
    const r = Math.sin(angle) * cue.gain * 0.62;
    const wet = cue.gain * ROOM[cue.sound] * 0.62;
    const count = Math.min(voice.length, length - from);
    for (let i = 0; i < count; i++) {
      left[from + i] += voice[i] * l;
      right[from + i] += voice[i] * r;
      send[from + i] += voice[i] * wet;
    }
  }
  const wetLeft = room(send, 0);
  const wetRight = room(send, 23);
  for (let i = 0; i < length; i++) {
    // The last half second fades, so the end is never cut.
    const g = Math.min(1, (length - 1 - i) / (RATE * 0.5)) * volume;
    left[i] = Math.tanh((left[i] + wetLeft[i] * 0.55) * 2.1) * 0.9 * g;
    right[i] = Math.tanh((right[i] + wetRight[i] * 0.55) * 2.1) * 0.9 * g;
  }
  return { left, right, rate: RATE };
}
