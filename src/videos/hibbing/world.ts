// The whole place as one three.js scene: old Hibbing (Main Street, the new hotel, the town hall, the car dealer),
// the moving road (dirt road + two wooden rails through fields and pines, telegraph poles, the new town at its end),
// and separate sets: a cut-away diorama of the town over the ore, the emptied old site with a steam shovel, and the
// open pit. Moving buildings are their own groups posed per frame (houses on rolling logs, the hotel that tips over,
// the club sawn in two), plus the tractor, the steam crawler, the 1914 car and the bus.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, Ray, house, prop, setSight, quad } from "./build";
import { ctex, rep, cloudHD, grassHD, rng, planksHD, stoneHD } from "./paint";
import { LIGHTS, LOOK, LightPreset, LightName } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, HOTEL, HALL, DEALER, ROAD_Z, RAIL_Y, LOG_R, LIFT, RAIL_DZ, DIO, OLD, PIT, PIT_A, PIT_B, DRAG_Z, CLUB_X,
  heroAt, hotelFall, QUEUE, logsUnder, clubSplit, crateX, carX, busX, JACK, SLIDE, ROLL, HORSES, smooth, clamp01, ROLLERS,
  LOGOUT, CARRY, FRONT, logX12, HWY_Z,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

// ---------------- painted textures ----------------
const dirtTex = () => ctex("roadDirt", 1024, 1024, (g, r) => {
  g.fillStyle = "#b98f60"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 26; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 80 + r() * 220, light = r() > 0.5;
    for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, light ? "rgba(225,190,140,0.35)" : "rgba(140,100,65,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? "rgba(110,80,50,0.35)" : "rgba(240,215,175,0.4)"; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  g.strokeStyle = "rgba(120,85,55,0.35)"; g.lineWidth = 6;
  for (const y of [300, 360, 660, 720]) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + 6 * Math.sin(x * 0.02 + y)); g.stroke(); }
});
const barkTex = () => ctex("logBark", 256, 128, (g, r) => {
  g.fillStyle = "#7a5034"; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.5 ? "rgba(50,30,18,0.5)" : "rgba(160,115,75,0.4)"; g.fillRect(r() * 256, 0, 2 + r() * 4, 128); }
});
const crateTex = () => ctex("crateB", 256, 256, (g) => {
  g.fillStyle = "#b98b55"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#a47746"; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64 + 60, 256, 4);
  g.strokeStyle = "#6e4a2a"; g.lineWidth = 16; g.strokeRect(8, 8, 240, 240);
  g.beginPath(); g.moveTo(16, 16); g.lineTo(240, 240); g.stroke();
});
/** painted sign: text on a board (Luckiest Guy is loaded before the first frame) */
export const signTex = (key: string, text: string, w: number, h: number, bg: string, fg: string, border = "#3a2618") => ctex("sign" + key, w, h, (g) => {
  g.fillStyle = border; g.fillRect(0, 0, w, h);
  g.fillStyle = bg; g.fillRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  let s = h * 0.62;
  g.font = `${s}px 'Luckiest Guy', 'Arial Black', sans-serif`;
  while (g.measureText(text).width > w * 0.86 && s > 8) { s *= 0.92; g.font = `${s}px 'Luckiest Guy', 'Arial Black', sans-serif`; }
  g.fillText(text, w / 2, h * 0.55);
});

const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 10) => new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y + h / 2, z);
const B = (b: Batch, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1)), m);
const C = (col: string) => lam("c" + col, () => ({ color: col }));
/** a wheel lying in the xy plane (axle along z) */
const wheelGeo = (r: number, w: number) => new THREE.CylinderGeometry(r, r, w, 20).rotateX(Math.PI / 2);
/** a plane with a sign texture (unlit, so it stays readable), facing +z */
const sign = (key: string, text: string, w: number, h: number, bg: string, fg: string) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(key, text, Math.round(256 * w / h), 256, bg, fg), color: new THREE.Color(0.92, 0.9, 0.88) }));
  m.layers.set(NOINK);
  return m;
};
/** small diorama house: box + gable roof (for the cut-away slab) */
const miniHouse = (b: Batch, x: number, z: number, w: number, d: number, h: number, wall: string, roof: string) => {
  B(b, C(wall), x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
  const rh = d * 0.45, o = 0.08, rm = lam("mroof" + roof, () => ({ color: roof, side: THREE.DoubleSide }));
  b.add(quad(V(x - w / 2 - o, h, z + d / 2 + o), V(x + w / 2 + o, h, z + d / 2 + o), V(x + w / 2 + o, h + rh, z), V(x - w / 2 - o, h + rh, z)), rm);
  b.add(quad(V(x + w / 2 + o, h, z - d / 2 - o), V(x - w / 2 - o, h, z - d / 2 - o), V(x - w / 2 - o, h + rh, z), V(x + w / 2 + o, h + rh, z)), rm);
  for (const s of [-1, 1]) {
    const g = new THREE.BufferGeometry(), xx = x + (s * w) / 2;
    g.setAttribute("position", new THREE.Float32BufferAttribute(s < 0 ? [xx, h, z - d / 2, xx, h, z + d / 2, xx, h + rh, z] : [xx, h, z + d / 2, xx, h, z - d / 2, xx, h + rh, z], 3));
    g.computeVertexNormals(); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
    b.add(g, C(wall));
  }
  B(b, C("#3a4a6a"), x - 0.12, h * 0.35, z + d / 2, x + 0.12, h * 0.75, z + d / 2 + 0.02);
};

/** every lens position of the film looking at its subject (houses / trees there are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 3) {
    const c = camAt(s.id, Math.max(0, Math.min(f, s.b - 1))), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4], [-0.9, -0.3], [0.9, -0.3]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};

type Mover = { g: THREE.Group; shots: number[]; pose: (id: number, t: number, f: number) => void };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<LightName, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private movers: Mover[] = [];
  private logs: THREE.Mesh[] = []; private logN = 0;
  private ropes: THREE.Mesh[] = []; private ropeN = 0;
  private dipper!: THREE.Group;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + light ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)), night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)) };
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    // ---- ground: one big field with holes for the pit and the diorama ----
    const b = new Batch();
    const grassM = lam("grassHD", () => ({ map: rep(grassHD(), 1, 1) }));
    const dirtM = lam("roadDirt", () => ({ map: dirtTex() }));
    {
      const s = new THREE.Shape();
      s.moveTo(-760, -420); s.lineTo(1320, -420); s.lineTo(1320, 520); s.lineTo(-760, 520); s.closePath();
      const pit = new THREE.Path(); pit.absellipse(PIT[0], -PIT[2], PIT_A, PIT_B, 0, Math.PI * 2, true); s.holes.push(pit);
      const dio = new THREE.Path(); dio.moveTo(DIO[0] - 60, 70); dio.lineTo(DIO[0] - 60, -70); dio.lineTo(DIO[0] + 60, -70); dio.lineTo(DIO[0] + 60, 70); dio.closePath(); s.holes.push(dio);
      const g = new THREE.ShapeGeometry(s, 48).rotateX(-Math.PI / 2);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
      b.add(g, grassM);
    }
    const flat = (x0: number, x1: number, z0: number, z1: number, y: number, m: THREE.Material, t = 4) =>
      b.add(quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / t, (z1 - z0) / t), m);
    flat(-120, 140, -4.2, 4.2, 0.02, dirtM, 8);                       // Main Street
    flat(-240, 460, ROAD_Z - 5, ROAD_Z + 5, 0.02, dirtM, 8);           // the moving road
    flat(OLD[0] - 40, OLD[0] + 40, -16, 16, 0.025, dirtM, 8);          // the emptied old site
    flat(150, 460, HWY_Z - 3.2, HWY_Z + 3.2, 0.03, lam("asphalt", () => ({ color: "#6c6a70" })), 8); // the highway (golden end)
    for (let x = 152; x < 460; x += 6) B(b, C("#f2e3bf"), x, 0.035, HWY_Z - 0.08, x + 3, 0.04, HWY_Z + 0.08);

    // ---- Main Street (old Hibbing) ----
    setSight(sightLines());
    const hr = rng(42);
    const KEYS: [number, number][] = [[HOTEL[0], 9], [HALL[0], 8], [DEALER[0], 6]];
    for (const side of [-1, 1]) for (let x = -110; x <= 130; x += 13) {
      const z = side * 13, yaw = side < 0 ? 0 : Math.PI;
      if (side < 0 && KEYS.some(([k, r]) => Math.abs(k - x) < r + 4)) continue;
      const si = Math.floor(hr() * 8), w = 8 + Math.round(hr() * 3), h = hr() < 0.4 ? 5.6 : 3.4;
      house(b, x + (hr() - 0.5) * 2, z + side * hr() * 1.2, yaw, w, 7, h, si);
      if (hr() < 0.45) prop(b, {} as Kit, "tree_default", x + 6.5, 0, z - side * 2.5, 6 + hr() * 3, hr() * 6);
    }
    const plankM = lam("planksHD", () => ({ map: planksHD() }));
    for (const s of [-1, 1]) B(b, plankM, -120, 0, s < 0 ? -9.4 : 4.4, 140, 0.18, s < 0 ? -4.4 : 9.4); // boardwalks
    // ---- the moving road: rails, poles, fields, pines, the new town ----
    const railM = lam("railWood", () => ({ color: "#8a6440" }));
    for (const s of [-1, 1]) B(b, railM, -240, 0, ROAD_Z + s * RAIL_DZ - 0.14, 460, RAIL_Y, ROAD_Z + s * RAIL_DZ + 0.14);
    for (let x = -236; x < 460; x += 2.4) B(b, C("#6e5034"), x - 0.12, 0.01, ROAD_Z - RAIL_DZ - 0.5, x + 0.12, 0.06, ROAD_Z + RAIL_DZ + 0.5); // sleepers
    const poleM = C("#5a4430");
    for (let x = -230; x < 460; x += 32) { b.add(cyl(0.12, 0.15, 8, x, 0, ROAD_Z - 7.5, 8), poleM); B(b, poleM, x - 0.9, 7.2, ROAD_Z - 7.6, x + 0.9, 7.35, ROAD_Z - 7.4); }
    for (let i = 0; i < 240; i++) { // pines both sides of the road
      const x = -240 + hr() * 700, side = hr() < 0.5 ? -1 : 1, z = ROAD_Z + side * (12 + hr() * 70);
      if (z > 70 && z < 128 && x > 84 && x < 176) continue;      // the new town
      if (z < 34 || (x > 140 && Math.abs(z - HWY_Z) < 6)) continue;
      prop(b, {} as Kit, i % 4 ? "tree_cone" : "tree_default", x, 0, z, 8 + hr() * 8, hr() * 6);
    }
    for (let i = 0; i < 90; i++) { // trees behind the Main Street rows
      const x = -130 + hr() * 280, z = -(26 + hr() * 30);
      prop(b, {} as Kit, ["tree_cone", "tree_default", "tree_cone"][i % 3], x, 0, z, 8 + hr() * 7, hr() * 6);
    }
    for (let gx = 0; gx < 5; gx++) for (let gz = 0; gz < 3; gz++) { // the new town grid (houses that made it)
      const x = 92 + gx * 17, z = 80 + gz * 16, si = (gx * 3 + gz) % 8;
      house(b, x, z, Math.PI, 8, 7, gz === 1 ? 5.6 : 3.4, si);
    }
    for (let i = 0; i < 40; i++) { // low hills on the horizon
      const a = (i / 40) * Math.PI * 2, d = 520 + hr() * 120, r = 60 + hr() * 70;
      const hx = 150 + Math.cos(a) * d, hz = 40 + Math.sin(a) * d;
      if (Math.hypot(hx - PIT[0], (hz - PIT[2]) * 2) < PIT_A + r * 2 + 60 || Math.hypot(hx - DIO[0], hz - DIO[2]) < 200) continue;
      b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(r * 1.8, r * 0.32, r), lam("hill" + (i % 3), () => ({ color: ["#5f9a4c", "#6aa452", "#58904a"][i % 3] })),
        new THREE.Matrix4().makeTranslation(150 + Math.cos(a) * d, -2, 40 + Math.sin(a) * d));
    }
    setSight([]);
    // key buildings (never culled: their own shots look at them)
    house(b, HOTEL[0], HOTEL[2], 0, 14, 9, 8.4, 7);
    house(b, HALL[0], HALL[2], 0, 12, 8, 5.6, 2);
    house(b, DEALER[0], -14, 0, 10, 8, 3.4, 4);
    const signs: [string, string, number, number, number, number, number, string, string][] = [
      ["hotel", "HOTEL", HOTEL[0], 5.9, -9.38, 4.6, 1.15, "#f2e3bf", "#8c2f2a"],
      ["hall", "TOWN HALL", HALL[0], 3.05, -9.88, 4.4, 0.8, "#f2e3bf", "#2f3a66"],
      ["autos", "AUTOS", DEALER[0], 2.75, -9.88, 3.2, 0.7, "#f2e3bf", "#2f5f3a"],
    ];
    for (const [k, txt, x, y, z, w, h, bg, fg] of signs) { const m = sign(k, txt, w, h, bg, fg); m.position.set(x, y, z); R.add(m); }
    // flag pole at the hall
    b.add(cyl(0.06, 0.08, 9, HALL[0] + 7.5, 0, -9.0, 8), C("#e9e3d6"));

    // ---- the cut-away diorama: the town on its slab, the ore underneath ----
    {
      const [dx] = DIO, X0 = dx - 7, X1 = dx + 7, Z0 = -3.5, Z1 = 3.5;
      B(b, C("#6aab4f"), X0, -0.18, Z0, X1, 0, Z1);
      B(b, C("#8a6a4a"), X0, -1.35, Z0, X1, -0.18, Z1);
      B(b, C("#a8452f"), X0, -3.6, Z0, X1, -1.35, Z1);
      B(b, C("#77727c"), X0, -5.2, Z0, X1, -3.6, Z1);
      const rr = rng(9);
      for (let i = 0; i < 26; i++) { // ore lumps and dark streaks on the cut face
        const x = X0 + 0.4 + rr() * 13.2, y = -1.6 - rr() * 1.8, s = 0.12 + rr() * 0.25;
        b.add(new THREE.IcosahedronGeometry(s, 0).translate(x, y, Z1 + 0.02), C(i % 3 ? "#c45a3a" : "#7a2e22"));
      }
      for (let i = 0; i < 14; i++) b.add(new THREE.IcosahedronGeometry(0.1 + rr() * 0.15, 0).translate(X0 + rr() * 14, -0.5 - rr() * 0.6, Z1 + 0.02), C("#6e5034"));
      B(b, C("#c9b089"), X0, 0, -0.4, X1, 0.02, 0.4); // the mini Main Street
      const cols = [["#ecdab2", "#d27a62"], ["#d8a95f", "#b8644f"], ["#c47a5c", "#8f97a8"], ["#efdcb8", "#c9775a"], ["#ddbd78", "#d27a62"]];
      for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
        const c = cols[(i * 2 + (s > 0 ? 1 : 0)) % 5];
        miniHouse(b, X0 + 1.2 + i * 1.95, s * 1.7, 1.3, 1.1, i === 3 && s < 0 ? 1.4 : 0.7, c[0], c[1]);
      }
      for (let i = 0; i < 6; i++) addMiniTree(b, X0 + 0.6 + i * 2.6, -3.0 + (i % 2) * 0.3);
    }

    // ---- the emptied old town site: foundations + a steam shovel ----
    {
      const [ox] = OLD, st = lam("plinthHD", () => ({ map: stoneHD("copeHD") }));
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
        const x = ox - 32 + i * 12, z = s * 10, w = 8, d = 6.5;
        B(b, st, x - w / 2, 0, z - d / 2, x + w / 2, 0.4, z - d / 2 + 0.3); B(b, st, x - w / 2, 0, z + d / 2 - 0.3, x + w / 2, 0.4, z + d / 2);
        B(b, st, x - w / 2, 0, z - d / 2, x - w / 2 + 0.3, 0.4, z + d / 2); B(b, st, x + w / 2 - 0.3, 0, z - d / 2, x + w / 2, 0.4, z + d / 2);
      }
      // the shovel at the far end, digging toward -x
      const sx = ox + 14, sz = -3, body = C("#7a3a2a"), dark = C("#2f3440");
      B(b, dark, sx - 2.6, 0, sz - 2.2, sx + 2.6, 0.9, sz - 1.2); B(b, dark, sx - 2.6, 0, sz + 1.2, sx + 2.6, 0.9, sz + 2.2);
      B(b, body, sx - 2.4, 0.9, sz - 1.9, sx + 2.6, 3.4, sz + 1.9);
      B(b, C("#5a2a20"), sx - 2.5, 3.4, sz - 2.0, sx + 2.7, 3.7, sz + 2.0);
      b.add(cyl(0.3, 0.3, 2.6, sx + 1.6, 3.6, sz, 12), dark);
      const boom = new THREE.BoxGeometry(9, 0.5, 0.6).translate(-4.5, 0, 0).rotateZ(-0.6).translate(sx - 2.2, 2.0, sz);
      b.add(boom, C("#8a4a32"));
      this.dipper = new THREE.Group();
      const db = new Batch();
      db.add(new THREE.BoxGeometry(0.35, 6, 0.35).translate(0, -3, 0), C("#8a4a32"));
      db.add(new THREE.BoxGeometry(1.6, 1.3, 1.5).translate(-0.3, -6.3, 0), dark);
      db.build(this.dipper);
      this.dipper.position.set(sx - 2.2 - 6.2, 2.0 + 4.2, sz);
      R.add(this.dipper);
      // a dug hole in front of the shovel
      b.add(new THREE.CircleGeometry(5, 24).rotateX(-Math.PI / 2).translate(ox - 4, 0.03, sz), C("#6e3a26"));
    }

    // ---- the open pit: red terraces stepping down to a green pool ----
    {
      const N = 8, dz = 6;
      for (let k = 0; k < N; k++) {
        const s0 = 1 - k * 0.105, s1 = 1 - (k + 1) * 0.105;
        const wall = new THREE.CylinderGeometry(1, 1, dz, 72, 1, true).scale(PIT_A * s0, 1, PIT_B * s0).translate(PIT[0], -dz * k - dz / 2, PIT[2]);
        b.add(wall, lam("pitWall" + (k % 2), () => ({ color: k % 2 ? "#b4583a" : "#c96d44", side: THREE.DoubleSide })));
        const ring = new THREE.Shape(); ring.absellipse(0, 0, PIT_A * s0, PIT_B * s0, 0, Math.PI * 2, false);
        const hole = new THREE.Path(); hole.absellipse(0, 0, PIT_A * s1, PIT_B * s1, 0, Math.PI * 2, true); ring.holes.push(hole);
        b.add(new THREE.ShapeGeometry(ring, 72).rotateX(-Math.PI / 2).translate(PIT[0], -dz * (k + 1), PIT[2]), lam("pitLedge" + (k % 2), () => ({ color: k % 2 ? "#c9925e" : "#b98058", side: THREE.DoubleSide })));
      }
      const pool = new THREE.Shape(); pool.absellipse(0, 0, PIT_A * (1 - N * 0.105), PIT_B * (1 - N * 0.105), 0, Math.PI * 2, false);
      b.add(new THREE.ShapeGeometry(pool, 48).rotateX(-Math.PI / 2).translate(PIT[0], -dz * N + 0.3, PIT[2]), C("#3f8f86"));
      // the rim: the new town's edge and a few trees
      for (let i = 0; i < 9; i++) house(b, PIT[0] - 120 + i * 22, PIT_B + 26, Math.PI, 8, 7, 3.4, i % 8);
      for (let i = 0; i < 60; i++) { const a = hr() * Math.PI * 2, d = 1.12 + hr() * 0.35; prop(b, {} as Kit, "tree_cone", PIT[0] + Math.cos(a) * PIT_A * d, 0, PIT[2] + Math.sin(a) * PIT_B * d * 1.4, 9 + hr() * 6, hr() * 6); }
    }
    b.build(R);

    // ---------------- movers ----------------
    const add = (shots: number[], build: (bb: Batch) => void, pose: Mover["pose"]) => {
      const g = new THREE.Group(), bb = new Batch(); build(bb); bb.build(g); R.add(g);
      this.movers.push({ g, shots, pose });
      return g;
    };
    // the hero house (cream, 8 x 7)
    add([1, 5, 7, 12, 15], (bb) => house(bb, 0, 0, 0, 8, 7, 3.2, 0), (id, t) => { const p = heroAt(id, t)!; this.onLogs(this.movers[0].g, p.x, p.y, p.z, 4, id === 5 && t < ROLL ? -1 : p.x - (heroAt(id, 0)?.x ?? p.x), id !== 12); });
    // three pulled houses (horses, tractor, crawler)
    const PULL: [number, number][] = [[60, 1], [100, 4], [140, 2]];
    PULL.forEach(([x0, si], i) => add([6], (bb) => house(bb, 0, 0, 0, 8, 7, i === 2 ? 5.6 : 3.2, si), (_id, t, f) => {
      const g = this.movers[1 + i].g, x = x0 + 0.6 * (t - HORSES);
      const sub = f < 597 ? 0 : f < 632 ? 1 : 2;
      g.visible = sub === i;
      if (g.visible) this.onLogs(g, x, LIFT, ROAD_Z, 4, x - x0, true);
    }));
    // the queue of houses (aerial)
    QUEUE.forEach((q, i) => add([9], (bb) => house(bb, 0, 0, 0, 8, 7, i % 3 === 1 ? 5.6 : 3.2, q.si), (_id, t, f) => {
      const g = this.movers[4 + i].g; g.visible = f < 966;
      if (g.visible) this.onLogs(g, q.x0 + 0.6 * (t - 29.9), LIFT, ROAD_Z, 4, 0.6 * (t - 29.9), false);
    }));
    const QN = 4 + QUEUE.length;
    // the hotel that tips over (pivot on its +x bottom edge) + the firewood pile that replaces it
    add([9], (bb) => house(bb, -6.5, 0, 0, 13, 9, 8.4, 7), (_id, t, f) => {
      const g = this.movers[QN].g, h = hotelFall(t);
      g.visible = f >= 966 && !h.down;
      g.position.set(h.x + 6.5, LIFT, ROAD_Z); g.rotation.set(0, 0, h.roll);
      if (g.visible && h.roll === 0) this.logsAt(h.x, ROAD_Z, 6.5, 5, h.x - HOTEL_MX0);
    });
    const hotelSign = sign("hotel2", "HOTEL", 4.4, 1.1, "#f2e3bf", "#8c2f2a"); hotelSign.position.set(-6.5, 5.9 - 0.0, 4.56); this.movers[QN].g.add(hotelSign);
    add([9], (bb) => {
      const r = rng(77);
      for (let i = 0; i < 70; i++) {
        const L = 2 + r() * 4.5, a = r() * Math.PI, x = (r() - 0.5) * 12, z = (r() - 0.5) * 8, y = 0.15 + r() * (2.4 - Math.abs(x) * 0.2);
        bb.add(new THREE.BoxGeometry(L, 0.18, 0.4).rotateZ((r() - 0.5) * 0.7).rotateY(a).translate(x, Math.max(0.1, y), z), C(["#b98b55", "#a47746", "#c47a5c", "#8a5a3c"][i % 4]));
      }
      for (let i = 0; i < 10; i++) bb.add(new THREE.BoxGeometry(1.2, 0.9, 0.12).rotateY(r() * 3).rotateX((r() - 0.5) * 1.2).translate((r() - 0.5) * 9, 0.4 + r() * 1.2, (r() - 0.5) * 6), C("#efe3c8"));
    }, (_id, t, f) => { const g = this.movers[QN + 1].g; const h = hotelFall(t); g.visible = f >= 966 && h.down; g.position.set(h.x + 13 + 1.0, 0, ROAD_Z + 0.5); });
    // the club building, two halves
    for (const s of [-1, 1]) add([8], (bb) => house(bb, s * 3.5, 0, 0, 7, 9, 5.6, 5), (_id, t) => {
      const g = this.movers[QN + 2 + (s < 0 ? 0 : 1)].g, d = clubSplit(t);
      this.onLogs(g, CLUB_X + s * d, LIFT, ROAD_Z, 0, 0, false);
      if (s < 0) { this.logsAt(CLUB_X - d - 3.5, ROAD_Z, 3.5, 3, 0); this.logsAt(CLUB_X + d + 3.5, ROAD_Z, 3.5, 3, 0); }
    });
    // the crate of the drag demo, its rollers in 10b
    add([10], (bb) => { const m = lam("crateB", () => ({ map: crateTex() })); bb.add(boxGeo(V(-0.6, 0, -0.6), V(0.6, 1.1, 0.6)), m); }, (_id, t, f) => {
      const g = this.movers[QN + 4].g, x = crateX(t), rolling = f >= 1197;
      g.position.set(x, rolling ? 2 * 0.12 : 0, DRAG_Z);
      g.rotation.set(0, 0, rolling ? 0 : 0.015 * Math.sin(t * 23));
      if (rolling) {
        const d = x - (-92);
        for (let i = 0; i < 3; i++) { let rx = -0.9 + i * 0.9 - 0.5 * d; rx = ((rx + 1.35) % 2.7 + 2.7) % 2.7 - 1.35; this.log(x + rx, 0.12, DRAG_Z, 0.12, 1.6, -0.5 * d / 0.12); }
      }
      this.rope(V(x + 0.6, 0.75, DRAG_Z), V(x + (rolling ? 2.1 : 2.15), 0.95, DRAG_Z + 0.15));
    });
    // the tractor (6b) and the steam crawler (6c): pulling ahead of their houses
    add([6], (bb) => {
      B(bb, C("#5a6470"), -1.4, 0.7, -0.5, 0.9, 1.4, 0.5); B(bb, C("#4a525c"), 0.9, 0.6, -0.55, 1.8, 1.55, 0.55);
      for (const s of [-1, 1]) { bb.add(wheelGeo(0.75, 0.35).translate(-1.0, 0.75, s * 0.85), C("#2f3440")); bb.add(wheelGeo(0.3, 0.37).translate(-1.0, 0.75, s * 0.85), C("#c0453c")); bb.add(wheelGeo(0.42, 0.22).translate(1.2, 0.42, s * 0.7), C("#2f3440")); }
      bb.add(cyl(0.07, 0.07, 1.2, 1.4, 1.5, 0, 8), C("#2b2d33")); B(bb, C("#3a3d47"), -1.3, 1.4, -0.35, -0.7, 1.5, 0.35);
    }, (_id, t, f) => { const g = this.movers[QN + 5].g; g.visible = f >= 597 && f < 632; const x = 100 + 0.6 * (t - HORSES) + 10.5; g.position.set(x, 0, ROAD_Z); if (g.visible) this.rope(V(x - 1.4, 0.9, ROAD_Z), V(x - 10.5 + 4.0, 0.9, ROAD_Z + 0.6)); });
    add([6], (bb) => {
      B(bb, C("#2f3440"), -3.2, 0, -1.9, 3.0, 1.2, -1.0); B(bb, C("#2f3440"), -3.2, 0, 1.0, 3.0, 1.2, 1.9);
      bb.add(new THREE.CylinderGeometry(1.05, 1.05, 5.2, 20).rotateZ(Math.PI / 2).translate(0.2, 2.3, 0), C("#3a3d47"));
      B(bb, C("#7a2e22"), -3.2, 1.2, -1.3, -1.4, 4.2, 1.3); B(bb, C("#5a2a20"), -3.4, 4.2, -1.5, -1.2, 4.45, 1.5);
      bb.add(cyl(0.32, 0.4, 2.6, 2.4, 3.1, 0, 14), C("#22252c"));
      bb.add(new THREE.CylinderGeometry(0.5, 0.5, 0.25, 14).translate(2.4, 5.8, 0), C("#22252c"));
      for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) bb.add(wheelGeo(0.5, 0.95).translate(i * 1.25, 0.6, s * 1.45), C("#22252c"));
    }, (_id, t, f) => { const g = this.movers[QN + 6].g; g.visible = f >= 632; const x = 140 + 0.6 * (t - HORSES) + 11.5; g.position.set(x, 0, ROAD_Z); if (g.visible) this.rope(V(x - 3.2, 1.0, ROAD_Z), V(x - 11.5 + 4.0, 0.9, ROAD_Z)); });
    // the 1914 touring car (dealer lot 14a, the road 14b)
    add([14, 15], (bb) => {
      const green = C("#2f5f3a"), black = C("#1d1b22"), brass = C("#d9a441"), seat = C("#6e3a26");
      B(bb, green, -1.9, 0.55, -0.75, 1.0, 1.15, 0.75); B(bb, green, 1.0, 0.55, -0.55, 2.1, 1.05, 0.55);
      B(bb, brass, 2.1, 0.5, -0.5, 2.22, 1.15, 0.5);
      B(bb, seat, -1.7, 1.15, -0.65, -0.9, 1.6, 0.65); B(bb, seat, -0.2, 1.15, -0.65, 0.5, 1.5, 0.65);
      B(bb, black, -2.0, 0.5, -0.82, 2.1, 0.58, -0.75); B(bb, black, -2.0, 0.5, 0.75, 2.1, 0.58, 0.82);
      B(bb, C("#cfe3f5"), 0.95, 1.15, -0.6, 1.0, 1.75, 0.6);
      bb.add(cyl(0.02, 0.02, 0.5, 0.75, 1.15, 0.0, 6).rotateZ(0.4), black);
      for (const [x, s] of [[-1.25, -1], [-1.25, 1], [1.45, -1], [1.45, 1]] as const) { bb.add(wheelGeo(0.5, 0.14).translate(x, 0.5, s * 0.9), black); bb.add(wheelGeo(0.2, 0.16).translate(x, 0.5, s * 0.9), C("#c9a46a")); }
      for (const s of [-1, 1]) bb.add(new THREE.SphereGeometry(0.14, 12, 8).translate(2.15, 1.05, s * 0.45), brass);
    }, (id, t, f) => {
      const g = this.movers[QN + 7].g;
      g.visible = id === 14;
      if (f < 1697) g.position.set(DEALER[0], 0, DEALER[2]);
      else g.position.set(carX(t), 0, ROAD_Z);
    });
    const carSign = sign("alice", "HIBBING - ALICE  15¢", 2.6, 0.42, "#f2e3bf", "#8c2f2a"); carSign.position.set(-0.5, 0.86, 0.84); this.movers[QN + 7].g.add(carSign);
    const saleSign = sign("sale", "FOR SALE", 1.0, 0.36, "#ffffff", "#c0353a"); saleSign.position.set(-0.4, 0.86, 0.84); this.movers[QN + 7].g.add(saleSign);
    this.movers[QN + 7].g.userData.sale = saleSign; this.movers[QN + 7].g.userData.alice = carSign;
    // the bus (golden end): a 1930s coach
    add([15], (bb) => {
      const blue = C("#2f5a9a"), silver = C("#cfd6de"), black = C("#1d1b22");
      B(bb, silver, -5.2, 0.55, -1.25, 5.0, 1.6, 1.25); B(bb, blue, -5.2, 1.6, -1.25, 5.0, 2.9, 1.25);
      B(bb, blue, -5.0, 2.9, -1.15, 4.6, 3.15, 1.15); B(bb, C("#2a3a5a"), 5.0, 1.5, -1.05, 5.25, 2.6, 1.05);
      for (let i = 0; i < 7; i++) B(bb, C("#ffe7b0"), -4.6 + i * 1.3, 1.85, 1.25, -3.75 + i * 1.3, 2.6, 1.27);
      B(bb, black, -5.25, 0.45, -1.3, 5.3, 0.6, 1.3);
      for (const [x, s] of [[-3.3, -1], [-3.3, 1], [3.4, -1], [3.4, 1]] as const) bb.add(wheelGeo(0.55, 0.3).translate(x, 0.55, s * 1.15), black);
      for (const s of [-1, 1]) bb.add(new THREE.SphereGeometry(0.16, 12, 8).translate(5.25, 1.2, s * 0.8), C("#fff3c8"));
    }, (_id, t) => { const g = this.movers[QN + 8].g; g.position.set(busX(t), 0, HWY_Z); });
    // two screw jacks under the hero's front corners (shot 5)
    add([5], (bb) => { for (const s of [-1, 1]) { bb.add(cyl(0.16, 0.22, 1, s * 3.6, 0, 3.6, 10), C("#3a3d47")); B(bb, C("#3a3d47"), s * 3.6 - 0.35, 1, 3.3, s * 3.6 + 0.35, 1.06, 3.9); } }, (_id, t) => {
      const g = this.movers[QN + 9].g, y = LIFT * smooth((t - (JACK - 0.15)) / 0.6);
      g.visible = t < ROLL + 0.2; g.position.set(20, 0, ROAD_Z); g.scale.set(1, Math.max(0.05, y + 0.02), 1);
    });
    void SLIDE; void ROLLERS; void clamp01; void LOGOUT; void CARRY; void FRONT; void LOG_R;
  }

  // ---- logs and ropes (pooled meshes posed per frame) ----
  private logGeo = new THREE.CylinderGeometry(1, 1, 1, 14).rotateX(Math.PI / 2);
  private logMat = twoTone(new THREE.MeshLambertMaterial({ map: barkTex() }));
  /** one log lying across the road (axis along z) */
  log(x: number, y: number, z: number, r = LOG_R, len = 2 * RAIL_DZ + 1.0, spin = 0, alongX = false) {
    let m = this.logs[this.logN];
    if (!m) { m = new THREE.Mesh(this.logGeo, this.logMat); m.castShadow = true; m.receiveShadow = true; this.root.add(m); this.logs.push(m); }
    this.logN++;
    m.visible = true; m.position.set(x, y, z); m.scale.set(r, r, len); m.rotation.set(0, alongX ? Math.PI / 2 : 0, spin);
  }
  /** logs under a building whose centre is at x (half width `half`, n logs) after travelling d */
  logsAt(x: number, z: number, half: number, n: number, d: number) {
    for (const l of logsUnder(d, half - 0.4, n)) this.log(x + l.rx, RAIL_Y + LOG_R, z, LOG_R, 2 * RAIL_DZ + 1.0, l.spin);
  }
  /** place a building group on the road on its logs; d < 0 = no logs yet (the jack shot slides them in) */
  private onLogs(g: THREE.Group, x: number, y: number, z: number, half: number, d: number, logs: boolean) {
    g.position.set(x, y, z); g.rotation.set(0, 0, 0);
    if (logs && half > 0 && d >= 0) this.logsAt(x, z, half, 4, d);
  }
  private ropeGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  private ropeMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b99a6a" }));
  rope(a: THREE.Vector3, b2: THREE.Vector3, r = 0.03) {
    let m = this.ropes[this.ropeN];
    if (!m) { m = new THREE.Mesh(this.ropeGeo, this.ropeMat); this.root.add(m); this.ropes.push(m); }
    this.ropeN++;
    const d = b2.clone().sub(a), L = d.length();
    m.visible = true; m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(r, L, r);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.12; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, id === 13 && f >= 1512 ? 260 : 120);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 400); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 900; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = id === 9 || id === 13 ? L.fogFar * 1.8 : L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z); mat.map = this.cloudMaps[s.light][i % 4];
    }
    // ---- movers, logs, ropes ----
    this.logN = 0; this.ropeN = 0;
    for (const m of this.movers) {
      m.g.visible = m.shots.includes(id);
      if (m.g.visible) m.pose(id, t, f);
    }
    if (id === 5) { // logs slide in from the front, then roll
      const hp = heroAt(5, t)!;
      if (t >= SLIDE - 0.1) {
        const k = smooth((t - SLIDE) / 0.5), dz = 6.5 * (1 - k);
        if (t < ROLL) for (const l of logsUnder(0, 3.6, 4)) this.log(20 + l.rx, RAIL_Y + LOG_R, ROAD_Z + dz);
        else this.logsAt(hp.x, ROAD_Z, 4, 4, hp.x - 20);
      }
    }
    if (id === 12) { // three logs under the house, the fourth rolls out the back and is carried to the front
      const hp = heroAt(12, t)!, d = hp.x - 70;
      for (const l of logsUnder(d, 3.6, 3)) this.log(hp.x + l.rx * 0.75 + 0.6, RAIL_Y + LOG_R, ROAD_Z, LOG_R, 2 * RAIL_DZ + 1, l.spin);
      const lx = logX12(t);
      if (lx.carried) this.log(lx.x, Math.max(RAIL_Y + LOG_R, lx.y), ROAD_Z + 4.6, LOG_R, 3.2, 0.0, true);
      else this.log(lx.x, RAIL_Y + LOG_R, ROAD_Z, LOG_R, 2 * RAIL_DZ + 1, -(lx.x - 66) / LOG_R);
    }
    if (id === 6) { // the horse team's traces and the hero ropes
      if (f < 597) { const x = 60 + 0.6 * (t - HORSES); for (const dz of [-0.6, 0.6]) this.rope(V(x + 4.0, 1.0, ROAD_Z + dz * 0.5), V(x + 8.6, 1.05, ROAD_Z + dz)); }
    }
    if (id === 1) { const x = heroAt(1, t)!.x; for (const dz of [-0.6, 0.6]) this.rope(V(x + 4.0, 1.0, ROAD_Z + dz * 0.5), V(x + 8.6, 1.05, ROAD_Z + dz)); }
    if (id === 15) { const x = heroAt(15, t)!.x; for (const dz of [-0.6, 0.6]) this.rope(V(x + 4.0, 1.0, ROAD_Z + dz * 0.5), V(x + 8.6, 1.05, ROAD_Z + dz)); }
    for (let i = this.logN; i < this.logs.length; i++) this.logs[i].visible = false;
    for (let i = this.ropeN; i < this.ropes.length; i++) this.ropes[i].visible = false;
    this.dipper.rotation.z = 0.25 * Math.sin(t * 1.6);
    const car = this.movers.find((m) => m.g.userData.sale)!.g;
    (car.userData.sale as THREE.Mesh).visible = f < 1697; (car.userData.alice as THREE.Mesh).visible = f >= 1697;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = stage(id, f, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of stg.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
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
const HOTEL_MX0 = -120;
const addMiniTree = (b: Batch, x: number, z: number) => {
  b.add(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 6).translate(x, 0.15, z), lam("barkHD", () => ({ color: "#8f5d3b" })));
  b.add(new THREE.ConeGeometry(0.28, 0.75, 10).translate(x, 0.62, z), lam("mtree", () => ({ color: "#4c9a37" })));
};
/** per-shot sun overrides (camera-relative degrees) */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 15: { az: -25, el: 8 }, 13: { az: 120, el: 45 }, 3: { az: 150, el: 40 } };
