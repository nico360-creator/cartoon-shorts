// Timeline of "The Town That Moved" (Hibbing, Minnesota, 1919): shots timed to out/hibbing/voice/words.json
// (Kokoro am_fenrir, speed 1.0, 62.6 s) with the bridge short's camera grammar: smootherstep glides 18-40 f, every
// hold creeps in, cuts on big reframes, 7-frame flip kicks on impacts.
export const FPS = 30;
export const TOTAL = 1935;
export const D0 = 0; // ground level (build.ts houses default to it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// ---------------- geography ----------------
// Old Hibbing: Main Street along x (z -3.5..3.5), houses both sides, the new hotel and the town hall on the north side.
// The moving road: a dirt road along x at z = 60 with two wooden rails; houses roll along it (+x) on logs.
// Separate sets: the cut-away diorama (x -400), the emptied old town site (x 300), the open pit (x 800).
export const HOTEL: V3 = [30, 0, -14];        // the brand new hotel on Main Street (front wall at z -9.5)
export const HALL: V3 = [-20, 0, -14];        // town hall (front wall at z -10)
export const DEALER: V3 = [-46, 0, -6.6];     // the car dealer's car on Main Street (1914)
export const ROAD_Z = 60, RAIL_Y = 0.16, LOG_R = 0.2, LIFT = RAIL_Y + 2 * LOG_R; // house floor on logs
export const RAIL_DZ = 2.2;                   // rails at ROAD_Z +- RAIL_DZ
export const DIO: V3 = [-400, 0, 0];          // diorama: slab top at y 0, front face at z +3
export const OLD: V3 = [300, 0, 0];           // the emptied old town site
export const PIT: V3 = [800, 0, 0];           // the open pit (ellipse 210 x 80 m, ~48 m deep)
export const PIT_A = 210, PIT_B = 80;
export const DRAG_Z = 74;                     // the crate demo, on the grass beside the road
export const CLUB_X = -60, HOTEL_MX = -120;   // the big building that gets sawn in half / the hotel that falls

// ---------------- story clock (seconds of voice) ----------------
export const ROLLED = 2.92;
export const HOTEL_T = 7.44;
export const SOMETHING = 9.08, UNDER = 11.9, PAY = 13.66;
export const JACK = 15.1, SLIDE = 16.2, ROLL = 17.22, RAILS = 18.16;
export const HORSES = 19.08, TRACTOR = 19.92, CRAWLER = 21.08;
export const KIDS = 23.98, CREPT = 25.56;
export const SAW = 28.16, SPLIT = 28.9;
export const SLIP = 34.02, CRASH = 34.45, FIREWOOD = 35.66;
export const SCRAPE = 37.96, ROLLERS = 40.04;
export const SUITCASE = 42.1, BREAK = 44.2, DRAGGING = 44.8;
export const LOGOUT = 46.44, CARRY = 46.75, FRONT = 48.6;
export const SWALLOW = 50.78, PIT_T = 51.92;
export const NOSALE = 55.62, DROVE = 56.54, CENTS = 57.76;
export const GREY = 59.78, LAST = 62.18;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number; place: string };
const T_ = (t: number) => t;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 138, light: "day", place: "hook", tau: T_ },        // a house rolls down the road on logs
  { id: 2, a: 138, b: 244, light: "day", place: "street", tau: T_ },    // proud Main Street, the new hotel
  { id: 3, a: 244, b: 394, light: "day", place: "ore", tau: T_ },       // the boss notices; cut-away: ore under the town
  { id: 4, a: 394, b: 446, light: "day", place: "offer", tau: T_ },     // we will pay to move your town
  { id: 5, a: 446, b: 570, light: "day", place: "jack", tau: T_ },      // jacks, logs, rolled on wooden rails
  { id: 6, a: 570, b: 664, light: "day", place: "pull", tau: T_ },      // horses / tractors / steam crawler
  { id: 7, a: 664, b: 796, light: "day", place: "kids", tau: T_ },      // families ride along inside
  { id: 8, a: 796, b: 896, light: "day", place: "saw", tau: T_ },       // sawn in half
  { id: 9, a: 896, b: 1080, light: "day", place: "hotel", tau: T_ },    // two hundred made it / the hotel falls
  { id: 10, a: 1080, b: 1252, light: "day", place: "drag", tau: T_ },   // dragging vs rollers
  { id: 11, a: 1252, b: 1365, light: "day", place: "case", tau: T_ },   // suitcase on wheels
  { id: 12, a: 1365, b: 1478, light: "day", place: "carry", tau: T_ },  // the log carried to the front again
  { id: 13, a: 1478, b: 1590, light: "day", place: "pit", tau: T_ },    // old town gone, the pit
  { id: 14, a: 1590, b: 1790, light: "day", place: "car", tau: T_ },    // 1914: the car nobody bought
  { id: 15, a: 1790, b: TOTAL, light: "golden", place: "bus", tau: T_ }, // Greyhound; the town that moved
];
export const XFADE: Record<number, number> = { 3: 6, 10: 8, 13: 8, 14: 10, 15: 8 };
export const FLASH_AT = 138;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- moving buildings ----------------
/** pose of a building on logs: x of its centre, floor height y, roll about its +x bottom edge (the hotel's fall) */
export type Pose = { x: number; y: number; z: number; roll?: number; dx?: number };
const sstart = (d: number, tau = 0.4) => (d <= 0 ? 0 : d - tau * (1 - Math.exp(-d / tau))); // distance at unit speed, eased start
/** the hero house (cream, 8 x 7 m) in the shots that show it */
export const heroAt = (id: number, t: number): Pose | null => {
  switch (id) {
    case 1: return { x: -8 + 0.55 * t, y: LIFT, z: ROAD_Z };
    case 5: return { x: 20 + 0.9 * sstart(t - ROLL), y: LIFT * smooth((t - (JACK - 0.15)) / 0.6), z: ROAD_Z };
    case 7: return { x: 40 + 0.65 * (t - 22.1), y: LIFT, z: ROAD_Z };
    case 12: return { x: 70 + 0.7 * (t - 45.5), y: LIFT, z: ROAD_Z };
    case 15: return { x: 222 + 0.5 * (t - 59.67), y: LIFT, z: ROAD_Z };
  }
  return null;
};
/** the hotel that slipped off its logs: rolls +x, tips over its +x bottom edge from SLIP, lands at CRASH */
export const hotelFall = (t: number) => {
  const k = clamp01((t - SLIP) / (CRASH - SLIP));
  return { x: HOTEL_MX + 0.5 * Math.max(0, Math.min(t, SLIP) - 32.2), roll: -1.45 * k * k, down: t >= CRASH };
};
/** queue of houses in the aerial "nearly two hundred" shot */
export const QUEUE = Array.from({ length: 11 }, (_, i) => ({ x0: -70 + i * 13, si: [1, 0, 4, 6, 2, 5, 1, 7, 0, 4, 6][i] }));
/** logs under a building (relative x of each log, its spin angle): they roll at half the building's speed and
 *  wrap from the back to the front (that is what the crews did). d = distance travelled. */
export const logsUnder = (d: number, half: number, n = 4) => {
  const out: { rx: number; spin: number }[] = [], span = 2 * half;
  for (let i = 0; i < n; i++) {
    const base = -half + ((i + 0.5) * span) / n;
    let rx = base - 0.5 * d;
    rx = ((((rx + half) % span) + span) % span) - half;
    out.push({ rx, spin: -(0.5 * d) / LOG_R });
  }
  return out;
};
/** the club building cut in two: each half's x offset from CLUB_X */
export const clubSplit = (t: number) => 2.4 * smooth((t - SPLIT) / 1.0);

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
const hx = (id: number, f: number) => heroAt(id, T(f))!.x;
const Z = ROAD_Z;

// 1 hook: 3/4 front view of the house rolling on logs behind its horse team
const S1a = (f: number) => dolly([9, 4.2, Z + 36], [0.5, 3.0, Z], pushK(f, 0, 0.002, 0.005, 40), { fov: 42, roll: 0.02 });
// 2 Main Street: glide down the street -> the new hotel
const S2a = (f: number) => dolly([-34, 2.6, 2.2], [10, 3.2, -4], pushK(f, 138, 0.0018), { fov: 46 });
const S2b = (f: number) => dolly([16, 2.0, 5.5], [HOTEL[0], 4.6, -9.5], pushK(f, 205, 0.0025, 0.006, 30), { fov: 48, roll: -0.03 });
// 3 the boss with the red rock -> the cut-away diorama of the town over the ore
const S3a = (f: number) => dolly([1.3, 1.75, -2.2], [0.1, 1.7, -6.4], pushK(f, 244, 0.0025, 0.007, 30), { fov: 40 });
const S3b = (f: number) => dolly([DIO[0] + 2.5, 2.6, 27], [DIO[0], -1.4, 0], pushK(f, 297, 0.0022, 0.006, 40), { fov: 46, roll: 0.025 });
// 4 the offer in front of the town hall
const S4a = (f: number) => dolly([HALL[0] + 0.6, 1.7, -1.6], [HALL[0] - 0.1, 1.45, -8.6], pushK(f, 394, 0.003, 0.007, 30), { fov: 44 });
// 5 jack up, slide the logs, roll: 3/4 front, then following the house
const S5a = (f: number) => dolly([29, 2.4, Z + 20], [21.5, 1.6, Z + 2.5], pushK(f, 446, 0.0025), { fov: 46 });
const S5b = (f: number) => dolly([hx(5, f) + 8, 1.9, Z + 17], [hx(5, f) + 2.5, 1.1, Z + 2.2], pushK(f, 512, 0.002), { fov: 48, roll: 0.03 });
// 6 horses / tractor / crawler, each its own house and its own cut
const px = (base: number, f: number) => base + 0.6 * (T(f) - HORSES);
const S6a = (f: number) => dolly([px(60, f) + 8.0, 1.7, Z + 11.5], [px(60, f) + 8.0, 1.3, Z], 1, { fov: 46 });
const S6b = (f: number) => dolly([px(100, f) + 13.0, 1.7, Z + 12.0], [px(100, f) + 9.0, 1.3, Z], 1, { fov: 46, roll: -0.03 });
const S6c = (f: number) => dolly([px(140, f) + 17.0, 1.2, Z + 16.0], [px(140, f) + 10.5, 2.8, Z], 1, { fov: 50, roll: 0.035 });
// 7 riding along: tracking the front facade, kids at the windows
const S7a = (f: number) => dolly([hx(7, f) + 3.5, 2.6, Z + 17], [hx(7, f) - 0.8, 2.3, Z + 3.5], pushK(f, 664, 0.0025, 0.005, 40), { fov: 46 });
// 8 the big building: wide front -> the halves parting
const S8a = (f: number) => dolly([CLUB_X + 2, 3.6, Z + 34], [CLUB_X, 3.4, Z], pushK(f, 796, 0.0018), { fov: 48 });
// 9 aerial over the queue of houses -> the hotel that fell
const S9a = (f: number) => zoom([-20, 34, Z + 62], [30, 0, Z], 46, pushK(f, 896, 0.0015));
const S9b = (f: number) => dolly([HOTEL_MX + 5, 4.0, Z + 27], [HOTEL_MX + 2.5, 4.4, Z], pushK(f, 966, 0.0022, 0.006, 30), { fov: 48 });
const S9c = (f: number) => dolly([HOTEL_MX + 12, 4.0, Z + 29], [HOTEL_MX + 11, 3.0, Z], pushK(f, 1018, 0.0022), { fov: 48, roll: -0.02 });
// 10 drag (strain, dust) -> rollers (glide): side view tracking the crate
export const crateX = (t: number) => (t < 39.9 ? -94 + 0.35 * (t - 36.0) : -92 + 1.7 * sstart(t - 39.95, 0.25));
const S10a = (f: number) => dolly([crateX(T(f)) + 1.4, 1.35, DRAG_Z + 6.5], [crateX(T(f)) + 1.4, 0.8, DRAG_Z], pushK(f, 1080, 0.0025, 0.005, 40), { fov: 44 });
const S10b = (f: number) => dolly([crateX(T(f)) + 1.6, 1.3, DRAG_Z + 6.8], [crateX(T(f)) + 1.4, 0.7, DRAG_Z], 1, { fov: 44, roll: 0.03 });
// 11 the suitcase: side view tracking the traveller on the Main Street boardwalk
export const caseX = (t: number) => (t < BREAK ? -12 + 1.3 * (t - 41.73) : -12 + 1.3 * (BREAK - 41.73) + 0.55 * (t - BREAK));
const S11a = (f: number) => dolly([caseX(T(f)) - 0.35, 1.3, 11.5], [caseX(T(f)) - 0.35, 0.95, 5.0], pushK(f, 1252, 0.0022), { fov: 46 });
// 12 the log carried round: side view on the house
const S12a = (f: number) => dolly([hx(12, f) + 0.3, 1.25, Z + 20], [hx(12, f) + 0.3, 1.5, Z], 1, { fov: 48 });
// 13 the emptied site and the steam shovel -> aerial pull-back over the pit
const S13a = (f: number) => dolly([OLD[0] - 16, 2.2, 7], [OLD[0] + 6, 2.5, -3], pushK(f, 1478, 0.002), { fov: 46 });
const S13b = (f: number) => {
  const k = glide((f - 1512) / 78);
  return { pos: [PIT[0] - 40 + 30 * k, 70 + 90 * k, PIT_B + 60 + 140 * k] as V3, look: [PIT[0], -20, 0] as V3, fov: 50 };
};
// 14 1914: the dealer and the car -> the car full of miners on the road
export const carX = (t: number) => -30 + 6.5 * sstart(t - 56.67, 0.3);
const S14a = (f: number) => dolly([DEALER[0] + 4.5, 1.7, DEALER[2] + 9.5], [DEALER[0] + 0.2, 1.1, DEALER[2]], pushK(f, 1590, 0.0022, 0.006, 30), { fov: 46 });
const S14b = (f: number) => dolly([carX(T(f)) - 0.6, 1.5, Z + 7.0], [carX(T(f)) + 0.3, 1.1, Z], 1, { fov: 48, roll: -0.02 });
// 15 golden: the bus on the highway passes a house rolling on logs; rise and hold
export const busX = (t: number) => 201 + 9 * (t - 59.67);
export const HWY_Z = ROAD_Z + 9;
const S15a = (f: number) => dolly([210, 2.0, Z + 22], [220, 2.2, Z + 3], 1, { fov: 50 });
const S15b = (f: number) => dolly([204, 11, Z + 34], [230, 3.0, Z + 3], pushK(f, 1850, 0.0015), { fov: 50 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 138, s: S2a }, { f: 196, dur: 34, s: S2b }],
  3: [{ f: 244, s: S3a }, { f: 297, cut: true, s: S3b }],
  4: [{ f: 394, s: S4a }],
  5: [{ f: 446, s: S5a }, { f: 512, cut: true, s: S5b }],
  6: [{ f: 570, s: S6a }, { f: 597, cut: true, s: S6b }, { f: 632, cut: true, s: S6c }],
  7: [{ f: 664, s: S7a }],
  8: [{ f: 796, s: S8a }],
  9: [{ f: 896, s: S9a }, { f: 966, cut: true, s: S9b }, { f: 1018, dur: 22, s: S9c }],
  10: [{ f: 1080, s: S10a }, { f: 1197, cut: true, s: S10b }],
  11: [{ f: 1252, s: S11a }],
  12: [{ f: 1365, s: S12a }],
  13: [{ f: 1478, s: S13a }, { f: 1512, cut: true, s: S13b }],
  14: [{ f: 1590, s: S14a }, { f: 1697, cut: true, s: S14b }],
  15: [{ f: 1790, s: S15a }, { f: 1850, dur: 50, s: S15b }],
};

const KICKS: [number, number][] = [[CRASH, 1.6], [CRASH + 0.24, 0.6], [SPLIT, 0.5], [BREAK, 0.6], [JACK, 0.3], [SOMETHING, 0.3]];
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
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 138, cInf: 0 },
  { f: 244, cInf: 12, focus: () => [0.1, 1.7, -6.4] },
  { f: 297, cInf: 8, focus: () => [DIO[0], -1.0, 3] },
  { f: 394, cInf: 12, focus: () => [HALL[0] - 0.1, 1.6, -8.6] },
  { f: 446, cInf: 7, focus: () => [21, 1.0, Z + 3.5] },
  { f: 570, cInf: 9, focus: (f) => [px(60, f) + 9.0, 1.4, Z] },
  { f: 597, cInf: 9, focus: (f) => [px(100, f) + 8.2, 1.3, Z] },
  { f: 632, cInf: 0 },
  { f: 664, cInf: 8, focus: (f) => [hx(7, f), 2.2, Z + 3.6] },
  { f: 796, cInf: 0 },
  { f: 1080, cInf: 10, focus: (f) => [crateX(T(f)) + 1.0, 0.8, DRAG_Z] },
  { f: 1252, cInf: 11, focus: (f) => [caseX(T(f)), 0.9, 5.0] },
  { f: 1365, cInf: 6, focus: (f) => [hx(12, f), 1.2, Z + 4] },
  { f: 1478, cInf: 0 },
  { f: 1590, cInf: 11, focus: () => [DEALER[0], 1.2, DEALER[2]] },
  { f: 1697, cInf: 8, focus: (f) => [carX(T(f)), 1.2, Z] },
  { f: 1790, cInf: 0 },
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
/** shot 12: the loose log. Rolls out the back (it rolls at half the house speed), picked up at CARRY, run to the
 *  front of the house and dropped there at FRONT, then the house rolls onto it */
export const logX12 = (t: number) => {
  const X0 = 66.1, back = X0 + 0.35 * (Math.min(t, CARRY) - 45.5);
  if (t < CARRY + 0.12) return { x: back, y: 0, carried: false };
  const u = clamp01((t - CARRY - 0.12) / (FRONT - CARRY - 0.12)), k = 0.5 * u + 0.5 * smooth(u);
  const drop = heroAt(12, FRONT)!.x + 4.6;
  if (t < FRONT) return { x: back + (drop - back) * k, y: 1.45 * Math.min(1, (t - CARRY - 0.12) / 0.15), carried: true };
  return { x: drop + 0.35 * (t - FRONT), y: 0, carried: false };
};
void lerp;
