// Our cast as cards in the 3D world for "The Franklin Expedition" (1845): Royal Navy sailors and officers, London
// dockers and cannery workers, 1980s scientists, Inuit hunters, modern divers, plus effect cards (boards, tins, forks,
// soap, slippers, the lead meter, the lemon bottle, snow, fish). Cards and effects live on the NOINK layer.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxContact, fxShadow, Outfit, Expr, FrontOpts, SideOpts, fxSparkle, fxBoard, fxBed, Sleeper, fxCloud, fxDog } from "./toon";
import {
  text, fxQuestion, fxBang, fxCross, fxSweat2, fxTin, fxCrate, fxFork, fxSoap, fxSlippers, fxHair, fxMeter, fxDrip, fxClock, fxSpoon, fxPaint,
  fxSkull, fxLemon, fxPower, fxTooth, fxIceMan, fxFlake, fxFish, fxBubble, fxDown, fxFog, fxPing,
} from "./fx";
import * as S from "./story";
import { FPS, SHOTS, V3, clamp01, hh, smooth } from "./story";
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


// ---------------- the Franklin cast ----------------
const PALE = ["#f0d2b4", "#e8c4a2", "#f4dcc4", "#e0b896", "#f2d0b0"];
const SAILOR = (v: number): Outfit => ({
  jacket: ["#2f3a5a", "#3a4a6e", "#2a3450", "#4a4f5a"][v % 4], pants: ["#3b3f52", "#e8e2d0", "#4a4f5a"][v % 3], boots: "#1d1b22", buttons: "#d8dce4",
  hat: "beanie", cap: ["#2f3a5a", "#c8323a", "#7a7f88", "#3f6a4a", "#d9a441"][v % 5], skin: PALE[v % 5],
  moustache: v % 4 === 1 ? "#6b4a2a" : undefined, beard: v % 5 === 3 ? "#7a5a3a" : undefined, build: v % 6 === 2 ? "stout" : undefined,
});
const OFFICER = (v: number): Outfit => ({ jacket: "#1f2a44", pants: "#1f2a44", boots: "#111114", buttons: "#e8c45a", hat: "cap", cap: "#1a1d2a",
  skin: PALE[(v + 1) % 5], moustache: v % 2 ? "#5a3a26" : undefined, beard: v % 2 ? undefined : "#8a8a8a", build: v === 0 ? "stout" : undefined });
const BARE = (o: Outfit, v: number): Outfit => ({ ...o, hat: "hair", hair: ["#6b4a2a", "#2a2228", "#a07a4a", "#8a8a8a"][v % 4] });
const CROWD = (v: number): Outfit => v % 2
  ? { jacket: ["#7a4a5a", "#3f6a8a", "#8a6a3a", "#5a7a4a"][v % 4], dress: ["#c25a7a", "#5a8fc2", "#d9a441", "#7b5ac9"][v % 4], pants: "#3b3f52", boots: "#2a201a", hat: "bonnet", skin: PALE[v % 5] }
  : { jacket: ["#3b3f52", "#5a4a3a", "#2f4a3a", "#6a3a3a"][v % 4], pants: "#2f3440", boots: "#1d1b22", hat: v % 4 === 0 ? "tophat" : "cap", cap: "#4a4f5a", skin: PALE[(v + 2) % 5], moustache: v % 3 === 0 ? "#5a3a26" : undefined };
const WORKER = (v: number): Outfit => ({ jacket: ["#7a5a3e", "#5a6a7a", "#8a6a4a", "#6a5a4a"][v % 4], pants: "#3b3f52", boots: "#2a201a", hat: "cap", cap: ["#4a4f5a", "#6a4a32"][v % 2],
  skin: PALE[(v + 3) % 5], moustache: v % 2 ? "#4a3020" : undefined, dress: v === 2 ? "#e8e2d0" : undefined });
const SCI = (v: number): Outfit => ({ jacket: ["#e8742c", "#c8323a", "#2f6fb5", "#e8b42c", "#3f8a5a"][v % 5], pants: "#2f3440", boots: "#1d1b22",
  hat: v % 2 ? "beanie" : "hair", cap: ["#c8323a", "#2f3a5a", "#e8b42c"][v % 3], hair: ["#6b4a2a", "#2a2a2a", "#a07a4a"][v % 3],
  glasses: v % 3 === 0, beard: v === 1 ? "#6b4a2a" : undefined, skin: PALE[(v + 2) % 5] });
const INUK = (v: number): Outfit => ({ jacket: ["#7a5a3e", "#8a6a48", "#6a4a32", "#9a7452"][v % 4], pants: "#4a3a2a", boots: "#5a4030", hat: "hood",
  cap: ["#8a6a48", "#7a5a3e", "#9a7a58", "#6a4a32"][v % 4], skin: ["#c8946a", "#b8845a", "#d0a078"][v % 3] });
const DIVER = (v: number): Outfit => ({ jacket: "#1d1d24", pants: "#1d1d24", boots: "#f2c230", hat: "hood", cap: "#26262e", skin: PALE[v % 5], glasses: true, buttons: "#f2c230" });

const card = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, mirror = false, rot = 0) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h: (w * ch) / cw, mirror, rot });
const big = (out: Stage, txt: string, x: number, y: number, z: number, w: number, t: number, t0: number, bg = "#f4f0e6", fg = "#c8323a") =>
  board(out, txt, x, y, z, w, t, t0, undefined, bg, fg);
const NAVY = "#1f3a6e", ICEB = "#e8f2fa";
/** falling snow in a box (centre c, half sizes) */
const snowfall = (out: Stage, t: number, c: V3, hx: number, hy: number, hz: number, n: number, w: number) => {
  for (let i = 0; i < n; i++) {
    const y = c[1] + hy - (((t * 0.35 * (0.7 + hh(i, 2) * 0.6) + hh(i, 3)) % 1) * 2 * hy);
    const x = c[0] + (hh(i, 4) - 0.5) * 2 * hx + 0.3 * hx * 0.1 * Math.sin(t * 1.3 + i);
    const z = c[2] + (hh(i, 5) - 0.5) * 2 * hz;
    out.fx.push({ key: "flake", cw: 100, ch: 100, draw: fxFlake, x, y, z, w, h: w });
  }
};
/** the 8 men in harness ahead of the hauled lifeboat (shot 6), [x, y, z] */
export const pullers = (t: number): V3[] => {
  const lead = S.marchX(t), out: V3[] = [];
  for (let i = 0; i < 8; i++) out.push([lead - Math.floor(i / 2) * 1.05 - (i % 2) * 0.3, 0.32, S.MARCH_Z + (i % 2 ? 0.55 : -0.55)]);
  return out;
};

export const stage = (id: number, f: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], t = f / FPS;
  LNAME = s.light;
  findSun(cam, SUN);
  const [DX, , DZ] = S.DOCK, [HX, , HZ] = S.HOLD, [BX, , BZ] = S.BEECHEY, [CX, , CZ] = S.CANNERY, [WX, , WZ] = S.WRECKROOM;
  const [UX, UY, UZ] = S.UNDER, [OX, , OZ] = S.BOAT, [IX, , IZ] = S.INUIT, QY = S.QY;
  switch (id) {
    case 1: { // the crew on the quay beside a mountain of tins; on "died" everyone goes cold
      const died = t >= S.DIED - 0.07;
      const men: [number, number][] = [[-1.7, 10.4], [-2.6, 11.4], [-3.5, 10.2], [2.4, 10.6], [3.3, 11.5], [4.2, 10.3], [-1.2, 12.4], [2.0, 12.6], [3.8, 12.7], [-3.0, 12.8]];
      men.forEach(([x, z], i) => {
        const o = i === 4 ? OFFICER(0) : SAILOR(i);
        put(out, cam, 10 + i, o, "h" + i, DX + x, QY + 0.01, DZ + z, { mode: "stand", expr: died ? (i % 3 ? "shock" : "dazed") : i % 2 ? "grin" : "smile", wave: !died && i % 3 === 1 ? 1 : undefined, look: -0.3 }, t);
      });
      for (let i = 0; i < 3; i++) put(out, cam, 30 + i, SAILOR(i + 11), "hb" + i, DX + [-2.6, -1.8, 2.9][i], QY + 0.01, DZ + 8.2, { mode: "stand", expr: died ? "nervous" : "neutral", prop: i === 1 ? "sack" : null }, t, 0.97);
      if (t < S.YEARS - 0.05) big(out, "129 SAILORS", DX + 0.4, QY + 3.9, DZ + 8.4, 3.4, t, 0.6, "#f4f0e6", NAVY);
      else if (!died) big(out, "FOOD FOR 3 YEARS", DX + 0.4, QY + 3.9, DZ + 8.4, 3.7, t, S.YEARS - 0.05, "#f2e3bf", "#1e7a3a");
      else big(out, "ALL OF THEM DIED", DX + 0.4, QY + 3.9, DZ + 8.4, 3.7, t, S.DIED - 0.05);
      break;
    }
    case 2: { // 1845: the quay, the crowd, both ships
      for (let i = 0; i < 22; i++) {
        const row = i % 3, x = DX - 12 + ((i * 7) % 22) * 1.05 + row * 0.4, z = DZ + 7.2 + row * 1.4 + hh(i, 4) * 0.5;
        put(out, cam, 100 + i, CROWD(i), "cr" + i, x, QY + 0.01, z, { mode: "stand", expr: i % 3 ? "grin" : "smile", wave: (i + Math.floor(t * 3)) % 2 ? 1 : undefined }, t);
      }
      for (let i = 0; i < 7; i++) put(out, cam, 140 + i, i === 3 ? OFFICER(1) : SAILOR(i + 3), "dk" + i, DX - 9 + i * 2.6, S.DECK + 0.02, DZ + 2.2 - (i % 2) * 1.6, { mode: "stand", expr: "grin", wave: (i + Math.floor(t * 3)) % 2 ? 1 : undefined }, t);
      if (t < S.EREBUS_T - 0.05) big(out, "1845", DX - 6, 13.5, DZ + 3, 7, t, S.Y1845 - 0.05, "#f2e3bf", NAVY);
      if (t >= S.EREBUS_T - 0.05 && t < S.ROUTE - 0.05) big(out, "EREBUS", DX + 1, 12.5, DZ + 3, 7, t, S.EREBUS_T - 0.05, "#f4f0e6", NAVY);
      if (t >= S.TERROR_T - 0.05 && t < S.ROUTE - 0.05) big(out, "TERROR", S.DOCK_T[0] + 6, 13.5, S.DOCK_T[2] + 2, 8, t, S.TERROR_T - 0.05, "#f4f0e6", "#c8323a");
      if (t >= S.ROUTE - 0.05) big(out, "NORTHWEST PASSAGE", DX - 8, 13, DZ + 2, 12, t, S.ROUTE - 0.05, "#f2e3bf", "#1e7a3a");
      break;
    }
    case 3: { // below deck: engine, heated cabin, books, tins
      const ppl: [number, number, number, FrontOpts][] = [[-0.85, -1.3, 0, { expr: "smile", prop: "book" }], [0.75, -1.7, 1, { expr: "grin" }], [-2.35, -2.2, 2, { expr: "smile_closed" }],
        [1.2, -3.6, 3, { expr: "grin", prop: "book" }], [-0.2, -2.9, 4, { expr: "neutral", prop: "lantern" }]];
      for (const [x, z, i, fo] of ppl) put(out, cam, 200 + i, i === 4 ? OFFICER(2) : SAILOR(i + 5), "bd" + i, HX + x, 0.02, HZ + z, { mode: "stand", ...fo }, t);
      big(out, "STEAM ENGINE", HX - 1.9, 2.1, HZ - 3.7, 1.7, t, S.STEAM - 0.05, "#f4f0e6", NAVY);
      big(out, "HEATING", HX + 0.1, 2.45, HZ - 4.3, 1.5, t, S.HEATED - 0.05, "#f2e3bf", "#c8323a");
      big(out, "1,000+ BOOKS", HX + 2.0, 2.5, HZ - 4.8, 1.6, t, S.BOOKS - 0.05, "#f4f0e6", "#6a3a8a");
      big(out, "8,000 TINS", HX + 1.85, 1.85, HZ - 1.9, 1.8, t, S.TINS - 0.05, "#f2e3bf", "#1e7a3a");
      if (t >= S.HEATED - 0.05) for (let k = 0; k < 3; k++) { const u = ((t * 0.6 + k / 3) % 1); out.fx.push({ key: "heat" + k, cw: 100, ch: 100, draw: (p) => p.arc(50, 50, 30, 18, 200, 340, 9, "#ff9a5a"), x: HX + 0.15 + 0.15 * Math.sin(k + t * 3), y: 1.1 + u * 0.8, z: HZ - 4.4, w: 0.25, h: 0.25 }); }
      break;
    }
    case 4: { // the ice closes in; winters pass; the ships freeze solid
      for (let i = 0; i < 7; i++) put(out, cam, 220 + i, SAILOR(i + 2), "ic" + i, 7.5 + (i % 4) * 1.3, 0.32, 3 + Math.floor(i / 4) * 1.8 + (i % 2) * 0.5, { mode: "stand", expr: t >= S.SOLID - 0.07 ? "nervous" : "neutral", look: -0.5 }, t);
      if (t >= S.WINTER1 - 0.3) snowfall(out, t, [24, 12, 30], 12, 9, 14, 70, 0.32);
      const lbl = t >= S.NEVER - 0.07 ? "STUCK FOR GOOD" : t >= S.SECOND - 0.07 ? "WINTER 2" : t >= S.WINTER1 - 0.07 ? "WINTER 1" : "";
      const t0 = t >= S.NEVER - 0.07 ? S.NEVER : t >= S.SECOND - 0.07 ? S.SECOND : S.WINTER1;
      if (lbl) big(out, lbl, 17, 15, -6, lbl.length > 9 ? 16 : 11, t, t0 - 0.05, "#f4f0e6", NAVY);
      break;
    }
    case 5: { // June 1847: the coffin on the ice
      const mourn: [number, number, number][] = [[7.0, 3.2, 0], [8.0, 2.9, 1], [9.0, 3.1, 2], [10.0, 2.8, 3], [11.0, 3.3, 4], [6.0, 6.3, 5], [12.3, 6.4, 6], [5.6, 4.6, 7]];
      for (const [x, z, i] of mourn) {
        const o = i === 2 ? BARE(OFFICER(1), 1) : i === 6 ? BARE(OFFICER(2), 3) : BARE(SAILOR(i + 1), i);
        put(out, cam, 240 + i, o, "fn" + i, x, 0.32, z, { mode: "stand", expr: i % 3 === 1 ? "cry" : "pained", headTilt: -6, prop: i === 6 ? "book" : null }, t);
      }
      snowfall(out, t, [9, 4, 9], 4, 3.5, 5, 30, 0.12);
      big(out, "JUNE 1847", 8.8, 4.3, 4.2, 2.6, t, S.JUNE - 0.05, "#f2e3bf", NAVY);
      if (t >= S.FRANKLIN - 0.05) big(out, "CAPT. FRANKLIN", 8.8, 3.2, 4.6, 2.8, t, S.FRANKLIN - 0.05, "#f4f0e6", "#2a2228");
      break;
    }
    case 6: { // the march south, hauling the lifeboats
      pullers(t).forEach(([x, y, z], i) => putSide(out, cam, 300 + i, SAILOR(i + 7), "m" + i, x, y, z, 1, { mode: "march", phase: q2((t * 1.1 + i * 0.37) % 1), stride: 0.45, expr: i % 3 ? "pained" : "nervous" }, t));
      const lead = S.marchX(t);
      for (let i = 0; i < 2; i++) putSide(out, cam, 310 + i, SAILOR(i + 2), "mp" + i, lead - 12.4, 0.32, S.MARCH_Z + (i ? 0.7 : -0.7), 1, { mode: "march", phase: q2((t * 1.1 + i * 0.5) % 1), stride: 0.4, expr: "pained" }, t);
      for (let i = 0; i < 12; i++) { // the second boat's crew and the stragglers further back
        const x = lead - 14 - Math.floor(i / 2) * 1.1 - (i % 2) * 0.3, z = S.MARCH_Z - 6 + (i % 2 ? 0.55 : -0.55);
        putSide(out, cam, 320 + i, i === 5 ? OFFICER(3) : SAILOR(i + 13), "m2" + i, x, 0.32, z, 1, { mode: "march", phase: q2((t * 1.1 + i * 0.29) % 1), stride: 0.42, expr: "pained" }, t);
      }
      if (f < S.F(31.6)) {
        snowfall(out, t, [lead + 1, 3, S.MARCH_Z + 4], 6, 3, 4, 40, 0.12);
        if (t >= S.N105 - 0.05) big(out, "105 MEN", lead - 3.5, 3.4, S.MARCH_Z + 0.5, 2.2, t, S.N105 - 0.05, "#f4f0e6", NAVY);
      } else big(out, "0 MADE IT HOME", lead - 2, 17, S.MARCH_Z + 4, 26, t, S.NOTONE - 0.05);
      break;
    }
    case 7: { // the lifeboat: supplies... silver forks, soap and slippers
      const un = t >= S.UNLUCKILY - 0.07, sl = t >= S.SLIPPERS - 0.07;
      const ppl: [number, number, number][] = [[-1.9, 2.4, 0], [2.0, 2.3, 1], [-0.9, -1.5, 2], [1.0, -1.6, 3], [2.9, -0.4, 4]];
      for (const [x, z, i] of ppl) put(out, cam, 340 + i, i === 3 ? OFFICER(2) : SAILOR(i + 4), "bt" + i, OX + x, 0.32, OZ + z,
        { mode: "stand", expr: sl ? (i % 2 ? "dazed" : "shock") : un ? "nervous" : t >= S.LUCKILY - 0.07 ? "grin" : "neutral", look: x > 0 ? -0.4 : 0.4 }, t);
      if (t >= S.SUPPLIES - 0.4 && t < S.UNLUCKILY - 0.07) for (const [x, k] of [[-1.3, 0], [0, 1], [1.3, 2]] as const) pop(out, "crate" + k, 300, 240, fxCrate, OX + x, 1.45, OZ + 0.2, 1.0, t, S.SUPPLIES - 0.35 + k * 0.12);
      if (t >= S.FORKS - 0.05) { for (const [dx, r] of [[-0.25, -0.25], [0, 0], [0.25, 0.25]] as const) pop(out, "fork", 160, 400, fxFork, OX - 1.3 + dx, 1.85, OZ + 0.3, 0.42, t, S.FORKS - 0.05, r); }
      if (t >= S.SOAP - 0.05) pop(out, "soap", 300, 260, fxSoap, OX, 1.75, OZ + 0.3, 0.85, t, S.SOAP - 0.05);
      if (t >= S.SLIPPERS - 0.05) pop(out, "slippers", 360, 220, fxSlippers, OX + 1.35, 1.7, OZ + 0.3, 1.0, t, S.SLIPPERS - 0.05);
      if (un) big(out, "SILVER FORKS? SOAP?", OX, 3.25, OZ, 3.0, t, S.FORKS + 0.2, "#f4f0e6", NAVY);
      break;
    }
    case 8: { // Beechey Island: three graves; the 1980s scientists thaw out three sailors
      const thaw = t >= S.THAWED - 0.07;
      const ppl: [number, number, number][] = [[-3.2, 0.9, 0], [-1.3, 1.7, 1], [1.1, 1.5, 2], [2.4, 0.4, 3], [-2.5, 2.8, 4]];
      for (const [x, z, i] of ppl) put(out, cam, 400 + i, SCI(i), "sc" + i, BX + x, 0.02, BZ + z, { mode: "stand", expr: thaw ? (i % 2 ? "shock" : "stare") : t >= S.E1980 - 0.07 ? "neutral" : "nervous", prop: i === 1 ? "paper" : i === 3 ? ["shovel", 0.3] : null }, t);
      if (t < S.E1980 - 0.05) pop(out, "q", 200, 300, fxQuestion, BX - 0.3, 2.7, BZ + 0.5, 0.5, t, S.WHY - 0.05);
      if (t >= S.E1980 - 0.05) big(out, "1980s", BX - 0.4, 3.35, BZ - 0.5, 1.9, t, S.E1980 - 0.05, "#f2e3bf", NAVY);
      if (thaw) pop(out, "iceman", 600, 300, (p) => fxIceMan(p), BX, 0.65, BZ - 0.1, 2.0, t, S.THAWED - 0.05);
      if (t >= S.THREE - 0.05) big(out, "x3", BX + 1.2, 1.75, BZ + 0.1, 0.8, t, S.THREE - 0.05, "#f4f0e6", NAVY);
      break;
    }
    case 9: { // the tent: hair sample, the lead meter
      const lead = t >= S.LEAD - 0.07, v = lead ? 0.93 : clamp01((t - S.HAIR + 0.2) / 1.0) * 0.55;
      const ppl: [number, number, number][] = [[3.4, 0.9, 0], [5.8, 0.8, 2], [4.6, -0.2, 3]];
      for (const [x, z, i] of ppl) put(out, cam, 420 + i, SCI(i), "sc" + i, BX + x, 0.02, BZ + z, { mode: "stand", expr: lead ? "shock" : "stare", look: x < 4.6 ? 0.4 : -0.4 }, t);
      card(out, "hair", 400, 300, fxHair, BX + 3.95, 1.75, BZ + 1.7, 1.0);
      card(out, "meter" + q2(v), 400, 300, (p) => fxMeter(p, q2(v)), BX + 5.2, 1.85, BZ + 1.7, 0.95);
      if (lead) big(out, "LEAD!", BX + 4.6, 2.6, BZ + 1.4, 1.3, t, S.LEAD - 0.05);
      break;
    }
    case 10: { // the cannery: tins in a rush, solder leaking in
      const k = (i: number) => q2(0.5 + 0.5 * Math.sin(t * 16 + i * 1.7));
      for (let i = 0; i < 4; i++) put(out, cam, 440 + i, WORKER(i), "wk" + i, CX - 1.5 + i, 0.02, CZ - 1.1, { mode: "stand", expr: t >= S.RUSH - 0.07 ? (i % 2 ? "nervous" : "pained") : "neutral", prop: ["hammer", k(i)] }, t);
      put(out, cam, 444, { ...WORKER(1), hat: "tophat", jacket: "#2f3440", moustache: "#2a2228" }, "boss", CX + 2.5, 0.02, CZ + 0.4, { mode: "stand", expr: "stern", wave: Math.floor(t * 4) % 2 }, t);
      card(out, "clock" + q2((t * 2) % 30), 300, 300, (p) => fxClock(p, q2((t * 2) % 30)), CX - 1.3, 3.0, CZ - 2.7, 0.75);
      if (t >= S.RUSH - 0.05 && t < S.SEALED - 0.05) big(out, "RUSH JOB!", CX, 2.75, CZ - 0.8, 1.9, t, S.RUSH - 0.05);
      if (t >= S.SEALED - 0.05) {
        card(out, "tinO", 200, 260, (p) => fxTin(p, true), CX + 0.3, 1.25, CZ + 0.6, 0.55);
        card(out, "drip" + q2((t * 1.6) % 1), 160, 300, (p) => fxDrip(p, q2((t * 1.6) % 1)), CX + 0.3, 1.85, CZ + 0.62, 0.3);
      }
      if (t >= S.LEAKED - 0.05) big(out, "LEAD IN THE FOOD", CX + 0.3, 2.35, CZ + 0.7, 1.7, t, S.LEAKED - 0.05, "#f4f0e6", "#5a5f6a");
      break;
    }
    case 11: { // the mess table: paint on every spoon
      const lick = t >= S.SPOON - 0.07 && t < S.ONCE + 0.2;
      for (let i = 0; i < 4; i++) put(out, cam, 460 + i, SAILOR(i + 9), "ms" + i, HX - 0.85 + i * 0.7, 0.02, HZ - 0.85, { mode: "sit", expr: lick ? "lick" : t >= S.POISON - 0.07 ? "shock" : "neutral" }, t);
      for (let i = 0; i < 2; i++) put(out, cam, 470 + i, SAILOR(i + 15), "mt" + i, HX + (i ? 2.1 : -1.9), 0.02, HZ - 1.6, { mode: "stand", expr: t >= S.POISON - 0.07 ? "nervous" : "smile" }, t);
      if (t >= S.PAINT - 0.05) pop(out, "paint", 300, 300, fxPaint, HX - 1.0, 1.2, HZ + 1.0, 0.55, t, S.PAINT - 0.05);
      if (t >= S.IMAGINE + 0.2) pop(out, "spoon", 400, 200, fxSpoon, HX + 0.3, 1.45, HZ + 1.2, 1.0, t, S.IMAGINE + 0.2, -0.15);
      if (t >= S.ONCE - 0.05 && t < S.YEARS3 - 0.05) big(out, "ONCE = NOTHING", HX + 0.2, 2.3, HZ + 0.6, 1.9, t, S.ONCE - 0.05, "#f4f0e6", "#1e7a3a");
      if (t >= S.YEARS3 - 0.05) big(out, "3 YEARS = POISON", HX + 0.2, 2.3, HZ + 0.6, 1.9, t, S.YEARS3 - 0.05);
      if (t >= S.POISON - 0.05) pop(out, "skull", 260, 260, fxSkull, HX + 1.05, 1.55, HZ + 1.0, 0.5, t, S.POISON - 0.05);
      break;
    }
    case 12: { // scurvy: the lemon juice fades
      const v = 1 - 0.85 * smooth((t - S.LOST + 0.3) / 1.2), cells = Math.max(1, Math.round(v * 5));
      const fog = t >= S.FOGGY - 0.07;
      const sick: Sleeper[] = [{ o: SAILOR(3), expr: "pained", seed: 3 }, { o: SAILOR(6), expr: fog ? "dazed" : "sleep", seed: 5 }];
      card(out, "bed" + (fog ? 1 : 0), 1000, 560, (p) => fxBed(p, sick, "#8a9aa8", true), HX - 0.55, 0.85, HZ + 1.2, 1.7);
      const ppl: [number, number, number, Expr][] = [[0.35, -1.3, 0, t >= S.GUMS - 0.07 ? "pained" : "nervous"], [-0.95, -2.3, 1, fog ? "dazed" : "pained"], [1.55, -1.0, 2, "nervous"]];
      for (const [x, z, i, e] of ppl) put(out, cam, 480 + i, i === 0 ? OFFICER(4) : SAILOR(i + 18), "sk" + i, HX + x, 0.02, HZ + z, { mode: "stand", expr: e }, t);
      card(out, "lemon" + q2(v), 220, 400, (p) => fxLemon(p, q2(v)), HX + 0.95, 1.45, HZ + 1.3, 0.5);
      if (t >= S.LEMON - 0.05) big(out, "LEMON JUICE", HX + 0.95, 2.6, HZ + 1.3, 1.2, t, S.LEMON - 0.05, "#f2e3bf", "#8a6a10");
      if (t >= S.LOST - 0.3) card(out, "power" + cells, 400, 200, (p) => fxPower(p, cells), HX + 0.95, 2.12, HZ + 1.3, 0.55);
      if (t >= S.SCURVY - 0.05) big(out, "SCURVY", HX - 0.45, 2.05, HZ + 1.2, 1.25, t, S.SCURVY - 0.05);
      if (t >= S.GUMS - 0.05) pop(out, "tooth", 260, 280, fxTooth, HX + 0.35, 2.35, HZ - 1.2, 0.38, t, S.GUMS - 0.05);
      if (fog) for (const [x, z, y] of [[-0.55, 1.3, 1.45], [-0.95, -2.2, 2.3], [1.55, -0.9, 2.3]] as const) card(out, "fog" + q2((t * 2) % 3), 300, 200, (p) => fxFog(p, q2((t * 2) % 3)), HX + x, y, HZ + z, 0.7);
      break;
    }
    case 13: { // the scientists still argue
      const ppl: [number, number, number, boolean][] = [[-2.5, 1.4, 0, true], [-1.6, 2.0, 2, true], [-2.1, 0.3, 4, true], [0.8, 1.9, 1, false], [1.7, 1.3, 3, false], [1.1, 0.4, 5, false]];
      for (const [x, z, i, l] of ppl) put(out, cam, 500 + i, SCI(i), "ar" + i, BX + x, 0.02, BZ + z, { mode: "stand", expr: Math.floor(t * 3 + i) % 2 ? "stern" : "shock", wave: Math.floor(t * 4 + i) % 2, look: l ? 0.6 : -0.6 }, t);
      big(out, "LEAD!", BX - 1.6, 2.75, BZ + 1.4, 1.1, t, S.ARGUE - 0.6, "#f4f0e6", "#5a5f6a");
      big(out, "SCURVY!", BX + 0.8, 2.75, BZ + 1.4, 1.25, t, S.ARGUE - 0.3, "#f2e3bf", "#c8323a");
      if (t >= S.LEADQ - 0.05) pop(out, "q", 200, 300, fxQuestion, BX - 0.4, 2.35, BZ + 1.6, 0.45, t, S.LEADQ - 0.05);
      break;
    }
    case 14: { // 2016: the wreck of Terror on the sea floor
      for (let i = 0; i < 3; i++) {
        const x = UX + 4 + i * 2.6, y = UY + 3.2 + i * 0.9 + 0.2 * Math.sin(t * 1.3 + i), z = UZ + 6 + (i % 2) * 2;
        put(out, cam, 520 + i, DIVER(i), "dv" + i, x, y, z, { mode: "stand", expr: t >= S.TERROR2 - 0.07 ? "shock" : "stare", wave: i === 1 ? 1 : undefined, look: -0.5 }, t, 1, false);
        for (let k = 0; k < 3; k++) { const u = ((t * 0.5 + k / 3 + i * 0.2) % 1); out.fx.push({ key: "bub", cw: 100, ch: 100, draw: fxBubble, x: x + 0.2 + 0.1 * Math.sin(t * 4 + k), y: y + 2.0 + u * 2.4, z, w: 0.22, h: 0.22 }); }
      }
      for (let i = 0; i < 7; i++) { const x = UX - 6 + ((t * (1 + (i % 3) * 0.3) + i * 3.1) % 18), y = UY + 2 + (i % 4) * 1.6, z = UZ + 2 + (i % 3) * 3; card(out, "fish" + (i % 3) + Math.floor(t * 6 + i) % 2, 300, 160, (p) => fxFish(p, ["#e8b42c", "#9ab8c8", "#e8742c"][i % 3], Math.floor(t * 6 + i) % 2), x, y, z, 0.8, true); }
      big(out, "2016", UX + 1, UY + 13.5, UZ + 2, 5.5, t, S.Y2016 - 0.05, "#f2e3bf", NAVY);
      if (t >= S.TERROR2 - 0.05) big(out, "HMS TERROR FOUND", UX + 1, UY + 10.2, UZ + 3, 9, t, S.TERROR2 - 0.05, "#f4f0e6", "#c8323a");
      break;
    }
    case 15: { // right where Inuit hunters had always said
      const ppl: [number, number, number][] = [[-1.4, 0.7, 0], [1.8, 0.3, 1], [-0.3, 1.9, 2], [2.4, -1.7, 3], [-2.4, -0.4, 4]];
      for (const [x, z, i] of ppl) put(out, cam, 540 + i, INUK(i), "in" + i, IX + x, 0.32, IZ + z, { mode: "stand", expr: i % 2 ? "smile_closed" : "grin", wave: i === 0 ? 1 : undefined, look: x < 0 ? 0.5 : -0.5 }, t);
      for (let k = 0; k < 2; k++) out.fx.push({ key: "dog1", cw: 600, ch: 400, draw: (p) => fxDog(p, 1), x: IX - 3.2 + k * 1.1, y: 0.32 + 0.3, z: IZ - 0.6 + k * 0.4, w: 0.9, h: 0.6, mirror: k === 1 });
      card(out, "ping" + q2((t * 1.2) % 1), 300, 300, (p) => fxPing(p, q2((t * 1.2) % 1)), IX + 0.4, 0.95, IZ - 1.2, 1.4);
      if (t >= S.INUITW - 0.05) { big(out, "INUIT KNEW", IX + 0.2, 3.25, IZ - 1.0, 2.4, t, S.INUITW - 0.05, "#f2e3bf", NAVY); pop(out, "down", 200, 300, (p) => fxDown(p), IX + 0.4, 2.1, IZ - 1.2, 0.55, t, S.INUITW + 0.1); }
      break;
    }
    case 16: { // inside Terror today: the plates still stacked on the shelves
      for (let i = 0; i < 2; i++) {
        const x = WX + [-1.0, 1.0][i], y = [0.02, 0.12][i] + 0.12 * Math.sin(t * 1.4 + i), z = WZ + [-0.5, -0.7][i];
        put(out, cam, 560 + i, DIVER(i + 2), "dw" + i, x, y, z, { mode: "stand", expr: t >= S.STACKED - 0.07 ? "grin" : "stare", wave: i === 0 && t >= S.PLATES ? 1 : undefined, look: i ? -0.5 : 0.5 }, t, 0.8, false);
        for (let k = 0; k < 2; k++) { const u = ((t * 0.5 + k / 2 + i * 0.3) % 1); out.fx.push({ key: "bub", cw: 100, ch: 100, draw: fxBubble, x: x + 0.15, y: y + 2.0 + u * 1.5, z, w: 0.15, h: 0.15 }); }
      }
      for (let i = 0; i < 3; i++) card(out, "fish" + i + Math.floor(t * 6 + i) % 2, 300, 160, (p) => fxFish(p, ["#9ab8c8", "#e8b42c", "#c8d8e0"][i], Math.floor(t * 6 + i) % 2), WX - 2 + ((t * 0.5 + i * 1.6) % 4), 2.2 + i * 0.25, WZ - 1.5 + i * 0.6, 0.45, true);
      if (t >= S.PLATES - 0.05) for (const [x, y] of [[-1.5, 1.3], [0.5, 1.95], [1.5, 1.3]] as const) pop(out, "spk", 200, 200, (p) => fxSparkle(p, 0.5), WX + x, y, WZ - 2.6, 0.35, t, S.PLATES - 0.05 + x * 0.05);
      if (t >= S.STACKED - 0.05) big(out, "STILL ON THE SHELVES", WX, 2.6, WZ - 1.6, 2.3, t, S.STACKED - 0.05, "#f2e3bf", NAVY);
      break;
    }
  }
  return out;
};
void bodySide; void bodyFront; void viewOf; void fxShadow; void fxContact; void fxBang; void fxCross; void fxSweat2; void fxTin; void fxCloud; void ICEB; void spark; void text; void THREE;
export type { V3 };
