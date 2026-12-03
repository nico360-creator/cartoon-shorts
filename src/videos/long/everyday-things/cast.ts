// Our cast as cards in the 3D world of "How Everyday Things Actually Work": the crew (Pip, Bo, Kiki) plus effect
// cards (sparkle pings, question marks, wave / pressure / charge icons).
// Cards and effects live on the NOINK layer.
import * as THREE from "three";
import { INK, Pen, bodyFront, bodySide, fxContact, fxShadow, Outfit, Expr, FrontOpts, SideOpts, fxSparkle, fxBoard } from "./toon";
import { fxQuestion, fxGauge } from "./fx";
import { FPS, SHOTS, V3, smooth, clamp01, hh, SX, SET, SetName, camAt, booth, LIST_END } from "./story";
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
let LNAME: "day" | "golden" | "night" | "space" = "day";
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
/** Pip: curious leader (orange jacket). Bo: big and hungry (stout, green). Kiki: small and sharp (kid build, glasses). */
const PIP: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#5a3b2a", hat: "hair", hair: "#6b4a2a", skin: "#f0d2b4" };
const BO: Outfit = { jacket: "#3fae5a", pants: "#5a4a3a", boots: "#2a201a", hat: "hair", hair: "#1d1a1c", skin: "#8f5c3e", build: "stout" };
const KIKI: Outfit = { jacket: "#7b5ac9", pants: "#2f3440", boots: "#f4f1ea", hat: "hair", hair: "#a8432e", skin: "#f5c9a0", build: "kid", glasses: true };
const CREW: [Outfit, string, number][] = [[PIP, "pip", 1], [BO, "bo", 1.02], [KIKI, "kiki", 1.12]];
const PIP_I = 0, BO_I = 1, KIKI_I = 2;
/** one crew member standing at (x, z) on the floor y, facing the camera */
const member = (out: Stage, cam: CamInfo, t: number, k: number, x: number, y: number, z: number, fo: FrontOpts, sc = 1) => {
  const [o, key, base] = CREW[k];
  put(out, cam, 10 + k, o, key, x, y, z, { mode: "stand", ...fo }, t, base * sc);
};
/** one crew member walking along +x (side view); dist = metres walked so far (feet planted: phase from distance) */
const walker = (out: Stage, cam: CamInfo, t: number, k: number, x: number, z: number, dist: number, moving: boolean, expr: Expr) => {
  const [o, key, base] = CREW[k];
  if (!moving) { put(out, cam, 10 + k, o, key, x, 0, z, { mode: "stand", expr }, t, base); return; }
  putSide(out, cam, 10 + k, o, key, x, 0, z, 1, { mode: "march", phase: Math.round(((dist / 0.8) % 1) * 24) / 24, stride: 0.5, expr }, t, base);
};
/** expression helpers */
const at = (t: number, t0: number) => t >= t0 - LEAD;
const F = (expr: Expr, extra: Partial<FrontOpts> = {}): FrontOpts => ({ expr, ...extra });
const lookAt = (k: number, t: number) => Math.sin(t * 0.7 + k * 2.1) * 0.5;

// ---------------- icons ----------------
/** three radio-wave arcs, 300 x 300 */
const fxWaves = (p: Pen) => { for (let i = 0; i < 3; i++) { p.arc(60, 150, 60 + i * 70, 60 + i * 70, -50, 50, 34, INK); p.arc(60, 150, 60 + i * 70, 60 + i * 70, -50, 50, 18, "#ffd23e"); } p.ell(60, 150, 26, 26, "#ffd23e", 9); };
/** a lightning bolt, 200 x 300 */
const fxBolt = (p: Pen) => p.poly([[120, 10], [40, 165], [95, 165], [70, 290], [165, 120], [108, 120], [150, 10]], "#ffd23e", 12);
/** a ping: a sparkle that pops and fades out over 0.5 s at t0 (size w in metres) */
const ping = (out: Stage, t: number, t0: number, x: number, y: number, z: number, w: number) => {
  const u = (t - t0) / 0.55;
  if (u < 0 || u >= 1) return;
  const k = Math.round(Math.sin(u * Math.PI) * 8) / 8;
  if (k <= 0) return;
  out.fx.push({ key: "ping" + k, cw: 200, ch: 200, draw: (p) => fxSparkle(p, 0.25 * k), x, y, z, w: w * (0.6 + 0.6 * k), h: w * (0.6 + 0.6 * k) });
};

// ---------------- the stage: who is where at time t ----------------
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS, t0 = s.a / FPS;
  LNAME = "day";
  findSun(cam, SUN);
  const place = s.place, ox = SX(SET[place]);
  STAGES[place](out, cam, t, t0, ox, id);
  return out;
};
type StageFn = (out: Stage, cam: CamInfo, t: number, t0: number, ox: number, id: number) => void;
const near = (t0: number, x: number) => Math.abs(t0 - x) < 0.05;

/** the ten machines, in script order, as [x, y, z, ping size] in the kitchen (lift and jet move: see world.ts) */
const liftY = (t: number) => 0.5 + 9 * (0.5 - 0.5 * Math.cos(t * 0.5));
const jetX = (t: number) => -52 + t * 6;
const TEN = (t: number): [number, number, number, number][] => [
  [0.35, 1.3, -2.55, 0.3],    // microwave
  [1.95, 1.9, -2.3, 0.45],    // fridge
  [-2.16, 0.86, -1.0, 0.22],  // phone (touchscreen)
  [1.0, 1.12, -2.8, 0.25],    // router (Wi-Fi)
  [jetX(t), 13, -168, 16],    // the jet's wings through the window
  [-1.8, 0.84, -0.83, 0.2],   // bank card
  [-0.45, 1.22, -2.7, 0.22],  // soap
  [-11, liftY(t) + 1.2, -57.6, 4], // the glass lift
  [2.08, 1.48, -2.27, 0.3],   // QR magnet
  [-1.75, 0.95, -1.18, 0.22], // headphones
];

const kitchen: StageFn = (out, cam, t, t0, ox, id) => {
  if (near(t0, 0)) {
    // hook: ten pings, one per machine; then "can you explain even one?" -> three question marks
    TEN(t).forEach(([x, y, z, w], i) => ping(out, t, 0.2 + i * 0.19, ox + x, y, z, w));
    const ask = at(t, 3.03);
    member(out, cam, t, PIP_I, ox - 0.75, 0, -0.55, ask ? F("stare", { look: 0.3 }) : F("grin", { look: lookAt(0, t) }));
    member(out, cam, t, KIKI_I, ox + 0.05, 0, -0.3, ask ? F("nervous") : F("smile", { look: lookAt(1, t) }));
    member(out, cam, t, BO_I, ox + 0.9, 0, -0.65, ask ? F("nervous", { look: -0.4 }) : F("grin", { look: lookAt(2, t) }));
    ([[-0.75, 1.95, -0.55, 3.15], [0.05, 1.7, -0.3, 3.3], [0.9, 2.05, -0.65, 3.45]] as const).forEach(([x, y, z, tq], k) =>
      pop(out, "q" + k, 200, 300, fxQuestion, ox + x + 0.25, y, z, 0.26, t, tq));
  } else if (near(t0, 4.9)) {
    // theme: the crew walks along with the camera; icons pop on "waves", "pressure", "electric charge"
    const c0 = camAt(id, s0(id)).pos[0], cx = camAt(id, Math.round(t * FPS)).pos[0], dist = cx - c0, moving = t > 5.05 && t < 10.5;
    const look = at(t, 7.99);
    walker(out, cam, t, PIP_I, cx + 1.0, -1.2, dist, moving, look ? "grin" : "smile");
    walker(out, cam, t, KIKI_I, cx - 0.5, -1.2, dist + 0.3, moving, look ? "grin" : "smile");
    walker(out, cam, t, BO_I, cx - 1.1, -1.3, dist + 0.6, moving, at(t, 8.71) ? "shock" : "grin");
    if (at(t, 7.99)) pop(out, "waves", 300, 300, fxWaves, ox + 0.75, 1.88, -2.5, 0.42, t, 7.99);
    if (at(t, 8.71)) pop(out, "gauge", 300, 310, (p) => fxGauge(p, 0.8), ox + 1.95, 1.62, -2.2, 0.42, t, 8.71);
    if (at(t, 9.39)) pop(out, "bolt", 200, 300, fxBolt, ox + 1.45, 1.55, -1.9, 0.3, t, 9.39);
  } else if (near(t0, 10.9)) {
    // shrink: a flash, the crew shrinks to ant size, the camera drops to the floor with them
    const shr = (k: number) => { const u = smooth((t - 11.25 - k * 0.09) / 0.45); return 1 - 0.88 * u; };
    const shocked = at(t, 11.25) && !at(t, 12.1);
    member(out, cam, t, BO_I, ox + 0.15, 0, -0.9, F(shocked ? "shock" : at(t, 12.1) ? "laugh" : "grin"), shr(2));
    member(out, cam, t, KIKI_I, ox + 0.5, 0, -0.85, F(shocked ? "shock" : at(t, 12.1) ? "grin" : "smile", { wave: at(t, 12.1) ? (Math.floor(t * 4) % 2) : undefined }), shr(0));
    member(out, cam, t, PIP_I, ox + 0.85, 0, -0.95, F(shocked ? "shock" : at(t, 12.1) ? "grin" : "smile"), shr(1));
    for (let k = 0; k < 5; k++) ping(out, t, 11.2 + k * 0.05, ox + 0.5 + (hh(k, 3) - 0.5) * 1.4, 0.4 + hh(k, 5) * 1.2, -0.85, 0.35);
  }
};
const s0 = (id: number) => SHOTS[id - 1].a;
/** the intro's showcase ring: Wi-Fi waves over the router, a big question mark for the reveal (no characters: user 2026-12-03) */
const show: StageFn = (out, cam, t, t0, ox) => {
  const [wx, wy, wz] = booth(3, [0.62, 1.0, 0]);
  const pulse = Math.floor(t * 6) % 3;
  out.fx.push({ key: "waves", cw: 300, ch: 300, draw: fxWaves, x: ox + wx, y: wy + pulse * 0.03, z: wz, w: 0.42 + pulse * 0.05, h: 0.42 + pulse * 0.05, rot: 0.5 });
  if (t0 >= LIST_END - 0.05) pop(out, "bigq", 200, 300, fxQuestion, ox, 2.2, 0, 2.4, t, 9.3);
};
const STAGES: Record<SetName, StageFn> = { kitchen, show };
export type { V3 };
