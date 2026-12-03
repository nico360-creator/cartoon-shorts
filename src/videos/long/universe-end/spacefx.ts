// Drawings for "Ways the Universe Can End", all in the toon.ts Pen style (plum ink, flat fills): the seven ending
// icons, coffee steam, a stopped engine gear, a thermometer, dark-energy push arrows, thruster flames, a phantom ghost,
// a snail, Hawking-radiation sparks, the DESI galaxy-map wedge, a Cherenkov ring, frost, a galaxy painting.
import { Pen, INK } from "./toon";
import { text } from "./fx";
type P2 = [number, number];
const TAU = Math.PI * 2;
const circ = (cx: number, cy: number, r: number, n = 48): P2[] => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * TAU), cy + r * Math.sin((i / n) * TAU)] as P2);

export const ENDINGS = ["HEAT DEATH", "BIG CRUNCH", "BIG RIP", "VACUUM DECAY", "BIG BOUNCE", "BLACK HOLES", "PROTON DECAY"];
/** one of the seven ending icons on a round white badge, label underneath; 300 x 380 */
export const fxIcon = (p: Pen, k: number, lit = true) => {
  const g = p.g;
  p.poly(circ(150, 150, 132), lit ? "#fbf8f1" : "#b9b6c8", 12);
  const cx = 150, cy = 150;
  if (k === 0) { // heat death: a snowflake
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, x = cx + Math.cos(a) * 92, y = cy + Math.sin(a) * 92;
      p.stroke([[cx, cy], [x, y]], 22, INK); p.stroke([[cx, cy], [x, y]], 12, "#5ab4f0");
      for (const s of [-1, 1]) { const bx = cx + Math.cos(a) * 58, by = cy + Math.sin(a) * 58, a2 = a + s * 0.7;
        p.stroke([[bx, by], [bx + Math.cos(a2) * 30, by + Math.sin(a2) * 30]], 18, INK); p.stroke([[bx, by], [bx + Math.cos(a2) * 30, by + Math.sin(a2) * 30]], 9, "#5ab4f0"); } }
    p.ell(cx, cy, 18, 18, "#e8f6ff", 8);
  } else if (k === 1) { // big crunch: four arrows squeezing into a hot dot
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4, ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
      const tip: P2 = [cx + ux * 40, cy + uy * 40], b = 100;
      p.poly([tip, [cx + ux * 70 + vx * 30, cy + uy * 70 + vy * 30], [cx + ux * 70 + vx * 12, cy + uy * 70 + vy * 12], [cx + ux * b + vx * 12, cy + uy * b + vy * 12],
        [cx + ux * b - vx * 12, cy + uy * b - vy * 12], [cx + ux * 70 - vx * 12, cy + uy * 70 - vy * 12], [cx + ux * 70 - vx * 30, cy + uy * 70 - vy * 30]], "#f08a2c", 8); }
    p.ell(cx, cy, 26, 26, "#ffd23e", 8);
  } else if (k === 2) { // big rip: a torn disc, the halves pulled apart
    for (const s of [-1, 1]) { const pts: P2[] = [];
      for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + (i / 20) * Math.PI; pts.push([cx + s * (12 + Math.cos(a) * 80), cy + Math.sin(a) * 80]); }
      for (let y = 80; y >= -80; y -= 20) pts.push([cx + s * (12 + ((y / 20) % 2 ? 14 : 0)), cy + y]);
      p.poly(pts, "#e0453c", 9); }
  } else if (k === 3) { // vacuum decay: a glowing bubble swallowing a dot
    p.poly(circ(cx, cy, 86), "#5fd6c8", 10); p.poly(circ(cx + 6, cy + 6, 56), "#c8fff5", 0);
    p.arc(cx - 20, cy - 24, 52, 52, 200, 250, 12, "#ffffff");
    p.ell(cx + 34, cy + 30, 14, 14, "#2f3a6a", 6);
  } else if (k === 4) { // big bounce: a spring
    const pts: P2[] = []; for (let i = 0; i <= 8; i++) pts.push([cx + (i % 2 ? 60 : -60), 60 + i * 22]);
    p.stroke(pts, 26, INK); p.stroke(pts, 14, "#4fbf5a");
    p.stroke([[cx - 70, 52], [cx + 70, 52]], 16, INK); p.stroke([[cx - 70, 244], [cx + 70, 244]], 16, INK);
  } else if (k === 5) { // black holes: black disc with a burning ring
    g.save(); g.translate(cx, cy); g.scale(1, 0.42);
    p.ell(0, 0, 110, 110, "#ff9a3c", 10); p.ell(0, 0, 78, 78, "#ffd23e", 6); g.restore();
    p.ell(cx, cy, 52, 52, "#120c1c", 8);
    g.save(); g.beginPath(); g.rect(0, cy, 300, 200); g.clip(); g.translate(cx, cy); g.scale(1, 0.42); p.ell(0, 0, 110, 110, null, 10); g.restore();
  } else { // proton decay: a red proton ball with a plus, cracking
    p.ell(cx, cy, 72, 72, "#e0453c", 10); p.arc(cx - 18, cy - 20, 44, 44, 200, 250, 10, "#ff9a8f");
    p.stroke([[cx - 30, cy], [cx + 30, cy]], 18, "#ffffff"); p.stroke([[cx, cy - 30], [cx, cy + 30]], 18, "#ffffff");
    p.stroke([[cx + 40, cy - 60], [cx + 22, cy - 30], [cx + 44, cy - 10]], 8, INK);
  }
  text(p, ENDINGS[k], 150, 336, 52, lit ? "#ffffff" : "#d8d4e6", 290, 11);
};
/** steam over a hot cup: n wisps (3 hot .. 0 cold), wob animates; 200 x 240 */
export const fxSteam = (p: Pen, n: number, wob: number) => {
  for (let i = 0; i < n; i++) {
    const x0 = 50 + i * 50, pts: P2[] = [];
    for (let y = 230; y >= 20; y -= 10) pts.push([x0 + Math.sin(y / 30 + wob * TAU + i) * 16, y]);
    p.stroke(pts, 22, INK); p.stroke(pts, 12, "#f4f0f8");
  }
};
/** an engine gear (stopped: grey with a red X feel; turning: yellow); 240 x 240 */
export const fxGear = (p: Pen, ang: number, on: boolean) => {
  const pts: P2[] = [];
  for (let i = 0; i < 40; i++) { const a = ang + (i / 40) * TAU, r = i % 4 < 2 ? 104 : 80; pts.push([120 + Math.cos(a) * r, 120 + Math.sin(a) * r]); }
  p.poly(pts, on ? "#ffc83a" : "#9a98a8", 10); p.ell(120, 120, 30, 30, "#3a3550", 8);
};
/** thermometer, level 0 (cold, blue) .. 1 (hot, red); 140 x 400 */
export const fxThermo = (p: Pen, lv: number) => {
  p.poly([[50, 40], [90, 40], [90, 300], [50, 300]], "#fbf8f1", 10);
  p.ell(70, 330, 46, 46, lv > 0.5 ? "#e0453c" : "#4a9ae8", 10);
  const top = 300 - 240 * lv;
  p.poly([[58, top], [82, top], [82, 310], [58, 310]], lv > 0.5 ? "#e0453c" : "#4a9ae8", 0);
  for (let y = 80; y < 300; y += 40) p.stroke([[90, y], [104, y]], 6, INK);
};
/** dark energy: a fat purple arrow pointing right (+x of the canvas); 400 x 200 */
export const fxPush = (p: Pen) => p.poly([[20, 65], [250, 65], [250, 15], [385, 100], [250, 185], [250, 135], [20, 135]], "#9b6cf0", 12);
/** a thruster flame, flicker 0..1; 200 x 300 (flame points down) */
export const fxFlame = (p: Pen, k: number) => {
  const L = 230 + 50 * k;
  p.poly([[40, 20], [160, 20], [130, L * 0.55], [100, L], [70, L * 0.55]], "#ff9a3c", 10);
  p.poly([[70, 30], [130, 30], [114, L * 0.45], [100, L * 0.7], [86, L * 0.45]], "#ffe36a", 0);
};
/** the phantom-energy ghost: a white sheet ghost, spooky smile; 300 x 360 */
export const fxGhost = (p: Pen, wob: number) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI + (i / 24) * Math.PI; pts.push([150 + Math.cos(a) * 110, 150 + Math.sin(a) * 110]); }
  for (let i = 0; i <= 6; i++) pts.push([260 - i * (220 / 6), 320 + (i % 2 ? -30 : 0) + Math.sin(wob * TAU + i) * 10]);
  p.poly(pts, "#efe8ff", 12);
  p.ell(110, 150, 16, 24, INK, 0); p.ell(190, 150, 16, 24, INK, 0);
  p.ell(150, 215, 30, 22, INK, 0);
};
/** "very, very slowly": a snail; 360 x 240 */
export const fxSnail = (p: Pen) => {
  p.poly([[30, 210], [320, 210], [330, 180], [250, 170], [60, 180]], "#c8d86a", 10);
  p.poly(circ(170, 120, 78), "#d89a4a", 10);
  const sp: P2[] = []; for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU * 2.2, r = 70 - i; sp.push([170 + Math.cos(a) * r, 120 + Math.sin(a) * r]); }
  p.stroke(sp, 8, INK);
  p.stroke([[300, 180], [310, 110]], 8, INK); p.stroke([[318, 182], [340, 116]], 8, INK);
  p.ell(310, 106, 10, 10, INK, 0); p.ell(340, 112, 10, 10, INK, 0);
};
/** a Hawking-radiation spark: a little four-point star; 120 x 120 */
export const fxSpark = (p: Pen, col = "#ffe9a0") => p.poly([[60, 4], [72, 48], [116, 60], [72, 72], [60, 116], [48, 72], [4, 60], [48, 48]], col, 6);
/** the DESI galaxy map: a fan wedge of dots (a slice of the 3D map); 500 x 360 */
export const fxMap = (p: Pen, n: number) => {
  p.poly([[250, 340], [30, 40], [470, 40]], "#1d2050", 10);
  const r = (i: number) => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
  for (let i = 0; i < n; i++) {
    const u = r(i), v = r(i + 500), y = 330 - 280 * Math.sqrt(u), half = (340 - y) * 0.72, x = 250 + (v * 2 - 1) * half;
    p.ell(x, y, 5, 5, ["#ffd23e", "#ff9ec0", "#9fdcff"][i % 3], 0);
  }
};
/** a blue Cherenkov ring flash on the tank wall; 400 x 400 */
export const fxRing = (p: Pen) => { p.poly(circ(200, 200, 170), null, 34); p.poly(circ(200, 200, 170), null, 0); p.arc(200, 200, 170, 170, 0, 360, 24, "#7fd8ff"); };
/** frost crystal; 160 x 160 */
export const fxFrost = (p: Pen) => {
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; const dx = Math.cos(a) * 62, dy = Math.sin(a) * 62;
    p.stroke([[80 - dx, 80 - dy], [80 + dx, 80 + dy]], 14, INK); p.stroke([[80 - dx, 80 - dy], [80 + dx, 80 + dy]], 7, "#dff4ff"); }
};
/** shiver lines beside a cold body; 200 x 200 */
export const fxShiver = (p: Pen) => { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = 100 + s * (70 + i * 18); p.stroke([[x, 50 + i * 20], [x + s * 10, 80 + i * 20], [x - s * 6, 110 + i * 20], [x + s * 10, 140 + i * 20]], 8); } };
/** a painted spiral galaxy (crisp dots, hard edges); 512 x 512. hue: 0 blue, 1 pink, 2 gold, 3 teal */
export const paintGalaxy = (g: CanvasRenderingContext2D, hue: number) => {
  const cols = [["#9fdcff", "#ffffff", "#6fa8ff"], ["#ff9ec0", "#ffe0ee", "#c86ad8"], ["#ffd88a", "#fff3cf", "#ff9a5a"], ["#7ff0d8", "#e6fff8", "#5aa8e8"]][hue % 4];
  const rnd = (i: number) => { const v = Math.sin(i * 12.9898 + hue * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 260; i++) {
    const u = i / 260, a = arm * Math.PI + u * 4.2, r = 30 + u * 200, j = (rnd(i + arm * 999) - 0.5) * 40 * (0.4 + u);
    const x = 256 + Math.cos(a) * r + j * Math.cos(a + 1.57), y = 256 + Math.sin(a) * r + j * Math.sin(a + 1.57);
    g.fillStyle = cols[i % 3]; g.beginPath(); g.arc(x, y, 3 + 7 * (1 - u) * rnd(i + 77), 0, TAU); g.fill();
  }
  g.fillStyle = cols[2]; g.beginPath(); g.ellipse(256, 256, 62, 50, 0.4, 0, TAU); g.fill();
  g.fillStyle = cols[1]; g.beginPath(); g.ellipse(256, 256, 40, 32, 0.4, 0, TAU); g.fill();
};
/** "=" sign card and a red "X"-free green tick live in fx.ts; this is the equals sign; 200 x 160 */
export const fxEquals = (p: Pen) => { p.poly([[20, 30], [180, 30], [180, 62], [20, 62]], "#ffffff", 9); p.poly([[20, 98], [180, 98], [180, 130], [20, 130]], "#ffffff", 9); };
/** chain-reaction "bang" star burst behind a collision, colour col; 400 x 400 */
export const fxStarBurst = (p: Pen, col: string, k = 0) => {
  const pts: P2[] = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + k, r = i % 2 ? 190 : 110; pts.push([200 + Math.cos(a) * r, 200 + Math.sin(a) * r]); }
  p.poly(pts, col, 12); p.poly(circ(200, 200, 70, 32), "#ffffff", 0);
};
