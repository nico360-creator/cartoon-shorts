// Timeline of "The Franklin Expedition" (1845): shots timed to out/franklin/voice/words.json (Kokoro am_fenrir,
// speed 1.0, hook sentence at 0.93, 67.3 s) with the bridge short's camera grammar: smootherstep glides, every hold
// creeps in (a slow fov zoom, never a dolly), cuts on big reframes, 7-frame flip kicks on impacts.
// No lens blur anywhere (user rule: everything crisp). User rule 2026-12-02: many characters in every shot.
export const FPS = 30;
export const TOTAL = 2060;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- geography ----------------
// The ice: Erebus at the origin (bow toward -z), Terror beside her, the pack ice all round (radius ~250 m).
// The London quay far north-west (ships moored along x, bow toward -x), Beechey Island's graves north-east,
// open-fronted sets far off (below deck, the cannery, the wreck's cabin) and the sea floor deep under the far west.
export const DECK = 2.6;                         // deck height above the water / ice
export const EREBUS: V3 = [0, 0, 0];
export const TERROR: V3 = [34, 0, -22];
export const DOCK: V3 = [-500, 0, 500];          // quay edge at z = DOCK z + 5, ship hull centre at DOCK z
export const QY = 1.6;                           // quay top
export const DOCK_T: V3 = [-534, 0, 490];        // Terror at the quay (behind Erebus)
export const HOLD: V3 = [500, 0, -500];          // below deck: x +-3.2, z -5.5 .. +2.5, floor y 0
export const BEECHEY: V3 = [500, 0, 500];        // three graves along z = -2, the tent at x + 4
export const CANNERY: V3 = [-500, 0, -500];      // the London cannery bench
export const WRECKROOM: V3 = [0, 0, -700];       // inside Terror today
export const UNDER: V3 = [-800, -30, 0];         // the sea floor with the wreck
export const MARCH_Z = 40;                       // the march goes along +x at this z
export const BOAT: V3 = [60, 0, 70];             // the lifeboat on its sledge (close-up shot)
export const INUIT: V3 = [-70, 0, 60];           // the hunters by the ice hole

// ---------------- story clock (seconds of voice) ----------------
export const FOOD = 2.36, YEARS = 3.64, DIED = 5.98;
export const Y1845 = 7.48, EREBUS_T = 9.82, TERROR_T = 10.46, ROUTE = 11.18, CANADA = 12.18;
export const STEAM = 13.5, HEATED = 14.3, BOOKS = 15.28, TINS = 16.24;
export const ICE = 18.02, WINTER1 = 19.16, SECOND = 20.1, FREEZE = 20.82, SOLID = 21.14, NEVER = 21.78;
export const JUNE = 23.08, FRANKLIN = 24.96, DIES = 25.36;
export const SPRING = 26.98, N105 = 27.44, WALK = 29.06, DRAG = 29.76, NOTONE = 31.76, HOME = 32.58;
export const LUCKILY = 33.16, SUPPLIES = 34.36, UNLUCKILY = 35.22, FORKS = 36.46, SOAP = 37.26, SLIPPERS = 37.9;
export const WHY = 38.7, APART = 40.1, E1980 = 40.72, THAWED = 41.98, THREE = 42.42, BURIED = 43.12;
export const HAIR = 44.86, LEAD = 45.82, RUSH = 47.28, SEALED = 48.1, LEAKED = 48.5, FOODIN = 49.04;
export const IMAGINE = 49.84, PAINT = 50.62, SPOON = 51.28, ONCE = 51.82, NOTHING = 52.08, YEARS3 = 52.6, POISON = 53.28;
export const LEMON = 54.02, SCURVY = 54.96, LOST = 55.62, GUMS = 56.92, FOGGY = 57.84;
export const ARGUE = 59.24, LEADQ = 60.02, Y2016 = 60.84, TERROR2 = 61.3, FLOOR = 62.46, INUITW = 63.36, SAID = 64.28;
export const INSIDE = 64.98, PLATES = 65.74, STACKED = 66.38, SHELVES = 67.04;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 222, light: "day", place: "hook" },        // the crew on the quay beside a mountain of tins
  { id: 2, a: 222, b: 385, light: "day", place: "dock" },      // 1845: Erebus and Terror leave London
  { id: 3, a: 385, b: 530, light: "day", place: "hold" },      // steam engine, heated cabin, books, 8,000 tins
  { id: 4, a: 530, b: 685, light: "day", place: "ice" },       // the ice closes in: one winter, two
  { id: 5, a: 685, b: 795, light: "golden", place: "funeral" },// June 1847: Franklin dies on board
  { id: 6, a: 795, b: 990, light: "day", place: "march" },     // 105 men drag the lifeboats south / not one home
  { id: 7, a: 990, b: 1155, light: "day", place: "boat" },     // supplies... silver forks, soap, slippers
  { id: 8, a: 1155, b: 1338, light: "day", place: "graves" },  // 1980s: three sailors thawed out on Beechey Island
  { id: 9, a: 1338, b: 1393, light: "day", place: "hair" },    // their hair: full of lead
  { id: 10, a: 1393, b: 1490, light: "day", place: "cannery" },// tins made in a rush, lead leaks into the food
  { id: 11, a: 1490, b: 1605, light: "day", place: "mess" },   // the paint-on-the-spoon analogy
  { id: 12, a: 1605, b: 1752, light: "day", place: "scurvy" }, // lemon juice loses its power: scurvy
  { id: 13, a: 1752, b: 1820, light: "day", place: "argue" },  // scientists still argue
  { id: 14, a: 1820, b: 1890, light: "day", place: "under" },  // 2016: Terror on the sea floor
  { id: 15, a: 1890, b: 1945, light: "golden", place: "inuit" },// right where Inuit hunters said
  { id: 16, a: 1945, b: TOTAL, light: "day", place: "plates" },// inside: the plates still stacked
];
export const XFADE: Record<number, number> = { 3: 8, 4: 8, 5: 10, 6: 8, 7: 8, 8: 10, 9: 6, 10: 8, 11: 8, 12: 8, 13: 8, 14: 10, 15: 10, 16: 10 };
export const FLASH_AT = 222;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** the ice closing in (shot 4): 0 open water .. 1 packed solid */
export const iceK = (id: number, t: number) => (id === 4 ? smooth((t - ICE + 0.4) / 3.3) : 1);
/** the march leader's x (shot 6) */
export const marchX = (t: number) => 20 + 0.75 * Math.max(0, t - SPRING + 0.5);
/** brightness per shot: the hook goes cold and grey on "died", underwater is dim */
export const dimAt = (id: number, t: number): number => (id === 1 ? (t >= DIED - 0.07 ? 0.78 : 1) : id === 14 ? 0.85 : id === 16 ? 0.95 : 1);
export const tintAt = (id: number, t = 0): V3 => (id === 1 && t >= DIED - 0.07 ? [0.82, 0.9, 1.12] : id === 14 ? [0.6, 0.95, 1.05] : id === 16 ? [0.8, 1.0, 1.05] : [1, 1, 1]);
export const UNDERWATER = (id: number) => id === 14 || id === 16;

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
export const F = (s: number) => Math.round(s * FPS);

const [DX, , DZ] = DOCK, [HX, , HZ] = HOLD, [BX, , BZ] = BEECHEY, [CX, , CZ] = CANNERY, [WX, , WZ] = WRECKROOM;
const [UX, UY, UZ] = UNDER, [OX, , OZ] = BOAT, [IX, , IZ] = INUIT;
// 1 hook: the crew on the quay beside the mountain of tins, the ship behind
const S1a = (f: number) => dolly([DX + 0.4, 3.1, DZ + 22.5], [DX + 0.4, 2.7, DZ + 7], pushK(f, 0, 0.0016, 0.004, 30), { fov: 54, roll: 0.015 });
// 2 wide over the quay: both ships, the crowd
const S2a = (f: number) => dolly([DX + 26, 9, DZ + 40], [DX - 10, 4.5, DZ - 2], pushK(f, 222, 0.0016, 0.004, 30), { fov: 52, roll: -0.015 });
// 3 below deck
const S3a = (f: number) => dolly([HX, 1.85, HZ + 7.4], [HX, 1.3, HZ - 3], pushK(f, 385, 0.0018, 0.004, 30), { fov: 58 });
// 4 high wide over the two ships as the ice closes in
const S4a = (f: number) => dolly([36, 24, 58], [17, 1, -11], pushK(f, 530, 0.0018, 0.005, 30), { fov: 52, roll: 0.015 });
// 5 golden: the coffin on the ice beside Erebus
const S5a = (f: number) => dolly([12.8, 2.0, 17.5], [8.8, 1.7, 4], pushK(f, 685, 0.002, 0.005, 30), { fov: 50, roll: -0.02 });
// 6 the march (diagonal, tracking) / then very high: a thin line on the endless ice
const S6a = (f: number) => { const x = marchX(T(f)); return dolly([x + 7, 1.9, MARCH_Z + 9.5], [x - 2.6, 1.15, MARCH_Z], pushK(f, 795, 0.0016), { fov: 50, roll: 0.015 }); };
const S6b = (f: number) => { const x = marchX(T(f)); return dolly([x + 26, 34, MARCH_Z + 70], [x - 2, 0, MARCH_Z], pushK(f, F(31.6), 0.002, 0.005, 30), { fov: 50 }); };
// 7 the lifeboat close-up
const S7a = (f: number) => dolly([OX + 1.2, 3.4, OZ + 11.5], [OX, 1.45, OZ], pushK(f, 990, 0.002, 0.005, 30), { fov: 52, roll: 0.015 });
// 8 Beechey Island: three graves, the scientists
const S8a = (f: number) => dolly([BX - 0.4, 2.5, BZ + 10.5], [BX - 0.4, 1.1, BZ - 1.5], pushK(f, 1155, 0.0018, 0.005, 30), { fov: 52 });
// 9 the tent: the hair sample and the meter
const S9a = (f: number) => dolly([BX + 4.6, 1.85, BZ + 7.6], [BX + 4.6, 1.5, BZ + 0.2], pushK(f, 1338, 0.003, 0.007, 30), { fov: 50, roll: -0.02 });
// 10 the cannery bench
const S10a = (f: number) => dolly([CX, 1.75, CZ + 6.2], [CX, 1.15, CZ - 0.6], pushK(f, 1393, 0.0022, 0.005, 30), { fov: 52 });
// 11 the mess table below deck
const S11a = (f: number) => dolly([HX + 0.2, 1.6, HZ + 6.4], [HX + 0.2, 1.1, HZ + 0.4], pushK(f, 1490, 0.0022, 0.006, 30), { fov: 52, roll: 0.015 });
// 12 the sick berths
const S12a = (f: number) => dolly([HX + 0.05, 1.75, HZ + 7.6], [HX + 0.05, 1.3, HZ + 0.2], pushK(f, 1605, 0.002, 0.005, 30), { fov: 52, roll: -0.015 });
// 13 Beechey again: the scientists argue
const S13a = (f: number) => dolly([BX - 0.4, 2.3, BZ + 10.8], [BX - 0.4, 1.3, BZ + 1.0], pushK(f, 1752, 0.0025, 0.006, 30), { fov: 52 });
// 14 the sea floor: the wreck of Terror
const S14a = (f: number) => dolly([UX + 20, UY + 8, UZ + 29], [UX + 1, UY + 3.5, UZ], pushK(f, 1820, 0.0022, 0.005, 30), { fov: 54, roll: 0.02 });
// 15 golden: the Inuit hunters by the ice hole
const S15a = (f: number) => dolly([IX + 0.6, 2.0, IZ + 9.4], [IX + 0.2, 1.1, IZ - 0.5], pushK(f, 1890, 0.0025, 0.006, 30), { fov: 52 });
// 16 inside the wreck: the plates on the shelves
const S16a = (f: number) => dolly([WX + 0.2, 1.65, WZ + 4.4], [WX, 1.4, WZ - 2.8], pushK(f, 1945, 0.0028, 0.006, 30), { fov: 58, roll: -0.015 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }], 2: [{ f: 222, s: S2a }], 3: [{ f: 385, s: S3a }], 4: [{ f: 530, s: S4a }], 5: [{ f: 685, s: S5a }],
  6: [{ f: 795, s: S6a }, { f: F(31.6), cut: true, s: S6b }], 7: [{ f: 990, s: S7a }], 8: [{ f: 1155, s: S8a }], 9: [{ f: 1338, s: S9a }],
  10: [{ f: 1393, s: S10a }], 11: [{ f: 1490, s: S11a }], 12: [{ f: 1605, s: S12a }], 13: [{ f: 1752, s: S13a }], 14: [{ f: 1820, s: S14a }],
  15: [{ f: 1890, s: S15a }], 16: [{ f: 1945, s: S16a }],
};

const KICKS: [number, number][] = [[DIED, 0.6], [SOLID, 0.5], [DIES, 0.3], [NOTONE, 0.5], [UNLUCKILY, 0.3], [SLIPPERS, 0.4], [LEAD, 0.6],
  [LEAKED, 0.4], [POISON, 0.5], [SCURVY, 0.4], [TERROR2, 0.4], [STACKED, 0.3]];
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
void WZ; void UZ; void OZ; void IZ; void CZ; void HZ; void BZ; void DZ;
