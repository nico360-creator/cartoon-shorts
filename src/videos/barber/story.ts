// Timeline of "The Phantom Barber" (Pascagoula, Mississippi, 1942): shots timed to out/barber/voice/words.json
// (Kokoro am_fenrir, speed 1.12, 69.9 s) with the bridge short's camera grammar: smootherstep glides 18-40 f, every
// hold creeps in, cuts on big reframes, 7-frame flip kicks on impacts.
export const FPS = 30;
export const TOTAL = 2140;
export const D0 = 0; // ground level (build.ts houses default to it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- geography ----------------
// Town: one sandy street along x (z -3.5..3.5), small one-storey houses on both sides. The bay is at z < -75.
// Interiors are open-fronted sets far to the west (x < -300); the shipyard is to the east (x ~200).
export const PEATTIE: V3 = [12, 0, -13];          // house centre; front wall at z -9.5
export const WIN_P: V3 = [10.875, 1.6, -9.5];      // the window whose screen gets sliced
export const PRINT: V3 = [10.95, 0, -8.75];        // the sandy footprint under it
export const HEIDEL: V3 = [-14, 0, -13];
export const WIN_H: V3 = [-15.125, 1.6, -9.5];
export const CHEM: V3 = [-30, 0, 13];              // chemist's house, front wall at z 9.5 (faces the street)
export const DOOR_C: V3 = [-31.125, 0, 9.5];
export const POLICE: V3 = [-60, 0, -15];           // police station, front wall at z -11
export const SHOP: V3 = [34, 0, 13];               // the barber shop, front wall at z 10
export const SHIP: V3 = [200, 0, -48];             // hull centre on the slipway
export const GATE: V3 = [-150, 0, 60];             // prison wall gate
/** interior sets: back wall at z -2.5, left wall at x - 3, open front (+z) */
export const ROOM = { hook: -330, convent: -300, twins: -360, couple: -390, worker: -420 } as const;
export const COURT = -460, CELL = -500, PGRAPH = -530;
export const BED_X = (rx: number) => rx - 0.8;     // bed centre (headboard at rx - 1.8, foot at rx + 0.2)
export const BED_Z = -1.9;

// ---------------- story clock (seconds of voice) ----------------
export const SNIP1 = 6.22;   // "haircuts"
export const WAKE = 13.0;    // "wake up"
export const SLICE0 = 17.9, SLICE1 = 19.0; // "slices open a window screen"
export const SNIP2 = 19.46;  // "snips"
export const SNIFF = 27.0;   // "sniff"
export const NOWHERE = 28.55; // "nowhere"
export const BONK = 37.72;   // the iron bar (off screen)
export const GAVEL1 = 42.25, GAVEL2 = 60.08;
export const ARREST = 53.45;
export const BUNDLE = 59.0;  // "hair"
export const LIGHTS_OUT = 69.22;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; tau: (t: number) => number; place: string };
const T_ = (t: number) => t;
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 212, light: "night", place: "hook", tau: T_ },         // the phantom creeps in, snips a sleeper
  { id: 2, a: 212, b: 351, light: "day", place: "yard", tau: T_ },         // shipyard boom town, tripled
  { id: 3, a: 351, b: 512, light: "night", place: "convent", tau: T_ },    // two girls wake, window, missing locks
  { id: 4, a: 512, b: 688, light: "night", place: "twins", tau: T_ },      // screen sliced, the six-year-old, the twin
  { id: 5, a: 688, b: 752, light: "night", place: "print", tau: T_ },      // the sandy footprint
  { id: 6, a: 752, b: 872, light: "day", place: "dogs", tau: T_ },         // bloodhounds get nowhere
  { id: 7, a: 872, b: 1033, light: "day", place: "police", tau: T_ },      // $300 reward, pistol permits
  { id: 8, a: 1033, b: 1156, light: "night", place: "attack", tau: T_ },   // iron bar (off screen)
  { id: 9, a: 1156, b: 1200, light: "day", place: "couple", tau: T_ },     // both survived
  { id: 10, a: 1200, b: 1290, light: "day", place: "court", tau: T_ },     // the husband's father, the judge
  { id: 11, a: 1290, b: 1530, light: "night", place: "spy", tau: T_ },     // spy theory, worker can't sleep
  { id: 12, a: 1530, b: 1575, light: "day", place: "slow", tau: T_ },      // slower ships
  { id: 13, a: 1575, b: 1693, light: "day", place: "arrest", tau: T_ },    // the chemist arrested
  { id: 14, a: 1693, b: 1795, light: "day", place: "hair", tau: T_ },      // the bundle of hair
  { id: 15, a: 1795, b: 1900, light: "day", place: "sentence", tau: T_ },  // ten years, never for a haircut
  { id: 16, a: 1900, b: 1955, light: "day", place: "pgraph", tau: T_ },    // lie detector
  { id: 17, a: 1955, b: 1995, light: "golden", place: "gate", tau: T_ },   // walked free
  { id: 18, a: 1995, b: TOTAL, light: "night", place: "end", tau: T_ },    // never caught; closed up shop
];
export const XFADE: Record<number, number> = { 2: 6, 6: 8, 9: 6, 13: 6, 17: 8, 18: 8 };
export const FLASH_AT = 212;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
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
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });

const R0 = ROOM.hook, RC = ROOM.convent, RT = ROOM.twins, RH = ROOM.couple, RW = ROOM.worker;
// 1 hook: the phantom crosses a moonlit front yard -> the bedroom: past the wallet -> close on the snip
const S1a = (f: number) => dolly([5.2, 1.25, -1.2], [9.2, 1.3, -8.4], pushK(f, 0, 0.002), { fov: 42 });
const S1b = (f: number) => dolly([R0 + 1.4, 1.6, 3.4], [R0 - 0.9, 1.0, -1.5], pushK(f, 110, 0.0025), { fov: 44, roll: -0.035 });
const S1c = (f: number) => dolly([R0 - 1.6, 1.3, 1.0], [R0 - 1.7, 1.2, -1.6], pushK(f, 168, 0.003, 0.007, 26), { fov: 40 });
// 2 day: aerial of the shipyard (hull, cranes, the bay) -> the street packed with shift workers
const S2a = (f: number) => zoom([248, 46, 34], [196, 3, -42], 44, pushK(f, 212, 0.0018));
const S2b = (f: number) => dolly([-31, 2.3, 0.6], [6, 1.4, 0], pushK(f, 296, 0.0025, 0.006, 30), { fov: 42, roll: 0.03 });
// 3 convent dormitory: wide on the two beds and the window -> close on the girls sitting up
const S3a = (f: number) => dolly([RC + 1.3, 1.6, 3.6], [RC + 1.5, 1.2, -2.0], pushK(f, 351, 0.0022), { fov: 46 });
const S3b = (f: number) => dolly([RC - 0.1, 1.35, 2.2], [RC - 0.1, 1.15, -1.9], pushK(f, 440, 0.003, 0.006, 30), { fov: 46, roll: 0.035 });
// 4 outside the Peatties' window: the screen is sliced -> the twins' bed -> push to the sleeping brother
const S4a = (f: number) => dolly([WIN_P[0] + 0.55, 1.55, WIN_P[2] + 2.0], [WIN_P[0], 1.55, WIN_P[2]], pushK(f, 512, 0.003), { fov: 40 });
const S4b = (f: number) => dolly([RT - 1.2, 1.5, 3.0], [RT - 1.7, 1.05, -1.7], pushK(f, 575, 0.0022), { fov: 44 });
const S4c = (f: number) => dolly([RT - 0.75, 1.15, 0.5], [RT - 1.15, 0.95, -1.8], pushK(f, 640, 0.003, 0.006, 30), { fov: 38, roll: -0.035 });
// 5 the footprint in the sand under the window
const S5a = (f: number) => dolly([PRINT[0] + 0.7, 0.75, PRINT[2] + 1.6], [PRINT[0], 0.05, PRINT[2]], pushK(f, 688, 0.003, 0.008, 30), { fov: 40 });
// 6 day: the officer and the bloodhounds -> the dogs circle and give up
const S6a = (f: number) => dolly([15.6, 1.5, -2.4], [12.4, 0.8, -8.0], pushK(f, 752, 0.0022), { fov: 44 });
const S6b = (f: number) => dolly([12.9, 1.25, -5.6], [PRINT[0], 0.35, PRINT[2]], pushK(f, 800, 0.0025, 0.006, 30), { fov: 42, roll: 0.035 });
// 7 the police station: the chief and the reward poster -> the line of volunteers getting permits
const S7a = (f: number) => dolly([POLICE[0] + 1.4, 1.8, -7.0], [POLICE[0], 1.9, -10.6], pushK(f, 872, 0.0025, 0.006, 30), { fov: 38 });
const S7b = (f: number) => dolly([POLICE[0] - 2.0, 1.7, 3.5], [POLICE[0] - 1.5, 1.2, -8.0], pushK(f, 955, 0.002), { fov: 46 });
const S7c = (f: number) => dolly([POLICE[0] + 2.0, 1.7, 3.5], [POLICE[0] + 1.5, 1.2, -8.0], pushK(f, 985, 0.002), { fov: 46 });
// 8 night: to the Heidelbergs' -> his shadow on the bedroom wall -> the window from outside
const S8a = (f: number) => dolly([-8.3, 1.45, -3.0], [-11.6, 1.3, -8.4], pushK(f, 1033, 0.0025), { fov: 42 });
const S8b = (f: number) => dolly([RH + 0.9, 1.45, 2.4], [RH - 0.6, 1.4, -2.0], pushK(f, 1085, 0.003, 0.006, 30), { fov: 44, roll: 0.035 });
const S8c = (f: number) => dolly([WIN_H[0] + 1.8, 1.5, WIN_H[2] + 4.6], [WIN_H[0], 1.6, WIN_H[2]], pushK(f, 1130, 0.003), { fov: 40 });
// 9 day: the couple sitting up, bandaged
const S9a = (f: number) => dolly([RH - 0.9, 1.35, 1.9], [RH - 1.2, 1.15, -1.9], pushK(f, 1156, 0.003, 0.006, 30), { fov: 42 });
// 10 / 15a the courtroom: low on the judge at his bench
const S10a = (f: number) => dolly([COURT + 0.7, 1.2, 2.8], [COURT, 1.7, -1.5], pushK(f, 1200, 0.0025), { fov: 38 });
const S10b = (f: number) => dolly([COURT + 0.35, 1.45, 1.2], [COURT, 1.8, -1.5], pushK(f, 1255, 0.003, 0.008, 26), { fov: 36, roll: -0.04 });
// 11 night: the phantom by the floodlit ship -> a shipyard worker wide awake -> sitting up, listening
const S11a = (f: number) => dolly([221, 1.6, -9.5], [206, 4.5, -30], pushK(f, 1290, 0.0022), { fov: 44 });
const S11b = (f: number) => dolly([RW + 0.4, 1.3, 1.3], [RW - 0.3, 0.9, -1.85], pushK(f, 1352, 0.003, 0.006, 30), { fov: 40 });
const S11c = (f: number) => dolly([RW + 0.7, 1.45, 2.6], [RW + 0.7, 1.3, -2.0], pushK(f, 1434, 0.0025), { fov: 46, roll: 0.035 });
// 12 day: dozy workers at the hull
const S12a = (f: number) => dolly([190.2, 1.7, -24.5], [194, 1.5, -30], pushK(f, 1530, 0.003, 0.006, 30), { fov: 42 });
// 13 the chemist's front path; 14 his back yard
const S13a = (f: number) => dolly([DOOR_C[0] + 2.4, 1.65, 1.4], [DOOR_C[0], 1.5, 7.5], pushK(f, 1575, 0.0025, 0.006, 30), { fov: 42 });
const S14a = (f: number) => dolly([CHEM[0] + 4.8, 1.6, 24.5], [CHEM[0] + 1.6, 1.3, 19.2], pushK(f, 1693, 0.0025), { fov: 42 });
const S14b = (f: number) => dolly([CHEM[0] + 3.2, 1.6, 22.4], [CHEM[0] + 1.3, 1.65, 19.0], pushK(f, 1755, 0.003, 0.008, 26), { fov: 38, roll: 0.035 });
// 15b the cell
const S15b = (f: number) => dolly([CELL - 0.15, 1.3, 2.5], [CELL - 0.15, 1.0, -1.1], pushK(f, 1840, 0.0025), { fov: 40 });
// 16 the polygraph strip; 17 golden: out of the prison gate
const S16a = (f: number) => dolly([PGRAPH + 0.2, 1.2, 1.25], [PGRAPH + 0.05, 1.0, -0.1], pushK(f, 1900, 0.003, 0.006, 30), { fov: 40 });
const S17a = (f: number) => dolly([GATE[0] + 2.0, 1.8, GATE[2] - 14], [GATE[0], 3.0, GATE[2]], pushK(f, 1955, 0.0025), { fov: 46 });
// 18 night: high over the quiet street -> the barber shop: sign flips, lights out
const S18a = (f: number) => zoom([4, 13, 22], [18, 1.5, 0], 44, pushK(f, 1995, 0.0018));
const S18b = (f: number) => dolly([SHOP[0] + 2.0, 1.75, 2.4], [SHOP[0] + 2.0, 1.95, 10], pushK(f, 2050, 0.0022), { fov: 48 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 110, cut: true, s: S1b }, { f: 168, cut: true, s: S1c }],
  2: [{ f: 212, s: S2a }, { f: 296, cut: true, s: S2b }],
  3: [{ f: 351, s: S3a }, { f: 440, cut: true, s: S3b }],
  4: [{ f: 512, s: S4a }, { f: 575, cut: true, s: S4b }, { f: 640, dur: 30, s: S4c }],
  5: [{ f: 688, s: S5a }],
  6: [{ f: 752, s: S6a }, { f: 800, cut: true, s: S6b }],
  7: [{ f: 872, s: S7a }, { f: 955, cut: true, s: S7b }, { f: 985, dur: 40, s: S7c }],
  8: [{ f: 1033, s: S8a }, { f: 1085, cut: true, s: S8b }, { f: 1130, cut: true, s: S8c }],
  9: [{ f: 1156, s: S9a }],
  10: [{ f: 1200, s: S10a }, { f: 1255, dur: 18, s: S10b }],
  11: [{ f: 1290, s: S11a }, { f: 1352, cut: true, s: S11b }, { f: 1434, cut: true, s: S11c }],
  12: [{ f: 1530, s: S12a }],
  13: [{ f: 1575, s: S13a }],
  14: [{ f: 1693, s: S14a }, { f: 1755, dur: 22, s: S14b }],
  15: [{ f: 1795, s: (f) => S10b(f - 540) }, { f: 1840, cut: true, s: S15b }],
  16: [{ f: 1900, s: S16a }],
  17: [{ f: 1955, s: S17a }],
  18: [{ f: 1995, s: S18a }, { f: 2050, cut: true, s: S18b }],
};

const KICKS: [number, number][] = [[BONK, 1.6], [BONK + 0.24, 0.7], [GAVEL1, 1.0], [GAVEL2, 1.0], [ARREST, 0.4], [SNIP1, 0.3], [SNIP2, 0.3]];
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
const headOf = (rx: number): V3 => [BED_X(rx) - 0.65, 0.85, BED_Z];
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 110, cInf: 10, focus: () => [R0 - 1.2, 1.1, -1.6] },
  { f: 168, cInf: 14, focus: () => headOf(R0) },
  { f: 212, cInf: 0 },
  { f: 351, cInf: 9, focus: () => [RC + 0.4, 1.0, -1.9] },
  { f: 440, cInf: 11, focus: () => [RC - 0.1, 1.15, -1.9] },
  { f: 512, cInf: 12, focus: () => WIN_P },
  { f: 575, cInf: 10, focus: () => headOf(RT) },
  { f: 640, cInf: 13, focus: () => [BED_X(RT) - 0.37, 0.85, BED_Z] },
  { f: 688, cInf: 14, focus: () => [PRINT[0], 0.02, PRINT[2]] },
  { f: 752, cInf: 0 },
  { f: 800, cInf: 9, focus: () => [PRINT[0], 0.3, PRINT[2]] },
  { f: 872, cInf: 12, focus: () => [POLICE[0], 2.0, -10.6] },
  { f: 955, cInf: 0 },
  { f: 1085, cInf: 9, focus: () => [RH - 0.6, 1.4, -2.3] },
  { f: 1130, cInf: 0 },
  { f: 1156, cInf: 12, focus: () => [RH - 1.2, 1.2, BED_Z] },
  { f: 1200, cInf: 10, focus: () => [COURT, 1.9, -1.5] },
  { f: 1290, cInf: 0 },
  { f: 1352, cInf: 12, focus: () => [RW - 0.15, 0.85, BED_Z] },
  { f: 1434, cInf: 7, focus: () => [RW + 0.2, 1.3, -1.9] },
  { f: 1530, cInf: 10, focus: () => [193.4, 1.6, -29.6] },
  { f: 1575, cInf: 8, focus: (f) => [DOOR_C[0], 1.6, Math.max(5.6, 9 - (f - 1575) * 0.06)] },
  { f: 1693, cInf: 9, focus: () => [CHEM[0] + 1.4, 1.5, 18.6] },
  { f: 1795, cInf: 12, focus: () => [COURT, 1.9, -1.5] },
  { f: 1840, cInf: 10, focus: () => [CELL - 0.2, 1.1, -1.1] },
  { f: 1900, cInf: 14, focus: () => [PGRAPH, 0.95, 0.2] },
  { f: 1955, cInf: 0 },
  { f: 2050, cInf: 8, focus: () => [SHOP[0] + 1.5, 1.8, 9.6] },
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
