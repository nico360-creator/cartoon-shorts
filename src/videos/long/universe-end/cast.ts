// Our cast as cards in the 3D world for "The Laughter Epidemic" (Tanganyika, 1962): the pupils, the teachers, the
// villagers, the doctors, plus effect cards (HA-HA bursts, boards, lab props). Cards and effects live on the NOINK layer.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxContact, fxShadow, Outfit, Expr, FrontOpts, SideOpts, fxSparkle, fxBoard, fxSuitcase, fxBed, Sleeper } from "./toon";
import { text, fxHaha, fxQuestion, fxBang, fxScream, fxTear, fxSweat2, fxScribble, fxFlagT, fxMicroscope, fxVial, fxBowl, fxJug, fxGerm, fxPoison, fxCross, fxGauge, fxBooks, fxSightArrow } from "./fx";
import {
  FPS, SHOTS, V3, smooth, clamp01, hh, FLAG, GATE_Z, CLASS, CLINIC, VILLAGE, REGION, ROWS, COLS, walkX, leaveZ,
  GIGGLES, FOURTEEN, TANGA, INDEP, STRICT, KASHASHA, PERFECT, JAN, THREEG, LAUGHING, CANTSTOP, NEXT, TEN, THIRTY, NINETYFIVE,
  NOTONE, HOURS, DAYS, CRYING, FAINTING, SCREAMING, MARCH, GIVESUP, STOPS, UNLUCKILY, TAKE,
  NSHAMBA, N217, START, MOTHERS, BROTHERS, NEIGHBOURS, REACHES, CLOSE14, THOUSAND, BLOOD, FOOD, WATER, NOTHING, GERM, POISON,
  WHAT, STRESS, RULES, COUNTRY, EXPECT, PRESSURE, TENSION, SYMPTOMS, SPREAD, SEEN, YAWN, YAWNS, YOU, IMAGINE, WONTSTOP,
  PSYCHO, TODAY, HELPED, CLOSING, CURE, LAUGH,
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
const q2 = (v: number) => Math.round(v * 30) / 30;

// ---------------- the laughter-epidemic cast ----------------
const DARK = ["#7a4c34", "#5e3a28", "#8f5c3e", "#6b4430", "#a06a48"];
const UNIFORM = "#4a86c8";
/** a pupil: blue school dress, short dark hair (some with a headscarf), kid build drawn a little taller */
const GIRL = (v: number): Outfit => ({ jacket: UNIFORM, dress: UNIFORM, pants: "#2f3440", boots: "#2a201a", build: "kid", skin: DARK[v % 5],
  hat: v % 4 === 3 ? "bandana" : "hair", cap: "#f4f0e6", hair: "#1d1a1c", buttons: "#f4f0e6" });
const TEACHER = (v: number): Outfit => ({ jacket: ["#2f3440", "#8c3b4a", "#2f6f6a", "#6a4a8a"][v % 4], dress: ["#2f3440", "#8c3b4a", "#2f6f6a", "#6a4a8a"][v % 4],
  pants: "#2f3440", boots: "#1d1b22", skin: v % 2 ? DARK[(v + 2) % 5] : "#f0d2b4", hat: v % 2 ? "bandana" : "hair", cap: ["#f4f0e6", "#d9a441"][v % 2],
  hair: v % 2 ? "#1d1a1c" : "#6b4a2a", glasses: v === 0 });
const VILL = (v: number): Outfit => v % 3 === 2
  ? { jacket: ["#d9a441", "#f4f0e6", "#5d7a3a", "#3f6fb5"][v % 4], pants: ["#3b3f52", "#5a4a3a"][v % 2], boots: "#3a2a20", skin: DARK[v % 5], hat: "hair", hair: "#1d1a1c", moustache: v % 4 === 0 ? "#1d1a1c" : undefined }
  : { jacket: ["#c0453c", "#d9a441", "#2f8f6a", "#7b5ac9", "#e07a3a"][v % 5], dress: ["#c0453c", "#d9a441", "#2f8f6a", "#7b5ac9", "#e07a3a"][(v + 2) % 5], pants: "#3b3f52",
    boots: "#3a2a20", skin: DARK[(v + 1) % 5], hat: "bandana", cap: ["#fcd116", "#2f8f6a", "#c0453c", "#f4f0e6"][v % 4], build: v % 7 === 4 ? "kid" : undefined };
const DOCTOR = (v: number): Outfit => ({ jacket: "#f4f6f8", pants: "#3b3f52", boots: "#1d1b22", buttons: "#b8c0cc", skin: v % 2 ? DARK[2] : "#f0d2b4",
  hat: v === 2 ? "bandana" : "hair", cap: "#f4f6f8", hair: v % 2 ? "#1d1a1c" : "#8a8a8a", glasses: v === 0, moustache: v === 0 ? "#8a8a8a" : undefined, dress: v === 2 ? "#f4f6f8" : undefined });

/** laughing: the mouth stays open, body and head rock at ~4 Hz, each person on their own beat */
const laughO = (t: number, i: number, lead = 0): FrontOpts => {
  const k = Math.floor(t * 8 + hh(i, 21) * 8) % 2;
  return { expr: k ? "laugh" : "grin", tilt: (k ? 5 : -3) * (i % 2 ? 1 : -1), headTilt: (k ? -8 : 6) * (i % 2 ? -1 : 1), wave: lead && k ? 1 : undefined };
};
/** HA-HA bursts floating up over someone who laughs */
const haha = (out: Stage, i: number, x: number, y: number, z: number, t: number, w = 0.7) => {
  const u = ((t * 0.9 + hh(i, 7)) % 1);
  out.fx.push({ key: "haha" + (i % 3) + Math.round(Math.sin(t * 9 + i) * 2) / 2, cw: 400, ch: 200, draw: (p) => fxHaha(p, i % 3, Math.round(Math.sin(t * 9 + i) * 2) / 2), x: x + (hh(i, 8) - 0.5) * 0.4, y: y + u * 0.5, z, w: w * (0.7 + 0.3 * Math.sin(u * Math.PI)), h: w * 0.5 * (0.7 + 0.3 * Math.sin(u * Math.PI)) });
};
const big = (out: Stage, text: string, x: number, y: number, z: number, w: number, t: number, t0: number, bg = "#f4f0e6", fg = "#c8323a") =>
  board(out, text, x, y, z, w, t, t0, undefined, bg, fg);

/** the 24 pupils at their desks (desk boxes are in world.ts); who(i) decides each face */
const classGirls = (out: Stage, cam: CamInfo, t: number, who: (i: number) => FrontOpts | "laugh", bubbles = true, skipRow = -1) => {
  let i = 0;
  for (let r = 0; r < ROWS.length; r++) for (let c = 0; c < COLS.length; c++) for (const s of [-1, 1]) {
    const x = CLASS + COLS[c] + s * 0.27, z = ROWS[r];
    if (r === skipRow) { i++; continue; }
    const w = who(i);
    const fo = w === "laugh" ? { mode: "sit" as const, ...laughO(t, i) } : { mode: "sit" as const, ...w };
    put(out, cam, 200 + i, GIRL(i), "girl" + i, x, 0.02, z, fo, t, 1.12, false);
    if (w === "laugh" && bubbles && (i * 7) % 3 === 0) haha(out, i, x, 1.3, z + 0.2, t, 0.55);
    i++;
  }
};
const tears = (out: Stage, x: number, y: number, z: number, t: number, i: number) => {
  for (const s of [-1, 1]) { const k = ((t * 1.3 + (s > 0 ? 0.5 : 0) + hh(i, 3)) % 1); out.fx.push({ key: "tear", cw: 100, ch: 150, draw: fxTear, x: x + s * 0.09, y: y - 0.3 * k, z: z + 0.05, w: 0.06, h: 0.09 }); }
};
const card = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, mirror = false, rot = 0) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h: (w * ch) / cw, mirror, rot });
/** the 2D text panel with two lines */
const panel = (out: Stage, l1: string, l2: string, x: number, y: number, z: number, w: number, t: number, t0: number, fg = "#c8323a") => {
  if (t < t0 - 0.02) return;
  const s = popK(t, t0);
  out.fx.push({ key: "panel" + l1 + l2, cw: 800, ch: 400, draw: (p) => {
    p.g.save(); p.g.scale(800 / 600, 400 / 300); fxBoard(p, "", "#f4f0e6"); p.g.restore();
    text(p, l1, 400, 150, 120, fg, 690, 12); text(p, l2, 400, 275, 120, fg, 690, 12);
  }, x, y, z, w: w * s, h: (w / 2) * s });
};

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  switch (id) {
    case 1: { // chapter 1, the intro: the teacher at the board, the pupils listen, the question, the seven endings
      // word times from words.json (chapter 1 spans 0-47.7 s)
      const LOOK_UP = 15.6; // "So how does it end?"
      const pupilFace = (i: number): FrontOpts => (t >= LOOK_UP && i % 3 === 0 ? { expr: "shock" } : t >= 17.7 ? { expr: i % 2 ? "grin" : "smile" } : { expr: "stare" });
      classGirls(out, cam, t, (i) => pupilFace(i), false);
      put(out, cam, 1, TEACHER(0), "teach0", CLASS - 1.55, 0.02, 3.3,
        { mode: "stand", expr: t >= LOOK_UP && t < 17.7 ? "shock" : "smile", prop: "stick" }, t, 1.05);
      // one sign at a time in the same place: each shows from its word until the next sign
      const sign = (txt: string, t0: number, t1: number) => { if (t >= t0 - 0.02 && t < t1) big(out, txt, CLASS + 0.2, 1.85, 0.6, 2.1, t, t0); };
      sign("THE UNIVERSE ENDS", 0.5, 10.1);            // "The universe is going to end."
      sign("13.8 BILLION YEARS", 10.1, LOOK_UP - 0.05); // "...thirteen point eight billion years old."
      sign("HOW DOES IT END?", LOOK_UP - 0.05, 17.7);   // "So how does it end?"
      sign("7 WAYS", 17.7, 37.4);                       // "Physicists have seven serious answers."
      sign("DARK ENERGY?", 37.4, 99);                   // "It is called dark energy."
      if (t >= LOOK_UP - 0.05 && t < 17.7) pop(out, "question", 200, 300, fxQuestion, CLASS - 1.2, 2.3, 3.4, 0.4, t, LOOK_UP - 0.05);
      break;
    }
    case 2: {
      if (f < Math.round(STRICT * FPS) - 2) { // the flag goes up over a cheering crowd
        const [gx, , gz] = FLAG, up = smooth((t - TANGA + 0.2) / 2.6);
        card(out, "flag" + q2((t * 1.2) % 1), 600, 400, (p) => fxFlagT(p, q2((t * 1.2) % 1)), gx + 0.95, 2.6 + 3.6 * up, gz + 0.05, 1.8);
        for (let i = 0; i < 22; i++) {
          const row = i % 3, x = gx - 3.6 + ((i * 7) % 22) * 0.34 + row * 0.12, z = gz + 3.2 + row * 1.3 + hh(i, 4) * 0.4;
          const cheer = t >= INDEP - 0.07;
          const o = i % 4 === 1 ? GIRL(i) : VILL(i);
          put(out, cam, 120 + i, o, "fc" + i, x, 0.02, z, { mode: "stand", expr: cheer ? (i % 3 ? "grin" : "laugh") : i % 2 ? "smile" : "smile_closed", wave: cheer && (i + Math.floor(t * 4)) % 2 ? 1 : i % 5 === 0 ? 1 : undefined, look: -0.3 }, t, i % 4 === 1 ? 1.12 : 1);
        }
        big(out, "TANGANYIKA", gx - 1.2, 6.2, gz + 1, 3.0, t, TANGA - 0.05, "#f2e3bf", "#1e8a3a");
        if (t >= INDEP - 0.05) big(out, "INDEPENDENCE!", gx - 1.2, 4.9, gz + 1.3, 2.8, t, INDEP - 0.05, "#fcd116", "#111111");
        break;
      }
      // the strict line-up in the yard
      for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
        const i = r * 7 + c, x = -2.1 + c * 0.7 + (r % 2) * 0.3, z = 1.2 - r * 1.1;
        put(out, cam, 220 + i, GIRL(i + 3), "ln" + i, x, 0.02, z, { mode: "stand", expr: t >= PERFECT - 0.07 ? (i % 3 ? "nervous" : "stare") : "neutral" }, t, 1.12);
      }
      put(out, cam, 2, TEACHER(0), "teach0", -1.9, 0.02, 3.6, { mode: "stand", expr: "stern", prop: "stick" }, t, 1.05);
      put(out, cam, 3, TEACHER(1), "teach1", 2.1, 0.02, 3.2, { mode: "stand", expr: "stern" }, t, 1.0);
      big(out, "KASHASHA", 0.2, 3.9, -1.5, 2.6, t, KASHASHA - 0.05, "#f2e3bf", "#1f4a8a");
      if (t >= PERFECT - 0.05) big(out, "BE PERFECT!", 0.2, 2.9, 1.0, 2.3, t, PERFECT - 0.05);
      break;
    }
    case 3: {
      if (f < Math.round(NEXT * FPS) - 2) { // three girls start, the rest stare
        const three = [2, 3, 4];
        classGirls(out, cam, t, (i) => (three.includes(i) && t >= THREEG - 0.07 ? "laugh" : { expr: t >= CANTSTOP - 0.07 ? "shock" : t >= LAUGHING ? "stare" : "neutral", look: i < 9 ? 0.4 : -0.4 }));
        big(out, "JAN 30, 1962", CLASS, 2.2, 0.6, 1.8, t, JAN - 0.05, "#f2e3bf", "#1f4a8a");
        if (t >= CANTSTOP - 0.05) pop(out, "bang", 200, 300, fxBang, CLASS + 1.0, 1.6, 0.4, 0.35, t, CANTSTOP - 0.05);
        break;
      }
      // the next day: 10, 30, then everyone (95 of 159)
      const n = t >= NINETYFIVE - 0.07 ? 24 : t >= THIRTY - 0.07 ? 16 : t >= TEN - 0.07 ? 8 : 3;
      const order = [9, 8, 10, 3, 14, 20, 1, 6, 16, 11, 22, 4, 13, 18, 0, 7, 2, 5, 12, 15, 17, 19, 21, 23];
      classGirls(out, cam, t, (i) => (order.indexOf(i) < n ? "laugh" : { expr: "shock" }));
      const label = t >= NINETYFIVE - 0.07 ? "95 OF 159" : t >= THIRTY - 0.07 ? "30" : t >= TEN - 0.07 ? "10" : "";
      if (label) big(out, label, CLASS, 2.6, 0.2, label.length > 3 ? 2.6 : 1.3, t, t >= NINETYFIVE - 0.07 ? NINETYFIVE - 0.05 : t >= THIRTY - 0.07 ? THIRTY - 0.05 : TEN - 0.05);
      break;
    }
    case 4: { // the teachers stand untouched in front of the laughing class
      classGirls(out, cam, t, () => "laugh", false);
      for (let i = 0; i < 4; i++) put(out, cam, 10 + i, TEACHER(i), "teach" + i, CLASS - 1.35 + i * 0.95, 0.02, 3.1 + (i % 2) * 0.3, { mode: "stand", expr: t >= NOTONE - 0.07 ? (i % 2 ? "stern" : "neutral") : "stare", prop: i === 0 ? "stick" : null }, t, 1.02);
      big(out, "TEACHERS: 0", CLASS + 0.2, 2.75, 3.0, 2.0, t, NOTONE - 0.05, "#f4f0e6", "#1f4a8a");
      break;
    }
    case 5: { // the verandah: it isn't fun
      const cry = t >= CRYING - 0.07, faint = t >= FAINTING - 0.07, scream = t >= SCREAMING - 0.07;
      const ppl: [number, number, number][] = [[-1.2, -4.6, 0], [-0.65, -4.9, 1], [-0.1, -4.4, 2], [0.5, -4.8, 3], [1.0, -4.5, 4], [1.6, -4.9, 5], [-1.0, -3.5, 6], [1.3, -3.6, 7]];
      for (const [x, z, i] of ppl) {
        if (i === 3 && faint) continue;
        let fo: FrontOpts;
        if (i <= 1 && cry) fo = { expr: "cry" };
        else if (i === 5 && scream) fo = { expr: "shock", wave: 1 };
        else if ((i === 2 || i === 4) && faint) fo = { expr: "shock", look: i === 2 ? 0.6 : -0.6 };
        else fo = { ...laughO(t, i), expr: Math.floor(t * 8 + i) % 2 ? "laugh" : "pained" };
        put(out, cam, 300 + i, GIRL(i + 5), "v" + i, x, 0.42, z, { mode: "stand", ...fo }, t, 1.12);
        if (i <= 1 && cry) tears(out, x, 1.85, z, t, i);
      }
      if (faint) { // the fainted girl lying on the verandah boards
        out.places.push({ ...person(cam, { i: 303, o: GIRL(8), okey: "faint" }, 0.75, 0.5, -4.6, { side: false, mirror: false }, { mode: "stand", expr: "sleep" }, {}, 1.12), roll: Math.PI / 2 });
        pop(out, "stars", 300, 300, (p) => fxSparkle(p, 0.3), 0.2, 0.95, -4.4, 0.35, t, FAINTING - 0.05);
      }
      if (scream) pop(out, "scream", 400, 200, fxScream, 2.0, 2.45, -4.7, 1.0, t, SCREAMING - 0.05);
      const lbl = t >= DAYS - 0.07 ? "FOR DAYS!" : t >= HOURS - 0.07 ? "FOR HOURS" : "";
      if (lbl) big(out, lbl, 0.4, 3.0, -4.0, 2.4, t, t >= DAYS - 0.07 ? DAYS - 0.05 : HOURS - 0.05);
      break;
    }
    case 6: { // everyone sent home through the gate
      const z0 = leaveZ(t);
      for (let i = 0; i < 12; i++) {
        const x = -1.9 + (i % 6) * 0.78 + (i >= 6 ? 0.35 : 0), z = z0 - Math.floor(i / 6) * 1.6 - (i % 2) * 0.3;
        put(out, cam, 330 + i, GIRL(i + 2), "h" + i, x, 0.02, z, { mode: "stroll", phase: q2((t * 1.7 + i * 0.37) % 1), ...(i % 3 === 0 ? laughO(t, i) : { expr: i % 2 ? "nervous" : "pained" }) }, t, 1.12);
        if (i % 2 === 0) card(out, "case", 400, 400, (p) => fxSuitcase(p, false), x + 0.3, 0.34, z + 0.05, 0.5);
      }
      for (let i = 0; i < 2; i++) put(out, cam, 20 + i, TEACHER(i), "teach" + i, -1.2 + i * 2.6, 0.02, GATE_Z - 5.5, { mode: "stand", expr: "nervous", wave: 1 }, t, 1.0);
      big(out, "MARCH 1962", 0.3, 4.6, GATE_Z + 0.4, 2.6, t, MARCH - 0.05, "#f2e3bf", "#1f4a8a");
      if (t >= GIVESUP - 0.05) big(out, "SCHOOL CLOSED", 0.3, 3.55, GATE_Z + 0.5, 2.6, t, GIVESUP - 0.05);
      break;
    }
    case 7: {
      if (f < Math.round(UNLUCKY_F) - 2) { // the empty classroom, the teachers relieved
        for (let i = 0; i < 3; i++) put(out, cam, 10 + i, TEACHER(i + 1), "teach" + (i + 1), CLASS - 1.2 + i * 1.2, 0.02, 2.4 - (i % 2) * 0.6, { mode: "stand", expr: t >= STOPS - 0.07 ? "relief" : "nervous" }, t, 1.02);
        if (t >= STOPS - 0.05) big(out, "PHEW!", CLASS, 2.6, 1.0, 1.6, t, STOPS - 0.05, "#f2e3bf", "#1e8a3a");
        break;
      }
      // the road home: the girls still laughing
      const x0 = walkX(t);
      for (let i = 0; i < 6; i++) {
        const x = x0 - i * 0.7, z = 0.3 - (i % 2) * 0.7;
        const k = Math.floor(t * 8 + hh(i, 21) * 8) % 2;
        putSide(out, cam, 340 + i, GIRL(i + 4), "r" + i, x, 0.02, z, 1, { mode: "march", phase: q2((t * 1.7 + i * 0.3) % 1), stride: 0.55, expr: k ? "laugh" : "grin" }, t, 1.12);
        if (i % 2 === 0) card(out, "case", 400, 400, (p) => fxSuitcase(p, false), x - 0.25, 0.34, z + 0.12, 0.45, true);
        if (i % 2 === 1) haha(out, i, x, 2.0, z, t, 0.6);
      }
      big(out, "HOME", x0 + 1.6, 2.4, -1.5, 1.2, t, TAKE - 0.05, "#f2e3bf", "#1f4a8a");
      break;
    }
    case 8: { // the village of Nshamba laughs: first a few, then mothers, brothers, neighbours
      const [vx, , vz] = VILLAGE;
      for (let i = 0; i < 26; i++) {
        const ring = 3.0 + (i % 3) * 1.25 + hh(i, 2) * 0.4, a = -1.15 + (i / 26) * 2.3;
        const x = vx + Math.sin(a) * ring, z = vz - Math.cos(a) * ring * 0.55 + 1.5;
        const grp = i % 4; // 0 the start, 1 mothers, 2 brothers, 3 neighbours
        const go = [START, MOTHERS, BROTHERS, NEIGHBOURS][grp];
        const o = grp === 1 ? { ...VILL(i * 3), dress: ["#c0453c", "#d9a441", "#7b5ac9"][i % 3], hat: "bandana" as const } : grp === 2 ? { ...VILL(2), jacket: ["#3f6fb5", "#d9a441", "#5d7a3a"][i % 3], build: "kid" as const, skin: DARK[i % 5] } : VILL(i);
        const on = t >= go - 0.07;
        put(out, cam, 400 + i, o, "vl" + i, x, 0.02, z, { mode: "stand", ...(on ? laughO(t, i, 1) : { expr: t >= N217 ? "stare" : "neutral" }) }, t, grp === 2 ? 1.12 : 1);
        if (on && i % 3 === 0) haha(out, i, x, 2.1, z, t, 0.7);
      }
      for (let i = 0; i < 3; i++) { // the girls home from school, laughing from the start
        const x = vx - 0.7 + i * 0.7, z = vz + 5.2;
        put(out, cam, 360 + i, GIRL(i + 6), "gh" + i, x, 0.02, z, { mode: "stand", ...laughO(t, i) }, t, 1.12);
      }
      if (t < N217 - 0.05) big(out, "NSHAMBA", vx, 4.0, vz - 1, 3.0, t, NSHAMBA - 0.05, "#f2e3bf", "#1e8a3a");
      if (t >= N217 - 0.05) big(out, "217 PEOPLE", vx, 4.0, vz - 1, 3.0, t, N217 - 0.05);
      const who = t >= NEIGHBOURS - 0.07 ? "NEIGHBOURS" : t >= BROTHERS - 0.07 ? "BROTHERS" : t >= MOTHERS - 0.07 ? "MOTHERS" : "";
      if (who) big(out, who, vx, 2.6, vz + 3.5, 1.8, t, t >= NEIGHBOURS - 0.07 ? NEIGHBOURS - 0.05 : t >= BROTHERS - 0.07 ? BROTHERS - 0.05 : MOTHERS - 0.05, "#fcd116", "#111111");
      break;
    }
    case 9: { // aerial: the laughter reaches village after village, school after school
      const [rx, , rz] = REGION;
      SPOTS.forEach(([dx, dz], k) => {
        const t0 = REACHES - 0.3 + k * 0.32;
        if (t >= t0) {
          const u = popK(t, t0), x = rx + dx, z = rz + dz;
          out.fx.push({ key: "haha" + (k % 3) + "0", cw: 400, ch: 200, draw: (p) => fxHaha(p, k % 3, 0), x, y: 9 + 1.5 * Math.sin(t * 3 + k), z, w: 22 * u, h: 11 * u });
        }
      });
      big(out, "14 SCHOOLS CLOSED", rx, 8, rz - 26, 24, t, CLOSE14 - 0.05);
      if (t >= THOUSAND - 0.05) big(out, "~1,000 PEOPLE", rx, 8, rz - 6, 22, t, THOUSAND - 0.05, "#fcd116", "#111111");
      break;
    }
    case 10: { // the clinic: blood, food, water... nothing
      const q = CLINIC, nothing = t >= NOTHING - 0.07;
      put(out, cam, 30, DOCTOR(0), "doc0", q - 1.45, 0.02, -0.3, { mode: "stand", expr: nothing ? "nervous" : "stern", wave: nothing ? 1 : undefined }, t);
      put(out, cam, 31, DOCTOR(1), "doc1", q - 0.55, 0.02, 0.3, { mode: "stand", expr: nothing ? "shock" : "neutral", prop: nothing ? null : "paper" }, t);
      put(out, cam, 32, DOCTOR(2), "doc2", q + 0.55, 0.02, 0.9, { mode: "stand", expr: nothing ? "nervous" : "stare" }, t);
      card(out, "micro", 300, 400, fxMicroscope, q - 1.05, 1.15, -1.0, 0.5);
      bed(out, cam, t, q + 1.35, -1.5, 0);
      for (const [x, z, k] of [[q + 2.3, 0.2, 0], [q - 2.4, -1.6, 1]] as const) put(out, cam, 33 + k, GIRL(10 + k), "pt" + k, x, 0.02, z, { mode: "stand", ...laughO(t, 10 + k) }, t, 1.12);
      pop(out, "vial", 120, 300, fxVial, q - 1.3, 2.35, 0, 0.24, t, BLOOD - 0.05);
      pop(out, "bowl", 300, 200, fxBowl, q - 0.4, 2.35, 0, 0.5, t, FOOD - 0.05);
      pop(out, "jug", 240, 300, fxJug, q + 0.5, 2.35, 0, 0.4, t, WATER - 0.05);
      if (nothing) for (const [x, w] of [[-1.3, 0.5], [-0.4, 0.5], [0.5, 0.5]] as const) pop(out, "tick", 300, 300, fxCross, q + x, 2.3, 0.05, w, t, NOTHING - 0.05);
      if (t >= NOTHING - 0.05) big(out, "NOTHING!", q - 0.4, 3.05, 0.1, 1.8, t, NOTHING - 0.05);
      if (t >= GERM - 0.05) { pop(out, "germ", 240, 240, fxGerm, q - 0.8, 1.75, 0.7, 0.55, t, GERM - 0.05); pop(out, "x1", 300, 300, fxCross, q - 0.8, 1.75, 0.75, 0.6, t, GERM + 0.1); }
      if (t >= POISON - 0.05) { pop(out, "poison", 200, 300, fxPoison, q + 0.35, 1.75, 0.7, 0.4, t, POISON - 0.05); pop(out, "x2", 300, 300, fxCross, q + 0.35, 1.75, 0.75, 0.6, t, POISON + 0.1); }
      break;
    }
    case 11: {
      if (f < Math.round(48.2 * FPS)) { // the stressed pupil at her desk, the class around her
        classGirls(out, cam, t, (i) => (i === 8 ? { expr: t >= STRESS - 0.07 ? "pained" : "nervous", prop: "book" } : { expr: i % 3 ? "neutral" : "nervous", prop: i % 2 ? "book" : null }), false, 0);
        const x = CLASS + COLS[1] - 0.27, z = ROWS[1];
        if (t >= WHAT - 0.05 && t < STRESS) pop(out, "q", 200, 300, fxQuestion, x + 0.45, 1.6, z + 0.3, 0.3, t, WHAT - 0.05);
        if (t >= STRESS - 0.05) { big(out, "STRESS", x, 2.3, z + 0.4, 1.1, t, STRESS - 0.05); card(out, "scrib" + q2((t * 2) % 1), 300, 200, (p) => fxScribble(p, q2((t * 2) % 1)), x, 1.42, z + 0.25, 0.42); }
        if (t >= RULES - 0.05) big(out, "STRICT RULES", x - 0.32, 1.9, z + 0.6, 0.62, t, RULES - 0.05, "#f2e3bf", "#1f4a8a");
        if (t >= COUNTRY - 0.05) pop(out, "flagS", 600, 400, (p) => fxFlagT(p, 0.2), x + 0.78, 1.6, z + 0.6, 0.6, t, COUNTRY - 0.05);
        if (t >= EXPECT - 0.05) { const n = Math.min(6, 1 + Math.floor((t - EXPECT) * 8)); card(out, "books" + n, 300, 400, (p) => fxBooks(p, n), x + 0.5, 1.0, z + 0.5, 0.42); }
        break;
      }
      // the group in the yard: pressure, tension, then the laugh jumps from face to face
      const g = 6, gauge = clamp01((t - PRESSURE + 0.1) / 1.4);
      for (let i = 0; i < g; i++) {
        const x = -1.6 + i * 0.64, z = 0.5 + (i % 2) * 0.35;
        const t0 = i === 0 ? SYMPTOMS - 0.07 : SPREAD + (i - 1) * 0.16;
        const on = t >= t0;
        put(out, cam, 500 + i, GIRL(i + 1), "gp" + i, x, 0.02, z, { mode: "stand", ...(on ? laughO(t, i) : { expr: t >= TENSION - 0.07 ? "nervous" : "neutral", look: i > 0 && t >= SPREAD - 0.3 ? -0.6 : 0 }) }, t, 1.12);
        if (t >= TENSION - 0.05 && !on) pop(out, "sweat", 200, 200, fxSweat2, x + 0.16, 1.45, z + 0.1, 0.2, t, TENSION - 0.05);
        if (i > 0 && t >= t0 - 0.12 && t < SEEN + 0.6) pop(out, "eyeA", 400, 120, fxSightArrow, x - 0.32, 1.25, z + 0.2, 0.34, t, t0 - 0.12);
      }
      for (let i = 0; i < 5; i++) put(out, cam, 520 + i, GIRL(i + 9), "gb" + i, -1.3 + i * 0.66, 0.02, -1.0, { mode: "stand", ...(t >= SEEN - 0.07 ? laughO(t, i + 9) : { expr: "nervous" }) }, t, 1.12);
      if (t >= PRESSURE - 0.05) card(out, "gauge" + q2(gauge), 300, 300, (p) => fxGauge(p, q2(gauge)), 0, 2.35, 0.6, 0.75);
      if (t >= PRESSURE - 0.05) big(out, "PRESSURE", 0, 3.0, 0.5, 1.4, t, PRESSURE - 0.05);
      break;
    }
    case 12: { // the yawn on the bench by the hut
      const [vx, , vz] = VILLAGE;
      const day = Math.max(1, Math.min(16, 1 + Math.floor((t - WONTSTOP + 0.05) * 22)));
      for (let i = 0; i < 6; i++) {
        const x = vx - 1.85 + i * 0.74, z = vz + 2.4;
        const t0 = i === 0 ? YAWNS - 0.07 : i === 5 ? YOU - 0.07 : WONTSTOP - 0.07 + i * 0.05;
        const yawn = t >= t0 && (t < t0 + 0.9 || t >= WONTSTOP - 0.07);
        put(out, cam, 600 + i, i === 2 ? GIRL(3) : VILL(i + 10), "y" + i, x, 0.02, z, { mode: "sit", expr: yawn ? "yawn" : i === 5 && t >= YAWNS ? "stare" : "neutral", look: i === 5 && t >= YAWNS && t < YOU ? -0.7 : 0, wave: yawn && i % 2 ? 1 : undefined }, t, i === 2 ? 1.12 : 1);
      }
      if (t >= YAWNS - 0.05 && t < IMAGINE) pop(out, "eyeY", 400, 120, (p) => { p.g.translate(400, 0); p.g.scale(-1, 1); fxSightArrow(p); }, vx + 0.0, 1.55, vz + 2.6, 1.6, t, YAWNS - 0.05);
      if (t >= WONTSTOP - 0.05) big(out, "DAY " + day, vx, 2.65, vz + 2.6, 1.5, t, WONTSTOP - 0.05, "#f2e3bf", "#1f4a8a");
      if (t >= YAWN - 0.05 && t < WONTSTOP - 0.05) big(out, "YAWN...", vx, 2.65, vz + 2.6, 1.5, t, YAWN - 0.05, "#f2e3bf", "#1f4a8a");
      break;
    }
    case 13: { // the name: mass psychogenic illness, still happening
      const q = CLINIC;
      put(out, cam, 30, DOCTOR(0), "doc0", q - 1.2, 0.02, 0.3, { mode: "stand", expr: "stern", wave: 1 }, t);
      put(out, cam, 31, DOCTOR(1), "doc1", q + 1.55, 0.02, 0.4, { mode: "stand", expr: t >= TODAY - 0.07 ? "nervous" : "neutral", prop: "paper" }, t);
      put(out, cam, 32, DOCTOR(2), "doc2", q + 0.4, 0.02, -0.2, { mode: "stand", expr: "stare" }, t);
      bed(out, cam, t, q + 1.35, -1.5, 1);
      card(out, "micro", 300, 400, fxMicroscope, q - 1.05, 1.15, -1.0, 0.5);
      panel(out, "MASS PSYCHOGENIC", "ILLNESS", q + 0.3, 2.55, 0.6, 2.4, t, PSYCHO - 0.05, "#1f4a8a");
      if (t >= TODAY - 0.05) big(out, "STILL TODAY", q + 0.3, 3.55, 0.7, 1.9, t, TODAY - 0.05);
      break;
    }
    case 14: { // the closed gate at sunset: the one cure every pupil laughs about
      const all = t >= LAUGH - 0.1;
      for (let i = 0; i < 16; i++) {
        const row = i >= 8 ? 1 : 0, x = -1.9 + (i % 8) * 0.54 + row * 0.25, z = GATE_Z + 3.2 + row * 1.3 + hh(i, 5) * 0.3;
        const o = i % 5 === 4 ? VILL(i) : GIRL(i);
        put(out, cam, 700 + i, o, "e" + i, x, 0.02, z, { mode: "stand", ...(all || (i % 3 === 0 && t >= CURE - 0.07) ? laughO(t, i, 1) : { expr: t >= CLOSING - 0.07 ? "grin" : "smile", wave: t >= CLOSING && i % 4 === 1 ? 1 : undefined }) }, t, i % 5 === 4 ? 1 : 1.12);
        if (all && i % 3 === 1) haha(out, i, x, 2.2, z, t, 0.7);
      }
      if (t >= HELPED - 0.05 && t < CLOSING - 0.05) big(out, "THE CURE?", 0.2, 4.4, GATE_Z + 0.6, 2.4, t, HELPED - 0.05, "#f2e3bf", "#1f4a8a");
      if (t >= CLOSING - 0.05) big(out, "NO SCHOOL!", 0.2, 4.4, GATE_Z + 0.6, 2.4, t, CLOSING - 0.05, "#fcd116", "#111111");
      break;
    }
  }
  return out;
};
/** a clinic bed with two pupils sitting up, laughing (k picks who) */
const bed = (out: Stage, cam: CamInfo, t: number, x: number, z: number, k: number) => {
  const a = Math.floor(t * 8) % 2, b = Math.floor(t * 8 + 1) % 2;
  const who: Sleeper[] = [{ o: GIRL(12 + k), expr: a ? "laugh" : "grin", seed: 3 }, { o: GIRL(14 + k), expr: b ? "laugh" : "grin", seed: 5 }];
  card(out, "bed" + a + b + k, 1000, 560, (p) => fxBed(p, who, "#cfe0f0", true), x, 0.62, z, 1.9);
  void cam;
};
/** where the HA-HA bursts pop over the aerial (village / school offsets from REGION) */
export const SPOTS: [number, number][] = [[-26, -14], [22, -20], [-8, 8], [30, 14], [-34, 22], [6, -38], [14, 30]];
const UNLUCKY_F = UNLUCKILY * FPS;
void bodySide; void bodyFront; void smooth; void viewOf; void fxShadow; void fxContact;
export type { V3 };
