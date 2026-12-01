// The whole place as one three.js scene: the cathedral square of Pisa (the tower, the cathedral, the baptistery,
// the city wall, ochre houses, cypresses), the cut-away diorama of the soft ground (with a small copy of the tower),
// the war field outside the city, and the builder's bench for the sponge demo.
// The tower is a chain of storey groups (each storey a child of the one below), so it can lean as a whole, curve
// storey by storey (the banana), grow one storey at a time and topple about its bottom edge (the what-if).
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, Ray, house, prop, setSight } from "./build";
import { ctex, rep, cloudHD, grassHD, rng, stoneHD } from "./paint";
import { LIGHTS, LOOK, LightPreset, LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, TOWER, CATH, BAPT, WALL_Z, DIO, DIO_S, FIELD, BENCH, SH, R_BASE, R_CORE, R_COL, R_BELL, CURVE,
  towerAt, quakeAt, leadAt, soilAt, spongeAt, SPONGE_H, smooth, PUMP, BASE_T, clamp01,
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
const MARBLE = "#efe8da", MARBLE_D = "#d9cfbd", ARCH = "#5f5a74";
/** marble wall with a row of tall arched doorways (one per repeat), faint grey courses */
const loggiaTex = () => ctex("loggiaCore", 256, 512, (g, r) => {
  g.fillStyle = MARBLE; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 22) { g.fillStyle = `rgba(150,140,125,${0.08 + r() * 0.06})`; g.fillRect(0, y, 256, 2); }
  g.fillStyle = ARCH; g.strokeStyle = "rgba(40,30,40,0.85)"; g.lineWidth = 6;
  g.beginPath(); g.moveTo(78, 512); g.lineTo(78, 190); g.arc(128, 190, 50, Math.PI, 0); g.lineTo(178, 512); g.closePath(); g.fill(); g.stroke();
});
/** the ground storey: blind arcade (tall shallow arches between half columns) */
const baseTex = () => ctex("baseArcade", 256, 1024, (g, r) => {
  g.fillStyle = MARBLE; g.fillRect(0, 0, 256, 1024);
  for (let y = 0; y < 1024; y += 26) { g.fillStyle = `rgba(150,140,125,${0.07 + r() * 0.06})`; g.fillRect(0, y, 256, 2); }
  g.fillStyle = MARBLE_D; g.strokeStyle = "rgba(40,30,40,0.8)"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(40, 1024); g.lineTo(40, 260); g.arc(128, 260, 88, Math.PI, 0); g.lineTo(216, 1024); g.stroke(); g.fill();
  g.fillStyle = "#f6f1e6"; g.fillRect(0, 0, 18, 1024); g.fillRect(238, 0, 18, 1024);
  g.fillStyle = "rgba(40,30,40,0.5)"; g.fillRect(18, 0, 3, 1024); g.fillRect(235, 0, 3, 1024);
  for (const [x, y] of [[128, 120]] as const) { g.fillStyle = "#b9b4c4"; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.stroke(); }
});
/** the arch band over each loggia colonnade: wall above, open semicircles below (alpha cut-out) */
const archBandTex = () => ctex("archBand", 256, 128, (g) => {
  g.fillStyle = MARBLE; g.fillRect(0, 0, 256, 128);
  g.globalCompositeOperation = "destination-out";
  g.beginPath(); g.moveTo(14, 128); g.lineTo(14, 120); g.arc(128, 120, 114, Math.PI, 0); g.lineTo(242, 128); g.closePath(); g.fill();
  g.globalCompositeOperation = "source-over";
  g.strokeStyle = "rgba(40,30,40,0.85)"; g.lineWidth = 7; g.beginPath(); g.arc(128, 120, 114, Math.PI, 0); g.stroke();
  g.fillStyle = "rgba(150,140,125,0.25)"; g.fillRect(0, 0, 256, 6);
});
/** bell chamber: arched openings with a bell hanging in each */
const bellTex = () => ctex("bellCh", 256, 512, (g) => {
  g.fillStyle = MARBLE; g.fillRect(0, 0, 256, 512);
  g.fillStyle = "#3c3850"; g.strokeStyle = "rgba(40,30,40,0.9)"; g.lineWidth = 6;
  g.beginPath(); g.moveTo(60, 470); g.lineTo(60, 200); g.arc(128, 200, 68, Math.PI, 0); g.lineTo(196, 470); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#c99a3a"; g.beginPath(); g.moveTo(96, 330); g.quadraticCurveTo(100, 230, 128, 226); g.quadraticCurveTo(156, 230, 160, 330); g.closePath(); g.fill(); g.stroke();
});
/** cathedral wall: cream with thin dark-green stripes and a blind arcade at the bottom */
const cathTex = () => ctex("cathWall", 512, 512, (g, r) => {
  g.fillStyle = "#ece4d2"; g.fillRect(0, 0, 512, 512);
  for (let y = 10; y < 512; y += 46) { g.fillStyle = "#7d8a7c"; g.fillRect(0, y, 512, 9 + r() * 2); }
  g.fillStyle = "rgba(95,90,116,0.85)"; g.strokeStyle = "rgba(40,30,40,0.8)"; g.lineWidth = 6;
  for (const cx of [128, 384]) { g.beginPath(); g.moveTo(cx - 70, 512); g.lineTo(cx - 70, 300); g.arc(cx, 300, 70, Math.PI, 0); g.lineTo(cx + 70, 512); g.stroke(); }
  for (const cx of [128, 384]) { g.beginPath(); g.moveTo(cx - 22, 220); g.lineTo(cx - 22, 120); g.arc(cx, 120, 22, Math.PI, 0); g.lineTo(cx + 22, 220); g.closePath(); g.fill(); g.stroke(); }
});
const clayTex = () => ctex("clayWet", 512, 256, (g, r) => {
  g.fillStyle = "#8a7f70"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 40; i++) { g.fillStyle = r() < 0.5 ? "rgba(70,60,50,0.35)" : "rgba(190,175,150,0.3)"; g.beginPath(); g.ellipse(r() * 512, r() * 256, 20 + r() * 40, 6 + r() * 10, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(150,205,240,0.9)"; g.beginPath(); g.arc(r() * 512, r() * 256, 3 + r() * 4, 0, 7); g.fill(); }
});
const sandTex = (key: string, base: string) => ctex(key, 512, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,90,50,0.3)" : "rgba(255,240,200,0.35)"; g.fillRect(r() * 512, r() * 256, 2, 2); }
});
const spongeTex = () => ctex("sponge", 256, 256, (g, r) => {
  g.fillStyle = "#f2cf3c"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { g.fillStyle = "#c99a1e"; g.beginPath(); g.ellipse(r() * 256, r() * 256, 4 + r() * 8, 3 + r() * 6, r() * 3, 0, 7); g.fill(); }
});
const tapeTex = () => ctex("tape", 256, 32, (g) => {
  g.fillStyle = "#f4f0e6"; g.fillRect(0, 0, 256, 32);
  g.fillStyle = "#d42f2f"; for (let x = -32; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 32, 0); g.lineTo(x + 64, 0); g.lineTo(x + 32, 32); g.fill(); }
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
const sign = (key: string, text: string, w: number, h: number, bg: string, fg: string) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(key, text, Math.round(256 * w / h), 256, bg, fg), color: new THREE.Color(0.92, 0.9, 0.88) }));
  m.layers.set(NOINK);
  return m;
};
/** cylinder wall with a texture repeated `n` times around */
const wallCyl = (r: number, h: number, n: number, seg = 48, open = true) => {
  const g = new THREE.CylinderGeometry(r, r, h, seg, 1, open).translate(0, h / 2, 0);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n);
  return g;
};
const ringSlab = (r: number, th: number, y: number) => new THREE.CylinderGeometry(r, r, th, 48).translate(0, y + th / 2, 0);

// ---------------- the tower ----------------
type Tower = { root: THREE.Group; storeys: THREE.Group[]; scaffold: THREE.Group };
const makeTower = (): Tower => {
  const root = new THREE.Group(), storeys: THREE.Group[] = [];
  const marble = lam("marble", () => ({ color: MARBLE })), trim = lam("marbleTrim", () => ({ color: "#f6f2e8" }));
  const baseM = lam("baseArc", () => ({ map: baseTex() })), coreM = lam("loggiaCore", () => ({ map: loggiaTex() }));
  const bandM = lam("archBand", () => ({ map: archBandTex(), alphaTest: 0.5, side: THREE.DoubleSide }));
  const bellM = lam("bellCh", () => ({ map: bellTex() }));
  let parent: THREE.Object3D = root;
  for (let k = 0; k < SH.length; k++) {
    const g = new THREE.Group(), b = new Batch(), h = SH[k];
    if (k === 0) {
      b.add(wallCyl(R_BASE, h + 3, 15).translate(0, -3, 0), baseM);   // goes 3 m into the ground (the foundation)
      b.add(cyl(R_BASE + 0.35, R_BASE + 0.35, 0.9, 0, -0.3, 0, 48), trim);
      b.add(ringSlab(R_COL + 0.4, 0.55, h - 0.55), trim);
    } else if (k < 7) {
      b.add(wallCyl(R_CORE, h, 15), coreM);
      const nc = 24;
      for (let i = 0; i < nc; i++) {
        const a = ((i + 0.5) / nc) * Math.PI * 2, x = Math.cos(a) * R_COL, z = Math.sin(a) * R_COL;
        b.add(cyl(0.2, 0.22, h - 1.6, x, 0, z, 8), trim);
        b.add(new THREE.BoxGeometry(0.55, 0.25, 0.55).translate(x, h - 1.6 + 0.12, z), trim);
      }
      b.add(wallCyl(R_COL + 0.05, 1.45, nc, 72).translate(0, h - 1.45 - 0.45, 0), bandM);
      b.add(ringSlab(R_COL + 0.4, 0.5, h - 0.5), trim);
      b.add(new THREE.CylinderGeometry(R_COL + 0.5, R_COL + 0.5, 0.18, 48).translate(0, h - 0.62, 0), lam("marbleD", () => ({ color: MARBLE_D })));
    } else {
      b.add(wallCyl(R_BELL, h - 1.0, 12, 40, false), bellM);
      b.add(ringSlab(R_BELL + 0.35, 0.45, h - 1.0), trim);
      b.add(cyl(R_BELL - 0.6, R_BELL - 1.4, 0.8, 0, h - 0.55, 0, 32), marble);
    }
    b.build(g);
    g.position.y = k === 0 ? 0 : SH[k - 1];
    parent.add(g); storeys.push(g); parent = g;
  }
  // scaffold: poles + a plank ring, parented to the top storey each frame
  const scaffold = new THREE.Group(), sb = new Batch(), wood = lam("scaffold", () => ({ color: "#9a6a40" }));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; sb.add(cyl(0.12, 0.12, 9, Math.cos(a) * (R_COL + 1.3), -6, Math.sin(a) * (R_COL + 1.3), 6), wood); }
  for (const y of [-3, 0.2]) for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2, r = R_COL + 1.3;
    const p0 = V(Math.cos(a0) * r, y, Math.sin(a0) * r), p1 = V(Math.cos(a1) * r, y, Math.sin(a1) * r), mid = p0.clone().add(p1).multiplyScalar(0.5);
    sb.add(new THREE.BoxGeometry(p0.distanceTo(p1) + 0.2, 0.14, 0.9).rotateY(-Math.atan2(p1.z - p0.z, p1.x - p0.x)).translate(mid.x, mid.y, mid.z), wood);
  }
  sb.build(scaffold);
  root.add(scaffold);
  return { root, storeys, scaffold };
};
const poseTower = (tw: Tower, s: { lean: number; n: number; curve: number; scaffold: boolean }, edgePivot = false) => {
  const a = (s.lean * Math.PI) / 180;
  tw.root.rotation.set(0, 0, -a);
  if (edgePivot) tw.root.position.set(R_BASE - R_BASE * Math.cos(a), R_BASE * Math.sin(a), 0); else tw.root.position.set(0, 0, 0);
  const full = Math.floor(s.n), frac = s.n - full;
  tw.storeys.forEach((g, k) => {
    g.visible = k < full || (k === full && frac > 0.02);
    g.scale.y = k === full ? Math.max(0.04, frac) : 1;
    g.rotation.z = k >= 3 ? (-CURVE * s.curve * Math.PI) / 180 : 0;
  });
  const top = Math.max(0, Math.min(7, Math.ceil(s.n) - 1));
  tw.scaffold.visible = s.scaffold;
  if (s.scaffold) { tw.storeys[top].add(tw.scaffold); tw.scaffold.position.set(0, SH[top] * Math.min(1, Math.max(0.3, top === full ? frac : 1)), 0); }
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
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4], [-0.9, -0.3], [0.9, -0.3], [0, 0.9]])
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
  private ropes: THREE.Mesh[] = []; private ropeN = 0;
  private tower: Tower; private mini: Tower; private dio = new THREE.Group(); private dioFound!: THREE.Mesh;
  private lead: THREE.Mesh[] = []; private soil!: THREE.Mesh;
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

    // ---- ground: one big lawn with a hole for the diorama ----
    const b = new Batch();
    const grassM = lam("grassHD", () => ({ map: rep(grassHD(), 1, 1) }));
    {
      const s = new THREE.Shape();
      s.moveTo(-760, -420); s.lineTo(900, -420); s.lineTo(900, 520); s.lineTo(-760, 520); s.closePath();
      const dio = new THREE.Path(); dio.moveTo(DIO[0] - 60, 70); dio.lineTo(DIO[0] - 60, -70); dio.lineTo(DIO[0] + 60, -70); dio.lineTo(DIO[0] + 60, 70); dio.closePath(); s.holes.push(dio);
      const g = new THREE.ShapeGeometry(s, 48).rotateX(-Math.PI / 2);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
      b.add(g, grassM);
    }
    const pave = lam("pave", () => ({ map: rep(stoneHD("paveHD", ["#e6dfd0", "#ddd5c4", "#ece6d9", "#d6cdbb"], "#b9ad98"), 6, 6) }));
    b.add(new THREE.CircleGeometry(15, 64).rotateX(-Math.PI / 2).translate(0, 0.03, 0), pave);
    b.add(new THREE.PlaneGeometry(150, 7).rotateX(-Math.PI / 2).translate(-60, 0.025, 18), pave); // the path past the cathedral

    setSight(sightLines());
    const hr = rng(42);
    // ---- the cathedral (nave along x, facade west) ----
    {
      const [cx, , cz] = CATH, cw = lam("cathWall", () => ({ map: rep(cathTex(), 1, 1) })), roofM = lam("cathRoof", () => ({ color: "#9a9aa6", side: THREE.DoubleSide }));
      const cathBox = (x0: number, x1: number, z0: number, z1: number, h: number) => {
        const geo = boxGeo(V(x0, 0, z0), V(x1, h, z1), 0);
        const uv = geo.attributes.uv as THREE.BufferAttribute, pos = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); uv.setXY(i, (Math.abs(pos.getZ(i) - z0) < 1e-3 || Math.abs(z - z1) < 1e-3 ? x : z) / 14, y / 14); }
        b.add(geo, cw);
        const rh = (z1 - z0) * 0.22, o = 0.6;
        b.add(new THREE.BufferGeometry().setFromPoints([V(x0 - o, h, z1 + o), V(x1 + o, h, z1 + o), V(x1 + o, h + rh, (z0 + z1) / 2), V(x0 - o, h, z1 + o), V(x1 + o, h + rh, (z0 + z1) / 2), V(x0 - o, h + rh, (z0 + z1) / 2)]), roofM);
        b.add(new THREE.BufferGeometry().setFromPoints([V(x1 + o, h, z0 - o), V(x0 - o, h, z0 - o), V(x0 - o, h + rh, (z0 + z1) / 2), V(x1 + o, h, z0 - o), V(x0 - o, h + rh, (z0 + z1) / 2), V(x1 + o, h + rh, (z0 + z1) / 2)]), roofM);
      };
      cathBox(cx - 48, cx + 42, cz - 9, cz + 9, 26);           // nave
      for (const s of [-1, 1]) cathBox(cx - 48, cx + 42, s < 0 ? cz - 17 : cz + 9, s < 0 ? cz - 9 : cz + 17, 15); // aisles
      cathBox(cx - 6, cx + 10, cz - 34, cz + 34, 23);          // transept
      b.add(wallCyl(8.5, 5, 10, 40, false).translate(cx + 2, 26, cz), cw);
      b.add(new THREE.SphereGeometry(8.6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1).translate(cx + 2, 31, cz), lam("dome", () => ({ color: "#a9a3ad" })));
      b.add(cyl(0.5, 0.2, 3, cx + 2, 40.5, cz, 8), C("#c9a46a"));
      b.add(wallCyl(10, 20, 6, 32, false).translate(cx + 42, 0, cz), cw);   // apse
      // the facade: a tall gable front with tiers of little arcades
      const fx0 = cx - 48;
      b.add(boxGeo(V(fx0 - 1.2, 0, cz - 17), V(fx0, 15, cz + 17)), cw);
      b.add(boxGeo(V(fx0 - 1.2, 15, cz - 9), V(fx0, 30, cz + 9)), cw);
    }
    // ---- the baptistery ----
    {
      const [bx, , bz] = BAPT, cw = lam("cathWall", () => ({ map: rep(cathTex(), 1, 1) }));
      b.add(wallCyl(17, 20, 9, 64, false).translate(bx, 0, bz), cw);
      b.add(wallCyl(13, 9, 8, 48, false).translate(bx, 20, bz), cw);
      b.add(new THREE.ConeGeometry(13.6, 16, 48).translate(bx, 29 + 8, bz), lam("baptRoof", () => ({ color: "#b6553f" })));
      b.add(new THREE.SphereGeometry(5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).translate(bx, 44, bz), lam("dome", () => ({ color: "#a9a3ad" })));
    }
    // ---- the city wall (north) with merlons, a gate tower ----
    {
      const wm = lam("cityWall", () => ({ map: rep(stoneHD("wallHD", ["#d8c49e", "#cdb894", "#e0cfac", "#c6b08a"], "#a08c6c"), 1, 1) }));
      b.add(boxGeo(V(-300, 0, WALL_Z - 1.5), V(200, 10, WALL_Z + 1.5), 6), wm);
      for (let x = -300; x < 200; x += 3) b.add(boxGeo(V(x, 10, WALL_Z - 1.5), V(x + 1.6, 11.8, WALL_Z + 1.5), 6), wm);
      for (const x of [-210, -40, 120]) { b.add(boxGeo(V(x - 5, 0, WALL_Z - 4), V(x + 5, 17, WALL_Z + 4), 6), wm); for (let i = 0; i < 4; i++) b.add(boxGeo(V(x - 5 + i * 2.8, 17, WALL_Z + 2.4), V(x - 3.4 + i * 2.8, 18.8, WALL_Z + 4), 6), wm); }
    }
    // ---- houses beyond the wall and east of the tower; cypresses and umbrella pines ----
    for (let i = 0; i < 26; i++) house(b, -220 + i * 15 + hr() * 4, WALL_Z - 14 - hr() * 10, 0, 9, 8, hr() < 0.5 ? 8.4 : 5.6, [1, 4, 6, 5, 2][i % 5]);
    for (let i = 0; i < 7; i++) house(b, 60 + i * 13, -30 - (i % 2) * 6, 0, 10, 8, i % 3 ? 8.4 : 9.8, [1, 4, 6, 5, 2, 0, 7][i]);
    for (let i = 0; i < 6; i++) house(b, 70 + i * 14, 40 + (i % 2) * 5, Math.PI / 2, 10, 8, 8.4, [4, 6, 1, 5, 2, 0][i]);
    for (let i = 0; i < 70; i++) {
      const x = -220 + hr() * 360, z = WALL_Z + 6 + hr() * 30;
      if (Math.hypot(x - CATH[0], (z - CATH[2]) * 2) < 70 || Math.hypot(x - BAPT[0], z - BAPT[2]) < 24 || Math.hypot(x, z) < 22) continue;
      prop(b, {} as Kit, i % 3 ? "tree_cone" : "tree_default", x, 0, z, i % 3 ? 11 + hr() * 5 : 8 + hr() * 3, hr() * 6);
    }
    for (let i = 0; i < 30; i++) { const x = 30 + hr() * 120, z = 60 + hr() * 60; prop(b, {} as Kit, i % 2 ? "tree_cone" : "tree_default", x, 0, z, 10 + hr() * 5, hr() * 6); }
    // ---- the war field: three hills to the north, a road ----
    {
      const [fx] = FIELD;
      for (const [dx, dz, r, hgt, col] of [[-10, -46, 18, 7, "#6aa452"], [2, -54, 20, 9, "#5f9a4c"], [13, -46, 18, 7, "#6aa452"], [-40, -70, 40, 14, "#58904a"], [44, -72, 40, 13, "#58904a"]] as const)
        b.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(r, hgt, r * 0.6).translate(fx + dx, -0.5, dz), lam("hill" + col, () => ({ color: col })));
      for (let i = 0; i < 18; i++) prop(b, {} as Kit, "tree_cone", fx - 60 + hr() * 120, 0, -30 - hr() * 20, 8 + hr() * 4, hr() * 6);
    }
    for (let i = 0; i < 40; i++) { // far hills all round
      const a = (i / 40) * Math.PI * 2, d = 520 + hr() * 120, r = 60 + hr() * 70;
      const hx = Math.cos(a) * d, hz = Math.sin(a) * d;
      if (Math.hypot(hx - DIO[0], hz - DIO[2]) < 200) continue;
      b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(r * 1.8, r * 0.32, r), lam("hill" + (i % 3), () => ({ color: ["#5f9a4c", "#6aa452", "#58904a"][i % 3] })),
        new THREE.Matrix4().makeTranslation(hx, -2, hz));
    }
    setSight([]);
    // ---- 1990: the barrier ----
    b.build(R);

    // ---------------- the tower + movers ----------------
    this.tower = makeTower();
    R.add(this.tower.root);
    const add = (shots: number[], build: (bb: Batch) => void, pose: Mover["pose"]) => {
      const g = new THREE.Group(), bb = new Batch(); build(bb); bb.build(g); R.add(g);
      this.movers.push({ g, shots, pose });
      return g;
    };
    // the diorama: layered slab with a small tower, shaken in shot 16
    {
      const db = new Batch(), X0 = -6, X1 = 6, Z0 = -4.5, Z1 = 0;
      const layer = (y0: number, y1: number, m: THREE.Material) => {
        const geo = boxGeo(V(X0, y0, Z0), V(X1, y1, Z1), 0);
        const uv = geo.attributes.uv as THREE.BufferAttribute, pos = geo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 4 + pos.getZ(i) / 4, pos.getY(i) / 2);
        db.add(geo, m);
      };
      layer(-0.15, 0, C("#6aab4f"));
      layer(-1.0, -0.15, lam("sandTop", () => ({ map: sandTex("sandTop", "#d8c49a") })));
      layer(-3.0, -1.0, lam("clayWet", () => ({ map: clayTex() })));
      layer(-4.0, -3.0, lam("sandLow", () => ({ map: sandTex("sandLow", "#c3ab80") })));
      db.add(new THREE.CircleGeometry(2.4, 40).rotateX(-Math.PI / 2).translate(0, 0.01, -1.3), lam("pave", () => ({ map: rep(stoneHD("paveHD", ["#e6dfd0", "#ddd5c4", "#ece6d9", "#d6cdbb"], "#b9ad98"), 6, 6) })));
      db.build(this.dio);
      this.mini = makeTower();
      this.mini.root.scale.setScalar(DIO_S);
      const holder = new THREE.Group(); holder.position.set(0, 0, -R_BASE * DIO_S - 0.05); holder.add(this.mini.root);
      this.dio.add(holder);
      // the foundation, drawn on the cut face (3 m deep at tower scale)
      this.dioFound = new THREE.Mesh(new THREE.BoxGeometry(2 * R_BASE * DIO_S + 0.1, 3 * DIO_S, 0.06).translate(0, -1.5 * DIO_S, 0), lam("found", () => ({ color: "#e2d6c0" })));
      this.dioFound.castShadow = true; this.dio.add(this.dioFound);
      this.dio.position.set(DIO[0], 0, 0);
      R.add(this.dio);
    }
    // the sponge, the stone and the press board on the bench (shots 8, 9)
    const [bx, , bz] = BENCH;
    add([8, 9], (bb) => bb.add(boxGeo(V(-0.26, 0, -0.18), V(0.26, SPONGE_H, 0.18)), lam("sponge", () => ({ map: spongeTex() }))), (id, t) => {
      const s = spongeAt(id, t), g = this.movers[0].g;
      g.position.set(bx - 0.15, 1.0, bz + 0.05); g.scale.set(1 + 0.25 * s.squash, 1 - s.squash, 1 + 0.25 * s.squash);
    });
    add([9], (bb) => bb.add(boxGeo(V(-0.32, 0, -0.24), V(0.32, 0.42, 0.24), 0), lam("stoneBlk", () => ({ map: stoneHD("blkHD") }))), (id, t) => {
      const s = spongeAt(id, t); this.movers[1].g.position.set(bx - 0.15, 1.0 + SPONGE_H * (1 - s.squash) + Math.max(0, s.stone), bz + 0.05);
    });
    add([8], (bb) => B(bb, lam("benchWood", () => ({ color: "#a8724a" })), -0.38, 0, -0.26, 0.38, 0.07, 0.26), (id, t) => {
      const s = spongeAt(id, t); this.movers[2].g.position.set(bx - 0.15, 1.0 + SPONGE_H * (1 - s.squash) + Math.max(0, s.board), bz + 0.05);
    });
    add([9], (bb) => bb.add(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), lam("puddle", () => ({ color: "#8fc8ef" }))), (_id, t) => {
      const k = smooth((t - 34.3) / 2.8), g = this.movers[3].g;
      g.visible = k > 0.01; g.position.set(bx - 0.12, 1.005, bz + 0.1); g.scale.set(0.3 + 0.32 * k, 1, 0.22 + 0.2 * k);
    });
    // 1934: the concrete pump box (shot 12)
    add([12], (bb) => {
      B(bb, C("#5a6470"), -0.8, 0, -0.5, 0.8, 1.0, 0.5); B(bb, C("#3a3d47"), -0.85, 1.0, -0.55, 0.85, 1.1, 0.55);
      bb.add(cyl(0.35, 0.35, 0.9, 0.0, 1.1, 0, 14), C("#8d949c"));
    }, () => this.movers[4].g.position.set(13, 0, 11));
    // 1990: barrier posts + tape + sign (shot 14)
    add([14], (bb) => {
      for (let x = -14; x <= 16; x += 5) bb.add(cyl(0.07, 0.07, 1.1, x, 0, 18, 8), C("#e9e3d6"));
      bb.add(boxGeo(V(-14, 0.88, 17.98), V(16, 1.02, 18.02)), lam("tape", () => ({ map: rep(tapeTex(), 10, 1) })));
    }, () => null);
    const closed = sign("closed", "CLOSED", 2.4, 0.9, "#f4f0e6", "#c8323a"); closed.position.set(3, 1.75, 18.1); this.movers[5].g.add(closed);
    // the fix: lead blocks on a concrete collar (high side, -x), the drill rig and its soil pile (shot 15)
    add([15], (bb) => {
      bb.add(new THREE.CylinderGeometry(R_BASE + 2.2, R_BASE + 2.2, 0.6, 48, 1, false, Math.PI * 0.6, Math.PI * 0.8).translate(0, 0.3, 0), C("#a9a6a0"));
      const rig = C("#7a7f88");
      for (const [dx, dz] of [[-1, -1], [1, -1], [0, 1]]) { const top = V(-19, 6, 6), foot = V(-19 + dx * 2, 0, 6 + dz * 2); const d = top.clone().sub(foot); bb.add(new THREE.CylinderGeometry(0.12, 0.12, d.length(), 6).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((top.x + foot.x) / 2, (top.y + foot.y) / 2, (top.z + foot.z) / 2), rig); }
      const p0 = V(-19, 5.5, 6), p1 = V(-11, -1, 1.5), d = p1.clone().sub(p0);
      bb.add(new THREE.CylinderGeometry(0.28, 0.28, d.length(), 10).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2), C("#5a6470"));
      B(bb, C("#3a3d47"), -21, 0, 4.6, -18.6, 1.2, 7.4);
    }, (_id, t) => {
      const n = leadAt(t);
      this.lead.forEach((m, i) => { m.visible = i < n; });
      const k = soilAt(t); this.soil.visible = k > 0.01; this.soil.scale.set(0.4 + 1.6 * k, 0.3 + 1.2 * k, 0.4 + 1.6 * k);
    });
    {
      const g = this.movers[6].g, lm = lam("lead", () => ({ color: "#3e424c" }));
      for (let i = 0; i < 12; i++) {
        const row = Math.floor(i / 4), j = i % 4, a = Math.PI - 0.55 + j * 0.37, r = R_BASE + 1.4;
        const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 1.0), lm);
        m.position.set(Math.cos(a) * r, 0.6 + 0.35 + row * 0.72, Math.sin(a) * r); m.rotation.y = -a; m.castShadow = true; m.receiveShadow = true;
        g.add(m); this.lead.push(m);
      }
      this.soil = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 20).translate(0, 0.5, 0), lam("soilPile", () => ({ color: "#7a5534" })));
      this.soil.position.set(-23, 0, 8); this.soil.castShadow = true; g.add(this.soil);
    }
    add([8, 9], (bb) => {
      const wood = lam("benchWood", () => ({ color: "#a8724a" }));
      B(bb, wood, -0.9, 0.9, -0.5, 0.9, 1.0, 0.5);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(bb, wood, sx * 0.8 - 0.05, 0, sz * 0.4 - 0.05, sx * 0.8 + 0.05, 0.9, sz * 0.4 + 0.05);
      B(bb, C("#8d8a95"), 0.45, 1.0, -0.35, 0.8, 1.06, -0.05);
    }, () => this.movers[7].g.position.set(BENCH[0], 0, BENCH[2]));
    void PUMP; void BASE_T; void clamp01;
  }

  // ---- ropes (pooled meshes posed per frame) ----
  private ropeGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  private ropeMat = lam("ropeMat", () => ({ color: "#b99a6a" }));
  private hoseMat = lam("hoseMat", () => ({ color: "#3a3d47" }));
  rope(a: THREE.Vector3, b2: THREE.Vector3, r = 0.03, hose = false) {
    let m = this.ropes[this.ropeN];
    if (!m) { m = new THREE.Mesh(this.ropeGeo, this.ropeMat); m.castShadow = true; this.root.add(m); this.ropes.push(m); }
    this.ropeN++;
    m.material = hose ? this.hoseMat : this.ropeMat;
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
    cam.fov = c.fov; cam.near = id === 4 || id === 16 || id === 8 || id === 9 ? 0.05 : 0.12; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 8, 120);
    if (s.light === "golden") Rr = Math.max(Rr, 40);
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
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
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
    // ---- the tower(s) ----
    const ts = towerAt(id, t);
    poseTower(this.tower, ts, id === 5 && ts.lean > 9);
    this.tower.root.position.x += TOWER[0];
    const mini = id === 4 || id === 16;
    if (mini) {
      poseTower(this.mini, ts);
      const q = id === 16 ? quakeAt(t) : 0;
      this.dio.position.x = DIO[0] + q;
      this.mini.root.rotation.z -= q * 0.35; // the soft clay soaks up the jolt: the tower sways far less than the ground
      this.dioFound.rotation.z = -(ts.lean * Math.PI) / 180;
      this.dioFound.position.set(0, 0, 0.02);
    }
    this.dio.visible = mini;
    // ---- movers, ropes ----
    this.ropeN = 0;
    for (const m of this.movers) {
      m.g.visible = m.shots.includes(id);
      if (m.g.visible) m.pose(id, t, f);
    }
    if (id === 3 && f < 366) { // the plumb line hangs from the builder's hand past the edge
      const top = SY3, p = V(TOWER[0] + Math.cos(-(ts.lean * Math.PI) / 180) * (R_COL + 0.9) + Math.sin((ts.lean * Math.PI) / 180) * (top + 1.25), top + 1.25 - Math.sin((ts.lean * Math.PI) / 180) * (R_COL + 0.9), 3.2);
      const sw = 0.05 * Math.sin(t * 2.3);
      this.rope(p, V(p.x + sw, p.y - 3.6, p.z), 0.018);
    }
    if (id === 12) { // the hose from the pump to the base
      this.rope(V(13, 1.6, 11), V(9.5, 0.4, 7.5), 0.09, true);
      this.rope(V(9.5, 0.4, 7.5), V(R_BASE * 0.86, 0.6, 4.4), 0.09, true);
    }
    for (let i = this.ropeN; i < this.ropes.length; i++) this.ropes[i].visible = false;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = stage(id, f, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const used: Actor[] = [];
    for (const p of stg.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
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
const SY3 = SH[0] + SH[1] + SH[2];
/** per-shot sun overrides (camera-relative degrees) */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 17: { az: -30, el: 9 } };
