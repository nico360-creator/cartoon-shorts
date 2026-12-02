// The whole place as one three.js scene: the Eiffel Tower on the Champ de Mars (a procedural iron lattice: four
// curved legs that merge into one shaft, the big arches, three platforms, the summit cabin and mast), Paris houses
// and the Seine around it, a little street for the shouting demo and the spy, a small radio mast, the WWI radio hut,
// and the open sea with a steamship. The tower is split into height bands so it can rise in shot 2.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, Ray, house, prop, setSight } from "./build";
import { ctex, rep, cloudHD, grassHD, rng, stoneHD } from "./paint";
import { LIGHTS, LOOK, LightPreset, LightName } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, P1, P2, P3, TOPY, MAST, OUT, INN, SEINE_Z, STREET, SEA, MAST2, HUT, ANCHORS, WIRE_TOP, WIRE_BOT,
  builtAt, wiresAt, plateAt, V3, FLOOR1, FLOOR2, FLOOR3,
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

// ---------------- the tower ----------------
const IRON = "#8a6548", IRON_D = "#6e4e38";
const BAND_H = 26;
type Tower = { root: THREE.Group; bands: { g: THREE.Group; y0: number }[] };
const makeTower = (): Tower => {
  const root = new THREE.Group();
  const iron = lam("iron", () => ({ color: IRON })), ironD = lam("ironD", () => ({ color: IRON_D }));
  const floor = lam("deck", () => ({ color: "#9a8670" })), stoneM = lam("pier", () => ({ map: rep(stoneHD("pierHD", ["#ddd2bf", "#d2c6b1", "#e4dac8", "#c9bca6"], "#a89a84"), 2, 1) }));
  const nb = Math.ceil(MAST / BAND_H) + 1;
  const bb: Batch[] = Array.from({ length: nb }, () => new Batch());
  const band = (y: number) => bb[Math.max(0, Math.min(nb - 1, Math.floor(y / BAND_H)))];
  const beam = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material = iron) => band(Math.max(a.y, b.y) - 0.01).add(beamGeo(a, b, r), m);
  const box = (y: number, g: THREE.BufferGeometry, m: THREE.Material) => band(y).add(g, m);
  // four legs: corner chords, rings and X-bracing on all four faces of each leg
  const LY = [0, 12, 25, 40, P1, 72, 86, 100, P2];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pts = LY.map((y) => { const o = OUT(y), i = INN(y); return { A: V(sx * o, y, sz * o), B: V(sx * i, y, sz * o), C: V(sx * o, y, sz * i), D: V(sx * i, y, sz * i) }; });
    for (let k = 0; k < LY.length; k++) {
      const p = pts[k];
      for (const [u, v] of [[p.A, p.B], [p.A, p.C], [p.B, p.D], [p.C, p.D]]) beam(u, v, 0.9, ironD);
      if (k === 0) continue;
      const q = pts[k - 1];
      for (const c of ["A", "B", "C", "D"] as const) beam(q[c], p[c], 1.7);
      for (const [a, b] of [["A", "B"], ["A", "C"], ["B", "D"], ["C", "D"]] as const) { beam(q[a], p[b], 0.6); beam(q[b], p[a], 0.6); }
    }
    // the stone pier under the leg
    const o = OUT(0), i = INN(0);
    box(0, boxGeo(V(Math.min(sx * o, sx * i) - 1.5, -0.5, Math.min(sz * o, sz * i) - 1.5), V(Math.max(sx * o, sx * i) + 1.5, 3, Math.max(sz * o, sz * i) + 1.5), 0), stoneM);
  }
  // the shaft from the second floor to the top
  const SYs = [P2, 135, 155, 175, 196, 216, 236, 256, P3 - 1];
  const sp = SYs.map((y) => { const o = OUT(y); return [V(o, y, o), V(-o, y, o), V(-o, y, -o), V(o, y, -o)]; });
  for (let k = 0; k < SYs.length; k++) {
    const p = sp[k];
    for (let j = 0; j < 4; j++) beam(p[j], p[(j + 1) % 4], 0.8, ironD);
    if (k === 0) continue;
    const q = sp[k - 1];
    for (let j = 0; j < 4; j++) { beam(q[j], p[j], 1.4); beam(q[j], p[(j + 1) % 4], 0.5); beam(q[(j + 1) % 4], p[j], 0.5); }
  }
  // the big decorative arches between the legs (one on each face)
  for (let f = 0; f < 4; f++) {
    const rot = (f * Math.PI) / 2, pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 18; i++) {
      const th = (i / 18) * Math.PI, x = 36 * Math.cos(th), y = 3 + 37 * Math.sin(th), z = OUT(y) - 0.6;
      pts.push(V(x * Math.cos(rot) + z * Math.sin(rot), y, -x * Math.sin(rot) + z * Math.cos(rot)));
    }
    for (let i = 1; i < pts.length; i++) { beam(pts[i - 1], pts[i], 1.8); beam(pts[i - 1].clone().setY(pts[i - 1].y + 3.2), pts[i].clone().setY(pts[i].y + 3.2), 0.7, ironD); }
    for (let i = 2; i < pts.length - 1; i += 2) beam(pts[i], pts[i].clone().setY(Math.min(P1 - 2, pts[i].y + 14)), 0.5, ironD);
  }
  // platforms: a slab ring with a frieze band and a rail
  const slab = (y: number, half: number, hole: number, th: number) => {
    const by = band(y);
    if (hole > 0) {
      for (const [x0, x1, z0, z1] of [[-half, half, hole, half], [-half, half, -half, -hole], [-half, -hole, -hole, hole], [hole, half, -hole, hole]])
        by.add(boxGeo(V(x0, y - th, z0), V(x1, y, z1), 0), floor);
    } else by.add(boxGeo(V(-half, y - th, -half), V(half, y, half), 0), floor);
    by.add(boxGeo(V(-half - 0.4, y - th - 0.2, -half - 0.4), V(half + 0.4, y - th + 1.6, half + 0.4), 0), iron);
    // rail: top bar + posts on all four sides
    for (let s = 0; s < 4; s++) {
      const rot = (s * Math.PI) / 2, P = (x: number, yy: number) => V(x * Math.cos(rot) + half * Math.sin(rot), yy, -x * Math.sin(rot) + half * Math.cos(rot));
      by.add(beamGeo(P(-half, y + 1.15), P(half, y + 1.15), 0.14), ironD);
      by.add(beamGeo(P(-half, y + 0.55), P(half, y + 0.55), 0.08), ironD);
      for (let x = -half; x <= half + 0.01; x += 2.4) by.add(beamGeo(P(x, y), P(x, y + 1.15), 0.1), ironD);
    }
  };
  slab(FLOOR1, OUT(P1) + 1.5, 16, 3.2);
  slab(FLOOR2, OUT(P2) + 1.5, 0, 2.6);
  slab(FLOOR3, OUT(P3) + 2.6, 0, 1.4);
  // summit: cabin, lantern, dome, mast
  box(FLOOR3, boxGeo(V(-4.4, FLOOR3, -4.4), V(4.4, FLOOR3 + 7, 4.4), 0), lam("cabin", () => ({ color: "#a37b5a" })));
  box(FLOOR3 + 7, boxGeo(V(-5, FLOOR3 + 7, -5), V(5, FLOOR3 + 7.8, 5), 0), iron);
  box(FLOOR3 + 8, cyl(2.4, 2.4, 10, 0, FLOOR3 + 7.8, 0, 16), iron);
  box(TOPY - 4, new THREE.SphereGeometry(2.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, FLOOR3 + 17.8, 0), ironD);
  box(TOPY + 4, cyl(0.35, 0.2, MAST - (FLOOR3 + 20), 0, FLOOR3 + 20, 0, 8), ironD);
  bb.forEach((b, k) => { const g = new THREE.Group(); b.build(g); root.add(g); });
  return { root, bands: root.children.map((g, k) => ({ g: g as THREE.Group, y0: k * BAND_H })) };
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
  private tower: Tower;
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

    // ---- ground: grass, the Champ de Mars paths, the Seine, the sea to the east ----
    const b = new Batch();
    const grassM = lam("grassHD", () => ({ map: rep(grassHD(), 1, 1) }));
    {
      const g = new THREE.PlaneGeometry(2100, 2100, 8, 8).rotateX(-Math.PI / 2).translate(-50, 0, 0);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2100 / 4 / 64, uv.getY(i) * 2100 / 4 / 64);
      b.add(g, grassM);
    }
    const gravel = lam("gravel", () => ({ map: rep(stoneHD("gravelHD", ["#e2d3b4", "#d8c8a8", "#e8dcc0", "#d2c2a2"], "#c2b293"), 24, 24) }));
    b.add(new THREE.PlaneGeometry(150, 150).rotateX(-Math.PI / 2).translate(0, 0.03, 0), gravel);
    for (const x of [-34, 34]) b.add(new THREE.PlaneGeometry(14, 420).rotateX(-Math.PI / 2).translate(x, 0.025, 280), gravel);
    b.add(new THREE.PlaneGeometry(1800, 60).rotateX(-Math.PI / 2).translate(0, 0.06, SEINE_Z), C("#3d79b6"));
    for (const s of [-1, 1]) b.add(boxGeo(V(-900, -0.2, SEINE_Z + s * 30 - 1.2), V(900, 0.6, SEINE_Z + s * 30 + 1.2), 0), C("#d6cbb5"));
    b.add(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2).translate(SEA[0] + 1700, 0.08, 0), lam("sea", () => ({ color: "#2f8ac6" })));
    b.add(new THREE.PlaneGeometry(60, 4000).rotateX(-Math.PI / 2).translate(SEA[0] - 170, 0.09, 0), C("#e8d6a6"));

    setSight(sightLines());
    const hr = rng(42);
    // ---- Paris: rings of cream houses with slate roofs, facing the tower; trees along the Champ de Mars ----
    for (let i = 0; i < 230; i++) {
      const a = hr() * Math.PI * 2, d = 150 + hr() * 330, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.abs(x) < 95 && z > 60) continue;                       // the Champ de Mars lawn
      if (Math.abs(z - SEINE_Z) < 42) continue;                         // the river
      if (Math.hypot(x - STREET[0], z - STREET[2]) < 40) continue;      // the demo street
      if (Math.hypot(x - MAST2[0], z - MAST2[2]) < 30) continue;
      house(b, x, z, Math.atan2(-x, -z), 12, 10, hr() < 0.5 ? 9.8 : 8.4, [8, 9, 0, 8, 7, 9][i % 6]);
    }
    for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, z = 90 + Math.floor(i / 2) * 15 + hr() * 3; prop(b, {} as Kit, "tree_default", s * (50 + hr() * 6), 0, z, 9 + hr() * 3, hr() * 6); }
    for (let i = 0; i < 40; i++) { const a = hr() * Math.PI * 2, d = 110 + hr() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d; if (z > 40 && Math.abs(x) < 70) continue; if (Math.abs(z - SEINE_Z) < 40) continue; prop(b, {} as Kit, "tree_default", x, 0, z, 9 + hr() * 3, hr() * 6); }
    for (let i = 0; i < 40; i++) { // far hills all round (not toward the sea)
      const a = (i / 40) * Math.PI * 2, d = 820 + hr() * 120, r = 70 + hr() * 70;
      const hx = Math.cos(a) * d, hz = Math.sin(a) * d;
      if (hx > 500) continue;
      b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(r * 1.8, r * 0.32, r), lam("hill" + (i % 3), () => ({ color: ["#6f9e5c", "#79a865", "#66965a"][i % 3] })),
        new THREE.Matrix4().makeTranslation(hx, -2, hz));
    }
    setSight([]);
    // ---- the demo street: the wall house, the tall house behind the shouter, a back row, cobbles ----
    {
      const [sx, , sz] = STREET;
      house(b, sx, sz, 0, 4.4, 4, 7, 8);
      house(b, sx - 5, sz - 6, 0, 5, 4, 11, 0);
      for (let i = 0; i < 7; i++) house(b, sx - 22 + i * 8 + (i > 2 ? 4 : 0), sz - 17, 0, 7, 6, i % 2 ? 9.8 : 8.4, [9, 0, 8, 7, 9, 0, 8][i]);
      for (let i = 0; i < 4; i++) house(b, sx + 12 + i * 7, sz - 5, 0, 6.5, 5, 8.4, [0, 9, 8, 7][i]);
      b.add(new THREE.PlaneGeometry(70, 30).rotateX(-Math.PI / 2).translate(sx, 0.04, sz + 6), lam("cobble", () => ({ map: rep(stoneHD("cobHD", ["#bfb6a6", "#b3aa99", "#c8bfae", "#aaa192"], "#8f8676"), 14, 6) })));
    }
    b.build(R);

    // ---------------- the tower + movers ----------------
    this.tower = makeTower();
    R.add(this.tower.root);
    const add = (shots: number[], build: (bb: Batch) => void, pose: Mover["pose"]) => {
      const g = new THREE.Group(), bb = new Batch(); build(bb); bb.build(g); R.add(g);
      const m = { g, shots, pose }; this.movers.push(m);
      return m;
    };
    // 0: the writer's lunch table on the first floor (shot 4)
    add([4], (bb) => {
      const y = FLOOR1;
      B(bb, lam("cloth", () => ({ color: "#f4f0e6" })), 0.9, y + 0.72, 31.7, 2.5, y + 0.8, 33.3);
      for (const [x, z] of [[1.0, 31.8], [2.4, 31.8], [1.0, 33.2], [2.4, 33.2]]) B(bb, C("#6b4a32"), x - 0.04, y, z - 0.04, x + 0.04, y + 0.72, z + 0.04);
      bb.add(cyl(0.22, 0.2, 0.03, 1.55, y + 0.8, 32.6, 20), C("#ffffff"));
      bb.add(cyl(0.12, 0.1, 0.05, 1.55, y + 0.83, 32.6, 16), C("#c9783a"));
      bb.add(cyl(0.06, 0.07, 0.34, 2.15, y + 0.8, 32.9, 10), C("#2f6a43"));
      bb.add(cyl(0.025, 0.025, 0.1, 2.15, y + 1.14, 32.9, 6), C("#2f6a43"));
      B(bb, C("#6b4a32"), -0.35, y, 32.75, 0.35, y + 0.45, 33.35);
    }, () => null);
    // 1: the anemometer on the summit gallery (shot 6): a fixed pole + instrument box, a spinning cup head
    const spin = new THREE.Group();
    const anemo = add([6], (bb) => {
      bb.add(cyl(0.07, 0.07, 2.6, 0, 0, 0, 8), C("#e8e2d6"));
      B(bb, C("#f4f0e6"), 1.4, 0, -0.5, 2.2, 1.3, 0.3);
      B(bb, C("#3a4a6a"), 1.35, 1.3, -0.55, 2.25, 1.4, 0.35);
    }, (_id, t) => { anemo.g.position.set(5.8, FLOOR3, 5.0); spin.rotation.y = t * 9; });
    {
      const sb = new Batch();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2, e = V(Math.cos(a) * 0.75, 2.6, Math.sin(a) * 0.75);
        sb.add(beamGeo(V(0, 2.6, 0), e, 0.06), C("#d4343c"));
        sb.add(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(Math.PI / 2).rotateY(-a).translate(e.x, e.y, e.z), C("#d4343c"));
      }
      sb.build(spin); anemo.g.add(spin);
    }
    // 2: the drop-test plate on its wire (shot 6)
    const plate = add([6], (bb) => { bb.add(new THREE.CylinderGeometry(2.4, 2.4, 0.35, 28).rotateX(Math.PI / 2), C("#dcd6ca")); bb.add(new THREE.CylinderGeometry(0.5, 0.5, 0.6, 12).rotateX(Math.PI / 2), C("#5a5f6a")); },
      (_id, t) => { const k = plateAt(t), a = V(...WIRE_TOP), z = V(...WIRE_BOT); plate.g.position.copy(a.lerp(z, k)).add(V(0, -2.6, 0)); plate.g.rotation.y = 0.9; });
    // 3: the small radio mast (shot 9)
    add([9], (bb) => {
      const [mx, , mz] = MAST2;
      bb.add(cyl(0.45, 0.25, 30, mx, 0, mz, 8), C("#8a8f98"));
      for (const y of [12, 22, 29]) B(bb, C("#8a8f98"), mx - 2.5, y, mz - 0.15, mx + 2.5, y + 0.3, mz + 0.15);
      B(bb, C("#6b4a32"), mx - 2.5, 0, mz + 3, mx + 2.5, 2.6, mz + 6);
    }, () => null);
    // 4: the steamship (shot 10), bobbing
    const ship = add([10], (bb) => {
      const hull = C("#2c3340"), white = C("#f4f0e6");
      B(bb, hull, -3.6, -1.5, -15, 3.6, 3.4, 11);
      const s = new THREE.Shape(); s.moveTo(-3.6, 0); s.lineTo(3.6, 0); s.lineTo(0, 6); s.closePath();
      bb.add(new THREE.ExtrudeGeometry(s, { depth: 4.9, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 3.4, 11), hull);
      B(bb, C("#c8323a"), -3.7, -0.4, -15.1, 3.7, 0.4, 11.1);
      B(bb, white, -2.6, 3.4, -7, 2.6, 6.6, 4);
      B(bb, white, -1.8, 6.6, -5, 1.8, 8.4, 1);
      for (let z = -6; z <= 3; z += 1.6) B(bb, C("#3a4a6a"), 2.62, 4.6, z, 2.7, 5.6, z + 0.8);
      bb.add(cyl(1.2, 1.2, 5, 0, 6.6, -3, 16), C("#c8323a"));
      bb.add(cyl(1.25, 1.25, 1.2, 0, 11.6, -3, 16), C("#22242a"));
      for (const z of [-12, 8]) bb.add(cyl(0.18, 0.12, 15, 0, 3.4, z, 8), C("#6b4a32"));
    }, (_id, t) => { ship.g.position.set(SEA[0], 0.25 * Math.sin(t * 1.6), SEA[2]); ship.g.rotation.x = 0.012 * Math.sin(t * 1.3); });
    // 5: the WWI radio hut with a lit window (shot 12)
    add([12], (bb) => {
      const [hx, , hz] = HUT;
      B(bb, lam("hutWall", () => ({ color: "#8a7a5a" })), hx - 3, 0, hz - 2.2, hx + 3, 3.0, hz + 2.2);
      B(bb, C("#4a4038"), hx - 3.4, 3.0, hz - 2.6, hx + 3.4, 3.4, hz + 2.6);
      B(bb, C("#3a2a20"), hx - 2.4, 0, hz + 2.2, hx - 1.3, 2.2, hz + 2.3);
      B(bb, new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, 1.0) }), hx + 0.2, 1.2, hz + 2.2, hx + 2.2, 2.3, hz + 2.28);
      B(bb, C("#6b4a32"), hx + 3.6, 0, hz + 0.4, hx + 5.6, 0.78, hz + 1.6);
      B(bb, C("#3a3d47"), hx + 4.3, 0.78, hz + 0.6, hx + 5.1, 1.2, hz + 1.2);
      B(bb, C("#6b4a32"), hx + 5.9, 0, hz + 0.7, hx + 6.6, 0.45, hz + 1.4);
    }, () => null);
    const radioSign = sign("radio", "RADIO", 3.2, 1.0, "#f4f0e6", "#3a4a6a"); radioSign.position.set(HUT[0], 3.95, HUT[2] + 2.62); this.movers[5].g.add(radioSign);
  }

  // ---- ropes (pooled meshes posed per frame) ----
  private ropeGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  private ropeMat = lam("wireMat", () => ({ color: "#2a2228" }));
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
    // ---- the tower rising ----
    const built = builtAt(id, t) * MAST;
    for (const bd of this.tower.bands) bd.g.visible = bd.y0 < built;
    // ---- movers, ropes ----
    this.ropeN = 0;
    for (const m of this.movers) {
      m.g.visible = m.shots.includes(id);
      if (m.g.visible) m.pose(id, t, f);
    }
    const w = wiresAt(id, t);
    if (w > 0.01 && id !== 9 && id !== 13 && id !== 10 && id !== 8) {
      const top = V(0, MAST - 6, 0);
      for (const a of ANCHORS) this.rope(top, top.clone().lerp(V(...a), w), 0.14);
    }
    if (id === 12) this.rope(V(HUT[0], 3.4, HUT[2]), V(0, MAST - 6, 0), 0.12);
    if (id === 6 && f >= 893) this.rope(V(...WIRE_TOP), V(...WIRE_BOT), 0.12);
    if (id === 10) { const p = (z: number) => V(SEA[0], 18.2 + 0.25 * Math.sin(t * 1.6), z); this.rope(p(-12), p(8), 0.05); }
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
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 14: { az: -28, el: 8 }, 6: { az: 60, el: 40 } };
export type { V3 };
