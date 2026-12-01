// Timeline of "The Tower That Refused to Fall" (Pisa, 1173 -> today): shots timed to out/pisa/voice/words.json
// (Kokoro am_fenrir, speed 1.12, 68.8 s) with the bridge short's camera grammar: smootherstep glides 18-40 f, every
// hold creeps in, cuts on big reframes, 7-frame flip kicks on impacts.
export const FPS = 30;
export const TOTAL = 2085;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- geography ----------------
// The tower stands at the origin and leans toward +x (cameras mostly look from +z, so the lean reads across the
// screen). The cathedral lies west of it (-x), the baptistery further west, the city wall north (-z).
export const TOWER: V3 = [0, 0, 0];
export const CATH: V3 = [-78, 0, -14];   // cathedral centre (nave along x, facade west at x -126)
export const BAPT: V3 = [-168, 0, -14];  // baptistery
export const WALL_Z = -62;               // city wall (north)
export const DIO: V3 = [-420, 0, 0];     // the cut-away ground diorama (slab top y 0, front face z +3)
export const DIO_S = 0.15;               // diorama tower scale
export const FIELD: V3 = [300, 0, 0];    // the war field outside the city
export const BENCH: V3 = [24, 0, 26];    // the builder's workbench (sponge demo), south-east of the tower
// tower storeys: heights (base, six loggias, bell chamber) and radii
export const SH = [11, 6.6, 6.6, 6.6, 6.6, 6.6, 6.6, 6.2];
export const SY = SH.map((_, i) => SH.slice(0, i).reduce((a, b) => a + b, 0)); // storey bottoms
export const R_BASE = 7.4, R_CORE = 6.3, R_COL = 7.2, R_BELL = 4.3;
export const CURVE = -1.4; // degrees of counter-tilt per storey above the third (the banana)

// ---------------- story clock (seconds of voice) ----------------
export const FALLING = 1.58, WAR0 = 3.82;
export const Y1173 = 4.88, FANCY = 7.76;
export const NOTICED = 11.3, LEANING = 12.86;
export const CLAY = 15.2, FOUND = 15.76, DEEP = 16.96;
export const KEPT = 18.26, TOPPLED = 20.1;
export const GENOA = 22.52, LUCCA = 23.34, FLORENCE = 24.06;
export const PUTDOWN = 25.32, NOBODY = 26.52, HUNDRED = 28.0;
export const SPONGE = 30.72, PRESS = 31.38, SQUISH = 32.6;
export const HEAVY = 33.88, SQUEEZE = 35.6, FIRM = 37.08;
export const RETURNED = 38.3, TAKE = 39.66;
export const TALLER = 41.52, SHORTSIDE = 42.1, BANANA = 44.3;
export const Y1934 = 45.02, MUSSO = 46.3, PUMP = 47.62, BASE_T = 48.74;
export const LUCKY = 49.64, CONFIDENT = 50.26, UNLUCKY = 51.18, MORE = 51.78;
export const Y1990 = 53.14, SHUT = 54.22;
export const PILED = 55.12, TONS = 55.98, SUCKED = 57.52, PULLING = 58.76, CM45 = 59.28;
export const SOFT = 60.84, ABSORB = 63.0, FOUR = 65.14, QUAKES = 65.74;
export const LEAN_T = 67.34, FELL = 68.56;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 144, light: "day", place: "hook" },        // the half-built tower tips; a war band marches past
  { id: 2, a: 144, b: 302, light: "day", place: "1173" },      // proud Pisa: the cathedral square, the tower begun
  { id: 3, a: 302, b: 405, light: "day", place: "plumb" },     // three floors up: the plumb line; it leans
  { id: 4, a: 405, b: 534, light: "day", place: "clay" },      // cut-away: soft wet clay, a 3 m foundation
  { id: 5, a: 534, b: 624, light: "day", place: "topple" },    // what if they had kept building
  { id: 6, a: 624, b: 746, light: "day", place: "war" },       // war with Genoa, Lucca, Florence
  { id: 7, a: 746, b: 866, light: "day", place: "wait" },      // tools down; a hundred years go by
  { id: 8, a: 866, b: 996, light: "day", place: "sponge" },    // clay is like a sponge: pressed fast, it squishes
  { id: 9, a: 996, b: 1130, light: "day", place: "weight" },   // a weight left on it: water out, packed firm
  { id: 10, a: 1130, b: 1212, light: "day", place: "return" }, // the builders return, new floors go up
  { id: 11, a: 1212, b: 1345, light: "day", place: "banana" }, // taller on the short side: a banana
  { id: 12, a: 1345, b: 1478, light: "day", place: "1934" },   // concrete pumped into the base
  { id: 13, a: 1478, b: 1585, light: "day", place: "lucky" },  // very confident / it leaned even more
  { id: 14, a: 1585, b: 1640, light: "day", place: "1990" },   // shut
  { id: 15, a: 1640, b: 1810, light: "day", place: "fix" },    // lead on the high side, soil out, pulled back
  { id: 16, a: 1810, b: 1990, light: "day", place: "quake" },  // the soft ground as a shock absorber
  { id: 17, a: 1990, b: TOTAL, light: "golden", place: "end" }, // still standing
];
export const XFADE: Record<number, number> = { 4: 8, 5: 8, 6: 8, 8: 8, 12: 8, 16: 8, 17: 10 };
export const FLASH_AT = 144;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the tower's state per shot ----------------
/** lean (degrees toward +x), storeys standing (fractional = the top one rising), curve on or off, fall angle */
export type TowerState = { lean: number; n: number; curve: number; scaffold: boolean };
const ramp = (t: number, t0: number, dur: number, a: number, b: number) => a + (b - a) * smooth((t - t0) / dur);
export const towerAt = (id: number, t: number): TowerState => {
  switch (id) {
    case 1: return { lean: ramp(t, FALLING - 0.3, 1.1, 0.6, 7.5), n: 3, curve: 0, scaffold: true };
    case 2: return { lean: 0, n: 0.35 + 0.65 * smooth((t - 6.2) / 1.6), curve: 0, scaffold: true };
    case 3: return { lean: t < 12.2 ? 2.0 : ramp(t, LEANING - 0.25, 0.5, 2.0, 7.0), n: 3, curve: 0, scaffold: false };
    case 4: return { lean: ramp(t, CLAY, 1.8, 0.5, 6.5), n: 3, curve: 0, scaffold: false };
    case 5: {
      const n = 3 + clamp01((t - KEPT) / 1.4) * 5;
      const lean = t < TOPPLED - 0.55 ? 6.5 + (n - 3) * 0.5 : 9 + 75 * ((t - (TOPPLED - 0.55)) / 0.62) ** 2;
      return { lean: Math.min(lean, 84), n, curve: 0, scaffold: false };
    }
    case 6: case 7: case 8: case 9: return { lean: 6.5, n: 3, curve: 0, scaffold: id === 7 && t < PUTDOWN + 0.6 };
    case 10: return { lean: 6.5, n: 3 + 2 * clamp01((t - (TAKE - 0.5)) / 0.8), curve: 1, scaffold: true };
    case 11: return { lean: 6.5, n: 5 + 3 * clamp01((t - 40.7) / 1.6), curve: smooth((t - TALLER + 0.3) / 1.2), scaffold: t < 43.2 };
    case 12: return { lean: 6.5, n: 8, curve: 1, scaffold: false };
    case 13: return { lean: ramp(t, MORE - 0.1, 0.45, 6.5, 8.0), n: 8, curve: 1, scaffold: false };
    case 14: return { lean: 8.0, n: 8, curve: 1, scaffold: false };
    case 15: return { lean: ramp(t, PULLING - 0.1, 1.1, 8.0, 6.3), n: 8, curve: 1, scaffold: false };
    case 16: return { lean: 6.3, n: 8, curve: 1, scaffold: false };
    default: return { lean: 6.3, n: 8, curve: 1, scaffold: false };
  }
};
/** the tower crashes down in shot 5 once the fall passes this */
export const CRASH = TOPPLED + 0.07;
/** world point of a tower-local point (x across the lean, y up) for the first three storeys (no curve) */
export const towerPt = (lean: number, x: number, y: number, z = 0, base: V3 = TOWER, s = 1): V3 => {
  const a = (lean * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
  return [base[0] + s * (x * c + y * sn), base[1] + s * (-x * sn + y * c), base[2] + s * z];
};
/** quake shake of the diorama (shot 16): sideways offset in metres */
export const QUAKE_T = [ABSORB - 0.1, 64.22, 64.72, 65.14, 65.74];
export const quakeAt = (t: number) => {
  let x = 0;
  for (const [i, t0] of QUAKE_T.entries()) {
    const u = t - t0, dur = i === 0 ? 1.1 : 0.42;
    if (u > 0 && u < dur) x += (i === 0 ? 0.22 : 0.16) * Math.sin(u * 46) * (1 - u / dur);
  }
  return x;
};
/** lead blocks stacked by shot 15 (0..12) and the soil pile (0..1) */
export const leadAt = (t: number) => Math.floor(clamp01((t - PILED + 0.3) / 1.5) * 12);
export const soilAt = (t: number) => clamp01((t - SUCKED) / 1.6);
/** the sponge demo: squish (0 = full, 1 = flat), the stone's height above the sponge, water dripping */
export const SPONGE_H = 0.34;
export const spongeAt = (id: number, t: number) => {
  if (id === 8) {
    const u = t - (SQUISH - 0.16), k = u < 0 ? 0 : u < 0.12 ? u / 0.12 : Math.max(0, 1 - (u - 0.35) / 0.4);
    const board = u < -0.5 ? 0.55 : u < 0 ? 0.55 * (-u / 0.5) ** 0.5 : 0;
    return { squash: 0.62 * k, stone: -1, board, wet: 1 };
  }
  const drop = clamp01((t - (HEAVY - 0.35)) / 0.35), squash = 0.18 * drop + 0.3 * smooth((t - 34.6) / 2.4);
  return { squash, stone: 0.55 * (1 - drop * drop), board: -1, wet: 1 - smooth((t - 34.6) / 2.6) };
};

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

const top3 = SY[3]; // 30.8 m: top of the third storey
const [DX] = DIO;
// 1 hook: low 3/4 view of the 3-storey tower with builders on top -> the war band in front of it
const S1a = (f: number) => dolly([28, 4, 62], [3, 15, 0], pushK(f, 0, 0.0022, 0.005, 40), { fov: 46, roll: 0.02 });
const S1b = (f: number) => dolly([14, 2.0, 38], [4, 6, 12], pushK(f, 112, 0.003), { fov: 48, roll: -0.03 });
// 2 1173: the cathedral square, gliding toward the tower site
const S2a = (f: number) => dolly([-40, 6, 70], [-60, 12, -14], pushK(f, 144, 0.0015), { fov: 50 });
const S2b = (f: number) => dolly([16, 3.2, 42], [0, 7, 0], pushK(f, 228, 0.0025, 0.005, 30), { fov: 48, roll: 0.02 });
// 3 plumb line on the top; then wide as it leans
const S3a = (f: number) => dolly([16, top3 + 3, 15], [6.2, top3 + 0.2, 2.6], pushK(f, 302, 0.0025, 0.006, 30), { fov: 46 });
const S3b = (f: number) => dolly([20, 6, 66], [3, 16, 0], pushK(f, 366, 0.002, 0.006, 30), { fov: 46, roll: -0.025 });
// 4 the cut-away diorama
const S4a = (f: number) => dolly([DX + 1.5, 2.2, 15.5], [DX, 0.4, 0], pushK(f, 405, 0.0018), { fov: 46 });
const S4b = (f: number) => dolly([DX + 1.0, 0.2, 9.5], [DX + 0.3, -0.6, 2.5], pushK(f, 470, 0.0025, 0.005, 30), { fov: 46, roll: 0.02 });
// 5 the what-if: wide, the tower rises and topples to the right
const S5a = (f: number) => dolly([-6, 6, 112], [18, 26, 0], pushK(f, 534, 0.0018), { fov: 50 });
// 6 war: behind the marching Pisans, banners rise on the hills
const S6a = (f: number) => dolly([FIELD[0] - 4, 2.4, 24], [FIELD[0] + 2, 3.2, -40], pushK(f, 624, 0.002, 0.004, 30), { fov: 50, roll: 0.02 });
// 7 tools down; a hundred years: slow push on the lonely tower
const S7a = (f: number) => dolly([22, 2.2, 40], [4, 9, 2], pushK(f, 746, 0.0025), { fov: 48 });
const S7b = (f: number) => dolly([30, 6, 78], [8, 17, 0], pushK(f, 800, 0.0022), { fov: 46, roll: 0.02 });
// 8 / 9 the sponge on the bench
const [BX, , BZ] = BENCH;
const S8a = (f: number) => dolly([BX + 1.2, 1.9, BZ + 5.6], [BX + 0.15, 1.2, BZ], pushK(f, 866, 0.0025, 0.006, 30), { fov: 44 });
const S9a = (f: number) => dolly([BX - 0.4, 1.8, BZ + 5.4], [BX + 0.15, 1.3, BZ], pushK(f, 996, 0.0022, 0.005, 30), { fov: 44, roll: -0.02 });
// 10 the return: builders walk back, new floors rise
const S10a = (f: number) => dolly([26, 2.0, 54], [4, 14, 0], pushK(f, 1130, 0.0025), { fov: 50 });
// 11 the banana: the finished tower, side on to the curve
const S11a = (f: number) => dolly([14, 4, 100], [10, 26, 0], pushK(f, 1212, 0.0018, 0.004, 30), { fov: 48 });
// 12 / 13 1934 at the base
const S12a = (f: number) => dolly([30, 2.2, 30], [6, 4.5, 3], pushK(f, 1345, 0.0022), { fov: 50 });
const S13a = (f: number) => dolly([26, 1.8, 26], [9, 2.2, 7], pushK(f, 1478, 0.0028, 0.006, 30), { fov: 46, roll: 0.02 });
const S13b = (f: number) => dolly([22, 5, 86], [6, 24, 0], pushK(f, 1530, 0.002, 0.006, 30), { fov: 46, roll: -0.02 });
// 14 1990: barrier in front
const S14a = (f: number) => dolly([10, 2.0, 40], [2, 8, 10], pushK(f, 1585, 0.003), { fov: 50 });
// 15 the fix: lead blocks on the high (-x) side, the soil drill, the tower pulled back
const S15a = (f: number) => dolly([-28, 2.6, 26], [-10, 3.0, 2], pushK(f, 1640, 0.0022), { fov: 48 });
const S15b = (f: number) => dolly([16, 5, 90], [2, 24, 0], pushK(f, 1740, 0.0018), { fov: 48, roll: 0.015 });
// 16 the diorama again, with the full tower
const S16a = (f: number) => dolly([DX + 1.2, 2.8, 20], [DX, 2.4, 0], pushK(f, 1810, 0.0018, 0.004, 30), { fov: 48 });
// 17 golden: tourists in front, the tower against the sunset
const S17a = (f: number) => dolly([-4, 1.2, 80], [2, 22, 0], pushK(f, 1990, 0.0007), { fov: 50 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 112, cut: true, s: S1b }],
  2: [{ f: 144, s: S2a }, { f: 208, dur: 36, s: S2b }],
  3: [{ f: 302, s: S3a }, { f: 366, cut: true, s: S3b }],
  4: [{ f: 405, s: S4a }, { f: 462, dur: 30, s: S4b }],
  5: [{ f: 534, s: S5a }],
  6: [{ f: 624, s: S6a }],
  7: [{ f: 746, s: S7a }, { f: 790, dur: 40, s: S7b }],
  8: [{ f: 866, s: S8a }],
  9: [{ f: 996, s: S9a }],
  10: [{ f: 1130, s: S10a }],
  11: [{ f: 1212, s: S11a }],
  12: [{ f: 1345, s: S12a }],
  13: [{ f: 1478, s: S13a }, { f: 1530, cut: true, s: S13b }],
  14: [{ f: 1585, s: S14a }],
  15: [{ f: 1640, s: S15a }, { f: 1740, cut: true, s: S15b }],
  16: [{ f: 1810, s: S16a }],
  17: [{ f: 1990, s: S17a }],
};

const KICKS: [number, number][] = [[LEANING, 0.6], [CRASH, 1.6], [CRASH + 0.24, 0.6], [GENOA, 0.3], [LUCCA, 0.3], [FLORENCE, 0.3],
  [SQUISH, 0.6], [HEAVY, 0.5], [MORE, 0.7], [NOTICED, 0.3], [BANANA, 0.4], [PILED, 0.3]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f)) + (id === 16 ? 6 * quakeAt(T(f)) : 0);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 112, cInf: 9, focus: () => [8, 1.4, 22] },
  { f: 144, cInf: 0 },
  { f: 302, cInf: 12, focus: () => [6.6, top3 + 0.9, 3.4] },
  { f: 366, cInf: 0 },
  { f: 405, cInf: 7, focus: () => [DX, 0, 3] },
  { f: 534, cInf: 0 },
  { f: 746, cInf: 8, focus: () => [12, 1.2, 18] },
  { f: 790, dur: 30, cInf: 0 },
  { f: 866, cInf: 13, focus: () => [BX, 1.15, BZ] },
  { f: 1130, cInf: 0 },
  { f: 1345, cInf: 8, focus: () => [14, 1.4, 12] },
  { f: 1530, cInf: 0 },
  { f: 1585, cInf: 8, focus: () => [4, 1.3, 20] },
  { f: 1640, cInf: 7, focus: () => [-12, 1.2, 4] },
  { f: 1740, cInf: 0 },
  { f: 1990, cInf: 2, focus: () => [2, 20, 0] },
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
