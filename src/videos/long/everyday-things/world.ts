// The 3D world of "How Everyday Things Actually Work": one three.js scene, sets far apart (only the current shot's
// set is visible), each built once with merged geometry, plus movers posed per frame (pure function of time).
//   kitchen : a sunny morning kitchen (open front) holding most of the ten machines: microwave, fridge with a QR
//             magnet, Wi-Fi router, phone, bank card and headphones on the table, soap by the sink; through the
//             window a city with a glass lift running up a tower and a jet crossing the sky.
// Real scale (rules v2): counter 0.92 m, table 0.76 m, fridge 1.8 m, ceiling-less room 2.7 m walls, door 2.1 m.
import * as THREE from "three";
import { Batch, V, lam, Kit, boxGeo } from "./build";
import { ctex, rng } from "./paint";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, SET, SX, SetName, SHOW_R, showYaw, SHOW_N, ELEV_T } from "./story";
import { buildSets, SKY_OF } from "./sets";
import { at } from "./cues";

const smoothT = (x: number, a: number, b: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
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
const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => boxGeo(V(x0, y0, z0), V(x1, y1, z1));

// ---------------- painted textures ----------------
const floorTex = () => ctex("kFloor", 512, 512, (g) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#f2ead8" : "#e0a868"; g.fillRect(x * 64, y * 64, 64, 64); }
  g.strokeStyle = "rgba(60,40,40,0.25)"; g.lineWidth = 2;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
});
const tileTex = () => ctex("kTiles", 256, 256, (g) => {
  g.fillStyle = "#f7f3ea"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#cfd8dc"; g.lineWidth = 4;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
});
const qrTex = () => ctex("kQR", 256, 256, (g, r) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
  const n = 21, s = 220 / n, o = 18;
  g.fillStyle = "#1a1620";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (r() < 0.48) g.fillRect(o + x * s, o + y * s, s + 0.5, s + 0.5);
  for (const [cx, cy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    g.fillStyle = "#ffffff"; g.fillRect(o + (cx - 1) * s, o + (cy - 1) * s, 9 * s, 9 * s);
    g.fillStyle = "#1a1620"; g.fillRect(o + cx * s, o + cy * s, 7 * s, 7 * s);
    g.fillStyle = "#ffffff"; g.fillRect(o + (cx + 1) * s, o + (cy + 1) * s, 5 * s, 5 * s);
    g.fillStyle = "#1a1620"; g.fillRect(o + (cx + 2) * s, o + (cy + 2) * s, 3 * s, 3 * s);
  }
});
const keypadTex = () => ctex("kKeypad", 128, 256, (g) => {
  g.fillStyle = "#c9cedb"; g.fillRect(0, 0, 128, 256);
  g.fillStyle = "#1f2a44"; g.fillRect(14, 14, 100, 40);
  g.fillStyle = "#7ff0a0"; g.font = "bold 30px monospace"; g.textAlign = "center"; g.fillText("2:00", 64, 46);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { g.fillStyle = "#f4f6fb"; g.fillRect(18 + x * 34, 74 + y * 34, 26, 24); }
  g.fillStyle = "#3fb04a"; g.fillRect(18, 214, 92, 28);
});
const facadeTex = (key: string, wall: string, win: string) => ctex("kFac" + key, 256, 512, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 4; x++) { g.fillStyle = r() < 0.25 ? "#ffe9a0" : win; g.fillRect(18 + x * 60, 16 + y * 41, 40, 28); }
});
const frameTex = () => ctex("kFrame", 256, 200, (g) => {
  g.fillStyle = "#8fd0f0"; g.fillRect(0, 0, 256, 200);
  g.fillStyle = "#5aa84a"; g.beginPath(); g.moveTo(0, 200); g.lineTo(80, 110); g.lineTo(150, 170); g.lineTo(210, 90); g.lineTo(256, 140); g.lineTo(256, 200); g.fill();
  g.fillStyle = "#ffd23e"; g.beginPath(); g.arc(200, 50, 26, 0, Math.PI * 2); g.fill();
});

// ---------------- sky: a smooth day gradient (no stars) ----------------
const SKY_VS = "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const SKY_FS = /* glsl */ `
uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e;
varying vec3 vP;
void main(){
  float el = degrees(asin(clamp(normalize(vP).y, -1.0, 1.0)));
  vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
  c = mix(c, c2, smoothstep(e.x, e.y, el));
  c = mix(c, c3, smoothstep(e.y, e.z, el));
  c = mix(c, c4, smoothstep(e.z, e.w, el));
  gl_FragColor = vec4(c, 1.0);
}`;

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
    const sk = LOOK.day.sky;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: untone(sk.c[0]) }, c1: { value: untone(sk.c[1]) }, c2: { value: untone(sk.c[2]) }, c3: { value: untone(sk.c[3]) }, c4: { value: untone(sk.c[4]) },
        e: { value: new THREE.Vector4(sk.e[1], sk.e[2], sk.e[3], sk.e[4]) } },
      vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    for (const name of Object.keys(SET) as SetName[]) {
      const g = new THREE.Group(); g.position.set(SX(SET[name]), 0, 0); g.visible = false;
      this.sets.set(name, g); R.add(g);
    }
    this.buildKitchen(); this.buildShow();
    buildSets({ G: (n) => this.G(n), mover: (n, f) => this.mover(n, (t) => f(t)) });
  }
  private G(name: SetName) { return this.sets.get(name)!; }
  private mesh(set: SetName, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = shadow;
    this.G(set).add(m); return m;
  }
  private mover(set: SetName, pose: Mover["pose"]) { this.movers.push({ set, pose }); }

  // ---- the morning kitchen ----
  private buildKitchen() {
    const set = "kitchen" as const, b = new Batch();
    const wall = C("#f6d98a"), wallSide = C("#f2c87a"), teal = C("#3fa7a0"), top = C("#f4efe4"), white = C("#eef1f6"), dark = C("#2a2f45"), wood = C("#c98a4e");
    // floor (checker tiles) and the city ground outside
    b.add(new THREE.PlaneGeometry(7.4, 6.6).rotateX(-Math.PI / 2).translate(0.2, 0, -0.1), TEX("kFloor", floorTex()));
    // back wall (z -3) with the window hole x -1.6..-0.4, y 1.05..2.15; wall top 2.7
    b.add(B(-3.5, 0, -3.15, -1.6, 4.2, -3.0), wall);
    b.add(B(-0.4, 0, -3.15, 3.9, 4.2, -3.0), wall);
    b.add(B(-1.6, 0, -3.15, -0.4, 1.05, -3.0), wall);
    b.add(B(-1.6, 2.15, -3.15, -0.4, 4.2, -3.0), wall);
    // window frame + sill + cross bars
    const frame = C("#ffffff");
    b.add(B(-1.66, 0.99, -3.05, -0.34, 1.05, -2.9), frame); b.add(B(-1.66, 2.15, -3.05, -0.34, 2.21, -2.98), frame);
    b.add(B(-1.66, 1.05, -3.05, -1.6, 2.15, -2.98), frame); b.add(B(-0.4, 1.05, -3.05, -0.34, 2.15, -2.98), frame);
    b.add(B(-1.03, 1.05, -3.1, -0.97, 2.15, -3.05), frame); b.add(B(-1.6, 1.58, -3.1, -0.4, 1.62, -3.05), frame);
    // splashback tiles between counter and upper cabinets
    b.add(new THREE.PlaneGeometry(4.6, 0.58).translate(-0.9, 1.21, -2.995), TEX("kTiles", tileTex()));
    // left wall (x -3.5) with a framed picture, right wall (x 3.9)
    b.add(B(-3.65, 0, -3.15, -3.5, 4.2, 1.8), wallSide);
    b.add(B(3.9, 0, -3.15, 4.05, 4.2, 1.8), wallSide);
    b.add(B(-3.5, 1.3, -1.7, -3.47, 1.9, -0.9), C("#6a4a3a"));
    b.add(new THREE.PlaneGeometry(0.7, 0.5).rotateY(Math.PI / 2).translate(-3.465, 1.6, -1.3), TEX("kFrame", frameTex()));
    // skirting
    b.add(B(-3.5, 0, -3.0, 3.9, 0.08, -2.97), C("#e8b860"));
    // base cabinets + worktop along the back, x -3.4..1.45 (fridge stands at 1.55..2.35)
    b.add(B(-3.4, 0.08, -3.0, 1.45, 0.86, -2.42), teal);
    b.add(B(-3.4, 0, -2.98, 1.45, 0.08, -2.48), C("#2a6f6a"));
    b.add(B(-3.42, 0.86, -3.0, 1.47, 0.92, -2.38), top);
    for (let x = -3.35; x < 1.4; x += 0.6) { // door lines + knobs
      b.add(B(x, 0.12, -2.418, x + 0.012, 0.82, -2.41), C("#2a6f6a"));
      b.add(new THREE.SphereGeometry(0.018, 10, 6).translate(x + 0.5, 0.72, -2.4), C("#f2c230"));
    }
    // sink under the window + tap
    b.add(B(-1.4, 0.86, -2.9, -0.6, 0.925, -2.5), C("#b8c2cc"));
    b.add(B(-1.32, 0.8, -2.84, -0.68, 0.926, -2.56), C("#7c8896"));
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 10).translate(-1.0, 1.07, -2.93), C("#c8d0d8"));
    b.add(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 10).rotateX(Math.PI / 2).translate(-1.0, 1.21, -2.84), C("#c8d0d8"));
    // upper cabinets left and right of the window
    b.add(B(-3.4, 1.5, -3.0, -1.8, 2.25, -2.66), teal);
    b.add(B(-0.2, 1.5, -3.0, 1.45, 2.25, -2.66), teal);
    for (const x of [-2.6, 0.62]) b.add(B(x, 1.54, -2.66, x + 0.012, 2.21, -2.655), C("#2a6f6a"));
    // soap bottle by the sink (pink, pump)
    b.add(new THREE.CylinderGeometry(0.045, 0.05, 0.17, 16).translate(-0.45, 1.005, -2.72), C("#ff7fb0"));
    b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8).translate(-0.45, 1.12, -2.72), white);
    b.add(new THREE.BoxGeometry(0.06, 0.015, 0.02).translate(-0.43, 1.15, -2.72), white);
    // microwave (x 0.35): white body, dark glass door, keypad
    b.add(B(0.09, 0.92, -2.95, 0.61, 1.23, -2.55), white);
    b.add(new THREE.PlaneGeometry(0.13, 0.27).translate(0.535, 1.075, -2.548), TEX("kKeypad", keypadTex()));
    b.add(B(0.1, 0.95, -2.556, 0.44, 1.2, -2.548), C("#1f2a44"));
    b.add(B(0.43, 0.98, -2.548, 0.45, 1.17, -2.53), C("#b6bccc"));
    // Wi-Fi router (x 1.0): black box, two antennas
    b.add(B(0.88, 0.92, -2.88, 1.14, 0.97, -2.72), C("#2a2a36"));
    for (const x of [0.9, 1.12]) b.add(new THREE.CylinderGeometry(0.008, 0.01, 0.18, 8).rotateZ(x < 1 ? 0.25 : -0.25).translate(x, 1.05, -2.86), C("#2a2a36"));
    // fridge (x 1.55..2.35): body, freezer split, handles, magnets
    b.add(B(1.55, 0, -3.0, 2.35, 1.8, -2.3), C("#e6edf4"));
    b.add(B(1.56, 1.18, -2.3, 2.34, 1.195, -2.29), C("#b8c2cc"));
    b.add(B(1.62, 1.3, -2.29, 1.65, 1.65, -2.25), C("#9aa4b4"));
    b.add(B(1.62, 0.5, -2.29, 1.65, 1.08, -2.25), C("#9aa4b4"));
    b.add(new THREE.PlaneGeometry(0.22, 0.22).translate(2.08, 1.48, -2.288), TEX("kQR", qrTex()));
    for (const [x, y, c] of [[1.85, 0.95, "#e0453c"], [2.18, 0.82, "#3f8fe8"], [1.95, 0.7, "#f2c230"]] as const)
      b.add(new THREE.CylinderGeometry(0.025, 0.025, 0.015, 12).rotateX(Math.PI / 2).translate(x, y, -2.29), C(c));
    // a tall plant right of the fridge
    b.add(new THREE.CylinderGeometry(0.16, 0.12, 0.34, 16).translate(2.9, 0.17, -2.6), C("#c8643a"));
    for (let i = 0; i < 7; i++) { const a = i * 0.9; b.add(new THREE.SphereGeometry(0.22, 12, 8).scale(0.6, 1.4, 0.6).translate(2.9 + Math.cos(a) * 0.14, 0.75 + (i % 3) * 0.18, -2.6 + Math.sin(a) * 0.14), C(i % 2 ? "#4caf50" : "#62ae4c")); }
    // the table (x -2.0, z -1.0) with phone, bank card, headphones, a mug
    b.add(B(-2.6, 0.72, -1.4, -1.4, 0.76, -0.6), wood);
    for (const [x, z] of [[-2.52, -1.32], [-1.48, -1.32], [-2.52, -0.68], [-1.48, -0.68]]) b.add(B(x - 0.03, 0, z - 0.03, x + 0.03, 0.72, z + 0.03), C("#a06a3a"));
    b.add(B(-2.2, 0.76, -1.08, -2.12, 0.768, -0.93), dark); // phone
    b.add(B(-1.85, 0.76, -0.86, -1.765, 0.763, -0.806), C("#2f6fd0")); // card
    b.add(new THREE.BoxGeometry(0.02, 0.012, 0.04).translate(-1.83, 0.764, -0.835), C("#f2c230")); // its chip
    b.add(new THREE.TorusGeometry(0.085, 0.012, 8, 24, Math.PI).rotateX(-Math.PI / 2 + 0.3).translate(-1.75, 0.8, -1.18), C("#d8453c"));
    for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 16).rotateZ(Math.PI / 2).translate(-1.75 + s * 0.085, 0.785, -1.18), C("#2a2a36"));
    b.add(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 16).translate(-2.4, 0.81, -0.8), C("#7b5ac9"));
    // pendant lamp over the table
    b.add(new THREE.CylinderGeometry(0.006, 0.006, 0.8, 6).translate(-2.0, 2.3, -1.0), dark);
    b.add(new THREE.ConeGeometry(0.22, 0.2, 20, 1, true).translate(-2.0, 1.85, -1.0), C("#f08a2c"));
    // outside: street, pavements, buildings, the lift tower
    b.add(new THREE.PlaneGeometry(260, 160).rotateX(-Math.PI / 2).translate(0, -0.02, -95), C("#8cc46a"));
    b.add(new THREE.PlaneGeometry(260, 10).rotateX(-Math.PI / 2).translate(0, 0, -20), C("#6a6f80"));
    const fac = [["a", "#e8a07a", "#7fb8e8"], ["b", "#9ab8e0", "#dff0ff"], ["c", "#f2d08a", "#8fc8f0"], ["d", "#c99ad8", "#e8f4ff"]] as const;
    const blocks: [number, number, number, number, number][] = [[-30, -40, 12, 26, 0], [8, -46, 10, 40, 1], [22, -38, 12, 22, 2], [26, -50, 14, 34, 3], [-46, -60, 14, 30, 2], [44, -64, 12, 28, 0]];
    for (const [x, z, w, h, k] of blocks) { const f = fac[k]; b.add(B(x - w / 2, 0, z - w / 2, x + w / 2, h, z + w / 2), TEX("fac" + f[0], facadeTex(f[0], f[1], f[2]))); }
    // the glass-lift tower right behind the window line of sight (camera looks at about x -1, through the window)
    b.add(B(-20, 0, -66, -12, 30, -56), TEX("facb", facadeTex("b", "#9ab8e0", "#dff0ff")));
    b.add(B(-12, 0, -61, -10, 30, -59), C("#cfe8f4"));
    b.build(this.G(set));
    // movers: the lift car climbing the glass shaft, a jet crossing the sky, router LEDs, phone screen
    const lift = this.mesh(set, B(-0.8, 0, -0.5, 0.8, 2.4, 0.5), C("#f08a2c"), -11, 1, -58.4);
    const jet = new THREE.Group();
    jet.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 14, 16).rotateZ(Math.PI / 2), C("#f4f6fb")));
    jet.add(new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 15).translate(0.5, -0.2, 0), C("#e6edf4")));
    jet.add(new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 0.2).translate(-6.2, 1.2, 0), C("#e0453c")));
    jet.position.set(0, 12, -170); this.G(set).add(jet);
    const leds = [0, 1, 2].map((i) => this.mesh(set, new THREE.SphereGeometry(0.008, 8, 6), E("#5aff8a", 2.2), 0.95 + i * 0.05, 0.955, -2.718, false));
    const screen = this.mesh(set, new THREE.PlaneGeometry(0.07, 0.14).rotateX(-Math.PI / 2), E("#7fd8ff", 1.3), -2.16, 0.7695, -1.005, false);
    const micro = this.mesh(set, new THREE.PlaneGeometry(0.32, 0.23), E("#ffd88a", 1.0), 0.27, 1.075, -2.547, false);
    micro.visible = false;
    this.mover(set, (t) => {
      lift.position.y = 0.5 + 9 * (0.5 - 0.5 * Math.cos(t * 0.5));
      jet.position.x = -52 + t * 6;
      leds.forEach((l, i) => { l.visible = Math.sin(t * 9 + i * 2.1) > -0.2; });
      screen.visible = true;
      micro.visible = (t >= at(1, "you press start") && t < at(1, "inside sits")) || (t >= at(4, "sometimes when") && t < at(4, "thats because")) || t >= at(11, "every one"); // the microwave runs
    });
  }

  // ---- the showcase ring: ten booths facing the centre, one machine each (the intro's quick pictures) ----
  // booth k sits at angle k * 36 deg on a ring of radius SHOW_R; in booth space the machine stands at the origin,
  // the backdrop is behind it (-z) and the camera looks from +z (the ring centre).
  private buildShow() {
    const set = "show" as const, root = this.G(set), b0 = new Batch();
    b0.add(new THREE.CircleGeometry(16, 64).rotateX(-Math.PI / 2), C("#f4efe4"));
    b0.add(new THREE.RingGeometry(SHOW_R - 1.4, SHOW_R + 2.2, 64).rotateX(-Math.PI / 2).translate(0, 0.005, 0), C("#e8dcc4"));
    b0.add(new THREE.CircleGeometry(1.2, 40).rotateX(-Math.PI / 2).translate(0, 0.008, 0), C("#ffd23e"));
    b0.build(root);
    const BACK = ["#ffb3a0", "#a8d8f0", "#c8b8f0", "#a8e0c0", "#ffe08a", "#f0b8d8", "#b8e8e8", "#ffc890", "#d0e0a0", "#b0c4f4"];
    const BAND = ["#e0453c", "#3f8fe8", "#7b5ac9", "#2fa89a", "#f2a020", "#d84a8a", "#2a9ab0", "#f08a2c", "#6aa83a", "#3f6fb5"];
    const white = C("#f4f6fb"), dark = C("#2a2f45"), steel = C("#c8d0d8");
    const podium = (b: Batch, k: number) => {
      b.add(new THREE.CylinderGeometry(0.75, 0.8, 0.5, 40).translate(0, 0.25, 0), white);
      b.add(new THREE.CylinderGeometry(0.805, 0.805, 0.1, 40).translate(0, 0.42, 0), C(BAND[k]));
    };
    const T = 0.5; // podium top
    const phoneTex = ctex("sPhone", 256, 512, (g) => {
      g.fillStyle = "#3f8fe8"; g.fillRect(0, 0, 256, 512);
      const cols = ["#ffd23e", "#e0453c", "#5aff8a", "#ffffff", "#ff7fb0", "#7b5ac9"];
      for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { g.fillStyle = cols[(x + y * 3) % 6]; g.beginPath(); g.roundRect(30 + x * 72, 60 + y * 80, 52, 52, 12); g.fill(); }
      g.strokeStyle = "#ffffff"; g.lineWidth = 8; for (const r of [26, 46]) { g.beginPath(); g.arc(128, 420, r, 0, Math.PI * 2); g.stroke(); }
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 420, 12, 0, Math.PI * 2); g.fill();
    });
    const cardTex = ctex("sCard", 512, 320, (g) => {
      const gr = g.createLinearGradient(0, 0, 512, 320); gr.addColorStop(0, "#2f6fd0"); gr.addColorStop(1, "#7b5ac9"); g.fillStyle = gr; g.fillRect(0, 0, 512, 320);
      g.fillStyle = "#f2c230"; g.beginPath(); g.roundRect(50, 110, 80, 62, 10); g.fill(); g.strokeStyle = "#b08a1a"; g.lineWidth = 3; g.strokeRect(70, 110, 40, 62);
      g.fillStyle = "#ffffff"; for (let i = 0; i < 16; i++) g.fillRect(50 + i * 26 + Math.floor(i / 4) * 12, 220, 16, 16);
      g.strokeStyle = "#ffffff"; g.lineWidth = 7; for (const r of [16, 30, 44]) { g.beginPath(); g.arc(420, 140, r, -0.8, 0.8); g.stroke(); }
    });
    const termTex = ctex("sTerm", 256, 320, (g) => {
      g.fillStyle = "#1f2a44"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#5affa0"; g.fillRect(24, 24, 208, 120);
      g.strokeStyle = "#1f2a44"; g.lineWidth = 9; for (const r of [18, 34, 50]) { g.beginPath(); g.arc(100, 84, r, -0.8, 0.8); g.stroke(); }
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { g.fillStyle = "#c9cedb"; g.fillRect(40 + x * 64, 170 + y * 46, 46, 34); }
    });
    const liftTex = ctex("sLiftIn", 256, 512, (g) => {
      g.fillStyle = "#ffe6a8"; g.fillRect(0, 0, 256, 512); g.fillStyle = "#e8b860"; g.fillRect(0, 380, 256, 132);
      g.strokeStyle = "#c89840"; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 300); g.lineTo(256, 300); g.stroke();
    });
    const floorsTex = ctex("sFloors", 256, 96, (g) => {
      g.fillStyle = "#1f2a44"; g.fillRect(0, 0, 256, 96); g.fillStyle = "#ff8a3a"; g.font = "bold 64px monospace"; g.textAlign = "center"; g.fillText("▲ 5", 128, 70);
    });
    const movers: ((t: number) => void)[] = [];
    for (let k = 0; k < SHOW_N; k++) {
      const grp = new THREE.Group(), a = (k * 2 * Math.PI) / SHOW_N;
      grp.position.set(SHOW_R * Math.sin(a), 0, -SHOW_R * Math.cos(a)); grp.rotation.y = showYaw(k);
      root.add(grp);
      const b = new Batch();
      // backdrop: a rounded booth wall in the booth colour, a darker base strip
      b.add(B(-1.9, 0, -1.9, 1.9, 3.4, -1.7), C(BACK[k]));
      b.add(B(-1.9, 0, -1.7, 1.9, 0.12, -1.66), C(BAND[k]));
      b.add(B(-2.1, 0, -1.9, -1.9, 3.4, -0.6), C(BACK[k])); b.add(B(1.9, 0, -1.9, 2.1, 3.4, -0.6), C(BACK[k]));
      const tall = k === 1 || k === 7;
      if (!tall) podium(b, k);
      if (k === 0) { // microwave
        b.add(B(-0.48, T, -0.32, 0.48, T + 0.56, 0.32), C("#eef1f6"));
        b.add(B(-0.44, T + 0.05, 0.32, 0.18, T + 0.51, 0.335), dark);
        b.add(new THREE.PlaneGeometry(0.24, 0.48).translate(0.33, T + 0.28, 0.322), TEX("kKeypad", keypadTex()));
        b.add(B(0.17, T + 0.08, 0.335, 0.2, T + 0.48, 0.37), steel);
      } else if (k === 1) { // fridge
        b.add(B(-0.45, 0, -0.4, 0.45, 1.85, 0.4), C("#e6edf4"));
        b.add(B(-0.44, 1.2, 0.4, 0.44, 1.215, 0.41), steel);
        b.add(B(-0.38, 1.32, 0.41, -0.34, 1.72, 0.46), C("#9aa4b4")); b.add(B(-0.38, 0.45, 0.41, -0.34, 1.08, 0.46), C("#9aa4b4"));
        for (const [x, y, c] of [[0.05, 0.95, "#e0453c"], [0.25, 0.8, "#3f8fe8"], [0.12, 0.62, "#f2c230"], [0.2, 1.5, "#5aaf4a"]] as const)
          b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 14).rotateX(Math.PI / 2).translate(x, y, 0.415), C(c));
      } else if (k === 2) { // phone (touchscreen)
        const m = new THREE.Matrix4().makeRotationX(-0.12).setPosition(0, T + 0.5, 0);
        b.add(B(-0.24, -0.46, -0.03, 0.24, 0.46, 0.03), dark, m);
        b.add(new THREE.PlaneGeometry(0.42, 0.84).translate(0, 0, 0.031), TEX("sPhone", phoneTex), m);
        b.add(B(-0.06, -0.47, -0.12, 0.06, -0.44, 0.1).translate(0, 0, 0), steel, m);
      } else if (k === 3) { // Wi-Fi router
        b.add(B(-0.38, T, -0.24, 0.38, T + 0.13, 0.24), C("#2a2a36"));
        for (const [x, r] of [[-0.3, 0.25], [0, 0], [0.3, -0.25]] as const) b.add(new THREE.CylinderGeometry(0.018, 0.024, 0.45, 10).rotateZ(r).translate(x - r * 0.25, T + 0.35, -0.18), C("#2a2a36"));
        for (let i = 0; i < 4; i++) this.mesh(set, new THREE.SphereGeometry(0.02, 8, 6), E("#5aff8a", 2.2), 0, 0, 0, false);
      } else if (k === 4) { // a little jet (airplane wings), banking above its podium
        const jet = new THREE.Group(); jet.position.set(0, 1.25, 0);
        const add = (g: THREE.BufferGeometry, c: string) => { const m = new THREE.Mesh(g, C(c)); m.castShadow = true; jet.add(m); };
        add(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 20).rotateZ(Math.PI / 2), "#f4f6fb");
        add(new THREE.SphereGeometry(0.1, 20, 12).scale(1.8, 1, 1).translate(0.6, 0, 0), "#f4f6fb");
        add(new THREE.ConeGeometry(0.1, 0.35, 20).rotateZ(Math.PI / 2).translate(-0.77, 0, 0), "#f4f6fb");
        add(new THREE.BoxGeometry(0.42, 0.035, 1.5).translate(0.05, -0.03, 0), "#e0453c");
        add(new THREE.BoxGeometry(0.2, 0.03, 0.5).translate(-0.58, 0.02, 0), "#e0453c");
        add(new THREE.BoxGeometry(0.22, 0.3, 0.03).translate(-0.58, 0.16, 0), "#3f6fb5");
        for (const z of [-0.35, 0.35]) add(new THREE.CylinderGeometry(0.06, 0.05, 0.22, 14).rotateZ(Math.PI / 2).translate(0.08, -0.1, z), "#c8d0d8");
        add(new THREE.BoxGeometry(0.14, 0.05, 0.6).translate(0.48, 0.04, 0.0), "#7fd8ff"); // windscreen stripe
        jet.rotation.set(0.25, -0.55, 0.12); grp.add(jet);
        movers.push((t) => { jet.position.y = 1.25 + Math.sin(t * 2.2) * 0.05; jet.rotation.x = 0.25 + Math.sin(t * 1.7) * 0.06; });
      } else if (k === 5) { // card tap: terminal + card
        const m = new THREE.Matrix4().makeRotationX(-0.35).setPosition(-0.12, T + 0.3, 0);
        b.add(B(-0.17, -0.3, -0.06, 0.17, 0.3, 0.06), C("#3a3f52"), m);
        b.add(new THREE.PlaneGeometry(0.3, 0.37).translate(0, 0.05, 0.061), TEX("sTerm", termTex), m);
        const card = new THREE.Mesh(boxGeo(V(-0.22, -0.14, -0.006), V(0.22, 0.14, 0.006)), C("#2f6fd0")); card.castShadow = true;
        const face = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.28).translate(0, 0, 0.0065), TEX("sCard", cardTex)); card.add(face);
        card.position.set(0.25, T + 0.62, 0.18); card.rotation.set(-0.5, -0.3, 0.25); grp.add(card);
        movers.push((t) => { card.position.z = 0.18 - 0.08 * (0.5 + 0.5 * Math.sin(t * 3)); });
      } else if (k === 6) { // soap: pump bottle + bubbles
        b.add(new THREE.CylinderGeometry(0.2, 0.22, 0.52, 28).translate(0, T + 0.26, 0), C("#ff7fb0"));
        b.add(new THREE.CylinderGeometry(0.1, 0.18, 0.1, 24).translate(0, T + 0.57, 0), C("#ff9ec4"));
        b.add(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 10).translate(0, T + 0.7, 0), white);
        b.add(B(-0.02, T + 0.76, -0.03, 0.2, T + 0.8, 0.03), white);
        b.add(new THREE.PlaneGeometry(0.26, 0.2).translate(0, T + 0.28, 0.221), C("#f4f6fb"));
        const bub = [[-0.45, 1.25, 0.1, 0.12], [0.42, 1.45, 0.0, 0.09], [-0.25, 1.65, 0.2, 0.07], [0.3, 1.15, 0.25, 0.06], [0.05, 1.8, 0.0, 0.1]].map(([x, y, z, r]) =>
          this.mesh(set, new THREE.SphereGeometry(r, 20, 12), lam("bubble", () => ({ color: "#c8ecff", emissive: "#4a7a9a" })), 0, 0, 0, false).userData.p = [x, y, z]);
        void bub;
      } else if (k === 7) { // elevator: steel frame, sliding doors, lit car inside, floor sign
        b.add(B(-0.78, 0, -1.66, -0.6, 2.4, -1.5), steel); b.add(B(0.6, 0, -1.66, 0.78, 2.4, -1.5), steel); b.add(B(-0.78, 2.1, -1.66, 0.78, 2.4, -1.5), steel);
        b.add(new THREE.PlaneGeometry(1.2, 2.1).translate(0, 1.05, -1.64), TEX("sLiftIn", liftTex));
        b.add(new THREE.PlaneGeometry(0.4, 0.15).translate(0, 2.25, -1.49), TEX("sFloors", floorsTex));
        b.add(B(0.95, 1.0, -1.7, 1.15, 1.35, -1.64), steel);
        for (const y of [1.25, 1.1]) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 14).rotateX(Math.PI / 2).translate(1.05, y, -1.63), E("#ffd23e", 1.4));
        const doors = [-1, 1].map((sgn) => { const d = new THREE.Mesh(B(-0.3, 0, -0.025, 0.3, 2.1, 0.025), C("#b8c2cc")); d.castShadow = true; d.position.set(sgn * 0.3, 0, -1.58); grp.add(d); return [d, sgn] as const; });
        movers.push((t) => { const o = smoothT(t, ELEV_T, ELEV_T + 0.45) * 0.55; for (const [d, sgn] of doors) d.position.x = sgn * (0.3 + o); });
      } else if (k === 8) { // QR code on an easel
        b.add(B(-0.5, T + 0.05, -0.05, 0.5, T + 1.05, 0.0).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.12)), C("#3a3f52"));
        b.add(new THREE.PlaneGeometry(0.88, 0.88).translate(0, T + 0.55, 0.005).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.12)), TEX("kQR", qrTex()));
        for (const x of [-0.35, 0.35]) b.add(B(x - 0.02, T, 0.0, x + 0.02, T + 0.15, 0.06), C("#3a3f52"));
      } else if (k === 9) { // headphones on a stand
        b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.92, 10).translate(0, T + 0.46, 0), dark);
        b.add(new THREE.TorusGeometry(0.33, 0.045, 12, 40, Math.PI).translate(0, T + 0.62, 0), C("#e0453c"));
        for (const s of [-1, 1]) {
          b.add(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 28).rotateZ(Math.PI / 2).translate(s * 0.34, T + 0.52, 0), C("#2a2a36"));
          b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 28).rotateZ(Math.PI / 2).translate(s * 0.27, T + 0.52, 0), C("#e8e0d0"));
        }
      }
      b.build(grp);
    }
    // ring-space movers (router LEDs, bubbles) are posed from booth space
    const leds = this.G(set).children.filter((c) => (c as THREE.Mesh).material === E("#5aff8a", 2.2)) as THREE.Mesh[];
    const bubbles = this.G(set).children.filter((c) => c.userData.p) as THREE.Mesh[];
    const toRing = (k: number, x: number, y: number, z: number, out: THREE.Vector3) => {
      const a = (k * 2 * Math.PI) / SHOW_N, th = showYaw(k);
      return out.set(SHOW_R * Math.sin(a) + x * Math.cos(th) + z * Math.sin(th), y, -SHOW_R * Math.cos(a) - x * Math.sin(th) + z * Math.cos(th));
    };
    leds.forEach((l, i) => toRing(3, -0.18 + i * 0.08, 0.57, 0.241, l.position));
    this.mover(set, (t) => {
      for (const f of movers) f(t);
      leds.forEach((l, i) => { l.visible = Math.sin(t * 11 + i * 1.7) > -0.3; });
      bubbles.forEach((m, i) => { const [x, y, z] = m.userData.p as number[]; toRing(6, x + Math.sin(t * 1.3 + i) * 0.05, y + ((t * 0.25 + i * 0.2) % 0.4), z, m.position); });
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
    const L = LIGHTS.day;
    const az = THREE.MathUtils.degToRad(L.az), el = THREE.MathUtils.degToRad(L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS.day, K = LOOK.day;
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.05; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    for (const [name, g] of this.sets) g.visible = name === s.place;
    const sunDir = this.shotSun(id, s);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 0.9 + 4, 6, 40);
    this.sun.position.copy(focus).addScaledVector(sunDir, 600); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 1400; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const skc = SKY_OF[s.place] ?? LOOK.day.sky.c;
    (['c0', 'c1', 'c2', 'c3', 'c4'] as const).forEach((k, i) => (this.skyMat.uniforms[k].value as THREE.Color).copy(untone(skc[i])));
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
