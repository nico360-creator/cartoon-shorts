// Our cast as lit flat sprites in the 3D world (the bridge short's card system): the masked phantom barber, sleepers
// in bed (one card per bed), the convent girls, the twins, the couple, police, bloodhounds, the judge, shipyard workers,
// the chemist, plus effect cards (scissors, falling locks, the footprint, the wall shadow, the polygraph strip, the shop
// sign). Cards and effects live on the NOINK layer.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxBurst, fxPuff, fxContact, fxShadow, SKINS, fxBed, fxLock, fxScissors, fxFootprint, fxDog, fxGraph, fxShopSign,
  silhouette, Outfit, Expr, FrontOpts, SideOpts, Sleeper,
} from "./toon";
import {
  FPS, SHOTS, V3, smooth, clamp01, hh, ROOM, BED_X, BED_Z, WIN_P, PRINT, WIN_H, POLICE, CHEM, DOOR_C, COURT, CELL, PGRAPH, GATE, SHOP,
  SNIP1, SNIP2, WAKE, SLICE0, SLICE1, NOWHERE, BONK, GAVEL1, GAVEL2, ARREST, BUNDLE,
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
const PH: Outfit = { jacket: "#ecebe4", pants: "#2b2f45", boots: "#1d1b22", hat: "cap", cap: "#23263a", build: "stout", mask: "#14151f", skin: SKINS[1] };
const SLEEPER: Outfit = { jacket: "#c9a46a", pants: "#4a4f5e", boots: "#3a2a20", hat: "hair", hair: "#6b4a2a", moustache: "#4a3020", skin: SKINS[0] };
const GOWN = { jacket: "#f0ecf6", pants: "#d9d4e6", boots: "#f4f1ea", build: "kid" as const, hat: "hair" };
const GIRL1: Outfit = { ...GOWN, hair: "#8a5a34", long: "#8a5a34", skin: SKINS[0] };
const GIRL2: Outfit = { ...GOWN, hair: "#d8b26a", long: "#d8b26a", skin: SKINS[2] };
const TWIN_G: Outfit = { ...GOWN, jacket: "#f2c6c6", hair: "#c99a4a", long: "#c99a4a", skin: SKINS[1] };
const TWIN_B: Outfit = { ...GOWN, jacket: "#b9cde6", hair: "#c99a4a", skin: SKINS[1] };
const HUSB: Outfit = { jacket: "#c9d3e0", pants: "#4a4f5e", boots: "#3a2a20", hat: "hair", hair: "#3a2a1c", moustache: "#3a2a1c", skin: SKINS[2] };
const WIFE: Outfit = { jacket: "#e8c9d6", pants: "#4a4f5e", boots: "#3a2a20", hat: "hair", hair: "#6b4a2a", long: "#6b4a2a", skin: SKINS[0] };
const COP: Outfit = { jacket: "#2d3a5e", pants: "#2a2f45", boots: "#1d1b22", hat: "cap", cap: "#1f2742", buttons: "#e8c45a", skin: SKINS[1] };
const COP2: Outfit = { ...COP, skin: SKINS[3], moustache: "#2a201a" };
const CHIEF: Outfit = { ...COP, build: "stout", moustache: "#8a8a8a", skin: SKINS[0] };
const JUDGE: Outfit = { jacket: "#1d1b22", pants: "#1d1b22", boots: "#1d1b22", hat: "hair", hair: "#8e8e94", moustache: "#c9c9cf", build: "stout", buttons: "#1d1b22", skin: SKINS[0] };
const WORKER = (v: number, hard = false): Outfit => ({ jacket: ["#4a6a9a", "#5d6b4a", "#8a5a3c", "#3f5f6a"][v % 4], pants: ["#3b3f52", "#4a4436", "#2f3440"][v % 3], boots: "#3a2a20",
  hat: hard ? "hardhat" : v % 3 === 0 ? "cap" : "hair", cap: hard ? "#c9a44a" : "#5a4a3a", hair: ["#3a2a1c", "#6b4a2a", "#2a201a", "#8a8a8a"][v % 4], skin: SKINS[v % 4],
  moustache: v % 5 === 2 ? "#3a2a1c" : undefined });
const CHEMIST: Outfit = { jacket: "#f1efe9", pants: "#4a4f5e", boots: "#2a201a", hat: "hair", hair: "#b9b9b9", glasses: true, buttons: "#9aa0a8", skin: SKINS[2] };
const VOLS: Outfit[] = Array.from({ length: 6 }, (_, v) => ({ jacket: ["#8a5a3c", "#3f6fb5", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"][v], pants: ["#3b4a6b", "#4a4436", "#3b3f52"][v % 3],
  boots: "#3a2a20", skin: SKINS[(v + 2) % 4], hat: v % 2 ? "cap" : "hair", cap: ["#c0453c", "#2f5f6a", "#d9a441"][v % 3], hair: ["#2a201a", "#6b4a2a", "#c99a4a"][v % 3],
  moustache: v === 2 || v === 5 ? "#3a2a1c" : undefined }));
const q2 = (v: number) => Math.round(v * 30) / 30;
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** one person card + their ground shadow */
const put = (out: Stage, cam: CamInfo, i: number, o: Outfit, okey: string, x: number, y: number, z: number, fo: FrontOpts, t: number, sc = 1, shadow = true) => {
  if (Math.hypot(x - cam.pos.x, z - cam.pos.z) < 0.6) return;
  out.places.push(person(cam, { i, o, okey }, x, y, z, { side: false, mirror: false }, { blink: lidAt(t, i), ...fo }, {}, sc));
  if (shadow) blob(out, x, y, z, sc);
};
/** a bed card: pillow, heads, blanket (world.ts beds: headboard at bx - 1.0, mattress top 0.5) */
const BED_W = 2.1, BED_H = BED_W * 0.56;
const bed = (out: Stage, cam: CamInfo, t: number, bx: number, who: Sleeper[], blanket: string, sit = false, flip = false) => {
  const key = `bed|${blanket}|${sit}|` + who.map((w) => `${w.expr}${q2(w.blink ?? 0)}${w.o.snipped ? "s" : ""}${w.o.bandage ? "b" : ""}${w.o.long ?? ""}${w.o.hair}`).join(",");
  const light = light2D(cam, false);
  out.fx.push({ key: key + light, cw: 1000, ch: 560, draw: (p) => fxBed(p, who, blanket, sit, light), x: bx, y: 0.475 + BED_H / 2, z: BED_Z + 0.02, w: BED_W, h: BED_H,
    yaw: 0, mirror: flip });
  void t;
};
const headX = (bx: number, i = 0) => bx - BED_W / 2 + BED_W * (0.19 + 0.15 * i);
/** snip: scissors open/close around tSnip (one quick cut), idle scissoring otherwise */
const snipK = (t: number, tSnip: number) => (Math.abs(t - tSnip) < 0.12 ? q2(Math.abs(t - tSnip) / 0.12) : q2(0.55 + 0.35 * Math.sin(t * 9)));
/** a lock falling from a head */
const lock = (out: Stage, t: number, t0: number, x: number, y: number, z: number, col: string) => {
  const u = (t - t0) / 0.6;
  if (u < 0 || u > 1.6) return;
  const k = Math.min(1, u);
  out.fx.push({ key: `lock${col}`, cw: 160, ch: 240, draw: (p) => fxLock(p, col), x: x + 0.1 * k, y: y - 0.32 * k * k, z: z + 0.1, w: 0.11, h: 0.17, rot: 0.6 * k + 0.4 * Math.sin(u * 6) });
};
const scissorsFx = (out: Stage, x: number, y: number, z: number, open: number, w = 0.3, rot = 0, yaw?: number, ghost = false) => {
  const k = q2(open);
  out.fx.push({ key: `scis${k}${ghost ? "g" : ""}`, cw: 300, ch: 300, draw: (p) => { if (ghost) p.g.globalAlpha = 0.55; fxScissors(p, k); }, x, y, z, w, h: w, rot, yaw, soft: ghost });
};
const phantomWalk = (t: number, ph = 1.6) => q2((t * ph) % 1);

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const R0 = ROOM.hook, RC = ROOM.convent, RT = ROOM.twins, RH = ROOM.couple, RW = ROOM.worker;
  switch (id) {
    case 1: {
      if (f < 110) { // creeping across the moonlit yard
        const k = f / 110;
        put(out, cam, 1, PH, "ph", lerp(7.3, 10.0, k), 0, -7.3, { mode: "stroll", phase: phantomWalk(t), expr: "grin", prop: ["scissors", q2(0.4 + 0.3 * Math.sin(t * 6))] }, t, 0.92);
        break;
      }
      const bx = BED_X(R0);
      bed(out, cam, t, bx, [{ o: SLEEPER, expr: "sleep", seed: 4 }], "#5a7a9a");
      const k = smooth((f - 112) / 52);
      const x = lerp(R0 + 1.6, R0 - 1.95, k), z = lerp(-1.0, -1.25, k), passing = f >= 126 && f < 156;
      put(out, cam, 1, PH, "ph", x, 0, z, {
        mode: k < 0.99 ? "stroll" : "stand", phase: phantomWalk(t), expr: passing ? "whistle" : "grin", look: passing ? -1 : 0,
        prop: f >= 160 ? ["scissors", snipK(t, SNIP1)] : null,
      }, t, 0.92);
      lock(out, t, SNIP1, headX(bx), 0.92, BED_Z, SLEEPER.hair!);
      break;
    }
    case 2: {
      if (f < 296) { // shift workers streaming through the shipyard gate
        for (let i = 0; i < 22; i++) {
          const x = 180 + hh(i, 1) * 40, z = -14 + hh(i, 2) * 10 + ((t * 1.1 + hh(i, 3) * 8) % 8) - 4;
          put(out, cam, 60 + i, WORKER(i, true), `wk${i % 4}h`, x, 0.035, z, { mode: "stroll", phase: q2((t * 1.8 + hh(i, 4)) % 1), expr: "neutral" }, t, 1, false);
        }
        break;
      }
      for (let i = 0; i < 40; i++) { // the street packed with workers walking to the yard
        const x = -24 + hh(i, 5) * 48 - 1.25 * (t - 9.8) - (hh(i, 6) * 6), z = -3 + hh(i, 7) * 6;
        if (x < -27.5) continue;
        put(out, cam, 80 + i, WORKER(i, i % 2 === 0), `wk${i % 4}${i % 2 ? "" : "h"}`, x, 0.02, z,
          { mode: "stroll", phase: q2((t * 1.9 + hh(i, 8)) % 1), expr: (["neutral", "smile", "smile_closed", "grin"] as Expr[])[i % 4] }, t);
      }
      break;
    }
    case 3: {
      const sit = f >= 398 || f >= 440, snipped = f >= 440;
      const g1: Outfit = { ...GIRL1, snipped }, g2: Outfit = { ...GIRL2, snipped };
      const awake: Expr = f >= 440 ? "shock" : t >= WAKE ? "stare" : "sleep";
      bed(out, cam, t, RC - 1.2, [{ o: g1, expr: awake, seed: 2, blink: awake === "sleep" ? 0 : lidAt(t, 11) }], "#8a9ab8", sit, true);
      bed(out, cam, t, RC + 1.0, [{ o: g2, expr: awake === "stare" ? "nervous" : awake, seed: 6, blink: awake === "sleep" ? 0 : lidAt(t, 12) }], "#8a9ab8", sit);
      if (snipped) for (const [hx, c] of [[RC - 1.2 + 0.63 + 0.05, GIRL1.long!], [RC + 1.0 - 0.63 - 0.05, GIRL2.long!]] as const)
        out.fx.push({ key: "lockrest" + c, cw: 160, ch: 240, draw: (p) => fxLock(p, c), x: hx, y: 0.9, z: BED_Z + 0.14, w: 0.11, h: 0.17, rot: 1.3, yaw: 0 });
      if (f >= 392 && f < 445) { // on the sill, waving, then gone through the window
        const out_ = smooth((f - 418) / 20);
        put(out, cam, 1, PH, "ph", RC + 2.3, 0.62 - 0.4 * out_, -2.45 - 0.7 * out_, { mode: "sit", expr: "grin", wave: q2(0.5 + 0.5 * Math.sin(t * 8)) }, t, 0.92, false);
      }
      break;
    }
    case 4: {
      if (f < 575) { // the screen is sliced
        const q = smooth((t - SLICE0) / (SLICE1 - SLICE0)), len = 1.15 * q;
        if (len > 0.01) out.fx.push({ key: "slit", cw: 16, ch: 256, draw: (p) => { const g = p.g; g.fillStyle = "#05060c"; g.beginPath(); g.moveTo(8, 0); for (let y = 0; y <= 256; y += 16) g.lineTo(8 + (y % 32 ? 5 : -5), y); for (let y = 256; y >= 0; y -= 16) g.lineTo(8 + (y % 32 ? 1 : 3), y); g.fill(); g.strokeStyle = "#d9dde6"; g.lineWidth = 2; g.stroke(); }, x: WIN_P[0] + 0.12, y: 2.1 - len / 2, z: WIN_P[2] + 0.075, w: 0.06, h: len, yaw: 0 });
        scissorsFx(out, WIN_P[0] + 0.12, 2.1 - len - 0.02, WIN_P[2] + 0.12, 0.5 + 0.5 * Math.sin(t * 14), 0.3, Math.PI, 0);
        break;
      }
      const bx = BED_X(RT), snipped = t >= SNIP2;
      bed(out, cam, t, bx, [{ o: { ...TWIN_G, snipped }, expr: "sleep", seed: 5 }, { o: TWIN_B, expr: "sleep", seed: 8 }], "#c98a5a");
      const leave = smooth((f - 612) / 60);
      put(out, cam, 1, PH, "ph", lerp(RT - 2.4, RT + 1.7, leave), 0, lerp(-1.25, -1.05, leave), {
        mode: leave > 0.01 && leave < 0.99 ? "stroll" : "stand", phase: phantomWalk(t), expr: "grin", prop: leave > 0.01 ? null : ["scissors", snipK(t, SNIP2)],
      }, t, 0.92);
      lock(out, t, SNIP2, headX(bx), 0.92, BED_Z, TWIN_G.long!);
      if (t >= SNIP2 + 0.6) out.fx.push({ key: "lockrest" + TWIN_G.long, cw: 160, ch: 240, draw: (p) => fxLock(p, TWIN_G.long!), x: headX(bx) + 0.1, y: 0.62, z: BED_Z + 0.14, w: 0.11, h: 0.17, rot: 1.2, yaw: 0 });
      break;
    }
    case 5: {
      out.fx.push({ key: "print", cw: 200, ch: 400, draw: fxFootprint, x: PRINT[0], y: 0.045, z: PRINT[2], w: 0.2, h: 0.4, flat: true, rot: 0.25 });
      break;
    }
    case 6: {
      out.fx.push({ key: "print", cw: 200, ch: 400, draw: fxFootprint, x: PRINT[0], y: 0.045, z: PRINT[2], w: 0.2, h: 0.4, flat: true, rot: 0.25 });
      const arrive = smooth((f - 752) / 50);
      put(out, cam, 30, COP, "cop", lerp(15.2, 12.4, arrive), 0, lerp(-6.6, -7.6, arrive), {
        mode: arrive < 0.99 ? "stroll" : "stand", phase: q2((t * 1.8) % 1), expr: t >= NOWHERE ? "nervous" : "stern",
      }, t);
      for (let i = 0; i < 2; i++) {
        let x: number, z: number, mode: 0 | 1 = 0, dir = -1;
        if (f < 800) { x = lerp(14.4 + i * 0.6, 11.7 + i * 0.5, arrive); z = lerp(-7.2, -8.3 + i * 0.5, arrive); }
        else if (t < NOWHERE) {
          const a = (t - 26.7) * 2.2 + i * Math.PI, r = 0.75;
          x = PRINT[0] + Math.cos(a) * r; z = PRINT[2] + Math.sin(a) * r * 0.8;
          const vx = -Math.sin(a), vz = Math.cos(a) * 0.8; dir = vx * cam.right.x + vz * cam.right.z;
        } else { mode = 1; x = PRINT[0] + (i ? 0.7 : -0.6); z = PRINT[2] + (i ? 0.25 : 0.45); dir = i ? -1 : 1; }
        const ph = q2((t * 2.2 + i * 0.3) % 1), w = 0.95, h = 0.63;
        out.fx.push({ key: `dog${mode}${mode ? "" : ph}`, cw: 600, ch: 400, draw: (p) => fxDog(p, mode, ph), x, y: h / 2 - 0.02, z, w, h,
          yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z), mirror: dir < 0 });
        blob(out, x, 0, z, 1.1);
      }
      break;
    }
    case 7: {
      if (f < 955) { put(out, cam, 31, CHIEF, "chief", POLICE[0], 0.45, -10.75, { mode: "stand", expr: f >= 905 ? "grin" : "stern", prop: "poster" }, t); break; }
      for (let i = 0; i < 6; i++) {
        const x = POLICE[0] - 4.5 + i * 1.8, got = f >= 962 + i * 9;
        put(out, cam, 40 + i, VOLS[i], `vol${i}`, x, 0.02, -7.9 + (i % 2) * 0.25, { mode: "stand", expr: got ? "grin" : "neutral", prop: got ? "paper" : null, facing: 0 }, t);
      }
      put(out, cam, 31, CHIEF, "chief", POLICE[0] + 6.2, 0.02, -8.6, { mode: "stand", expr: "smile", prop: "paper" }, t);
      break;
    }
    case 8: {
      if (f < 1085) {
        const k = smooth((f - 1033) / 52), tossed = f >= 1070;
        put(out, cam, 1, PH, "ph", lerp(-8.6, -12.2, k), 0, -7.35, {
          mode: "stroll", phase: phantomWalk(t), expr: "grin", prop: !tossed ? ["scissors", q2(0.5 + 0.3 * Math.sin(t * 6))] : f >= 1078 ? ["bar", 0.25] : null,
        }, t, 0.92);
        if (tossed && f < 1085) { const u = (f - 1070) / 15, x0 = lerp(-8.6, -12.2, smooth((1070 - 1033) / 52)) + 0.35; scissorsFx(out, x0 + 1.6 * u, 1.9 + 1.4 * u - 2.2 * u * u, -7.3, 0.4, 0.28, u * 9); }
        break;
      }
      if (f < 1130) {
        bed(out, cam, t, BED_X(RH), [{ o: HUSB, expr: "sleep", seed: 9 }, { o: WIFE, expr: "sleep", seed: 3 }], "#7a8f6a");
        const k = q2(f < 1108 ? lerp(0.55, 0.0, smooth((f - 1085) / 22)) : 0);
        out.fx.push({ key: `shadow${k}`, cw: 300, ch: 500, draw: (p) => { p.g.scale(0.5, 0.5); silhouette(p, (pp) => bodyFront(pp, PH, { mode: "stand", expr: "grin", prop: ["bar", k], seed: seedOf(1) })); },
          x: RH - 0.45, y: 1.32, z: -2.47, w: 1.6, h: 2.66, yaw: 0, soft: true });
        break;
      }
      const u = (t - BONK) / 0.4;
      if (u >= 0 && u < 1) { const k = q2(u); out.fx.push({ key: `burst${k}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, k, "#fff1a8", 12), x: WIN_H[0], y: 1.6, z: WIN_H[2] + 0.3, w: 1.9, h: 1.9 }); }
      break;
    }
    case 9: {
      bed(out, cam, t, BED_X(RH), [{ o: { ...HUSB, bandage: true }, expr: "dazed", seed: 9 }, { o: { ...WIFE, bandage: true }, expr: "pained", seed: 3, blink: lidAt(t, 15) }], "#7a8f6a", true);
      break;
    }
    case 10: case 15: {
      if (id === 15 && f >= 1840) {
        put(out, cam, 50, CHEMIST, "chem", CELL - 0.15, 0.32, -1.15, { mode: "sit", expr: t >= 61.7 ? "neutral" : "stern" }, t, 1, false);
        break;
      }
      const G = id === 10 ? GAVEL1 : GAVEL2;
      const k = t < G - 0.3 ? 0.1 : t < G - 0.12 ? q2(0.1 - 0.1 * smooth((t - (G - 0.3)) / 0.18)) : t < G ? q2(smooth((t - (G - 0.12)) / 0.12)) : q2(1 - 0.6 * smooth((t - G - 0.25) / 0.5));
      put(out, cam, 51, JUDGE, "judge", COURT, 0, -1.55, { mode: "stand", expr: "stern", prop: ["gavel", k] }, t, 1.06, false);
      break;
    }
    case 11: {
      if (f < 1352) {
        put(out, cam, 1, PH, "ph", 215.7, 0.035, -15.4, { mode: "stand", expr: "whistle", look: -1, prop: ["scissors", q2(0.5 + 0.4 * Math.sin(t * 7))] }, t, 0.92);
        break;
      }
      const bx = BED_X(RW);
      if (f < 1434) { bed(out, cam, t, bx, [{ o: WORKER(1), expr: "stare", seed: 7, blink: 0 }], "#8a6a4a", false, true); break; }
      bed(out, cam, t, bx, [{ o: WORKER(1), expr: t > 50.0 ? "shock" : "nervous", seed: 7, blink: lidAt(t, 16) }], "#8a6a4a", true, true);
      if (f >= 1470) scissorsFx(out, RW + 1.45, 1.62 + 0.05 * Math.sin(t * 3), -2.62, 0.5 + 0.5 * Math.sin(t * 11), 0.42, 0.2 * Math.sin(t * 2), 0, true);
      break;
    }
    case 12: {
      put(out, cam, 70, WORKER(0, true), "wk0h", 193.4, 0.035, -29.6, { mode: "stand", expr: "whistle", blink: 0.5, headTilt: -6 }, t);
      put(out, cam, 71, WORKER(1, true), "wk1h", 192.0, 0.035, -31.9, { mode: "stand", expr: "sleep", headTilt: 9 }, t);
      put(out, cam, 72, WORKER(2, true), "wk2h", 194.3, 0.035, -33.2, { mode: "stand", expr: "sleep", headTilt: -7 }, t);
      break;
    }
    case 13: {
      const k = smooth((f - 1580) / 70), z = lerp(9.3, 5.6, k), mode: FrontOpts["mode"] = k > 0.01 && k < 0.99 ? "stroll" : "stand", ph = q2((t * 1.8) % 1);
      if (z > 9.45) break;
      put(out, cam, 50, CHEMIST, "chem", DOOR_C[0], 0.025, z, { mode, phase: ph, expr: t >= ARREST ? "nervous" : "neutral" }, t);
      put(out, cam, 32, COP, "cop", DOOR_C[0] - 0.95, 0.025, z + 0.35, { mode, phase: q2((ph + 0.5) % 1), expr: "stern" }, t);
      put(out, cam, 33, COP2, "cop2", DOOR_C[0] + 0.95, 0.025, z + 0.35, { mode, phase: ph, expr: "stern" }, t);
      break;
    }
    case 14: {
      const found = t >= BUNDLE - 0.1;
      put(out, cam, 32, COP, "cop", CHEM[0] + 1.3, 0, 18.7, { mode: "stand", expr: found ? "grin" : "neutral", prop: found ? "bundle" : null, look: found ? 0 : -1 }, t);
      put(out, cam, 33, COP2, "cop2", CHEM[0] + 2.9, 0, 18.3, { mode: "stand", expr: found ? "shock" : "neutral" }, t);
      break;
    }
    case 16: {
      out.fx.push({ key: `graph${q2(t)}`, cw: 800, ch: 300, draw: (p) => fxGraph(p, t), x: PGRAPH + 0.02, y: 1.0, z: 0.215, w: 0.56, h: 0.21, yaw: 0 });
      put(out, cam, 50, CHEMIST, "chem", PGRAPH + 0.3, 0, -0.75, { mode: "stand", expr: t > 64.2 ? "relief" : "neutral" }, t, 1, false);
      break;
    }
    case 17: {
      const k = smooth((f - 1958) / 40);
      put(out, cam, 50, CHEMIST, "chem", GATE[0], 0.03, lerp(61.8, 56.0, k), { mode: k < 0.99 ? "stroll" : "stand", phase: q2((t * 1.8) % 1), expr: "relief_open" }, t);
      put(out, cam, 34, COP2, "cop2", GATE[0] + 3.0, 0.03, 58.9, { mode: "stand", expr: "neutral" }, t);
      break;
    }
    case 18: {
      if (f < 2050) {
        const k = (f - 1995) / 55;
        put(out, cam, 1, PH, "ph", lerp(22, 28, k), 0.02, 5.6, { mode: "stroll", phase: phantomWalk(t), expr: "grin" }, t, 0.92);
        break;
      }
      const shut = f >= 2067, back = smooth((f - 2069) / 9);
      out.fx.push({ key: `sign${shut}`, cw: 400, ch: 300, draw: (p) => fxShopSign(p, shut), x: SHOP[0] + 2.84, y: 2.62, z: SHOP[2] - 3.6, w: 0.62, h: 0.46, yaw: Math.PI, rot: shut && f < 2073 ? 0.25 * Math.sin((f - 2067) * 1.2) : 0 });
      if (back < 0.99) put(out, cam, 1, PH, "ph", SHOP[0] + 1.9, 0.02, lerp(9.4, 10.7, back), { mode: "stand", expr: "grin", wave: f < 2066 ? q2(0.5 + 0.5 * Math.sin(t * 8)) : undefined }, t, 0.92, back < 0.1);
      break;
    }
  }
  return out;
};
void fxShadow; void fxPuff; void clamp01;
export type { V3 };
