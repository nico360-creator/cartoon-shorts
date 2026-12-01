// Our cast as lit flat sprites in the 3D world (the bridge short's card system): the masked phantom barber, sleepers
// in bed (one card per bed), the convent girls, the twins, the couple, police, bloodhounds, the judge, shipyard workers,
// the chemist, plus effect cards (scissors, falling locks, the footprint, the wall shadow, the polygraph strip, the shop
// sign). Cards and effects live on the NOINK layer.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxBurst, fxPuff, fxContact, fxShadow, SKINS, Outfit, Expr, FrontOpts, SideOpts,
  fxHorse, fxSuitcase, fxWheel, fxSaw, fxSparkle, fxSmoke, fxCut, fxSweat, fxScrape,
} from "./toon";
import {
  FPS, SHOTS, V3, smooth, clamp01, hh, HALL, DEALER, ROAD_Z, LIFT, DIO, CLUB_X, DRAG_Z, HOTEL_MX,
  heroAt, hotelFall, logX12, crateX, caseX, carX, busX, clubSplit,
  SOMETHING, PAY, JACK, SLIDE, ROLL, HORSES, KIDS, SAW, SPLIT, SLIP, CRASH, FIREWOOD, SCRAPE, BREAK, CARRY, FRONT, NOSALE, CENTS, HOTEL_T,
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
const BOSS: Outfit = { jacket: "#2b2f45", pants: "#2b2f45", boots: "#1d1b22", hat: "tophat", moustache: "#8a8a8a", build: "stout", buttons: "#e8c45a", skin: SKINS[0] };
const MAYOR: Outfit = { jacket: "#8a5a3c", pants: "#4a4436", boots: "#3a2a20", hat: "hair", hair: "#b9b9b9", moustache: "#b9b9b9", buttons: "#d9a441", skin: SKINS[2] };
const DEALR: Outfit = { jacket: "#c9a46a", pants: "#4a4f5e", boots: "#3a2a20", hat: "cap", cap: "#6e5a46", moustache: "#3a2a1c", skin: SKINS[1] };
const OWNER: Outfit = { jacket: "#f1efe9", pants: "#3b3f52", boots: "#2a201a", hat: "hair", hair: "#3a2a1c", moustache: "#3a2a1c", build: "stout", skin: SKINS[0] };
const TRAV: Outfit = { jacket: "#3f6fb5", pants: "#3b3f52", boots: "#3a2a20", hat: "cap", cap: "#c0453c", skin: SKINS[1] };
const WORKER = (v: number, hard = false): Outfit => ({ jacket: ["#4a6a9a", "#5d6b4a", "#8a5a3c", "#3f5f6a"][v % 4], pants: ["#3b3f52", "#4a4436", "#2f3440"][v % 3], boots: "#3a2a20",
  hat: hard ? "hardhat" : v % 3 === 0 ? "cap" : "hair", cap: hard ? "#c9a44a" : "#5a4a3a", hair: ["#3a2a1c", "#6b4a2a", "#2a201a", "#8a8a8a"][v % 4], skin: SKINS[v % 4],
  moustache: v % 5 === 2 ? "#3a2a1c" : undefined });
const FOLK = (v: number): Outfit => ({ jacket: ["#7b5ac9", "#c25a7a", "#3f6fb5", "#d9a441", "#5d7a3a", "#b5653f"][v % 6], pants: ["#3b3f52", "#4a4436", "#2f3440"][v % 3],
  boots: "#3a2a20", skin: SKINS[(v + 1) % 4], hat: v % 3 === 1 ? "cap" : "hair", cap: ["#c0453c", "#2f5f6a", "#d9a441"][v % 3], hair: ["#2a201a", "#6b4a2a", "#c99a4a", "#8a5a34"][v % 4],
  long: v % 2 ? ["#6b4a2a", "#c99a4a", "#2a201a"][v % 3] : undefined, moustache: v % 4 === 2 ? "#3a2a1c" : undefined });
const KIDO = (v: number): Outfit => ({ jacket: ["#f08a2c", "#e2453c", "#5a8fc2"][v % 3], pants: "#3b5b9a", boots: "#5a3b2a", hat: v % 2 ? "cap" : "hair", cap: "#e2453c",
  hair: ["#8a5a34", "#d8b26a"][v % 2], long: v === 1 ? "#d8b26a" : undefined, build: "kid", skin: SKINS[v % 4] });
const MOM: Outfit = { jacket: "#c25a7a", pants: "#4a4f5e", boots: "#3a2a20", hat: "hair", hair: "#6b4a2a", long: "#6b4a2a", skin: SKINS[0] };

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
/** a horse card (side view, walking along +x), feet on the road */
const horse = (out: Stage, cam: CamInfo, x: number, z: number, t: number, i: number, walking = true) => {
  const ph = walking ? q2((t * 1.3 + i * 0.27) % 1) : 0, coat = i % 2 ? "#7a4a2a" : "#9a6236";
  out.fx.push({ key: "horse" + coat + ph, cw: 800, ch: 600, draw: (p) => fxHorse(p, ph, coat), x, y: 0.9 + 0.02, z, w: 2.4, h: 1.8,
    yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z), mirror: cam.right.x < 0 });
  blob(out, x - 0.3, 0.02, z, 2.2); blob(out, x + 0.5, 0.02, z, 2.2);
};
/** a team of two horses ahead of a building at x (its front at x + 4), with the teamster walking beside */
const team = (out: Stage, cam: CamInfo, x: number, t: number, walking = true) => {
  horse(out, cam, x + 9.6, ROAD_Z - 0.6, t, 0, walking);
  horse(out, cam, x + 9.4, ROAD_Z + 0.6, t, 1, walking);
  put(out, cam, 20, WORKER(2), "teamster", x + 8.2, 0.02, ROAD_Z + 2.0, { mode: walking ? "stroll" : "stand", phase: q2((t * 1.7) % 1), expr: "whistle" }, t);
};
/** someone leaning out of a window: the card is clipped at the sill (canvas y cut), so only head and shoulders show */
const atWindow = (out: Stage, cam: CamInfo, i: number, o: Outfit, x: number, sill: number, z: number, fo: FrontOpts, t: number, kid: boolean) => {
  const s = kid ? 0.8 : 0.7, cut = kid ? 690 : 560, h = 1000 * SU * s, w = 600 * SU * s, fo2: FrontOpts = { mode: "stand", blink: lidAt(t, i), light: -2.1, seed: seedOf(i), ...fo };
  out.fx.push({ key: "win|" + i + "|" + fkey(fo2), cw: 600, ch: 1000, draw: (p) => { const g = p.g; g.save(); g.beginPath(); g.rect(0, 0, 600, cut); g.clip(); bodyFront(p, o, fo2); g.restore(); },
    x, y: sill + (cut / 1000 - 0.5) * h, z, w, h, yaw: 0 });
  void cam;
};
const puff = (out: Stage, x: number, y: number, z: number, t: number, t0: number, size: number, dur = 0.8) => {
  const u = (t - t0) / dur;
  if (u < 0 || u >= 1) return;
  const k = q2(u);
  out.fx.push({ key: "puff" + k, cw: 300, ch: 300, draw: (p) => fxPuff(p, k), x, y, z, w: size, h: size, soft: true });
};
const smokeFx = (out: Stage, x: number, y: number, z: number, t: number, n = 4, rate = 1.6) => {
  for (let i = 0; i < n; i++) {
    const u = (t * rate + i / n) % 1, k = q2(u);
    out.fx.push({ key: "smoke" + k, cw: 300, ch: 300, draw: (p) => fxSmoke(p, k), x: x - 2.2 * u, y: y + 3.2 * u, z, w: 1.2 + 2.0 * u, h: 1.2 + 2.0 * u, soft: true });
  }
};
const spark = (out: Stage, k: number, x: number, y: number, z: number, w: number, yaw?: number) =>
  out.fx.push({ key: "spk" + k, cw: 200, ch: 200, draw: (p) => fxSparkle(p, k), x, y, z, w, h: w, yaw });

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const Z = ROAD_Z;
  switch (id) {
    case 1: {
      const x = heroAt(1, t)!.x;
      team(out, cam, x, t);
      put(out, cam, 21, FOLK(0), "f0", x - 1.5, 0.02, Z + 5.0, { mode: "stroll", phase: q2((t * 1.2) % 1), expr: "smile" }, t);
      put(out, cam, 22, KIDO(0), "k0", x + 0.6, 0.02, Z + 5.4, { mode: "stroll", phase: q2((t * 1.6 + 0.3) % 1), expr: "laugh" }, t);
      atWindow(out, cam, 23, KIDO(1), x - 2.667, LIFT + 0.9, Z + 3.56, { expr: "grin", wave: q2(0.5 + 0.5 * Math.sin(t * 8)) }, t, true);
      break;
    }
    case 2: {
      for (let i = 0; i < 12; i++) {
        const side = i % 2 ? 1 : -1, z = side * (6.2 + hh(i, 3) * 2), dir = hh(i, 4) < 0.5 ? 1 : -1;
        const x = -26 + hh(i, 1) * 64 + dir * 1.1 * (t - 4.6);
        put(out, cam, 30 + i, FOLK(i), "f" + (i % 6), x, 0.18, z, { mode: "stroll", phase: q2((t * 1.6 + hh(i, 5)) % 1), expr: (["smile", "neutral", "smile_closed", "grin"] as Expr[])[i % 4] }, t);
      }
      for (let i = 0; i < 3; i++) put(out, cam, 45 + i, WORKER(i, true), "w" + i + "h", -8 + i * 9, 0.02, -1.5 + i * 1.3, { mode: "stroll", phase: q2((t * 1.7 + i * 0.3) % 1), expr: "neutral" }, t);
      break;
    }
    case 3: {
      if (f < 297) {
        const saw = t >= SOMETHING - 0.1;
        put(out, cam, 2, BOSS, "boss", 0.1, 0.18, -6.4, { mode: "stand", expr: saw ? "shock" : "neutral", prop: "ore", look: saw ? 0 : 1 }, t);
        if (t >= SOMETHING) spark(out, q2((t - SOMETHING) % 1), 0.55, 1.65, -6.2, 0.22);
        break;
      }
      for (let i = 0; i < 9; i++) spark(out, q2((t * 0.9 + hh(i, 2)) % 1), DIO[0] - 6 + hh(i, 1) * 12, -1.6 - hh(i, 3) * 1.8, 3.56, 0.5, 0);
      break;
    }
    case 4: {
      const paid = t >= PAY - 0.05;
      put(out, cam, 2, BOSS, "boss", HALL[0] + 0.75, 0.18, -8.6, { mode: "stand", expr: "smile", prop: paid ? null : "sack", facing: -1 }, t);
      put(out, cam, 3, MAYOR, "mayor", HALL[0] - 0.85, 0.18, -8.5, { mode: "stand", expr: paid ? "laugh" : "neutral", prop: paid ? "sack" : null, facing: 1 }, t);
      break;
    }
    case 5: {
      const hp = heroAt(5, t)!;
      team(out, cam, hp.x, t, t >= ROLL);
      const crank = t < JACK + 0.5 ? q2(0.5 + 0.5 * Math.sin(t * 12)) : 0.2;
      put(out, cam, 24, WORKER(0, true), "w0h", 16.0, 0.02, Z + 4.4, { mode: "stand", expr: t < JACK + 0.5 ? "pained" : "grin", prop: ["push", crank] }, t);
      const k = smooth((t - SLIDE) / 0.5);
      if (t < ROLL) put(out, cam, 25, WORKER(1, true), "w1h", 21.5, 0.02, Z + 3.4 + 6.5 * (1 - k) + 0.6, { mode: t > SLIDE - 0.2 && k < 1 ? "stroll" : "stand", phase: q2((t * 2) % 1), expr: "neutral", prop: ["push", 0.2] }, t);
      else put(out, cam, 25, WORKER(1, true), "w1h", 21.5 + 0.6 * (t - ROLL), 0.02, Z + 4.6, { mode: "stroll", phase: q2((t * 1.6) % 1), expr: "grin" }, t);
      put(out, cam, 26, WORKER(3), "w3", 25.5, 0.02, Z + 5.2, { mode: "stand", expr: "stern", wave: t > ROLL - 0.4 ? q2(0.5 + 0.5 * Math.sin(t * 7)) : undefined }, t);
      break;
    }
    case 6: {
      if (f < 597) { team(out, cam, 60 + 0.6 * (t - HORSES), t); break; }
      if (f < 632) { const x = 100 + 0.6 * (t - HORSES) + 10.5; put(out, cam, 27, WORKER(2), "w2", x - 0.9, 0.85, Z, { mode: "sit", expr: "grin" }, t, 1, false); break; }
      const x = 140 + 0.6 * (t - HORSES) + 11.5;
      put(out, cam, 28, WORKER(0, true), "w0h", x - 2.3, 1.2, Z + 0.4, { mode: "stand", expr: "laugh" }, t, 1, false);
      smokeFx(out, x + 2.4, 6.3, Z, t);
      break;
    }
    case 7: {
      const x = heroAt(7, t)!.x;
      atWindow(out, cam, 23, KIDO(1), x - 2.667, LIFT + 0.9, Z + 3.56, { expr: t >= KIDS ? "laugh" : "smile_closed", wave: t >= KIDS ? q2(0.5 + 0.5 * Math.sin(t * 8)) : undefined }, t, true);
      atWindow(out, cam, 29, KIDO(0), x - 2.25, LIFT + 0.9, Z + 3.58, { expr: "grin", facing: 1 }, t, true);
      atWindow(out, cam, 4, MOM, x + 2.667, LIFT + 0.9, Z + 3.56, { expr: "smile_closed", prop: "icecream" }, t, false);
      for (let i = 0; i < 2; i++) put(out, cam, 50 + i, FOLK(i + 2), "f" + ((i + 2) % 6), 38.5 + i * 2.2, 0.02, Z + 5.6 + (i % 2) * 0.5,
        { mode: "stand", expr: i % 2 ? "grin" : "shock", wave: i % 2 ? q2(0.5 + 0.5 * Math.sin(t * 7 + i)) : undefined }, t);
      break;
    }
    case 8: {
      const d = clubSplit(t), sawing = t < SPLIT - 0.1, sx = 0.35 * Math.sin(t * 9);
      const cutK = clamp01((t - 26.7) / (SAW + 0.6 - 26.7));
      if (cutK > 0 && d < 0.05) { const top = LIFT + 5.6, len = cutK * top; out.fx.push({ key: "cut", cw: 40, ch: 512, draw: fxCut, x: CLUB_X, y: top + 0.1 - len / 2, z: Z + 4.53, w: 0.14, h: len + 0.2, yaw: 0 }); }
      if (sawing) out.fx.push({ key: "saw", cw: 1000, ch: 200, draw: fxSaw, x: CLUB_X + sx, y: 1.05, z: Z + 4.75, w: 2.6, h: 0.52, yaw: 0 });
      put(out, cam, 24, WORKER(0, true), "w0h", CLUB_X - 1.7 - (sawing ? 0 : d), 0.02, Z + 5.0, { mode: "stand", expr: sawing ? "pained" : "laugh", prop: sawing ? ["push", q2(0.5 + 0.5 * Math.sin(t * 9))] : null, wave: sawing ? undefined : q2(0.5 + 0.5 * Math.sin(t * 8)) }, t);
      put(out, cam, 25, WORKER(1, true), "w1h", CLUB_X + 1.7 + (sawing ? 0 : d), 0.02, Z + 5.0, { mode: "stand", expr: sawing ? "pained" : "grin", prop: sawing ? ["push", q2(0.5 - 0.5 * Math.sin(t * 9))] : null }, t);
      for (let i = 0; i < 3; i++) put(out, cam, 54 + i, FOLK(i), "f" + i, CLUB_X - 6 + i * 6, 0.02, Z + 8.5, { mode: "stand", expr: t >= SPLIT ? "shock" : "neutral" }, t);
      break;
    }
    case 9: {
      if (f < 966) {
        for (let i = 0; i < 8; i++) put(out, cam, 60 + i, WORKER(i, i % 2 === 0), "w" + (i % 4) + (i % 2 ? "" : "h"), -64 + i * 15.5 + 0.6 * (t - 29.9), 0.02, Z + 4.4, { mode: "stroll", phase: q2((t * 1.6 + i * 0.2) % 1), expr: "neutral" }, t);
        break;
      }
      const h = hotelFall(t);
      if (!h.down) team(out, cam, h.x + 2.5, t, t < SLIP);
      put(out, cam, 5, OWNER, "owner", HOTEL_MX + 3.4, 0.02, Z + 8.0, { mode: "stand", expr: t >= FIREWOOD - 0.1 ? "pained" : t >= SLIP ? "shock" : "smile", facing: 0 }, t);
      put(out, cam, 24, WORKER(0, true), "w0h", HOTEL_MX + 7.6, 0.02, Z + 7.4, { mode: "stand", expr: t >= SLIP ? "nervous" : "neutral", look: -1 }, t);
      puff(out, HOTEL_MX + 14, 1.8, Z + 3, t, CRASH, 9, 1.1);
      puff(out, HOTEL_MX + 9, 1.2, Z + 5, t, CRASH + 0.1, 6, 1.0);
      break;
    }
    case 10: {
      const x = crateX(t), rolling = f >= 1197;
      put(out, cam, 24, WORKER(1, true), "w1h", x + (rolling ? 2.1 : 2.15), 0.02, DRAG_Z + 0.15, {
        mode: "stroll", phase: q2((t * (rolling ? 2.2 : 0.8)) % 1), expr: rolling ? "laugh" : "pained", prop: ["push", 0.3], tilt: rolling ? 0 : -6,
      }, t);
      if (!rolling) {
        out.fx.push({ key: "scrape", cw: 300, ch: 120, draw: fxScrape, x: x - 1.2, y: 0.03, z: DRAG_Z, w: 1.4, h: 0.5, flat: true, rot: 0 });
        puff(out, x - 0.7, 0.25, DRAG_Z + 0.4, t, 36.0 + Math.floor((t - 36.0) / 0.8) * 0.8, 0.9, 0.8);
        if (t > SCRAPE - 0.4) out.fx.push({ key: "sweat", cw: 200, ch: 200, draw: fxSweat, x: x + 2.4, y: 2.0, z: DRAG_Z + 0.3, w: 0.35, h: 0.35 });
      }
      break;
    }
    case 11: {
      const x = caseX(t), broken = t >= BREAK;
      putSide(out, cam, 6, TRAV, "trav", x, 0.02, 5.0, 1, { mode: "march", phase: q2((t * (broken ? 1.0 : 1.9)) % 1), stride: broken ? 0.5 : 0.9, expr: broken ? "pained" : "whistle" }, t);
      out.fx.push({ key: "case" + broken, cw: 400, ch: 400, draw: (p) => fxSuitcase(p, broken), x: x - 0.27, y: 0.4 + 0.02, z: 4.97, w: 0.8, h: 0.8,
        yaw: Math.atan2(cam.pos.x - x, cam.pos.z - 5), mirror: cam.right.x < 0 });
      if (broken) {
        const u = t - BREAK;
        if (u < 1.2) out.fx.push({ key: "wheel", cw: 120, ch: 120, draw: fxWheel, x: x - 0.55 - 1.6 * u, y: 0.1 + Math.max(0, 1.2 * u - 2.8 * u * u), z: 5.2, w: 0.1, h: 0.1, rot: u * 12 });
        const k = q2((t * 3) % 1);
        out.fx.push({ key: "spark" + k, cw: 500, ch: 500, draw: (p) => fxBurst(p, k, "#ffb347", 8, 30, 200), x: x - 0.6, y: 0.08, z: 5.05, w: 0.35, h: 0.35 });
      }
      break;
    }
    case 12: {
      const hp = heroAt(12, t)!, L = logX12(t);
      const wx = L.carried ? L.x : t < CARRY ? Math.min(hp.x - 5.0, L.x - 0.6) : L.x - 0.4;
      put(out, cam, 24, WORKER(0, true), "w0h", wx, 0.02, Z + 4.8, { mode: L.carried ? "stroll" : "stand", phase: q2((t * 3.2) % 1), expr: L.carried ? "nervous" : t >= FRONT ? "relief" : "neutral" }, t);
      if (L.carried) out.fx.push({ key: "sweat", cw: 200, ch: 200, draw: fxSweat, x: wx + 0.3, y: 2.25, z: Z + 5.0, w: 0.32, h: 0.32 });
      put(out, cam, 25, WORKER(2), "w2", hp.x + 2.4, 0.02, Z + 5.6, { mode: "stroll", phase: q2((t * 1.4) % 1), expr: "whistle" }, t);
      break;
    }
    case 13: break;
    case 14: {
      if (f < 1697) {
        const sad = t >= NOSALE - 0.1;
        put(out, cam, 7, DEALR, "dealer", DEALER[0] + 1.0, 0.18, DEALER[2] - 1.5, { mode: "stand", expr: sad ? "nervous" : "grin", wave: sad ? undefined : q2(0.5 + 0.5 * Math.sin(t * 6)), headTilt: sad ? 8 : 0 }, t);
        for (let i = 0; i < 2; i++) put(out, cam, 56 + i, FOLK(i + 3), "f" + ((i + 3) % 6), DEALER[0] + 5 - 1.4 * (t - 53) * (i ? 1 : 0.8) - i * 3, 0.02, DEALER[2] + 2.6 + i * 0.6, { mode: "stroll", phase: q2((t * 1.6 + i * 0.4) % 1), expr: "neutral", look: 1 }, t);
        break;
      }
      const x = carX(t);
      put(out, cam, 7, DEALR, "dealer", x + 0.15, 0.62, Z, { mode: "sit", expr: t >= CENTS ? "laugh" : "grin" }, t, 1, false);
      for (let i = 0; i < 4; i++) put(out, cam, 60 + i, WORKER(i, true), "w" + i + "h", x - 1.55 + i * 0.32, 0.72 + (i % 2) * 0.05, Z + 0.42 - i * 0.28, { mode: "sit", expr: (["grin", "laugh", "smile", "grin"] as Expr[])[i] }, t, 0.95, false);
      if (t >= CENTS) spark(out, q2(((t - CENTS) * 1.2) % 1), x - 0.4, 1.25, Z + 0.95, 0.3);
      break;
    }
    case 15: {
      const hp = heroAt(15, t)!;
      team(out, cam, hp.x, t);
      atWindow(out, cam, 23, KIDO(1), hp.x - 2.667, LIFT + 0.9, Z + 3.56, { expr: "laugh", wave: q2(0.5 + 0.5 * Math.sin(t * 8)) }, t, true);
      break;
    }
  }
  return out;
};
void fxShadow; void bodySide; void busX; void carX; void HOTEL_T; void DEALER;
export type { V3 };
