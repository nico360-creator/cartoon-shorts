// Our cast as cards in the 3D space world of "Ways the Universe Can End": the astronaut crew (bean heads in bubble
// helmets), three guest physicists in lab coats, plus effect cards (steam, sparks, icons, flames, crosses).
// Cards and effects live on the NOINK layer.
import * as THREE from "three";
import { INK, Pen, bodyFront, bodySide, fxContact, fxShadow, Outfit, Expr, FrontOpts, SideOpts, fxSparkle, fxBoard } from "./toon";
import { fxQuestion, fxBang, fxCross, fxTick, text } from "./fx";
import { FPS, SHOTS, V3, smooth, clamp01, hh, SX, SET, SIDE, SetName } from "./story";
import { expandAt, ballAt, crunchR, CRUNCH_C, chainDeckX, HOLE_C, holeK, ATOM_C, fadeK, bubbleR } from "./curves";
import { fxIcon, fxSteam, fxGear, fxThermo, fxPush, fxFlame, fxGhost, fxSnail, fxSpark, fxMap, fxRing, fxFrost, fxShiver, fxEquals, fxStarBurst } from "./spacefx";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1440; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean; yaw?: number; mirror?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };


const q = (v: number, n = 120) => Math.round(v * n) / n;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" | "night" | "space" = "space";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];
const SWAPS: Record<number, number[]> = {};
const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden" | "night" | "space", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.3, 0.32, 0.45], space: [0.3, 0.3, 0.48] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day" || LNAME === "space") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};


/** one person card + their ground shadow */
const put = (out: Stage, cam: CamInfo, i: number, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, t: number, sc = 1, shadow = true) => {
  if (Math.hypot(x - cam.pos.x, z - cam.pos.z) < 0.6) return;
  out.places.push(person(cam, { i, o, okey }, x, y, z, { side: false, mirror: false }, { blink: lidAt(t, i), ...fo }, {}, sc));
  if (shadow) blob(out, x, y, z, sc);
};
/** a walking side-view person (feet on y), facing their walk direction dx (+1 / -1 in world x) */
const putSide = (out: Stage, cam: CamInfo, i: number, o: Outfit, okey: string, x: number, y: number, z: number, dx: number, so: SideOpts, t: number, sc = 1) => {
  const view = { side: true, mirror: dx * cam.right.x < 0 };
  out.places.push(person(cam, { i, o, okey }, x, y, z, view, {}, { blink: lidAt(t, i), ...so }, sc));
  blob(out, x, y, z, sc);
};
const spark = (out: Stage, k: number, x: number, y: number, z: number, w: number, yaw?: number) =>
  out.fx.push({ key: "spk" + k, cw: 200, ch: 200, draw: (p) => fxSparkle(p, k), x, y, z, w, h: w, yaw });
/** pop-in scale (overshoot) for something appearing at t0 */
const popK = (t: number, t0: number) => {
  const u = clamp01((t - t0 + 0.02) / 0.22);
  return Math.max(0.05, Math.min(1.15, u < 1 ? (Math.sin(u * Math.PI * 0.75) / Math.sin(Math.PI * 0.75)) * (1 + 0.15 * Math.sin(u * Math.PI)) : 1));
};
/** a text board that pops in at t0 (scale overshoot), centre at (x, y, z), width w */
const board = (out: Stage, text: string, x: number, y: number, z: number, w: number, t: number, t0: number, yaw?: number, bg?: string, fg?: string) => {
  if (t < t0 - 0.02) return;
  const s = popK(t, t0);
  out.fx.push({ key: "board" + text + (bg ?? ""), cw: 600, ch: 300, draw: (p) => fxBoard(p, text, bg, fg), x, y, z, w: w * s, h: (w / 2) * s, yaw });
};
/** a card that pops in at t0: draw at cw x ch, world width w */
const pop = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, t: number, t0: number, rot = 0) => {
  if (t < t0 - 0.02) return;
  const s = popK(t, t0);
  out.fx.push({ key, cw, ch, draw, x, y, z, w: w * s, h: (w * ch / cw) * s, rot });
};
export type Stage = { places: Place[]; fx: FxPlace[] };
const q2 = (v: number) => Math.round(v * 30) / 30;
const card = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, mirror = false, rot = 0) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h: (w * ch) / cw, mirror, rot });


// ---------------- the crew ----------------
const SUITS = ["#f08a2c", "#2fa89a", "#7b5ac9", "#f2c230", "#d8453c", "#3f6fb5"];
const SKINS = ["#f0d2b4", "#8f5c3e", "#f5c9a0", "#5e3a28", "#ecd0b6", "#c99067"];
const HAIRS = ["#6b4a2a", "#1d1a1c", "#e0b050", "#1d1a1c", "#a8432e", "#2a201a"];
/** astronaut v (0..5): own suit colour, white helmet ring, badge; 4 = young cadet (kid build), 5 = glasses */
const ASTRO = (v: number): Outfit => ({ jacket: SUITS[v % 6], pants: mulHex(SUITS[v % 6], 0.78), boots: "#f4f6fb", skin: SKINS[v % 6], hat: "hair",
  hair: HAIRS[v % 6], helmet: "#f4f6fb", badge: ["#ffd23e", "#ffffff", "#ffd23e", "#e0453c", "#ffffff", "#ffd23e"][v % 6], build: v === 4 ? "kid" : undefined, glasses: v === 5 });
/** a physicist in a lab coat (guest cards for Caldwell / Kamionkowski / Weinberg, Hawking, Dyson, Penrose) */
const PHYS = (v: number): Outfit => ({ jacket: "#f4f6f8", pants: ["#3b3f52", "#5a4a3a", "#2f3440"][v % 3], boots: "#1d1b22", buttons: "#b8c0cc",
  skin: ["#f0d2b4", "#ecd0b6", "#c99067"][v % 3], hat: "hair", hair: ["#8a8a8a", "#2a201a", "#6b4a2a"][v % 3], glasses: v !== 1, moustache: v === 2 ? "#6b4a2a" : undefined });
function mulHex(c: string, k: number) { const n = parseInt(c.slice(1), 16); const ch = (v: number) => Math.round(v * k).toString(16).padStart(2, "0"); return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`; }

type Slot = [number, number]; // x, z relative to the deck centre
/** crew spots on the deck, front row first */
const DECK: Slot[] = [[-1.9, 0.7], [-0.6, 1.2], [0.7, 1.0], [1.9, 0.6], [-2.9, -0.3], [2.9, -0.4]];
type Face = (i: number) => FrontOpts;
/** the crew standing on a deck centred at (x0, y0, z0); n people, faces per person, optional slots */
const crew = (out: Stage, cam: CamInfo, t: number, x0: number, z0: number, n: number, face: Face, slots: Slot[] = DECK, y0 = 0.02, who: number[] = [0, 1, 2, 3, 4, 5]) => {
  for (let k = 0; k < n && k < slots.length; k++) {
    const v = who[k % who.length], [dx, dz] = slots[k];
    put(out, cam, 10 + v, ASTRO(v), "astro" + v, x0 + dx, y0, z0 + dz, { mode: "stand", ...face(k) }, t, v === 4 ? 1.12 : 1);
  }
};
/** floating astronauts with little jet flames under their boots */
const floaters = (out: Stage, cam: CamInfo, t: number, spots: V3[], face: Face, who: number[] = [0, 1, 2, 3]) => {
  spots.forEach(([x, y, z], k) => {
    const v = who[k % who.length], bob = Math.sin(t * 1.6 + k * 1.3) * 0.12;
    put(out, cam, 10 + v, ASTRO(v), "astro" + v, x, y + bob, z, { mode: "stand", ...face(k) }, t, v === 4 ? 1.12 : 1, false);
    const fk = Math.round((Math.sin(t * 25 + k) * 0.5 + 0.5) * 3) / 3;
    out.fx.push({ key: "flame" + fk, cw: 200, ch: 300, draw: (p) => fxFlame(p, fk), x, y: y + bob - 0.2, z: z + 0.02, w: 0.35, h: 0.52 });
  });
};
/** expression helpers */
const at = (t: number, t0: number) => t >= t0 - LEAD;
const F = (expr: Expr, extra: Partial<FrontOpts> = {}): FrontOpts => ({ expr, ...extra });
/** someone looking around: eyes drift */
const lookAt = (k: number, t: number) => Math.sin(t * 0.7 + k * 2.1) * 0.5;
const sparkle = (out: Stage, k: number, x: number, y: number, z: number, w: number) =>
  out.fx.push({ key: "spk" + k, cw: 200, ch: 200, draw: (p) => fxSparkle(p, k), x, y, z, w, h: w });

// ---------------- the stage: what is on the deck / in the set at time t ----------------
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS, t0 = s.a / FPS;
  LNAME = "space";
  findSun(cam, SUN);
  const place = s.place, ox = SX(SET[place]);
  const fn = STAGES[place];
  fn(out, cam, t, t0, ox);
  return out;
};
type StageFn = (out: Stage, cam: CamInfo, t: number, t0: number, ox: number) => void;
const near = (t0: number, x: number) => Math.abs(t0 - x) < 0.05;

const intro: StageFn = (out, cam, t, t0, ox) => {
  if (near(t0, 0)) { // the cold open: the universe is going to end
    crew(out, cam, t, ox, 0, 5, (k) => at(t, 1.4) && !at(t, 7.1) ? F(k % 2 ? "shock" : "nervous") : at(t, 7.1) ? F(k === 2 ? "stare" : "nervous", { look: -0.4 }) : F(k % 2 ? "smile" : "grin"));
    if (at(t, 8.7)) pop(out, "q", 200, 300, fxQuestion, ox + 0.7, 2.75, 1.0, 0.45, t, 8.7);
  } else if (near(t0, 9.85) || near(t0, 391.2)) { // the galaxies drift apart, the crew small on the deck
    crew(out, cam, t, ox, 0, 6, (k) => F(at(t, t0 + 4) ? (k % 2 ? "shock" : "grin") : "stare", { look: lookAt(k, t) }));
  } else if (near(t0, 15.45)) { // how does it end?
    crew(out, cam, t, ox, 0, 5, (k) => at(t, 18.4) ? F(k % 2 ? "grin" : "smile") : at(t, 16.7) ? F("shock") : F("stare"));
    if (at(t, 16.6) && !at(t, 18.4)) for (const [x, k] of [[-1.2, 0], [1.4, 1]] as const) pop(out, "q" + k, 200, 300, fxQuestion, ox + x, 2.6, 1.2, 0.4, t, 16.6 + k * 0.1);
  } else if (near(t0, 20.2)) { // the seven endings pop up in a row
    const T = [20.5, 22.0, 23.4, 25.1, 26.4, 28.1, 29.8];
    T.forEach((tk, k) => pop(out, "icon" + k, 300, 380, (p) => fxIcon(p, k), ox - 3.6 + k * 1.2, 3.05, -1.4, 1.08, t, tk));
    crew(out, cam, t, ox, 0, 6, (k) => F(k % 3 === 1 ? "shock" : "grin", { look: (k - 2.5) * -0.15 }), [[-3.6, 0.9], [-2.0, 1.2], [-0.4, 0.9], [1.2, 1.2], [2.8, 0.9], [4.0, 0.4]]);
  } else if (near(t0, 32.2)) { // dark energy pushes everything apart
    const e = expandAt(t);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.2, r = 46 * e;
      out.fx.push({ key: "push", cw: 400, ch: 200, draw: fxPush, x: ox + Math.cos(a) * r, y: 6 + Math.sin(a) * r * 0.6, z: -150, w: 18, h: 9, rot: Math.atan2(Math.sin(a) * 0.6, Math.cos(a)) });
    }
    crew(out, cam, t, ox, 0, 5, (k) => F(at(t, 34.4) ? (k % 2 ? "shock" : "stare") : "stare", { look: lookAt(k, t) }));
  } else if (near(t0, 38.9)) { // nobody knows what it is
    crew(out, cam, t, ox, 0, 5, (k) => at(t, 41.0) ? F(k % 2 ? "grin" : "smile") : F("nervous", { wave: k === 1 ? 1 : undefined }));
    if (!at(t, 41.0)) for (const [x, k] of [[-1.0, 0], [0.8, 1], [1.9, 2]] as const) pop(out, "q" + k, 200, 300, fxQuestion, ox + x, 2.55, 1.0, 0.35, t, 39.4 + k * 0.15);
  } else if (near(t0, 44.8)) { // let's go: thrusters on
    crew(out, cam, t, ox, 0, 6, (k) => F(k % 2 ? "laugh" : "grin", { wave: (k + Math.floor(t * 4)) % 2 }));
    flames(out, ox, 0, t, 1.4);
  } else if (near(t0, 400.0)) { // we don't know yet
    crew(out, cam, t, ox, 0, 5, (k) => at(t, 402.6) ? F(k % 2 ? "grin" : "laugh") : at(t, 401.2) ? F("nervous", { wave: k === 2 ? 1 : undefined }) : F("stare"));
    if (at(t, 401.2) && !at(t, 402.6)) pop(out, "q", 200, 300, fxQuestion, ox + 0.7, 2.6, 1.0, 0.45, t, 401.2);
  } else { // the goodbye: everyone waves
    crew(out, cam, t, ox, 0, 6, (k) => F(k % 2 ? "laugh" : "grin", { wave: (k + Math.floor(t * 3)) % 2 }));
    flames(out, ox, 0, t, 1);
  }
};
/** thruster flames under a deck (three thrusters, like world.ts) */
const flames = (out: Stage, x0: number, z0: number, t: number, s: number) => {
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5, fk = Math.round((Math.sin(t * 22 + i) * 0.5 + 0.5) * 3) / 3;
    out.fx.push({ key: "flame" + fk, cw: 200, ch: 300, draw: (p) => fxFlame(p, fk), x: x0 + Math.cos(a) * 2.2, y: -1.25 - 0.7 * s, z: z0 + Math.sin(a) * 2.2, w: 0.7 * s, h: 1.05 * s });
  }
};

const heat: StageFn = (out, cam, t, t0, ox) => {
  if (near(t0, 48.0) || near(t0, 75.1) || near(t0, 369.3)) { // the wide view: the stars (burning out from 76 s)
    const cold = at(t, t0 > 300 ? 371 : 82.6);
    crew(out, cam, t, ox, 0, 5, (k) => cold ? F(k % 2 ? "nervous" : "pained", { tilt: Math.sin(t * 30 + k) * 3 }) : F(t0 < 50 ? (k % 2 ? "shock" : "stare") : "stare", { look: lookAt(k, t) }));
    if (cold) for (let k = 0; k < 4; k++) card(out, "frost", 160, 160, fxFrost, ox - 2.4 + k * 1.5 + hh(k, 2) * 0.4, 0.3 + hh(k, 3) * 2.2, 1.6, 0.3);
  } else if (near(t0, 52.0)) { // the cup of coffee cools; nothing flows; no engine
    const n = at(t, 56.2) ? 0 : at(t, 55.5) ? 1 : at(t, 54.9) ? 2 : 3, wob = Math.round(((t * 1.5) % 1) * 6) / 6;
    if (n) card(out, "steam" + n + wob, 200, 240, (p) => fxSteam(p, n, wob), ox + 1.6, 1.62, -0.3, 0.7);
    const lv = 1 - clamp01((t - 54.7) / 1.8);
    crew(out, cam, t, ox, 0, 4, (k) => at(t, 60.3) ? F("nervous") : at(t, 57.4) ? F("stare") : F(k === 0 ? "grin" : "smile", { look: 0.5 }),
      [[0.3, 0.3], [-0.9, -0.3], [2.9, -0.5], [3.4, 0.6]]);
    card(out, "thermo" + Math.round(lv * 10), 140, 400, (p) => fxThermo(p, lv), ox + 0.72, 1.15, 0.45, 0.22);
    if (at(t, 60.3)) { pop(out, "gear", 240, 240, (p) => fxGear(p, 0.2, false), ox + 2.4, 2.35, 0.2, 0.6, t, 60.3); pop(out, "gx", 300, 300, fxCross, ox + 2.4, 2.35, 0.25, 0.7, t, 60.9); }
  } else if (near(t0, 62.2)) { // the entropy box mixes
    crew(out, cam, t, ox, 0, 4, (k) => at(t, 73.8) ? F(k % 2 ? "dazed" : "stare") : at(t, 70.7) ? F("stern") : at(t, 66.4) ? F(k % 2 ? "shock" : "stare", { look: 0.6 }) : F("smile", { look: 0.6 }),
      [[-3.7, 0.2], [0.2, 0.3], [1.1, -0.4], [-4.4, -0.8]]);
  } else { // 86.6: is it certain? no.
    crew(out, cam, t, ox, 0, 5, (k) => at(t, 89.4) ? F(k % 2 ? "stare" : "smile") : at(t, 88.2) ? F("stern") : F("nervous", { look: lookAt(k, t) }));
    if (at(t, 87.1) && !at(t, 88.2)) pop(out, "q", 200, 300, fxQuestion, ox + 0.4, 2.6, 1.0, 0.45, t, 87.1);
    if (at(t, 88.2) && !at(t, 89.4)) pop(out, "nox", 300, 300, fxCross, ox + 0.2, 2.5, 1.2, 0.9, t, 88.2);
    if (at(t, 92.3)) pop(out, "icon0", 300, 380, (p) => fxIcon(p, 0), ox + 0.1, 2.75, 0.2, 0.8, t, 92.3);
  }
};

const MOON_Y = (x: number, z: number) => Math.sqrt(Math.max(0, 1600 - x * x - (z + 4) * (z + 4))) - 40;
const crunch: StageFn = (out, cam, t, t0, ox) => {
  if (near(t0, 94.6)) {
    crew(out, cam, t, ox, 0, 5, (k) => F(k % 2 ? "shock" : "stare", { look: lookAt(k, t) }));
  } else if (near(t0, 98.3)) { // throw a ball up: it slows, stops, falls back
    const [bx, by, bz] = ballAt(t);
    crew(out, cam, t, ox, 0, 4, (k) => k === 0 ? F(at(t, 103.4) ? "shock" : "grin", { wave: t > 98.7 && t < 99.4 ? 1 : undefined }) : F(at(t, 103.4) ? "shock" : "stare"),
      [[0.45, 0.4], [-1.0, 0.8], [-2.2, 0.2], [1.8, -0.5]]);
    void bx; void by; void bz;
    if (at(t, 103.5) && t < 104.6) pop(out, "burst", 400, 400, (p) => fxStarBurst(p, "#ffd23e"), ox + 1.05, 0.35, 0.6, 0.6, t, 103.5);
  } else if (near(t0, 104.9)) { // the shell grows, slows, stops, turns: dark energy weakens, gravity wins
    const R = crunchR(t), inward = at(t, 108.9);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.3, r = R * 0.75;
      out.fx.push({ key: inward ? "pull" : "push", cw: 400, ch: 200, draw: inward ? (p) => { p.g.save(); p.g.translate(400, 0); p.g.scale(-1, 1); fxPush(p); p.g.restore(); } : fxPush,
        x: ox + CRUNCH_C[0] + Math.cos(a) * r, y: CRUNCH_C[1] + Math.sin(a) * r * 0.6, z: CRUNCH_C[2], w: 7, h: 3.5, rot: Math.atan2(Math.sin(a) * 0.6, Math.cos(a)) });
    }
    crew(out, cam, t, ox, 0, 5, (k) => F(at(t, 112.2) ? "shock" : "stare", { look: lookAt(k, t) }));
  } else if (near(t0, 115.3) || near(t0, 374.3)) { // everything falls in: crashes, one hot point
    floaters(out, cam, t, [[ox - 3.2, 4.8, -36], [ox + 3.4, 5.2, -37], [ox + 1.4, 4.4, -35.5]], () => F("shock"));
    const bangs = t0 > 300 ? [375.0, 375.6] : [115.8, 117.4];
    bangs.forEach((tb, k) => { if (t >= tb && t < tb + 1.0) pop(out, "bang" + k, 400, 400, (p) => fxStarBurst(p, k ? "#ff9ec0" : "#ffd23e", k), ox + (k ? 5 : -6), 9 + k * 2, -55, 5, t, tb); });
    const tf = t0 > 300 ? 376.3 : 120.6;
    if (t >= tf) pop(out, "hot", 400, 400, (p) => fxStarBurst(p, "#fff3b0"), ox, 8, -58, 12, t, tf);
  } else if (near(t0, 121.7)) { // the DESI dome: millions of galaxies mapped; a 4.2 sigma hint
    const spots: Slot[] = [[-3.2, 1.0], [-1.7, 1.8], [1.6, 1.4], [3.2, 0.6]];
    spots.forEach(([dx, dz], k) => { const x = SIDE + dx, z = dz; put(out, cam, 10 + k, ASTRO(k), "astro" + k, ox + x, MOON_Y(dx, z) + 0.02, z,
      { mode: "stand", ...(at(t, 131.4) ? F(k % 2 ? "shock" : "grin") : F("stare", { look: k < 2 ? 0.5 : -0.5, prop: k === 2 ? "paper" : null })) }, t); });
    if (at(t, 125.8)) { const n = Math.min(160, Math.floor((t - 125.8) * 120)); card(out, "map" + Math.floor(n / 10), 500, 360, (p) => fxMap(p, Math.floor(n / 10) * 10), ox + SIDE - 0.2, 2.9, 0.6, 1.9); }
  } else { // 135.4: possible, not settled
    crew(out, cam, t, ox, 0, 5, (k) => at(t, 139.3) ? F(k % 2 ? "grin" : "smile", { wave: k === 2 ? 1 : undefined }) : at(t, 137.9) ? F("nervous") : F("stare"));
  }
};

const rip: StageFn = (out, cam, t, t0, ox) => {
  if (near(t0, 141.0)) {
    crew(out, cam, t, ox, 0, 5, (k) => F(at(t, 142.1) ? (k % 2 ? "shock" : "grin") : "stare", { look: lookAt(k, t) }));
  } else if (near(t0, 144.9)) { // the balloon swells, then pops
    crew(out, cam, t, ox, 0, 4, (k) => at(t, 147.9) ? F("shock") : F(k === 0 ? "grin" : "stare", { look: 0.5 }), [[0.6, 0.5], [-0.8, 0.9], [-2.0, 0.3], [2.6, 0.4]]);
    if (at(t, 147.9) && t < 148.4) pop(out, "pop", 400, 400, (p) => fxStarBurst(p, "#ff7ab0"), ox + 1.4, 2.2, -0.4, 1.6, t, 147.9);
  } else if (near(t0, 148.4)) { // 2003: three physicists ask, phantom energy
    const sci: Slot[] = [[-1.3, 0.8], [0.0, 1.1], [1.3, 0.8]];
    sci.forEach(([dx, dz], k) => put(out, cam, 60 + k, PHYS(k), "phys" + k, ox + dx, 0.02, dz,
      { mode: "stand", ...(at(t, 157.6) ? F(k === 1 ? "grin" : "shock") : at(t, 154.1) ? F("stare", { wave: k === 1 ? 1 : undefined }) : at(t, [150.3, 151.5, 152.4][k]) ? F("smile", { wave: t < [150.3, 151.5, 152.4][k] + 0.9 ? 1 : undefined }) : F("neutral")) }, t));
    crew(out, cam, t, ox, 0, 2, () => F(at(t, 157.6) ? "shock" : "stare", { look: 0.4 }), [[-2.8, 0.1], [2.8, 0.1]], 0.02, [2, 3]);
    if (at(t, 155.1) && !at(t, 157.6)) pop(out, "q", 200, 300, fxQuestion, ox + 0.5, 2.7, 1.1, 0.4, t, 155.1);
    if (at(t, 157.6)) { const w = Math.round(((t * 1.2) % 1) * 6) / 6; pop(out, "ghost" + w, 300, 360, (p) => fxGhost(p, w), ox, 2.6 + Math.sin(t * 2) * 0.08, -0.6, 1.0, t, 157.6); }
  } else if (near(t0, 159.4) || near(t0, 376.7)) { // the Milky Way torn apart
    floaters(out, cam, t, [[ox - 3.4, 5.2, -17], [ox + 3.6, 5.6, -18], [ox - 1.4, 5.0, -16.5]], (k) => F(at(t, t0 > 300 ? 377 : 162.2) ? "shock" : k ? "stare" : "nervous"));
  } else if (near(t0, 168.5)) { // stars, planets, even atoms
    crew(out, cam, t, ox + SIDE, 5, 4, (k) => F(at(t, 169.5) ? "shock" : "stare"), [[-2.4, 1.0], [-0.8, 1.4], [0.8, 1.4], [2.4, 1.0]]);
  } else { // 171.7: 22 billion years, an example, less likely
    crew(out, cam, t, ox, 0, 5, (k) => at(t, 180.4) ? F(k % 2 ? "relief" : "smile") : at(t, 175.7) ? F("stare") : F(k % 2 ? "shock" : "nervous"));
  }
};

const vacuum: StageFn = (out, cam, t, t0, ox) => {
  if (near(t0, 182.5)) {
    crew(out, cam, t, ox, 2, 5, (k) => F(at(t, 184.3) ? (k % 2 ? "whistle" : "stare") : "stare", { look: lookAt(k, t) }));
  } else if (near(t0, 187.4) || near(t0, 198.9)) { // the ball in the dip; the deeper valley
    crew(out, cam, t, ox, 2, 5, (k) => at(t, 208) ? F("shock") : at(t, 201.3) ? F(k % 2 ? "shock" : "nervous") : at(t, 191.1) ? F("stare", { look: k < 3 ? -0.6 : 0.6 }) : F("smile", { look: -0.5 }));
    if (at(t, 189.4)) label(out, "WE ARE HERE", "#1f5ab8", ox - 5.5, 11.0, -15.5, 12, t, 189.4);
    if (at(t, 192.3)) label(out, "LOWEST POINT", "#d8323a", ox + 11, 2.8, -15.5, 12, t, 192.3);
  } else if (near(t0, 207.9) || near(t0, 379.3)) { // the bubble of the deeper state spreads: nothing can outrun it
    const run = at(t, t0 > 300 ? 380.5 : 214.2), dx0 = SIDE + 1;
    if (!run) crew(out, cam, t, ox + dx0, 10, 5, (k) => F(at(t, t0 > 300 ? 379.6 : 209.4) ? "shock" : "stare", { look: -0.6 }));
    else for (let k = 0; k < 5; k++) {
      const [dx, dz] = DECK[k], x = ox + dx0 + dx, z = 10 + dz;
      const view = { side: true, mirror: cam.right.x < 0 };
      out.places.push(person(cam, { i: 10 + k, o: ASTRO(k), okey: "astro" + k }, x, 0.02, z, view, {}, { mode: "march", phase: q2((t * 2.6 + k * 0.3) % 1), stride: 0.7, expr: "shock", blink: lidAt(t, k) }, k === 4 ? 1.12 : 1));
      blob(out, x, 0.02, z);
    }
    void bubbleR;
  } else { // 216.1: good news
    crew(out, cam, t, ox, 2, 5, (k) => at(t, 224.1) ? F(k % 2 ? "grin" : "relief") : at(t, 219.4) ? F("smile") : F("relief_open"));
    if (at(t, 222.2) && !at(t, 224.1)) pop(out, "tick", 300, 300, fxTick, ox + 0.6, 2.6, 3.2, 0.7, t, 222.2);
  }
};

const bounce: StageFn = (out, cam, t, t0, ox) => {
  if (near(t0, 227.5)) {
    crew(out, cam, t, ox, 0, 5, (k) => F(at(t, 229.2) ? (k % 2 ? "dazed" : "stare") : "smile", { look: lookAt(k, t) }));
  } else if (near(t0, 232.4)) { // squeeze a spring: it pushes back
    crew(out, cam, t, ox, 0, 4, (k) => k === 0 ? F(at(t, 235.1) ? "shock" : "stern") : F(at(t, 235.3) ? "laugh" : "stare", { look: 0.5 }), [[2.7, 0.0], [0.3, 0.6], [-0.9, 0.9], [-2.0, 0.3]]);
  } else if (near(t0, 236.9) || near(t0, 382.8)) { // the universe shrinks, bounces, expands
    const bang = t0 > 300 ? 383.6 : 242.4;
    crew(out, cam, t, ox, 0, 5, (k) => at(t, bang + 0.5) ? F(k % 2 ? "grin" : "laugh") : at(t, bang) ? F("shock") : F("stare", { look: lookAt(k, t) }));
  } else if (near(t0, 251.5)) { // Penrose's chain of aeons: the deck travels along it
    const dx = chainDeckX(t);
    crew(out, cam, t, ox + dx, 6, 5, (k) => F(at(t, 260.8) ? (k % 2 ? "shock" : "grin") : "stare", { look: -0.4 }), DECK, 0.02, [0, 1, 2, 3, 5]);
    put(out, cam, 62, PHYS(2), "phys2", ox + dx + 2.9, 0.02, 6.2, { mode: "stand", ...F("smile", { wave: t < 253 ? 1 : undefined }) }, t);
    flames(out, ox + dx, 6, t, 1);
  } else { // 263.2: is it real? not proven
    crew(out, cam, t, ox, 0, 5, (k) => at(t, 269.2) ? F(k % 2 ? "grin" : "smile") : at(t, 264.7) ? F(k % 2 ? "dazed" : "nervous") : F("stare"));
    if (at(t, 263.6) && !at(t, 264.7)) pop(out, "q", 200, 300, fxQuestion, ox + 0.5, 2.6, 1.0, 0.45, t, 263.6);
  }
};

const hole: StageFn = (out, cam, t, t0, ox) => {
  const sparks = (n: number) => { // Hawking radiation: sparks leaving the black hole
    for (let k = 0; k < n; k++) {
      const u = (t * 0.25 + hh(k, 4)) % 1, a = hh(k, 5) * Math.PI * 2, r = 6 + u * 16;
      out.fx.push({ key: "spark", cw: 120, ch: 120, draw: (p) => fxSpark(p), x: ox + HOLE_C[0] + Math.cos(a) * r, y: HOLE_C[1] + Math.sin(a) * r, z: HOLE_C[2] + 2, w: 0.9 * (1 - u * 0.5), h: 0.9 * (1 - u * 0.5) });
    }
  };
  if (near(t0, 272.9) || near(t0, 385.8)) {
    crew(out, cam, t, ox, 0, 5, (k) => F(k % 2 ? "shock" : "stare", { look: lookAt(k, t) }));
    sparks(10);
  } else if (near(t0, 276.8)) { // Hawking: black holes slowly glow
    crew(out, cam, t, ox, 0, 4, (k) => F(at(t, 279.3) ? (k % 2 ? "grin" : "stare") : "stare", { look: -0.3 }), [[-2.0, 0.6], [-0.8, 1.1], [1.9, 0.7], [2.9, 0.1]]);
    put(out, cam, 63, PHYS(0), "phys0", ox + 0.5, 0.02, 1.0, { mode: "stand", ...F(at(t, 281.7) ? "grin" : "smile", { prop: "paper" }) }, t);
    sparks(14);
  } else if (near(t0, 283.9)) { // a black hole with the Sun's mass: 10^67 years
    floaters(out, cam, t, [[ox - 38.5, 5.4, -21], [ox - 29.5, 5.2, -20], [ox - 34.5, 4.3, -18.5]], (k) => F(at(t, 286.9) ? "shock" : k ? "stare" : "smile"));
    pop(out, "eq", 200, 160, fxEquals, ox - 34, 8, -50, 3, t, 284.9);
  } else if (near(t0, 296.5)) { // the stars are gone; black holes are the last things left
    crew(out, cam, t, ox, 0, 5, (k) => at(t, 309.0) ? F("stare") : at(t, 301.0) ? F(k % 2 ? "smile" : "stare") : F(k % 2 ? "nervous" : "pained"), DECK, 0.02, [0, 1, 2, 3, 5]);
    put(out, cam, 64, PHYS(1), "phys1", ox + 2.8, 0.02, 0.2, { mode: "stand", ...F(at(t, 308.2) ? "nervous" : "smile", { prop: "paper" }) }, t);
    sparks(Math.round(8 * holeK(t)));
  } else { // 313.8: can outlive almost everything; never seen
    crew(out, cam, t, ox, 0, 5, (k) => at(t, 322.6) ? F("stare") : at(t, 321.4) ? F("stern") : at(t, 316.7) ? F(k % 2 ? "shock" : "grin") : F("stare"));
    if (at(t, 321.4) && !at(t, 322.6)) pop(out, "nox", 300, 300, fxCross, ox + 0.2, 2.5, 1.2, 0.9, t, 321.4);
  }
};

const proton: StageFn = (out, cam, t, t0, ox) => {
  if (near(t0, 324.9)) { // the one that touches you
    crew(out, cam, t, ox, 0, 5, (k) => F(at(t, 326.4) ? (k === 2 ? "grin" : "stare") : "smile", { wave: k === 2 && at(t, 326.4) ? 1 : undefined, look: k === 2 ? 0 : 0.3 }));
  } else if (near(t0, 329.1) || near(t0, 388.1)) { // every atom has protons; very, very slowly
    crew(out, cam, t, ox, 0, 5, (k) => F(at(t, 333.4) ? (k % 2 ? "stare" : "dazed") : "stare", { look: lookAt(k, t) }));
    if (at(t, 333.8) && t < 336.2) { const sx = ox + 2.6 - (t - 333.8) * 0.15; card(out, "snail", 360, 240, fxSnail, sx, 0.32, 2.2, 0.75, true); }
  } else if (near(t0, 336.2) || near(t0, 345.9)) { // Super-Kamiokande: the boat on the water; no flash
    const boat: Slot[] = [[-1.0, 0.25], [0.05, -0.35], [1.05, 0.3]];
    boat.forEach(([dx, dz], k) => put(out, cam, 10 + k, ASTRO(k + 1), "astro" + (k + 1), ox + SIDE + dx, 0.06, dz,
      { mode: "stand", ...(at(t, 346.3) && !at(t, 351.0) ? F(k % 2 ? "nervous" : "stare") : at(t, 355.1) ? F(k % 2 ? "shock" : "grin") : at(t, 342.5) ? F("stare", { look: (k - 1) * -0.5 }) : F(k === 1 ? "grin" : "smile", { prop: k === 0 ? "spyglass" : null })) }, t));
    if (at(t, 342.8) && t < 344.6) pop(out, "ring", 400, 400, fxRing, ox + SIDE - 5, 9, -22, 7, t, 342.8);
    if (at(t, 346.4) && t < 347.6) pop(out, "nox", 300, 300, fxCross, ox + SIDE, 2.3, 0.5, 1.0, t, 346.4);
    // more crew waiting on a pontoon by the wall
    crew(out, cam, t, ox + SIDE - 3.6, -2.5, 2, () => F(at(t, 346.6) ? "nervous" : "smile"), [[-0.6, 0], [0.6, 0.2]], 0.06, [4, 5]);
  } else { // 358.2: all matter fades. Stars, planets, you.
    crew(out, cam, t, ox, 0, 5, (k) => at(t, 363.4) ? F(k % 2 ? "shock" : "pained") : at(t, 360.0) ? F("stare", { look: -0.3 }) : F("stare"));
    for (let k = 0; k < 6; k++) { const f2 = fadeK(t, k); if (f2 < 1 && f2 > 0) sparkle(out, k % 4, ox + ATOM_C[0] + (hh(k, 1) - 0.5) * 6, ATOM_C[1] + (hh(k, 2) - 0.5) * 4, ATOM_C[2] + 1, 0.6); }
  }
};

/** a big label board in the 3D set: white rounded box, thick ink border, big text; 600 x 200 */
const label = (out: Stage, s: string, col: string, x: number, y: number, z: number, w: number, t: number, t0: number) =>
  pop(out, "label" + s, 600, 200, (p) => { const g = p.g; g.fillStyle = "#fbf8f1"; g.strokeStyle = INK; g.lineWidth = 14; g.beginPath(); g.roundRect(10, 10, 580, 180, 40); g.fill(); g.stroke(); text(p, s, 300, 108, 112, col, 540, 0); }, x, y, z, w, t, t0);
const STAGES: Record<SetName, StageFn> = { intro, heat, crunch, rip, vacuum, bounce, hole, proton };
void bodySide; void bodyFront; void smooth; void viewOf; void fxShadow; void fxContact; void fxBang; void THREE; void spark;
export type { V3 };
