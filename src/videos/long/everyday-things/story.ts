// Timeline of "How Everyday Things Actually Work" (long video, built part by part: intro first, then one chapter at
// a time). Shots are timed to words.json (Chatterbox voice, male clone of Kokoro am_michael; hook slowed 7 %).
// Camera rules (long-video-rules-v2): every shot is travelling; each move = ONE eased interpolation from the
// previous key to the next (no stacked smoothing), snaps exactly to its target, FOV locked per shot (28-38 deg
// vertical = about 35-55 mm), hard cuts only between shots. Holds keep drifting with a slow dolly, never a zoom.
// No lens blur anywhere (user rule: everything crisp). User rule: 3+ characters in every shot.
export const FPS = 30;
/** part lengths in frames: [intro, ch1, ...]; parts are added as they are made */
export const PARTS = [324];
export const TOTAL = PARTS.reduce((a, b) => a + b, 0);
export const CHAPTER_STARTS = PARTS.reduce((acc, n) => [...acc, acc[acc.length - 1] + n], [0]);
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- geography: one set per place, far apart (only the current shot's set is visible) ----------------
export const SET = { kitchen: 0, show: 1 } as const;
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
export type ShotDef = { id: number; a: number; b: number; light: Light; place: SetName; fov: number; keys: { t: number; pos: V3; look: V3; dur: number }[]; drift: number };
type Raw = { t: number; place: SetName; fov: number; pos: V3; look: V3; moves: Key[]; drift?: number };
/** a shot: starts at time t, fixed fov, first pose, then eased moves */
const S = (place: SetName, t: number, fov: number, pos: V3, look: V3, moves: Key[] = [], drift = 0.0025): Raw => ({ t, place, fov, pos, look, moves, drift });
/** a move: from time t, over dur seconds, to pose (pos, look) */
const M = (t: number, dur: number, pos: V3, look: V3): Key => ({ t, pos, look, dur });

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
const RAW: Raw[] = [
  ...LIST.map(([t, k, p0, l0, p1, l1], i) => {
    const t0 = Math.max(0, t - 2 / FPS), t1 = (i + 1 < LIST.length ? LIST[i + 1][0] : LIST_END + 2 / FPS) - 2 / FPS;
    return S("show", t0, 34, booth(k, p0), booth(k, l0), [M(t0, t1 - t0, booth(k, p1), booth(k, l1))], 0);
  }),
  // the reveal: from the ring centre the camera cranes up until all ten booths circle a big question mark
  S("show", LIST_END, 40, [0, 1.5, 1.2], [0, 1.0, -6], [M(LIST_END, 1.6, [0, 10.5, 7.5], [0, 0.6, -0.6])]),
];
export const SHOTS: ShotDef[] = RAW.map((r, i) => {
  const ox = SX(SET[r.place]);
  const sh = (v: V3): V3 => [v[0] + ox, v[1], v[2]];
  const keys = [{ t: r.t, pos: sh(r.pos), look: sh(r.look), dur: 0 }, ...r.moves.map((k) => ({ ...k, pos: sh(k.pos), look: sh(k.look) }))];
  const a = Math.round(r.t * FPS), b = i + 1 < RAW.length ? Math.round(RAW[i + 1].t * FPS) : TOTAL;
  return { id: i + 1, a, b, light: "day" as Light, place: r.place, fov: r.fov, keys, drift: r.drift ?? 0.0025 };
});
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -1000;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
/** ease-in-out (quintic smootherstep): starts and lands with zero speed, no jerk */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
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
const KICKS: [number, number][] = [];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
