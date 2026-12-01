// The whole place as one three.js scene: Pascagoula 1942 (a sandy street of small houses, the police station, the
// chemist's house, the barber shop), the shipyard on the bay (hull on the slipway, cranes, floodlights), and the
// open-fronted interior sets far to the west (bedrooms, the courtroom, a cell, the polygraph desk) plus the prison gate.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, Ray, house, prop, setSight, quad } from "./build";
import { ctex, rep, waterNear, waterFar, cloudHD, grassHD, rng, planksHD, stoneHD } from "./paint";
import { LIGHTS, LOOK, LightPreset, LightName } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, camAt, V3, ShotDef, PEATTIE, WIN_P, HEIDEL, WIN_H, CHEM, POLICE, SHOP, SHIP, GATE, ROOM, COURT, CELL, PGRAPH,
  BONK, LIGHTS_OUT,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const moonTex = () => ctex("moonDisc", 256, 256, (g) => {
  g.fillStyle = "#fff6dc"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  for (const [x, y, r] of [[90, 100, 22], [160, 150, 30], [120, 180, 14], [170, 80, 12]] as const) { g.fillStyle = "rgba(200,190,170,0.45)"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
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
const sandTex = () => ctex("roadSand", 1024, 1024, (g, r) => {
  g.fillStyle = "#d9c08c"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 26; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 80 + r() * 220, light = r() > 0.5;
    for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, light ? "rgba(245,225,180,0.35)" : "rgba(180,150,105,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? "rgba(140,110,75,0.35)" : "rgba(255,245,220,0.4)"; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  g.strokeStyle = "rgba(150,120,85,0.3)"; g.lineWidth = 5; // tyre ruts
  for (const y of [300, 360, 660, 720]) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + 6 * Math.sin(x * 0.02 + y)); g.stroke(); }
});
const concreteTex = () => ctex("concrete", 512, 512, (g, r) => {
  g.fillStyle = "#bdb6aa"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,85,80,0.25)" : "rgba(255,255,255,0.2)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  g.fillStyle = "rgba(80,75,70,0.5)"; g.fillRect(0, 254, 512, 3); g.fillRect(254, 0, 3, 512);
});
const crateTex = () => ctex("crateB", 256, 256, (g) => {
  g.fillStyle = "#b98b55"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#a47746"; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64 + 60, 256, 4);
  g.strokeStyle = "#6e4a2a"; g.lineWidth = 16; g.strokeRect(8, 8, 240, 240);
  g.beginPath(); g.moveTo(16, 16); g.lineTo(240, 240); g.stroke();
});
const latticeTex = () => ctex("lattice", 128, 512, (g) => {
  g.clearRect(0, 0, 128, 512);
  g.strokeStyle = "#d9a441"; g.lineWidth = 14;
  g.strokeRect(7, -10, 114, 540);
  g.lineWidth = 9;
  for (let y = 0; y < 512; y += 128) { g.beginPath(); g.moveTo(8, y); g.lineTo(120, y + 128); g.moveTo(120, y); g.lineTo(8, y + 128); g.stroke(); g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
});
const poleTex = () => ctex("barberPole", 128, 256, (g) => {
  g.fillStyle = "#f4f1ea"; g.fillRect(0, 0, 128, 256);
  for (let k = -2; k < 6; k++) for (const [c, o] of [["#d23b3b", 0], ["#3f5fb0", 64]] as const) {
    g.fillStyle = c; g.beginPath(); const y = k * 128 + o;
    g.moveTo(0, y); g.lineTo(128, y - 64); g.lineTo(128, y - 64 + 30); g.lineTo(0, y + 30); g.fill();
  }
});
const shopWinTex = () => ctex("shopWindow", 512, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#ffe7b0"); gr.addColorStop(1, "#f2b66a");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "rgba(120,70,40,0.55)"; // barber chair and the mirror, seen through the glass
  g.fillRect(70, 40, 150, 90); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(80, 48, 130, 74);
  g.fillStyle = "rgba(110,40,40,0.7)"; g.fillRect(300, 120, 110, 70); g.fillRect(310, 70, 90, 60); g.fillRect(340, 190, 30, 50);
  g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(254, 0, 6, 256); g.fillRect(0, 0, 512, 6); g.fillRect(0, 250, 512, 6);
});
const nightWinTex = () => ctex("nightWin", 128, 192, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, "#ffd99a"); gr.addColorStop(1, "#f0a860");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 192);
  g.fillStyle = "#f7f2e8"; g.fillRect(61, 0, 6, 192); g.fillRect(0, 84, 128, 6);
  g.fillStyle = "rgba(160,60,50,0.5)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(50, 0); g.lineTo(0, 140); g.fill(); g.beginPath(); g.moveTo(128, 0); g.lineTo(78, 0); g.lineTo(128, 140); g.fill();
});
const screenTex = () => ctex("winScreen", 128, 192, (g) => {
  g.fillStyle = "rgba(40,44,60,0.55)"; g.fillRect(0, 0, 128, 192);
  g.strokeStyle = "rgba(190,195,210,0.5)"; g.lineWidth = 1;
  for (let x = 0; x < 128; x += 4) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 192); g.stroke(); }
  for (let y = 0; y < 192; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
  g.strokeStyle = "#e9e2d4"; g.lineWidth = 8; g.strokeRect(4, 4, 120, 184);
});
const panelTex = () => ctex("woodPanel", 512, 512, (g, r) => {
  g.fillStyle = "#7a4d30"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 128) {
    g.fillStyle = "#8a5a3a"; g.fillRect(x + 14, 20, 100, 210); g.fillRect(x + 14, 280, 100, 210);
    g.strokeStyle = "#4e2f1c"; g.lineWidth = 5; g.strokeRect(x + 14, 20, 100, 210); g.strokeRect(x + 14, 280, 100, 210);
  }
  for (let i = 0; i < 400; i++) { g.fillStyle = r() < 0.5 ? "rgba(60,35,20,0.2)" : "rgba(255,220,180,0.08)"; g.fillRect(r() * 512, r() * 512, 1, 8 + r() * 30); }
});
const wallpaperTex = (key: string, base: string, dots: string) => ctex("paper" + key, 256, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.fillStyle = dots;
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < 256; x += 32) { g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
  g.fillStyle = "rgba(0,0,0,0.06)"; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 2, 256);
});
const nightOutTex = () => ctex("nightOut", 128, 128, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#1c2a55"); gr.addColorStop(1, "#3a5088");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#fff6dc"; for (const [x, y] of [[20, 20], [90, 34], [60, 70], [110, 90]] as const) g.fillRect(x, y, 3, 3);
  g.fillStyle = "#16223a"; g.beginPath(); g.moveTo(0, 128); g.lineTo(0, 100); g.quadraticCurveTo(40, 80, 70, 104); g.quadraticCurveTo(100, 90, 128, 110); g.lineTo(128, 128); g.fill();
});
const dayOutTex = () => ctex("dayOut", 128, 128, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#7fb2ea"); gr.addColorStop(1, "#cfe3f5");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#6aab4f"; g.beginPath(); g.moveTo(0, 128); g.lineTo(0, 100); g.quadraticCurveTo(40, 80, 70, 104); g.quadraticCurveTo(100, 90, 128, 110); g.lineTo(128, 128); g.fill();
});

const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 10) => new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y + h / 2, z);
const B = (b: Batch, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1)), m);

/** the hull of a 1940s freighter on the slipway, bow toward +z; returns nothing (batched) */
const hull = (b: Batch) => {
  const [cx, , cz] = SHIP, L = 50, bw = 5.2;
  const outline = (inset: number) => {
    const s = new THREE.Shape(), z0 = cz - L / 2, z1 = cz + L / 2, w = bw - inset;
    // shape (x, y) = (world x - cx, -(world z))
    s.moveTo(-w, -(z0 + inset)); s.lineTo(w, -(z0 + inset));
    s.lineTo(w, -(z1 - 12)); s.quadraticCurveTo(w * 0.8, -(z1 - 3), 0, -(z1 - inset)); s.quadraticCurveTo(-w * 0.8, -(z1 - 3), -w, -(z1 - 12));
    s.closePath();
    return s;
  };
  const ex = (inset: number, y0: number, h: number) => {
    const g = new THREE.ExtrudeGeometry(outline(inset), { depth: h, bevelEnabled: false, curveSegments: 10 });
    g.rotateX(-Math.PI / 2); g.translate(cx, y0, 0);
    return g;
  };
  b.add(ex(0.35, 1.6, 2.6), lam("hullRed", () => ({ color: "#9a3f30" })));
  b.add(ex(0, 4.2, 5.6), lam("hullGrey", () => ({ color: "#8d949c" })));
  b.add(ex(0.15, 9.8, 0.25), lam("deck", () => ({ color: "#a58a62" })));
  // superstructure + funnel
  B(b, lam("superW", () => ({ color: "#e9e3d6" })), cx - 3.2, 10, cz - 18, cx + 3.2, 14, cz - 10);
  B(b, lam("superW", () => ({ color: "#e9e3d6" })), cx - 2.4, 14, cz - 17, cx + 2.4, 16, cz - 12);
  b.add(cyl(1.1, 1.3, 4.5, cx, 15.5, cz - 20, 16), lam("funnel", () => ({ color: "#2f3440" })));
  // cradle blocks + scaffolding poles with plank walks along both sides
  const wood = lam("scaff", () => ({ color: "#9a7550" }));
  for (let z = cz - 23; z <= cz + 20; z += 4) {
    B(b, lam("cradle", () => ({ color: "#6e5a46" })), cx - 3, 0, z - 0.6, cx + 3, 1.6, z + 0.6);
    for (const s of [-1, 1]) b.add(cyl(0.07, 0.07, 11, cx + s * 6.6, 0, z, 6), wood);
  }
  for (const s of [-1, 1]) for (const y of [3.5, 7, 10.4]) B(b, wood, cx + s * 6.6 - 0.45, y, cz - 23, cx + s * 6.6 + 0.45, y + 0.12, cz + 20);
};
const crane = (b: Batch, x: number, z: number, yaw: number, h = 30) => {
  const lat = lam("lattice", () => ({ map: rep(latticeTex(), 1, 1), alphaTest: 0.5, side: THREE.DoubleSide, transparent: false }));
  const tower = new THREE.BoxGeometry(1.6, h, 1.6), uv = tower.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (h / 6));
  b.add(tower, lat, new THREE.Matrix4().makeTranslation(x, h / 2, z));
  const jib = new THREE.BoxGeometry(1.2, 1.2, 26), ju = jib.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < ju.count; i++) ju.setX(i, ju.getX(i) * 4);
  const m = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, h + 0.9, z);
  b.add(jib, lat, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 8)));
  b.add(new THREE.BoxGeometry(2.6, 2.4, 3), lam("craneCab", () => ({ color: "#c8453a" })), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -1.6, 0)));
  b.add(new THREE.BoxGeometry(2.2, 2, 2.4), lam("counterW", () => ({ color: "#5a5d66" })), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.4, -5)));
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 9, 4).translate(0, -4.5, 0), lam("cable", () => ({ color: "#2b2d33" })), m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 18)));
};

/** an open-fronted bedroom set: back wall (with an open window) at z -2.5, left wall at x rx - 3 */
const room = (b: Batch, rx: number, wall: string, dots: string, beds: ([number, number] | [number, number, boolean])[], wx = rx + 1.6, extra?: (b: Batch) => void) => {
  const W = lam("room" + wall, () => ({ map: rep(wallpaperTex(wall, wall, dots), 6, 3) }));
  b.add(quad(V(rx - 3, 0.005, 2.5), V(rx + 3, 0.005, 2.5), V(rx + 3, 0.005, -2.5), V(rx - 3, 0.005, -2.5), 2, 2), lam("planksHD", () => ({ map: planksHD() })));
  const z0 = -2.65, z1 = -2.5, H = 2.8, w0 = wx - 0.6, w1 = wx + 0.6, y0 = 1.0, y1 = 2.2;
  B(b, W, rx - 3.15, 0, z0, w0, H, z1); B(b, W, w1, 0, z0, rx + 3.15, H, z1);
  B(b, W, w0, 0, z0, w1, y0, z1); B(b, W, w0, y1, z0, w1, H, z1);
  B(b, W, rx - 3.15, 0, z1, rx - 3, H, 2.5);
  const trim = lam("roomTrim", () => ({ color: "#efe6d2" }));
  B(b, trim, w0 - 0.1, y0 - 0.08, z1, w1 + 0.1, y0, z1 + 0.12); B(b, trim, w0 - 0.1, y1, z1, w1 + 0.1, y1 + 0.1, z1 + 0.06);
  B(b, trim, w0 - 0.1, y0, z1, w0, y1, z1 + 0.06); B(b, trim, w1, y0, z1, w1 + 0.1, y1, z1 + 0.06);
  B(b, trim, rx - 3, 0, z1, rx + 3, 0.14, z1 + 0.03); B(b, trim, rx - 3, 0, z1, rx - 2.97, 0.14, 2.5);
  const curt = lam("curtain" + wall, () => ({ color: "#d8c3a0" }));
  B(b, curt, w0 - 0.38, y0 - 0.15, z1, w0 - 0.1, y1 + 0.12, z1 + 0.1); B(b, curt, w1 + 0.1, y0 - 0.15, z1, w1 + 0.38, y1 + 0.12, z1 + 0.1);
  const frame = lam("bedFrame", () => ({ color: "#8a5a3a" })), sheet = lam("sheet", () => ({ color: "#e9e6df" }));
  for (const [x0, x1, flip] of beds) {
    B(b, frame, x0, 0.18, -2.45, x1, 0.42, -1.35);
    B(b, sheet, x0 + 0.05, 0.42, -2.42, x1 - 0.05, 0.5, -1.38);
    B(b, frame, x0 - 0.08, 0, -2.47, x0, flip ? 0.72 : 1.05, -1.33); B(b, frame, x1, 0, -2.47, x1 + 0.08, flip ? 1.05 : 0.72, -1.33);
    for (const x of [x0 + 0.05, x1 - 0.05]) B(b, frame, x - 0.04, 0, -1.4, x + 0.04, 0.2, -1.36);
  }
  B(b, lam("rug", () => ({ color: "#a8553a" })), rx - 2.2, 0.006, -1.2, rx + 0.6, 0.012, 0.3);
  B(b, lam("picFrame", () => ({ color: "#5a3b2a" })), rx - 1.6, 1.55, z1, rx - 0.6, 2.2, z1 + 0.04);
  B(b, lam("picArt", () => ({ color: "#6f9a5e" })), rx - 1.52, 1.62, z1 + 0.04, rx - 0.68, 2.13, z1 + 0.05);
  extra?.(b);
};

/** every lens position of the film looking at its subject (houses / trees there are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 3) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};
/** front-window centres of a house built by house(): [local x, sill y] */
const winsOf = (w: number) => { const n = Math.max(1, Math.floor(w / 2.2)); return Array.from({ length: n }, (_, i) => i).filter((i) => i !== Math.floor(n / 2)).map((i) => -w / 2 + ((i + 0.5) * w) / n); };

const INTERIOR = new Set(["hook", "convent", "twins", "couple", "court", "sentence", "pgraph", "spy"]);

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite; private moon: THREE.Sprite; private stars: THREE.Points;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<LightName, THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private nightOnly: THREE.Object3D[] = [];
  private heidelLit: THREE.Mesh;
  private shopWin: THREE.MeshBasicMaterial; private pole: THREE.Texture;
  private outMats: THREE.MeshBasicMaterial[] = []; private views: THREE.Mesh[] = [];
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
    this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), color: new THREE.Color(1.6, 1.55, 1.4), fog: false, depthWrite: false, transparent: true }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5; this.moon.renderOrder = -0.5;
    for (const m of [this.sunDisc, this.sunHalo, this.moon]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    { // stars
      const r = rng(5), p: number[] = [];
      for (let i = 0; i < 700; i++) { const a = r() * Math.PI * 2, el = 0.08 + Math.asin(r()) * 0.95; p.push(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p.map((v) => v * 1000), 3));
      this.stars = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(1.3, 1.3, 1.2), size: 2.2, sizeAttenuation: false, fog: false, depthWrite: false }));
      this.stars.frustumCulled = false; this.stars.layers.set(NOINK); this.stars.renderOrder = -0.8; R.add(this.stars);
    }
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

    // ---- ground ----
    const b = new Batch();
    const grassM = lam("grassHD", () => ({ map: rep(grassHD(), 1, 1) }));
    const sandM = lam("roadSand", () => ({ map: sandTex() }));
    const flat = (x0: number, x1: number, z0: number, z1: number, y: number, m: THREE.Material, t = 4) =>
      b.add(quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / t, (z1 - z0) / t), m);
    flat(-620, 420, -74, 260, 0, grassM, 4);
    flat(-620, 420, -78, -74, -0.2, sandM, 6);
    flat(-120, 140, -3.6, 3.6, 0.02, sandM, 8);            // the street
    flat(PEATTIE[0] - 4.5, PEATTIE[0] + 4.5, -9.5, -7.9, 0.03, sandM, 3); // sandy bed under the Peatties' windows
    flat(HEIDEL[0] - 4.5, HEIDEL[0] + 4.5, -9.5, -7.9, 0.03, sandM, 3);
    flat(CHEM[0] - 1.6, CHEM[0] - 0.6, 3.6, 9.5, 0.025, sandM, 2);  // the chemist's front path
    flat(POLICE[0] - 2, POLICE[0] + 2, -9.6, -3.6, 0.025, sandM, 2);
    flat(GATE[0] - 4, GATE[0] + 4, 30, 60, 0.03, sandM, 6);
    flat(SHIP[0] - 30, SHIP[0] + 36, -80, -4, 0.035, lam("concrete", () => ({ map: concreteTex() })), 8);

    // ---- town ----
    setSight(sightLines());
    const hr = rng(42);
    const KEYS = [PEATTIE[0], HEIDEL[0], CHEM[0], POLICE[0], SHOP[0]];
    const lit: [number, number, number, number][] = []; // x, y, z, yaw of lit windows at night
    for (const side of [-1, 1]) for (let x = -110; x <= 130; x += 13) {
      const z = side * 13, yaw = side < 0 ? 0 : Math.PI;
      if (KEYS.some((k) => Math.abs(k - x) < 11 && Math.sign(z) === Math.sign(k === CHEM[0] || k === SHOP[0] ? 1 : -1))) continue;
      const si = Math.floor(hr() * 8), w = 8 + Math.round(hr() * 2), h = 3.2;
      house(b, x + (hr() - 0.5) * 2, z + side * hr() * 1.5, yaw, w, 7, h, si);
      if (hr() < 0.5) for (const lx of winsOf(w)) if (hr() < 0.6) lit.push([x + (side < 0 ? lx : -lx), 1.525, z - side * 3.53, yaw]);
      if (hr() < 0.7) prop(b, {} as Kit, hr() < 0.5 ? "tree_oak" : "tree_default", x + 6.5, 0, z - side * 2, 6 + hr() * 3, hr() * 6);
    }
    for (let i = 0; i < 90; i++) { // trees behind the rows
      const x = -120 + hr() * 260, z = (hr() < 0.5 ? -1 : 1) * (24 + hr() * 50);
      prop(b, {} as Kit, ["tree_oak", "tree_default", "tree_cone"][i % 3], x, 0, z, 7 + hr() * 6, hr() * 6);
    }
    setSight([]);
    // key houses (never culled: their own shots look at them)
    house(b, PEATTIE[0], PEATTIE[2], 0, 9, 7, 3.2, 0);
    house(b, HEIDEL[0], HEIDEL[2], 0, 9, 7, 3.2, 4);
    house(b, CHEM[0], CHEM[2], Math.PI, 9, 7, 3.2, 2);
    house(b, POLICE[0], POLICE[2], 0, 12, 8, 6, 7);
    for (const lx of winsOf(9)) if (lx > 0) lit.push([PEATTIE[0] + lx, 1.525, PEATTIE[2] + 3.53, 0]);
    // police steps
    const stepM = lam("stepStone", () => ({ map: rep(stoneHD("copeHD"), 1, 1) }));
    for (let i = 0; i < 3; i++) B(b, stepM, POLICE[0] - 1.6, i * 0.15, -11, POLICE[0] + 1.6, (i + 1) * 0.15, -9.6 - 0.5 * i);
    // the chemist's back yard: bushes and a washing-line post
    prop(b, {} as Kit, "plant_bush", CHEM[0] - 0.6, 0, 17.4, 1.1, 1);
    prop(b, {} as Kit, "plant_bush", CHEM[0] - 1.4, 0, 20.4, 1.1, 2);
    prop(b, {} as Kit, "tree_oak", CHEM[0] - 4, 0, 23, 7, 3);
    // street lamps
    const poleM = lam("lampPole", () => ({ color: "#2f3440" }));
    const bulbs: THREE.Vector3[] = [];
    for (let x = -100; x <= 120; x += 22) for (const z of [-4.4, 4.4]) {
      if ((Math.abs(x - SHOP[0]) < 4 || Math.abs(x - 12) < 4) && z > 0) continue;
      b.add(cyl(0.07, 0.1, 4.2, x, 0, z, 8), poleM);
      B(b, poleM, x - 0.05, 4.0, z - (z > 0 ? 0.8 : 0), x + 0.05, 4.08, z + (z < 0 ? 0.8 : 0));
      bulbs.push(V(x, 3.85, z + (z > 0 ? -0.75 : 0.75)));
    }
    // ---- the barber shop ----
    {
      const [sx, , sz] = SHOP, x0 = sx - 4, x1 = sx + 4, zf = sz - 3, zb = sz + 3, H = 3.8;
      const wall = lam("shopWall", () => ({ color: "#d9c39a" })), trim = lam("shopTrim", () => ({ color: "#3f5f8a" }));
      B(b, wall, x0, 0, zf + 0.15, x1, H, zb);
      B(b, wall, x0, 0, zf, x0 + 0.8, H, zf + 0.15); B(b, wall, x0 + 4.8, 0, zf, x0 + 5.4, H, zf + 0.15); B(b, wall, x0 + 6.4, 0, zf, x1, H, zf + 0.15);
      B(b, wall, x0 + 0.8, 0, zf, x0 + 4.8, 0.8, zf + 0.15); B(b, wall, x0 + 0.8, 2.6, zf, x0 + 6.4, H, zf + 0.15);
      B(b, trim, x0 - 0.1, H - 0.1, zf - 0.15, x1 + 0.1, H + 0.35, zb + 0.1);
      B(b, trim, x0 + 0.7, 0.7, zf - 0.12, x0 + 4.9, 0.8, zf + 0.02);
      const aw = new THREE.BoxGeometry(4.6, 0.08, 1.1), am = lam("awning", () => ({ map: ctex("awningStripe", 256, 32, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4f1ea" : "#c8453a"; g.fillRect(i * 32, 0, 32, 32); } }) }));
      b.add(aw, am, new THREE.Matrix4().compose(V(x0 + 2.8, 2.85, zf - 0.5), new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.38), V(1, 1, 1)));
      B(b, trim, x0 + 6.8, 2.95, zf - 0.62, x0 + 6.88, 3.03, zf); // sign bracket
      this.shopWin = new THREE.MeshBasicMaterial({ map: shopWinTex(), color: new THREE.Color(2.1, 1.7, 1.2) });
      const win = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.8), this.shopWin); win.position.set(x0 + 2.8, 1.7, zf + 0.03); win.rotation.y = Math.PI; R.add(win);
      const door = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.3), new THREE.MeshBasicMaterial({ color: "#111522" })); door.position.set(x0 + 5.9, 1.15, zf + 0.03); door.rotation.y = Math.PI; R.add(door);
      this.pole = poleTex(); this.pole.wrapS = this.pole.wrapT = THREE.RepeatWrapping; this.pole.repeat.set(1, 2);
      const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.2, 20), twoTone(new THREE.MeshLambertMaterial({ map: this.pole })));
      pm.position.set(x0 + 5.1, 1.95, zf - 0.22); R.add(pm);
      for (const y of [1.33, 2.57]) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), twoTone(new THREE.MeshLambertMaterial({ color: "#e9e3d6" }))); c.position.set(x0 + 5.1, y, zf - 0.22); R.add(c); }
      B(b, trim, x0 + 5.05, 1.25, zf - 0.22, x0 + 5.15, 1.3, zf); B(b, trim, x0 + 5.05, 2.6, zf - 0.22, x0 + 5.15, 2.65, zf);
    }
    // ---- the shipyard ----
    hull(b);
    crane(b, SHIP[0] - 16, SHIP[2] - 4, Math.PI / 2 + 0.3, 30);
    crane(b, SHIP[0] + 17, SHIP[2] + 10, -Math.PI / 2 - 0.4, 28);
    const crate = lam("crateB", () => ({ map: crateTex() }));
    for (const [x, z, n] of [[214.5, -16.8, 3], [212.6, -17.2, 2], [216.4, -18.0, 2], [186, -12, 3], [184, -14, 2]] as const)
      for (let k = 0; k < n; k++) B(b, crate, x - 0.6, k * 1.0, z - 0.6, x + 0.6, (k + 1) * 1.0, z + 0.6);
    const floods: THREE.Vector3[] = [];
    for (const [x, z] of [[188, -6], [212, -6], [178, -40], [222, -60]] as const) { b.add(cyl(0.12, 0.16, 12, x, 0, z, 8), poleM); floods.push(V(x, 12.2, z)); }
    for (let x = 160; x <= 240; x += 3) b.add(cyl(0.05, 0.05, 2, x, 0, -2.5, 6), poleM); // yard fence
    B(b, poleM, 160, 1.85, -2.55, 240, 1.92, -2.45); B(b, poleM, 160, 0.9, -2.55, 240, 0.96, -2.45);

    // ---- interiors ----
    const nightOut = new THREE.MeshBasicMaterial({ map: nightOutTex() }), dayOut = new THREE.MeshBasicMaterial({ map: dayOutTex() });
    this.outMats = [nightOut, dayOut];
    const view = (rx: number, wx = rx + 1.6) => { // the view through an open window: a painted backdrop just outside
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.0), nightOut); m.position.set(wx, 1.6, -3.4); m.layers.set(NOINK); this.views.push(m); R.add(m);
    };
    const stand = (bb: Batch, x: number) => { // nightstand with a wallet and a pocket watch on it
      B(bb, lam("bedFrame", () => ({ color: "#8a5a3a" })), x - 0.25, 0, -2.45, x + 0.25, 0.6, -2.0);
      B(bb, lam("wallet", () => ({ color: "#4a2e1e" })), x - 0.15, 0.6, -2.3, x + 0.02, 0.63, -2.18);
      bb.add(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 16).translate(x + 0.12, 0.61, -2.22), lam("watchGold", () => ({ color: "#e0b84a" })));
      B(bb, lam("bills", () => ({ color: "#9cc48a" })), x - 0.12, 0.63, -2.28, x + 0.0, 0.64, -2.2);
    };
    const bedOf = (rx: number): [number, number] => [rx - 1.8, rx + 0.2];
    room(b, ROOM.hook, "#c9b98f", "#a58d63", [bedOf(ROOM.hook)], undefined, (bb) => stand(bb, ROOM.hook + 0.6));
    view(ROOM.hook);
    const RC = ROOM.convent;
    room(b, RC, "#cfd3c4", "#aab09a", [[RC - 2.2, RC - 0.2, true], [RC + 0.0, RC + 2.0]], RC + 2.3, (bb) => {
      B(bb, lam("crossWood", () => ({ color: "#6e4a2a" })), RC - 0.14, 1.6, -2.5, RC - 0.06, 2.15, -2.46);
      B(bb, lam("crossWood", () => ({ color: "#6e4a2a" })), RC - 0.28, 1.95, -2.5, RC + 0.08, 2.02, -2.46);
    });
    view(RC, RC + 2.3);
    room(b, ROOM.twins, "#e3c9a8", "#c9a27a", [bedOf(ROOM.twins)]); view(ROOM.twins);
    room(b, ROOM.couple, "#e6d3a8", "#c9b080", [bedOf(ROOM.couple)], undefined, (bb) => stand(bb, ROOM.couple + 0.6)); view(ROOM.couple);
    room(b, ROOM.worker, "#c9b39a", "#a88f74", [[ROOM.worker - 1.8, ROOM.worker + 0.2, true]]); view(ROOM.worker);
    // courtroom
    {
      const c = COURT, pan = lam("woodPanel", () => ({ map: rep(panelTex(), 2, 1) })), wood = lam("benchWood", () => ({ color: "#7a4b2a" }));
      b.add(quad(V(c - 4, 0.005, 3), V(c + 4, 0.005, 3), V(c + 4, 0.005, -3), V(c - 4, 0.005, -3), 2, 2), lam("planksHD", () => ({ map: planksHD() })));
      b.add(quad(V(c - 4, 0, -2.6), V(c + 4, 0, -2.6), V(c + 4, 4, -2.6), V(c - 4, 4, -2.6), 2, 1), pan);
      B(b, wood, c - 1.9, 0, -1.0, c + 1.9, 1.25, -0.3);
      B(b, lam("benchTop", () => ({ color: "#5e3920" })), c - 2.0, 1.25, -1.1, c + 2.0, 1.33, -0.2);
      for (let k = -1; k <= 1; k++) B(b, lam("benchPanel", () => ({ color: "#8a5a3a" })), c + k * 1.2 - 0.45, 0.2, -0.32, c + k * 1.2 + 0.45, 1.05, -0.28);
      B(b, lam("leather", () => ({ color: "#7a2e2e" })), c - 0.5, 0, -2.3, c + 0.5, 2.5, -2.05);
      b.add(cyl(0.11, 0.12, 0.06, c + 0.55, 1.33, -0.6, 16), lam("benchTop", () => ({ color: "#5e3920" })));
      B(b, lam("sealGold", () => ({ color: "#c9a44a" })), c - 0.5, 2.9, -2.58, c + 0.5, 3.6, -2.55);
    }
    // cell
    {
      const c = CELL, st = lam("cellStone", () => ({ map: rep(stoneHD("wallHD"), 2, 1) })), iron = lam("iron", () => ({ color: "#3a3d47" }));
      b.add(quad(V(c - 3, 0.005, 3), V(c + 3, 0.005, 3), V(c + 3, 0.005, -2), V(c - 3, 0.005, -2), 2, 2), lam("concrete", () => ({ map: concreteTex() })));
      b.add(quad(V(c - 3, 0, -1.6), V(c + 3, 0, -1.6), V(c + 3, 3.2, -1.6), V(c - 3, 3.2, -1.6), 2, 1), st);
      b.add(quad(V(c - 2.2, 0, 1.5), V(c - 2.2, 0, -1.6), V(c - 2.2, 3.2, -1.6), V(c - 2.2, 3.2, 1.5), 1, 1), st);
      B(b, lam("bunk", () => ({ color: "#6e5a46" })), c - 1.4, 0.2, -1.6, c + 0.8, 0.42, -0.85);
      B(b, lam("blanketG", () => ({ color: "#6b7a5c" })), c - 1.35, 0.42, -1.58, c + 0.75, 0.48, -0.88);
      for (const x of [c - 1.3, c + 0.7]) B(b, iron, x - 0.03, 0, -0.95, x + 0.03, 0.2, -0.89);
      for (let x = c - 2.1; x <= c + 2.1; x += 0.3) b.add(cyl(0.025, 0.025, 2.9, x, 0, 0.6, 8), iron);
      for (const y of [0.05, 0.72, 2.85]) B(b, iron, c - 2.2, y, 0.56, c + 2.2, y + 0.06, 0.64);
      B(b, iron, c - 0.4, 2.2, -1.62, c + 0.4, 2.8, -1.58);
      const sky = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.5), dayOut); sky.position.set(c, 2.5, -1.57); sky.layers.set(NOINK); R.add(sky);
      for (let x = c - 0.3; x <= c + 0.31; x += 0.15) b.add(cyl(0.015, 0.015, 0.5, x, 2.25, -1.55, 6), iron);
    }
    // polygraph desk
    {
      const c = PGRAPH;
      b.add(quad(V(c - 3, 0.005, 3), V(c + 3, 0.005, 3), V(c + 3, 0.005, -3), V(c - 3, 0.005, -3), 2, 2), lam("planksHD", () => ({ map: planksHD() })));
      b.add(quad(V(c - 3, 0, -2.2), V(c + 3, 0, -2.2), V(c + 3, 3, -2.2), V(c - 3, 3, -2.2), 3, 1.5), lam("officeWall", () => ({ map: rep(wallpaperTex("office", "#a9bfa4", "#8fa58a"), 4, 2) })));
      B(b, lam("desk", () => ({ color: "#7a4b2a" })), c - 1.0, 0.7, -0.45, c + 1.0, 0.78, 0.45);
      for (const [x, z] of [[c - 0.9, -0.35], [c + 0.9, -0.35], [c - 0.9, 0.35], [c + 0.9, 0.35]] as const) B(b, lam("desk", () => ({ color: "#7a4b2a" })), x - 0.04, 0, z - 0.04, x + 0.04, 0.7, z + 0.04);
      B(b, lam("machine", () => ({ color: "#3a3d47" })), c - 0.42, 0.78, -0.25, c + 0.42, 0.9, 0.2);
      for (let k = 0; k < 3; k++) b.add(cyl(0.025, 0.025, 0.03, c - 0.3 + k * 0.08, 0.9, -0.15, 10), lam("knob", () => ({ color: "#d9dde2" })));
      b.add(cyl(0.008, 0.008, 0.9, c - 0.2, 0.9, -0.1, 4).rotateZ(0.0), lam("cable", () => ({ color: "#2b2d33" })));
    }
    // prison wall + gate (golden)
    {
      const [gx, , gz] = GATE, st = lam("prisonStone", () => ({ map: rep(stoneHD("towerHD"), 6, 1) })), iron = lam("iron", () => ({ color: "#3a3d47" }));
      B(b, st, gx - 45, 0, gz, gx - 2.2, 6.5, gz + 1.2); B(b, st, gx + 2.2, 0, gz, gx + 45, 6.5, gz + 1.2);
      B(b, st, gx - 2.2, 4.6, gz, gx + 2.2, 6.5, gz + 1.2);
      B(b, lam("stepStone", () => ({ map: rep(stoneHD("copeHD"), 1, 1) })), gx - 45, 6.5, gz - 0.15, gx + 45, 6.85, gz + 1.35);
      for (const s of [-1, 1]) { // open gate leaves
        const leaf = new Batch();
        for (let k = 0; k < 9; k++) leaf.add(cyl(0.03, 0.03, 4.4, s * (0.12 + k * 0.24), 0, 0, 6), iron);
        for (const y of [0.3, 2.2, 4.2]) leaf.add(boxGeo(V(s > 0 ? 0 : -2.1, y, -0.04), V(s > 0 ? 2.1 : 0, y + 0.08, 0.04)), iron);
        const g = new THREE.Group(); leaf.build(g); g.position.set(gx + s * 2.15, 0, gz - 0.05); g.rotation.y = s * 1.35; R.add(g);
      }
      // the cell block inside the wall (seen through the gate)
      B(b, lam("cellBlock", () => ({ map: rep(stoneHD("wallHD"), 4, 2) })), gx - 22, 0, gz + 8, gx + 22, 13, gz + 22);
      for (let k = 0; k < 9; k++) for (const y of [3, 7, 10.5]) {
        B(b, lam("cellWin", () => ({ color: "#1d1f2a" })), gx - 18 + k * 4.5 - 0.45, y, gz + 7.94, gx - 18 + k * 4.5 + 0.45, y + 1.2, gz + 8);
        for (const dx of [-0.2, 0, 0.2]) B(b, iron, gx - 18 + k * 4.5 + dx - 0.03, y, gz + 7.9, gx - 18 + k * 4.5 + dx + 0.03, y + 1.2, gz + 7.94);
      }
      for (const s of [-1, 1]) { b.add(cyl(1.6, 1.6, 9, gx + s * 6, 0, gz + 0.6, 16), st); b.add(new THREE.ConeGeometry(2.0, 2.2, 16).translate(gx + s * 6, 10.1, gz + 0.6), lam("roofSlate", () => ({ color: "#5a6070" }))); }
    }
    b.build(R);
    // ---- night lights: lit windows, street lamps, floodlights ----
    const winM = new THREE.MeshBasicMaterial({ map: nightWinTex(), color: new THREE.Color(1.9, 1.55, 1.1) });
    for (const [x, y, z, yaw] of lit) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.25), winM); m.position.set(x, y, z); m.rotation.y = yaw; this.nightOnly.push(m); R.add(m); }
    this.heidelLit = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.25), winM); this.heidelLit.position.set(WIN_H[0], 1.525, WIN_H[2] + 0.035); R.add(this.heidelLit);
    const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.6, 1.6) }), bulbOff = new THREE.MeshBasicMaterial({ color: "#d9d4c4" });
    for (const p of bulbs) {
      const on = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), bulbM); on.position.copy(p); this.nightOnly.push(on); R.add(on);
      const off = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), bulbOff); off.position.copy(p); off.userData.day = true; this.nightOnly.push(off); R.add(off);
    }
    for (const p of floods) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.5), bulbM); m.position.copy(p); m.lookAt(SHIP[0], 6, SHIP[2]); this.nightOnly.push(m); R.add(m);
    }
    // the screen over the Peatties' window
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.25), new THREE.MeshBasicMaterial({ map: screenTex(), transparent: true, depthWrite: false }));
    scr.position.set(WIN_P[0], 1.525, WIN_P[2] + 0.05); scr.layers.set(NOINK); R.add(scr);

    // ---- the bay (the bridge short's river shader, as open water) ----
    const wNear = waterNear(), wFar = waterFar();
    for (const t of [wNear, wFar]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    this.WU = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: wNear }, wFarTex: { value: wFar }, wTime: { value: 0 },
    };
    const waterM = new THREE.MeshLambertMaterial({ color: 0xffffff });
    waterM.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.WU);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", WATER_DECL).replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    waterM.customProgramCacheKey = () => "sea1";
    const sea = new THREE.Mesh(quad(V(-1100, -0.3, -77), V(1100, -0.3, -77), V(1100, -0.3, -1100), V(-1100, -0.3, -1100)), waterM);
    sea.receiveShadow = true; R.add(sea);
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
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], night = s.light === "night";
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    const indoor = INTERIOR.has(s.place) && !(id === 11 && f < 1352) && !(id === 1 && f < 110) && !(id === 8 && (f < 1085 || f >= 1130));
    cam.fov = c.fov; cam.near = indoor || id === 5 ? 0.08 : 0.25; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, indoor ? 6 : 12, 120);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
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
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = id === 2 ? L.fogFar * 1.6 : L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    // the moon: placed in the upper part of every outdoor night frame
    this.moon.visible = night && !indoor; this.stars.visible = night;
    if (this.moon.visible) {
      const look = V(...c.look).sub(cam.position); const az = Math.atan2(look.x, look.z) + 0.16, el = Math.asin(look.y / look.length()) + THREE.MathUtils.degToRad(c.fov * 0.33);
      const d = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      this.moon.position.copy(cam.position).addScaledVector(d, 900); this.moon.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(2.1)));
    }
    this.stars.position.copy(cam.position);
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z); mat.map = this.cloudMaps[s.light][i % 4];
      mat.opacity = night ? 0.5 : 1;
    }
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    for (const o of this.nightOnly) o.visible = o.userData.day ? !night : night;
    this.heidelLit.visible = night && id === 8 && t >= BONK + 0.08;
    const on = t < LIGHTS_OUT;
    this.shopWin.color.setRGB(on ? 2.1 : 0.16, on ? 1.7 : 0.18, on ? 1.2 : 0.3);
    this.pole.offset.y = -Math.min(t, LIGHTS_OUT) * 0.5;
    for (const m of this.views) m.material = night ? this.outMats[0] : this.outMats[1];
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
/** per-shot sun overrides (camera-relative degrees) */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 17: { az: 8, el: 9 }, 18: { az: 130, el: 40 }, 2: { az: 120, el: 45 } };

const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade;
uniform sampler2D wNearTex, wFarTex;
uniform float wTime;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.42, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + vec2(0.0, 0.5 * wTime);
  vec4 mk = mix(texture2D(wNearTex, wp / 8.0), texture2D(wFarTex, wp / 40.0 + 0.37), smoothstep(25.0, 90.0, wd));
  wc = mix(wc, wTrough, mk.g * 0.6);
  wc = mix(wc, wCrest, mk.r * 0.7);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
