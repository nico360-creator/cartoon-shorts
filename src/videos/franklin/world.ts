// The whole place as one three.js scene for "The Franklin Expedition" (1845): Erebus and Terror frozen in the pack
// ice (floes that slide shut in shot 4), the London quay with a mountain of tins, Beechey Island's three graves and the
// 1980s tent, and far off the open-fronted sets: below deck (engine, stove, books, tins, mess table, berths), the
// cannery bench, the cabin inside the wreck today, and the sea floor with the wreck of Terror.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { ctex, rep, cloudHD, rng, planksHD, waterNear, waterFar, stoneHD } from "./paint";
import { LIGHTS, LOOK, LightPreset, LightName } from "./lights";
import { TONE, CHAR, LFB, untone } from "./shade";
import { NOINK } from "./ink";
import { CARD_K } from "./cardshade";
import { Pool, Actor, Fx, stage, pullers } from "./cast";
import {
  FPS, SHOTS, camAt, ShotDef, DECK, EREBUS, TERROR, DOCK, QY, DOCK_T, HOLD, BEECHEY, CANNERY, WRECKROOM, UNDER, MARCH_Z, BOAT, INUIT,
  dimAt, tintAt, iceK, marchX, UNDERWATER,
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
const textTex = (key: string, w: number, h: number, lines: string[], bg: string, fg: string, size: number) => ctex(key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#1a1418"; g.lineWidth = Math.max(4, w / 60); g.strokeRect(0, 0, w, h);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  lines.forEach((l, i) => { g.font = `${size}px 'Luckiest Guy', 'Arial Black', sans-serif`; g.fillText(l, w / 2, h * ((i + 1) / (lines.length + 1))); });
});
/** the Union flag (1801 pattern), 512 x 256 */
export const unionTex = () => ctex("union", 512, 256, (g) => {
  g.fillStyle = "#1f3f8a"; g.fillRect(0, 0, 512, 256);
  const diag = (w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(512, 256); g.moveTo(512, 0); g.lineTo(0, 256); g.stroke(); };
  diag(52, "#ffffff"); diag(18, "#c8323a");
  g.fillStyle = "#ffffff"; g.fillRect(0, 98, 512, 60); g.fillRect(226, 0, 60, 256);
  g.fillStyle = "#c8323a"; g.fillRect(0, 110, 512, 36); g.fillRect(238, 0, 36, 256);
});
const iceTex = () => ctex("iceTop", 512, 512, (g, r) => {
  g.fillStyle = "#dfeaf2"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.5 ? "rgba(190,214,232,0.45)" : "rgba(255,255,255,0.6)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 20 + r() * 60, 8 + r() * 20, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(120,160,195,0.35)"; g.lineWidth = 2;
  for (let i = 0; i < 10; i++) { g.beginPath(); let x = r() * 512, y = r() * 512; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 120; y += (r() - 0.5) * 120; g.lineTo(x, y); } g.stroke(); }
});
const gravelTex = () => ctex("gravel", 512, 512, (g, r) => {
  g.fillStyle = "#948a7c"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) { g.fillStyle = ["#7e7568", "#a59c8e", "#6d655a", "#b3ab9e"][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 2 + r() * 5, 2 + r() * 4, r() * 3, 0, 7); g.fill(); }
});
const sandTex = () => ctex("seaSand", 512, 512, (g, r) => {
  g.fillStyle = "#b7aa86"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? "rgba(120,104,70,0.3)" : "rgba(230,220,190,0.35)"; g.fillRect(r() * 512, r() * 512, 3, 3); }
  g.strokeStyle = "rgba(120,104,70,0.35)"; g.lineWidth = 3;
  for (let y = 20; y < 512; y += 40) { g.beginPath(); for (let x = 0; x <= 512; x += 16) g.lineTo(x, y + 6 * Math.sin(x / 30 + y)); g.stroke(); }
});
const brickTex = () => ctex("brickF", 512, 512, (g) => {
  g.fillStyle = "#8a5a48"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 512; x += 64) {
    g.fillStyle = ["#9a6450", "#8f5a46", "#a46c56", "#86523f"][((x + y) / 32) & 3]; g.fillRect(x + 3, y + 3, 58, 26);
  }
});

const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 12) => new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y + h / 2, z);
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
const hullGeo = (len: number, beam: number, h: number, top: number) =>
  new THREE.ExtrudeGeometry(hullShape(len, beam), { depth: h, bevelEnabled: false, curveSegments: 12 }).rotateX(Math.PI / 2).translate(0, top, 0);
const bulwarkGeo = (len: number, beam: number, h: number, top: number) => {
  const s = hullShape(len, beam), hole = hullShape(len, beam, 0.93);
  s.holes.push(new THREE.Path(hole.getPoints(24).reverse()));
  return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 12 }).rotateX(Math.PI / 2).translate(0, top + h, 0);
};
const deckGeo = (len: number, beam: number, y: number) => new THREE.ShapeGeometry(hullShape(len, beam, 0.96, true), 12).rotateX(-Math.PI / 2).translate(0, y, 0);
const glow = (col: [number, number, number]) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...col) });

type Mover = { g: THREE.Object3D; on: (id: number) => boolean; pose?: (id: number, t: number, f: number) => void };
const ICESET = (id: number) => [4, 5, 6, 7, 15].includes(id);
const DOCKS = (id: number) => id === 1 || id === 2;
const HOLDS = (id: number) => id === 3 || id === 11 || id === 12;
const BEECH = (id: number) => id === 8 || id === 9 || id === 13;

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
  private sea: THREE.Mesh;
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private tv = new THREE.Vector3();
  private teal = [new THREE.Color("#3f9aa6"), new THREE.Color("#1f6f86"), new THREE.Color("#0f4a66")];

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
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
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
    waterM.customProgramCacheKey = () => "franklinSea";
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(2200, 2200).rotateX(-Math.PI / 2), waterM);
    this.sea.receiveShadow = true; R.add(this.sea);

    // ---------------- movers (built once, shown per shot) ----------------
    const add = (on: (id: number) => boolean, build: (bb: Batch) => void, pose?: Mover["pose"], cast = true) => {
      const g = new THREE.Group(), bb = new Batch(); build(bb); bb.build(g, cast); R.add(g);
      g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = cast; o.receiveShadow = true; } });
      this.movers.push({ g, on, pose });
      return g;
    };
    const glowM = (on: (id: number) => boolean, geo: THREE.BufferGeometry, col: [number, number, number]) => {
      const m = new THREE.Mesh(geo, glow(col)); m.layers.set(NOINK); R.add(m);
      this.movers.push({ g: m, on });
      return m;
    };
    const planks = lam("deckPlanks", () => ({ map: rep(planksHD(), 0.3, 0.3) }));
    const wood = lam("darkWood", () => ({ map: rep(planksHD(), 0.5, 0.5), color: "#8a6a58" }));
    const ice = lam("iceTop", () => ({ map: rep(iceTex(), 0.08, 0.08) }));
    const iceSide = C("#a9c7de"), snow = C("#eef3f7"), ridge = C("#c4d9ea");
    const unionM = lam("unionM", () => ({ map: unionTex(), side: THREE.DoubleSide }));

    // ---- a naval bomb ship (local origin = mid-ship at the waterline, bow toward -z) ----
    const ship = (bb: Batch, name: string, wreck = false) => {
      const hullC = wreck ? "#3d4f4a" : "#25232a", band = wreck ? "#6f7a5a" : "#d0a850";
      bb.add(hullGeo(28, 8, 5.4, DECK), C(hullC));
      bb.add(bulwarkGeo(28, 8, 0.85, DECK), C(wreck ? "#4a5a52" : "#2e2b33"));
      bb.add(deckGeo(28, 8, DECK + 0.01), wreck ? C("#6f7462") : planks);
      for (const s of [-1, 1]) {
        B(bb, C(band), s * 4.02 - 0.03, DECK - 0.75, -8.5, s * 4.02 + 0.03, DECK - 0.35, 8.5);
        if (!wreck) for (const z of [-7, -3.5, 0, 3.5, 7]) B(bb, C("#151218"), s * 4.04 - 0.03, DECK - 0.68, z - 0.3, s * 4.04 + 0.03, DECK - 0.42, z + 0.3);
      }
      // the iron-plated bow (ice-strengthened)
      B(bb, C(wreck ? "#566458" : "#5a5f68"), -0.5, DECK - 3.5, -14.2, 0.5, DECK - 0.4, -12.8);
      // deckhouse + skylights
      B(bb, C(wreck ? "#56604f" : "#8a6a48"), -1.6, DECK, 1.0, 1.6, DECK + 1.2, 4.0);
      B(bb, C(wreck ? "#3e4a44" : "#6e5236"), -1.7, DECK + 1.2, 0.9, 1.7, DECK + 1.32, 4.1);
      const mastM = C(wreck ? "#4a5446" : "#6e4a2c");
      const masts: [number, number][] = wreck ? [[-6, 4.5], [1.5, 6.5], [7, 3.2]] : [[-6.5, 17], [0, 19], [7, 14]];
      for (const [z, h] of masts) {
        bb.add(cyl(0.3, 0.22, h, 0, DECK, z, 10), mastM);
        if (wreck) continue;
        for (const [y, w] of [[DECK + h * 0.45, 10], [DECK + h * 0.72, 7.5], [DECK + h * 0.92, 5]] as const) {
          stick(bb, mastM, V(-w / 2, y, z), V(w / 2, y, z), 0.11);
          stick(bb, C("#efe7d4"), V(-w / 2 + 0.4, y + 0.22, z + 0.05), V(w / 2 - 0.4, y + 0.22, z + 0.05), 0.2); // furled sail
        }
        bb.add(new THREE.SphereGeometry(0.32, 10, 8).translate(0, DECK + h + 0.25, z), mastM);
        // shrouds (thin lines down to the rails)
        for (const s of [-1, 1]) for (const dz of [-0.8, 0.8]) stick(bb, C("#2a2228"), V(0, DECK + h * 0.7, z), V(s * 4.0, DECK + 0.9, z + dz), 0.035);
      }
      if (wreck) stick(bb, mastM, V(0.4, DECK + 1.4, -2), V(5.5, DECK - 1.8, -10), 0.24); // the fallen mast across the rail
      else {
        bb.add(cyl(0.38, 0.38, 2.8, 0.9, DECK, 3.0, 14), C("#1d1b20")); // the funnel of the railway steam engine
        stick(bb, mastM, V(0, DECK + 0.7, -13.4), V(0, DECK + 3.4, -19.5), 0.18); // bowsprit
      }
      // stern windows
      for (const x of [-2.1, -0.7, 0.7, 2.1]) B(bb, (wreck ? C("#1a2a2a") : glow([1.3, 1.0, 0.55])) as THREE.Material, x - 0.38, DECK - 1.25, 13.97, x + 0.38, DECK - 0.55, 14.02);
      void name;
    };
    // ---- the ice field: outer sheet with a square hole, sliding floes inside, ridges, snow, bergs ----
    const IC: [number, number] = [17, -11];
    const HOLE = 64;
    add(ICESET, (bb) => {
      const s = new THREE.Shape(); s.moveTo(-320, -320); s.lineTo(320, -320); s.lineTo(320, 320); s.lineTo(-320, 320); s.lineTo(-320, -320);
      const h = new THREE.Path(); h.moveTo(-HOLE, -HOLE); h.lineTo(-HOLE, HOLE); h.lineTo(HOLE, HOLE); h.lineTo(HOLE, -HOLE); h.lineTo(-HOLE, -HOLE); s.holes.push(h);
      bb.add(new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }).rotateX(Math.PI / 2).translate(IC[0], 0.32, IC[1]), ice);
      const r = rng(11);
      for (let i = 0; i < 70; i++) { // pressure ridges: tumbled blocks in lines
        const a = r() * Math.PI * 2, d = HOLE + 6 + r() * 170, x = IC[0] + Math.cos(a) * d, z = IC[1] + Math.sin(a) * d;
        if (Math.abs(x - IC[0]) < HOLE + 3 && Math.abs(z - IC[1]) < HOLE + 3) continue;
        for (let k = 0; k < 4; k++) {
          const w = 1.2 + r() * 2.2, g = new THREE.BoxGeometry(w, 0.8 + r() * 1.6, 1 + r() * 1.6).rotateZ((r() - 0.5) * 0.9).rotateY(a + (r() - 0.5));
          bb.add(g.translate(x + Math.sin(a) * (k - 1.5) * 2.2, 0.6, z - Math.cos(a) * (k - 1.5) * 2.2), k % 2 ? ridge : snow);
        }
      }
      for (let i = 0; i < 40; i++) { // soft snow drifts
        const a = r() * Math.PI * 2, d = HOLE + 4 + r() * 200;
        bb.add(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(4 + r() * 6, 0.8 + r() * 0.8, 2.5 + r() * 3).translate(IC[0] + Math.cos(a) * d, 0.3, IC[1] + Math.sin(a) * d), snow);
      }
      for (let i = 0; i < 9; i++) { // icebergs on the horizon
        const a = (i / 9) * Math.PI * 2 + 0.4, d = 210 + r() * 60, sc = 14 + r() * 14;
        bb.add(new THREE.IcosahedronGeometry(1, 0).scale(sc * 1.6, sc * (0.8 + r() * 0.6), sc).translate(IC[0] + Math.cos(a) * d, 2, IC[1] + Math.sin(a) * d), i % 2 ? snow : ridge);
      }
    });
    // floes: one mesh each, sliding in from outside during shot 4
    {
      const r = rng(23), geos: THREE.BufferGeometry[] = [];
      for (let k = 0; k < 5; k++) {
        const sh = new THREE.Shape(), n = 7;
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.4, rr = 5.4 + r() * 0.8; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        const g = new THREE.ExtrudeGeometry(sh, { depth: 0.55, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.3, 0);
        geos.push(g);
      }
      const mats = [ice, lam("iceTopB", () => ({ map: rep(iceTex(), 0.08, 0.08), color: "#e6eef6" }))];
      for (let gx = -HOLE + 4; gx < HOLE; gx += 7.6) for (let gz = -HOLE + 4; gz < HOLE; gz += 7.6) {
        const hx = IC[0] + gx + (r() - 0.5) * 1.5, hz = IC[1] + gz + (r() - 0.5) * 1.5;
        const m = new THREE.Mesh(geos[Math.floor(r() * 5)], mats[Math.floor(r() * 2)] as THREE.Material);
        m.rotation.y = r() * Math.PI * 2; const dy = r() * 0.05; m.castShadow = false; m.receiveShadow = true; R.add(m);
        const d = Math.hypot(gx, gz) || 1, ux = gx / d, uz = gz / d, sp = 0.7 + r() * 0.6;
        this.movers.push({ g: m, on: ICESET, pose: (id, t) => { const o = (1 - iceK(id, t)) * 70 * sp; m.position.set(hx + ux * o, dy, hz + uz * o); } });
      }
    }
    add(ICESET, (bb) => ship(bb, "Erebus")).position.set(...EREBUS);
    const terr = add((id) => ICESET(id) && id !== 15, (bb) => ship(bb, "Terror"));
    terr.position.set(...TERROR); terr.rotation.y = 0.35;
    // a ring of snow banked against each hull (hides the hull's waterline cut in the packed ice)
    add((id) => ICESET(id) && id !== 4, (bb) => {
      for (const [sx, sz, ry] of [[EREBUS[0], EREBUS[2], 0], [TERROR[0], TERROR[2], 0.35]] as const) {
        const g = new THREE.TorusGeometry(1, 0.32, 6, 30).rotateX(Math.PI / 2).scale(4.6, 1.6, 14.6).rotateY(ry).translate(sx, 0.4, sz);
        bb.add(g, snow);
      }
    });
    // the coffin draped in the Union flag (shot 5)
    add((id) => id === 5, (bb) => {
      B(bb, C("#5a3a26"), 8.0, 0.32, 4.6, 9.9, 0.82, 5.4);
      B(bb, unionM, 7.9, 0.82, 4.5, 10.0, 0.86, 5.5);
      for (const s of [-1, 1]) B(bb, C("#3a2a1e"), 7.8, 0.32, 5.0 + s * 0.5 - 0.06, 10.1, 0.42, 5.0 + s * 0.5 + 0.06);
    });
    { // a flag at half mast on Erebus's mainmast (shot 5)
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2).translate(1.2, 0, 0), lam("ensign", () => ({ map: unionTex(), side: THREE.DoubleSide })));
      fl.position.set(0, DECK + 10, 0); R.add(fl);
      this.movers.push({ g: fl, on: (id) => id === 5, pose: (_id, t) => { fl.rotation.y = -0.8 + 0.1 * Math.sin(t * 2.3); } });
    }
    // ---- the lifeboat on its sledge: one hauled along the march, one parked for the close-up ----
    const lifeboat = (bb: Batch, full: boolean) => { // bow toward +x (the way the men haul it)
      bb.add(hullGeo(5.6, 1.9, 0.75, 1.15).rotateY(-Math.PI / 2), C("#e7e0cc"));
      bb.add(bulwarkGeo(5.6, 1.9, 0.12, 1.15).rotateY(-Math.PI / 2), C("#8a5a34"));
      bb.add(deckGeo(5.6, 1.9, 0.62).rotateY(-Math.PI / 2), C("#6a4a30"));
      for (const s of [-1, 1]) { // sledge runners curling up at the front
        B(bb, C("#6a4428"), -2.6, 0.02, s * 0.75 - 0.08, 3.0, 0.18, s * 0.75 + 0.08);
        stick(bb, C("#6a4428"), V(3.0, 0.1, s * 0.75), V(3.6, 0.7, s * 0.75), 0.08);
        for (const x of [-2, 0, 2]) B(bb, C("#6a4428"), x - 0.07, 0.18, s * 0.75 - 0.06, x + 0.07, 0.45, s * 0.75 + 0.06);
      }
      if (full) for (const [x, z, h] of [[-1.4, -0.3, 0.55], [-0.6, 0.3, 0.45], [0.4, -0.25, 0.6], [1.3, 0.2, 0.5]] as const) B(bb, C("#9a6a3a"), x - 0.35, 0.62, z - 0.3, x + 0.35, 0.62 + h, z + 0.3);
    };
    const haul = add((id) => id === 6, (bb) => lifeboat(bb, true), (_id, t) => {
      const x = marchX(t) - 8.4;
      haul.position.set(x, 0.3, MARCH_Z);
      for (const p of pullers(t)) this.rope(V(x + 3.3, 0.75, MARCH_Z), V(p[0], 1.05, p[2]), 0.025);
    });
    const haul2 = add((id) => id === 6, (bb) => lifeboat(bb, true), (_id, t) => { haul2.position.set(marchX(t) - 22, 0.3, MARCH_Z - 6); });
    add((id) => id === 7, (bb) => lifeboat(bb, false)).position.set(BOAT[0], 0.3, BOAT[2]);
    // the ice hole by the Inuit hunters (shot 15) + their sled
    add((id) => id === 15, (bb) => {
      bb.add(new THREE.CircleGeometry(1.3, 28).rotateX(-Math.PI / 2).translate(INUIT[0] + 0.4, 0.33, INUIT[2] - 1.2), C("#123a52"));
      bb.add(new THREE.TorusGeometry(1.35, 0.18, 6, 28).rotateX(Math.PI / 2).translate(INUIT[0] + 0.4, 0.36, INUIT[2] - 1.2), snow);
      const sx = INUIT[0] - 2.6, sz = INUIT[2] - 1.6;
      for (const s of [-1, 1]) B(bb, C("#7a5a3a"), sx - 1.3, 0.32, sz + s * 0.4 - 0.05, sx + 1.3, 0.42, sz + s * 0.4 + 0.05);
      for (const x of [-1, -0.3, 0.4, 1.1]) B(bb, C("#9a7a52"), sx + x - 0.12, 0.42, sz - 0.5, sx + x + 0.12, 0.5, sz + 0.5);
      B(bb, C("#c9b08a"), sx - 0.6, 0.5, sz - 0.35, sx + 0.8, 0.85, sz + 0.35);
    });

    // ---- the London quay (shots 1, 2) ----
    const [DX, , DZ] = DOCK;
    add(DOCKS, (bb) => {
      const st = lam("quayStone", () => ({ map: rep(stoneHD(), 0.25, 0.25) }));
      B(bb, st, DX - 90, -3, DZ + 5, DX + 60, QY, DZ + 50, 4);
      // bollards + rope coils, warehouses behind
      for (let i = 0; i < 6; i++) bb.add(cyl(0.22, 0.26, 0.6, DX - 16 + i * 7, QY, DZ + 5.6, 12), C("#2a2a30"));
      const br = lam("brickF", () => ({ map: rep(brickTex(), 0.25, 0.25) }));
      for (let i = 0; i < 6; i++) {
        const x0 = DX - 80 + i * 14, h = 9 + (i % 3) * 2.5;
        B(bb, br, x0, QY, DZ + 30, x0 + 12.6, QY + h, DZ + 44, 2);
        B(bb, C(["#4a4f5a", "#5a4a44", "#44505a"][i % 3]), x0 - 0.3, QY + h, DZ + 29.7, x0 + 12.9, QY + h + 0.5, DZ + 44.3);
        for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) B(bb, C("#2a2c34"), x0 + 1.8 + k * 3.8, QY + 2.4 + j * 3.6, DZ + 29.96, x0 + 3.0 + k * 3.8, QY + 4.0 + j * 3.6, DZ + 30.0);
      }
      // crates and barrels on the quay
      for (const [x, z] of [[-9, 14], [-8, 15.2], [11, 13], [12.2, 14.4], [16, 12]] as const) B(bb, C("#9a6a3a"), DX + x - 0.5, QY, DZ + z - 0.5, DX + x + 0.5, QY + 1, DZ + z + 0.5);
      for (const [x, z] of [[-11, 12], [14, 16], [7, 18]] as const) bb.add(cyl(0.4, 0.4, 1, DX + x, QY, DZ + z, 14), C("#8a5a34"));
      // the mountain of tins (hook)
      const tin = C("#b8bcc4"), lbl = C("#c8323a");
      const px = DX + 0.4, pz = DZ + 7.6;
      for (let row = 0; row < 7; row++) for (let i = 0; i < 7 - row; i++) for (let j = 0; j < 2; j++) {
        const x = px + (i - (6 - row) / 2) * 0.42, y = QY + row * 0.4, z = pz + j * 0.42 - 0.2;
        bb.add(cyl(0.18, 0.18, 0.38, x, y, z, 14), tin);
        bb.add(cyl(0.185, 0.185, 0.16, x, y + 0.11, z, 14), (i + row + j) % 2 ? lbl : C("#2f5aa0"));
      }
    });
    const dE = add(DOCKS, (bb) => ship(bb, "Erebus")); dE.position.set(DX, 0, DZ); dE.rotation.y = Math.PI / 2;
    const dT = add((id) => id === 2, (bb) => ship(bb, "Terror")); dT.position.set(...DOCK_T); dT.rotation.y = Math.PI / 2;

    // ---- below deck (open front, ceiling casts no shadow) ----
    const [HX, , HZ] = HOLD;
    add(HOLDS, (bb) => {
      const fl = lam("holdFloor", () => ({ map: rep(planksHD(), 0.4, 0.4) }));
      B(bb, fl, HX - 3.4, -0.3, HZ - 5.8, HX + 3.4, 0.01, HZ + 5, 2);
      B(bb, wood, HX - 3.4, 0, HZ - 5.8, HX + 3.4, 3.2, HZ - 5.5, 2);
      for (const s of [-1, 1]) B(bb, wood, HX + s * 3.3 - 0.12, 0, HZ - 5.8, HX + s * 3.3 + 0.12, 3.2, HZ + 4.5, 2);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B(bb, C("#4a3326"), HX + s * 3.12 - 0.1, 0, HZ - 5.2 + i * 1.8, HX + s * 3.12 + 0.1, 3.2, HZ - 4.95 + i * 1.8); // ribs
      // the railway engine (left back): boiler, firebox, chimney, red wheels
      const ex = HX - 1.9, ez = HZ - 4.2;
      bb.add(new THREE.CylinderGeometry(0.5, 0.5, 1.9, 18).rotateZ(Math.PI / 2).translate(ex, 1.05, ez), C("#2f3a34"));
      for (const x of [-0.6, 0, 0.6]) bb.add(new THREE.CylinderGeometry(0.53, 0.53, 0.08, 18).rotateZ(Math.PI / 2).translate(ex + x, 1.05, ez), C("#c9a24a"));
      B(bb, C("#26262c"), ex + 0.85, 0.2, ez - 0.55, ex + 1.45, 1.6, ez + 0.55);
      bb.add(cyl(0.16, 0.2, 1.7, ex - 0.65, 1.5, ez, 12), C("#1d1b20"));
      for (const x of [-0.5, 0.4]) bb.add(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 18).rotateX(Math.PI / 2).translate(ex + x, 0.42, ez + 0.6), C("#b8323a"));
      stick(bb, C("#9aa0a8"), V(ex - 0.5, 0.42, ez + 0.68), V(ex + 0.4, 0.42, ez + 0.68), 0.04);
      // the stove (middle back) with its pipe
      const sx = HX + 0.15, sz = HZ - 4.95;
      B(bb, C("#2a2a30"), sx - 0.4, 0, sz - 0.3, sx + 0.4, 0.9, sz + 0.3);
      bb.add(cyl(0.09, 0.09, 2.3, sx, 0.9, sz - 0.1, 10), C("#2a2a30"));
      // the bookshelf (right back)
      const bx = HX + 2.0, bz = HZ - 5.3;
      B(bb, C("#6a4428"), bx - 0.95, 0, bz - 0.25, bx + 0.95, 2.4, bz - 0.2);
      for (const s of [-1, 1]) B(bb, C("#6a4428"), bx + s * 0.95 - 0.05, 0, bz - 0.25, bx + s * 0.95 + 0.05, 2.4, bz + 0.15);
      const bc = ["#8c3b4a", "#2f5a8a", "#d9a441", "#3f6a3a", "#6a4a8a", "#b85a30", "#2a2a30"], r = rng(5);
      for (let row = 0; row < 4; row++) {
        const y = 0.15 + row * 0.58; B(bb, C("#6a4428"), bx - 0.95, y - 0.05, bz - 0.2, bx + 0.95, y, bz + 0.15);
        for (let x = bx - 0.88; x < bx + 0.85;) { const w = 0.07 + r() * 0.05, h = 0.32 + r() * 0.14; B(bb, C(bc[Math.floor(r() * 7)]), x, y, bz - 0.15, x + w, y + h, bz + 0.1); x += w + 0.012; }
      }
      // the stacked tins (right, mid)
      const tx = HX + 1.95, tz = HZ - 2.4;
      for (let row = 0; row < 5; row++) for (let i = 0; i < 5 - row; i++) for (let j = 0; j < 2; j++) {
        const x = tx + (i - (4 - row) / 2) * 0.3, y = row * 0.28, z = tz + j * 0.3;
        bb.add(cyl(0.13, 0.13, 0.27, x, y, z, 12), C("#b8bcc4"));
        bb.add(cyl(0.135, 0.135, 0.11, x, y + 0.08, z, 12), C((i + row) % 2 ? "#c8323a" : "#2f5aa0"));
      }
      // the mess table and benches (front middle)
      const mx = HX + 0.2, mz = HZ + 0.1;
      B(bb, C("#8a5a34"), mx - 1.4, 0.74, mz - 0.4, mx + 1.4, 0.8, mz + 0.4);
      for (const sx2 of [-1.3, 1.3]) for (const sz2 of [-0.32, 0.32]) B(bb, C("#6a4428"), mx + sx2 - 0.04, 0, mz + sz2 - 0.04, mx + sx2 + 0.04, 0.74, mz + sz2 + 0.04);
      B(bb, C("#6a4428"), mx - 1.4, 0.42, mz - 0.95, mx + 1.4, 0.48, mz - 0.7);
      for (let i = 0; i < 5; i++) { const x = mx - 1.1 + i * 0.55; bb.add(cyl(0.16, 0.13, 0.04, x, 0.8, mz + 0.12, 16), C("#eef0f2")); bb.add(cyl(0.05, 0.05, 0.1, x + 0.2, 0.8, mz - 0.18, 10), C("#8a9098")); }
      // hammocks slung between the ribs (left, mid)
      for (const z of [-2.6, -1.2]) {
        const g = new THREE.CylinderGeometry(0.28, 0.28, 1.9, 12, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI).rotateY(Math.PI / 2);
        bb.add(g.translate(HX - 2.7, 1.7, HZ + z), C("#d8cfb4"));
      }
    });
    add(HOLDS, (bb) => { // ceiling: beams + boards, casts no shadow so the sun still lights the set
      B(bb, wood, HX - 3.5, 3.2, HZ - 5.9, HX + 3.5, 3.45, HZ + 5.5, 2, true);
      for (let i = 0; i < 7; i++) B(bb, C("#4a3326"), HX - 3.4, 2.95, HZ - 5.2 + i * 1.6, HX + 3.4, 3.2, HZ - 4.95 + i * 1.6);
    }, undefined, false);
    glowM((id) => id === 3 || id === 12, new THREE.PlaneGeometry(0.34, 0.3).translate(HX + 0.15, 0.42, HZ - 4.64), [5, 2.2, 0.6]); // stove fire window
    for (const [x, z] of [[-1.2, -3.0], [1.3, -0.6], [-1.0, 1.6]] as const) glowM(HOLDS, new THREE.SphereGeometry(0.1, 10, 8).translate(HX + x, 2.65, HZ + z), [4.5, 2.8, 1.0]);

    // ---- Beechey Island (graves, tent) ----
    const [BX, , BZ] = BEECHEY;
    add(BEECH, (bb) => {
      const gr = lam("gravel", () => ({ map: rep(gravelTex(), 0.18, 0.18) }));
      bb.add(new THREE.CylinderGeometry(70, 80, 2, 48).translate(BX, -0.98, BZ), gr);
      bb.add(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(90, 28, 40).translate(BX - 10, 0, BZ - 70), gr);
      const r = rng(17);
      for (let i = 0; i < 24; i++) { const a = r() * 6.28, d = 6 + r() * 50; bb.add(new THREE.CircleGeometry(1.5 + r() * 2.5, 12).scale(1.6, 1, 1).rotateX(-Math.PI / 2).translate(BX + Math.cos(a) * d, 0.03 + i * 0.001, BZ + Math.sin(a) * d - 4), snow); }
      for (let i = 0; i < 3; i++) { // three graves: mound + headboard (boards are text planes below)
        const x = BX - 2.2 + i * 2.2;
        bb.add(new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.6, 0.32, 1.25).translate(x, 0.01, BZ - 1.3), gr);
        B(bb, C("#efe9dc"), x - 0.42, 0, BZ - 2.75, x + 0.42, 1.25, BZ - 2.65);
        bb.add(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(x, 1.25, BZ - 2.7), C("#efe9dc"));
      }
      // the 1980s tent + table
      const tx = BX + 4.6, tz = BZ - 1.2;
      const tent = new THREE.CylinderGeometry(1.0, 1.0, 2.2, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI).translate(tx, 0.5, tz - 1.2);
      bb.add(tent, C("#e8742c"));
      B(bb, C("#6a6f78"), tx - 0.8, 0.78, tz + 0.7, tx + 0.8, 0.84, tz + 1.3);
      for (const s of [-1, 1]) for (const q of [0.75, 1.25]) B(bb, C("#3a3d47"), tx + s * 0.75 - 0.03, 0, tz + q - 0.03, tx + s * 0.75 + 0.03, 0.78, tz + q + 0.03);
      B(bb, C("#d8d0b8"), tx - 0.5, 0.84, tz + 0.8, tx - 0.1, 1.1, tz + 1.15); // instrument box
    });
    ["J. TORRINGTON", "J. HARTNELL", "W. BRAINE"].forEach((n, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.8), new THREE.MeshBasicMaterial({ map: textTex("grave" + i, 380, 400, [n, "1846"], "#efe9dc", "#2a2228", n.length > 11 ? 40 : 46), color: new THREE.Color(0.86, 0.86, 0.86) }));
      m.position.set(BX - 2.2 + i * 2.2, 0.72, BZ - 2.64); m.layers.set(NOINK); R.add(m);
      this.movers.push({ g: m, on: BEECH });
    });

    // ---- the cannery (open-fronted set) ----
    const [CX, , CZ] = CANNERY;
    add((id) => id === 10, (bb) => {
      const br = lam("brickF", () => ({ map: rep(brickTex(), 0.25, 0.25) }));
      B(bb, C("#6e5a4a"), CX - 6, -0.3, CZ - 3, CX + 6, 0.01, CZ + 9, 2);
      B(bb, br, CX - 6, 0, CZ - 3.2, CX + 6, 4.2, CZ - 2.9, 2);
      for (const s of [-1, 1]) B(bb, br, CX + s * 4 - 0.15, 0, CZ - 3.2, CX + s * 4 + 0.15, 4.2, CZ + 2.5, 2);
      B(bb, C("#8a5a34"), CX - 2.4, 0.85, CZ - 0.6, CX + 2.4, 0.95, CZ + 0.3);           // the bench
      for (const x of [-2.2, 2.2]) for (const z of [-0.5, 0.2]) B(bb, C("#5a3a22"), CX + x - 0.05, 0, CZ + z - 0.05, CX + x + 0.05, 0.85, CZ + z + 0.05);
      for (let i = 0; i < 9; i++) { const x = CX - 2.1 + i * 0.52; bb.add(cyl(0.14, 0.14, 0.3, x, 0.95, CZ + 0.05, 14), C("#b8bcc4")); }
      for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - row; i++) bb.add(cyl(0.14, 0.14, 0.29, CX - 3.4 + (i - (5 - row) / 2) * 0.3, row * 0.29, CZ - 2.4, 12), C("#b8bcc4"));
      for (let row = 0; row < 4; row++) for (let i = 0; i < 5 - row; i++) bb.add(cyl(0.14, 0.14, 0.29, CX + 3.3 + (i - (4 - row) / 2) * 0.3, row * 0.29, CZ - 2.4, 12), C("#b8bcc4"));
      B(bb, C("#2a2a30"), CX - 1.0, 0, CZ - 2.9, CX + 1.0, 1.6, CZ - 2.2);                // the solder furnace
      bb.add(cyl(0.2, 0.2, 2.6, CX, 1.6, CZ - 2.6, 12), C("#2a2a30"));
    });
    glowM((id) => id === 10, new THREE.PlaneGeometry(1.2, 0.5).translate(CX, 0.6, CZ - 2.19), [5, 2.0, 0.5]);
    {
      const sgn = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), new THREE.MeshBasicMaterial({ map: textTex("cannerySign", 800, 200, ["PRESERVED MEATS"], "#2f3a5a", "#f2e3bf", 92), color: new THREE.Color(0.9, 0.9, 0.9) }));
      sgn.position.set(CX, 3.3, CZ - 2.88); sgn.layers.set(NOINK); R.add(sgn); this.movers.push({ g: sgn, on: (id) => id === 10 });
    }

    // ---- the cabin inside the wreck today (teal, silted) ----
    const [WX, , WZ] = WRECKROOM;
    add((id) => id === 16, (bb) => {
      const silt = C("#8a8c72"), wd = C("#5a5e4a");
      B(bb, silt, WX - 3.6, -0.3, WZ - 3.4, WX + 3.6, 0.01, WZ + 7, 2);
      B(bb, wd, WX - 3.6, 0, WZ - 3.4, WX + 3.6, 3.0, WZ - 3.1, 2);
      for (const s of [-1, 1]) B(bb, wd, WX + s * 3.4 - 0.12, 0, WZ - 3.4, WX + s * 3.4 + 0.12, 3.0, WZ + 3, 2);
      for (const y of [0.9, 1.55, 2.2]) B(bb, C("#6a6a50"), WX - 2.2, y - 0.05, WZ - 3.1, WX + 2.2, y, WZ - 2.7); // shelves
      const plate = C("#eef0ea"), rim = C("#2f5aa0");
      for (const y of [0.9, 1.55]) for (let k = 0; k < 4; k++) {
        const x = WX - 1.5 + k * 1.0, n = 6 + (k % 3) * 2;
        for (let i = 0; i < n; i++) { bb.add(cyl(0.27, 0.23, 0.045, x, y + i * 0.05, WZ - 2.85, 22), i % 2 ? plate : rim); }
      }
      for (let k = 0; k < 7; k++) { const x = WX - 1.9 + k * 0.62; bb.add(cyl(0.07, 0.09, 0.3, x, 2.2, WZ - 2.9, 10), C(k % 2 ? "#3f6a4a" : "#7a8a6a")); bb.add(cyl(0.03, 0.03, 0.12, x, 2.5, WZ - 2.9, 8), C("#3f6a4a")); }
      // a fallen chair, a table edge in the silt, seaweed
      B(bb, C("#4a4e3c"), WX + 1.2, 0, WZ + 0.2, WX + 1.7, 0.12, WZ + 0.9);
      const r = rng(3);
      for (let i = 0; i < 6; i++) { const x = WX - 3.1 + (i % 2) * 6.2, z = WZ - 2.6 + i * 0.4, h = 0.6 + r() * 0.8; stick(bb, C("#4f7a4a"), V(x, 0, z), V(x + (r() - 0.5) * 0.3, h, z), 0.04); }
    });
    add((id) => id === 16, (bb) => B(bb, C("#4a4e3c"), WX - 3.6, 3.0, WZ - 3.5, WX + 3.6, 3.3, WZ + 4, 2, true), undefined, false);

    // ---- the sea floor with the wreck of Terror ----
    const [UX, UY, UZ] = UNDER;
    add((id) => id === 14, (bb) => {
      bb.add(new THREE.PlaneGeometry(300, 300).rotateX(-Math.PI / 2).translate(UX, UY, UZ), lam("seaSand", () => ({ map: rep(sandTex(), 0.12, 0.12) })));
      const r = rng(9);
      for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 10 + r() * 40; bb.add(new THREE.DodecahedronGeometry(0.6 + r() * 1.6, 0).scale(1.4, 0.7, 1).translate(UX + Math.cos(a) * d, UY + 0.2, UZ + Math.sin(a) * d), C(["#6a6e66", "#5a5e58", "#7a7a6a"][i % 3])); }
      for (let i = 0; i < 30; i++) { const x = UX - 20 + r() * 40, z = UZ - 12 + r() * 30, h = 1 + r() * 2.5; stick(bb, C("#4f8a5a"), V(x, UY, z), V(x + (r() - 0.5), UY + h, z), 0.06); }
    });
    const wreck = add((id) => id === 14, (bb) => ship(bb, "Terror", true));
    wreck.position.set(UX, UY + 2.4, UZ); wreck.rotation.set(0.0, 0.9, 0.1);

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
    const dm = dimAt(id, t), tn = tintAt(id, t), uw = UNDERWATER(id);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 8, 140);
    if (s.light === "golden") Rr = Math.max(Rr, 40);
    this.sun.position.copy(focus).addScaledVector(sunDir, 400); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 900; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLitCol.value.multiply(this.tv.set(...tn)).multiplyScalar(dm); TONE.uShadeCol.value.multiply(this.tv).multiplyScalar(dm); TONE.uShadeLift.value.multiplyScalar(dm);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat * (id === 1 && t >= 5.9 ? 0.6 : 1);
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    CHAR.uCharTint.value.multiply(this.tv.set(...tn)); CARD_K.uGain.value = 1.03 * (dm < 1 ? 0.3 + 0.7 * dm : 1);
    const su = this.skyMat.uniforms;
    if (uw) { [0, 0, 1, 2, 2].forEach((k, i) => (su["c" + i].value as THREE.Color).copy(this.teal[k])); }
    else K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    if (uw) { this.fog.color.copy(this.teal[1]); this.fog.near = id === 16 ? 6 : 8; this.fog.far = id === 16 ? 26 : 62; }
    else { untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; }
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
      const a = (i / this.clouds.length) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60, w = 130 + (i % 4) * 30;
      m.position.set(cam.position.x + Math.cos(a) * d, 90 + (i % 4) * 34, cam.position.z + Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.lookAt(cam.position.x, m.position.y, cam.position.z); mat.map = this.cloudMaps[s.light][i % 4];
      m.visible = !uw;
    }
    const W = this.WU, wc = K.water;
    untone(wc.near, W.wNearC.value); untone(wc.mid, W.wMidC.value); untone(wc.far, W.wFarC.value);
    untone(wc.crest, W.wCrest.value); untone(wc.trough, W.wTrough.value); untone(wc.glint, W.wGlint.value);
    W.wShade.value.set(...wc.shade); W.wTime.value = t;
    if (ICESET(id) && s.light === "day") { untone("#1f6a8c", W.wNearC.value); untone("#1a557a", W.wMidC.value); untone("#2a5f86", W.wFarC.value); }
    this.sea.visible = !HOLDS(id) && !uw && id !== 10;
    // ---- movers, ropes ----
    this.ropeN = 0;
    for (const m of this.movers) {
      m.g.visible = m.on(id);
      if (m.pose && m.g.visible) m.pose(id, t, f);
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
/** per-shot sun overrides (camera-relative degrees): interiors lit from behind the lens, high */
const SUN_SHOT: Record<number, { az?: number; el?: number }> = {
  3: { az: 150, el: 50 }, 10: { az: 150, el: 50 }, 11: { az: 150, el: 50 }, 12: { az: 150, el: 50 }, 16: { az: 160, el: 60 }, 14: { az: 140, el: 70 },
  1: { az: 130, el: 40 }, 2: { az: 110, el: 35 }, 4: { az: 100, el: 22 }, 6: { az: 110, el: 25 }, 7: { az: 120, el: 30 }, 8: { az: 120, el: 32 },
  9: { az: 130, el: 35 }, 13: { az: 120, el: 32 }, 5: { az: 10, el: 6 }, 15: { az: -15, el: 7 },
};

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
