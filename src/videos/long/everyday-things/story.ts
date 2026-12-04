// Timeline of "How Everyday Things Actually Work": intro (ten quick pictures) + ten chapters + recap, one narrator
// (bald, sunglasses, red shirt: user 2026-12-03). Every shot is timed to a spoken phrase (cues.ts / timeline.json,
// Chatterbox voice, male clone of Kokoro am_michael, pauses tightened and 15 % faster).
// Camera rules (long-video-rules-v2): every shot is travelling; each move = ONE eased interpolation from the
// previous key to the next, snaps exactly to its target, FOV locked per shot (28-40 deg), hard cuts only between
// shots. Holds keep drifting with a slow dolly, never a zoom. No lens blur anywhere (user rule: everything crisp).
import type { Expr } from "./toon";
import { at, partStart, TIMELINE } from "./cues";
export const FPS = 30;
/** part lengths in frames: [intro, ch1 .. ch10, recap] */
export const PARTS = TIMELINE.parts;
export const TOTAL = PARTS.reduce((a, b) => a + b, 0);
export const CHAPTER_STARTS = PARTS.reduce((acc, n) => [...acc, acc[acc.length - 1] + n], [0]);
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** ease-in-out (quintic smootherstep): starts and lands with zero speed, no jerk */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

// ---------------- geography: one set per place, far apart (only the current shot's set is visible) ----------------
export const SET = {
  kitchen: 0, show: 1, mwin: 2, fridgein: 3, busstop: 4, grid: 5, waves: 6, airport: 7, wing: 8, cafe: 9, cardin: 10,
  skin: 11, lobby: 12, shaft: 13, fair: 14, qrcity: 15, factory: 16, cabin: 17, earcup: 18,
} as const;
/** the intro's showcase ring: SHOW_N booths on a circle of radius SHOW_R, booth k faces the centre */
export const SHOW_N = 10, SHOW_R = 6;
export const showYaw = (k: number) => -(k * 2 * Math.PI) / SHOW_N;
/** booth-space point (machine at the origin, camera side +z) -> set-space point */
export const booth = (k: number, p: V3): V3 => {
  const a = (k * 2 * Math.PI) / SHOW_N, th = showYaw(k), c = Math.cos(th), s = Math.sin(th);
  return [SHOW_R * Math.sin(a) + p[0] * c + p[2] * s, p[1], -SHOW_R * Math.cos(a) - p[0] * s + p[2] * c];
};
/** the lift doors open on the word "elevator" */
export const ELEV_T = 5.42;
export type SetName = keyof typeof SET;
export const SX = (k: number) => k * 400;
export const SIDE = 100;

// ---------------- shots ----------------
export type Light = "day";
type Key = { t: number; pos: V3; look: V3; dur: number };
/** the narrator in a shot: feet at p (set space), expression (ex2 = a later change), scale, poses and extras */
export type Nar = { p: V3; ex?: Expr; ex2?: [number, Expr]; sc?: number; wave?: boolean; phones?: boolean; ride?: "lift" | "plat"; look?: number };
export type ShotDef = { id: number; a: number; b: number; light: Light; place: SetName; fov: number; keys: Key[]; drift: number; nar?: Nar; part: number };
type Raw = { t: number; place: SetName; fov: number; pos: V3; look: V3; moves: Key[]; drift?: number; nar?: Nar };
/** a shot: starts at time t, fixed fov, first pose, then eased moves */
const S = (place: SetName, t: number, fov: number, pos: V3, look: V3, moves: Key[] = [], nar?: Nar, drift = 0.0025): Raw => ({ t, place, fov, pos, look, moves, drift, nar });
/** a move: from time t, over dur seconds, to pose (pos, look) */
const M = (t: number, dur: number, pos: V3, look: V3): Key => ({ t, pos, look, dur });
/** a shot cut lands 2 frames before its phrase */
const T = (p: number, phrase: string, nth = 0) => at(p, phrase, nth) - 2 / FPS;
/** a shot that opens a part starts exactly on the part's first frame */
const P0 = (p: number) => partStart(p);
/** one slow travelling move over the whole shot (from t to the next cut, filled in below) */
const GO = (pos: V3, look: V3): Key => ({ t: -1, pos, look, dur: -1 });
const N = (x: number, y: number, z: number, ex: Expr = "smile", more: Partial<Nar> = {}): Nar => ({ p: [x, y, z], ex, ...more });

// intro: one quick picture per machine, cut on each name (word starts, 2 frames early), then the ring reveal
const LIST: [number, number, V3, V3, V3, V3][] = [ // [word start s, booth, cam from, look from, cam to, look to] (booth space)
  [0.0, 0, [0.5, 1.45, 2.8], [0, 1.05, 0], [0.15, 1.25, 2.0], [0, 1.05, 0]],
  [0.9, 1, [-0.9, 1.3, 4.6], [0, 1.2, 0], [0.7, 1.25, 4.3], [0, 1.2, 0]],
  [1.7, 2, [-0.6, 1.35, 2.5], [0, 1.25, 0], [0.2, 1.25, 1.9], [0, 1.25, 0]],
  [2.42, 3, [0.3, 1.9, 2.6], [0, 1.05, 0], [0, 1.2, 2.1], [0, 1.0, 0]],
  [3.18, 4, [1.0, 1.5, 2.6], [0, 1.4, 0], [-0.9, 1.3, 2.5], [0, 1.4, 0]],
  [4.04, 5, [0.4, 1.3, 2.3], [0.05, 1.1, 0], [0.1, 1.2, 1.7], [0.05, 1.1, 0]],
  [4.94, 6, [0.7, 1.5, 2.6], [0, 1.25, 0], [-0.4, 1.4, 2.3], [0, 1.25, 0]],
  [5.42, 7, [0, 1.45, 4.4], [0, 1.35, -1.6], [0, 1.35, 3.4], [0, 1.35, -1.6]],
  [6.16, 8, [0.3, 1.8, 2.7], [0, 1.3, 0], [0, 1.35, 2.1], [0, 1.3, 0]],
  [7.12, 9, [-0.7, 1.4, 2.3], [0, 1.25, 0], [0.6, 1.3, 2.2], [0, 1.25, 0]],
];
export const LIST_END = 8.55; // "How do they actually work?" starts at 8.64
const INTRO: Raw[] = [
  ...LIST.map(([t, k, p0, l0, p1, l1], i) => {
    const t0 = Math.max(0, t - 2 / FPS), t1 = (i + 1 < LIST.length ? LIST[i + 1][0] : LIST_END + 2 / FPS) - 2 / FPS;
    return S("show", t0, 34, booth(k, p0), booth(k, l0), [M(t0, t1 - t0, booth(k, p1), booth(k, l1))], undefined, 0);
  }),
  // the reveal: from the ring centre the camera cranes up until all ten booths circle a big question mark
  S("show", LIST_END, 40, [0, 1.5, 1.2], [0, 1.0, -6], [M(LIST_END, 1.6, [0, 10.5, 7.5], [0, 0.6, -0.6])]),
];

// ---------------- chapter 1: the microwave ----------------
const CH1: Raw[] = [
  S("kitchen", P0(1), 34, [1.7, 1.5, 1.4], [0.3, 1.1, -2.4], [GO([1.1, 1.45, 0.3], [0.3, 1.15, -2.5])], N(-0.35, 0, -1.85, "grin", { look: 0.5 })),
  S("kitchen", T(1, "but the plate"), 30, [0.75, 1.25, -1.35], [0.32, 1.08, -2.55], [GO([0.6, 1.2, -1.6], [0.3, 1.07, -2.55])], N(-0.25, 0, -1.95, "stare", { ex2: [at(1, "why"), "nervous"] })),
  S("mwin", T(1, "inside sits"), 36, [-3, 3.4, 9.5], [4, 4.6, -2.4], [GO([0.5, 4.2, 6.5], [5.2, 5.2, -2.4])], N(3.2, 0, 1.2, "grin", { look: 0.6 })),
  S("mwin", T(1, "it fires invisible"), 38, [-1, 5.2, 13], [0, 4.2, -2], [GO([1.5, 5.0, 11], [0, 4.0, -2])], N(-4.6, 0, 2.6, "shock")),
  S("mwin", T(1, "now look at the food"), 34, [-2.5, 3.0, 6.5], [0, 1.6, -1.5], [GO([1.8, 2.9, 5.6], [0, 1.5, -1.5])], N(-4.3, 0, 1.6, "smile", { look: 0.6 })),
  S("mwin", T(1, "the waves twist"), 32, [0.5, 3.6, 4.2], [0, 3.3, -1.6], [GO([-0.6, 3.5, 3.4], [0, 3.3, -1.6])]),
  S("mwin", T(1, "the plate has"), 34, [4.5, 1.6, 4.5], [0, 0.6, -1.5], [GO([3.0, 1.4, 5.2], [0, 0.6, -1.5])], N(4.2, 0, 2.4, "grin", { look: -0.6 })),
  S("mwin", T(1, "and that metal screen"), 36, [0.5, 2.6, 6.5], [-8, 2.6, -1], [GO([-1.5, 2.4, 5.2], [-8, 2.4, -1])], N(-6.2, 0, 1.6, "stare", { look: -0.6 })),
  S("kitchen", T(1, "the whole thing"), 32, [1.3, 1.5, 1.4], [-0.1, 1.3, -1.9], [GO([0.9, 1.45, 0.7], [-0.1, 1.28, -1.9])], N(-0.1, 0, -1.7, "smile", { ex2: [at(1, "melted"), "shock"] })),
];
// ---------------- chapter 2: the fridge ----------------
const CH2: Raw[] = [
  S("kitchen", P0(2), 34, [3.2, 1.55, 1.6], [1.8, 1.1, -2.4], [GO([2.6, 1.45, 0.4], [1.9, 1.05, -2.4])], N(1.05, 0, -1.75, "grin", { look: 0.6 })),
  S("kitchen", T(2, "heres the twist"), 30, [0.0, 1.5, 0.9], [1.5, 1.25, -2.2], [GO([0.3, 1.45, 0.4], [1.5, 1.25, -2.2])], N(1.2, 0, -1.8, "stern")),
  S("kitchen", T(2, "put your hand"), 32, [3.6, 1.45, 0.9], [2.3, 1.1, -2.5], [GO([3.4, 1.4, 0.4], [2.3, 1.1, -2.5])], N(2.55, 0, -1.95, "shock", { look: -0.5 })),
  S("fridgein", T(2, "a special liquid"), 40, [0, 4.5, 15], [0, 4, -4], [GO([1, 4.3, 12.5], [0, 4, -4])], N(-1.6, 0, 2.6, "smile")),
  S("fridgein", T(2, "inside the fridge"), 34, [-2.5, 2.8, 4.2], [-4.5, 1.4, -4], [GO([-4, 2.5, 3.4], [-4.5, 1.2, -4])], N(-6, 0, -1.2, "nervous", { look: 0.5 })),
  S("fridgein", T(2, "then a pump"), 34, [8.5, 2.8, 4.6], [5, 1.9, -4], [GO([7, 2.6, 3.8], [5, 1.8, -4])], N(2.6, 0, -1.4, "grin", { look: 0.6 })),
  S("fridgein", T(2, "so in the coils"), 34, [3, 6.2, 5.2], [4.5, 6.8, -4], [GO([5.5, 6.6, 4.6], [4.5, 7, -4])]),
  S("fridgein", T(2, "then it squeezes"), 32, [-2.5, 6.4, 3.6], [-4.5, 7, -4], [GO([-5.5, 6.8, 3.2], [-4.5, 7, -4])]),
  S("kitchen", T(2, "so if you leave"), 32, [0.2, 1.5, 1.2], [1.5, 1.15, -2.2], [GO([0.5, 1.45, 0.6], [1.5, 1.15, -2.2])], N(1.2, 0, -1.75, "smile", { ex2: [at(2, "warmer"), "shock"] })),
];
// ---------------- chapter 3: the touchscreen ----------------
const CH3: Raw[] = [
  S("busstop", P0(3), 34, [5, 1.7, 7], [0, 1.2, -1], [GO([2.6, 1.55, 4.2], [0.2, 1.15, -0.8])], N(0.5, 0, -0.5, "nervous", { look: 0.4 })),
  S("busstop", T(3, "why does it"), 30, [2.2, 1.5, 2.4], [0.5, 1.25, -0.5], [GO([1.8, 1.45, 1.9], [0.5, 1.25, -0.5])], N(0.5, 0, -0.5, "pained")),
  S("grid", T(3, "under the glass"), 38, [0, 7, 11], [0, 0, -6], [GO([-3, 5, 7], [0, 0.5, -6])], N(-1.5, 0, -1.5, "shock", { look: 0.3 })),
  S("grid", T(3, "your finger is"), 36, [9, 5.5, 5], [1.5, 2.4, -6], [GO([7.5, 4.6, 3.2], [1.5, 2.0, -6])], N(-2.4, 0, -3.2, "stare", { look: 0.7 })),
  S("grid", T(3, "a chip scans"), 36, [-7, 1.8, 3], [3, 0.5, -10], [GO([-4.5, 1.6, 1], [4, 0.4, -10])], N(-3.6, 0, -3, "smile")),
  S("busstop", T(3, "a glove doesnt"), 30, [-1.4, 1.45, 2.2], [0.4, 1.15, -0.6], [GO([-0.9, 1.4, 1.6], [0.4, 1.15, -0.6])], N(0.5, 0, -0.5, "nervous")),
  S("busstop", T(3, "in south korea"), 34, [3.5, 1.6, 4.8], [0.3, 1.2, -0.8], [GO([2.1, 1.5, 3.0], [0.3, 1.15, -0.7])], N(0.5, 0, -0.5, "smile", { ex2: [at(3, "salty wet"), "laugh"] })),
];
// ---------------- chapter 4: Wi-Fi ----------------
const CH4: Raw[] = [
  S("kitchen", P0(4), 32, [2.3, 1.5, 0.9], [0.8, 1.15, -2.5], [GO([1.9, 1.45, 0.3], [0.8, 1.15, -2.5])], N(0.2, 0, -1.9, "grin", { look: 0.6 })),
  S("kitchen", T(4, "sometimes when"), 32, [-1.4, 1.5, 1.2], [0.0, 1.15, -2.2], [GO([-1.1, 1.45, 0.6], [0.0, 1.15, -2.2])], N(-0.55, 0, -1.8, "smile", { ex2: [at(4, "stutters"), "shock"] })),
  S("waves", T(4, "thats because"), 40, [0, 5, 17], [0, 2.6, -1], [GO([1.5, 4.4, 13], [0, 2.6, -1])], N(-4, 0, 3, "grin", { look: 0.5 })),
  S("waves", T(4, "the difference is"), 36, [-6, 3.6, 8], [-10.5, 2.2, -1], [GO([-7.5, 3.3, 6.5], [-10.5, 2.0, -1])], ),
  S("waves", T(4, "so how do waves"), 34, [-3, 3.6, 8], [-2, 2.8, -1], [GO([4.5, 3.6, 8], [5, 2.8, -1])], N(10.6, 0.35, 1.2, "smile", { look: -0.6 })),
  S("waves", T(4, "everything is chopped"), 32, [-1.5, 3.4, 4.5], [0, 3.1, -1], [GO([1.5, 3.4, 4.2], [1.5, 3.1, -1])]),
  S("waves", T(4, "and walls water"), 40, [4, 4.5, -2], [4, 2.6, -17], [GO([3, 4.0, -5], [4, 2.4, -17])], N(-4.5, 0, -10.5, "nervous", { look: 0.6 })),
];
// ---------------- chapter 5: airplane wings ----------------
const CH5: Raw[] = [
  S("airport", P0(5), 36, [-5, 1.7, 5], [3, 3, -40], [GO([-3, 1.65, 3.5], [10, 3.5, -40])], N(0.2, 0, -3.6, "stare", { look: 0.6 })),
  S("airport", T(5, "a full jumbo"), 34, [-20, 1.8, -36], [-40, 4, -60], [GO([-12, 2, -38], [10, 5, -60])]),
  S("airport", T(5, "and yet it flies"), 36, [0, 2.5, -30], [60, 12, -60], [GO([5, 2.5, -30], [90, 20, -60])]),
  S("wing", T(5, "youve probably heard"), 38, [-3, 3, 16], [0, 0.5, -5], [GO([0, 2.6, 13], [0, 0.5, -5])], N(-1.5, 1.2, -1.2, "smile")),
  S("wing", T(5, "thats a myth"), 34, [2, 2.4, 9], [0, 1, -5], [GO([0.5, 2.3, 8], [0, 1, -5])], N(-1.5, 1.2, -1.2, "grin")),
  S("wing", T(5, "heres what really"), 38, [-9, 3.5, 11], [3, -1, -5], [GO([-6, 2.8, 12], [4, -1.5, -5])], N(-1.5, 1.2, -1.2, "smile", { look: 0.5 })),
  S("wing", T(5, "push air down"), 36, [6, 1.5, 12], [1, 0.5, -5], [GO([4, 1.8, 12.5], [0.5, 0.8, -5])], N(-1.5, 1.2, -1.2, "laugh")),
  S("wing", T(5, "at the same time"), 34, [1, 5, 8], [0, 1.2, -4], [GO([-1.5, 4.6, 7.5], [0, 1.2, -4])], N(-1.5, 1.2, -1.2, "stare")),
  S("wing", T(5, "its the same lift"), 38, [-4, 2.2, 15], [0, 0.6, -5], [GO([-2, 2.4, 13], [0, 0.6, -5])], N(-1.5, 1.2, -1.2, "grin")),
  S("airport", T(5, "try it next time"), 34, [12, 1.6, 30], [10, 1.2, 20], [GO([10, 1.6, 28.5], [8, 1.2, 20])], N(10.5, 0, 24.2, "grin", { ex2: [at(5, "tilt it up"), "laugh"], wave: true })),
];
// ---------------- chapter 6: tap to pay ----------------
const CH6: Raw[] = [
  S("cafe", P0(6), 34, [0.5, 1.7, 5.5], [0.6, 1.1, -2.6], [GO([1.4, 1.5, 1.8], [1.4, 1.1, -2.7])], N(0.9, 0, -1.9, "grin", { look: 0.6 })),
  S("cafe", T(6, "heres the strange"), 30, [2.9, 1.5, -0.6], [1.4, 1.2, -2.5], [GO([2.6, 1.45, -1.0], [1.4, 1.2, -2.5])], N(0.95, 0, -2.0, "stare", { look: 0.6 })),
  S("cardin", T(6, "hidden in the"), 40, [0, 15, 12], [0, 0, -6.5], [GO([2, 10, 9], [0, 0, -6.5])], N(-4, 0, -1, "shock", { look: 0.4 })),
  S("cardin", T(6, "the payment reader"), 38, [-11, 3.5, 7], [0, 3, -6.5], [GO([-8, 3, 8], [0, 3.5, -6.5])], N(-6, 0, -1.5, "stare", { look: 0.6 })),
  S("cardin", T(6, "when the coil"), 36, [13, 4.5, 5], [8, 0, -6], [GO([10, 3.8, 3.5], [6, 0, -7])], N(7.2, 0, -2.4, "grin", { look: -0.5 })),
  S("cardin", T(6, "the chip wakes"), 34, [4, 5.5, 1.2], [0, 2.2, -6.5], [GO([2.5, 5, 0.5], [0, 2.2, -6.5])], N(-1.0, 2.2, -5.6, "grin", { look: 0.6 })),
  S("cafe", T(6, "the field is weak"), 30, [3.0, 1.5, -0.4], [1.4, 1.2, -2.5], [GO([2.7, 1.45, -0.8], [1.4, 1.2, -2.5])], N(0.95, 0, -2.0, "smile", { look: 0.6 })),
  S("cafe", T(6, "the whole thing"), 34, [-1.2, 1.6, 3.8], [1.2, 1.1, -2.6], [GO([-0.4, 1.55, 2.6], [1.3, 1.1, -2.6])], N(0.95, 0, -2.0, "laugh", { look: 0.6 })),
];
// ---------------- chapter 7: soap ----------------
const CH7: Raw[] = [
  S("kitchen", P0(7), 32, [0.2, 1.55, 0.9], [-0.9, 1.1, -2.7], [GO([0.0, 1.5, 0.3], [-0.95, 1.1, -2.7])], N(-1.6, 0, -1.85, "pained", { look: 0.5 })),
  S("skin", T(7, "soap molecules"), 36, [-6, 2.8, 7], [-6, 1.8, -4], [GO([-4.5, 2.6, 6], [-5.5, 1.8, -4])], N(-9.5, 0, -2, "smile", { look: 0.6 })),
  S("skin", T(7, "when you scrub"), 36, [3, 4.5, 8], [0, 1.6, -6], [GO([1, 4, 6.5], [0, 1.6, -6])], N(-5.2, 0, -2.2, "stare", { look: 0.6 })),
  S("skin", T(7, "thousands of them"), 34, [-2, 3.5, 5], [0, 1.9, -6], [GO([2, 3.2, 4.5], [0, 2.0, -6])]),
  S("skin", T(7, "so the rinse"), 40, [4, 4.5, 10], [6, 2.5, -8], [GO([8, 4.5, 9], [10, 3, -9])], N(1, 0, -1, "laugh", { look: 0.5 })),
  S("skin", T(7, "its tough on"), 36, [18, 4.2, 7.5], [23, 2.6, -6], [GO([20, 3.9, 6.2], [23.5, 2.6, -6])], N(20.0, 0, -3.6, "nervous", { look: 0.6, ex2: [at(7, "pry it"), "grin"] })),
  S("kitchen", T(7, "thats why doctors"), 30, [0.3, 1.5, 0.6], [-1.1, 1.15, -2.4], [GO([0.0, 1.45, 0.1], [-1.1, 1.15, -2.4])], N(-1.5, 0, -1.9, "grin", { look: 0.4 })),
  S("kitchen", T(7, "and its an old"), 30, [-0.05, 1.25, -1.75], [-0.45, 1.05, -2.72], [GO([-0.2, 1.22, -2.05], [-0.45, 1.05, -2.72])], N(-1.2, 0, -2.0, "smile", { look: 0.6 })),
];
// ---------------- chapter 8: the elevator ----------------
const U0 = at(8, "climb on top"), U1 = at(8, "a stack of heavy");
const liftCam = (y: number): [V3, V3] => [[2.2, y + 3.8, 6.5], [0, y + 3.2, -0.6]];
const CH8: Raw[] = [
  S("lobby", P0(8), 34, [0.6, 1.65, 6], [0.2, 1.3, -4.9], [GO([0.6, 1.55, 2.0], [0.3, 1.25, -4.9])], N(0.5, 0, -3.3, "nervous", { look: 0.4 })),
  S("lobby", T(8, "what if the"), 30, [1.6, 1.55, -0.4], [0.5, 1.35, -3.3], [GO([1.4, 1.5, -0.8], [0.5, 1.35, -3.3])], N(0.5, 0, -3.3, "shock")),
  S("shaft", T(8, "climb on top"), 36, ...liftCam(0), [M(U0, U1 - U0, ...liftCam(14))], N(-0.4, 0, -0.7, "grin", { ride: "lift", look: 0.5 })),
  S("shaft", T(8, "a stack of heavy"), 36, [0.2, 6.6, 6.5], [3, 5, -2.35], [GO([0.8, 6.2, 5.6], [3, 5, -2.35])]),
  S("shaft", T(8, "so the motor"), 36, [-1.2, 17.5, 5], [1, 20, -1.2], [GO([-0.6, 18.5, 4.4], [1.2, 21.5, -1.2])], N(-0.4, 0, -0.7, "grin", { ride: "lift", look: 0.6 })),
  S("fair", T(8, "still worried"), 36, [2, 4, 22], [0, 4, -5], [GO([0.5, 4.3, 15], [0, 4.4, -2])], N(0, 0, 0, "smile", { ride: "plat" })),
  S("fair", T(8, "and had the rope"), 32, [3.2, 5.6, 7], [0, 5.6, 0], [GO([2.4, 5.6, 6.2], [0, 5.5, 0])], N(0, 0, 0, "nervous", { ride: "plat", ex2: [at(8, "he didnt fall"), "laugh"] })),
  S("shaft", T(8, "elevators still"), 34, [-2.2, 17.4, 6.5], [0, 16.4, -0.6], [GO([-1.6, 17.6, 5.6], [0, 16.6, -0.6])], N(-0.4, 0, -0.7, "grin", { ride: "lift", look: 0.5 })),
];
// ---------------- chapter 9: QR codes ----------------
const CH9: Raw[] = [
  S("cafe", P0(9), 32, [4.0, 1.6, 4.8], [2.3, 1.15, 0.9], [GO([3.6, 1.5, 4.0], [2.3, 1.12, 0.9])], N(1.6, 0, 0.5, "grin", { look: 0.6 })),
  S("factory", T(9, "to track car"), 36, [0.5, 3.2, 9], [0, 1, -3], [GO([2, 2.8, 7], [0, 1, -3])], N(-3, 0, -0.6, "smile", { look: 0.5 })),
  S("factory", T(9, "he got the"), 34, [-2, 2.6, 5], [0, 2, -3], [GO([-1, 2.5, 4], [0, 2, -3])], N(-3, 0, -0.6, "grin", { look: 0.6 })),
  S("qrcity", T(9, "every little square"), 38, [0, 32, 20], [0, 0, -14], [GO([7, 24, 13], [0, 0, -14])], N(0, 0, 3, "shock")),
  S("qrcity", T(9, "see the three"), 36, [-3, 6, 3], [-9.8, 1.6, -23.8], [GO([-5, 5, 1], [-9.8, 1.6, -23.8])], N(-6, 0, 1.6, "stare", { look: -0.5 })),
  S("qrcity", T(9, "but the cleverest"), 36, [13, 7.5, 4.5], [7.7, 0.5, -7.7], [GO([11, 6.5, 3], [7.7, 0.5, -7.7])], N(10, 0, 1.8, "nervous", { look: -0.6, ex2: [at(9, "it still reads"), "grin"] })),
  S("qrcity", T(9, "thats why some"), 34, [4, 9, 2], [0, 0.5, -14], [GO([2, 8, 1], [0, 0.6, -14])], N(1.5, 0, 2.4, "smile", { look: -0.4 })),
  S("qrcity", T(9, "and a big one"), 40, [0, 14, 12], [0, 0, -14], [GO([0, 40, 14], [0, 0, -14])]),
];
// ---------------- chapter 10: noise-cancelling headphones ----------------
const CH10: Raw[] = [
  S("cabin", P0(10), 36, [0, 1.65, 4.2], [0, 1.3, -10], [GO([0, 1.6, 2.2], [0, 1.3, -10])], N(0, 0, -0.6, "pained")),
  S("cabin", T(10, "how do you erase"), 30, [0.5, 1.6, 1.8], [0, 1.4, -0.7], [GO([0.4, 1.58, 1.4], [0, 1.4, -0.7])], N(0, 0, -0.7, "stare", { phones: true, ex2: [at(10, "by adding"), "relief"] })),
  S("earcup", T(10, "sound is a wave"), 40, [0, 4.5, 11], [0, 4, -5], [GO([-1.5, 4.3, 9], [-1, 4, -5])], ),
  S("earcup", T(10, "tiny microphones"), 36, [-3, 5, 3.5], [-8, 4, -3], [GO([-4.5, 4.6, 2.5], [-8, 4, -3])], ),
  S("earcup", T(10, "a chip instantly"), 38, [1, 4.2, 9], [-3, 4, -4], [GO([0, 4.2, 7.5], [-3, 4, -4])], ),
  S("earcup", T(10, "when the two"), 34, [3, 4, 7], [1, 4, -4], [GO([2, 4, 6], [1, 4, -4])], ),
  S("cabin", T(10, "it works best"), 34, [0.6, 1.6, 2.8], [0, 1.3, -6], [GO([0.4, 1.55, 1.6], [0, 1.3, -6])], N(0, 0, -0.7, "relief_open", { phones: true, ex2: [at(10, "sudden high"), "pained"] })),
  S("cabin", T(10, "the idea goes"), 32, [-0.5, 1.6, 1.9], [0, 1.4, -0.7], [GO([-0.4, 1.58, 1.5], [0, 1.4, -0.7])], N(0, 0, -0.7, "grin", { phones: true })),
];
// ---------------- recap: one quick picture per machine, then the kitchen gag ----------------
const RECAP: Raw[] = [
  S("mwin", P0(11), 34, [-1, 3.6, 5], [0, 3.2, -1.6], [GO([1, 3.5, 4.2], [0, 3.2, -1.6])]),
  S("fridgein", T(11, "fridges move"), 40, [-2, 4.5, 13], [0, 4, -4], [GO([1, 4.4, 12], [0, 4, -4])]),
  S("grid", T(11, "screens feel"), 38, [6, 5, 6], [1.5, 1, -6], [GO([4, 4.5, 5], [1.5, 1, -6])]),
  S("waves", T(11, "wifi rides"), 38, [-2, 4, 12], [0, 2.6, -1], [GO([2, 4, 11], [0, 2.6, -1])]),
  S("wing", T(11, "wings push"), 38, [-6, 3, 12], [2, 0, -5], [GO([-3, 3, 12], [2, -0.5, -5])]),
  S("cardin", T(11, "cards run"), 38, [-9, 5, 7], [0, 2, -6.5], [GO([-6, 5, 8], [0, 2, -6.5])]),
  S("skin", T(11, "soap grabs"), 34, [19, 4.5, 6], [24, 3, -6], [GO([21, 4.2, 5], [24, 3, -6])]),
  S("shaft", T(11, "elevators balance"), 36, [2.2, 17.8, 6.5], [0, 17.2, -0.6], [GO([1.6, 17.6, 5.8], [0, 17.0, -0.6])], N(-0.4, 0, -0.7, "grin", { ride: "lift" })),
  S("qrcity", T(11, "qr codes repair"), 38, [12, 8, 5], [6, 0, -8], [GO([9, 8, 4], [6, 0, -9])]),
  S("earcup", T(11, "and headphones"), 38, [0, 4.5, 10], [0, 4, -4], [GO([-1, 4.4, 8.5], [0, 4, -4])]),
  S("kitchen", T(11, "ten everyday"), 36, [1.2, 1.7, 3.0], [-0.2, 1.1, -2.2], [GO([0.6, 1.5, 0.8], [0.1, 1.05, -2.4])], N(0.0, 0, -1.6, "grin", { look: 0.5, ex2: [at(11, "every one"), "laugh"] })),
];

const RAW: Raw[] = [...INTRO, ...CH1, ...CH2, ...CH3, ...CH4, ...CH5, ...CH6, ...CH7, ...CH8, ...CH9, ...CH10, ...RECAP];
const partOf = (t: number) => { let p = 0; for (let i = 0; i < PARTS.length; i++) if (t >= partStart(i) - 1e-6) p = i; return p; };
export const SHOTS: ShotDef[] = RAW.map((r, i) => {
  const ox = SX(SET[r.place]);
  const sh = (v: V3): V3 => [v[0] + ox, v[1], v[2]];
  const next = i + 1 < RAW.length ? RAW[i + 1].t : TOTAL / FPS;
  // GO moves span the whole shot
  const moves = r.moves.map((k) => (k.t < 0 ? { ...k, t: r.t, dur: Math.max(0.5, next - r.t) } : k));
  const keys = [{ t: r.t, pos: sh(r.pos), look: sh(r.look), dur: 0 }, ...moves.map((k) => ({ ...k, pos: sh(k.pos), look: sh(k.look) }))];
  const a = Math.round(r.t * FPS), b = i + 1 < RAW.length ? Math.round(RAW[i + 1].t * FPS) : TOTAL;
  return { id: i + 1, a, b, light: "day" as Light, place: r.place, fov: r.fov, keys, drift: r.drift ?? 0.0025, nar: r.nar, part: partOf(r.t + 0.01) };
});
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -1000;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], t = f / FPS;
  let pos = s.keys[0].pos, look = s.keys[0].look, end = s.keys[0].t;
  for (let i = 1; i < s.keys.length; i++) {
    const k = s.keys[i];
    if (t < k.t) break;
    const u = glide((t - k.t) / k.dur);
    if (u >= 1) { pos = k.pos; look = k.look; } // land exactly on the target pose
    else { pos = lerp3(pos, k.pos, u); look = lerp3(look, k.look, u); }
    end = k.t + k.dur;
  }
  // holds keep moving: a slow dolly toward the subject (fov stays locked)
  const hold = Math.max(0, t - end) * FPS;
  if (hold > 0) {
    const d: V3 = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]];
    const k = Math.min(0.12, s.drift * hold * 0.1);
    pos = [pos[0] + d[0] * k, pos[1] + d[1] * k, pos[2] + d[2] * k];
  }
  const c: Cam = { pos, look, fov: s.fov, roll: 0 };
  const a = kickAt(t);
  if (!a) return c;
  const dd: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...dd), h = Math.hypot(dd[0], dd[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (dd[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (dd[0] / h) * m], roll: a * 0.004 };
};
// impacts: [time s, strength] (small 7-frame kicks)
const KICKS: [number, number][] = [[at(8, "cut") + 0.05, 1.2], [at(8, "he didnt fall"), 0.6]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
