// Timeline of "Why Pirates Really Wore Eye Patches" (the dark-adaptation theory): shots timed to
// out/pirate/voice/words.json (Kokoro am_fenrir, speed 1.0, 58.9 s) with the bridge short's camera grammar:
// smootherstep glides 18-40 f, every hold creeps in, cuts on big reframes, 7-frame flip kicks on impacts.
export const FPS = 30;
export const TOTAL = 1830;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- geography ----------------
// Sea level y 0 everywhere. Our pirate ship at the origin (bow toward -z), the merchant ship alongside at x ENEMY_X.
// Closed rooms far away along +x (the hold, the cinema, the TV maze, the submarine), the studio wall far west,
// the beach + cinema building and the island to the north-west, the Gulf dhow far south.
export const DECK = 3.0;
export const ENEMY_X = 11.5, ENEMY_Z = -1;
export const HATCH: V3 = [ENEMY_X, DECK, ENEMY_Z + 1.5];
export const HOLD: V3 = [300, 0.5, 0];      // floor centre of the hold (x 296..304, z -6..6, ceiling HOLD_H above)
export const HOLD_H = 3.0;
export const CIN: V3 = [400, 0.5, 0];       // cinema floor centre (screen wall at z -8)
export const MAZE: V3 = [500, 0.5, 0];
export const SUB: V3 = [600, 0.5, 0];
export const STU: V3 = [-300, 0.5, 0];      // studio floor; backdrop wall at z -2
export const BEACH: V3 = [-150, 0.5, 112];  // cinema building door (facade at z BEACH z - 0.5)
export const ISLAND: V3 = [-70, 0, -95];
export const DHOW: V3 = [-60, 0, 260];
export const DHOW_DECK = 2.2;

// ---------------- story clock (seconds of voice) ----------------
export const PATCHES = 0.9, BUT = 1.46, MISSING = 2.48, EYE1 = 2.9, CARIB = 3.54, Y1700 = 4.24, UP = 5.1, BLINDING = 6.1;
export const BELOW = 6.72, PITCH = 7.52, ATTACKS = 8.8, STORMS = 9.86, SUNSHINE = 11.12, JUMP = 12.42, HATCH_T = 12.86;
export const DARK = 13.42, GOLD = 14.26, POWDER = 14.7, ENEMY = 15.4, HIDING = 15.82, NOTHING = 17.34, ABS = 18.14, NOTHING2 = 18.44;
export const WALK = 20.38, BEACH_T = 20.9, CINEMA = 21.66, BLIND = 22.3, TOES = 23.46;
export const EYES = 24.3, SWITCH = 25.2, NIGHTMODE = 25.54, FULL = 26.34, MIN20 = 27.28, SWORD = 28.68, WAIT = 29.44;
export const THEORY = 30.78, KEEP = 31.28, COVERED = 31.7, STAYS = 32.86, DARK2 = 33.42, NIGHT2 = 34.1;
export const JUMP2 = 34.98, FLIP = 35.72, PATCH2 = 36.22, OTHER = 36.7, SUDDENLY = 37.32, SEE = 38.02;
export const LUCKILY = 38.68, EACH = 38.94, OWN = 40.16, UNLUCKY = 40.74, WROTE = 41.94, DOWN = 42.5;
export const Y2007 = 43.26, TV = 44.22, TESTED = 45.1, MAZE_T = 45.96, VERDICT = 46.78, PLAUSIBLE = 47.1;
export const SAILORS = 47.9, NIGHT3 = 49.68, SUBS = 49.88, RED = 50.82, CREW = 51.54, VISION = 52.24;
export const FAMOUS = 53.44, REAL = 53.86, PATCH3 = 54.72, REALLY = 55.24, LOSE = 55.7, BATTLE = 56.42;
export const SO = 56.98, JUST = 58.12, PATCH4 = 58.42;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 102, light: "day", place: "hook" },        // captain with a patch lifts it: a healthy eye
  { id: 2, a: 102, b: 153, light: "day", place: "carib" },     // the ship in the Caribbean, 1700
  { id: 3, a: 153, b: 201, light: "day", place: "blind" },     // on deck the sun is blinding
  { id: 4, a: 201, b: 249, light: "night", place: "below" },   // below deck: pitch black, only eyes
  { id: 5, a: 249, b: 348, light: "day", place: "attack" },    // cannons, the crew storms the merchant
  { id: 6, a: 348, b: 390, light: "day", place: "hatch" },     // a pirate jumps down the hatch
  { id: 7, a: 390, b: 492, light: "night", place: "hold" },    // the hold: gold, gunpowder, the enemy
  { id: 8, a: 492, b: 579, light: "night", place: "nothing" }, // he sees nothing
  { id: 9, a: 579, b: 650, light: "day", place: "beach" },     // from a sunny beach ...
  { id: 10, a: 650, b: 726, light: "night", place: "cinema" }, // ... into a dark cinema, stepping on toes
  { id: 11, a: 726, b: 855, light: "day", place: "eye" },      // eyes switch to night mode: 20-30 minutes
  { id: 12, a: 855, b: 903, light: "night", place: "fight" },  // a sword fight doesn't wait
  { id: 13, a: 903, b: 1047, light: "day", place: "theory" },  // keep one eye covered all day
  { id: 14, a: 1047, b: 1158, light: "night", place: "flip" }, // jump in, flip the patch, suddenly you can see
  { id: 15, a: 1158, b: 1220, light: "day", place: "each" },   // each eye adjusts on its own
  { id: 16, a: 1220, b: 1293, light: "day", place: "log" },    // nobody wrote it down
  { id: 17, a: 1293, b: 1434, light: "night", place: "maze" }, // 2007 TV test in a dark maze: plausible
  { id: 18, a: 1434, b: 1586, light: "night", place: "sub" },  // submarines go red at night
  { id: 19, a: 1586, b: 1708, light: "day", place: "real" },   // the famous real pirate really lost his eye
  { id: 20, a: 1708, b: TOTAL, light: "golden", place: "end" },// sometimes a patch is just a patch
];
export const XFADE: Record<number, number> = { 3: 8, 5: 8, 6: 8, 9: 8, 11: 8, 13: 8, 15: 8, 16: 8, 17: 8, 18: 8, 19: 8, 20: 10 };
export const FLASH_AT = 102;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- story state ----------------
/** light level of the world (1 = preset) and a colour tint per shot: the hold is dark, the sub is red */
export const dimAt = (id: number, t: number): number => {
  if (id === 4) return 0.07;
  if (id === 7) return 0.55;
  if (id === 8) return 0.55 - 0.52 * smooth((t - (NOTHING - 0.9)) / 0.9);
  if (id === 10) return 0.45;
  if (id === 12) return 0.35;
  if (id === 14) return 0.14 + 0.6 * smooth((t - SUDDENLY + 0.1) / 0.45);
  if (id === 17) return 0.8;
  if (id === 18) return 0.85;
  return 1;
};
export const tintAt = (id: number): V3 => (id === 18 ? [1.9, 0.32, 0.26] : id === 7 || id === 14 || id === 12 ? [1.5, 1.1, 0.7] : [1, 1, 1]);
/** the patch: which eye it covers (-1 screen left, +1 screen right) and whether it is lifted onto the forehead */
export const patchAt = (id: number, t: number): { side: number; up: boolean } => {
  if (id === 1) return { side: 1, up: t >= BUT + 0.5 };
  if (id === 14) return { side: t < PATCH2 ? 1 : -1, up: t >= FLIP && t < PATCH2 };
  if (id === 20) return { side: 1, up: t >= PATCH4 - 0.9 && t < PATCH4 + 0.2 };
  return { side: 1, up: false };
};
/** night-mode level of an eye in the eye card shots */
export const meterAt = (t: number) => clamp01((t - SWITCH) / (MIN20 + 0.4 - SWITCH));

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

/** the captain's spot on our deck and where the eye cards stand in the studio */
export const CAPT: V3 = [0, DECK, -2];
const [CX, CY, CZ] = CAPT;
const [HX, HY, HZ] = HOLD, [NX, NY, NZ] = CIN, [MZX, MZY, MZZ] = MAZE, [SX, SY, SZ] = SUB, [UX, UY, UZ] = STU;
const [BX, BY, BZ] = BEACH, [DX, , DZ] = DHOW, DY = DHOW_DECK, [EX, , EZ] = HATCH;
// 1 hook: close-up of the captain on deck
const S1a = (f: number) => dolly([CX + 0.9, CY + 1.62, CZ + 3.6], [CX + 0.05, CY + 1.3, CZ], pushK(f, 0, 0.0018, 0.004, 40), { fov: 40, roll: 0.02 });
const S1b = (f: number) => dolly([CX + 0.5, CY + 1.55, CZ + 2.85], [CX + 0.05, CY + 1.45, CZ], pushK(f, 50, 0.002, 0.005, 30), { fov: 40, roll: -0.015 });
// 2 the ship at sea, wide
const S2a = (f: number) => dolly([34, 10, 44], [0, 6.5, 0], pushK(f, 102, 0.0024, 0.005, 30), { fov: 48 });
// 3 blinding: low on deck into the sun
const S3a = (f: number) => dolly([-1.9, DECK + 1.0, 5.5], [4.6, DECK + 2.6, -9], pushK(f, 153, 0.003, 0.006, 25), { fov: 50, roll: -0.03 });
// 4 below deck: black
const S4a = (f: number) => dolly([HX + 0.4, HY + 1.55, HZ + 3.4], [HX, HY + 1.35, HZ - 1], pushK(f, 201, 0.003, 0.006, 25), { fov: 44 });
// 5 attack: behind our stern high, then toward the merchant deck
const S5a = (f: number) => dolly([-10, 15, 34], [6, 4, -2], pushK(f, 249, 0.0015), { fov: 48 });
const S5b = (f: number) => dolly([ENEMY_X + 6.5, DECK + 4.5, ENEMY_Z + 12], [ENEMY_X - 0.5, DECK + 1.2, ENEMY_Z - 1], pushK(f, 300, 0.002, 0.004, 30), { fov: 48, roll: 0.02 });
// 6 the hatch on the merchant deck
const S6a = (f: number) => dolly([EX + 3.0, DECK + 2.8, EZ + 4.6], [EX, DECK + 0.7, EZ], pushK(f, 348, 0.003, 0.006, 30), { fov: 46, roll: -0.02 });
// 7 / 8 / 12 / 14 the hold
const S7a = (f: number) => dolly([HX + 0.4, HY + 2.1, HZ + 5.6], [HX - 0.4, HY + 1.0, HZ - 1.6], pushK(f, 390, 0.0016, 0.004, 30), { fov: 60 });
const S7b = (f: number) => dolly([HX - 0.2, HY + 1.7, HZ + 4.6], [HX + 0.1, HY + 1.0, HZ - 2.4], pushK(f, 420, 0.0018), { fov: 56, roll: 0.015 });
const S8a = (f: number) => dolly([HX + 0.3, HY + 1.55, HZ + 3.4], [HX - 0.1, HY + 1.35, HZ - 0.2], pushK(f, 492, 0.0028, 0.006, 30), { fov: 42 });
const S12a = (f: number) => dolly([HX + 2.2, HY + 1.6, HZ + 4.2], [HX + 0.3, HY + 1.1, HZ - 0.5], pushK(f, 855, 0.003, 0.007, 25), { fov: 48, roll: 0.03 });
const S14a = (f: number) => dolly([HX - 0.2, HY + 1.6, HZ + 4.8], [HX - 0.8, HY + 1.2, HZ - 0.4], pushK(f, 1047, 0.002, 0.004, 30), { fov: 46 });
const S14b = (f: number) => dolly([HX + 0.2, HY + 1.8, HZ + 5.4], [HX - 0.6, HY + 1.0, HZ - 1.6], pushK(f, 1118, 0.002), { fov: 58, roll: -0.015 });
// 9 beach, 10 cinema
const S9a = (f: number) => dolly([BX + 4.5, BY + 1.9, BZ + 11], [BX - 0.3, BY + 1.7, BZ - 1], pushK(f, 579, 0.0025, 0.005, 30), { fov: 46 });
const S10a = (f: number) => dolly([NX + 2.2, NY + 2.3, NZ - 4.2], [NX + 0.4, NY + 0.9, NZ + 1.0], pushK(f, 650, 0.0025, 0.006, 30), { fov: 46, roll: 0.02 });
// 11 / 15 the eye cards in the studio
const S11a = (f: number) => dolly([UX + 0.3, UY + 2.4, UZ + 7], [UX, UY + 2.3, UZ - 1], pushK(f, 726, 0.0016, 0.004, 30), { fov: 44 });
const S15a = (f: number) => dolly([UX - 0.4, UY + 2.4, UZ + 8], [UX, UY + 2.2, UZ - 1], pushK(f, 1158, 0.0024, 0.005, 30), { fov: 44, roll: 0.015 });
// 13 / 16 the captain on deck, medium
const S13a = (f: number) => dolly([CX + 0.6, CY + 1.7, CZ + 4.6], [CX + 0.45, CY + 1.25, CZ], pushK(f, 903, 0.0018, 0.004, 30), { fov: 44, roll: -0.015 });
const S16a = (f: number) => dolly([CX - 0.5, CY + 1.6, CZ + 4.4], [CX + 0.35, CY + 1.2, CZ], pushK(f, 1220, 0.0024, 0.005, 30), { fov: 44, roll: 0.02 });
// 17 the TV maze from above, 18 the sub
const S17a = (f: number) => dolly([MZX + 0.5, MZY + 7.5, MZZ + 8.5], [MZX - 0.8, MZY + 0.5, MZZ - 1.5], pushK(f, 1293, 0.0018, 0.004, 30), { fov: 48 });
const S18a = (f: number) => dolly([SX + 1.8, SY + 1.75, SZ + 4.6], [SX - 0.2, SY + 1.25, SZ - 1.2], pushK(f, 1434, 0.0018, 0.004, 30), { fov: 48, roll: -0.02 });
// 19 the dhow, 20 sunset deck
const S19a = (f: number) => dolly([DX + 3.4, DY + 1.8, DZ + 5.6], [DX, DY + 1.5, DZ + 0.6], pushK(f, 1586, 0.002, 0.005, 30), { fov: 44, roll: 0.015 });
const S20a = (f: number) => dolly([CX + 1.6, CY + 1.9, CZ + 6.2], [CX + 0.2, CY + 1.3, CZ - 0.2], pushK(f, 1708, 0.0018, 0.004, 30), { fov: 46 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 44, dur: 30, s: S1b }],
  2: [{ f: 102, s: S2a }],
  3: [{ f: 153, s: S3a }],
  4: [{ f: 201, s: S4a }],
  5: [{ f: 249, s: S5a }, { f: 292, dur: 34, s: S5b }],
  6: [{ f: 348, s: S6a }],
  7: [{ f: 390, s: S7a }, { f: 420, dur: 34, s: S7b }],
  8: [{ f: 492, s: S8a }],
  9: [{ f: 579, s: S9a }],
  10: [{ f: 650, s: S10a }],
  11: [{ f: 726, s: S11a }],
  12: [{ f: 855, s: S12a }],
  13: [{ f: 903, s: S13a }],
  14: [{ f: 1047, s: S14a }, { f: 1112, dur: 30, s: S14b }],
  15: [{ f: 1158, s: S15a }],
  16: [{ f: 1220, s: S16a }],
  17: [{ f: 1293, s: S17a }],
  18: [{ f: 1434, s: S18a }],
  19: [{ f: 1586, s: S19a }],
  20: [{ f: 1708, s: S20a }],
};

const KICKS: [number, number][] = [[ATTACKS, 0.6], [ATTACKS + 0.35, 0.4], [STORMS + 0.5, 0.5], [DARK - 0.3, 0.5], [ENEMY, 0.4], [ABS, 0.4],
  [TOES, 0.6], [SWORD, 0.5], [WAIT, 0.5], [JUMP2 + 0.35, 0.5], [PLAUSIBLE, 0.5], [BATTLE, 0.4]];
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
  { f: 0, cInf: 13, focus: () => [CX, CY + 1.44, CZ] },
  { f: 102, cInf: 0 },
  { f: 153, cInf: 6, focus: () => [0, DECK + 1.4, 0] },
  { f: 201, cInf: 8, focus: () => [HX, HY + 1.4, HZ - 1] },
  { f: 249, cInf: 0 },
  { f: 348, cInf: 6, focus: () => [EX, DECK + 1.0, EZ] },
  { f: 390, cInf: 8, focus: () => [HX, HY + 1.2, HZ - 1] },
  { f: 579, cInf: 6, focus: () => [BX + 1, BY + 1.4, BZ + 3] },
  { f: 650, cInf: 8, focus: () => [NX, NY + 1.2, NZ] },
  { f: 726, cInf: 0 },
  { f: 855, cInf: 8, focus: () => [HX + 0.3, HY + 1.3, HZ - 0.5] },
  { f: 903, cInf: 10, focus: () => [CX, CY + 1.44, CZ] },
  { f: 1047, cInf: 8, focus: () => [HX, HY + 1.4, HZ - 0.5] },
  { f: 1158, cInf: 0 },
  { f: 1220, cInf: 10, focus: () => [CX, CY + 1.3, CZ] },
  { f: 1293, cInf: 4, focus: () => [MZX, MZY + 1.0, MZZ] },
  { f: 1434, cInf: 8, focus: () => [SX, SY + 1.4, SZ - 1] },
  { f: 1586, cInf: 10, focus: () => [DX, DY + 1.44, DZ + 0.6] },
  { f: 1708, cInf: 5, focus: () => [CX, CY + 1.44, CZ] },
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
void NX; void NZ; void HZ; void SX; void UX; void BX; void DZ;
