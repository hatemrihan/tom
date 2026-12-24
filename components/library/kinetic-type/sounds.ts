import { NOTE, STEPS, every, pieces, symbolSlots, type KineticScene, type KineticSceneName } from "./scenes";

/**
 * The sounds of Kinetic Type. There are no recordings: every click, pop and
 * whoosh is worked out sample by sample, so there is nothing to load and nothing
 * to license, and the same film always sounds the same.
 */

export type KineticSound = "type" | "click" | "pop" | "drop" | "clack" | "tin" | "whoosh" | "key" | "stamp" | "boom" | "glass" | "glitch" | "scribble" | "blip" | "chime" | "kick" | "hat" | "clap" | "bass";

/** One sound at one moment. */
export interface KineticCue {
  /** ms from the start. */
  at: number;
  sound: KineticSound;
  /** How loud, 1 being usual. */
  gain: number;
  /** From -1, left, to 1, right. */
  pan: number;
  /** 1 is usual, 2 an octave higher. */
  pitch: number;
}

/** Sound as numbers: two channels, `rate` samples a second. */
export interface KineticAudio {
  left: Float32Array<ArrayBuffer>;
  right: Float32Array<ArrayBuffer>;
  rate: number;
}

type Hit = [q: number, sound: KineticSound, gain?: number, pan?: number, pitch?: number];

/** What is heard in each scene. `q` is in seconds, at the scene's usual length. */
const HITS: { [S in KineticSceneName]: (s: Extract<KineticScene, { scene: S }>, end: number) => Hit[] } = {
  object: (s) => [
    [0, "drop", 0.8, -0.1],
    [0.15, "whoosh", 0.45, 0.4, 1.5],
    [0.23, s.object === "can" || !s.object ? "tin" : "key", 0.75, 0.3],
    ...(s.after ? ([[0.55, "stamp", 0.7, 0.2, 1.3], [0.58, "pop", 0.5, 0.4]] as Hit[]) : []),
  ],
  desktop: (_, end) => [
    [0, "click", 1],
    [0, "whoosh", 0.4, 0, 1.2],
    ...[0.07, 0.09, 0.17].map((q, i): Hit => [q, "pop", 0.55, [-0.6, -0.1, 0.5][i], 1 + i * 0.18]),
    // The counters on the photos.
    ...Array.from({ length: 9 }, (_, i): Hit => [0.12 + i * ((end - 0.14) / 9), "hat", 0.16, i % 2 ? 0.5 : -0.5, 1.6]),
  ],
  typing: (s, end) => Array.from(s.text).flatMap((l, i, all): Hit[] => (l === " " ? [] : [[(i * end * 0.72) / all.length, "type", 0.9, 0, 0.92 + (i % 3) * 0.08]])),
  stack: (s) => [...pieces(s.top), ...pieces(s.bottom)].map((_, i, all): Hit => [i * every(all.length, 0.026, 0.24) + 0.02, i % 3 === 1 ? "clack" : "pop", 0.55, i % 2 ? 0.35 : -0.35, 0.8 + i * 0.12]),
  balls: (s, end) => [
    [0, "whoosh", 0.7],
    ...pieces(s.text)
      .filter((l) => l.trim())
      .map((_, i): Hit => [0.33 + ((i * 7) % 11) * 0.011, "clack", 0.5, ((i % 5) - 2) * 0.25, 0.8 + ((i * 5) % 7) * 0.07]),
    ...(s.word ? ([[0.36, "click", 0.7, -0.6], [0.56, "click", 0.6, 0.6, 1.2]] as Hit[]) : []),
    [0.62, "clack", 0.35, 0.5, 0.7],
    [end - 0.24, "whoosh", 0.9, 0, 0.8],
  ],
  rings: (_, end) => [
    [0.06, "key", 1.1, 0, 0.8],
    [0.02, "boom", 0.45, 0, 1.3],
    [end - 0.3, "whoosh", 0.45, 0, 1.3],
  ],
  assemble: (s) => [
    ...pieces(s.word).map((_, i): Hit => [0.01 + i * 0.03, i % 2 ? "pop" : "clack", 0.55, (i % 3) * 0.3 - 0.3, 0.85 + i * 0.1]),
    [0.16, "whoosh", 0.35, -0.5, 1.7],
    [0.27, "glass", 0.4, -0.4],
    ...(s.badge ? ([[0.43, "pop", 1, 0, 0.7]] as Hit[]) : []),
    ...(s.stamp ? ([[0.68, "stamp", 0.9, 0.3]] as Hit[]) : []),
  ],
  build: (s) => {
    const typed = pieces(s.word).length;
    const have = s.word.startsWith(s.start) ? pieces(s.start).length : 0;
    const apart = every(typed - have, 0.04, 0.2);
    return [
      [0, "drop", 0.7],
      [0.05, "type", 0.7],
      [0.2, "click", 0.8],
      [0.24, s.object === "lemon" ? "drop" : "key", 0.7, 0.3, 1.3],
      ...Array.from({ length: Math.max(0, typed - have) }, (_, i): Hit => [0.36 + i * apart, "type", 0.8, 0.1 + i * 0.06, 1 + i * 0.05]),
    ];
  },
  smear: (s, end) => [[0, "glitch", 0.8, 0.2], [s.emoji ? 0.18 : end - 0.09, "glitch", 0.6, -0.3, 1.4], ...(s.emoji ? ([[0.22, "pop", 0.9, 0, 0.8]] as Hit[]) : [])],
  symbols: (s, end) => {
    const { count, slot } = symbolSlots(s.symbols, s.object, end);
    return [...s.symbols.map((_, i): Hit => [i * slot, "blip", 0.6, 0, [1, 1.5, 1.25, 2][i % 4]]), ...(s.object ? ([[count * slot, "click", 0.8], [count * slot + 0.04, "key", 0.8, 0, 0.8]] as Hit[]) : [])];
  },
  script: (s) => [
    [0, "scribble", 0.6, -0.3, 0.8],
    ...(s.words[1] ? ([[0.27, "scribble", 0.9, 0.3, 1.2]] as Hit[]) : []),
    ...(s.label ? ([[0.62, "key", 1, -0.2]] as Hit[]) : []),
    ...(s.words[2] ? ([[0.68, "pop", 0.8, 0.2, 0.8]] as Hit[]) : []),
  ],
  orbit: (_, end) => [
    [0, "whoosh", 0.6, 0, 0.9],
    [0.05, "pop", 0.8, 0, 1.1],
    [0.13, "pop", 0.6, 0, 1.6],
    [end - 0.26, "whoosh", 0.5, 0, 1.6],
  ],
  blocks: (_, end) => [
    [0, "stamp", 1, 0, 0.9],
    [0.03, "whoosh", 0.7, 0, 0.7],
    ...[0.1, 0.17, 0.24].map((q, i): Hit => [q, "clack", 0.4, i % 2 ? 0.6 : -0.6, 0.6 - i * 0.08]),
    [end - 0.24, "whoosh", 0.7, 0, 1.4],
  ],
  keys: (s) => [...pieces(s.letters).map((_, i, all): Hit => [i * every(all.length, 0.045, 0.1) + 0.05, "key", 1, i % 2 ? 0.3 : -0.3, 1 + (i % 2) * 0.15]), ...(s.word ? ([[0.25, "drop", 0.8], [0.4, "drop", 0.4, 0, 1.3]] as Hit[]) : [])],
  huge: (_, end) => [
    [0, "boom", 1.2],
    [0, "stamp", 0.8],
    [end - 0.2, "whoosh", 0.6, 0, 1.2],
  ],
  tags: (s) => [
    [0, "drop", 0.6, -0.3],
    [0.21, "whoosh", 0.4, 0.4, 1.5],
    ...s.tags.map((_, i, all): Hit => [0.38 + i * every(all.length, 0.048, 0.38), "pop", 0.6, ((i * 3) % 5) * 0.2 - 0.4, 0.8 * 1.0905 ** (i % 12)]),
  ],
  title: () => [...Array.from({ length: 5 }, (_, i): Hit => [i * 0.075, "clack", 0.45, i % 2 ? 0.3 : -0.3, 1 + ((i * 3) % 4) * 0.2]), [0.36, "chime", 0.7]],
  lines: (s) => s.lines.map((_, i): Hit => [i * 0.035, "type", 0.5]),
  credit: (s, end) => [[0.06, "key", 1], ...s.lines.map((_, i): Hit => [(i * end) / s.lines.length + 0.02, i === s.lines.length - 1 ? "chime" : "type", i === s.lines.length - 1 ? 0.6 : 0.5])],
};

/** Scenes that go without the beat, to let the piece breathe. */
const QUIET: KineticSceneName[] = ["typing", "lines", "credit"];

/** Every sound of a film, in order. `beat` adds drums and a bass line at that loudness. */
export function kineticCues(placed: { scene: KineticScene; start: number; ms: number }[], bpm: number, beat: number): KineticCue[] {
  const cues: KineticCue[] = [];
  for (const { scene, start, ms } of placed) {
    const end = STEPS[scene.scene] * NOTE;
    const hits = (HITS[scene.scene] as (s: KineticScene, end: number) => Hit[])(scene, end);
    for (const [q, sound, gain = 1, pan = 0, pitch = 1] of hits) cues.push({ at: start + (q / end) * ms, sound, gain, pan, pitch });
    if (beat <= 0 || QUIET.includes(scene.scene)) continue;
    const step = 60000 / bpm / 4;
    for (let n = Math.ceil(start / step - 0.01); n * step < start + ms - 1; n++) {
      const add = (sound: KineticSound, gain: number, pan = 0, pitch = 1) => cues.push({ at: n * step, sound, gain: gain * beat, pan, pitch });
      if (n % 4 === 0) add("kick", 0.95);
      if (n % 4 === 2) add("hat", 0.4, 0.15);
      if (n % 2 === 1) add("hat", 0.16, -0.25, 1.3);
      if (n % 8 === 4) add("clap", 0.5);
      const note = [1, 0, 0, 1, 0, 0, 1.5, 0, 0, 0, 1, 0, 0, 1.189, 0, 0][n % 16];
      if (note) add("bass", 0.6, 0, note * [1, 1, 0.794, 0.891][Math.floor(n / 16) % 4]);
    }
  }
  return cues.sort((a, b) => a.at - b.at);
}

/* -------------------------------- the maker ------------------------------- */

const RATE = 44100;
const TAU = Math.PI * 2;
const LENGTH: Record<KineticSound, number> = {
  type: 0.06, click: 0.07, pop: 0.11, drop: 0.14, clack: 0.07, tin: 0.7, whoosh: 0.42, key: 0.13, stamp: 0.22, boom: 0.95,
  glass: 0.8, glitch: 0.13, scribble: 0.24, blip: 0.1, chime: 1.6, kick: 0.24, hat: 0.05, clap: 0.16, bass: 0.24,
};

function make(sound: KineticSound, pitch: number): Float32Array {
  const samples = new Float32Array(Math.ceil(LENGTH[sound] * RATE));
  let seed = 9001;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  // Keeps only the part of the noise around one frequency.
  let low = 0;
  let band = 0;
  const around = (input: number, hz: number, narrow: number) => {
    const f = 2 * Math.sin(Math.PI * Math.min(0.16, hz / RATE));
    low += f * band;
    band += f * (input - low - narrow * band);
    return band;
  };
  let phase = 0;
  /** A pure tone whose pitch may slide. */
  const tone = (hz: number) => Math.sin((phase += (TAU * hz) / RATE));
  const ring = (t: number, hz: number, fade: number) => Math.sin(TAU * hz * t) * Math.exp(-t * fade);

  const p = pitch;
  const at: Record<KineticSound, (t: number) => number> = {
    type: (t) => around(noise(), 3400 * p, 0.5) * Math.exp(-t * 150) * 1.1 + ring(t, 210 * p, 90) * 0.5,
    click: (t) => around(noise(), 4200 * p, 0.35) * (Math.exp(-t * 420) + (t > 0.032 ? 0.6 * Math.exp(-(t - 0.032) * 420) : 0)) * 1.5,
    pop: (t) => tone(p * (300 + 620 * (1 - Math.exp(-t * 60)))) * Math.exp(-t * 48) * 0.85,
    drop: (t) => tone(p * (170 + 420 * Math.exp(-t * 34))) * Math.exp(-t * 28) * 0.9,
    clack: (t) => ring(t, 1240 * p, 95) * 0.5 + ring(t, 2310 * p, 130) * 0.32 + ring(t, 420 * p, 85) * 0.4 + noise() * Math.exp(-t * 900) * 0.35,
    tin: (t) =>
      ring(t, 612 * p, 9) * 0.22 + ring(t, 1433 * p, 11) * 0.2 + ring(t, 2219 * p, 13) * 0.17 + ring(t, 3547 * p, 17) * 0.13 + ring(t, 5120 * p, 24) * 0.08 + around(noise(), 2600 * p, 0.3) * Math.exp(-t * 160) * 0.9,
    whoosh: (t) => {
      const x = t / LENGTH.whoosh;
      // What is left below the moving frequency is soft, like air.
      around(noise(), p * (240 + 1700 * Math.sin(Math.PI * x) ** 2), 0.7);
      return low * Math.sin(Math.PI * x ** 0.8) ** 2 * 1.5;
    },
    key: (t) =>
      ring(t, 148 * p, 42) * 0.75 + around(noise(), 1500 * p, 0.45) * (Math.exp(-t * 170) + (t > 0.062 ? 0.45 * Math.exp(-(t - 0.062) * 230) : 0)) * 1.15 + ring(t, 690 * p, 85) * 0.22,
    stamp: (t) => tone(p * (62 + 150 * Math.exp(-t * 42))) * Math.exp(-t * 19) * 0.95 + around(noise(), 1100 * p, 0.7) * Math.exp(-t * 75) * 0.75,
    boom: (t) => Math.tanh(tone(p * (37 + 95 * Math.exp(-t * 17))) * 1.7) * Math.exp(-t * 4.2) * 0.95 + around(noise(), 700 * p, 0.8) * Math.exp(-t * 34) * 0.6,
    glass: (t) => ring(t, 2093 * p, 7) * 0.28 + ring(t, 3136 * p, 9) * 0.2 + ring(t, 5588 * p, 13) * 0.12 + ring(t, 7902 * p, 20) * 0.06,
    glitch: (t) => {
      // A handful of short buzzes with holes between them.
      const n = Math.floor(t / 0.0145);
      const kind = (n * 7919 + 13) % 5;
      const hz = p * [180, 960, 420, 2400, 90][kind];
      return (n % 4 === 2 ? 0 : 1) * ((t * hz) % 1 < 0.5 ? 0.32 : -0.32) * (kind === 3 ? 0.5 : 1) + (kind === 4 ? noise() * 0.28 : 0);
    },
    scribble: (t) => around(noise(), p * (2300 + 900 * Math.sin(t * 52)), 0.4) * Math.abs(Math.sin(t * 40)) * Math.sin((Math.PI * t) / LENGTH.scribble) * 0.75,
    blip: (t) => Math.tanh(Math.sin(TAU * 523.25 * p * t) * 2.2) * Math.exp(-t * 26) * 0.42,
    chime: (t) => [523.25, 659.25, 783.99, 1046.5].reduce((sum, hz, i) => (t < i * 0.045 ? sum : sum + (ring(t - i * 0.045, hz * p, 3.4) + 0.3 * ring(t - i * 0.045, hz * 2.003 * p, 6)) * 0.19), 0),
    kick: (t) => tone(47 + 135 * Math.exp(-t * 46)) * Math.exp(-t * 15) + noise() * Math.exp(-t * 700) * 0.2,
    hat: (t) => (noise() - around(noise(), 5200 * p, 0.9)) * Math.exp(-t * 110 * p) * 0.42,
    clap: (t) => around(noise(), 1500, 0.6) * (Math.exp(-(t % 0.011) * 260) * (t < 0.033 ? 1 : 0) + (t >= 0.033 ? Math.exp(-(t - 0.033) * 38) : 0)) * 0.95,
    bass: (t) => Math.tanh((Math.sin(TAU * 55 * p * t) + 0.35 * Math.sin(TAU * 110 * p * t)) * 1.5) * Math.min(1, t * 220) * Math.exp(-t * 9) * 0.6,
  };
  const voice = at[sound];
  const last = samples.length - 1;
  for (let i = 0; i <= last; i++) {
    // The last moment fades out, so nothing ends with a tick.
    samples[i] = voice(i / RATE) * Math.min(1, (last - i) / 220);
  }
  return samples;
}

const made = new Map<string, Float32Array>();

/** Mixes all the sounds of a film into one stereo recording, `duration` ms long. */
export function mixKineticCues(cues: KineticCue[], duration: number, volume = 1): KineticAudio {
  const length = Math.max(1, Math.round((duration / 1000) * RATE));
  const left = new Float32Array(length);
  const right = new Float32Array(length);
  for (const cue of cues) {
    const pitch = Math.round(cue.pitch * 1000) / 1000;
    const key = `${cue.sound}|${pitch}`;
    let voice = made.get(key);
    if (!voice) made.set(key, (voice = make(cue.sound, pitch)));
    const from = Math.max(0, Math.round((cue.at / 1000) * RATE));
    // Equal loudness from left to right.
    const angle = ((cue.pan + 1) * Math.PI) / 4;
    const l = Math.cos(angle) * cue.gain * 0.72;
    const r = Math.sin(angle) * cue.gain * 0.72;
    const count = Math.min(voice.length, length - from);
    for (let i = 0; i < count; i++) {
      left[from + i] += voice[i] * l;
      right[from + i] += voice[i] * r;
    }
  }
  // Rounds off the peaks instead of cutting them, and fades the very end.
  for (let i = 0; i < length; i++) {
    const g = Math.min(1, (length - 1 - i) / 400) * volume;
    left[i] = Math.tanh(left[i]) * 0.92 * g;
    right[i] = Math.tanh(right[i]) * 0.92 * g;
  }
  return { left, right, rate: RATE };
}
