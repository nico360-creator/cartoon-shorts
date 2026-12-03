// Shared time curves of "Ways the Universe Can End": world.ts (3D movers) and cast.ts (cards) read the same ones.
import { V3, SIDE, clamp01, smooth } from "./story";

// ---------------- shared time curves (cast.ts reads the same ones) ----------------
/** intro + outro: galaxy shell expansion factor */
export const expandAt = (t: number) => (t >= 391 ? Math.exp(0.035 * (t - 391)) : t >= 32 && t < 48 ? Math.exp(0.03 * (t - 32)) : t >= 9.8 && t < 15.5 ? Math.exp(0.03 * (t - 9.8)) : 1);
/** heat death: brightness of star i (1 burning .. 0 dead) */
export const starLife = (t: number, i: number) => {
  const t0 = t >= 369 ? 369.8 + i * 0.16 : 76.2 + i * 0.24;
  return t < 75 ? 1 : 1 - clamp01((t - t0) / 1.2);
};
/** crunch: radius of the galaxy shell around the crunch point (falls to 0 by 120.7) */
export const crunchR = (t0: number) => {
  const t = t0 >= 369 ? 113.5 + (t0 - 374.3) * 2.9 : t0;
  if (t < 105) return 30;
  if (t < 111.4) return 30 + 9 * Math.sin(((t - 105) / 6.4) * Math.PI / 2);   // expands, slowing
  if (t < 112.4) return 39;                                                        // stops
  if (t < 113.5) return 39 - 2 * smooth((t - 112.4) / 1.1);                        // turns round
  return Math.max(0, 37 * (1 - ((t - 113.5) / 7.2) ** 1.6));                       // falls in
};
export const CRUNCH_C: V3 = [0, 8, -60];
/** crunch: the thrown ball (x, y, z relative to the set) */
export const ballAt = (t: number): V3 => {
  const T0 = 98.9, T = 4.6, u = clamp01((t - T0) / T);
  if (t < T0) return [0.75, 1.25, 0.55];
  const y = 1.25 + 9.2 * u - 10.3 * u * u;
  return [0.75 + 0.3 * u, Math.max(0.16, y), 0.55];
};
/** rip: balloon radius (0 = popped) */
export const balloonR = (t: number) => (t < 145.0 ? 0.35 : t < 147.9 ? 0.35 + 0.95 * smooth((t - 145.0) / 2.9) : 0);
/** rip: how far the Milky Way's pieces have flown (0..1) */
export const ripK = (t: number) => (t >= 369 ? clamp01((t - 376.9) / 2.2) : clamp01((t - 164.9) / 3.2));
/** vacuum: bubble radius */
export const bubbleR = (t: number) => (t >= 369 ? 4 + 40 * clamp01((t - 379.5) / 3) : clamp01((t - 209.4) / 6) * 52);
export const BUBBLE_C: V3 = [SIDE + 20, 6, -52];
/** bounce: spring height factor */
export const springK = (t: number) => {
  if (t < 233.9) return 1;
  if (t < 235.1) return 1 - 0.62 * smooth((t - 233.9) / 0.9);
  const u = t - 235.1;
  return 1 + 0.5 * Math.exp(-2.4 * u) * Math.sin(u * 9) - 0.62 * Math.exp(-u * 40);
};
/** bounce: universe-ball radius */
export const uniR = (t0: number) => {
  const t = t0 >= 369 ? 240.5 + (t0 - 382.8) * 1.2 : t0;
  if (t < 240.6) return 6;
  if (t < 242.3) return 6 - 5.4 * smooth((t - 240.6) / 1.7);
  if (t < 242.5) return 0.6;
  return 0.6 + 7.4 * (1 - Math.exp(-2.2 * (t - 242.5)));
};
export const UNI_C: V3 = [0, 7, -25];
/** bounce side: x of the travelling deck along the chain of aeons */
export const chainDeckX = (t: number) => SIDE - 8 + Math.max(0, t - 251.5) * 3.4;
/** black hole: evaporation scale */
export const holeK = (t: number) => (t >= 296.5 && t < 369 ? 1 - 0.35 * smooth((t - 297) / 16) : 1);
export const HOLE_C: V3 = [0, 8, -40];
/** proton: atom / matter fade (1 whole .. 0 gone) */
export const fadeK = (t: number, i: number) => (t < 359.8 || t >= 369 ? 1 : 1 - clamp01((t - 360.0 - i * 0.12) / 1.4));
export const ATOM_C: V3 = [0, 5, -14];

