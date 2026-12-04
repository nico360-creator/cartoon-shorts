// Drawings made for "The Franklin Expedition" (1845): tins, crates, the silver fork / soap / slippers, the hair sample
// and lead meter, solder drips, a rushing clock, the paint-on-a-spoon analogy, a skull, the lemon-juice bottle and its
// power bar, a bleeding tooth, the sailor frozen in ice, snowflakes, fish, bubbles, a down arrow. Toon.ts Pen style.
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
const rr = (x0: number, y0: number, x1: number, y1: number, r: number): P2[] => {
  const pts: P2[] = [];
  const c: [number, number, number][] = [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]];
  for (const [cx, cy, a0] of c) for (let i = 0; i <= 6; i++) { const a = ((a0 + (i / 6) * 90) * Math.PI) / 180; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return pts;
};

export const fxQuestion = (p: Pen) => text(p, "?", 100, 150, 280, "#ffffff", 1e9, 16);
export const fxBang = (p: Pen) => text(p, "!", 100, 150, 280, "#ffd23e", 1e9, 16);
export const fxCross = (p: Pen) => { for (const s of [1, -1]) { p.stroke([[40, 150 - 110 * s], [260, 150 + 110 * s]], 52, INK); p.stroke([[40, 150 - 110 * s], [260, 150 + 110 * s]], 34, "#e8303a"); } };
export const fxSweat2 = (p: Pen) => { for (const [x, y, s] of [[60, 70, 1], [140, 120, 0.8]] as const) p.poly([[x, y - 45 * s], [x + 26 * s, y + 10 * s], [x, y + 34 * s], [x - 26 * s, y + 10 * s]], "#9fd6f5", 6); };

/** a food tin with a red label, 200 x 260 */
export const fxTin = (p: Pen, open = false) => {
  p.poly(rr(30, 40, 170, 240, 14), "#c4c8d0", 8);
  p.poly([[30, 100], [170, 100], [170, 190], [30, 190]], "#c8323a", 6);
  text(p, "BEEF", 100, 146, 46, "#f2e3bf", 130, 5);
  p.ell(100, 42, 70, 16, open ? "#7a4a30" : "#dfe2e8", 7);
  if (open) p.ell(100, 42, 56, 10, "#a8603a", 0);
  for (const x of [40, 160]) p.stroke([[x, 50], [x, 230]], 4, "rgba(40,40,50,0.35)");
};
/** a crate stencilled SUPPLIES, 300 x 240 */
export const fxCrate = (p: Pen) => {
  p.poly([[20, 30], [280, 30], [280, 220], [20, 220]], "#b07a44", 9);
  for (const y of [90, 160]) p.stroke([[24, y], [276, y]], 5, "#7a5030");
  p.stroke([[24, 34], [276, 216]], 8, "#8a5a34");
  text(p, "SUPPLIES", 150, 125, 54, "#2a1e18", 250, 0);
};
/** a big silver fork, 160 x 400 */
export const fxFork = (p: Pen) => {
  p.poly([[66, 150], [94, 150], [100, 380], [60, 380]], "#d8dce4", 8);
  p.poly([[34, 30], [126, 30], [126, 130], [104, 160], [56, 160], [34, 130]], "#d8dce4", 8);
  for (const x of [57, 80, 103]) p.poly([[x - 7, 10], [x + 7, 10], [x + 7, 100], [x - 7, 100]], "#ffffff", 0);
  p.stroke([[46, 100], [46, 10]], 6, INK); p.stroke([[69, 100], [69, 10]], 6, INK); p.stroke([[92, 100], [92, 10]], 6, INK); p.stroke([[114, 100], [114, 10]], 6, INK);
  p.stroke([[72, 200], [72, 360]], 6, "rgba(255,255,255,0.8)");
};
/** a bar of scented soap with bubbles, 300 x 260 */
export const fxSoap = (p: Pen) => {
  p.poly(rr(40, 120, 260, 230, 30), "#f4b6cf", 9);
  text(p, "SOAP", 150, 176, 56, "#ffffff", 180, 6);
  for (const [x, y, r] of [[80, 70, 26], [150, 50, 34], [220, 80, 22], [120, 100, 14]] as const) { p.ell(x, y, r, r, "rgba(220,240,255,0.85)", 5); p.ell(x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.2, "#ffffff", 0); }
};
/** a pair of slippers, 360 x 220 */
export const fxSlippers = (p: Pen) => {
  for (const [x, y] of [[100, 120], [250, 100]] as const) {
    p.poly(ellP(x, y, 70, 46), "#7a3a5a", 8);
    p.poly(ellP(x + 18, y - 4, 44, 32, 30), "#e8c08a", 6);
    p.ell(x + 18, y - 8, 16, 12, "#f4e8d0", 4);
  }
};
/** a strand of hair under a magnifier, 400 x 300 */
export const fxHair = (p: Pen) => {
  p.stroke([[30, 240], [120, 200], [200, 150], [290, 120], [380, 60]], 9, "#5a3a26");
  p.ell(200, 150, 100, 100, "rgba(200,230,255,0.45)", 12);
  p.stroke([[270, 220], [360, 290]], 30, INK); p.stroke([[270, 220], [356, 286]], 18, "#6a4428");
};
/** the lead meter: an arc scale OK .. DANGER with a needle, v 0..1, 400 x 300 */
export const fxMeter = (p: Pen, v: number) => {
  p.poly(rr(10, 10, 390, 290, 30), "#f4f0e6", 10);
  const cx = 200, cy = 250, R = 160;
  for (let i = 0; i < 20; i++) {
    const a0 = Math.PI + (i / 20) * Math.PI, a1 = Math.PI + ((i + 1) / 20) * Math.PI;
    const col = i < 8 ? "#3fb04a" : i < 14 ? "#f2c230" : "#e8303a";
    p.poly([[cx + R * Math.cos(a0), cy + R * Math.sin(a0)], [cx + R * Math.cos(a1), cy + R * Math.sin(a1)], [cx + (R - 40) * Math.cos(a1), cy + (R - 40) * Math.sin(a1)], [cx + (R - 40) * Math.cos(a0), cy + (R - 40) * Math.sin(a0)]], col, 0);
  }
  const a = Math.PI + (0.05 + 0.9 * v) * Math.PI;
  p.stroke([[cx, cy], [cx + (R - 10) * Math.cos(a), cy + (R - 10) * Math.sin(a)]], 14, INK);
  p.ell(cx, cy, 18, 18, INK, 0);
  text(p, "Pb", 200, 205, 58, "#2f3a5a", 200, 0);
};
/** grey solder drips falling, 160 x 300, t 0..1 phase */
export const fxDrip = (p: Pen, t: number) => {
  for (let i = 0; i < 3; i++) {
    const y = 30 + ((t + i / 3) % 1) * 240, x = 60 + (i % 2) * 40;
    p.poly([[x, y - 36], [x + 20, y], [x, y + 22], [x - 20, y]], "#8a8f9a", 6);
  }
};
/** a clock with fast hands, 300 x 300 */
export const fxClock = (p: Pen, t: number) => {
  p.ell(150, 150, 130, 130, "#f4f0e6", 12);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; p.stroke([[150 + 108 * Math.cos(a), 150 + 108 * Math.sin(a)], [150 + 120 * Math.cos(a), 150 + 120 * Math.sin(a)]], 8, INK); }
  const a1 = t * 7, a2 = t * 0.6;
  p.stroke([[150, 150], [150 + 100 * Math.sin(a1), 150 - 100 * Math.cos(a1)]], 12, INK);
  p.stroke([[150, 150], [150 + 64 * Math.sin(a2), 150 - 64 * Math.cos(a2)]], 18, "#c8323a");
  p.ell(150, 150, 14, 14, INK, 0);
};
/** a spoon with a dab of paint on it, 400 x 200 */
export const fxSpoon = (p: Pen) => {
  p.poly([[150, 92], [380, 82], [384, 104], [150, 112]], "#d8dce4", 7);
  p.poly(ellP(90, 100, 76, 50), "#d8dce4", 8);
  p.poly(ellP(84, 96, 40, 24, 24), "#3fa0d8", 5);
};
/** an open paint pot, 300 x 300 */
export const fxPaint = (p: Pen) => {
  p.poly([[50, 90], [250, 90], [236, 270], [64, 270]], "#c4c8d0", 9);
  p.ell(150, 90, 100, 26, "#3fa0d8", 8);
  p.poly([[60, 96], [90, 150], [110, 110], [130, 170], [150, 100]], "#3fa0d8", 5);
  text(p, "PAINT", 150, 210, 54, "#2f3a5a", 180, 0);
};
/** a skull, 260 x 260 */
export const fxSkull = (p: Pen) => {
  p.poly(ellP(130, 115, 96, 90), "#f4f1ea", 10);
  p.poly([[78, 170], [182, 170], [170, 235], [90, 235]], "#f4f1ea", 9);
  p.ell(92, 115, 26, 30, INK, 0); p.ell(168, 115, 26, 30, INK, 0);
  p.poly([[130, 140], [144, 170], [116, 170]], INK, 0);
  for (const x of [104, 130, 156]) p.stroke([[x, 200], [x, 235]], 6, INK);
};
/** the lemon-juice bottle, its juice level v 0..1 (fades to grey as it weakens), 220 x 400 */
export const fxLemon = (p: Pen, v: number) => {
  const juice = v > 0.5 ? "#f2d23a" : v > 0.25 ? "#d8c878" : "#b8b8a0";
  p.poly([[80, 20], [140, 20], [140, 90], [190, 150], [190, 380], [30, 380], [30, 150], [80, 90]], "rgba(220,240,230,0.9)", 9);
  const top = 380 - 220 * v;
  p.poly([[34, top], [186, top], [186, 376], [34, 376]], juice, 0);
  p.poly([[80, 20], [140, 20], [140, 90], [190, 150], [190, 380], [30, 380], [30, 150], [80, 90]], null, 9);
  p.poly([[44, 220], [176, 220], [176, 300], [44, 300]], "#f4f0e6", 6);
  text(p, "LEMON", 110, 260, 40, "#8a6a10", 120, 0);
  p.poly([[78, 6], [142, 6], [142, 26], [78, 26]], "#8a5a34", 6);
};
/** a power bar (battery) with n of 5 cells lit, 400 x 200 */
export const fxPower = (p: Pen, n: number) => {
  p.poly(rr(20, 30, 350, 170, 18), "#f4f0e6", 10);
  p.poly([[350, 70], [380, 70], [380, 130], [350, 130]], INK, 0);
  for (let i = 0; i < 5; i++) p.poly([[40 + i * 62, 50], [92 + i * 62, 50], [92 + i * 62, 150], [40 + i * 62, 150]], i < n ? (n <= 1 ? "#e8303a" : n <= 2 ? "#f2c230" : "#3fb04a") : "#d8d4ca", 5);
};
/** a tooth with red gums, 260 x 280 */
export const fxTooth = (p: Pen) => {
  p.poly([[30, 40], [230, 40], [230, 100], [30, 100]], "#e8607a", 8);
  p.poly([[60, 90], [200, 90], [190, 200], [160, 260], [140, 190], [120, 190], [100, 260], [70, 200]], "#fbf8f0", 9);
  for (const [x, y] of [[80, 120], [180, 130]] as const) p.poly([[x, y], [x + 12, y + 30], [x, y + 46], [x - 12, y + 30]], "#d8303a", 4);
};
/** a sailor frozen in a block of ice, 600 x 300 */
export const fxIceMan = (p: Pen, skin = "#f0d2b4") => {
  p.poly(rr(20, 30, 580, 270, 30), "#bfe0f4", 10);
  p.ell(140, 150, 62, 66, skin, 7);
  p.stroke([[112, 140], [132, 140]], 6, INK); p.stroke([[150, 140], [170, 140]], 6, INK);
  p.stroke([[122, 180], [158, 180]], 6, INK);
  p.poly([[80, 96], [200, 96], [190, 120], [90, 120]], "#2f3a5a", 6);
  p.poly([[205, 110], [520, 110], [520, 200], [205, 200]], "#3a4a6e", 7);
  for (const [x, y, w] of [[60, 60, 120], [300, 70, 160], [420, 230, 120]] as const) p.stroke([[x, y], [x + w, y + 10]], 8, "rgba(255,255,255,0.8)");
};
/** a snowflake, 100 x 100 */
export const fxFlake = (p: Pen) => { for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; p.stroke([[50 - 40 * Math.cos(a), 50 - 40 * Math.sin(a)], [50 + 40 * Math.cos(a), 50 + 40 * Math.sin(a)]], 10, "#ffffff"); } };
/** a fish, 300 x 160, tail wag w */
export const fxFish = (p: Pen, col: string, w: number) => {
  p.poly(ellP(130, 80, 100, 50), col, 8);
  p.poly([[220, 80], [290, 30 + 14 * w], [290, 130 + 14 * w]], mul(col, [0.85, 0.85, 0.9]), 8);
  p.ell(70, 70, 12, 12, "#ffffff", 4); p.ell(68, 70, 5, 5, INK, 0);
};
/** a bubble, 100 x 100 */
export const fxBubble = (p: Pen) => { p.ell(50, 50, 40, 40, "rgba(220,245,255,0.6)", 6); p.ell(36, 36, 10, 8, "#ffffff", 0); };
/** a thick down arrow, 200 x 300 */
export const fxDown = (p: Pen, col = "#ffd23e") => p.poly([[60, 20], [140, 20], [140, 160], [190, 160], [100, 280], [10, 160], [60, 160]], col, 12);
/** a frosty "fog" swirl for foggy minds, 300 x 200 */
export const fxFog = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) { const x = 60 + i * 45 + 10 * Math.sin(t * 3 + i), y = 100 + 20 * Math.sin(i * 1.7 + t * 2); p.ell(x, y, 50, 40, "rgba(225,230,240,0.92)", 6); }
};
/** a sonar ping ring, 300 x 300, t 0..1 */
export const fxPing = (p: Pen, t: number) => { for (let k = 0; k < 2; k++) { const r = 20 + ((t + k / 2) % 1) * 120; p.ell(150, 150, r, r, null, 10, 0, 360, 0); } };
