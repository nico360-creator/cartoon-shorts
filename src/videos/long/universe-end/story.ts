// Timeline of "The Laughter Epidemic" (Tanganyika, 1962): shots timed to out/laugh/voice/words.json
// (Kokoro am_fenrir, speed 1.0, hook sentence at 0.93, 65.7 s) with the bridge short's camera grammar: smootherstep
// glides, every hold creeps in (a slow fov zoom, never a dolly), cuts on big reframes, 7-frame flip kicks on impacts.
// No lens blur anywhere (user rule: everything crisp). User rule 2026-12-02: many characters in every shot.
export const FPS = 30;
export const TOTAL = 12401; // 413.4 s of voice (chapters joined with 0.6 s gaps)
/** start frame of each chapter (ch1..ch9), from the joined voice track in out/long/universe-end/voice/full */
export const CHAPTER_STARTS = [0, 1440, 2837, 4231, 5475, 6826, 8186, 9746, 11080, 12401];
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- geography ----------------
// The Kashasha mission school stands at the origin: a long whitewashed block (front wall z -6, verandah to z -4.4),
// a red-earth yard with the flagpole, a compound wall with the gate at z 14. Lake Victoria lies behind it (z < -40).
// Open-fronted sets stand far off: the classroom (x -300), the clinic (x -400); the road to the village (x 150),
// the village of Nshamba (x 300) and a cluster of villages + small schools for the aerial (REGION).
export const FLAG: V3 = [6.5, 0, 1.5];
export const GATE_Z = 14;
export const CLASS = -300;                  // classroom: desks in 4 rows (z 1.5 .. -3), 3 columns (x -1.5, 0, 1.5)
export const CLINIC = -400;                 // clinic: table + microscope left, beds right, back wall z -3
export const ROAD = 150;                    // the road home runs along x at z 0
export const VILLAGE: V3 = [300, 0, 0];     // Nshamba: huts round a plaza
export const REGION: V3 = [0, 0, 520];      // aerial: five villages + two schools
export const ROWS = [1.5, 0, -1.5, -3];
export const COLS = [-1.5, 0, 1.5];

// ---------------- story clock (seconds of voice) ----------------
export const GIGGLES = 2.02, FOURTEEN = 3.0, TANGA = 4.38, INDEP = 7.12, STRICT = 7.9, KASHASHA = 9.08, PERFECT = 10.72;
export const JAN = 11.66, THREEG = 12.52, LAUGHING = 13.1, CANTSTOP = 14.06;
export const NEXT = 14.92, TEN = 15.5, THIRTY = 16.2, NINETYFIVE = 16.76, OF159 = 17.54;
export const TEACHERS = 18.66, NOTONE = 19.14, NOTFUN = 20.48, HOURS = 21.82, DAYS = 22.58, CRYING = 23.18, FAINTING = 23.72, SCREAMING = 24.22;
export const MARCH = 25.08, GIVESUP = 25.8, HOME = 26.84;
export const LUCKILY = 27.6, STOPS = 28.32, UNLUCKILY = 29.42, TAKE = 30.2;
export const NSHAMBA = 32.04, N217 = 32.68, START = 33.78, MOTHERS = 34.94, BROTHERS = 35.12, NEIGHBOURS = 35.5;
export const MONTHS = 36.18, REACHES = 36.6, CLOSE14 = 37.74, THOUSAND = 38.94;
export const DOCTORS = 40.24, BLOOD = 40.9, FOOD = 41.24, WATER = 41.62, NOTHING = 42.04, GERM = 42.52, POISON = 43.1;
export const WHAT = 43.78, STRESS = 44.72, RULES = 45.26, COUNTRY = 45.98, EXPECT = 46.94;
export const GROUP = 48.54, PRESSURE = 49.22, TENSION = 50.48, SYMPTOMS = 51.22, SPREAD = 51.92, SEEN = 52.74;
export const YAWN = 53.84, YAWNS = 54.3, YOU = 55.42, IMAGINE = 56.22, WONTSTOP = 57.06, FORDAYS = 57.64;
export const SCIENTISTS = 58.48, PSYCHO = 59.22, TODAY = 60.76, HELPED = 61.94, CLOSING = 62.7, CURE = 64.06, LAUGH = 65.08;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: string };
// One shot per chapter of the universe-end script (see out/long/universe-end/SCRIPT.md).
// Chapter 1 (intro) is built; chapters 2-9 are placeholders until their scenes are written.
export const SHOTS: ShotDef[] = [
  { id: 1, a: CHAPTER_STARTS[0], b: CHAPTER_STARTS[1], light: "day", place: "intro" },      // the big question: how does the universe end
  { id: 2, a: CHAPTER_STARTS[1], b: CHAPTER_STARTS[2], light: "day", place: "heat" },       // heat death
  { id: 3, a: CHAPTER_STARTS[2], b: CHAPTER_STARTS[3], light: "day", place: "crunch" },     // Big Crunch
  { id: 4, a: CHAPTER_STARTS[3], b: CHAPTER_STARTS[4], light: "day", place: "rip" },        // Big Rip
  { id: 5, a: CHAPTER_STARTS[4], b: CHAPTER_STARTS[5], light: "day", place: "vacuum" },     // vacuum decay
  { id: 6, a: CHAPTER_STARTS[5], b: CHAPTER_STARTS[6], light: "day", place: "bounce" },     // Big Bounce
  { id: 7, a: CHAPTER_STARTS[6], b: CHAPTER_STARTS[7], light: "day", place: "blackhole" },  // black hole takeover
  { id: 8, a: CHAPTER_STARTS[7], b: CHAPTER_STARTS[8], light: "day", place: "proton" },     // proton decay
  { id: 9, a: CHAPTER_STARTS[8], b: CHAPTER_STARTS[9], light: "golden", place: "outro" },   // which ending wins
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = -1000; // no flash (the hook flash belonged to the Laughter Epidemic story)

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** the girls walking home along the road (shot 7b): x of the group's leader */
export const walkX = (t: number) => ROAD - 3.2 + 1.1 * Math.max(0, t - UNLUCKILY + 0.2);
/** the girls walking out of the gate (shot 6): z of the group */
export const leaveZ = (t: number) => GATE_Z - 2.5 + 1.0 * Math.max(0, t - MARCH + 0.3);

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

const K = CLASS, Q = CLINIC, [VX, , VZ] = VILLAGE, [RX, , RZ] = REGION, [GX, , GZ] = FLAG;
// 1 hook: the whole class laughing, from above the teacher's head
const S1a = (f: number) => dolly([K - 0.9, 2.3, 7.4], [K - 0.6, 1.0, -0.8], pushK(f, 0, 0.0022, 0.006, 30), { fov: 52, roll: 0.02 });
// 2 the flag goes up over the crowd, the lake behind / the strict school line-up in the yard
const S2a = (f: number) => dolly([GX - 1.2, 1.6, GZ + 11], [GX - 1.2, 3.4, GZ - 2], pushK(f, 131, 0.002, 0.005, 30), { fov: 54, roll: -0.015 });
const S2b = (f: number) => dolly([0.2, 2.4, 9.5], [0.2, 1.6, -4], pushK(f, F(STRICT), 0.0022, 0.005, 30), { fov: 52 });
// 3 three girls in the middle rows / the whole class from higher up
const S3a = (f: number) => dolly([K + 0.1, 2.5, 7.6], [K + 0.1, 0.8, -0.4], pushK(f, 350, 0.0025, 0.006, 30), { fov: 46 });
const S3b = (f: number) => dolly([K - 0.3, 4.4, 10.5], [K, 0.6, -1.2], pushK(f, F(NEXT), 0.0022, 0.005, 30), { fov: 52, roll: -0.02 });
// 4 the teachers in front of the class
const S4a = (f: number) => dolly([K + 0.2, 1.6, 9.0], [K + 0.2, 1.15, 0], pushK(f, 556, 0.003, 0.007, 30), { fov: 48, roll: 0.02 });
// 5 the verandah: crying, fainting, screaming
const S5a = (f: number) => dolly([0.3, 1.9, 4.6], [0.3, 1.25, -5.0], pushK(f, 606, 0.0025, 0.006, 30), { fov: 52 });
// 6 the gate from outside: girls carry their cases out
const S6a = (f: number) => dolly([0.3, 1.7, GATE_Z + 9.5], [0.3, 1.6, GATE_Z - 4], pushK(f, 747, 0.0022, 0.005, 30), { fov: 52, roll: -0.015 });
// 7 the quiet classroom / the road home (side-on, tracking)
const S7a = (f: number) => dolly([K, 2.2, 8.4], [K, 1.0, -1], pushK(f, 825, 0.0025, 0.005, 30), { fov: 50 });
const S7b = (f: number) => { const x = walkX(T(f)) - 1.6; return dolly([x, 1.4, 7.0], [x, 1.05, 0], pushK(f, F(UNLUCKILY), 0.002), { fov: 50, roll: 0.015 }); };
// 8 the village plaza
const S8a = (f: number) => dolly([VX + 0.3, 2.6, VZ + 13.5], [VX, 1.2, VZ - 1], pushK(f, 940, 0.0022, 0.005, 30), { fov: 54 });
// 9 aerial over the villages and schools
const S9a = (f: number) => dolly([RX, 78, RZ + 62], [RX, 0, RZ - 4], pushK(f, 1078, 0.0018, 0.004, 30), { fov: 56, roll: -0.015 });
// 10 the clinic
const S10a = (f: number) => dolly([Q - 0.2, 1.8, 6.8], [Q - 0.2, 1.15, -1.2], pushK(f, 1204, 0.0025, 0.006, 30), { fov: 50 });
// 11 the stressed pupil (close, in class) / the group in the yard
const S11a = (f: number) => dolly([K - 0.25, 1.9, 4.4], [K - 0.25, 1.05, -0.3], pushK(f, 1308, 0.0022, 0.005, 30), { fov: 50, roll: 0.02 });
const S11b = (f: number) => dolly([0, 1.6, 7.6], [0, 1.1, 0.5], pushK(f, F(48.2), 0.0022, 0.005, 30), { fov: 52 });
// 12 the yawns on the bench by a hut
const S12a = (f: number) => dolly([VX - 0.1, 1.45, VZ + 9.2], [VX - 0.1, 0.95, VZ + 2.5], pushK(f, 1600, 0.0025, 0.006, 30), { fov: 50, roll: -0.02 });
// 13 the clinic again, with the name
const S13a = (f: number) => dolly([Q + 0.3, 1.9, 7.2], [Q + 0.3, 1.5, -1.2], pushK(f, 1748, 0.0025, 0.006, 30), { fov: 50, roll: 0.015 });
// 14 golden: outside the closed gate, everyone laughing
const S14a = (f: number) => dolly([0.2, 2.0, GATE_Z + 12.5], [0.2, 2.0, GATE_Z - 2], pushK(f, 1840, 0.0022, 0.005, 30), { fov: 54 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 131, s: S2a }, { f: F(STRICT) - 2, cut: true, s: S2b }],
  3: [{ f: 350, s: S3a }, { f: F(NEXT) - 2, cut: true, s: S3b }],
  4: [{ f: 556, s: S4a }],
  5: [{ f: 606, s: S5a }],
  6: [{ f: 747, s: S6a }],
  7: [{ f: 825, s: S7a }, { f: F(UNLUCKILY) - 2, cut: true, s: S7b }],
  8: [{ f: 940, s: S8a }],
  9: [{ f: 1078, s: S9a }],
  10: [{ f: 1204, s: S10a }],
  11: [{ f: 1308, s: S11a }, { f: F(48.2), cut: true, s: S11b }],
  12: [{ f: 1600, s: S12a }],
  13: [{ f: 1748, s: S13a }],
  14: [{ f: 1840, s: S14a }],
};
// placeholder cameras for chapters 2-9 (their scenes are not written yet): the chapter-1 classroom camera
const SPLACE = (_f: number) => dolly([CLASS, 2.3, 7.4], [CLASS, 1.0, -0.8], 1, { fov: 52, roll: 0.02 });
for (let i = 2; i <= 9; i++) CAMS[i] = [{ f: CHAPTER_STARTS[i - 1], s: SPLACE }];

const KICKS: [number, number][] = [[FOURTEEN, 0.6], [CANTSTOP, 0.4], [NINETYFIVE, 0.5], [NOTONE, 0.3], [SCREAMING, 0.5], [HOME, 0.4],
  [N217, 0.4], [CLOSE14, 0.5], [NOTHING, 0.5], [STRESS, 0.5], [SPREAD, 0.3], [FORDAYS, 0.4], [PSYCHO, 0.4], [CLOSING, 0.4]];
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
export const dofAt = (_f: number) => ({ cInf: 0, focus: undefined as undefined | ((f: number) => V3) });
export const focusAt = (id: number, f: number): V3 => camAt(id, f).look;
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
void GZ; void RZ; void VZ;
