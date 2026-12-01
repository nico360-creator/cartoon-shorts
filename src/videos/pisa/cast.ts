// Our cast as lit flat sprites in the 3D world (the bridge short card system): medieval builders and townsfolk, the
// master builder, Pisan soldiers, a 1934 official, engineers, tourists, plus effect cards (banners, text boards, the
// banana, water drops, splash, soil, concrete, jolt lines, gulls). Cards and effects live on the NOINK layer.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxBurst, fxPuff, fxContact, fxShadow, SKINS, Outfit, Expr, FrontOpts, SideOpts,
  fxSparkle, fxSweat, fxGull, fxSplash, fxBanner, fxBoard, fxBanana, fxDrops, fxSoil, fxConcrete, fxJolt, fxStars, fxArrow,
} from "./toon";
import {
  FPS, SHOTS, V3, smooth, clamp01, hh, TOWER, DIO, DIO_S, FIELD, BENCH, SH, R_BASE, R_COL, towerAt, towerPt, quakeAt, spongeAt, SPONGE_H, CRASH,
  FALLING, WAR0, Y1173, FANCY, NOTICED, LEANING, CLAY, DEEP, KEPT, TOPPLED, GENOA, LUCCA, FLORENCE, PUTDOWN, NOBODY, HUNDRED,
  SPONGE, PRESS, SQUISH, SHORTSIDE, HEAVY, SQUEEZE, FIRM, RETURNED, TAKE, BANANA, Y1934, MUSSO, PUMP, BASE_T, LUCKY, CONFIDENT, UNLUCKY, MORE,
  Y1990, SHUT, PILED, TONS, SUCKED, PULLING, CM45, SOFT, ABSORB, QUAKE_T, LEAN_T,
} from "./story";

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
const BUILDER = (v: number): Outfit => ({ jacket: ["#8a5a3c", "#5d6b4a", "#4a6a9a", "#a8724a"][v % 4], pants: ["#4a4436", "#3b3f52", "#5a4a3a"][v % 3], boots: "#3a2a20",
  hat: v % 2 ? "cap" : "hair", cap: ["#c0453c", "#6e5a46", "#2f5f6a"][v % 3], hair: ["#3a2a1c", "#6b4a2a", "#2a201a", "#8a8a8a"][v % 4], skin: SKN[v % 4],
  moustache: v % 3 === 1 ? "#3a2a1c" : undefined });
const MASTER: Outfit = { jacket: "#7a3b5a", pants: "#3b3f52", boots: "#2a201a", hat: "cap", cap: "#c0453c", hair: "#6b4a2a", moustache: "#6b4a2a", build: "stout", buttons: "#d9a441", skin: SKN[1] };
const SOLD = (v: number): Outfit => ({ jacket: "#b8323a", pants: ["#3b3f52", "#4a4436"][v % 2], boots: "#2a201a", hat: "hardhat", cap: "#9aa3ad", belt: "#f1efe6", skin: SKN[v % 4],
  moustache: v % 3 === 0 ? "#3a2a1c" : undefined });
const OFFICIAL: Outfit = { jacket: "#26242c", pants: "#26242c", boots: "#141218", hat: "cap", cap: "#26242c", build: "stout", buttons: "#e8c45a", belt: "#4a3a2a", skin: SKN[1] };
const ENG = (v: number): Outfit => ({ jacket: ["#e07a2c", "#3f6fb5", "#5d6b4a"][v % 3], pants: "#3b3f52", boots: "#3a2a20", hat: "hardhat", cap: "#f2c53a", hair: "#3a2a1c", skin: SKN[(v + 2) % 4], glasses: v === 1 });
const FOLK = (v: number): Outfit => ({ jacket: ["#7b5ac9", "#c25a7a", "#3f6fb5", "#d9a441", "#5d7a3a", "#b5653f"][v % 6], pants: ["#3b3f52", "#4a4436", "#2f3440"][v % 3],
  boots: "#3a2a20", skin: SKN[(v + 1) % 4], hat: v % 3 === 1 ? "cap" : "hair", cap: ["#c0453c", "#2f5f6a", "#d9a441"][v % 3], hair: ["#2a201a", "#6b4a2a", "#c99a4a", "#8a5a34"][v % 4],
  long: v % 2 ? ["#6b4a2a", "#c99a4a", "#2a201a"][v % 3] : undefined, moustache: v % 4 === 2 ? "#3a2a1c" : undefined });
const MEDIEVAL = (v: number): Outfit => ({ ...FOLK(v), hat: v % 3 === 0 ? "bonnet" : v % 3 === 1 ? "cap" : "hair", dress: v % 3 === 0 ? ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] : undefined });
const TOURIST = (v: number): Outfit => ({ ...FOLK(v + 2), jacket: ["#ff8a3c", "#3fb5a0", "#e2453c", "#f2c53a"][v % 4], hat: v % 2 ? "cap" : "hair" });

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
const puff = (out: Stage, x: number, y: number, z: number, t: number, t0: number, size: number, dur = 0.8) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const k = q2(u);
  out.fx.push({ key: "puff" + k, cw: 300, ch: 300, draw: (p) => fxPuff(p, k), x, y, z, w: size, h: size, soft: true });
};
const spark = (out: Stage, k: number, x: number, y: number, z: number, w: number, yaw?: number) =>
  out.fx.push({ key: "spk" + k, cw: 200, ch: 200, draw: (p) => fxSparkle(p, k), x, y, z, w, h: w, yaw });
/** a text board that pops in at t0 (scale overshoot), centre at (x, y, z), width w */
const board = (out: Stage, text: string, x: number, y: number, z: number, w: number, t: number, t0: number, yaw?: number, bg?: string, fg?: string) => {
  if (t < t0 - 0.02) return;
  const u = clamp01((t - t0 + 0.02) / 0.22), k = u < 1 ? (Math.sin(u * Math.PI * 0.75) / Math.sin(Math.PI * 0.75)) * (1 + 0.15 * Math.sin(u * Math.PI)) : 1;
  const s = Math.max(0.05, Math.min(1.15, k));
  out.fx.push({ key: "board" + text + (bg ?? ""), cw: 600, ch: 300, draw: (p) => fxBoard(p, text, bg, fg), x, y, z, w: w * s, h: (w / 2) * s, yaw });
};
type Kind = "pisa" | "genoa" | "lucca" | "florence";
const banner = (out: Stage, kind: Kind, x: number, y: number, z: number, h: number, t: number) => {
  const wv = q2((t * 1.2 + x * 0.13) % 1);
  out.fx.push({ key: "ban" + kind + wv, cw: 400, ch: 700, draw: (p) => fxBanner(p, kind, wv), x: x + (h * 4 / 7) * 0.35, y: y + h / 2, z, w: (h * 4) / 7, h });
};
/** a point on the top deck of the 3-storey tower */
const deck = (lean: number, x: number, z: number) => towerPt(lean, x, SH[0] + SH[1] + SH[2], z);
const drops = (out: Stage, x: number, y: number, z: number, w: number, t: number, i: number, yaw?: number) => {
  const k = q2((t * 1.4 + hh(i, 3)) % 1);
  out.fx.push({ key: "drops" + k, cw: 200, ch: 300, draw: (p) => fxDrops(p, k), x, y, z, w, h: w * 1.5, yaw });
};
const jolt = (out: Stage, x: number, y: number, z: number, w: number, yaw?: number) =>
  out.fx.push({ key: "jolt", cw: 600, ch: 600, draw: fxJolt, x, y, z, w, h: w, yaw });

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const ts = towerAt(id, t);
  switch (id) {
    case 1: {
      if (f < 112) {
        const shock = t >= FALLING - 0.1;
        ([[4.6, 3.2, 0], [0.5, 5.2, 1], [-3.8, 3.0, 2]] as const).forEach(([x, z, i]) => {
          const [px, py, pz] = deck(ts.lean, x, z);
          put(out, cam, 10 + i, BUILDER(i), "b" + i, px, py, pz, { mode: "stand", expr: shock ? (i === 1 ? "nervous" : "shock") : "grin", prop: shock ? null : ["hammer", q2(0.5 + 0.5 * Math.sin(t * 9 + i))], wave: shock && i === 0 ? 1 : undefined }, t, 1.5, false);
        });
        if (shock) { const p = deck(ts.lean, 0, 4); jolt(out, p[0], p[1] + 2.4, p[2], 14); }
        break;
      }
      const marchX = (i: number) => 1 + 1.5 * (t - 3.7) + (i % 4) * 1.6;
      for (let i = 0; i < 8; i++) {
        const x = marchX(i) - Math.floor(i / 4) * 0.8, z = 20 + Math.floor(i / 4) * 1.6;
        putSide(out, cam, 30 + i, SOLD(i), "s" + (i % 4), x, 0.02, z, 1, { mode: "march", phase: q2((t * 1.9 + (i % 2) * 0.03) % 1), stride: 0.8, expr: "stern" }, t);
      }
      banner(out, "pisa", marchX(3) + 0.35, 0.02, 20.4, 3.6, t);
      break;
    }
    case 2: {
      board(out, "1173", -44, 4.2, 46, 3.2, t, Y1173 + 0.05);
      for (let i = 0; i < 14; i++) {
        const x = -20 + hh(i, 1) * 30, z = 11 + hh(i, 2) * 6, cheer = t >= FANCY - 0.1;
        put(out, cam, 40 + i, MEDIEVAL(i), "m" + (i % 6), x, 0.02, z, { mode: "stand", expr: cheer ? (i % 2 ? "laugh" : "grin") : (["smile", "neutral", "smile_closed"] as Expr[])[i % 3], wave: cheer && i % 3 !== 2 ? q2(0.5 + 0.5 * Math.sin(t * 8 + i)) : undefined }, t);
      }
      put(out, cam, 2, MASTER, "master", 9.5, 0.02, 15, { mode: "stand", expr: t >= FANCY ? "grin" : "smile", prop: "paper" }, t);
      for (let i = 0; i < 3; i++) put(out, cam, 10 + i, BUILDER(i), "b" + i, -5 + i * 5, 0.02, 9.5 + (i % 2), { mode: "stand", expr: "grin", prop: ["hammer", q2(0.5 + 0.5 * Math.sin(t * 9 + i * 2))] }, t);
      if (t >= FANCY) for (let i = 0; i < 4; i++) spark(out, q2(((t - FANCY) * 1.1 + i * 0.25) % 1), -6 + i * 4, 5 + (i % 2) * 4, 8.5, 1.4);
      break;
    }
    case 3: {
      if (f < 366) {
        const noticed = t >= NOTICED - 0.07;
        const [px, py, pz] = deck(ts.lean, R_COL - 0.1, 3.2);
        put(out, cam, 10, BUILDER(0), "b0", px, py, pz, { mode: "stand", expr: noticed ? "shock" : "neutral", look: noticed ? 1 : 0, wave: 1 }, t);
        if (noticed) out.fx.push({ key: "sweat", cw: 200, ch: 200, draw: fxSweat, x: px - 0.5, y: py + 2.2, z: pz + 0.3, w: 0.4, h: 0.4 });
        const [qx, qy, qz] = deck(ts.lean, 3.2, 1.0);
        put(out, cam, 11, BUILDER(1), "b1", qx, qy, qz, { mode: "stand", expr: noticed ? "nervous" : "grin", prop: noticed ? null : ["hammer", q2(0.5 + 0.5 * Math.sin(t * 9))] }, t);
        break;
      }
      ([[4.6, 3.2, 0], [0.5, 4.8, 1]] as const).forEach(([x, z, i]) => {
        const [px, py, pz] = deck(ts.lean, x, z);
        put(out, cam, 10 + i, BUILDER(i), "b" + i, px, py, pz, { mode: "stand", expr: "shock" }, t, 1.5, false);
      });
      break;
    }
    case 4: {
      const [dx] = DIO;
      board(out, "WET CLAY", dx - 0.9, -2.2, 0.12, 1.4, t, CLAY - 0.05, 0);
      for (let i = 0; i < 6; i++) drops(out, dx - 5 + i * 2, -1.6 - (i % 2) * 0.6, 0.08, 0.4, t, i, 0);
      board(out, "3 m", dx + 1.6, -0.25, 0.12, 0.95, t, DEEP - 0.1, 0);
      break;
    }
    case 5: {
      if (t >= CRASH) for (let i = 0; i < 5; i++) puff(out, 14 + i * 9, 3 + (i % 2) * 2, 2 + (i % 3) * 3, t, CRASH + i * 0.05, 18 + (i % 2) * 6, 1.0);
      for (let i = 0; i < 3; i++) put(out, cam, 40 + i, MEDIEVAL(i), "m" + i, -14 + i * 4, 0.02, 34 + i, { mode: "stand", expr: t >= CRASH ? "shock" : t >= KEPT + 0.5 ? "nervous" : "neutral" }, t, 1.4);
      break;
    }
    case 6: {
      const [fx] = FIELD;
      for (let i = 0; i < 10; i++) {
        const x = fx - 11 + 1.1 * (t - 20.8) + (i % 5) * 2.2 - Math.floor(i / 5) * 1.1, z = -6 + Math.floor(i / 5) * 1.8;
        putSide(out, cam, 30 + i, SOLD(i), "s" + (i % 4), x, 0.02, z, 1, { mode: "march", phase: q2((t * 1.9) % 1), stride: 0.8, expr: "stern" }, t);
      }
      banner(out, "pisa", fx - 11 + 1.1 * (t - 20.8) + 4 * 2.2 + 0.4, 0.02, -5.7, 4.2, t);
      const HILLS: [number, number, number, number, Kind][] = [[-10, -46, 6.6, GENOA, "genoa"], [2, -54, 8.6, LUCCA, "lucca"], [13, -46, 6.6, FLORENCE, "florence"]];
      for (const [dx, z, crest, t0, kind] of HILLS) {
        const u = clamp01((t - t0 + 0.08) / 0.35), up = 1 - (1 - u) ** 3;
        if (u <= 0) continue;
        for (const o of [-2.6, 0, 2.6]) banner(out, kind, fx + dx + o, crest - 7.5 + 7.2 * up - Math.abs(o) * 0.35, z + 2, 6.4, t + o);
      }
      break;
    }
    case 7: {
      const down = t >= PUTDOWN - 0.05, leave = t >= PUTDOWN + 0.9;
      for (let i = 0; i < 3; i++) {
        const x0 = 6 + i * 3.2, x = leave ? x0 + 1.4 * (t - PUTDOWN - 0.9) : x0;
        put(out, cam, 10 + i, BUILDER(i), "b" + i, x, 0.02, 14 + i * 0.6, { mode: leave ? "stroll" : "stand", phase: q2((t * 1.6 + i * 0.3) % 1), expr: down ? (i === 1 ? "nervous" : "neutral") : "grin", prop: down ? null : ["hammer", q2(0.5 + 0.5 * Math.sin(t * 9 + i))] }, t);
      }
      if (down) for (let i = 0; i < 3; i++) out.fx.push({ key: "tool", cw: 200, ch: 200, draw: (p) => { p.line([[30, 160], [160, 60]], "#8a5a34", 18); p.poly([[140, 40], [190, 60], [175, 95], [125, 75]], "#8d949c", 8); }, x: 6.4 + i * 3.2, y: 0.05, z: 14.6 + i * 0.6, w: 0.9, h: 0.9, flat: true, rot: i });
      const yr = 1178 + Math.floor(94 * clamp01((t - NOBODY) / (HUNDRED + 0.3 - NOBODY)));
      board(out, String(yr), 18, 9, 38, 6, t, NOBODY - 0.1);
      if (t >= 26.9) for (let i = 0; i < 4; i++) {
        const [gx, gy, gz] = deck(ts.lean, -5 + i * 3.2, 4.5 + (i % 2));
        out.fx.push({ key: "gull" + (i % 2), cw: 400, ch: 300, draw: (p) => fxGull(p, -1, i % 2 ? 0.4 : 0), x: gx, y: gy + 0.9, z: gz, w: 1.8, h: 1.35, mirror: i % 2 === 1 });
      }
      break;
    }
    case 8: case 9: {
      const [bx, , bz] = BENCH, sp = spongeAt(id, t), top = 1.0 + SPONGE_H * (1 - sp.squash);
      const holdStone = id === 9 && t < HEAVY - 0.35, slap = id === 8 && t >= PRESS - 0.2 && t < SQUISH - 0.1;
      put(out, cam, 2, MASTER, "master", bx + (id === 9 ? 0.62 : 0.36), 0.02, bz - 0.7, {
        mode: "stand", expr: id === 8 ? (t >= SQUISH ? "laugh" : t >= PRESS ? "stern" : "grin") : t >= FIRM ? "relief" : holdStone ? "pained" : "neutral",
        wave: slap || holdStone ? 1 : undefined, facing: -1,
      }, t);
      if (id === 8) {
        if (t >= SPONGE - 0.1) for (let i = 0; i < 2; i++) drops(out, bx - 0.15 + (i ? 0.3 : -0.3), 0.75, bz + 0.25, 0.22, t, i);
        const u = (t - SQUISH + 0.04) / 0.7;
        if (u > 0 && u < 1) for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45, d = 0.15 + 0.6 * u; out.fx.push({ key: "drop1", cw: 120, ch: 160, draw: (p) => fxDrops(p, 0.02), x: bx - 0.15 + Math.sin(a) * d, y: 1.25 + Math.cos(a) * d * 0.8 - 0.9 * u * u, z: bz + 0.3, w: 0.16, h: 0.22 }); }
      } else {
        if (t >= HEAVY - 0.3 && t < 37.0) for (let i = 0; i < 3; i++) drops(out, bx - 0.15 + (i - 1) * 0.3, 0.98, bz + 0.25, 0.2, t, i + 3);
        if (t >= FIRM - 0.05) spark(out, q2(((t - FIRM) * 1.2) % 1), bx - 0.15, top + 0.62, bz + 0.3, 0.45);
        if (t >= SQUEEZE - 0.1 && t < FIRM) board(out, "SQUEEZE...", bx - 0.15, 2.0, bz - 0.2, 1.3, t, SQUEEZE - 0.1);
      }
      break;
    }
    case 10: {
      for (let i = 0; i < 4; i++) {
        const z = 26 + (i % 2) * 1.2, arrived = t >= TAKE;
        if (arrived) put(out, cam, 10 + i, BUILDER(i), "b" + i, 11 - 1.5 * (TAKE - 37.7) + i * 1.9, 0.02, z, { mode: "stand", expr: "laugh", wave: i % 2 ? q2(0.5 + 0.5 * Math.sin(t * 8)) : undefined }, t);
        else putSide(out, cam, 10 + i, BUILDER(i), "b" + i, 11 - 1.5 * (t - 37.7) + i * 1.9, 0.02, z, -1, { mode: "march", phase: q2((t * 1.7 + i * 0.25) % 1), stride: 0.7, expr: "grin" }, t);
      }
      if (t >= TAKE) for (let i = 0; i < 3; i++) spark(out, q2(((t - TAKE) * 1.1 + i * 0.33) % 1), towerPt(ts.lean, -6 + i * 6, 36, 8)[0], 36 + (i % 2) * 3, 8, 2.4);
      break;
    }
    case 11: {
      if (t >= SHORTSIDE - 0.05 && t < BANANA - 0.06) { board(out, "TALLER", 22, 42, 6, 8, t, SHORTSIDE - 0.05); out.fx.push({ key: "arrow", cw: 400, ch: 200, draw: fxArrow, x: 14.5, y: 42, z: 6, w: 7, h: 3.5 }); }
      if (t >= BANANA - 0.06) {
        const u = clamp01((t - BANANA + 0.06) / 0.25), k = Math.min(1.12, (Math.sin(u * Math.PI * 0.75) / Math.sin(Math.PI * 0.75)) * (1 + 0.15 * Math.sin(u * Math.PI)));
        const hgt = 26 * Math.max(0.05, k);
        out.fx.push({ key: "banana", cw: 400, ch: 1000, draw: fxBanana, x: 19, y: 6 + hgt / 2, z: 14, w: hgt * 0.4, h: hgt });
        for (let i = 0; i < 3; i++) spark(out, q2(((t - BANANA) * 1.3 + i * 0.33) % 1), 14 + i * 5, 12 + i * 9, 7, 3);
      }
      break;
    }
    case 12: case 13: {
      const OX = 17, OZ = 18;
      if (id === 12) board(out, "1934", 12, 3.6, 13, 3.0, t, Y1934 - 0.05);
      const proud = t >= MUSSO - 0.07;
      if (id === 12 || f < 1530) put(out, cam, 3, OFFICIAL, "official", OX, 0.02, OZ, {
        mode: "stand", facing: -1,
        expr: id === 12 ? (proud ? "grin" : "stern") : t >= LUCKY - 0.05 ? "laugh" : "grin",
        wave: id === 12 ? (proud ? 1 : undefined) : q2(0.5 + 0.5 * Math.sin(t * 6)),
      }, t);
      if (id === 13 && f < 1530 && t >= CONFIDENT - 0.05) spark(out, q2(((t - CONFIDENT) * 1.3) % 1), OX + 0.45, 2.25, OZ + 0.3, 0.5);
      if (id === 12) {
        for (let i = 0; i < 2; i++) put(out, cam, 20 + i, BUILDER(i + 1), "b" + (i + 1), 13 + (i ? 1.3 : -1.3), 0.02, 12.2, { mode: "stand", expr: "pained", prop: ["push", q2(0.5 + 0.5 * Math.sin(t * 7 + i * 3))] }, t);
        if (t >= PUMP - 0.05 && t < 49.3) { const k = q2((t * 1.6) % 1); out.fx.push({ key: "concrete" + k, cw: 300, ch: 300, draw: (p) => fxConcrete(p, k), x: R_BASE * 0.86 - 0.6, y: 0.7, z: 4.9, w: 1.8, h: 1.8, mirror: cam.right.x > 0 }); }
        if (t >= BASE_T) for (let i = 0; i < 2; i++) spark(out, q2(((t - BASE_T) * 1.2 + i * 0.5) % 1), 5.5 + i * 1.4, 1.2 + i * 0.6, 5.5, 0.6);
      }
      if (id === 13 && f >= 1530) {
        if (t >= MORE - 0.05) jolt(out, towerPt(ts.lean, 0, 50, 0)[0], 50, 4, 18);
        
      }
      break;
    }
    case 14: {
      board(out, "1990", 6, 2.9, 19, 2.6, t, Y1990);
      for (let i = 0; i < 3; i++) put(out, cam, 50 + i, TOURIST(i), "t" + i, -2 + i * 3.4, 0.02, 22 + (i % 2) * 1.5 + 0.6 * Math.max(0, t - SHUT), {
        mode: t >= SHUT ? "stroll" : "stand", phase: q2((t * 1.4 + i * 0.3) % 1), expr: t >= SHUT - 0.1 ? (i === 1 ? "pained" : "nervous") : "smile" }, t);
      break;
    }
    case 15: {
      if (f < 1740) {
        for (let i = 0; i < 2; i++) put(out, cam, 60 + i, ENG(i), "e" + i, -13.5 - i * 3.5, 0.02, 7 + i * 2.2, { mode: "stand", expr: t >= SUCKED ? "grin" : "stern", prop: i === 0 ? "paper" : null, wave: i === 1 && t >= PILED ? q2(0.5 + 0.5 * Math.sin(t * 5)) : undefined }, t);
        board(out, "900 TONS", -14, 4.2, 9, 3.4, t, TONS - 0.1);
        if (t >= SUCKED - 0.05) { const k = q2((t * 1.3) % 1); out.fx.push({ key: "soil" + k, cw: 300, ch: 300, draw: (p) => fxSoil(p, k), x: -21.0, y: 3.4, z: 7.0, w: 3.0, h: 3.0, mirror: cam.right.x > 0 }); }
        break;
      }
      board(out, "45 cm", 10, 15, 30, 6, t, CM45 - 0.05);
      if (t >= PULLING) spark(out, q2(((t - PULLING) * 1.2) % 1), towerPt(ts.lean, 0, 56, 0)[0], 57, 2, 4);
      break;
    }
    case 16: {
      const [dx] = DIO, q = quakeAt(t);
      for (let i = 0; i < 6; i++) drops(out, dx + q - 5 + i * 2, -1.6 - (i % 2) * 0.6, 0.08, 0.4, t, i, 0);
      QUAKE_T.slice(1).forEach((t0, i) => { if (t >= t0 - 0.03 && (i === 3 || t < QUAKE_T[i + 2] - 0.03)) board(out, "QUAKE " + (i + 1), dx + 1.8, 6.0, 0.6, 1.6, t, t0 - 0.03, 0, "#ffe7b0", "#c8323a"); });
      if (Math.abs(q) > 0.03) jolt(out, dx + q, 0.6, 0.3, 6.5, 0);
      if (t < ABSORB + 1.2) board(out, "SOFT = SPRINGY", dx - 1.4, -1.45, 0.12, 2.4, t, SOFT - 0.05, 0);
      break;
    }
    case 17: {
      for (let i = 0; i < 3; i++) {
        const x = -6 + i * 4.0, z = 56 + (i % 2) * 1.0;
        put(out, cam, 70 + i, TOURIST(i), "t" + i, x, 0.02, z, { mode: "stand", expr: (["grin", "laugh", "smile"] as Expr[])[i], wave: i !== 2 ? 1 : undefined, prop: i === 2 ? "paper" : null, facing: i === 0 ? 1 : 0 }, t, 1.2);
      }
      break;
    }
  }
  return out;
};
void fxShadow; void bodySide; void fxBurst; void fxStars; void smooth; void TOWER; void DIO_S; void R_BASE; void WAR0; void TOPPLED; void RETURNED;
void Y1934; void SHUT; void CM45; void LEANING; void LEAN_T; void UNLUCKY;
export type { V3 };
