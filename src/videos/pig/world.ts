// The whole place as one three.js scene for "The Pig That Went on Trial": the market square of Falaise with the
// gallows, half-timbered houses round it, the castle on its rock, the church with the fresco, and far off the
// open-fronted sets (the house with the cradle, the courtroom, the cell) and the countryside (scarecrow, barley, road).
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, Ray, house, prop, setSight, quad } from "./build";
import { ctex, rep, cloudHD, grassHD, rng, stoneHD, planksHD } from "./paint";
import { LIGHTS, LOOK, LightPreset, LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, V3, GY, CASTLE, CHURCH, ROOM, COURT, CELL, FIELD, BARLEY, ROAD, DOCK } from "./story";
import { fxMural } from "./fx";
import { Pen } from "./toon";
const [KX, , KZ] = CHURCH;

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
const UP = V(0, 1, 0);
/** a square beam from a to b (r = side) */
const beamGeo = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  const d = b.clone().sub(a), L = d.length();
  return new THREE.BoxGeometry(r, L + r * 0.6, r).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
};

/** every lens position of the film looking at its subject (houses / trees there are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 3) {
    const c = camAt(s.id, Math.max(0, Math.min(f, s.b - 1))), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = Math.min(fw.length(), 260);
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
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), this.skyMat);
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
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    // ---- ground: grass everywhere, the cobbled market square ----
    const b = new Batch();
    const grassM = lam("grassHD", () => ({ map: rep(grassHD(), 1, 1) }));
    {
      const g = new THREE.PlaneGeometry(2100, 2100, 8, 8).rotateX(-Math.PI / 2).translate(-50, 0, 0);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2100 / 4 / 64, uv.getY(i) * 2100 / 4 / 64);
      b.add(g, grassM);
    }
    const cob = lam("cobble", () => ({ map: rep(stoneHD("cobHD", ["#bfb6a6", "#b3aa99", "#c8bfae", "#aaa192"], "#8f8676"), 22, 22) }));
    b.add(new THREE.PlaneGeometry(56, 70).rotateX(-Math.PI / 2).translate(0, 0.03, 6), cob);
    b.add(new THREE.PlaneGeometry(10, 80).rotateX(-Math.PI / 2).translate(0, 0.025, 75), cob);
    b.add(new THREE.PlaneGeometry(40, 16).rotateX(-Math.PI / 2).translate(KX, 0.025, KZ + 8), cob);

    setSight(sightLines());
    // ---- Falaise: half-timbered houses round the square, then the town in rings; the castle on its rock ----
    const TIMBER = [9, 10, 11, 12, 3];
    for (let i = 0; i < 6; i++) house(b, -19 + i * 7.4, -26, 0, 6.6, 7, i % 2 ? 9.8 : 8.4, TIMBER[i % 5]);
    for (let i = 0; i < 6; i++) house(b, -26, -18 + i * 7.6, Math.PI / 2, 6.8, 7, i % 2 ? 8.4 : 9.8, TIMBER[(i + 2) % 5]);
    for (let i = 0; i < 6; i++) house(b, 26, -18 + i * 7.6, -Math.PI / 2, 6.8, 7, i % 2 ? 9.8 : 8.4, TIMBER[(i + 4) % 5]);
    for (let i = 0; i < 6; i++) { const x = -21 + i * 7.6; if (Math.abs(x) < 6) continue; house(b, x, 40, Math.PI, 6.8, 7, i % 2 ? 8.4 : 9.8, TIMBER[(i + 1) % 5]); }
    const hr = rng(42);
    for (let i = 0; i < 190; i++) {
      const a = hr() * Math.PI * 2, d = 48 + hr() * 190, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.hypot(x - CASTLE[0], z - CASTLE[2]) < 55) continue;
      if (Math.hypot(x - KX, z - KZ) < 26) continue;
      if (Math.abs(x) < 7 && z > 30) continue;
      house(b, x, z, Math.atan2(-x, -z), 7, 7, hr() < 0.5 ? 9.8 : 8.4, [9, 10, 11, 12, 3, 0, 4][i % 7]);
    }
    for (let i = 0; i < 40; i++) { const a = hr() * Math.PI * 2, d = 250 + hr() * 200; prop(b, {} as Kit, "tree_default", Math.cos(a) * d, 0, Math.sin(a) * d, 9 + hr() * 3, hr() * 6); }
    for (let i = 0; i < 40; i++) { // far hills all round
      const a = (i / 40) * Math.PI * 2, d = 820 + hr() * 120, r = 70 + hr() * 70;
      b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(r * 1.8, r * 0.32, r), lam("hill" + (i % 3), () => ({ color: ["#6f9e5c", "#79a865", "#66965a"][i % 3] })),
        new THREE.Matrix4().makeTranslation(Math.cos(a) * d, -2, Math.sin(a) * d));
    }
    setSight([]);
    // the castle: a grey rock, curtain walls with crenels, a square keep and a round tower
    {
      const [cx, , cz] = CASTLE, st = lam("castleStone", () => ({ map: rep(stoneHD("castleHD", ["#c9c2b2", "#bdb5a4", "#d2cbbb", "#b3ab9a"], "#8f8878"), 4, 3) }));
      b.add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(48, 20, 34), lam("rock", () => ({ color: "#8f8a7c" })), new THREE.Matrix4().makeTranslation(cx, -1, cz));
      const top = 17;
      B(b, st, cx - 9, top, cz - 9, cx + 9, top + 24, cz + 9);
      for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
        B(b, st, cx - 9 + k * 4, top + 24, cz + s * 9 - 0.8, cx - 7.6 + k * 4, top + 26, cz + s * 9 + 0.8);
        B(b, st, cx + s * 9 - 0.8, top + 24, cz - 9 + k * 4, cx + s * 9 + 0.8, top + 26, cz - 7.6 + k * 4);
      }
      B(b, st, cx - 30, top - 4, cz + 12, cx + 22, top + 8, cz + 15);
      for (let k = 0; k < 13; k++) B(b, st, cx - 30 + k * 4, top + 8, cz + 12, cx - 28.6 + k * 4, top + 10, cz + 15);
      b.add(cyl(6, 6.5, 34, cx + 22, top - 4, cz + 12, 20), st);
      b.add(new THREE.ConeGeometry(7, 9, 20).translate(cx + 22, top + 34.5, cz + 12), lam("roof#8f97a8x", () => ({ color: "#6a7284" })));
      for (let k = 0; k < 6; k++) B(b, C("#2a2430"), cx - 7 + k * 3, top + 14, cz + 9.02, cx - 6 + k * 3, top + 16.5, cz + 9.1);
    }
    // the church with the fresco on its front (shot 12)
    {
      const [kx, , kz] = CHURCH, st = lam("churchStone", () => ({ map: rep(stoneHD("churchHD", ["#ddd0b8", "#d2c4ab", "#e4d8c2", "#cabca2"], "#a39478"), 5, 4) }));
      B(b, st, kx - 8, 0, kz - 26, kx + 8, 13, kz);
      b.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-8, 0), new THREE.Vector2(8, 0), new THREE.Vector2(0, 7)]), { depth: 26, bevelEnabled: false }).translate(kx, 13, kz - 26), st);
      B(b, st, kx + 3.5, 0, kz - 6, kx + 9.5, 30, kz);
      b.add(new THREE.ConeGeometry(4.4, 14, 4).rotateY(Math.PI / 4).translate(kx + 6.5, 37, kz - 3), lam("spire", () => ({ color: "#5e6678" })));
      B(b, C("#3a2a24"), kx - 1.4, 0, kz - 0.05, kx + 1.4, 3.1, kz + 0.12);
      b.add(new THREE.CylinderGeometry(1.4, 1.4, 0.17, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).translate(kx, 3.1, kz + 0.035), C("#3a2a24"));
      B(b, lam("trimStone", () => ({ color: "#efe3c8" })), kx - 4.0, 2.4, kz, kx + 4.0, 7.9, kz + 0.18);
      const mural = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 5.0), lam("mural", () => ({ map: ctex("muralHD", 1200, 800, (g) => fxMural(new Pen(g))) })));
      mural.position.set(kx, 5.15, kz + 0.2); R.add(mural);
    }
    // ---- the gallows in the middle of the square ----
    {
      const wood = lam("gallowsWood", () => ({ color: "#7a5232" })), deck = lam("planksHD", () => ({ map: planksHD() }));
      B(b, wood, -1.7, 0, -1.5, 1.7, GY - 0.12, 1.5);
      B(b, deck, -1.8, GY - 0.12, -1.6, 1.8, GY, 1.6);
      for (let k = 0; k < 6; k++) B(b, wood, -2.9 + k * 0.2, 0, -1.0, -1.8, (k + 1) * 0.3, 0.2);
      for (const x of [-1.35, 1.35]) B(b, wood, x - 0.13, GY, -1.05, x + 0.13, GY + 3.5, -0.79);
      B(b, wood, -1.6, GY + 3.2, -1.07, 1.6, GY + 3.48, -0.77);
      for (const s of [-1, 1]) b.add(beamGeo(V(s * 1.35, GY + 2.5, -0.92), V(s * 0.6, GY + 3.25, -0.92), 0.14), wood);
      b.add(new THREE.TorusGeometry(0.17, 0.035, 8, 20).translate(-0.6, GY + 1.95, -0.92), lam("ropeM", () => ({ color: "#b08a52" })));
    }
    // ---- the house with the cradle (open-fronted set) ----
    {
      const c = ROOM, plaster = C("#e6d4b0"), timber = C("#6e4528"), floor = lam("planksHD", () => ({ map: planksHD() }));
      b.add(quad(V(c - 3.4, 0.005, 3), V(c + 3.4, 0.005, 3), V(c + 3.4, 0.005, -2.5), V(c - 3.4, 0.005, -2.5), 2, 2), floor);
      B(b, plaster, c - 3.4, 0, -2.7, c + 3.4, 3.6, -2.5);
      B(b, plaster, c - 3.6, 0, -2.7, c - 3.4, 3.6, 1.8);
      for (const x of [-3.3, -1.2, 1.0, 3.2]) B(b, timber, c + x - 0.1, 0, -2.5, c + x + 0.1, 3.6, -2.42);
      B(b, timber, c - 3.4, 1.8, -2.5, c + 3.4, 1.95, -2.42); B(b, timber, c - 3.4, 3.45, -2.5, c + 3.4, 3.6, -2.42);
      B(b, C("#9fc4e4"), c + 1.5, 2.15, -2.49, c + 2.7, 3.2, -2.44);
      B(b, timber, c + 2.05, 2.15, -2.43, c + 2.15, 3.2, -2.4);
      // stool, table, candle, hearth
      B(b, C("#7a4b2a"), c - 2.35, 0, -1.25, c - 1.8, 0.45, -0.85);
      B(b, C("#7a4b2a"), c - 2.9, 0.72, -2.3, c - 1.6, 0.8, -1.6);
      for (const [x, z] of [[-2.8, -2.2], [-1.7, -2.2], [-2.8, -1.7], [-1.7, -1.7]] as const) B(b, C("#6e4528"), c + x - 0.04, 0, z - 0.04, c + x + 0.04, 0.72, z + 0.04);
      b.add(cyl(0.05, 0.05, 0.26, c - 2.1, 0.8, -1.95, 10), C("#f4f0e6"));
      B(b, new THREE.MeshBasicMaterial({ color: new THREE.Color(4.0, 2.6, 1.0) }), c - 2.13, 1.06, -1.98, c - 2.07, 1.17, -1.92);
      B(b, C("#8a8478"), c + 1.4, 0, -2.5, c + 3.0, 1.4, -1.9);
      B(b, C("#2a2228"), c + 1.75, 0.1, -1.92, c + 2.65, 1.0, -1.88);
    }
    // ---- the courtroom ----
    {
      const c = COURT, wood = C("#7a4b2a"), dark = C("#5e3920"), floor = lam("planksHD", () => ({ map: planksHD() }));
      b.add(quad(V(c - 4.5, 0.005, 3.5), V(c + 4.5, 0.005, 3.5), V(c + 4.5, 0.005, -3), V(c - 4.5, 0.005, -3), 2, 2), floor);
      B(b, C("#d8c4a0"), c - 4.5, 0, -3.1, c + 4.5, 7.5, -2.9);
      for (let x = -4.4; x < 4.5; x += 0.9) B(b, wood, c + x, 0, -2.9, c + x + 0.82, 1.6, -2.84);
      for (const x of [-3.2, 3.2]) { B(b, C("#9fc4e4"), c + x - 0.6, 2.4, -2.89, c + x + 0.6, 5.2, -2.86); B(b, dark, c + x - 0.05, 2.4, -2.85, c + x + 0.05, 5.2, -2.82); }
      B(b, C("#2f4a9a"), c - 0.8, 2.9, -2.89, c + 0.8, 4.9, -2.86);
      B(b, wood, c - 1.7, 0, -2.85, c + 1.7, 0.42, -1.4);
      B(b, wood, c - 1.9, 0, -1.6, c + 1.9, 1.45, -1.2);
      B(b, dark, c - 2.0, 1.45, -1.7, c + 2.0, 1.53, -1.1);
      for (let k = -1; k <= 1; k++) B(b, C("#8a5a3a"), c + k * 1.2 - 0.45, 0.2, -1.22, c + k * 1.2 + 0.45, 1.25, -1.18);
      B(b, C("#7a2e2e"), c - 0.45, 0.42, -2.75, c + 0.45, 2.9, -2.5);
      // the dock: a low platform, corner posts and one low rail
      const d = DOCK;
      B(b, wood, d - 0.95, 0, 0.1, d + 0.95, 0.34, 1.0);
      for (const [x, z] of [[-0.95, 0.1], [0.95, 0.1], [-0.95, 1.0], [0.95, 1.0]] as const) B(b, dark, d + x - 0.05, 0.34, z - 0.05, d + x + 0.05, 1.05, z + 0.05);
      B(b, dark, d - 0.95, 0.66, 0.97, d + 0.95, 0.74, 1.05);
      for (const z of [0.1, 1.0]) B(b, dark, d - 0.95, 1.0, z - 0.04, d + 0.95, 1.06, z + 0.04);
      for (const x of [-0.95, 0.95]) B(b, dark, d + x - 0.04, 1.0, 0.1, d + x + 0.04, 1.06, 1.0);
    }
    // ---- the cell ----
    {
      const c = CELL, st = lam("cellStone", () => ({ map: rep(stoneHD("wallHD"), 2, 1) })), iron = C("#3a3d47");
      b.add(quad(V(c - 3, 0.005, 3), V(c + 3, 0.005, 3), V(c + 3, 0.005, -2), V(c - 3, 0.005, -2), 2, 2), lam("cellFloor", () => ({ map: rep(stoneHD("cobHD"), 3, 3) })));
      B(b, st, c - 3, 0, -1.8, c + 3, 3.4, -1.6);
      B(b, st, c - 2.4, 0, -1.6, c - 2.2, 3.4, 1.5); B(b, st, c + 2.2, 0, -1.6, c + 2.4, 3.4, 1.5);
      B(b, C("#d9b84a"), c - 1.9, 0, -1.55, c - 0.5, 0.22, -0.7);
      for (let x = c - 2.1; x <= c + 2.1; x += 0.3) b.add(cyl(0.025, 0.025, 2.9, x, 0, 0.6, 8), iron);
      for (const y of [0.05, 1.45, 2.85]) B(b, iron, c - 2.2, y, 0.56, c + 2.2, y + 0.06, 0.64);
      B(b, C("#9fc4e4"), c - 0.4, 2.3, -1.6, c + 0.4, 2.9, -1.57);
      for (let x = c - 0.3; x <= c + 0.31; x += 0.15) b.add(cyl(0.015, 0.015, 0.6, x, 2.3, -1.55, 6), iron);
    }
    // ---- the countryside: soil + fence by the scarecrow, the barley, the road with the cats ----
    {
      const [fx, , fz] = FIELD;
      b.add(new THREE.PlaneGeometry(14, 8).rotateX(-Math.PI / 2).translate(fx, 0.03, fz + 1), C("#8a6a4a"));
      for (let k = -5; k <= 5; k++) B(b, C("#7a5232"), fx + k * 1.6 - 0.06, 0, fz - 4.06, fx + k * 1.6 + 0.06, 1.1, fz - 3.94);
      for (const y of [0.5, 0.95]) B(b, C("#7a5232"), fx - 8, y, fz - 4.04, fx + 8, y + 0.07, fz - 3.96);
      b.add(cyl(0.06, 0.06, 2.6, fx, 0, fz - 0.05, 8), C("#7a5232"));
      const [bx, , bz] = BARLEY;
      b.add(new THREE.PlaneGeometry(14, 10).rotateX(-Math.PI / 2).translate(bx, 0.03, bz), C("#b89a5a"));
      B(b, C("#d9b84a"), bx - 7, 0, bz - 9, bx + 7, 0.85, bz - 0.9);
      const [rx, , rz] = ROAD;
      b.add(new THREE.PlaneGeometry(16, 2.6).rotateX(-Math.PI / 2).translate(rx, 0.03, rz), C("#c2a478"));
      for (let k = 0; k < 9; k++) b.add(new THREE.SphereGeometry(0.06 + (k % 3) * 0.03, 8, 6).translate(rx - 3 + k * 0.8, 0.04, rz + 0.9 - (k % 2) * 1.7), C("#9a9488"));
      B(b, C("#8a8478"), rx - 1.6, 0, rz + 0.45, rx - 1.15, 0.32, rz + 0.95);
      for (let i = 0; i < 26; i++) prop(b, {} as Kit, "tree_default", 300 + (i % 13) * 7 + hr() * 3, 0, -18 - Math.floor(i / 13) * 12 - hr() * 4, 7 + hr() * 3, hr() * 6);
    }
    b.build(R);
  }

  // ---- ropes (pooled meshes posed per frame) ----
  private ropeGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  private ropeMat = lam("ropeMat", () => ({ color: "#b08a52" }));
  rope(a: THREE.Vector3, b2: THREE.Vector3, r = 0.03) {
    let m = this.ropes[this.ropeN];
    if (!m) { m = new THREE.Mesh(this.ropeGeo, this.ropeMat); m.castShadow = false; m.layers.set(NOINK); this.root.add(m); this.ropes.push(m); }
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
    const far = cam.position.distanceTo(V(...c.look)) > 200;
    cam.fov = c.fov; cam.near = far ? 1.0 : 0.12; cam.far = 3000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 10, far ? 240 : 120);
    this.sun.position.copy(focus).addScaledVector(sunDir, 600); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 1400; sc.updateProjectionMatrix();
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
    untone(L.fog, this.fog.color);
    this.fog.near = s.light === "night" ? 80 : 140; this.fog.far = s.light === "night" ? 1000 : 1500;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 1200);
      this.sunDisc.scale.setScalar(2 * 1200 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 1200 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    // clouds: a ring around the camera, far out, facing it
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      const a = (i / this.clouds.length) * Math.PI * 2 + 0.3, d = 1100 + (i % 3) * 80, w = 200 + (i % 4) * 50;
      m.position.set(cam.position.x + Math.cos(a) * d, 220 + (i % 4) * 70, cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z); mat.map = this.cloudMaps[s.light][i % 4];
      m.visible = s.light !== "night";
    }
    // ---- movers, ropes ----
    this.ropeN = 0;
    for (const m of this.movers) {
      m.g.visible = m.shots.includes(id);
      if (m.g.visible) m.pose(id, t, f);
    }
    if (id === 7 || id === 9 || id === 10) this.rope(V(-0.6, GY + 3.2, -0.92), V(-0.6, GY + 2.12, -0.92), 0.035);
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
/** per-shot sun overrides (camera-relative degrees) */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 12: { az: 150, el: 14 }, 1: { az: 140, el: 40 }, 3: { az: 140, el: 40 }, 5: { az: 140, el: 40 }, 6: { az: 140, el: 40 }, 9: { az: 140, el: 40 }, 11: { az: 140, el: 40 } };
export type { V3 };
