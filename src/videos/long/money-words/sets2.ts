// The 3D sets of words 2-8 of "Money Words" (Recession .. Mortgage). User 2026-12-04: MORE background detail than
// Inflation: every set is dressed with many props (posters, plants, shelves, signs, street furniture) and background
// life that moves (cars, birds, clouds, blinking lights, steam, fans, flags, water). The narrator stays the only
// character. Real scale, props sit on surfaces, sets open toward +z. Movers are pure functions of time t (s).
import * as THREE from "three";
import { Batch, lam } from "./build";
import { ctex, rng, cobble, rep } from "./paint";
import { SetName, V3, glide } from "./story";
import { CUE2, gridEnd } from "./cues";
import { Kit2, C, TEX, E, B, cyl, sph, mk, sm, FONT, textTex, tileFloor, facadeTex, stripeTex, boardTex } from "./sets";

// ---------------- shared numbers (story + cast use them) ----------------
/** recession: how alive the economy is (1 normal .. 0.3 deep recession .. back to 1) */
export const econK = (t: number) => 1 - 0.7 * sm(t, CUE2.scared, CUE2.smaller + 1.0) + 0.7 * sm(t, CUE2.regrow, CUE2.regrow + 2.5);
/** the town's money loop (rectangle through cafe, houses, shoe shop), scaled by k */
export const LOOP2 = (u: number, k: number): V3 => {
  const a = 5.2 * (0.55 + 0.45 * k), c = 3.0 * (0.55 + 0.45 * k), per = 4 * (a + c);
  let d = (((u % 1) + 1) % 1) * per;
  if (d < 2 * a) return [-a + d, 0.7, -c]; d -= 2 * a;
  if (d < 2 * c) return [a, 0.7, -c + d]; d -= 2 * c;
  if (d < 2 * a) return [a - d, 0.7, c]; d -= 2 * a;
  return [-a, 0.7, c - d];
};
/** snowball on the hill: the slope runs from (-10, 6) down to (10, 0) along x at z = -3 */
export const SLOPE_Y = (x: number) => 3 - 0.3 * x;
export const snowX = (t: number) => {
  const w3 = sm(t, CUE2.snow3, CUE2.snow3 + 5.5), w7 = sm(t, CUE2.snow7, CUE2.snow7 + 4.0);
  return t < CUE2.snow7 - 1 ? -8 + 15 * w3 : -8 + 15 * w7;
};
export const snowR = (t: number) => (t < CUE2.snow7 - 1 ? 0.3 + 1.6 * sm(t, CUE2.snow3, CUE2.snow3 + 5.5) ** 1.6 : 0.3 + 1.6 * sm(t, CUE2.snow7, CUE2.snow7 + 4.0) ** 1.6);
/** coaster track (x -14..14): rises like a stock chart, dips, climbs, then the big drop ("goes bust") */
export const TRACK = (x: number) => 2.5 + 2.2 * Math.sin(x * 0.45) + 0.35 * x + (x > 9 ? -2.2 * (x - 9) : 0);
export const coasterX = (t: number) => -13 + 25 * glide((t - CUE2.risk + 0.4) / 3.6);

// ---------------- small builders ----------------
const lampPost = (b: Batch, x: number, z: number, h = 4.2) => { b.add(cyl(0.06, 0.08, h, 10).translate(x, h / 2, z), C("#2f3446")); b.add(sph(0.2, 12).translate(x, h + 0.1, z), E("#fff2c0", 1.2)); };
const tree = (b: Batch, x: number, z: number, s = 1, col = "#4caf50") => { b.add(cyl(0.12 * s, 0.16 * s, 2 * s, 10).translate(x, s, z), C("#7a4a2a")); b.add(sph(1.0 * s, 14).translate(x, 2.5 * s, z), C(col)); b.add(sph(0.7 * s, 12).translate(x + 0.5 * s, 2.2 * s, z + 0.2 * s), C(col)); };
const pine = (b: Batch, x: number, y: number, z: number, s = 1) => { b.add(cyl(0.1 * s, 0.12 * s, 0.6 * s, 8).translate(x, y + 0.3 * s, z), C("#6a4a2a")); for (let i = 0; i < 3; i++) b.add(new THREE.ConeGeometry((1.0 - i * 0.25) * s, 1.1 * s, 12).translate(x, y + (0.9 + i * 0.6) * s, z), C(i % 2 ? "#3a8a5a" : "#2f7a4f")); b.add(new THREE.ConeGeometry(0.45 * s, 0.4 * s, 12).translate(x, y + 2.35 * s, z), C("#ffffff")); };
const bench = (b: Batch, x: number, z: number, rotY = 0) => { const m = new THREE.Matrix4().makeRotationY(rotY).setPosition(x, 0, z); b.add(B(-0.8, 0.42, -0.2, 0.8, 0.48, 0.2), C("#b8743e"), m); b.add(B(-0.8, 0.5, -0.22, 0.8, 0.85, -0.17), C("#b8743e"), m); for (const sx of [-0.7, 0.7]) b.add(B(sx - 0.04, 0, -0.18, sx + 0.04, 0.42, 0.18), C("#2f3446"), m); };
const plant = (b: Batch, x: number, y: number, z: number, s = 1) => { b.add(cyl(0.18 * s, 0.13 * s, 0.36 * s, 14).translate(x, y + 0.18 * s, z), C("#c8643a")); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.add(sph(0.2 * s, 10).scale(0.7, 1.4, 0.7).translate(x + Math.cos(a) * 0.14 * s, y + (0.55 + (i % 3) * 0.16) * s, z + Math.sin(a) * 0.14 * s), C(i % 2 ? "#4caf50" : "#62ae4c")); } };
const poster = (b: Batch, x: number, y: number, z: number, w: number, h: number, key: string, bg: string, fg: string, text: string, sub?: string, rotY = 0) =>
  b.add(new THREE.PlaneGeometry(w, h).rotateY(rotY).translate(x, y, z), TEX("txt" + key, textTex(key, Math.round(256 * w / h), 256, bg, fg, text, sub)));
const crate = (b: Batch, x: number, z: number, s = 0.6, y = 0, col = "#c98a4e") => { b.add(B(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2), C(col)); b.add(B(x - s / 2 - 0.005, y + s * 0.45, z - s / 2 - 0.005, x + s / 2 + 0.005, y + s * 0.55, z + s / 2 + 0.005), C("#8a5a2a")); };
const shelfBooks = (b: Batch, x0: number, x1: number, y: number, z: number, seed: number) => {
  const r = rng(seed); b.add(B(x0, y - 0.03, z - 0.18, x1, y, z + 0.18), C("#8a5a2a"));
  for (let x = x0 + 0.03; x < x1 - 0.06;) { const w = 0.05 + r() * 0.06, h = 0.2 + r() * 0.12; b.add(B(x, y, z - 0.12, x + w, y + h, z + 0.12), C(["#e0453c", "#3f8fe8", "#f2c230", "#5aaf4a", "#7b5ac9"][Math.floor(r() * 5)])); x += w + 0.01; }
};
const house = (b: Batch, x: number, z: number, w: number, d: number, h: number, wall: string, roof: string, key: string) => {
  b.add(B(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2), TEX("fac" + key, facadeTex(key, wall, "#9fd0f0", 2, 2)));
  b.add(new THREE.ConeGeometry(Math.max(w, d) * 0.75, h * 0.55, 4).rotateY(Math.PI / 4).scale(w / Math.max(w, d), 1, d / Math.max(w, d)).translate(x, h + h * 0.275, z), C(roof));
  b.add(B(x - 0.45, 0, z + d / 2, x + 0.45, 2.0, z + d / 2 + 0.04), C("#8a5a3c"));
};
const ground = (b: Batch, w: number, d: number, col: string, z = 0) => b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, -0.01, z), C(col));
const road = (b: Batch, z: number, w = 60, along = "x" as "x" | "z", x = 0) => {
  if (along === "x") { b.add(new THREE.PlaneGeometry(w, 6).rotateX(-Math.PI / 2).translate(x, 0.0, z), C("#6a6f80")); for (let k = -w / 2; k < w / 2; k += 4) b.add(new THREE.PlaneGeometry(2, 0.16).rotateX(-Math.PI / 2).translate(x + k, 0.005, z), C("#f4f1e6")); }
  else { b.add(new THREE.PlaneGeometry(6, w).rotateX(-Math.PI / 2).translate(x, 0.0, z), C("#6a6f80")); for (let k = -w / 2; k < w / 2; k += 4) b.add(new THREE.PlaneGeometry(0.16, 2).rotateX(-Math.PI / 2).translate(x, 0.005, z + k), C("#f4f1e6")); }
};

// ---------------- background life ----------------
/** a flock of V-shaped birds flapping across the sky */
const birds = (K: Kit2, s: SetName, g: THREE.Group, n: number, y: number, z: number, span = 60, speed = 3) => {
  const list = Array.from({ length: n }, (_, i) => {
    const q = new THREE.Group(); g.add(q);
    const wings = [-1, 1].map((sd) => { const w = mk(q, B(0, -0.02, -0.06, 0.5, 0.02, 0.06), C("#2a2a36"), 0, 0, 0, false); w.scale.x = sd; return w; });
    return { q, wings, i };
  });
  K.mover(s, (t) => list.forEach(({ q, wings, i }) => {
    const u = ((t * speed + i * 7.3) % span) - span / 2;
    q.position.set(u, y + Math.sin(t * 0.7 + i) * 0.6 + (i % 3) * 0.8, z - (i % 2) * 3);
    const f = Math.sin(t * 9 + i) * 0.6; wings.forEach((w, k) => { w.rotation.z = k ? -f : f; });
  }));
};
/** puffy clouds drifting slowly */
const clouds = (K: Kit2, s: SetName, g: THREE.Group, n: number, y: number, z: number, span = 120) => {
  const list = Array.from({ length: n }, (_, i) => {
    const q = new THREE.Group(); g.add(q);
    for (let k = 0; k < 4; k++) mk(q, sph(2.2 + (k % 2), 14), C("#ffffff"), k * 2.4 - 3.6, (k % 2) * 0.8, 0, false);
    return { q, i };
  });
  K.mover(s, (t) => list.forEach(({ q, i }) => q.position.set(((t * 0.8 + i * (span / n)) % span) - span / 2, y + (i % 3) * 3, z - (i % 2) * 15)));
};
/** cars driving along x on a road at z (both lanes) */
const cars = (K: Kit2, s: SetName, g: THREE.Group, z: number, n = 3, span = 60, speed = 6, k: (t: number) => number = () => 1) => {
  const COL = ["#e0453c", "#3f8fe8", "#f2c230", "#5aaf4a", "#ff7fb0", "#ffffff"];
  const list = Array.from({ length: n }, (_, i) => {
    const q = new THREE.Group(); g.add(q);
    mk(q, B(-1.9, 0.3, -0.8, 1.9, 0.95, 0.8), C(COL[i % COL.length]));
    mk(q, B(-1.0, 0.95, -0.75, 1.1, 1.45, 0.75), C("#cfe8f4"));
    for (const [x, zz] of [[-1.2, 0.8], [1.2, 0.8], [-1.2, -0.8], [1.2, -0.8]]) mk(q, cyl(0.32, 0.32, 0.2, 14).rotateX(Math.PI / 2), C("#1d1b22"), x, 0.32, zz);
    return { q, i };
  });
  K.mover(s, (t) => list.forEach(({ q, i }) => {
    const dir = i % 2 ? -1 : 1, v = speed * k(t);
    q.position.set(dir * ((((t * v + i * (span / n)) % span) + span) % span - span / 2), 0, z + (i % 2 ? -1.5 : 1.5)); q.rotation.y = dir > 0 ? 0 : Math.PI;
  }));
};
/** little lights that blink (signs, consoles, roof lights) */
const blinkers = (K: Kit2, s: SetName, g: THREE.Group, pts: [number, number, number, string][], rate = 3) => {
  const ms = pts.map(([x, y, z, col], i) => ({ m: mk(g, sph(0.06, 8), E(col, 2.0), x, y, z, false), i }));
  K.mover(s, (t) => ms.forEach(({ m, i }) => { m.visible = Math.sin(t * rate + i * 1.7) > -0.1; }));
};
/** rising steam / smoke puffs */
const puffs = (K: Kit2, s: SetName, g: THREE.Group, x: number, y: number, z: number, h: number, r: number, col = "#f4f6fb", rate = 0.5) => {
  const ps = [0, 1, 2, 3].map(() => mk(g, sph(r, 12), C(col), x, y, z, false));
  K.mover(s, (t) => ps.forEach((m, i) => { const u = (t * rate + i / 4) % 1; m.position.set(x + Math.sin(u * 5 + i) * r * 0.6, y + u * h, z); m.scale.setScalar(0.4 + u * 1.2); }));
};
/** a flag / banner that waves (3 segments) */
const flag = (K: Kit2, s: SetName, g: THREE.Group, x: number, y: number, z: number, col: string, w = 1.2, h = 0.7) => {
  const segs = [0, 1, 2].map((k) => mk(g, B(0, -h / 2, -0.01, w / 3, h / 2, 0.01), C(col), x + (k * w) / 3, y, z, false));
  K.mover(s, (t) => segs.forEach((m, k) => { m.position.z = z + Math.sin(t * 4 - k) * 0.08 * k; m.rotation.y = Math.sin(t * 4 - k) * 0.25; }));
};
const fanSpin = (K: Kit2, s: SetName, g: THREE.Group, x: number, y: number, z: number, col = "#b8743e") => {
  const fan = new THREE.Group(); fan.position.set(x, y, z); g.add(fan);
  mk(fan, cyl(0.03, 0.03, 0.3, 8), C("#3a3f52"), 0, 0.15, 0, false);
  for (let i = 0; i < 4; i++) { const bl = mk(fan, B(0, -0.02, -0.08, 0.7, 0.0, 0.08), C(col), 0, 0, 0, false); bl.rotation.y = (i * Math.PI) / 2; }
  K.mover(s, (t) => { fan.rotation.y = t * 4; });
};

// ---------------- textures ----------------
const newsTex = () => ctex("news2008", 256, 320, (g) => {
  g.fillStyle = "#f4f1e6"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#1d1420"; g.font = `30px ${FONT}`; g.textAlign = "center";
  g.fillText("THE DAILY", 128, 40); g.fillRect(16, 52, 224, 4); g.font = `52px ${FONT}`; g.fillStyle = "#d8323a"; g.fillText("RECESSION!", 128, 110);
  g.fillStyle = "#1d1420"; g.font = `34px ${FONT}`; g.fillText("2008", 128, 150); g.fillStyle = "#8a8478"; for (let i = 0; i < 7; i++) g.fillRect(20, 175 + i * 18, 100 + (i % 3) * 30, 8);
  g.fillStyle = "#9aa4b4"; g.fillRect(140, 170, 96, 110);
});
const dialTex = () => ctex("econDial", 512, 256, (g) => {
  const cols = ["#e0453c", "#f2a020", "#f2c230", "#8acb4a", "#3fae5a"];
  for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(256, 250); g.arc(256, 250, 240, Math.PI + (i * Math.PI) / 5, Math.PI + ((i + 1) * Math.PI) / 5); g.closePath(); g.fillStyle = cols[i]; g.fill(); }
  g.beginPath(); g.arc(256, 250, 120, Math.PI, 0); g.fillStyle = "#fff6e0"; g.fill();
  g.fillStyle = "#1d1420"; g.font = `40px ${FONT}`; g.textAlign = "center"; g.fillText("ECONOMY", 256, 230);
});
const screenTex = (key: string, up: number) => ctex("scr" + key, 512, 288, (g) => {
  g.fillStyle = "#13203a"; g.fillRect(0, 0, 512, 288); g.strokeStyle = "#2a3a5a"; g.lineWidth = 2;
  for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 288); g.stroke(); }
  g.strokeStyle = up > 0 ? "#5aff8a" : "#ff5a5a"; g.lineWidth = 10; g.lineJoin = "round"; g.beginPath();
  const r = rng(key.length * 7 + (up > 0 ? 3 : 9));
  for (let i = 0; i <= 16; i++) { const x = 20 + i * 29, y = 150 - up * i * 6 + (r() - 0.5) * 40; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.stroke();
});
const tickerTex = () => ctex("ticker", 1024, 64, (g) => {
  g.fillStyle = "#101418"; g.fillRect(0, 0, 1024, 64); g.font = `40px ${FONT}`; g.textBaseline = "middle";
  const items = [["PIZZA CO", "+2.1%", 1], ["SHOE INC", "-0.8%", 0], ["COFFEE", "+1.4%", 1], ["CARS", "-1.9%", 0], ["TOYS", "+0.6%", 1], ["BOOKS", "+3.2%", 1]] as const;
  let x = 10; for (const [n, v, up] of items) { g.fillStyle = "#ffffff"; g.fillText(n, x, 34); x += g.measureText(n).width + 12; g.fillStyle = up ? "#5aff8a" : "#ff5a5a"; g.fillText((up ? "▲" : "▼") + v, x, 34); x += g.measureText("▲" + v).width + 40; }
});
const mapTex = () => ctex("worldmap", 1024, 512, (g, r) => {
  g.fillStyle = "#3f8fe8"; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#5aaf4a";
  const blob = (cx: number, cy: number, rx: number, ry: number) => { for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(cx + (r() - 0.5) * rx, cy + (r() - 0.5) * ry, rx * 0.4, ry * 0.4, r() * 3, 0, Math.PI * 2); g.fill(); } };
  blob(220, 170, 200, 140); blob(300, 360, 110, 160); blob(540, 160, 140, 110); blob(560, 330, 120, 160); blob(780, 190, 230, 150); blob(860, 400, 100, 70);
  g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(1024, i * 64); g.stroke(); }
});
const cuneiTex = () => ctex("cunei", 256, 512, (g, r) => {
  g.fillStyle = "#8a8498"; g.fillRect(0, 0, 256, 512); g.fillStyle = "#3a3448";
  for (let y = 30; y < 500; y += 24) for (let x = 20; x < 236; x += 18 + r() * 10) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y + 4); g.lineTo(x, y + 8); g.fill(); if (r() < 0.4) g.fillRect(x + 4, y - 6, 3, 14); }
});
const brickTex = () => ctex("bricks2", 256, 256, (g) => {
  g.fillStyle = "#b8654a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#e8d8c0"; g.lineWidth = 4;
  for (let y = 0; y < 8; y++) { g.beginPath(); g.moveTo(0, y * 32); g.lineTo(256, y * 32); g.stroke(); for (let x = 0; x < 5; x++) { const xx = x * 64 + (y % 2) * 32; g.beginPath(); g.moveTo(xx, y * 32); g.lineTo(xx, y * 32 + 32); g.stroke(); } }
});
const marbleTex = () => ctex("marble", 512, 512, (g, r) => {
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#f2ede4" : "#dcd4c6"; g.fillRect(x * 64, y * 64, 64, 64); }
  g.strokeStyle = "rgba(150,140,130,0.4)"; g.lineWidth = 2; for (let i = 0; i < 20; i++) { g.beginPath(); g.moveTo(r() * 512, r() * 512); g.lineTo(r() * 512, r() * 512); g.stroke(); }
});
const scoreTex = () => ctex("scoreScr", 512, 288, (g) => {
  g.fillStyle = "#13203a"; g.fillRect(0, 0, 512, 288);
  const cols = ["#e0453c", "#f2a020", "#f2c230", "#8acb4a", "#3fae5a"];
  for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(256, 250, 200, Math.PI + (i * Math.PI) / 5, Math.PI + ((i + 1) * Math.PI) / 5); g.lineWidth = 46; g.strokeStyle = cols[i]; g.stroke(); }
  g.fillStyle = "#ffffff"; g.font = `40px ${FONT}`; g.textAlign = "center"; g.fillText("CREDIT SCORE", 256, 60);
});
const carpetTex = () => ctex("carpet", 256, 256, (g) => { g.fillStyle = "#8a3a4a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#e8c060"; g.lineWidth = 8; g.strokeRect(20, 20, 216, 216); g.strokeRect(50, 50, 156, 156); });
const pizzaTop = () => ctex("pizzaTop2", 512, 512, (g, r) => {
  g.fillStyle = "#f2c230"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#c8302a"; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(r() * 512, r() * 512, 26, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#4caf50"; for (let i = 0; i < 24; i++) g.fillRect(r() * 512, r() * 512, 18, 10);
});

export function buildSets2(K: Kit2) {
  // ======================= TOWN: the money loop (Recession) =======================
  {
    const s = "town" as const, g = K.G(s), b = new Batch();
    ground(b, 70, 60, "#8cc46a");
    road(b, 0, 70); road(b, 0, 60, "z");
    for (const [x, z] of [[-3.3, -3.3], [3.3, -3.3], [-3.3, 3.3], [3.3, 3.3]]) b.add(new THREE.PlaneGeometry(0.4, 0.4).rotateX(-Math.PI / 2).translate(x, 0.01, z), C("#d8d0c4"));
    // cafe (north-west), shoe shop (north-east), worker houses (south), a factory (far east)
    b.add(B(-9, 0, -9, -5, 3.2, -5.5), C("#f4d8a8")); b.add(new THREE.PlaneGeometry(4.2, 1.0).rotateX(-Math.PI / 2 + 0.5).translate(-7, 2.5, -5.0), TEX("stCafe", stripeTex("cafe", "#7a4a2a", "#fff6e8")));
    poster(b, -7, 2.95, -5.49, 2.6, 0.5, "cafeSign", "#7a4a2a", "#fff6d8", "CAFÉ");
    b.add(B(-8.2, 0, -5.52, -7.4, 2.0, -5.48), C("#5a3420")); b.add(B(-6.8, 0.9, -5.52, -5.6, 2.0, -5.48), C("#9fd8ff"));
    for (const x of [-8.4, -6.0]) { b.add(cyl(0.35, 0.35, 0.05, 16).translate(x, 0.75, -3.8), C("#ffffff")); b.add(cyl(0.05, 0.05, 0.75, 8).translate(x, 0.37, -3.8), C("#2f3446")); }
    b.add(B(5, 0, -9, 9, 3.4, -5.5), C("#c8e0f8")); poster(b, 7, 2.95, -5.49, 2.6, 0.5, "shoeSign", "#3f8fe8", "#ffffff", "SHOES");
    b.add(B(5.6, 0.6, -5.52, 8.4, 2.0, -5.48), C("#9fd8ff"));
    for (let i = 0; i < 4; i++) b.add(B(5.8 + i * 0.65, 0.65, -5.6, 6.2 + i * 0.65, 0.85, -5.55), C(["#e0453c", "#f2c230", "#5aaf4a", "#7b5ac9"][i]));
    house(b, -9.5, 3.8, 3.6, 3.2, 3, "#f8c8a0", "#c8503a", "tw1"); house(b, -13.5, 9, 3.2, 3, 2.8, "#c8e8c8", "#5a7ac8", "tw2"); house(b, -7.5, 11.5, 3.4, 3, 3, "#f4e0a8", "#c8503a", "tw3");
    b.add(B(10, 0, 4, 16, 4.5, 10), C("#b8a890")); b.add(cyl(0.5, 0.6, 7, 16).translate(14.5, 3.5, 5), C("#7a7f8a"));
    for (const [x, z] of [[-12, -2], [-11, 12], [12, -9], [-2, 13], [8, 13], [-14, 4]]) tree(b, x, z, 1.1);
    for (const [x, z] of [[-3.6, -6], [3.6, 6], [-3.6, 6], [3.6, -6]]) lampPost(b, x, z);
    bench(b, -6, 3.8, 0); bench(b, 7, 3.8, 0);
    for (let i = 0; i < 6; i++) b.add(B(-12 + i * 0.5, 0, 6.2, -11.94 + i * 0.5, 0.7, 6.26), C("#ffffff"));
    b.build(g);
    // windows that glow while the economy is busy
    const lit = [[-7, 1.4, -5.47], [7, 1.3, -5.47], [-9.5, 1.6, 5.42], [-13.5, 1.5, 10.52], [-7.5, 1.6, 13.02]].map(([x, y, z]) => mk(g, new THREE.PlaneGeometry(0.9, 0.6), E("#ffe08a", 1.3), x, y, z, false));
    const coins = Array.from({ length: 16 }, () => mk(g, cyl(0.28, 0.28, 0.08, 18).rotateX(Math.PI / 2), E("#ffcf33", 1.25), 0, 0, 0, false));
    clouds(K, s, g, 5, 18, -30); birds(K, s, g, 5, 11, -8); cars(K, s, g, 0, 3, 70, 6, econK); puffs(K, s, g, 14.5, 7.2, 5, 4, 0.7, "#e6e8ee", 0.3);
    K.mover(s, (t) => {
      const k = econK(t);
      lit.forEach((m, i) => { m.visible = k > 0.35 + i * 0.1 || Math.sin(t * 2 + i) > 0.8; });
      coins.forEach((m, i) => { const on = i < Math.round(5 + 11 * k); m.visible = on; const p = LOOP2(t * 0.08 * (0.4 + 0.6 * k) + i / 16, k); m.position.set(p[0], p[1] + Math.sin(t * 4 + i) * 0.08, p[2]); m.rotation.y = t * 3 + i; });
    });
  }

  // ======================= CAFE interior (Recession) =======================
  {
    const s = "cafe" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(9, 7).rotateX(-Math.PI / 2).translate(0, 0, 0.5), TEX("flCafe", tileFloor("cafe", "#e8d8c0", "#7a4a2a")));
    b.add(B(-4.5, 0, -3.15, 4.5, 3.2, -3), C("#f4e0c0"));
    b.add(B(-4.65, 0, -3.15, -4.5, 3.2, 4), C("#e8cca8")); b.add(B(4.5, 0, -3.15, 4.65, 3.2, 4), C("#e8cca8"));
    b.add(B(4.49, 0.9, -1.8, 4.5, 2.4, 2.5), C("#9fd8ff")); // big side window
    // menu board, shelves with cups and bags of beans, framed pictures
    b.add(B(-1.6, 1.7, -2.99, 1.8, 2.8, -2.95), C("#2a2a30"));
    poster(b, 0.1, 2.25, -2.94, 3.2, 1.0, "menu", "#2a2a30", "#ffffff", "COFFEE  $3", "TEA $2 · CAKE $4");
    shelfBooks(b, -4.2, -2.2, 1.6, -2.85, 3); shelfBooks(b, 2.4, 4.3, 1.9, -2.85, 5);
    for (let i = 0; i < 5; i++) b.add(cyl(0.06, 0.05, 0.1, 10).translate(-4.0 + i * 0.4, 2.31, -2.85), C(["#ffffff", "#e0453c", "#3f8fe8"][i % 3]));
    for (const [x, c] of [[-3.6, "#f2c230"], [3.4, "#7b5ac9"]] as const) { b.add(B(x - 0.4, 2.3, -2.99, x + 0.4, 2.9, -2.97), C("#6a4a3a")); b.add(B(x - 0.34, 2.36, -2.97, x + 0.34, 2.84, -2.96), C(c)); }
    // the counter with an espresso machine, cash register, pastry case
    b.add(B(-1.8, 0, -2.3, 2.6, 1.0, -1.6), C("#7a4a2a")); b.add(B(-1.85, 1.0, -2.35, 2.65, 1.06, -1.55), C("#f4efe4"));
    b.add(B(-1.4, 1.06, -2.25, -0.4, 1.6, -1.8), C("#c8ccd8")); b.add(B(-1.3, 1.5, -1.81, -0.5, 1.56, -1.78), C("#2a2a30"));
    b.add(cyl(0.05, 0.05, 0.15, 8).translate(-1.1, 1.14, -1.75), C("#2a2a30")); b.add(cyl(0.05, 0.05, 0.15, 8).translate(-0.7, 1.14, -1.75), C("#2a2a30"));
    b.add(B(0.2, 1.06, -2.2, 1.4, 1.5, -1.65), C("#cfe8f4")); for (let i = 0; i < 5; i++) b.add(sph(0.09, 10).scale(1.3, 0.7, 1).translate(0.35 + i * 0.22, 1.16, -1.9), C(["#d89a4a", "#ff7fb0", "#7a4a2a"][i % 3]));
    b.add(B(1.8, 1.06, -2.15, 2.4, 1.3, -1.75), C("#3a3f52"));
    // tables + chairs (customers are gone)
    for (const [x, z] of [[-2.6, 0.6], [0.4, 1.4], [2.8, 0.4], [-1.2, 2.8], [2.0, 2.8]]) {
      b.add(cyl(0.45, 0.45, 0.05, 20).translate(x, 0.75, z), C("#ffffff")); b.add(cyl(0.05, 0.05, 0.75, 8).translate(x, 0.37, z), C("#2f3446"));
      for (const a of [0, Math.PI]) { const cx = x + Math.cos(a) * 0.75, cz = z + Math.sin(a) * 0.75; b.add(B(cx - 0.2, 0.42, cz - 0.2, cx + 0.2, 0.46, cz + 0.2), C("#c98a4e")); b.add(B(cx - 0.2, 0, cz - 0.2, cx - 0.16, 0.42, cz - 0.16), C("#2f3446")); b.add(B(cx + 0.16, 0, cz + 0.16, cx + 0.2, 0.42, cz + 0.2), C("#2f3446")); }
    }
    plant(b, -4.1, 0, 1.6, 1.3); plant(b, 4.1, 0, -2.6, 1.1);
    for (const x of [-2.5, 0.5, 3]) { b.add(cyl(0.01, 0.01, 0.8, 6).translate(x, 2.8, 0.4), C("#2a2a30")); b.add(new THREE.ConeGeometry(0.25, 0.22, 16, 1, true).translate(x, 2.3, 0.4), C("#3f8fe8")); }
    b.build(g);
    const bulbs = [-2.5, 0.5, 3].map((x) => mk(g, sph(0.08, 10), E("#fff2c0", 1.6), x, 2.22, 0.4, false));
    const cups = [[-2.6, 0.6], [0.4, 1.4], [2.8, 0.4], [-1.2, 2.8], [2.0, 2.8]].map(([x, z]) => mk(g, cyl(0.06, 0.05, 0.1, 10), C("#ffffff"), x, 0.83, z, false));
    puffs(K, s, g, -0.9, 1.25, -1.7, 0.7, 0.06, "#ffffff", 0.9);
    fanSpin(K, s, g, -0.5, 3.0, 1.6, "#7a4a2a");
    cars(K, s, g, 9, 2, 40, 5);
    K.mover(s, (t) => {
      const busy = 1 - sm(t, CUE2.scared, CUE2.cutWorker);
      cups.forEach((m, i) => { m.visible = i < Math.round(1 + 4 * busy); });
      bulbs.forEach((m, i) => { m.visible = busy > 0.3 || i !== 1 || Math.sin(t * 13) > 0; });
    });
  }

  // ======================= KIOSK 2008 (Recession): a newspaper stand on a city corner =======================
  {
    const s = "kiosk" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2), C("#d8d0c4")); road(b, 6, 50);
    for (const [x, w, h, col, key] of [[-10, 7, 14, "#a8c8e8", "k1"], [-2, 8, 18, "#f2c8a0", "k2"], [7, 7, 12, "#c8e0b0", "k3"], [15, 6, 16, "#e8b0b8", "k4"]] as const)
      b.add(B(x - w / 2, 0, -10, x + w / 2, h, -4), TEX("fac" + key, facadeTex(key, col, "#9fd0f0", 5, 3)));
    // the kiosk: green box, roof, newspapers racks
    b.add(B(-1.2, 0, -1.6, 1.2, 2.3, -0.4), C("#2f8f6a")); b.add(B(-1.45, 2.3, -1.85, 1.45, 2.45, 0.0), C("#1e6a4a"));
    poster(b, 0, 2.38, 0.005, 2.6, 0.24, "kioskSign", "#1e6a4a", "#fff6d8", "NEWS");
    b.add(B(-1.1, 0.8, -0.41, 1.1, 1.0, -0.2), C("#1e6a4a"));
    for (let i = 0; i < 4; i++) b.add(new THREE.PlaneGeometry(0.45, 0.56).rotateX(-0.3).translate(-0.8 + i * 0.53, 1.35, -0.38), TEX("news2008", newsTex()));
    for (let i = 0; i < 3; i++) b.add(new THREE.PlaneGeometry(0.4, 0.5).translate(-0.6 + i * 0.6, 1.8, -0.399), TEX("news2008", newsTex()));
    b.add(B(-0.4, 0.9, -0.2, 0.4, 1.02, 0.1), C("#f4f1e6")); // a stack on the counter
    lampPost(b, -4, 2.5); lampPost(b, 4.5, 2.5); bench(b, 3, 1.4); tree(b, -6.5, 1.5, 1.1);
    b.add(cyl(0.3, 0.25, 0.9, 14).translate(2, 0.45, -0.2), C("#3a3f52")); // bin
    b.build(g);
    cars(K, s, g, 6, 4, 50, 7); birds(K, s, g, 4, 14, -6); clouds(K, s, g, 4, 26, -40);
    const papers = [0, 1, 2].map((i) => mk(g, new THREE.PlaneGeometry(0.4, 0.3), TEX("news2008", newsTex()), -3 + i, 0.2, 2, false));
    K.mover(s, (t) => papers.forEach((m, i) => { const u = (t * 0.25 + i / 3) % 1; m.position.set(-8 + u * 16, 0.15 + Math.abs(Math.sin(t * 3 + i)) * 0.8, 1.8 + i * 0.6); m.rotation.set(t + i, t * 1.3, t * 0.7); }));
  }

  // ======================= BANK hall (Interest, Debt, Mortgage) =======================
  {
    const s = "bank" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(18, 12).rotateX(-Math.PI / 2).translate(0, 0, 0.5), TEX("marble", rep(marbleTex(), 3, 2)));
    b.add(B(-9, 0, -5.2, 9, 6, -5), C("#efe4cc"));
    b.add(B(-9.15, 0, -5.2, -9, 6, 6), C("#e4d6b8")); b.add(B(9, 0, -5.2, 9.15, 6, 6), C("#e4d6b8"));
    for (const x of [-7.5, -4.5, 4.5, 7.5]) { b.add(cyl(0.35, 0.4, 5.6, 20).translate(x, 2.8, -4.4), C("#f8f2e4")); b.add(B(x - 0.5, 5.6, -4.9, x + 0.5, 5.8, -3.9), C("#e8dcc4")); b.add(B(x - 0.5, 0, -4.9, x + 0.5, 0.2, -3.9), C("#e8dcc4")); }
    poster(b, 0, 4.9, -4.98, 5, 0.9, "bankSign", "#1f3a6a", "#ffe36a", "CITY BANK");
    // teller counter with glass partitions and windows
    b.add(B(-4, 0, -2.4, 4, 1.1, -1.6), C("#7a4a2a")); b.add(B(-4.05, 1.1, -2.45, 4.05, 1.18, -1.55), C("#f4efe4"));
    for (let x = -4; x <= 4; x += 2) b.add(B(x - 0.04, 1.18, -2.1, x + 0.04, 2.4, -2.0), C("#c9a44a"));
    b.add(B(-4, 2.35, -2.1, 4, 2.45, -2.0), C("#c9a44a"));
    b.add(new THREE.PlaneGeometry(8, 1.17).translate(0, 1.77, -2.05), lam("glassB", () => ({ color: "#cfe8f4", transparent: true, opacity: 0.35 })));
    for (let i = 0; i < 4; i++) poster(b, -3 + i * 2, 2.6, -2.04, 1.2, 0.26, "tel" + i, "#1f3a6a", "#ffffff", `WINDOW ${i + 1}`);
    // the round vault door (right), coin stacks, a big clock, rope barriers, plants
    b.add(cyl(1.6, 1.6, 0.35, 40).rotateX(Math.PI / 2).translate(6.2, 2.0, -4.8), C("#a8adb8"));
    b.add(cyl(1.25, 1.25, 0.1, 40).rotateX(Math.PI / 2).translate(6.2, 2.0, -4.58), C("#c8ccd8"));
    for (let i = 0; i < 5; i++) for (let k = 0; k < 4 + i % 3; k++) b.add(cyl(0.18, 0.18, 0.06, 16).translate(-6.5 + i * 0.45, 0.03 + k * 0.065, -3.4), C("#ffcf33"));
    b.add(cyl(0.6, 0.6, 0.08, 32).rotateX(Math.PI / 2).translate(-6, 3.8, -4.95), C("#ffffff"));
    for (const x of [-3, -1, 1, 3]) { b.add(cyl(0.05, 0.08, 0.95, 10).translate(x, 0.47, 0.4), C("#c9a44a")); b.add(sph(0.08, 10).translate(x, 0.98, 0.4), C("#c9a44a")); }
    for (const x of [-2, 0, 2]) b.add(new THREE.TorusGeometry(1, 0.035, 8, 20, Math.PI).rotateX(Math.PI).scale(1, 0.25, 1).translate(x, 0.88, 0.4), C("#c8302a"));
    plant(b, -8.3, 0, -3.8, 1.6); plant(b, 8.3, 0, 2, 1.6); plant(b, -8.3, 0, 3, 1.4);
    // the wall screen (credit score) above the vault side
    b.add(B(1.8, 3.2, -4.99, 4.6, 4.7, -4.95), C("#2a2a30"));
    b.add(new THREE.PlaneGeometry(2.6, 1.4).translate(3.2, 3.95, -4.94), TEX("scoreScr", scoreTex()));
    b.build(g);
    const wheel = new THREE.Group(); wheel.position.set(6.2, 2.0, -4.5); g.add(wheel);
    for (let i = 0; i < 3; i++) { const sp = mk(wheel, B(-0.9, -0.05, -0.05, 0.9, 0.05, 0.05), C("#8a8f9a"), 0, 0, 0, false); sp.rotation.z = (i * Math.PI) / 3; }
    const needle = mk(g, B(-0.02, 0, -0.01, 0.02, 0.6, 0.01), C("#ffffff"), 3.2, 3.4, -4.93, false);
    const hands = [0.45, 0.3].map((L) => mk(g, B(-0.02, 0, -0.01, 0.02, L, 0.01), C("#1d1420"), -6, 3.8, -4.9, false));
    fanSpin(K, s, g, -2, 5.6, 1.5, "#c9a44a"); fanSpin(K, s, g, 3, 5.6, 1.5, "#c9a44a");
    blinkers(K, s, g, [[-3, 2.3, -2.03, "#5aff8a"], [-1, 2.3, -2.03, "#5aff8a"], [1, 2.3, -2.03, "#ff5a5a"], [3, 2.3, -2.03, "#5aff8a"]], 2);
    K.mover(s, (t) => {
      wheel.rotation.z = t * 0.6;
      const sc = 0.5 + 0.9 * sm(t, CUE2.onTime, CUE2.onTime + 0.8) - 1.2 * sm(t, CUE2.miss, CUE2.miss + 0.8);
      needle.rotation.z = 1.2 - sc * 1.2 + Math.sin(t * 2) * 0.02;
      hands[0].rotation.z = -t * 1.2; hands[1].rotation.z = -t * 0.1;
    });
  }

  // ======================= SNOW HILL (Interest: compound snowball; Debt: it rolls the other way) =======================
  {
    const s = "snowhill" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2).translate(0, -0.02, 0), C("#eef4fb"));
    // the slope: a wide plane from (-12, 6.6) down to (12, -0.6) along x
    const ang = Math.atan(0.3), L = 24 / Math.cos(ang);
    b.add(new THREE.PlaneGeometry(L, 12).rotateX(-Math.PI / 2).rotateZ(-ang).translate(0, 3.0, -3), C("#f6faff"));
    b.add(B(-14, 0, -9, -10, 6.6, 3), C("#f6faff")); // the top plateau block
    for (let i = 0; i < 9; i++) { const x = -9 + i * 2.2; pine(b, x, SLOPE_Y(x) - 0.2, -8.2 + (i % 2), 1.2 + (i % 3) * 0.2); }
    for (const [x, z] of [[-12, -6], [-11, 1.5], [12, -7], [14, 2], [9, 4], [-6, 5]]) pine(b, x, x < -10 ? 6.6 : 0, z, 1.4);
    // a cabin at the bottom right, a sled, a sign post
    b.add(B(10, 0, -9, 14, 2.6, -6), C("#8a5a34")); b.add(new THREE.ConeGeometry(3.2, 1.6, 4).rotateY(Math.PI / 4).scale(1, 1, 0.8).translate(12, 3.4, -7.5), C("#ffffff"));
    b.add(B(11.6, 0, -6.02, 12.4, 1.8, -5.98), C("#5a3420")); b.add(B(10.6, 1.0, -6.02, 11.3, 1.6, -5.98), E("#ffe08a", 1.1));
    b.add(B(6, 0.1, 2, 7.4, 0.2, 2.5), C("#e0453c"));
    b.build(g);
    const ball = mk(g, sph(1, 24), lam("snowball", () => ({ color: "#ffffff" })), 0, 0, -3);
    const coinsOn = Array.from({ length: 10 }, () => mk(g, cyl(0.12, 0.12, 0.03, 12).rotateX(Math.PI / 2), C("#ffcf33"), 0, 0, 0, false));
    const flakes = Array.from({ length: 40 }, (_, i) => mk(g, sph(0.05, 6), C("#ffffff"), 0, 0, 0, false));
    puffs(K, s, g, 13, 3.6, -7.5, 3, 0.35, "#e6e8ee", 0.35);
    clouds(K, s, g, 4, 20, -40); birds(K, s, g, 3, 12, -10);
    K.mover(s, (t) => {
      const x = snowX(t), r = snowR(t);
      ball.scale.setScalar(r); ball.position.set(x, SLOPE_Y(x) + r * 0.95, -3); ball.rotation.z = -x / Math.max(0.3, r);
      coinsOn.forEach((m, i) => { const a = i * 0.62 + ball.rotation.z, e = (i % 3 - 1) * 0.5; m.visible = r > 0.5; m.position.set(x + Math.cos(a) * r * 1.01, ball.position.y + Math.sin(a) * r * 1.01 * Math.cos(e), -3 + Math.sin(e) * r); m.rotation.set(0, 0, a); m.lookAt(ball.position); });
      flakes.forEach((m, i) => { const u = (t * 0.15 + (i * 0.618) % 1) % 1; m.position.set(-16 + ((i * 3.7) % 32), 12 - u * 12, -8 + ((i * 2.3) % 14)); });
    });
  }

  // ======================= BABYLON (Interest): mudbrick market, ziggurat, Hammurabi's stone =======================
  {
    const s = "babylon" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(50, 40).rotateX(-Math.PI / 2).translate(0, -0.01, 0), C("#e8cc90"));
    for (let i = 0; i < 4; i++) b.add(B(-6 + i * 1.5 - 4, i * 2.2, -24 + i * 1.5, 6 - i * 1.5 + 4, (i + 1) * 2.2, -14 - i * 1.5), C(["#c89a60", "#d4a86a", "#c89a60", "#d4a86a"][i]));
    b.add(B(-1.2, 8.8, -20, 1.2, 10.6, -18), C("#3f6fb5"));
    for (const [x0, x1] of [[-14, -4], [4, 14]] as const) { b.add(B(x0, 0, -8, x1, 3.6, -6.8), C("#d8b07a")); for (let x = x0; x < x1; x += 1.0) b.add(B(x, 3.6, -8, x + 0.5, 4.1, -6.8), C("#d8b07a")); }
    b.add(B(-4, 0, -8, -3, 5, -6.8), C("#3f6fb5")); b.add(B(3, 0, -8, 4, 5, -6.8), C("#3f6fb5")); // the blue gate towers
    // Hammurabi's stone (stele), a tall dark stone with carved writing
    b.add(B(1.0, 0.15, -2.45, 2.2, 2.75, -1.95), C("#5a5468"));
    b.add(new THREE.PlaneGeometry(1.1, 2.4).translate(1.6, 1.45, -1.94), TEX("cunei", cuneiTex()));
    b.add(cyl(0.6, 0.6, 0.5, 20, ).rotateX(Math.PI / 2).scale(1, 0.6, 1).translate(1.6, 2.75, -2.2), C("#5a5468"));
    b.add(B(0.9, 0, -2.9, 2.3, 0.15, -1.5), C("#b89a70"));
    // market stalls with awnings, pots, baskets, palms
    for (const [x, col] of [[-7, "#c8302a"], [7.5, "#3f6fb5"]] as const) {
      b.add(B(x - 1.2, 0, -4.5, x + 1.2, 0.9, -3.6), C("#b8743e"));
      b.add(new THREE.PlaneGeometry(2.8, 1.2).rotateX(-Math.PI / 2 + 0.3).translate(x, 2.2, -3.9), C(col));
      for (const dx of [-1.1, 1.1]) b.add(B(x + dx - 0.05, 0, -4.4, x + dx + 0.05, 2.2, -4.3), C("#8a5a2a"));
      for (let i = 0; i < 4; i++) b.add(sph(0.18, 10).scale(1, 1.2, 1).translate(x - 0.8 + i * 0.5, 1.1, -4.0), C(["#c86a3a", "#e8b060", "#8a5a2a"][i % 3]));
    }
    for (const [x, z] of [[-11, -2], [11, -3], [-9, 4], [12, 3]]) { b.add(cyl(0.15, 0.22, 4.5, 8).translate(x, 2.25, z), C("#8a6a3a")); for (let i = 0; i < 6; i++) b.add(new THREE.ConeGeometry(0.25, 2.4, 6).rotateZ(Math.PI / 2 + 0.4).rotateY(i * 1.05).translate(x, 4.6, z), C("#4a9a3a")); }
    for (let i = 0; i < 6; i++) b.add(cyl(0.22, 0.3, 0.6, 12).translate(-3 + (i % 3) * 0.6, 0.3, 1.5 + Math.floor(i / 3) * 0.6), C("#c86a3a"));
    b.build(g);
    flag(K, s, g, -3.5, 5.6, -7.4, "#ffd23e"); flag(K, s, g, 3.5, 5.6, -7.4, "#ffd23e");
    birds(K, s, g, 4, 13, -12); clouds(K, s, g, 3, 24, -50);
  }

  // ======================= CONTROL ROOM of a central bank (Interest) =======================
  {
    const s = "control" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(16, 10).rotateX(-Math.PI / 2).translate(0, 0, 0.5), C("#2a3a5a"));
    b.add(B(-8, 0, -4.6, 8, 5, -4.4), C("#3a4a6a")); b.add(B(-8.15, 0, -4.6, -8, 5, 5), C("#33435f")); b.add(B(8, 0, -4.6, 8.15, 5, 5), C("#33435f"));
    // big wall screen + the thermostat dial
    b.add(B(-6.5, 2.0, -4.4, -0.5, 4.6, -4.3), C("#1a1a24"));
    b.add(B(1.2, 1.6, -4.4, 5.6, 4.8, -4.32), C("#1a1a24"));
    b.add(new THREE.CircleGeometry(1.4, 40).translate(3.4, 3.2, -4.27), lam("thermo", () => ({ map: ctex("thermoDial", 256, 256, (q) => { const gr = q.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "#3f8fe8"); gr.addColorStop(0.5, "#f4f6fb"); gr.addColorStop(1, "#e0453c"); q.fillStyle = gr; q.fillRect(0, 0, 256, 256); q.fillStyle = "#1d1420"; q.font = `30px ${FONT}`; q.textAlign = "center"; q.fillText("COLD", 50, 140); q.fillText("HOT", 206, 140); }) })));
    // desks with monitors in two rows
    for (const z of [-1.8, 0.8]) for (let i = 0; i < 4; i++) {
      const x = -5.4 + i * 3.6; b.add(B(x - 1.2, 0.72, z - 0.5, x + 1.2, 0.78, z + 0.5), C("#c8ccd8")); b.add(B(x - 1.1, 0, z - 0.45, x - 1.0, 0.72, z + 0.45), C("#5a5f6a")); b.add(B(x + 1.0, 0, z - 0.45, x + 1.1, 0.72, z + 0.45), C("#5a5f6a"));
      for (const dx of [-0.5, 0.5]) { b.add(B(x + dx - 0.35, 0.8, z - 0.32, x + dx + 0.35, 1.25, z - 0.28), C("#1a1a24")); b.add(B(x + dx - 0.05, 0.78, z - 0.3, x + dx + 0.05, 0.82, z - 0.2), C("#1a1a24")); }
      b.add(B(x - 1.1, 0.4, z + 0.6, x - 0.6, 0.45, z + 1.1), C("#3a3f52"));
    }
    // the big lever on a pedestal (front centre)
    b.add(B(-0.4, 0, -0.1, 0.4, 0.9, 0.5), C("#c8ccd8")); b.add(B(-0.45, 0.9, -0.15, 0.45, 0.98, 0.55), C("#8a8f9a"));
    poster(b, 0, 0.55, 0.51, 0.7, 0.24, "rateLbl", "#1d1420", "#ffe36a", "RATES");
    b.build(g);
    const wall = mk(g, new THREE.PlaneGeometry(5.8, 2.4), E("#ffffff", 1.0), -3.5, 3.3, -4.29, false);
    const upM = lam("scrUp", () => ({ map: screenTex("ctlUp", 1), emissive: "#ffffff", emissiveMap: screenTex("ctlUp", 1) }));
    wall.material = upM;
    const scr = [] as THREE.Mesh[];
    for (const z of [-1.8, 0.8]) for (let i = 0; i < 4; i++) for (const dx of [-0.5, 0.5]) scr.push(mk(g, new THREE.PlaneGeometry(0.62, 0.38), E(["#5affa0", "#7fd8ff", "#ffd23e"][(i + (dx > 0 ? 1 : 0)) % 3], 1.0), -5.4 + i * 3.6 + dx, 1.025, z - 0.275, false));
    const needle = mk(g, B(-0.03, 0, -0.01, 0.03, 1.2, 0.01), C("#1d1420"), 3.4, 3.2, -4.22, false);
    const lever = new THREE.Group(); lever.position.set(0, 0.98, 0.2); g.add(lever);
    mk(lever, cyl(0.04, 0.04, 0.5, 8), C("#5a5f6a"), 0, 0.25, 0); mk(lever, sph(0.1, 12), C("#e0453c"), 0, 0.5, 0);
    blinkers(K, s, g, Array.from({ length: 14 }, (_, i) => [-7.6 + (i % 7) * 0.25, 1.2 + Math.floor(i / 7) * 0.3, -4.38, ["#5aff8a", "#ff5a5a", "#ffd23e"][i % 3]] as [number, number, number, string]), 5);
    K.mover(s, (t) => {
      const hot = sm(t, CUE2.hot, CUE2.hot + 0.6) - sm(t, CUE2.raise + 0.8, CUE2.raise + 2.5) - sm(t, CUE2.cold, CUE2.cold + 0.6) + sm(t, CUE2.lower + 0.4, CUE2.lower + 1.6);
      needle.rotation.z = -hot * 1.1 + Math.sin(t * 3) * 0.03;
      lever.rotation.x = -0.7 * sm(t, CUE2.raise, CUE2.raise + 0.3) + 0.7 * sm(t, CUE2.raise + 1.2, CUE2.raise + 1.5) + 0.7 * sm(t, CUE2.lower, CUE2.lower + 0.3);
      scr.forEach((m, i) => { m.visible = Math.sin(t * 2 + i * 1.3) > -0.7; });
    });
  }

  // ======================= CIVIC street (Taxes; Debt: country bonds) =======================
  {
    const s = "civic" as const, g = K.G(s), b = new Batch();
    ground(b, 80, 60, "#8cc46a"); road(b, 4, 80);
    b.add(new THREE.PlaneGeometry(80, 3).rotateX(-Math.PI / 2).translate(0, 0.004, 0.0), C("#d8d0c4"));
    // the government building at the back centre (columns, dome)
    b.add(B(-7, 0, -22, 7, 1, -14), C("#e8dcc4")); b.add(B(-6, 1, -21, 6, 7, -16), C("#f4efe4"));
    for (let i = 0; i < 7; i++) b.add(cyl(0.35, 0.35, 6, 16).translate(-4.5 + i * 1.5, 4, -15.4), C("#ffffff"));
    b.add(new THREE.ConeGeometry(7.2, 2.2, 4).rotateY(Math.PI / 4).scale(1, 1, 0.45).translate(0, 8.1, -16.5), C("#e8dcc4"));
    b.add(sph(3, 24).scale(1, 0.8, 1).translate(0, 9, -19), C("#c9d8e8"));
    poster(b, 0, 6.6, -15.0, 6, 0.9, "govSign", "#f4efe4", "#1f3a6a", "GOVERNMENT");
    b.build(g);
    // the shared services: they pop in on their words (school, fire station, police, hospital); streetlights along the road
    const svc = (x: number, w: number, h: number, wall: string, key: string, text: string, fg: string) => {
      const q = new THREE.Group(); q.position.set(x, 0, -4); g.add(q);
      const bb = new Batch();
      bb.add(B(-w / 2, 0, -3, w / 2, h, 0), TEX("fac" + key, facadeTex(key, wall, "#9fd0f0", 2, 3)));
      bb.add(new THREE.PlaneGeometry(w * 0.8, 0.7).translate(0, h - 0.5, 0.01), TEX("txt" + key + "S", textTex(key + "S", Math.round(256 * w * 0.8 / 0.7), 256, "#ffffff", fg, text)));
      bb.build(q); return q;
    };
    const school = svc(-14, 6, 5, "#f2d08a", "civS", "SCHOOL", "#c8302a");
    const fire = svc(-6.5, 5, 4.5, "#e0453c", "civF", "FIRE", "#c8302a");
    const police = svc(6.5, 5, 4.5, "#5a7ac8", "civP", "POLICE", "#1f3a6a");
    const hosp = svc(14, 6, 6, "#f4f6fb", "civH", "HOSPITAL", "#c8302a");
    mk(hosp, B(-0.6, 3.6, 0.02, 0.6, 3.9, 0.05), C("#e0453c")); mk(hosp, B(-0.15, 3.15, 0.02, 0.15, 4.35, 0.05), C("#e0453c"));
    mk(school, B(-0.3, 5, -1.8, 0.3, 6.4, -1.2), C("#c8503a")); mk(fire, B(-1.4, 0, 0.0, 1.4, 2.6, 0.02), C("#5a2020"));
    const truck = new THREE.Group(); g.add(truck);
    mk(truck, B(-2.2, 0.4, -0.9, 2.2, 1.8, 0.9), C("#e0453c")); mk(truck, B(1.2, 1.8, -0.85, 2.2, 2.4, 0.85), C("#cfe8f4")); mk(truck, B(-2.0, 1.85, -0.3, 1.0, 2.0, 0.3), C("#c8ccd8"));
    for (const [x, z] of [[-1.4, 0.9], [1.4, 0.9], [-1.4, -0.9], [1.4, -0.9]]) mk(truck, cyl(0.42, 0.42, 0.25, 14).rotateX(Math.PI / 2), C("#1d1b22"), x, 0.42, z);
    const siren = mk(truck, sph(0.15, 10), E("#5aa8ff", 2), 1.7, 2.55, 0, false);
    const pLight = mk(police, sph(0.2, 10), E("#ff3a3a", 2), 0, 4.7, -1.5, false);
    const lamps: THREE.Group[] = [];
    for (let i = 0; i < 8; i++) { const q = new THREE.Group(); q.position.set(-21 + i * 6, 0, 1.2); g.add(q); mk(q, cyl(0.06, 0.08, 4.2, 10), C("#2f3446"), 0, 2.1, 0); mk(q, sph(0.2, 12), E("#fff2c0", 1.3), 0, 4.3, 0, false); lamps.push(q); }
    // the road itself "draws in" on "Roads": a fresh asphalt strip slides across
    const fresh = mk(g, new THREE.PlaneGeometry(80, 6).rotateX(-Math.PI / 2), C("#4a4f60"), 0, 0.006, 4, false);
    // coins flowing in (houses -> government) and back out (government -> services)
    const coins = Array.from({ length: 18 }, () => mk(g, cyl(0.3, 0.3, 0.08, 16).rotateX(Math.PI / 2), E("#ffcf33", 1.3), 0, -5, 0, false));
    const tb = new Batch(); for (let i = 0; i < 6; i++) house(tb, -25 + i * 10, 12, 3.4, 3, 3, ["#f8c8a0", "#c8e8c8", "#f4e0a8"][i % 3], "#c8503a", "ch" + (i % 3)); tb.build(g);
    for (const [x, z] of [[-20, -6], [20, -6], [-10, 16], [10, 16], [-24, 2], [24, 2]]) { const tq = new Batch(); tree(tq, x, z, 1.2); tq.build(g); }
    flag(K, s, g, 0, 11.5, -19, "#3f8fe8", 1.6, 0.9);
    clouds(K, s, g, 5, 26, -50); birds(K, s, g, 5, 15, -10); cars(K, s, g, 4, 3, 80, 6);
    K.mover(s, (t) => {
      const pk = (t0: number) => sm(t, t0 - 0.05, t0 + 0.3);
      const on = t > gridEnd(4) - 0.1 && t < CUE2.flowIn + 30; // only the taxes part animates the pop-ins (hidden until their word)
      const k = (t0: number) => (on ? Math.max(0.001, pk(t0)) : 1);
      school.scale.setScalar(k(CUE2.schools)); police.scale.setScalar(k(CUE2.police)); hosp.scale.setScalar(k(CUE2.hospitals)); fire.scale.setScalar(k(CUE2.fire));
      lamps.forEach((q, i) => q.scale.setScalar(on ? Math.max(0.001, pk(CUE2.roads + i * 0.06)) : 1));
      fresh.scale.x = on ? Math.max(0.001, sm(t, CUE2.roads - 0.1, CUE2.roads + 0.5)) : 1;
      const tf = t - CUE2.fire; truck.position.set(-6.5 + (tf > 0 ? Math.min(30, tf * tf * 3) : 0), 0, tf > 0 ? 2.6 : -5.2); truck.visible = t > CUE2.fire - 0.3 || !on;
      siren.visible = pLight.visible = Math.sin(t * 12) > 0;
      coins.forEach((m, i) => {
        const inn = sm(t, CUE2.flowIn, CUE2.flowIn + 0.3) * (1 - sm(t, CUE2.flowOut - 0.2, CUE2.flowOut));
        const out = sm(t, CUE2.flowOut, CUE2.flowOut + 0.3) * (1 - sm(t, CUE2.flowOut + 4, CUE2.flowOut + 4.5));
        const u = (t * 0.45 + i / 18) % 1;
        if (inn > 0.01) { const hx = -25 + (i % 6) * 10; m.visible = true; m.position.set(hx + (0 - hx) * u, 1.2 + Math.sin(u * Math.PI) * 4, 12 + (-14 - 12) * u); }
        else if (out > 0.01) { const tx = [-14, -6.5, 6.5, 14][i % 4]; m.visible = true; m.position.set(tx * u, 1.2 + Math.sin(u * Math.PI) * 4, -14 + 10 * u); }
        else m.visible = false;
        m.rotation.y = t * 3 + i;
      });
    });
  }

  // ======================= OFFICE (Taxes: payday, Franklin) =======================
  {
    const s = "office" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(9, 7).rotateX(-Math.PI / 2).translate(0, 0, 0.5), C("#8a9ab8"));
    b.add(B(-4.5, 0, -3.15, 4.5, 3.0, -3), C("#e8ecf4")); b.add(B(-4.65, 0, -3.15, -4.5, 3.0, 4), C("#dde3ee")); b.add(B(4.5, 0, -3.15, 4.65, 3.0, 4), C("#dde3ee"));
    b.add(B(-3.8, 1.0, -2.99, -0.8, 2.5, -2.97), C("#9fd8ff")); for (const [x, w, h] of [[-3.4, 0.6, 1.2], [-2.6, 0.7, 1.4], [-1.7, 0.5, 1.0], [-1.1, 0.4, 1.3]] as const) b.add(B(x, 1.0, -2.985, x + w, 1.0 + h, -2.98), C("#a8b8d8"));
    b.add(B(-3.85, 1.0, -2.97, -0.75, 1.05, -2.9), C("#ffffff"));
    // desk with computer, papers, mug, lamp; filing cabinets; a printer; plants; a wall calendar and posters
    b.add(B(-1.2, 0.74, -1.6, 1.8, 0.8, -0.6), C("#c98a4e")); for (const [x, z] of [[-1.1, -1.5], [1.7, -1.5], [-1.1, -0.7], [1.7, -0.7]]) b.add(B(x - 0.04, 0, z - 0.04, x + 0.04, 0.74, z + 0.04), C("#7a4a2a"));
    b.add(B(0.3, 0.8, -1.5, 1.3, 1.45, -1.44), C("#2a2a30")); b.add(B(0.75, 0.8, -1.48, 0.85, 0.95, -1.4), C("#2a2a30")); b.add(B(0.3, 0.8, -1.2, 1.1, 0.82, -1.0), C("#c8ccd8"));
    b.add(cyl(0.05, 0.045, 0.1, 10).translate(-0.6, 0.85, -0.9), C("#e0453c"));
    for (let i = 0; i < 3; i++) b.add(B(-0.9 + i * 0.03, 0.8 + i * 0.01, -1.4, -0.4 + i * 0.03, 0.81 + i * 0.01, -1.0), C("#ffffff"));
    for (let i = 0; i < 3; i++) b.add(B(2.6 + i * 0.6, 0, -2.95, 3.15 + i * 0.6, 1.3, -2.4), C("#9aa4b4"));
    b.add(B(2.7, 1.3, -2.9, 3.3, 1.6, -2.5), C("#3a3f52"));
    plant(b, -4.0, 0, 1.5, 1.3); plant(b, 4.0, 1.3, -2.7, 0.7);
    poster(b, 1.8, 2.1, -2.98, 1.2, 0.8, "payPoster", "#1e8a3a", "#ffffff", "PAYDAY!", "the 1st of the month");
    poster(b, 3.6, 2.2, -2.98, 1.0, 0.6, "teamPoster", "#3f8fe8", "#ffffff", "TEAMWORK");
    // Franklin's corner: quill + ink pot + old letter on a small wooden table (left front)
    b.add(B(-3.6, 0.7, 0.4, -2.4, 0.76, 1.2), C("#7a4a2a")); for (const [x, z] of [[-3.5, 0.5], [-2.5, 0.5], [-3.5, 1.1], [-2.5, 1.1]]) b.add(B(x - 0.03, 0, z - 0.03, x + 0.03, 0.7, z + 0.03), C("#5a3420"));
    b.add(new THREE.PlaneGeometry(0.5, 0.6).rotateX(-Math.PI / 2).translate(-3.0, 0.77, 0.8), TEX("letter", ctex("letter1789", 200, 240, (q) => { q.fillStyle = "#f4e6c0"; q.fillRect(0, 0, 200, 240); q.strokeStyle = "#5a3a20"; q.lineWidth = 3; for (let i = 0; i < 10; i++) { q.beginPath(); q.moveTo(20, 30 + i * 20); q.bezierCurveTo(70, 25 + i * 20, 120, 35 + i * 20, 180, 30 + i * 20); q.stroke(); } })));
    b.add(cyl(0.06, 0.07, 0.08, 12).translate(-2.6, 0.8, 0.6), C("#1d1420"));
    b.add(new THREE.ConeGeometry(0.03, 0.5, 8).rotateZ(0.6).translate(-2.75, 1.0, 0.6), C("#ffffff"));
    b.build(g);
    const screen = mk(g, new THREE.PlaneGeometry(0.92, 0.56), E("#7fd8ff", 1.1), 0.8, 1.13, -1.435, false);
    const paper = mk(g, new THREE.PlaneGeometry(0.3, 0.4).rotateX(-Math.PI / 2 + 0.3), C("#ffffff"), 3.0, 1.62, -2.5, false);
    puffs(K, s, g, -0.6, 0.92, -0.9, 0.5, 0.04, "#ffffff", 1.0);
    fanSpin(K, s, g, 0, 2.9, 0.6, "#c8ccd8");
    K.mover(s, (t) => { screen.visible = Math.sin(t * 0.7) > -0.95; const u = (t * 0.4) % 1; paper.position.set(3.0, 1.62 - u * 0.02, -2.5 + u * 0.4); paper.visible = u < 0.85; });
  }

  // ======================= OLD ENGLAND 1696 (Taxes: window tax; Mortgage: "mort gage") =======================
  {
    const s = "oldeng" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(40, 24).rotateX(-Math.PI / 2).translate(0, 0, 2), TEX("cobbleOE", rep(cobble(), 12, 8)));
    // the main brick house: 3 floors x 4 windows, a door, a chimney
    b.add(B(-5, 0, -6, 5, 9, -3), TEX("bricks2", rep(brickTex(), 4, 3)));
    b.add(new THREE.ConeGeometry(7.5, 3, 4).rotateY(Math.PI / 4).scale(1, 1, 0.35).translate(0, 10.5, -4.5), C("#5a4a4a"));
    b.add(B(2.5, 9, -5, 3.5, 12.5, -4), C("#8a4a3a"));
    b.add(B(-0.7, 0, -2.98, 0.7, 2.3, -2.94), C("#3a2a20")); b.add(B(-0.9, 2.3, -2.98, 0.9, 2.5, -2.9), C("#e8d8c0"));
    const WIN: [number, number][] = [];
    for (let row = 0; row < 3; row++) for (let c = 0; c < 4; c++) { if (row === 0 && (c === 1 || c === 2)) continue; WIN.push([-3.75 + c * 2.5, 1.5 + row * 2.6]); }
    for (const [x, y] of WIN) { b.add(B(x - 0.6, y - 0.8, -2.99, x + 0.6, y + 0.8, -2.95), C("#e8d8c0")); b.add(B(x - 0.5, y - 0.7, -2.95, x + 0.5, y + 0.7, -2.94), C("#9fc8e8")); b.add(B(x - 0.03, y - 0.7, -2.94, x + 0.03, y + 0.7, -2.93), C("#ffffff")); }
    // neighbours (timber framed), a lantern post, a cart, barrels, a sign with a crown
    for (const [x, key, col] of [[-11, "oe1", "#e8dcc0"], [11, "oe2", "#e0d0b0"]] as const) { b.add(B(x - 3, 0, -6, x + 3, 7, -3), TEX("fac" + key, facadeTex(key, col, "#7a8aa0", 3, 3))); b.add(new THREE.ConeGeometry(4.5, 2.4, 4).rotateY(Math.PI / 4).scale(1, 1, 0.45).translate(x, 8.2, -4.5), C("#6a4a3a")); }
    b.add(cyl(0.07, 0.09, 3.4, 10).translate(-6.5, 1.7, -1.5), C("#1d1b22")); b.add(B(-6.75, 3.3, -1.75, -6.25, 3.9, -1.25), E("#ffd88a", 1.2));
    b.add(B(5.5, 0.5, -1.2, 7.5, 0.9, 0.2), C("#8a5a2a")); for (const z of [-1.25, 0.25]) b.add(cyl(0.45, 0.45, 0.08, 16).rotateX(Math.PI / 2).translate(6.5, 0.45, z), C("#5a3a20"));
    for (const x of [-3.5, -2.8]) b.add(cyl(0.35, 0.35, 0.8, 14).translate(x, 0.4, -2.4), C("#8a5a2a"));
    b.build(g);
    // brick panels that fill the windows on "bricked them up" (one by one)
    const bricks = WIN.map(([x, y]) => mk(g, new THREE.PlaneGeometry(1.0, 1.4), TEX("bricks2w", rep(brickTex(), 0.5, 0.7)), x, y, -2.93, false));
    puffs(K, s, g, 3, 12.6, -4.5, 4, 0.5, "#c8ccd8", 0.3);
    birds(K, s, g, 4, 14, -8); clouds(K, s, g, 4, 26, -50);
    K.mover(s, (t) => bricks.forEach((m, i) => { const k = sm(t, CUE2.brick + i * 0.12, CUE2.brick + i * 0.12 + 0.2); m.visible = k > 0.01 && t < CUE2.brick + 60; m.scale.set(1, Math.max(0.01, k), 1); }));
  }

  // ======================= ROME (Taxes: urine tax) =======================
  {
    const s = "rome" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(30, 20).rotateX(-Math.PI / 2).translate(0, 0, 1), TEX("marbleR", rep(marbleTex(), 4, 3)));
    b.add(B(-8, 0, -4.2, 8, 4.5, -4), C("#e8dcc4"));
    for (let i = 0; i < 5; i++) { const x = -6 + i * 3; b.add(B(x - 0.5, 0, -4.0, x + 0.5, 4.5, -3.6), C("#f4efe4")); }
    for (let i = 0; i < 4; i++) { const x = -4.5 + i * 3; b.add(new THREE.TorusGeometry(1.0, 0.25, 8, 16, Math.PI).translate(x, 3.0, -3.85), C("#f4efe4")); }
    // the long latrine bench with round holes, the water channel in front
    b.add(B(-6, 0, -3.6, 6, 0.5, -2.8), C("#d8ccb0"));
    for (let i = 0; i < 8; i++) b.add(cyl(0.18, 0.18, 0.02, 16).translate(-5.2 + i * 1.5, 0.51, -3.2), C("#3a3040"));
    b.add(B(-6, 0, -2.75, 6, 0.08, -2.4), C("#7fc8f0"));
    // amphorae, the tax collector's big jar with coins, columns outside, cypress trees
    for (let i = 0; i < 4; i++) { b.add(sph(0.3, 14).scale(1, 1.5, 1).translate(5 + i * 0.7, 0.45, -1.5), C("#c86a3a")); b.add(cyl(0.1, 0.12, 0.25, 10).translate(5 + i * 0.7, 0.98, -1.5), C("#c86a3a")); }
    b.add(cyl(0.5, 0.4, 1.0, 20).translate(-4, 0.5, -1.0), C("#b8743e")); for (let i = 0; i < 6; i++) b.add(cyl(0.1, 0.1, 0.03, 10).translate(-4 + (i % 3 - 1) * 0.2, 1.02, -1.0 + (Math.floor(i / 3) - 0.5) * 0.2), C("#ffcf33"));
    for (const [x, z] of [[-11, -2], [11, -2], [-12, 3], [12, 4]]) { b.add(cyl(0.12, 0.15, 1.2, 8).translate(x, 0.6, z), C("#6a4a2a")); b.add(sph(0.8, 12).scale(0.6, 2.4, 0.6).translate(x, 2.8, z), C("#2f6a3a")); }
    b.build(g);
    const water = mk(g, new THREE.PlaneGeometry(12, 0.3).rotateX(-Math.PI / 2), E("#bfe8ff", 1.0), 0, 0.09, -2.58, false);
    flag(K, s, g, 6.5, 4.0, -3.5, "#c8302a", 1.0, 0.8);
    birds(K, s, g, 3, 12, -8); clouds(K, s, g, 3, 24, -40);
    K.mover(s, (t) => { water.position.x = Math.sin(t * 2) * 0.05; });
  }

  // ======================= PIZZERIA (Stocks: the company is a pizza) =======================
  {
    const s = "pizzeria" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(10, 7).rotateX(-Math.PI / 2).translate(0, 0, 0.5), TEX("flPizz", tileFloor("pizz", "#ffffff", "#c8302a")));
    b.add(B(-5, 0, -3.15, 5, 3.2, -3), C("#f4e0c0")); b.add(B(-5.15, 0, -3.15, -5, 3.2, 4), C("#e8d0a8")); b.add(B(5, 0, -3.15, 5.15, 3.2, 4), C("#e8d0a8"));
    // brick oven with a glowing mouth
    b.add(B(-4.6, 0, -3, -2.2, 1.0, -1.6), TEX("bricks2", rep(brickTex(), 1, 0.5))); b.add(sph(1.2, 20).scale(1, 0.75, 0.6).translate(-3.4, 1.0, -2.3), TEX("bricksO", rep(brickTex(), 2, 1)));
    b.add(cyl(0.2, 0.25, 1.6, 12).translate(-3.4, 2.4, -2.6), C("#8a4a3a"));
    // counter with the giant pizza; menu, garlic strings, shelves of jars, chairs
    b.add(B(-1.5, 0, -2.2, 3.0, 0.95, -1.2), C("#5aaf4a")); b.add(B(-1.55, 0.95, -2.25, 3.05, 1.0, -1.15), C("#f4efe4"));
    poster(b, 1.0, 2.3, -2.98, 3.4, 0.9, "pizzMenu", "#c8302a", "#ffffff", "PIZZA CO.", "since 1999");
    for (let i = 0; i < 5; i++) b.add(sph(0.08, 8).translate(3.6 + (i % 2) * 0.1, 2.4 - i * 0.18, -2.95), C("#f4efe4"));
    shelfBooks(b, 3.2, 4.8, 1.6, -2.85, 9); shelfBooks(b, 3.2, 4.8, 2.1, -2.85, 11);
    for (const [x, z] of [[-3.5, 1.5], [3.5, 1.8]]) { b.add(cyl(0.5, 0.5, 0.05, 20).translate(x, 0.75, z), C("#ffffff")); b.add(cyl(0.05, 0.05, 0.75, 8).translate(x, 0.37, z), C("#2f3446")); for (const a of [0.5, 3.6]) b.add(B(x + Math.cos(a) * 0.8 - 0.2, 0.42, z + Math.sin(a) * 0.8 - 0.2, x + Math.cos(a) * 0.8 + 0.2, 0.46, z + Math.sin(a) * 0.8 + 0.2), C("#c98a4e")); }
    plant(b, -4.4, 0, 2.6, 1.2);
    b.build(g);
    const glow = mk(g, new THREE.CircleGeometry(0.45, 20, Math.PI, Math.PI).rotateZ(Math.PI), E("#ff9a3a", 2.0), -3.4, 0.95, -1.62, false);
    // the giant pizza: 8 slices; slice 0 lifts out on "own one slice"
    const slices = Array.from({ length: 8 }, (_, i) => {
      const q = new THREE.Group(); q.position.set(0.9, 1.0, -1.7); g.add(q);
      mk(q, new THREE.CylinderGeometry(0.95, 0.95, 0.08, 16, 1, false, (i * Math.PI) / 4 + 0.01, Math.PI / 4 - 0.02), C("#e8a050"), 0, 0.04, 0);
      mk(q, new THREE.CylinderGeometry(0.86, 0.86, 0.02, 16, 1, false, (i * Math.PI) / 4 + 0.03, Math.PI / 4 - 0.06), TEX("pizzaTop2", pizzaTop()), 0, 0.09, 0, false);
      return q;
    });
    const lights = Array.from({ length: 12 }, (_, i) => mk(g, sph(0.05, 8), E(["#ffd23e", "#ff5a5a", "#5aff8a"][i % 3], 2), -4.5 + i * 0.8, 2.85 - Math.sin((i / 11) * Math.PI) * 0.25, -2.9, false));
    puffs(K, s, g, -3.4, 3.2, -2.6, 2, 0.25, "#e6e8ee", 0.4);
    K.mover(s, (t) => {
      glow.visible = Math.sin(t * 17) > -0.6;
      const u = sm(t, CUE2.slice, CUE2.slice + 0.5) * (1 - sm(t, CUE2.slice + 3.5, CUE2.slice + 4));
      slices[0].position.set(0.9 + 0.5 * u, 1.0 + 0.45 * u, -1.7 + 0.35 * u); slices[0].rotation.z = -0.3 * u;
      lights.forEach((m, i) => { m.visible = Math.sin(t * 3 + i) > -0.3; });
    });
  }

  // ======================= HQ + construction (Stocks: raising money to build) =======================
  {
    const s = "hq" as const, g = K.G(s), b = new Batch();
    ground(b, 80, 60, "#8cc46a"); road(b, 6, 80);
    b.add(new THREE.PlaneGeometry(80, 3).rotateX(-Math.PI / 2).translate(0, 0.004, 2.0), C("#d8d0c4"));
    b.add(B(-6, 0, -12, 2, 16, -4), TEX("facHQ", facadeTex("HQ", "#9ab8e0", "#dff0ff", 6, 4)));
    poster(b, -2, 14.6, -3.98, 6, 1.2, "hqSign", "#c8302a", "#ffffff", "PIZZA CO.");
    b.add(B(-2.8, 0, -3.98, -1.2, 2.4, -3.9), C("#3a4a5a"));
    // construction site (right): fence, dirt, cement mixer, crane mast
    b.add(new THREE.PlaneGeometry(14, 10).rotateX(-Math.PI / 2).translate(11, 0.005, -8), C("#c8a070"));
    for (let x = 4; x < 18; x += 0.6) b.add(B(x, 0, -2.95, x + 0.05, 1.2, -2.9), C("#f2a020"));
    b.add(B(4, 1.1, -2.95, 18, 1.2, -2.9), C("#f2a020"));
    b.add(B(15, 0, -12.5, 15.6, 18, -11.9), C("#f2c230"));
    for (let y = 0; y < 18; y += 1.5) b.add(B(14.95, y, -12.55, 15.65, y + 0.1, -11.85), C("#d8a020"));
    b.add(cyl(0.7, 0.7, 1.2, 16).rotateZ(Math.PI / 2 - 0.4).translate(7, 1.2, -5), C("#e0453c"));
    for (const [x, z] of [[-14, -4], [-10, 3], [22, 0], [-18, 8]]) tree(b, x, z, 1.3);
    lampPost(b, -8, 1.5); lampPost(b, 4, 1.5); bench(b, -11, 1.4);
    b.build(g);
    const jib = new THREE.Group(); jib.position.set(15.3, 18, -12.2); g.add(jib);
    mk(jib, B(-4, -0.3, -0.3, 12, 0.3, 0.3), C("#f2c230")); mk(jib, B(-4, -1.2, -0.6, -2.5, 0.3, 0.6), C("#5a5f6a"));
    const hook = mk(jib, B(-0.05, -6, -0.05, 0.05, 0, 0.05), C("#2a2a30"), 8, 0, 0, false); mk(hook, B(-0.5, -6.6, -0.5, 0.5, -6, 0.5), C("#c98a4e"), 0, 0, 0);
    const newF = new THREE.Group(); newF.position.set(10, 0, -9); g.add(newF);
    mk(newF, B(-3.5, 0, -2.5, 3.5, 5, 2.5), TEX("facNF", facadeTex("NF", "#f4d8a8", "#9fd0f0", 2, 4)), 0, 0, 0); mk(newF, cyl(0.4, 0.5, 3, 12), C("#7a7f8a"), 2.5, 6.5, -1);
    cars(K, s, g, 6, 4, 80, 6); birds(K, s, g, 5, 20, -14); clouds(K, s, g, 5, 30, -60);
    K.mover(s, (t) => { jib.rotation.y = Math.sin(t * 0.3) * 0.8; newF.scale.y = Math.max(0.02, sm(t, CUE2.build, CUE2.build + 2.2)); });
  }

  // ======================= TRADING floor (Stocks: the market) =======================
  {
    const s = "trading" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(18, 12).rotateX(-Math.PI / 2).translate(0, 0, 0.5), C("#2a3040"));
    b.add(B(-9, 0, -5.2, 9, 7, -5), C("#1d2230")); b.add(B(-9.15, 0, -5.2, -9, 7, 6), C("#232838")); b.add(B(9, 0, -5.2, 9.15, 7, 6), C("#232838"));
    b.add(B(-7.5, 2.4, -5.0, 7.5, 6.4, -4.9), C("#0a0c12"));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
      const x = -6 + i * 3, z = -2.5 + r * 2.2;
      b.add(B(x - 1.2, 0.72, z - 0.45, x + 1.2, 0.78, z + 0.45), C("#c8ccd8")); b.add(B(x - 1.15, 0, z - 0.4, x - 1.05, 0.72, z + 0.4), C("#5a5f6a")); b.add(B(x + 1.05, 0, z - 0.4, x + 1.15, 0.72, z + 0.4), C("#5a5f6a"));
      for (const dx of [-0.55, 0, 0.55]) b.add(B(x + dx - 0.25, 0.8, z - 0.3, x + dx + 0.25, 1.15, z - 0.27), C("#1a1a24"));
    }
    b.build(g);
    const big = mk(g, new THREE.PlaneGeometry(10, 3.2), lam("bigUp", () => ({ map: screenTex("bigUp", 1), emissive: "#ffffff", emissiveMap: screenTex("bigUp", 1) })), -1.5, 4.6, -4.88, false);
    const downM = lam("bigDn", () => ({ map: screenTex("bigDn", -1), emissive: "#ffffff", emissiveMap: screenTex("bigDn", -1) }));
    const upM = big.material;
    const tk = tickerTex(); tk.wrapS = THREE.RepeatWrapping;
    const ticker = mk(g, new THREE.PlaneGeometry(15, 0.6), lam("tick", () => ({ map: tk, emissive: "#ffffff", emissiveMap: tk })), 0, 2.0, -4.88, false);
    void ticker;
    const arrow = mk(g, new THREE.ConeGeometry(0.7, 1.2, 3), E("#5aff8a", 1.5), 5.5, 4.6, -4.7, false);
    const scr: THREE.Mesh[] = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) for (const dx of [-0.55, 0, 0.55]) scr.push(mk(g, new THREE.PlaneGeometry(0.44, 0.29), E(["#5aff8a", "#ff5a5a", "#7fd8ff"][(i + r + Math.round(dx * 2)) % 3], 1.0), -6 + i * 3 + dx, 0.975, -2.5 + r * 2.2 - 0.265, false));
    K.mover(s, (t) => {
      tk.offset.x = t * 0.06;
      const dn = t > CUE2.down - 0.1 && t < CUE2.down + 4;
      big.material = dn ? downM : upM; (arrow.material as THREE.MeshBasicMaterial) = E(dn ? "#ff5a5a" : "#5aff8a", 1.5); arrow.rotation.z = dn ? Math.PI : 0;
      scr.forEach((m, i) => { m.visible = Math.sin(t * 3 + i * 0.9) > -0.5; });
    });
  }

  // ======================= AMSTERDAM 1602 (Stocks) =======================
  {
    const s = "amsterdam" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(60, 6).rotateX(-Math.PI / 2).translate(0, 0, 2), TEX("cobbleAm", rep(cobble(), 20, 2))); // quay
    b.add(B(-30, -1.5, 4.9, 30, 0.0, 5.0), C("#8a8a8a"));
    for (let i = 0; i < 7; i++) { const x = -15 + i * 5, h = 9 + (i % 3) * 1.5; b.add(B(x - 2.3, 0, -6, x + 2.3, h, -1), TEX("facAm" + (i % 3), facadeTex("Am" + (i % 3), ["#b8654a", "#7a5a4a", "#c89a70"][i % 3], "#e8f0f8", 4, 2)));
      for (let k = 0; k < 3; k++) b.add(B(x - 2.3 + k * 0.6, h + k * 0.7, -6, x + 2.3 - k * 0.6, h + (k + 1) * 0.7, -1), C(["#b8654a", "#7a5a4a", "#c89a70"][i % 3])); b.add(B(x - 0.1, h + 2.1, -1.2, x + 0.1, h + 2.8, -0.9), C("#5a3a20")); }
    for (let i = 0; i < 8; i++) crate(b, -12 + i * 1.3, 2.5 + (i % 2) * 0.8, 0.7);
    for (let i = 0; i < 5; i++) b.add(cyl(0.35, 0.35, 0.9, 14).translate(6 + i * 0.8, 0.45, 3.4), C("#8a5a2a"));
    b.build(g);
    const water = mk(g, new THREE.PlaneGeometry(80, 40).rotateX(-Math.PI / 2), lam("canal", () => ({ color: "#3f7fb8" })), 0, -0.6, 25, false);
    const ship = new THREE.Group(); ship.position.set(2, -0.6, 10); g.add(ship);
    mk(ship, B(-6, 0, -1.6, 6, 2.2, 1.6), C("#7a4a2a")); mk(ship, B(4.5, 2.2, -1.6, 6.5, 3.4, 1.6), C("#8a5a34")); mk(ship, B(-6, 2.2, -1.6, -4.5, 3.0, 1.6), C("#8a5a34"));
    mk(ship, B(-6.2, 1.6, -1.65, 6.2, 1.8, 1.65), C("#f2c230"));
    for (const [x, h] of [[-3, 11], [1, 13], [4.5, 9]]) { mk(ship, cyl(0.15, 0.2, h, 10), C("#5a3a20"), x, 2.2 + h / 2, 0); for (let k = 0; k < 2; k++) mk(ship, B(-0.08, -1.2, -1.6 + k * 0.2, 0.08, 1.2, 1.6 - k * 0.2), C("#f4efe4"), x + 0.2, 2.2 + h * (0.45 + k * 0.3), 0, false); }
    flag(K, s, g, 1.2, 15.8, 10, "#e0453c", 1.2, 0.6);
    birds(K, s, g, 6, 14, 4, 60, 4); clouds(K, s, g, 5, 28, -40);
    K.mover(s, (t) => { ship.rotation.z = Math.sin(t * 0.8) * 0.03; ship.position.y = -0.6 + Math.sin(t * 1.1) * 0.08; water.position.y = -0.6 + Math.sin(t * 1.3) * 0.03; });
  }

  // ======================= COASTER (Stocks: risk) =======================
  {
    const s = "coaster" as const, g = K.G(s), b = new Batch();
    ground(b, 80, 60, "#8cc46a");
    const pts: THREE.Vector3[] = []; for (let x = -14; x <= 14; x += 0.5) pts.push(new THREE.Vector3(x, TRACK(x), -2));
    const curve = new THREE.CatmullRomCurve3(pts);
    b.add(new THREE.TubeGeometry(curve, 160, 0.12, 8, false).translate(0, 0, -0.45), C("#e0453c"));
    b.add(new THREE.TubeGeometry(curve, 160, 0.12, 8, false).translate(0, 0, 0.45), C("#e0453c"));
    for (let x = -14; x <= 14; x += 1.0) { const y = TRACK(x); if (y > 0.2) b.add(cyl(0.07, 0.07, y, 8).translate(x, y / 2, -2), C("#ffffff")); b.add(B(x - 0.05, y - 0.06, -2.55, x + 0.05, y - 0.02, -1.45), C("#8a5a2a")); }
    // ferris wheel base, tents, a ticket booth, balloons stand
    b.add(B(14, 0, -14, 15, 9, -13), C("#7b5ac9")); b.add(B(19, 0, -14, 20, 9, -13), C("#7b5ac9"));
    for (const [x, col] of [[-10, "#ff7fb0"], [-5, "#3f8fe8"]] as const) { b.add(cyl(2, 2, 2, 16).translate(x, 1, -10), C("#ffffff")); b.add(new THREE.ConeGeometry(2.4, 2, 16).translate(x, 3, -10), C(col)); }
    b.add(B(7, 0, 3, 9, 2.4, 4.5), C("#f2c230")); poster(b, 8, 2.0, 4.51, 1.8, 0.5, "tickets", "#c8302a", "#ffffff", "TICKETS");
    for (const [x, z] of [[-18, 4], [20, 5], [-16, -16]]) tree(b, x, z, 1.4);
    b.build(g);
    const wheel = new THREE.Group(); wheel.position.set(17, 10, -13.5); g.add(wheel);
    mk(wheel, new THREE.TorusGeometry(7, 0.15, 8, 48), C("#ffffff"), 0, 0, 0);
    const cabins = Array.from({ length: 10 }, (_, i) => { mk(wheel, B(-0.05, 0, -0.05, 0.05, 7, 0.05), C("#ffffff"), 0, 0, 0, false).rotation.z = (i * Math.PI) / 5; return mk(g, B(-0.6, -0.8, -0.5, 0.6, 0.4, 0.5), C(["#e0453c", "#3f8fe8", "#f2c230", "#5aaf4a", "#ff7fb0"][i % 5])); });
    const cart = new THREE.Group(); g.add(cart);
    mk(cart, B(-0.9, 0, -0.6, 0.9, 0.55, 0.6), C("#3f8fe8")); mk(cart, B(-0.9, 0.55, -0.6, -0.75, 0.9, 0.6), C("#2f6fc8"));
    flag(K, s, g, -10, 4.5, -10, "#ffd23e", 0.8, 0.5); flag(K, s, g, -5, 4.5, -10, "#ffd23e", 0.8, 0.5);
    birds(K, s, g, 4, 16, -12); clouds(K, s, g, 5, 28, -60);
    K.mover(s, (t) => {
      wheel.rotation.z = t * 0.15;
      cabins.forEach((m, i) => { const a = t * 0.15 + (i * Math.PI) / 5; m.position.set(17 + Math.cos(a + Math.PI / 2) * 7, 10 + Math.sin(a + Math.PI / 2) * 7, -13.2); });
      const x = coasterX(t), y = TRACK(x), dy = TRACK(x + 0.1) - y;
      cart.position.set(x, y + 0.05, -2); cart.rotation.z = Math.atan2(dy, 0.1);
    });
  }

  // ======================= NET: two giant phones and a bank in the middle (Crypto) =======================
  {
    const s = "net" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.CircleGeometry(16, 64).rotateX(-Math.PI / 2), C("#d8f0ec"));
    b.add(new THREE.RingGeometry(10, 10.3, 64).rotateX(-Math.PI / 2).translate(0, 0.005, 0), C("#2ec4b6"));
    b.add(new THREE.CylinderGeometry(15, 15, 8, 64, 1, true, -Math.PI * 0.45, Math.PI * 0.9).rotateY(Math.PI).translate(0, 4, 8), lam("cBackNet", () => ({ color: "#bfe8e2", side: THREE.BackSide })));
    for (const x of [-5.5, 5.5]) { b.add(B(x - 1.2, 0, -2.2, x + 1.2, 4.2, -1.8), C("#2a2a36")); b.add(B(x - 1.3, 0, -2.3, x + 1.3, 0.15, -1.7), C("#3a3f52")); }
    for (let i = 0; i < 14; i++) { const a = -1.3 + i * 0.2; b.add(cyl(0.25, 0.25, 0.5 + (i % 3) * 0.6, 12).translate(Math.sin(a) * 12, 0.25 + (i % 3) * 0.3, -Math.cos(a) * 12 + 6), C(["#2ec4b6", "#ffd23e", "#ff7eb6"][i % 3])); }
    b.build(g);
    for (const x of [-5.5, 5.5]) mk(g, new THREE.PlaneGeometry(2.1, 3.7), E("#7fd8ff", 1.1), x, 2.15, -1.79, false);
    const bank = new THREE.Group(); bank.position.set(0, 0, -3); g.add(bank);
    const bb = new Batch(); bb.add(B(-1.6, 0, -1.2, 1.6, 0.3, 1.2), C("#e8dcc4")); for (let i = 0; i < 4; i++) bb.add(cyl(0.18, 0.18, 2.2, 12).translate(-1.2 + i * 0.8, 1.4, 0.8), C("#ffffff"));
    bb.add(B(-1.6, 2.5, -1.2, 1.6, 2.8, 1.2), C("#e8dcc4")); bb.add(new THREE.ConeGeometry(2.2, 0.9, 4).rotateY(Math.PI / 4).scale(1, 1, 0.6).translate(0, 3.25, 0), C("#e8dcc4")); bb.add(B(-1.4, 0.3, -1.0, 1.4, 2.5, 0.6), C("#f4efe4")); bb.build(bank);
    const coin = mk(g, cyl(0.35, 0.35, 0.08, 20).rotateX(Math.PI / 2), E("#ffcf33", 1.4), 0, 0, 0, false);
    clouds(K, s, g, 3, 22, -40);
    K.mover(s, (t) => {
      const k = sm(t, CUE2.aside, CUE2.aside + 0.8);
      bank.position.set(-9 * k, 0, -3 - 2 * k); bank.rotation.y = -0.4 * k;
      const u = (t * 0.45) % 1;
      if (k < 0.5) { const p = u < 0.5 ? u * 2 : (u - 0.5) * 2; coin.position.set(u < 0.5 ? -4.3 + 4.3 * p : 4.3 * p, 3 + Math.sin(p * Math.PI) * 1.2, -2 - (1 - Math.abs(1 - 2 * p)) * 1); }
      else coin.position.set(-4.3 + 8.6 * u, 3 + Math.sin(u * Math.PI) * 1.8, -1.6);
      coin.rotation.y = t * 4;
    });
  }

  // ======================= LEDGER: the giant record book, blocks and the lockbox (Crypto) =======================
  {
    const s = "ledger" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.CircleGeometry(18, 64).rotateX(-Math.PI / 2), C("#e8e0f8"));
    b.add(new THREE.CylinderGeometry(16, 16, 8, 64, 1, true, -Math.PI * 0.45, Math.PI * 0.9).rotateY(Math.PI).translate(0, 4, 8), lam("cBackLed", () => ({ color: "#d4c8f0", side: THREE.BackSide })));
    // the open book (left), ruled pages
    b.add(B(-6.5, 0, -4, -0.5, 0.3, 0), C("#7a3b2a"));
    const page = ctex("ledgerPage", 256, 320, (q) => { q.fillStyle = "#fbf6e8"; q.fillRect(0, 0, 256, 320); q.strokeStyle = "#9ab"; q.lineWidth = 2; for (let i = 0; i < 12; i++) { q.beginPath(); q.moveTo(16, 30 + i * 24); q.lineTo(240, 30 + i * 24); q.stroke(); } q.fillStyle = "#5a5470"; q.font = `18px ${FONT}`; for (let i = 0; i < 11; i++) q.fillText(["A → B  5", "C → D  2", "B → E  1", "E → A  3"][i % 4], 24, 50 + i * 24); });
    for (const x of [-5, -2]) b.add(new THREE.PlaneGeometry(2.8, 3.6).rotateX(-Math.PI / 2).translate(x, 0.32, -2), TEX("ledgerPage", page));
    // the lockbox (right back) with a big keyhole
    b.add(B(4, 0, -4, 6.4, 1.8, -2.4), C("#8a8f9a")); b.add(B(3.98, 0.2, -3.8, 4.0, 1.6, -2.6), C("#6a6f7a"));
    b.add(cyl(0.18, 0.18, 0.04, 14).rotateX(Math.PI / 2).translate(5.2, 1.0, -2.38), C("#1d1420")); b.add(B(5.15, 0.6, -2.4, 5.25, 0.95, -2.37), C("#1d1420"));
    for (let i = 0; i < 8; i++) b.add(cyl(0.4, 0.4, 0.06, 18).translate(-7.5 + (i % 4) * 0.2, 0.03 + Math.floor(i / 4) * 0.07 + (i % 4) * 0.0, 2), C("#ffcf33"));
    b.build(g);
    const flip = mk(g, new THREE.PlaneGeometry(2.8, 3.6).translate(1.4, 0, 0), TEX("ledgerPage", page), -3.5, 0.34, -2, false);
    // blocks appear one by one along a chain (x 0..7, z 1), linked by little rings
    const blocks = Array.from({ length: 6 }, (_, i) => {
      const q = new THREE.Group(); q.position.set(-0.5 + i * 1.6, 0, 1.2); g.add(q);
      mk(q, B(-0.55, 0, -0.55, 0.55, 1.1, 0.55), C(["#2ec4b6", "#ffd23e", "#ff7eb6", "#7b5ac9", "#4da6ff", "#4cd07d"][i]));
      mk(q, B(-0.45, 0.25, 0.555, 0.45, 0.95, 0.56), C("#fbf6e8"), 0, 0, 0, false);
      if (i > 0) mk(q, new THREE.TorusGeometry(0.22, 0.06, 8, 16).rotateY(Math.PI / 2), C("#8a8f9a"), -0.8, 0.55, 0);
      return q;
    });
    const lid = mk(g, B(0, 0, -0.8, 2.4, 0.15, 0.8), C("#a8adb8"), 4, 1.8, -3.2);
    clouds(K, s, g, 3, 22, -40);
    K.mover(s, (t) => {
      flip.rotation.z = -Math.PI * ((t * 0.5) % 1);
      blocks.forEach((q, i) => { const k = sm(t, CUE2.block + i * 0.35, CUE2.block + i * 0.35 + 0.3); q.visible = k > 0.01; q.position.y = (1 - k) * 2; });
      lid.rotation.z = 0.9 * sm(t, CUE2.key + 0.6, CUE2.key + 1.2) * (1 - sm(t, CUE2.lose, CUE2.lose + 0.3));
    });
  }

  // ======================= GLOBE: computers all over a world map (Crypto) =======================
  {
    const s = "globe" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(32, 16).rotateX(-Math.PI / 2), TEX("worldmap", mapTex()));
    b.add(new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2).translate(0, -0.02, 0), C("#1f3a6a"));
    const SPOTS: [number, number][] = [];
    const r = rng(77); for (let i = 0; i < 34; i++) SPOTS.push([-14 + r() * 28, -7 + r() * 14]);
    for (const [x, z] of SPOTS) { b.add(B(x - 0.35, 0, z - 0.25, x + 0.35, 0.5, z + 0.25), C("#c8ccd8")); b.add(B(x - 0.08, 0.5, z - 0.05, x + 0.08, 0.6, z + 0.05), C("#5a5f6a")); b.add(B(x - 0.35, 0.6, z - 0.06, x + 0.35, 1.05, z - 0.02), C("#2a2a36")); }
    b.build(g);
    const scr = SPOTS.map(([x, z]) => mk(g, new THREE.PlaneGeometry(0.62, 0.38), E("#5aff8a", 1.2), x, 0.825, z - 0.015, false));
    const red = E("#ff3a3a", 1.6), green = E("#5aff8a", 1.2), white = E("#ffffff", 1.6);
    const links: THREE.Mesh[] = [];
    for (let i = 0; i < SPOTS.length; i += 2) { const [x0, z0] = SPOTS[i], [x1, z1] = SPOTS[(i + 5) % SPOTS.length]; const L = Math.hypot(x1 - x0, z1 - z0); const m = mk(g, cyl(0.03, 0.03, L, 6).rotateZ(Math.PI / 2), E("#ffd23e", 1.3), (x0 + x1) / 2, 1.2, (z0 + z1) / 2, false); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); links.push(m); }
    clouds(K, s, g, 4, 14, -20);
    K.mover(s, (t) => {
      const sent = t > CUE2.send && t < CUE2.send + 3;
      scr.forEach((m, i) => {
        if (t > CUE2.cheat && t < CUE2.cheat + 4) m.material = i === 0 ? red : Math.sin(t * 10 + i) > 0 ? white : green;
        else m.material = sent && Math.sin(t * 8 - i * 0.5) > 0.3 ? white : green;
      });
      links.forEach((m, i) => { m.visible = Math.sin(t * 4 + i) > -0.2; });
    });
  }

  // ======================= APARTMENT 2010 (Crypto: the pizzas) =======================
  {
    const s = "apartment" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2), TEX("carpet", rep(carpetTex(), 3, 2)));
    b.add(B(-4, 0, -3.15, 4, 3.0, -3), C("#f2e0b8")); b.add(B(-4.15, 0, -3.15, -4, 3.0, 3), C("#e8d0a0")); b.add(B(4, 0, -3.15, 4.15, 3.0, 3), C("#e8d0a0"));
    b.add(B(-4, 0, -2.98, 4, 0.12, -2.95), C("#c8a070"));
    b.add(B(-0.6, 0, -2.99, 0.6, 2.15, -2.93), C("#8a5a34")); b.add(sph(0.05, 10).translate(0.45, 1.05, -2.9), C("#ffcf33"));
    poster(b, 0, 2.4, -2.95, 0.5, 0.25, "door", "#1d1420", "#ffd23e", "2B");
    b.add(B(1.2, 1.1, -2.99, 1.32, 1.3, -2.97), C("#c8ccd8"));
    b.add(B(-3.2, 1.2, -2.99, -1.8, 2.2, -2.95), C("#6a4a3a")); b.add(B(-3.1, 1.3, -2.95, -1.9, 2.1, -2.94), C("#9fd0a0"));
    b.add(B(2.0, 0, -2.9, 3.4, 0.5, -2.5), C("#7a4a2a")); for (let i = 0; i < 4; i++) b.add(B(2.1 + i * 0.33, 0.5, -2.85, 2.35 + i * 0.33, 0.62, -2.55), C(["#e0453c", "#3f8fe8", "#2a2a36", "#f2c230"][i]));
    plant(b, 3.5, 0, -1.8, 1.2); plant(b, -3.5, 0, -2.4, 1.0);
    b.add(B(-4.0, 1.4, 0.4, -3.98, 2.4, 1.8), C("#9fd8ff"));
    poster(b, 2.7, 2.0, -2.95, 1.0, 0.7, "btcPoster", "#f2a020", "#ffffff", "BITCOIN", "2010");
    b.build(g);
    const lamp = mk(g, sph(0.15, 12), E("#fff2c0", 1.5), -1.2, 2.4, -2.85, false);
    K.mover(s, (t) => { lamp.visible = Math.sin(t * 0.5) > -0.98; });
  }

  // ======================= PHONE SHOP (Debt: buy now, pay later) =======================
  {
    const s = "phoneshop" as const, g = K.G(s), b = new Batch();
    b.add(new THREE.PlaneGeometry(10, 7).rotateX(-Math.PI / 2).translate(0, 0, 0.5), C("#f4f6fb"));
    b.add(B(-5, 0, -3.15, 5, 3.2, -3), C("#ffffff")); b.add(B(-5.15, 0, -3.15, -5, 3.2, 4), C("#eef1f6")); b.add(B(5, 0, -3.15, 5.15, 3.2, 4), C("#eef1f6"));
    poster(b, 0, 2.5, -2.98, 4, 0.9, "phoneAd", "#7b5ac9", "#ffffff", "NEW PHONE!", "buy now, pay later");
    for (const [x, z] of [[-2.6, 0.2], [2.4, 0.8]]) { b.add(B(x - 1.1, 0, z - 0.5, x + 1.1, 0.9, z + 0.5), C("#e8ecf4")); for (let i = 0; i < 4; i++) { b.add(B(x - 0.9 + i * 0.5, 0.9, z - 0.1, x - 0.7 + i * 0.5, 0.94, z + 0.25), C("#2a2a36")); } }
    b.add(B(-1.0, 0, -2.4, 3.0, 1.0, -1.8), C("#3a3f52")); b.add(B(-1.05, 1.0, -2.45, 3.05, 1.06, -1.75), C("#f4f6fb"));
    b.add(B(2.0, 1.06, -2.2, 2.3, 1.3, -2.0), C("#2a2a36"));
    for (let i = 0; i < 3; i++) shelfBooks(b, -4.6, -2.0, 1.0 + i * 0.5, -2.85, 21 + i);
    plant(b, 4.4, 0, -2.4, 1.2);
    b.build(g);
    const screens: THREE.Mesh[] = [];
    for (const [x, z] of [[-2.6, 0.2], [2.4, 0.8]]) for (let i = 0; i < 4; i++) screens.push(mk(g, new THREE.PlaneGeometry(0.16, 0.3).rotateX(-Math.PI / 2), E(["#7fd8ff", "#ff7eb6", "#5aff8a", "#ffd23e"][i], 1.3), x - 0.8 + i * 0.5, 0.945, z + 0.075, false));
    for (const x of [-3, 0, 3]) mk(g, B(-0.6, -0.03, -0.15, 0.6, 0.0, 0.15), E("#ffffff", 1.4), x, 3.15, 0.5, false);
    cars(K, s, g, 9, 2, 40, 5);
    K.mover(s, (t) => screens.forEach((m, i) => { m.visible = Math.sin(t * 2 + i) > -0.6; }));
  }

  // ======================= HOUSES street (Mortgage) =======================
  {
    const s = "houses" as const, g = K.G(s), b = new Batch();
    ground(b, 90, 60, "#8cc46a"); road(b, 6, 90);
    b.add(new THREE.PlaneGeometry(90, 2.6).rotateX(-Math.PI / 2).translate(0, 0.004, 2.2), C("#d8d0c4"));
    const H: [number, string, string][] = [[-21, "#f8c8a0", "#c8503a"], [-13, "#c8e8c8", "#5a7ac8"], [-6, "#f4e0a8", "#7a4a3a"], [0, "#fff6d8", "#e2563b"], [7, "#c8d8f8", "#5a5a6a"], [14, "#f0c0d0", "#c8503a"], [21, "#d8f0d8", "#7a4a3a"]];
    H.forEach(([x, wall, roof], i) => {
      house(b, x, -4, i === 3 ? 5 : 4.2, 4, i === 3 ? 3.4 : 3, wall, roof, "hs" + i);
      b.add(new THREE.PlaneGeometry(1.4, 5).rotateX(-Math.PI / 2).translate(x, 0.003, 0.5), C("#d8d0c4"));
      for (let k = 0; k < 7; k++) { b.add(B(x - 3.2 + k * 0.4, 0, 0.95, x - 3.15 + k * 0.4, 0.8, 1.0), C("#ffffff")); b.add(B(x + 1.0 + k * 0.33, 0, 0.95, x + 1.05 + k * 0.33, 0.8, 1.0), C("#ffffff")); }
      b.add(B(x - 3.2, 0.6, 0.95, x - 0.7, 0.66, 1.0), C("#ffffff")); b.add(B(x + 0.7, 0.6, 0.95, x + 3.2, 0.66, 1.0), C("#ffffff"));
      b.add(cyl(0.04, 0.04, 1.1, 8).translate(x + 1.9, 0.55, 1.6), C("#2f3446")); b.add(B(x + 1.7, 1.05, 1.5, x + 2.1, 1.3, 1.75), C(["#e0453c", "#3f8fe8", "#2a2a36"][i % 3]));
      if (i !== 3 && i % 2 === 0) { b.add(cyl(0.04, 0.04, 1.6, 8).translate(x - 2.2, 0.8, 0.0), C("#ffffff")); poster(b, x - 2.2, 1.6, 0.03, 1.0, 0.6, "sale" + i, "#ffffff", "#c8302a", "FOR SALE"); }
      tree(b, x + 3.5, -1.0, 0.9, i % 2 ? "#4caf50" : "#5aaf4a");
    });
    // year posts along the pavement (the 30-year timeline)
    for (let k = 0; k <= 30; k++) { b.add(B(-15 + k - 0.06, 0, 2.9, -15 + k + 0.06, k % 5 === 0 ? 1.4 : 0.7, 3.02), C(k % 5 === 0 ? "#f2c230" : "#ffffff")); b.add(cyl(0.09, 0.09, 0.03, 12).rotateX(Math.PI / 2).translate(-15 + k, k % 5 === 0 ? 1.2 : 0.55, 3.04), C("#ffcf33")); }
    b.add(B(1.5, 0, 0.1, 3.5, 0.9, 1.6), C("#3f8fe8")); b.add(B(1.8, 0.9, 0.3, 3.2, 1.4, 1.4), C("#cfe8f4"));
    b.build(g);
    cars(K, s, g, 6, 3, 90, 5); birds(K, s, g, 5, 14, -10); clouds(K, s, g, 5, 26, -60);
    const spr = [0, 1, 2, 3, 4].map((i) => mk(g, sph(0.05, 6), C("#bfe8ff"), -6, 0.3, -1, false));
    K.mover(s, (t) => spr.forEach((m, i) => { const u = (t * 1.5 + i / 5) % 1; m.position.set(-6 + Math.cos(i * 1.3) * u * 1.5, 0.2 + Math.sin(u * Math.PI) * 0.8, -1 + Math.sin(i * 1.3) * u * 1.5); }));
  }
}
void glide;
