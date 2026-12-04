// Timeline of the 3D parts of "Money Words You Need to Understand": one narrator (EverydayThings narrator, bald,
// sunglasses, NO shirt: a stick man, user 2026-12-04) who uses his arms in every shot (style v3). Every shot is
// timed to a spoken phrase (cues.ts). Camera (CAMERA_MOVES.md): every shot moves; one eased curve per move driving
// position + look together, snaps to its end pose; FOV locked per shot; fast moves (crash / whip) land 0-3 f before
// their word; hard cuts only between places. No lens blur (everything crisp).
import type { Expr } from "./toon";
import { at, partStart, TIMELINE } from "./cues";
export const FPS = 30;
export const PARTS = TIMELINE.parts;
export const TOTAL = PARTS.reduce((a, b) => a + b, 0);
export const PART_STARTS = PARTS.reduce((acc, n) => [...acc, acc[acc.length - 1] + n], [0]);
export type V3 = [number, number, number];
export type P2 = [number, number];
export const D0 = 0;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** ease-in-out (quintic smootherstep) */
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
/** fast move: one continuous curve, fast start, exponential settle (whip / crash landing) */
export const burst = (u: number) => { const x = clamp01(u); return 1 - Math.pow(1 - x, 4); };
/** drone dive: ~80 % of the path in the first 55 % of the time, air-cushion stop */
export const dive = (u: number) => { const x = clamp01(u); return x < 0.55 ? 0.8 * Math.pow(x / 0.55, 2) : 0.8 + 0.2 * (1 - Math.pow(1 - (x - 0.55) / 0.45, 3)); };

// ---------------- geography ----------------
export const SET = { shop: 0, studio: 1, square: 2, factory: 3, budapest: 4, home: 5 } as const;
export type SetName = keyof typeof SET;
export const SX = (k: number) => k * 400;

// ---------------- narrator poses (hand targets in metres from the feet: x = screen right, y = up) ----------------
export type Hands = [P2 | null, P2 | null];
export const POSE: Record<string, Hands> = {
  rest: [null, null],
  pointUp: [null, [0.42, 1.45]],
  pointR: [null, [0.5, 1.15]],
  pointL: [[-0.5, 1.15], null],
  pointDownR: [null, [0.46, 0.85]],
  holdR: [null, [0.3, 1.02]],
  holdL: [[-0.3, 1.02], null],
  holdBoth: [[-0.3, 1.0], [0.3, 1.0]],
  carry: [[-0.22, 0.95], [0.22, 0.95]],
  bothUp: [[-0.42, 1.52], [0.42, 1.52]],
  shrug: [[-0.4, 1.12], [0.4, 1.12]],
  wide: [[-0.5, 1.2], [0.5, 1.2]],
  pull: [null, [0.4, 1.3]],
  pullDown: [null, [0.42, 0.98]],
  reachR: [null, [0.52, 1.05]],
  handsHead: [[-0.2, 1.58], [0.2, 1.58]],
};
/** a prop card held in one hand: key (cast.ts draws it), hand (0 screen-left, 1 screen-right), width in metres */
export type Held = { key: string; hand: 0 | 1; w: number; t0?: number; t1?: number };
export type PoseKey = { t: number; pose: keyof typeof POSE };
export type Nar = { p: V3; ex?: Expr; ex2?: [number, Expr]; look?: number; poses: PoseKey[]; held?: Held[] };

// ---------------- shots ----------------
export type Light = "day";
export type Ease = "glide" | "burst" | "dive";
type Key = { t: number; pos: V3; look: V3; dur: number; ease?: Ease };
export type ShotDef = { id: number; a: number; b: number; light: Light; place: SetName; fov: number; keys: Key[]; drift: number; nar?: Nar; part: number };
type Raw = { t: number; place: SetName; fov: number; pos: V3; look: V3; moves: Key[]; drift?: number; nar?: Nar };
const S = (place: SetName, t: number, fov: number, pos: V3, look: V3, moves: Key[] = [], nar?: Nar, drift = 0.0025): Raw => ({ t, place, fov, pos, look, moves, drift, nar });
/** a move from time t over dur seconds to (pos, look) */
const M = (t: number, dur: number, pos: V3, look: V3, ease: Ease = "glide"): Key => ({ t, pos, look, dur, ease });
/** a shot cut lands 2 frames before its phrase */
const T = (p: number, phrase: string, nth = 0) => at(p, phrase, nth) - 2 / FPS;
const W = (p: number, phrase: string, nth = 0) => at(p, phrase, nth);
const P0 = (p: number) => partStart(p);
/** one slow travelling move over the whole shot */
const GO = (pos: V3, look: V3, ease: Ease = "glide"): Key => ({ t: -1, pos, look, dur: -1, ease });
/** narrator: feet at (x, 0, z), expression, poses [time, pose]..., held props */
const N = (x: number, z: number, ex: Expr, poses: PoseKey[], more: Partial<Nar> = {}): Nar => ({ p: [x, 0, z], ex, poses, ...more });
const at0 = (t: number, pose: keyof typeof POSE): PoseKey => ({ t, pose });

// ======================= 1. INFLATION =======================
const p1 = 1;
const W1: Raw[] = [
  // portal out of the orange circle: from the street straight into the shop front (fast push, settles on the narrator)
  S("shop", P0(p1), 34, [0.4, 2.2, 12], [0, 1.6, 0], [M(P0(p1), 0.9, [0.5, 1.55, 4.2], [0, 1.25, -1], "burst"), M(P0(p1) + 0.9, 1.6, [0.3, 1.5, 3.6], [0, 1.25, -1])],
    N(-0.1, 0.1, "grin", [at0(0, "pointUp")], { look: 0.2 })),
  // definition: shelves, the price tags bounce and arrows pop up on "rise"; slow orbit left
  S("shop", T(p1, "inflation is when"), 34, [2.4, 1.75, 4.2], [-0.4, 1.55, -2.6], [GO([-0.8, 1.7, 4.4], [-0.2, 1.55, -2.6])],
    N(1.1, -0.2, "smile", [at0(0, "pointL"), at0(W(p1, "rise"), "pointUp")], { look: -0.5 })),
  // studio balance: the dollar coin vs a pile of goods; the goods shrink on "buys less"
  S("studio", T(p1, "so the same money"), 32, [-3.2, 1.7, 4.6], [-3.2, 1.35, -1.2], [GO([-2.6, 1.55, 3.2], [-3.1, 1.3, -1.2])],
    N(-3.2, -0.1, "stare", [at0(0, "pointL"), at0(W(p1, "buys less"), "pointR")], { ex2: [W(p1, "less"), "shock"] })),
  // the whole street: whip pan along the shop fronts, price arrows on every shop
  S("shop", T(p1, "not one price"), 38, [-1.5, 2.4, 13], [-0.5, 2.0, 0], [M(W(p1, "most prices") - 0.1, 0.8, [5, 3.0, 19], [7, 2.4, 0], "burst")],
    N(0.2, 4.0, "smile", [at0(0, "pointL"), at0(W(p1, "most prices"), "wide")])),
  // close: the candy bar in hand, its old price
  S("shop", T(p1, "ten years ago"), 30, [0.9, 1.5, 2.4], [0.1, 1.2, -0.3], [GO([0.6, 1.45, 1.8], [0.1, 1.2, -0.3])],
    N(-0.1, 0.1, "smile", [at0(0, "holdR")], { held: [{ key: "candy", hand: 1, w: 0.42 }] })),
  // crash zoom on the price board flipping to MORE
  S("shop", T(p1, "today it costs"), 30, [0.9, 1.6, 3.0], [0.35, 1.55, -0.3], [M(T(p1, "today it costs"), 0.25, [0.75, 1.55, 2.0], [0.35, 1.45, -0.3], "burst")],
    N(-0.1, 0.1, "shock", [at0(0, "holdR")], { held: [{ key: "candy", hand: 1, w: 0.42 }] }), 0.0015),
  // same candy in one hand, the dollar coin in the other shrinks on "weaker"
  S("shop", T(p1, "same candy"), 32, [-1.4, 1.5, 2.6], [0, 1.15, -0.3], [GO([1.4, 1.5, 2.6], [0, 1.15, -0.3])],
    N(-0.1, 0.1, "nervous", [at0(0, "holdBoth")], { held: [{ key: "candy", hand: 1, w: 0.42 }, { key: "coin", hand: 0, w: 0.26 }] })),
  // market square: drone dive from above to the narrator
  S("square", T(p1, "so how does it"), 34, [0, 14, 14], [0, 0.5, -1], [M(T(p1, "so how does it"), 1.6, [1.2, 1.9, 6.5], [0, 1.2, 0], "dive")],
    N(0, 1.5, "smile", [at0(0, "shrug"), at0(W(p1, "two main ways"), "pointUp")])),
  // money rains: low angle tilting up
  S("square", T(p1, "one too much"), 34, [2.2, 0.7, 5.2], [0, 2.6, 0], [GO([1.0, 0.9, 4.4], [0, 2.2, 0])],
    N(0, 1.5, "laugh", [at0(0, "bothUp")])),
  // to the stall: the narrator waves his cash, the stall has only a few goods; tracking slide
  S("square", T(p1, "if everyone suddenly"), 32, [-2.5, 1.6, 2.6], [0, 1.3, -2.2], [GO([1.8, 1.55, 2.4], [0.3, 1.3, -2.3])],
    N(0.9, -1.3, "grin", [at0(0, "holdR"), at0(W(p1, "buyers compete"), "bothUp")], { held: [{ key: "cash", hand: 1, w: 0.3 }], look: -0.6 })),
  // fast push to the price board: $1 -> $2 -> $3
  S("square", T(p1, "and sellers raise"), 30, [1.6, 1.7, 2.8], [0, 1.9, -2.1], [M(T(p1, "and sellers raise"), 0.3, [0.7, 1.8, 0.9], [0, 1.95, -2.1], "burst")],
    N(0.9, -1.3, "shock", [at0(0, "pointL")], { look: -0.7 })),
  // factory: crane down; the narrator pulls the lever, the costs start flowing in
  S("factory", T(p1, "two costs go up"), 36, [5, 6.5, 7], [0, 2.5, -4.5], [GO([3.2, 2.6, 4.2], [-0.4, 2.2, -4.2])],
    N(-2.6, -1.9, "stern", [at0(0, "pull"), at0(W(p1, "go up") , "pullDown")])),
  // the three pipes, labels pop on each word; slow truck along the pipes
  S("factory", T(p1, "if fuel"), 34, [-2.6, 4.6, 3.0], [-0.8, 4.4, -8], [GO([2.6, 4.6, 3.0], [0.8, 4.4, -8])]),
  // tracking the boxes down the conveyor to the narrator, who receives one with a bigger price tag
  S("factory", T(p1, "companies pass"), 34, [3.5, 2.3, 2.6], [5.5, 1.2, -4.0], [GO([7.4, 2.1, 2.2], [8.8, 1.2, -3.8])],
    N(9.7, -3.2, "nervous", [at0(0, "carry")], { held: [{ key: "pricebox", hand: 1, w: 0.6 }], look: -0.5 })),
  // studio basket: pull-back reveal
  S("studio", T(p1, "how is it measured"), 34, [3.2, 1.5, 1.6], [3.6, 1.2, -1.4], [GO([2.0, 2.6, 6.0], [3.4, 1.0, -1.4])],
    N(2.1, -0.2, "smile", [at0(0, "pointR")], { look: 0.5 })),
  // items drop in on their words, the narrator reaches over the rim; crane up a little
  S("studio", T(p1, "bread"), 34, [5.4, 2.2, 3.0], [3.6, 1.5, -1.4], [GO([4.8, 2.9, 2.9], [3.6, 1.45, -1.4])],
    N(2.3, -0.5, "grin", [at0(0, "reachR")], { look: 0.6 })),
  // calendar pages flip every month; truck right
  S("studio", T(p1, "every month"), 32, [5.6, 1.8, 2.6], [7.75, 1.7, -2.1], [GO([6.6, 1.8, 2.2], [7.75, 1.75, -2.1])],
    N(6.4, -1.0, "stare", [at0(0, "pointR")], { look: 0.6 })),
  // back to the basket: +3 %
  S("studio", T(p1, "if it costs three"), 32, [2.0, 1.9, 3.8], [3.6, 1.4, -1.4], [GO([2.8, 1.8, 3.2], [3.6, 1.45, -1.4])],
    N(2.1, -0.2, "smile", [at0(0, "holdL")], { held: [{ key: "receipt", hand: 0, w: 0.24 }], look: 0.5 })),
  // the 2 % thermometer: orbit, liquid rises to 2 %
  S("studio", T(p1, "a little inflation"), 32, [-1.6, 1.6, 2.2], [0, 1.4, -3.0], [GO([1.4, 1.6, 1.8], [0.1, 1.35, -3.0])],
    N(0.95, -2.2, "smile", [at0(0, "pointL")], { look: -0.6 })),
  // Budapest 1946: hard cut, crane down onto the street
  S("budapest", T(p1, "a lot is a"), 36, [0, 8, 10], [0, 3.5, -4.5], [GO([0.5, 2.0, 6.0], [0, 3.0, -4.5])],
    N(-1.4, -1.6, "shock", [at0(0, "handsHead")])),
  // the price board doubling, clock hands racing; slow push
  S("budapest", T(p1, "in hungary"), 32, [-2.6, 1.8, 3.4], [0, 3.6, -4.4], [GO([-1.6, 2.0, 2.4], [0, 3.8, -4.4])],
    N(-1.4, -1.6, "shock", [at0(0, "pointUp")], { look: 0.5 })),
  // crash zoom on the board on "doubled"
  S("budapest", T(p1, "prices doubled"), 30, [0, 3.0, 4.5], [0, 4.4, -4.4], [M(T(p1, "prices doubled"), 0.25, [0, 4.3, 1.4], [0, 4.95, -4.4], "burst")], undefined, 0.0015),
  // home: the cash jar on the counter; slow push-in
  S("home", T(p1, "why it matters"), 32, [0.6, 1.6, 2.4], [-0.4, 1.15, -2.7], [GO([0.0, 1.45, 1.2], [-0.45, 1.12, -2.7])],
    N(-1.3, -1.7, "stare", [at0(0, "pointR")], { look: 0.6 })),
  // pay vs prices: two arrows race up next to him; orbit right
  S("home", T(p1, "and if your pay"), 32, [-1.6, 1.6, 2.4], [-0.6, 1.3, -2.0], [GO([0.6, 1.6, 2.4], [-0.4, 1.3, -2.0])],
    N(-1.3, -1.7, "nervous", [at0(0, "shrug"), at0(W(p1, "poorer"), "handsHead")])),
];

const RAW: Raw[] = [...W1];
const partOf = (t: number) => { let p = 1; for (let i = 1; i < PARTS.length; i++) if (t >= partStart(i) - 1e-6) p = i; return p; };
export const SHOTS: ShotDef[] = RAW.map((r, i) => {
  const ox = SX(SET[r.place]);
  const sh = (v: V3): V3 => [v[0] + ox, v[1], v[2]];
  const next = i + 1 < RAW.length ? RAW[i + 1].t : TOTAL / FPS;
  const moves = r.moves.map((k) => (k.t < 0 ? { ...k, t: r.t, dur: Math.max(0.5, next - r.t) } : k));
  const keys = [{ t: r.t, pos: sh(r.pos), look: sh(r.look), dur: 0 }, ...moves.map((k) => ({ ...k, pos: sh(k.pos), look: sh(k.look) }))];
  const a = Math.round(r.t * FPS), b = i + 1 < RAW.length ? Math.round(RAW[i + 1].t * FPS) : TOTAL;
  const nar = r.nar ? { ...r.nar, poses: r.nar.poses.map((q) => (q.t === 0 ? { ...q, t: r.t } : q)) } : undefined;
  return { id: i + 1, a, b, light: "day" as Light, place: r.place, fov: r.fov, keys, drift: r.drift ?? 0.0025, nar, part: partOf(r.t + 0.01) };
});
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const EASE: Record<Ease, (u: number) => number> = { glide, burst, dive };
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], t = f / FPS;
  let pos = s.keys[0].pos, look = s.keys[0].look, end = s.keys[0].t;
  for (let i = 1; i < s.keys.length; i++) {
    const k = s.keys[i];
    if (t < k.t) break;
    const u = EASE[k.ease ?? "glide"]((t - k.t) / k.dur);
    if (t - k.t >= k.dur) { pos = k.pos; look = k.look; }
    else { pos = lerp3(pos, k.pos, u); look = lerp3(look, k.look, u); }
    end = k.t + k.dur;
  }
  const hold = Math.max(0, t - end) * FPS;
  if (hold > 0) {
    const d: V3 = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]];
    const k = Math.min(0.12, s.drift * hold * 0.1);
    pos = [pos[0] + d[0] * k, pos[1] + d[1] * k, pos[2] + d[2] * k];
  }
  return { pos, look, fov: s.fov, roll: 0 };
};
/** the narrator's hands at time t: pose keys ease over 6 frames */
export const handsAt = (n: Nar, t: number): Hands => {
  let cur = POSE.rest, prev = POSE.rest, t0 = -1e9;
  for (const q of n.poses) { if (t >= q.t - 2 / FPS) { prev = cur; cur = POSE[q.pose]; t0 = q.t - 2 / FPS; } }
  const u = glide((t - t0) / (6 / FPS));
  const rest: [P2, P2] = [[-0.2, 0.72], [0.2, 0.72]];
  return [0, 1].map((i) => {
    const a = prev[i] ?? rest[i], b = cur[i] ?? rest[i];
    if (!cur[i] && (!prev[i] || u >= 1)) return null;
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u] as P2;
  }) as Hands;
};
