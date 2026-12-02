// Our cast as lit flat sprites in the 3D world (the bridge short card system): the tower engineer, workmen, angry
// artists, the lunching writer, scientists, soldiers, two shouting friends, a sailor, a spy, plus effect cards (radio
// and sound arcs, boards, the idea bulb, the ear, the telegram). Cards and effects live on the NOINK layer.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxPuff, fxContact, fxShadow, SKINS, Outfit, Expr, FrontOpts, SideOpts, fxSparkle, fxBoard } from "./toon";
import { fxArc, fxBulb, fxEar, fxMessage, fxQuestion, fxBang, fxBolt, fxSpeed, fxTag } from "./fx";
import {
  FPS, SHOTS, V3, smooth, clamp01, hh, MAST, P3, STREET, SEA, MAST2, HUT, ANCHORS, WIRE_TOP, WIRE_BOT, plateAt, FLOOR1, FLOOR3,
  RADIO0, Y1889, GUSTAVE, M300, RIVETS, HATES, SIGN, USELESS, MONSTER, WRITER, LUNCH, COULDNT, PERMIT, Y20, Y1909, SCRAP,
  CLEVER, LAB, WEATHER, DROP, IDEA, ARMY, STRING, SHOUT1, NOTHING, SHOUT2, CLEARS, SAME, HIGHER, TALL300, SHIPS,
  LUCKY, UNLUCKY, SEVENTY, WW1, ENEMY, INTERCEPT, CATCH, EAR,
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
const EIFFEL: Outfit = { jacket: "#2e3448", pants: "#3a3d47", boots: "#1d1b22", hat: "tophat", hair: "#7a6a5a", beard: "#8a7a6a", moustache: "#8a7a6a", build: "stout", buttons: "#d9a441", skin: SKN[1] };
const WORKER = (v: number): Outfit => ({ jacket: ["#5d6b4a", "#4a6a9a", "#8a5a3c", "#a8724a"][v % 4], pants: ["#4a4436", "#3b3f52", "#5a4a3a"][v % 3], boots: "#3a2a20",
  hat: "cap", cap: ["#6e5a46", "#2f5f6a", "#c0453c"][v % 3], skin: SKN[v % 4], moustache: v % 3 === 1 ? "#3a2a1c" : undefined });
const ARTIST = (v: number): Outfit => ({ jacket: ["#7a3b5a", "#3f6fb5", "#5d7a3a", "#b5653f", "#26242c", "#7b5ac9", "#c25a7a"][v % 7], pants: ["#3b3f52", "#2f3440", "#4a4436"][v % 3],
  boots: "#2a201a", skin: SKN[(v + 1) % 4], hat: v % 3 === 0 ? "tophat" : v % 3 === 1 ? "cap" : "hair", cap: ["#26242c", "#8c2f2a", "#2f5f6a"][v % 3],
  hair: ["#2a201a", "#6b4a2a", "#c99a4a", "#8a5a34"][v % 4], moustache: v % 2 ? ["#3a2a1c", "#6b4a2a"][v % 2] : undefined, beard: v === 3 ? "#6b4a2a" : undefined,
  dress: v === 4 ? "#7b5ac9" : undefined, long: v === 4 ? "#c99a4a" : undefined });
const WRITER_O: Outfit = { jacket: "#6b4a32", pants: "#3b3f52", boots: "#2a201a", hat: "hair", hair: "#3a2a1c", moustache: "#3a2a1c", skin: SKN[1], buttons: "#d9a441" };
const SCI: Outfit = { jacket: "#f1ede2", pants: "#3b3f52", boots: "#2a201a", hat: "hair", hair: "#8a8a8a", glasses: true, skin: SKN[0], moustache: "#8a8a8a" };
const SOLD = (v: number): Outfit => ({ jacket: "#3a4f8a", pants: "#b8323a", boots: "#2a201a", hat: "shako", belt: "#f1efe6", buttons: "#e8c45a", skin: SKN[v % 4],
  moustache: v % 2 === 0 ? "#3a2a1c" : undefined });
const FOLK = (v: number): Outfit => ({ jacket: ["#7b5ac9", "#c25a7a", "#3f6fb5", "#d9a441", "#5d7a3a", "#b5653f"][v % 6], pants: ["#3b3f52", "#4a4436", "#2f3440"][v % 3],
  boots: "#3a2a20", skin: SKN[(v + 1) % 4], hat: v % 3 === 1 ? "cap" : "hair", cap: ["#c0453c", "#2f5f6a", "#d9a441"][v % 3], hair: ["#2a201a", "#6b4a2a", "#c99a4a", "#8a5a34"][v % 4],
  long: v % 2 ? ["#6b4a2a", "#c99a4a", "#2a201a"][v % 3] : undefined, dress: v % 4 === 1 ? ["#d9a441", "#c25a7a"][v % 2] : undefined });
const SHOUTER: Outfit = { jacket: "#e07a2c", pants: "#3b5b9a", boots: "#3a2a20", hat: "cap", cap: "#e2453c", skin: SKN[0], hair: "#6b4a2a" };
const FRIEND: Outfit = { jacket: "#3fb5a0", pants: "#3b3f52", boots: "#3a2a20", hat: "hair", hair: "#2a201a", skin: SKN[3] };
const SAILOR: Outfit = { jacket: "#2a3a6a", pants: "#2a3a6a", boots: "#1d1b22", hat: "cap", cap: "#f4f0e6", skin: SKN[1], beard: "#6b4a2a" };
const SPY: Outfit = { jacket: "#26242c", pants: "#26242c", boots: "#1d1b22", hat: "hair", hair: "#1d1b22", long: "#1d1b22", dress: "#8c2f5a", skin: SKN[2] };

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
/** expanding wave arcs around (x, y, z): n arcs looping every period s from t0 (new ones until t1), radius r0 -> r1 */
const waves = (out: Stage, x: number, y: number, z: number, t: number, t0: number, t1: number, r0: number, r1: number, period: number, half: number, col: string, rot = 0, n = 3, yaw?: number) => {
  if (t < t0) return;
  for (let k = 0; k < n; k++) {
    const age = t - t0 - (k * period) / n;
    if (age < 0) continue;
    const u = (age / period) % 1, born = t - u * period;
    if (born > t1) continue;
    const r = r0 + (r1 - r0) * u, w = (r * 2 * 600) / 560;
    out.fx.push({ key: "arc|" + half + "|" + col, cw: 600, ch: 600, draw: (p) => fxArc(p, half, col), x, y, z, w, h: w, rot, yaw });
  }
};
const bulb = (out: Stage, x: number, y: number, z: number, w: number, t: number, t0: number) => {
  if (t >= t0 - 0.05) pop(out, "bulb", 300, 400, fxBulb, x, y, z, w, t, t0 - 0.05);
};
const RADIO = "#ffd23e", SOUND = "#ffffff", ENEMYC = "#ff7a6a";

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const top: V3 = [0, MAST - 5, 0];
  switch (id) {
    case 1: {
      if (f < 56) {
        board(out, "TEAR IT DOWN?", 0.5, 4.9, 100, 5.0, t, 0.25, undefined, "#f4f0e6", "#c8323a");
        ([[-2.6, 103, 0], [-0.9, 104.2, 1], [1.4, 103.4, 2], [3.1, 104.6, 3]] as const).forEach(([x, z, i]) =>
          put(out, cam, 10 + i, WORKER(i), "w" + i, x, 0.02, z, { mode: "stand", expr: i === 1 ? "stern" : "grin", prop: i % 2 ? ["bar", q2(0.5 + 0.5 * Math.sin(t * 7 + i))] : ["hammer", q2(0.5 + 0.5 * Math.sin(t * 8 + i * 2))] }, t));
        break;
      }
      waves(out, ...top, t, RADIO0 - 0.1, 9, 6, 75, 0.9, 180, RADIO);
      if (t >= RADIO0 - 0.1) { const k = Math.floor(t * 10) % 2; out.fx.push({ key: "bolt" + k, cw: 300, ch: 300, draw: (p) => fxBolt(p, k), x: 0, y: MAST + 6, z: 0, w: 22, h: 22 }); }
      break;
    }
    case 2: {
      if (f < 132) { board(out, "1889", 10, 70, 230, 60, t, Y1889); break; }
      if (f < 212) {
        put(out, cam, 2, EIFFEL, "eiffel", 0.6, 0.02, 88.5, { mode: "stand", expr: t >= 5.3 ? "grin" : "smile", prop: "paper", facing: -1 }, t);
        for (let i = 0; i < 5; i++) put(out, cam, 40 + i, FOLK(i), "f" + i, -6 + i * 2.6 + hh(i, 1), 0.02, 78 + hh(i, 2) * 3, { mode: "stand", expr: t >= 5.3 ? (i % 2 ? "laugh" : "grin") : "smile", wave: t >= 5.3 && i % 2 === 0 ? q2(0.5 + 0.5 * Math.sin(t * 8 + i)) : undefined }, t);
        if (t >= GUSTAVE + 0.9) spark(out, q2(((t - GUSTAVE) * 1.2) % 1), 1.6, 2.6, 88.6, 0.5);
        break;
      }
      if (f < 250) { board(out, "300 m", 30, 190, 120, 55, t, M300 - 0.05); break; }
      board(out, "2,500,000 RIVETS", 41.5, 7.8, 64.5, 8, t, RIVETS - 0.05);
      ([[38.6, 65.4, 0], [43.6, 65.8, 1], [47.8, 65.2, 2]] as const).forEach(([x, z, i]) => {
        const k = q2(0.5 + 0.5 * Math.sin(t * 11 + i * 2));
        put(out, cam, 20 + i, WORKER(i + 1), "r" + i, x, 0.02, z, { mode: "stand", expr: i === 1 ? "laugh" : "grin", prop: ["hammer", k] }, t);
        if (k > 0.85) spark(out, q2((t * 3 + i * 0.3) % 1), x + 0.6, 1.4, z - 0.4, 0.6);
      });
      break;
    }
    case 3: {
      const angry = t >= HATES - 0.07;
      for (let i = 0; i < 7; i++) {
        const x = -4.8 + i * 1.6 + (hh(i, 3) - 0.5) * 0.4, z = 86.5 + (i % 2) * 1.4;
        put(out, cam, 50 + i, ARTIST(i), "a" + i, x, 0.02, z, {
          mode: "stand", expr: !angry ? "neutral" : t >= USELESS - 0.07 ? (i % 3 === 0 ? "shock" : "stern") : "stern",
          prop: i === 2 || i === 5 ? "poster" : i === 3 && t >= SIGN - 0.1 ? "paper" : null,
          wave: angry && i % 2 === 1 ? q2(0.5 + 0.5 * Math.sin(t * 9 + i)) : undefined,
        }, t);
      }
      if (t >= SIGN - 0.05 && t < USELESS) spark(out, q2(((t - SIGN) * 1.3) % 1), 0.2, 2.6, 88.4, 0.45);
      board(out, "USELESS!", -1.4, 4.6, 86, 3.0, t, USELESS - 0.05, undefined, "#f4f0e6", "#c8323a");
      board(out, "MONSTROUS!", 1.5, 5.9, 86, 3.3, t, MONSTER - 0.05, undefined, "#f4f0e6", "#c8323a");
      break;
    }
    case 4: {
      const k = t >= COULDNT - 0.07;
      put(out, cam, 3, WRITER_O, "writer", 0.1, FLOOR1 + 0.02, 32.45, { mode: "sit", expr: k ? "relief" : t >= LUNCH - 0.07 ? "grin" : "smile", facing: 1 }, t, 1, false);
      if (k) spark(out, q2(((t - COULDNT) * 1.2) % 1), -0.5, FLOOR1 + 1.9, 32.5, 0.4);
      board(out, "NO TOWER IN SIGHT!", 2.0, FLOOR1 + 2.9, 35, 2.6, t, 17.0);
      break;
    }
    case 5: {
      const late = t >= Y1909 - 0.07;
      put(out, cam, 2, EIFFEL, "eiffel", f < 650 ? 0.6 : -1.2, 0.02, 86.5, { mode: "stand", expr: late ? "shock" : t >= Y20 - 0.07 ? "nervous" : "smile", prop: late ? null : "paper", facing: -1 }, t);
      if (f < 650) board(out, "PERMIT: 20 YEARS", 0.8, 3.3, 85.5, 2.5, t, Y20 - 0.05);
      else {
        board(out, "1909", 1.0, 5.4, 84, 3.0, t, Y1909 - 0.05);
        for (let i = 0; i < 3; i++) {
          const x = Math.max(2.0 + i * 1.3, 9 + i * 1.3 - 3.2 * (t - 22.3));
          if (x > 2.0 + i * 1.3 + 0.05) putSide(out, cam, 10 + i, WORKER(i), "w" + i, x, 0.02, 87.5 + (i % 2) * 0.8, -1, { mode: "march", phase: q2((t * 1.8 + i * 0.3) % 1), stride: 0.75, expr: "grin" }, t);
          else put(out, cam, 10 + i, WORKER(i), "w" + i, x, 0.02, 87.5 + (i % 2) * 0.8, { mode: "stand", expr: "grin", prop: ["bar", q2(0.5 + 0.5 * Math.sin(t * 7 + i))] }, t);
        }
        if (t >= SCRAP - 0.05) pop(out, "tagScrap", 400, 300, (p) => fxTag(p, "SCRAP"), -2.2, 3.4, 86, 2.4, t, SCRAP - 0.05, 0.15);
        if (late) out.fx.push({ key: "bang", cw: 200, ch: 300, draw: fxBang, x: 0.2, y: 3.0, z: 86.6, w: 0.5, h: 0.75 });
      }
      break;
    }
    case 6: {
      if (f < 838) {
        put(out, cam, 2, EIFFEL, "eiffel", 0.4, 0.02, 85, { mode: "stand", expr: t >= CLEVER - 0.07 ? "grin" : "nervous", facing: 1, wave: t >= CLEVER ? 1 : undefined }, t);
        bulb(out, 1.4, 2.6, 85, 0.7, t, CLEVER);
        board(out, "SCIENCE LAB!", 0.6, 3.6, 84.6, 2.0, t, LAB - 0.05);
        break;
      }
      if (f < 893) {
        put(out, cam, 4, SCI, "sci", 2.6, FLOOR3 + 0.02, 6.7, { mode: "stand", expr: t >= WEATHER ? "grin" : "smile", prop: "book" }, t);
        if (t >= WEATHER) spark(out, q2(((t - WEATHER) * 1.4) % 1), 5.8, FLOOR3 + 3.4, 5.4, 0.6);
        break;
      }
      {
        const k = plateAt(t), a = WIRE_TOP, b = WIRE_BOT;
        const p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 2.6, a[2] + (b[2] - a[2]) * k];
        if (t >= DROP && k < 0.98) out.fx.push({ key: "speed", cw: 200, ch: 400, draw: fxSpeed, x: p[0] - 1.5, y: p[1] + 6, z: p[2] - 3, w: 4, h: 8, rot: -0.45 });
        if (k >= 0.98) spark(out, q2((t * 1.5) % 1), b[0], 3, b[2], 5);
        board(out, "AIR TEST", 30, 92, 40, 26, t, 30.4);
      }
      break;
    }
    case 7: {
      if (f < 1040) {
        put(out, cam, 2, EIFFEL, "eiffel", 1.6, 0.02, 159, { mode: "stand", expr: "grin", facing: -1, wave: t >= ARMY - 0.07 ? 1 : undefined }, t);
        bulb(out, 0.4, 2.7, 159, 0.75, t, IDEA);
      }
      ANCHORS.slice(0, 2).forEach(([x, , z], j) => {
        for (let i = 0; i < 2; i++) put(out, cam, 30 + j * 2 + i, SOLD(j * 2 + i), "s" + (j * 2 + i), x + (j ? 1 : -1) * (0.6 + i * 1.1), 0.02, z + 1.2 + i * 0.6, { mode: "stand", expr: t >= ARMY ? "grin" : "stern", wave: t >= STRING ? q2(0.5 + 0.5 * Math.sin(t * 6 + i)) : undefined }, t);
      });
      if (t >= STRING + 1.2) waves(out, ...top, t, STRING + 1.2, 99, 8, 60, 0.9, 180, RADIO);
      break;
    }
    case 8: {
      const [sx, , sz] = STREET, roof = f >= 1206;
      const shx = sx - 4.2, shy = roof ? 12.62 : 0.02, shz = roof ? sz - 5.6 : sz + 0.6;
      const shouting = roof ? t >= SHOUT2 - 0.05 : t >= SHOUT1 - 0.05;
      put(out, cam, 60, SHOUTER, "shout", shx, shy, shz, { mode: "stand", expr: shouting ? "laugh" : "smile", wave: shouting ? 1 : undefined, facing: 1 }, t, 1.35, !roof);
      const heard = roof && t >= CLEARS + 0.25;
      put(out, cam, 61, FRIEND, "friend", sx + 4.4, 0.02, sz + 0.6, { mode: "stand", expr: heard ? "laugh" : "neutral", wave: heard ? q2(0.5 + 0.5 * Math.sin(t * 8)) : undefined, facing: -1 }, t, 1.35);
      if (!roof) {
        waves(out, shx + 0.35, 2.75, shz + 0.1, t, SHOUT1 - 0.05, NOTHING + 0.6, 0.5, 2.4, 0.7, 45, SOUND, 0, 3, 0);
        if (t >= NOTHING - 0.05) pop(out, "q", 200, 300, fxQuestion, sx + 4.4, 3.9, sz + 0.7, 0.8, t, NOTHING - 0.05);
        if (shouting && t < NOTHING + 0.6) board(out, "HEY!", shx - 0.2, 4.2, shz + 0.1, 1.8, t, SHOUT1 - 0.05);
      } else {
        waves(out, shx + 0.35, 15.4, shz + 0.1, t, SHOUT2 - 0.05, 99, 1, 15, 1.1, 60, SOUND, -0.5, 4, 0);
        if (shouting) board(out, "HEY!", shx - 0.6, 17.6, shz, 2.2, t, SHOUT2 - 0.05);
        if (heard) pop(out, "bang", 200, 300, fxBang, sx + 4.4, 3.9, sz + 0.7, 0.8, t, CLEARS + 0.25);
      }
      break;
    }
    case 9: {
      const [mx, , mz] = MAST2;
      waves(out, mx, 30, mz, t, SAME, 99, 2, 26, 1.0, 180, RADIO, 0, 3);
      if (f >= 1336) waves(out, ...top, t, HIGHER - 0.05, 99, 20, 430, 1.6, 180, RADIO, 0, 4);
      board(out, "300 m", 120, 175, 40, 80, t, TALL300 - 0.05);
      if (f < 1336) board(out, "SHORT", mx + 14, 20, mz + 4, 14, t, SAME + 0.3);
      break;
    }
    case 10: {
      const [ex, , ez] = SEA, bob = 0.25 * Math.sin(t * 1.6);
      put(out, cam, 70, SAILOR, "sailor", ex - 1.2, 3.42 + bob, ez + 7, { mode: "stand", expr: t >= SHIPS - 0.07 ? "laugh" : "stare", prop: "paper", facing: -1 }, t, 1.2, false);
      const c = new THREE.Vector3(ex - 1, 8, ez + 7).addScaledVector(cam.right, -9);
      waves(out, c.x, c.y, c.z, t, 49.0, 99, 2.5, 6.5, 0.9, 30, RADIO, 0, 3);
      board(out, "BEEP BEEP!", ex - 1.2, 7.4 + bob, ez + 7.5, 3.4, t, SHIPS - 0.05);
      break;
    }
    case 11: {
      const sad = t >= UNLUCKY - 0.07;
      for (let i = 0; i < 3; i++) put(out, cam, 30 + i, SOLD(i), "s" + i, -3.8 + i * 1.25, 0.02, 89 + (i % 2) * 0.6, { mode: "stand", expr: t >= LUCKY - 0.07 ? (i === 1 ? "laugh" : "grin") : "smile", wave: t >= LUCKY ? q2(0.5 + 0.5 * Math.sin(t * 8 + i * 2)) : undefined }, t);
      for (let i = 0; i < 3; i++) put(out, cam, 50 + i, ARTIST(i), "a" + i, 1.2 + i * 1.25, 0.02, 89 + ((i + 1) % 2) * 0.6, { mode: "stand", expr: sad ? (i === 1 ? "shock" : "pained") : "stern", prop: i === 2 ? "poster" : null }, t);
      board(out, "+70 YEARS", 1.2, 4.4, 88.5, 2.6, t, SEVENTY - 0.05);
      if (t >= LUCKY) spark(out, q2(((t - LUCKY) * 1.2) % 1), -2.6, 3.0, 89.4, 0.5);
      break;
    }
    case 12: {
      const [hx, , hz] = HUT;
      put(out, cam, 33, SOLD(3), "op", hx + 6.2, 0.02, hz + 1.05, { mode: "sit", expr: t >= INTERCEPT - 0.07 ? "grin" : t >= ENEMY ? "stare" : "stern", prop: "paper", facing: -1 }, t, 1, false);
      board(out, "WORLD WAR I", hx + 3.6, 6.8, hz + 4, 4.0, t, WW1 - 0.05, undefined, "#f4f0e6", "#3a4a6a");
      waves(out, hx - 40, 24, hz - 6, t, ENEMY - 0.05, 99, 8, 34, 1.0, 22, ENEMYC, 0, 3);
      pop(out, "msg", 600, 420, fxMessage, hx + 5.4, 4.2, hz + 3.4, 2.8, t, INTERCEPT - 0.05, -0.05);
      break;
    }
    case 13: {
      const [sx, , sz] = STREET, x0 = sx + 13, z0 = sz + 6;
      put(out, cam, 80, SPY, "spy", x0, 0.02, z0, { mode: "stand", expr: t >= CATCH - 0.07 ? "shock" : "smile", facing: 0 }, t);
      for (let i = 0; i < 2; i++) put(out, cam, 30 + i, SOLD(i), "s" + i, x0 + (i ? 1.5 : -1.5), 0.02, z0 + 0.4, { mode: "stand", expr: "stern", facing: i ? -1 : 1 }, t);
      board(out, "CAUGHT!", x0, 4.3, z0 - 0.2, 3.0, t, CATCH - 0.05, undefined, "#f4f0e6", "#c8323a");
      break;
    }
    case 14: {
      waves(out, ...top, t, 61.0, 99, 15, 220, 1.5, 180, RADIO, 0, 3);
      pop(out, "ear", 400, 600, fxEar, 42, 278, 0, 50, t, EAR - 0.05);
      break;
    }
  }
  return out;
};
void fxShadow; void bodySide; void fxPuff; void smooth; void P3; void viewOf; void WRITER; void PERMIT;
export type { V3 };
