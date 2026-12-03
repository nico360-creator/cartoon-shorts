// Timeline of "Ways the Universe Can End" (long video, 9 chapters, 413.4 s): shots timed to words.json (the joined
// Chatterbox voice, chapters joined with 0.6 s gaps). Every chapter happens in its own 3D space set (no classroom):
// the crew of bean-head astronauts rides an open space deck to each ending. Camera grammar from the shorts:
// smootherstep glides, every hold creeps in (a slow fov zoom, never a dolly), cuts between shots, 7-frame kicks on impacts.
// No lens blur anywhere (user rule: everything crisp). User rule: 3+ characters in every shot.
export const FPS = 30;
export const TOTAL = 12401; // 413.4 s of voice
/** start frame of each chapter (ch1..ch9), from the joined voice track in out/long/universe-end/voice/full */
export const CHAPTER_STARTS = [0, 1440, 2837, 4231, 5475, 6826, 8186, 9746, 11080, 12401];
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- geography: one space set per ending, far apart (only the current set is visible) ----------------
// set k sits at x = SX[k]; the crew's open deck (round, radius 4.2, top at y 0) stands at each set's origin.
// Side stations inside a set sit at +100 in x (DESI dome, Higgs bubble, chain of aeons, Super-Kamiokande).
export const SET = { intro: 0, heat: 1, crunch: 2, rip: 3, vacuum: 4, bounce: 5, hole: 6, proton: 7 } as const;
export type SetName = keyof typeof SET;
export const SX = (k: number) => k * 700;
export const SIDE = 100;

// ---------------- shots ----------------
export type Light = "space";
type Key = { t: number; pos: V3; look: V3; fov?: number; dur?: number; roll?: number };
export type ShotDef = { id: number; a: number; b: number; light: Light; place: SetName; keys: Key[]; push?: number };
type Raw = { t: number; place: SetName; keys: Key[]; push?: number };
const S = (place: SetName, t: number, pos: V3, look: V3, fov = 34, more: Key[] = [], push?: number): Raw =>
  ({ t, place, keys: [{ t, pos, look, fov }, ...more], push });
const K = (t: number, pos: V3, look: V3, fov = 34, dur = 30): Key => ({ t, pos, look, fov, dur });
// positions below are relative to the set origin; side stations add SIDE in x
const RAW: Raw[] = [
  // ---- 1 intro: Earth, the Sun, galaxies; the big question, the seven endings, dark energy ----
  S("intro", 0, [1.2, 1.9, 8.6], [0.4, 1.3, 0], 36),
  S("intro", 9.85, [3, 4.5, 15], [0, 3, -20], 46, [K(12.5, [6, 9, 26], [0, 5, -30], 54, 60)]),
  S("intro", 15.45, [0.2, 1.6, 6.6], [0, 1.25, 0], 34),
  S("intro", 20.2, [-3.6, 2.1, 8.6], [-3.0, 2.1, -1.4], 34, [K(22.0, [-1.8, 2.1, 8.6], [-1.4, 2.1, -1.4], 34, 20), K(25.0, [0.4, 2.1, 8.6], [0.6, 2.1, -1.4], 34, 20),
    K(28.0, [2.6, 2.1, 8.6], [2.4, 2.1, -1.4], 34, 20), K(30.3, [0, 2.6, 12.5], [0, 2.0, -1.4], 42, 30)]),
  S("intro", 32.2, [2, 6, 24], [0, 6, -40], 50),
  S("intro", 38.9, [-0.6, 1.7, 7.4], [0, 1.2, 0], 34),
  S("intro", 44.8, [7, 2.5, 13], [0, 1, 0], 40),
  // ---- 2 heat death: the cooling coffee cup, the mixing box, the stars burning out ----
  S("heat", 48.0, [0, 3.2, 14], [0, 2.2, -10], 44),
  S("heat", 52.0, [2.6, 1.6, 6.0], [1.6, 1.0, -0.4], 34),
  S("heat", 62.2, [-1.4, 1.8, 6.2], [-1.6, 1.0, -0.6], 34, [K(68.0, [-1.0, 2.3, 5.4], [-1.6, 0.9, -0.6], 32, 40)]),
  S("heat", 75.1, [0, 3.0, 16], [0, 6, -40], 48, [K(81.5, [0, 4.0, 20], [0, 8, -40], 54, 60)]),
  S("heat", 86.6, [0.3, 1.6, 6.8], [0.1, 1.25, 0], 34),
  // ---- 3 Big Crunch: a ball thrown up, galaxies falling back in, the DESI dome ----
  S("crunch", 94.6, [0, 3, 14], [0, 4, -20], 44),
  S("crunch", 98.3, [1.8, 1.5, 7.2], [0.2, 2.4, 0], 38),
  S("crunch", 104.9, [0, 4, 18], [0, 8, -60], 50, [K(112.0, [0, 5, 22], [0, 8, -60], 56, 60)]),
  S("crunch", 115.3, [0, 7, -30], [0, 8, -60], 46, [K(118.5, [0, 7.5, -42], [0, 8, -60], 40, 50)]),
  S("crunch", 121.7, [SIDE + 2, 2.2, 12], [SIDE, 2.4, -4], 40, [K(127.0, [SIDE - 2, 2.0, 8], [SIDE - 1, 1.7, 0], 36, 45)]),
  S("crunch", 135.4, [0.4, 1.7, 7.0], [0, 1.25, 0], 34),
  // ---- 4 Big Rip: the balloon, the three physicists, the Milky Way torn apart ----
  S("rip", 141.0, [0, 3, 14], [0, 3, -20], 44),
  S("rip", 144.9, [1.2, 1.7, 7.4], [0.2, 1.8, -1], 36),
  S("rip", 148.4, [0, 1.6, 7.6], [0, 1.4, 0], 34),
  S("rip", 159.4, [0, 6, 0], [0, 6, -45], 52, [K(164.5, [0, 6, -12], [0, 6, -45], 56, 40)]),
  S("rip", 168.5, [SIDE, 2.3, 13], [SIDE, 3.4, -6], 42),
  S("rip", 171.7, [0.3, 1.7, 7.2], [0, 1.25, 0], 34),
  // ---- 5 vacuum decay: the ball in the dip, the Higgs bubble ----
  S("vacuum", 182.5, [0, 3.5, 16], [0, 3, -20], 46),
  S("vacuum", 187.4, [0, 4.0, 14], [-2, 4.0, -12], 44, [K(192.2, [4, 3.5, 13], [4, 1.5, -12], 46, 40)]),
  S("vacuum", 198.9, [-3, 5, 17], [-4, 4, -14], 40, [K(203.0, [-1, 5, 18], [-1, 3.5, -14], 44, 40)]),
  S("vacuum", 207.9, [SIDE + 4, 2.2, 22], [SIDE, 4.2, -30], 48),
  S("vacuum", 216.1, [0.3, 1.7, 7.0], [0, 1.25, 0], 34),
  // ---- 6 Big Bounce: the spring, the bouncing universe, Penrose's chain of aeons ----
  S("bounce", 227.5, [0, 3, 14], [0, 4, -20], 44),
  S("bounce", 232.4, [2.4, 1.8, 7.2], [1.6, 1.6, -0.5], 36),
  S("bounce", 236.9, [0, 2.6, 15], [0, 4.4, -25], 46),
  S("bounce", 251.5, [SIDE - 6, 5, 22], [SIDE + 4, 4, -2], 44, [K(256.0, [SIDE + 40, 6, 24], [SIDE + 50, 4, -2], 46, 150)]),
  S("bounce", 263.2, [0.3, 1.7, 7.0], [0, 1.25, 0], 34),
  // ---- 7 black holes: Hawking radiation, the Sun-mass black hole, the last things left ----
  S("hole", 272.9, [0, 3, 16], [0, 7, -40], 46),
  S("hole", 276.8, [0.4, 1.7, 7.4], [0, 1.4, 0], 34),
  S("hole", 283.9, [-34, 7, -8], [-34, 8, -50], 44),
  S("hole", 296.5, [0, 4, 18], [0, 7, -40], 50, [K(305.0, [4, 5, 10], [0, 7, -40], 44, 80)]),
  S("hole", 313.8, [0.3, 1.7, 7.0], [0, 1.25, 0], 34),
  // ---- 8 proton decay: the atom, Super-Kamiokande, matter fading ----
  S("proton", 324.9, [0.3, 1.7, 7.0], [0, 1.3, 0], 34),
  S("proton", 329.1, [0, 2.4, 11], [0, 3.3, -14], 48),
  S("proton", 336.2, [SIDE, 6, 15], [SIDE, 5, -10], 58, [K(342.0, [SIDE, 3.0, 8], [SIDE - 1, 1.2, 0], 44, 50)]),
  S("proton", 345.9, [SIDE + 1, 2.0, 7], [SIDE, 1.3, 0], 40),
  S("proton", 358.2, [0, 4, 14], [0, 6, -30], 46, [K(362.0, [0.2, 1.8, 8], [0, 1.4, 0], 36, 30)]),
  // ---- 9 which ending wins: a quick tour of the seven sets, then the crew at home ----
  S("heat", 369.3, [0, 3.0, 16], [0, 6, -40], 48),
  S("crunch", 374.3, [0, 7.5, -42], [0, 8, -60], 40),
  S("rip", 376.7, [0, 6, -12], [0, 6, -45], 56),
  S("vacuum", 379.3, [SIDE + 4, 2.2, 22], [SIDE, 4.2, -30], 48),
  S("bounce", 382.8, [0, 2.6, 15], [0, 4.4, -25], 46),
  S("hole", 385.8, [0, 3, 16], [0, 7, -40], 46),
  S("proton", 388.1, [0, 2.4, 11], [0, 3.3, -14], 48),
  S("intro", 391.2, [3, 4.5, 15], [0, 3, -20], 46, [K(395.0, [5, 6, 20], [0, 4, -30], 52, 60)]),
  S("intro", 400.0, [0.3, 1.7, 7.0], [0, 1.3, 0], 34),
  S("intro", 408.9, [6, 2.6, 12], [0, 1.4, 0], 40),
];
export const SHOTS: ShotDef[] = RAW.map((r, i) => {
  const ox = SX(SET[r.place]);
  const keys = r.keys.map((k) => ({ ...k, pos: [k.pos[0] + ox, k.pos[1], k.pos[2]] as V3, look: [k.look[0] + ox, k.look[1], k.look[2]] as V3 }));
  const a = Math.round(r.t * FPS), b = i + 1 < RAW.length ? Math.round(RAW[i + 1].t * FPS) : TOTAL;
  return { id: i + 1, a, b, light: "space" as Light, place: r.place, keys, push: r.push };
});
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -1000;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], t = f / FPS;
  let pos = s.keys[0].pos, look = s.keys[0].look, fov = s.keys[0].fov ?? 34, last = s.keys[0].t;
  for (let i = 1; i < s.keys.length; i++) {
    const k = s.keys[i];
    if (t < k.t) break;
    const u = glide((t - k.t) * FPS / (k.dur ?? 30));
    pos = lerp3(pos, k.pos, u); look = lerp3(look, k.look, u); fov = fov + ((k.fov ?? fov) - fov) * u;
    last = k.t + (k.dur ?? 30) / FPS;
  }
  // every hold creeps in: a slow fov zoom (~0.2 %/frame), never a frozen frame
  const hold = Math.max(0, t - last) * FPS;
  fov *= Math.exp(-(s.push ?? 0.0019) * hold);
  const c: Cam = { pos, look, fov, roll: 0 };
  const a = kickAt(t);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
// impacts: [time s, strength]
const KICKS: [number, number][] = [[1.4, 0.4], [16.7, 0.4], [103.5, 0.5], [115.8, 0.6], [117.4, 0.6], [120.6, 0.8], [147.9, 0.7], [162.5, 0.4],
  [165.3, 0.5], [170.4, 0.5], [211.8, 0.5], [235.4, 0.5], [239.7, 0.5], [321.4, 0.3], [346.6, 0.3], [88.2, 0.3]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

// ---------------- lens: OFF (user rule: no blur anywhere) ----------------
export const dofAt = (_f: number) => ({ cInf: 0, focus: undefined as undefined | ((f: number) => V3) });
