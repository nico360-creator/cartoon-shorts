// Varied motion for weird-history videos. Every function is a pure function of the frame (Remotion renders frames
// out of order), seeded where random. Pick the move that fits the moment:
//   shake      = impact, fear, explosion, phone ringing        jitter  = trembling, cold, nerves (small, constant)
//   popIn      = something appears (overshoot + squash)       wobble  = settle after a pop or a bump
//   backForth  = rowing, sawing, rocking, pendulum, waving    hop     = joy, surprise jump (squash before + on landing)
//   travel     = move A -> B with anticipation + overshoot    jerky   = stop-start motion (ropes, cranes, old engines)
//   sway       = ships, lanterns, curtains, hanging things    tremble = big fast shake that fades (lightning, crash)
import { clamp, lerp } from "./Common";

const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Decaying shake starting at `at`: returns [dx, dy]. */
export const shake = (f: number, at: number, len = 12, amp = 14, seed = 1): [number, number] => {
  if (f < at || f >= at + len) return [0, 0];
  const k = 1 - (f - at) / len;
  return [Math.sin(f * 2.9 + seed) * amp * k, Math.cos(f * 3.7 + seed * 2) * amp * 0.7 * k];
};

/** Small constant trembling (fear, cold). */
export const jitter = (f: number, amp = 2, seed = 1): [number, number] => [
  (rnd(Math.floor(f / 2) + seed) - 0.5) * 2 * amp, (rnd(Math.floor(f / 2) + seed + 50) - 0.5) * 2 * amp,
];

/** Scale for an object popping in: 0 -> 1.18 -> 0.94 -> 1, plus squash [sx, sy] for the overshoot. */
export const popIn = (f: number, at: number, len = 10): { s: number; sx: number; sy: number } => {
  const t = (f - at) / len;
  if (t <= 0) return { s: 0, sx: 1, sy: 1 };
  if (t >= 1) return { s: 1, sx: 1, sy: 1 };
  const s = t < 0.5 ? (t / 0.5) * 1.18 : t < 0.75 ? 1.18 - ((t - 0.5) / 0.25) * 0.24 : 0.94 + ((t - 0.75) / 0.25) * 0.06;
  const q = Math.sin(t * Math.PI * 2) * 0.12 * (1 - t);
  return { s, sx: 1 + q, sy: 1 - q };
};

/** Damped wobble angle (deg) after a hit at `at`. */
export const wobble = (f: number, at: number, amp = 8, len = 24) => {
  if (f < at) return 0;
  const t = (f - at) / len;
  return t >= 1 ? 0 : Math.sin(t * Math.PI * 5) * amp * (1 - t);
};

/** Repeating back-and-forth (-1..1). Asymmetric option: fast stroke, slow return (rowing, sawing). */
export const backForth = (f: number, period = 30, phase = 0, asym = 0) => {
  const u = (((f + phase) % period) + period) % period / period;
  if (!asym) return Math.sin(u * Math.PI * 2);
  const k = 0.5 - asym * 0.3; // share of the cycle for the power stroke
  return u < k ? lerp(-1, 1, Math.sin((u / k) * Math.PI / 2)) : lerp(1, -1, (u - k) / (1 - k));
};

/** Hop starting at `at`: returns { y (negative = up), sx, sy } with squash before take-off and on landing. */
export const hop = (f: number, at: number, height = 60, len = 18) => {
  const t = (f - at) / len;
  if (t < -0.25 || t > 1.25) return { y: 0, sx: 1, sy: 1 };
  if (t < 0) { const q = Math.sin((-t / 0.25) * Math.PI) * 0.12; return { y: 0, sx: 1 + q, sy: 1 - q }; }
  if (t > 1) { const q = Math.sin(((t - 1) / 0.25) * Math.PI) * 0.14; return { y: 0, sx: 1 + q, sy: 1 - q }; }
  const y = -4 * height * t * (1 - t);
  const st = 1 + Math.abs(0.5 - t) * 0.12; // stretched while moving fast
  return { y, sx: 2 - st, sy: st };
};

/** Move from a to b between `at` and `at+len`, with a small wind-up back first and an overshoot on arrival. */
export const travel = (f: number, at: number, len: number, a: number, b: number, wind = 0.08, over = 0.06) => {
  const t = (f - at) / len;
  if (t <= 0) return a;
  if (t >= 1.3) return b;
  const d = b - a;
  if (t < 0.15) return a - d * wind * Math.sin((t / 0.15) * Math.PI / 2);
  if (t < 1) { const u = (t - 0.15) / 0.85; const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; return lerp(a - d * wind, b + d * over, e); }
  return b + d * over * Math.cos(((t - 1) / 0.3) * Math.PI / 2);
};

/** Stop-start progress 0..1 (moves in `steps` jerks, each ending in a small bounce). */
export const jerky = (f: number, at: number, len: number, steps = 5) => {
  const t = clamp((f - at) / len);
  const seg = Math.min(steps - 1, Math.floor(t * steps));
  const u = t * steps - seg;
  const move = clamp(u / 0.55);
  const e = 1 - Math.pow(1 - move, 3);
  const bounce = u > 0.55 ? Math.sin(((u - 0.55) / 0.45) * Math.PI) * 0.06 * (1 - (u - 0.55) / 0.45) : 0;
  return (seg + e + bounce) / steps;
};

/** Slow sway angle (deg), for hanging or floating things. */
export const sway = (f: number, amp = 3, period = 70, phase = 0) => Math.sin(((f + phase) / period) * Math.PI * 2) * amp;

/** Big shake that fades fast (crash, lightning, explosion), returns [dx, dy, rotDeg]. */
export const tremble = (f: number, at: number, len = 16, amp = 26, seed = 3): [number, number, number] => {
  if (f < at || f >= at + len) return [0, 0, 0];
  const k = Math.pow(1 - (f - at) / len, 1.6);
  return [(rnd(f + seed) - 0.5) * 2 * amp * k, (rnd(f + seed + 9) - 0.5) * 2 * amp * 0.7 * k, (rnd(f + seed + 21) - 0.5) * 2 * 1.6 * k];
};
