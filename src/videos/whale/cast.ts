// Our cast as lit flat sprites in the 3D world (the bridge short's card system): highway engineer, workers in hard
// hats, the army veteran, 1970 onlookers, the TV cameraman, the car salesman, seagulls, plus effect cards (the blast,
// stink lines, blubber splats, the shoe and the ketchup jet). Cards and effects live on the NOINK layer.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxBurst, fxPuff, fxContact, fxShadow, fxGull, fxBoom, fxStink, fxSplat, fxGoo, fxShoe, fxSquirt, SKINS,
  Outfit, Expr, FrontOpts, SideOpts, Prop,
} from "./toon";
import {
  FPS, SHOTS, V3, smooth, clamp01, hh, sandH, retreat, BLAST, BACK0, PUSH, CHUNKS, chunkAt, ENGINEER, VET_NEAR, VET_DUNE,
  PLUNGER, TVCAM, CAR, LOT, DINER, STOMP, SQUIRT, ROAD_Z,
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
let LNAME: "day" | "golden" = "day";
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
const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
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
const ENG: Outfit = { jacket: "#c9a46a", pants: "#4a4f5e", boots: "#3a2a20", hat: "hardhat", cap: "#f2c230", skin: SKINS[0], build: "stout", buttons: "#7a5a34" };
const WORKER = (v: number): Outfit => ({ jacket: "#e8722c", pants: ["#3b4a6b", "#4a4436", "#3b3f52"][v % 3], boots: "#3a2a20", hat: "hardhat",
  cap: v % 2 ? "#f4f1ea" : "#f2c230", skin: SKINS[(v + 1) % 4], moustache: v === 2 ? "#4a3020" : undefined });
const VET: Outfit = { jacket: "#6b7a3c", pants: "#4a4436", boots: "#2a201a", hat: "cap", cap: "#56622c", moustache: "#3a2a1c", skin: SKINS[1] };
const CAMMAN: Outfit = { jacket: "#3f4f6a", pants: "#2f3440", boots: "#2a201a", hat: "hair", hair: "#2a201a", skin: SKINS[3] };
const SALES: Outfit = { jacket: "#b5653f", pants: "#3b3f52", boots: "#2a201a", hat: "hair", hair: "#6b4a2a", moustache: "#6b4a2a", skin: SKINS[2], build: "stout", buttons: "#e8c45a" };
const COATS = ["#d9a441", "#2f7f8a", "#8a5a3c", "#c0453c", "#4a6fa5", "#5d8a4a", "#7b5ac9", "#b5653f"];
const HAIR = ["#2a201a", "#6b4a2a", "#c99a4a", "#3a2a1c", "#8a8a8a"];
const CROWD: Outfit[] = Array.from({ length: 8 }, (_, v) => {
  const o: Outfit = { jacket: COATS[v], pants: ["#3b4a6b", "#4a4436", "#3b3f52"][v % 3], boots: "#3a2a20", skin: SKINS[v % 4] };
  if (v % 3 === 0) return { ...o, hat: "cap", cap: ["#c0453c", "#2f5f6a", "#d9a441"][v % 3 === 0 ? (v / 3) % 3 : 0] };
  if (v % 4 === 1) return { ...o, hat: "hair", hair: HAIR[v % 5], dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] };
  return { ...o, hat: "hair", hair: HAIR[v % 5], moustache: v === 2 ? "#3a2a1c" : undefined };
});
const N_CROWD = 22;
const nearSpot = (i: number): [number, number] => [-10.5 + (i % 11) * 2.0 + (hh(i, 1) - 0.5) * 0.8, 13.5 + Math.floor(i / 11) * 3.4 + hh(i, 2) * 1.8];
const duneSpot = (i: number): [number, number] => [-11 + (i % 11) * 2.1 + (hh(i, 3) - 0.5) * 0.8, 52.5 + Math.floor(i / 11) * 2.6 + hh(i, 4) * 1.2];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const q2 = (v: number) => Math.round(v * 30) / 30;

/** crowd at story time tau */
const crowd = (id: number, t: number, tau: number, cam: CamInfo, out: Stage) => {
  for (let i = 0; i < N_CROWD; i++) {
    const [nx, nz] = nearSpot(i), [dx, dz] = duneSpot(i);
    const k = retreat(tau - hh(i, 5) * 0.35);
    if (id === 6 && t >= 787 / 30 && t < 839 / 30 && Math.abs(dx - TVCAM[0]) < 4) continue; // keep the TV camera insert clear
    let x = lerp(nx, dx, k), z = lerp(nz, dz, k);
    const o = CROWD[i % 8], kid = i % 7 === 4;
    let mode: FrontOpts["mode"] = k > 0.02 && k < 0.98 ? "stroll" : "stand", phase = (tau * 1.8 + hh(i, 6)) % 1;
    let expr: Expr = (["smile", "neutral", "smile_closed", "grin"] as Expr[])[i % 4];
    let prop: Prop = null;
    if (id === 2) { prop = "nose"; expr = i % 2 ? "pained" : "nervous"; }
    if (id === 5 && tau > 23.25) expr = i % 2 ? "nervous" : "shock";
    if (id === 6 && mode === "stroll") expr = i % 2 ? "nervous" : "smile";
    if (tau >= BLAST + 0.05 && tau < 32.82) {
      expr = "shock";
      if (tau > 31.2) { mode = "march"; phase = (t * 3 + hh(i, 7)) % 1; x += (hh(i, 8) - 0.5) * 4 * smooth((tau - 31.2) / 1.2); z += (hh(i, 9) - 0.3) * 2 * smooth((tau - 31.2) / 1.2); }
    }
    if (tau >= 32.82) { mode = "sit"; expr = (["relief", "dazed", "relief_open", "relief"] as Expr[])[i % 4]; x += (hh(i, 8) - 0.5) * 4; z += (hh(i, 9) - 0.3) * 2; }
    if (Math.hypot(x - cam.pos.x, z - cam.pos.z) < 2.2) continue; // never walk through the lens
    const sc = kid ? 0.72 : 1, y = sandH(x, z);
    const fo: FrontOpts = { mode, phase: q2(phase), expr, prop, look: 0, blink: expr === "shock" ? 0 : lidAt(t, i + 40) };
    out.places.push(person(cam, { i: i + 40, o, okey: `c${i % 8}` }, x, y, z, { side: false, mirror: false }, fo, {}, sc));
    blob(out, x, y, z, sc, mode === "sit" ? 0.8 : 1);
    if (mode === "sit" && i % 3 === 0) out.fx.push({ key: "goo", cw: 220, ch: 160, draw: fxGoo, x, y: y + 1.62 * sc, z, w: 0.62 * sc, h: 0.45 * sc });
  }
  // the veteran
  const k = retreat(tau - 0.1);
  let vx = lerp(VET_NEAR[0], VET_DUNE[0], k), vz = lerp(VET_NEAR[2], VET_DUNE[2], k), vmode: FrontOpts["mode"] = k > 0.02 && k < 0.98 ? "stroll" : "stand";
  let vexpr: Expr = "neutral", vprop: Prop = null;
  if (id === 5 && t < 23.3) { vprop = "stick"; vexpr = t < 21.3 ? "stern" : "smile"; }
  if (id === 5 && t >= 23.3) vexpr = "shock";
  if (tau >= BLAST + 0.05) vexpr = "shock";
  if (tau >= 32.82) { vmode = "sit"; vexpr = "relief"; vx += 0.6; }
  out.places.push(person(cam, { i: 7, o: VET, okey: "vet" }, vx, sandH(vx, vz), vz, { side: false, mirror: false },
    { mode: vmode, phase: q2((tau * 1.8) % 1), expr: vexpr, prop: vprop, blink: lidAt(t, 7) }, {}));
  blob(out, vx, sandH(vx, vz), vz);
};

const workers = (id: number, t: number, tau: number, cam: CamInfo, out: Stage) => {
  const near: [number, number][] = [[-2.7, 4.3], [1.6, 4.7], [-0.6, 5.9], [5.4, 3.2]];
  for (let i = 0; i < 4; i++) {
    let [x, z] = near[i], mode: FrontOpts["mode"] = "stand", expr: Expr = (["neutral", "smile", "stern", "smile_closed"] as Expr[])[i], prop: Prop = null;
    if (id === 3) { // hopping out of the truck
      if (tau < 14.05 + i * 0.25) continue;
      const kk = smooth((tau - 14.05 - i * 0.25) / 0.7);
      x = -15.9 + (0.7 + i * 1.2) * kk; z = ROAD_Z - 1.2 + (3.0 + (i % 2) * 0.8) * kk; expr = "smile"; if (kk < 0.98) mode = "stroll";
    } else if (id === 15) {
      [x, z] = [[-4.2, 3.6], [-1.2, 3.9], [1.9, 3.8], [4.6, 3.3]][i] as [number, number];
      prop = ["shovel", q2(0.5 + 0.5 * Math.sin(t * 4.2 + i * 1.9))]; expr = i % 2 ? "stern" : "neutral";
    } else {
      const k = retreat(tau - 0.2 - i * 0.1), [dx, dz] = duneSpot(6 + i * 3);
      x = lerp(x, dx + 0.9, k); z = lerp(z, dz - 1.2, k);
      if (k > 0.02 && k < 0.98) mode = "stroll";
      if (tau >= BLAST + 0.05) expr = "shock";
      if (tau >= 32.82) { mode = "sit"; expr = "dazed"; }
    }
    const y = sandH(x, z);
    out.places.push(person(cam, { i: 20 + i, o: WORKER(i), okey: `w${i}` }, x, y, z, { side: false, mirror: false },
      { mode, phase: q2((tau * 1.8 + i * 0.3) % 1), expr, prop, blink: lidAt(t, 20 + i) }, {}));
    blob(out, x, y, z);
  }
};

const engineer = (id: number, t: number, tau: number, cam: CamInfo, out: Stage) => {
  if (id === 3 || id >= 16) return;
  const k = id === 15 ? 0 : retreat(tau - 0.3);
  const px = PLUNGER[0], pz = PLUNGER[2] + 0.05;
  const x = id === 15 ? 6.8 : lerp(ENGINEER[0], px, k), z = id === 15 ? 5.2 : lerp(ENGINEER[2], pz, k), y = sandH(x, z);
  let expr: Expr = "smile", prop: Prop = null, wave: number | undefined;
  const mode: FrontOpts["mode"] = k > 0.02 && k < 0.98 ? "stroll" : "stand";
  if (id === 4 && t < 17.3) { expr = "grin"; wave = q2(0.5 + 0.5 * Math.sin(t * 5)); }
  if (k >= 0.98 && tau < BLAST + 0.4) { prop = ["push", q2(smooth((tau - (PUSH - 0.22)) / 0.22))]; expr = tau > PUSH - 0.3 ? "grin" : "smile"; }
  if (tau >= BLAST + 0.4 && id !== 15) expr = "shock";
  if (id === 15) expr = "neutral";
  out.places.push(person(cam, { i: 3, o: ENG, okey: "eng" }, x, y, z, { side: false, mirror: false },
    { mode, phase: q2((tau * 1.8) % 1), expr, prop, wave, blink: lidAt(t, 3) }, {}));
  blob(out, x, y, z, 1.05);
};

// whale back height at x (matches world.ts whaleGeo profile, belly at 0)
const whaleTop = (x: number) => {
  const u = (x + 7) / 14;
  const r = u < 0.08 ? 0.22 + u * 2 : u < 0.55 ? 0.38 + 1.12 * smooth((u - 0.08) / 0.47) : 1.5;
  return r * ((u > 0.58 ? 1.05 : 0.92) + 0.62);
};
const GULLS: [number, number, boolean][] = [[-2.2, 0.1, true], [0.6, -0.3, true], [3.2, 0.2, true], [5, -4, false], [8, -2.2, false], [9.5, 3.2, false],
  [-6, -4.5, false], [10.5, -6, false], [-8.5, 2.5, false], [6.8, 6.5, false]];
const gull = (out: Stage, cam: CamInfo, i: number, x: number, y: number, z: number, flap: number, peck: number, s: number) => {
  const fl = flap < 0 ? -1 : q2(flap), pk = q2(peck), mirror = hh(i, 11) < 0.5;
  out.fx.push({ key: `gull${fl}|${pk}`, cw: 400, ch: 300, draw: (p) => fxGull(p, fl, pk), x, y: y + 0.4 * 0.75 * s * 0.5, z, w: s, h: 0.75 * s, mirror });
  if (flap < 0) out.fx.push({ key: `blob|contact|${hexOf(CONTACT[LNAME], 1)}`, cw: 128, ch: 128, draw: (p) => fxContact(p, hexOf(CONTACT[LNAME], 1)), x, y: y + 0.02, z, w: 0.4 * s, h: 0.3 * s, flat: true });
};
const gulls = (id: number, t: number, tau: number, cam: CamInfo, out: Stage) => {
  if (id === 10) { // the flock leaving over the sea
    for (let i = 0; i < 26; i++) {
      const dt = t - 39.3 + hh(i, 1) * 1.5;
      const x = -14 + hh(i, 2) * 26 - 0.6 * dt, y = 3 + hh(i, 3) * 9 + 1.6 * dt, z = 8 - hh(i, 4) * 22 - 6.5 * dt;
      gull(out, cam, i, x, y, z, (t * 2.6 + hh(i, 5)) % 1, 0, 1.0);
    }
    return;
  }
  if (id >= 14 && id !== 15) return;
  GULLS.forEach(([gx, gz, onWhale], i) => {
    const gy = onWhale ? whaleTop(gx) - 0.08 : 0;
    if (id === 15) { if (!onWhale) gull(out, cam, i, gx + 3, 0, gz - 4, -1, 0, 0.55); return; } // a few came back
    if (tau < BLAST) {
      const peck = Math.max(0, Math.sin(t * 2.3 + i * 1.7) - 0.6) * 2.5;
      gull(out, cam, i, gx, gy, gz, -1, Math.min(1, peck), onWhale ? 0.75 : 0.55);
    } else {
      const dt = tau - BLAST;
      gull(out, cam, i, gx + (hh(i, 6) - 0.5) * 5 * dt, gy + (2.5 + hh(i, 7) * 2) * dt, gz - (5 + hh(i, 8) * 3) * dt, (t * 3 + hh(i, 9)) % 1, 0, 0.85);
    }
  });
};

/** the blast, the splats */
const blast = (id: number, t: number, tau: number, out: Stage) => {
  const u = (tau - BLAST) / 2.4;
  if (u >= 0 && u < 1) {
    const k = id === 11 ? Math.round(u * 150) / 150 : q2(u), S = 22;
    out.fx.push({ key: `boom${k}`, cw: 1000, ch: 1000, draw: (p) => fxBoom(p, k), x: 0.4, y: S / 2 - 0.6, z: 2.6, w: S, h: S });
    if (u < 0.1) { const bs = 9 * (u < 0.06 ? 1 : 1 - (u - 0.06) / 0.04); out.fx.push({ key: `burst${k}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, Math.min(1, u * 12)), x: 0.4, y: 1.5, z: 3.2, w: bs, h: bs }); }
    for (let j = 0; j < 0; j++) {
      const pu = q2(Math.min(0.99, u * 1.3));
      out.fx.push({ key: `puff${pu}`, cw: 300, ch: 300, draw: (p) => fxPuff(p, pu), x: -4 + j * 2.8, y: 1.2, z: 3.4 + (j % 2), w: 6, h: 6 });
    }
  }
  if (id >= 14) return;
  CHUNKS.forEach((c, i) => {
    if (c.big) return;
    const st = chunkAt(c, tau);
    if (!st || st.flying) return;
    out.fx.push({ key: `splat${i % 5}`, cw: 300, ch: 300, draw: (p) => fxSplat(p, i % 5), x: st.p[0], y: st.p[1] + 0.03, z: st.p[2], w: 1.8 * c.s + 0.4, h: 1.8 * c.s + 0.4, flat: true, rot: i });
  });
};

const STINK = [-3.5, -0.5, 2.5, 5];
export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], tau = s.tau(t);
  LNAME = s.light;
  findSun(cam, SUN);
  if (s.place === "beach") {
    if (id <= 13 && id !== 9 && id !== 10 && id !== 11) crowd(id, t, tau, cam, out);
    if (id === 11) crowd(id, t, tau, cam, out);
    if (id !== 9 && id !== 10 && id !== 16) workers(id, t, tau, cam, out);
    engineer(id, t, tau, cam, out);
    gulls(id, t, tau, cam, out);
    blast(id, t, tau, out);
    if (id >= 6 && id <= 13) { // cameraman behind the TV camera
      const x = TVCAM[0] - 0.8, z = TVCAM[2] + 0.3;
      out.places.push(person(cam, { i: 30, o: CAMMAN, okey: "cam" }, x, sandH(x, z), z, { side: false, mirror: false },
        { mode: "stand", expr: tau >= BLAST + 0.05 && tau < 32.8 ? "shock" : "neutral", blink: lidAt(t, 30) }, {}));
      blob(out, x, sandH(x, z), z);
    }
    if (id <= 2) STINK.forEach((x, i) => {
      const u = q2(((t * 0.7 + i * 0.27) % 1));
      out.fx.push({ key: `stink${u}`, cw: 300, ch: 400, draw: (p) => fxStink(p, u), x, y: whaleTop(x) + 0.9, z: 0.4, w: 1.1, h: 1.45 });
    });
    if (id === 9 || id === 16) { // the veteran next to his car
      const x = CAR[0] - 1.7, z = CAR[2] - 2.9;
      const expr: Expr = id === 9 ? (t < 37.2 ? "shock" : "stern") : "neutral";
      out.places.push(person(cam, { i: 7, o: VET, okey: "vet" }, x, CAR[1] + 0.03, z, { side: false, mirror: false }, { mode: "stand", expr, blink: lidAt(t, 7), facing: 1 }, {}));
      blob(out, x, CAR[1] + 0.03, z);
      if (id === 9 && t < 37.2) { /* he arrives as it lands */ }
    }
  }
  if (s.place === "diner") {
    const dx = DINER[0], dz = DINER[2];
    const press = smooth((t - 46.5) / 0.12), ySole = 0.035 + 0.36 * (1 - press) - 0.008 * clamp01((t - SQUIRT) / 0.06);
    const h = 0.2, w = 0.3;
    out.fx.push({ key: "shoeA", cw: 600, ch: 400, draw: (p) => fxShoe(p, 0), x: dx - 0.06, y: ySole + h * 0.455, z: dz, w, h });
    const sp = q2(clamp01((t - SQUIRT - 0.2) / 0.25));
    out.fx.push({ key: `shoeB${sp}`, cw: 600, ch: 400, draw: (p) => fxShoe(p, sp), x: dx + 0.36, y: 0.02 + h * 0.455, z: dz + 0.02, w, h });
    const su = (t - SQUIRT) / 0.3;
    if (su >= 0 && su < 1.6) {
      const k = q2(Math.min(1, su));
      out.fx.push({ key: `squirt${k}`, cw: 800, ch: 200, draw: (p) => fxSquirt(p, k), x: dx + 0.04 + 0.17, y: 0.045, z: dz + 0.01, w: 0.34, h: 0.085 });
    }
  }
  if (s.place === "lot") {
    const lx = LOT[0], ly = LOT[1] + 0.03, lz = LOT[2];
    out.places.push(person(cam, { i: 7, o: VET, okey: "vet" }, lx + 2.0, ly, lz - 3.3, { side: false, mirror: false }, { mode: "stand", expr: "grin", blink: lidAt(t, 7), facing: 1 }, {}));
    blob(out, lx + 2.0, ly, lz - 3.3);
    out.places.push(person(cam, { i: 31, o: SALES, okey: "sales" }, lx - 0.3, ly, lz - 2.9, { side: false, mirror: false },
      { mode: "stand", expr: "laugh", wave: q2(0.5 + 0.5 * Math.sin(t * 7)), blink: lidAt(t, 31), facing: -1 }, {}));
    blob(out, lx - 0.3, ly, lz - 2.9, 1.05);
  }
  return out;
};
void fxShadow; void FPS; void BACK0;
export type { V3 };
