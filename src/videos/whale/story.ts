// Timeline of "The Whale That Went Up" (Florence, Oregon, 12 Nov 1970): shots timed to out/whale/voice/words.json,
// story state (crates, crowd retreat, blast, flying blubber, gulls, burial) and the bridge short's camera grammar:
// smootherstep glides 18-40 f, every hold creeps in, cuts on big reframes, 7-frame flip kicks on impacts.
export const FPS = 30;
export const TOTAL = 2030;
export const D0 = 0; // beach level (build.ts houses default to it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- geography ----------------
// whale lies along x (head +x) at the origin; sea at z < -20; dunes ridge at z ~58; parking lot plateau (y 3) past z 82
export const WATERLINE = -20;
export const sandH = (x: number, z: number) => {
  const ridge = 7 * (1 + 0.12 * Math.sin(x / 23 + 0.7) + 0.06 * Math.sin(x / 7.3));
  const hum = 0.25 * Math.sin(x * 0.31 + z * 0.17) * Math.sin(z * 0.23 - x * 0.07);
  if (z < 34) return 0;
  if (z < 58) return ridge * smooth((z - 34) / 24) + hum * smooth((z - 34) / 6);
  if (z < 84) return ridge + (3 - ridge) * smooth((z - 58) / 26) + hum * (1 - smooth((z - 78) / 6));
  return 3;
};
export const CRATES: V3 = [0, 0, 2.15]; // centre of the crate wall against the whale's landward flank
export const PLUNGER: V3 = [-4.2, 0, 51];
export const TVCAM: V3 = [5.8, 0, 50.5];
export const CAR: V3 = [14, 3, 104];
export const ROAD_Z = 28.5;
export const DINER: V3 = [-420, 0, 0];
export const LOT: V3 = [430, 3, 140];
export const at = (x: number, z: number, dy = 0): V3 => [x, sandH(x, z) + dy, z];

// ---------------- story clock (tau = story seconds) ----------------
export const BLAST = 29.45;       // "The whale goes up" (f 884)
export const PUSH = 28.95;        // plunger goes down (f 868, "plunger")
export const BACK0 = 24.7, BACK1 = 26.6; // crowd backs up to the dunes
export const SLAB_HIT = 36.6;     // "flattened" (f 1098)
export const STOMP = 46.55;       // ketchup packet stomp (f 1396)
export const SQUIRT = 49.2;       // "squirts sideways" (f 1477)
export const BURY0 = 57.9;        // golden burial shot

/** crates in the wall at story time tau (shot 1 is a flash-forward with the full wall) */
export const crateCount = (id: number, tau: number) => {
  if (tau >= BLAST) return 0;
  if (id === 1 || id === 13 || id === 11) return 20;
  return tau < 23.25 ? 4 : Math.min(20, 4 + Math.floor((tau - 23.25) / 0.055));
};

/** flying blubber: deterministic ballistic chunks from the blast. The big slab lands on the car at SLAB_HIT. */
export type Chunk = { p0: V3; v: V3; s: number; spin: number; rest: V3 | null; T: number; big?: boolean };
const G = 9.8;
const mkChunk = (p0: V3, v: V3, s: number, spin: number, big = false): Chunk => {
  // land on the sand: solve y(t) = sandH(x(t), z(t)) by marching
  let T = 0.05;
  for (; T < 12; T += 0.02) {
    const x = p0[0] + v[0] * T, z = p0[2] + v[2] * T, y = p0[1] + v[1] * T - 0.5 * G * T * T;
    const floor = big && Math.abs(x - CAR[0]) < 2.6 && Math.abs(z - CAR[2]) < 1.2 ? CAR[1] + 0.95 : sandH(x, z);
    if (T > 0.3 && y <= floor) return { p0, v, s, spin, T, rest: [x, floor, z], big };
  }
  return { p0, v, s, spin, T, rest: null, big };
};
export const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  for (let i = 0; i < 90; i++) {
    const a = (hh(i, 1) - 0.5) * 1.6, sp = 9 + hh(i, 2) * 20, up = 11 + hh(i, 3) * 13;
    const p0: V3 = [(hh(i, 4) - 0.5) * 3.4, 1.2 + hh(i, 5) * 1.2, 1.6 + hh(i, 6) * 0.6];
    out.push(mkChunk(p0, [Math.sin(a) * sp, up, Math.cos(a) * sp], 0.25 + hh(i, 7) ** 2 * 0.75, (hh(i, 8) - 0.5) * 9));
  }
  // the slab that finds the car: launched to land on its roof at SLAB_HIT
  const T = SLAB_HIT - BLAST, p0: V3 = [0.6, 1.8, 2.2];
  const v: V3 = [(CAR[0] - p0[0]) / T, (CAR[1] + 0.95 - p0[1] + 0.5 * G * T * T) / T, (CAR[2] - p0[2]) / T];
  out.push({ p0, v, s: 1.0, spin: 1.3, T, rest: [CAR[0], CAR[1] + 0.95, CAR[2]], big: true });
  return out;
})();
export const chunkAt = (c: Chunk, tau: number): { p: V3; rot: number; flying: boolean } | null => {
  if (tau < BLAST) return null;
  const t = Math.min(tau - BLAST, c.T);
  const p: V3 = [c.p0[0] + c.v[0] * t, c.p0[1] + c.v[1] * t - 0.5 * G * t * t, c.p0[2] + c.v[2] * t];
  if (!c.rest && t >= c.T) return null;
  return { p: t >= c.T && c.rest ? c.rest : p, rot: c.spin * t, flying: t < c.T };
};

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "near" | "dune" | "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number; place: "beach" | "diner" | "lot" };
const T_ = (t: number) => t;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 160, light: "day", place: "beach", tau: (t) => 21 + t * 0.55 },          // hook (flash-forward: full crate wall)
  { id: 2, a: 160, b: 300, light: "day", place: "beach", tau: (t) => 14 + (t - 5.33) * 0.8 }, // aerial + noses
  { id: 3, a: 300, b: 442, light: "day", place: "beach", tau: T_ },                           // beach = highway, truck
  { id: 4, a: 442, b: 565, light: "day", place: "beach", tau: T_ },                           // the plan, gulls
  { id: 5, a: 565, b: 736, light: "day", place: "beach", tau: T_ },                           // veteran, 20 cases
  { id: 6, a: 736, b: 880, light: "day", place: "beach", tau: T_ },                           // back up, TV camera, plunger
  { id: 7, a: 880, b: 985, light: "day", place: "beach", tau: T_ },                           // blast
  { id: 8, a: 985, b: 1035, light: "day", place: "beach", tau: T_ },                          // nobody hurt
  { id: 9, a: 1035, b: 1179, light: "day", place: "beach", tau: T_ },                         // the car
  { id: 10, a: 1179, b: 1271, light: "day", place: "beach", tau: T_ },                        // gulls flee
  { id: 11, a: 1271, b: 1394, light: "day", place: "beach", tau: (t) => BLAST - 0.25 + (t - 42.37) * 0.3 }, // slow replay
  { id: 12, a: 1394, b: 1547, light: "day", place: "diner", tau: T_ },                        // ketchup packet
  { id: 13, a: 1547, b: 1669, light: "day", place: "beach", tau: (t) => 27.2 + (t - 51.57) * 0.3 }, // sand below, air above
  { id: 14, a: 1669, b: 1736, light: "day", place: "beach", tau: (t) => 40 + t - 55.63 },     // whale barely moved
  { id: 15, a: 1736, b: 1851, light: "golden", place: "beach", tau: T_ },                     // burial at sunset
  { id: 16, a: 1851, b: 1895, light: "day", place: "beach", tau: (t) => 40 + t - 61.7 },      // the crushed car again
  { id: 17, a: 1895, b: TOTAL, light: "day", place: "lot", tau: T_ },                         // the dealership sale
];
export const XFADE: Record<number, number> = { 12: 6, 13: 6, 15: 8, 16: 8, 17: 8 };
export const FLASH_AT = 160;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** where the crowd stands: near the whale, backing up the dune, or on the dune */
export const retreat = (tau: number) => smooth((tau - BACK0) / (BACK1 - BACK0));

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// ---- framings ----
// characters' eye height ~1.6 m; the whale is 14 m long, ~2.9 m high, head at +x
export const ENGINEER: V3 = [3.4, 0, 5.2];
export const VET_NEAR: V3 = [-2.6, 0, 21.8];
export const VET_DUNE: V3 = [-1.8, 0, 53.5];
// 1 hook: low 3/4 of the whale + crate wall -> the engineer with a crate -> the crate of sticks ("dynamite")
const S1a = (f: number) => dolly([16, 2.2, 22], [0.5, 2.0, 1], pushK(f, 0, 0.0025), { fov: 42 });
const S1b = (f: number) => dolly([7.2, 1.7, 11.2], [3.2, 1.45, 4.8], pushK(f, 58, 0.002), { fov: 38, roll: -0.04 });
const S1c = (f: number) => dolly([0.5, 1.35, 4.5], [0.3, 0.92, 2.6], pushK(f, 118, 0.003, 0.007, 30), { fov: 36, roll: 0.04 });
// 2 aerial of the coast: whale small on the beach, dunes, lighthouse headland; then noses held near the whale
const S2a = (f: number) => zoom([95, 62, 120], [-10, 0, 0], 44, pushK(f, 160, 0.0018));
const S2b = (f: number) => zoom([60, 30, 60], [0, 1, 4], 40, pushK(f, 214, 0.002));
const S2c = (f: number) => dolly([-6.2, 1.75, 17.8], [-4.4, 1.55, 12.6], pushK(f, 266, 0.003), { fov: 38, roll: 0.035 });
// 3 the road that runs onto the sand; the orange highway truck rolls in
const S3a = (f: number) => dolly([-20, 1.8, 31.8], [-60, 1.2, 28.4], pushK(f, 300, 0.002), { fov: 42 });
const S3b = (f: number) => dolly([-6, 2.0, 38], [-18, 1.4, 28.5], pushK(f, 378, 0.0025), { fov: 42, roll: -0.03 });
// 4 the engineer explains the plan (MS), then the gulls waiting on the whale
const S4a = (f: number) => dolly([5.2, 1.75, 9.8], [3.4, 1.6, 5.2], pushK(f, 442, 0.0025), { fov: 38 });
const S4b = (f: number) => dolly([2.6, 4.0, 6.6], [0.2, 2.2, 0], pushK(f, 520, 0.003, 0.006, 30), { fov: 40, roll: 0.035 });
// 5 the veteran in the crowd (one stick held up), then the wall of twenty cases
const S5a = (f: number) => dolly([-1.6, 1.72, 25.7], [-2.6, 1.6, 21.8], pushK(f, 565, 0.0025), { fov: 38 });
const S5b = (f: number) => dolly([-1.4, 1.65, 24.6], [-2.6, 1.6, 21.8], pushK(f, 640, 0.002), { fov: 36, roll: -0.04 });
const S5c = (f: number) => dolly([4.2, 1.5, 9.5], [0, 0.8, 2.2], pushK(f, 699, 0.004), { fov: 40 });
// 6 from the dune top looking down at the whale as the crowd backs up; the TV camera; the plunger
const S6a = (f: number) => dolly([1, 11.5, 68], [0, 1.5, 6], pushK(f, 736, 0.0022), { fov: 40 });
const S6b = (f: number) => { const g = at(TVCAM[0], TVCAM[2]); return dolly([g[0] + 2.4, g[1] + 1.55, g[2] + 2.9], [g[0] - 0.1, g[1] + 1.35, g[2] - 0.2], pushK(f, 787, 0.003), { fov: 38, roll: 0.035 }); };
const S6c = (f: number) => { const g = at(PLUNGER[0], PLUNGER[2]); return dolly([g[0] + 1.2, g[1] + 1.25, g[2] + 3.0], [g[0], g[1] + 0.85, g[2]], pushK(f, 839, 0.003, 0.007, 30), { fov: 38 }); };
// 7 the blast: wide from the dunes; looking up at the sky full of blubber; the crowd under the rain
const S7a = (f: number) => dolly([-8, 4.5, 46], [0, 4, 0], pushK(f, 880, 0.002), { fov: 44 });
const S7b = (f: number) => dolly([-2, 4.2, 40], [2, 16, 18], pushK(f, 910, 0.002), { fov: 46, roll: -0.04 });
const S7c = (f: number) => dolly([2.5, 9.6, 44.5], [0, 7.5, 54.5], pushK(f, 948, 0.0025), { fov: 42, roll: 0.04 });
// 8 nobody hurt: the crowd sitting on the dune, splattered
const S8a = (f: number) => dolly([1.5, 9.3, 46.5], [-0.5, 7.6, 55], pushK(f, 985, 0.0025), { fov: 40 });
// 9 the car in the lot: the slab drops in; the veteran next to it
const S9a = (f: number) => dolly([CAR[0] + 5.5, CAR[1] + 1.6, CAR[2] - 8.5], [CAR[0], CAR[1] + 1.4, CAR[2]], pushK(f, 1035, 0.002), { fov: 40 });
const S9b = (f: number) => dolly([CAR[0] - 1.8, CAR[1] + 1.7, CAR[2] - 5.6], [CAR[0] - 1.6, CAR[1] + 1.4, CAR[2] - 0.6], pushK(f, 1126, 0.003, 0.006, 30), { fov: 40, roll: 0.035 });
// 10 gulls flee over the smoking beach toward the sea
const S10a = (f: number) => dolly([10, 4, 30], [-2, 9, -20], pushK(f, 1179, 0.0022), { fov: 46 });
// 11 slow replay, low side view: the blast only goes up
const S11a = (f: number) => dolly([-4, 1.4, 26], [0, 4.5, 2], pushK(f, 1271, 0.0018), { fov: 44 });
const S11b = (f: number) => dolly([-3, 1.2, 22], [0, 6.5, 2], pushK(f, 1329, 0.002, 0.005, 30), { fov: 46, roll: 0.035 });
// 12 diner floor: the shoe comes down on the packet; the squirt onto the other shoe
const S12a = (f: number) => dolly([DINER[0] + 0.55, 0.32, DINER[2] + 1.35], [DINER[0], 0.18, DINER[2]], pushK(f, 1394, 0.003), { fov: 40 });
const S12b = (f: number) => dolly([DINER[0] + 0.12, 0.24, DINER[2] + 1.55], [DINER[0] + 0.12, 0.12, DINER[2]], pushK(f, 1474, 0.0025, 0.006, 30), { fov: 40, roll: -0.035 });
// 13 lens on the sand at the crates under the whale, then craning up to the crowd on the dunes
const S13a = (f: number) => dolly([2.8, 0.35, 6.2], [0, 0.6, 2.2], pushK(f, 1547, 0.003), { fov: 40 });
const CR: V3[] = [[3, 0.6, 7], [3.5, 3.5, 9], [1, 3.2, 14]];
const S13b = (f: number): Shot => {
  const s = glide((f - 1600) / 50), r = 1 - s, [A, B, C] = CR;
  const pos = [0, 1, 2].map((i) => r * r * A[i] + 2 * s * r * B[i] + s * s * C[i]) as V3, look = [0, 1, 2].map((i) => [0, 0.8, 2.2][i] + ([0, 7, 55][i] - [0, 0.8, 2.2][i]) * s) as V3;
  return zoom(pos, look, 40 + 4 * s, pushK(f, 1640, 0.003));
};
// 14 aftermath: the whale, barely moved, smoke drifting
const S14a = (f: number) => dolly([15, 3.4, 20], [0, 1.5, 0], pushK(f, 1669, 0.0025, 0.005, 30), { fov: 42 });
// 15 golden: workers bury it; wide of the beach at sunset
const S15a = (f: number) => dolly([7.5, 2.2, 12], [0.5, 1.2, 2.5], pushK(f, 1736, 0.002), { fov: 42 });
const S15b = (f: number) => zoom([26, 7, 34], [0, 1.4, -6], 42, pushK(f, 1792, 0.0018));
// 16 the crushed car again; 17 the dealership: the sale, the inflatable whale
const S16a = (f: number) => dolly([CAR[0] + 4.2, CAR[1] + 1.7, CAR[2] - 6.4], [CAR[0], CAR[1] + 1.2, CAR[2]], pushK(f, 1851, 0.003), { fov: 40 });
const S17a = (f: number) => dolly([LOT[0] + 4, LOT[1] + 1.7, LOT[2] - 9.5], [LOT[0] + 0.5, LOT[1] + 1.6, LOT[2] - 1.5], pushK(f, 1895, 0.0025), { fov: 42 });
const S17b = (f: number) => dolly([LOT[0] + 3, LOT[1] + 3.5, LOT[2] - 12], [LOT[0], LOT[1] + 9.2, LOT[2] + 14], pushK(f, 1960, 0.0025, 0.006, 32), { fov: 44, roll: 0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 58, cut: true, s: S1b }, { f: 126, cut: true, s: S1c }],
  2: [{ f: 160, s: S2a }, { f: 214, dur: 30, s: S2b }, { f: 266, cut: true, s: S2c }],
  3: [{ f: 300, s: S3a }, { f: 378, cut: true, s: S3b }],
  4: [{ f: 442, s: S4a }, { f: 520, cut: true, s: S4b }],
  5: [{ f: 565, s: S5a }, { f: 640, dur: 24, s: S5b }, { f: 699, cut: true, s: S5c }],
  6: [{ f: 736, s: S6a }, { f: 787, cut: true, s: S6b }, { f: 839, cut: true, s: S6c }],
  7: [{ f: 880, s: S7a }, { f: 910, cut: true, s: S7b }, { f: 948, cut: true, s: S7c }],
  8: [{ f: 985, s: S8a }],
  9: [{ f: 1035, s: S9a }, { f: 1126, cut: true, s: S9b }],
  10: [{ f: 1179, s: S10a }],
  11: [{ f: 1271, s: S11a }, { f: 1329, dur: 30, s: S11b }],
  12: [{ f: 1394, s: S12a }, { f: 1474, cut: true, s: S12b }],
  13: [{ f: 1547, s: S13a }, { f: 1600, cut: true, s: S13b }],
  14: [{ f: 1669, s: S14a }],
  15: [{ f: 1736, s: S15a }, { f: 1792, cut: true, s: S15b }],
  16: [{ f: 1851, s: S16a }],
  17: [{ f: 1895, s: S17a }, { f: 1960, dur: 32, s: S17b }],
};
void rolled;

const KICKS: [number, number][] = [[BLAST, 2.0], [BLAST + 0.27, 1.0], [31.7, 0.5], [32.25, 0.6], [SLAB_HIT, 1.6], [STOMP, 0.9], [23.3, 0.4], [23.6, 0.3]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = id === 11 ? 0 : kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 58, cInf: 12, focus: () => [3.4, 1.6, 5.2] },         // engineer MS
  { f: 126, cInf: 15, focus: () => [0.3, 0.95, 2.6] }, // the crate of sticks
  { f: 160, cInf: 0 },                                         // aerial
  { f: 266, cInf: 13, focus: () => [-4.4, 1.6, 12.6] },        // noses
  { f: 300, cInf: 0 },                                         // road + truck
  { f: 442, cInf: 11, focus: () => [3.4, 1.6, 5.2] },          // engineer
  { f: 520, cInf: 9 },                                         // gulls on the whale
  { f: 565, cInf: 12, focus: () => [-2.6, 1.6, 21.8] },        // veteran
  { f: 699, cInf: 0 },                                         // crate wall, dune wide, ...
  { f: 787, cInf: 12 },                                        // TV camera
  { f: 839, cInf: 12 },                                        // plunger
  { f: 880, cInf: 0 },                                         // blast, sky, crowd, car
  { f: 1126, cInf: 11, focus: () => [CAR[0] - 1.7, CAR[1] + 1.55, CAR[2] - 2.9] }, // veteran at the car
  { f: 1179, cInf: 0 },
  { f: 1394, cInf: 14 },                                       // shoe + packet macro
  { f: 1547, cInf: 13, focus: () => [0, 0.6, 2.2] },           // crates at sand level
  { f: 1600, cInf: 0 },
  { f: 1736, cInf: 8 },                                        // golden burial MS
  { f: 1792, cInf: 0 },
  { f: 1851, cInf: 0 },
  { f: 1895, cInf: 10, focus: () => [LOT[0] + 0.5, LOT[1] + 1.6, LOT[2] - 1.5] }, // the sale
  { f: 1960, dur: 32, cInf: 0 },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
