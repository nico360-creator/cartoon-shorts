// Our cast as lit flat sprites in the 3D world (the bridge short card system): Roman builders, Pliny, scientists,
// engineers, a modern builder, tourists, plus effect cards (concrete faces, waves, boards, drops, steam, sparkles).
// Cards and effects live on the NOINK layer.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxPuff, fxContact, fxShadow, SKINS, Outfit, Expr, FrontOpts, SideOpts,
  fxSparkle, fxSweat, fxSplash, fxBoard, fxDrops, fxArrow, fxCloud,
} from "./toon";
import { fxFaceCard, fxFace, fxKettle, fxWave, fxMagnifier, fxHeap, FaceKind, FaceOpts } from "./fx";
import * as S from "./story";
import { FPS, SHOTS, V3, clamp01, hh } from "./story";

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
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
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
let LNAME: "day" | "golden" | "night" = "day";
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
const CONTACT: Record<"day" | "golden" | "night", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.3, 0.32, 0.45] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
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


// ---------------- the cast ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };
const q2 = (v: number) => Math.round(v * 30) / 30;
const SKN = SKINS;
const ROMAN = (v: number): Outfit => {
  const col = ["#b8483c", "#c99a3a", "#5d7a3a", "#a8724a", "#3f6fb5", "#8a5a8a"][v % 6];
  return { jacket: col, dress: col, pants: SKN[(v + 1) % 4], boots: "#7a4a2a", hat: "hair", hair: ["#3a2a1c", "#6b4a2a", "#2a201a", "#8a8a8a"][v % 4], skin: SKN[(v + 1) % 4],
    belt: "#6e4a2c", moustache: v % 3 === 1 ? "#3a2a1c" : undefined };
};
const PLINY_O: Outfit = { jacket: "#f1ede2", dress: "#f1ede2", sash: "#8a3b5a", pants: SKN[1], boots: "#7a4a2a", hat: "hair", hair: "#9a9a9a", build: "stout", skin: SKN[1] };
const SCI = (v: number): Outfit => ({ jacket: "#f6f6f2", pants: ["#3b3f52", "#4a4436", "#2f3440"][v % 3], boots: "#3a2a20", hat: "hair", hair: ["#2a201a", "#c99a4a", "#6b4a2a"][v % 3],
  long: v === 1 ? "#c99a4a" : undefined, glasses: v !== 1, skin: SKN[(v + 2) % 4], buttons: "#c9ced6" });
const ENG = (v: number): Outfit => ({ jacket: ["#e07a2c", "#3f6fb5", "#5d6b4a"][v % 3], pants: "#3b3f52", boots: "#3a2a20", hat: "hardhat", cap: "#f2c53a", hair: "#3a2a1c", skin: SKN[(v + 2) % 4], glasses: v === 1 });
const TOURIST = (v: number): Outfit => ({ jacket: ["#ff8a3c", "#3fb5a0", "#e2453c", "#f2c53a"][v % 4], pants: ["#3b3f52", "#4a4436"][v % 2], boots: "#3a2a20", skin: SKN[v % 4],
  hat: v % 2 ? "cap" : "hair", cap: ["#c0453c", "#2f5f6a"][v % 2], hair: ["#2a201a", "#6b4a2a", "#c99a4a"][v % 3], long: v % 2 ? undefined : "#6b4a2a" });

/** one person card + their ground shadow */
const put = (out: Stage, cam: CamInfo, i: number, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, t: number, sc = 1, shadow = true) => {
  if (Math.hypot(x - cam.pos.x, z - cam.pos.z) < 0.6) return;
  out.places.push(person(cam, { i, o, okey }, x, y, z, { side: false, mirror: false }, { blink: lidAt(t, i), ...fo }, {}, sc));
  if (shadow) blob(out, x, y, z, sc);
};
const puff = (out: Stage, x: number, y: number, z: number, t: number, t0: number, size: number, dur = 0.8) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const k = q2(u);
  out.fx.push({ key: "puff" + k, cw: 300, ch: 300, draw: (p) => fxPuff(p, k), x, y: y + 0.4 * size * u, z, w: size, h: size, soft: true });
};
const spark = (out: Stage, k: number, x: number, y: number, z: number, w: number, yaw?: number) =>
  out.fx.push({ key: "spk" + k, cw: 200, ch: 200, draw: (p) => fxSparkle(p, k), x, y, z, w, h: w, yaw });
const sparks = (out: Stage, t: number, t0: number, pts: [number, number, number][], w: number) => {
  if (t < t0) return;
  pts.forEach(([x, y, z], i) => spark(out, q2(((t - t0) * 1.2 + i * 0.29) % 1), x, y, z, w));
};
/** a text board that pops in at t0 (scale overshoot), centre at (x, y, z), width w; gone after t1 */
const board = (out: Stage, text: string, x: number, y: number, z: number, w: number, t: number, t0: number, t1 = 1e9, yaw?: number, bg?: string, fg?: string) => {
  if (t < t0 - 0.02 || t >= t1) return;
  const u = clamp01((t - t0 + 0.02) / 0.22), k = u < 1 ? (Math.sin(u * Math.PI * 0.75) / Math.sin(Math.PI * 0.75)) * (1 + 0.15 * Math.sin(u * Math.PI)) : 1;
  const s = Math.max(0.05, Math.min(1.15, k));
  out.fx.push({ key: "board" + text + (bg ?? ""), cw: 600, ch: 300, draw: (p) => fxBoard(p, text, bg, fg), x, y, z, w: w * s, h: (w / 2) * s, yaw });
};
const drops = (out: Stage, x: number, y: number, z: number, w: number, t: number, i: number, yaw?: number) => {
  const k = q2((t * 1.4 + hh(i, 3)) % 1);
  out.fx.push({ key: "drops" + k, cw: 200, ch: 300, draw: (p) => fxDrops(p, k), x, y, z, w, h: w * 1.5, yaw });
};
const fq = (v: number) => Math.round(v * 24) / 24;
const quant = (o: FaceOpts): FaceOpts => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? fq(v) : v]));
/** a cut-away face card (900 x 750 incl. plinth strip) of width w */
const faceCard = (out: Stage, kind: FaceKind, o: FaceOpts, x: number, yBottom: number, z: number, w: number) => {
  const oo = quant(o);
  out.fx.push({ key: "faceC" + kind + JSON.stringify(oo), cw: 900, ch: 750, draw: (p) => fxFaceCard(p, kind, oo), x, y: yBottom + (w * 5) / 12, z, w, h: (w * 5) / 6, yaw: 0 });
};
/** a bare face (900 x 600) of width w, centre at (x, y, z) */
const face = (out: Stage, kind: FaceKind, o: FaceOpts, x: number, y: number, z: number, w: number) => {
  const oo = quant(o);
  out.fx.push({ key: "face" + kind + JSON.stringify(oo), cw: 900, ch: 600, draw: (p) => fxFace(p, kind, oo), x, y, z, w, h: (w * 2) / 3, yaw: 0 });
};
const rain = (out: Stage, x: number, y: number, z: number, w: number, t: number) => {
  const k = Math.floor((t * 12) % 6);
  out.fx.push({ key: "rain" + k, cw: 600, ch: 900, soft: true, draw: (p) => {
    const g = p.g; g.strokeStyle = "rgba(230,240,255,0.55)"; g.lineWidth = 4;
    for (let i = 0; i < 90; i++) { const xx = ((i * 97 + k * 40) % 640) - 20, yy = ((i * 211 + k * 150) % 980) - 40; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx - 18, yy + 70); g.stroke(); }
  }, x, y, z, w, h: w * 1.5 });
};
const wave = (out: Stage, x: number, y: number, z: number, w: number, t: number, t0: number, dur = 1.0) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const k = q2(u);
  out.fx.push({ key: "wave" + k, cw: 800, ch: 600, draw: (p) => fxWave(p, k), x, y: y + w * 0.34, z, w, h: w * 0.75 });
};
const splash = (out: Stage, x: number, y: number, z: number, w: number, t: number, t0: number, dur = 0.9) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const k = q2(u);
  out.fx.push({ key: "spl" + k, cw: 800, ch: 800, draw: (p) => fxSplash(p, k), x, y, z, w, h: w });
};

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const MY = S.MOLE_Y, [cx, , cz] = S.CAIS;
  switch (id) {
    case 1: {
      const pour = q2((t * 1.6) % 1);
      put(out, cam, 1, ROMAN(0), "r0", -1.6, MY, 29.4, { mode: "stand", expr: "grin", prop: "sack", wave: 1 }, t);
      out.fx.push({ key: "conc" + pour, cw: 300, ch: 300, draw: (p) => { for (let i = 0; i < 7; i++) { const u = (pour + i / 7) % 1; p.ell(40 + 200 * u, 50 + 190 * u * u, 22 + 8 * Math.sin(i * 2.1), 17, i % 2 ? "#b4a78e" : "#c9bca2", 6); } }, x: -0.6, y: 1.9, z: 33.0, w: 2.4, h: 2.4, mirror: cam.right.x < 0 });
      put(out, cam, 2, ROMAN(1), "r1", 1.8, MY, 28.2, { mode: "stand", expr: "grin", prop: ["shovel", q2(0.5 + 0.5 * Math.sin(t * 6))] }, t);
      put(out, cam, 3, ROMAN(2), "r2", 3.6, MY, 26.4, { mode: "stand", expr: "smile", prop: "sack" }, t);
      put(out, cam, 4, ROMAN(4), "r4", -3.6, MY, 25.5, { mode: "stand", expr: "laugh", wave: q2(0.5 + 0.5 * Math.sin(t * 5)) }, t);
      puff(out, cx, 1.8, cz, t, S.SEA - 0.2, 4, 0.9);
      break;
    }
    case 2: {
      board(out, "STILL HERE", 0, 10.5, 26, 7, t, S.STILL - 0.05);
      for (let i = 0; i < 3; i++) put(out, cam, 50 + i, TOURIST(i), "t" + i, -3 + i * 2.6, MY - 0.3, 28.5 - i * 0.6, { mode: "stand", expr: (["grin", "laugh", "smile"] as Expr[])[i], wave: i !== 2 ? 1 : undefined }, t);
      sparks(out, t, S.STILL, [[5.3, 1.6, 20], [5.3, 2.2, 8], [4.7, 1.0, 40.6]], 1.2);
      break;
    }
    case 3: {
      const X = S.MX;
      board(out, "50 YEARS", X - 0.5, 7.4, 20, 5, t, S.FIFTY - 0.1);
      put(out, cam, 60, ENG(0), "e0", X - 2.5, MY, 13, { mode: "stand", expr: t >= S.CRUMBLE + 0.3 ? "shock" : "nervous" }, t);
      for (let i = 0; i < 3; i++) splash(out, X + 3.5 + i * 0.8, 1.2, 18 + i * 0.5, 4, t, S.CRUMBLE + 0.55 + i * 0.12);
      break;
    }
    case 4: {
      for (let i = 0; i < 6; i++) put(out, cam, 10 + i, ROMAN(i), "r" + i, -3.5 + (i % 3) * 3.4, MY, 20 + Math.floor(i / 3) * 4 - (i % 2), { mode: "stand", expr: i % 2 ? "grin" : "smile", prop: i % 3 === 1 ? ["shovel", q2(0.5 + 0.5 * Math.sin(t * 6 + i))] : i % 3 === 2 ? "sack" : null, wave: i === 0 && t >= S.SUNK ? 1 : undefined }, t);
      for (let i = 0; i < 2; i++) splash(out, cx + (i ? 3 : -3), 2.2, cz + 4, 6, t, S.SUNK + 0.4 + i * 0.1);
      const HEAP: [string, "lime" | "rubble" | "ash", number, number][] = [["LIME", "lime", -3.0, S.LIME], ["RUBBLE", "rubble", 0, S.RUBBLE], ["VOLCANIC ASH", "ash", 3.0, S.ASH]];
      for (const [txt, kind, x, t0] of HEAP) {
        if (t < t0 - 0.1) continue;
        const k = Math.min(1, (t - t0 + 0.1) / 0.2);
        out.fx.push({ key: "heap" + kind, cw: 600, ch: 300, draw: (p) => fxHeap(p, kind), x, y: MY + 0.6 * k, z: 29.2, w: 2.4 * k, h: 1.2 * k });
        board(out, txt, x, MY + 3.4 + (kind === "rubble" ? 1.6 : 0), 29.2, 3.0, t, t0 - 0.05);
        puff(out, cx + x * 0.6, 1.8, cz - 1, t, t0 + 0.15, 2.6, 0.7);
      }
      break;
    }
    case 5: {
      for (let i = 0; i < 5; i++) {
        const z = -2 - i * 5.5, per = 1.25, ph = (i * 0.37) % 1;
        for (let n = 0; n < 6; n++) { const t0 = S.ATTACKED - 0.6 + (n + ph) * per; wave(out, 6.0, 0, z, 6 + (t0 > S.STORMS - 0.5 ? 2.5 : 0), t, t0, 1.05); }
      }
      rain(out, 14, 5, -2, 12, t);
      board(out, "SALT", 10, 8.6, -12, 3.6, t, S.SALT - 0.05, S.TWOK - 0.05, undefined, "#f4f0e6", "#3a5a8a");
      if (t >= S.TWOK - 0.05) { const y = Math.max(1, Math.round((2000 * clamp01((t - S.TWOK) / 1.4)) / 50) * 50); board(out, String(y) + " YEARS", 10, 8.6, -12, 4.6, t, S.TWOK - 0.05); }
      break;
    }
    case 6: {
      const [tx, ty, tz] = S.TEMPLE;
      for (let i = 0; i < 5; i++) puff(out, tx - 8 + i * 4, ty + 1, tz + 4 + (i % 2) * 2, t, S.FELL + 0.35 + i * 0.05, 9, 1.1);
      sparks(out, t, S.DIDNT - 0.1, [[4, MY + 0.8, -46], [2, MY + 0.6, -58], [5, MY - 1.5, -36]], 2.2);
      board(out, "STILL STANDING", -11, 13, -71, 9, t, S.DIDNT - 0.1);
      break;
    }
    case 7: {
      const [px, py, pz] = S.PLINY, brag = t >= S.STRONGER - 0.07;
      put(out, cam, 5, PLINY_O, "pliny", px, py, pz, { mode: "stand", expr: brag ? "laugh" : t >= S.BRAGGED - 0.07 ? "grin" : "smile", prop: "paper", wave: brag ? q2(0.6 + 0.4 * Math.sin(t * 7)) : undefined }, t);
      put(out, cam, 6, ROMAN(3), "r3", px + 1.5, py, pz - 1.0, { mode: "stand", expr: brag ? "stare" : "neutral" }, t);
      board(out, "PLINY", px - 0.35, py + 2.65, pz, 1.0, t, S.PLINY_T - 0.05, S.STRONGER - 0.1, undefined, "#f4f0e6", "#8a3b5a");
      board(out, "STRONGER EVERY DAY!", px + 0.4, py + 2.9, pz - 0.3, 2.6, t, S.STRONGER - 0.07);
      break;
    }
    case 8: {
      sparks(out, t, 21.4, [[5.25, 0.6, 2], [5.25, 1.4, -1], [5.25, 0.9, 5], [5.25, 1.8, -4], [5.25, 0.4, 8]], 0.9);
      board(out, "NOT KIDDING", 5.5, 4.6, 0, 3.6, t, S.KIDDING - 0.1);
      break;
    }
    case 9: case 10: {
      const [lx, ly, lz] = S.LAB, bt = ly + S.BENCH_H;
      face(out, "roman", {}, lx, bt + 0.3335, lz + 0.006, 1.0);
      const cheer = id === 10 && t >= S.SECRET - 0.07;
      put(out, cam, 20, SCI(0), "s0", lx + 0.35, ly, lz - 0.75, { mode: "stand", expr: cheer ? "laugh" : t >= S.LUMPS ? "shock" : "neutral", wave: (id === 9 && f < 776) || cheer ? 1 : undefined }, t);
      if (id === 9 && f < 776) {
        const k = S.smooth((t - 23.5) / 0.6);
        out.fx.push({ key: "magnifier", cw: 300, ch: 400, draw: fxMagnifier, x: lx + 0.42 - 0.28 * k, y: bt + 0.42, z: lz + 0.12, w: 0.36, h: 0.48, yaw: 0 });
        board(out, "LIME", lx - 0.15, bt + 0.95, lz + 0.05, 0.42, t, S.LIME2 - 0.05);
      }
      if (f >= 776) {
        put(out, cam, 21, SCI(1), "s1", lx - 0.9, ly, lz - 0.6, { mode: "stand", expr: cheer ? "laugh" : id === 10 ? "shock" : "stern", wave: id === 10 && t >= S.PROVED ? q2(0.5 + 0.5 * Math.sin(t * 7)) : undefined }, t);
        put(out, cam, 22, SCI(2), "s2", lx + 1.15, ly, lz - 0.5, { mode: "stand", expr: cheer ? "grin" : id === 10 ? "shock" : "stare" }, t);
      }
      if (id === 9) board(out, "SLOPPY MIXING?", lx + 0.1, bt + 1.55, lz - 0.2, 1.7, t, S.SLOPPY - 0.08);
      if (id === 10) {
        board(out, "2023", lx - 0.65, bt + 1.7, lz - 0.2, 1.1, t, S.Y2023 - 0.05, S.SECRET - 0.1, undefined, "#f4f0e6", "#2f5f9a");
        board(out, "MIT", lx + 0.8, bt + 1.7, lz - 0.2, 0.9, t, S.MIT - 0.05, S.SECRET - 0.1, undefined, "#a31f34", "#ffffff");
        board(out, "THE SECRET!", lx + 0.05, bt + 1.65, lz - 0.2, 1.6, t, S.SECRET - 0.08);
        sparks(out, t, S.SECRET - 0.05, [[lx - 0.3, bt + 0.4, lz + 0.05], [lx + 0.3, bt + 0.2, lz + 0.05], [lx, bt + 0.75, lz + 0.05]], 0.22);
      }
      break;
    }
    case 11: {
      const [mx, my, mz] = S.MIX, hot = t >= S.HOT - 0.07;
      put(out, cam, 30, ROMAN(0), "r0", mx - 1.9, my, mz + 0.5, { mode: "stand", expr: hot ? "shock" : "grin", prop: t < S.HOT ? "sack" : null, wave: hot ? 1 : undefined }, t);
      put(out, cam, 31, ROMAN(2), "r2", mx + 1.9, my, mz + 0.5, { mode: "stand", expr: hot ? "pained" : "smile", wave: t >= S.WATER - 0.3 && t < S.WATER + 0.8 ? 1 : undefined }, t);
      if (hot) out.fx.push({ key: "sweat", cw: 200, ch: 200, draw: fxSweat, x: mx + 1.8, y: my + 2.1, z: mz + 0.4, w: 0.35, h: 0.35 });
      board(out, "QUICKLIME", mx - 1.7, my + 2.9, mz, 2.0, t, S.QUICK - 0.05, S.HOT - 0.1, undefined, "#f4f0e6", "#5a5a6a");
      puff(out, mx - 0.9, my + 0.7, mz + 0.2, t, S.QUICK + 0.1, 1.3, 0.8);
      if (t >= S.WATER - 0.2 && t < S.WATER + 0.9) drops(out, mx + 1.2, my + 1.2, mz + 0.3, 0.5, t, 2);
      board(out, "HOT!", mx + 0.2, my + 3.0, mz, 1.6, t, S.HOT - 0.07, S.LEAVES + 0.5, undefined, "#ffb347", "#c8323a");
      for (let i = 0; i < 10; i++) puff(out, mx - 1.0 + (i % 4) * 0.7, my + 0.9, mz + (i % 2) * 0.4, t, S.HOT - 0.1 + i * 0.22, 1.6 + (i % 3) * 0.4, 1.3);
      board(out, "LUMPS!", mx + 0.2, my + 3.0, mz, 1.6, t, S.LEAVES + 0.5);
      break;
    }
    case 12: case 14: {
      const [dx, dy, dz] = S.DIO, st = S.faceAt(id, t);
      faceCard(out, "roman", st, dx, dy, dz + 0.22, S.BLK_W + 0.4);
      if (id === 12) {
        board(out, "LIME LUMP", dx + 1.2, dy + 5.7, dz + 0.4, 2.2, t, S.TRICK - 0.1, S.SNEAKS);
        if (t >= S.SNEAKS - 0.4 && t < 38.6) drops(out, dx - 0.2, dy + 5.6, dz + 0.4, 0.5, t, 4, 0);
        board(out, "WATER", dx - 0.9, dy + 5.7, dz + 0.4, 1.8, t, S.SNEAKS - 0.05, S.TURNSBACK - 0.1, undefined, "#dff1ff", "#2f6fae");
        board(out, "STONE", dx - 0.9, dy + 5.7, dz + 0.4, 1.8, t, S.STONE - 0.05, S.SHUT - 0.1, undefined, "#f4f0e6", "#5a5a6a");
        board(out, "SEALED!", dx + 0.2, dy + 5.7, dz + 0.4, 2.4, t, S.SHUT - 0.05);
        sparks(out, t, S.SHUT - 0.05, [[dx + 0.1, dy + 3.5, dz + 0.5], [dx + 0.3, dy + 2.0, dz + 0.5], [dx - 0.1, dy + 4.6, dz + 0.5]], 0.6);
      }
      break;
    }
    case 13: {
      const [kx, ky, kz] = S.KITCH, top = ky + S.BENCH_H;
      const sh = t >= S.CRUST - 0.05 ? q2(((t - S.CRUST) * 1.2) % 1) : 0;
      out.fx.push({ key: "kettle" + sh, cw: 600, ch: 600, draw: (p) => fxKettle(p, sh), x: kx, y: top + 0.3, z: kz - 0.2, w: 0.62, h: 0.62, yaw: 0 });
      board(out, "KETTLE CRUST", kx + 0.02, top + 0.7, kz - 0.25, 0.5, t, S.KETTLE - 0.08);
      break;
    }
    case 15: {
      const [lx, ly, lz] = S.LAB, bt = ly + S.BENCH_H, tx = lx - 5, st = S.testAt(t);
      face(out, "roman", { open: 1, water: st.water ? 1 : 0, dissolve: st.roman, seal: st.roman }, tx - 0.45, bt + 0.44, lz + 0.006, 0.6);
      face(out, "plain", { open: 1, water: st.water ? 1 : 0 }, tx + 0.45, bt + 0.44, lz + 0.006, 0.6);
      board(out, "ROMAN", tx - 0.45, bt + 0.82, lz + 0.02, 0.5, t, S.TEAM - 0.05, S.WEEKS - 0.1, undefined, "#f4f0e6", "#8a3b5a");
      board(out, "MODERN", tx + 0.45, bt + 0.82, lz + 0.02, 0.5, t, S.TEAM + 0.3, S.WEEKS - 0.1, undefined, "#f4f0e6", "#3a5a8a");
      if (st.water) for (const sx of [-1, 1]) drops(out, tx + sx * 0.45, bt + 0.82, lz - 0.2, 0.14, t, sx + 5);
      if (st.water) { if (st.roman < 0.9) drops(out, tx - 0.45, bt + 0.15, lz - 0.05, 0.12, t, 7); drops(out, tx + 0.45, bt + 0.15, lz - 0.05, 0.12, t, 8); }
      board(out, "2 WEEKS", tx, bt + 1.15, lz - 0.1, 0.9, t, S.WEEKS - 0.08, S.HEALED - 0.15, undefined, "#f4f0e6", "#2f5f9a");
      board(out, "HEALED!", tx - 0.45, bt + 1.15, lz - 0.1, 0.7, t, S.HEALED - 0.05);
      board(out, "LEAKING", tx + 0.5, bt + 1.15, lz - 0.1, 0.7, t, S.LEAKING - 0.08, 1e9, undefined, "#dff1ff", "#2f6fae");
      sparks(out, t, S.HEALED, [[tx - 0.45, bt + 0.5, lz + 0.03], [tx - 0.4, bt + 0.32, lz + 0.03]], 0.12);
      put(out, cam, 23, SCI(1), "s1", tx - 1.25, ly, lz - 0.6, { mode: "stand", expr: t >= S.HEALED ? "laugh" : "neutral", wave: t >= S.HEALED ? 1 : undefined }, t);
      put(out, cam, 24, SCI(0), "s0", tx + 1.3, ly, lz - 0.6, { mode: "stand", expr: t >= S.LEAKING - 0.05 ? "pained" : "neutral" }, t);
      break;
    }
    case 16: {
      const X = S.MX;
      put(out, cam, 61, ENG(0), "e0", X - 0.5, MY, 25.5, { mode: "stand", expr: t >= S.STRONGER2 - 0.07 ? "laugh" : "grin", wave: t >= S.STRONGER2 - 0.07 ? 1 : undefined }, t);
      board(out, "DAY 1", X + 2.0, MY + 3.4, 25, 2.2, t, S.DAYONE - 0.1);
      sparks(out, t, S.STRONGER2 - 0.05, [[X + 2.5, MY - 0.8, 20.2], [X - 2.5, MY - 1.5, 20.2]], 0.8);
      break;
    }
    case 17: {
      const [dx, dy, dz] = S.DIO2, st = S.rebarAt(t);
      faceCard(out, "modern", { rust: st.rust, swell: st.swell, crack: st.crack, fall: st.fall }, dx, dy, dz + 0.22, S.BLK_W + 0.4);
      board(out, "STEEL BARS", dx + 0.3, dy + 5.5, dz + 0.4, 2.6, t, S.STEEL - 0.05, S.RUST - 0.1, undefined, "#f4f0e6", "#3a5a8a");
      board(out, "RUST", dx - 1.3, dy + 5.5, dz + 0.4, 1.6, t, S.RUST - 0.05, 1e9, undefined, "#ffcf9e", "#a5532a");
      board(out, "SWELL", dx + 1.2, dy + 5.5, dz + 0.4, 1.7, t, S.SWELL - 0.05, 1e9, undefined, "#ffcf9e", "#a5532a");
      puff(out, dx + 0.2, dy + 0.4, dz + 0.6, t, S.WITHIN + 0.35, 1.8, 0.8);
      break;
    }
    case 18: {
      const [dx, dy, dz] = S.DIO;
      faceCard(out, "roman", { open: 1, dissolve: 1, seal: 1 }, dx, dy, dz + 0.22, S.BLK_W + 0.4);
      put(out, cam, 62, ENG(1), "e1", dx - 1.4, dy, dz + 4.4, { mode: "stand", expr: t >= S.FIXES - 0.07 ? "laugh" : "grin", prop: "paper" }, t);
      put(out, cam, 63, ENG(2), "e2", dx + 0.1, dy, dz + 4.9, { mode: "stand", expr: t >= S.FIXES - 0.07 ? "grin" : "smile", prop: ["shovel", q2(0.5 + 0.5 * Math.sin(t * 6))] }, t);
      put(out, cam, 64, ROMAN(1), "r1", dx + 1.6, dy, dz + 4.3, { mode: "stand", expr: t >= S.RECIPE - 0.07 ? "laugh" : "grin", wave: t >= S.RECIPE - 0.07 ? q2(0.5 + 0.5 * Math.sin(t * 6)) : undefined }, t);
      board(out, "ROMAN RECIPE", dx - 0.1, dy + 3.4, dz + 4.4, 2.8, t, S.RECIPE - 0.07, S.FIXES - 0.1);
      board(out, "SELF-HEALING", dx - 0.1, dy + 3.4, dz + 4.4, 3.0, t, S.FIXES - 0.07, 1e9, undefined, "#f4f0e6", "#2f8a5a");
      break;
    }
    case 19: {
      sparks(out, t, S.MISTAKE - 0.1, [[5.3, 2.0, 14], [4.7, 1.0, 40.7], [5.3, 1.3, 4]], 1.4);
      for (let i = 0; i < 2; i++) put(out, cam, 70 + i, TOURIST(i + 1), "t" + i, -2.5 + i * 2.4, MY - 0.3, 28.5, { mode: "stand", expr: i ? "smile" : "grin", wave: i ? undefined : 1 }, t, 1.0);
      break;
    }
  }
  return out;
};
void fxShadow; void bodySide; void fxArrow; void fxCloud; void bodyFront;
export type { V3, SideOpts };
