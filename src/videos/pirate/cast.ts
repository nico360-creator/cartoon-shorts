// Our cast as lit flat sprites in the 3D world (the bridge short card system): Roman builders, Pliny, scientists,
// engineers, a modern builder, tourists, plus effect cards (concrete faces, waves, boards, drops, steam, sparkles).
// Cards and effects live on the NOINK layer.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxPuff, fxContact, fxShadow, SKINS, Outfit, Expr, FrontOpts, SideOpts,
  fxSparkle, fxSweat, fxSplash, fxBoard, fxDrops, fxArrow, fxCloud, fxBurst,
} from "./toon";
import { fxEyes, fxEyeMeter, fxEyePanel, fxLog, fxShaft, fxGold, fxBarrel } from "./fx";
import { fxWave } from "./fx_wave";
import * as S from "./story";
import { FPS, SHOTS, V3, clamp01, hh, easeOut } from "./story";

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

// ---------------- pirate cast ----------------
const CAPTAIN = (patch: number, up: boolean): Outfit => ({ jacket: "#8a2b2e", pants: "#3b3f52", boots: "#2a201a", hat: "tricorn", beard: "#3a2a1c", moustache: "#3a2a1c",
  belt: "#2a201a", buttons: "#e8c45a", build: "stout", skin: SKN[1], patch, patchUp: up });
const CREW = (v: number, extra: Partial<Outfit> = {}): Outfit => ({ jacket: ["#f1ede2", "#3f6fb5", "#c99a3a", "#5d7a3a", "#a8724a", "#e8dcc0"][v % 6], pants: ["#3b3f52", "#6b4a2a", "#4a4436"][v % 3],
  boots: "#2a201a", hat: v % 3 === 2 ? "hair" : "bandana", cap: ["#c8323a", "#2f5f9a", "#c8323a", "#2f8a5a"][v % 4], hair: ["#2a201a", "#6b4a2a", "#8a8a8a"][v % 3],
  skin: SKN[(v + 2) % 4], belt: "#5a3b2a", moustache: v % 2 ? "#2a201a" : undefined, beard: v % 4 === 3 ? "#6b4a2a" : undefined, ...extra });
const SAILOR = (v: number): Outfit => ({ jacket: ["#2f5f9a", "#f1ede2", "#3f6fb5"][v % 3], pants: "#e8e1d2", boots: "#2a201a", hat: "cap", cap: "#2f3a52", hair: "#3a2a1c", skin: SKN[v % 4], buttons: "#e8c45a" });
const MODERN = (v: number): Outfit => ({ jacket: ["#ff8a3c", "#3fb5a0", "#e2453c", "#f2c53a", "#7b5ac9"][v % 5], pants: ["#3b5b9a", "#4a4436"][v % 2], boots: "#3a2a20", skin: SKN[v % 4],
  hat: v % 3 === 1 ? "cap" : "hair", cap: "#2f5f6a", hair: ["#2a201a", "#6b4a2a", "#c99a4a"][v % 3], long: v % 3 === 2 ? "#6b4a2a" : undefined });
const SUBCREW = (v: number): Outfit => ({ jacket: "#2f3a52", pants: "#2f3a52", boots: "#1a1a1e", hat: "cap", cap: "#1f2838", hair: "#2a201a", skin: SKN[(v + 1) % 4], buttons: "#c9ced6" });
const GULF = (v: number): Outfit => ({ jacket: v ? "#e8dcc0" : "#f1ede2", dress: v ? "#e8dcc0" : "#f1ede2", pants: SKN[3], boots: "#5a3b2a", hat: "turban", cap: v ? "#c99a3a" : "#f1ede2",
  beard: "#2a201a", moustache: "#2a201a", sash: "#8a3b5a", skin: SKN[3], patch: v ? undefined : 1, build: v ? "adult" : "stout" });
const capt = (o: { side: number; up: boolean }) => ({ o: CAPTAIN(o.side, o.up), k: `capt${o.side}${o.up ? "u" : ""}` });
const swing = (t: number, rate = 7, ph = 0) => q2(0.5 + 0.5 * Math.sin(t * rate + ph));
/** glowing eyes in the dark (unlit card) over a standing card at (x, y, z) */
const eyesAt = (out: Stage, x: number, y: number, z: number, look: number, shut: number, one = false, sc = 1, big = 1) => {
  const lk = q2(look), sh = q2(shut);
  out.fx.push({ key: `eyes${lk}|${sh}|${one}`, cw: 400, ch: 200, draw: (p) => fxEyes(p, lk, sh, one), x, y: y + 1.44 * sc, z: z + 0.06, w: 0.43 * sc * big, h: 0.215 * sc * big });
};
const blinkOf = (t: number, i: number) => { const f = Math.round(t * FPS), s = Math.round(30 + 50 * hh(i, 4)); const k = f % s; return k < 4 ? [0.5, 1, 1, 0.5][k] : 0; };

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const D = S.DECK, [CX, CY, CZ] = S.CAPT, [HX, HY, HZ] = S.HOLD;
  switch (id) {
    case 1: {
      const c = capt(S.patchAt(1, t)), lifting = t >= S.BUT + 0.15 && t < S.BUT + 0.75;
      put(out, cam, 1, c.o, c.k, CX, CY, CZ, { mode: "stand", expr: t >= S.EYE1 + 0.1 ? "smile" : t >= S.BUT + 0.5 ? "stare" : "stern", prop: lifting ? "nose" : null }, t);
      put(out, cam, 2, CREW(0), "c0", CX - 2.0, D, CZ - 3.5, { mode: "stand", expr: "grin", prop: ["sword", swing(t, 3)] }, t);
      put(out, cam, 3, CREW(1), "c1", CX + 2.2, D, CZ - 4.8, { mode: "stand", expr: "laugh" }, t);
      sparks(out, t, S.EYE1 - 0.05, [[CX + 0.17, CY + 1.52, CZ + 0.1], [CX + 0.3, CY + 1.35, CZ + 0.1]], 0.16);
      board(out, "NOT MISSING!", CX + 0.1, CY + 2.08, CZ + 0.1, 0.9, t, S.MISSING - 0.05);
      break;
    }
    case 2: {
      for (let i = 0; i < 5; i++) put(out, cam, 10 + i, CREW(i), "c" + i, -2.4 + i * 1.2, D, -6 + (i % 2) * 3, { mode: "stand", expr: "grin", wave: i % 2 ? 1 : undefined }, t);
      board(out, "CARIBBEAN", 2, 23, -4, 12, t, S.CARIB - 0.05, S.Y1700 - 0.1);
      board(out, "1700", 2, 23, -4, 9, t, S.Y1700 - 0.07);
      break;
    }
    case 3: {
      put(out, cam, 20, CREW(2), "c2", 0.1, D, 1.4, { mode: "stand", expr: "pained" }, t);
      put(out, cam, 21, CREW(3), "c3", 1.7, D, -0.6, { mode: "stand", expr: "pained" }, t);
      put(out, cam, 22, CREW(4), "c4", 0.2, D, -1.8, { mode: "stand", expr: "pained" }, t);
      const fw = new THREE.Vector3(cam.right.z, 0, -cam.right.x).normalize();
      out.fx.push({ key: "sunburst", cw: 600, ch: 600, draw: (p) => { fxBurst(p, 1, "#fff6c8", 14, 120, 290); p.ell(300, 300, 118, 118, "#fffdf0", 0); }, x: cam.pos.x + fw.x * 7 - cam.right.x * 1.1, y: cam.pos.y + 3.2, z: cam.pos.z + fw.z * 7 - cam.right.z * 1.1, w: 2.6, h: 2.6 });
      board(out, "BLINDING!", 1.9, D + 3.0, -1.5, 2.2, t, S.BLINDING - 0.07, 1e9, undefined, "#fff3b0", "#c8323a");
      break;
    }
    case 4: {
      const lk = Math.sin(t * 2.2);
      eyesAt(out, HX - 0.55, HY, HZ - 1.0, lk, blinkOf(t, 1), false, 1, 1.7);
      eyesAt(out, HX + 0.3, HY + 0.2, HZ - 2.2, -lk, blinkOf(t, 2), false, 1, 1.7);
      eyesAt(out, HX + 0.75, HY - 0.25, HZ - 0.5, Math.sin(t * 3 + 1), blinkOf(t, 3), false, 1, 1.7);
      board(out, "PITCH BLACK", HX + 0.15, HY + 2.3, HZ - 1.6, 1.4, t, S.PITCH - 0.07, 1e9, undefined, "#2a2a36", "#f4f1ea");
      break;
    }
    case 5: {
      for (let i = 0; i < 4; i++) puff(out, 4.9, D - 1.0, -6 + i * 4, t, S.ATTACKS + i * 0.08, 3.2, 1.1);
      for (let i = 0; i < 3; i++) puff(out, S.ENEMY_X - 3.6, D - 0.6, S.ENEMY_Z - 4 + i * 3.5, t, S.ATTACKS + 0.4 + i * 0.1, 2.4, 0.9);
      for (let i = 0; i < 6; i++) {
        const t0 = S.STORMS - 0.2 + i * 0.12, k = clamp01((t - t0) / 0.55);
        const x0 = -2.2 + (i % 3) * 1.8, z0 = -5 + Math.floor(i / 3) * 4.5, x1 = S.ENEMY_X - 2.4 + (i % 3) * 1.6, z1 = S.ENEMY_Z - 5 + Math.floor(i / 3) * 4.2;
        put(out, cam, 30 + i, CREW(i), "c" + i, x0 + (x1 - x0) * k, D + 3.0 * Math.sin(Math.PI * k), z0 + (z1 - z0) * k,
          { mode: "stand", expr: k > 0 && k < 1 ? "laugh" : "grin", prop: ["sword", k >= 1 ? swing(t, 8, i) : 0.1] }, t, 1, k <= 0 || k >= 1);
      }
      for (let i = 0; i < 3; i++) put(out, cam, 40 + i, SAILOR(i), "m" + i, S.ENEMY_X + 1.2 + i * 0.9, D, S.ENEMY_Z - 3 + i * 2.5, { mode: "stand", expr: t >= S.ATTACKS + 0.1 ? "shock" : "neutral" }, t);
      break;
    }
    case 6: {
      const [ex, , ez] = S.HATCH, u = clamp01((t - S.JUMP) / 0.55), y = D + 0.5 * Math.sin(Math.PI * Math.min(1, u / 0.4)) - (u > 0.4 ? 2.4 * ((u - 0.4) / 0.6) ** 2 : 0);
      if (u < 1) put(out, cam, 50, CREW(1), "c1", ex, y, ez, { mode: "stand", expr: u > 0.3 ? "shock" : "grin", wave: u > 0 ? 1 : undefined, prop: u > 0 ? null : ["sword", 0.2] }, t, 1, u <= 0);
      put(out, cam, 51, CREW(5), "c5", ex - 2.2, D, ez - 3.0, { mode: "stand", expr: "grin", prop: ["sword", swing(t, 8)] }, t);
      put(out, cam, 52, SAILOR(1), "m1", ex - 1.2, D, ez - 3.6, { mode: "stand", expr: "nervous", prop: ["sword", swing(t, 8, 2)] }, t);
      board(out, "HATCH", ex + 1.1, D + 2.4, ez - 0.4, 1.4, t, S.HATCH_T - 0.07, 1e9, undefined, "#f2e3bf", "#5a3b2a");
      break;
    }
    case 7: {
      const land = clamp01((t - 12.95) / 0.3);
      put(out, cam, 60, CREW(1), "c1", HX - 1.5, HY + 1.8 * (1 - land) ** 2, HZ + 0.6, { mode: "stand", expr: t > S.ENEMY ? "shock" : "nervous", look: Math.sin(t * 2) }, t);
      if (t >= S.GOLD - 0.05) { sparks(out, t, S.GOLD - 0.05, [[HX - 1.9, HY + 0.85, HZ - 2.0], [HX - 1.4, HY + 0.75, HZ - 1.9], [HX - 1.7, HY + 1.05, HZ - 2.1]], 0.3); }
      board(out, "GOLD", HX - 1.6, HY + 1.6, HZ - 2.0, 1.2, t, S.GOLD - 0.07, 1e9, undefined, "#ffe58a", "#8c5a10");
      board(out, "GUNPOWDER", HX + 1.2, HY + 1.75, HZ - 2.2, 1.8, t, S.POWDER - 0.07, 1e9, undefined, "#2a2a30", "#ff8a3c");
      if (t >= S.ENEMY - 0.1) {
        const k = easeOut((t - S.ENEMY + 0.1) / 0.25);
        put(out, cam, 61, SAILOR(0), "m0", HX + 1.5, HY - 0.9 + 0.9 * k, HZ - 4.2, { mode: "stand", expr: "stern", prop: ["sword", swing(t, 6)] }, t, 1, false);
        board(out, "ENEMY!", HX + 1.4, HY + 2.5, HZ - 3.8, 1.6, t, S.ENEMY - 0.05, 1e9, undefined, "#f4f1ea", "#c8323a");
      }
      out.fx.push({ key: "shaft", cw: 300, ch: 900, soft: true, draw: fxShaft, x: HX - 2.6, y: HY + 1.5, z: HZ + 0.7, w: 1.5, h: 3.0 });
      break;
    }
    case 8: {
      const look = Math.sin((t - 16.4) * 3.2), dark = t >= S.NOTHING - 0.4;
      put(out, cam, 62, CREW(1), "c1", HX - 0.1, HY, HZ - 0.2, { mode: "stand", expr: dark ? "shock" : "nervous", look }, t);
      if (dark) eyesAt(out, HX - 0.1, HY, HZ - 0.2, look * 0.7, blinkOf(t, 5));
      board(out, "NOTHING.", HX - 0.1, HY + 2.15, HZ - 0.4, 1.0, t, S.ABS - 0.05, 1e9, undefined, "#2a2a36", "#f4f1ea");
      break;
    }
    case 9: {
      const [bx, by, bz] = S.BEACH, k = clamp01((t - 19.35) / 2.35), ph = (t * 1.6) % 1;
      put(out, cam, 70, MODERN(0), "g0", bx + 2.6 - 2.6 * k, by, bz + 6.5 - 6.0 * k, { mode: k < 1 ? "stroll" : "stand", phase: q2(ph), expr: "smile_closed" }, t);
      put(out, cam, 71, MODERN(2), "g2", bx - 3.9, by, bz + 6.2, { mode: "sit", expr: "smile_closed" }, t);
      board(out, "CINEMA", bx, by + 5.0, bz - 0.2, 4.2, t, 0, 1e9, 0, "#c8323a", "#ffe58a");
      sparks(out, t, 19.3, [[bx + 5, by + 4.5, bz + 3], [bx - 5, by + 5.5, bz + 4]], 0.9);
      break;
    }
    case 10: {
      const [nx, ny, nz] = S.CIN, k = clamp01((t - 21.7) / 1.9), wx = nx + 3.6 - 4.0 * k, ph = (t * 1.4) % 1;
      for (const [i, x, z] of [[0, -2.65, 1], [1, -1.15, 1], [2, 0.35, 1], [3, 2.6, 1], [4, -1.9, 3], [5, 1.1, 3], [6, 2.6, 3], [7, -0.4, 3]] as const) {
        const ouch = i === 2 && t >= S.TOES - 0.07;
        put(out, cam, 80 + i, MODERN(i + 1), "a" + i, nx + x, ny + 0.32, nz + z - 0.05, { mode: "sit", expr: ouch ? "pained" : Math.abs(wx - (nx + x)) < 0.6 ? "stern" : "smile" }, t, 1, false);
      }
      put(out, cam, 89, MODERN(0), "g0", wx, ny, nz + 0.3, { mode: "stroll", phase: q2(ph), expr: "shock", look: -0.6 }, t);
      board(out, "OUCH!", nx + 0.5, ny + 2.05, nz + 1.0, 1.1, t, S.TOES - 0.05, 1e9, undefined, "#fff3b0", "#c8323a");
      break;
    }
    case 11: {
      const [ux, uy, uz] = S.STU, lv = Math.round(S.meterAt(t) * 40) / 40;
      out.fx.push({ key: "eyeM" + lv, cw: 900, ch: 1100, draw: (p) => fxEyeMeter(p, lv), x: ux, y: uy + 3.05, z: uz - 1.6, w: 2.8, h: 3.42, yaw: 0 });
      board(out, "20-30 MIN", ux, uy + 5.35, uz - 1.5, 2.3, t, S.MIN20 - 0.07, 1e9, undefined, "#f4f1ea", "#2f5f9a");
      break;
    }
    case 12: {
      put(out, cam, 90, SAILOR(0), "m0", HX + 1.0, HY, HZ - 1.0, { mode: "stand", expr: "stern", prop: ["sword", swing(t, 9)] }, t);
      put(out, cam, 91, CREW(1), "c1", HX - 0.5, HY, HZ - 0.1, { mode: "stand", expr: "dazed", prop: ["sword", swing(t, 6, 1.5)], look: Math.sin(t * 4) }, t, 1, true);
      sparks(out, t, S.SWORD, [[HX + 0.3, HY + 1.7, HZ - 0.4]], 0.4);
      board(out, "WAIT 30 MIN? NO!", HX + 0.25, HY + 2.35, HZ - 1.0, 2.1, t, S.WAIT - 0.07, 1e9, undefined, "#f4f1ea", "#c8323a");
      break;
    }
    case 13: {
      const c = capt({ side: 1, up: false });
      put(out, cam, 1, c.o, c.k, CX, CY, CZ, { mode: "stand", expr: t >= S.NIGHT2 - 0.07 ? "grin" : "smile", prop: t >= S.KEEP && t < S.COVERED + 0.6 ? "nose" : null }, t);
      board(out, "THE THEORY", CX + 0.45, CY + 2.3, CZ - 0.1, 1.5, t, S.THEORY - 0.07, 1e9, undefined, "#f4f1ea", "#2f5f9a");
      if (t >= S.DARK2 - 0.07) {
        const k = Math.min(1.15, easeOut((t - S.DARK2 + 0.07) / 0.22) * 1.05);
        out.fx.push({ key: "panelN", cw: 600, ch: 700, draw: (p) => fxEyePanel(p, "night", "NIGHT MODE"), x: CX + 1.05, y: CY + 1.5, z: CZ - 0.05, w: 0.8 * k, h: 0.933 * k });
      }
      break;
    }
    case 14: {
      const c = capt(S.patchAt(14, t)), drop = clamp01((t - S.JUMP2 - 0.05) / 0.32);
      const lit = t >= S.SUDDENLY - 0.07;
      put(out, cam, 1, c.o, c.k, HX - 1.4, HY + 1.9 * (1 - drop) ** 2, HZ + 0.5, { mode: "stand", expr: t >= S.SEE - 0.07 ? "grin" : lit ? "shock" : "nervous",
        prop: t >= S.FLIP - 0.15 && t < S.OTHER ? "nose" : null, look: lit ? 0.5 : Math.sin(t * 3) }, t);
      put(out, cam, 92, SAILOR(2), "m2", HX + 0.6, HY, HZ - 2.4, { mode: "stand", expr: lit ? "shock" : "stern", prop: ["sword", lit ? 0.2 : swing(t, 3)] }, t);
      if (lit) sparks(out, t, S.SUDDENLY, [[HX - 1.9, HY + 0.85, HZ - 2.0], [HX - 1.5, HY + 0.75, HZ - 1.9]], 0.3);
      board(out, "FLIP!", HX - 0.9, HY + 2.25, HZ + 0.3, 0.9, t, S.PATCH2 - 0.07, S.SUDDENLY - 0.1, undefined, "#f4f1ea", "#2f5f9a");
      board(out, "I CAN SEE!", HX - 1.0, HY + 2.3, HZ + 0.2, 1.4, t, S.SEE - 0.07, 1e9, undefined, "#fff3b0", "#2f8a3a");
      out.fx.push({ key: "shaft", cw: 300, ch: 900, soft: true, draw: fxShaft, x: HX - 2.6, y: HY + 1.5, z: HZ + 0.7, w: 1.5, h: 3.0 });
      break;
    }
    case 15: {
      const [ux, uy, uz] = S.STU;
      out.fx.push({ key: "panelN2", cw: 600, ch: 700, draw: (p) => fxEyePanel(p, "night", "COVERED"), x: ux - 1.05, y: uy + 2.55, z: uz - 1.6, w: 1.9, h: 2.22, yaw: 0 });
      out.fx.push({ key: "panelD2", cw: 600, ch: 700, draw: (p) => fxEyePanel(p, "day", "OPEN"), x: ux + 1.05, y: uy + 2.55, z: uz - 1.6, w: 1.9, h: 2.22, yaw: 0 });
      board(out, "EACH ON ITS OWN", ux, uy + 4.4, uz - 1.5, 3.6, t, S.EACH - 0.07, 1e9, undefined, "#f4f1ea", "#2f8a3a");
      break;
    }
    case 16: {
      const c = capt({ side: 1, up: false });
      put(out, cam, 1, c.o, c.k, CX, CY, CZ, { mode: "stand", expr: t >= S.WROTE - 0.07 ? "nervous" : "neutral", prop: "book" }, t);
      out.fx.push({ key: "log", cw: 900, ch: 600, draw: fxLog, x: CX + 0.95, y: CY + 1.55, z: CZ - 0.1, w: 0.9, h: 0.6 });
      board(out, "NEVER WRITTEN DOWN", CX + 0.35, CY + 2.3, CZ - 0.2, 1.9, t, S.WROTE - 0.07, 1e9, undefined, "#f4f1ea", "#c8323a");
      break;
    }
    case 17: {
      const [mx, my, mz] = S.MAZE, a = clamp01((t - 43.4) / 2.6), b = clamp01((t - 46.0) / 1.4);
      const x = mx + (b > 0 ? -3 * b : 0), z = mz + 4.6 - 7.6 * a;
      put(out, cam, 100, CREW(4, { patch: 1, jacket: "#3f6fb5", pants: "#3b5b9a" }), "tester", x, my, z, { mode: a > 0 && b < 1 ? "stroll" : "stand", phase: q2((t * 1.4) % 1), expr: t >= S.PLAUSIBLE - 0.07 ? "grin" : "nervous" }, t);
      put(out, cam, 101, MODERN(3), "host", mx + 3.6, my, mz + 6.6, { mode: "stand", expr: t >= S.PLAUSIBLE - 0.07 ? "laugh" : "smile", prop: "paper" }, t);
      board(out, "2007", mx - 2.4, my + 3.2, mz - 4.5, 1.8, t, S.Y2007 - 0.07, S.VERDICT - 0.1, undefined, "#f4f1ea", "#2f5f9a");
      board(out, "TV TEST", mx + 0.4, my + 3.2, mz - 4.5, 2.2, t, S.TV - 0.07, S.VERDICT - 0.1, undefined, "#f4f1ea", "#c8323a");
      board(out, "PLAUSIBLE!", mx - 1.0, my + 3.2, mz - 4.5, 3.4, t, S.PLAUSIBLE - 0.07, 1e9, undefined, "#d8f5c8", "#2f8a3a");
      break;
    }
    case 18: {
      const [sx, sy, sz] = S.SUB;
      put(out, cam, 110, SUBCREW(0), "s0", sx - 0.35, sy, sz - 1.25, { mode: "stand", expr: "stern", prop: "nose" }, t);
      put(out, cam, 111, SUBCREW(1), "s1", sx + 1.4, sy, sz - 0.3, { mode: "stand", expr: t >= S.VISION - 0.07 ? "grin" : "smile" }, t);
      put(out, cam, 112, SUBCREW(2), "s2", sx - 1.9, sy, sz - 3.0, { mode: "stand", expr: "neutral" }, t);
      board(out, "RED LIGHT", sx + 0.25, sy + 2.2, sz - 0.6, 1.4, t, S.RED - 0.07, 1e9, undefined, "#f4f1ea", "#c8323a");
      break;
    }
    case 19: {
      const [dx, , dz] = S.DHOW, dy = S.DHOW_DECK;
      put(out, cam, 120, GULF(0), "gulf0", dx, dy, dz + 0.6, { mode: "stand", expr: t >= S.BATTLE - 0.07 ? "stern" : "smile", prop: ["sword", t >= S.BATTLE - 0.07 ? 0.05 : 0.25] }, t);
      put(out, cam, 121, GULF(1), "gulf1", dx - 1.4, dy, dz - 1.6, { mode: "stand", expr: "grin" }, t);
      board(out, "REAL PIRATE", dx + 0.15, dy + 2.4, dz + 0.6, 1.3, t, S.REAL - 0.07, S.LOSE - 0.1, undefined, "#f4f1ea", "#8a3b5a");
      board(out, "LOST IN BATTLE", dx + 0.15, dy + 2.4, dz + 0.6, 1.4, t, S.LOSE - 0.07, 1e9, undefined, "#f4f1ea", "#c8323a");
      break;
    }
    case 20: {
      const c = capt(S.patchAt(20, t));
      put(out, cam, 1, c.o, c.k, CX, CY, CZ, { mode: "stand", expr: c.o.patchUp ? "grin" : "smile_closed", prop: t >= S.PATCH4 - 1.0 && t < S.PATCH4 - 0.6 ? "nose" : null }, t);
      put(out, cam, 2, CREW(0), "c0", CX - 1.5, D, CZ - 1.2, { mode: "stand", expr: "laugh" }, t);
      put(out, cam, 3, CREW(1), "c1", CX + 1.7, D, CZ - 1.8, { mode: "stand", expr: "grin", wave: 1 }, t);
      break;
    }
  }
  return out;
};
void fxShadow; void bodySide; void fxArrow; void fxCloud; void bodyFront; void drops; void rain; void wave; void splash; void fxGold; void fxBarrel;
export type { V3, SideOpts };
