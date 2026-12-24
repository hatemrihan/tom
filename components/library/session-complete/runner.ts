/**
 * A runner seen from the side, drawn from nothing but the time, so every frame
 * is the same wherever it is asked for. The frame is 720 by 900.
 */

type Point = [number, number];

/** A point `length` away. The angle starts straight down and grows towards the front. */
const reach = ([x, y]: Point, length: number, angle: number): Point => [x + length * Math.sin(angle), y + length * Math.cos(angle)];

/** A limb: thick at one end, thin at the other, round at both. */
function limb(a: Point, ra: number, b: Point, rb: number) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = (a[1] - b[1]) / long;
  const ny = (b[0] - a[0]) / long;
  const at = (p: Point, r: number) => `${(p[0] + nx * r).toFixed(1)} ${(p[1] + ny * r).toFixed(1)}`;
  return `M${at(a, ra)}L${at(b, rb)}A${rb} ${rb} 0 0 0 ${at(b, -rb)}L${at(a, -ra)}A${ra} ${ra} 0 0 0 ${at(a, ra)}Z`;
}

/** One side of the body. `phase` is how far through a stride it is, in radians. */
function side(phase: number, hip: Point, shoulder: Point) {
  const thigh = 0.28 + 0.82 * Math.sin(phase);
  const knee = reach(hip, 262, thigh);
  const ankle = reach(knee, 265, thigh - 0.25 - 0.8 * (1 + Math.cos(phase - 0.3)));
  const toe = reach(ankle, 75, thigh + 0.7 - 0.6 * (1 + Math.cos(phase - 0.3)));
  const arm = -0.3 - 0.85 * Math.sin(phase);
  const elbow = reach(shoulder, 178, arm);
  const wrist = reach(elbow, 150, arm + 1.55 - 0.3 * Math.sin(phase));
  const hand = reach(wrist, 34, arm + 1.8 - 0.3 * Math.sin(phase));
  return {
    leg: limb(hip, 84, knee, 50) + limb(knee, 50, ankle, 24) + limb(ankle, 24, toe, 14),
    arm: limb(shoulder, 50, elbow, 33) + limb(elbow, 33, wrist, 20) + limb(wrist, 21, hand, 17),
    points: [elbow, wrist, knee, ankle],
  };
}

const HEAD = "M-58 -22C-62 -88 -14 -112 30 -100C58 -92 70 -66 67 -42C68 -32 84 -14 84 -7C83 0 72 0 70 4C73 10 78 14 74 20C71 24 75 28 71 34C66 46 58 54 44 52C30 50 18 50 12 62L-46 70C-40 36 -54 12 -58 -22Z";

/** The runner at `time` ms, taking `stride` ms for two steps. */
export function runner(time: number, stride: number) {
  const phase = (time / stride) * Math.PI * 2;
  const bob = 14 * Math.cos(phase * 2);
  const hip: Point = [318, 590 + bob];
  const shoulder: Point = [402, 292 + bob];
  const neck: Point = [440, 226 + bob];
  const head: Point = [462, 138 + bob * 0.8];
  const near = side(phase, hip, shoulder);
  const far = side(phase + Math.PI, hip, [shoulder[0] + 22, shoulder[1]]);
  return {
    near: near.leg + near.arm,
    far: far.leg + far.arm,
    body: limb(shoulder, 92, [350, 480 + bob], 78) + limb([350, 480 + bob], 78, hip, 88) + limb([408, 270 + bob], 62, neck, 40) + limb(neck, 40, [448, 180 + bob], 38),
    head: { d: HEAD, x: head[0], y: head[1] },
    /** The joints, for the tracking marks. */
    points: [shoulder, ...near.points, hip, ...far.points],
  };
}
