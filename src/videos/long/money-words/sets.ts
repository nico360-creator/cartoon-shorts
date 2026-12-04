// The 3D sets of "Money Words You Need to Understand". Each set is built once (merged geometry per material) at its
// own origin, far from the others (SX), and movers pose the moving parts as a pure function of time t (seconds).
// Real scale everywhere (style v3 + rules v2): narrator ~1.75 m, door 2.1 m, counter 0.95 m, shelf 0.4 m deep,
// storey 3 m. Props sit ON surfaces (no floating), sets are open toward the camera (+z).
import * as THREE from "three";
import { Batch, V, lam, boxGeo } from "./build";
import { ctex, rng, cobble, rep } from "./paint";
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
export const cyl = (r0: number, r1: number, h: number, n = 24) => new THREE.CylinderGeometry(r0, r1, h, n);
export const sph = (r: number, n = 20) => new THREE.SphereGeometry(r, n, Math.max(8, n / 2));
export const mk = (g: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = shadow; g.add(m); return m;
};
export const sm = (x: number, a: number, b: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export const FONT = "'Luckiest Guy', 'Arial Black', sans-serif";

// ---------------- painted textures ----------------
/** a text panel texture (signs, price boards) */
export const textTex = (key: string, w: number, h: number, bg: string, fg: string, text: string, sub?: string, border = "#1d1420") => ctex("txt" + key, w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = border; g.lineWidth = Math.max(6, h * 0.06); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
  let s = h * (sub ? 0.5 : 0.66);
  g.font = `${s}px ${FONT}`;
  while (g.measureText(text).width > w * 0.86 && s > 8) { s *= 0.92; g.font = `${s}px ${FONT}`; }
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, sub ? h * 0.42 : h * 0.54);
  if (sub) { g.font = `${h * 0.22}px ${FONT}`; g.fillStyle = border; g.fillText(sub, w / 2, h * 0.8); }
});
export const tileFloor = (key: string, a: string, b: string, n = 8) => ctex("fl" + key, 512, 512, (g) => {
  const s = 512 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * s, y * s, s, s); }
  g.strokeStyle = "rgba(40,30,40,0.22)"; g.lineWidth = 2;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
});
export const facadeTex = (key: string, wall: string, win: string, rows = 3, cols = 3, arch = false) => ctex("fac" + key, 256, 256, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 256, 256);
  const cw = 256 / cols, rh = 256 / rows;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const x0 = x * cw + cw * 0.25, y0 = y * rh + rh * 0.2, w = cw * 0.5, h = rh * 0.55;
    g.fillStyle = "#3a3040"; g.fillRect(x0 - 3, y0 - 3, w + 6, h + 6);
    g.fillStyle = r() < 0.3 ? "#ffe9a0" : win;
    if (arch) { g.beginPath(); g.moveTo(x0, y0 + h); g.lineTo(x0, y0 + w / 2); g.arc(x0 + w / 2, y0 + w / 2, w / 2, Math.PI, 0); g.lineTo(x0 + w, y0 + h); g.fill(); }
    else g.fillRect(x0, y0, w, h);
    g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(x0 + w * 0.47, y0, 3, h);
  }
});
export const stripeTex = (key: string, a: string, b: string) => ctex("st" + key, 256, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 32, 0, 32, 64); } });
const wickerTex = () => ctex("wicker", 256, 256, (g) => {
  g.fillStyle = "#c98a4e"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#a86a34" : "#d8a060"; g.fillRect(x * 32 + 3, y * 32 + 3, 26, 26); }
});
export const coinTex = (key: string, text: string) => ctex("coin" + key, 256, 256, (g) => {
  g.fillStyle = "#ffcf33"; g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#b8860b"; g.lineWidth = 14; g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#8a5a10"; g.font = `120px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 128, 138);
});
const calTex = (m: string) => ctex("cal" + m, 256, 256, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#e0453c"; g.fillRect(0, 0, 256, 70);
  g.fillStyle = "#ffffff"; g.font = `52px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(m, 128, 40);
  g.fillStyle = "#c8ccd8"; for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) g.fillRect(18 + x * 38, 90 + y * 40, 28, 28);
});
const gaugeTex = () => ctex("gauge", 128, 1024, (g) => {
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 1024);
  g.strokeStyle = "#1d1420"; g.fillStyle = "#1d1420"; g.font = `44px ${FONT}`; g.textAlign = "left"; g.textBaseline = "middle";
  for (let i = 0; i <= 10; i++) { const y = 980 - i * 90; g.lineWidth = i % 5 ? 4 : 8; g.beginPath(); g.moveTo(0, y); g.lineTo(i % 5 ? 30 : 50, y); g.stroke(); if (i % 2 === 0) g.fillText(`${i}%`, 58, y); }
});
export const boardTex = (key: string, text: string, sub: string) => textTex("pb" + key, 1024, 512, "#1f2a30", "#ffe36a", text, sub, "#ffe36a");

// ---------------- shared numbers (cast + story use them) ----------------
/** shop: the counter top height and the candy shelf tags */
export const COUNTER_Y = 0.95;
/** studio: balance scale pivot (set space), beam half-length, basket centre */
export const SCALE_P: V3 = [-3.2, 2.15, -1.2];
export const SCALE_L = 1.35;
export const BASKET_P: V3 = [3.6, 0.42, -1.4];
/** studio balance tilt (rad, + = left pan down = money heavier) by time: "buys less" -> goods side shrinks */
export const scaleTilt = (t: number) => 0.18 * sm(t, CUE.scaleShrink, CUE.scaleShrink + 1.4);
/** goods pile scale on the right pan */
export const goodsK = (t: number) => 1 - 0.55 * sm(t, CUE.scaleShrink, CUE.scaleShrink + 1.4);

export const SKY_OF: Partial<Record<SetName, string[]>> = {
  studio: ["#fff1c8", "#ffe7a8", "#ffd98a", "#ffcf78", "#ffc468"],
  factory: ["#9fb4c8", "#a9c0d6", "#b6cce2", "#c4d8ee", "#d2e4f8"],
  budapest: ["#d8cbb0", "#cbbf9f", "#bdb294", "#aea58a", "#a09880"],
};

export function buildSets(K: Kit2) {
  // ======================= SHOP: a corner candy shop, open front, on a little street =======================
  {
    const s = "shop" as const, g = K.G(s), b = new Batch();
    const wall = C("#ffd8a8"), wood = C("#b8743e"), dark = C("#5a3420"), white = C("#f6f4ee");
    // shop floor + street + far pavement
    b.add(new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2).translate(0, 0, 0), TEX("flShop", tileFloor("shop", "#fff4e0", "#e86a5a")));
    b.add(new THREE.PlaneGeometry(80, 3).rotateX(-Math.PI / 2).translate(0, -0.01, 4.5), C("#d8d0c4")); // pavement
    b.add(new THREE.PlaneGeometry(80, 8).rotateX(-Math.PI / 2).translate(0, -0.02, 10), C("#6a6f80")); // road
    for (let x = -38; x < 40; x += 4) b.add(new THREE.PlaneGeometry(2, 0.18).rotateX(-Math.PI / 2).translate(x, -0.015, 10), C("#f4f1e6"));
    b.add(new THREE.PlaneGeometry(80, 40).rotateX(-Math.PI / 2).translate(0, -0.03, 34), C("#9ccc6a"));
    b.add(B(-40, 0, 2.9, 40, 0.12, 3.05), C("#bdb4a6")); // kerb line at the shop front
    // back wall (z -3), side walls, ceiling beam band (open front at z +3)
    b.add(B(-4, 0, -3.15, 4, 3.2, -3), wall);
    b.add(B(-4.15, 0, -3.15, -4, 3.2, 3), C("#f8c894"));
    b.add(B(4, 0, -3.15, 4.15, 3.2, 3), C("#f8c894"));
    b.add(B(-4.15, 3.0, -3.15, 4.15, 3.25, 3), C("#f2e6d4"));
    // shop front: a frame around the open front, an awning and a shop sign
    b.add(B(-4.15, 2.6, 2.95, 4.15, 3.25, 3.1), C("#2f8f6a"));
    b.add(new THREE.PlaneGeometry(4.2, 0.55).translate(0, 2.92, 3.11), TEX("txtshopSign", textTex("shopSign", 512, 64, "#2f8f6a", "#fff6d8", "CORNER SWEETS", undefined, "#2f8f6a")));
    const aw = new THREE.PlaneGeometry(8.3, 1.3).rotateX(-Math.PI / 2 + 0.45).translate(0, 2.55, 3.65);
    b.add(aw, TEX("stAw", stripeTex("aw", "#e0453c", "#fff6e8")));
    for (const x of [-4.07, 4.07]) b.add(B(x - 0.08, 0, 2.95, x + 0.08, 2.6, 3.1), C("#2f8f6a"));
    // back shelves: 3 shelves, 7.4 m wide, 0.4 m deep, with candy boxes and jars
    const r = rng(7);
    const CANDY = ["#e0453c", "#3f8fe8", "#f2c230", "#5aaf4a", "#ff7fb0", "#7b5ac9", "#f08a2c"];
    for (const y of [0.55, 1.15, 1.75, 2.35]) {
      b.add(B(-3.8, y - 0.04, -3.0, 3.8, y, -2.6), wood);
      if (y > 2) continue;
      for (let x = -3.7; x < 3.6;) {
        const w = 0.18 + r() * 0.2, h = 0.22 + r() * 0.24, col = CANDY[Math.floor(r() * CANDY.length)];
        if (r() < 0.3) { b.add(cyl(w * 0.45, w * 0.45, h, 16).translate(x + w / 2, y + h / 2, -2.8), C("#cfe8f4")); b.add(sph(w * 0.3, 12).translate(x + w / 2, y + h * 0.4, -2.8), C(col)); b.add(cyl(w * 0.47, w * 0.47, 0.05, 16).translate(x + w / 2, y + h + 0.02, -2.8), C(col)); }
        else b.add(B(x, y, -2.95, x + w, y + h, -2.65), C(col));
        x += w + 0.06;
      }
    }
    for (const x of [-3.82, 3.82, 0]) b.add(B(x - 0.04, 0, -3.0, x + 0.04, 2.4, -2.6), dark);
    // the counter (x -1.6..1.6, front face z -0.6) with a candy display and the cash register
    b.add(B(-1.6, 0, -1.2, 1.6, COUNTER_Y - 0.05, -0.6), C("#e86a5a"));
    b.add(B(-1.65, COUNTER_Y - 0.05, -1.25, 1.65, COUNTER_Y, -0.55), white);
    for (let i = 0; i < 5; i++) b.add(B(-1.5 + i * 0.62, 0.1, -0.598, -1.0 + i * 0.62, 0.8, -0.59), C("#f08a7a"));
    b.add(B(0.7, COUNTER_Y, -1.15, 1.3, COUNTER_Y + 0.22, -0.75), C("#3a3f52")); // register body
    b.add(B(0.75, COUNTER_Y + 0.22, -1.1, 1.25, COUNTER_Y + 0.36, -0.95), C("#2a2f40"));
    b.add(B(0.8, COUNTER_Y + 0.24, -0.95, 1.2, COUNTER_Y + 0.32, -0.94), E("#7ff0a0", 1.2)); // display
    b.add(B(0.72, COUNTER_Y + 0.05, -0.75, 1.28, COUNTER_Y + 0.14, -0.62), C("#c8ccd8")); // keys
    // candy-bar display box on the counter (left), bars standing in it
    b.add(B(-1.4, COUNTER_Y, -1.1, -0.6, COUNTER_Y + 0.12, -0.7), C("#f2c230"));
    for (let i = 0; i < 6; i++) b.add(B(-1.36 + i * 0.13, COUNTER_Y + 0.06, -1.0, -1.27 + i * 0.13, COUNTER_Y + 0.3, -0.92), C(i % 2 ? "#d8323a" : "#7a4a2a"));
    // drinks fridge on the right wall, gumball machine on the left
    b.add(B(2.7, 0, -2.3, 3.8, 2.0, -1.2), C("#e6edf4"));
    b.add(B(2.69, 0.15, -2.2, 2.7, 1.85, -1.3), C("#9fd8ff"));
    for (let y = 0.3; y < 1.8; y += 0.38) for (let z = -2.15; z < -1.35; z += 0.16) b.add(cyl(0.05, 0.05, 0.24, 10).translate(2.85, y + 0.12, z), C(["#e0453c", "#f2c230", "#5aaf4a"][Math.floor((y * 7 + z * 3) % 3 + 3) % 3]));
    b.add(cyl(0.16, 0.22, 0.9, 16).translate(-3.3, 0.45, -1.6), C("#e0453c"));
    b.add(sph(0.32, 20).translate(-3.3, 1.2, -1.6), C("#cfe8f4"));
    for (let i = 0; i < 14; i++) b.add(sph(0.06, 8).translate(-3.3 + Math.cos(i) * 0.18, 1.08 + (i % 4) * 0.08, -1.6 + Math.sin(i * 1.7) * 0.18), C(CANDY[i % 7]));
    // a neighbouring shop each side (facades + their own price boards), street lamps
    for (const [x, col, key] of [[-9, "#a8c8f0", "L"], [9, "#c8e0a0", "R"], [-16, "#f0b8c8", "L2"], [16, "#f4d89a", "R2"]] as const) {
      b.add(B(x - 3.4, 0, -3, x + 3.4, 6.2, 2.9), TEX("fac" + key, facadeTex(key, col, "#9fd0f0", 2, 3)));
      b.add(B(x - 1.6, 0, 2.9, x + 1.6, 2.4, 2.95), C("#3a4a5a"));
    }
    for (const x of [-6, 6]) { b.add(cyl(0.06, 0.08, 4.2, 10).translate(x, 2.1, 4.0), C("#2f3446")); b.add(sph(0.22, 12).translate(x, 4.25, 4.0), E("#fff2c0", 1.2)); }
    b.build(g);
    // movers: a ceiling fan, an OPEN sign blinking, a car passing on the road, shelf price tags bounce on "rise"
    const fan = new THREE.Group(); fan.position.set(0, 2.9, -0.5); g.add(fan);
    mk(fan, cyl(0.03, 0.03, 0.3, 8), C("#3a3f52"), 0, 0.12, 0);
    for (let i = 0; i < 4; i++) { const bl = mk(fan, B(0, -0.02, -0.08, 0.7, 0.0, 0.08), C("#b8743e"), 0, 0, 0); bl.rotation.y = (i * Math.PI) / 2; }
    const open = mk(g, new THREE.PlaneGeometry(0.7, 0.3), E("#ff4a6a", 1.6), -2.2, 2.2, -2.99, false);
    const car = new THREE.Group(); g.add(car);
    mk(car, B(-2.1, 0.3, -0.85, 2.1, 1.0, 0.85), C("#3f8fe8"));
    mk(car, B(-1.1, 1.0, -0.8, 1.2, 1.55, 0.8), C("#cfe8f4"));
    for (const [x, z] of [[-1.3, 0.85], [1.3, 0.85], [-1.3, -0.85], [1.3, -0.85]]) mk(car, cyl(0.34, 0.34, 0.2, 16).rotateX(Math.PI / 2), C("#1d1b22"), x, 0.34, z);
    const tags: THREE.Mesh[] = [];
    for (const y of [0.55, 1.15, 1.75]) for (let x = -3.4; x < 3.6; x += 0.9) tags.push(mk(g, B(-0.09, -0.06, 0, 0.09, 0.06, 0.012), C("#ffffff"), x, y - 0.1, -2.58, false));
    K.mover(s, (t) => {
      fan.rotation.y = t * 4;
      open.visible = Math.floor(t * 1.5) % 2 === 0;
      car.position.set(((t * 7) % 80) - 40, 0, 10.6);
      const k = sm(t, CUE.rise, CUE.rise + 0.6);
      tags.forEach((m, i) => { const ph = Math.max(0, Math.sin((t - CUE.rise - i * 0.03) * 12)) * (1 - sm(t, CUE.rise + 0.6, CUE.rise + 1.2)) * k; m.position.y = [0.45, 1.05, 1.65][Math.floor(i / 8)] + ph * 0.05; });
    });
  }

  // ======================= STUDIO: balance scale, giant basket on a platform scale, calendar, the 2 % gauge =======================
  {
    const s = "studio" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.CircleGeometry(14, 64).rotateX(-Math.PI / 2), C("#fff4dc"));
    b.add(new THREE.RingGeometry(9, 9.3, 64).rotateX(-Math.PI / 2).translate(0, 0.005, 0), C("#f2c230"));
    // curved backdrop wall behind (z -5) + side flats
    b.add(new THREE.CylinderGeometry(13, 13, 7, 56, 1, true, -Math.PI * 0.4, Math.PI * 0.8).rotateY(Math.PI).translate(0, 3.5, 7), lam("cBackdrop", () => ({ color: "#ffd98a", side: THREE.BackSide })));
    // balance-scale stand: base, post, top cap
    const [px, py, pz] = SCALE_P;
    b.add(cyl(0.6, 0.75, 0.2, 32).translate(px, 0.1, pz), C("#5a4a8a"));
    b.add(cyl(0.09, 0.12, py - 0.2, 16).translate(px, 0.2 + (py - 0.2) / 2, pz), C("#c9a44a"));
    b.add(sph(0.16, 16).translate(px, py, pz), C("#c9a44a"));
    // the basket's platform scale (dial facing the camera) at BASKET_P
    const [bx, , bz] = BASKET_P;
    b.add(B(bx - 1.4, 0, bz - 1.2, bx + 1.4, 0.32, bz + 1.2), C("#3f8fe8"));
    b.add(B(bx - 1.5, 0.32, bz - 1.3, bx + 1.5, 0.4, bz + 1.3), C("#c8d0d8"));
    b.add(cyl(0.42, 0.42, 0.06, 32).rotateX(Math.PI / 2).translate(bx, 0.17, bz + 1.23), C("#ffffff"));
    // basket: wicker drum + rim + handle
    b.add(cyl(1.05, 0.9, 0.95, 32).translate(bx, 0.4 + 0.475, bz), TEX("wicker", wickerTex()));
    b.add(new THREE.TorusGeometry(1.05, 0.06, 10, 40).rotateX(Math.PI / 2).translate(bx, 1.35, bz), C("#8a5a2a"));
    b.add(new THREE.TorusGeometry(1.0, 0.06, 10, 40, Math.PI).translate(bx, 1.35, bz), C("#8a5a2a"));
    // calendar board on an easel (right)
    b.add(B(7.0, 0, -2.2, 7.08, 2.6, -2.12), C("#8a5a2a")); b.add(B(8.4, 0, -2.2, 8.48, 2.6, -2.12), C("#8a5a2a"));
    b.add(B(6.9, 1.0, -2.12, 8.6, 2.7, -2.06), C("#3a3f52"));
    // the 2 % gauge: a tall thermometer (left of centre, behind)
    b.add(B(-0.25, 0, -3.3, 0.25, 0.3, -2.8), C("#5a4a8a"));
    b.add(cyl(0.2, 0.2, 3.2, 20).translate(0, 1.9, -3.05), C("#f4f6fb"));
    b.add(sph(0.32, 20).translate(0, 0.55, -3.05), C("#e0453c"));
    b.add(new THREE.PlaneGeometry(0.5, 3.0).translate(0.45, 1.95, -3.0), TEX("gauge", gaugeTex()));
    // spotlights on stands at the edge (detail)
    for (const x of [-9.5, 10.5]) { b.add(cyl(0.04, 0.05, 3.4, 8).translate(x, 1.7, -1.2), C("#2f3446")); b.add(cyl(0.25, 0.35, 0.5, 16).rotateX(0.6).translate(x, 3.5, -1.1), C("#2f3446")); b.add(cyl(0.24, 0.24, 0.02, 16).rotateX(0.6 + Math.PI / 2).translate(x, 3.4, -0.9), E("#fff6d0", 1.4)); }
    b.build(g);
    // ---- movers ----
    const beam = new THREE.Group(); beam.position.set(px, py, pz); g.add(beam);
    mk(beam, B(-SCALE_L, -0.05, -0.05, SCALE_L, 0.05, 0.05), C("#c9a44a"));
    const pans = [-1, 1].map((sd) => {
      const pan = new THREE.Group(); g.add(pan);
      for (const a of [0, 2.1, 4.2]) { const ch = mk(pan, cyl(0.012, 0.012, 1.0, 6), C("#8a7040"), Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3, false); ch.rotation.set(Math.sin(a) * 0.29, 0, -Math.cos(a) * 0.29); }
      mk(pan, cyl(0.62, 0.5, 0.1, 32), C("#c9a44a"), 0, 0, 0);
      return { pan, sd };
    });
    // left pan: one big $1 coin; right pan: a pile of goods that shrinks
    const coin = mk(pans[0].pan, cyl(0.42, 0.42, 0.1, 32), lam("coinS", () => ({ color: "#ffcf33" })), 0, 0.1, 0);
    mk(pans[0].pan, new THREE.CircleGeometry(0.4, 32).rotateX(-Math.PI / 2), TEX("coin1", coinTex("1", "$1")), 0, 0.152, 0, false);
    void coin;
    const goods = new THREE.Group(); pans[1].pan.add(goods);
    const gcol = ["#e0453c", "#5aaf4a", "#f2c230", "#3f8fe8", "#ff7fb0"];
    for (let i = 0; i < 9; i++) mk(goods, B(-0.12, 0, -0.1, 0.12, 0.22 + (i % 3) * 0.06, 0.1), C(gcol[i % 5]), -0.32 + (i % 3) * 0.32, 0.05 + Math.floor(i / 3) * 0.22, -0.1 + (i % 2) * 0.12);
    // basket contents pop in on their words (bread, a little house = rent, gas can, scissors = haircut)
    const items: [THREE.Group, number][] = [];
    const item = (t0: number, build: (q: THREE.Group) => void, x: number, z: number) => { const q = new THREE.Group(); build(q); q.position.set(bx + x, 1.25, bz + z); g.add(q); items.push([q, t0]); };
    item(CUE.bread, (q) => { mk(q, new THREE.CapsuleGeometry(0.18, 0.5, 6, 14).rotateZ(Math.PI / 2), C("#d89a4a")); for (let i = 0; i < 3; i++) mk(q, B(-0.02, 0.15, -0.12, 0.02, 0.19, 0.12), C("#b8743e"), -0.2 + i * 0.2, 0, 0); }, -0.45, 0.1);
    item(CUE.rent, (q) => { mk(q, B(-0.25, 0, -0.22, 0.25, 0.38, 0.22), C("#fff6d8")); const roof = mk(q, new THREE.ConeGeometry(0.38, 0.3, 4), C("#e2563b"), 0, 0.53, 0); roof.rotation.y = Math.PI / 4; mk(q, B(-0.06, 0, 0.221, 0.06, 0.2, 0.23), C("#8a5a3c")); }, 0.2, -0.35);
    item(CUE.gas, (q) => { mk(q, B(-0.18, 0, -0.1, 0.18, 0.42, 0.1), C("#e0453c")); mk(q, cyl(0.04, 0.04, 0.16, 8).rotateZ(0.6), C("#2a2a36"), 0.16, 0.48, 0); }, 0.5, 0.25);
    item(CUE.haircut, (q) => { for (const sd of [-1, 1]) { const bl = mk(q, B(-0.03, 0, -0.01, 0.03, 0.5, 0.01), C("#c8d0d8")); bl.rotation.z = sd * 0.35; mk(q, new THREE.TorusGeometry(0.08, 0.025, 8, 16), C("#3f8fe8"), sd * 0.1, -0.05, 0); } }, -0.1, 0.45);
    const needle = mk(g, B(-0.015, 0, -0.01, 0.015, 0.34, 0.01), C("#e0453c"), bx, 0.17, bz + 1.27, false);
    // calendar pages flip on "every month"
    const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const page = mk(g, new THREE.PlaneGeometry(1.5, 1.5), TEX("calJAN", calTex("JAN")), 7.75, 1.85, -2.04, false);
    const pageMats = MONTHS.map((m) => TEX("cal" + m, calTex(m)));
    // thermometer liquid rises to 2 %
    const liquid = mk(g, cyl(0.12, 0.12, 1, 16), E("#e0453c", 1.0), 0, 0.7, -2.98, false);
    K.mover(s, (t) => {
      const a = scaleTilt(t) + Math.sin(t * 1.6) * 0.015;
      beam.rotation.z = a;
      for (const { pan, sd } of pans) pan.position.set(px + sd * SCALE_L * Math.cos(a), py + sd * SCALE_L * Math.sin(a) - 1.05, pz);
      goods.scale.setScalar(goodsK(t));
      for (const [q, t0] of items) { const k = sm(t, t0 - 0.05, t0 + 0.25); q.visible = k > 0.01; q.position.y = 1.25 + (1 - k) * 0.8; q.scale.setScalar(0.4 + 0.6 * k); }
      const n = items.filter(([, t0]) => t > t0).length;
      needle.rotation.z = -0.3 - n * 0.35 + Math.sin(t * 3) * 0.02;
      const mi = Math.max(0, Math.floor((t - CUE.month) * 3));
      page.material = pageMats[Math.min(11, mi) % 12];
      // gauge plane spans y 0.45..3.45; tick i (0..10 %) at y = 3.45 - (980 - 90 i) / 1024 * 3 -> 0 % at 0.58, 2 % at 1.11
      const top = 0.75 + (1.11 - 0.75) * sm(t, CUE.gauge, CUE.gauge + 1.2) + Math.sin(t * 2) * 0.006;
      liquid.scale.y = top - 0.7; liquid.position.y = 0.7 + liquid.scale.y / 2;
    });
  }

  // ======================= SQUARE: town market square, one stall with few goods, money raining =======================
  {
    const s = "square" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(44, 34).rotateX(-Math.PI / 2).translate(0, 0, 0), TEX("cobbleSq", rep(cobble(), 14, 11)));
    // buildings around three sides
    const facs: [number, number, number, number, number, string, string][] = [
      [-14, -12, 7, 9, 0, "#f2c8a0", "sq1"], [-6, -13, 8, 11, 0, "#a8c8e8", "sq2"], [3, -13, 9, 10, 0, "#f4e0a0", "sq3"], [12, -12, 8, 8, 0, "#c8e0b0", "sq4"],
      [-19, -2, 5, 8, 1, "#e8b0b8", "sq5"], [19, -2, 5, 9, 1, "#b8b0e0", "sq6"],
    ];
    for (const [x, z, w, h, side, col, key] of facs) {
      if (side) b.add(B(x - 2.5, 0, z - w, x + 2.5, h, z + w), TEX("fac" + key, facadeTex(key, col, "#9fd0f0", 3, 3)));
      else b.add(B(x - w / 2, 0, z - 2.5, x + w / 2, h, z + 2.5), TEX("fac" + key, facadeTex(key, col, "#9fd0f0", 3, 3)));
      if (!side) b.add(new THREE.ConeGeometry(w * 0.75, 2.4, 4).rotateY(Math.PI / 4).scale(1, 1, 5 / w).translate(x, h + 1.2, z), C("#c8503a"));
    }
    // the market stall (x -1.5..1.5, front at z -2): counter, posts, striped awning, crates with a few goods
    b.add(B(-1.6, 0, -2.9, 1.6, 0.95, -2.1), C("#b8743e"));
    b.add(B(-1.65, 0.95, -2.95, 1.65, 1.0, -2.05), C("#d89a5a"));
    for (const x of [-1.55, 1.55]) for (const z of [-2.85, -2.15]) b.add(B(x - 0.05, 0, z - 0.05, x + 0.05, 2.6, z + 0.05), C("#8a5a2a"));
    b.add(new THREE.PlaneGeometry(3.6, 1.2).rotateX(-Math.PI / 2 + 0.35).translate(0, 2.65, -2.3), TEX("stAw2", stripeTex("aw2", "#3f8fe8", "#ffffff")));
    for (const x of [-0.9, 0.0, 0.9]) b.add(B(x - 0.32, 1.0, -2.75, x + 0.32, 1.22, -2.25), C("#c98a4e"));
    for (let i = 0; i < 5; i++) b.add(sph(0.08, 12).translate(-1.05 + (i % 3) * 0.14, 1.29, -2.55 + Math.floor(i / 3) * 0.14), C("#e0453c"));
    for (let i = 0; i < 3; i++) b.add(sph(0.09, 12).translate(0.85 + (i - 1) * 0.15, 1.3, -2.45), C("#f2c230"));
    b.add(new THREE.CapsuleGeometry(0.1, 0.3, 6, 12).rotateZ(Math.PI / 2).translate(0.0, 1.32, -2.5), C("#d89a4a"));
    // a fountain left, benches, trees, lamp posts (detail)
    b.add(cyl(1.6, 1.7, 0.5, 32).translate(-7, 0.25, 1), C("#c8ccd8"));
    b.add(cyl(1.4, 1.4, 0.05, 32).translate(-7, 0.46, 1), C("#7fc8f0"));
    b.add(cyl(0.2, 0.25, 1.4, 16).translate(-7, 0.9, 1), C("#c8ccd8"));
    for (const [x, z] of [[6, 2], [8, -4], [-10, -5]]) { b.add(cyl(0.12, 0.16, 2.2, 10).translate(x, 1.1, z), C("#7a4a2a")); b.add(sph(1.1, 16).translate(x, 2.8, z), C("#4caf50")); }
    for (const x of [-3.5, 4]) { b.add(B(x - 0.8, 0.4, 2.5, x + 0.8, 0.48, 2.9), C("#b8743e")); b.add(B(x - 0.75, 0, 2.6, x - 0.68, 0.4, 2.8), C("#2f3446")); b.add(B(x + 0.68, 0, 2.6, x + 0.75, 0.4, 2.8), C("#2f3446")); }
    b.build(g);
    // the stall's price board above the counter: price climbs ($1 -> $2 -> $3) as buyers compete
    const PR = ["$1", "$2", "$3"].map((p) => TEX("pbsq" + p, boardTex("sq" + p, p, "APPLES")));
    const pb = mk(g, new THREE.PlaneGeometry(1.4, 0.7), PR[0], 0, 2.05, -2.07, false);
    const fountain = mk(g, cyl(0.06, 0.12, 1.0, 12), lam("water", () => ({ color: "#bfe8ff", emissive: "#3a6a8a" })), -7, 2.0, 1, false);
    K.mover(s, (t) => {
      const i = t < CUE.sellers ? 0 : t < CUE.sellers + 0.7 ? 1 : 2;
      pb.material = PR[i];
      fountain.scale.y = 0.8 + 0.2 * Math.sin(t * 9);
    });
  }

  // ======================= FACTORY: costs go in (fuel, ingredients, wages), a bigger price comes out =======================
  {
    const s = "factory" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(26, 16).rotateX(-Math.PI / 2).translate(0, 0, -1), C("#9aa0aa"));
    for (let x = -12; x <= 12; x += 3) b.add(new THREE.PlaneGeometry(0.06, 16).rotateX(-Math.PI / 2).translate(x, 0.003, -1), C("#f2c230"));
    b.add(B(-13, 0, -9.2, 13, 8, -9), C("#c8b8a0"));
    for (let x = -11; x < 12; x += 4) b.add(B(x, 4.5, -9.01, x + 2.6, 6.6, -8.98), C("#9fd0f0")); // high windows
    b.add(B(-13.2, 0, -9.2, -13, 8, 6), C("#b8a890"));
    // the price machine (x -2..2, z -5.5..-3): body, panel, chimney, gauges
    b.add(B(-2, 0, -5.5, 2, 2.6, -3), C("#e86a3a"));
    b.add(B(-2.05, 2.6, -5.55, 2.05, 2.75, -2.95), C("#c8502a"));
    b.add(B(-1.4, 0.8, -2.99, 1.4, 2.2, -2.97), C("#3a3f52"));
    b.add(cyl(0.35, 0.45, 8.6, 20).translate(10.5, 4.3, -8.4), C("#7a7f8a"));
    for (const x of [-0.9, 0, 0.9]) b.add(cyl(0.28, 0.28, 0.04, 24).rotateX(Math.PI / 2).translate(x, 1.75, -2.95), C("#ffffff"));
    // three pipes from the back wall into the machine top: fuel (orange), ingredients (green), wages (blue)
    const PIPES: [number, string][] = [[-1.3, "#f08a2c"], [0, "#5aaf4a"], [1.3, "#3f8fe8"]];
    for (const [x, col] of PIPES) {
      b.add(cyl(0.22, 0.22, 3.2, 16).rotateX(Math.PI / 2).translate(x, 4.2, -7.4), C(col));
      b.add(cyl(0.22, 0.22, 1.5, 16).translate(x, 3.45, -5.8), C(col));
      b.add(sph(0.22, 16).translate(x, 4.2, -5.8), C(col));
      b.add(B(x - 0.4, 3.0, -9.0, x + 0.4, 5.4, -8.9), C(col)); // tank plate on the wall
    }
    // conveyor belt from the machine front-right toward the camera (+x), legs, rollers
    b.add(B(2, 0.85, -4.6, 9, 0.95, -3.9), C("#2a2f40"));
    for (let x = 2.5; x < 9; x += 1.5) b.add(B(x - 0.05, 0, -4.5, x + 0.05, 0.85, -4.0), C("#5a5f6a"));
    for (let x = 2.2; x < 9; x += 0.5) b.add(cyl(0.06, 0.06, 0.72, 8).rotateX(Math.PI / 2).translate(x, 0.95, -4.25), C("#8a8f9a"));
    // crates and barrels around (detail)
    for (const [x, z] of [[-6, -6], [-7, -4.5], [-5.6, -4.6]]) b.add(B(x - 0.5, 0, z - 0.5, x + 0.5, 1, z + 0.5), C("#c98a4e"));
    for (const [x, z] of [[6, -7], [7, -7.2]]) b.add(cyl(0.4, 0.4, 1.1, 16).translate(x, 0.55, z), C("#3f8fe8"));
    b.add(B(-2.2, 0, -2.4, -1.9, 0.7, -2.2), C("#3a3f52")); // lever base
    b.build(g);
    // movers: blobs flowing down the pipes, gears spinning, boxes on the belt with price tags growing, smoke, lever
    const blobs: [THREE.Mesh, number][] = [];
    for (const [x, col] of PIPES) for (let k = 0; k < 3; k++) blobs.push([mk(g, sph(0.16, 12), E(col, 1.3), x, 4.2, -9, false), k / 3 + x]);
    const gears = [[-2.02, 1.7, -4.2, 0.55], [-2.02, 0.9, -3.6, 0.35]].map(([x, y, z, r]) => {
      const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = Math.PI / 2; g.add(q);
      mk(q, cyl(r, r, 0.1, 20).rotateX(Math.PI / 2), C("#c9a44a"));
      for (let i = 0; i < 8; i++) { const tth = mk(q, B(-0.06, r - 0.02, -0.05, 0.06, r + 0.14, 0.05), C("#c9a44a")); tth.rotation.z = (i * Math.PI) / 4; tth.position.set(0, 0, 0); }
      return q;
    });
    const boxes = [0, 1, 2, 3].map(() => mk(g, B(-0.3, 0, -0.25, 0.3, 0.42, 0.25), C("#f4e0a0"), 0, 0.95, -4.25));
    const smoke = [0, 1, 2].map(() => mk(g, sph(0.45, 14), C("#e6e8ee"), 1.4, 6, -4.8, false));
    const lever = new THREE.Group(); lever.position.set(-2.05, 0.7, -2.3); g.add(lever);
    mk(lever, cyl(0.04, 0.04, 0.8, 8), C("#5a5f6a"), 0, 0.4, 0); mk(lever, sph(0.1, 12), C("#e0453c"), 0, 0.8, 0);
    K.mover(s, (t) => {
      for (const [m, ph] of blobs) {
        const u = (t * 0.6 + ph) % 1;
        const [x] = [m.position.x];
        if (u < 0.65) m.position.set(x, 4.2, -9 + (u / 0.65) * 3.2); else m.position.set(x, 4.2 - ((u - 0.65) / 0.35) * 1.6, -5.8);
        m.visible = t > CUE.costs - 0.3;
      }
      gears.forEach((q, i) => { q.rotation.x = t * (i ? -2.4 : 1.5); });
      boxes.forEach((m, i) => { const u = (t * 0.25 + i / 4) % 1; m.position.x = 2.3 + u * 6.5; m.scale.setScalar(0.9 + 0.3 * sm(t, CUE.passOn, CUE.passOn + 1)); });
      smoke.forEach((m, i) => { const u = (t * 0.3 + i / 3) % 1; m.position.set(10.5 + u * 0.8, 8.8 + u * 3, -8.4); m.scale.setScalar(0.5 + u * 1.4); });
      lever.rotation.x = -0.6 + 1.2 * sm(t, CUE.costs, CUE.costs + 0.4);
    });
  }

  // ======================= BUDAPEST 1946: an old street, a shop price board racing up, a clock spinning =======================
  {
    const s = "budapest" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(40, 24).rotateX(-Math.PI / 2).translate(0, 0, 2), TEX("cobbleBp", rep(cobble(), 13, 8)));
    b.add(new THREE.PlaneGeometry(40, 2.5).rotateX(-Math.PI / 2).translate(0, 0.01, -3.3), C("#bdb4a6"));
    const facs: [number, number, string, string][] = [[-12, 6, "#d8c8a0", "bp1"], [-4, 7, "#c8b8a8", "bp2"], [4.5, 7.5, "#e0d0b0", "bp3"], [13, 6.5, "#c0b098", "bp4"]];
    for (const [x, w, col, key] of facs) {
      b.add(B(x - w / 2, 0, -9.5, x + w / 2, 12, -4.5), TEX("fac" + key, facadeTex(key, col, "#7a8a98", 4, 3, true)));
      b.add(B(x - w / 2 - 0.1, 12, -9.6, x + w / 2 + 0.1, 12.4, -4.4), C("#8a7a68"));
    }
    // the shop at x 0: dark doorway, display window, the big price board above it
    b.add(B(-2.6, 0, -4.52, 2.6, 3.2, -4.4), C("#5a3a2a"));
    b.add(B(-2.2, 0.5, -4.4, -0.4, 2.6, -4.36), C("#9fb8c8"));
    b.add(B(0.4, 0, -4.4, 1.6, 2.4, -4.36), C("#2a1a14"));
    b.add(B(-2.7, 3.2, -4.55, 2.7, 3.35, -4.2), C("#3a2a20"));
    // a street clock on a post, an old lamp, a cart
    b.add(cyl(0.07, 0.09, 3.6, 10).translate(-5, 1.8, -2.6), C("#2f3446"));
    b.add(cyl(0.5, 0.5, 0.16, 32).rotateX(Math.PI / 2).translate(-5, 3.9, -2.6), C("#2f3446"));
    b.add(cyl(0.44, 0.44, 0.02, 32).rotateX(Math.PI / 2).translate(-5, 3.9, -2.51), C("#fff6e0"));
    b.add(cyl(0.06, 0.08, 4.2, 10).translate(6, 2.1, -2.6), C("#2f3446")); b.add(sph(0.2, 12).translate(6, 4.3, -2.6), E("#ffe6a0", 1.2));
    b.add(B(4.5, 0.5, -1.2, 6.5, 0.9, 0.2), C("#8a5a2a")); for (const z of [-1.25, 0.25]) b.add(cyl(0.45, 0.45, 0.08, 16).rotateX(Math.PI / 2).translate(5.5, 0.45, z), C("#5a3a20"));
    b.build(g);
    // price board: 1,000 -> 2,000 -> 4,000 ... doubling (each step = "15 hours" at time-lapse speed)
    const VALS = ["1 000", "2 000", "4 000", "8 000", "16 000", "32 000", "64 000", "128 000", "256 000", "512 000"];
    const mats = VALS.map((v) => TEX("pbbp" + v, boardTex("bp" + v, v, "PENGŐ")));
    const pb = mk(g, new THREE.PlaneGeometry(4.0, 2.0), mats[0], 0, 4.6, -4.35, false);
    const hands = [0.36, 0.26].map((L, i) => { const h = mk(g, B(-0.025, 0, -0.01, 0.025, L, 0.01), C("#1d1420"), -5, 3.9, -2.49, false); h.userData.k = i; return h; });
    K.mover(s, (t) => {
      const k = Math.max(0, Math.floor((t - CUE.hungary) * 2.2));
      pb.material = mats[Math.min(VALS.length - 1, k)];
      hands[0].rotation.z = -t * 9; hands[1].rotation.z = -t * 0.75;
    });
  }

  // ======================= HOME: a kitchen corner with the cash jar on the counter =======================
  {
    const s = "home" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2), TEX("flHome", tileFloor("home", "#f2ead8", "#e0a868")));
    b.add(B(-4, 0, -3.15, 4, 3.0, -3), C("#bfe0d8"));
    b.add(B(-4.15, 0, -3.15, -4, 3.0, 2.5), C("#a8d0c8"));
    b.add(B(-3.9, 0, -3.0, 2.0, 0.88, -2.4), C("#3fa7a0"));
    b.add(B(-3.92, 0.88, -3.0, 2.02, 0.94, -2.35), C("#f4efe4"));
    for (let x = -3.85; x < 1.9; x += 0.6) b.add(B(x, 0.12, -2.398, x + 0.012, 0.82, -2.39), C("#2a6f6a"));
    b.add(B(-3.9, 1.5, -3.0, -1.0, 2.2, -2.68), C("#3fa7a0")); // upper cabinets
    b.add(B(0.2, 1.5, -3.0, 2.0, 2.2, -2.68), C("#3fa7a0"));
    b.add(B(-0.8, 1.2, -3.0, 0.0, 2.1, -2.98), C("#9fd8ff")); // window
    b.add(B(-0.84, 1.16, -2.98, 0.04, 1.2, -2.9), C("#ffffff"));
    // groceries on the counter right of the jar (they get smaller in the cast as money buys less)
    b.add(new THREE.CapsuleGeometry(0.1, 0.3, 6, 12).rotateZ(Math.PI / 2).translate(0.9, 1.04, -2.7), C("#d89a4a"));
    b.add(B(1.25, 0.94, -2.85, 1.55, 1.3, -2.6), C("#e0453c"));
    b.add(cyl(0.08, 0.08, 0.3, 12).translate(1.75, 1.09, -2.7), C("#f4f6fb"));
    // the cash jar (glass) with a lid
    b.add(cyl(0.22, 0.22, 0.42, 24).translate(-0.5, 1.15, -2.68), lam("jar", () => ({ color: "#cfe8f4", emissive: "#2a4a5a" })));
    b.add(cyl(0.23, 0.23, 0.06, 24).translate(-0.5, 1.39, -2.68), C("#e0453c"));
    for (let i = 0; i < 6; i++) b.add(B(-0.14, 0, -0.02, 0.14, 0.06, 0.02).translate(-0.5, 0.98 + i * 0.06, -2.66 + (i % 2) * 0.03), C("#7fc87a"));
    // fridge + plant + a wall clock (detail)
    b.add(B(2.3, 0, -3.0, 3.1, 1.85, -2.3), C("#e6edf4"));
    b.add(cyl(0.16, 0.12, 0.34, 16).translate(-3.4, 1.11, -2.7), C("#c8643a"));
    for (let i = 0; i < 5; i++) b.add(sph(0.14, 10).translate(-3.4 + Math.cos(i) * 0.1, 1.42 + (i % 2) * 0.1, -2.7 + Math.sin(i) * 0.1), C("#4caf50"));
    b.add(cyl(0.3, 0.3, 0.05, 28).rotateX(Math.PI / 2).translate(1.0, 2.5, -2.97), C("#ffffff"));
    b.build(g);
    const hand = mk(g, B(-0.015, 0, -0.01, 0.015, 0.24, 0.01), C("#1d1420"), 1.0, 2.5, -2.94, false);
    K.mover(s, (t) => { hand.rotation.z = -t * 1.2; });
  }
}
void glide;
