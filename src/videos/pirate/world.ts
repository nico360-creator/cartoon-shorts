// The whole place as one three.js scene: our pirate ship and a merchant ship on the Caribbean sea, an island with
// palms, a beach with a cinema building, closed rooms far east (the dark hold, the cinema hall, the TV maze, the
// submarine), the studio wall far west for the eye cards, and an Arab dhow far south.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { ctex, rep, cloudHD, rng, planksHD, waterNear, waterFar } from "./paint";
import { LIGHTS, LOOK, LightPreset, LightName } from "./lights";
import { TONE, CHAR, LFB, untone } from "./shade";
import { NOINK } from "./ink";
import { CARD_K } from "./cardshade";
import { Pool, Actor, Fx, stage } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, DECK, ENEMY_X, ENEMY_Z, HOLD, HOLD_H, CIN, MAZE, SUB, STU, BEACH, ISLAND, DHOW, DHOW_DECK, dimAt, tintAt,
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
const sailTex = (kind: "pirate" | "merchant" | "dhow") => ctex("sail" + kind, 256, 256, (g, r) => {
  g.fillStyle = kind === "pirate" ? "#e2d6b8" : kind === "dhow" ? "#efe2c2" : "#f6f2e6"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(90,70,50,0.22)"; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 3, 256);
  if (kind === "merchant") { g.fillStyle = "#3f6fb5"; g.fillRect(0, 110, 256, 36); }
  if (kind === "pirate") for (let i = 0; i < 3; i++) { g.fillStyle = "#c9b78f"; const x = 30 + r() * 180, y = 30 + r() * 180; g.fillRect(x, y, 34, 28); g.strokeStyle = "rgba(60,40,30,0.6)"; g.lineWidth = 2; g.strokeRect(x, y, 34, 28); }
});
const roger = () => ctex("roger", 256, 170, (g) => {
  g.fillStyle = "#16121a"; g.fillRect(0, 0, 256, 170);
  g.fillStyle = "#f4f1ea"; g.strokeStyle = "#f4f1ea"; g.lineWidth = 16; g.lineCap = "round";
  g.beginPath(); g.moveTo(80, 100); g.lineTo(176, 150); g.moveTo(176, 100); g.lineTo(80, 150); g.stroke();
  g.beginPath(); g.ellipse(128, 70, 40, 36, 0, 0, 7); g.fill(); g.fillRect(108, 90, 40, 24);
  g.fillStyle = "#16121a"; g.beginPath(); g.ellipse(113, 68, 11, 12, 0, 0, 7); g.ellipse(143, 68, 11, 12, 0, 0, 7); g.fill();
});
const screenTex = () => ctex("cinemaScreen", 512, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#7fc4ff"); gr.addColorStop(1, "#d8f0ff"); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#ffd23e"; g.beginPath(); g.arc(400, 70, 36, 0, 7); g.fill();
  g.fillStyle = "#4f9a4a"; g.beginPath(); g.ellipse(160, 270, 260, 90, 0, 0, 7); g.fill();
  g.fillStyle = "#2a2230"; g.beginPath(); g.ellipse(200, 150, 26, 30, 0, 0, 7); g.fill(); g.fillRect(186, 170, 28, 40);
});
const metalTex = () => ctex("subMetal", 256, 256, (g) => {
  g.fillStyle = "#9aa39c"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(40,40,48,0.5)"; for (const v of [0, 128]) { g.fillRect(0, v, 256, 3); g.fillRect(v, 0, 3, 256); }
  g.fillStyle = "#5a605c"; for (const x of [12, 116, 140, 244]) for (const y of [12, 116, 140, 244]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
});
const sandTex = () => ctex("sand", 256, 256, (g, r) => {
  g.fillStyle = "#ecd39a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? "rgba(180,140,80,0.25)" : "rgba(255,248,220,0.35)"; g.fillRect(r() * 256, r() * 256, 2, 2); }
});

const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 10) => new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y + h / 2, z);
const B = (b: Batch, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile = 0, bottom = false) => b.add(boxGeo(V(x0, y0, z0), V(x1, y1, z1), tile, bottom), m);
const C = (col: string) => lam("c" + col, () => ({ color: col }));
const stick = (bb: Batch, m: THREE.Material, a: THREE.Vector3, c: THREE.Vector3, r: number) => {
  const d = c.clone().sub(a);
  bb.add(new THREE.CylinderGeometry(r, r, d.length(), 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2), m);
};
/** hull outline in the shape plane (x across, y along the ship; bow at y = -L when flip = false), stern blunt */
const hullShape = (len: number, beam: number, k = 1, flip = false) => {
  const s = new THREE.Shape(), L = (len / 2) * k, Bm = (beam / 2) * k, f = flip ? -1 : 1;
  s.moveTo(0, -L * f); s.quadraticCurveTo(Bm * 1.05, -L * 0.55 * f, Bm, 0); s.quadraticCurveTo(Bm * 1.02, L * 0.7 * f, Bm * 0.72, L * f);
  s.lineTo(-Bm * 0.72, L * f); s.quadraticCurveTo(-Bm * 1.02, L * 0.7 * f, -Bm, 0); s.quadraticCurveTo(-Bm * 1.05, -L * 0.55 * f, 0, -L * f);
  return s;
};
/** solid hull from y = top - h to top, bow toward -z */
const hullGeo = (len: number, beam: number, h: number, top: number) =>
  new THREE.ExtrudeGeometry(hullShape(len, beam), { depth: h, bevelEnabled: false, curveSegments: 12 }).rotateX(Math.PI / 2).translate(0, top, 0);
/** bulwark ring above the deck */
const bulwarkGeo = (len: number, beam: number, h: number, top: number) => {
  const s = hullShape(len, beam), hole = hullShape(len, beam, 0.93);
  s.holes.push(new THREE.Path(hole.getPoints(24).reverse()));
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 12 }).rotateX(Math.PI / 2).translate(0, top + h, 0);
};
const deckGeo = (len: number, beam: number, y: number) => new THREE.ShapeGeometry(hullShape(len, beam, 0.96, true), 12).rotateX(-Math.PI / 2).translate(0, y, 0);
/** a palm tree: curved trunk + drooping leaves */
const palm = (bb: Batch, x: number, y: number, z: number, h: number, lean: number) => {
  const trunk = C("#9a7048"), leaf = C("#4f9a3e");
  let p = V(x, y, z);
  for (let i = 0; i < 5; i++) { const q = V(x + lean * ((i + 1) / 5) ** 2, y + (h * (i + 1)) / 5, z); stick(bb, trunk, p, q, 0.22 - i * 0.02); p = q; }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, d = V(Math.cos(a), 0, Math.sin(a));
    const mid = p.clone().addScaledVector(d, 1.4).add(V(0, 0.5, 0)), end = p.clone().addScaledVector(d, 2.8).add(V(0, -0.6, 0));
    stick(bb, leaf, p, mid, 0.16); stick(bb, leaf, mid, end, 0.12);
  }
  for (let i = 0; i < 3; i++) bb.add(new THREE.SphereGeometry(0.22, 8, 6).translate(p.x + (i - 1) * 0.25, p.y - 0.3, p.z + (i % 2) * 0.2), C("#6b4a2a"));
};
/** a closed room (slab walls, floor, ceiling) seen from inside */
const room = (bb: Batch, wall: THREE.Material, floor: THREE.Material, ceil: THREE.Material, x0: number, x1: number, z0: number, z1: number, y0: number, h: number) => {
  const t = 0.3;
  B(bb, floor, x0 - t, y0 - t, z0 - t, x1 + t, y0, z1 + t, 2);
  B(bb, ceil, x0 - t, y0 + h, z0 - t, x1 + t, y0 + h + t, z1 + t, 2, true);
  B(bb, wall, x0 - t, y0, z0 - t, x0, y0 + h, z1 + t, 2); B(bb, wall, x1, y0, z0 - t, x1 + t, y0 + h, z1 + t, 2);
  B(bb, wall, x0, y0, z0 - t, x1, y0 + h, z0, 2); B(bb, wall, x0, y0, z1, x1, y0 + h, z1 + t, 2);
};
const glow = (col: [number, number, number]) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...col) });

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
  private tv = new THREE.Vector3();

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
    waterM.customProgramCacheKey = () => "pirateSea";
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2200).rotateX(-Math.PI / 2), waterM);
    sea.receiveShadow = true; R.add(sea);

    // ---------------- movers (built once, shown per shot) ----------------
    const add = (on: (id: number) => boolean, build: (bb: Batch) => void, pose?: Mover["pose"], cast = true) => {
      const g = new THREE.Group(), bb = new Batch(); build(bb); bb.build(g, cast); R.add(g);
      g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = cast; o.receiveShadow = true; } });
      this.movers.push({ g, on, pose });
      return g;
    };
    const glowM = (on: (id: number) => boolean, geo: THREE.BufferGeometry, col: [number, number, number]) => {
      const m = new THREE.Mesh(geo, glow(col)); m.layers.set(NOINK); R.add(m);
      this.movers.push({ g: m as unknown as THREE.Group, on });
      return m;
    };
    const SEA = (id: number) => [1, 2, 3, 5, 6, 13, 16, 20].includes(id);
    const planks = lam("deckPlanks", () => ({ map: rep(planksHD(), 0.3, 0.3) }));
    const wood = lam("darkWood", () => ({ map: rep(planksHD(), 0.5, 0.5), color: "#8a6a58" }));
    // ---- a ship (local origin = mid-ship at sea level, bow toward -z) ----
    const ship = (bb: Batch, kind: "pirate" | "merchant") => {
      const pir = kind === "pirate", hullC = pir ? "#4a3326" : "#8a5a34", stripe = pir ? "#c8323a" : "#e8c45a";
      bb.add(hullGeo(26, 8, 5.2, DECK), C(hullC));
      bb.add(bulwarkGeo(26, 8, 0.8, DECK), C(pir ? "#5a3e2c" : "#a8724a"));
      bb.add(deckGeo(26, 8, DECK + 0.01), planks);
      for (const s of [-1, 1]) { // stripe + gun ports + cannons
        B(bb, C(stripe), s * 4.02 - 0.03, DECK - 0.55, -6.5, s * 4.02 + 0.03, DECK - 0.35, 6.5);
        for (const z of [-6, -2, 2, 6]) {
          B(bb, C("#1a1214"), s * 4.03 - 0.03, DECK - 1.35, z - 0.35, s * 4.03 + 0.03, DECK - 0.75, z + 0.35);
          if (pir) bb.add(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 10).rotateZ(Math.PI / 2).translate(s * 4.35, DECK - 1.05, z), C("#2a2a30"));
        }
      }
      // stern castle
      B(bb, C(pir ? "#5a3e2c" : "#a8724a"), -2.5, DECK, 8.0, 2.5, DECK + 2.0, 11.6);
      B(bb, C(stripe), -2.55, DECK + 1.75, 7.95, 2.55, DECK + 2.0, 11.65);
      B(bb, planks, -2.45, DECK + 2.0, 8.05, 2.45, DECK + 2.03, 11.55);
      for (const x of [-1.6, 0, 1.6]) B(bb, glow([1.2, 0.9, 0.5]) as unknown as THREE.Material, x - 0.35, DECK + 0.7, 7.97, x + 0.35, DECK + 1.4, 8.0);
      // masts, yards, sails
      const mastM = C("#6e4a2c"), sail = lam("sailM" + kind, () => ({ map: sailTex(pir ? "pirate" : "merchant"), side: THREE.DoubleSide }));
      for (const [z, h] of [[-5, 15], [3.5, 13]] as const) {
        bb.add(cyl(0.28, 0.2, h, 0, DECK, z, 10), mastM);
        for (const [y, w, sh] of [[DECK + h * 0.42, 9, h * 0.32], [DECK + h * 0.82, 6.5, h * 0.22]] as const) {
          stick(bb, mastM, V(-w / 2 - 0.3, y + sh / 2 + 0.2, z), V(w / 2 + 0.3, y + sh / 2 + 0.2, z), 0.12);
          const g = new THREE.PlaneGeometry(w, sh, 6, 2), pos = g.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), yy = pos.getY(i); pos.setZ(i, -0.6 * (1 - (x / (w / 2)) ** 2) * (0.6 + 0.4 * (0.5 - yy / sh))); }
          g.computeVertexNormals();
          bb.add(g.translate(0, y, z - 0.25), sail);
        }
        bb.add(new THREE.SphereGeometry(0.35, 10, 8).translate(0, DECK + h + 0.3, z), mastM);
      }
      // bowsprit
      stick(bb, mastM, V(0, DECK + 0.6, -12), V(0, DECK + 3.0, -17.5), 0.16);
      if (!pir) { // the hatch on the merchant deck (dark hole + coaming)
        const hz = ENEMY_Z * 0 + 1.5;
        B(bb, C("#0d0a0c"), -0.75, DECK + 0.02, hz - 0.75, 0.75, DECK + 0.03, hz + 0.75);
        for (const [x0, z0, x1, z1] of [[-0.95, -0.95, 0.95, -0.75], [-0.95, 0.75, 0.95, 0.95], [-0.95, -0.75, -0.75, 0.75], [0.75, -0.75, 0.95, 0.75]])
          B(bb, C("#5e3b22"), x0, DECK, hz + z0, x1, DECK + 0.28, hz + z1);
        for (let i = 0; i < 3; i++) B(bb, C("#8a5a34"), -2.6 + i * 0.7, DECK, -2.6, -2.0 + i * 0.7, DECK + 0.6, -2.0); // crates
      } else { // barrels and a coil of rope on our deck
        for (const [x, z] of [[-2.6, -7.5], [-2.0, -8.3], [2.7, 5.6]]) bb.add(cyl(0.38, 0.38, 0.95, x, DECK, z, 12), C("#9a6236"));
        bb.add(new THREE.TorusGeometry(0.45, 0.12, 6, 16).rotateX(Math.PI / 2).translate(2.3, DECK + 0.12, -6.5), C("#b99a6a"));
      }
    };
    const ourShip = add((id) => SEA(id), (bb) => ship(bb, "pirate"));
    void ourShip;
    const merch = add((id) => [2, 5, 6].includes(id), (bb) => ship(bb, "merchant"));
    merch.position.set(ENEMY_X, 0, ENEMY_Z);
    // flags (unlit-ish cloth planes, double sided)
    {
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7).translate(1.3, 0, 0), lam("roger", () => ({ map: roger(), side: THREE.DoubleSide })));
      fl.position.set(0, DECK + 15 + 0.2 - 1.0, -5); fl.rotation.y = 0.5; fl.castShadow = true; R.add(fl);
      this.movers.push({ g: fl as unknown as THREE.Group, on: SEA, pose: (_id, t) => { fl.rotation.y = 0.5 + 0.12 * Math.sin(t * 3.1); } });
      const pen = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([V(0, 0.6, 0), V(0, -0.6, 0), V(3.0, 0, 0)]), lam("pennant", () => ({ color: "#3f6fb5", side: THREE.DoubleSide })));
      pen.geometry.computeVertexNormals();
      pen.position.set(ENEMY_X, DECK + 15 - 0.4, ENEMY_Z - 5); pen.rotation.y = 0.4; R.add(pen);
      this.movers.push({ g: pen as unknown as THREE.Group, on: (id) => [2, 5, 6].includes(id) });
    }
    // ---- the island with palms (north-west) ----
    add((id) => [2, 3, 5, 13, 16, 20].includes(id), (bb) => {
      const [ix, , iz] = ISLAND;
      bb.add(cyl(30, 34, 1.2, ix, -0.4, iz, 40), lam("sandM", () => ({ map: rep(sandTex(), 8, 8) })));
      bb.add(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(22, 9, 18).translate(ix - 3, 0.6, iz - 4), C("#4f9a3e"));
      bb.add(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(10, 16, 9).translate(ix - 8, 0.6, iz - 8), C("#5aa648"));
      const hr = rng(5);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, d = 24 + hr() * 3; palm(bb, ix + Math.cos(a) * d, 0.7, iz + Math.sin(a) * d, 7 + hr() * 3, 1.5 + hr()); }
    });
    // ---- the hold (dark, below deck) ----
    const [hx, hy, hz] = HOLD, top = hy + HOLD_H;
    const HOLDS = (id: number) => [4, 7, 8, 12, 14].includes(id);
    add(HOLDS, (bb) => {
      room(bb, wood, planks, wood, hx - 4, hx + 4, hz - 6, hz + 6, hy, HOLD_H);
      for (let i = 0; i < 8; i++) B(bb, C("#4a3326"), hx - 4, top - 0.3, hz - 5.5 + i * 1.6, hx + 4, top, hz - 5.2 + i * 1.6); // beams
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) B(bb, C("#4a3326"), hx + s * 4 - 0.15, hy, hz - 5 + i * 2.5, hx + s * 4 + 0.15, top, hz - 4.7 + i * 2.5); // ribs
      // ladder up to the hatch
      const lx = hx - 2.6;
      for (const s of [-1, 1]) stick(bb, C("#8a5a34"), V(lx + s * 0.35, hy, hz + 1.9), V(lx + s * 0.35, top, hz + 0.8), 0.05);
      for (let i = 1; i < 8; i++) { const k = i / 8; stick(bb, C("#8a5a34"), V(lx - 0.35, hy + k * HOLD_H, hz + 1.9 - 1.1 * k), V(lx + 0.35, hy + k * HOLD_H, hz + 1.9 - 1.1 * k), 0.04); }
      // barrels (gunpowder) and crates
      for (const [x, z, r] of [[hx + 1.3, hz - 2.6, 0.45], [hx + 2.2, hz - 2.0, 0.45], [hx + 1.0, hz - 3.5, 0.45], [hx + 1.95, hz - 3.4, 0.45]]) {
        bb.add(cyl(r, r, 1.1, x, hy, z, 14), C("#9a6236"));
        for (const y of [0.18, 0.9]) bb.add(cyl(r + 0.02, r + 0.02, 0.08, x, hy + y, z, 14), C("#4a4f5a"));
      }
      for (const [x, z] of [[hx - 3.0, hz - 4.6], [hx - 2.0, hz - 4.8], [hx + 3.2, hz + 1.5]]) B(bb, C("#8a5a34"), x - 0.45, hy, z - 0.45, x + 0.45, hy + 0.9, z + 0.45);
      // the gold chest
      B(bb, C("#7a4a2a"), hx - 2.3, hy, hz - 2.6, hx - 1.1, hy + 0.6, hz - 1.9);
      B(bb, C("#c9a44a"), hx - 2.32, hy + 0.5, hz - 2.62, hx - 1.08, hy + 0.58, hz - 1.88);
      bb.add(new THREE.SphereGeometry(0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 0.6).translate(hx - 1.7, hy + 0.58, hz - 2.25), lam("goldM", () => ({ color: "#f2c53a" })));
    }, undefined, false);
    glowM((id) => [7, 8, 12, 14].includes(id), new THREE.PlaneGeometry(1.2, 1.1).rotateX(Math.PI / 2).translate(hx - 2.6, top - 0.02, hz + 0.7), [3.2, 2.9, 2.2]); // the open hatch above
    const lamp = glowM((id) => [7, 14].includes(id), new THREE.SphereGeometry(0.12, 10, 8).translate(hx - 3.2, hy + 2.3, hz - 1.0), [4, 2.4, 0.8]);
    void lamp;
    // ---- the cinema hall ----
    const [nx, ny, nz] = CIN;
    add((id) => id === 10, (bb) => {
      room(bb, C("#4a2a3a"), C("#3a2a30"), C("#2a1e26"), nx - 6, nx + 6, nz - 8, nz + 6, ny, 5);
      for (const z of [1, 3]) for (let i = 0; i < 10; i++) {
        const x = nx - 3.4 + i * 0.75;
        B(bb, C("#b8323a"), x - 0.32, ny, z - 0.25, x + 0.32, ny + 0.45, z + 0.25);
        B(bb, C("#a02a32"), x - 0.32, ny, z + 0.25, x + 0.32, ny + 1.0, z + 0.38);
      }
      B(bb, C("#1a1214"), nx - 4.4, ny + 1.3, nz - 7.98, nx + 4.4, ny + 4.9, nz - 7.9); // screen frame
    }, undefined, false);
    {
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4).translate(nx, ny + 3.1, nz - 7.88), new THREE.MeshBasicMaterial({ map: screenTex(), color: new THREE.Color(1.6, 1.6, 1.6) }));
      scr.layers.set(NOINK); R.add(scr); this.movers.push({ g: scr as unknown as THREE.Group, on: (id) => id === 10 });
    }
    // ---- the beach and the cinema building ----
    const [bx, by, bz] = BEACH;
    add((id) => id === 9, (bb) => {
      B(bb, lam("sandM", () => ({ map: rep(sandTex(), 8, 8) })), bx - 30, -1, bz - 14, bx + 30, by, bz + 20, 4);
      B(bb, C("#e9d9b8"), bx - 7, by, bz - 12, bx + 7, by + 6.5, bz - 0.5);          // the building
      B(bb, C("#c8323a"), bx - 7.2, by + 6.5, bz - 12.2, bx + 7.2, by + 7.0, bz - 0.3); // roof trim
      B(bb, C("#120c10"), bx - 1.2, by, bz - 0.5, bx + 1.2, by + 2.8, bz - 0.46);       // the dark door
      B(bb, C("#7a4a2a"), bx - 1.35, by + 2.8, bz - 0.5, bx + 1.35, by + 3.0, bz - 0.4);
      for (const s of [-1, 1]) B(bb, C("#3f6fb5"), bx + s * 3.6 - 0.8, by + 0.9, bz - 0.5, bx + s * 3.6 + 0.8, by + 3.1, bz - 0.44); // posters
      stick(bb, C("#f4f1ea"), V(bx - 4.6, by, bz + 5), V(bx - 4.6, by + 2.6, bz + 5), 0.05);   // umbrella
      bb.add(new THREE.ConeGeometry(1.6, 0.7, 12).translate(bx - 4.6, by + 2.75, bz + 5), C("#e2453c"));
      B(bb, C("#3fb5a0"), bx - 4.4, by, bz + 5.4, bx - 3.4, by + 0.03, bz + 7.2);                // towel
      palm(bb, bx - 9, by, bz + 2, 7, 1.5); palm(bb, bx + 9, by, bz - 2, 8, -1.8);
    });
    // ---- the studio wall (eye cards) ----
    const [ux, uy, uz] = STU;
    add((id) => id === 11 || id === 15, (bb) => {
      B(bb, C("#2a3e6e"), ux - 12, uy - 1, uz - 2.3, ux + 12, uy + 12, uz - 2);
      B(bb, C("#d8c8a8"), ux - 12, uy - 1, uz - 2, ux + 12, uy, uz + 12);
    });
    // ---- the TV maze (dark studio) ----
    const [mx, my, mz] = MAZE;
    add((id) => id === 17, (bb) => {
      room(bb, C("#2a2a36"), C("#6a6a7a"), C("#1a1a22"), mx - 10, mx + 10, mz - 10, mz + 12, my, 16);
      const W: [number, number, number, number][] = [[-5, -6, 5, -6], [-5, -6, -5, 4], [5, -6, 5, 4], [-5, 4, -1, 4], [1, 4, 5, 4], [-1, -2, -1, 4], [1, -4, 1, 4],
        [-3, -4, 1, -4], [-3, -2, -1, -2], [-5, 1, -3, 1], [3, -2, 3, 2], [3, -4, 5, -4]];
      for (const [x0, z0, x1, z1] of W) B(bb, C("#b4a6d4"), mx + Math.min(x0, x1) - 0.12, my, mz + Math.min(z0, z1) - 0.12, mx + Math.max(x0, x1) + 0.12, my + 1.0, mz + Math.max(z0, z1) + 0.12);
      // the TV camera on a tripod by the entrance
      for (const a of [0, 2.1, 4.2]) stick(bb, C("#3a3d47"), V(mx + 2.6 + 0.6 * Math.cos(a), my, mz + 6.0 + 0.6 * Math.sin(a)), V(mx + 2.6, my + 1.5, mz + 6.0), 0.04);
      B(bb, C("#2a2a30"), mx + 2.2, my + 1.5, mz + 5.6, mx + 3.0, my + 2.1, mz + 6.6);
      bb.add(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 12).rotateX(Math.PI / 2).translate(mx + 2.6, my + 1.8, mz + 5.4), C("#1a1a1e"));
    }, undefined, false);
    glowM((id) => id === 17, new THREE.SphereGeometry(0.07, 8, 6).translate(mx + 2.9, my + 2.18, mz + 5.7), [5, 0.4, 0.3]);
    // ---- the submarine control room ----
    const [sx, sy, sz] = SUB;
    add((id) => id === 18, (bb) => {
      const mt = lam("subMetal", () => ({ map: rep(metalTex(), 1, 1) }));
      room(bb, mt, C("#5a605c"), mt, sx - 4, sx + 4, sz - 6, sz + 6, sy, 2.9);
      for (const x of [sx - 3.2, sx - 2.7, sx + 2.9]) bb.add(new THREE.CylinderGeometry(0.12, 0.12, 12, 10).rotateX(Math.PI / 2).translate(x, sy + 2.6, sz), C("#7a8078"));
      bb.add(cyl(0.2, 0.2, 2.9, sx, sy, sz - 1.6, 14), C("#4a4f4a"));      // periscope
      B(bb, C("#4a4f4a"), sx - 0.3, sy + 1.2, sz - 1.85, sx + 0.3, sy + 1.6, sz - 1.35);
      for (const s of [-1, 1]) B(bb, C("#6a706a"), sx + s * 4 - (s > 0 ? 0.7 : 0), sy, sz - 4.5, sx + s * 4 + (s < 0 ? 0.7 : 0), sy + 1.7, sz + 1.5); // panels
    }, undefined, false);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) glowM((id) => id === 18, new THREE.CircleGeometry(0.07, 12).rotateY(s * -Math.PI / 2).translate(sx + s * 3.28, sy + 1.0 + (i % 2) * 0.35, sz - 4 + Math.floor(i / 2) * 1.4), [0.3, 4, 0.8]);
    for (let i = 0; i < 3; i++) glowM((id) => id === 18, new THREE.SphereGeometry(0.1, 10, 8).translate(sx, sy + 2.75, sz - 4 + i * 3), [6, 0.35, 0.25]);
    // ---- the dhow (Gulf) ----
    const [dx, , dz] = DHOW;
    add((id) => id === 19, (bb) => {
      bb.add(hullGeo(15, 4.6, 3.4, DHOW_DECK), C("#a8724a"));
      bb.add(bulwarkGeo(15, 4.6, 0.6, DHOW_DECK), C("#8a5a34"));
      bb.add(deckGeo(15, 4.6, DHOW_DECK + 0.01), planks);
      stick(bb, C("#6e4a2c"), V(0, DHOW_DECK, -1.5), V(0, DHOW_DECK + 10, -3.2), 0.2);
      const tri = new THREE.BufferGeometry().setFromPoints([V(0, DHOW_DECK + 1.6, 5.5), V(0, DHOW_DECK + 12, -8.5), V(0, DHOW_DECK + 1.6, -4.5)]);
      tri.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 1, 1, 0], 2)); tri.computeVertexNormals();
      bb.add(tri.translate(-0.3, 0, 0), lam("sailMdhow", () => ({ map: sailTex("dhow"), side: THREE.DoubleSide })));
      stick(bb, C("#6e4a2c"), V(-0.25, DHOW_DECK + 1.6, 5.5), V(-0.25, DHOW_DECK + 12, -8.5), 0.1);
    });
    this.movers[this.movers.length - 1].g.position.set(dx, 0, dz);
    for (const m of this.movers) m.g.visible = false;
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
    cam.fov = c.fov; cam.near = 0.12; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    const storm = false;
    const dm = dimAt(id, t), tn = tintAt(id);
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
    TONE.uLitCol.value.multiply(this.tv.set(...tn)).multiplyScalar(dm); TONE.uShadeCol.value.multiply(this.tv).multiplyScalar(dm); TONE.uShadeLift.value.multiplyScalar(dm);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat * (storm ? 0.7 : 1);
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    CHAR.uCharTint.value.multiply(this.tv.set(...tn)); CARD_K.uGain.value = 1.03 * (dm < 1 ? 0.15 + 0.85 * dm : 1);
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => { untone(h, su["c" + i].value); if (storm) su["c" + i].value.lerp(this.grey, 0.7).multiplyScalar(0.75); });
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); if (storm) this.fog.color.lerp(this.grey, 0.7).multiplyScalar(0.75);
    this.fog.near = storm ? 15 : L.fogNear; this.fog.far = storm ? 260 : L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" || id === 3;
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(id === 3 ? "#fff6dc" : L.sunDisc).multiplyScalar(id === 3 ? 1.6 : 1.3);
      if (id === 3) (this.sunDisc.material as THREE.SpriteMaterial).color.setRGB(9, 8.6, 7.4); else (this.sunDisc.material as THREE.SpriteMaterial).color.setRGB(6.0, 4.4, 2.4);
      if (id === 3) this.sunDisc.scale.multiplyScalar(1.6);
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
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 3: { az: 4, el: 17 }, 20: { az: -25, el: 8 } };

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
