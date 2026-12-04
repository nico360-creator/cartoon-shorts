// Timeline of the 3D parts of "Money Words You Need to Understand": one narrator (EverydayThings narrator, bald,
// sunglasses, NO shirt: a stick man, user 2026-12-04) who uses his arms in every shot (style v3). Every shot is
// timed to a spoken phrase (cues.ts). Camera (CAMERA_MOVES.md): every shot moves; one eased curve per move driving
// position + look together, snaps to its end pose; FOV locked per shot; fast moves (crash / whip) land 0-3 f before
// their word; hard cuts only between places. No lens blur (everything crisp).
import type { Expr } from "./toon";
import { at, partStart, TIMELINE, gridEnd, CUE2 } from "./cues";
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
export const SET = { shop: 0, studio: 1, square: 2, factory: 3, budapest: 4, home: 5, town: 6, cafe: 7, kiosk: 8, bank: 9, snowhill: 10, babylon: 11, control: 12, civic: 13, office: 14, oldeng: 15, rome: 16, pizzeria: 17, hq: 18, trading: 19, amsterdam: 20, coaster: 21, net: 22, ledger: 23, globe: 24, apartment: 25, phoneshop: 26, houses: 27 } as const;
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
  lever: [null, [0.5, 1.38]],
  leverDown: [null, [0.5, 1.02]],
  give: [null, [0.55, 1.1]],
  sad: [[-0.12, 0.78], [0.12, 0.78]],
};
/** a prop card held in one hand: key (cast.ts draws it), hand (0 screen-left, 1 screen-right), width in metres */
export type Held = { key: string; hand: 0 | 1; w: number; t0?: number; t1?: number; rot?: number };
export type PoseKey = { t: number; pose: keyof typeof POSE };
export type Nar = { p: V3; ex?: Expr; ex2?: [number, Expr]; look?: number; poses: PoseKey[]; held?: Held[]; ride?: (t: number) => V3 };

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


// helpers for words 2-8: each part opens on the 2D grid; the first 3D shot starts when the zoom into the circle lands
const G = (p: number) => gridEnd(p);
/** narrator at a set-space point with height (plateaus, carts) */
const NY = (x: number, y: number, z: number, ex: Expr, poses: PoseKey[], more: Partial<Nar> = {}): Nar => ({ p: [x, y, z], ex, poses, ...more });

/** coaster track (kept in sync with sets2.TRACK / coasterX) */
const TRACK = (x: number) => 2.5 + 2.2 * Math.sin(x * 0.45) + 0.35 * x + (x > 9 ? -2.2 * (x - 9) : 0);
const coasterX = (t: number) => -13 + 25 * glide((t - CUE2.risk + 0.4) / 3.6);

// ======================= 2. RECESSION =======================
const W2: Raw[] = [
  S("town", G(2), 36, [0, 28, 32], [0, 0, 0], [M(G(2), 1.7, [1.5, 4.8, 14], [0.4, 1.4, 2], "dive")], N(0.6, 4.5, "smile", [at0(0, "pointUp")])),
  S("town", T(2, "people buy less"), 34, [9, 9, 17], [0, 1.5, -3], [GO([-7, 8, 17], [0, 1.5, -3])], N(0.6, 4.5, "nervous", [at0(0, "shrug")])),
  S("town", T(2, "first whats the"), 38, [-15, 15, 15], [0, 0, -1], [GO([15, 15, 15], [0, 0, -1])], N(0.6, 4.5, "smile", [at0(0, "wide")])),
  S("town", T(2, "heres how it"), 34, [0, 8, 13], [0, 0.7, 0], [GO([2, 5.5, 10], [0, 0.7, -1])], N(0.6, 4.5, "grin", [at0(0, "pointL")])),
  S("cafe", T(2, "you buy coffee"), 32, [0.6, 1.6, 3.4], [-1.2, 1.2, -1.6], [GO([-0.4, 1.55, 2.6], [-1.3, 1.2, -1.6])], N(-1.6, -0.9, "grin", [at0(0, "holdR")], { held: [{ key: "cup", hand: 1, w: 0.26 }] })),
  S("town", T(2, "the workers buy"), 36, [1.5, 3.8, 5.5], [4, 1.4, -4], [GO([6.5, 3.4, 4.0], [6, 1.4, -5])]),
  S("town", T(2, "money goes round"), 40, [0, 22, 7], [0, 0, 0], [GO([3, 19, 5], [0, 0, -0.5])]),
  S("town", T(2, "your spending is"), 32, [1.8, 1.7, 8.6], [0.6, 1.3, 4.5], [GO([0, 1.65, 7.8], [0.6, 1.3, 4.5])], N(0.6, 4.5, "grin", [at0(0, "holdL"), at0(W(2, "income"), "give")], { held: [{ key: "gold", hand: 0, w: 0.2 }] })),
  S("town", T(2, "now something goes"), 34, [-3, 4, 14], [0, 1.5, 0], [GO([-1, 3, 11], [0, 1.5, 0])], N(0.6, 4.5, "nervous", [at0(0, "handsHead")])),
  S("bank", T(2, "maybe a big bank"), 34, [0, 1.9, 7.5], [0, 1.8, -3], [M(T(2, "maybe a big bank"), 0.3, [0, 1.8, 4.2], [0, 1.75, -3], "burst")], N(0, -0.9, "shock", [at0(0, "bothUp")])),
  S("cafe", T(2, "the caf sells"), 34, [2.5, 2.1, 5], [0.6, 1.2, -1], [GO([-1.0, 2.0, 4.6], [0.6, 1.2, -1])], N(1.7, -0.9, "nervous", [at0(0, "shrug")])),
  S("cafe", T(2, "so it cuts"), 30, [-0.4, 1.5, 3.2], [-2.4, 1.1, 0], [GO([-1.2, 1.45, 2.6], [-2.4, 1.1, 0])], N(-2.4, 0, "pained", [at0(0, "carry")], { held: [{ key: "box", hand: 1, w: 0.5 }] })),
  S("town", T(2, "that worker stops"), 36, [9, 3.4, 4.5], [6, 1.4, -5], [GO([4.5, 3.2, 5], [6, 1.4, -5])]),
  S("town", T(2, "the loop feeds"), 40, [0, 18, 10], [0, 0, 0], [GO([0, 13, 7], [0, 0, 0])]),
  S("office", T(2, "how do experts"), 32, [1.0, 1.7, 3.6], [1.4, 1.3, -1.2], [GO([2.4, 1.7, 3.0], [1.2, 1.3, -1.2])], N(2.4, -0.6, "smile", [at0(0, "pointL")], { look: -0.5 })),
  S("control", T(2, "in the us a"), 36, [4, 2.0, 7], [-1, 1.8, -3], [GO([-3, 2.0, 7], [0, 1.8, -3])], N(0.9, 2.4, "stare", [at0(0, "pointL")])),
  S("kiosk", T(2, "the biggest recent"), 32, [3.6, 1.7, 3.8], [0, 1.4, -1], [GO([2.6, 1.6, 2.8], [0.2, 1.4, -1])], N(1.9, 0.2, "stare", [at0(0, "holdL")], { held: [{ key: "paper", hand: 0, w: 0.34 }] })),
  S("kiosk", T(2, "eighteen months"), 30, [0, 1.6, 3.2], [0, 1.5, -0.4], [M(T(2, "eighteen months"), 0.25, [0, 1.5, 1.4], [0, 1.45, -0.4], "burst")], undefined, 0.0015),
  S("factory", T(2, "about seven million"), 34, [3, 2.4, 4], [2, 1.6, -4], [GO([5, 2.2, 3.4], [3, 1.5, -4])], N(5.4, -2.6, "pained", [at0(0, "carry")], { held: [{ key: "box", hand: 1, w: 0.5 }] })),
  S("town", T(2, "and how does"), 34, [1.2, 2.0, 9.2], [0.6, 1.6, 3.5], [M(W(2, "start spending"), 2.6, [0, 13, 17], [0, 1, -2])], N(0.6, 4.5, "laugh", [at0(0, "shrug"), at0(W(2, "grows back"), "bothUp")])),
];

// ======================= 3. INTEREST =======================
const W3: Raw[] = [
  S("bank", G(3), 34, [0, 3.2, 9], [0, 2.4, -3], [GO([1.2, 2.2, 5.0], [0, 1.9, -3])], N(0, -0.9, "smile", [at0(0, "pointUp")])),
  S("bank", T(3, "the borrower pays"), 32, [2.6, 1.7, 3.6], [0, 1.3, -1.5], [GO([-1.6, 1.7, 3.6], [0, 1.3, -1.5])], N(0, -0.9, "grin", [at0(0, "give")], { held: [{ key: "gold", hand: 1, w: 0.22 }] })),
  S("square", T(3, "its like renting"), 34, [2, 1.8, 6.5], [0, 1.4, 1], [GO([-1.5, 1.7, 6], [0, 1.4, 1])], N(0, 1.5, "grin", [at0(0, "carry")], { held: [{ key: "ladder", hand: 1, w: 0.42, rot: 1.25 }] })),
  S("bank", T(3, "how does it work"), 32, [-2.4, 2.0, 4.2], [0, 2.2, -3], [GO([2.4, 2.0, 4.2], [0, 2.2, -3])], N(0, -0.9, "smile", [at0(0, "pointUp")])),
  S("bank", T(3, "borrow one thousand"), 30, [1.2, 1.6, 3.0], [0, 1.4, -1], [GO([0.5, 1.55, 2.4], [0, 1.4, -1])], N(0, -0.9, "grin", [at0(0, "holdR")], { held: [{ key: "cash", hand: 1, w: 0.3 }] })),
  S("bank", T(3, "it works the other"), 36, [-4, 2.6, 4], [-5.5, 1.0, -3.4], [M(T(3, "it works the other"), 0.8, [3.5, 2.6, 2.5], [6.2, 2.0, -4.8], "burst")]),
  S("bank", T(3, "when you save"), 34, [0, 2.8, 7.5], [0, 1.8, -2], [GO([0, 2.4, 5.5], [0, 1.8, -2])], N(-2.2, -0.9, "smile", [at0(0, "holdR"), at0(W(3, "other people"), "pointR")], { held: [{ key: "gold", hand: 1, w: 0.22, t1: W(3, "other people") }] })),
  S("bank", T(3, "the bank earns"), 32, [4.5, 2.2, 1.8], [6.2, 2.0, -4.6], [GO([5.4, 2.1, 0.8], [6.2, 2.0, -4.6])]),
  S("snowhill", T(3, "now the important"), 34, [-6.5, 8.2, 4.5], [-10, 6.8, -2.5], [GO([-7.5, 7.8, 3.0], [-9.5, 6.6, -2.5])], NY(-11, 6.6, -2.0, "grin", [at0(0, "pointR")])),
  S("snowhill", T(3, "its a snowball"), 40, [-6, 9, 14], [-4, 4, -3], [GO([6, 6, 13], [5, 1.5, -3])]),
  S("snowhill", T(3, "at five percent"), 34, [10, 3.5, 7], [5, 2, -3], [GO([12, 3.2, 5], [6, 2, -3])]),
  S("babylon", T(3, "people have argued"), 34, [-2, 8, 14], [0, 3, -8], [GO([-0.6, 1.9, 4.6], [0.8, 1.6, -2.2])], N(-0.6, -0.8, "smile", [at0(0, "pointR")], { look: 0.5 })),
  S("babylon", T(3, "king hammurabi"), 30, [2.6, 1.8, 2.4], [1.6, 1.6, -2.2], [GO([0.4, 1.8, 2.6], [1.6, 1.6, -2.2])], N(-0.6, -0.8, "grin", [at0(0, "pointR")], { look: 0.6 })),
  S("control", T(3, "today central banks"), 36, [0, 3.6, 8], [0, 2.4, -3], [GO([1.6, 2.4, 5.2], [0.5, 2, -3])], N(-0.55, 0.55, "smile", [at0(0, "pointUp")])),
  S("control", T(3, "prices too hot"), 32, [2.2, 2.6, 0.5], [3.4, 3.2, -4.3], [GO([3.0, 2.8, -0.5], [3.4, 3.2, -4.3])]),
  S("control", T(3, "raise rates"), 30, [1.6, 1.6, 3.8], [-0.2, 1.2, 0.3], [M(T(3, "raise rates"), 0.25, [0.6, 1.5, 2.4], [-0.2, 1.2, 0.3], "burst")], N(-0.55, 0.55, "stern", [at0(0, "lever"), at0(W(3, "raise rates") + 0.1, "leverDown")]), 0.0015),
  S("control", T(3, "borrowing costs more"), 34, [-5, 2.4, 3], [-3.5, 3.1, -4.3], [GO([-2.5, 2.6, 2.4], [-3.5, 3.1, -4.3])]),
  S("control", T(3, "economy too cold"), 32, [2.4, 2.6, 0.2], [3.4, 3.2, -4.3], [GO([1.4, 2.4, 2.8], [0.8, 2.0, -2])], N(-0.55, 0.55, "smile", [at0(0, "pointR"), at0(W(3, "lower them"), "lever")])),
];

// ======================= 4. TAXES =======================
const W4: Raw[] = [
  S("civic", G(4), 38, [-2, 3.2, 10.5], [0, 4, -14], [GO([1.5, 3.0, 9.6], [0, 4, -14])], N(0, 0.2, "smile", [at0(0, "pointUp")])),
  S("civic", T(4, "roads"), 40, [-17, 3.2, 9.2], [-14, 2, -4], [GO([15, 3.2, 9.2], [14, 2, -4])]),
  S("civic", T(4, "heres how it"), 34, [-3, 3, 4], [0, 5, -15], [GO([2, 3.5, 3], [0, 5.5, -15])], N(0, 0.2, "smile", [at0(0, "pointUp")])),
  S("civic", T(4, "then money flows"), 42, [0, 22, 18], [0, 0, -2], [GO([-6, 20, 16], [0, 0, -3])]),
  S("office", T(4, "you meet three"), 34, [0, 2.4, 5.5], [0.5, 1.4, -1.5], [GO([1.4, 1.9, 3.8], [1.0, 1.3, -1.2])], N(2.4, -0.6, "grin", [at0(0, "pointUp")])),
  S("office", T(4, "most of it"), 30, [2.2, 1.6, 2.4], [2.2, 1.3, -0.6], [GO([2.8, 1.55, 1.9], [2.3, 1.3, -0.6])], N(2.4, -0.6, "stare", [at0(0, "holdL")], { held: [{ key: "paycheck", hand: 0, w: 0.5 }] })),
  S("office", T(4, "in many countries"), 32, [0.2, 1.6, 2.6], [0.8, 1.15, -1.4], [GO([1.4, 1.6, 2.2], [0.8, 1.15, -1.4])], N(2.4, -0.6, "smile", [at0(0, "pointL")])),
  S("shop", T(4, "two sales tax"), 32, [1.4, 1.6, 2.8], [0.6, 1.2, -0.8], [GO([0.4, 1.55, 2.2], [0.5, 1.2, -0.8])], N(-0.1, 0.1, "smile", [at0(0, "holdL")], { held: [{ key: "candy", hand: 0, w: 0.42 }] })),
  S("houses", T(4, "three property tax"), 36, [3, 2.2, 5.0], [0, 2.2, -4], [GO([-2.5, 2.0, 4.6], [0, 2.2, -4])], N(0.9, 1.4, "smile", [at0(0, "pointL")])),
  S("civic", T(4, "it often pays"), 36, [-14, 2.6, 6.5], [-14, 2.6, -4], [GO([-11, 2.4, 6.0], [-14, 2.6, -4])]),
  S("oldeng", T(4, "governments have taxed"), 36, [-1, 3.0, 9], [0, 4.5, -3], [GO([1.5, 3.2, 7.5], [0, 4.5, -3])], N(-2.2, -1.2, "smile", [at0(0, "pointR")])),
  S("oldeng", T(4, "so people bricked"), 32, [0, 4.0, 5], [0, 4.4, -3], [M(T(4, "so people bricked"), 0.3, [0.5, 4.2, 2.6], [0, 4.6, -3], "burst")], undefined, 0.0015),
  S("rome", T(4, "ancient rome"), 34, [0.5, 1.9, 5], [0, 1.0, -3], [GO([-1.5, 1.8, 4.2], [0, 1.0, -3])], N(1.5, -1.0, "pained", [at0(0, "handsHead")])),
  S("rome", T(4, "tanners used"), 32, [-2.6, 1.6, 2.6], [-4, 0.8, -1], [GO([-3.4, 1.5, 2.0], [-4, 0.8, -1])]),
  S("office", T(4, "and in seventeen"), 32, [-1.2, 1.7, 4.4], [-2.8, 1.0, 0.8], [GO([-1.8, 1.6, 3.6], [-2.6, 1.1, 1.0])], N(-1.7, 1.9, "smile", [at0(0, "holdR")], { held: [{ key: "scroll", hand: 1, w: 0.3 }] })),
];

// ======================= 5. STOCKS =======================
const W5: Raw[] = [
  S("hq", G(5), 38, [6, 3.6, 15], [-1.5, 4.5, -8], [GO([2.5, 2.2, 10], [-1.5, 3.4, -6])], N(-1, 2.2, "smile", [at0(0, "pointUp")])),
  S("pizzeria", T(5, "one piece is called"), 34, [3.6, 2.4, 4.4], [1, 1.2, -1.7], [GO([2.0, 2.2, 3.6], [1, 1.1, -1.7])], N(2.6, -0.5, "grin", [at0(0, "pointL")])),
  S("pizzeria", T(5, "cut it into"), 30, [-0.6, 2.4, 1.2], [0.9, 1.05, -1.7], [GO([2.2, 2.4, 1.0], [0.9, 1.05, -1.7])]),
  S("pizzeria", T(5, "own one slice"), 32, [2.6, 1.8, 2.8], [1.6, 1.3, -1.3], [GO([1.8, 1.7, 2.4], [1.6, 1.3, -1.3])], N(2.6, -0.5, "laugh", [at0(0, "pointL")])),
  S("hq", T(5, "how does it work"), 38, [-8, 4, 12], [2, 5, -8], [GO([2, 4, 12], [8, 4, -8])], N(-1, 2.2, "smile", [at0(0, "pointR")])),
  S("hq", T(5, "instead of borrowing"), 34, [3, 2.0, 7], [-1, 1.6, 2.2], [GO([1.4, 1.9, 6], [-1, 1.5, 2.2])], N(-1, 2.2, "grin", [at0(0, "holdR")], { held: [{ key: "share", hand: 1, w: 0.36 }] })),
  S("trading", T(5, "people buy shares"), 38, [4, 2.3, 9], [-0.5, 2.2, -3], [GO([-3, 2.2, 8.5], [0, 2.2, -3])], N(1.5, 3.2, "smile", [at0(0, "pointUp")])),
  S("trading", T(5, "one the shares"), 32, [0, 3.6, 4], [-1.5, 4.6, -4.8], [GO([-2, 3.8, 3], [-1.5, 4.6, -4.8])], N(1.5, 3.2, "grin", [at0(0, "pointUp")])),
  S("pizzeria", T(5, "two dividends"), 32, [1.0, 1.7, 3.2], [2.2, 1.3, -0.8], [GO([2.6, 1.6, 2.8], [2.4, 1.3, -0.8])], N(2.6, -0.5, "laugh", [at0(0, "holdBoth")], { held: [{ key: "gold", hand: 0, w: 0.2 }, { key: "gold", hand: 1, w: 0.2 }] })),
  S("trading", T(5, "where are shares"), 40, [0, 5, 13], [0, 2, -3], [GO([0, 2.6, 10], [0, 2.1, -3])], N(1.5, 3.2, "smile", [at0(0, "shrug")])),
  S("trading", T(5, "more buyers than"), 32, [-1, 3.2, 3.8], [-1.5, 4.6, -4.8], [GO([0.4, 3.2, 3.4], [-1.5, 4.6, -4.8])]),
  S("trading", T(5, "thats why prices"), 30, [0, 2.0, 1.2], [0, 2.0, -4.8], [GO([2, 2.0, 1.2], [2, 2.0, -4.8])]),
  S("amsterdam", T(5, "it started in"), 38, [-8, 9, 14], [0, 4, -2], [GO([-6, 2.6, 9], [0, 3.5, -1])], N(-2, 3.0, "smile", [at0(0, "pointR")])),
  S("amsterdam", T(5, "the dutch east"), 40, [-10, 3.2, 4.0], [2, 4.5, 10], [GO([-7, 3.0, 3.6], [3, 4.5, 10])], N(-6.0, 2.6, "grin", [at0(0, "pointR")], { look: 0.6 })),
  S("coaster", T(5, "the risk"), 40, [-7, 5, 13], [-5, 3, -2], [GO([5, 5, 13], [6, 3, -2])], NY(0, 0, -2, "laugh", [at0(0, "bothUp")], { ride: (t) => { const x = coasterX(t); return [x, TRACK(x) + 0.45, -1.9]; } })),
  S("coaster", T(5, "a rollercoaster"), 36, [16, 4, 10], [8, 3, -2], [GO([13, 3, 8], [9, 1, -2])], NY(0, 0, -2, "shock", [at0(0, "handsHead")], { ride: (t) => { const x = coasterX(t); return [x, TRACK(x) + 0.45, -1.9]; } })),
];

// ======================= 6. CRYPTO =======================
const W6: Raw[] = [
  S("net", G(6), 36, [0, 4, 13], [0, 2.2, -2], [GO([1.4, 2.4, 9], [0, 2, -2])], N(0, 1.8, "smile", [at0(0, "pointUp")])),
  S("ledger", T(6, "its kept safe"), 36, [-1.5, 4.5, 6], [-3.5, 0.6, -2], [GO([-5, 4.0, 5], [-3.5, 0.6, -2])], N(-2.4, 1.8, "smile", [at0(0, "pointL")])),
  S("net", T(6, "normally when you"), 38, [0, 5, 12], [0, 2.6, -2], [GO([-2, 4.4, 11], [0, 2.6, -2])], N(0, 1.8, "smile", [at0(0, "shrug")])),
  S("net", T(6, "it checks you"), 32, [1.6, 2.6, 3.2], [0, 2.2, -3], [GO([-1.4, 2.6, 3.0], [0, 2.2, -3])]),
  S("net", T(6, "crypto replaces"), 36, [0, 3, 9], [0, 2, -2], [GO([0, 2.4, 6.5], [0, 2, -2])], N(0, 1.8, "laugh", [at0(0, "bothUp")])),
  S("ledger", T(6, "heres how it"), 32, [-2.2, 3.4, 2.4], [-3.5, 0.4, -2], [GO([-4.4, 3.2, 2.0], [-3.5, 0.4, -2])]),
  S("globe", T(6, "thousands of computers"), 40, [-14, 14, 14], [0, 0, 0], [GO([14, 14, 14], [0, 0, 0])]),
  S("globe", T(6, "when you send"), 34, [3, 3, 11], [0, 1, 2], [GO([-2, 2.8, 10], [0, 1, 2])], N(0.5, 6.2, "grin", [at0(0, "pointL")])),
  S("ledger", T(6, "then the payment"), 36, [3, 3, 7], [2.5, 0.6, 1.2], [GO([5, 2.6, 6], [4, 0.6, 1.2])], N(-1.6, 2.0, "smile", [at0(0, "pointR")])),
  S("ledger", T(6, "a blockchain"), 34, [7, 1.6, 4.4], [2, 0.6, 1.2], [GO([0, 1.6, 4.6], [3.5, 0.6, 1.2])]),
  S("globe", T(6, "to cheat"), 36, [0, 8, 12], [0, 0.5, 0], [GO([3, 6, 9], [0, 0.5, 0])], N(0.5, 6.2, "shock", [at0(0, "handsHead")])),
  S("ledger", T(6, "and what proves"), 32, [4.4, 1.8, 2.4], [4.6, 1.2, -2.6], [GO([3.0, 1.7, 2.0], [4.6, 1.1, -2.6])], N(3.4, -1.2, "grin", [at0(0, "holdL")], { held: [{ key: "key", hand: 0, w: 0.32 }] })),
  S("net", T(6, "the first crypto"), 34, [-3, 1.8, 6.5], [0, 1.5, -1], [GO([3, 1.8, 6.5], [0, 1.5, -1])], N(0, 1.8, "smile", [at0(0, "holdR")], { held: [{ key: "btc", hand: 1, w: 0.28 }] })),
  S("apartment", T(6, "in two thousand ten"), 32, [0.4, 1.6, 2.8], [0.6, 1.3, -2.4], [GO([1.4, 1.55, 2.3], [0.7, 1.3, -2.4])], N(1.1, -1.8, "grin", [at0(0, "carry")], { held: [{ key: "pizzas", hand: 1, w: 0.5 }] })),
  S("apartment", T(6, "years later"), 30, [1.1, 1.6, 2.2], [1.1, 1.4, -1.8], [M(T(6, "years later"), 0.25, [1.1, 1.5, 0.4], [1.1, 1.45, -1.8], "burst")], N(1.1, -1.8, "shock", [at0(0, "handsHead")])),
  S("trading", T(6, "two warnings"), 36, [2, 3, 7], [-1, 4, -4.8], [GO([-2, 3, 6], [-1, 4, -4.8])], N(1.5, 3.2, "nervous", [at0(0, "shrug")])),
  S("ledger", T(6, "and if you lose"), 32, [4.0, 1.8, 2.6], [4.8, 1.0, -2.6], [GO([3.4, 1.6, 1.8], [4.8, 1.0, -2.6])], N(3.4, -1.2, "pained", [at0(0, "handsHead")])),
];

// ======================= 7. DEBT =======================
const W7: Raw[] = [
  S("bank", G(7), 34, [0, 3, 8.5], [0, 2, -3], [GO([-1.2, 2.0, 4.6], [0, 1.6, -2])], N(0, -0.9, "nervous", [at0(0, "holdR")], { held: [{ key: "iou", hand: 1, w: 0.36 }] })),
  S("bank", T(7, "how does it work"), 34, [0, 2.3, 5], [0, 1.4, -1.8], [GO([0.5, 2.2, 4.2], [0, 1.4, -1.8])], N(2.6, -0.9, "smile", [at0(0, "pointL")])),
  S("bank", T(7, "you pay in pieces"), 32, [-2.4, 1.8, 3.4], [-1, 1.4, -1.4], [GO([-1.2, 1.7, 2.8], [-0.6, 1.4, -1.4])], N(0, -0.9, "smile", [at0(0, "give")], { held: [{ key: "gold", hand: 1, w: 0.2 }] })),
  S("civic", T(7, "debt can help"), 40, [0, 8, 9], [0, 2.5, -6], [GO([3, 6, 9], [0, 2.5, -6])], N(0, 0.2, "grin", [at0(0, "wide")])),
  S("phoneshop", T(7, "but debt can also"), 34, [0.2, 2.0, 4.8], [0.4, 1.3, -1.6], [GO([1.4, 1.8, 3.8], [0.6, 1.2, -1.4])], N(0.6, -1.1, "grin", [at0(0, "pointUp")])),
  S("phoneshop", T(7, "meet the credit card"), 30, [1.0, 1.6, 2.4], [0.6, 1.3, -1.1], [M(T(7, "meet the credit card"), 0.3, [0.9, 1.5, 1.4], [0.7, 1.3, -1.1], "burst")], N(0.6, -1.1, "grin", [at0(0, "holdR")], { held: [{ key: "card", hand: 1, w: 0.26 }] })),
  S("phoneshop", T(7, "pay the full bill"), 32, [-1.4, 1.7, 3.2], [0.6, 1.2, -1.2], [GO([0.4, 1.7, 3.0], [0.6, 1.2, -1.2])], N(0.6, -1.1, "smile", [at0(0, "holdR"), at0(W(7, "leave some unpaid"), "holdBoth")], { held: [{ key: "card", hand: 1, w: 0.26 }] })),
  S("snowhill", T(7, "and that interest compounds"), 40, [3, 5.5, 12], [0, 3, -3], [GO([8, 3.2, 9.5], [6, 1.6, -3])], N(9.5, -1.5, "shock", [at0(0, "handsHead")])),
  S("phoneshop", T(7, "pay only the small"), 32, [0.0, 1.6, 2.8], [0.6, 1.3, -1.1], [GO([1.2, 1.6, 2.6], [0.6, 1.3, -1.1])], N(0.6, -1.1, "nervous", [at0(0, "holdR")], { held: [{ key: "phone", hand: 1, w: 0.18 }] })),
  S("bank", T(7, "lenders also keep"), 32, [1.6, 3.2, 1.4], [3.2, 3.9, -4.9], [GO([3.6, 3.4, 0.8], [3.2, 3.9, -4.9])]),
  S("bank", T(7, "a good score"), 32, [2.2, 1.9, 3.6], [1.6, 1.8, -2.4], [GO([0.8, 1.8, 3.4], [1.6, 1.8, -2.4])], N(1.6, -0.9, "laugh", [at0(0, "pointUp")])),
  S("civic", T(7, "companies and whole"), 36, [0, 6, 9], [0, 6, -15], [GO([0.6, 2.4, 6], [0, 4, -15])], N(0, 0.2, "smile", [at0(0, "holdR")], { held: [{ key: "iou", hand: 1, w: 0.36 }] })),
];

// ======================= 8. MORTGAGE =======================
const W8: Raw[] = [
  S("houses", G(8), 36, [0, 6, 14], [0, 2.4, -4], [GO([1.4, 2.4, 9], [0, 2.2, -4])], N(0, 1.6, "smile", [at0(0, "pointUp")])),
  S("houses", T(8, "if you dont"), 32, [-2.4, 2.0, 4.2], [0, 2.2, -4], [GO([2.4, 2.0, 4.2], [0, 2.2, -4])], N(0.9, 1.4, "nervous", [at0(0, "pointL")])),
  S("houses", T(8, "how does it work"), 40, [-16, 3.0, 9], [-16, 2, -4], [GO([12, 3.0, 9], [12, 2, -4])]),
  S("houses", T(8, "step one"), 32, [1.6, 1.7, 4.2], [0.3, 1.3, 1.4], [GO([0.6, 1.6, 3.6], [0.2, 1.3, 1.4])], N(0, 1.4, "grin", [at0(0, "holdR")], { held: [{ key: "cash", hand: 1, w: 0.3 }] })),
  S("bank", T(8, "step two"), 32, [0, 2.4, 5], [0, 1.6, -1.8], [GO([1.2, 2.0, 3.6], [0, 1.6, -1.8])], N(0, -0.9, "grin", [at0(0, "holdBoth")], { held: [{ key: "contract", hand: 1, w: 0.36 }] })),
  S("houses", T(8, "step three"), 38, [-15, 3.4, 9.5], [-15, 1.0, 2.9], [GO([15, 3.4, 9.5], [15, 1.0, 2.9], "glide")]),
  S("houses", T(8, "the house is the"), 36, [1.5, 2.6, 7.5], [0, 2.6, -4], [GO([-0.5, 2.4, 6.4], [0, 2.6, -4])], N(-1.4, 0.4, "smile", [at0(0, "pointR")])),
  S("houses", T(8, "stop paying"), 32, [0, 2.4, 3.6], [0, 2.4, -4], [M(T(8, "stop paying"), 0.3, [0, 2.4, 4.2], [0, 2.7, -4], "burst")], N(-1.4, 0.4, "shock", [at0(0, "handsHead")])),
  S("houses", T(8, "now look inside"), 32, [-0.4, 1.7, 4.4], [0.4, 1.5, 1.2], [GO([0.6, 1.7, 3.8], [0.6, 1.5, 1.2])], N(-0.6, 1.4, "smile", [at0(0, "pointR")])),
  S("houses", T(8, "until the last"), 32, [1.4, 1.7, 4.2], [0, 1.4, 1.4], [GO([0.4, 1.6, 3.2], [0, 1.4, 1.4])], N(0, 1.4, "laugh", [at0(0, "holdR"), at0(W(8, "fully yours"), "bothUp")], { held: [{ key: "housekey", hand: 1, w: 0.26 }] })),
  S("oldeng", T(8, "and the word itself"), 34, [-1, 2.2, 6], [-1.5, 2.0, -2], [GO([0.4, 2.0, 4.8], [-1.6, 1.8, -2])], N(-2.0, -1.0, "smile", [at0(0, "holdR")], { held: [{ key: "scroll", hand: 1, w: 0.3 }] })),
  S("houses", T(8, "because the deal"), 34, [0, 2.0, 5.5], [0, 2.0, -2], [GO([0, 6, 13], [0, 2.2, -4])], N(0, 1.4, "laugh", [at0(0, "bothUp")])),
];

const RAW: Raw[] = [...W1, ...W2, ...W3, ...W4, ...W5, ...W6, ...W7, ...W8];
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
/** part index of a frame (1..9) */
export const partAtF = (f: number) => { let p = 1; for (let k = 1; k < PART_STARTS.length - 1; k++) if (f >= PART_STARTS[k]) p = k; return p; };
/** the grid covers the 3D frame from the part start until its zoom has landed (parts 2-8), and the whole outro (9) */
export const gridCovers = (f: number) => { const p = partAtF(f); if (p >= 9) return true; if (p < 2) return false; return f < Math.round(gridEnd(p) * FPS) - 1; };
export const layersAt = (f: number): { id: number; alpha: number }[] => (gridCovers(f) ? [] : [{ id: shotAt(f).id, alpha: 1 }]);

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
