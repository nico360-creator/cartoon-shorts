// Drawings made for the pig-trial short (Falaise, 1386): the sow (side view, walking, optionally in a man's jacket,
// trousers and gloves, bandaged, with little devil horns), rats, cats, crows, a scarecrow, barley, a coin purse,
// a pair of gloves, a cradle-side candle, the church fresco and the usual ?/! marks. All in the toon.ts Pen style.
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

export type PigExpr = "neutral" | "smile" | "shock" | "sad" | "smug";
export type PigOpts = {
  ph?: number; walk?: boolean; expr?: PigExpr; clothes?: boolean; bandage?: number; horns?: boolean; wave?: number; blink?: boolean;
};
const PINK = "#f2a3a6", PINK_D = "#d77f88", SNOUT = "#f7b9bb", HOOF = "#5a3a3a";
const JACKET = "#2f5aa0", TROUS = "#7a5232", GLOVE = "#f4f0e6";
const ellP = (cx: number, cy: number, rx: number, ry: number, n = 40): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => [cx + rx * Math.cos((i / n) * Math.PI * 2), cy + ry * Math.sin((i / n) * Math.PI * 2)] as P2);

/** the sow, side view facing screen-right, 600 x 400 (feet on y 388). bandage 0 none, 1 head, 2 head + legs */
export const fxPig = (p: Pen, o: PigOpts = {}) => {
  const { ph = 0, walk = false, expr = "neutral", clothes = false, bandage = 0, horns = false, wave = 0, blink = false } = o;
  const two = Math.PI * 2, bob = walk ? 5 * Math.sin(two * ph * 2) : 0;
  // legs: far pair darker, near pair lit; front near leg may wave (lifted)
  const legs: [number, number, boolean, boolean][] = [[200, 0.5, false, false], [385, 0, false, true], [240, 0, true, false], [425, 0.5, true, true]];
  for (const [x, off, near, front] of legs) {
    const sw = walk ? 18 * Math.sin(two * (ph + off)) : 0, lift = walk ? Math.max(0, Math.sin(two * (ph + off))) * 14 : 0;
    const up = near && front ? wave : 0;
    const top: P2 = [x, 290 + bob], foot: P2 = up > 0 ? [x + 70 * up, 375 - 150 * up] : [x + sw, 375 - lift];
    const col = clothes && !front ? TROUS : near ? PINK : PINK_D;
    p.stroke([top, foot], 52, INK); p.stroke([top, foot], 38, col);
    if (clothes && front) p.ell(foot[0], foot[1] + 2, 27, 22, GLOVE, 7);
    else p.poly([[foot[0] - 20, foot[1] - 6], [foot[0] + 20, foot[1] - 6], [foot[0] + 18, foot[1] + 13], [foot[0] - 18, foot[1] + 13]], HOOF, 6);
    if (bandage >= 2 && front) p.stroke([[top[0] + (foot[0] - top[0]) * 0.55 - 22, top[1] + (foot[1] - top[1]) * 0.55], [top[0] + (foot[0] - top[0]) * 0.55 + 22, top[1] + (foot[1] - top[1]) * 0.55 + 4]], 20, "#ffffff");
  }
  // curly tail
  const tail: P2[] = [];
  for (let i = 0; i <= 16; i++) { const a = i * 0.75; tail.push([118 - i * 1.6 + Math.cos(a) * 16, 190 + bob - i * 1.2 + Math.sin(a) * 16]); }
  p.stroke(tail, 18, INK); p.stroke(tail, 9, PINK_D);
  // body
  const body = ellP(300, 215 + bob, 185, 105);
  p.poly(body, PINK, 0);
  p.clip(body, () => {
    p.ell(300, 300 + bob, 220, 60, PINK_D, 0);
    if (clothes) {
      p.poly([[100, 0], [255, 0], [255, 400], [100, 400]], TROUS, 0);
      p.poly([[255, 0], [520, 0], [520, 400], [255, 400]], JACKET, 0);
      p.stroke([[255, 90 + bob], [255, 330 + bob]], 8);
      for (const y of [170, 220, 270]) p.dot(470, y + bob, 9, "#e8c45a");
      p.stroke([[262, 300 + bob], [470, 300 + bob]], 22, "#7a4a2a");
    }
  });
  p.poly(body, null, 12);
  // head
  const hx = 455, hy = 185 + bob;
  if (clothes) { p.ell(hx - 30, hy + 70, 52, 30, "#f4f0e6", 8); } // collar
  p.ell(hx, hy, 88, 82, PINK, 12);
  p.poly([[hx - 40, hy - 62], [hx - 10, hy - 125], [hx + 22, hy - 58]], PINK_D, 10); // ear
  p.ell(hx + 82, hy + 22, 34, 38, SNOUT, 10);
  p.ell(hx + 74, hy + 12, 6, 10, INK, 0); p.ell(hx + 92, hy + 12, 6, 10, INK, 0);
  // face
  const ex = hx + 28, ey = hy - 20;
  if (blink) p.stroke([[ex - 13, ey], [ex + 13, ey]], 7);
  else if (expr === "shock") { p.ell(ex, ey, 18, 22, "#ffffff", 6); p.dot(ex + 4, ey, 7); }
  else if (expr === "smug") { p.ell(ex, ey + 2, 13, 13, "#ffffff", 5, 0, 180); p.stroke([[ex - 15, ey], [ex + 15, ey - 2]], 7); p.dot(ex + 3, ey + 5, 5); }
  else if (expr === "sad") { p.dot(ex, ey + 2, 9); p.stroke([[ex - 20, ey - 26], [ex + 10, ey - 18]], 7); }
  else { p.dot(ex, ey, 10); p.stroke([[ex - 16, ey - 24], [ex + 14, ey - 26]], 7); }
  const mx = hx + 52, my = hy + 55;
  if (expr === "shock") p.ell(mx, my, 14, 18, "#5a1e28", 6);
  else if (expr === "smile" || expr === "smug") p.arc(mx - 4, my - 16, 28, 18, 30, 150, 7);
  else if (expr === "sad") p.arc(mx - 4, my + 8, 24, 14, 210, 330, 7);
  else p.stroke([[mx - 22, my], [mx + 12, my - 2]], 7);
  if (bandage >= 1) {
    p.band([[hx - 75, hy - 52], [hx - 20, hy - 72], [hx + 50, hy - 64]], "#ffffff", 26, 5, "round");
    p.ell(hx - 62, hy - 44, 14, 10, "#ffffff", 5);
  }
  if (horns) {
    for (const dx of [-38, 10]) p.poly([[hx + dx - 14, hy - 70], [hx + dx + 4, hy - 128], [hx + dx + 18, hy - 72]], "#d4343c", 7);
    p.stroke([[100, 170], [70, 120], [60, 100]], 9, INK);
    p.poly([[48, 90], [80, 96], [60, 122]], "#d4343c", 6);
  }
};

/** a rat, side view facing right, 300 x 200 (feet on y 190); nib = 0..1 nibbling head bob, scared = shock eyes */
export const fxRat = (p: Pen, nib = 0, scared = false) => {
  const GR = "#8a8390", DK = "#6a6470";
  p.stroke([[70, 150], [30, 120], [10, 160]], 9, INK); p.stroke([[70, 150], [30, 120], [10, 160]], 4, "#e2a3a8");
  for (const x of [110, 175]) p.stroke([[x, 160], [x + 4, 186]], 12, INK);
  p.ell(140, 140, 75, 45, GR, 8);
  const hx = 215, hy = 118 + 8 * nib;
  p.poly([[hx - 30, hy - 30], [hx + 62, hy + 10], [hx - 20, hy + 34]], GR, 8);
  p.ell(hx - 12, hy - 34, 20, 22, "#e2a3a8", 7);
  p.dot(hx + 60, hy + 10, 7, "#e2a3a8");
  if (scared) { p.ell(hx + 14, hy - 4, 10, 12, "#ffffff", 4); p.dot(hx + 16, hy - 4, 4); } else p.dot(hx + 14, hy - 4, 6);
  for (const s of [-1, 1]) p.stroke([[hx + 56, hy + 12], [hx + 86, hy + 12 + s * 10]], 2.5);
  void DK;
};

/** a cat sitting, facing the viewer, 300 x 400 (bottom on y 390), smug */
export const fxCat = (p: Pen, col = "#e08a3a", tail = 0) => {
  const DK = mul(col, [0.75, 0.72, 0.75]);
  const tp: P2[] = [[200, 360], [270, 330 + 20 * tail], [265, 250 + 30 * tail]];
  p.stroke(tp, 34, INK); p.stroke(tp, 20, DK);
  p.ell(150, 300, 90, 90, col, 10);
  p.ell(150, 330, 50, 60, "#f4e6d0", 0);
  p.ell(150, 165, 78, 68, col, 10);
  for (const s of [-1, 1]) p.poly([[150 + s * 70, 140], [150 + s * 62, 70], [150 + s * 20, 112]], col, 9);
  for (const s of [-1, 1]) { p.ell(150 + s * 30, 160, 13, 8, "#c8e05a", 4); p.stroke([[150 + s * 30 - 12, 156], [150 + s * 30 + 12, 156]], 5); }
  p.poly([[142, 186], [158, 186], [150, 196]], "#e2738a", 3);
  p.arc(138, 198, 12, 8, 0, 160, 4); p.arc(162, 198, 12, 8, 20, 180, 4);
  for (const s of [-1, 1]) for (const k of [0, 1]) p.stroke([[150 + s * 40, 190 + k * 10], [150 + s * 95, 182 + k * 18]], 3);
};

/** a crow: flap < 0 standing (pecking), else a wing beat phase; 300 x 300 */
export const fxCrow = (p: Pen, flap: number, peck = 0) => {
  const BK = "#2a2a36", BK2 = "#3c3c4c", BEAK = "#e0a020";
  if (flap < 0) {
    for (const x of [140, 165]) p.stroke([[x, 220], [x - 4, 270]], 7, BEAK);
    p.poly([[80, 170], [30, 200], [50, 160]], BK, 7);
    p.ell(150, 190, 75, 45, BK2, 8);
    const hx = 225, hy = 140 + 50 * peck;
    p.ell(hx, hy, 34, 32, BK2, 8);
    p.poly([[hx + 28, hy - 4], [hx + 66, hy + 6], [hx + 28, hy + 14]], BEAK, 6);
    p.ell(hx + 8, hy - 8, 7, 7, "#ffffff", 0); p.dot(hx + 10, hy - 8, 4);
    return;
  }
  const w = Math.cos(flap * Math.PI * 2), tipY = 150 - 110 * w;
  p.poly([[140, 150], [100, 150 - 50 * w], [40, tipY], [130, 170]], BK, 7);
  p.ell(160, 160, 80, 34, BK2, 8);
  p.ell(240, 146, 30, 28, BK2, 8);
  p.poly([[264, 142], [300, 152], [264, 158]], BEAK, 6);
  p.ell(248, 138, 7, 7, "#ffffff", 0); p.dot(250, 138, 4);
  p.poly([[190, 150], [230, 150 - 50 * w], [290, tipY + 10], [205, 172]], BK, 7);
};

/** a scarecrow, 500 x 1000 (pole bottom at y 990): sack head with a stitched grin, straw hat, patched coat */
export const fxScarecrow = (p: Pen, sway = 0) => {
  p.band([[250, 990], [250, 330]], "#8a5a34", 26, 6);
  p.rot = [sway, 250, 600];
  p.band([[40, 420], [460, 420]], "#8a5a34", 22, 6);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) p.stroke([[250 + s * 205, 420], [250 + s * (225 + k * 6), 430 + k * 18]], 6, "#e8c45a");
  p.poly([[140, 380], [360, 380], [380, 640], [120, 640]], "#7a6a3a", 12);
  p.poly([[60, 395], [140, 380], [150, 460], [60, 455]], "#7a6a3a", 10);
  p.poly([[440, 395], [360, 380], [350, 460], [440, 455]], "#7a6a3a", 10);
  p.poly([[200, 470], [260, 465], [262, 530], [205, 535]], "#c0453c", 7);
  p.poly([[290, 560], [345, 555], [348, 610], [292, 615]], "#3f6fb5", 7);
  for (const x of [170, 230, 290, 340]) p.stroke([[x, 640], [x + 8, 690]], 7, "#e8c45a");
  p.ell(250, 290, 100, 105, "#d9c08a", 12);
  p.stroke([[190, 300], [220, 330], [250, 335], [280, 330], [310, 300]], 7);
  for (const x of [210, 235, 260, 285]) p.stroke([[x, 318], [x + 4, 340]], 4);
  for (const s of [-1, 1]) { p.stroke([[250 + s * 40 - 14, 260], [250 + s * 40 + 14, 280]], 7); p.stroke([[250 + s * 40 + 14, 260], [250 + s * 40 - 14, 280]], 7); }
  p.poly([[110, 205], [390, 205], [370, 190], [130, 190]], "#c9a24a", 10);
  p.poly([[175, 192], [195, 110], [305, 110], [325, 192]], "#c9a24a", 10);
  p.rot = null;
};

/** barley stalks, 400 x 600 (base at y 600) */
export const fxBarley = (p: Pen, seed: number, sway = 0) => {
  for (let i = 0; i < 6; i++) {
    const x = 40 + i * 64 + ((seed * 37 + i * 13) % 20), h = 360 + ((seed * 53 + i * 29) % 160), tip: P2 = [x + 30 * Math.sin(sway + i), 600 - h];
    p.stroke([[x, 600], tip], 10, INK); p.stroke([[x, 600], tip], 5, "#b89a3a");
    p.ell(tip[0], tip[1] - 30, 16, 44, "#e8c45a", 6);
    for (let k = 0; k < 4; k++) p.stroke([[tip[0], tip[1] - 60 - k * 10], [tip[0] + (k % 2 ? 22 : -22), tip[1] - 100 - k * 12]], 3, "#c9a24a");
  }
};

/** a coin purse with sous spilling, 400 x 400 */
export const fxPurse = (p: Pen) => {
  p.poly([[90, 180], [310, 180], [350, 330], [200, 380], [50, 330]], "#8a5a34", 12);
  p.stroke([[110, 180], [200, 140], [290, 180]], 12);
  p.poly([[150, 150], [250, 150], [230, 185], [170, 185]], "#6e4528", 10);
  for (const [x, y] of [[170, 120], [230, 100], [205, 70]] as const) { p.ell(x, y, 34, 34, "#e8c45a", 8); p.ell(x, y, 18, 18, null, 4); }
};

/** a pair of new white gloves, 400 x 300 */
export const fxGloves = (p: Pen) => {
  for (const [x, r] of [[140, -0.25], [260, 0.25]] as const) {
    p.rot = [r, x, 160];
    p.poly([[x - 45, 260], [x + 45, 260], [x + 50, 130], [x - 50, 130]], "#f4f0e6", 10);
    for (let k = 0; k < 4; k++) p.ell(x - 36 + k * 24, 100, 13, 40, "#f4f0e6", 8);
    p.ell(x + 58, 170, 14, 34, "#f4f0e6", 8, 0, 360, -30);
    p.stroke([[x - 40, 235], [x + 40, 235]], 6, "#c9a24a");
    p.rot = null;
  }
};

/** a question mark / exclamation mark, 200 x 300 */
export const fxQuestion = (p: Pen) => text(p, "?", 100, 150, 280, "#ffffff", 1e9, 16);
export const fxBang = (p: Pen) => text(p, "!", 100, 150, 280, "#ffd23e", 1e9, 16);
/** a teardrop, 100 x 150 */
export const fxTear = (p: Pen) => p.poly([[50, 10], [85, 90], [50, 140], [15, 90]], "#8fc8f0", 7);

/** a cradle on rockers seen from the side, 600 x 400 (rockers on y 390), blanket colour */
export const fxCradle = (p: Pen, blanket = "#e8c0d8") => {
  p.arc(300, 230, 260, 160, 20, 160, 22, "#6e4528");
  p.poly([[90, 140], [510, 140], [470, 330], [130, 330]], "#a86e3a", 12);
  p.poly([[100, 150], [500, 150], [495, 175], [105, 175]], blanket, 8);
  for (const x of [170, 240, 310, 380, 450]) p.stroke([[x, 190], [x - 4, 310]], 8, "#6e4528");
};

/** the church fresco of the hanging, 1200 x 800: ochre plaster, red-earth border, gallows, the sow in her jacket,
 *  a row of townsfolk heads, then a pale lime wash so it reads as an old wall painting */
export const fxMural = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#e8d2a4"; g.fillRect(0, 0, 1200, 800);
  g.fillStyle = "#9a3a2a"; g.fillRect(0, 0, 1200, 46); g.fillRect(0, 754, 1200, 46); g.fillRect(0, 0, 46, 800); g.fillRect(1154, 0, 46, 800);
  g.fillStyle = "#c9a24a"; g.fillRect(46, 46, 1108, 14); g.fillRect(46, 740, 1108, 14);
  g.fillStyle = "#8ab0c8"; g.fillRect(60, 60, 1080, 380);
  g.fillStyle = "#9ab06a"; g.fillRect(60, 440, 1080, 300);
  // gallows
  p.band([[520, 560], [520, 150]], "#6e4528", 34, 7); p.band([[860, 560], [860, 150]], "#6e4528", 34, 7);
  p.band([[490, 150], [890, 150]], "#6e4528", 34, 7);
  p.poly([[470, 520], [910, 520], [910, 560], [470, 560]], "#8a5a34", 7);
  p.stroke([[690, 167], [690, 250]], 8, "#4a3020");
  // the sow on the platform, in her jacket
  g.save(); g.translate(560, 310); g.scale(0.5, 0.5); fxPig(p, { clothes: true, expr: "neutral" }); g.restore();
  // crowd: heads and shoulders
  const cols = ["#7a3b5a", "#3f6fb5", "#5d7a3a", "#b5653f", "#26242c", "#c25a7a", "#d9a441"];
  for (let i = 0; i < 14; i++) {
    const x = 110 + i * 78 + (i % 2) * 20, y = 680 - (i % 3) * 18;
    p.ell(x, y + 60, 40, 50, cols[i % 7], 6);
    p.ell(x, y, 28, 30, "#f0c9a0", 6);
    p.dot(x - 8, y - 4, 4); p.dot(x + 8, y - 4, 4);
  }
  // hangman beside the beam
  p.ell(940, 470, 34, 60, "#26242c", 6); p.ell(940, 395, 26, 28, "#26242c", 6);
  text(p, "FALAISE MCCCLXXXVI", 600, 100, 52, "#9a3a2a", 700, 0);
  // lime wash + flaking
  g.fillStyle = "rgba(242,228,196,0.28)"; g.fillRect(0, 0, 1200, 800);
  let s = 7;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = "rgba(240,226,196,0.85)";
  for (let i = 0; i < 70; i++) { const x = r() * 1200, y = r() * 800, w = 6 + r() * 26; g.beginPath(); g.ellipse(x, y, w, w * (0.4 + r() * 0.5), r() * 3, 0, Math.PI * 2); g.fill(); }
};
