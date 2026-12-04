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
  const p: V3 = [ox + n.p[0], n.p[1], n.p[2]];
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
const PROPS: Record<string, (t: number) => PropDraw> = {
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
const STAGES: Record<SetName, StageFn> = { shop, studio, square, factory, budapest, home };
export type { V3 };
void spark; void ping0; void card; void putSide; void hh; void INK; void bodySide;
function ping0() { return 0; }
