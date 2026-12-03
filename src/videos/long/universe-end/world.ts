// The whole space of "Ways the Universe Can End" as one three.js scene: eight sets far apart (only the current shot's
// set is visible), each built once with merged geometry, plus movers posed per frame (pure function of shot + frame).
//   intro  : Earth, the Moon, the Sun, a shell of galaxies that drift apart (dark energy)
//   heat   : the coffee cup + the entropy box on the deck, a field of stars that burn out
//   crunch : the thrown ball, galaxies that fall back into one hot point; side: the DESI dome on a little moon
//   rip    : the balloon on a gas tank, the Milky Way (points) torn into pieces; side: a planet + an atom split
//   vacuum : the floating Higgs hill (ball in a dip, deep valley); side: planets + the true-vacuum bubble
//   bounce : the big spring, the universe ball that shrinks and bounces; side: Penrose's chain of aeons
//   hole   : the black hole (photon ring + accretion disk), the Sun next to a Sun-mass black hole, dead stars
//   proton : the giant atom, a planet that fades; side: Super-Kamiokande (gold tube wall, water, rubber boat)
// The crew's open deck (round, radius 4.2, top at y 0) stands at every set origin.
import * as THREE from "three";
import { Batch, V, lam, Kit } from "./build";
import { ctex, rng } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, V3, SET, SX, SIDE, SetName, clamp01, smooth, hh } from "./story";
import { paintGalaxy } from "./spacefx";
import { expandAt, starLife, crunchR, CRUNCH_C, ballAt, balloonR, ripK, bubbleR, BUBBLE_C, springK, uniR, UNI_C, chainDeckX, holeK, HOLE_C, fadeK, ATOM_C } from "./curves";

export const loadKit = () => Promise.resolve({} as Kit);

// ---------------- materials ----------------
const C = (col: string) => lam("c" + col, () => ({ color: col }));
const TEX = (key: string, map: THREE.Texture) => lam("t" + key, () => ({ map }));
const glowCache = new Map<string, THREE.MeshBasicMaterial>();
/** self-lit (no shading), k > 1 blooms */
const E = (col: string, k = 1) => {
  const key = col + k;
  let m = glowCache.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), fog: false }); glowCache.set(key, m); }
  return m;
};
const planetTex = (key: string, cols: string[], craters = 0, blobs = 0) => ctex("planet" + key, 512, 256, (g, r) => {
  const n = cols.length;
  for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % n]; const y0 = (i / 12) * 256; g.fillRect(0, y0, 512, 256 / 12 + 1); }
  for (let i = 0; i < 26; i++) { g.fillStyle = cols[(i + 1) % n]; g.beginPath(); g.ellipse(r() * 512, 20 + r() * 216, 20 + r() * 50, 6 + r() * 10, 0, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < blobs; i++) { g.fillStyle = "#4caf50"; g.beginPath(); g.ellipse(r() * 512, 40 + r() * 176, 30 + r() * 50, 18 + r() * 30, r() * 3, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < blobs; i++) { g.fillStyle = "#f4f8ff"; g.beginPath(); g.ellipse(r() * 512, 20 + r() * 216, 26 + r() * 40, 6 + r() * 6, 0, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < craters; i++) { const x = r() * 512, y = 20 + r() * 216, s = 6 + r() * 16; g.fillStyle = "rgba(40,30,70,0.35)"; g.beginPath(); g.ellipse(x, y, s, s * 0.8, 0, 0, Math.PI * 2); g.fill(); }
});
const earthTex = () => ctex("earth", 1024, 512, (g, r) => {
  g.fillStyle = "#2f7fd8"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 14; i++) { g.fillStyle = ["#58b84a", "#4caf50", "#d8c27a"][i % 3]; g.beginPath(); g.ellipse(r() * 1024, 80 + r() * 350, 40 + r() * 110, 30 + r() * 80, r() * 3, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#f4f8ff"; g.fillRect(0, 0, 1024, 34); g.fillRect(0, 478, 1024, 34);
  for (let i = 0; i < 30; i++) { g.fillStyle = "#f4f8ff"; g.beginPath(); g.ellipse(r() * 1024, 40 + r() * 430, 30 + r() * 70, 8 + r() * 10, 0, 0, Math.PI * 2); g.fill(); }
});
const galaxyTex = (hue: number) => ctex("galaxy" + hue, 512, 512, (g) => paintGalaxy(g, hue));
const galaxyMat = (hue: number) => {
  const key = "gal" + hue;
  let m = glowCache.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ map: galaxyTex(hue), alphaTest: 0.5, side: THREE.DoubleSide, color: new THREE.Color(1.5, 1.5, 1.5), fog: false }); glowCache.set(key, m); }
  return m;
};
const dotTex = () => ctex("dot", 64, 64, (g) => { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fill(); });
const coronaTex = () => ctex("corona", 512, 512, (g) => {
  g.fillStyle = "#ffd23e"; g.beginPath();
  for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, r = i % 2 ? 250 : 190; g.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); }
  g.closePath(); g.fill();
  g.fillStyle = "#ffb03a"; g.beginPath(); g.arc(256, 256, 186, 0, Math.PI * 2); g.fill();
});
const diskTex = () => ctex("accretion", 1024, 1024, (g, r) => {
  const cols = ["#ff7a2a", "#ffb03a", "#ffe36a", "#ff5a6a", "#ffd23e"];
  for (let i = 0; i < 9; i++) { g.strokeStyle = cols[i % 5]; g.lineWidth = 34; g.beginPath(); g.arc(512, 512, 240 + i * 30, 0, Math.PI * 2); g.stroke(); }
  for (let i = 0; i < 60; i++) { g.strokeStyle = cols[(i + 2) % 5]; g.lineWidth = 10 + r() * 14; const rr = 250 + r() * 250, a = r() * 6.28; g.beginPath(); g.arc(512, 512, rr, a, a + 0.4 + r() * 0.8); g.stroke(); }
});
const pmtTex = () => ctex("pmt", 512, 512, (g) => {
  g.fillStyle = "#1a1d3a"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const cx = 32 + x * 64, cy = 32 + y * 64;
    g.fillStyle = "#8a6a1a"; g.beginPath(); g.arc(cx, cy, 27, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#e8b83a"; g.beginPath(); g.arc(cx, cy, 23, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff0b0"; g.beginPath(); g.arc(cx - 7, cy - 8, 7, 0, Math.PI * 2); g.fill();
  }
});
const gridTex = () => ctex("higgsGrid", 512, 512, (g) => {
  g.fillStyle = "#2fa89a"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#7ff0d8"; g.lineWidth = 10;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
});
const waterTex = () => ctex("tankWater", 512, 512, (g, r) => {
  g.fillStyle = "#1f86b8"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#7fd8f0"; g.lineWidth = 6;
  for (let i = 0; i < 40; i++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 20, y - 8, x + 40, y); g.stroke(); }
});

// ---------------- sky: gradient + crisp cartoon nebula bands + procedural stars ----------------
const SKY_VS = "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const SKY_FS = /* glsl */ `
uniform vec3 cA, cB, cN1, cN2, cStar; uniform float seed;
varying vec3 vP;
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * vn(p); p *= 2.03; a *= 0.5; } return s; }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + seed) * 43758.5453); }
vec3 stars(vec3 d, float sc, float dens, vec3 c){
  float lon = atan(d.z, d.x), lat = asin(clamp(d.y, -1.0, 1.0));
  vec2 g = vec2(lon * cos(lat), lat) * sc, id = floor(g), f = fract(g) - 0.5;
  float r = h2(id);
  if (r < dens) return c;
  vec2 o = (vec2(h2(id + 3.1), h2(id + 7.7)) - 0.5) * 0.5;
  float rad = mix(0.06, 0.15, h2(id + 1.3)), dd = length(f - o), w = fwidth(dd);
  float a = 1.0 - smoothstep(rad - w, rad + w, dd);
  vec3 sc2 = mix(cStar, vec3(0.75, 0.85, 1.4), step(0.5, h2(id + 9.1)));
  return mix(c, sc2, a);
}
void main(){
  vec3 d = normalize(vP);
  vec3 c = mix(cA, cB, smoothstep(-0.7, 0.9, d.y));
  float n = fbm(d * 2.2 + seed), n2 = fbm(d * 3.1 + 7.0 + seed);
  float w1 = fwidth(n) * 1.5, w2 = fwidth(n2) * 1.5;
  c = mix(c, cN1, (smoothstep(0.56 - w1, 0.56 + w1, n) * 0.45 + smoothstep(0.66 - w1, 0.66 + w1, n) * 0.3));
  c = mix(c, cN2, (smoothstep(0.6 - w2, 0.6 + w2, n2) * 0.4 + smoothstep(0.7 - w2, 0.7 + w2, n2) * 0.3));
  c = stars(d, 70.0, 0.86, c);
  c = stars(d, 170.0, 0.9, c);
  gl_FragColor = vec4(c, 1.0);
}`;
/** per-set sky: [bottom, top, nebula 1, nebula 2], on-screen targets */
const SKIES: Record<SetName, [string, string, string, string]> = {
  intro: ["#0e1440", "#221b58", "#3b2f86", "#1f5a8a"],
  heat: ["#0b1532", "#16295a", "#2c4f8c", "#4a6aa8"],
  crunch: ["#1c1034", "#3a1a44", "#7a3054", "#9a5a2e"],
  rip: ["#1c0c26", "#3c1032", "#8a2244", "#5a2a82"],
  vacuum: ["#08202c", "#103244", "#1f7a7a", "#3a4a9a"],
  bounce: ["#101a34", "#1e2652", "#2f8a5a", "#7a3a9a"],
  hole: ["#0b0822", "#1c1240", "#4a2a7a", "#8a3a6a"],
  proton: ["#0a1432", "#152c5c", "#2a5aa0", "#6a3a9a"],
};
/** per-shot sun direction overrides, camera-relative degrees (default: LIGHTS.space az/el) */
const SUN_SHOT: Partial<Record<SetName, { az: number; el: number }>> = { intro: { az: 120, el: 30 }, hole: { az: 40, el: 25 }, proton: { az: 60, el: 50 } };

type Mover = { set: SetName; pose: (t: number, id: number, cam: THREE.PerspectiveCamera) => void };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private sets = new Map<SetName, THREE.Group>();
  private movers: Mover[] = [];
  private sunCache = new Map<number, THREE.Vector3>();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() }, cN1: { value: new THREE.Color() }, cN2: { value: new THREE.Color() },
        cStar: { value: new THREE.Color(1.3, 1.25, 1.1) }, seed: { value: 0 } },
      vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 64, 32), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#9aa4ff", "#3a2a5a", 0.5);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    for (const name of Object.keys(SET) as SetName[]) {
      const g = new THREE.Group(); g.position.set(SX(SET[name]), 0, 0); g.visible = false;
      this.sets.set(name, g); R.add(g);
    }
    this.buildIntro(); this.buildHeat(); this.buildCrunch(); this.buildRip(); this.buildVacuum(); this.buildBounce(); this.buildHole(); this.buildProton();
  }
  private G(name: SetName) { return this.sets.get(name)!; }
  private mesh(set: SetName, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = shadow;
    this.G(set).add(m); return m;
  }
  private mover(set: SetName, pose: Mover["pose"]) { this.movers.push({ set, pose }); }

  // ---- the crew's deck: a round saucer with an orange rim, console, antenna, glowing thrusters ----
  private deck(b: Batch, x: number, z: number, y = 0) {
    b.add(new THREE.CylinderGeometry(4.2, 4.2, 0.3, 48).translate(x, y - 0.15, z), C("#c9cce2"));
    b.add(new THREE.CylinderGeometry(4.25, 3.7, 0.35, 48).translate(x, y - 0.47, z), C("#f08a2c"));
    b.add(new THREE.SphereGeometry(3.7, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.45, 1).translate(x, y - 0.64, z), C("#5a6088"));
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; b.add(new THREE.BoxGeometry(0.5, 0.06, 0.12).rotateY(-a).translate(x + Math.cos(a) * 3.7, y + 0.02, z + Math.sin(a) * 3.7), C("#b6b8cc")); }
    // console at the back, antenna mast with a ball
    b.add(new THREE.BoxGeometry(1.8, 0.9, 0.7).translate(x - 0.6, y + 0.45, z - 3.0), C("#6a74b0"));
    b.add(new THREE.BoxGeometry(1.5, 0.3, 0.5).rotateX(-0.5).translate(x - 0.6, y + 0.98, z - 2.85), C("#2a2f5a"));
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8).translate(x + 2.6, y + 1.3, z - 2.4), C("#b6b8cc"));
    b.add(new THREE.SphereGeometry(0.14, 12, 8).translate(x + 2.6, y + 2.65, z - 2.4), E("#ff5a6a", 2.2));
    b.add(new THREE.SphereGeometry(0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).translate(x + 2.4, y, z - 1.4), C("#8fd8f0"));
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5;
      b.add(new THREE.CylinderGeometry(0.35, 0.45, 0.5, 16).translate(x + Math.cos(a) * 2.2, y - 0.95, z + Math.sin(a) * 2.2), C("#3a3f62"));
      b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 16).translate(x + Math.cos(a) * 2.2, y - 1.22, z + Math.sin(a) * 2.2), E("#7fd8ff", 2.4)); }
  }
  /** a shell of galaxy cards around c (radii r0..r1), returns the meshes with their unit directions */
  private galaxies(set: SetName, c: V3, n: number, r0: number, r1: number, seed: number) {
    const r = rng(seed), out: { m: THREE.Mesh; d: THREE.Vector3; r: number }[] = [];
    for (let i = 0; i < n; i++) {
      const d = new THREE.Vector3(r() * 2 - 1, (r() * 2 - 1) * 0.6, r() * 2 - 1).normalize();
      if (d.z > 0.55) d.z = -d.z;
      const rad = r0 + r() * (r1 - r0), s = 4 + r() * 7;
      const m = this.mesh(set, new THREE.PlaneGeometry(s, s), galaxyMat(i % 4), 0, 0, 0, false);
      m.rotation.set(r() * 3, r() * 3, r() * 3); m.layers.set(NOINK);
      m.position.set(c[0] + d.x * rad, c[1] + d.y * rad, c[2] + d.z * rad);
      out.push({ m, d, r: rad });
    }
    return out;
  }
  private glowStar(set: SetName, x: number, y: number, z: number, r: number, col = "#ffd23e") {
    this.mesh(set, new THREE.SphereGeometry(r, 32, 16), E(col, 2.0), x, y, z, false);
    const cor = new THREE.Mesh(new THREE.PlaneGeometry(r * 3.2, r * 3.2), new THREE.MeshBasicMaterial({ map: coronaTex(), alphaTest: 0.5, color: new THREE.Color(1.6, 1.3, 0.8), fog: false }));
    cor.position.set(x, y, z); cor.layers.set(NOINK); cor.renderOrder = -0.5; this.G(set).add(cor);
    this.mover(set, (_t, _id, cam) => { cor.quaternion.copy(cam.quaternion); });
    return cor;
  }

  private buildIntro() {
    const b = new Batch();
    this.deck(b, 0, 0);
    b.build(this.G("intro"));
    const earth = this.mesh("intro", new THREE.SphereGeometry(24, 64, 32), TEX("earth", earthTex()), -38, -16, -70);
    this.mesh("intro", new THREE.SphereGeometry(3, 32, 16), TEX("moon", planetTex("moon", ["#b8b4c8", "#a8a4bc", "#c4c0d4"], 30)), 22, 12, -60);
    this.mesh("intro", new THREE.SphereGeometry(5, 32, 16), TEX("ringed", planetTex("ringed", ["#e8b86a", "#d89a4a", "#f2d08a"])), 60, 26, -130);
    this.mesh("intro", new THREE.RingGeometry(7, 10, 48), C("#c8a8e8"), 60, 26, -130).rotation.set(-1.2, 0.3, 0);
    this.glowStar("intro", -120, 60, -260, 12);
    const gal = this.galaxies("intro", [0, 6, -150], 46, 60, 200, 7);
    this.mover("intro", (t) => {
      earth.rotation.y = t * 0.02;
      const e = expandAt(t);
      for (const g of gal) g.m.position.set(g.d.x * g.r * e, 6 + g.d.y * g.r * e, -150 + g.d.z * g.r * e);
    });
  }
  private buildHeat() {
    const b = new Batch(), set = "heat" as const;
    this.deck(b, 0, 0);
    // the coffee cup (big cartoon cup on a little stand) at x 1.6
    b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 20).translate(1.6, 0.25, -0.3), C("#6a74b0"));
    b.add(new THREE.CylinderGeometry(0.46, 0.36, 0.7, 28, 1, true).translate(1.6, 0.85, -0.3), C("#f4f0e6"));
    b.add(new THREE.CircleGeometry(0.44, 28).rotateX(-Math.PI / 2).translate(1.6, 1.12, -0.3), C("#6b3b1e"));
    b.add(new THREE.TorusGeometry(0.2, 0.05, 8, 20, Math.PI).rotateZ(-Math.PI / 2).translate(2.04, 0.88, -0.3), C("#f4f0e6"));
    // the entropy box: a frame on a plate at x -1.6
    const fx0 = -2.6, fx1 = -0.6, fz0 = -1.3, fz1 = 0.0, fy0 = 0.1, fy1 = 1.2, bar = C("#3a3f62");
    b.add(new THREE.BoxGeometry(2.2, 0.1, 1.5).translate((fx0 + fx1) / 2, 0.05, (fz0 + fz1) / 2), C("#8a90c0"));
    for (const x of [fx0, fx1]) for (const z of [fz0, fz1]) b.add(new THREE.BoxGeometry(0.05, fy1 - fy0, 0.05).translate(x, (fy0 + fy1) / 2, z), bar);
    for (const y of [fy1]) for (const z of [fz0, fz1]) b.add(new THREE.BoxGeometry(fx1 - fx0, 0.05, 0.05).translate((fx0 + fx1) / 2, y, z), bar);
    for (const y of [fy1]) for (const x of [fx0, fx1]) b.add(new THREE.BoxGeometry(0.05, 0.05, fz1 - fz0).translate(x, y, (fz0 + fz1) / 2), bar);
    b.build(this.G(set));
    const balls: { m: THREE.Mesh; a: V3; z: V3 }[] = [];
    const r = rng(11);
    for (let i = 0; i < 32; i++) {
      const red = i < 16, k = i % 16, col = k % 4, row = Math.floor(k / 4) % 2, lay = Math.floor(k / 8);
      const a: V3 = [(red ? fx0 + 0.2 : (fx0 + fx1) / 2 + 0.2) + col * 0.21, 0.24 + lay * 0.24, fz0 + 0.35 + row * 0.5];
      const z: V3 = [fx0 + 0.2 + r() * 1.6, 0.24 + r() * 0.5, fz0 + 0.25 + r() * 0.8];
      balls.push({ m: this.mesh(set, new THREE.SphereGeometry(0.11, 16, 10), C(red ? "#e0453c" : "#3f8fe8"), ...a), a, z });
    }
    // the star field that burns out
    const stars: THREE.Mesh[] = [], sr = rng(5);
    for (let i = 0; i < 26; i++) {
      const m = this.mesh(set, new THREE.SphereGeometry(1.4 + sr() * 2.6, 24, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(), fog: false }),
        (sr() * 2 - 1) * 70, 2 + sr() * 30, -40 - sr() * 70, false);
      stars.push(m);
    }
    this.mover(set, (t) => {
      const mix = smooth((t - 64.8) / 9.0);
      for (const bl of balls) bl.m.position.set(bl.a[0] + (bl.z[0] - bl.a[0]) * mix, bl.a[1] + (bl.z[1] - bl.a[1]) * mix + Math.abs(Math.sin(t * 6 + bl.a[0] * 9)) * 0.05 * (mix > 0 && mix < 1 ? 1 : 0), bl.a[2] + (bl.z[2] - bl.a[2]) * mix);
      stars.forEach((m, i) => {
        const L = starLife(t, i), mat = m.material as THREE.MeshBasicMaterial;
        // yellow-white (2.2) -> red (1.6) -> dark ember
        if (L > 0.5) mat.color.setRGB(2.2, 1.7 + 0.2 * (L - 0.5), 0.7).multiplyScalar(0.6 + 0.4 * L);
        else mat.color.setRGB(0.12 + 1.6 * L * 2 * 0.6, 0.08 + 0.4 * L, 0.12 + 0.2 * L);
        m.scale.setScalar(0.55 + 0.45 * Math.max(L, 0.2));
      });
    });
  }
  private buildCrunch() {
    const b = new Batch(), set = "crunch" as const;
    this.deck(b, 0, 0);
    // the DESI side station: a little moon with the telescope dome
    b.add(new THREE.SphereGeometry(40, 48, 24).translate(SIDE, -40, -4), TEX("rockmoon", planetTex("rockmoon", ["#a89ab8", "#9a8cae", "#b6a8c4"], 60)));
    b.add(new THREE.CylinderGeometry(3, 3, 2.6, 32).translate(SIDE, 1.2, -6), C("#eceaf4"));
    b.add(new THREE.SphereGeometry(3.05, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).translate(SIDE, 2.5, -6), C("#f4f4fa"));
    b.add(new THREE.BoxGeometry(1.1, 2.6, 0.6).rotateX(-0.45).translate(SIDE, 4.2, -3.6), C("#2a2f5a"));
    b.add(new THREE.CylinderGeometry(0.45, 0.55, 3.2, 16).rotateX(-0.9).translate(SIDE, 5.0, -3.6), C("#8a90c0"));
    b.add(new THREE.BoxGeometry(1.4, 0.9, 0.12).translate(SIDE, 1.0, -2.95), C("#3a3f62"));
    for (let i = 0; i < 14; i++) { const a = i * 2.4, d = 8 + (i * 7) % 10; b.add(new THREE.DodecahedronGeometry(0.4 + (i % 3) * 0.3).translate(SIDE + Math.cos(a) * d, 0.1, -4 + Math.sin(a) * d * 0.6), C("#8a7c9e")); }
    b.add(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8).translate(SIDE + 5, 1.1, -3), C("#b6b8cc"));
    b.add(new THREE.SphereGeometry(0.9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.4).rotateX(-0.9).translate(SIDE + 5, 2.3, -3), C("#eceaf4"));
    b.build(this.G(set));
    const ball = this.mesh(set, new THREE.SphereGeometry(0.28, 20, 12), C("#ff5a3c"));
    const gal = this.galaxies(set, CRUNCH_C, 60, 1, 1, 21);
    const hot = this.mesh(set, new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 1.2), fog: false }), ...CRUNCH_C, false);
    this.mover(set, (t) => {
      ball.position.set(...ballAt(t)); ball.visible = t < 104.9;
      const R = crunchR(t), spin = t * 0.05;
      gal.forEach((g, i) => {
        const rr = R * (0.55 + 0.45 * hh(i, 3)), c = Math.cos(spin), s = Math.sin(spin);
        const dx = g.d.x * c - g.d.z * s, dz = g.d.x * s + g.d.z * c;
        g.m.position.set(CRUNCH_C[0] + dx * rr, CRUNCH_C[1] + g.d.y * rr, CRUNCH_C[2] + dz * rr);
        g.m.scale.setScalar(R > 6 ? 1 : Math.max(0.05, R / 6));
      });
      const heat = R < 14 ? (14 - R) / 14 : 0;
      hot.visible = heat > 0; hot.scale.setScalar(0.3 + 3.2 * heat);
    });
  }
  private buildRip() {
    const b = new Batch(), set = "rip" as const;
    this.deck(b, 0, 0);
    this.deck(b, SIDE, 5);
    // gas tank for the balloon
    b.add(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 20).translate(1.4, 0.45, -0.6), C("#5ab4f0"));
    b.add(new THREE.SphereGeometry(0.28, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).translate(1.4, 0.9, -0.6), C("#5ab4f0"));
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8).translate(1.4, 1.15, -0.6), C("#3a3f62"));
    b.build(this.G(set));
    const balloon = this.mesh(set, new THREE.SphereGeometry(1, 32, 20), TEX("balloon", planetTex("balloon", ["#ff7ab0", "#ff8cbc", "#ff6aa4"], 0, 0)), 1.4, 1.6, -0.6);
    // the Milky Way: a points spiral in 12 sectors
    const N = 2600, pos = new Float32Array(N * 3), base = new Float32Array(N * 3), col = new Float32Array(N * 3), sec = new Uint8Array(N), r = rng(31);
    const M = new THREE.Vector3(0, 6, -45);
    for (let i = 0; i < N; i++) {
      const arm = i % 2, u = Math.pow(r(), 0.7), a = arm * Math.PI + u * 5.0 + (r() - 0.5) * 0.5, rad = 1 + u * 17;
      const x = Math.cos(a) * rad, y = (r() - 0.5) * 0.8 * (1 - u), z = Math.sin(a) * rad;
      base[i * 3] = x; base[i * 3 + 1] = y; base[i * 3 + 2] = z;
      sec[i] = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 12) % 12;
      const c = u < 0.2 ? [1.8, 1.6, 1.0] : [[1.2, 1.4, 1.9], [1.8, 1.2, 1.5], [1.6, 1.6, 1.7]][i % 3];
      col.set(c, i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.55, map: dotTex(), alphaTest: 0.5, vertexColors: true, fog: false }));
    pts.position.copy(M); pts.rotation.set(1.05, 0, 0.25); pts.layers.set(NOINK); pts.frustumCulled = false; this.G(set).add(pts);
    const others = this.galaxies(set, [0, 6, -45], 26, 40, 110, 41);
    // the planet and the atom that split (side station)
    const half = (s: number) => { const m = this.mesh(set, new THREE.SphereGeometry(3, 32, 16, s > 0 ? 0 : Math.PI, Math.PI), TEX("ripPlanet", planetTex("ripPlanet", ["#6ac0a0", "#4aa088", "#8ad8b8"], 0, 8)), SIDE - 5, 3.5, -6); return m; };
    const halves = [half(1), half(-1)];
    const caps = halves.map((h) => { const c = new THREE.Mesh(new THREE.CircleGeometry(3, 32), C("#e0703c")); c.rotation.y = Math.PI / 2; h.add(c); return c; });
    caps[1].rotation.y = -Math.PI / 2;
    const atom = new THREE.Group(); atom.position.set(SIDE + 5, 3.5, -6); this.G(set).add(atom);
    const nuc: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 10), C(i % 2 ? "#e0453c" : "#b8b4c8")); m.castShadow = true; atom.add(m); nuc.push(m); }
    const rings = [0, 1, 2].map((k) => { const m = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.05, 8, 64), C("#7fd8ff")); m.rotation.set(k * 1.0 + 0.4, k * 0.7, 0); atom.add(m); return m; });
    this.mover(set, (t) => {
      const br = balloonR(t); balloon.visible = br > 0; balloon.scale.setScalar(Math.max(br, 0.01)); balloon.position.y = 1.2 + br;
      const k = ripK(t), arr = geo.attributes.position.array as Float32Array, spin = t * 0.08;
      for (let i = 0; i < N; i++) {
        const sa = ((sec[i] + 0.5) / 12) * Math.PI * 2 - Math.PI, push = k * (8 + 10 * hh(sec[i], 2)) * (1 + 0.3 * hh(i, 5));
        let x = base[i * 3] + Math.cos(sa) * push, z = base[i * 3 + 2] + Math.sin(sa) * push;
        const c = Math.cos(spin), s = Math.sin(spin);
        [x, z] = [x * c - z * s, x * s + z * c];
        arr[i * 3] = x; arr[i * 3 + 1] = base[i * 3 + 1] + (hh(sec[i], 7) - 0.5) * push * 0.6; arr[i * 3 + 2] = z;
      }
      geo.attributes.position.needsUpdate = true;
      const e = t >= 162.2 && t < 369 ? Math.exp(0.09 * (t - 162.2)) : t >= 376.7 ? Math.exp(0.09 * (t - 376.7)) : 1;
      for (const g of others) g.m.position.set(g.d.x * g.r * e, 6 + g.d.y * g.r * e, -45 + g.d.z * g.r * e);
      const sp = smooth((t - 169.5) / 1.4) * 2.6;
      halves[0].position.x = SIDE - 5 + sp; halves[1].position.x = SIDE - 5 - sp;
      halves[0].rotation.z = -sp * 0.12; halves[1].rotation.z = sp * 0.12;
      const ap = smooth((t - 170.4) / 1.2) * 2.4;
      nuc.forEach((m, i) => { const a = (i / 6) * Math.PI * 2; m.position.set(Math.cos(a) * (0.5 + ap), Math.sin(a) * (0.5 + ap), (i % 2 - 0.5) * 0.5); });
      rings.forEach((m, i) => { m.scale.setScalar(1 + ap * 0.5); m.position.set((i - 1) * ap * 1.4, (i % 2 ? 1 : -1) * ap, 0); m.rotation.z = t * 0.8 + i; });
    });
  }
  private buildVacuum() {
    const b = new Batch(), set = "vacuum" as const;
    this.deck(b, 0, 2);
    this.deck(b, SIDE + 1, 10);
    // the floating Higgs hill: a dip on the slope (our vacuum), the deep valley (true vacuum)
    const prof = new THREE.SplineCurve([[-26, 10], [-16, 9.2], [-10, 6.6], [-7.2, 4.7], [-5.5, 4.3], [-3.8, 4.7], [-2.6, 4.9], [-0.5, 3.2],
      [3, -0.5], [7, -3.0], [11, -3.6], [14.5, -3.0], [18, -0.2], [26, 3.5]].map(([x, y]) => new THREE.Vector2(x, y)));
    const top = prof.getPoints(120);
    const shape = new THREE.Shape([...top, new THREE.Vector2(26, -9), new THREE.Vector2(14, -14), new THREE.Vector2(-6, -13), new THREE.Vector2(-26, -8)]);
    const hill = new THREE.ExtrudeGeometry(shape, { depth: 14, bevelEnabled: false, curveSegments: 4 });
    const uv = hill.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
    hill.translate(0, 0, -24);
    const grid = gridTex(); grid.wrapS = grid.wrapT = THREE.RepeatWrapping;
    b.add(hill, TEX("grid", grid));
    b.add(new THREE.ConeGeometry(8, 7, 7).rotateX(Math.PI).translate(0, -15, -17), C("#4a3a6a"));
    // planets around the bubble station
    const pr = rng(9);
    for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(2 + pr() * 3, 32, 16).translate(SIDE - 24 + i * 12, 4 + pr() * 10, -34 - pr() * 26),
      TEX("vplanet" + (i % 3), planetTex("vplanet" + (i % 3), [["#f2a05a", "#e0804a", "#ffc07a"], ["#8a7ae8", "#6a5ac8", "#a89af8"], ["#5ac8a0", "#3aa888", "#7ae8c0"]][i % 3], 10)));
    b.build(this.G(set));
    const ball = this.mesh(set, new THREE.SphereGeometry(1.5, 32, 20), C("#ffd23e"), -5.5, 5.8, -17);
    const bubMat = new THREE.ShaderMaterial({
      uniforms: {}, fog: false,
      vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
      fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - max(dot(vN, vV), 0.0); float band = step(0.5, fract(f * 7.0)); vec3 c = mix(vec3(0.42, 0.22, 1.0), vec3(0.62, 0.36, 1.35), band); c = mix(c, vec3(1.6, 2.4, 2.6), step(0.72, f)); gl_FragColor = vec4(c, 1.0); }",
    });
    const bubble = this.mesh(set, new THREE.SphereGeometry(1, 64, 32), bubMat, ...BUBBLE_C, false);
    this.mover(set, (t) => {
      const w = t >= 202.8 && t < 207.9 ? Math.sin(t * 7) * 0.12 * Math.sin(((t - 202.8) / 5.1) * Math.PI) : 0;
      ball.position.set(-5.5 + w, 5.8 + Math.abs(w) * 0.2, -17);
      const r = bubbleR(t); bubble.visible = r > 0.05; bubble.scale.setScalar(Math.max(r, 0.05));
    });
  }
  private buildBounce() {
    const b = new Batch(), set = "bounce" as const;
    this.deck(b, 0, 0);
    // chain of aeons: universe balls linked by rings
    for (let i = 0; i < 8; i++) {
      const x = SIDE - 6 + i * 14;
      b.add(new THREE.SphereGeometry(3.6, 32, 16).translate(x, 6, -6), TEX("aeon" + (i % 4), ctex("aeonT" + (i % 4), 512, 512, (g) => { g.fillStyle = ["#2a2f7a", "#3a1f6a", "#1f4a6a", "#4a1f5a"][i % 4]; g.fillRect(0, 0, 512, 512); paintGalaxy(g, i % 4); })));
      if (i < 7) b.add(new THREE.TorusGeometry(1.6, 0.35, 10, 32).rotateY(i % 2 ? Math.PI / 2 : 0).translate(x + 7, 6, -6), C("#ffd23e"));
    }
    b.build(this.G(set));
    // the spring (helix tube) on a base plate, top plate rides with it
    const spring = new THREE.Group(); spring.position.set(1.7, 0, -0.6); this.G(set).add(spring);
    const helix = new THREE.CatmullRomCurve3(Array.from({ length: 7 * 24 + 1 }, (_, i) => { const u = i / (7 * 24), a = u * Math.PI * 2 * 7; return new THREE.Vector3(Math.cos(a) * 0.42, 0.12 + u * 1.9, Math.sin(a) * 0.42); }));
    const coil = new THREE.Mesh(new THREE.TubeGeometry(helix, 400, 0.06, 8, false), C("#4fbf5a")); coil.castShadow = true; spring.add(coil);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 24), C("#e0453c")); plate.castShadow = true; this.G(set).add(plate);
    this.mesh(set, new THREE.CylinderGeometry(0.6, 0.6, 0.12, 24), C("#3a3f62"), 1.7, 0.06, -0.6);
    // the deck that travels along the chain of aeons
    const travel = new THREE.Group(); this.G(set).add(travel);
    { const tb = new Batch(); this.deck(tb, 0, 6); tb.build(travel); }
    // the universe ball + its bang flash
    const uni = this.mesh(set, new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ map: ctex("uniT", 512, 512, (g) => { g.fillStyle = "#3a2a8a"; g.fillRect(0, 0, 512, 512); paintGalaxy(g, 1); }), color: new THREE.Color(1.3, 1.3, 1.3), fog: false }), ...UNI_C);
    const bang = this.mesh(set, new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.6, 1.8), fog: false }), ...UNI_C, false);
    this.mover(set, (t) => {
      travel.position.x = chainDeckX(t);
      const k = springK(t); coil.scale.y = k; plate.position.set(1.7, 0.12 + 1.92 * k, -0.6);
      const r = uniR(t); uni.scale.setScalar(r); uni.rotation.y = t * 0.3;
      const tb = t >= 369 ? 241.6 + (t - 382.8) : t, fl = tb >= 242.2 && tb < 243.3 ? 1 - (tb - 242.2) / 1.1 : 0;
      bang.visible = fl > 0; bang.scale.setScalar(1 + 6 * (1 - fl));
    });
  }
  private buildHole() {
    const b = new Batch(), set = "hole" as const;
    this.deck(b, 0, 0);
    // dead stars: dark embers scattered around
    const r = rng(17);
    for (let i = 0; i < 16; i++) b.add(new THREE.SphereGeometry(0.8 + r() * 1.8, 20, 10).translate((r() * 2 - 1) * 60, 2 + r() * 28, -30 - r() * 60), C(["#3a3346", "#4a3a3a", "#2e2a40"][i % 3]));
    b.build(this.G(set));
    const hole = new THREE.Group(); hole.position.set(...HOLE_C); this.G(set).add(hole);
    hole.add(new THREE.Mesh(new THREE.SphereGeometry(5, 48, 24), new THREE.MeshBasicMaterial({ color: "#05030a", fog: false })));
    const ringM = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.28, 12, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.9, 0.9), fog: false }));
    hole.add(ringM);
    const disk = new THREE.Mesh(new THREE.RingGeometry(6.5, 17, 96, 1), new THREE.MeshBasicMaterial({ map: diskTex(), alphaTest: 0.5, side: THREE.DoubleSide, color: new THREE.Color(1.7, 1.5, 1.4), fog: false }));
    const ruv = disk.geometry.attributes.uv as THREE.BufferAttribute, rp = disk.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ruv.count; i++) ruv.setXY(i, 0.5 + rp.getX(i) / 36, 0.5 + rp.getY(i) / 36);
    const tilt = new THREE.Group(); tilt.rotation.set(-1.32, 0, 0.12); tilt.add(disk); hole.add(tilt);
    // the Sun next to a black hole of the same mass (shot at 283.9)
    this.glowStar(set, -42, 8, -50, 5);
    const mini = new THREE.Group(); mini.position.set(-26, 8, -50); this.G(set).add(mini);
    mini.add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 12), new THREE.MeshBasicMaterial({ color: "#05030a", fog: false })));
    const miniDisk = new THREE.Mesh(new THREE.RingGeometry(0.9, 2.3, 48), new THREE.MeshBasicMaterial({ map: diskTex(), alphaTest: 0.5, side: THREE.DoubleSide, color: new THREE.Color(1.7, 1.5, 1.4), fog: false }));
    const mt = new THREE.Group(); mt.rotation.set(-1.25, 0, 0.1); mt.add(miniDisk); mini.add(mt);
    const smalls = [[-30, 14, -70, 0.5], [34, 12, -66, 0.6], [22, 20, -90, 0.45]].map(([x, y, z, s]) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); this.G(set).add(g);
      g.add(new THREE.Mesh(new THREE.SphereGeometry(5, 32, 16), new THREE.MeshBasicMaterial({ color: "#05030a", fog: false })));
      const d = new THREE.Mesh(new THREE.RingGeometry(6.5, 15, 64), disk.material); const tt = new THREE.Group(); tt.rotation.set(-1.2, 0.4, 0); tt.add(d); g.add(tt);
      return g;
    });
    this.mover(set, (t, _id, cam) => {
      disk.rotation.z = -t * 0.35; miniDisk.rotation.z = -t * 0.5;
      ringM.quaternion.copy(cam.quaternion).premultiply(hole.quaternion.clone().invert());
      hole.scale.setScalar(holeK(t));
      for (const g of smalls) g.visible = t >= 296.5;
    });
  }
  private buildProton() {
    const b = new Batch(), set = "proton" as const;
    this.deck(b, 0, 0);
    // Super-Kamiokande (side): an open-front tank lined with golden tubes, water, a rubber boat
    const tank = new THREE.CylinderGeometry(18, 18, 24, 64, 1, true).translate(SIDE, 10, -6);
    const uv = tank.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 14, uv.getY(i) * 3);
    const pm = pmtTex(); pm.wrapS = pm.wrapT = THREE.RepeatWrapping;
    const tankMat = lam("pmtWall", () => ({ map: pm, side: THREE.BackSide }));
    b.add(tank, tankMat);
    const wt = waterTex(); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(6, 6);
    b.add(new THREE.CircleGeometry(18, 64).rotateX(-Math.PI / 2).translate(SIDE, -0.15, -6), lam("tankWater", () => ({ map: wt })));
    b.add(new THREE.TorusGeometry(1.7, 0.32, 12, 40).rotateX(Math.PI / 2).scale(1.25, 0.8, 1).translate(SIDE, 0.12, 0), C("#f08a2c"));
    b.add(new THREE.CylinderGeometry(1.9, 1.9, 0.08, 32).scale(1.25, 1, 1).translate(SIDE, 0.0, 0), C("#3a3f62"));
    b.build(this.G(set));
    // the giant atom
    const atom = new THREE.Group(); atom.position.set(...ATOM_C); this.G(set).add(atom);
    const nuc: THREE.Mesh[] = [], pr = rng(23);
    for (let i = 0; i < 13; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 12), C(i % 2 ? "#e0453c" : "#b8b4c8")); m.castShadow = true;
      const d = new THREE.Vector3(pr() * 2 - 1, pr() * 2 - 1, pr() * 2 - 1).normalize().multiplyScalar(i ? 0.95 : 0);
      m.position.copy(d); m.userData.home = d.clone(); atom.add(m); nuc.push(m);
    }
    const orbits = [0, 1, 2].map((k) => { const g = new THREE.Group(); g.rotation.set(1.2 + k * 0.6, k * 1.05, 0); atom.add(g);
      g.add(new THREE.Mesh(new THREE.TorusGeometry(5, 0.05, 8, 96), C("#7fd8ff")));
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 1.8, 2.6), fog: false })); g.add(e); return { g, e }; });
    const planet = this.mesh(set, new THREE.SphereGeometry(6, 48, 24), TEX("pPlanet", earthTex()), -14, 8, -36);
    this.mover(set, (t) => {
      atom.rotation.y = t * 0.15;
      orbits.forEach((o, k) => { const a = t * (1.6 + k * 0.4) + k * 2; o.e.position.set(Math.cos(a) * 5, Math.sin(a) * 5, 0); o.g.visible = fadeK(t, 13 + k) > 0.05; });
      nuc.forEach((m, i) => { const f = fadeK(t, i); m.scale.setScalar(Math.max(0.01, f)); m.visible = f > 0.01; m.position.copy(m.userData.home).multiplyScalar(1 + (1 - f) * 3); });
      const pf = t < 362.0 || t >= 369 ? 1 : 1 - clamp01((t - 362.2) / 3); planet.scale.setScalar(Math.max(0.01, pf)); planet.visible = pf > 0.01; planet.rotation.y = t * 0.05;
    });
  }

  private shotSun(id: number, s: ShotDef) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const L = LIGHTS.space, o = SUN_SHOT[s.place];
    const az = THREE.MathUtils.degToRad(o?.az ?? L.az), el = THREE.MathUtils.degToRad(o?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS.space, K = LOOK.space;
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.12; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    for (const [name, g] of this.sets) g.visible = name === s.place;
    const sunDir = this.shotSun(id, s);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    // shadows only matter on and around the deck: a tight shadow camera round the focus
    const Rr = THREE.MathUtils.clamp(dist * 0.9 + 6, 10, 60);
    this.sun.position.copy(focus).addScaledVector(sunDir, 600); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 1400; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const sk = SKIES[s.place], u = this.skyMat.uniforms;
    untone(sk[0], u.cA.value); untone(sk[1], u.cB.value); untone(sk[2], u.cN1.value); untone(sk[3], u.cN2.value);
    u.seed.value = SET[s.place] * 3.7;
    this.sky.position.copy(cam.position);
    scene.fog = null; scene.background = null;
    for (const m of this.movers) if (m.set === s.place) m.pose(t, id, cam);

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = stage(id, f, { pos: cam.position, right, sun: sunDir });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of stg.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
      const a = this.actor(ai++);
      const [w2, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w2, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of stg.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.yaw !== undefined) ef.mesh.rotation.set(0, p.yaw, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.mirror ? -p.w : p.w, p.h, 1);
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}
export type { V3 };
