// Our cast as cards in the 3D world of "How Everyday Things Actually Work": ONE narrator (bald, dark sunglasses,
// red shirt: user 2026-12-03) plus effect cards (props in hand, icons, arrows, soap molecules, pings).
// Cards and effects live on the NOINK layer.
import * as THREE from "three";
import { INK, Pen, bodyFront, bodySide, fxContact, fxShadow, Outfit, Expr, FrontOpts, SideOpts, fxSparkle, fxBoard, fxScissors } from "./toon";
import { fxQuestion, fxCross, fxSweat2 } from "./fx";
import { FPS, SHOTS, V3, clamp01, hh, SX, SET, SetName, booth, LIST_END, ShotDef } from "./story";
import { at, CUE } from "./cues";
import { LIFT_Y, PLATFORM_Y } from "./sets";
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



// ---------------- the narrator ----------------
const NARRATOR: Outfit = { jacket: "#d8323a", pants: "#2f3440", boots: "#1d1b22", hat: null, skin: "#e9c09a", shades: true };
const NARRATOR_P: Outfit = { ...NARRATOR, phones: "#2a2a36" };
/** expression helpers */
const at0 = (t: number, t0: number) => t >= t0 - LEAD;
/** feet position of the shot's narrator (world space) */
const narAt = (s: ShotDef, t: number, ox: number): V3 | null => {
  const n = s.nar;
  if (!n) return null;
  const y = n.p[1] + (n.ride === "lift" ? LIFT_Y(t) + 2.65 : n.ride === "plat" ? PLATFORM_Y(t) : 0);
  return [ox + n.p[0], y, n.p[2]];
};
const narrator = (out: Stage, cam: CamInfo, t: number, s: ShotDef, ox: number) => {
  const n = s.nar, p = narAt(s, t, ox);
  if (!n || !p) return;
  const ex = n.ex2 && at0(t, n.ex2[0]) ? n.ex2[1] : n.ex ?? "smile";
  const look = (n.look ?? 0) + Math.round(Math.sin(t * 0.6) * 4) / 20;
  const fo: FrontOpts = { mode: "stand", expr: ex, look, wave: n.wave ? Math.floor(t * 4) % 2 : undefined };
  put(out, cam, 1, n.phones ? NARRATOR_P : NARRATOR, n.phones ? "narP" : "nar", p[0], p[1], p[2], fo, t, n.sc ?? 1);
};

// ---------------- icons and props ----------------
/** three radio-wave arcs, 300 x 300 */
const fxWaves = (p: Pen) => { for (let i = 0; i < 3; i++) { p.arc(60, 150, 60 + i * 70, 60 + i * 70, -50, 50, 34, INK); p.arc(60, 150, 60 + i * 70, 60 + i * 70, -50, 50, 18, "#ffd23e"); } p.ell(60, 150, 26, 26, "#ffd23e", 9); };
/** a ping: a sparkle that pops and fades out over 0.5 s at t0 (size w in metres) */
const ping = (out: Stage, t: number, t0: number, x: number, y: number, z: number, w: number) => {
  const u = (t - t0) / 0.55;
  if (u < 0 || u >= 1) return;
  const k = Math.round(Math.sin(u * Math.PI) * 8) / 8;
  if (k <= 0) return;
  out.fx.push({ key: "ping" + k, cw: 200, ch: 200, draw: (p) => fxSparkle(p, 0.25 * k), x, y, z, w: w * (0.6 + 0.6 * k), h: w * (0.6 + 0.6 * k) });
};
/** a phone, 200 x 340: screen colour, optional loading wheel step (0..7) */
const fxPhone = (p: Pen, wheel = -1) => {
  p.poly([[20, 10], [180, 10], [180, 330], [20, 330]], "#2a2a36", 12);
  p.poly([[38, 36], [162, 36], [162, 300], [38, 300]], wheel >= 0 ? "#1f2a44" : "#7fd8ff", 0);
  if (wheel >= 0) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = 42; const on = (i - wheel + 8) % 8; p.ell(100 + Math.cos(a) * r, 168 + Math.sin(a) * r, 11, 11, on < 3 ? "#ffffff" : "#5a6a8a", 0); }
};
/** a bank card, 340 x 220 */
const fxCard = (p: Pen) => {
  p.poly([[10, 10], [330, 10], [330, 210], [10, 210]], "#2f6fd0", 12);
  p.poly([[40, 70], [100, 70], [100, 120], [40, 120]], "#f2c230", 6);
  for (let i = 0; i < 3; i++) p.arc(270, 80, 20 + i * 18, 20 + i * 18, -50, 50, 8, "#ffffff");
  p.stroke([[40, 170], [230, 170]], 12, "#cfe0ff");
};
/** a candy bar, 320 x 160; melt 0..1 adds drips */
const fxCandy = (p: Pen, melt: number) => {
  p.poly([[10, 40], [310, 40], [310, 120], [10, 120]], "#7a4a2a", 12);
  p.poly([[10, 40], [120, 40], [120, 120], [10, 120]], "#d8323a", 0);
  p.stroke([[30, 80], [100, 80]], 10, "#ffd23e");
  if (melt > 0) for (const [x, l] of [[160, 1], [220, 0.6], [280, 0.85]] as const) p.poly([[x - 14, 118], [x + 14, 118], [x + 8, 120 + 38 * l * melt], [x - 8, 120 + 38 * l * melt]], "#7a4a2a", 6);
};
/** a sausage, 320 x 140 */
const fxSausage = (p: Pen) => { p.poly([[40, 40], [280, 40], [310, 70], [280, 100], [40, 100], [10, 70]], "#c8643a", 12); p.stroke([[60, 58], [200, 58]], 8, "#e8956a"); };
/** heat squiggles, 200 x 300 */
const fxHeat = (p: Pen, ph: number) => { for (let i = 0; i < 3; i++) { const x = 40 + i * 60; const pts: [number, number][] = []; for (let k = 0; k <= 12; k++) pts.push([x + Math.sin(k * 0.9 + ph + i) * 14, 280 - k * 22]); p.stroke(pts, 18, INK); p.stroke(pts, 10, "#ff7a3a"); } };
/** a fat arrow pointing up, 200 x 300 */
const fxArrow = (p: Pen, col: string) => p.poly([[100, 10], [190, 120], [135, 120], [135, 290], [65, 290], [65, 120], [10, 120]], col, 12);
/** a soap molecule: round water-loving head (right) + wiggly oil-loving tail (left), 320 x 120 */
const fxTadpole = (p: Pen, wig: number) => {
  const pts: [number, number][] = []; for (let k = 0; k <= 10; k++) pts.push([230 - k * 21, 60 + Math.sin(k * 0.9 + wig) * 14]);
  p.stroke(pts, 22, INK); p.stroke(pts, 12, "#f2c230");
  p.ell(260, 60, 46, 46, "#3f8fe8", 10);
};
/** a Go board with stones, 300 x 300 */
const fxGo = (p: Pen) => {
  p.poly([[10, 10], [290, 10], [290, 290], [10, 290]], "#e0b060", 12);
  for (let i = 0; i < 7; i++) { p.stroke([[40 + i * 37, 40], [40 + i * 37, 262]], 4, INK); p.stroke([[40, 40 + i * 37], [262, 40 + i * 37]], 4, INK); }
  const st = [[1, 1, 0], [2, 3, 1], [3, 2, 0], [4, 4, 1], [5, 1, 0], [2, 5, 1], [4, 2, 1], [1, 4, 0], [5, 5, 0]];
  for (const [x, y, w] of st) p.ell(40 + x * 37, 40 + y * 37, 16, 16, w ? "#ffffff" : "#1a1620", 5);
};
/** a snow flake dot, 60 x 60 */
const fxSnow = (p: Pen) => p.ell(30, 30, 20, 20, "#ffffff", 4);

/** a card held at the narrator's hand (screen-right of the body), popping in at t0 */
const held = (out: Stage, s: ShotDef, t: number, ox: number, key: string, cw: number, ch: number, draw: (p: Pen) => void, w: number, t0 = -1e9, dy = 1.0, dx = 0.42) => {
  const p = narAt(s, t, ox);
  if (!p || t < t0 - 0.02) return;
  pop(out, key, cw, ch, draw, p[0] + dx, p[1] + dy, p[2] + 0.12, w, t, t0);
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
const inPart = (s: ShotDef, p: number) => s.part === p;
const after = (t: number, p: number, phrase: string) => t >= at(p, phrase) - LEAD;

const kitchen: StageFn = (out, cam, t, t0, ox, s) => {
  if (inPart(s, 1) && after(t, 1, "the whole thing")) {
    const m = clamp01((t - at(1, "melted")) / 0.8);
    held(out, s, t, ox, "candy" + Math.round(m * 6), 320, 160, (p) => fxCandy(p, Math.round(m * 6) / 6), 0.3, at(1, "candy bar"));
  }
  if (inPart(s, 2) && after(t, 2, "put your hand")) {
    const ph = Math.floor(t * 6) % 6;
    pop(out, "heat" + ph, 200, 300, (p) => fxHeat(p, ph), ox + 2.25, 1.25, -2.4, 0.45, t, at(2, "its warm"));
  }
  if (inPart(s, 4) && after(t, 4, "sometimes when")) {
    const frozen = after(t, 4, "stutters");
    const w = frozen ? Math.floor(t * 10) % 8 : -1;
    held(out, s, t, ox, "phone" + w, 200, 340, (p) => fxPhone(p, w), 0.16, at(4, "sometimes when"), 1.05, 0.36);
  }
  if (inPart(s, 4) && t < at(4, "sometimes when")) {
    const pulse = Math.floor(t * 6) % 3;
    out.fx.push({ key: "waves", cw: 300, ch: 300, draw: fxWaves, x: ox + 1.15, y: 1.25 + pulse * 0.01, z: -2.75, w: 0.24 + pulse * 0.03, h: 0.24 + pulse * 0.03, rot: 0.5 });
  }
  if (inPart(s, 7) && after(t, 7, "thats why doctors") && t < at(7, "and its an old")) {
    for (let k = 0; k < 6; k++) { const u = ((t * 0.6 + k / 6) % 1); out.fx.push({ key: "bub", cw: 60, ch: 60, draw: fxSnow, x: ox - 1.0 + (hh(k, 2) - 0.5) * 0.5, y: 0.95 + u * 0.5, z: -2.6, w: 0.05 + 0.03 * hh(k, 4), h: 0.05 + 0.03 * hh(k, 4) }); }
  }
  if (inPart(s, 11)) {
    const w = after(t, 11, "every one") ? Math.floor(t * 10) % 8 : -1;
    held(out, s, t, ox, "phone" + w, 200, 340, (p) => fxPhone(p, w), 0.16, at(11, "ten everyday"), 1.05, 0.36);
  }
};
const show: StageFn = (out, cam, t, t0, ox) => {
  const [wx, wy, wz] = booth(3, [0.62, 1.0, 0]);
  const pulse = Math.floor(t * 6) % 3;
  out.fx.push({ key: "waves", cw: 300, ch: 300, draw: fxWaves, x: ox + wx, y: wy + pulse * 0.03, z: wz, w: 0.42 + pulse * 0.05, h: 0.42 + pulse * 0.05, rot: 0.5 });
  if (t0 >= LIST_END - 0.05 && t0 < LIST_END + 1) pop(out, "bigq", 200, 300, fxQuestion, ox, 2.2, 0, 2.4, t, 9.3);
};
const fridgein: StageFn = (out, cam, t, t0, ox) => {
  board(out, "INSIDE THE FRIDGE", ox - 7, 9.0, -7.4, 4.5, t, -1e9, 0, "#dff4ff", "#1f5ab8");
  board(out, "YOUR KITCHEN", ox + 7, 9.0, -7.4, 4.5, t, -1e9, 0, "#ffe6cc", "#c8302a");
};
const busstop: StageFn = (out, cam, t, t0, ox, s) => {
  for (let k = 0; k < 40; k++) {
    const u = ((t * 0.12 + hh(k, 1)) % 1);
    out.fx.push({ key: "snow", cw: 60, ch: 60, draw: fxSnow, x: ox - 6 + hh(k, 2) * 12, y: 4.5 - u * 4.6, z: -3 + hh(k, 3) * 7, w: 0.05, h: 0.05 });
  }
  if (inPart(s, 3) && after(t, 3, "sausages")) held(out, s, t, ox, "sausage", 320, 140, fxSausage, 0.26, at(3, "sausages"));
  else held(out, s, t, ox, "phone-1", 200, 340, (p) => fxPhone(p, -1), 0.15, -1e9, 1.02, 0.36);
};
const grid: StageFn = () => undefined;
const mwin: StageFn = () => undefined;
const waves: StageFn = (out, cam, t, t0, ox) => {
  const pulse = Math.floor(t * 6) % 3;
  out.fx.push({ key: "waves", cw: 300, ch: 300, draw: fxWaves, x: ox - 9.5, y: 6.4 + pulse * 0.05, z: -2.4, w: 1.4 + pulse * 0.2, h: 1.4 + pulse * 0.2, rot: 0.6 });
};
const airport: StageFn = () => undefined;
const wing: StageFn = (out, cam, t, t0, ox, s) => {
  if (!inPart(s, 5)) return;
  if (after(t, 5, "thats a myth") && t < at(5, "heres what really")) pop(out, "myth", 300, 300, fxCross, ox + 0, 2.6, -4.5, 3.2, t, at(5, "myth"));
  if (after(t, 5, "downward")) for (let k = 0; k < 3; k++) { const b = Math.floor(t * 3) % 2 * 0.15; pop(out, "dn", 200, 300, (p) => fxArrow(p, "#5ab8ff"), ox + 6.5 + k * 1.6, -1.6 - k * 0.4 - b, -4.5, 1.2, t, at(5, "downward") + k * 0.12, Math.PI); }
  if (after(t, 5, "pushes the wing up")) pop(out, "up", 200, 300, (p) => fxArrow(p, "#ffd23e"), ox + 0.5, 3.4, -4.5, 1.8, t, at(5, "pushes the wing up"));
};
const cafe: StageFn = (out, cam, t, t0, ox, s) => {
  if (inPart(s, 6)) {
    held(out, s, t, ox, "card", 340, 220, fxCard, 0.16, -1e9, 1.1, 0.4);
    ping(out, t, at(6, "half a second") + 0.8, ox + 1.6, 1.32, -2.7, 0.3);
    if (after(t, 6, "heres the strange")) ping(out, t, at(6, "no battery"), ox + 1.6, 1.32, -2.7, 0.25);
  }
  if (inPart(s, 9)) held(out, s, t, ox, "phone-1", 200, 340, (p) => fxPhone(p, -1), 0.16, -1e9, 1.05, 0.36);
};
const cardin: StageFn = () => undefined;
/** soap molecules around a centre in the camera-facing plane: tails in, heads out */
const ring = (out: Stage, t: number, cx: number, cy: number, cz: number, R: number, n: number, sz: number) => {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + 0.2, wig = Math.floor(t * 8 + k) % 4;
    out.fx.push({ key: "tad" + wig, cw: 320, ch: 120, draw: (p) => fxTadpole(p, wig * 1.5), x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R * 0.8, z: cz + 0.2, w: sz, h: sz * 0.375, rot: a });
  }
};
const skin: StageFn = (out, cam, t, t0, ox, s) => {
  if (!inPart(s, 7)) { ring(out, t, ox + 24, 3, -4.0, 2.9, 14, 1.3); return; }
  if (t < at(7, "when you scrub")) { const wig = Math.floor(t * 8) % 4; pop(out, "bigtad" + wig, 320, 120, (p) => fxTadpole(p, wig * 1.5), ox - 6, 1.9, -4, 4.2, t, at(7, "soap molecules")); return; }
  const wrap = clamp01((t - at(7, "when you scrub")) / Math.max(0.5, CUE.soapBall + 1.5 - at(7, "when you scrub")));
  const away = clamp01((t - CUE.soapRinse) / 2.5), ease = away * away * (3 - 2 * away);
  if (t < at(7, "its tough on")) ring(out, t, ox + ease * 14, 2.0 + ease * 1.5, -6 - ease * 4 + 2.0, 8 - 5.2 * wrap, 18, 1.4);
  else { const pry = clamp01((t - (CUE.virusPry - 1.6)) / 1.6); ring(out, t, ox + 24, 3, -4.0, 6 - 3.1 * pry, 14, 1.3); }
};
const lobby: StageFn = (out, cam, t, t0, ox, s) => {
  if (after(t, 8, "what if the")) held(out, s, t, ox, "sweat", 200, 200, fxSweat2, 0.2, at(8, "cable snaps"), 1.95, 0.28);
};
const shaft: StageFn = () => undefined;
const fair: StageFn = (out, cam, t, t0, ox) => {
  const y = PLATFORM_Y(t);
  if (t > CUE.otisCut - 0.5 && t < CUE.otisCut + 0.6) pop(out, "scis", 300, 380, (p) => fxScissors(p, t < CUE.otisCut ? 1 : 0), ox + 0.35, y + 2.2, 0.1, 0.5, t, CUE.otisCut - 0.5);
};
const qrcity: StageFn = () => undefined;
const factory: StageFn = (out, cam, t, t0, ox, s) => {
  if (inPart(s, 9) && after(t, 9, "he got the")) pop(out, "go", 300, 300, fxGo, ox + 1.6, 2.6, -2.6, 1.5, t, at(9, "go"));
};
const cabin: StageFn = () => undefined;
const earcup: StageFn = () => undefined;
const STAGES: Record<SetName, StageFn> = { kitchen, show, mwin, fridgein, busstop, grid, waves, airport, wing, cafe, cardin, skin, lobby, shaft, fair, qrcity, factory, cabin, earcup };
export type { V3 };
