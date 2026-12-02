// Drawings made for "The Concrete That Heals Itself": cut-away concrete faces (roman with lime lumps, modern with
// steel bars), the crack that fills with water and seals itself white, the kettle with its crust, a crashing wave,
// a magnifying glass. All in the toon.ts Pen style (plum ink, flat fills).
import { Pen, INK } from "./toon";
type P2 = [number, number];

const rngOf = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const blobPoly = (cx: number, cy: number, r: number, r2: number, n: number, rnd: () => number, rot = 0): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * Math.PI * 2, k = 0.75 + 0.35 * rnd(); pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r2 * k]); }
  return pts;
};
/** point and cumulative length along a polyline */
const along = (pts: P2[], u: number): { p: P2; i: number } => {
  const L: number[] = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const tgt = Math.max(0, Math.min(1, u)) * L[L.length - 1];
  for (let i = 1; i < pts.length; i++) if (L[i] >= tgt) {
    const k = (tgt - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
    return { p: [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k], i };
  }
  return { p: pts[pts.length - 1], i: pts.length - 1 };
};
const sub = (pts: P2[], u0: number, u1: number): P2[] => {
  const a = along(pts, u0), b = along(pts, u1);
  return [a.p, ...pts.slice(a.i, b.i), b.p];
};
/** a crack as a jagged band of varying width */
const crackBand = (p: Pen, pts: P2[], w: number, fill: string, ink = 0) => {
  if (w <= 0.3 || pts.length < 2) return;
  const L: P2[] = [], R: P2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, k = w * (0.55 + 0.45 * Math.sin(i * 1.7 + 0.4));
    L.push([pts[i][0] - (dy / n) * k, pts[i][1] + (dx / n) * k]); R.push([pts[i][0] + (dy / n) * k, pts[i][1] - (dx / n) * k]);
  }
  p.poly([...L, ...R.reverse()], fill, ink);
};

// ---------------- concrete faces ----------------
export type FaceKind = "roman" | "modern" | "plain";
export type FaceOpts = { open?: number; water?: number; dissolve?: number; seal?: number; band?: number; rust?: number; swell?: number; crack?: number; fall?: number; leak?: number; plinth?: boolean };
/** crack path on the 900 x 600 face (top to bottom, brushing the big lump at LUMP) */
const CRACK: P2[] = [[430, 0], [452, 60], [424, 120], [462, 185], [440, 250], [478, 300], [462, 360], [500, 420], [478, 480], [512, 540], [496, 600]];
const LUMP: [number, number, number] = [540, 318, 40];
const ROMAN_BASE = "#b9a98e", MODERN_BASE = "#c3c3be";
const faceBase = (p: Pen, kind: FaceKind) => {
  const g = p.g, rnd = rngOf(kind === "roman" ? 7 : 11);
  g.fillStyle = kind === "roman" ? ROMAN_BASE : MODERN_BASE; g.fillRect(0, 0, 900, 600);
  if (kind === "roman") {
    // rubble (tuff, brick, stone), then fine volcanic-ash speckle
    for (let i = 0; i < 46; i++) {
      const x = rnd() * 900, y = rnd() * 600, r = 18 + rnd() * 34;
      if (Math.hypot(x - LUMP[0], y - LUMP[1]) < 70) continue;
      p.poly(blobPoly(x, y, r, r * (0.6 + 0.3 * rnd()), 7, rnd, rnd() * 3), ["#9c7b5c", "#857565", "#c29d6c", "#a5644a", "#8d8a83"][i % 5], 4);
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(80,66,58,0.35)" : "rgba(240,232,214,0.35)"; g.fillRect(rnd() * 900, rnd() * 600, 3, 3); }
  } else {
    for (let i = 0; i < 70; i++) { const x = rnd() * 900, y = rnd() * 600, r = 6 + rnd() * 12; p.poly(blobPoly(x, y, r, r * 0.7, 6, rnd, rnd() * 3), ["#a3a39c", "#8f8f89", "#b6b0a2"][i % 3], 2.5); }
    for (let i = 0; i < 700; i++) { g.fillStyle = rnd() < 0.5 ? "rgba(70,70,74,0.3)" : "rgba(250,250,246,0.35)"; g.fillRect(rnd() * 900, rnd() * 600, 3, 3); }
  }
};
/** the white lime lumps of the roman face (the big one by the crack shrinks as it dissolves) */
const lumps = (p: Pen, dissolve: number) => {
  const rnd = rngOf(23);
  for (let i = 0; i < 11; i++) {
    const x = 60 + rnd() * 780, y = 40 + rnd() * 520, r = 14 + rnd() * 16;
    if (Math.abs(x - 470) < 120) continue;
    p.poly(blobPoly(x, y, r, r * 0.85, 9, rnd, rnd()), "#f7f3e8", 4);
    p.dot(x - r * 0.3, y - r * 0.3, r * 0.18, "#ffffff");
  }
  const [x, y, r0] = LUMP, r = r0 * (1 - 0.35 * dissolve);
  p.poly(blobPoly(x, y, r, r * 0.88, 10, rngOf(5), 0.3), "#f7f3e8", 5);
  p.dot(x - r * 0.3, y - r * 0.3, r * 0.2, "#ffffff");
};
export const fxFace = (p: Pen, kind: FaceKind, o: FaceOpts) => {
  const { open = 0, water = 0, dissolve = 0, seal = 0, band = 0, rust = 0, swell = 0, crack = 0, fall = 0, plinth = true } = o;
  const g = p.g;
  faceBase(p, kind);
  if (kind === "roman" || kind === "plain") {
    if (kind === "roman") lumps(p, dissolve);
    if (open > 0) {
      const cp = sub(CRACK, 0, Math.min(1, open * 1.05));
      crackBand(p, cp, 13 * open, "#2b1f2a");
      if (water > 0) crackBand(p, sub(CRACK, 0, water * 0.58), 8 * open, "#58b6ee");
      if (water > 0.95 && dissolve > 0) { // dissolved lime clouding into the water around the lump
        g.fillStyle = `rgba(232,246,255,${0.65 * dissolve * (1 - seal)})`;
        g.beginPath(); g.ellipse(LUMP[0] - 34, LUMP[1] + 4, 40 + 30 * dissolve, 34 + 30 * dissolve, 0, 0, 7); g.fill();
      }
      if (seal > 0) { // white crystal growing both ways from the lump
        const c = 0.5, a = Math.max(0, c - seal * 0.55), b = Math.min(1, c + seal * 0.55);
        crackBand(p, sub(CRACK, a, b), 15 * open, "#fbf8ee", 3);
        const rnd = rngOf(9);
        for (let i = 0; i < 16; i++) {
          const u = a + (b - a) * rnd(), q = along(CRACK, u).p, s = 6 + rnd() * 7;
          p.poly([[q[0], q[1] - s], [q[0] + s * 0.7, q[1]], [q[0], q[1] + s], [q[0] - s * 0.7, q[1]]], "#ffffff", 2.5);
        }
      }
    }
    if (o.leak) { const u = o.leak; for (let i = 0; i < 3; i++) { const y = 520 + ((u + i / 3) % 1) * 70; p.ell(498, y, 9, 12, "#58b6ee", 3); } }
  } else {
    // steel bars (cross-sections) under a thin cover, rusting and swelling
    const bars = [180, 450, 720], by = 470;
    if (crack > 0) for (const bx of bars) {
      crackBand(p, [[bx, by], [bx - 30, by + 40], [bx - 10, by + 80], [bx - 40, 600]].map(([x, y]) => [bx + (x - bx), by + (y - by) * crack]) as P2[], 6 * crack, "#2b1f2a");
      crackBand(p, [[bx, by], [bx + 60, by - 50], [bx + 100, by - 40], [bx + 135, by - 110]].map(([x, y]) => [bx + (x - bx) * crack, by + (y - by) * crack]) as P2[], 5 * crack, "#2b1f2a");
    }
    for (const bx of bars) {
      const r = 22 * (1 + 0.75 * swell);
      if (rust > 0) { g.fillStyle = `rgba(190,90,40,${0.55 * rust})`; g.beginPath(); g.ellipse(bx, by + 25, r * 1.7, r * 2.6, 0, 0, 7); g.fill(); }
      const col = rust > 0.5 ? "#b5532a" : rust > 0 ? "#8a5a45" : "#59606b";
      p.ell(bx, by, r, r, col, 5);
      if (rust > 0) for (let k = 0; k < 6; k++) p.dot(bx + Math.cos(k * 1.1) * r * 0.55, by + Math.sin(k * 1.1) * r * 0.55, 4, "#7a3418");
    }
    if (fall > 0) { // the chunk under the middle bar breaks off and drops
      const bx = bars[1], piece: P2[] = [[bx - 80, by - 30], [bx + 70, by - 40], [bx + 95, 600], [bx - 110, 600]];
      p.poly(piece, "#4a3b40", 4); // the hole
      p.ell(bx, by, 22 * 1.75, 22 * 1.75, "#b5532a", 5);
      const dy = 160 * fall * fall, rot = 0.5 * fall;
      const moved = piece.map(([x, y]) => { const cx = bx, cy = 560, X = x - cx, Y = y - cy; return [cx + X * Math.cos(rot) - Y * Math.sin(rot) + 40 * fall, cy + X * Math.sin(rot) + Y * Math.cos(rot) + dy] as P2; });
      if (plinth) p.poly(moved, MODERN_BASE, 5);
    }
  }
  // ink frame of the cut face
  p.poly([[0, 0], [900, 0], [900, 600], [0, 600]], null, 10);
  void INK; void band;
  if (band > 0) { // a sticking plaster across the healed crack
    const s = band, cx = 470, cy = 300, w = 330 * s, h = 120 * s;
    g.save(); g.translate(cx, cy); g.rotate(-0.35);
    p.poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], "#f2c99a", 8);
    p.poly([[-w * 0.17, -h * 0.42], [w * 0.17, -h * 0.42], [w * 0.17, h * 0.42], [-w * 0.17, h * 0.42]], "#fbe7cf", 5);
    for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) p.dot(sx * (w * 0.27 + (i % 2) * w * 0.08), -h * 0.28 + Math.floor(i / 2) * h * 0.28, 5 * s, "#d9a476");
    g.restore();
  }
};
/** the face card including its plinth strip below (900 x 750): face on top 600 px */
export const fxFaceCard = (p: Pen, kind: FaceKind, o: FaceOpts) => {
  const g = p.g;
  g.save();
  // plinth (stone) below
  g.fillStyle = "#a89f92"; g.fillRect(0, 600, 900, 150);
  for (let x = 0; x < 900; x += 150) p.stroke([[x, 600], [x, 750]], 4);
  p.poly([[0, 600], [900, 600], [900, 750], [0, 750]], null, 8);
  fxFace(p, kind, o);
  g.restore();
};

// ---------------- kettle ----------------
/** a kettle cut open on its near side: the white scale crust lining the bottom; 600 x 600 */
export const fxKettle = (p: Pen, shine: number) => {
  const body: P2[] = [];
  for (let i = 0; i <= 40; i++) { const a = Math.PI * (i / 40), x = 300 - Math.cos(a) * (170 + 25 * Math.sin(a)), y = 540 - Math.sin(a) * 330; body.push([x, y]); }
  p.poly([[120, 520], [480, 520], [470, 560], [130, 560]], "#4a4f5a", 7); // base
  p.poly([...body.slice(0, 41)], "#d8dde4", 9);
  p.line([[455, 420], [560, 290], [590, 250]], "#d8dde4", 46); p.line([[455, 420], [560, 290], [590, 250]], "#c3cad4", 30, false); // spout
  p.arc(300, 230, 150, 120, 200, 340, 26, "#3a3d47"); // handle
  p.ell(300, 222, 70, 18, "#c3cad4", 7); p.ell(300, 205, 18, 14, "#3a3d47", 5);
  // the cut-away window showing the inside
  const win: P2[] = [[175, 520], [425, 520], [405, 330], [195, 330]];
  p.poly(win, "#5b5f6e", 7);
  p.clip(win, () => {
    p.poly([[160, 455], [440, 455], [440, 540], [160, 540]], "#9fd3f2", 0); // water
    p.poly([[150, 470], [450, 470], [450, 540], [150, 540]], "#fbf8ee", 0); // crust on the bottom
    p.poly([[160, 330], [190, 330], [205, 540], [170, 540]], "#fbf8ee", 0);
    p.poly([[410, 330], [440, 330], [430, 540], [395, 540]], "#fbf8ee", 0);
    const rnd = rngOf(3);
    for (let i = 0; i < 28; i++) p.dot(170 + rnd() * 260, 470 + rnd() * 60, 5 + rnd() * 6, "#e9e2cf");
  });
  p.poly(win, null, 7);
  if (shine > 0) { const k = 0.6 + 0.4 * Math.sin(shine * Math.PI * 2), r = 50 * k; p.poly([[300, 440 - r], [300 + 10, 440], [300, 440 + r], [300 - 10, 440], [300, 440 - r]], "#fff6c8", 4); p.poly([[300 - r, 440], [300, 430], [300 + r, 440], [300, 450]], "#fff6c8", 4); }
};

// ---------------- sea ----------------
/** a big breaking wave hitting a wall, 800 x 600; t 0..1 (rise, crash, fall) */
export const fxWave = (p: Pen, t: number) => {
  const up = Math.sin(Math.min(1, t * 1.15) * Math.PI), h = 520 * up;
  if (h < 8) return;
  const top = 580 - h;
  p.poly([[0, 600], [0, 600 - h * 0.5], [140, 600 - h * 0.85], [320, top + 30], [470, top], [560, top + 60], [600, 600]], "#3aa0d4", 8);
  p.poly([[60, 600], [200, 600 - h * 0.55], [380, top + 70], [520, top + 40], [560, 600]], "#6cc0f0", 0);
  const rnd = rngOf(17);
  for (let i = 0; i < 14; i++) {
    const x = 380 + rnd() * 380, y = top + rnd() * 160 - 80 * t, r = (20 + rnd() * 34) * (0.6 + 0.6 * up);
    p.ell(Math.min(770, x + 120 * t), y, r, r * 0.85, i % 3 ? "#f4fbff" : "#cfeeff", 6);
  }
};
/** a magnifying glass, 300 x 400 (lens at the top) */
export const fxMagnifier = (p: Pen) => {
  p.line([[150, 250], [150, 390]], "#7a4a2a", 34);
  p.ell(150, 140, 120, 120, null, 16);
  p.ell(150, 140, 112, 112, null, 0);
  p.g.lineWidth = 18; p.g.strokeStyle = "#c99a3a"; p.g.beginPath(); p.g.arc(150, 140, 112, 0, 7); p.g.stroke();
  p.arc(150, 140, 80, 80, 200, 250, 10, "rgba(255,255,255,0.9)");
};
/** a stack of three sacks/heaps for the recipe: lime (white), rubble (stones), volcanic ash (grey), 600 x 300 */
export const fxHeap = (p: Pen, kind: "lime" | "rubble" | "ash") => {
  const rnd = rngOf(kind.length * 7);
  if (kind === "rubble") { for (let i = 0; i < 9; i++) { const x = 140 + (i % 4) * 100 + rnd() * 30, y = 240 - Math.floor(i / 4) * 60; p.poly(blobPoly(x, y, 48, 36, 7, rnd), ["#9c7b5c", "#a5644a", "#857565"][i % 3], 7); } return; }
  const col = kind === "lime" ? "#f7f3e8" : "#6c6670";
  p.poly([[60, 280], [200, 120], [300, 60], [400, 120], [540, 280]], col, 9);
  for (let i = 0; i < 40; i++) p.dot(120 + rnd() * 360, 160 + rnd() * 110, 4, kind === "lime" ? "#dcd4c0" : "#4a4550");
};
