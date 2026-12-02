import { Pen } from "./toon";
const rngOf = (seed: number) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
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
