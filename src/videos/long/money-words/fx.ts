// Drawings made for "The Laughter Epidemic" (Tanganyika, 1962): HA-HA bursts, tears, the 1961 Tanganyika flag,
// banana plants and palms, the lab props (microscope, blood vial, food bowl, water jug, germ, poison bottle, a red
// cross-out), a pressure gauge, a stack of books, sight-line arrows, a stress scribble. All in the toon.ts Pen style.
import { Pen, INK, mul } from "./toon";
type P2 = [number, number];

export const text = (p: Pen, s: string, x: number, y: number, size: number, fg: string, maxW = 1e9, ink = 10, rot = 0) => {
  const g = p.g;
  let z = size;
  g.save(); g.translate(x, y); g.rotate(rot);
  g.font = `${z}px 'Luckiest Guy', 'Arial Black', sans-serif`;
  while (g.measureText(s).width > maxW && z > 10) { z *= 0.92; g.font = `${z}px 'Luckiest Guy', 'Arial Black', sans-serif`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (ink) { g.lineWidth = ink; g.strokeStyle = INK; g.strokeText(s, 0, 0); }
  g.fillStyle = fg; g.fillText(s, 0, 0);
  g.restore();
};
const ellP = (cx: number, cy: number, rx: number, ry: number, n = 40): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => [cx + rx * Math.cos((i / n) * Math.PI * 2), cy + ry * Math.sin((i / n) * Math.PI * 2)] as P2);

/** "HA HA" burst, 400 x 200; k picks the colour, wob tilts it */
export const fxHaha = (p: Pen, k: number, wob = 0) =>
  text(p, k % 3 === 2 ? "HEE HEE" : "HA HA", 200, 104, 120, ["#ffd23e", "#ffffff", "#ff9ec0"][k % 3], 380, 14, -0.12 + wob * 0.2);
export const fxQuestion = (p: Pen) => text(p, "?", 100, 150, 280, "#ffffff", 1e9, 16);
export const fxBang = (p: Pen) => text(p, "!", 100, 150, 280, "#ffd23e", 1e9, 16);
export const fxScream = (p: Pen) => text(p, "AAAH!", 200, 100, 140, "#ff6b5a", 380, 14, 0.1);
export const fxTear = (p: Pen) => p.poly([[50, 10], [85, 90], [50, 140], [15, 90]], "#8fc8f0", 7);
/** sweat drop pair, 200 x 200 */
export const fxSweat2 = (p: Pen) => { for (const [x, y, s] of [[60, 70, 1], [140, 120, 0.8]] as const) p.poly([[x, y - 45 * s], [x + 26 * s, y + 10 * s], [x, y + 34 * s], [x - 26 * s, y + 10 * s]], "#9fd6f5", 6); };
/** zig-zag stress scribble over a head, 300 x 200 */
export const fxScribble = (p: Pen, t: number) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 26; i++) { const a = i * 0.9 + t * 6; pts.push([150 + Math.cos(a) * (60 + (i % 3) * 22), 100 + Math.sin(a * 1.3) * (40 + (i % 2) * 18)]); }
  p.stroke(pts, 16, INK); p.stroke(pts, 8, "#e84a3c");
};

/** the 1961 Tanganyika flag on its own (green, yellow, black, yellow, green bands), 600 x 400, wave 0..1 */
export const fxFlagT = (p: Pen, wave: number) => {
  const w = (x: number, y: number): P2 => [x, y + 16 * Math.sin((x / 300) * Math.PI * 2 + wave * Math.PI * 2) * (x - 20) / 560];
  const band = (y0: number, y1: number, col: string) => {
    const pts: P2[] = [];
    for (let x = 20; x <= 580; x += 20) pts.push(w(x, y0));
    for (let x = 580; x >= 20; x -= 20) pts.push(w(x, y1));
    p.poly(pts, col, 0);
  };
  band(30, 170, "#1eb53a"); band(170, 190, "#fcd116"); band(190, 250, "#111111"); band(250, 270, "#fcd116"); band(270, 370, "#1eb53a");
  const out: P2[] = [];
  for (let x = 20; x <= 580; x += 20) out.push(w(x, 30));
  for (let x = 580; x >= 20; x -= 20) out.push(w(x, 370));
  p.poly(out, null, 9);
};

/** a banana plant, 600 x 1000 (base at y 990), seed varies the leaves, sway rocks them */
export const fxBananaTree = (p: Pen, seed: number, sway = 0) => {
  p.poly([[270, 990], [330, 990], [318, 520], [282, 520]], "#7f8f3a", 8);
  p.stroke([[288, 940], [292, 560]], 6, "#6a7a30");
  const n = 6 + (seed % 3);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI + (i / (n - 1)) * Math.PI + (Math.sin(seed * 3 + i) * 0.18) + sway * 0.08, L = 250 + ((seed * 7 + i * 13) % 5) * 22;
    const bx = 300, by = 520, tx = bx + Math.cos(a) * L, ty = by + Math.sin(a) * L * 0.75 + (Math.abs(Math.cos(a)) * 90);
    const mx = (bx + tx) / 2, my = (by + ty) / 2 - 40, nx = -(ty - by) / L, ny = (tx - bx) / L, wd = 52;
    const col = i % 2 ? "#4f9a3a" : "#5fae44";
    p.poly([[bx, by], [mx + nx * wd, my + ny * wd], [tx, ty], [mx - nx * wd * 0.6, my - ny * wd * 0.6]], col, 8);
    p.stroke([[bx, by], [mx, my], [tx, ty]], 4, mul(col, [0.7, 0.75, 0.7]));
  }
  if (seed % 2 === 0) { p.ell(330, 600, 30, 46, "#7aa83a", 7); p.ell(310, 640, 26, 40, "#8ab84a", 7); }
};
/** a palm tree, 600 x 1400 (base at y 1390) */
export const fxPalm = (p: Pen, seed: number, sway = 0) => {
  const bend = 40 + (seed % 3) * 30;
  const pts: P2[] = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push([300 + bend * u * u, 1390 - 1000 * u]); }
  for (let i = 0; i < pts.length - 1; i++) p.line([pts[i], pts[i + 1]], i % 2 ? "#8a6a42" : "#9a7a4e", 44 - i * 2, true);
  const [tx, ty] = pts[pts.length - 1];
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI * 0.95 + (i / 6) * Math.PI * 0.9 + sway * 0.06, L = 260;
    const e: P2 = [tx + Math.cos(a) * L, ty + Math.sin(a) * L * 0.55 + 120 * Math.abs(Math.cos(a))];
    const m: P2 = [(tx + e[0]) / 2, (ty + e[1]) / 2 - 50];
    p.poly([[tx, ty], [m[0], m[1] - 26], e, [m[0], m[1] + 22]], i % 2 ? "#3f8f3a" : "#4fa046", 8);
  }
  p.ell(tx, ty + 10, 22, 22, "#6a4a2a", 6);
};

/** microscope, 300 x 400 */
export const fxMicroscope = (p: Pen) => {
  p.poly([[60, 370], [240, 370], [230, 340], [70, 340]], "#3a3d47", 8);
  p.poly([[170, 340], [200, 340], [200, 160], [170, 160]], "#5a5e6a", 8);
  p.poly([[90, 250], [210, 250], [210, 268], [90, 268]], "#5a5e6a", 7);
  p.g.save(); p.g.translate(140, 170); p.g.rotate(-0.35);
  p.poly([[-26, -110], [26, -110], [22, 90], [-22, 90]], "#e8ecf0", 8);
  p.poly([[-32, -130], [32, -130], [32, -104], [-32, -104]], "#3a3d47", 7);
  p.g.restore();
};
/** a test tube of blood, 120 x 300 */
export const fxVial = (p: Pen) => {
  p.poly([[40, 30], [80, 30], [80, 240], [60, 270], [40, 240]], "#eef4f8", 7);
  p.poly([[44, 130], [76, 130], [76, 238], [60, 264], [44, 238]], "#c8323a", 0);
  p.poly([[40, 30], [80, 30], [80, 240], [60, 270], [40, 240]], null, 7);
  p.poly([[34, 14], [86, 14], [86, 40], [34, 40]], "#3a6fc0", 7);
};
/** a bowl of food (rice / beans), 300 x 200 */
export const fxBowl = (p: Pen) => {
  p.ell(150, 92, 112, 44, "#f4f0e6", 8);
  for (let i = 0; i < 9; i++) p.ell(80 + (i % 5) * 34, 80 + Math.floor(i / 5) * 18 - (i % 2) * 6, 22, 14, i % 3 ? "#8a4a2a" : "#f2e8c8", 4);
  p.poly([[40, 100], [260, 100], [228, 170], [72, 170]], "#d9a441", 8);
};
/** a water jug, 240 x 300 */
export const fxJug = (p: Pen) => {
  p.poly([[60, 60], [180, 60], [205, 170], [185, 280], [55, 280], [35, 170]], "#c8763e", 8);
  p.poly([[70, 30], [170, 30], [180, 62], [60, 62]], "#b5653f", 7);
  p.arc(205, 160, 36, 50, -80, 80, 12, INK);
  for (let i = 0; i < 3; i++) p.ell(120 + (i - 1) * 50, 12 - (i % 2) * 6, 10, 14, "#8fc8f0", 4);
};
/** a cartoon germ, 240 x 240 */
export const fxGerm = (p: Pen) => {
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.stroke([[120 + Math.cos(a) * 60, 120 + Math.sin(a) * 60], [120 + Math.cos(a) * 100, 120 + Math.sin(a) * 100]], 12, INK); p.ell(120 + Math.cos(a) * 102, 120 + Math.sin(a) * 102, 12, 12, "#8ccf5a", 5); }
  p.poly(ellP(120, 120, 70, 66), "#8ccf5a", 9);
  p.ell(98, 108, 9, 12, INK, 0); p.ell(142, 108, 9, 12, INK, 0); p.arc(120, 140, 22, 12, 200, 340, 6);
};
/** a poison bottle with skull, 200 x 300 */
export const fxPoison = (p: Pen) => {
  p.poly([[70, 20], [130, 20], [130, 80], [175, 130], [175, 280], [25, 280], [25, 130], [70, 80]], "#6a3fa8", 8);
  p.poly([[62, 6], [138, 6], [138, 30], [62, 30]], "#3a2a20", 6);
  p.ell(100, 185, 38, 34, "#f4f0e6", 6); p.ell(86, 182, 9, 10, INK, 0); p.ell(114, 182, 9, 10, INK, 0);
  p.poly([[80, 210], [120, 210], [116, 232], [84, 232]], "#f4f0e6", 5);
};
/** big red cross-out, 300 x 300 */
export const fxCross = (p: Pen) => { for (const s of [1, -1]) { p.stroke([[40, 150 - 110 * s], [260, 150 + 110 * s]], 52, INK); p.stroke([[40, 150 - 110 * s], [260, 150 + 110 * s]], 34, "#e8303a"); } };
/** green tick, 300 x 300 */
export const fxTick = (p: Pen) => { p.stroke([[50, 160], [120, 240], [260, 60]], 52, INK); p.stroke([[50, 160], [120, 240], [260, 60]], 34, "#3fb04a"); };
/** pressure gauge with the needle from 0 (green) to 1 (red), 300 x 300 */
export const fxGauge = (p: Pen, v: number) => {
  p.ell(150, 160, 130, 130, "#f4f0e6", 10);
  const seg = (a0: number, a1: number, col: string) => p.arc(150, 160, 104, 104, a0, a1, 26, col);
  seg(150, 230, "#3fb04a"); seg(230, 310, "#fcd116"); seg(310, 390, "#e8303a");
  const a = ((150 + 240 * v) * Math.PI) / 180;
  p.stroke([[150, 160], [150 + Math.cos(a) * 96, 160 + Math.sin(a) * 96]], 14, INK);
  p.ell(150, 160, 16, 16, "#3a3d47", 5);
  p.poly([[120, 280], [180, 280], [176, 300], [124, 300]], "#5a5e6a", 5);
};
/** a stack of books, n of them (1..6), 300 x 400 (base at 390) */
export const fxBooks = (p: Pen, n: number) => {
  const cols = ["#c0453c", "#3f6fb5", "#d9a441", "#5d7a3a", "#7b5ac9", "#b5653f"];
  for (let i = 0; i < n; i++) {
    const y = 390 - i * 58, dx = ((i * 37) % 5 - 2) * 8;
    p.poly([[40 + dx, y], [260 + dx, y], [260 + dx, y - 54], [40 + dx, y - 54]], cols[i % 6], 8);
    p.stroke([[52 + dx, y - 14], [248 + dx, y - 14]], 5, "#f4f0e6");
  }
};
/** a dashed "looking at" arrow pointing right, 400 x 120 */
export const fxSightArrow = (p: Pen) => {
  for (let x = 20; x < 300; x += 60) { p.stroke([[x, 60], [x + 34, 60]], 22, INK); p.stroke([[x, 60], [x + 34, 60]], 12, "#ffffff"); }
  p.poly([[300, 20], [390, 60], [300, 100]], "#ffffff", 9);
};
/** an eye icon, 240 x 160 */
export const fxEye = (p: Pen) => { p.poly([[10, 80], [120, 10], [230, 80], [120, 150]], "#ffffff", 9); p.ell(120, 80, 38, 38, "#3a2a20", 6); p.ell(120, 80, 14, 14, INK, 0); };
/** a doctor's clipboard, 240 x 320 */
export const fxClipboard = (p: Pen) => {
  p.poly([[20, 30], [220, 30], [220, 310], [20, 310]], "#b5814a", 8);
  p.poly([[40, 60], [200, 60], [200, 290], [40, 290]], "#f8f6f0", 5);
  p.poly([[80, 14], [160, 14], [160, 48], [80, 48]], "#8d949c", 6);
  for (let y = 100; y < 280; y += 40) p.stroke([[60, y], [180, y]], 6, "#8a9ab0");
};
