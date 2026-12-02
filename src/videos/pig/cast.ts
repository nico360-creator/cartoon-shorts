// Our cast as cards in the 3D world for "The Pig That Went on Trial": the sow, the judge, guards, the farmer, the
// mother, townsfolk, the hangman, the lawyer, plus effect cards (rats, cats, crows, scarecrow, barley, boards).
// Cards and effects live on the NOINK layer.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxPuff, fxContact, fxShadow, SKINS, Outfit, Expr, FrontOpts, SideOpts, fxSparkle, fxBoard } from "./toon";
import { fxPig, PigOpts, fxRat, fxCat, fxCrow, fxScarecrow, fxBarley, fxPurse, fxGloves, fxQuestion, fxBang, fxTear, fxCradle } from "./fx";
import {
  FPS, SHOTS, V3, smooth, clamp01, hh, GY, COURT, DOCK, CELL, ROOM, FIELD, BARLEY, ROAD, CHURCH, sowHouseX, arrestX, paradeX, crowUp,
  LOST, Y1386, SOW, ATTACKS, CHILD, DIES, BLAMED, BUT, ARRESTED, WITNESS, VERDICT, GUILTY, CRIME, HEAD, LEGS,
  JACKET, TROUSERS, GLOVES, TOWN, FARMERS, PIGS, WATCH, SCARE, ONECROW, OTHERS, WARNING, HUMAN, ANIMAL, BELIEVED, CHOOSE,
  LUCKY, SOUS, NEWGLOVES, UNLUCKY, WEARING, Y1522, RATS, LAWYER, COURTW, CATS, DANGER, PAINTED, CHURCHW, YEARS,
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
const SKN = SKINS;
const q2 = (v: number) => Math.round(v * 30) / 30;

// ---------------- the pig-trial cast ----------------
const JUDGE_O: Outfit = { jacket: "#8c2f2a", pants: "#3a2a2a", boots: "#1d1b22", dress: "#8c2f2a", hat: "cap", cap: "#26242c", hair: "#c9c9cf", moustache: "#c9c9cf", build: "stout", buttons: "#e8c45a", skin: SKN[0] };
const GUARD = (v: number): Outfit => ({ jacket: "#8a909a", pants: "#4a3a2a", boots: "#2a201a", hat: "cap", cap: "#6e747e", belt: "#5a3b2a", skin: SKN[(v + 1) % 4], moustache: v % 2 ? "#3a2a1c" : undefined });
const FARMER_O: Outfit = { jacket: "#7a6a3a", pants: "#5a4a3a", boots: "#3a2a20", hat: "cap", cap: "#5a3b2a", beard: "#6b4a2a", moustache: "#6b4a2a", skin: SKN[1] };
const MOTHER: Outfit = { jacket: "#5a8fc2", pants: "#3b3f52", boots: "#3a2a20", hat: "bonnet", dress: "#5a8fc2", skin: SKN[0] };
const HANGMAN: Outfit = { jacket: "#26242c", pants: "#26242c", boots: "#1d1b22", hat: "bandana", cap: "#1d1b22", mask: "#1d1b22", build: "stout", skin: SKN[1] };
const LAWYER_O: Outfit = { jacket: "#26242c", pants: "#26242c", boots: "#1d1b22", dress: "#26242c", hat: "cap", cap: "#26242c", hair: "#e8e2d6", skin: SKN[2], buttons: "#f4f0e6" };
const FOLK = (v: number): Outfit => ({ jacket: ["#7b5ac9", "#c25a7a", "#3f6fb5", "#d9a441", "#5d7a3a", "#b5653f", "#8c3b4a"][v % 7], pants: ["#3b3f52", "#4a4436", "#2f3440"][v % 3],
  boots: "#3a2a20", skin: SKN[(v + 1) % 4], hat: v % 3 === 1 ? "cap" : v % 5 === 2 ? "bonnet" : "hair", cap: ["#c0453c", "#2f5f6a", "#d9a441"][v % 3], hair: ["#2a201a", "#6b4a2a", "#c99a4a", "#8a5a34"][v % 4],
  long: v % 2 && v % 5 !== 2 ? ["#6b4a2a", "#c99a4a", "#2a201a"][v % 3] : undefined, dress: v % 2 ? ["#d9a441", "#c25a7a", "#5d7a3a"][v % 3] : undefined, moustache: v % 4 === 0 ? "#3a2a1c" : undefined });

/** the sow (or any pig) as an unlit cut-out card, feet on y; w = card width in metres (1.75 = a big sow) */
const pig = (out: Stage, key: string, o: PigOpts, x: number, y: number, z: number, w = 1.75, mirror = false, shadow = true) => {
  const h = (w * 400) / 600, oo = { ...o, ph: o.ph === undefined ? undefined : q2(o.ph) };
  out.fx.push({ key: "pig|" + key + "|" + JSON.stringify(oo), cw: 900, ch: 600, draw: (p) => { p.g.scale(1.5, 1.5); fxPig(p, oo); }, x, y: y + h / 2 - (10 / 400) * h, z, w, h, mirror });
  if (shadow) blob(out, x, y, z, w / 1.4);
};
const card = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, mirror = false, rot = 0) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h: (w * ch) / cw, mirror, rot });
const PIGT = (t: number, a: number) => ({ ph: (t * 1.6) % 1, walk: true, blink: lidAt(t, a) > 0.6 });
const crowd = (out: Stage, cam: CamInfo, t: number, n: number, shock: number, dz = 0) => {
  for (let i = 0; i < n; i++) {
    const ring = 6.2 + (i % 3) * 1.6 + hh(i, 5) * 0.6, a = -1.25 + (i / n) * 2.5 + (hh(i, 6) - 0.5) * 0.08;
    const x = Math.sin(a) * ring, z = Math.cos(a) * ring + dz;
    if (Math.abs(x) < 1.2 && z > 5) continue; // the aisle the pig walks up
    put(out, cam, 100 + i, FOLK(i), "c" + i, x, 0.02, z, { mode: "stand", expr: t >= shock ? (i % 3 === 0 ? "shock" : "stern") : i % 4 === 0 ? "nervous" : "neutral", wave: t >= shock && i % 4 === 1 ? 1 : undefined }, t);
  }
};

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const gavel = (t0: number) => q2(t < t0 - 0.25 ? 0 : t < t0 ? clamp01((t - t0 + 0.25) / 0.25) : Math.max(0, 1 - (t - t0) / 0.5));
  const judge = (t0: number, expr: Expr = "stern", point = false) =>
    put(out, cam, 1, JUDGE_O, "judge", COURT, 0.42, -2.0, { mode: "stand", expr, prop: point ? null : ["gavel", 1 - gavel(t0)], wave: point ? 1 : undefined }, t, 1.08, false);
  switch (id) {
    case 1: {
      judge(LOST, t >= LOST - 0.07 ? "stern" : "neutral");
      pig(out, "dock", { expr: t >= LOST - 0.07 ? "shock" : "smile", blink: lidAt(t, 2) > 0.6 }, DOCK, 0.36, 0.55, 1.35, false, false);
      board(out, "GUILTY!", COURT + 0.6, 2.9, -0.4, 2.0, t, LOST - 0.05, undefined, "#f4f0e6", "#c8323a");
      if (t >= LOST) pop(out, "bang", 200, 300, fxBang, DOCK + 0.5, 1.9, 0.6, 0.45, t, LOST);
      break;
    }
    case 2: {
      board(out, "FALAISE, 1386", 11, 26.5, 14, 24, t, Y1386 - 0.05, undefined, "#f2e3bf", "#8c2f2a");
      break;
    }
    case 3: {
      if (f < Math.round(CHILD * FPS) - 2) {
        const x = sowHouseX(t), moving = t < SOW + 1.0;
        pig(out, "house", { ...PIGT(t, 3), walk: moving, expr: t >= ATTACKS - 0.07 ? "shock" : "neutral" }, x, 0.02, 0.3, 1.5, true);
        card(out, "cradle", 600, 400, (p) => fxCradle(p), ROOM - 1.0, 0.36, -0.6, 1.05);
        if (t >= ATTACKS - 0.05) pop(out, "bang", 200, 300, fxBang, ROOM - 1.0, 1.55, -0.5, 0.45, t, ATTACKS - 0.05);
        break;
      }
      put(out, cam, 4, MOTHER, "mother", ROOM - 2.05, 0.02, -0.7, { mode: "sit", expr: "pained", facing: 1 }, t, 1, false);
      card(out, "cradle", 600, 400, (p) => fxCradle(p), ROOM - 1.0, 0.36, -0.6, 1.05);
      const k = ((t - CHILD) * 0.9) % 1;
      if (t >= DIES) card(out, "tear", 100, 150, fxTear, ROOM - 1.86, 1.12 - 0.25 * k, -0.6, 0.07);
      break;
    }
    case 4: {
      if (f < Math.round(BUT * FPS) - 2) {
        put(out, cam, 5, FARMER_O, "farmer", 1.9, 0.02, 24, { mode: "stand", expr: t >= BLAMED - 0.07 ? "nervous" : "neutral", facing: 1 }, t);
        pig(out, "farm", { expr: "smile", blink: lidAt(t, 2) > 0.6 }, 3.45, 0.02, 24.3, 1.4, true);
        board(out, "FARMER'S FAULT?", 2.6, 2.75, 23.6, 2.2, t, BLAMED - 0.05);
        break;
      }
      if (f < Math.round(11.9 * FPS)) {
        const x = arrestX(t);
        pig(out, "arrest", { ...PIGT(t, 2), expr: "sad" }, x, 0.02, 24.3, 1.35, true);
        for (let i = 0; i < 2; i++) putSide(out, cam, 20 + i, GUARD(i), "g" + i, x + (i ? 1.05 : -0.9), 0.02, 24 - i * 0.5, -1, { mode: "march", phase: q2((t * 1.6 + i * 0.5) % 1), stride: 0.6, expr: "stern" }, t);
        board(out, "ARRESTED!", 0.6, 2.7, 23.4, 2.0, t, ARRESTED - 0.05, undefined, "#f4f0e6", "#c8323a");
        break;
      }
      pig(out, "cell", { expr: "sad", blink: lidAt(t, 2) > 0.6 }, CELL + 0.1, 0.02, -0.6, 1.4, false);
      break;
    }
    case 5: {
      judge(GUILTY, t >= GUILTY - 0.07 ? "stern" : "neutral");
      for (let i = 0; i < 2; i++) put(out, cam, 30 + i, FOLK(i + 2), "w" + i, COURT - 0.8 - i * 0.6, 0.02, 0.9 + i * 0.35, { mode: "stand", expr: t >= WITNESS - 0.07 ? "stern" : "neutral", wave: t >= WITNESS && t < VERDICT ? 1 : undefined, facing: 1 }, t, 1, false);
      pig(out, "dock", { expr: t >= GUILTY - 0.07 ? "shock" : t >= VERDICT ? "neutral" : "smile", blink: lidAt(t, 2) > 0.6 }, DOCK, 0.36, 0.55, 1.35, false, false);
      board(out, "GUILTY!", COURT + 0.2, 3.1, -0.4, 2.2, t, GUILTY - 0.05, undefined, "#f4f0e6", "#c8323a");
      break;
    }
    case 6: {
      const b = t >= LEGS - 0.07 ? 2 : t >= HEAD - 0.07 ? 1 : 0;
      pig(out, "dock", { expr: b ? "sad" : "neutral", bandage: b, blink: lidAt(t, 2) > 0.6 }, DOCK, 0.36, 0.55, 1.35, false, false);
      board(out, "SAME WOUNDS", DOCK + 0.1, 1.95, 0.4, 1.3, t, CRIME - 0.05);
      if (t >= HEAD) spark(out, q2(((t - HEAD) * 1.4) % 1), DOCK + 0.5, 1.25, 0.7, 0.3);
      break;
    }
    case 7: {
      if (f < 688) { // the empty gallows: a few people gather
        for (let i = 0; i < 6; i++) put(out, cam, 100 + i, FOLK(i), "c" + i, (i % 2 ? 1 : -1) * (3 + (i >> 1) * 1.6), 0.02, 2.5 + hh(i, 2) * 2.5, { mode: "stand", expr: "nervous" }, t);
        break;
      }
      if (f < Math.round(TOWN * FPS) - 2) {
        const x = paradeX(t), moving = x > 0.25;
        pig(out, "parade", { ...PIGT(t, 2), walk: moving, clothes: true, expr: t >= GLOVES ? "smug" : "neutral" }, Math.max(0.25, x), 0.02, 5.6, 1.45, true);
        putSide(out, cam, 20, GUARD(0), "g0", Math.max(0.25, x) - 1.0, 0.02, 5.3, -1, { mode: moving ? "march" : "stand", phase: q2((t * 1.6) % 1), stride: 0.6, expr: "stern" }, t);
        for (const [tt, dx, dy] of [[JACKET, 0.25, 0.75], [TROUSERS, -0.45, 0.5], [GLOVES, 0.55, 0.12]] as const)
          if (t >= tt - 0.05 && t < tt + 0.8) spark(out, q2(((t - tt) * 1.5) % 1), Math.max(0.25, x) + dx, dy, 5.75, 0.4);
        break;
      }
      crowd(out, cam, t, 30, 99);
      pig(out, "gallows", { clothes: true, expr: "neutral", blink: lidAt(t, 2) > 0.6 }, 0.2, GY, 0.5, 1.45, true, false);
      if (f < Math.round(FARMERS * FPS) - 2) break;
      out.places = []; out.fx = [];
      for (let i = 0; i < 2; i++) {
        put(out, cam, 40 + i, { ...FARMER_O, jacket: ["#7a6a3a", "#5d7a3a"][i], cap: ["#5a3b2a", "#8c2f2a"][i], beard: i ? undefined : FARMER_O.beard }, "fm" + i, -5.3 + i * 2.1, 0.02, 12, { mode: "stand", expr: t >= WATCH - 0.07 ? "nervous" : "stern" }, t);
        pig(out, "fp" + i, { expr: t >= WATCH - 0.07 ? "shock" : "neutral", blink: lidAt(t, 9 + i) > 0.6 }, -4.35 + i * 1.95, 0.02, 12.3, 0.95, false);
      }
      if (t >= PIGS) pop(out, "q", 200, 300, fxQuestion, -4.2, 1.35, 12.4, 0.35, t, PIGS);
      break;
    }
    case 8: {
      const [fx, , fz] = FIELD;
      card(out, "scarecrow" + q2(0.03 * Math.sin(t * 1.3)), 500, 1000, (p) => fxScarecrow(p, q2(0.03 * Math.sin(t * 1.3))), fx, 1.25, fz, 1.25);
      for (let i = 0; i < 6; i++) {
        const x0 = fx - 2.2 + i * 0.85 + hh(i, 3) * 0.3, z0 = fz + 1.2 + hh(i, 4) * 1.6, up = crowUp(t);
        const one = i === 2;
        if (up > 0) {
          const k = up * (1.6 + hh(i, 5)), x = x0 + (x0 - fx) * k * 0.9, y = 0.25 + k * (2.2 + i * 0.2);
          card(out, "crowF" + q2((t * 4 + i * 0.3) % 1), 300, 300, (p) => fxCrow(p, q2((t * 4 + i * 0.3) % 1)), x, y, z0, 0.62, x0 < fx);
        } else {
          const pk = q2(Math.max(0, Math.sin(t * 6 + i * 2)));
          card(out, "crowS" + pk, 300, 300, (p) => fxCrow(p, -1, pk), x0, 0.22, z0, 0.55, i % 2 === 0);
        }
        if (one && t >= ONECROW - 0.1 && up === 0) pop(out, "q", 200, 300, fxQuestion, x0, 0.75, z0, 0.25, t, ONECROW - 0.1);
      }
      if (t >= SCARE && t < OTHERS) spark(out, q2(((t - SCARE) * 1.3) % 1), fx + 0.5, 2.1, fz + 0.3, 0.4);
      break;
    }
    case 9: {
      if (f < Math.round(BELIEVED * FPS) - 2) {
        crowd(out, cam, t, 30, HUMAN - 0.07);
        pig(out, "gallows", { clothes: true, expr: t >= ANIMAL - 0.07 ? "shock" : "neutral", blink: lidAt(t, 2) > 0.6 }, 0.2, GY, 0.5, 1.45, true, false);
        for (let i = 0; i < 2; i++) pig(out, "fp" + i, { expr: t >= ANIMAL - 0.07 ? "shock" : "neutral", blink: lidAt(t, 9 + i) > 0.6 }, -1.7 + i * 3.6, 0.02, 9.6, 1.0, i === 1);
        if (t >= WARNING - 0.05) pop(out, "bang", 200, 300, fxBang, 0.2, GY + 2.2, 0.5, 0.8, t, WARNING - 0.05);
        board(out, "A WARNING!", 0, 5.6, 0.4, 3.0, t, WARNING - 0.05, undefined, "#f4f0e6", "#c8323a");
        break;
      }
      judge(0, t >= CHOOSE - 0.07 ? "shock" : "stern", true);
      pig(out, "dock", { expr: t >= CHOOSE - 0.07 ? "smug" : "neutral", horns: t >= CHOOSE - 0.05, blink: lidAt(t, 2) > 0.6 }, DOCK, 0.36, 0.55, 1.35, false, false);
      if (t >= CHOOSE) spark(out, q2(((t - CHOOSE) * 1.4) % 1), DOCK + 0.4, 1.6, 0.7, 0.35);
      break;
    }
    case 10: {
      if (f < Math.round(UNLUCKY * FPS) - 2) {
        put(out, cam, 50, HANGMAN, "hangman", 2.4, 0.02, 4, { mode: "stand", expr: t >= SOUS - 0.07 ? "grin" : "neutral", wave: t >= LUCKY ? 1 : undefined, facing: -1 }, t);
        pop(out, "purse", 400, 400, fxPurse, 3.35, 1.95, 4.1, 0.6, t, SOUS - 0.05);
        board(out, "10 SOUS", 1.9, 2.75, 3.8, 1.4, t, SOUS - 0.05);
        if (t >= NEWGLOVES - 0.05) { pop(out, "gloves", 400, 300, fxGloves, 1.65, 1.45, 4.2, 0.75, t, NEWGLOVES - 0.05); spark(out, q2(((t - NEWGLOVES) * 1.4) % 1), 1.95, 1.75, 4.3, 0.35); }
        break;
      }
      const wv = q2(smooth((t - WEARING + 0.25) / 0.3));
      pig(out, "gloved", { clothes: true, expr: "smug", wave: wv, blink: lidAt(t, 2) > 0.6 }, 0.2, GY, 0.5, 1.45, false, false);
      if (t >= WEARING) spark(out, q2(((t - WEARING) * 1.4) % 1), 0.85, GY + 0.8, 0.7, 0.35);
      break;
    }
    case 11: {
      if (f < Math.round(RATS * FPS) - 2) {
        judge(0, "neutral");
        board(out, "1522", COURT + 0.1, 3.0, -0.4, 1.8, t, Y1522 - 0.05);
        break;
      }
      if (f < Math.round(LAWYER * FPS) - 2) {
        const [bx, , bz] = BARLEY;
        for (let k = 0; k < 7; k++) card(out, "barley" + k + q2(0.2 * Math.sin(t * 1.4 + k)), 400, 600, (p) => fxBarley(p, k, q2(0.2 * Math.sin(t * 1.4 + k))), bx - 1.5 + k * 0.5, 0.42, bz - 0.4 - (k % 2) * 0.3, 0.6);
        for (let i = 0; i < 4; i++) { const nib = q2(Math.max(0, Math.sin(t * 9 + i * 1.7))); card(out, "rat" + nib, 300, 200, (p) => fxRat(p, nib), bx - 0.75 + i * 0.5, 0.13, bz + 0.15 + (i % 2) * 0.25, 0.45, i % 2 === 1); }
        board(out, "RATS ON TRIAL", bx, 1.0, bz - 0.5, 0.8, t, RATS + 0.3);
        break;
      }
      if (f < Math.round(CATS * FPS) - 2) {
        put(out, cam, 60, LAWYER_O, "lawyer", COURT - 0.45, 0.02, 0.9, { mode: "stand", expr: t >= COURTW ? "smile" : "neutral", wave: t >= LAWYER + 0.3 ? 1 : undefined, facing: 1 }, t, 1, false);
        if (t >= COURTW) pop(out, "q", 200, 300, fxQuestion, DOCK, 1.3, 0.55, 0.35, t, COURTW);
        break;
      }
      const [rx, , rz] = ROAD;
      for (let i = 0; i < 3; i++) card(out, "cat" + i + q2(Math.sin(t * 2 + i)), 300, 400, (p) => fxCat(p, ["#e08a3a", "#8a8390", "#3a3540"][i], q2(Math.sin(t * 2 + i))), rx - 0.55 + i * 0.55, 0.26, rz - 0.4 + (i % 2) * 0.15, 0.38);
      for (let i = 0; i < 2; i++) card(out, "ratS", 300, 200, (p) => fxRat(p, 0, true), rx - 1.05 + i * 0.22, 0.08, rz + 0.7 + i * 0.2, 0.26);
      board(out, "TOO DANGEROUS!", rx, 0.82, rz - 0.5, 0.95, t, DANGER - 0.05, undefined, "#f4f0e6", "#c8323a");
      break;
    }
    case 12: {
      const [kx, , kz] = CHURCH;
      for (let i = 0; i < 3; i++) put(out, cam, 70 + i, FOLK(i + 4), "v" + i, kx - 2.4 + i * 2.4, 0.02, kz + 5.5 + (i % 2) * 0.8, { mode: "stand", expr: t >= PAINTED ? (i === 1 ? "grin" : "smile") : "neutral", wave: i === 1 && t >= CHURCHW ? 1 : undefined }, t);
      board(out, "400+ YEARS", kx, 8.6, kz + 0.6, 4.2, t, YEARS - 0.05);
      break;
    }
  }
  return out;
};
void fxShadow; void bodySide; void fxPuff; void smooth; void viewOf; void fxCradle; void fxBoard;
export type { V3 };
