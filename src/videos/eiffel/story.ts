// Timeline of "The Tower Paris Almost Scrapped" (Eiffel Tower, 1889 -> 1909 -> WWI): shots timed to
// out/eiffel/voice/words.json (Kokoro am_fenrir, speed 1.0, 63.8 s) with the bridge short's camera grammar:
// smootherstep glides 18-40 f, every hold creeps in, cuts on big reframes, 7-frame flip kicks on impacts.
// No lens blur anywhere (user rule: everything crisp), so the DOF table is all zeros.
export const FPS = 30;
export const TOTAL = 1960;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------- geography ----------------
// The tower stands at the origin, faces along the axes. The Champ de Mars lawn runs toward +z, the Seine lies at -z.
export const TOWER: V3 = [0, 0, 0];
export const P1 = 57, P2 = 115, P3 = 276, TOPY = 300, MAST = 312;
export const FLOOR1 = P1 + 2, FLOOR2 = P2 + 1.5, FLOOR3 = P3 + 1;
/** outer half-width of the tower at height y (exponential profile) and the half-gap between the four legs */
export const OUT = (y: number) => 60 * Math.exp(-y / 98) + 2;
export const INN = (y: number) => (y >= P2 ? 0 : 37.5 * (1 - y / P2) ** 1.3);
export const SEINE_Z = -230;
export const STREET: V3 = [430, 0, 160];  // the shouting demo / the spy street
export const SEA: V3 = [1250, 0, 0];       // the steamship at sea
export const MAST2: V3 = [-120, 0, 140];   // the small radio mast of the antenna demo
export const HUT: V3 = [9, 0, 96];         // the WWI radio hut in front of the tower

// ---------------- story clock (seconds of voice) ----------------
export const RADIO0 = 2.08, Y1889 = 3.3, GUSTAVE = 4.4, M300 = 7.46, RIVETS = 8.56;
export const HATES = 9.92, SIGN = 11.92, USELESS = 13.12, MONSTER = 13.64;
export const WRITER = 14.56, LUNCH = 15.74, COULDNT = 18.12;
export const PERMIT = 19.88, Y20 = 20.7, Y1909 = 21.84, TORN = 23.3, SCRAP = 24.38;
export const CLEVER = 25.72, LAB = 27.34, WEATHER = 28.28, DROP = 30.14, AIR = 31.7;
export const IDEA = 33.06, ARMY = 34.28, STRING = 34.48, SUMMIT = 35.84;
export const WHY = 36.24, SHOUT1 = 37.56, NOTHING = 39.32, SHOUT2 = 40.32, CLEARS = 41.68;
export const SAME = 43.06, HIGHER = 44.74, NOBODY = 46.86, TALL300 = 47.84;
export const SHIPS = 49.86, LUCKY = 50.74, UNLUCKY = 52.08, SEVENTY = 53.92;
export const WW1 = 55.24, ENEMY = 56.88, INTERCEPT = 58.02, CATCH = 59.22, MATA = 60.24;
export const NOBODY2 = 61.66, EAR = 63.04, EUROPE = 63.42;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: string };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 96, light: "day", place: "hook" },        // the demolition crew at the foot; tilt up: radio rings at the top
  { id: 2, a: 96, b: 298, light: "day", place: "1889" },      // 1889: the tower rises, Eiffel, 300 m, the riveters
  { id: 3, a: 298, b: 436, light: "day", place: "hate" },     // the artists' protest
  { id: 4, a: 436, b: 570, light: "day", place: "lunch" },    // the writer lunching on the first floor
  { id: 5, a: 570, b: 748, light: "day", place: "permit" },   // 20-year permit, 1909, scrap
  { id: 6, a: 748, b: 982, light: "day", place: "lab" },      // clever: science lab, weather station, drop wire
  { id: 7, a: 982, b: 1084, light: "day", place: "wires" },   // the army strings radio wires from the summit
  { id: 8, a: 1084, b: 1290, light: "day", place: "shout" },  // shout from the street / from a rooftop
  { id: 9, a: 1290, b: 1470, light: "day", place: "rings" },  // small mast vs the 300 m tower
  { id: 10, a: 1470, b: 1520, light: "day", place: "ship" },  // ships at sea hear it
  { id: 11, a: 1520, b: 1648, light: "day", place: "lucky" }, // army loves it / artists: 70 more years
  { id: 12, a: 1648, b: 1770, light: "night", place: "ww1" }, // WWI: listening in, intercepted
  { id: 13, a: 1770, b: 1838, light: "night", place: "spy" }, // the spy caught
  { id: 14, a: 1838, b: TOTAL, light: "golden", place: "end" }, // the best ear in Europe
];
export const XFADE: Record<number, number> = { 3: 8, 5: 8, 9: 8, 12: 10, 14: 10 };
export const FLASH_AT = 96;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** how much of the tower stands (0..1 of its height) */
export const builtAt = (id: number, t: number) => (id === 2 ? 0.18 + 0.82 * smooth((t - 4.2) / 3.0) : 1);
/** radio wires from the summit: 0 none .. 1 down to their anchors */
export const wiresAt = (id: number, t: number) => (id < 7 ? 0 : id === 7 ? smooth((t - STRING) / 1.3) : 1);
/** the drop-test plate on its wire (shot 6): 0 at the top .. 1 at the bottom */
export const plateAt = (t: number) => clamp01(((t - DROP) / 2.0) ** 2);
export const WIRE_TOP: V3 = [10, P2 + 1, 21];
export const WIRE_BOT: V3 = [44, 0.5, 92];
/** radio wire anchors on the Champ de Mars (shot 7 on) */
export const ANCHORS: V3[] = [[-4.5, 0, 147], [4.5, 0, 147], [-26, 0, 128], [26, 0, 128]];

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
/** the creep-in is a slow zoom (narrowing fov), never a dolly: a dolly toward a high look point drove the lens
 *  through the characters standing between it and the tower */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, ...rest, fov: (rest.fov ?? 40) * k ** 0.6 });

const [SX, , SZ] = STREET, [EX] = SEA, [MX, , MZ] = MAST2, [HX, , HZ] = HUT;
// 1 hook: the crew at the foot with the tower behind, then a whip tilt up to the radio rings on top
const S1a = (f: number) => dolly([1, 1.8, 113], [0, 2.6, 80], pushK(f, 0, 0.0022, 0.005, 30), { fov: 56, roll: 0.02 });
const S1b = (f: number) => dolly([40, 40, 230], [0, 262, 0], pushK(f, 56, 0.002), { fov: 46, roll: -0.03 });
// 2 1889: the rising tower wide; Eiffel in front; the full tower; the riveters at a leg
const S2a = (f: number) => dolly([80, 24, 470], [0, 150, 0], pushK(f, 96, 0.0012), { fov: 48 });
const S2b = (f: number) => dolly([1, 1.7, 97], [0, 7, 75], pushK(f, 132, 0.0022, 0.004, 30), { fov: 52, roll: 0.02 });
const S2c = (f: number) => dolly([-90, 20, 470], [0, 156, 0], pushK(f, 212, 0.0016, 0.004, 30), { fov: 48, roll: -0.02 });
const S2d = (f: number) => dolly([30, 2.6, 82], [46, 7, 58], pushK(f, 250, 0.003, 0.006, 30), { fov: 50 });
// 3 the protest on the Champ de Mars
const S3a = (f: number) => dolly([0, 2.4, 104], [0, 9, 78], pushK(f, 298, 0.0022, 0.005, 30), { fov: 54 });
const S3b = (f: number) => dolly([-3, 2.2, 100], [0, 5.5, 80], pushK(f, 380, 0.003, 0.006, 30), { fov: 50, roll: -0.02 });
// 4 lunch on the first floor, Paris beyond the rail
const S4a = (f: number) => dolly([-3.5, P1 + 3.2, 26.5], [1, P1 + 2.3, 33], pushK(f, 436, 0.0022, 0.004, 30), { fov: 50 });
// 5 / 6 Eiffel at the foot of the tower
const S5a = (f: number) => dolly([1, 1.8, 93], [0, 5, 72], pushK(f, 570, 0.0022, 0.005, 30), { fov: 52, roll: 0.02 });
const S5b = (f: number) => dolly([0, 2.2, 101], [1.2, 5, 74], pushK(f, 650, 0.0025, 0.006, 30), { fov: 52, roll: -0.02 });
const S6a = (f: number) => dolly([0.4, 1.7, 92], [0.4, 4, 74], pushK(f, 748, 0.0025, 0.006, 30), { fov: 50 });
const S6b = (f: number) => dolly([32, P3 + 7, 32], [2.8, P3 + 2.2, 6.4], pushK(f, 838, 0.0028), { fov: 22, roll: 0.03 });
const S6c = (f: number) => dolly([135, 38, 112], [26, 56, 54], pushK(f, 893, 0.0018), { fov: 54 });
// 7 the radio wires: low on the Champ de Mars looking up
const S7a = (f: number) => dolly([1.5, 1.8, 166], [0, 5.5, 140], pushK(f, 982, 0.0022, 0.005, 30), { fov: 56, roll: -0.02 });
const S7b = (f: number) => dolly([4, 1.8, 172], [0, 240, 0], pushK(f, 1030, 0.0012), { fov: 60, roll: 0.02 });
// 8 the shouting demo (side-on street)
const S8a = (f: number) => dolly([SX + 0.5, 4.2, SZ + 23], [SX + 0.5, 4.4, SZ], pushK(f, 1084, 0.0016, 0.004, 30), { fov: 56 });
const S8b = (f: number) => dolly([SX + 0.5, 7.0, SZ + 27], [SX + 0.5, 7.6, SZ], pushK(f, 1206, 0.0018, 0.004, 30), { fov: 50, roll: 0.015 });
// 9 small mast vs the tower: wide and high
const S9a = (f: number) => dolly([MX + 40, 30, MZ + 150], [MX, 20, MZ], pushK(f, 1290, 0.0016), { fov: 50 });
const S9b = (f: number) => dolly([150, 90, 760], [-10, 150, 0], pushK(f, 1336, 0.0010, 0.003, 30), { fov: 54 });
// 10 the steamship
const S10a = (f: number) => dolly([EX - 18, 6.5, 17], [EX - 1, 5.2, 6], pushK(f, 1470, 0.003, 0.006, 30), { fov: 52, roll: 0.02 });
// 11 soldiers + artists at the foot
const S11a = (f: number) => dolly([0, 2.2, 104], [0, 9, 70], pushK(f, 1520, 0.0022, 0.005, 30), { fov: 52 });
// 12 WWI: the radio hut at night
const S12a = (f: number) => dolly([HX + 7, 2.2, HZ + 16], [HX + 1, 9, HZ - 15], pushK(f, 1648, 0.0022, 0.005, 30), { fov: 54, roll: 0.02 });
// 13 the spy, caught in the street
const S13a = (f: number) => dolly([SX + 13, 1.8, SZ + 18], [SX + 13, 2.6, SZ + 4], pushK(f, 1770, 0.003, 0.007, 30), { fov: 50, roll: -0.02 });
// 14 golden end
const S14a = (f: number) => dolly([-120, 40, 470], [0, 160, 0], pushK(f, 1838, 0.0014, 0.004, 30), { fov: 50 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 56, cut: true, s: S1b }],
  2: [{ f: 96, s: S2a }, { f: 132, cut: true, s: S2b }, { f: 212, cut: true, s: S2c }, { f: 250, cut: true, s: S2d }],
  3: [{ f: 298, s: S3a }, { f: 380, dur: 30, s: S3b }],
  4: [{ f: 436, s: S4a }],
  5: [{ f: 570, s: S5a }, { f: 650, cut: true, s: S5b }],
  6: [{ f: 748, s: S6a }, { f: 838, cut: true, s: S6b }, { f: 893, cut: true, s: S6c }],
  7: [{ f: 982, s: S7a }, { f: 1030, dur: 30, s: S7b }],
  8: [{ f: 1084, s: S8a }, { f: 1206, dur: 20, s: S8b }],
  9: [{ f: 1290, s: S9a }, { f: 1336, cut: true, s: S9b }],
  10: [{ f: 1470, s: S10a }],
  11: [{ f: 1520, s: S11a }],
  12: [{ f: 1648, s: S12a }],
  13: [{ f: 1770, s: S13a }],
  14: [{ f: 1838, s: S14a }],
};

const KICKS: [number, number][] = [[RADIO0, 0.4], [USELESS, 0.4], [MONSTER, 0.5], [Y1909, 0.5], [SCRAP, 0.6], [SUMMIT, 0.3],
  [HIGHER, 0.4], [SEVENTY, 0.5], [INTERCEPT, 0.4], [CATCH, 0.7], [EAR, 0.5]];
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
