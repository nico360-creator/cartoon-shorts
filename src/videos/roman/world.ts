// The whole place as one three.js scene: a Roman harbour (the sea, the quay, the concrete mole with its wooden
// caisson box at the end, the lighthouse, ships, the town, a temple, Vesuvius far off), a modern concrete pier to the
// east, and a "studio" strip far west with the cut-away blocks, the lab bench and a kitchen counter.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit, Ray, house, prop, setSight } from "./build";
import { ctex, rep, cloudHD, grassHD, rng, stoneHD, planksHD, waterNear, waterFar } from "./paint";
import { LIGHTS, LOOK, LightPreset, LightName } from "./lights";
import { TONE, CHAR, LFB, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, LAND_Y, QUAY, MOLE_Y, MOLE_X, MOLE_Z1, CAIS, CAIS_R, LIGHTHOUSE, TEMPLE, MIX, MX, DIO, DIO2,
  PLINTH, BLK_W, BLK_H, LAB, BENCH_H, KITCH, VESUVIUS, isToday, caisAt, crumbleAt, templeAt, testAt, smooth, LEAVES,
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
/** roman marine concrete: rubble in a beige ash-lime matrix, white lime lumps, formwork lift lines */
const romanTex = (aged: boolean) => ctex("romanConc" + aged, 512, 512, (g, r) => {
  g.fillStyle = aged ? "#a99a82" : "#bcad92"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    const x = r() * 512, y = r() * 512, s = 8 + r() * 16;
    g.fillStyle = ["#9c7b5c", "#857565", "#c29d6c", "#a5644a", "#8d8a83"][i % 5];
    g.beginPath(); for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283 + r(), q = s * (0.7 + 0.4 * r()); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.75); } g.closePath(); g.fill();
    g.strokeStyle = "rgba(40,28,36,0.55)"; g.lineWidth = 2; g.stroke();
  }
  for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? "rgba(80,66,58,0.3)" : "rgba(240,232,214,0.3)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  for (let i = 0; i < 26; i++) { g.fillStyle = "#f7f3e8"; g.strokeStyle = "rgba(40,28,36,0.6)"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(r() * 512, r() * 512, 3 + r() * 4, 3 + r() * 3, r() * 3, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = "rgba(40,28,36,0.55)"; for (const y of [0, 256]) g.fillRect(0, y, 512, 4);
  if (aged) for (let i = 0; i < 18; i++) { g.fillStyle = "rgba(60,80,50,0.18)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 40, 8 + r() * 14, 0, 0, 7); g.fill(); }
});
/** modern concrete: smooth grey panels, tie holes; old = rust streaks and dark stains */
const modernTex = (old: boolean) => ctex("modernConc" + old, 512, 512, (g, r) => {
  g.fillStyle = old ? "#b2b1ab" : "#cfcfca"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? "rgba(90,90,94,0.18)" : "rgba(255,255,250,0.25)"; g.fillRect(r() * 512, r() * 512, 2, 2); }
  g.fillStyle = "rgba(40,40,48,0.35)"; for (const y of [0, 256]) g.fillRect(0, y, 512, 3); for (const x of [0, 256]) g.fillRect(x, 0, 3, 512);
  for (const x of [64, 192, 320, 448]) for (const y of [64, 192, 320, 448]) { g.fillStyle = "#6a6a70"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  if (old) {
    for (const x of [64, 192, 320, 448]) for (const y of [64, 320]) {
      const gr = g.createLinearGradient(0, y, 0, y + 150); gr.addColorStop(0, "rgba(176,82,36,0.75)"); gr.addColorStop(1, "rgba(176,82,36,0)");
      g.fillStyle = gr; g.fillRect(x - 6 - r() * 4, y, 12 + r() * 8, 150);
    }
    g.strokeStyle = "rgba(40,30,40,0.8)"; g.lineWidth = 3;
    for (let i = 0; i < 6; i++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += 15 + r() * 20; g.lineTo(x, y); } g.stroke(); }
  }
});
const sailTex = () => ctex("sail", 256, 256, (g) => {
  g.fillStyle = "#efe4c8"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#b8483c"; for (const x of [40, 120, 200]) g.fillRect(x, 0, 18, 256);
  g.fillStyle = "rgba(60,40,30,0.25)"; for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 256, 2);
});
const tileTex = () => ctex("tiles", 256, 256, (g) => {
  g.fillStyle = "#eef3f6"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#9fb3c2"; for (let i = 0; i <= 256; i += 64) { g.fillRect(i - 2, 0, 4, 256); g.fillRect(0, i - 2, 256, 4); }
});

const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 10) => new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y + h / 2, z);
const B = (b: Batch, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0) => b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1), tile), m);
const C = (col: string) => lam("c" + col, () => ({ color: col }));
const stick = (bb: Batch, m: THREE.Material, a: THREE.Vector3, c: THREE.Vector3, r: number) => {
  const d = c.clone().sub(a);
  bb.add(new THREE.CylinderGeometry(r, r, d.length(), 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2), m);
};
/** boat hull (pointed both ends) along local z, deck at y = h - draft */
const hullGeo = (len: number, beam: number, h: number, draft: number) => {
  const s = new THREE.Shape(), L = len / 2, Bm = beam / 2;
  s.moveTo(0, -L); s.quadraticCurveTo(Bm * 1.1, -L * 0.55, Bm, 0); s.quadraticCurveTo(Bm * 1.05, L * 0.6, 0, L); s.quadraticCurveTo(-Bm * 1.05, L * 0.6, -Bm, 0); s.quadraticCurveTo(-Bm * 1.1, -L * 0.55, 0, -L);
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }).rotateX(Math.PI / 2).translate(0, h - draft, 0);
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

type Mover = { g: THREE.Group; on: (id: number) => boolean; pose?: (id: number, t: number, f: number) => void };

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
  private WU: Record<string, THREE.IUniform>;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private grey = new THREE.Color("#7f8a99");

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
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 90 + (i % 4) * 34, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    // ---- the sea ----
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
    waterM.customProgramCacheKey = () => "romanSea";
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2200).rotateX(-Math.PI / 2), waterM);
    sea.receiveShadow = true; R.add(sea);

    const b = new Batch();
    setSight(sightLines());
    const hr = rng(42);
    // ---- land: quay wall + grass + paving ----
    const quayM = lam("quayStone", () => ({ map: rep(stoneHD("quayHD", ["#cdbd9e", "#c3b292", "#d6c7aa", "#bba98a"], "#97866a"), 1, 1) }));
    B(b, quayM, -700, -4, QUAY - 8, 700, LAND_Y, QUAY, 6);
    const grassM = lam("grassHD", () => ({ map: rep(grassHD(), 1, 1) }));
    {
      const g = new THREE.PlaneGeometry(1400, 640).rotateX(-Math.PI / 2).translate(0, LAND_Y, QUAY - 8 - 320);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 350, uv.getY(i) * 160);
      b.add(g, grassM);
    }
    const pave = lam("pave", () => ({ map: rep(stoneHD("paveHD", ["#e6dfd0", "#ddd5c4", "#ece6d9", "#d6cdbb"], "#b9ad98"), 6, 6) }));
    b.add(new THREE.PlaneGeometry(260, 16).rotateX(-Math.PI / 2).translate(-20, LAND_Y + 0.02, QUAY - 8 - 8 + 8), pave);
    // ---- the town: ochre and terracotta houses, cypresses and pines ----
    for (let i = 0; i < 30; i++) {
      const x = -150 + i * 11 + hr() * 3, z = -112 - (i % 3) * 13 - hr() * 4;
      if (Math.abs(x - TEMPLE[0]) < 22) continue;
      house(b, x, z, 0, 9, 8, hr() < 0.5 ? 6.2 : 7.6, [1, 4, 6, 5, 2][i % 5], LAND_Y);
    }
    for (let i = 0; i < 60; i++) {
      const x = -160 + hr() * 330, z = -150 - hr() * 60;
      prop(b, {} as Kit, i % 3 ? "tree_cone" : "tree_default", x, LAND_Y, z, i % 3 ? 11 + hr() * 5 : 8 + hr() * 3, hr() * 6);
    }
    for (let i = 0; i < 40; i++) { // far hills inland
      const a = Math.PI * (1.05 + 0.9 * (i / 40)), d = 520 + hr() * 120, r = 60 + hr() * 70;
      const hx = Math.cos(a) * d, hz = Math.sin(a) * d;
      if (Math.hypot(hx - VESUVIUS[0], hz - VESUVIUS[2]) < 260) continue;
      b.add(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(r * 1.8, r * 0.32, r), lam("hill" + (i % 3), () => ({ color: ["#6f9a52", "#7aa456", "#64904c"][i % 3] })),
        new THREE.Matrix4().makeTranslation(hx, LAND_Y - 2, hz));
    }
    // Vesuvius (with the old Somma rim beside it)
    b.add(new THREE.CylinderGeometry(55, 300, 175, 40, 1, true).translate(VESUVIUS[0], 87, VESUVIUS[2]), lam("vesuv", () => ({ color: "#7d7466" })));
    b.add(new THREE.CircleGeometry(55, 40).rotateX(-Math.PI / 2).translate(VESUVIUS[0], 170, VESUVIUS[2]), lam("vesuvTop", () => ({ color: "#5d564e" })));
    b.add(new THREE.CylinderGeometry(70, 260, 120, 32, 1).translate(VESUVIUS[0] - 170, 60, VESUVIUS[2] - 60), lam("somma", () => ({ color: "#6f7a5c" })));
    // ---- the studio strip (west): a garden wall behind, trees ----
    const wallM = lam("gardenWall", () => ({ map: rep(stoneHD("gwallHD", ["#e2d3b5", "#d8c8a8", "#e9dcc1", "#cfbe9d"], "#a8977a"), 1, 1) }));
    B(b, wallM, -380, LAND_Y, -114, -160, LAND_Y + 4.5, -112, 5);
    for (let i = 0; i < 30; i++) prop(b, {} as Kit, i % 2 ? "tree_cone" : "tree_default", -380 + hr() * 220, LAND_Y, -118 - hr() * 30, 9 + hr() * 5, hr() * 6);
    setSight([]);
    b.build(R);

    // ---------------- movers (built once, shown per shot) ----------------
    const add = (on: (id: number) => boolean, build: (bb: Batch) => void, pose?: Mover["pose"]) => {
      const g = new THREE.Group(), bb = new Batch(); build(bb); bb.build(g); R.add(g);
      g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      this.movers.push({ g, on, pose });
      return g;
    };
    const anc = (id: number) => !isToday(id);
    const romanM = lam("romanC", () => ({ map: rep(romanTex(false), 1, 1) })), romanAgedM = lam("romanAged", () => ({ map: rep(romanTex(true), 1, 1) }));
    // the mole: fresh (Roman times) / aged (today)
    add(anc, (bb) => B(bb, romanM, -MOLE_X, -4, QUAY, MOLE_X, MOLE_Y, MOLE_Z1, 5));
    add(isToday, (bb) => {
      B(bb, romanAgedM, -MOLE_X, -4, QUAY, MOLE_X, MOLE_Y - 0.3, MOLE_Z1, 5);
      B(bb, C("#3f5e3c"), -MOLE_X - 0.06, -0.3, QUAY, MOLE_X + 0.06, 0.55, MOLE_Z1 + 0.06);   // algae band
      B(bb, C("#3f5e3c"), -CAIS_R - 0.06, -0.3, CAIS[2] - CAIS_R - 0.06, CAIS_R + 0.06, 0.55, CAIS[2] + CAIS_R + 0.06);
      for (let i = 0; i < 6; i++) B(bb, C("#7a7f88"), -3 + i * 1.2, MOLE_Y - 0.3, 10 + (i % 2) * 3, -2.6 + i * 1.2, MOLE_Y + 0.5, 10.4 + (i % 2) * 3); // bollards
    });
    // white foam where the waves meet the mole
    {
      const foamM = new THREE.MeshBasicMaterial({ color: "#f4fbff", transparent: true, opacity: 0.85, depthWrite: false });
      const g = new THREE.Group();
      for (const [x, z, w, d] of [[MOLE_X + 0.45, (QUAY + MOLE_Z1) / 2, 0.9, MOLE_Z1 - QUAY], [-MOLE_X - 0.45, (QUAY + MOLE_Z1) / 2, 0.9, MOLE_Z1 - QUAY], [CAIS_R + 0.45, CAIS[2], 0.9, 2 * CAIS_R], [-CAIS_R - 0.45, CAIS[2], 0.9, 2 * CAIS_R], [0, CAIS[2] + CAIS_R + 0.45, 2 * CAIS_R + 1.8, 0.9]] as const) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), foamM); m.position.set(x, 0.04, z); m.layers.set(NOINK); g.add(m);
      }
      R.add(g); this.movers.push({ g, on: () => true });
    }
    // the caisson: a wooden box (walls) + its concrete fill; the walls are gone today
    const woodM = lam("planks", () => ({ map: rep(planksHD(), 1, 1) }));
    const caisWalls = add((id) => caisAt(id, 0).open, (bb) => {
      const r = CAIS_R, h = 4.8, w = 0.3;
      B(bb, woodM, -r, 0, -r, r, h, -r + w, 3); B(bb, woodM, -r, 0, r - w, r, h, r, 3);
      B(bb, woodM, -r, 0, -r, -r + w, h, r, 3); B(bb, woodM, r - w, 0, -r, r, h, r, 3);
      for (const s of [-1, 1]) for (const y of [1.2, 3.6]) { B(bb, C("#6e4a2c"), -r - 0.15, y, s * r - 0.15, r + 0.15, y + 0.3, s * r + 0.15); B(bb, C("#6e4a2c"), s * r - 0.15, y, -r - 0.15, s * r + 0.15, y + 0.3, r + 0.15); }
    }, (id, t) => { const c = caisAt(id, t); caisWalls.position.set(CAIS[0], c.y, CAIS[2]); });
    const fillG = add(() => true, (bb) => B(bb, romanM, -CAIS_R + 0.3, 0, -CAIS_R + 0.3, CAIS_R - 0.3, 1, CAIS_R - 0.3, 4), (id, t) => {
      const c = caisAt(id, t); fillG.visible = c.fill > 0.01;
      fillG.position.set(CAIS[0], c.y + 0.05, CAIS[2]); fillG.scale.set(c.open ? 1 : 1.07, Math.max(0.01, 4.6 * c.fill), c.open ? 1 : 1.07);
      fillG.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = isToday(id) ? romanAgedM : romanM; });
    });
    // the crane (shot 4) on the mole end
    add(() => false, (bb) => {
      const m = lam("crane", () => ({ color: "#8a5a34" }));
      for (const s of [-1, 1]) stick(bb, m, V(s * 2.6, MOLE_Y, MOLE_Z1 - 3), V(0, MOLE_Y + 9.5, MOLE_Z1 + 4.5), 0.18);
      stick(bb, m, V(0, MOLE_Y, MOLE_Z1 - 8), V(0, MOLE_Y + 9.5, MOLE_Z1 + 4.5), 0.14);
    });
    // the lighthouse: whole in Roman times, a stump today
    const [lx, ly, lz] = LIGHTHOUSE, lightM = lam("lightStone", () => ({ map: rep(stoneHD("lightHD", ["#e8dcc4", "#dfd1b6", "#eee4cf", "#d6c7aa"], "#a99a7e"), 1, 1) }));
    add(anc, (bb) => {
      B(bb, lightM, lx - 3.2, ly, lz - 3.2, lx + 3.2, ly + 8, lz + 3.2, 4);
      B(bb, C("#d8cdb6"), lx - 3.6, ly + 8, lz - 3.6, lx + 3.6, ly + 8.5, lz + 3.6);
      bb.add(cyl(2.4, 2.6, 6, lx, ly + 8.5, lz, 8), lightM);
      bb.add(cyl(1.6, 1.6, 0.4, lx, ly + 14.5, lz, 8), C("#d8cdb6"));
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; bb.add(cyl(0.18, 0.18, 2.6, lx + Math.cos(a) * 1.3, ly + 14.9, lz + Math.sin(a) * 1.3, 6), C("#d8cdb6")); }
      bb.add(new THREE.ConeGeometry(1.8, 1.4, 8).translate(lx, ly + 18.2, lz), C("#b6553f"));
    });
    {
      const fire = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.4, 0.6) }));
      fire.position.set(lx, ly + 16, lz); fire.layers.set(NOINK); R.add(fire); this.movers.push({ g: fire as unknown as THREE.Group, on: anc });
    }
    add(isToday, (bb) => {
      B(bb, romanAgedM, lx - 3.2, ly - 0.3, lz - 3.2, lx + 3.2, ly + 2.6, lz + 3.2, 4);
      B(bb, romanAgedM, lx - 3.2, ly + 2.6, lz - 3.2, lx - 0.6, ly + 4.1, lz + 3.2, 4);
      for (let i = 0; i < 5; i++) B(bb, romanAgedM, lx + 3.4 + (i % 3) * 0.9, ly - 0.3, lz - 2 + i * 0.9, lx + 4.1 + (i % 3) * 0.9, ly + 0.3, lz - 1.4 + i * 0.9);
    });
    // a Roman merchant ship (Roman shots) and a modern sailboat (today)
    add((id) => [1, 4, 6].includes(id), (bb) => {
      bb.add(hullGeo(15, 4.4, 2.6, 0.8), C("#8a5a34"));
      bb.add(hullGeo(14.4, 3.9, 0.2, -1.6), C("#b8875a"));
      stick(bb, C("#6e4a2c"), V(0, 1.6, 7.2), V(0, 4.6, 9.4), 0.35);
      bb.add(cyl(0.22, 0.18, 12, 0, 1.6, -0.5, 8), C("#6e4a2c"));
      stick(bb, C("#6e4a2c"), V(-4.2, 12.5, -0.3), V(4.2, 12.5, -0.3), 0.14);
      const sail = new THREE.PlaneGeometry(8, 6.5).translate(0, 9.2, -0.2);
      bb.add(sail, lam("sail", () => ({ map: sailTex(), side: THREE.DoubleSide })));
    });
    const ship = this.movers[this.movers.length - 1];
    ship.pose = (id, t) => { const z0 = id === 4 ? -24 : id === 6 ? -48 : -8; ship.g.position.set(26 + (id === 6 ? -6 : 0), 0, z0 + 0.6 * t); ship.g.rotation.set(0.02 * Math.sin(t * 1.3), 0.15, 0.03 * Math.sin(t * 1.7)); };
    const boat = add(isToday, (bb) => {
      bb.add(hullGeo(9, 3.0, 1.6, 0.5), C("#f4f2ec"));
      B(bb, C("#3f6fb5"), -1.0, 1.1, -1.5, 1.0, 1.9, 1.5);
      bb.add(cyl(0.1, 0.1, 12, 0, 1.1, 0.5, 6), C("#d9dde0"));
      const tri = new THREE.BufferGeometry().setFromPoints([V(0, 2.2, 0.6), V(0, 12.6, 0.6), V(0, 2.2, 4.4)]); tri.computeVertexNormals();
      bb.add(tri, lam("jib", () => ({ color: "#ffffff", side: THREE.DoubleSide })));
      const tri2 = new THREE.BufferGeometry().setFromPoints([V(0, 2.2, 0.3), V(0, 2.2, -3.8), V(0, 11.8, 0.3)]); tri2.computeVertexNormals();
      bb.add(tri2, lam("jib", () => ({ color: "#ffffff", side: THREE.DoubleSide })));
    }, (id, t) => { boat.position.set(id === 8 ? 26 : 22, 0, id === 19 ? 40 : 6); boat.rotation.set(0.02 * Math.sin(t * 1.4), id === 19 ? 0.5 : 0.25, 0.03 * Math.sin(t * 1.9)); });
    // the temple (falls in shot 6)
    const [tx, ty, tz] = TEMPLE, marble = lam("templeMarble", () => ({ color: "#ece4d4" }));
    add(() => true, (bb) => { for (let i = 0; i < 3; i++) B(bb, marble, tx - 12 + i * 0.8, ty + i * 0.5, tz - 9 + i * 0.8, tx + 12 - i * 0.8, ty + (i + 1) * 0.5, tz + 9 - i * 0.8); });
    const cols: THREE.Group[] = [];
    for (let i = 0; i < 6; i++) for (const row of [0, 1]) {
      const g = new THREE.Group(), bb = new Batch();
      bb.add(cyl(0.75, 0.85, 8, 0, 0, 0, 14), marble); bb.add(new THREE.BoxGeometry(2, 0.4, 2).translate(0, 8.2, 0), marble);
      bb.build(g); g.position.set(tx - 8.5 + i * 3.4, ty + 1.5, tz + 5.5 - row * 6); R.add(g);
      g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      cols.push(g);
    }
    const roof = add(() => true, (bb) => {
      B(bb, marble, -11, 0, -4.5, 11, 1.6, 4.5);
      const s = new THREE.Shape(); s.moveTo(-11.4, 0); s.lineTo(11.4, 0); s.lineTo(0, 4.2); s.closePath();
      bb.add(new THREE.ExtrudeGeometry(s, { depth: 10, bevelEnabled: false }).translate(0, 1.6, -5), C("#b6553f"));
    }, (id, t) => {
      const k = id === 6 ? templeAt(t) : 0;
      roof.position.set(tx, ty + 1.5 + 8.4 - 8.2 * k * k, tz + 2.5 + 1.5 * k); roof.rotation.set(0.5 * k, 0, -0.25 * k);
      cols.forEach((g, i) => { const kk = k * (0.7 + 0.3 * ((i * 7) % 5) / 4); g.rotation.set(kk * 1.4 * (i % 2 ? 1 : 0.8), 0, kk * (i % 3 - 1) * 0.6); });
    });
    // the modern pier (fresh in shot 16, old and breaking in shot 3), chunks at its end corner
    const modOld = lam("modOld", () => ({ map: rep(modernTex(true), 1, 1) })), modNew = lam("modNew", () => ({ map: rep(modernTex(false), 1, 1) }));
    add((id) => id === 3, (bb) => { B(bb, modOld, MX - 5, -4, QUAY, MX + 5, MOLE_Y, 14, 5); B(bb, modOld, MX - 5, -4, 14, MX + 1.6, MOLE_Y, 20, 5); B(bb, C("#3f5e3c"), MX - 5.05, -0.3, QUAY, MX + 5.05, 0.4, 14.05); for (let i = 0; i < 4; i++) bb.add(cyl(0.06, 0.06, 1.6, MX + 1.8 + i * 0.4, 0.2 + (i % 2) * 1.2, 15 + i * 1.2, 6).rotateZ(0), C("#a5532a")); });
    add((id) => id === 16, (bb) => { B(bb, modNew, MX - 5, -4, QUAY, MX + 5, MOLE_Y, 20, 5); for (let i = 0; i < 5; i++) bb.add(cyl(0.25, 0.3, 0.7, MX - 4, MOLE_Y, -10 + i * 7, 10), C("#3a3d47")); });
    const chunks: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 3.0), modOld);
      m.castShadow = true; m.receiveShadow = true; R.add(m); chunks.push(m);
    }
    this.movers.push({ g: new THREE.Group(), on: (id) => id === 3, pose: (id, t) => {
      const k = crumbleAt(id, t);
      chunks.forEach((m, i) => {
        m.visible = id === 3;
        const kk = Math.max(0, Math.min(1, (k - i * 0.12) / 0.6)), x0 = MX + 2.45 + (i % 2) * 1.7, y0 = 0.75 + Math.floor(i / 2) * 1.5;
        m.position.set(x0 + 1.2 * kk, y0 - 3.8 * kk * kk, 17 + 1.0 * kk); m.rotation.set(0.6 * kk, 0.2 * i, -1.1 * kk * (i % 2 ? 1 : -0.6));
      });
    } });
    // ---- the studio: the two cut-away blocks on plinths ----
    const [dx, dy, dz] = DIO;
    const stoneP = lam("plinth", () => ({ color: "#a89f92" }));
    add((id) => [12, 14, 18, 17].includes(id), (bb) => {
      for (const [x, m] of [[dx, romanM], [DIO2[0], modNew]] as const) {
        B(bb, stoneP, x - BLK_W / 2 - 0.2, dy, dz - 2.2, x + BLK_W / 2 + 0.2, dy + PLINTH, dz + 0.2);
        B(bb, m, x - BLK_W / 2, dy + PLINTH, dz - 2, x + BLK_W / 2, dy + PLINTH + BLK_H, dz, 4);
      }
    });
    // ---- the lab bench (core sample; the two test blocks, the drip pipes and trays) ----
    const [bx, by, bz] = LAB, BT = by + BENCH_H;
    add((id) => [9, 10, 15].includes(id), (bb) => {
      const top = C("#3d4452"), leg = C("#9aa3ad");
      B(bb, top, bx - 7.5, BT - 0.08, bz - 0.7, bx + 1.6, BT, bz + 0.7);
      for (const x of [bx - 7.3, bx - 3, bx + 1.4]) for (const z of [-0.55, 0.55]) B(bb, leg, x - 0.05, by, bz + z - 0.05, x + 0.05, BT - 0.08, bz + z + 0.05);
      B(bb, romanM, bx - 0.5, BT, bz - 0.5, bx + 0.5, BT + 0.667, bz, 1);          // core chunk (face at z bz)
      B(bb, C("#e9eef2"), bx + 0.8, BT, bz - 0.4, bx + 1.3, BT + 0.35, bz);         // a sample box
      const tx2 = bx - 5;
      for (const s of [-1, 1]) {
        B(bb, C("#5fa8d8"), tx2 + s * 0.45 - 0.38, BT, bz - 0.35, tx2 + s * 0.45 + 0.38, BT + 0.06, bz + 0.25); // tray
        for (const z of [-0.3, 0.2]) B(bb, C("#9aa3ad"), tx2 + s * 0.45 - 0.36, BT + 0.06, bz + z - 0.02, tx2 + s * 0.45 + 0.36, BT + 0.24, bz + z + 0.02);
        B(bb, s < 0 ? romanM : modNew, tx2 + s * 0.45 - 0.3, BT + 0.24, bz - 0.4, tx2 + s * 0.45 + 0.3, BT + 0.64, bz, 1);
        bb.add(cyl(0.035, 0.035, 0.5, tx2 + s * 0.45, BT + 1.0, bz - 0.2, 8), C("#9aa3ad"));
      }
      stick(bb, C("#9aa3ad"), V(tx2 - 0.8, BT + 1.5, bz - 0.2), V(tx2 + 0.8, BT + 1.5, bz - 0.2), 0.04);
      for (const s of [-1, 1]) stick(bb, C("#9aa3ad"), V(tx2 + s * 0.8, BT, bz - 0.2), V(tx2 + s * 0.8, BT + 1.5, bz - 0.2), 0.04);
      B(bb, C("#e9eef2"), bx - 7.5, by, bz - 3.2, bx + 1.6, by + 3.6, bz - 3.0); // lab wall panel
      B(bb, lam("labWin", () => ({ color: "#9cc6e6" })), bx - 3.2, by + 1.5, bz - 3.0, bx - 0.4, by + 3.0, bz - 2.96);
    });
    const puddle = add((id) => id === 15, (bb) => bb.add(new THREE.BoxGeometry(0.7, 0.02, 0.5), C("#3f8fcf")), (_id, t) => {
      const k = smooth((t - 49.6) / 3.4); puddle.position.set(bx - 5 + 0.45, BT + 0.065, bz - 0.05); puddle.scale.set(0.3 + 0.7 * k, 1, 0.3 + 0.7 * k);
    });
    void testAt;
    // ---- the kitchen counter ----
    const [kx, ky, kz] = KITCH;
    add((id) => id === 13, (bb) => {
      B(bb, C("#7a5a3c"), kx - 2, ky, kz - 0.7, kx + 2, ky + BENCH_H - 0.06, kz + 0.6);
      B(bb, C("#e8e1d2"), kx - 2.05, ky + BENCH_H - 0.06, kz - 0.75, kx + 2.05, ky + BENCH_H, kz + 0.65);
      B(bb, lam("tiles", () => ({ map: rep(tileTex(), 1, 1) })), kx - 2.05, ky + BENCH_H, kz - 0.8, kx + 2.05, ky + BENCH_H + 1.6, kz - 0.75, 0.4);
      bb.add(cyl(0.09, 0.08, 0.2, kx + 0.7, ky + BENCH_H, kz - 0.1, 14), C("#e2453c"));
    });
    // ---- the mixing trough ----
    const [mx, my, mz] = MIX;
    add((id) => id === 11, (bb) => {
      const r = 1.6, d = 1.0, h = 0.8, w = 0.12;
      B(bb, woodM, mx - r, my, mz - d, mx + r, my + 0.12, mz + d, 2);
      B(bb, woodM, mx - r, my, mz - d, mx + r, my + h, mz - d + w, 2); B(bb, woodM, mx - r, my, mz + d - w, mx + r, my + h, mz + d, 2);
      B(bb, woodM, mx - r, my, mz - d, mx - r + w, my + h, mz + d, 2); B(bb, woodM, mx + r - w, my, mz - d, mx + r, my + h, mz + d, 2);
      B(bb, C("#9c9488"), mx - r + w, my, mz - d + w, mx + r - w, my + h * 0.7, mz + d - w);
    });
    const clasts: THREE.Mesh[] = [];
    { const rr = rng(7), m = lam("lime", () => ({ color: "#f7f3e8" }));
      for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.07 + rr() * 0.06, 10, 8), m); s.position.set(mx - 1.2 + rr() * 2.4, my + 0.56, mz - 0.7 + rr() * 1.4); s.scale.y = 0.6; R.add(s); clasts.push(s); } }
    this.movers.push({ g: new THREE.Group(), on: (id) => id === 11, pose: (id, t) => clasts.forEach((s, i) => { s.visible = id === 11 && t >= LEAVES - 0.4 + i * 0.05; }) });
    for (const m of this.movers) m.g.visible = false;
    clasts.forEach((s) => { s.visible = false; });
    chunks.forEach((s) => { s.visible = false; });
  }

  // ---- ropes (pooled meshes posed per frame) ----
  private ropeGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
  private ropeMat = lam("ropeMat", () => ({ color: "#b99a6a" }));
  rope(a: THREE.Vector3, b2: THREE.Vector3, r = 0.03) {
    let m = this.ropes[this.ropeN];
    if (!m) { m = new THREE.Mesh(this.ropeGeo, this.ropeMat); m.castShadow = true; this.root.add(m); this.ropes.push(m); }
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
    cam.fov = c.fov; cam.near = [9, 10, 13, 15].includes(id) ? 0.05 : 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    const storm = id === 5;
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI * (storm ? 0.55 : 1);
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 8, 120);
    if (s.light === "golden") Rr = Math.max(Rr, 40);
    this.sun.position.copy(focus).addScaledVector(sunDir, 400); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 900; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    if (storm) TONE.uLitCol.value.multiplyScalar(0.72);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat * (storm ? 0.7 : 1);
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => { untone(h, su["c" + i].value); if (storm) su["c" + i].value.lerp(this.grey, 0.7).multiplyScalar(0.75); });
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); if (storm) this.fog.color.lerp(this.grey, 0.7).multiplyScalar(0.75);
    this.fog.near = storm ? 15 : L.fogNear; this.fog.far = storm ? 260 : L.fogFar;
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
      mat.color.setScalar(storm ? 0.55 : 1.1);
    }
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    if (storm) for (const k of ["wNearC", "wMidC", "wFarC"]) (W[k].value as THREE.Color).lerp(this.grey, 0.45).multiplyScalar(0.7);
    W.wShade.value.set(...wc.shade); W.wTime.value = t * (storm ? 3 : 1);
    // ---- movers, ropes ----
    this.ropeN = 0;
    for (const m of this.movers) {
      m.g.visible = m.on(id);
      if (m.pose && (m.g.visible || m.g.children.length === 0)) m.pose(id, t, f);
    }
    if (id < 0) { const cy = caisAt(id, t).y; for (const sx of [-1.5, 1.5]) this.rope(V(0, MOLE_Y + 9.4, MOLE_Z1 + 4.5), V(sx, cy + 4.8, CAIS[2] - 1.0), 0.045); }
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
/** per-shot sun overrides (camera-relative degrees) */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 19: { az: -20, el: 8 } };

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
