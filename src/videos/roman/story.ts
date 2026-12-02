// Timeline of "The Concrete That Heals Itself" (Roman harbours, self-healing lime clasts): shots timed to
// out/roman/voice/words.json (Kokoro am_fenrir, speed 1.12, 69.0 s) with the bridge short's camera grammar:
// smootherstep glides 18-40 f, every hold creeps in, cuts on big reframes, 7-frame flip kicks on impacts.
export const FPS = 30;
export const TOTAL = 2090;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- geography ----------------
// Sea level y 0 everywhere. Land (top y LAND_Y) north of the quay line z QUAY. The Roman mole (breakwater) runs
// south from the quay along z, x -5..5, top y MOLE_Y, ending in the caisson (wooden box) at CAIS. The lighthouse
// stands near the mole end. Further inland: the town, the temple, the mixing trough, and a "studio" strip far west
// with the cut-away blocks (DIO roman, DIO2 modern), the lab bench and a kitchen counter. The modern pier is east.
export const LAND_Y = 1.5, QUAY = -70, MOLE_Y = 3;
export const MOLE_X = 5, MOLE_Z1 = 30;
export const CAIS: V3 = [0, 0, 36];          // caisson centre (9 x 9 m)
export const CAIS_R = 4.5;
export const LIGHTHOUSE: V3 = [0, MOLE_Y, 6];
export const TEMPLE: V3 = [-40, LAND_Y, -100];
export const MIX: V3 = [-18, LAND_Y, -80];
export const PLINY: V3 = [-9, LAND_Y, -76];
export const MX = 220;                         // modern pier centre x (x MX-5..MX+5, same z range as the mole)
export const DIO: V3 = [-200, LAND_Y, -99];   // front face centre-bottom of the roman cut-away block (face at z -99)
export const DIO2: V3 = [-185, LAND_Y, -99];  // the modern block with steel bars
export const PLINTH = 1.0, BLK_W = 6, BLK_H = 4;
export const LAB: V3 = [-300, LAND_Y, -100];  // lab bench centre (top y LAND_Y + BENCH_H)
export const BENCH_H = 0.95;
export const KITCH: V3 = [-340, LAND_Y, -100];
export const VESUVIUS: V3 = [-400, 0, -720];

// ---------------- story clock (seconds of voice) ----------------
export const POURED = 1.34, SEA = 2.9, STILL = 3.38, OURS = 4.46, CRUMBLE = 4.88, FIFTY = 5.4;
export const BUILT = 6.24, HARBORS = 6.7, BOXES = 7.8, SUNK = 8.24, FILLED = 9.1, LIME = 9.58, RUBBLE = 10.08, ASH = 10.48;
export const ATTACKED = 12.02, STORMS = 12.84, SALT = 13.34, TWOK = 13.82, POUNDING = 14.7;
export const EMPIRE = 15.58, FELL = 15.98, DIDNT = 16.92;
export const PLINY_T = 18.22, BRAGGED = 18.88, STRONGER = 19.62, DAY = 20.72, TURNS = 21.52, KIDDING = 22.12;
export const SCIENTISTS = 23.22, LUMPS = 23.94, LIME2 = 25.26, EXPERTS = 26.06, SLOPPY = 26.76;
export const Y2023 = 27.86, MIT = 29.2, PROVED = 29.6, SECRET = 30.54;
export const QUICK = 32.06, HOT = 33.16, WATER = 33.56, LEAVES = 34.02, BEHIND = 34.92;
export const TRICK = 36.08, CRACK = 36.7, SNEAKS = 37.6, DISSOLVES = 38.3, LUMP_T = 39.54;
export const TURNSBACK = 40.54, STONE = 41.3, SEALS = 41.78, SHUT = 42.44;
export const SAME = 43.32, CRUST = 43.82, KETTLE = 45.2, EXCEPT = 45.74, BANDAGE = 46.86;
export const TEAM = 47.52, CRACKED = 48.62, RAN = 49.24, WEEKS = 50.54, HEALED = 51.52, MODERN = 52.28, LEAKING = 52.88;
export const LUCKILY = 53.68, STRONGER2 = 54.98, DAYONE = 55.7, UNLUCKY = 56.18, STEEL = 57.34, RUST = 58.8, SWELL = 59.36, CRACKIT = 59.82, WITHIN = 60.44;
export const ENGINEERS = 61.46, COPY = 62.24, RECIPE = 63.06, FIXES = 64.74;
export const LUMPSEND = 66.02, MISTAKE = 67.16, SECRETEND = 67.92;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 96, light: "day", place: "pour" },          // Romans pour concrete into a wooden box in the sea
  { id: 2, a: 96, b: 132, light: "day", place: "today" },       // the same mole today, still there
  { id: 3, a: 132, b: 186, light: "day", place: "modern" },     // a modern pier crumbling at fifty
  { id: 4, a: 186, b: 336, light: "day", place: "build" },      // whole harbours: boxes sunk and filled
  { id: 5, a: 336, b: 466, light: "day", place: "storm" },      // storms, salt, 2,000 years of waves
  { id: 6, a: 466, b: 525, light: "day", place: "empire" },     // the empire fell, the harbours didn't
  { id: 7, a: 525, b: 640, light: "day", place: "pliny" },      // Pliny brags
  { id: 8, a: 640, b: 690, light: "day", place: "kidding" },    // he wasn't kidding
  { id: 9, a: 690, b: 826, light: "day", place: "lumps" },      // white lumps; sloppy mixing?
  { id: 10, a: 826, b: 935, light: "day", place: "mit" },       // 2023: the secret
  { id: 11, a: 935, b: 1068, light: "day", place: "hot" },      // quicklime + water = hot, lumps left behind
  { id: 12, a: 1068, b: 1290, light: "day", place: "crack" },   // crack, water, lump dissolves, sealed shut
  { id: 13, a: 1290, b: 1370, light: "day", place: "kettle" },  // the kettle crust
  { id: 14, a: 1370, b: 1422, light: "day", place: "bandage" }, // the crust is a bandage
  { id: 15, a: 1422, b: 1600, light: "day", place: "test" },    // both kinds cracked, water through, two weeks
  { id: 16, a: 1600, b: 1680, light: "day", place: "dayone" },  // ours is stronger on day one
  { id: 17, a: 1680, b: 1836, light: "day", place: "rebar" },   // steel bars rust, swell, crack it
  { id: 18, a: 1836, b: 1975, light: "day", place: "copy" },    // engineers copy the recipe
  { id: 19, a: 1975, b: TOTAL, light: "golden", place: "end" }, // the harbour at sunset
];
export const XFADE: Record<number, number> = { 5: 8, 6: 8, 7: 8, 9: 8, 11: 8, 12: 8, 13: 8, 15: 8, 16: 8, 17: 8, 18: 8, 19: 10 };
export const FLASH_AT = 186;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state ----------------
/** ancient (Roman times) or today: lighthouse whole / ruined, caisson open box / weathered block, ships */
export const isToday = (id: number) => [2, 8, 19].includes(id);
/** caisson: height of the box bottom (sinking in shot 4) and the concrete fill level inside (0..1) */
export const caisAt = (id: number, t: number) => {
  if (id === 1) return { y: -3.2, fill: 0.76 + 0.2 * smooth((t - 0.6) / 2.6), open: true };
  if (id === 4) return { y: -3.2 + 7.5 * (1 - smooth((t - (SUNK - 0.35)) / 1.0)), fill: t < FILLED ? 0.3 : 0.72 + 0.24 * smooth((t - FILLED) / 1.8), open: true };
  return { y: -3.2, fill: 1, open: !isToday(id) && id !== 5 && id !== 6 };
};
/** modern pier break-up in shot 3: 0 whole .. 1 chunks in the sea */
export const crumbleAt = (id: number, t: number) => (id === 3 ? clamp01((t - CRUMBLE + 0.1) / 0.9) : 0);
/** the temple collapse in shot 6 */
export const templeAt = (t: number) => clamp01((t - FELL + 0.12) / 0.55);
/** the roman cut-away face (shots 12, 14, 18): crack opening, water down the crack, lump dissolving, white seal, bandage */
export type FaceState = { open: number; water: number; dissolve: number; seal: number; band: number };
export const faceAt = (id: number, t: number): FaceState => {
  if (id === 12) return {
    open: smooth((t - CRACK + 0.1) / 0.35), water: smooth((t - SNEAKS + 0.1) / 1.9), dissolve: smooth((t - DISSOLVES) / 1.4),
    seal: smooth((t - TURNSBACK + 0.1) / 1.95), band: 0,
  };
  if (id === 14) return { open: 1, water: 0, dissolve: 1, seal: 1, band: smooth((t - BANDAGE + 0.15) / 0.18) };
  return { open: 1, water: 0, dissolve: 1, seal: 1, band: 0 };
};
/** the modern block (shot 17): rust on the bars, swelling, the crack, the falling chunk */
export const rebarAt = (t: number) => ({
  rust: smooth((t - RUST + 0.1) / 0.6), swell: smooth((t - SWELL + 0.05) / 0.5), crack: smooth((t - CRACKIT + 0.05) / 0.3),
  fall: clamp01((t - WITHIN + 0.05) / 0.5),
});
/** the lab test (shot 15): both cracked, water on, the roman one seals at HEALED */
export const testAt = (t: number) => ({ water: t >= RAN - 0.1, roman: smooth((t - HEALED + 0.4) / 0.4) });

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

const [DX, DY, DZ] = DIO, [D2X] = DIO2, [LX, LY, LZ] = LAB, [KX, KY, KZ] = KITCH, [MXX, MXY, MXZ] = MIX;
const FY = DY + PLINTH + BLK_H / 2; // middle of the cut faces
const BT = LY + BENCH_H;            // bench top
// 1 hook: from the sea, the mole end and the wooden box being filled
const S1a = (f: number) => dolly([11, 7.5, 52], [-0.5, 2.6, 31], pushK(f, 0, 0.0022, 0.005, 40), { fov: 46, roll: 0.02 });
// 2 today: same place, a little higher
const S2a = (f: number) => dolly([22, 7, 62], [0, 3, 28], pushK(f, 96, 0.004), { fov: 46, roll: -0.02 });
// 3 the modern pier end
const S3a = (f: number) => dolly([MX + 15, 5, 44], [MX, 1.8, 24], pushK(f, 132, 0.004, 0.008, 25), { fov: 46, roll: 0.025 });
// 4 the harbour under construction: wide, then the box going down at the mole end
const S4a = (f: number) => dolly([70, 30, 110], [0, 2, -12], pushK(f, 186, 0.0018), { fov: 50 });
const S4b = (f: number) => dolly([7, 10, 62], [0, 4.0, 31], pushK(f, 236, 0.002, 0.004, 30), { fov: 48, roll: 0.02 });
// 5 storm: low from the sea against the mole side
const S5a = (f: number) => dolly([30, 2.6, 8], [4, 3.6, -14], pushK(f, 336, 0.0022, 0.005, 30), { fov: 50, roll: -0.03 });
// 6 the temple falls behind the mole root
const S6a = (f: number) => dolly([30, 8, -30], [-38, 7, -98], pushK(f, 466, 0.0025, 0.006, 30), { fov: 50, roll: 0.02 });
// 7 Pliny on the quay
const S7a = (f: number) => dolly([-5.6, 3.2, -68.5], [-8.6, 3.0, -76], pushK(f, 525, 0.0025, 0.006, 30), { fov: 46 });
// 8 the waterline of the mole today, sparkling
const S8a = (f: number) => dolly([17, 2.4, 14], [5, 1.6, 0], pushK(f, 640, 0.004, 0.008, 25), { fov: 46, roll: 0.02 });
// 9 / 10 the lab bench: the core with white lumps, the scientists
const S9a = (f: number) => dolly([LX + 1.3, BT + 1.0, LZ + 5.2], [LX + 0.1, BT + 0.55, LZ - 0.2], pushK(f, 690, 0.0022, 0.005, 30), { fov: 44 });
const S9b = (f: number) => dolly([LX + 0.5, BT + 0.4, LZ + 2.0], [LX + 0.05, BT + 0.2, LZ], pushK(f, 740, 0.002), { fov: 44, roll: 0.02 });
const S9c = (f: number) => dolly([LX - 1.0, BT + 1.1, LZ + 5.6], [LX + 0.1, BT + 0.7, LZ - 0.3], pushK(f, 776, 0.0025, 0.005, 30), { fov: 46 });
const S10a = (f: number) => dolly([LX + 1.6, BT + 1.2, LZ + 6.0], [LX + 0.1, BT + 0.8, LZ - 0.3], pushK(f, 826, 0.0025, 0.006, 30), { fov: 46, roll: -0.02 });
// 11 the mixing trough
const S11a = (f: number) => dolly([MXX + 6.5, MXY + 3.6, MXZ + 13.5], [MXX, MXY + 1.1, MXZ], pushK(f, 935, 0.0024, 0.005, 30), { fov: 46 });
const S11b = (f: number) => dolly([MXX + 1.2, MXY + 2.6, MXZ + 3.2], [MXX, MXY + 0.6, MXZ], pushK(f, 1030, 0.003), { fov: 44, roll: 0.02 });
// 12 / 14 the roman cut-away block
const S12a = (f: number) => dolly([DX + 2, FY + 1.2, DZ + 19], [DX, FY - 0.2, DZ], pushK(f, 1068, 0.0018), { fov: 46 });
const S12b = (f: number) => dolly([DX + 0.8, FY + 0.7, DZ + 14], [DX + 0.2, FY + 0.1, DZ], pushK(f, 1110, 0.0016, 0.004, 30), { fov: 46, roll: 0.015 });
const S14a = (f: number) => dolly([DX - 0.8, FY + 0.5, DZ + 11], [DX + 0.2, FY - 0.1, DZ], pushK(f, 1370, 0.003, 0.008, 25), { fov: 46, roll: -0.02 });
// 13 the kitchen counter
const S13a = (f: number) => dolly([KX + 0.45, KY + BENCH_H + 0.55, KZ + 1.6], [KX, KY + BENCH_H + 0.36, KZ - 0.2], pushK(f, 1290, 0.0028, 0.006, 30), { fov: 44 });
// 15 the lab test
const S15a = (f: number) => dolly([LX - 5 + 0.9, BT + 1.1, LZ + 5.2], [LX - 5, BT + 0.55, LZ], pushK(f, 1422, 0.0018, 0.004, 30), { fov: 46 });
// 16 the fresh modern pier, a builder proud on top
const S16a = (f: number) => dolly([MX + 9, 5.2, 36], [MX, 4.2, 26], pushK(f, 1600, 0.003, 0.006, 30), { fov: 46, roll: 0.02 });
// 17 the modern cut-away block
const S17a = (f: number) => dolly([D2X + 1.5, FY + 0.8, DZ + 15], [D2X, FY - 0.1, DZ], pushK(f, 1680, 0.0022, 0.005, 30), { fov: 46 });
// 18 engineers + a Roman in front of the roman block
const S18a = (f: number) => dolly([DX + 2.5, DY + 2.4, DZ + 15], [DX, DY + 2.0, DZ + 4], pushK(f, 1836, 0.0022, 0.005, 30), { fov: 46, roll: -0.015 });
// 19 golden: the harbour today at sunset
const S19a = (f: number) => dolly([22, 6, 66], [0, 4.5, 26], pushK(f, 1975, 0.0018, 0.004, 30), { fov: 48 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 96, s: S2a }],
  3: [{ f: 132, s: S3a }],
  4: [{ f: 186, s: S4a }, { f: 224, dur: 34, s: S4b }],
  5: [{ f: 336, s: S5a }],
  6: [{ f: 466, s: S6a }],
  7: [{ f: 525, s: S7a }],
  8: [{ f: 640, s: S8a }],
  9: [{ f: 690, s: S9a }, { f: 716, dur: 26, s: S9b }, { f: 776, cut: true, s: S9c }],
  10: [{ f: 826, s: S10a }],
  11: [{ f: 935, s: S11a }, { f: 1020, dur: 30, s: S11b }],
  12: [{ f: 1068, s: S12a }, { f: 1096, dur: 34, s: S12b }],
  13: [{ f: 1290, s: S13a }],
  14: [{ f: 1370, s: S14a }],
  15: [{ f: 1422, s: S15a }],
  16: [{ f: 1600, s: S16a }],
  17: [{ f: 1680, s: S17a }],
  18: [{ f: 1836, s: S18a }],
  19: [{ f: 1975, s: S19a }],
};

const KICKS: [number, number][] = [[STORMS, 0.5], [SALT, 0.3], [FELL + 0.4, 0.8], [CRACK, 0.5], [SHUT, 0.4], [BANDAGE, 0.5], [HOT, 0.4],
  [SUNK + 0.6, 0.5], [CRACKIT, 0.6], [WITHIN + 0.4, 0.6], [CRUMBLE + 0.6, 0.6], [STRONGER, 0.3]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 4, focus: () => [0, 2.5, 34] },
  { f: 96, cInf: 0 },
  { f: 525, cInf: 10, focus: () => [PLINY[0], PLINY[1] + 1.7, PLINY[2]] },
  { f: 640, cInf: 0 },
  { f: 690, cInf: 12, focus: () => [LX, BT + 0.3, LZ + 0.2] },
  { f: 935, cInf: 8, focus: () => [MXX, MXY + 1.0, MXZ] },
  { f: 1068, cInf: 6, focus: () => [DX, FY, DZ] },
  { f: 1290, cInf: 12, focus: () => [KX, KY + BENCH_H + 0.3, KZ - 0.2] },
  { f: 1370, cInf: 6, focus: () => [DX, FY, DZ] },
  { f: 1422, cInf: 10, focus: () => [LX - 5, BT + 0.35, LZ] },
  { f: 1600, cInf: 6, focus: () => [MX, 4.2, 26] },
  { f: 1680, cInf: 6, focus: () => [D2X, FY, DZ] },
  { f: 1836, cInf: 7, focus: () => [DX, DY + 1.8, DZ + 4] },
  { f: 1975, cInf: 0 },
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
void KY; void KZ; void D2X;
