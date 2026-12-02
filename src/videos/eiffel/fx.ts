// Drawings made for the Eiffel Tower short: radio / sound arcs, the idea bulb, the listening ear, the intercepted
// telegram, a question mark, a spark bolt and speed lines. All in the toon.ts Pen style (plum ink, flat fills).
import { Pen, INK } from "./toon";
type P2 = [number, number];

const text = (p: Pen, s: string, x: number, y: number, size: number, fg: string, maxW = 1e9, ink = 10, rot = 0) => {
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

/** one wave arc around the card centre, 600 x 600: half = half-angle in degrees around +x (180 = full ring) */
export const fxArc = (p: Pen, half: number, col: string, w = 16) => {
  const g = p.g, a0 = (-half * Math.PI) / 180, a1 = (half * Math.PI) / 180;
  g.lineCap = "round";
  g.beginPath(); g.arc(300, 300, 280, a0, a1); g.strokeStyle = INK; g.lineWidth = w + 10; g.stroke();
  g.beginPath(); g.arc(300, 300, 280, a0, a1); g.strokeStyle = col; g.lineWidth = w; g.stroke();
};

/** a light bulb idea, 300 x 400, glowing rays */
export const fxBulb = (p: Pen) => {
  for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; p.stroke([[150 + Math.cos(a) * 120, 150 + Math.sin(a) * 120], [150 + Math.cos(a) * 145, 150 + Math.sin(a) * 145]], 12, "#ffd23e"); }
  p.ell(150, 150, 92, 92, "#fff2a0", 10);
  p.poly([[110, 225], [190, 225], [180, 300], [120, 300]], "#fff2a0", 10);
  p.poly([[112, 300], [188, 300], [188, 360], [112, 360]], "#9aa0aa", 10);
  for (const y of [318, 340]) p.stroke([[112, y], [188, y]], 6);
  p.stroke([[128, 230], [140, 160], [150, 200], [160, 160], [172, 230]], 7, "#e0a020");
};

/** a big cartoon ear, 400 x 600 */
export const fxEar = (p: Pen) => {
  const outer: P2[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = -Math.PI * 0.62 + (i / 40) * Math.PI * 1.55;
    const r = 1 - 0.22 * Math.max(0, Math.sin(a + 0.3));
    outer.push([200 + 165 * Math.cos(a) * r, 250 + 230 * Math.sin(a) * (a > 0.6 ? 1.15 : 1)]);
  }
  outer.push([150, 520], [120, 470], [140, 380]);
  p.poly(outer, "#f5c9a0", 14);
  p.arc(205, 250, 105, 150, -110, 110, 14);
  p.poly([[175, 300], [215, 250], [240, 320], [200, 350]], "#d89a72", 8);
};

/** an intercepted telegram with dots and dashes and a red stamp, 600 x 420 */
export const fxMessage = (p: Pen) => {
  p.poly([[30, 40], [570, 20], [580, 390], [40, 400]], "#f4efe0", 12);
  for (let r = 0; r < 4; r++) {
    let x = 80;
    for (let i = 0; i < 9; i++) {
      const dash = (r * 7 + i * 3) % 5 < 2, y = 90 + r * 62 - (x - 80) * 0.035;
      if (dash) { p.stroke([[x, y], [x + 34, y]], 14); x += 52; } else { p.dot(x + 6, y, 8); x += 30; }
      if (x > 520) break;
    }
  }
  text(p, "INTERCEPTED", 300, 300, 78, "#d4343c", 470, 0, -0.12);
  p.g.save(); p.g.translate(300, 300); p.g.rotate(-0.12); p.g.strokeStyle = "#d4343c"; p.g.lineWidth = 10; p.g.strokeRect(-240, -55, 480, 110); p.g.restore();
};

/** a question mark, 200 x 300 */
export const fxQuestion = (p: Pen) => text(p, "?", 100, 150, 280, "#ffffff", 1e9, 16);
/** an exclamation mark, 200 x 300 */
export const fxBang = (p: Pen) => text(p, "!", 100, 150, 280, "#ffd23e", 1e9, 16);

/** a spark bolt, 300 x 300 */
export const fxBolt = (p: Pen, k: number) => {
  const s = 0.7 + 0.3 * k;
  const pts: P2[] = [[150, 20], [110, 140], [160, 140], [120, 280], [210, 120], [160, 120], [200, 20]].map(([x, y]) => [150 + (x - 150) * s, 150 + (y - 150) * s] as P2);
  p.poly(pts, "#ffe14a", 10);
};

/** speed lines trailing upward, 200 x 400 */
export const fxSpeed = (p: Pen) => {
  for (const [x, y0, y1] of [[50, 60, 300], [100, 20, 340], [150, 70, 290]] as const) p.stroke([[x, y0], [x, y1]], 10, "rgba(255,255,255,0.95)");
};

/** a scrap price tag on a string, 400 x 300 */
export const fxTag = (p: Pen, s: string) => {
  p.poly([[60, 40], [360, 40], [380, 150], [360, 260], [60, 260]], "#f2e3bf", 12);
  p.ell(330, 150, 18, 18, "#7a6a5a", 8);
  text(p, s, 190, 158, 110, "#8c2f2a", 250, 10);
};
