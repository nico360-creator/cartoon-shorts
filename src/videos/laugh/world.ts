// The whole place as one three.js scene for "The Laughter Epidemic" (Tanganyika 1962): the market square of Falaise with the
// gallows, half-timbered houses round it, the castle on its rock, the church with the fresco, and far off the
// open-fronted sets (the house with the cradle, the courtroom, the cell) and the countryside (scarecrow, barley, road).
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, quad } from "./build";
import { ctex, rep, cloudHD, grassHD, rng, stoneHD, planksHD } from "./paint";
import { LIGHTS, LOOK, LightPreset, LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, V3, FLAG, GATE_Z, CLASS, CLINIC, ROAD, VILLAGE, REGION, ROWS, COLS } from "./story";
import { fxBananaTree, fxPalm, fxFlagT } from "./fx";
import { SPOTS } from "./cast";
import { Pen } from "./toon";
const [VX, , VZ] = VILLAGE;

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

    // ---- ground: grass everywhere, red earth where people walk, Lake Victoria behind the school ----
    const b = new Batch();
    const grassM = lam("grassHD", () => ({ map: rep(grassHD(), 1, 1) }));
    {
      const g = new THREE.PlaneGeometry(2100, 2100, 8, 8).rotateX(-Math.PI / 2).translate(-50, 0, 0);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2100 / 4 / 64, uv.getY(i) * 2100 / 4 / 64);
      b.add(g, grassM);
    }
    const earth = C("#c27a4a"), earthD = C("#b06a3e");
    b.add(new THREE.PlaneGeometry(62, 24).rotateX(-Math.PI / 2).translate(0, 0.02, 5), earth);              // school yard
    b.add(new THREE.PlaneGeometry(8, 30).rotateX(-Math.PI / 2).translate(0, 0.025, GATE_Z + 14), earth);     // track from the gate
    b.add(new THREE.CircleGeometry(16, 40).rotateX(-Math.PI / 2).translate(VX, 0.02, VZ + 1), earth);        // village plaza
    b.add(new THREE.PlaneGeometry(60, 2.6).rotateX(-Math.PI / 2).translate(ROAD + 5, 0.025, 0), earth);      // the road home
    b.add(new THREE.PlaneGeometry(1600, 700).rotateX(-Math.PI / 2).translate(0, 0.06, -40 - 350), C("#3f8fc8")); // the lake
    b.add(new THREE.PlaneGeometry(1600, 6).rotateX(-Math.PI / 2).translate(0, 0.045, -38), C("#dcc48e"));     // shore

    // ---- trees: crossed cut-out planes (banana plants and palms), built once ----
    const treeMats = new Map<string, THREE.Material>();
    const treeMat = (key: string, w: number, h: number, draw: (p: Pen) => void) => {
      let m = treeMats.get(key);
      if (!m) { m = new THREE.MeshLambertMaterial({ map: ctex("tree" + key, w, h, (g) => draw(new Pen(g))), alphaTest: 0.5, side: THREE.DoubleSide }); treeMats.set(key, m); }
      return m;
    };
    const tree = (kind: "banana" | "palm", seed: number, x: number, z: number, hgt: number, yaw = 0) => {
      const [cw, ch] = kind === "banana" ? [600, 1000] : [600, 1400];
      const m = treeMat(kind + (seed % 4), cw, ch, (p) => (kind === "banana" ? fxBananaTree(p, seed % 4) : fxPalm(p, seed % 4)));
      const w = (hgt * cw) / ch;
      for (const a of [yaw, yaw + Math.PI / 2]) {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), m);
        q.position.set(x, hgt / 2 - 0.02, z); q.rotation.y = a; q.layers.set(NOINK); q.castShadow = true; R.add(q);
      }
    };
    const bush = (x: number, z: number, r: number, k: number) =>
      b.add(new THREE.SphereGeometry(1, 12, 8).scale(r, r * 0.8, r).translate(x, r * 0.45, z), C(["#3f7f3a", "#4a8f40", "#356f34"][k % 3]));
    const hr = rng(42);

    // ---- the mission school: a long whitewashed block with a verandah, the flagpole, the compound wall + gate ----
    const white = C("#efe9dc"), plinth = C("#9a4a30"), roofM = C("#a8432e"), post = C("#f4f0e6"), shutter = C("#2f6f8a"), dark = C("#2a2430");
    const school = (x0: number, z0: number, len: number, verandah = true) => {
      B(b, white, x0 - len / 2, 0, z0 - 4, x0 + len / 2, 3.4, z0);
      B(b, plinth, x0 - len / 2 - 0.02, 0, z0 - 4.02, x0 + len / 2 + 0.02, 0.5, z0 + 0.02);
      const n = Math.floor(len / 2.4);
      for (let i = 0; i < n; i++) {
        const x = x0 - len / 2 + 1.2 + i * 2.4;
        if (i % 3 === 1) B(b, C("#6a4428"), x - 0.55, 0.4, z0 - 0.02, x + 0.55, 2.5, z0 + 0.04);
        else { B(b, dark, x - 0.6, 1.1, z0 - 0.02, x + 0.6, 2.5, z0 + 0.03); for (const s of [-1, 1]) B(b, shutter, x + s * 0.62 - 0.28, 1.1, z0, x + s * 0.62 + 0.28, 2.5, z0 + 0.06); }
      }
      const ov = verandah ? 2.2 : 0.6, zf = z0 + ov, zb = z0 - 4.6;
      const sh = new THREE.Shape([new THREE.Vector2(-zb, 3.3), new THREE.Vector2(-zf, 3.3), new THREE.Vector2(-zf, 3.42), new THREE.Vector2(-(zb + zf) / 2, 5.1), new THREE.Vector2(-zb, 3.42)]);
      b.add(new THREE.ExtrudeGeometry(sh, { depth: len + 0.8, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x0 - len / 2 - 0.4, 0, 0), roofM);
      if (verandah) {
        B(b, C("#b8a48a"), x0 - len / 2, 0, z0, x0 + len / 2, 0.4, z0 + 1.9);
        for (let x = x0 - len / 2 + 0.3; x <= x0 + len / 2; x += 2.4) if (Math.abs(x) > 2.2 || x0 !== 0) B(b, post, x - 0.09, 0.4, z0 + 1.7, x + 0.09, 3.9, z0 + 1.86);
      }
    };
    school(0, -6, 28);
    {
      const [gx, , gz] = FLAG;
      b.add(cyl(0.06, 0.07, 7.6, gx, 0, gz, 10), post);
      b.add(new THREE.SphereGeometry(0.14, 12, 8).translate(gx, 7.7, gz), C("#e8c45a"));
      B(b, C("#cfc6b4"), gx - 0.6, 0, gz - 0.6, gx + 0.6, 0.25, gz + 0.6);
      // a bell on a frame by the verandah
      for (const x of [-9.6, -8.4]) B(b, C("#6a4428"), x - 0.07, 0, -2.6, x + 0.07, 2.4, -2.46);
      B(b, C("#6a4428"), -9.7, 2.3, -2.6, -8.3, 2.44, -2.46);
      b.add(new THREE.ConeGeometry(0.22, 0.34, 14).translate(-9.0, 2.05, -2.53), C("#c9a04a"));
    }
    {
      const z = GATE_Z, wallC = C("#f4f0e6"), band = C("#a8432e");
      for (const s of [-1, 1]) {
        B(b, wallC, s > 0 ? 2.5 : -32, 0, z - 0.15, s > 0 ? 32 : -2.5, 0.9, z + 0.15);
        B(b, band, s > 0 ? 2.5 : -32, 0.9, z - 0.17, s > 0 ? 32 : -2.5, 1.02, z + 0.17);
        B(b, wallC, s * 2.5 - 0.35, 0, z - 0.35, s * 2.5 + 0.35, 2.9, z + 0.35);
        B(b, band, s * 2.5 - 0.42, 2.9, z - 0.42, s * 2.5 + 0.42, 3.1, z + 0.42);
      }
      for (const s of [-1, 1]) B(b, wallC, s * 32 - 0.15, 0, -12, s * 32 + 0.15, 0.9, z);
      B(b, C("#3a2618"), -2.5, 3.1, z - 0.1, 2.5, 3.85, z + 0.1);
      const sg = sign("gate", "KASHASHA SCHOOL", 4.7, 0.62, "#f2e3bf", "#1f4a8a");
      sg.position.set(0, 3.48, z + 0.12); R.add(sg);
      // the gate leaves (open, swung inward; closed at sunset in the last shot)
      const leafM = C("#2f6f4a");
      for (const s of [-1, 1]) {
        const g = new THREE.Group(); g.position.set(s * 2.15, 0, z);
        const geo = new THREE.BoxGeometry(2.1, 1.9, 0.08).translate(-s * 1.05, 1.05, 0);
        g.add(new THREE.Mesh(geo, leafM));
        for (let k = 0; k < 6; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 0.1).translate(-s * (0.2 + k * 0.33), 1.05, 0.05), C("#f4f0e6")); g.add(bar); }
        R.add(g);
        this.movers.push({ g, shots: SHOTS.map((x) => x.id), pose: (id) => { g.rotation.y = id === 14 ? 0 : s * -1.45; } });
      }
    }
    // trees and bushes round the school, the lake shore
    for (const [x, z, k] of [[-18, 8, 0], [-22, 1, 1], [18, 9, 2], [22, 2, 3], [-15, -15, 1], [14, -14, 2], [-6, 20, 0], [8, 21, 3], [-30, 18, 2], [30, 18, 1]] as const) tree("palm", k, x, z, 8 + (k % 2) * 1.5, k);
    for (let i = 0; i < 40; i++) { const x = -60 + hr() * 120, z = -34 + hr() * 70; if (Math.abs(x) < 32 && z > -14 && z < GATE_Z + 1) continue; if (Math.abs(x) < 6 && z > GATE_Z) continue; tree("banana", i, x, z, 3.2 + hr() * 1.2, hr() * 3); }
    for (let i = 0; i < 30; i++) { const x = -90 + hr() * 180, z = -36 + hr() * 90; if (Math.abs(x) < 34 && z > -14 && z < GATE_Z + 2) continue; if (Math.abs(x) < 6 && z > GATE_Z) continue; bush(x, z, 1 + hr() * 1.4, i); }

    // ---- huts ----
    const mud = C("#a8693f"), thatch = C("#c9a253"), thatchD = C("#a8843f");
    const hut = (x: number, z: number, r: number, face: number) => {
      b.add(cyl(r, r, r * 1.0, x, 0, z, 18), mud);
      b.add(new THREE.ConeGeometry(r * 1.35, r * 1.15, 18).translate(x, r * 1.0 + r * 0.55, z), thatch);
      b.add(new THREE.CylinderGeometry(r * 1.36, r * 1.36, 0.08, 18).translate(x, r * 1.0 + 0.02, z), thatchD);
      const dx = Math.sin(face), dz = Math.cos(face);
      const door = new THREE.BoxGeometry(r * 0.42, r * 0.7, 0.1).rotateY(face).translate(x + dx * r * 0.98, r * 0.35, z + dz * r * 0.98);
      b.add(door, dark);
    };
    {
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.62 + (i / 8) * 0.76) + (hr() - 0.5) * 0.08, d = 10 + hr() * 2.5;
        const x = VX + Math.cos(a) * d * 1.2, z = VZ - 1 - Math.sin(a) * d;
        hut(x, z, 2.0 + hr() * 0.4, Math.atan2(VX - x, VZ - z));
      }
      for (const [x, z] of [[-14, 6], [14, 6], [-17, -2], [17, -3]] as const) hut(VX + x, VZ + z, 2.1, Math.atan2(-x, -z));
      for (let i = 0; i < 26; i++) { const a = hr() * Math.PI * 2, d = 17 + hr() * 14; tree("banana", i + 3, VX + Math.cos(a) * d, VZ + Math.sin(a) * d - 4, 3.4 + hr() * 1.2, hr() * 3); }
      for (const [x, z, k] of [[-9, -16, 0], [9, -17, 1], [-22, -8, 2], [22, -9, 3]] as const) tree("palm", k, VX + x, VZ + z, 8.5, k);
      // the bench in front of a hut (shot 12)
      B(b, C("#7a4b2a"), VX - 2.35, 0.36, VZ + 2.12, VX + 2.35, 0.46, VZ + 2.42);
      for (const x of [-2.1, 0, 2.1]) B(b, C("#6a4428"), VX + x - 0.07, 0, VZ + 2.2, VX + x + 0.07, 0.38, VZ + 2.34);
      hut(VX + 0.3, VZ - 2.4, 2.2, 0);
    }
    // the road home: banana plants along both sides, a hut or two
    for (let i = 0; i < 26; i++) { const x = ROAD - 12 + i * 1.7 + hr() * 0.6; tree("banana", i + 5, x, -2.6 - hr() * 2.5, 3.2 + hr() * 1.3, hr() * 3); }
    for (let i = 0; i < 10; i++) tree("banana", i + 9, ROAD - 12 + i * 4.3, 11 + hr() * 3, 3.4, hr() * 3);
    hut(ROAD + 12, -8, 2.0, 0);
    tree("palm", 2, ROAD + 2, -9, 8.5, 1);

    // ---- the region seen from above: five villages, two small schools, plantations ----
    {
      const [rx, , rz] = REGION;
      SPOTS.forEach(([dx, dz], k) => {
        const cx = rx + dx, cz = rz + dz;
        if (k >= 5) { b.add(new THREE.PlaneGeometry(26, 14).rotateX(-Math.PI / 2).translate(cx, 0.02, cz + 3), earth); school(cx, cz, 16, false); return; }
        b.add(new THREE.CircleGeometry(9, 24).rotateX(-Math.PI / 2).translate(cx, 0.02, cz), earth);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + k, d = 5 + hr() * 2; hut(cx + Math.cos(a) * d, cz + Math.sin(a) * d, 1.6 + hr() * 0.4, Math.atan2(-Math.cos(a), -Math.sin(a))); }
      });
      for (let i = 0; i < 6; i++) { const [ax, az] = SPOTS[i], [bx2, bz2] = SPOTS[i + 1]; const L = Math.hypot(bx2 - ax, bz2 - az);
        b.add(new THREE.PlaneGeometry(L, 2).rotateX(-Math.PI / 2).rotateY(-Math.atan2(bz2 - az, bx2 - ax)).translate(rx + (ax + bx2) / 2, 0.015, rz + (az + bz2) / 2), earthD); }
      for (let i = 0; i < 220; i++) { const x = rx - 70 + hr() * 140, z = rz - 60 + hr() * 120; if (SPOTS.some(([dx, dz]) => Math.hypot(x - rx - dx, z - rz - dz) < 11)) continue; bush(x, z, 1.2 + hr() * 1.8, i); }
    }
    for (let i = 0; i < 40; i++) { // far hills all round
      const a = (i / 40) * Math.PI * 2, d = 820 + hr() * 120, r = 70 + hr() * 70;
      b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(r * 1.8, r * 0.32, r), lam("hill" + (i % 3), () => ({ color: ["#6f9e5c", "#79a865", "#66965a"][i % 3] })),
        new THREE.Matrix4().makeTranslation(Math.cos(a) * d, -2, Math.sin(a) * d));
    }

    // ---- the classroom (open-fronted set) ----
    {
      const c = CLASS, floor = lam("planksHD", () => ({ map: planksHD() })), wall = C("#f2ead8"), low = C("#6f9a7a"), wood = C("#8a5a34"), woodD = C("#6a4428");
      b.add(quad(V(c - 4, 0.005, 4.5), V(c + 4, 0.005, 4.5), V(c + 4, 0.005, -4.6), V(c - 4, 0.005, -4.6), 2, 2), floor);
      b.add(new THREE.PlaneGeometry(30, 20).rotateX(-Math.PI / 2).translate(c, 0.002, 14.4), C("#b8a48a"));
      B(b, wall, c - 4.2, 0, -4.8, c + 4.2, 3.8, -4.6); B(b, low, c - 4.2, 0, -4.62, c + 4.2, 1.2, -4.56);
      for (const s of [-1, 1]) { B(b, wall, c + s * 4 - 0.1, 0, -4.8, c + s * 4 + 0.1, 3.8, 2.5); B(b, low, c + s * 3.88 - 0.04, 0, -4.6, c + s * 3.88 + 0.04, 1.2, 2.5); }
      for (const x of [-3.0, 3.0]) { B(b, C("#9fd0f0"), c + x - 0.6, 1.5, -4.59, c + x + 0.6, 3.0, -4.55); B(b, woodD, c + x - 0.05, 1.5, -4.55, c + x + 0.05, 3.0, -4.52); B(b, woodD, c + x - 0.65, 1.45, -4.56, c + x + 0.65, 1.52, -4.5); }
      B(b, woodD, c - 1.55, 1.25, -4.59, c + 1.55, 2.95, -4.54); B(b, C("#2f4a3a"), c - 1.45, 1.35, -4.54, c + 1.45, 2.85, -4.5);
      const ch = sign("chalk", "A B C   1 + 1 = 2", 2.6, 0.5, "#2f4a3a", "#eef0e8"); ch.position.set(c, 2.2, -4.48); R.add(ch);
      const rules = sign("rules", "SCHOOL RULES", 1.1, 0.34, "#f2e3bf", "#8c2f2a"); rules.position.set(c - 3.0, 3.25, -4.5); R.add(rules);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ map: ctex("flagWall", 600, 400, (g) => fxFlagT(new Pen(g), 0)), transparent: true, color: new THREE.Color(0.9, 0.9, 0.9) }));
      fl.position.set(c + 3.0, 3.3, -4.5); fl.layers.set(NOINK); R.add(fl);
      for (const z of ROWS) for (const x of COLS) {
        B(b, wood, c + x - 0.62, 0.62, z + 0.28, c + x + 0.62, 0.7, z + 0.78);
        B(b, woodD, c + x - 0.6, 0.18, z + 0.72, c + x + 0.6, 0.62, z + 0.78);
        for (const s of [-1, 1]) B(b, woodD, c + x + s * 0.56 - 0.04, 0, z + 0.3, c + x + s * 0.56 + 0.04, 0.62, z + 0.36);
      }
    }
    // ---- the clinic (open-fronted set) ----
    {
      const c = CLINIC, wall = C("#e4efe8"), low = C("#7fb3a0");
      b.add(new THREE.PlaneGeometry(30, 20).rotateX(-Math.PI / 2).translate(c, 0.002, 13.3), C("#d8d4ca"));
      b.add(quad(V(c - 3.3, 0.005, 3.4), V(c + 3.3, 0.005, 3.4), V(c + 3.3, 0.005, -3), V(c - 3.3, 0.005, -3), 3, 3), lam("clinicFloor", () => ({ map: rep(stoneHD("tileHD", ["#e8e4da", "#dcd8ce", "#ece8de", "#d4d0c6"], "#b8b4aa"), 4, 4) })));
      B(b, wall, c - 3.4, 0, -3.2, c + 3.4, 3.6, -3); B(b, low, c - 3.4, 0, -3.02, c + 3.4, 1.0, -2.96);
      for (const s of [-1, 1]) B(b, wall, c + s * 3.3 - 0.1, 0, -3.2, c + s * 3.3 + 0.1, 3.6, 1.8);
      B(b, C("#f4f0e6"), c - 0.5, 2.3, -2.99, c + 0.5, 3.3, -2.95);
      B(b, C("#d8323a"), c - 0.12, 2.45, -2.95, c + 0.12, 3.15, -2.92); B(b, C("#d8323a"), c - 0.35, 2.68, -2.95, c + 0.35, 2.92, -2.92);
      B(b, C("#8a5a34"), c - 2.9, 1.3, -2.98, c - 1.3, 1.36, -2.7); B(b, C("#8a5a34"), c - 2.9, 1.9, -2.98, c - 1.3, 1.96, -2.7);
      const bc = ["#3f8fc8", "#d9a441", "#8c3b4a", "#5d7a3a", "#f4f0e6", "#7b5ac9"];
      for (let i = 0; i < 12; i++) { const x = c - 2.8 + (i % 6) * 0.26, y = i < 6 ? 1.36 : 1.96; b.add(cyl(0.07, 0.07, 0.22 + (i % 3) * 0.06, x, y, -2.84, 10), C(bc[i % 6])); }
      B(b, C("#9fd0f0"), c + 1.4, 1.8, -2.99, c + 2.6, 2.9, -2.95);
      B(b, C("#f4f6f8"), c - 1.65, 0.85, -1.4, c - 0.45, 0.92, -0.6);
      for (const [x, z] of [[-1.6, -1.35], [-0.5, -1.35], [-1.6, -0.65], [-0.5, -0.65]] as const) B(b, C("#8d949c"), c + x - 0.03, 0, z - 0.03, c + x + 0.03, 0.85, z + 0.03);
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
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 14: { az: 150, el: 14 }, 1: { az: 140, el: 40 }, 3: { az: 140, el: 40 }, 4: { az: 140, el: 40 },
  5: { az: 140, el: 40 }, 7: { az: 140, el: 40 }, 10: { az: 140, el: 40 }, 11: { az: 140, el: 40 }, 12: { az: 140, el: 45 }, 13: { az: 140, el: 40 } };
export type { V3 };
