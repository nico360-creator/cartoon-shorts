// Timeline of "The Pig That Went on Trial" (Falaise, Normandy, 1386): shots timed to out/pig/voice/words.json
// (Kokoro am_fenrir, speed 1.0, 60.8 s) with the bridge short's camera grammar: smootherstep glides, every hold
// creeps in (a slow fov zoom, never a dolly), cuts on big reframes, 7-frame flip kicks on impacts.
// No lens blur anywhere (user rule: everything crisp), so the DOF table is all zeros.
export const FPS = 30;
export const TOTAL = 1866;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- geography ----------------
// The Falaise market square is at the origin with the gallows in its middle (platform top at GY), half-timbered
// houses round it, the castle on its rock to the north-west (-z). Open-fronted interior sets stand far to the west
// (the house with the cradle, the courtroom, the cell); the field (scarecrow, barley, the cat road) far to the east.
export const GY = 1.8;                       // gallows platform height
export const CASTLE: V3 = [-70, 0, -190];
export const CHURCH: V3 = [62, 0, -34];      // church front (+z face) with the fresco
export const ROOM = -300;                    // x of the house set (back wall z -2.5)
export const COURT = -340;                   // x of the courtroom set (judge's bench at z -1.6, the dock at x + 1.6)
export const CELL = -380;                    // x of the cell set (bars at z 0.6)
export const FIELD: V3 = [300, 0, 0];        // scarecrow
export const BARLEY: V3 = [330, 0, 0];       // the rats' barley
export const ROAD: V3 = [360, 0, 0];         // cats on the road
export const DOCK = COURT + 1.15;

// ---------------- story clock (seconds of voice) ----------------
export const PIG0 = 0.6, MURDER = 1.64, LOST = 2.26;
export const FALAISE = 2.86, Y1386 = 3.7, SOW = 4.86, ATTACKS = 6.0, CHILD = 7.44, DIES = 7.84;
export const TODAY = 8.34, BLAMED = 9.26, BUT = 9.8, ARRESTED = 11.4, JAIL = 12.7;
export const TRIAL = 13.26, JUDGE = 14.6, WITNESS = 14.84, VERDICT = 15.54, GUILTY = 16.64;
export const SENTENCE = 17.48, CRIME = 18.4, HEAD = 19.38, LEGS = 19.68, GALLOWS = 21.64;
export const BIGDAY = 22.32, DRESSED = 23.34, JACKET = 24.3, TROUSERS = 24.86, GLOVES = 25.3;
export const TOWN = 25.88, FARMERS = 27.22, PIGS = 29.26, WATCH = 29.66;
export const WHY = 30.12, SCARE = 31.1, ONECROW = 32.06, OTHERS = 32.66;
export const HANGING = 33.92, WARNING = 35.46, HUMAN = 36.68, ANIMAL = 37.12;
export const BELIEVED = 37.96, CHOOSE = 40.36, WRONG = 40.92;
export const LUCKY = 41.8, SOUS = 43.32, NEWGLOVES = 44.82, UNLUCKY = 45.52, WEARING = 46.92;
export const ALONE = 47.52, Y1522 = 48.94, RATS = 49.72, BARLEYW = 51.24, LAWYER = 51.94, COURTW = 53.22, CATS = 53.86, DANGER = 54.86;
export const SOW2 = 55.8, PAINTED = 57.0, CHURCHW = 58.08, YEARS = 59.92;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 86, light: "day", place: "hook" },         // the pig in the dock, the gavel: lost
  { id: 2, a: 86, b: 146, light: "day", place: "falaise" },    // Falaise from above, the castle, 1386
  { id: 3, a: 146, b: 250, light: "day", place: "house" },     // the sow walks in to the cradle / the mother
  { id: 4, a: 250, b: 396, light: "day", place: "arrest" },    // the farmer / guards lead the pig away / the cell
  { id: 5, a: 396, b: 520, light: "day", place: "trial" },     // judge, witnesses, verdict: guilty
  { id: 6, a: 520, b: 646, light: "day", place: "sentence" },  // bandages head + legs
  { id: 7, a: 646, b: 900, light: "day", place: "square" },    // gallows / dressed pig / crowd / farmers with pigs
  { id: 8, a: 900, b: 1030, light: "day", place: "scarecrow" },// one crow / all the others fly
  { id: 9, a: 1030, b: 1235, light: "day", place: "warning" }, // the crowd at the gallows / the judge and the devil pig
  { id: 10, a: 1235, b: 1420, light: "day", place: "hangman" },// 10 sous + gloves / the pig already wears some
  { id: 11, a: 1420, b: 1665, light: "day", place: "rats" },   // 1522 / rats in the barley / the lawyer / the cats
  { id: 12, a: 1665, b: TOTAL, light: "golden", place: "fresco" }, // the church wall
];
export const XFADE: Record<number, number> = { 3: 8, 5: 8, 8: 8, 9: 8, 11: 8, 12: 10 };
export const FLASH_AT = 86;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** where the sow stands in the house (shot 3): walks in from the open side toward the cradle */
export const sowHouseX = (t: number) => ROOM + 2.3 - 1.9 * smooth((t - SOW + 0.3) / 1.3);
/** the arrest walk (shot 4b): x of the pig */
export const arrestX = (t: number) => 2.4 - 1.25 * (t - BUT);
/** the dressed pig walking to the gallows (shot 7b) */
export const paradeX = (t: number) => 1.9 - 0.85 * Math.max(0, t - BIGDAY);
/** crows: 0 on the ground .. lift-off at OTHERS */
export const crowUp = (t: number) => Math.max(0, t - OTHERS + 0.05);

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
/** the creep-in is a slow zoom (narrowing fov), never a dolly */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, ...rest, fov: (rest.fov ?? 40) * k ** 0.6 });
const F = (s: number) => Math.round(s * FPS);

const C = COURT, [FX, , FZ] = FIELD, [BX, , BZ] = BARLEY, [RX, , RZ] = ROAD, [KX, , KZ] = CHURCH;
// 1 hook: the court, judge and pig in the dock
const S1a = (f: number) => dolly([C + 0.9, 1.95, 7.0], [C + 0.9, 1.7, -0.6], pushK(f, 0, 0.0025, 0.006, 30), { fov: 52, roll: 0.02 });
// 2 Falaise from above: roofs, the square, the castle on its rock
const S2a = (f: number) => dolly([34, 26, 78], [-34, 16, -120], pushK(f, 86, 0.002), { fov: 52, roll: -0.015 });
// 3 the house: the sow walks to the cradle / the mother by the cradle
const S3a = (f: number) => dolly([ROOM - 0.3, 1.3, 5.4], [ROOM - 0.3, 0.8, -1], pushK(f, 146, 0.0022, 0.005, 30), { fov: 50 });
const S3b = (f: number) => dolly([ROOM - 1.3, 1.3, 3.9], [ROOM - 1.4, 0.85, -1], pushK(f, F(CHILD), 0.0025), { fov: 48, roll: 0.015 });
// 4 the farmer / the arrest in the street / the cell
const S4a = (f: number) => dolly([2.6, 1.5, 31], [2.6, 1.15, 24], pushK(f, 250, 0.0025, 0.006, 30), { fov: 48 });
const S4b = (f: number) => dolly([arrestX(f / FPS) + 0.1, 1.5, 31.5], [arrestX(f / FPS) + 0.1, 1.05, 24], pushK(f, F(BUT), 0.002), { fov: 50, roll: -0.02 });
const S4c = (f: number) => dolly([CELL, 1.25, 4.4], [CELL, 0.75, -1], pushK(f, F(11.9), 0.003, 0.006, 30), { fov: 46 });
// 5 the trial: wide on the court
const S5a = (f: number) => dolly([C + 0.35, 2.0, 7.8], [C + 0.35, 1.65, -1], pushK(f, 396, 0.0022, 0.006, 30), { fov: 52 });
// 6 the sentence: the pig in the dock
const S6a = (f: number) => dolly([DOCK + 0.1, 1.15, 5.1], [DOCK + 0.1, 0.9, 0.6], pushK(f, 520, 0.0026, 0.006, 30), { fov: 46, roll: 0.02 });
// 7 the square: gallows low / dressed pig parade / crowd high / farmers with their pigs
const S7a = (f: number) => dolly([3.5, 1.4, 15], [0, 3.1, 0], pushK(f, 646, 0.003, 0.007, 30), { fov: 52, roll: -0.02 });
const S7b = (f: number) => dolly([0.4, 1.3, 11.6], [0.4, 0.95, 5.6], pushK(f, 688, 0.0022), { fov: 46 });
const S7c = (f: number) => dolly([11, 9.5, 27], [0, 1.8, 2], pushK(f, F(TOWN), 0.002), { fov: 52, roll: 0.015 });
const S7d = (f: number) => dolly([-3.9, 1.4, 19.5], [-3.9, 1.0, 12], pushK(f, F(FARMERS), 0.0025, 0.006, 30), { fov: 50 });
// 8 the scarecrow and the crows
const S8a = (f: number) => dolly([FX + 0.4, 1.5, FZ + 9.5], [FX + 0.3, 1.7, FZ], pushK(f, 900, 0.0022, 0.005, 30), { fov: 50 });
// 9 the crowd at the gallows / the judge and the pig
const S9a = (f: number) => dolly([0, 2.2, 14.5], [0, 2.8, 0], pushK(f, 1030, 0.002, 0.005, 30), { fov: 50 });
const S9b = (f: number) => dolly([C + 1.0, 1.6, 6.0], [C + 1.0, 1.3, -0.5], pushK(f, F(BELIEVED), 0.0025, 0.006, 30), { fov: 48, roll: -0.02 });
// 10 the hangman / the pig's gloves
const S10a = (f: number) => dolly([2.5, 1.6, 10.5], [2.5, 1.45, 4], pushK(f, 1235, 0.0025, 0.006, 30), { fov: 46 });
const S10b = (f: number) => dolly([0.2, GY + 0.95, 6.2], [0.2, GY + 0.7, 0.4], pushK(f, F(UNLUCKY), 0.003, 0.007, 30), { fov: 44, roll: 0.02 });
// 11 1522: the court / the rats in the barley / the lawyer / the cats on the road
const S11a = (f: number) => dolly([C + 0.1, 2.0, 7.4], [C + 0.1, 1.65, -1], pushK(f, 1420, 0.0022), { fov: 52 });
const S11b = (f: number) => dolly([BX, 0.5, BZ + 3.2], [BX, 0.42, BZ], pushK(f, F(RATS), 0.0025, 0.005, 30), { fov: 48 });
const S11c = (f: number) => dolly([C + 0.45, 1.55, 5.8], [C + 0.45, 1.2, -0.3], pushK(f, F(LAWYER), 0.0025, 0.005, 30), { fov: 48, roll: 0.02 });
const S11d = (f: number) => dolly([RX, 0.6, RZ + 4.2], [RX, 0.38, RZ], pushK(f, F(CATS), 0.003, 0.006, 30), { fov: 48 });
// 12 the fresco on the church front at sunset
const S12a = (f: number) => dolly([KX + 3, 2.4, KZ + 21], [KX, 4.6, KZ], pushK(f, 1665, 0.0022, 0.005, 30), { fov: 50 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 86, s: S2a }],
  3: [{ f: 146, s: S3a }, { f: F(CHILD) - 2, cut: true, s: S3b }],
  4: [{ f: 250, s: S4a }, { f: F(BUT) - 2, cut: true, s: S4b }, { f: F(11.9), cut: true, s: S4c }],
  5: [{ f: 396, s: S5a }],
  6: [{ f: 520, s: S6a }],
  7: [{ f: 646, s: S7a }, { f: 688, cut: true, s: S7b }, { f: F(TOWN) - 2, cut: true, s: S7c }, { f: F(FARMERS) - 2, cut: true, s: S7d }],
  8: [{ f: 900, s: S8a }],
  9: [{ f: 1030, s: S9a }, { f: F(BELIEVED) - 2, cut: true, s: S9b }],
  10: [{ f: 1235, s: S10a }, { f: F(UNLUCKY) - 2, cut: true, s: S10b }],
  11: [{ f: 1420, s: S11a }, { f: F(RATS) - 2, cut: true, s: S11b }, { f: F(LAWYER) - 2, cut: true, s: S11c }, { f: F(CATS) - 2, cut: true, s: S11d }],
  12: [{ f: 1665, s: S12a }],
};

const KICKS: [number, number][] = [[LOST, 0.6], [GUILTY, 0.6], [HEAD, 0.3], [LEGS, 0.3], [GALLOWS, 0.5], [OTHERS, 0.4],
  [WARNING, 0.4], [CHOOSE, 0.4], [SOUS, 0.3], [WEARING, 0.4], [CATS, 0.4], [YEARS, 0.4]];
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

// ---------------- lens: OFF (user rule: no blur anywhere) ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [{ f: 0, cInf: 0 }];
export const dofAt = (_f: number) => ({ cInf: 0, focus: undefined as undefined | ((f: number) => V3) });
export const focusAt = (id: number, f: number): V3 => camAt(id, f).look;
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
