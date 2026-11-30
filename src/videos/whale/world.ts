// The whole place as one three.js scene: sky, Pacific, beach + dunes + plateau, the sperm whale, the crate wall,
// the detonator wire, flying blubber, the parking lot and the car that gets flattened, the highway truck, the TV
// camera, the lighthouse headland, a few Florence houses, a diner floor (ketchup) and the car dealership.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, Ray, house, prop, setSight, quad } from "./build";
import { ctex, rep, waterNear, waterFar, cloudHD, grassHD, rng, facadeHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, camAt, V3, smooth, clamp01, ShotDef, sandH, WATERLINE, CRATES, PLUNGER, TVCAM, CAR, ROAD_Z, DINER, LOT, BLAST,
  SLAB_HIT, STOMP, SQUIRT, CHUNKS, chunkAt, crateCount, BURY0, hh,
} from "./story";

export const loadKit = () => Promise.resolve({} as Kit);

/** sun disc + halo (golden) */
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
const smokeTex = () => ctex("smokeW", 256, 256, (g) => {
  for (const [x, y, r, c] of [[90, 150, 60, "#c9c6cc"], [150, 120, 70, "#dedbe0"], [170, 165, 55, "#d2cfd5"], [120, 100, 50, "#ebe8ec"]] as const) {
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.85, 0, 0, 7); g.fill();
  }
});

// ---------------- painted textures ----------------
const sandTex = () => ctex("sandHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#e6cf9c"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 26; i++) {
    const x = r() * 1024, y = r() * 1024, rad = 80 + r() * 220, light = r() > 0.5;
    for (const ox of [-1024, 0, 1024]) for (const oy of [-1024, 0, 1024]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, light ? "rgba(250,232,190,0.35)" : "rgba(196,168,118,0.3)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
    }
  }
  for (let i = 0; i < 5000; i++) { g.fillStyle = r() < 0.5 ? "rgba(150,120,80,0.35)" : "rgba(255,248,225,0.4)"; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  g.strokeStyle = "rgba(170,140,95,0.25)"; g.lineWidth = 3; // wind ripples
  for (let i = 0; i < 60; i++) { const y = r() * 1024, x = r() * 1024; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y - 8, x + 90, y + 2); g.stroke(); }
});
const asphaltTex = () => ctex("asphalt", 512, 512, (g, r) => {
  g.fillStyle = "#5d5f66"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3000; i++) { g.fillStyle = r() < 0.5 ? "rgba(40,40,46,0.4)" : "rgba(150,150,160,0.25)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
});
const crateTex = () => ctex("crate", 256, 256, (g) => {
  g.fillStyle = "#c89a5c"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#b5884e"; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64 + 60, 256, 4);
  g.strokeStyle = "#6e4a2a"; g.lineWidth = 14; g.strokeRect(7, 7, 242, 242);
  g.fillStyle = "#d8453a"; g.beginPath(); g.moveTo(128, 70); g.lineTo(186, 170); g.lineTo(70, 170); g.closePath(); g.fill(); // warning triangle (no text)
  g.fillStyle = "#2a1a14"; g.fillRect(122, 100, 12, 40); g.fillRect(122, 148, 12, 12);
});
const skinTex = () => ctex("whaleSkin", 1024, 512, (g, r) => {
  g.fillStyle = "#737a88"; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 220; i++) { // long wrinkles around the body
    const x = r() * 1024, y = r() * 512, l = 40 + r() * 160;
    g.strokeStyle = r() < 0.6 ? "rgba(40,44,56,0.35)" : "rgba(140,150,165,0.25)"; g.lineWidth = 2 + r() * 2;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y + l / 2, x - 4, y + l); g.stroke();
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(220,225,230,0.18)"; g.beginPath(); g.ellipse(r() * 1024, r() * 512, 6 + r() * 18, 3 + r() * 6, r() * 3, 0, 7); g.fill(); }
});
const checkerTex = () => ctex("checker", 512, 512, (g) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#2f3440" : "#efe9dc"; g.fillRect(x * 64, y * 64, 64, 64); }
});
const shieldTex = () => ctex("shield", 256, 256, (g) => {
  const path = () => { g.beginPath(); g.moveTo(30, 40); g.quadraticCurveTo(128, 10, 226, 40); g.lineTo(220, 150); g.quadraticCurveTo(200, 220, 128, 246); g.quadraticCurveTo(56, 220, 36, 150); g.closePath(); };
  path(); g.fillStyle = "#f4f1e8"; g.fill(); g.lineWidth = 14; g.strokeStyle = "#1c1c22"; g.stroke();
  g.lineWidth = 6; g.beginPath(); g.moveTo(40, 76); g.lineTo(216, 76); g.stroke();
  g.fillStyle = "#1c1c22"; g.beginPath(); g.moveTo(128, 100); g.lineTo(160, 190); g.lineTo(96, 190); g.closePath(); g.fill(); // a road arrow, no numbers
});
const bunting = () => ctex("pennantW", 64, 64, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 64, 64); });

// ---------------- geometry builders ----------------
/** sperm whale lying on its belly along x: blunt boxy head at +x, tapering to the flukes at -x, length L */
export const whaleGeo = (L = 14) => {
  const NU = 64, NV = 28, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const prof = (u: number) => { // u 0 tail .. 1 snout: [radius, squareness, y-scale]
    const r = u < 0.08 ? 0.22 + u * 2 : u < 0.55 ? 0.38 + 1.12 * smooth((u - 0.08) / 0.47) : u < 0.96 ? 1.5 + 0.05 * Math.sin((u - 0.55) * 7) : 1.5 * Math.sqrt(Math.max(0.02, 1 - ((u - 0.96) / 0.04) ** 2) * 0.9 + 0.1);
    const sq = u > 0.58 ? 3.2 : 2.2 + (u - 0.08) * 1.6;
    return [r, Math.max(2, sq), u > 0.58 ? 1.05 : 0.92];
  };
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, [r, n, ys] = prof(u), x = -L / 2 + u * L;
    for (let j = 0; j <= NV; j++) {
      const a = (j / NV) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const k = 1 / Math.pow(Math.abs(c) ** n + Math.abs(s) ** n, 1 / n);
      let y = s * k * r * ys, z = c * k * r * 1.08;
      y = Math.max(y, -r * 0.62); // flattened belly on the sand
      pos.push(x, y + r * 0.62, z); uv.push(u * 4, j / NV);
    }
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j, b = a + NV + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const flukeGeo = (L = 14) => {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.quadraticCurveTo(-0.8, 1.2, -1.5, 2.2); s.quadraticCurveTo(-0.9, 1.0, -0.5, 0.1); s.quadraticCurveTo(-0.9, -1.0, -1.5, -2.2); s.quadraticCurveTo(-0.8, -1.2, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  g.rotateX(Math.PI / 2); g.translate(-L / 2 + 0.3, 0.34, 0);
  return g;
};
/** 1970 sedan, length ~5.2 m, nose to +x; returns the group + its cabin (scaled down when crushed) */
const makeCar = (col: string) => {
  const grp = new THREE.Group(), body = twoTone(new THREE.MeshLambertMaterial({ color: col })), dark = twoTone(new THREE.MeshLambertMaterial({ color: "#26272d" }));
  const chrome = twoTone(new THREE.MeshPhongMaterial({ color: "#d9dde2", specular: "#ffffff", shininess: 60 }), 0.2);
  const glass = twoTone(new THREE.MeshLambertMaterial({ color: "#8fb3d6" }));
  const add = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = grp) => { const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; parent.add(me); return me; };
  add(boxGeo(V(-2.6, 0.32, -0.95), V(2.6, 0.95, 0.95)), body);
  add(boxGeo(V(-2.72, 0.32, -0.92), V(-2.6, 0.55, 0.92)), chrome); add(boxGeo(V(2.6, 0.32, -0.92), V(2.72, 0.55, 0.92)), chrome);
  const cabin = new THREE.Group(); cabin.position.set(-0.25, 0.95, 0); grp.add(cabin);
  add(boxGeo(V(-1.25, 0, -0.86), V(1.05, 0.12, 0.86)), body, cabin);
  add(boxGeo(V(-1.15, 0.12, -0.8), V(0.95, 0.58, 0.8)), glass, cabin);
  add(boxGeo(V(-1.2, 0.58, -0.84), V(0.85, 0.7, 0.84)), body, cabin);
  for (const x of [-1.7, 1.7]) for (const z of [-0.92, 0.92]) {
    const w = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 16); w.rotateX(Math.PI / 2); w.translate(x, 0.36, z);
    add(w, dark);
  }
  for (const z of [-0.6, 0.6]) add(new THREE.SphereGeometry(0.12, 10, 8).translate(2.66, 0.72, z), twoTone(new THREE.MeshLambertMaterial({ color: "#fff6d8" })));
  return { grp, cabin };
};
const makeTruck = () => {
  const grp = new THREE.Group(), orange = twoTone(new THREE.MeshLambertMaterial({ color: "#e8742c" })), dark = twoTone(new THREE.MeshLambertMaterial({ color: "#26272d" }));
  const glass = twoTone(new THREE.MeshLambertMaterial({ color: "#8fb3d6" })), grey = twoTone(new THREE.MeshLambertMaterial({ color: "#8b8f96" }));
  const add = (g: THREE.BufferGeometry, m: THREE.Material) => { const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; grp.add(me); };
  add(boxGeo(V(1.2, 0.6, -1.1), V(3.2, 2.6, 1.1)), orange);
  add(boxGeo(V(2.5, 1.7, -1.02), V(3.25, 2.45, 1.02)), glass);
  add(boxGeo(V(-3.2, 0.6, -1.2), V(1.1, 0.9, 1.2)), grey);
  add(boxGeo(V(-3.2, 0.9, -1.2), V(1.0, 2.2, -1.05)), orange); add(boxGeo(V(-3.2, 0.9, 1.05), V(1.0, 2.2, 1.2)), orange);
  add(boxGeo(V(-3.2, 0.9, -1.2), V(-3.05, 2.2, 1.2)), orange); add(boxGeo(V(0.85, 0.9, -1.2), V(1.0, 2.4, 1.2)), orange);
  add(boxGeo(V(3.0, 2.6, -0.2), V(3.2, 2.85, 0.2)), twoTone(new THREE.MeshLambertMaterial({ color: "#ffd23a", emissive: "#ffb000", emissiveIntensity: 0.4 })));
  for (const x of [-2.2, 2.3]) for (const z of [-1.1, 1.1]) { const w = new THREE.CylinderGeometry(0.5, 0.5, 0.34, 16); w.rotateX(Math.PI / 2); w.translate(x, 0.5, z); add(w, dark); }
  return grp;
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

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private WU: Record<string, THREE.IUniform>;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private crates: THREE.InstancedMesh;
  private chunks: THREE.InstancedMesh; private slab: THREE.Mesh;
  private crater: THREE.Mesh; private mound: THREE.Mesh; private wire: THREE.Mesh;
  private car: { grp: THREE.Group; cabin: THREE.Group };
  private truck: THREE.Group;
  private packet: THREE.Mesh;
  private foam: { m: THREE.Mesh; k: number }[] = [];
  private smoke: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; k: number }[] = [];
  private tally: THREE.MeshBasicMaterial;
  private balloon: THREE.Group; private sticks: THREE.Group;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root;
    // ---- sky + light (as the bridge short) ----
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
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 110 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    // ---- ground ----
    const sandM = lam("sandHD", () => ({ map: sandTex() }));
    const gx0 = -480, gx1 = 520, gz0 = -26, gz1 = 330, nx = 250, nz = 180;
    const gg = new THREE.PlaneGeometry(gx1 - gx0, gz1 - gz0, nx, nz); gg.rotateX(-Math.PI / 2); gg.translate((gx0 + gx1) / 2, 0, (gz0 + gz1) / 2);
    {
      const p = gg.attributes.position as THREE.BufferAttribute, u = gg.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        p.setY(i, z < WATERLINE ? -0.35 * smooth((WATERLINE - z) / 6) : sandH(x, z)); u.setXY(i, x / 6, z / 6);
      }
      gg.computeVertexNormals();
    }
    const ground = new THREE.Mesh(gg, sandM); ground.receiveShadow = true; R.add(ground);
    const b = new Batch();
    const wet = lam("wetSand", () => ({ color: "#b99c6c" }));
    b.add(quad(V(-480, 0.012, -12.5), V(520, 0.012, -12.5), V(520, 0.012, -20), V(-480, 0.012, -20)), wet);
    // plateau grass + lots
    const grassM = lam("grassHD", () => ({ map: rep(grassHD(), 1, 1) }));
    const asM = lam("asphalt", () => ({ map: asphaltTex() }));
    const flat = (x0: number, x1: number, z0: number, z1: number, y: number, m: THREE.Material, t = 4) =>
      b.add(quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / t, (z1 - z0) / t), m);
    flat(-480, 520, 90, 330, 3.03, grassM, 4);
    flat(-6, 40, 93, 124, 3.06, asM, 4);
    flat(LOT[0] - 40, LOT[0] + 40, LOT[2] - 30, LOT[2] + 30, 3.06, asM, 4);
    // road onto the beach (Oregon's beaches were highways) + centre dashes
    flat(-240, -10, ROAD_Z - 2.8, ROAD_Z + 2.8, 0.035, asM, 4);
    const yel = lam("roadYellow", () => ({ color: "#f1c93a" }));
    for (let x = -236; x < 0; x += 6) b.add(quad(V(x, 0.05, ROAD_Z + 0.09), V(x + 3, 0.05, ROAD_Z + 0.09), V(x + 3, 0.05, ROAD_Z - 0.09), V(x, 0.05, ROAD_Z - 0.09)), yel);
    const wood = lam("woodPost", () => ({ color: "#8a5a3c" }));
    b.add(boxGeo(V(-40.07, 0, ROAD_Z + 3.9), V(-39.93, 2.6, ROAD_Z + 4.04)), wood);
    const shield = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: shieldTex(), alphaTest: 0.5, color: 0xe8e8e8, side: THREE.DoubleSide }));
    shield.scale.setScalar(1.4); shield.rotation.y = -1.2; shield.position.set(-40, 2.6, ROAD_Z + 3.86); shield.layers.set(NOINK); R.add(shield);
    // parking lot: white lines, other cars
    const white = lam("lineWhite", () => ({ color: "#f1efe6" }));
    for (let x = -4; x < 40; x += 3.4) b.add(quad(V(x, 3.08, 109), V(x + 0.12, 3.08, 109), V(x + 0.12, 3.08, 99), V(x, 3.08, 99)), white);
    // dune grass tufts
    const tuft = new THREE.ConeGeometry(0.16, 0.7, 5).translate(0, 0.32, 0), tuftM = lam("duneGrass", () => ({ color: "#8fa34e" }));
    const r = rng(77);
    for (let i = 0; i < 520; i++) {
      const x = (r() - 0.5) * 260, z = 36 + r() * 52;
      if (Math.abs(x - PLUNGER[0]) < 3 && Math.abs(z - PLUNGER[2]) < 3) continue;
      if (Math.abs(x - TVCAM[0]) < 3 && Math.abs(z - TVCAM[2]) < 3) continue;
      for (let k = 0; k < 3; k++) {
        const m = new THREE.Matrix4().compose(V(x + (r() - 0.5) * 0.4, sandH(x, z) - 0.05, z + (r() - 0.5) * 0.4),
          new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5)), V(1, 0.7 + r() * 0.8, 1));
        b.add(tuft, tuftM, m);
      }
    }
    // headland + lighthouse to the north
    const hill = new THREE.SphereGeometry(1, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2);
    b.add(hill, lam("headland", () => ({ color: "#6f9a4e" })), new THREE.Matrix4().compose(V(-250, -6, -55), new THREE.Quaternion(), V(70, 42, 50)));
    b.add(hill, lam("cliff", () => ({ color: "#8a7f72" })), new THREE.Matrix4().compose(V(-238, -6, -62), new THREE.Quaternion(), V(62, 30, 52)));
    const lhW = lam("lhWhite", () => ({ color: "#f4f1ea" })), lhR = lam("lhRed", () => ({ color: "#c8453a" }));
    b.add(new THREE.CylinderGeometry(2.0, 2.8, 14, 16).translate(-252, 36 + 7, -58), lhW);
    b.add(new THREE.CylinderGeometry(2.4, 2.4, 0.6, 16).translate(-252, 50.3, -58), lhR);
    b.add(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 12).translate(-252, 51.7, -58), lam("lhGlass", () => ({ color: "#ffe9a8", emissive: "#ffd36a", emissiveIntensity: 0.6 })));
    b.add(new THREE.ConeGeometry(1.9, 2.0, 16).translate(-252, 53.8, -58), lhR);
    // Florence: a few houses + pines on the plateau
    setSight(sightLines());
    const hr = rng(19);
    for (let i = 0; i < 22; i++) {
      const x = 40 + (i % 8) * 16 + hr() * 5, z = 135 + Math.floor(i / 8) * 18 + hr() * 4;
      house(b, x, z, Math.PI + (hr() - 0.5) * 0.2, 8, 8, 6.5 + hr() * 2, Math.floor(hr() * 8), 3);
    }
    for (let i = 0; i < 160; i++) {
      const x = -300 + hr() * 620, z = 95 + hr() * 200;
      if (x > -8 && x < 44 && z < 128) continue;
      if (Math.abs(x - LOT[0]) < 50 && Math.abs(z - LOT[2]) < 40) continue;
      prop(b, {} as Kit, "tree_cone", x, 3, z, 9 + hr() * 7, hr() * 6);
    }
    // diner floor (ketchup set): checker floor, back wall, counter, stool
    const dx = DINER[0], dz = DINER[2];
    b.add(quad(V(dx - 3, 0.02, dz + 3), V(dx + 3, 0.02, dz + 3), V(dx + 3, 0.02, dz - 3), V(dx - 3, 0.02, dz - 3), 6, 6), lam("checker", () => ({ map: rep(checkerTex(), 1, 1) })));
    b.add(boxGeo(V(dx - 3, 0, dz - 3.2), V(dx + 3, 3, dz - 3)), lam("dinerWall", () => ({ color: "#8fc9c0" })));
    b.add(boxGeo(V(dx - 3, 0, dz - 1.6), V(dx + 3, 1.05, dz - 1.0)), lam("counter", () => ({ color: "#d9564a" })));
    b.add(boxGeo(V(dx - 3.05, 1.05, dz - 1.7), V(dx + 3.05, 1.12, dz - 0.9)), lam("counterTop", () => ({ color: "#e9e3d6" })));
    b.add(new THREE.CylinderGeometry(0.05, 0.08, 0.7, 10).translate(dx - 0.9, 0.35, dz - 0.6), lam("chromeL", () => ({ color: "#c9ccd2" })));
    b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.09, 16).translate(dx - 0.9, 0.74, dz - 0.6), lam("stoolTop", () => ({ color: "#d9564a" })));
    // dealership: showroom with big windows, pennant strings, parked cars
    const lx = LOT[0], ly = LOT[1], lz = LOT[2];
    const show = lam("showroom", () => ({ map: facadeHD("showroom", 24, 6, { wall: "#ecdab2", shutter: "#3f6fb5", door: true }) }));
    b.add(quad(V(lx + 12, ly, lz + 11.98), V(lx - 12, ly, lz + 11.98), V(lx - 12, ly + 6, lz + 11.98), V(lx + 12, ly + 6, lz + 11.98)), show);
    b.add(boxGeo(V(lx - 12, ly, lz + 12.02), V(lx + 12, ly + 6, lz + 22)), lam("showSide", () => ({ color: "#e4d2aa" })));
    b.add(boxGeo(V(lx - 12.5, ly + 6, lz + 11.6), V(lx + 12.5, ly + 6.6, lz + 22.4)), lam("showRoof", () => ({ color: "#c8453a" })));
    b.build(R);
    setSight([]);
    // pennant strings across the lot
    const penG = new THREE.BufferGeometry();
    penG.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.2, 0, 0, 0.2, 0, -0.5, 0], 3)); penG.computeVertexNormals();
    const pens = new THREE.InstancedMesh(penG, lam("pennantW", () => ({ map: bunting(), side: THREE.DoubleSide })), 120);
    const cols = ["#d23b3b", "#f3d35a", "#3f6fb5", "#f7f1e1"].map((c) => new THREE.Color(c));
    for (let i = 0; i < 120; i++) {
      const line = Math.floor(i / 40), u = (i % 40) / 39, x = lx - 20 + 40 * u, z = lz - 18 + line * 9, y = ly + 6.3 - 1.8 * 4 * u * (1 - u);
      pens.setMatrixAt(i, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI / 2), V(1, 1, 1)));
      pens.setColorAt(i, cols[i % 4]);
    }
    R.add(pens);
    for (const [x, z, c, yaw] of [[-8, -14, "#c8453a", 0.3], [8, -12, "#f1c93a", -0.25], [-14, -4, "#3f6fb5", 0.5], [14, -2, "#f4f1ea", -0.4]] as const) {
      const cc = makeCar(c); cc.grp.position.set(lx + x, ly + 0.02, lz + z); cc.grp.rotation.y = yaw; R.add(cc.grp);
    }
    for (const [x, c] of [[2, "#c8453a"], [-5, "#e9e3d6"], [26, "#3f6fb5"], [32, "#f1c93a"]] as const) {
      const cc = makeCar(c); cc.grp.position.set(x, 3.03, 104); cc.grp.rotation.y = Math.PI / 2; R.add(cc.grp);
    }
    const sale = makeCar("#4a8f6a"); sale.grp.position.set(lx + 1.5, ly + 0.02, lz - 1.2); sale.grp.rotation.y = 0.35; R.add(sale.grp);
    // the inflatable whale on the showroom roof
    this.balloon = new THREE.Group();
    const bw = new THREE.Mesh(whaleGeo(14), twoTone(new THREE.MeshLambertMaterial({ color: "#4f8fe0" })));
    const bf = new THREE.Mesh(flukeGeo(14), bw.material);
    this.balloon.add(bw, bf);
    for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshBasicMaterial({ color: "#1d1b22" })); eye.position.set(5.6, 1.7, s * 1.55); this.balloon.add(eye); }
    this.balloon.scale.setScalar(0.75); this.balloon.position.set(lx, ly + 6.6, lz + 15); this.balloon.rotation.y = -0.15;
    this.balloon.traverse((o) => { o.castShadow = true; });
    R.add(this.balloon);

    // ---- ocean (the river shader of the bridge short, as a sea) ----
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
    const sea = new THREE.Mesh(quad(V(-1100, -0.1, -15.5), V(1100, -0.1, -15.5), V(1100, -0.1, -1100), V(-1100, -0.1, -1100)), waterM);
    sea.receiveShadow = true; R.add(sea);
    const foamM = new THREE.MeshBasicMaterial({ color: "#f4fbff", transparent: true, opacity: 0.9, depthWrite: false });
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1200, 0.6).rotateX(-Math.PI / 2), foamM);
      m.layers.set(NOINK); this.foam.push({ m, k: k / 4 }); R.add(m);
    }

    // ---- the whale ----
    const skin = twoTone(new THREE.MeshLambertMaterial({ map: rep(skinTex(), 1, 1) }));
    const whale = new THREE.Mesh(whaleGeo(14), skin); whale.castShadow = whale.receiveShadow = true; R.add(whale);
    const fl = new THREE.Mesh(flukeGeo(14), skin); fl.castShadow = true; fl.rotation.x = 0.12; R.add(fl);
    for (const s of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), skin); fin.scale.set(0.9, 0.12, 0.45); fin.position.set(3.0, 0.25, s * 1.85); fin.rotation.y = s * 0.5; R.add(fin);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), twoTone(new THREE.MeshLambertMaterial({ color: "#1d1b22" }))); eye.position.set(5.9, 1.05, s * 1.6); R.add(eye);
    }
    this.crater = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), twoTone(new THREE.MeshLambertMaterial({ color: "#5a4844" })));
    this.crater.scale.set(1.0, 0.42, 0.22); this.crater.position.set(0.2, 0.7, 1.68); R.add(this.crater);
    this.mound = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), sandM);
    this.mound.receiveShadow = this.mound.castShadow = true; R.add(this.mound);
    // crates + wire
    this.crates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.45, 0.45), twoTone(new THREE.MeshLambertMaterial({ map: crateTex() })), 20);
    this.crates.castShadow = this.crates.receiveShadow = true; this.crates.frustumCulled = false; R.add(this.crates);
    const wpts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40, x = CRATES[0] + (PLUNGER[0] + 0.1 - CRATES[0]) * u + Math.sin(u * 9) * 0.6, z = CRATES[2] + 0.4 + (PLUNGER[2] - CRATES[2] - 0.4) * u; wpts.push(V(x, sandH(x, z) + 0.04, z)); }
    this.wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wpts), 200, 0.025, 5), twoTone(new THREE.MeshLambertMaterial({ color: "#2b2d33" })));
    R.add(this.wire);
    // flying blubber
    const lump = new THREE.IcosahedronGeometry(1, 1);
    { const p = lump.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const k = 1 + 0.18 * Math.sin(p.getX(i) * 5 + p.getY(i) * 3) * Math.cos(p.getZ(i) * 4); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.7, p.getZ(i) * k); } lump.computeVertexNormals(); }
    const blub = twoTone(new THREE.MeshLambertMaterial({ color: "#d9aaa0" }));
    this.chunks = new THREE.InstancedMesh(lump, blub, CHUNKS.length - 1);
    this.chunks.castShadow = true; this.chunks.frustumCulled = false; R.add(this.chunks);
    this.slab = new THREE.Mesh(lump, blub); this.slab.scale.set(1.5, 0.55, 1.0); this.slab.castShadow = true; R.add(this.slab);
    // the car, the truck, the TV camera, the ketchup packet
    this.car = makeCar("#4a8f6a"); this.car.grp.position.set(CAR[0], CAR[1] + 0.03, CAR[2]); this.car.grp.rotation.y = Math.PI / 2 + 0.06; R.add(this.car.grp);
    this.truck = makeTruck(); R.add(this.truck);
    const tv = new THREE.Group(), tvM = twoTone(new THREE.MeshLambertMaterial({ color: "#3a3d47" })), tvG = twoTone(new THREE.MeshLambertMaterial({ color: "#c9ccd2" }));
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6), tvM); leg.position.set(Math.cos(a) * 0.3, 0.7, Math.sin(a) * 0.3); leg.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); tv.add(leg); }
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.62), tvG); body.position.set(0, 1.58, 0); tv.add(body);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.34, 14).rotateX(Math.PI / 2), tvM); lens.position.set(0, 1.58, -0.46); tv.add(lens);
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16).rotateZ(Math.PI / 2), tvM); reel.position.set(0, 1.88, 0.1); tv.add(reel);
    this.tally = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.3, 0.2) });
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), this.tally); tl.position.set(0.12, 1.79, -0.22); tv.add(tl);
    tv.traverse((o) => { o.castShadow = true; });
    const tg = sandH(TVCAM[0], TVCAM[2]); tv.position.set(TVCAM[0], tg, TVCAM[2]); tv.rotation.y = Math.atan2(TVCAM[0], TVCAM[2]) * 0; R.add(tv);
    this.packet = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.07), twoTone(new THREE.MeshLambertMaterial({ color: "#d22d22" })));
    this.packet.position.set(DINER[0], 0.03, DINER[2]); R.add(this.packet);
    // dynamite sticks bundled on the top crates
    const stickM = twoTone(new THREE.MeshLambertMaterial({ color: "#d8453a" }));
    this.sticks = new THREE.Group();
    for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 10).rotateZ(Math.PI / 2), stickM); c.position.set(CRATES[0] - 0.9 + (i % 3) * 0.1 + Math.floor(i / 3) * 0.75, 0.94 + (i % 2) * 0.07, CRATES[2] + 0.1 - (i % 3) * 0.09); c.rotation.y = (hh(i, 2) - 0.5) * 0.5; c.castShadow = true; this.sticks.add(c); }
    R.add(this.sticks);
    // smoke after the blast
    const st = smokeTex();
    for (let k = 0; k < 10; k++) {
      const mat = new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.layers.set(NOINK);
      this.smoke.push({ m, mat, k: k / 10 }); R.add(m);
    }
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
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = s.place === "diner" ? 0.05 : 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, s.place === "diner" ? 3 : 12, 120);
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
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z); mat.map = this.cloudMaps[s.light][i % 4];
    }
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    for (const fo of this.foam) { // surf lines rolling up the beach
      const u = (t * 0.12 + fo.k) % 1;
      fo.m.position.set(0, -0.06 + 0.1 * u, WATERLINE - 22 * (1 - u) + 6); fo.m.scale.set(1, 1, 0.6 + 1.6 * (1 - u));
      (fo.m.material as THREE.MeshBasicMaterial).opacity = 0.85;
    }
    // ---- story props ----
    const n = crateCount(id, tau);
    const drop = (i: number) => id === 5 && i >= 4 ? Math.max(0, 1 - (tau - (23.25 + (i - 4) * 0.055)) / 0.12) * 1.6 : 0;
    for (let i = 0; i < 20; i++) {
      const col = i % 5, row = Math.floor(i / 5) % 2, lay = Math.floor(i / 10);
      const x = CRATES[0] - 1.44 + col * 0.72, z = CRATES[2] + (row - 0.5) * 0.47, y = 0.21 + lay * 0.45 + drop(i);
      const sc2 = i < n ? 1 : 0;
      this.crates.setMatrixAt(i, this.m4.compose(this.v.set(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), (hh(i, 3) - 0.5) * 0.12), V(sc2, sc2, sc2)));
    }
    this.crates.instanceMatrix.needsUpdate = true;
    this.wire.visible = tau < BLAST && s.place === "beach";
    this.sticks.visible = n >= 20;
    this.crater.visible = tau >= BLAST;
    const bury = id === 15 ? smooth((t - BURY0 - 0.2) / 3.4) * 0.75 + 0.15 : id === 16 || id === 17 ? 0 : 0;
    this.mound.visible = id === 15;
    this.mound.scale.set(8.3, 0.6 + 2.6 * bury, 2.7 + 0.6 * bury); this.mound.position.set(0, -0.2, 0);
    const q = new THREE.Quaternion(), e3 = new THREE.Euler();
    let ci = 0;
    for (let i = 0; i < CHUNKS.length; i++) {
      const ch = CHUNKS[i], st = id >= 14 ? null : chunkAt(ch, tau);
      if (ch.big) {
        this.slab.visible = !!st && id >= 7 && id !== 12 && id !== 13 && id !== 11;
        if (st) { this.slab.position.set(...st.p); this.slab.rotation.set(st.flying ? st.rot : 0, st.flying ? st.rot * 0.7 : 0.06, 0); }
        if (id === 16 && !st) { this.slab.visible = true; this.slab.position.set(CAR[0], CAR[1] + 0.95, CAR[2]); this.slab.rotation.set(0, 0.06, 0); }
        continue;
      }
      const grow = st ? smooth((tau - BLAST) / 0.25) : 0;
      const sc2 = (st ? ch.s : 0) * (st && st.flying ? grow : 1);
      e3.set(st ? st.rot : 0, st ? st.rot * 0.6 : 0, 0); q.setFromEuler(e3);
      this.chunks.setMatrixAt(ci++, this.m4.compose(this.v.set(...(st ? st.p : [0, -50, 0] as V3)), q, V(sc2, sc2 * (st && !st.flying ? 0.45 : 1), sc2)));
    }
    this.chunks.instanceMatrix.needsUpdate = true;
    // car crush
    const crush = id === 16 ? 1 : id === 17 ? 0 : smooth((tau - SLAB_HIT + 0.05) / 0.06);
    this.car.cabin.scale.set(1, 1 - 0.68 * crush, 1 + 0.08 * crush);
    this.car.grp.rotation.z = 0.02 * crush;
    // truck along the beach road
    const tr = id < 3 ? -1 : smooth((tau - 11.9) / 2.1);
    this.truck.visible = tr >= 0;
    this.truck.position.set(-100 + 82 * Math.max(0, tr), 0.04, ROAD_Z - 1.2);
    this.tally.color.setRGB(id === 6 && f >= 808 ? 3 : 0.25, 0.25, 0.2);
    // ketchup packet squash
    const squash = 0.35 * clamp01((t - STOMP) / 0.06) + 0.65 * clamp01((t - SQUIRT) / 0.06);
    this.packet.scale.set(1 + 0.5 * squash, 1 - 0.8 * squash, 1 + 0.3 * squash);
    // smoke after the blast
    const smokeOn = tau > BLAST + 0.6 && id !== 11 && s.place === "beach";
    for (const sm of this.smoke) {
      const u = (t * 0.08 + sm.k) % 1, sz = 3 + u * 8;
      sm.m.visible = smokeOn;
      sm.m.position.set(1 + u * 9, 2.2 + u * 12, 1.5 + u * 3);
      sm.m.scale.set(sz, sz, 1); sm.m.quaternion.copy(cam.quaternion);
      sm.mat.opacity = (id >= 14 ? 0.35 : 0.6) * (1 - u) ** 1.2; sm.mat.color.set(s.light === "golden" ? "#ffd2b0" : "#ffffff");
    }
    this.balloon.rotation.z = 0.04 * Math.sin(t * 1.7); this.balloon.position.y = LOT[1] + 6.6 + 0.12 * Math.sin(t * 1.3);
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = stage(id, t, { pos: cam.position, right });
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
/** per-shot sun overrides: golden burial backlit over the sea */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 2: { az: 120 }, 15: { az: 115, el: 14 }, 12: { az: 110, el: 55 } };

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
