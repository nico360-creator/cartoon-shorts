// Drawings made for "Why Pirates Really Wore Eye Patches": eyes glowing in the dark, the big eye with its
// night-mode meter, the day / night eye panels, the ship's log, a light shaft from the hatch, a gold pile.
// All in the toon.ts Pen style (plum ink, flat fills).
import { Pen, INK } from "./toon";
type P2 = [number, number];

const rr = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) { const t = ((a + (90 * i) / n) * Math.PI) / 180; pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return pts;
};
const text = (p: Pen, s: string, x: number, y: number, size: number, fg: string, maxW = 1e9, ink = 10) => {
  const g = p.g;
  let z = size;
  g.font = `${z}px 'Luckiest Guy', 'Arial Black', sans-serif`;
  while (g.measureText(s).width > maxW && z > 10) { z *= 0.92; g.font = `${z}px 'Luckiest Guy', 'Arial Black', sans-serif`; }
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (ink) { g.lineWidth = ink; g.strokeStyle = INK; g.strokeText(s, x, y); }
  g.fillStyle = fg; g.fillText(s, x, y);
};
const moon = (p: Pen, x: number, y: number, r: number) => {
  p.ell(x, y, r, r, "#ffe9a0", r * 0.14);
  p.ell(x + r * 0.5, y - r * 0.35, r * 0.85, r * 0.85, "#1c2a52", 0);
};
const sun = (p: Pen, x: number, y: number, r: number) => {
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.stroke([[x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3], [x + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * 1.75]], r * 0.22, "#ffb52e"); }
  p.ell(x, y, r, r, "#ffd23e", r * 0.14);
};

/** two eyes in total darkness, 400 x 200: look -1..1, shut 0..1, shock = big round; one = only the screen-left eye */
export const fxEyes = (p: Pen, look: number, shut: number, one = false) => {
  for (const s of one ? [-1] : [-1, 1]) {
    const x = 200 + s * 62, y = 100, ry = 52 * (1 - 0.92 * shut);
    p.ell(x, y, 46, Math.max(3, ry), "#f6f3ea", 7);
    if (shut < 0.6) p.ell(x + look * 18, y + 6, 15, Math.min(17, ry * 0.5), INK, 0);
  }
};

/** the big eye with a night-mode meter, 900 x 1100. level 0..1 = how far it has switched to night mode */
export const fxEyeMeter = (p: Pen, level: number) => {
  p.poly(rr(20, 20, 880, 1080, 60), "#1f2f5c", 12);
  // the eye: almond white, iris, pupil widening with the level
  const ex = 450, ey = 400, al: P2[] = [];
  for (let i = 0; i <= 40; i++) { const a = Math.PI * (i / 40); al.push([ex - 330 * Math.cos(a), ey - 190 * Math.sin(a) ** 1.2]); }
  for (let i = 1; i < 40; i++) { const a = Math.PI * (i / 40); al.push([ex + 330 * Math.cos(a), ey + 190 * Math.sin(a) ** 1.2]); }
  p.poly(al, "#fbf8f0", 14);
  p.clip(al, () => {
    p.ell(ex, ey, 150, 150, "#3f8fcf", 10);
    p.ell(ex, ey, 150, 150, null, 0);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; p.stroke([[ex + Math.cos(a) * 70, ey + Math.sin(a) * 70], [ex + Math.cos(a) * 140, ey + Math.sin(a) * 140]], 5, "#2f6fae"); }
    const pr = 42 + 82 * level;
    p.ell(ex, ey, pr, pr, "#120c16", 0);
    p.ell(ex - 45, ey - 50, 22, 22, "#ffffff", 0);
  });
  p.poly(al, null, 14);
  // meter
  const mx0 = 140, mx1 = 760, my0 = 760, my1 = 860;
  p.poly(rr(mx0, my0, mx1, my1, 30), "#0f1830", 10);
  if (level > 0.01) p.clip(rr(mx0, my0, mx1, my1, 30), () => p.poly([[mx0, my0], [mx0 + (mx1 - mx0) * level, my0], [mx0 + (mx1 - mx0) * level, my1], [mx0, my1]], "#6fd3ff", 0));
  p.poly(rr(mx0, my0, mx1, my1, 30), null, 10);
  moon(p, 820, 810, 42);
  sun(p, 80, 810, 30);
  text(p, "NIGHT MODE " + Math.round(level * 100) + "%", 450, 975, 92, "#ffe9a0", 760);
};

/** a small eye panel for the theory: "night" (the covered eye: dark, big pupil, moon) or "day" (open eye: small pupil, sun), 600 x 700 */
export const fxEyePanel = (p: Pen, kind: "night" | "day", label: string) => {
  const night = kind === "night";
  p.poly(rr(16, 16, 584, 684, 44), night ? "#1c2a52" : "#ffe7a8", 10);
  const ex = 300, ey = 300, al: P2[] = [];
  for (let i = 0; i <= 30; i++) { const a = Math.PI * (i / 30); al.push([ex - 210 * Math.cos(a), ey - 120 * Math.sin(a) ** 1.2]); }
  for (let i = 1; i < 30; i++) { const a = Math.PI * (i / 30); al.push([ex + 210 * Math.cos(a), ey + 120 * Math.sin(a) ** 1.2]); }
  p.poly(al, "#fbf8f0", 10);
  p.clip(al, () => { p.ell(ex, ey, 95, 95, "#3f8fcf", 7); const pr = night ? 78 : 26; p.ell(ex, ey, pr, pr, "#120c16", 0); p.ell(ex - 30, ey - 34, 14, 14, "#ffffff", 0); });
  p.poly(al, null, 10);
  if (night) moon(p, 300, 110, 52); else sun(p, 300, 105, 44);
  text(p, label, 300, 560, 96, night ? "#6fd3ff" : "#c8323a", 520);
};

/** the ship's log, open, 900 x 600: a page of plunder notes, the other page with no eye-patch trick */
export const fxLog = (p: Pen) => {
  p.poly([[40, 70], [450, 100], [860, 70], [880, 560], [450, 590], [20, 560]], "#7a3b2a", 12);
  for (const s of [-1, 1]) p.poly([[450, 90], [450 + s * 390, 60], [450 + s * 405, 520], [450, 555]], "#f4ecd2", 8);
  text(p, "SHIP'S LOG", 255, 135, 60, "#5a3b2a", 330, 0);
  const g = p.g;
  g.strokeStyle = "#8a7a5c"; g.lineWidth = 5; g.lineCap = "round";
  for (let k = 0; k < 6; k++) { g.beginPath(); for (let i = 0; i <= 10; i++) { const x = 110 + i * 29, y = 210 + k * 50 + 5 * Math.sin(i * 1.9 + k); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
  // a little doodle of a ship and a gold coin on the left page
  p.ell(340, 470, 26, 26, "#f2c53a", 5);
  // the right page: a big question mark where the trick should be
  text(p, "?", 650, 320, 300, "#c8323a", 500, 12);
};

/** dusty light shaft from the hatch, 300 x 900, soft */
export const fxShaft = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 900);
  gr.addColorStop(0, "rgba(255,236,180,0.55)"); gr.addColorStop(1, "rgba(255,236,180,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(90, 0); g.lineTo(210, 0); g.lineTo(290, 900); g.lineTo(10, 900); g.closePath(); g.fill();
};

/** a heap of gold coins spilling out of an open chest, 600 x 450 */
export const fxGold = (p: Pen) => {
  p.poly([[70, 230], [530, 230], [510, 430], [90, 430]], "#7a4a2a", 10);
  p.stroke([[80, 300], [520, 300]], 8, "#c9a44a"); p.stroke([[85, 370], [515, 370]], 8, "#c9a44a");
  p.poly([[60, 230], [80, 40], [520, 40], [540, 230]], "#5e3b22", 10);
  for (let i = 0; i < 26; i++) { const x = 110 + ((i * 97) % 380), y = 240 - (i % 4) * 26 - (i % 7) * 6; p.ell(x, y, 34, 22, i % 3 ? "#f2c53a" : "#ffdf6a", 5); }
  for (let i = 0; i < 4; i++) p.ell(150 + i * 100, 300 + 90, 30, 18, "#f2c53a", 5);
};

/** a gunpowder barrel front, 400 x 500 */
export const fxBarrel = (p: Pen) => {
  const body: P2[] = [];
  for (let i = 0; i <= 20; i++) { const v = i / 20; body.push([200 - 150 - 20 * Math.sin(Math.PI * v), 30 + 440 * v]); }
  for (let i = 20; i >= 0; i--) { const v = i / 20; body.push([200 + 150 + 20 * Math.sin(Math.PI * v), 30 + 440 * v]); }
  p.poly(body, "#9a6236", 10);
  for (const y of [90, 410]) p.stroke([[40, y], [360, y]], 18, "#4a4f5a");
  text(p, "POWDER", 200, 250, 70, "#1a1a1a", 270, 0);
};
