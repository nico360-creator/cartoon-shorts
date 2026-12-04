// The chapter sets of "How Everyday Things Actually Work" (the kitchen and the intro's showcase ring live in
// world.ts). Each set is built once (merged geometry per material) at its own origin, far from the others; movers
// pose the moving parts as a pure function of time t (seconds, whole video).
// Real-life places keep real scale (person 1.7 m, door 2.1 m, counter 0.92 m). "Inside" sets are cartoon scale:
// the narrator (1.8 m card) has shrunk, so molecules, coils, pixels and chips are giant.
import * as THREE from "three";
import { Batch, V, lam, boxGeo } from "./build";
import { ctex, rng } from "./paint";
import { NOINK } from "./ink";
import { SetName, V3, glide } from "./story";
import { CUE } from "./cues";

export type Kit2 = {
  G: (s: SetName) => THREE.Group;
  mover: (s: SetName, f: (t: number) => void) => void;
};
export const C = (col: string) => lam("c" + col, () => ({ color: col }));
export const TEX = (key: string, map: THREE.Texture) => lam("t" + key, () => ({ map }));
const glow = new Map<string, THREE.MeshBasicMaterial>();
export const E = (col: string, k = 1) => {
  const key = col + k;
  let m = glow.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), fog: false }); glow.set(key, m); }
  return m;
};
export const B = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => boxGeo(V(x0, y0, z0), V(x1, y1, z1));
const cyl = (r0: number, r1: number, h: number, n = 24) => new THREE.CylinderGeometry(r0, r1, h, n);
const sph = (r: number, n = 20) => new THREE.SphereGeometry(r, n, Math.max(8, n / 2));
const mk = (g: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = shadow; g.add(m); return m;
};
const sm = (x: number, a: number, b: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** a sine-wave tube along +x (length L + one wavelength), for travelling waves (slide it back by phase) */
const waveTube = (L: number, amp: number, lam_: number, r: number) => {
  const pts: THREE.Vector3[] = [];
  const n = Math.ceil(((L + lam_) / lam_) * 24);
  for (let i = 0; i <= n; i++) { const x = (i / n) * (L + lam_); pts.push(new THREE.Vector3(x, amp * Math.sin((x / lam_) * Math.PI * 2), 0)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, r, 8, false);
};

// ---------------- painted textures ----------------
const meshTex = () => ctex("mwMesh", 256, 256, (g) => {
  g.fillStyle = "#2a3040"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#0f1420";
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(16 + x * 32 + (y % 2) * 16, 16 + y * 32, 10, 0, Math.PI * 2); g.fill(); }
});
const rivetTex = () => ctex("mwWall", 256, 256, (g) => {
  g.fillStyle = "#c9ced8"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#a9b0be"; g.lineWidth = 4; g.strokeRect(2, 2, 252, 252);
  g.fillStyle = "#9aa2b2"; for (const [x, y] of [[16, 16], [240, 16], [16, 240], [240, 240]]) { g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill(); }
});
const pizzaTex = () => ctex("mwPizza", 512, 512, (g, r) => {
  g.fillStyle = "#f2c230"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#e05a30"; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(r() * 512, r() * 512, 20 + r() * 26, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#c8302a"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(r() * 512, r() * 512, 30, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#4caf50"; for (let i = 0; i < 20; i++) { g.fillRect(r() * 512, r() * 512, 18, 10); }
});
const snowTex = () => ctex("snowGround", 256, 256, (g, r) => {
  g.fillStyle = "#eef4fb"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#dfe8f4"; for (let i = 0; i < 30; i++) { g.beginPath(); g.ellipse(r() * 256, r() * 256, 20 + r() * 30, 6 + r() * 8, 0, 0, Math.PI * 2); g.fill(); }
});
const facadeTex = (key: string, wall: string, win: string) => ctex("fac2" + key, 256, 512, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 12; y++) for (let x = 0; x < 4; x++) { g.fillStyle = r() < 0.25 ? "#ffe9a0" : win; g.fillRect(18 + x * 60, 16 + y * 41, 40, 28); }
});
const brickTex = () => ctex("brick2", 256, 256, (g) => {
  g.fillStyle = "#b8573a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#e8d8c8"; g.lineWidth = 4;
  for (let y = 0; y < 8; y++) { g.beginPath(); g.moveTo(0, y * 32); g.lineTo(256, y * 32); g.stroke(); for (let x = 0; x < 5; x++) { const xx = x * 64 + (y % 2) * 32; g.beginPath(); g.moveTo(xx, y * 32); g.lineTo(xx, y * 32 + 32); g.stroke(); } }
});
const laptopTex = () => ctex("laptopScreen", 512, 320, (g) => {
  g.fillStyle = "#1f2a44"; g.fillRect(0, 0, 512, 320);
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, "#6ac0f0"); gr.addColorStop(1, "#f0c070"); g.fillStyle = gr; g.fillRect(16, 16, 480, 260);
  g.fillStyle = "#3a8a4a"; g.beginPath(); g.moveTo(16, 276); g.lineTo(150, 150); g.lineTo(260, 240); g.lineTo(380, 130); g.lineTo(496, 276); g.fill();
  g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(230, 110); g.lineTo(290, 145); g.lineTo(230, 180); g.fill();
  g.fillStyle = "#e0453c"; g.fillRect(16, 292, 300, 10); g.fillStyle = "#888"; g.fillRect(316, 292, 180, 10);
});
const menuTex = () => ctex("cafeMenu", 512, 256, (g) => {
  g.fillStyle = "#2a2f2a"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "#c8a46a"; g.lineWidth = 10; g.strokeRect(5, 5, 502, 246);
  g.fillStyle = "#f4f0e6"; g.font = "bold 40px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.fillText("CAFE", 256, 60);
  g.font = "26px sans-serif"; g.textAlign = "left";
  ["Coffee ........ 3", "Tea ............. 2", "Croissant ...... 2", "Muffin ........... 3"].forEach((t, i) => g.fillText(t, 70, 110 + i * 36));
});
const termTex = () => ctex("sTerm2", 256, 320, (g) => {
  g.fillStyle = "#1f2a44"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#5affa0"; g.fillRect(24, 24, 208, 120);
  g.strokeStyle = "#1f2a44"; g.lineWidth = 9; for (const r of [18, 34, 50]) { g.beginPath(); g.arc(100, 84, r, -0.8, 0.8); g.stroke(); }
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { g.fillStyle = "#c9cedb"; g.fillRect(40 + x * 64, 170 + y * 46, 46, 34); }
});
const cardFloorTex = () => ctex("cardFloor", 1024, 640, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 1024, 640); gr.addColorStop(0, "#2f6fd0"); gr.addColorStop(1, "#7b5ac9"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 640);
  g.fillStyle = "rgba(255,255,255,0.12)"; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(r() * 1024, r() * 640, 30 + r() * 80, 0, Math.PI * 2); g.fill(); }
});
const chipTopTex = () => ctex("chipTop", 256, 256, (g) => {
  g.fillStyle = "#f2c230"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#a8801a"; g.lineWidth = 8;
  g.strokeRect(10, 10, 236, 236); g.beginPath(); g.moveTo(128, 10); g.lineTo(128, 246); g.moveTo(10, 90); g.lineTo(246, 90); g.moveTo(10, 166); g.lineTo(246, 166); g.stroke();
  g.fillStyle = "#e6b020"; g.fillRect(90, 100, 76, 56);
});
const skinTex = () => ctex("skinFloor", 512, 512, (g, r) => {
  g.fillStyle = "#f2c4a8"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#e0a88a"; g.lineWidth = 5;
  for (let i = 0; i < 26; i++) { g.beginPath(); const x = r() * 512, y = r() * 512; g.moveTo(x, y); g.quadraticCurveTo(x + 40, y + (r() - 0.5) * 40, x + 90, y + (r() - 0.5) * 30); g.stroke(); }
  g.fillStyle = "#e8b498"; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(r() * 512, r() * 512, 3, 0, Math.PI * 2); g.fill(); }
});
const marbleTex = () => ctex("marble", 256, 256, (g, r) => {
  g.fillStyle = "#eceae4"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "#d4cfc4"; g.lineWidth = 2; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(r() * 256, 0); g.bezierCurveTo(r() * 256, 80, r() * 256, 170, r() * 256, 256); g.stroke(); }
  g.strokeStyle = "#c8c2b6"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256);
});
const liftDoorTex = () => ctex("liftDoor", 128, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "#b8c2cc"); gr.addColorStop(0.5, "#dfe6ec"); gr.addColorStop(1, "#aab4c0"); g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
});
const concreteTex = () => ctex("concrete", 256, 256, (g, r) => {
  g.fillStyle = "#a8aab0"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(80,80,90,0.15)"; for (let i = 0; i < 80; i++) g.fillRect(r() * 256, r() * 256, 3, 3);
  g.strokeStyle = "#8e9098"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256);
});
const tentTex = () => ctex("tent", 256, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4f0e6" : "#d8323a"; g.fillRect(i * 32, 0, 32, 256); } });
const woodTex = () => ctex("woodPlank", 256, 256, (g, r) => {
  g.fillStyle = "#b07a48"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#8a5a32"; g.lineWidth = 3;
  for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke(); }
  for (let i = 0; i < 20; i++) { g.beginPath(); g.moveTo(r() * 256, r() * 256); g.lineTo(r() * 256, r() * 256); g.stroke(); }
});
const qrLabelTex = () => ctex("qrLabel", 128, 128, (g, r) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#1a1620";
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) if (r() < 0.5) g.fillRect(9 + x * 10, 9 + y * 10, 10, 10);
  for (const [cx, cy] of [[9, 9], [79, 9], [9, 79]]) { g.fillStyle = "#1a1620"; g.fillRect(cx, cy, 40, 40); g.fillStyle = "#fff"; g.fillRect(cx + 6, cy + 6, 28, 28); g.fillStyle = "#1a1620"; g.fillRect(cx + 12, cy + 12, 16, 16); }
});
const cabinWinTex = () => ctex("cabinWin", 512, 256, (g) => {
  g.fillStyle = "#eef1f6"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 4; i++) { const x = 64 + i * 128; g.fillStyle = "#c8ccd8"; g.beginPath(); g.ellipse(x, 128, 38, 58, 0, 0, Math.PI * 2); g.fill(); const gr = g.createLinearGradient(0, 80, 0, 180); gr.addColorStop(0, "#5a9ae0"); gr.addColorStop(1, "#d8ecff"); g.fillStyle = gr; g.beginPath(); g.ellipse(x, 128, 30, 50, 0, 0, Math.PI * 2); g.fill(); }
});
const seatTex = () => ctex("seatFab", 128, 128, (g) => { g.fillStyle = "#2f5aa8"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#3a6ac0"; for (let i = 0; i < 8; i++) g.fillRect(0, i * 16, 128, 6); });
const pcbTex = () => ctex("pcb", 256, 256, (g, r) => {
  g.fillStyle = "#1e7a4a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#e8c060"; g.lineWidth = 4;
  for (let i = 0; i < 20; i++) { g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 120, y); g.lineTo(x + (r() - 0.5) * 120, y + (r() - 0.5) * 120); g.stroke(); }
  g.fillStyle = "#1a1620"; g.fillRect(80, 80, 96, 96);
});

/** per-set sky gradient [horizon .. zenith] (on-screen targets); missing = the day sky */
export const SKY_OF: Partial<Record<SetName, string[]>> = {
  mwin: ["#3a3f52", "#3a3f52", "#2f3446", "#262a3a", "#202434"],
  fridgein: ["#1a2a52", "#1a2a52", "#16224a", "#121c40", "#0e1636"],
  grid: ["#0e1430", "#0e1430", "#0c1228", "#0a0f22", "#080c1c"],
  waves: ["#cfe6fa", "#b8daf6", "#9ccaf0", "#86bcec", "#6aa8e4"],
  cardin: ["#2a1a4a", "#2a1a4a", "#24164a", "#1e1242", "#180e38"],
  skin: ["#f8d8c8", "#f4ccbc", "#ecbcae", "#e4aca0", "#d89a90"],
  shaft: ["#2a2c34", "#2a2c34", "#24262e", "#1e2028", "#181a22"],
  earcup: ["#1a1626", "#1a1626", "#161222", "#120f1e", "#0e0b18"],
  qrcity: ["#cfe6fa", "#b8daf6", "#9ccaf0", "#86bcec", "#6aa8e4"],
};

/** where things are, shared with story (cameras) and cast (narrator, effect cards) */
export const LOOP = (u: number): V3 => { // fridge pipe loop, u 0..1 clockwise from bottom-left: x -8..8, y 1..7, z -4
  const L = [32, 12], per = 2 * (L[0] + L[1]); let d = (((u % 1) + 1) % 1) * per;
  if (d < 16) return [-8 + d, 1, -4]; d -= 16;
  if (d < 6) return [8, 1 + d, -4]; d -= 6;
  if (d < 16) return [8 - d, 7, -4]; d -= 16;
  return [-8, 7 - d, -4];
};
export const LIFT_Y = (t: number) => { // the lift car floor in the shaft (y), rides up during its chapter
  const a = CUE.liftUp0, b = CUE.liftUp1;
  return 14 * glide((t - a) / (b - a));
};
export const PLATFORM_Y = (t: number) => { // Otis's platform: hoisted up, rope cut, drops 0.15 m and holds
  const up = 4.5 * sm(t, CUE.otisUp0, CUE.otisUp1);
  const drop = t > CUE.otisCut ? 0.15 * sm(t, CUE.otisCut, CUE.otisCut + 0.12) : 0;
  return 0.6 + up - drop;
};
export const CAR_X = (t: number) => -30 + 9 * (t - CUE.carT0);

export function buildSets(K: Kit2) {
  // ======================= MICROWAVE INSIDE (mwin) =======================
  {
    const s = "mwin" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(16, 13).rotateX(-Math.PI / 2).translate(0, 0, -0.5), C("#8a92a4"));
    const wall = TEX("mwWall", meshTex() && rivetTex());
    b.add(B(-8, 0, -7.2, 8, 8, -7), TEX("mwWall", rivetTex()));
    b.add(B(7, 0, -7.2, 7.2, 8, 6), TEX("mwWall", rivetTex()));
    b.add(B(-8, 7.8, -7.2, 8, 8, 6), TEX("mwWall", rivetTex()));
    void wall;
    // the door: a dark mesh wall on the left (holes smaller than the waves)
    b.add(B(-8.2, 0, -7.2, -8, 8, 6), TEX("mwMesh", meshTex()));
    // magnetron + waveguide on the right wall: a copper box with fins and a glowing slot
    b.add(B(5.2, 4.2, -3.6, 7, 6.6, -1.2), C("#d88a3a"));
    for (let i = 0; i < 6; i++) b.add(B(5.0, 4.4 + i * 0.35, -3.5, 5.2, 4.55 + i * 0.35, -1.3), C("#b86a2a"));
    b.add(B(4.95, 5.0, -2.8, 5.0, 5.8, -2.0), E("#ffb03a", 2.4));
    b.add(cyl(0.12, 0.12, 2.2).rotateZ(Math.PI / 2).translate(6.0, 6.8, -2.4), C("#d88a3a"));
    // turntable glass + plate + a big slice of pizza
    b.add(cyl(5.2, 5.2, 0.2, 48).translate(0, 0.25, -1.5), C("#cfe4ee"));
    b.build(g);
    const turn = new THREE.Group(); turn.position.set(0, 0.35, -1.5); g.add(turn);
    mk(turn, cyl(3.8, 3.6, 0.22, 48), C("#f4f6fb"), 0, 0.11, 0);
    mk(turn, cyl(3.0, 3.0, 0.08, 40, ), C("#e6ecf4"), 0, 0.24, 0);
    const slice = mk(turn, new THREE.CylinderGeometry(3.0, 3.0, 0.45, 32, 1, false, 0, Math.PI / 2.4), C("#e8a050"), 0, 0.48, 0);
    mk(turn, new THREE.CylinderGeometry(2.7, 2.7, 0.06, 32, 1, false, 0.04, Math.PI / 2.4 - 0.08), TEX("mwPizza", pizzaTex()), 0, 0.72, 0);
    void slice;
    // water molecules over the pizza: O (red, minus) + two H (white, plus)
    const mols: { m: THREE.Group; ph: number; base: V3 }[] = [];
    const r = rng(41);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Group();
      mk(m, sph(0.42), C("#e0453c"), 0, 0, 0);
      for (const sgn of [-1, 1]) mk(m, sph(0.27), C("#f4f6fb"), sgn * 0.42, -0.3, 0);
      const base: V3 = [-3.5 + r() * 6.5, 1.6 + r() * 3.2, -4 + r() * 4.8];
      m.position.set(...base); g.add(m); mols.push({ m, ph: r() * 6.28, base });
    }
    // travelling waves from the magnetron across the oven
    const waves = [0, 1, 2].map((i) => {
      const w = new THREE.Mesh(waveTube(13, 0.45, 2.2, 0.07), E("#ffd23e", 1.6)); w.layers.set(NOINK);
      w.rotation.y = Math.PI; w.position.set(5, 5.4 - i * 1.6, -2.4 + i * 1.2); g.add(w); return w;
    });
    K.mover(s, (t) => {
      turn.rotation.y = t * 0.5;
      const on = t > CUE.mwWaves ? 1 : 0.25;
      for (const { m, ph, base } of mols) {
        m.rotation.z = Math.sin(t * (on > 0.5 ? 26 : 3) + ph) * (on > 0.5 ? 1.2 : 0.3);
        m.position.set(base[0] + Math.sin(t * 1.3 + ph) * 0.15, base[1] + Math.sin(t * 2 + ph) * 0.12, base[2]);
      }
      waves.forEach((w, i) => { w.position.x = 5 + ((t * 2.6 + i * 0.7) % 2.2); w.visible = t > CUE.mwMagnetron - 0.2; });
    });
  }

  // ======================= FRIDGE LOOP (fridgein) =======================
  {
    const s = "fridgein" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(30, 16).rotateX(-Math.PI / 2).translate(0, 0, -2), C("#3a4a6a"));
    // cold side (inside the fridge, left) and warm side (the kitchen, right), split by an insulated wall
    b.add(B(-14, 0, -8, -0.6, 10, -7.6), C("#a8d8f0")); b.add(B(0.6, 0, -8, 14, 10, -7.6), C("#f6c88a"));
    b.add(B(-0.6, 0, -8, 0.6, 10, -4.6), C("#eef1f6"));
    for (let y = 1; y < 10; y += 1.2) b.add(B(-14, y, -7.59, -0.6, y + 0.05, -7.55), C("#cfeaf8"));
    // the pipe loop (through the wall)
    const pipe = C("#c8d0d8");
    b.add(cyl(0.35, 0.35, 16).rotateZ(Math.PI / 2).translate(0, 1, -4), pipe);
    b.add(cyl(0.35, 0.35, 16).rotateZ(Math.PI / 2).translate(0, 7, -4), pipe);
    b.add(cyl(0.35, 0.35, 6).translate(-8, 4, -4), pipe); b.add(cyl(0.35, 0.35, 6).translate(8, 4, -4), pipe);
    for (const [x, y] of [[-8, 1], [8, 1], [8, 7], [-8, 7]]) b.add(sph(0.4), pipe, new THREE.Matrix4().makeTranslation(x, y, -4));
    // evaporator coil (frosty, inside) zig-zags on the bottom-left run
    for (let i = 0; i < 7; i++) b.add(new THREE.TorusGeometry(0.55, 0.16, 8, 20, Math.PI).rotateZ(i % 2 ? Math.PI : 0).translate(-7 + i * 1.0, 1 + (i % 2 ? -0.5 : 0.5), -3.6), C("#dff4ff"));
    // condenser coil (hot, kitchen side) on the top-right run
    for (let i = 0; i < 7; i++) b.add(new THREE.TorusGeometry(0.55, 0.16, 8, 20, Math.PI).rotateZ(i % 2 ? Math.PI : 0).translate(1.5 + i * 1.0, 7 + (i % 2 ? -0.5 : 0.5), -3.6), C("#f08a5a"));
    // the compressor: a big black drum with a motor bump, bottom-right
    b.add(cyl(1.6, 1.6, 2.4, 32).translate(5, 1.7, -4), C("#2a2a36"));
    b.add(sph(1.6, 32).scale(1, 0.4, 1).translate(5, 2.9, -4), C("#2a2a36"));
    b.add(B(3.2, 0, -5.4, 6.8, 0.4, -2.6), C("#4a4a5a"));
    // the expansion valve: a narrow brass neck on the top-left run
    b.add(cyl(0.5, 0.5, 1.0).rotateZ(Math.PI / 2).translate(-4.5, 7, -4), C("#d8a840"));
    b.add(cyl(0.14, 0.14, 1.4).rotateZ(Math.PI / 2).translate(-4.5, 7, -4), C("#a87820"));
    b.build(g);
    const bubbles = Array.from({ length: 22 }, (_, i) => ({ m: mk(g, sph(0.3, 14), lam("bub" + i, () => ({ color: "#7fd0ff" })), 0, 0, 0, false), u0: i / 22 }));
    const cold = new THREE.Color("#7fd0ff"), hot = new THREE.Color("#ff7a3a");
    K.mover(s, (t) => {
      for (const { m, u0 } of bubbles) {
        const u = (u0 + t * 0.045) % 1, p = LOOP(u);
        m.position.set(p[0], p[1], p[2] + 0.45);
        // colour: cold along the bottom (evaporator), heats in the compressor (u ~ .45), cools after the condenser, cold after the valve
        const k = u < 0.4 ? 0 : u < 0.5 ? (u - 0.4) / 0.1 : u < 0.62 ? 1 : u < 0.78 ? 1 - (u - 0.62) / 0.16 * 0.6 : u < 0.85 ? 0.4 - (u - 0.78) / 0.07 * 0.4 : 0;
        (m.material as THREE.MeshLambertMaterial).color.copy(cold).lerp(hot, k);
        m.scale.setScalar(u < 0.4 ? 1.15 : 0.85);
      }
    });
  }

  // ======================= SNOWY BUS STOP (busstop) =======================
  {
    const s = "busstop" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2).translate(0, 0, -10), TEX("snowGround", snowTex()));
    b.add(new THREE.PlaneGeometry(80, 7).rotateX(-Math.PI / 2).translate(0, 0.01, 4.5), C("#6a6f80"));
    for (let x = -36; x < 40; x += 6) b.add(B(x, 0.011, 4.4, x + 3, 0.02, 4.6), C("#f4f6fb"));
    b.add(B(-40, 0, 0.6, 40, 0.15, 1.0), C("#d8dde6"));
    // the shelter: posts, back panel, roof (with snow), bench, timetable
    for (const x of [-2.2, 2.2]) b.add(B(x - 0.05, 0, -1.6, x + 0.05, 2.5, -1.5), C("#3a3f52"));
    b.add(B(-2.2, 0.3, -1.62, 2.2, 2.4, -1.58), C("#bfe0f0"));
    b.add(B(-2.4, 2.5, -2.0, 2.4, 2.62, 0.4), C("#3a3f52")); b.add(B(-2.4, 2.62, -2.0, 2.4, 2.8, 0.4), C("#f4f8ff"));
    b.add(B(-1.6, 0.45, -1.5, 1.2, 0.52, -1.1), C("#c8643a"));
    for (const x of [-1.4, 1.0]) b.add(B(x, 0, -1.4, x + 0.06, 0.45, -1.2), C("#3a3f52"));
    b.add(B(2.4, 0, -0.1, 2.5, 2.6, 0.0), C("#3a3f52")); b.add(B(2.2, 2.1, -0.05, 2.8, 2.6, 0.05), C("#2f6fd0"));
    // street buildings with snowy roofs
    const fac = [["a", "#e8a07a", "#7fb8e8"], ["b", "#9ab8e0", "#dff0ff"], ["c", "#f2d08a", "#8fc8f0"]] as const;
    for (let i = 0; i < 7; i++) { const f = fac[i % 3], x = -24 + i * 8; b.add(B(x, 0, -14, x + 7, 9 + (i % 3) * 3, -8), TEX("fac2" + f[0], facadeTex(f[0], f[1], f[2]))); b.add(B(x - 0.2, 9 + (i % 3) * 3, -14.2, x + 7.2, 9.4 + (i % 3) * 3, -7.8), C("#f4f8ff")); }
    // snowy trees
    for (const x of [-6, 6, 10]) { b.add(cyl(0.15, 0.2, 1.4, 8).translate(x, 0.7, -4), C("#6a4a30")); b.add(new THREE.ConeGeometry(1.2, 2.6, 12).translate(x, 2.6, -4), C("#3a8a5a")); b.add(new THREE.ConeGeometry(0.9, 1.0, 12).translate(x, 3.6, -4), C("#f4f8ff")); }
    b.build(g);
  }

  // ======================= TOUCHSCREEN GRID (grid) =======================
  {
    const s = "grid" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2).translate(0, 0, -6), C("#141a3a"));
    for (let i = -10; i <= 10; i++) {
      b.add(B(i * 1.5 - 0.05, 0, -26, i * 1.5 + 0.05, 0.06, 8), E("#3ad8ff", 1.2));
      b.add(B(-16, 0, i * 1.5 - 6 - 0.05, 16, 0.07, i * 1.5 - 6 + 0.05), E("#ff5ad8", 1.1));
    }
    // the glass above: a translucent-looking ceiling strip far up (just a pale frame so it reads as "under the glass")
    b.add(B(-16, 9, -26, 16, 9.15, 8), C("#cfe8f8"));
    b.build(g);
    const dots: THREE.Mesh[] = [];
    for (let i = -6; i <= 6; i++) for (let j = -6; j <= 2; j++) dots.push(mk(g, B(-0.16, 0, -0.16, 0.16, 0.12, 0.16), E("#ffffff", 1.0), i * 1.5, 0, j * 1.5 - 6, false));
    const finger = new THREE.Group(); g.add(finger);
    mk(finger, sph(2.2, 32).scale(1, 1.5, 1), C("#f2c0a0"), 0, 0, 0);
    mk(finger, sph(1.2, 24).scale(1, 0.4, 1.2).translate(0, 1.6, 1.1), C("#fbe0d4"));
    const scan = mk(g, B(-16, 0, -0.1, 16, 0.1, 0.1), E("#ffffff", 1.8), 0, 0.05, 0, false);
    K.mover(s, (t) => {
      const dn = sm(t, CUE.gridFinger0, CUE.gridFinger0 + 1.2) * (1 - sm(t, CUE.gridFinger1, CUE.gridFinger1 + 0.8));
      finger.position.set(1.5, 14 - 9.2 * dn, -6);
      finger.visible = dn > 0.01;
      for (const d of dots) {
        const dist = Math.hypot(d.position.x - 1.5, d.position.z + 6);
        const k = dn * Math.max(0, 1 - dist / 3.2);
        (d.material as THREE.MeshBasicMaterial) = d.material as THREE.MeshBasicMaterial;
        d.scale.set(1 + k * 2, 1 + k * 6, 1 + k * 2);
      }
      scan.position.z = -15 + ((t * 7) % 19);
    });
  }

  // ======================= WI-FI WAVE (waves) =======================
  {
    const s = "waves" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), C("#e6f2fb"));
    for (let i = 0; i < 16; i++) { const a = i * 0.9, R = 18 + (i % 4) * 6; b.add(sph(2 + (i % 3), 16).scale(1.6, 0.6, 1).translate(Math.cos(a) * R, 0.4, -12 - Math.abs(Math.sin(a)) * R * 0.6), C("#ffffff")); }
    // giant router (left) and giant laptop (right)
    b.add(B(-13, 0, -3, -8, 1.0, 1), C("#2a2a36"));
    for (const [x, r] of [[-12, 0.2], [-10.5, 0], [-9, -0.2]] as const) b.add(cyl(0.12, 0.16, 4.5, 10).rotateZ(r).translate(x - r * 2, 3.2, -2.4), C("#2a2a36"));
    for (let i = 0; i < 4; i++) b.add(sph(0.14), E("#5aff8a", 2.2), new THREE.Matrix4().makeTranslation(-12 + i * 0.6, 0.6, 1.02));
    b.add(B(8, 0, -2.5, 14, 0.35, 2), C("#c8d0d8"));
    const scr = new THREE.Matrix4().makeRotationX(-0.25).setPosition(11, 0.3, -2.5);
    b.add(B(-3, 0, -0.15, 3, 4, 0), C("#c8d0d8"), scr);
    b.add(new THREE.PlaneGeometry(5.6, 3.5).translate(0, 2.05, 0.01), TEX("laptopScreen", laptopTex()), scr);
    // the dead-zone row (far side): a brick wall, a fish tank (water), a metal sheet
    b.add(B(-2, 0, -21, -1.4, 6, -13), TEX("brick2", brickTex()));
    b.add(B(4, 0, -21, 5.2, 5, -13), C("#5ab8e8")); b.add(B(3.9, 5, -21.1, 5.3, 5.2, -12.9), C("#3a3f52"));
    b.add(B(10, 0, -21, 10.2, 6, -13), C("#b8c2cc"));
    b.build(g);
    const wave = new THREE.Mesh(waveTube(19, 0.7, 2.4, 0.16), E("#ffd23e", 1.5)); wave.layers.set(NOINK); g.add(wave);
    const segs = [[-14, 5.6, 0.75], [-1.4, 4.6, 0.45], [5.2, 4.6, 0.2], [10.2, 4, 0.05]].map(([x0, len, amp]) => {
      const w = new THREE.Mesh(waveTube(len, amp, 2.4, 0.12), E("#ffd23e", 1.4)); w.layers.set(NOINK); w.userData.x0 = x0; g.add(w); return w;
    });
    const packets = Array.from({ length: 6 }, (_, i) => {
      const p = new THREE.Group(); mk(p, B(-0.45, -0.3, -0.05, 0.45, 0.3, 0.05), C("#f4f6fb"), 0, 0, 0); mk(p, B(-0.12, -0.12, 0.05, 0.12, 0.12, 0.08), C("#e0453c"), 0, 0, 0);
      p.userData.k = i; g.add(p); return p;
    });
    K.mover(s, (t) => {
      wave.position.set(-11 - ((t * 3) % 2.4), 2.6, -1);
      segs.forEach((w) => w.position.set(w.userData.x0 - ((t * 3) % 2.4), 2.4, -17));
      for (const p of packets) { const u = ((t * 0.16 + p.userData.k / 6) % 1); const x = -9 + u * 18; p.position.set(x, 2.6 + 0.7 * Math.sin(((x + 11 + ((t * 3) % 2.4)) / 2.4) * Math.PI * 2) + 0.55, -1); p.visible = t > CUE.wifiPackets; }
    });
  }

  // ======================= AIRPORT + ROAD (airport) =======================
  {
    const s = "airport" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(400, 300).rotateX(-Math.PI / 2).translate(0, -0.02, -120), C("#8cc46a"));
    b.add(new THREE.PlaneGeometry(400, 40).rotateX(-Math.PI / 2).translate(0, 0, -60), C("#5a5f70"));
    for (let x = -190; x < 200; x += 16) b.add(B(x, 0.01, -60.3, x + 8, 0.02, -59.7), C("#f4f6fb"));
    // terminal: floor, window wall (frames only), seats
    b.add(new THREE.PlaneGeometry(30, 14).rotateX(-Math.PI / 2).translate(0, 0.03, 0), C("#d8dce4"));
    for (let x = -15; x <= 15; x += 2.5) b.add(B(x - 0.08, 0, -6.1, x + 0.08, 6, -5.9), C("#3a3f52"));
    b.add(B(-15, 0, -6.1, 15, 0.5, -5.9), C("#3a3f52")); b.add(B(-15, 5.9, -6.2, 15, 6.4, 6), C("#eef1f6"));
    b.add(B(-15, 3.0, -6.08, 15, 3.1, -5.92), C("#3a3f52"));
    for (let i = 0; i < 6; i++) { const x = -9 + i * 1.0; b.add(B(x, 0.4, 1.5, x + 0.9, 0.48, 2.1), C("#2f6fd0")); b.add(B(x, 0.48, 2.0, x + 0.9, 1.0, 2.1), C("#2f6fd0")); }
    b.add(B(-9.1, 0, 1.5, 3, 0.4, 2.1), C("#9aa4b4"));
    // the road in front (x +60 area) for the car window bit
    b.add(new THREE.PlaneGeometry(200, 7).rotateX(-Math.PI / 2).translate(60, 0.03, 20), C("#6a6f80"));
    for (let x = -40; x < 160; x += 6) b.add(B(x, 0.04, 19.9, x + 3, 0.05, 20.1), C("#f4f6fb"));
    for (let i = 0; i < 12; i++) b.add(cyl(1.4, 1.4, 4, 10).translate(-30 + i * 16, 2, 28), C(i % 2 ? "#4caf50" : "#62ae4c"));
    b.build(g);
    // the big jet: takes off along the runway
    const jet = new THREE.Group(); g.add(jet);
    mk(jet, cyl(2.4, 2.4, 40, 24).rotateZ(Math.PI / 2), C("#f4f6fb"));
    mk(jet, sph(2.4, 24).scale(2.2, 1, 1).translate(20, 0, 0), C("#f4f6fb"));
    mk(jet, new THREE.ConeGeometry(2.4, 9, 24).rotateZ(Math.PI / 2).translate(-24.5, 0.4, 0), C("#f4f6fb"));
    mk(jet, B(-4, -0.6, -18, 6, -0.1, 18), C("#e0453c"));
    mk(jet, B(-25, 0, -7, -20, 0.4, 7), C("#e0453c"));
    mk(jet, B(-26, 0.5, -0.3, -20, 9, 0.3), C("#3f6fb5"));
    for (const z of [-8, 8]) mk(jet, cyl(1.2, 1.0, 5, 16).rotateZ(Math.PI / 2).translate(2, -1.6, z), C("#c8d0d8"));
    mk(jet, B(10, 0.6, -2.42, 16, 1.6, 2.42), C("#7fd8ff"));
    // the car (red) with the narrator's window open
    const car = new THREE.Group(); g.add(car);
    mk(car, B(-2.2, 0.35, -0.9, 2.2, 1.05, 0.9), C("#d8323a"));
    mk(car, B(-1.3, 1.05, -0.85, 1.0, 1.55, 0.85), C("#d8323a"));
    mk(car, B(-1.2, 1.08, 0.86, 0.9, 1.5, 0.88), C("#9fd0f0"));
    mk(car, B(-0.15, 1.08, 0.87, 0.9, 1.5, 0.9), C("#2a2f45")); // the open window (dark)
    for (const [x, z] of [[-1.4, -0.9], [1.4, -0.9], [-1.4, 0.9], [1.4, 0.9]]) mk(car, cyl(0.36, 0.36, 0.25, 16).rotateX(Math.PI / 2).translate(x, 0.36, z), C("#2a2a36"));
    K.mover(s, (t) => {
      const u = t - CUE.jetRoll;
      const x = u < 0 ? -60 : -60 + 6 * u * u;
      jet.position.set(x, 3.4 + Math.max(0, x - 20) * 0.18, -60); jet.rotation.z = Math.min(0.18, Math.max(0, x - 20) * 0.004);
      car.position.set(CAR_X(t), 0, 20);
    });
  }

  // ======================= THE WING IN THE SKY (wing) =======================
  {
    const s = "wing" as const, g = K.G(s);
    for (let i = 0; i < 18; i++) { const r = rng(i + 5); mk(g, sph(4 + r() * 5, 16).scale(1.8, 0.7, 1), C("#ffffff"), -80 + r() * 160, -30 + r() * 20, -60 - r() * 60, false); }
    // airfoil: rounded nose, flat-ish bottom, thin trailing edge; chord 10 along x, span 16 along z, 6 deg nose-up
    const sh = new THREE.Shape();
    const top = (x: number) => 1.1 * Math.sqrt(Math.max(0, x)) * (1 - x) * 1.6, bot = (x: number) => -0.35 * Math.sqrt(Math.max(0, x)) * (1 - x) * 1.6;
    sh.moveTo(0, 0); for (let i = 1; i <= 40; i++) { const x = i / 40; sh.lineTo(x * 10, top(x) * 1.4); }
    for (let i = 39; i >= 0; i--) { const x = i / 40; sh.lineTo(x * 10, bot(x) * 1.4); }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 16, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -8);
    const wing = mk(g, geo, C("#e6ecf4"), -5, 0, -6); wing.rotation.z = 0.1;
    mk(g, B(-5.2, -0.05, 1.9, 5, 0.15, 2.05), C("#e0453c"));
    // streamlines: over the top (fast) and under (slower), both turned DOWN behind the wing
    const line = (y0: number, over: boolean) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 40; i++) {
        const x = -16 + i * 0.8;
        let y = y0;
        if (x > -6 && x < 6) { const u = (x + 5) / 10; y = y0 + (over ? 1.4 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, u)))) : -0.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, u)))); }
        if (x >= 5) y = y0 - (x - 5) * 0.32 + (over ? 0.6 : 0);
        pts.push(new THREE.Vector3(x, y, 0));
      }
      return new THREE.CatmullRomCurve3(pts);
    };
    const curves = [[2.0, true, 1.5], [3.2, true, -2.5], [-1.4, false, 0.5], [-2.6, false, -3.5]] as const;
    const dashes: { m: THREE.Mesh; c: THREE.Curve<THREE.Vector3>; z: number; k: number; fast: boolean }[] = [];
    for (const [y0, over, z] of curves) {
      const c = line(y0, over);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(c, 120, 0.05, 6, false), E(over ? "#7fd8ff" : "#ffb0c8", 1.1)); tube.position.z = z - 6; tube.layers.set(NOINK); g.add(tube);
      for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(sph(0.2, 10).scale(2.2, 0.8, 0.8), E("#ffffff", 1.6)); m.layers.set(NOINK); g.add(m); dashes.push({ m, c, z: z - 6, k, fast: over }); }
    }
    K.mover(s, (t) => {
      for (const d of dashes) { const u = ((t * (d.fast ? 0.32 : 0.24) + d.k / 6) % 1); const p = d.c.getPointAt(u); d.m.position.set(p.x, p.y, d.z); }
    });
  }

  // ======================= CAFE (cafe) =======================
  {
    const s = "cafe" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(14, 12).rotateX(-Math.PI / 2).translate(0, 0, -1), TEX("woodPlank", woodTex()));
    b.add(B(-7, 0, -6.2, 7, 3.4, -6), C("#e8c89a")); b.add(B(-7.2, 0, -6.2, -7, 3.4, 4), C("#d8b88a")); b.add(B(7, 0, -6.2, 7.2, 3.4, 4), C("#d8b88a"));
    b.add(new THREE.PlaneGeometry(3, 1.5).translate(0, 2.4, -5.98), TEX("cafeMenu", menuTex()));
    // counter with coffee machine, pastry case, terminal
    b.add(B(-4, 0, -3.4, 4, 1.0, -2.6), C("#6a4a3a")); b.add(B(-4.1, 1.0, -3.45, 4.1, 1.06, -2.55), C("#f4efe4"));
    b.add(B(-3.4, 1.06, -3.35, -2.2, 1.7, -2.8), C("#c8d0d8")); b.add(B(-3.2, 1.2, -2.8, -2.4, 1.3, -2.7), C("#2a2a36"));
    b.add(B(-1.4, 1.06, -3.3, 0.6, 1.5, -2.65), C("#d8eef8")); for (let i = 0; i < 5; i++) b.add(sph(0.1, 12).scale(1.4, 0.7, 1).translate(-1.2 + i * 0.4, 1.15, -2.95), C("#e8a050"));
    const tm = new THREE.Matrix4().makeRotationX(-0.4).setPosition(1.6, 1.2, -2.75);
    b.add(B(-0.1, -0.15, -0.04, 0.1, 0.15, 0.04), C("#3a3f52"), tm);
    b.add(new THREE.PlaneGeometry(0.18, 0.22).translate(0, 0.02, 0.041), TEX("sTerm2", termTex()), tm);
    // two tables with chairs; a QR stand on the front one
    for (const [x, z] of [[-3, 1.0], [2.6, 1.4]]) {
      b.add(cyl(0.6, 0.6, 0.05, 28).translate(x, 0.75, z), C("#f4efe4")); b.add(cyl(0.05, 0.05, 0.75, 8).translate(x, 0.375, z), C("#3a3f52"));
      for (const s2 of [-1, 1]) { b.add(B(x + s2 * 0.9 - 0.22, 0.45, z - 0.22, x + s2 * 0.9 + 0.22, 0.5, z + 0.22), C("#c8643a")); b.add(B(x + s2 * 0.9 + s2 * 0.2 - 0.03, 0.5, z - 0.22, x + s2 * 0.9 + s2 * 0.2 + 0.03, 1.0, z + 0.22), C("#c8643a")); for (const dx of [-0.18, 0.18]) for (const dz of [-0.18, 0.18]) b.add(B(x + s2 * 0.9 + dx - 0.02, 0, z + dz - 0.02, x + s2 * 0.9 + dx + 0.02, 0.45, z + dz + 0.02), C("#3a3f52")); }
    }
    const qm = new THREE.Matrix4().makeRotationX(-0.25).setPosition(2.6, 0.78, 1.3);
    b.add(B(-0.1, 0, -0.01, 0.1, 0.22, 0.01), C("#3a3f52"), qm);
    b.add(new THREE.PlaneGeometry(0.17, 0.17).translate(0, 0.12, 0.012), TEX("qrLabel", qrLabelTex()), qm);
    b.add(cyl(0.05, 0.04, 0.1, 14).translate(-3.2, 0.82, 0.9), C("#f4f6fb"));
    // pendant lamps
    for (const x of [-3, 0, 3]) { b.add(cyl(0.01, 0.01, 0.9, 6).translate(x, 2.95, -1), C("#2a2f45")); b.add(new THREE.ConeGeometry(0.25, 0.22, 18, 1, true).translate(x, 2.4, -1), C("#2fa89a")); }
    b.build(g);
  }

  // ======================= INSIDE THE CARD (cardin) =======================
  {
    const s = "cardin" as const, g = K.G(s), b = new Batch();
    b.add(B(-15, -0.6, -16, 15, 0, 3), TEX("cardFloor", cardFloorTex()));
    // the copper coil: three loops of flat copper strip near the edge
    const cu = C("#e0904a");
    for (let k = 0; k < 3; k++) { const x0 = -13 + k * 0.9, x1 = 13 - k * 0.9, z0 = -14 + k * 0.9, z1 = 1 - k * 0.9;
      b.add(B(x0, 0, z0, x1, 0.25, z0 + 0.45), cu); b.add(B(x0, 0, z1 - 0.45, x1, 0.25, z1), cu); b.add(B(x0, 0, z0, x0 + 0.45, 0.25, z1), cu); b.add(B(x1 - 0.45, 0, z0, x1, 0.25, z1), cu); }
    // the chip: a golden building with its contact plate on top, wires to the coil
    b.add(B(-2.4, 0, -8.5, 2.4, 2.2, -4.5), C("#2a2a36"));
    b.add(new THREE.PlaneGeometry(4.6, 3.8).rotateX(-Math.PI / 2).translate(0, 2.21, -6.5), TEX("chipTop", chipTopTex()));
    b.add(B(2.4, 0.05, -6.7, 11.2, 0.2, -6.3), cu); b.add(B(-11.2, 0.05, -6.7, -2.4, 0.2, -6.3), cu);
    b.build(g);
    const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(9, 0.12, 8, 64).rotateX(Math.PI / 2), E("#5ae8ff", 1.6)); m.layers.set(NOINK); g.add(m); return m; });
    const sparks = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(sph(0.22, 10), E("#ffe36a", 2.4)); m.layers.set(NOINK); m.userData.k = i; g.add(m); return m; });
    const glowChip = mk(g, B(-2.45, 2.2, -8.55, 2.45, 2.3, -4.45), E("#ffe36a", 1.8), 0, 0, 0, false);
    K.mover(s, (t) => {
      const on = t > CUE.cardField;
      rings.forEach((m, i) => { const u = ((t * 0.35 + i / 3) % 1); m.position.set(0, -4 + u * 12, -6.5); m.scale.setScalar(0.7 + u * 0.4); m.visible = on; });
      const live = t > CUE.cardCurrent;
      for (const m of sparks) { const u = ((t * 0.12 + m.userData.k / 16) % 1); const per = 2 * (26 + 15); let d = u * per; let x = -12.8, z = -13.8;
        if (d < 26) x += d; else if ((d -= 26) < 15) { x = 13.2; z += d; } else if ((d -= 15) < 26) { x = 13.2 - d; z = 1.2; } else { d -= 26; z = 1.2 - d; }
        m.position.set(x, 0.4, z); m.visible = live; }
      glowChip.visible = t > CUE.cardChip;
    });
  }

  // ======================= SKIN + GREASE + VIRUS (skin) =======================
  {
    const s = "skin" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(80, 50).rotateX(-Math.PI / 2).translate(10, 0, -10), TEX("skinFloor", skinTex()));
    const r = rng(77);
    for (let i = 0; i < 40; i++) b.add(sph(1 + r() * 1.5, 14).scale(1, 0.25, 1).translate(-20 + r() * 60, 0, -30 + r() * 26), C("#f0bca0"));
    for (let i = 0; i < 10; i++) b.add(sph(0.5 + r() * 0.6, 14).translate(-12 + r() * 30, 0.4, -14 + r() * 8), C("#9fd8f8"));
    b.build(g);
    const blob = mk(g, sph(1, 40), C("#f2c230"), 0, 1.6, -6); blob.scale.set(4, 1.8, 3.4);
    const specks = Array.from({ length: 8 }, (_, i) => mk(blob, sph(0.08, 8), C("#6a4a30"), Math.cos(i) * 0.8, 0.5, Math.sin(i) * 0.8));
    void specks;
    // the virus with its fatty coat (spot at x +24)
    const virus = new THREE.Group(); virus.position.set(24, 3, -6); g.add(virus);
    mk(virus, sph(1.8, 32), C("#7b5ac9"), 0, 0, 0);
    for (let i = 0; i < 26; i++) { const d = new THREE.Vector3(Math.sin(i * 2.4) * Math.cos(i * 1.1), Math.cos(i * 2.4), Math.sin(i * 2.4) * Math.sin(i * 1.1)).normalize();
      const sp = mk(virus, cyl(0.06, 0.12, 0.9, 8), C("#e0453c"), d.x * 2.4, d.y * 2.4, d.z * 2.4); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); mk(virus, sph(0.18, 10), C("#e0453c"), d.x * 2.85, d.y * 2.85, d.z * 2.85); }
    const coat = Array.from({ length: 8 }, (_, i) => { const m = mk(virus, new THREE.SphereGeometry(2.05, 20, 12, (i / 8) * Math.PI * 2, Math.PI / 4 - 0.04), C("#f2c230")); m.userData.a = (i / 8 + 1 / 16) * Math.PI * 2; return m; });
    K.mover(s, (t) => {
      const wrap = sm(t, CUE.soapBall, CUE.soapBall + 2.0), away = sm(t, CUE.soapRinse, CUE.soapRinse + 2.5);
      blob.scale.set(4 - 1.8 * wrap, 1.8 + 0.6 * wrap, 3.4 - 1.2 * wrap);
      blob.position.set(0 + away * 14, 1.6 + wrap * 0.6 + away * 1.5, -6 - away * 4);
      virus.rotation.y = t * 0.3;
      const pry = sm(t, CUE.virusPry, CUE.virusPry + 1.4);
      for (const m of coat) { const a = m.userData.a; m.position.set(Math.cos(a) * pry * 1.4, Math.sin(a * 2) * pry * 0.4, -Math.sin(a) * pry * 1.4); m.rotation.z = pry * 0.4 * Math.cos(a); }
    });
  }

  // ======================= LIFT LOBBY (lobby) =======================
  {
    const s = "lobby" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(16, 12).rotateX(-Math.PI / 2).translate(0, 0, -1), TEX("marble", marbleTex()));
    b.add(B(-8, 0, -5.2, 8, 4, -5), C("#e8dcc4")); b.add(B(-8.2, 0, -5.2, -8, 4, 4), C("#d8ccb4"));
    for (const x0 of [-2.4, 1.2]) {
      b.add(B(x0 - 0.15, 0, -5.0, x0 + 1.35, 2.35, -4.9), C("#b8a070"));
      b.add(new THREE.PlaneGeometry(0.6, 2.1).translate(x0 + 0.3, 1.05, -4.88), TEX("liftDoor", liftDoorTex()));
      b.add(new THREE.PlaneGeometry(0.6, 2.1).translate(x0 + 0.9, 1.05, -4.88), TEX("liftDoor", liftDoorTex()));
      b.add(B(x0 + 0.598, 0, -4.88, x0 + 0.602, 2.1, -4.87), C("#3a3f52"));
      b.add(B(x0 + 0.35, 2.45, -4.98, x0 + 0.85, 2.7, -4.9), C("#1f2a44"));
    }
    b.add(B(0.0, 1.0, -4.98, 0.2, 1.4, -4.9), C("#c8d0d8"));
    b.add(B(-6.5, 0, -2, -4.5, 1.1, -0.8), C("#6a4a3a")); b.add(B(-6.6, 1.1, -2.05, -4.4, 1.15, -0.75), C("#f4efe4"));
    b.add(cyl(0.3, 0.22, 0.6, 14).translate(5.5, 0.3, -3.5), C("#c8643a"));
    for (let i = 0; i < 6; i++) b.add(sph(0.35, 10).scale(0.6, 1.5, 0.6).translate(5.5 + Math.cos(i) * 0.2, 1.1 + (i % 3) * 0.25, -3.5 + Math.sin(i) * 0.2), C("#4caf50"));
    b.build(g);
    const lamps = [-1.65, 1.95].map((x) => mk(g, B(-0.06, -0.06, 0, 0.06, 0.06, 0.02), E("#ff8a3a", 1.8), x, 2.58, -4.89, false));
    K.mover(s, (t) => { lamps.forEach((l, i) => { l.visible = Math.floor(t * 1.5 + i) % 2 === 0; }); });
  }

  // ======================= LIFT SHAFT (shaft) =======================
  {
    const s = "shaft" as const, g = K.G(s), b = new Batch();
    const con = TEX("concrete", concreteTex());
    b.add(B(-4, -1, -3.2, 4, 24, -3), con); b.add(B(-4.2, -1, -3.2, -4, 24, 3), con); b.add(B(4, -1, -3.2, 4.2, 24, 3), con);
    b.add(new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2).translate(0, -1, 0), con);
    for (const x of [-1.35, 1.35]) b.add(B(x - 0.06, -1, -1.0, x + 0.06, 24, -0.88), C("#5a5f70"));
    for (const x of [2.6, 3.4]) b.add(B(x - 0.05, -1, -2.4, x + 0.05, 24, -2.3), C("#5a5f70"));
    // the machine room: sheave wheel on top
    b.add(cyl(1.2, 1.2, 0.35, 32).rotateX(Math.PI / 2).translate(1.5, 22.2, -1.2), C("#3a3f52"));
    b.add(B(-4, 23.3, -3.2, 4, 24, 3), C("#8e9098"));
    b.add(cyl(0.4, 0.4, 0.15, 20).rotateX(Math.PI / 2).translate(-2.8, 22.8, -2.0), C("#e0453c")); // governor
    b.build(g);
    const car = new THREE.Group(); g.add(car);
    mk(car, B(-1.25, 0, -1.6, 1.25, 0.15, 0.9), C("#5a5f70"));
    mk(car, B(-1.25, 0.15, -1.6, -1.15, 2.5, 0.9), C("#c8d0d8")); mk(car, B(1.15, 0.15, -1.6, 1.25, 2.5, 0.9), C("#c8d0d8"));
    mk(car, B(-1.25, 0.15, -1.6, 1.25, 2.5, -1.5), C("#e8dcc4"));
    mk(car, B(-1.25, 2.5, -1.6, 1.25, 2.65, 0.9), C("#5a5f70"));
    mk(car, B(-0.4, 2.65, -0.8, 0.4, 2.85, -0.4), C("#3a3f52"));
    const cw = mk(g, B(-0.45, 0, -0.25, 0.45, 2.2, 0.25), C("#4a4a5a"), 3.0, 10, -2.35);
    for (let i = 0; i < 5; i++) mk(cw, B(-0.47, 0.2 + i * 0.4, -0.27, 0.47, 0.24 + i * 0.4, 0.27), C("#2a2a36"), 0, 0, 0);
    const cables = [-0.15, 0, 0.15].map((dx) => mk(g, cyl(0.03, 0.03, 1, 6), C("#2a2a36"), 0, 0, 0, false));
    const cwCables = [-0.12, 0.12].map(() => mk(g, cyl(0.03, 0.03, 1, 6), C("#2a2a36"), 0, 0, 0, false));
    K.mover(s, (t) => {
      const y = LIFT_Y(t); car.position.set(0, y, 0);
      const cy = 18 - y; cw.position.y = cy;
      cables.forEach((c, i) => { const top = 22.2, bot = y + 2.85, h = top - bot; c.scale.set(1, h, 1); c.position.set(0.3 + (i - 1) * 0.15, bot + h / 2, -0.6); });
      cwCables.forEach((c, i) => { const top = 22.2, bot = cy + 2.2, h = top - bot; c.scale.set(1, h, 1); c.position.set(2.9 + i * 0.2, bot + h / 2, -2.35); });
    });
  }

  // ======================= 1854 FAIR (fair) =======================
  {
    const s = "fair" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(120, 90).rotateX(-Math.PI / 2).translate(0, 0, -20), C("#7ab85a"));
    b.add(new THREE.PlaneGeometry(10, 30).rotateX(-Math.PI / 2).translate(0, 0.01, -2), C("#c8a878"));
    // striped tents and bunting
    for (const [x, z] of [[-14, -16], [13, -18], [-26, -24]]) { b.add(cyl(4, 4, 3, 16).translate(x, 1.5, z), TEX("tent", tentTex())); b.add(new THREE.ConeGeometry(4.4, 3, 16).translate(x, 4.5, z), C("#d8323a")); }
    // a glass-and-iron hall (the Crystal Palace) far behind
    b.add(B(-30, 0, -50, 30, 14, -40), C("#cfe8f4")); b.add(new THREE.CylinderGeometry(9, 9, 60, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, 14, -45), C("#b8d8ec"));
    for (let x = -30; x <= 30; x += 3) b.add(B(x - 0.1, 0, -40.1, x + 0.1, 14, -39.9), C("#7a8490"));
    // the hoist tower: four posts, a crossbeam, a pulley
    for (const [x, z] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) b.add(B(x - 0.12, 0, z - 0.12, x + 0.12, 9, z + 0.12), C("#8a5a32"));
    b.add(B(-1.6, 9, -1.6, 1.6, 9.3, 1.6), C("#6a4a30"));
    b.add(cyl(0.35, 0.35, 0.2, 20).rotateX(Math.PI / 2).translate(0, 8.7, 0), C("#3a3f52"));
    for (let i = 0; i < 14; i++) b.add(new THREE.ConeGeometry(0.25, 0.5, 3).rotateZ(Math.PI).translate(-6 + i * 0.9, 6.6 - Math.sin((i / 13) * Math.PI) * 0.8, -6), C(["#e0453c", "#f2c230", "#3f8fe8"][i % 3]));
    b.build(g);
    const plat = new THREE.Group(); g.add(plat);
    mk(plat, B(-1.25, -0.2, -1.25, 1.25, 0, 1.25), TEX("woodPlank", woodTex()));
    for (const x of [-1.2, 1.2]) mk(plat, B(x - 0.04, 0, -1.2, x + 0.04, 1.0, 1.2), C("#6a4a30"));
    const rope = mk(g, cyl(0.035, 0.035, 1, 8), C("#c8a878"), 0, 0, 0, false);
    const ropeEnd = mk(g, cyl(0.035, 0.035, 1, 8), C("#c8a878"), 0, 0, 0, false);
    K.mover(s, (t) => {
      const y = PLATFORM_Y(t); plat.position.set(0, y, 0);
      const cut = t > CUE.otisCut;
      const top = 8.7, bot = y + 1.0;
      if (!cut) { rope.visible = true; rope.scale.set(1, top - bot, 1); rope.position.set(0, (top + bot) / 2, 0); ropeEnd.visible = false; }
      else { const fall = Math.min(3, (t - CUE.otisCut) * 6); rope.visible = true; const h = 2.4; rope.scale.set(1, h, 1); rope.position.set(0, top - h / 2, 0);
        ropeEnd.visible = true; const h2 = Math.max(0.2, top - 2.6 - bot); ropeEnd.scale.set(1, h2, 1); ropeEnd.position.set(0.15 * fall, bot + h2 / 2 - fall * 0.3, 0); }
    });
  }

  // ======================= QR CITY (qrcity) =======================
  {
    const s = "qrcity" as const, g = K.G(s), b = new Batch();
    const N = 21, cell = 1.4, o = -((N - 1) / 2) * cell;
    b.add(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2).translate(0, 0, 0), C("#f4f6fb"));
    const r = rng(9);
    const isFinder = (x: number, y: number) => [[0, 0], [N - 7, 0], [0, N - 7]].some(([cx, cy]) => x >= cx && x < cx + 7 && y >= cy && y < cy + 7);
    const finderOn = (x: number, y: number) => { for (const [cx, cy] of [[0, 0], [N - 7, 0], [0, N - 7]]) if (x >= cx && x < cx + 7 && y >= cy && y < cy + 7) { const dx = x - cx, dy = y - cy; return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4); } return false; };
    const dmg: THREE.Mesh[] = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const px = o + x * cell, pz = o + y * cell - 14;
      if (isFinder(x, y)) { if (finderOn(x, y)) b.add(B(px - cell / 2, 0, pz - cell / 2, px + cell / 2, 3.2, pz + cell / 2), C("#1a1620")); continue; }
      const inLogo = Math.hypot(x - 10, y - 10) < 2.2;
      if (inLogo) continue;
      if (r() < 0.48) {
        const h = 0.4 + r() * 1.4;
        const inDmg = x >= 13 && x <= 18 && y >= 12 && y <= 17;
        if (inDmg) { const m = mk(g, B(-cell / 2, 0, -cell / 2, cell / 2, h, cell / 2), C("#1a1620"), px, 0, pz); m.userData.h = h; m.userData.sp = r(); dmg.push(m); }
        else b.add(B(px - cell / 2, 0, pz - cell / 2, px + cell / 2, h, pz + cell / 2), C("#1a1620"));
      }
    }
    b.add(cyl(2.6, 2.6, 1.2, 40).translate(o + 10 * cell, 0.6, o + 10 * cell - 14), C("#e0453c"));
    b.add(cyl(1.6, 1.6, 1.3, 40).translate(o + 10 * cell, 0.65, o + 10 * cell - 14), C("#f4f6fb"));
    b.build(g);
    // the scratch: damaged blocks lie tilted and grey, then the repair data rebuilds them
    K.mover(s, (t) => {
      const fix = sm(t, CUE.qrRepair, CUE.qrRepair + 1.6);
      for (const m of dmg) { const k = Math.min(1, Math.max(0, fix * 1.6 - m.userData.sp * 0.6)); m.rotation.set((1 - k) * 0.9 * (m.userData.sp - 0.5), 0, (1 - k) * 1.2 * (m.userData.sp - 0.3)); m.scale.set(1, 0.25 + 0.75 * k, 1); }
    });
  }

  // ======================= 1994 FACTORY (factory) =======================
  {
    const s = "factory" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(40, 24).rotateX(-Math.PI / 2).translate(0, 0, -4), C("#9aa0aa"));
    b.add(B(-20, 0, -12.2, 20, 7, -12), C("#c8ccd4")); for (let x = -18; x < 20; x += 4) b.add(B(x, 4, -12.21, x + 2.6, 6, -12.19), C("#9fd0f0"));
    b.add(B(-14, 0.0, -3.6, 14, 0.85, -2.4), C("#3a3f52")); b.add(B(-14, 0.85, -3.55, 14, 0.9, -2.45), C("#2a2a36"));
    b.add(B(-1.0, 0, -4.0, -0.8, 2.4, -2.0), C("#f2c230")); b.add(B(0.8, 0, -4.0, 1.0, 2.4, -2.0), C("#f2c230")); b.add(B(-1.0, 2.2, -4.0, 1.0, 2.4, -2.0), C("#f2c230"));
    b.add(B(-0.8, 2.15, -3.05, 0.8, 2.2, -2.95), E("#ff3a3a", 2.2));
    for (const x of [-9, 6]) { b.add(B(x, 0, -9, x + 3, 3, -6), C("#e0453c")); b.add(B(x + 0.4, 3, -8.6, x + 2.6, 4, -6.4), C("#c8302a")); }
    b.build(g);
    const boxes = Array.from({ length: 7 }, (_, i) => { const m = mk(g, B(-0.4, 0, -0.35, 0.4, 0.55, 0.35), C("#c8955a"), 0, 0.9, -3); mk(m, new THREE.PlaneGeometry(0.34, 0.34), TEX("qrLabel", qrLabelTex()), 0, 0.3, 0.351); m.userData.k = i; return m; });
    K.mover(s, (t) => { for (const m of boxes) m.position.x = -14 + ((t * 1.2 + m.userData.k * 4) % 28); });
  }

  // ======================= PLANE CABIN (cabin) =======================
  {
    const s = "cabin" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(4.6, 24).rotateX(-Math.PI / 2).translate(0, 0, -8), C("#5a6a8a"));
    b.add(new THREE.PlaneGeometry(0.7, 24).rotateX(-Math.PI / 2).translate(0, 0.005, -8), C("#c8434a"));
    for (const sgn of [-1, 1]) {
      const wall = new THREE.CylinderGeometry(2.6, 2.6, 24, 24, 1, true, sgn > 0 ? 0.25 : Math.PI + 0.25, Math.PI - 0.5).rotateX(Math.PI / 2).translate(0, 1.1, -8);
      b.add(wall, lam("cabinWall", () => ({ color: "#eef1f6", side: THREE.BackSide })));
      b.add(B(sgn > 0 ? 1.0 : -2.3, 2.0, -20, sgn > 0 ? 2.3 : -1.0, 2.6, 4), C("#e6e8ee"));
      for (let i = 0; i < 9; i++) for (let k = 0; k < 2; k++) {
        const x = sgn * (0.75 + k * 0.55), z = 2 - i * 2.4;
        b.add(B(x - 0.25, 0.45, z - 0.25, x + 0.25, 0.55, z + 0.25), TEX("seatFab", seatTex()));
        b.add(B(x - 0.25, 0.55, z + 0.2, x + 0.25, 1.25, z + 0.32), TEX("seatFab", seatTex()));
        b.add(B(x - 0.2, 1.25, z + 0.22, x + 0.2, 1.38, z + 0.32), C("#f4f6fb"));
        b.add(B(x - 0.22, 0, z - 0.2, x + 0.22, 0.45, z + 0.2), C("#3a3f52"));
      }
      for (let i = 0; i < 8; i++) b.add(new THREE.PlaneGeometry(0.5, 0.7).rotateY(sgn > 0 ? -Math.PI / 2 + 0.2 : Math.PI / 2 - 0.2).translate(sgn * 2.15, 1.45, 1 - i * 2.4), TEX("cabinWin", cabinWinTex()));
    }
    b.add(new THREE.PlaneGeometry(4.6, 24).rotateX(Math.PI / 2).translate(0, 2.65, -8), C("#f4f6fb"));
    b.build(g);
  }

  // ======================= INSIDE THE EAR CUP (earcup) =======================
  {
    const s = "earcup" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.CylinderGeometry(9, 9, 10, 40, 1, true, Math.PI * 0.62, Math.PI * 1.76).translate(0, 4, -4), lam("cupWall", () => ({ color: "#3a3550", side: THREE.BackSide })));
    b.add(new THREE.CircleGeometry(9, 40).rotateX(-Math.PI / 2).translate(0, -1, -4), C("#2a2640"));
    // speaker cone at the back
    b.add(new THREE.ConeGeometry(3.4, 1.6, 40, 1, true).rotateX(-Math.PI / 2).translate(0, 4, -11.5), lam("cone", () => ({ color: "#8a8aa0", side: THREE.DoubleSide })));
    b.add(sph(1.0, 24).scale(1, 1, 0.4).translate(0, 4, -12.0), C("#c8c8d8"));
    b.add(new THREE.TorusGeometry(3.4, 0.3, 10, 40).translate(0, 4, -12.3), C("#2a2a36"));
    // microphone on the outer wall (left) with its grille, the chip on the floor
    b.add(cyl(0.6, 0.6, 1.4, 20).rotateZ(Math.PI / 2).translate(-8.2, 4, -3), C("#c8d0d8"));
    for (let i = 0; i < 5; i++) b.add(B(-7.5, 3.5 + i * 0.25, -3.6, -7.45, 3.6 + i * 0.25, -2.4), C("#3a3f52"));
    b.add(B(-2, -1, -5, 2, -0.6, -2), TEX("pcb", pcbTex()));
    b.build(g);
    const noise = new THREE.Mesh(waveTube(9, 0.9, 3, 0.14), E("#ff5a5a", 1.6)); noise.layers.set(NOINK); g.add(noise);
    const anti = new THREE.Mesh(waveTube(9, 0.9, 3, 0.14), E("#5ab8ff", 1.6)); anti.layers.set(NOINK); g.add(anti);
    const flat = new THREE.Mesh(cyl(0.1, 0.1, 6, 8).rotateZ(Math.PI / 2), E("#ffffff", 1.4)); flat.layers.set(NOINK); g.add(flat);
    K.mover(s, (t) => {
      const ph = (t * 3) % 3;
      noise.position.set(-11 + ph, 5.5, -4);
      anti.position.set(-11 + ph + 1.5, 2.5, -4); // half a wave later = exact opposite
      const on = t > CUE.ancAnti;
      anti.visible = on;
      const meet = sm(t, CUE.ancCancel, CUE.ancCancel + 1);
      noise.position.y = 5.5 - 1.5 * meet; anti.position.y = 2.5 + 1.5 * meet;
      flat.visible = meet > 0.9; flat.position.set(4, 4, -4);
    });
  }
}
