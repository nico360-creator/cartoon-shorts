// Our cast as cards in the 3D world of "Money Words": ONE narrator (the EverydayThings narrator, bald, dark
// sunglasses, NO shirt: a stick man, user 2026-12-04) plus effect cards (props in hand, labels, arrows, money).
// Cards and effects live on the NOINK layer.
import * as THREE from "three";
import { INK, Pen, bodyFront, bodySide, fxContact, fxShadow, Outfit, FrontOpts, SideOpts, fxSparkle, fxBoard } from "./toon";
import { FPS, SHOTS, V3, clamp01, hh, SX, SET, SetName, ShotDef, handsAt, P2 } from "./story";
import { at, CUE } from "./cues";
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



// ---------------- the narrator: the EverydayThings face (bald, sunglasses) on a shirtless stick body ----------------
const NARRATOR: Outfit = { jacket: "#e9c09a", pants: "#241726", boots: "#1d1b22", hat: null, skin: "#e9c09a", shades: true, stick: true };
const LEADT = 2 / FPS;
const narBasis = (cam: CamInfo, p: V3) => {
  const yaw = Math.atan2(cam.pos.x - p[0], cam.pos.z - p[2]);
  return { r: [Math.cos(yaw), -Math.sin(yaw)] as P2, n: [Math.sin(yaw), Math.cos(yaw)] as P2 };
};
/** world point of a hand-space offset (metres from the feet, x screen-right, y up), a little in front of the card */
const handWorld = (cam: CamInfo, p: V3, h: P2, fwd = 0.06): V3 => {
  const { r, n } = narBasis(cam, p);
  return [p[0] + r[0] * h[0] + n[0] * fwd, p[1] + h[1], p[2] + r[1] * h[0] + n[1] * fwd];
};
type PropDraw = { cw: number; ch: number; draw: (p: Pen) => void; key: string };
const narrator = (out: Stage, cam: CamInfo, t: number, s: ShotDef, ox: number) => {
  const n = s.nar;
  if (!n) return;
  const rp = n.ride ? n.ride(t) : n.p;
  const p: V3 = [ox + rp[0], rp[1], rp[2]];
  const ex = n.ex2 && t >= n.ex2[0] - LEADT ? n.ex2[1] : n.ex ?? "smile";
  const look = (n.look ?? 0) + Math.round(Math.sin(t * 0.6) * 4) / 20;
  const hands = handsAt(n, t);
  const q = (h: P2 | null) => (h ? ([Math.round(h[0] * 50) / 50, Math.round(h[1] * 50) / 50] as P2) : null);
  const hq: [P2 | null, P2 | null] = [q(hands[0]), q(hands[1])];
  const fo: FrontOpts = { mode: "stand", expr: ex, look, hands: hq };
  put(out, cam, 1, NARRATOR, "nar", p[0], p[1], p[2], fo, t);
  for (const h of n.held ?? []) {
    if (h.t0 !== undefined && t < h.t0) continue;
    if (h.t1 !== undefined && t >= h.t1) continue;
    const hp = hq[h.hand];
    if (!hp) continue;
    const pd = PROPS[h.key](t);
    const [x, y, z] = handWorld(cam, p, [hp[0] + (h.hand ? 0.02 : -0.02), hp[1] + 0.03]);
    out.fx.push({ key: pd.key, cw: pd.cw, ch: pd.ch, draw: pd.draw, x, y: y + (pd.ch / pd.cw) * h.w * 0.25, z, w: h.w, h: (h.w * pd.ch) / pd.cw });
  }
};

// ---------------- props and icons ----------------
const GREEN = "#7fc87a";
/** a candy bar, 320 x 160 */
const fxCandy = (p: Pen) => {
  p.poly([[10, 40], [310, 40], [310, 120], [10, 120]], "#7a4a2a", 12);
  p.poly([[10, 40], [130, 40], [130, 120], [10, 120]], "#d8323a", 0);
  p.stroke([[30, 80], [110, 80]], 12, "#ffd23e");
  p.poly([[10, 40], [310, 40], [310, 120], [10, 120]], null, 12);
};
/** a gold dollar coin, 200 x 200 */
const fxCoin = (p: Pen) => {
  p.ell(100, 100, 88, 88, "#ffcf33", 12); p.ell(100, 100, 64, 64, null, 6);
  const g = p.g; g.font = "92px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#8a5a10"; g.fillText("$", 100, 108);
};
/** a green banknote, 300 x 150 */
const fxBill = (p: Pen) => {
  p.poly([[10, 10], [290, 10], [290, 140], [10, 140]], GREEN, 10);
  p.poly([[30, 28], [270, 28], [270, 122], [30, 122]], null, 4);
  p.ell(150, 75, 30, 34, "#e8f6e0", 6);
  const g = p.g; g.font = "54px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#2a6a2a"; g.fillText("$", 150, 80);
};
/** a fan of three bills, 320 x 240 */
const fxCash = (p: Pen) => {
  for (const [a, dx] of [[-0.35, -30], [0, 0], [0.35, 30]] as const) {
    const g = p.g; g.save(); g.translate(160 + dx, 150); g.rotate(a); g.translate(-150, -75); fxBill(p); g.restore();
  }
};
/** a box with a big price tag, 300 x 280 */
const fxPriceBox = (p: Pen) => {
  p.poly([[20, 90], [280, 90], [280, 270], [20, 270]], "#f4e0a0", 12);
  p.stroke([[20, 140], [280, 140]], 6);
  p.poly([[150, 10], [290, 10], [290, 80], [150, 80], [120, 45]], "#ffffff", 10);
  const g = p.g; g.font = "54px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#d8323a"; g.fillText("$$$", 218, 50);
};
/** a receipt with +3 %, 200 x 320 */
const fxReceipt = (p: Pen) => {
  p.poly([[20, 10], [180, 10], [180, 290], [160, 310], [140, 290], [120, 310], [100, 290], [80, 310], [60, 290], [40, 310], [20, 290]], "#ffffff", 10);
  for (let i = 0; i < 6; i++) p.stroke([[40, 40 + i * 26], [160 - (i % 3) * 20, 40 + i * 26]], 6, "#8a8478");
  const g = p.g; g.font = "64px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#d8323a"; g.fillText("+3%", 100, 250);
};
/** a fat arrow pointing up, 200 x 300 */
const fxArrow = (p: Pen, col: string) => p.poly([[100, 10], [190, 120], [135, 120], [135, 290], [65, 290], [65, 120], [10, 120]], col, 12);
/** a tall growing arrow bar for the race, 200 x 600, fill 0..1 */
const fxBar = (p: Pen, col: string, k: number) => {
  const top = 590 - 500 * k;
  p.poly([[60, top + 80], [140, top + 80], [140, 590], [60, 590]], col, 12);
  p.poly([[100, top], [180, top + 90], [20, top + 90]], col, 12);
};
const txtProp = (p: Pen, w: number, h: number, bg: string, fg: string, text: string, size: number, ol = 10) => {
  p.poly([[8, 8], [w - 8, 8], [w - 8, h - 8], [8, h - 8]], bg, ol);
  const g = p.g; g.font = `${size}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = fg; g.fillText(text, w / 2, h / 2 + size * 0.08);
};
const fxCup = (p: Pen) => { p.poly([[40, 60], [160, 60], [145, 190], [55, 190]], "#ffffff", 10); p.arc(165, 115, 28, 34, -80, 80, 12); p.poly([[40, 60], [160, 60], [160, 80], [40, 80]], "#7a4a2a", 6); for (const x of [80, 120]) p.arc(x, 35, 8, 18, 180, 360, 6, "#c8ccd8"); };
const fxGold = (p: Pen) => { p.ell(100, 100, 88, 88, "#ffcf33", 12); p.ell(100, 100, 62, 62, null, 6); const g = p.g; g.font = "90px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#8a5a10"; g.fillText("$", 100, 108); };
const fxBox = (p: Pen) => { p.poly([[20, 90], [380, 90], [380, 290], [20, 290]], "#c98a4e", 12); p.poly([[20, 90], [80, 30], [440, 30], [380, 90]], "#e0a868", 12); p.poly([[380, 90], [440, 30], [440, 230], [380, 290]], "#a86a34", 12); p.ell(110, 70, 26, 14, "#5aaf4a", 6); p.stroke([[300, 60], [330, 40]], 10, "#ffcf33"); };
const fxPaper = (p: Pen) => { p.poly([[10, 10], [250, 10], [250, 330], [10, 330]], "#f4f1e6", 10); const g = p.g; g.font = "44px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.fillStyle = "#d8323a"; g.fillText("RECESSION!", 130, 80); g.fillStyle = "#1d1420"; g.font = "32px 'Luckiest Guy', sans-serif"; g.fillText("2008", 130, 125); for (let i = 0; i < 7; i++) p.stroke([[30, 160 + i * 22], [130, 160 + i * 22]], 6, "#8a8478"); p.poly([[150, 155], [235, 155], [235, 300], [150, 300]], "#9aa4b4", 4); };
const fxLadder = (p: Pen) => { for (const x of [40, 160]) p.stroke([[x, 10], [x, 590]], 22, INK), p.stroke([[x, 10], [x, 590]], 12, "#c98a4e"); for (let y = 50; y < 590; y += 70) { p.stroke([[40, y], [160, y]], 20, INK); p.stroke([[40, y], [160, y]], 10, "#e0a868"); } };
const fxShare = (p: Pen) => { p.poly([[10, 10], [310, 10], [310, 210], [10, 210]], "#fff6d8", 10); p.poly([[24, 24], [296, 24], [296, 196], [24, 196]], null, 4); const g = p.g; g.font = "44px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.fillStyle = "#c8302a"; g.fillText("1 SHARE", 160, 80); g.font = "28px 'Luckiest Guy', sans-serif"; g.fillStyle = "#1d1420"; g.fillText("PIZZA CO.", 160, 130); p.ell(160, 172, 18, 18, "#ffcf33", 4); };
const fxBtc = (p: Pen) => { p.ell(100, 100, 88, 88, "#f7931a", 12); const g = p.g; g.font = "100px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("B", 104, 108); p.stroke([[88, 40], [88, 60]], 10, "#ffffff"); p.stroke([[112, 40], [112, 60]], 10, "#ffffff"); p.stroke([[88, 148], [88, 168]], 10, "#ffffff"); p.stroke([[112, 148], [112, 168]], 10, "#ffffff"); };
const fxPizzas = (p: Pen) => { for (const y of [150, 60]) { p.poly([[10, y], [390, y], [390, y + 80], [10, y + 80]], "#fbf6e8", 10); p.poly([[10, y], [390, y], [370, y - 10], [30, y - 10]], "#e8d8b8", 6); p.ell(200, y + 40, 50, 22, "#c8302a", 5); } };
const fxKey = (p: Pen, col = "#ffcf33") => { p.ell(70, 100, 55, 55, col, 12); p.ell(70, 100, 22, 22, "#ffffff", 8); p.poly([[120, 85], [380, 85], [380, 115], [120, 115]], col, 10); for (const x of [300, 350]) p.poly([[x, 115], [x + 22, 115], [x + 22, 160], [x, 160]], col, 8); };
const fxIou = (p: Pen) => { p.poly([[10, 10], [290, 10], [290, 370], [10, 370]], "#ffffff", 10); const g = p.g; g.font = "92px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.fillStyle = "#d8323a"; g.fillText("IOU", 150, 130); for (let i = 0; i < 5; i++) p.stroke([[40, 190 + i * 30], [260 - (i % 2) * 40, 190 + i * 30]], 6, "#8a8478"); };
const fxCard2 = (p: Pen) => { p.poly([[10, 10], [330, 10], [330, 210], [10, 210]], "#7b5ac9", 12); p.poly([[40, 70], [100, 70], [100, 120], [40, 120]], "#f2c230", 6); for (let i = 0; i < 4; i++) p.stroke([[40 + i * 70, 170], [90 + i * 70, 170]], 12, "#e8e0ff"); };
const fxPhone2 = (p: Pen) => { p.poly([[20, 10], [180, 10], [180, 330], [20, 330]], "#2a2a36", 12); p.poly([[38, 36], [162, 36], [162, 300], [38, 300]], "#7fd8ff", 0); p.ell(100, 168, 30, 30, "#ffffff", 0); };
const fxPaycheck = (p: Pen) => { p.poly([[10, 10], [490, 10], [490, 230], [10, 230]], "#e8f6e0", 10); const g = p.g; g.font = "40px 'Luckiest Guy', sans-serif"; g.textAlign = "left"; g.fillStyle = "#1e6a2a"; g.fillText("PAYCHECK", 30, 60); g.font = "64px 'Luckiest Guy', sans-serif"; g.fillStyle = "#1d1420"; g.fillText("$$$$", 30, 150); p.poly([[330, 120], [470, 120], [470, 210], [330, 210]], "#d8323a", 6); g.font = "30px 'Luckiest Guy', sans-serif"; g.fillStyle = "#ffffff"; g.fillText("TAX", 362, 175); };
const fxScroll = (p: Pen) => { p.poly([[30, 30], [270, 30], [270, 330], [30, 330]], "#f4e6c0", 10); p.ell(150, 30, 130, 22, "#e8d4a0", 10); p.ell(150, 330, 130, 22, "#e8d4a0", 10); for (let i = 0; i < 8; i++) p.stroke([[60, 80 + i * 30], [240 - (i % 3) * 30, 80 + i * 30]], 5, "#5a3a20"); };
const fxContract = (p: Pen) => { p.poly([[10, 10], [290, 10], [290, 370], [10, 370]], "#ffffff", 10); const g = p.g; g.font = "40px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.fillStyle = "#1f5ab8"; g.fillText("MORTGAGE", 150, 70); for (let i = 0; i < 7; i++) p.stroke([[40, 120 + i * 28], [260 - (i % 2) * 40, 120 + i * 28]], 6, "#8a8478"); p.stroke([[150, 340], [260, 320]], 8, "#1f5ab8"); };
const PROPS: Record<string, (t: number) => PropDraw> = {
  cup: () => ({ key: "cup", cw: 200, ch: 200, draw: fxCup }),
  gold: () => ({ key: "gold", cw: 200, ch: 200, draw: fxGold }),
  box: () => ({ key: "box", cw: 460, ch: 300, draw: fxBox }),
  paper: () => ({ key: "paper", cw: 260, ch: 340, draw: fxPaper }),
  ladder: () => ({ key: "ladder", cw: 200, ch: 600, draw: fxLadder }),
  share: () => ({ key: "share", cw: 320, ch: 220, draw: fxShare }),
  btc: () => ({ key: "btc", cw: 200, ch: 200, draw: fxBtc }),
  pizzas: () => ({ key: "pizzas", cw: 400, ch: 240, draw: fxPizzas }),
  key: () => ({ key: "key", cw: 400, ch: 200, draw: (p) => fxKey(p) }),
  housekey: () => ({ key: "hkey", cw: 400, ch: 200, draw: (p) => fxKey(p, "#c8ccd8") }),
  iou: () => ({ key: "iou", cw: 300, ch: 380, draw: fxIou }),
  card: () => ({ key: "card2", cw: 340, ch: 220, draw: fxCard2 }),
  phone: () => ({ key: "phone2", cw: 200, ch: 340, draw: fxPhone2 }),
  paycheck: () => ({ key: "paycheck", cw: 500, ch: 240, draw: fxPaycheck }),
  scroll: () => ({ key: "scroll", cw: 300, ch: 360, draw: fxScroll }),
  contract: () => ({ key: "contract", cw: 300, ch: 380, draw: fxContract }),
  candy: () => ({ key: "candy", cw: 320, ch: 160, draw: fxCandy }),
  coin: (t) => { const k = Math.round((1 - 0.45 * clamp01((t - at(1, "weaker")) / 0.5)) * 8) / 8; return { key: "coin" + k, cw: 200, ch: 200, draw: (p) => { p.g.save(); p.g.translate(100, 100); p.g.scale(k, k); p.g.translate(-100, -100); fxCoin(p); p.g.restore(); } }; },
  cash: () => ({ key: "cash", cw: 320, ch: 240, draw: fxCash }),
  pricebox: () => ({ key: "pricebox", cw: 300, ch: 280, draw: fxPriceBox }),
  receipt: () => ({ key: "receipt", cw: 200, ch: 320, draw: fxReceipt }),
};

/** a short label board (1-3 words) that pops on its word and leaves at t1 */
const label = (out: Stage, text: string, x: number, y: number, z: number, w: number, t: number, t0: number, t1 = 1e9, bg = "#fbf8f1", fg = "#1f5ab8") => {
  if (t >= t1) return;
  board(out, text, x, y, z, w, t, t0, undefined, bg, fg);
};
const arrowUp = (out: Stage, key: string, col: string, x: number, y: number, z: number, w: number, t: number, t0: number) => {
  if (t < t0 - 0.02) return;
  const bob = Math.round(Math.sin((t - t0) * 6) * 4) / 40;
  pop(out, "arr" + key + col, 200, 300, (p) => fxArrow(p, col), x, y + bob * w, z, w, t, t0);
};

// ---------------- the stage: who is where at time t ----------------
export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS, t0 = s.a / FPS;
  LNAME = "day";
  findSun(cam, SUN);
  const place = s.place, ox = SX(SET[place]);
  narrator(out, cam, t, s, ox);
  STAGES[place]?.(out, cam, t, t0, ox, s);
  return out;
};
type StageFn = (out: Stage, cam: CamInfo, t: number, t0: number, ox: number, s: ShotDef) => void;
const W = (p: number, ph: string) => at(p, ph);

const shop: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part === 4) { if (has(4, "two sales tax")) { label(out, "+ SALES TAX", ox + 1.0, 1.85, -0.9, 0.9, t, at(4, "a percent added"), 1e9, "#fff6d8", "#d8323a"); } return; }
  if (s.part !== 1) return;
  // definition shot: red arrows pop up over the shelves on "rise"
  if (t < W(1, "so the same money")) for (let k = 0; k < 4; k++) arrowUp(out, "sh" + k, "#e0453c", ox - 2.8 + k * 1.6, 2.6, -2.5, 0.38, t, CUE.rise + k * 0.1);
  // the whole street: an up arrow over every shop front on "most prices"
  if (t >= W(1, "not one price") - 0.1 && t < W(1, "ten years ago") - 0.1) for (const [k, x] of [[0, -16], [1, -9], [2, 0], [3, 9], [4, 16]] as const) arrowUp(out, "st" + k, "#e0453c", ox + x, 4.2 + (k === 2 ? -0.6 : 0), 2.6, 1.0, t, W(1, "most prices") + 0.1 + k * 0.08);
  // the candy price board above the counter: $1.00, then MORE!
  if (t >= W(1, "ten years ago") - 0.1 && t < W(1, "so how does it")) {
    const more = t >= W(1, "costs more") - LEADT;
    label(out, more ? "MORE!" : "$1.00", ox + 0.3, 1.55, -0.5, 0.75, t, more ? W(1, "costs more") : W(1, "one dollar"), 1e9, "#fff6d8", more ? "#d8323a" : "#1e8a3a");
    if (more) arrowUp(out, "more", "#e0453c", ox + 0.85, 1.55, -0.45, 0.26, t, W(1, "costs more"));
  }
};
const studio: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 1) return;
  // balance: labels over each pan
  if (t < W(1, "not one price")) {
    label(out, "$1", ox - 4.55, 1.75, -0.9, 0.45, t, W(1, "same money"), 1e9, "#fff6d8", "#1e8a3a");
    label(out, "STUFF", ox - 1.85, 1.85, -0.9, 0.6, t, W(1, "buys less"), 1e9, "#fbf8f1", "#d8323a");
  }
  // basket labels pop on each word
  if (t >= W(1, "bread") - 0.1 && t < W(1, "every month") - 0.1) {
    const L: [string, string, number][] = [["bread", "BREAD", -1.35], ["rent", "RENT", -0.45], ["gas", "GAS", 0.45], ["haircuts", "HAIRCUTS", 1.35]];
    for (const [ph, txt, dx] of L) label(out, txt, ox + 3.6 + dx, 2.55, -1.2, 0.82, t, W(1, ph));
  }
  if (t >= W(1, "if it costs three") && t < W(1, "a little inflation")) label(out, "+3%", ox + 3.6, 2.2, -1.0, 0.9, t, W(1, "three percent more"), 1e9, "#fff6d8", "#d8323a");
  if (t >= W(1, "a little inflation") - 0.1 && t < W(1, "a lot is")) label(out, "2%", ox + 0.6, 1.25, -2.6, 0.45, t, W(1, "two percent a year"), 1e9, "#fff6d8", "#d8323a");
};
const square: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 1) return;
  // money rain from "too much money" until "sellers raise"
  const r0 = W(1, "too much money"), r1 = W(1, "two costs go up");
  if (t >= r0 - 0.3 && t < r1) for (let k = 0; k < 46; k++) {
    const sp = 0.9 + hh(k, 5) * 0.6, u = ((t - r0 + 0.3) * sp * 0.35 + hh(k, 1)) % 1;
    const x = ox - 6 + hh(k, 2) * 12, z = -3.5 + hh(k, 3) * 8, y = 7.5 - u * 7.6;
    if (y < 0.05) continue;
    out.fx.push({ key: "bill", cw: 300, ch: 150, draw: fxBill, x, y, z, w: 0.34, h: 0.17, rot: Math.sin(t * 3 + k) * 0.8 });
  }
};
const factory: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part === 2) { if (has(2, "seven million")) label(out, "CLOSED", ox, 3.4, -2.9, 1.6, t, at(2, "seven million"), 1e9, "#fbf8f1", "#d8323a"); return; }
  if (s.part !== 1) return;
  if (t >= W(1, "if fuel") - 0.1 && t < W(1, "how is it measured")) {
    label(out, "FUEL", ox - 2.2, 5.5, -7.0, 1.2, t, W(1, "fuel"), 1e9, "#fff6d8", "#d8701a");
    label(out, "INGREDIENTS", ox + 0.0, 6.3, -7.0, 2.3, t, W(1, "ingredients"), 1e9, "#fbf8f1", "#2a8a3a");
    label(out, "WAGES", ox + 2.2, 5.5, -7.0, 1.2, t, W(1, "wages"), 1e9, "#fbf8f1", "#1f5ab8");
  }
  if (t >= W(1, "companies pass") - 0.1) arrowUp(out, "fac", "#e0453c", ox + 9.15, 1.75, -3.6, 0.32, t, W(1, "pass that cost"));
};
const budapest: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 1) return;
  label(out, "1946", ox - 5, 5.0, -2.6, 1.0, t, W(1, "nineteen forty-six"), 1e9, "#fff6d8", "#6a3ac8");
  // banknotes blowing along the street
  for (let k = 0; k < 14; k++) {
    const u = ((t * (0.25 + hh(k, 2) * 0.2)) + hh(k, 1)) % 1;
    out.fx.push({ key: "bill", cw: 300, ch: 150, draw: fxBill, x: ox - 9 + u * 18, y: 0.15 + Math.abs(Math.sin(t * 2 + k)) * 0.9, z: -2.5 + hh(k, 3) * 4, w: 0.3, h: 0.15, rot: t * 3 + k });
  }
};
const home: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 1) return;
  if (t < W(1, "and if your pay")) {
    label(out, "CASH", ox - 0.5, 1.72, -2.6, 0.48, t, W(1, "cash"), 1e9, "#fbf8f1", "#1e8a3a");
    // what the jar buys: a grocery pile icon that shrinks every year
    const k = 1 - 0.5 * clamp01((t - W(1, "loses buying power")) / 1.5);
    label(out, "BUYS LESS", ox + 1.3, 1.62, -2.5, 0.62 * (0.6 + 0.4 * k), t, W(1, "buying power"), 1e9, "#fbf8f1", "#d8323a");
  } else {
    // the race: prices (red) climb faster than pay (green)
    const u = clamp01((t - W(1, "and if your pay")) / 2.2);
    const kp = Math.round((0.25 + 0.75 * u) * 12) / 12, kw = Math.round((0.2 + 0.45 * u) * 12) / 12;
    out.fx.push({ key: "barP" + kp, cw: 200, ch: 600, draw: (p) => fxBar(p, "#e0453c", kp), x: ox + 0.6, y: 1.55, z: -2.0, w: 0.42, h: 1.26 });
    out.fx.push({ key: "barW" + kw, cw: 200, ch: 600, draw: (p) => fxBar(p, "#5aaf4a", kw), x: ox - 0.1, y: 1.55, z: -2.0, w: 0.42, h: 1.26 });
    label(out, "PRICES", ox + 0.6, 0.7, -1.9, 0.55, t, W(1, "slower than prices"), 1e9, "#fbf8f1", "#d8323a");
    label(out, "PAY", ox - 0.1, 0.7, -1.9, 0.45, t, W(1, "your pay"), 1e9, "#fbf8f1", "#1e8a3a");
  }
};
const has = (p: number, ph: string) => { try { at(p, ph); return true; } catch { return false; } };
const L = (out: Stage, p: number, ph: string, text: string, x: number, y: number, z: number, w: number, t: number, until?: string, fg = "#1f5ab8", bg = "#fbf8f1") => {
  if (!has(p, ph)) return;
  const t1 = until && has(p, until) ? at(p, until) - 0.05 : 1e9;
  label(out, text, x, y, z, w, t, at(p, ph), t1, bg, fg);
};
const RED = "#d8323a", GRN = "#1e8a3a", BLU = "#1f5ab8", PUR = "#6a3ac8";
/** a payment pie: interest (red) vs loan (green), 300 x 300 */
const fxPie = (p: Pen, k: number) => {
  p.ell(150, 150, 130, 130, "#5aaf4a", 12);
  const g = p.g; g.beginPath(); g.moveTo(150, 150); g.arc(150, 150, 124, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.closePath(); g.fillStyle = "#e0453c"; g.fill();
  p.ell(150, 150, 130, 130, null, 12);
};
const town: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 2) return;
  L(out, 2, "coffees", "COFFEES", ox - 7, 4.6, -5.5, 1.6, t, "heres how it");
  L(out, 2, "cars", "CARS", ox + 3, 2.6, 1.5, 1.2, t, "heres how it");
  L(out, 2, "haircuts", "HAIRCUTS", ox + 7, 4.8, -5.5, 1.6, t, "heres how it");
  L(out, 2, "houses", "HOUSES", ox - 4, 5.4, 8, 1.6, t, "heres how it");
  L(out, 2, "the workers buy", "SHOES", ox + 7, 4.2, -5, 1.4, t, "money goes round", GRN);
  L(out, 2, "money goes round", "MONEY LOOP", ox, 3.2, 0, 2.6, t, "your spending is", GRN);
  L(out, 2, "the loop feeds", "SMALLER...", ox, 3.0, 0, 2.6, t, "how do experts", RED);
  L(out, 2, "grows back", "BACK UP!", ox + 0.6, 3.2, 3.8, 1.6, t, undefined, GRN);
};
const cafe: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 2) return;
  L(out, 2, "pays its workers", "PAY", ox - 0.4, 2.0, -1.8, 0.7, t, "the workers buy", GRN);
  L(out, 2, "sells fewer", "FEWER SALES", ox + 0.2, 2.1, -1.8, 1.3, t, "so it cuts", RED);
  L(out, 2, "cuts a worker", "JOB LOST", ox - 2.4, 2.1, 0.1, 1.0, t, "that worker stops", RED);
};
const kiosk: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 2) return;
  for (let k = 0; k < 10; k++) { const u = (t * 0.2 + hh(k, 1)) % 1; out.fx.push({ key: "bill", cw: 300, ch: 150, draw: fxBill, x: ox - 6 + u * 12, y: 0.1 + Math.abs(Math.sin(t * 2 + k)) * 0.5, z: 1.0 + hh(k, 3) * 3, w: 0.26, h: 0.13, rot: t * 2 + k }); }
};
const bank: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part === 2) L(out, 2, "maybe a big bank", "BANK FAILED", ox, 3.4, -1.9, 1.8, t, undefined, RED);
  if (s.part === 3) {
    L(out, 3, "the borrower", "BORROWER", ox - 1.3, 2.3, -0.6, 1.3, t, "its like renting", BLU);
    L(out, 3, "the lender", "LENDER", ox + 1.7, 2.9, -1.9, 1.1, t, "its like renting", GRN);
    if (has(3, "the borrower") && t > at(3, "on top of") && t < at(3, "its like renting")) arrowUp(out, "intB", "#ffcf33", ox + 0.9, 1.5, -1.2, 0.3, t, at(3, "on top of"));
    L(out, 3, "a percent per year", "% PER YEAR", ox, 3.4, -1.9, 1.8, t, "borrow one thousand", PUR);
    L(out, 3, "borrow one thousand", "$1,000 + 10%", ox, 2.5, -1.6, 1.5, t, "plus one hundred", BLU);
    L(out, 3, "plus one hundred", "= $1,100", ox, 2.5, -1.6, 1.3, t, "it works the other", GRN);
    L(out, 3, "when you save", "SAVER", ox - 2.2, 2.3, -0.7, 0.9, t, "the bank earns", GRN);
    L(out, 3, "the bank lends", "BANK", ox, 2.9, -1.9, 0.9, t, "the bank earns", BLU);
    L(out, 3, "other people", "BORROWERS", ox + 2.6, 2.3, -0.7, 1.2, t, "the bank earns", PUR);
    L(out, 3, "pays you interest", "+ INTEREST", ox - 2.2, 1.7, -0.5, 1.0, t, "the bank earns", GRN);
    L(out, 3, "that gap", "THE GAP = PROFIT", ox + 6.2, 3.9, -4.2, 2.0, t, undefined, GRN);
  }
  if (s.part === 7) {
    L(out, 7, "debt is money", "MONEY YOU OWE", ox + 0.2, 2.6, -1.5, 1.6, t, "how does it work", RED);
    L(out, 7, "the principal", "PRINCIPAL", ox - 2.4, 2.0, -1.9, 1.3, t, "you pay in pieces", BLU);
    L(out, 7, "the interest the", "INTEREST", ox, 2.0, -1.9, 1.2, t, "you pay in pieces", RED);
    L(out, 7, "and the time", "TIME", ox + 2.4, 2.0, -1.9, 0.9, t, "you pay in pieces", PUR);
    L(out, 7, "often every month", "EVERY MONTH", ox - 1.6, 2.6, -1.9, 1.4, t, "debt can help", BLU);
    L(out, 7, "interest first", "INTEREST FIRST", ox + 1.2, 2.0, -1.9, 1.5, t, "debt can help", RED);
    L(out, 7, "pay on time", "ON TIME = UP", ox + 1.0, 4.9, -4.8, 1.6, t, "miss payments", GRN);
    L(out, 7, "miss payments", "MISS = DOWN", ox + 5.4, 4.9, -4.8, 1.6, t, "a good score", RED);
    L(out, 7, "a good score", "CHEAPER LOANS", ox + 1.6, 3.0, -1.9, 1.7, t, undefined, GRN);
  }
  if (s.part === 8) L(out, 8, "a bank lends", "THE REST", ox, 2.6, -1.6, 1.2, t, "step three", BLU);
};
const snowhill: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part === 3) {
    L(out, 3, "put one thousand", "$1,000 at 5%", ox - 8.6, 8.0, -2.6, 1.6, t, "year one", BLU);
    L(out, 3, "year one", "+$50", ox - 8.6, 8.0, -2.6, 1.0, t, "year two", GRN);
    L(out, 3, "year two", "+$52.50", ox - 8.6, 8.0, -2.6, 1.2, t, "its a snowball", GRN);
    L(out, 3, "doubles in", "x2 IN ~14 YEARS", ox + 6, 5.4, -3, 2.4, t, undefined, GRN);
  }
  if (s.part === 7) L(out, 7, "and that interest compounds", "DEBT", ox + 3, 4.8, -3, 1.2, t, undefined, RED);
};
const babylon: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 3) return;
  L(out, 3, "four thousand years", "4,000 YEARS", ox - 2.6, 3.2, -3.0, 1.6, t, "king hammurabi", PUR);
  L(out, 3, "twenty percent", "MAX 20%", ox + 1.6, 3.4, -2.2, 1.3, t, undefined, RED);
};
const control: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part === 2) L(out, 2, "jobs income", "JOBS · INCOME · FACTORIES", ox - 3.5, 4.9, -4.2, 3.4, t, undefined, BLU);
  if (s.part !== 3) return;
  L(out, 3, "like a thermostat", "THERMOSTAT", ox + 3.4, 5.0, -4.2, 1.8, t, "prices too hot", PUR);
  L(out, 3, "prices too hot", "TOO HOT!", ox + 3.4, 5.0, -4.2, 1.5, t, "raise rates", RED);
  L(out, 3, "raise rates", "RATES UP", ox - 0.2, 2.4, 0.2, 1.1, t, "economy too cold", RED);
  L(out, 3, "people spend less", "SPEND LESS", ox - 3.5, 4.9, -4.2, 1.6, t, "economy too cold", BLU);
  L(out, 3, "economy too cold", "TOO COLD", ox + 3.4, 5.0, -4.2, 1.5, t, "lower them", BLU);
  L(out, 3, "lower them", "RATES DOWN", ox - 0.2, 2.4, 0.2, 1.2, t, undefined, GRN);
};
const civic: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part === 4) {
    L(out, 4, "the government sets", "RULES", ox - 2.4, 8.8, -14, 1.6, t, "then money flows", BLU);
    L(out, 4, "at what rate", "RATE %", ox + 2.4, 8.8, -14, 1.6, t, "then money flows", RED);
    L(out, 4, "flows in", "TAXES IN", ox - 8, 6, -4, 2.2, t, "you meet three", GRN);
    L(out, 4, "flows back out", "SERVICES OUT", ox + 8, 6, -4, 2.6, t, "you meet three", BLU);
    L(out, 4, "it often pays", "SCHOOLS + ROADS", ox - 14, 6.4, -3.6, 2.6, t, undefined, GRN);
  }
  if (s.part === 7) {
    L(out, 7, "study", "STUDY", ox - 14, 6.4, -3.6, 1.6, t, "but debt can also", BLU);
    L(out, 7, "start a business", "BUSINESS", ox + 6.5, 5.8, -3.6, 1.8, t, "but debt can also", PUR);
    L(out, 7, "buy a home", "HOME", ox - 5, 5, 10, 1.4, t, "but debt can also", GRN);
    L(out, 7, "selling ious", "BONDS", ox, 8.6, -14, 1.8, t, undefined, RED);
  }
};
const office: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part === 2) {
    L(out, 2, "two quarters", "2 QUARTERS", ox + 0.8, 2.0, -1.4, 1.2, t, "a quarter is", BLU);
    L(out, 2, "a quarter is", "1 QUARTER = 3 MONTHS", ox + 0.8, 2.0, -1.4, 1.9, t, "so about half", PUR);
    L(out, 2, "half a year", "≈ 6 MONTHS", ox + 0.8, 2.0, -1.4, 1.4, t, undefined, RED);
  }
  if (s.part !== 4) return;
  L(out, 4, "one income tax", "INCOME TAX", ox + 0.8, 2.1, -1.4, 1.4, t, "most of it", BLU);
  L(out, 4, "your pay before", "BEFORE TAX", ox + 1.4, 2.2, -0.6, 1.3, t, "the smaller number", BLU);
  L(out, 4, "the smaller number", "TAKE HOME", ox + 1.4, 2.2, -0.6, 1.2, t, "in many countries", GRN);
  if (has(4, "in many countries") && t > at(4, "in many countries") && t < at(4, "two sales tax")) for (let k = 0; k < 3; k++) arrowUp(out, "steps" + k, ["#5aaf4a", "#f2a020", "#e0453c"][k], ox + 0.2 + k * 0.4, 1.2 + k * 0.15, -1.3, 0.2 + k * 0.08, t, at(4, "the higher") + k * 0.15);
  L(out, 4, "the higher the percent", "HIGHER % ON TOP", ox + 0.8, 2.1, -1.4, 1.8, t, "two sales tax", RED);
  L(out, 4, "seventeen eighty-nine", "1789", ox - 2.4, 1.9, 0.8, 0.9, t, undefined, PUR);
};
const oldeng: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part === 4) {
    L(out, 4, "sixteen ninety-six", "1696", ox - 6.5, 5.0, -1.5, 1.2, t, undefined, PUR);
    L(out, 4, "a tax on windows", "WINDOW TAX", ox, 10.2, -2.9, 2.8, t, undefined, RED);
    L(out, 4, "more windows more", "MORE = MORE TAX", ox + 3, 6.2, -2.6, 2.6, t, "so people bricked", RED);
  }
  if (s.part === 8) {
    L(out, 8, "mort gage", "MORT GAGE", ox - 2.0, 2.9, -1.0, 1.4, t, "it means dead", PUR);
    L(out, 8, "it means dead", "DEAD PLEDGE", ox - 2.0, 2.9, -1.0, 1.5, t, undefined, RED);
  }
};
const rome: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 4) return;
  L(out, 4, "taxed urine", "URINE TAX", ox, 3.0, -3.0, 2.0, t, undefined, RED);
  L(out, 4, "tanners used", "LEATHER", ox - 4, 2.2, -1.0, 1.2, t, undefined, PUR);
};
const pizzeria: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 5) return;
  L(out, 5, "one piece is called", "1 PIECE = 1 SHARE", ox + 0.9, 2.2, -1.7, 2.0, t, "imagine a company", BLU);
  L(out, 5, "imagine a company", "THE COMPANY", ox + 0.9, 2.2, -1.7, 1.8, t, "cut it into", RED);
  L(out, 5, "a million slices", "1,000,000 SLICES", ox + 0.9, 2.2, -1.7, 2.0, t, "own one slice", RED);
  L(out, 5, "one millionth", "1 / 1,000,000", ox + 1.6, 2.3, -1.3, 1.7, t, undefined, GRN);
  L(out, 5, "two dividends", "DIVIDENDS", ox + 2.6, 2.6, -0.4, 1.4, t, undefined, GRN);
  L(out, 5, "every three months", "EVERY 3 MONTHS", ox + 0.4, 2.2, -1.6, 1.7, t, undefined, BLU);
  if (has(5, "two dividends") && t > at(5, "some companies share")) for (let k = 0; k < 8; k++) { const u = ((t - at(5, "some companies share")) * 0.7 + hh(k, 2)) % 1; out.fx.push({ key: "goldF", cw: 200, ch: 200, draw: fxGold, x: ox + 2.0 + hh(k, 3) * 1.2, y: 3.0 - u * 1.8, z: -0.3, w: 0.14, h: 0.14 }); }
};
const hq: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 5) return;
  L(out, 5, "a small piece of ownership", "A PIECE OF A COMPANY", ox - 2, 18, -4, 5, t, undefined, RED);
  L(out, 5, "sells shares", "SELLS SHARES = $$$", ox - 2, 18, -4, 5, t, "instead of borrowing", GRN);
  L(out, 5, "to build factories", "FACTORY", ox + 10, 7.2, -9, 2.2, t, "instead of borrowing", BLU);
  L(out, 5, "open shops", "SHOPS", ox + 3, 4.2, -3.6, 1.6, t, "instead of borrowing", PUR);
  L(out, 5, "hire people", "JOBS", ox - 6, 4.2, -3.6, 1.4, t, "instead of borrowing", GRN);
};
const trading: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part === 5) {
    L(out, 5, "the shares price goes up", "PRICE UP", ox + 4.0, 6.9, -4.6, 1.8, t, "then you can sell", GRN);
    L(out, 5, "then you can sell", "SELL FOR MORE", ox + 1.5, 2.6, 2.6, 1.6, t, "two dividends", GRN);
    L(out, 5, "a giant auction", "AUCTION", ox - 1.5, 6.9, -4.6, 1.8, t, "more buyers than", PUR);
    L(out, 5, "more buyers than", "BUYERS > SELLERS", ox - 1.5, 6.9, -4.6, 2.6, t, "more sellers than", GRN);
    L(out, 5, "more sellers than", "SELLERS > BUYERS", ox - 1.5, 6.9, -4.6, 2.6, t, "thats why prices", RED);
    L(out, 5, "in the future", "FUTURE VALUE", ox, 3.2, -4.6, 2.0, t, undefined, BLU);
  }
  if (s.part === 6) L(out, 6, "jump up and down", "UP & DOWN!", ox - 1.5, 6.9, -4.6, 2.2, t, undefined, RED);
};
const amsterdam: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 5) return;
  L(out, 5, "sixteen-oh-two", "1602", ox - 4, 6, 0, 1.6, t, undefined, PUR);
  L(out, 5, "the dutch east", "DUTCH EAST INDIA CO.", ox + 2, 8.6, 9, 4.2, t, undefined, BLU);
};
const coaster: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 5) return;
  L(out, 5, "goes bust", "BUST = $0", ox + 11, 6.5, -2, 2.2, t, undefined, RED);
};
const net: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 6) return;
  L(out, 6, "a bank sits", "BANK", ox, 4.4, -3, 1.2, t, "crypto replaces", BLU);
  L(out, 6, "private record book", "PRIVATE BOOK", ox, 4.4, -3, 2.0, t, "crypto replaces", BLU);
  L(out, 6, "with everyone", "EVERYONE", ox, 4.4, -2, 1.8, t, undefined, GRN);
  L(out, 6, "two thousand nine", "BITCOIN 2009", ox, 4.6, -2, 2.2, t, undefined, "#d87010");
};
const ledger: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 6) return;
  L(out, 6, "by codes", "CODES", ox - 5.2, 2.2, -2, 1.2, t, "normally when you", PUR);
  L(out, 6, "shared record book", "SHARED BOOK", ox - 2.4, 2.2, -2, 1.8, t, "normally when you", BLU);
  L(out, 6, "of every payment", "EVERY PAYMENT", ox - 3.5, 2.2, -2, 2.0, t, "thousands of computers", BLU);
  L(out, 6, "called a block", "BLOCK", ox - 0.5, 2.0, 1.2, 1.0, t, "a blockchain", PUR);
  L(out, 6, "locked to the one", "LOCKED", ox + 1.9, 2.0, 1.2, 1.1, t, "a blockchain", RED);
  L(out, 6, "a blockchain", "BLOCKCHAIN", ox + 3.5, 2.4, 1.2, 2.2, t, undefined, GRN);
  L(out, 6, "private key", "PRIVATE KEY", ox + 5.2, 2.6, -2.6, 1.8, t, "the first crypto", "#d87010");
  L(out, 6, "no reset", "NO RESET", ox + 5.2, 2.6, -2.6, 1.6, t, undefined, RED);
  if (has(6, "and if you lose") && t > at(6, "and if you lose")) { const u = Math.min(1, (t - at(6, "and if you lose")) / 0.8); if (u < 1) out.fx.push({ key: "keyFall", cw: 400, ch: 200, draw: (p) => fxKey(p), x: ox + 3.6, y: 1.2 - u * 1.2, z: -1.0, w: 0.3, h: 0.15, rot: u * 4 }); }
};
const globe: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 6) return;
  L(out, 6, "each keep a copy", "1 BOOK, 1000s OF COPIES", ox, 3.2, -2, 5, t, "when you send", BLU);
  L(out, 6, "they check", "CHECKING...", ox, 3.0, 2, 2.4, t, "then the payment", GRN);
  L(out, 6, "to cheat", "CHEAT?", ox, 3.0, 0, 1.8, t, "practically impossible", RED);
  L(out, 6, "practically impossible", "REJECTED!", ox, 3.0, 0, 2.2, t, undefined, RED);
};
const apartment: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 6) return;
  L(out, 6, "ten thousand bitcoin", "10,000 BTC", ox - 1.4, 2.3, -2.5, 1.2, t, "years later", "#d87010");
  L(out, 6, "hundreds of millions", "$ HUNDREDS OF MILLIONS", ox + 1.1, 2.6, -1.2, 1.6, t, undefined, GRN);
};
const phoneshop: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part !== 7) return;
  L(out, 7, "buy now pay later", "BUY NOW, PAY LATER", ox + 0.6, 2.4, -1.5, 2.2, t, "pay the full bill", PUR);
  L(out, 7, "theres usually no interest", "FULL = NO INTEREST", ox + 0.6, 2.4, -1.5, 2.2, t, "leave some unpaid", GRN);
  L(out, 7, "charged interest", "LEFTOVER = INTEREST", ox + 0.6, 2.4, -1.5, 2.3, t, "and that interest", RED);
  L(out, 7, "the small minimum", "MINIMUM", ox + 0.6, 2.4, -1.5, 1.4, t, "a cheap phone", RED);
  L(out, 7, "costing much more", "$$$ + YEARS", ox + 0.6, 2.4, -1.5, 1.6, t, undefined, RED);
};
const houses: StageFn = (out, cam, t, t0, ox, s) => {
  if (s.part === 4) { L(out, 4, "three property tax", "PROPERTY TAX", ox, 6.4, -3.6, 2.4, t, undefined, RED); L(out, 4, "every year", "EVERY YEAR", ox, 5.4, -3.6, 1.8, t, undefined, BLU); }
  if (s.part !== 8) return;
  L(out, 8, "the home itself", "HOME = GUARANTEE", ox, 6.6, -3.6, 3.0, t, "how does it work", BLU);
  L(out, 8, "the lender can take", "BANK CAN TAKE IT", ox, 6.6, -3.6, 3.0, t, "how does it work", RED);
  L(out, 8, "huge amount", "$$$$$", ox, 6.4, -3.6, 1.8, t, "step one", RED);
  L(out, 8, "the down payment", "DOWN PAYMENT", ox + 0.2, 2.6, 1.6, 1.6, t, "step two", GRN);
  L(out, 8, "step three", "EVERY MONTH", ox - 15, 2.0, 3.0, 1.8, t, "the house is the", BLU);
  L(out, 8, "fifteen", "15 YEARS", ox, 2.0, 3.0, 1.6, t, "the house is the", BLU);
  L(out, 8, "or thirty", "30 YEARS", ox + 15, 2.0, 3.0, 1.6, t, "the house is the", BLU);
  L(out, 8, "called foreclosure", "FORECLOSURE", ox, 6.4, -3.6, 2.6, t, "now look inside", RED);
  if (has(8, "now look inside") && t > at(8, "now look inside") - 0.1 && t < at(8, "until the last")) {
    const k = 0.85 - 0.6 * Math.min(1, Math.max(0, (t - at(8, "but each month")) / 3.5));
    const kq = Math.round(k * 24) / 24;
    pop(out, "pie" + kq, 300, 300, (p) => fxPie(p, kq), ox + 0.9, 1.6, 1.3, 0.9, t, at(8, "its split in two"));
    L(out, 8, "pays the interest", "INTEREST", ox + 1.9, 2.0, 1.3, 1.0, t, "until the last", RED);
    L(out, 8, "pays off the loan", "LOAN", ox + 1.9, 1.4, 1.3, 0.8, t, "until the last", GRN);
  }
  L(out, 8, "fully yours", "PAID!", ox + 0.9, 2.5, 1.2, 1.1, t, "and the word itself", GRN);
};
const STAGES: Record<SetName, StageFn> = { shop, studio, square, factory, budapest, home, town, cafe, kiosk, bank, snowhill, babylon, control, civic, office, oldeng, rome, pizzeria, hq, trading, amsterdam, coaster, net, ledger, globe, apartment, phoneshop, houses };
export type { V3 };
void spark; void ping0; void card; void putSide; void hh; void INK; void bodySide;
function ping0() { return 0; }
