// Our own flat 2D cartoon cast (riflemen, officer, townsfolk, kid, parent) + 2D effects, drawn on a canvas.
// Construction v2 (characters.md, our own cast): superellipse heads (pointed crown 1.75 / full jaw 2.3, chin taper,
// seeded side bulge + tilt), bean torsos, single-stroke limbs with ink-dot hands, a thick-thin plum outline weighted
// away from the light, soft painted crescents, deadpan lidded eyes, no blush, no catchlights.
// Design space 600 x 1000 units (soles at y = 975); the canvas transform scales it.
export const INK = "#241726";
export const SKIN = "#ffe2c2";
const WHITE = "#ffffff";
const MOUTH = "#5a1e28";
const TONGUE = "#e86e78";
type C3 = [number, number, number];
const SH_SKIN: C3 = [0.96, 0.86, 0.84]; // measured shadow/lit ratio on skin heads
const SH_CLOTH: C3 = [0.64, 0.66, 0.74]; // torsos: lit side -> far side ~0.65
const SH_FELT: C3 = [0.62, 0.62, 0.7];

export type Build = "adult" | "stout" | "kid";
export type Outfit = {
  jacket: string; pants: string; boots: string; hat?: string | null; belt?: string | null; buttons?: string; rifle?: boolean;
  sash?: string; sword?: boolean; moustache?: string; skin?: string; head?: number; cap?: string; hair?: string; dress?: string;
  build?: Build;
  /** Phantom Barber extras: burglar mask colour, round glasses, long hair colour (lobes beside the head; snipped = one
   *  side cut short), head bandage */
  mask?: string; glasses?: boolean; long?: string; snipped?: boolean; bandage?: boolean;
  /** pirate extras: eye patch over the screen-left (-1) / right (+1) eye, lifted onto the forehead; beard colour */
  patch?: number; patchUp?: boolean; beard?: string;
  /** astronaut: glass bubble helmet (rim colour), suit badge colour */
  helmet?: string; badge?: string;
  /** everyday-things narrator: dark sunglasses */
  shades?: boolean;
  /** headphones (band colour) over the head */
  phones?: string;
  /** money-words narrator: no shirt, a plain stick-man body (ink spine, ink limbs) */
  stick?: boolean;
};
type P2 = [number, number];

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const mul = (c: string, m: C3) => {
  const n = parseInt(c.slice(1), 16);
  const ch = (v: number, k: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255, m[0])}${ch((n >> 8) & 255, m[1])}${ch(n & 255, m[2])}`;
};
export const shade = (c: string, k: number) => mul(c, [k, k, k]);
export const mix = (a: string, b: string, t: number) => {
  const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t).toString(16).padStart(2, "0");
  return `#${ch(16)}${ch(8)}${ch(0)}`;
};
/** deterministic per-character random in [0, 1) */
const rnd = (seed: number, k: number) => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const rotPts = (pts: P2[], a: number, cx: number, cy: number): P2[] =>
  pts.map(([x, y]) => [cx + (x - cx) * Math.cos(a) - (y - cy) * Math.sin(a), cy + (x - cx) * Math.sin(a) + (y - cy) * Math.cos(a)]);
const rotAbout = (q: P2, a: number, c: P2): P2 => rotPts([q], a, c[0], c[1])[0];
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** smooth curve from a through (near) k to b, as a polyline */
const curve = (a: P2, k: P2, b: P2, n = 10): P2[] => {
  const c: P2 = [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], out: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = 1 - t;
    out.push([s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]]);
  }
  return out;
};

export const RIFLEMAN: Outfit = { jacket: "#357650", pants: "#3d4440", boots: INK, hat: "shako", belt: "#f1efe6", buttons: "#d9dde0", rifle: true };
export const OFFICER: Outfit = { ...RIFLEMAN, hat: "shako_tall", buttons: "#e8c45a", sash: "#c0353a", sword: true, moustache: "#4a3020", rifle: false, belt: null, build: "stout" };
export const KID: Outfit = { jacket: "#f08a2c", pants: "#3b5b9a", boots: "#f4f1ea", hat: "cap", cap: "#e2453c", build: "kid" };
export const PARENT: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#5a3b2a" };
export const SKINS = [SKIN, "#f5c9a0", "#ecd0b6", "#c99067"];

export const soldier = (v = 0, extra: Partial<Outfit> = {}): Outfit => {
  const o: Outfit = { ...RIFLEMAN, skin: SKINS[v % 4] };
  if (v % 4 === 1) o.moustache = "#4a3426";
  if (v % 4 === 3) o.moustache = "#2a201a";
  return { ...o, ...extra };
};

export const townsfolk = (v = 0): Outfit => {
  const coats = ["#3f6fb5", "#8c3b4a", "#5d7a3a", "#b5653f", "#2f5f6a", "#7b5ac9"];
  const o: Outfit = { jacket: coats[v % 6], pants: "#3b3f52", boots: "#4a3426", skin: SKINS[v % 4] };
  return v % 2 ? { ...o, hat: "bonnet", dress: ["#d9a441", "#c25a7a", "#5a8fc2"][v % 3] } : { ...o, hat: "tophat" };
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  /** [angle, cx, cy] rotation about (cx, cy), optional post-translation [.., dx, dy] */
  rot: number[] | null = null;
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const r = this.rot, a = r[0], cx = r[1], cy = r[2], dx = r.length > 3 ? r[3] : 0, dy = r.length > 4 ? r[4] : 0, c = Math.cos(a), s = Math.sin(a);
    return [cx + (x - cx) * c - (y - cy) * s + dx, cy + (x - cx) * s + (y - cy) * c + dy];
  }
  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => { const [x, y] = this.P(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    if (close) g.closePath();
  }
  /** filled shape with an ink outline; fill=null draws the outline only */
  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g, w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (w) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(); }
  }
  ell(cx: number, cy: number, rx: number, ry: number, fill: string | null, ol?: number, a0 = 0, a1 = 360, rot = 0) {
    this.poly(ellPts(cx, cy, rx, ry, a0, a1, rot), fill, ol);
  }
  /** thick round-capped limb with an ink rim (effects, rope) */
  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    if (ink) { this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * this.ol * 0.9; g.stroke(); }
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = "round"; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
  }
  arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, fill = INK) {
    const pts: P2[] = [];
    for (let i = 0; i <= 24; i++) pts.push([cx + rx * Math.cos(rad(a0 + ((a1 - a0) * i) / 24)), cy + ry * Math.sin(rad(a0 + ((a1 - a0) * i) / 24))]);
    this.stroke(pts, w, fill);
  }
  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath(); this.g.arc(x, y, r, 0, Math.PI * 2); this.g.fillStyle = fill; this.g.fill();
  }
  /** draw with a closed shape as clip */
  clip(pts: P2[], fn: () => void) { const g = this.g; g.save(); this.path(pts, true); g.clip(); fn(); g.restore(); }
  /** flat fill + soft crescent on the side away from the light (light = canvas angle the light comes FROM).
   *  Radial ramp centred `shift` R toward the light: flat out to ~0.6 R on the far side, full shadow by ~0.8 R. */
  shadedFill(pts: P2[], base: string, shadow: string, light: number, R: number, shift = 0.45, r0 = 1.05, r1 = 1.25) {
    const g = this.g, n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const [gx, gy] = this.P(cx + Math.cos(light) * shift * R, cy + Math.sin(light) * shift * R);
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, r1 * R);
    gr.addColorStop(0, base); gr.addColorStop(r0 / r1, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** broad gradient across a shape along the light: lit edge = base, far edge = shadow (torsos, coats) */
  gradFill(pts: P2[], base: string, shadow: string, light: number, flat = 0.22) {
    const g = this.g, dx = Math.cos(light), dy = Math.sin(light), n = pts.length;
    let cx = 0, cy = 0, lo = Infinity, hi = -Infinity;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; const d = x * dx + y * dy; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc)), [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base); gr.addColorStop(flat, base); gr.addColorStop(1, shadow);
    this.path(pts, true); g.fillStyle = gr; g.fill();
  }
  /** thick-thin ink ring: w(θ) = w0 (1 + k cos(θ − thick)), θ from the contour centroid (canvas angles) */
  inkRing(pts: P2[], w0: number, thick: number, k = 0.45, col = INK) {
    const n = pts.length;
    let cx = 0, cy = 0;
    for (const [x, y] of pts) { cx += x / n; cy += y / n; }
    const out: P2[] = [], inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
      let nx = b[1] - a[1], ny = a[0] - b[0]; // outward normal for clockwise-on-screen contours
      const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      const h = 0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]); inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => { r.forEach(([x0, y0], i) => { const [x, y] = this.P(x0, y0); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
    g.beginPath(); trace(out); trace(inn.reverse());
    g.fillStyle = col; g.fill("evenodd");
  }
  /** flat strap with a thin ink rim (cross belts, sash, rifle, handles) */
  band(pts: P2[], fill: string, w: number, rim: number, cap: CanvasLineCap = "butt") {
    const g = this.g; g.lineCap = cap; g.lineJoin = "round";
    this.path(pts, false); g.strokeStyle = INK; g.lineWidth = w + 2 * rim; g.stroke();
    this.path(pts, false); g.strokeStyle = fill; g.lineWidth = w; g.stroke();
    g.lineCap = "round";
  }
}

const ellPts = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, rot = 0, n = 48): P2[] => {
  const r = rad(rot), pts: P2[] = [];
  for (let i = 0; i <= n; i++) {
    const a = rad(a0 + ((a1 - a0) * i) / n), x = rx * Math.cos(a), y = ry * Math.sin(a);
    pts.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]);
  }
  return pts;
};

const rrect = (x0: number, y0: number, x1: number, y1: number, r: number, n = 8): P2[] => {
  const pts: P2[] = [];
  for (const [cx, cy, a] of [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]])
    for (let i = 0; i <= n; i++) pts.push([cx + r * Math.cos(rad(a + (90 * i) / n)), cy + r * Math.sin(rad(a + (90 * i) / n))]);
  return pts;
};

/** tapered stroke, thick end at a: brows, moustache halves */
const taper = (p: Pen, a: P2, b: P2, wa: number, wb: number, col = INK) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  p.poly([[a[0] + nx * wa / 2, a[1] + ny * wa / 2], [b[0] + nx * wb / 2, b[1] + ny * wb / 2],
    [b[0] - nx * wb / 2, b[1] - ny * wb / 2], [a[0] - nx * wa / 2, a[1] - ny * wa / 2]], col, 0);
  p.dot(a[0], a[1], wa / 2, col); p.dot(b[0], b[1], wb / 2, col);
};

// ---------------- contours ----------------
export type Blob = { a: number; b: number; nTop: number; nBot: number; egg: number; asym: number; rot: number; noise: number; seed: number };

/** superellipse "bean": separate crown / jaw exponents, egg taper (neg = narrower chin), one-side bulge, soft noise.
 *  Points run right -> down -> left -> up (clockwise on screen). */
export const blobPts = (cx: number, cy: number, B: Blob, n = 72): P2[] => {
  const ph = [rnd(B.seed, 11), rnd(B.seed, 12), rnd(B.seed, 13)].map((v) => v * Math.PI * 2);
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), e = 2 / (s < 0 ? B.nTop : B.nBot);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 + B.egg * Y) * (1 + B.asym * Math.sign(X));
    const r = 1 + B.noise * (Math.cos(2 * t + ph[0]) + 0.7 * Math.cos(3 * t + ph[1]) + 0.5 * Math.cos(4 * t + ph[2]));
    const x = B.a * X * r, y = B.b * Y * r;
    pts.push([cx + x * Math.cos(B.rot) - y * Math.sin(B.rot), cy + x * Math.sin(B.rot) + y * Math.cos(B.rot)]);
  }
  return pts;
};

/** measured head: H/W 0.94, slightly pointed crown (1.75), fuller jaw (2.3), chin taper -0.12, 8 % bulge to the facing side */
export const headBlob = (seed: number, a = 118, facing = 0): Blob => ({
  a, b: a * (0.94 + 0.08 * (rnd(seed, 1) - 0.5)),
  nTop: 1.75 + 0.3 * (rnd(seed, 2) - 0.5), nBot: 2.3 + 0.3 * (rnd(seed, 3) - 0.5),
  egg: -0.12 + 0.06 * (rnd(seed, 4) - 0.5),
  asym: (0.06 + 0.04 * rnd(seed, 5)) * (facing || (rnd(seed, 6) < 0.5 ? -1 : 1)),
  rot: rad(8 * (rnd(seed, 7) - 0.5)), noise: 0.008, seed,
});

/** thickest outline direction: away from the light, pulled toward the ground (64 deg measured for upper-left light) */
export const thickAngle = (light: number) => Math.atan2(-Math.sin(light) + 0.8, -Math.cos(light));
const DEF_LIGHT = rad(-120);

// ---------------- faces ----------------
export type Expr = "neutral" | "stern" | "grin" | "laugh" | "whistle" | "nervous" | "shock" | "relief" | "relief_open" | "dazed"
  | "pained" | "smile" | "smile_closed" | "lick" | "sleep" | "stare" | "yawn" | "cry";
type EyeK = "dot" | "small" | "lid" | "slit" | "happy" | "dash" | "squeeze" | "shock" | "shockHalf" | "spiral";
type MouthK = "dash" | "frown" | "smirk" | "smile" | "smileWide" | "grin" | "laugh" | "o" | "O" | "wave" | "teeth" | "lick";
/** eyes [back, front], brows [inner, outer] offsets in u (+ = down), mouth kind */
const FACE: Record<Expr, { eye: [EyeK, EyeK]; brow: [number, number]; mouth: MouthK }> = {
  neutral: { eye: ["lid", "lid"], brow: [0, -1], mouth: "dash" },
  stern: { eye: ["lid", "lid"], brow: [3, -2], mouth: "frown" },
  grin: { eye: ["happy", "happy"], brow: [-3, -3], mouth: "grin" },
  laugh: { eye: ["squeeze", "squeeze"], brow: [-4, -4], mouth: "laugh" },
  whistle: { eye: ["dash", "dash"], brow: [-2, -4], mouth: "o" },
  nervous: { eye: ["small", "small"], brow: [-3, 2], mouth: "wave" },
  shock: { eye: ["shock", "shock"], brow: [-7, -6], mouth: "O" },
  relief: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "smileWide" },
  relief_open: { eye: ["happy", "happy"], brow: [-2, 1], mouth: "grin" },
  dazed: { eye: ["spiral", "spiral"], brow: [-3, 2], mouth: "wave" },
  pained: { eye: ["squeeze", "lid"], brow: [-3, 2], mouth: "teeth" },
  smile: { eye: ["dot", "dot"], brow: [0, -1], mouth: "smirk" },
  smile_closed: { eye: ["happy", "happy"], brow: [0, -1], mouth: "smile" },
  lick: { eye: ["dot", "dot"], brow: [0, -1], mouth: "lick" },
  sleep: { eye: ["dash", "dash"], brow: [1, 1], mouth: "o" },
  stare: { eye: ["shock", "shock"], brow: [-2, 3], mouth: "dash" },
  yawn: { eye: ["dash", "dash"], brow: [-4, -5], mouth: "O" },
  cry: { eye: ["squeeze", "squeeze"], brow: [-4, 3], mouth: "O" },
};
const halfLid = (k: EyeK): EyeK => (k === "dot" || k === "small" ? "lid" : k === "lid" ? "slit" : k === "shock" ? "shockHalf" : k);
const eyeKind = (k: EyeK, lid: number): EyeK =>
  lid >= 1 && k !== "happy" && k !== "squeeze" && k !== "spiral" ? "dash" : lid > 0 ? halfLid(k) : k;
const lidOf = (b: boolean | number | undefined) => (b === true ? 1 : Number(b) || 0);

const eye = (p: Pen, kind: EyeK, x: number, ey: number, u: number, side: number, look: number, skin: string) => {
  const lx = x + look * 3 * u, lw = 3.8 * u;
  switch (kind) {
    case "dot": p.ell(lx, ey, 3.8 * u, 5.5 * u, INK, 0); break;
    case "small": p.ell(lx, ey, 3 * u, 4.4 * u, INK, 0); break;
    case "lid": p.ell(lx, ey - u, 7 * u, 6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey - u], [x + 9 * u, ey - u]], lw); break;
    case "slit": p.ell(lx, ey, 7 * u, 2.6 * u, INK, 0, 0, 180); p.stroke([[x - 9 * u, ey], [x + 9 * u, ey]], lw); break;
    case "happy": p.arc(x, ey + 3 * u, 8 * u, 6 * u, 200, 340, lw); break;
    case "dash": p.stroke([[x - 8.5 * u, ey], [x + 8.5 * u, ey]], lw); break;
    case "squeeze": p.stroke([[x + 6 * u * side, ey - 5 * u], [x - 6 * u * side, ey], [x + 6 * u * side, ey + 5 * u]], lw); break;
    case "shock": case "shockHalf":
      p.ell(x, ey, 11 * u, 11 * u, WHITE, 2.6 * u); p.dot(lx - side * 1.5 * u, ey + 1.5 * u, 3 * u);
      if (kind === "shockHalf") { p.ell(x, ey, 11 * u, 11 * u, skin, 0, 180, 360); p.stroke([[x - 11 * u, ey], [x + 11 * u, ey]], 2.6 * u); }
      break;
    default: {
      const s: P2[] = [];
      for (let t = 1; t < 15; t++) s.push([x + Math.cos(t * 0.9) * t * 0.55 * u, ey + Math.sin(t * 0.9) * t * 0.55 * u]);
      p.stroke(s, 2.4 * u);
    }
  }
};

/** open "D" mouth with a white teeth band (+ tongue) */
const dmouth = (p: Pen, mx: number, y: number, rx: number, ry: number, u: number, tongue = false) => {
  p.ell(mx, y, rx, ry, MOUTH, 0, 0, 180);
  p.clip([[mx - rx, y], [mx + rx, y], [mx + rx, y + 3 * u], [mx - rx, y + 3 * u]], () => p.ell(mx, y, rx, ry, WHITE, 0, 0, 180));
  if (tongue) p.ell(mx + 2 * u, y + 0.62 * ry, 0.4 * rx, 0.28 * ry, TONGUE, 0);
  p.ell(mx, y, rx, ry, null, 3 * u, 0, 180);
};

const mouth = (p: Pen, kind: MouthK, mx: number, my: number, u: number, k = 1) => {
  const mw = 4 * u;
  switch (kind) {
    case "dash": p.stroke([[mx - 5.5 * u * k, my], [mx + 5.5 * u * k, my - 0.8 * u]], mw); break;
    case "frown": p.arc(mx, my + 3 * u, 6.5 * u * k, 3.5 * u, 200, 340, mw); break;
    case "smirk": p.arc(mx + u, my - 3 * u, 7 * u * k, 4 * u, 10, 150, mw); break;
    case "smile": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); break;
    case "smileWide": p.arc(mx, my - 4 * u, 11 * u * k, 6 * u, 15, 165, mw); break;
    case "grin": dmouth(p, mx, my - u, 12 * u * k, 8 * u, u); break;
    case "laugh": dmouth(p, mx, my, 16 * u * k, 11 * u, u, true); break;
    case "o": p.ell(mx + 4 * u, my, 3.5 * u, 4 * u, MOUTH, 2.8 * u); break;
    case "O": p.ell(mx, my + 2 * u, 9 * u * k, 11 * u, MOUTH, 3.2 * u); break;
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 9 * u * k + i * 1.5 * u * k, my + 1.5 * u * Math.sin(i * 1.3)]); p.stroke(s, 3 * u); break; }
    case "teeth":
      p.poly([[mx - 12 * u * k, my - 4 * u], [mx + 12 * u * k, my - 4 * u], [mx + 11 * u * k, my + 4 * u], [mx - 11 * u * k, my + 4 * u]], WHITE, 3 * u);
      for (const j of [-1, 0, 1]) p.stroke([[mx + j * 6 * u * k, my - 4 * u], [mx + j * 6 * u * k, my + 4 * u]], 1.5 * u);
      break;
    case "lick": p.arc(mx, my - 3 * u, 8 * u * k, 4.5 * u, 20, 160, mw); p.ell(mx + 6 * u * k, my + 3 * u, 3.6 * u, 4.6 * u, TONGUE, 2.4 * u); break;
  }
};

/** face v2 (front / 3-4). u = 1 % of the head path width W. Eyes 26u apart on the centre line, brows 20u up, mouth 20u
 *  down, everything slid toward the facing side. No blush, no catchlights. */
const faceFront = (p: Pen, cx: number, cy: number, W: number, expr: Expr, facing: number, look: number, lid: number, brim: boolean,
  skin: string, moustache?: string, stout = false, extra: { mask?: string; glasses?: boolean; patch?: number; patchUp?: boolean; beard?: string; shades?: boolean } = {}) => {
  const u = W / 100, F = FACE[expr], fx = cx + 7 * u * facing;
  const ex = (F.eye[0] === "shock" ? 12 : 13) * u, ey = cy;
  if (extra.mask) { // burglar mask with eye holes
    p.poly([[fx - 47 * u, ey - 11 * u], [fx + 47 * u, ey - 13 * u], [fx + 45 * u, ey + 10 * u], [fx - 45 * u, ey + 11 * u]], extra.mask, 3 * u);
    for (const side of [-1, 1]) p.ell(fx + side * ex, ey, 9 * u, 7.5 * u, "#f4f1ea", 2 * u);
  }
  if (extra.beard) { // a big bushy beard hanging below the mouth
    const bd: P2[] = [[cx - 40 * u, cy + 6 * u], [cx - 42 * u, cy + 36 * u], [cx - 26 * u, cy + 62 * u], [cx - 8 * u, cy + 74 * u], [cx + 2 * u, cy + 70 * u],
      [cx + 12 * u, cy + 76 * u], [cx + 28 * u, cy + 62 * u], [cx + 42 * u, cy + 36 * u], [cx + 40 * u, cy + 6 * u], [cx + 22 * u, cy + 14 * u], [cx + 8 * u, cy + 30 * u], [cx - 8 * u, cy + 30 * u], [cx - 22 * u, cy + 14 * u]];
    p.poly(bd, extra.beard, 3.5 * u);
    p.stroke([[cx - 20 * u, cy + 44 * u], [cx - 14 * u, cy + 56 * u]], 1.6 * u); p.stroke([[cx + 18 * u, cy + 44 * u], [cx + 12 * u, cy + 58 * u]], 1.6 * u);
  }
  for (const side of [-1, 1]) {
    const x = fx + side * ex;
    const kind = eyeKind(F.eye[(facing ? side === facing : side > 0) ? 1 : 0], lid);
    const pat = extra.patch === side;
    if (pat && !extra.patchUp) { // black patch over this eye, strap round the head
      p.stroke([[x + side * 8 * u, ey - 5 * u], [fx + side * 50 * u, ey - 9 * u]], 3.2 * u);
      p.stroke([[x - side * 7 * u, ey - 7 * u], [fx - side * 46 * u, ey - 36 * u]], 3.2 * u);
      p.ell(x, ey + 1 * u, 12.5 * u, 11 * u, "#16121a", 2.4 * u);
      p.arc(x - side * 3 * u, ey - 3 * u, 6 * u, 4 * u, 200, 300, 1.6 * u, "#4a4452");
      const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u - 4 * u;
      taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
      continue;
    }
    eye(p, kind, x, ey, u, side, look, skin);
    if (pat) { // lifted onto the forehead: the eye under it is perfectly fine
      p.stroke([[fx - 50 * u, ey - 19 * u], [fx + 50 * u, ey - 22 * u]], 3.2 * u);
      p.ell(x + side * 5 * u, ey - 22 * u, 11 * u, 8 * u, "#16121a", 2.4 * u, 0, 360, side * 15);
      continue;
    }
    const [dI, dO] = F.brow, by = ey - (brim ? 17 : 20) * u;
    if (kind === "shock" || kind === "shockHalf") p.arc(x, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
    else taper(p, [x - side * 8.5 * u, by + dI * u], [x + side * 8.5 * u, by + dO * u], 5 * u, 2.5 * u);
  }
  if (extra.glasses) {
    for (const side of [-1, 1]) p.ell(fx + side * ex, ey, 11 * u, 10 * u, null, 2.6 * u);
    p.stroke([[fx - ex + 11 * u, ey], [fx + ex - 11 * u, ey]], 2.2 * u);
  }
  if (extra.shades) { // dark sunglasses: two rounded lenses, a bridge, a white glint on each lens
    for (const side of [-1, 1]) {
      const x = fx + side * ex;
      p.poly([[x - 12.5 * u, ey - 8 * u], [x + 12.5 * u, ey - 8 * u], [x + 11 * u, ey + 6 * u], [x + 5 * u, ey + 10 * u], [x - 5 * u, ey + 10 * u], [x - 11 * u, ey + 6 * u]], "#1b1824", 2.6 * u);
      p.stroke([[x - 7 * u, ey - 4 * u], [x - 3 * u, ey - 4.5 * u]], 2.4 * u, "#e8f0ff");
    }
    p.stroke([[fx - ex + 12 * u, ey - 5 * u], [fx + ex - 12 * u, ey - 5 * u]], 2.6 * u);
    for (const side of [-1, 1]) p.stroke([[fx + side * (ex + 12.5 * u), ey - 7 * u], [fx + side * 46 * u, ey - 9 * u]], 2.4 * u);
  }
  const mx = cx + 8 * u * facing, my = cy + 20 * u;
  mouth(p, F.mouth, mx, my, u);
  if (moustache) for (const s of [-1, 1])
    taper(p, [mx + s * 1.5 * u, cy + 12.5 * u], [mx + s * (stout ? 19 : 15) * u, cy + (stout ? 10.5 : 15) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(cx + 40 * u * (facing || 1), cy - 22 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

/** profile face (facing screen-right): one eye, brow, nose tick, mouth near the front edge; no skin bump nose, no ear */
const faceSide = (p: Pen, hx: number, hy: number, W: number, expr: Expr, lid: number, brim: boolean, skin: string, moustache?: string, stout = false, shades = false) => {
  const u = W / 100, F = FACE[expr], ex = hx + 27 * u, ey = hy;
  const kind = eyeKind(F.eye[1], lid);
  eye(p, kind, ex, ey, u, 1, 0.6, skin);
  if (shades) {
    p.poly([[ex - 9 * u, ey - 8 * u], [ex + 9 * u, ey - 8 * u], [ex + 8 * u, ey + 6 * u], [ex - 6 * u, ey + 9 * u]], "#1b1824", 2.6 * u);
    p.stroke([[ex - 9 * u, ey - 6 * u], [ex - 40 * u, ey - 9 * u]], 2.4 * u);
  }
  const by = ey - (brim ? 17 : 20) * u, [dI, dO] = F.brow;
  if (kind === "shock" || kind === "shockHalf") p.arc(ex, by - 6 * u, 9 * u, 3 * u, 200, 340, 4 * u);
  else taper(p, [ex + 8 * u, by + dI * u], [ex - 7 * u, by - u + dO * u], 5 * u, 2.5 * u);
  p.stroke([[hx + 44 * u, hy + 4 * u], [hx + 47.5 * u, hy + 9 * u], [hx + 43 * u, hy + 10 * u]], 3 * u);
  mouth(p, F.mouth, hx + 33 * u, hy + 21 * u, u, 0.62);
  if (moustache) taper(p, [hx + 41 * u, hy + 13.5 * u], [hx + 25 * u, hy + (stout ? 11.5 : 16) * u], stout ? 5.5 * u : 4.5 * u, 1.6 * u, moustache);
  if (expr === "nervous") p.ell(hx - 30 * u, hy - 24 * u, 3 * u, 5 * u, "#9fd4ff", 2 * u);
};

// ---------------- hats ----------------
const BONNET = "#e9cf8f", BONNET_BRIM = "#d6b46a";
/** parts of a hat that sit behind the head (bonnet) */
const hatBehind = (p: Pen, o: Outfit, H: Blob, cx: number, hc: number, light: number, thick: number, ow: number, side: boolean) => {
  if (o.long) for (const s of [-1, 1]) { // long hair hanging beside the head (the right one cut short when snipped)
    const short = o.snipped && s > 0, ry = (short ? 0.42 : 0.85) * H.b, lp = ellPts(cx + s * 0.86 * H.a, hc + (short ? 0.05 : 0.42) * H.b, 0.34 * H.a, ry);
    p.shadedFill(lp, o.long, mul(o.long, SH_FELT), light, 0.34 * H.a);
    p.inkRing(lp, ow * 0.85, thick);
    if (short) { // chopped ends: a zigzag ink cut across the bottom of the stub
      const bx = cx + s * 0.86 * H.a, by = hc + 0.05 * H.b + ry;
      p.stroke([[bx - 0.34 * H.a, by - 0.15 * ry], [bx - 0.17 * H.a, by - 0.45 * ry], [bx, by - 0.12 * ry], [bx + 0.17 * H.a, by - 0.45 * ry], [bx + 0.34 * H.a, by - 0.15 * ry]], ow * 0.7);
    }
  }
  if (o.hat !== "bonnet") return;
  const bb = blobPts(cx - (side ? 12 : 0) * (H.a / 50), hc - 0.07 * 2 * H.b, { ...H, a: H.a * 1.17, b: H.b * 1.13, asym: 0, egg: 0.04, seed: H.seed + 3 });
  p.shadedFill(bb, BONNET, mul(BONNET, SH_CLOTH), light, H.a * 1.17);
  p.inkRing(bb, ow * 0.85, thick);
};

const hatOn = (p: Pen, o: Outfit, hp: P2[], H: Blob, cx: number, hc: number, light: number, seed: number, facing: number, side: boolean) => {
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, crown = hc - H.b, ow = 0.85 * 5 * u;
  const a = H.rot + rad(4 * (rnd(seed, 20) - 0.5)); // tilt with the head, +-2 deg extra
  const R = (pts: P2[]) => rotPts(pts, a, cx, hc);
  const sag = (yb: number, wb: number): P2[] => {
    const base: P2[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; base.push([cx + wb * (2 * t - 1), yb + 3 * u * (1 - (2 * t - 1) ** 2)]); }
    return base;
  };
  if (o.hat === "shako" || o.hat === "shako_tall") {
    const tall = o.hat === "shako_tall", yb = crown + 0.25 * HH, ht = (tall ? 0.66 : 0.56) * HH, wb = 46 * u, wt = 52 * u;
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, "#3a3d47", "#24262d", light, wt, 0.4);
    if (tall) p.clip(body, () => p.band(R([[cx - wt - 5 * u, yb - ht + 0.07 * HH], [cx + wt + 5 * u, yb - ht + 0.07 * HH]]), "#e8c45a", 0.06 * HH, 1.5 * u));
    p.poly(body, null, ow);
    const deg = (a * 180) / Math.PI;
    if (side) {
      p.poly(R([[cx + 36 * u, yb - 1 * u], [cx + 60 * u, yb + 8 * u], [cx + 34 * u, yb + 6 * u]]), "#16171b", 2.5 * u);
      const [tx, ty] = R([[cx + 24 * u, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u);
    } else {
      const [px, py] = R([[cx + 3 * u * facing, yb + 3 * u]])[0];
      p.ell(px, py, 34 * u, 0.045 * HH, "#16171b", 2.5 * u, 0, 180, deg); // peak
      const [bx, by] = R([[cx, yb - 0.45 * ht]])[0];
      p.ell(bx, by, 7 * u, 6 * u, tall ? "#e8c45a" : "#c9ccd2", 2 * u, 0, 360, deg); // badge plate
      p.arc(bx, by, 3.5 * u, 2.8 * u, 200, 500, 1.6 * u);
      const [tx, ty] = R([[cx, yb - ht - 6 * u]])[0];
      p.ell(tx, ty, 7 * u, 7 * u, "#2b7a4b", 2.5 * u); // green tuft
    }
  } else if (o.hat === "cap" || o.hat === "hair") {
    const cut = crown + (o.hat === "cap" ? 0.3 : 0.42) * HH;
    const keep = (x: number, y: number) => y < cut || (side && o.hat === "hair" && x < cx - 6 * u && y < hc + 0.42 * H.b);
    // start the arc at the first kept point after a dropped one, so the kept run is contiguous and the cut closes it
    const n = hp.length, startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y))
      .map(([x, y]) => [cx + (x - cx) * 1.03, hc + (y - hc) * 1.03] as P2);
    if (arc.length < 3) return;
    if (o.hat === "hair") { // scalloped lower edge
      const [x0, y0] = arc[arc.length - 1], [x1, y1] = arc[0];
      for (let i = 1; i < 6; i++) arc.push([x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6 + (i % 2 ? 4 * u : 0)]);
    }
    const col = o.hat === "cap" ? o.cap! : o.hair!;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.poly(arc, null, ow);
    if (o.hat === "hair") {
      const s = side ? -1 : facing || 1;
      p.stroke([[cx + s * 10 * u, cut - 30 * u], [cx + s * 2 * u, cut - 12 * u]], 1.2 * u);
    }
    if (o.hat === "cap") {
      const deg = (a * 180) / Math.PI;
      if (side) p.poly(R([[cx + 40 * u, cut - 2 * u], [cx + 74 * u, cut + 4 * u], [cx + 40 * u, cut + 6 * u]]), shade(col, 0.8), ow);
      else {
        const s = facing || (rnd(seed, 21) < 0.5 ? -1 : 1), [px, py] = R([[cx + s * 4 * u, cut + 1.5 * u]])[0];
        p.ell(px, py, 32 * u, 0.06 * HH, shade(col, 0.8), ow, 0, 180, deg);
      }
    }
  } else if (o.hat === "tricorn") {
    const yb = crown + 0.3 * HH, col = o.cap ?? "#2a2230", deg = (a * 180) / Math.PI;
    const body = R([[cx - 66 * u, yb - 2 * u], [cx - 44 * u, yb - 30 * u], [cx - 18 * u, yb - 44 * u], [cx, yb - 47 * u], [cx + 18 * u, yb - 44 * u],
      [cx + 44 * u, yb - 30 * u], [cx + 66 * u, yb - 2 * u], [cx + 30 * u, yb + 4 * u], [cx, yb + 12 * u], [cx - 30 * u, yb + 4 * u]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, 0.6 * W, 0.35);
    p.poly(body, null, ow);
    p.stroke(R([[cx - 62 * u, yb - 5 * u], [cx - 30 * u, yb], [cx, yb + 7 * u], [cx + 30 * u, yb], [cx + 62 * u, yb - 5 * u]]), 2.6 * u, "#d9b44a");
    if (!o.cap) { // skull and crossbones on the captain's hat
      const [sx, sy] = R([[cx, yb - 24 * u]])[0];
      p.stroke([[sx - 7 * u, sy + 6 * u], [sx + 7 * u, sy + 14 * u]], 2.6 * u, "#f4f1ea"); p.stroke([[sx + 7 * u, sy + 6 * u], [sx - 7 * u, sy + 14 * u]], 2.6 * u, "#f4f1ea");
      p.ell(sx, sy, 8 * u, 7.5 * u, "#f4f1ea", 1.6 * u, 0, 360, deg); p.dot(sx - 3 * u, sy, 1.9 * u); p.dot(sx + 3 * u, sy, 1.9 * u);
    }
  } else if (o.hat === "bandana") {
    const cut = crown + 0.3 * HH, col = o.cap ?? "#c8323a";
    const n = hp.length, keep = (_x: number, y: number) => y < cut;
    const startIdx = Math.max(0, hp.findIndex(([x, y], i) => keep(x, y) && !keep(hp[(i + n - 1) % n][0], hp[(i + n - 1) % n][1])));
    const arc = [...hp.slice(startIdx), ...hp.slice(0, startIdx)].filter(([x, y]) => keep(x, y)).map(([x, y]) => [cx + (x - cx) * 1.04, hc + (y - hc) * 1.04] as P2);
    if (arc.length < 3) return;
    p.shadedFill(arc, col, mul(col, SH_FELT), light, H.a, 0.35);
    p.clip(arc, () => { for (let i = 0; i < 15; i++) p.dot(cx - 44 * u + (i % 5) * 22 * u + (Math.floor(i / 5) % 2) * 11 * u, crown + 8 * u + Math.floor(i / 5) * 12 * u, 2.6 * u, "#f4f1ea"); });
    p.poly(arc, null, ow);
    const s = facing || 1, kx = cx - s * 0.9 * H.a, ky = cut - 6 * u;
    p.poly([[kx, ky], [kx - s * 22 * u, ky + 14 * u], [kx - s * 14 * u, ky + 26 * u]], col, 2.4 * u);
    p.poly([[kx, ky], [kx - s * 26 * u, ky - 2 * u], [kx - s * 24 * u, ky + 10 * u]], col, 2.4 * u);
    p.ell(kx, ky, 6 * u, 5 * u, col, 2.4 * u);
  } else if (o.hat === "turban") {
    const col = o.cap ?? "#f1ede2", yb = crown + 0.26 * HH;
    const dome = R(ellPts(cx, yb, 0.56 * W, 0.42 * HH, 180, 360));
    p.shadedFill(dome, col, mul(col, SH_CLOTH), light, 0.56 * W, 0.35);
    p.clip(dome, () => { for (let i = 0; i < 4; i++) p.arc(cx, yb + 6 * u - i * 9 * u, 0.6 * W, 0.2 * HH, 200, 340, 1.8 * u, mul(col, [0.78, 0.76, 0.74])); });
    p.poly(dome, null, ow);
    p.band(R([[cx - 0.57 * W, yb], [cx + 0.57 * W, yb]]), shade(col, 0.92), 0.06 * HH, 1.6 * u);
    const [jx, jy] = R([[cx, yb - 0.12 * HH]])[0]; p.ell(jx, jy, 6 * u, 7 * u, "#c8323a", 1.8 * u);
  } else if (o.hat === "hardhat") {
    const col = o.cap ?? "#f2c230", yb = crown + 0.3 * HH, deg = (a * 180) / Math.PI;
    const [dx, dy] = R([[cx, yb]])[0];
    const dome = R(ellPts(cx, yb, 0.52 * W, 0.4 * HH, 180, 360));
    p.shadedFill(dome, col, mul(col, SH_FELT), light, 0.52 * W, 0.35);
    p.poly(dome, null, ow);
    p.stroke(R([[cx - 0.06 * W, yb - 0.39 * HH], [cx - 0.06 * W, yb - 0.02 * HH]]), 2.2 * u, shade(col, 0.72));
    p.stroke(R([[cx + 0.06 * W, yb - 0.39 * HH], [cx + 0.06 * W, yb - 0.02 * HH]]), 2.2 * u, shade(col, 0.72));
    p.ell(dx + (side ? 8 * u : 0), dy, 0.64 * W, 0.055 * HH, shade(col, 0.88), ow, 0, 360, deg);
  } else if (o.hat === "tophat") {
    const yb = crown + 0.22 * HH, ht = 0.8 * HH, wb = 0.31 * W, wt = 0.33 * W, col = "#2e2a36";
    const body = R([...sag(yb, wb).reverse(), [cx - wt, yb - ht], [cx + wt, yb - ht]]);
    p.shadedFill(body, col, mul(col, SH_FELT), light, wt, 0.4);
    p.clip(body, () => p.band(R([[cx - wt - 4 * u, yb - 0.13 * HH], [cx + wt + 4 * u, yb - 0.13 * HH]]), shade(o.jacket, 0.9), 0.14 * HH, 0.8 * u));
    p.poly(body, null, ow);
    const [bx, by] = R([[cx, yb + 1 * u]])[0];
    p.ell(bx, by, 0.45 * W, 0.05 * HH, "#1d1b22", ow, 0, 360, (a * 180) / Math.PI);
  } else if (o.hat === "bonnet") {
    const [bx, by] = R([[cx + (side ? 6 * u : 0), crown + 0.16 * HH]])[0];
    p.arc(bx, by, 0.5 * W, 0.2 * HH, 200, 340, 7 * u, BONNET_BRIM);
    p.arc(bx, by, 0.5 * W + 3.5 * u, 0.2 * HH + 3.5 * u, 200, 340, 1.2 * u);
    const cy = hc + H.b * 0.98;
    p.stroke([[cx - 14 * u, cy - 4 * u], [cx, cy + 2 * u], [cx + 14 * u, cy - 4 * u]], 2 * u, BONNET_BRIM);
  }
};

// ---------------- bodies ----------------
export type Arms = [P2[], P2[]];
/** held prop; for the hammer the number is the strike 0 (raised) .. 1 (struck) */
export type Prop = null | "icecream" | "shako" | "stick" | "nose" | ["hammer", number] | ["push", number] | ["shovel", number]
  | ["scissors", number] | ["bar", number] | ["gavel", number] | ["sword", number] | "poster" | "paper" | "bundle" | "sack" | "ore" | "lantern" | "book" | "spyglass";

const BUILD: Record<Build, { a: number; torso: number; legs: number; tw: number }> = {
  adult: { a: 118, torso: 1.1, legs: 1.4, tw: 0.8 },
  stout: { a: 118, torso: 1.15, legs: 1.32, tw: 0.92 },
  kid: { a: 112, torso: 0.85, legs: 1.0, tw: 0.72 },
};

export type FrontOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stroll" | "stand" | "sit" | "fall"; look?: number; blink?: boolean | number; lift?: number;
  prop?: Prop; tilt?: number; headTilt?: number; wave?: number;
  /** canvas angle the key light comes FROM (painted crescent + thick outline side) */
  light?: number; facing?: -1 | 0 | 1; seed?: number;
  /** hand targets in metres from the feet (x = screen right, y = up) for the screen-left [0] / screen-right [1] arm;
   *  null keeps that arm hanging. 1 canvas unit = 0.00216 m (cast.ts SU), feet at canvas (300, 975). */
  hands?: [P2 | null, P2 | null];
};

const footStroke = (p: Pen, a: P2, b: P2, w: number, col: string) => {
  if (col !== INK) p.stroke([a, b], w + 3, INK);
  p.stroke([a, b], w, col);
};

/** astronaut bubble helmet: an opaque rim ring (cards are alpha-tested, so no see-through glass), two glossy
 *  highlight arcs and a collar ring at the neck */
const helmetFront = (p: Pen, cx: number, hc: number, a: number, b: number, u: number, rim: string, chin: number) => {
  const r = Math.max(a, b) * 1.3, g = p.g, [x, y] = p.P(cx, hc - 0.04 * b), [nx, ny] = p.P(cx, chin + 2 * u);
  const ring = (rr: number, w: number, col: string, a0 = 0, a1 = Math.PI * 2) => { g.beginPath(); g.arc(x, y, rr, a0, a1); g.lineWidth = w; g.strokeStyle = col; g.lineCap = "round"; g.stroke(); };
  ring(r, 12 * u, INK); ring(r, 6.5 * u, rim);
  ring(r * 0.82, 5 * u, "#ffffff", 3.55, 4.25); ring(r * 0.82, 5 * u, "#ffffff", 4.42, 4.55);
  g.beginPath(); g.ellipse(nx, ny, 0.82 * a, 0.16 * b, 0, 0, Math.PI * 2); g.fillStyle = rim; g.fill(); g.lineWidth = 3.2 * u; g.strokeStyle = INK; g.stroke();
};
/** headphones: a thick band over the crown and two cups at the ears (side view: one cup in the middle of the head) */
const phonesFront = (p: Pen, cx: number, hc: number, a: number, b: number, u: number, col: string, side = false) => {
  const g = p.g, [x, y] = p.P(cx, hc);
  g.beginPath(); g.ellipse(x, y - 0.05 * b, a * 1.08, b * 1.08, 0, Math.PI * 1.05, Math.PI * 1.95); g.lineCap = "round";
  g.lineWidth = 15 * u; g.strokeStyle = INK; g.stroke(); g.lineWidth = 9 * u; g.strokeStyle = col; g.stroke();
  for (const s of side ? [0] : [-1, 1]) p.poly(blobPts(cx + s * a * 1.02, hc + 0.12 * b, { a: 16 * u, b: 24 * u, nTop: 2, nBot: 2, egg: 0, asym: 0, rot: 0, noise: 0, seed: 1 }, 24), "#2a2a36", 3 * u);
};
export const bodyFront = (p: Pen, o: Outfit, opts: FrontOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", look = 0, blink = false, lift = 60, prop = null, tilt = 0, headTilt = 0, wave,
    light = DEF_LIGHT, facing = 0, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H = headBlob(seed, Bd.a, facing), W = 2 * H.a, HH = 2 * H.b, u = W / 100;
  const tall = (1 + Bd.torso + Bd.legs) * HH, sole = 975;
  // body bob 5 % (march) / 3 % (stroll) of the height, lowest at contact (phase 0 and 0.5)
  const bob = mode === "march" ? 0.025 * tall * Math.cos(2 * two * phase) : mode === "stroll" ? 0.015 * tall * Math.cos(2 * two * phase) : 0;
  const torsoBot = mode === "sit" ? sole - 0.2 * HH : sole - Bd.legs * HH + bob;
  const chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hipY = torsoBot - 0.12 * HH;
  const thick = thickAngle(light), ow = 5 * u;
  const stick = !!o.stick;
  const legCol = stick ? INK : mix(o.pants, INK, 0.55), armCol = stick ? INK : mix(o.jacket, INK, 0.5), footCol = o.boots;
  const legW = 5.8 * u, footW = 7.5 * u;
  // ---- legs + feet (not rotated) ----
  p.rot = null;
  if (mode === "sit") {
    for (const side of [-1, 1]) {
      const h: P2 = [300 + side * 15 * u, hipY], k: P2 = [300 + side * 36 * u, hipY + 0.2 * HH], f: P2 = [300 + side * 44 * u, sole - 8 * u];
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, [f[0] - side * 2 * u, f[1]], [f[0] + side * 12 * u, f[1] - 5 * u], footW, footCol);
    }
  } else if (mode === "fall") {
    const legs: [P2, P2, P2][] = [
      [[300 - 15 * u, hipY], [300 - 46 * u, hipY + 0.5 * HH], [300 - 70 * u, hipY + 0.72 * HH]],
      [[300 + 15 * u, hipY], [300 + 50 * u, hipY + 0.45 * HH], [300 + 76 * u, hipY + 0.22 * HH]],
    ];
    legs.forEach(([h, k, f], i) => {
      p.stroke(curve(h, k, f), legW, legCol);
      footStroke(p, f, [f[0] + (i ? 14 : -14) * u, f[1] + (i ? -6 : 4) * u], footW, footCol);
    });
  } else if (o.dress) {
    for (const side of [-1, 1]) {
      const fx = 300 + side * 12 * u, fy = sole - 4 * u;
      p.stroke([[fx, sole - 0.4 * HH], [fx + side * u, fy]], legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 12 * u, fy + u], footW, footCol);
    }
  } else {
    const L = mode === "march" ? lift * 1.25 : mode === "stroll" ? lift * 0.55 : 0;
    for (const [side, ph] of [[-1, 0], [1, 0.5]] as const) {
      const up = Math.max(0, Math.sin(two * (phase + ph))) * L;
      const hx = 300 + side * (stick ? 2 : 15) * u, fx = 300 + side * 22 * u, fy = sole - 4 * u - up;
      const k: P2 = [(hx + fx) / 2 + side * (1.5 * u + up * 0.16), (hipY + fy) / 2 - up * 0.08];
      p.stroke(curve([hx, hipY], k, [fx, fy]), legW, legCol);
      footStroke(p, [fx - side * 3 * u, fy], [fx + side * 13 * u, fy + 0.5 * u], footW, footCol);
    }
  }
  // ---- upper body: rotates about the hips (tilt + a small weight-shift sway on every step) ----
  const sway = mode === "march" ? 1.6 * Math.sin(two * phase) : mode === "stroll" ? 1.0 * Math.sin(two * phase) : 0;
  const A = tilt + sway;
  p.rot = A ? [rad(A), 300, hipY] : null;
  const dress = !!o.dress && mode !== "sit" && mode !== "fall";
  const T: Blob = { a: ((Bd.tw / 2) * W) / 1.06, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.6, egg: o.build === "stout" ? 0.17 : 0.12,
    asym: 0.04 * facing, rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 3 * u * facing, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const sh = (side: number): P2 => stick ? [300 + side * 3 * u, chin + 0.18 * HH] : [tcx + side * 0.85 * T.a, chin + 0.12 * HH];
  const hang = (side: number, fwd: number): [P2, P2, P2] => {
    const S = sh(side), ex = tcx + side * (1.12 * T.a + 4 * u);
    const hx = ex + side * 3 * u - side * 6 * u * Math.max(0, fwd) + side * 4 * u * Math.max(0, -fwd);
    return [S, [ex, S[1] + 0.48 * HH], [hx, chin + 1.04 * HH - Math.abs(fwd) * 9 * u]];
  };
  const sw = mode === "march" || mode === "stroll" ? Math.sin(two * phase) : 0;
  // rifle at the order: butt by the right hip, held by the hanging right hand, muzzle past the crown
  const R0: P2 = [300 + 47 * u, torsoBot + 0.12 * HH], R1: P2 = [300 + 64 * u, crown - 0.32 * HH];
  const rifle = !!o.rifle && (mode === "march" || mode === "stand" || mode === "stroll");
  type Arm = { pts: [P2, P2, P2]; front: boolean };
  const arms: Arm[] = [];
  if (mode === "sit") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.1 * T.a + 6 * u), sh(side)[1] + 0.4 * HH], [tcx + side * (1.2 * T.a + 10 * u), torsoBot + 0.04 * HH]], front: false });
  else if (mode === "fall") for (const side of [-1, 1]) arms.push({ pts: [sh(side), [tcx + side * (1.15 * T.a + 12 * u), sh(side)[1] - 0.25 * HH], [tcx + side * (1.3 * T.a + 24 * u), sh(side)[1] - 0.68 * HH]], front: false });
  else {
    arms.push({ pts: prop === "shako" ? hang(-1, 0) : hang(-1, -sw), front: false });
    if (rifle) {
      const G = lerp2(R0, R1, 0.1);
      arms.push({ pts: [sh(1), [tcx + 1.12 * T.a + 5 * u, sh(1)[1] + 0.45 * HH], G], front: false });
    } else if (wave !== undefined) {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 10 * u + 3 * u * wave, S[1] - 0.22 * HH], [tcx + 1.18 * T.a + 16 * u + 12 * u * wave, S[1] - 0.6 * HH]], front: false });
    } else if (prop === "icecream") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 4 * u, S[1] + 0.45 * HH], [tcx + 0.5 * T.a, S[1] + 0.4 * HH]], front: true });
    } else if (prop === "stick") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 12 * u, S[1] - 0.25 * HH], [tcx + 1.05 * T.a + 14 * u, S[1] - 0.68 * HH]], front: true });
    } else if ((Array.isArray(prop) && prop[0] === "scissors") || prop === "bundle" || prop === "sack" || prop === "ore" || prop === "lantern" || prop === "spyglass") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.1 * T.a + 12 * u, S[1] - 0.2 * HH], [tcx + 1.02 * T.a + 16 * u, S[1] - 0.62 * HH]], front: true });
    } else if (prop === "paper") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 1.05 * T.a + 10 * u, S[1] + 0.35 * HH], [tcx + 1.0 * T.a + 26 * u, S[1] + 0.2 * HH]], front: true });
    } else if (prop === "poster" || prop === "book") {
      arms.length = 0;
      for (const side of [-1, 1]) { const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.05 * T.a + 4 * u), S[1] + 0.35 * HH], [300 + side * 50 * u, chin + 0.45 * HH]], front: true }); }
    } else if (prop === "nose") {
      const S = sh(1);
      arms.push({ pts: [S, [tcx + 0.95 * T.a + 6 * u, S[1] + 0.05 * HH], [300 + 9 * u * facing + 2 * u, hc + 13 * u]], front: true });
    } else if (Array.isArray(prop) && prop[0] === "push") {
      const k = clamp(prop[1], 0, 1), hy = torsoBot - 0.05 * HH + k * 0.3 * HH;
      arms.length = 0;
      for (const side of [-1, 1]) { const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.05 * T.a + 2 * u), (S[1] + hy) / 2], [300 + side * 13 * u, hy]], front: true }); }
    } else if (Array.isArray(prop) && prop[0] === "shovel") {
      const k = clamp(prop[1], 0, 1), hy = torsoBot - (0.05 + 0.3 * k) * HH;
      arms.length = 0;
      for (const side of [-1, 1]) { const S = sh(side); arms.push({ pts: [S, [tcx + side * (1.0 * T.a + 6 * u), (S[1] + hy) / 2], [300 + side * 6 * u + (side > 0 ? 34 : 4) * u, hy + (side > 0 ? 0.25 : 0) * HH]], front: true }); }
    } else if (Array.isArray(prop)) {
      const S = sh(1), k = clamp(prop[1], 0, 1);
      const E = lerp2([tcx + 1.1 * T.a + 10 * u, S[1] - 0.15 * HH], [tcx + 1.2 * T.a + 10 * u, S[1] + 0.3 * HH], k);
      const Hd = lerp2([tcx + 1.15 * T.a + 14 * u, S[1] - 0.55 * HH], [tcx + 1.45 * T.a + 22 * u, S[1] + 0.35 * HH], k);
      arms.push({ pts: [S, E, Hd], front: true });
    } else arms.push({ pts: hang(1, sw), front: false });
  }
  if (opts.hands && arms.length === 2) {
    const SUc = 0.00216;
    opts.hands.forEach((h, i) => {
      if (!h) return;
      const side = i ? 1 : -1, S = sh(side), H: P2 = [300 + h[0] / SUc, sole - h[1] / SUc];
      const dx = H[0] - S[0], dy = H[1] - S[1], L = Math.hypot(dx, dy) || 1;
      // elbow: bend outward (away from the body) and a little down, more for a short reach
      const bend = Math.max(4, 22 - L / (6 * u)) * u;
      const nx = -dy / L, ny = dx / L, sgn = nx * side >= 0 ? 1 : -1;
      const E: P2 = [(S[0] + H[0]) / 2 + nx * bend * sgn, (S[1] + H[1]) / 2 + ny * bend * sgn + 3 * u];
      arms[i] = { pts: [S, E, H], front: true };
    });
  }
  const drawArm = (a: Arm) => { p.stroke(curve(a.pts[0], a.pts[1], a.pts[2]), 5.2 * u, armCol); p.dot(a.pts[2][0], a.pts[2][1], 5.5 * u); };
  // behind the body: rifle, sword, arms
  if (rifle) {
    p.band([R0, R1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(R0, R1, 0.6), R1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  if (o.sword && mode !== "sit") {
    const s0: P2 = [tcx - 0.75 * T.a, torsoBot - 0.2 * HH];
    p.band([s0, [s0[0] - Math.sin(rad(25)) * 0.8 * HH, s0[1] + Math.cos(rad(25)) * 0.8 * HH]], "#c9ccd2", 3 * u, 1.2 * u, "round");
  }
  for (const a of arms) if (!a.front) drawArm(a);
  // torso / dress: shaded fill -> clothing clipped to it -> thick-thin ink ring
  if (dress) {
    const D: Blob = { a: 0.5 * W * 0.98, b: 0.5 * ((sole - 0.35 * HH) - (chin - 0.2 * HH)), nTop: 2.0, nBot: 3.0, egg: 0.35, asym: 0.03 * facing, rot: 0, noise: 0.006, seed: seed + 9 };
    const dp = blobPts(300, sole - 0.35 * HH - D.b, D);
    p.gradFill(dp, o.dress!, mul(o.dress!, SH_CLOTH), light);
    p.inkRing(dp, ow, thick);
    const Sw: Blob = { a: 0.37 * W, b: 0.3 * HH, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.006, seed: seed + 8 };
    const sp = blobPts(300, chin + 0.12 * HH, Sw);
    p.gradFill(sp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.inkRing(sp, ow * 0.9, thick);
  } else if (stick) {
    p.stroke([[300, chin - 0.02 * HH], [300, hipY]], 6.4 * u, INK);
  } else {
    p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
    p.clip(tp, () => {
      if (o.belt) {
        for (const s of [-1, 1]) p.band([[tcx - s * 0.75 * T.a, chin - 0.05 * HH], [tcx + s * 0.8 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
        const xc = tcx + 0.025 * T.a, yc = chin - 0.05 * HH + (torsoBot - 0.1 * HH - (chin - 0.05 * HH)) * (0.75 / 1.55);
        p.poly([[xc - 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc - 3.5 * u], [xc + 3.5 * u, yc + 3.5 * u], [xc - 3.5 * u, yc + 3.5 * u]], "#d9dde0", 1.5 * u);
      }
      if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
      for (let i = 0; i < 4; i++) {
        const y = chin + 0.12 * HH + i * 0.2 * HH;
        if (o.sash && Math.abs(y - (torsoBot - 0.32 * HH)) < 0.08 * HH) continue;
        p.dot(tcx + 2 * u * facing, y, 2.2 * u + 0.8 * u, INK); p.dot(tcx + 2 * u * facing, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7));
      }
    });
    if (o.sash) { const s = facing || 1; p.poly([[tcx + s * 0.55 * T.a, torsoBot - 0.3 * HH], [tcx + s * 0.75 * T.a, torsoBot + 0.05 * HH], [tcx + s * 0.45 * T.a, torsoBot + 0.02 * HH]], o.sash, 1.6 * u); }
    p.inkRing(tp, ow, thick);
  }
  // in front of the body: hands holding props
  if (Array.isArray(prop) && prop[0] === "push") { // plunger box at the feet, T-handle under both hands
    const k = clamp(prop[1], 0, 1), hy = torsoBot - 0.05 * HH + k * 0.3 * HH, top = sole - 0.62 * HH;
    p.band([[300, top], [300, hy]], "#9aa0a8", 3.5 * u, 1.4 * u);
    p.poly(rrect(300 - 44 * u, top, 300 + 44 * u, sole + 2 * u, 3 * u), "#8a5a34", 2.6 * u);
    p.stroke([[300 - 36 * u, top + 0.16 * HH], [300 + 36 * u, top + 0.16 * HH]], 1.6 * u, "#5e3b22");
    p.poly(rrect(300 - 30 * u, hy - 4 * u, 300 + 30 * u, hy + 4 * u, 3 * u), "#3a3d47", 2 * u);
  }
  if (Array.isArray(prop) && prop[0] === "shovel") {
    const k = clamp(prop[1], 0, 1), hy = torsoBot - (0.05 + 0.3 * k) * HH;
    const top: P2 = [300 + 10 * u, hy - 0.08 * HH], bl: P2 = [300 - 58 * u + 20 * u * k, sole - 0.05 * HH - 0.55 * HH * k];
    p.band([top, bl], "#8a5a34", 4 * u, 1.4 * u, "round");
    const d = Math.atan2(bl[1] - top[1], bl[0] - top[0]);
    p.poly(rotPts([[bl[0] - 12 * u, bl[1] - 4 * u], [bl[0] + 12 * u, bl[1] - 4 * u], [bl[0] + 9 * u, bl[1] + 20 * u], [bl[0], bl[1] + 26 * u], [bl[0] - 9 * u, bl[1] + 20 * u]], d - Math.PI / 2, bl[0], bl[1]), "#8d949c", 2.2 * u);
    if (k > 0.45) p.ell(bl[0] + Math.cos(d) * 14 * u, bl[1] + Math.sin(d) * 14 * u - 6 * u, 12 * u, 7 * u, "#e2c992", 1.8 * u);
  }
  if (prop === "poster") drawPoster(p, 300, chin + 0.55 * HH, u);
  if (prop === "book") { // an open log book held at the chest
    const by = chin + 0.42 * HH;
    for (const s of [-1, 1]) {
      p.poly([[300, by + 4 * u], [300 + s * 52 * u, by - 4 * u], [300 + s * 54 * u, by + 46 * u], [300, by + 52 * u]], "#f4ecd2", 2.6 * u);
      if (s < 0) for (let k = 0; k < 4; k++) p.stroke([[300 - 10 * u, by + 10 * u + k * 9 * u], [300 - 44 * u, by + 5 * u + k * 9 * u]], 1.6 * u, "#8a7a5c");
    }
    p.poly([[300 - 56 * u, by + 46 * u], [300, by + 54 * u], [300 + 56 * u, by + 46 * u], [300 + 56 * u, by + 52 * u], [300, by + 60 * u], [300 - 56 * u, by + 52 * u]], "#7a3b2a", 2 * u);
  }
  for (const a of arms) if (a.front && prop !== "nose") {
    drawArm(a);
    const [hx, hy] = a.pts[2];
    if (Array.isArray(prop) && prop[0] === "scissors") { drawScissors(p, hx + 2 * u, hy - 22 * u, 1.05 * u, prop[1], -0.35); p.dot(hx, hy, 5.5 * u); continue; }
    if (prop === "bundle") { drawBundle(p, hx, hy - 30 * u, u); p.dot(hx, hy, 5.5 * u); continue; }
    if (prop === "sack") { drawSack(p, hx, hy - 34 * u, u); p.dot(hx, hy, 5.5 * u); continue; }
    if (prop === "ore") { drawOre(p, hx, hy - 22 * u, u); p.dot(hx, hy, 5.5 * u); continue; }
    if (prop === "lantern") {
      p.stroke([[hx, hy], [hx, hy - 10 * u]], 1.8 * u);
      p.poly(rrect(hx - 14 * u, hy - 50 * u, hx + 14 * u, hy - 10 * u, 4 * u), "#ffd56a", 2.6 * u);
      for (const k of [-6, 6]) p.stroke([[hx + k * u, hy - 48 * u], [hx + k * u, hy - 12 * u]], 1.6 * u);
      p.poly([[hx - 16 * u, hy - 50 * u], [hx, hy - 62 * u], [hx + 16 * u, hy - 50 * u]], "#3a3d47", 2.2 * u);
      p.ell(hx, hy - 30 * u, 5 * u, 8 * u, "#fff6d0", 0);
      p.dot(hx, hy, 5.5 * u); continue;
    }
    if (prop === "spyglass") {
      p.band([[hx - 4 * u, hy + 2 * u], [hx + 30 * u, hy - 40 * u]], "#c9a44a", 7 * u, 1.6 * u);
      p.band([[hx + 30 * u, hy - 40 * u], [hx + 40 * u, hy - 53 * u]], "#7a4a2a", 9 * u, 1.6 * u);
      p.dot(hx, hy, 5.5 * u); continue;
    }
    if (Array.isArray(prop) && prop[0] === "sword") { // a curved cutlass, raised (0) .. swung down (1)
      const ang = rad(-40 + 120 * clamp(prop[1], 0, 1)), Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      const blade: P2[] = [];
      for (let i = 0; i <= 10; i++) { const v = i / 10; blade.push([hx + 10 * u * Math.sin(v * 2.4), hy - 14 * u - 78 * u * v]); }
      const back: P2[] = blade.map(([x, y], i) => [x + (9 - 7 * (i / 10)) * u, y + 2 * u] as P2).reverse();
      p.poly(Rh([...blade, ...back]), "#d9dde3", 2.4 * u);
      const [gx, gy] = Rh([[hx + 4 * u, hy - 10 * u]])[0];
      p.ell(gx, gy, 13 * u, 6 * u, "#c9a44a", 2 * u, 0, 360, (ang * 180) / Math.PI);
      p.band(Rh([[hx, hy + 8 * u], [hx, hy - 12 * u]]), "#5a3b2a", 5 * u, 1.4 * u, "round");
      p.dot(hx, hy, 5.5 * u); continue;
    }
    if (prop === "paper") { p.poly(rotPts(rrect(hx - 6 * u, hy - 34 * u, hx + 40 * u, hy + 4 * u, 2 * u), -0.15, hx, hy), "#f4efe0", 2.4 * u); for (const k of [0, 1, 2]) p.stroke(rotPts([[hx + 1 * u, hy - 26 * u + k * 8 * u], [hx + 32 * u, hy - 26 * u + k * 8 * u]], -0.15, hx, hy), 1.8 * u, "#8a8478"); p.ell(hx + 30 * u, hy - 4 * u, 5 * u, 5 * u, "#c0453c", 1.4 * u); p.dot(hx, hy, 5.5 * u); continue; }
    if (Array.isArray(prop) && (prop[0] === "bar" || prop[0] === "gavel")) {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1)), Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      if (prop[0] === "bar") p.band(Rh([[hx, hy + 14 * u], [hx, hy - 86 * u]]), "#4a4f5a", 6 * u, 1.6 * u, "round");
      else {
        p.band(Rh([[hx, hy + 10 * u], [hx, hy - 40 * u]]), "#8a5a34", 4.5 * u, 1.5 * u, "round");
        p.poly(Rh(rrect(hx - 26 * u, hy - 66 * u, hx + 30 * u, hy - 38 * u, 9 * u)), "#7a4a2a", 2.4 * u);
        for (const bx of [-16, 20]) p.poly(Rh(rrect(hx + (bx - 3) * u, hy - 67 * u, hx + (bx + 3) * u, hy - 37 * u, 1 * u)), "#c9a44a", 1.6 * u);
      }
      p.dot(hx, hy, 5.5 * u);
      continue;
    }
    if (prop === "stick") {
      p.poly(rrect(hx - 5 * u, hy - 44 * u, hx + 5 * u, hy + 6 * u, 3 * u), "#d8453a", 2 * u);
      p.stroke([[hx, hy - 44 * u], [hx + 4 * u, hy - 54 * u], [hx + 1 * u, hy - 60 * u]], 1.6 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (prop === "icecream") {
      p.poly([[hx - 8 * u, hy - 12 * u], [hx + 8 * u, hy - 12 * u], [hx, hy + 7 * u]], "#e0a35a", 1.8 * u);
      p.ell(hx, hy - 19 * u, 11 * u, 10 * u, "#f7c6d9", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    } else if (Array.isArray(prop) && prop[0] === "hammer") {
      const ang = rad(-70 + 105 * clamp(prop[1], 0, 1));
      const Rh = (pts: P2[]) => rotPts(pts, ang, hx, hy);
      p.band(Rh([[hx, hy + 12 * u], [hx, hy - 44 * u]]), "#8a5a34", 5 * u, 1.5 * u, "round");
      p.poly(Rh([[hx - 12 * u, hy - 58 * u], [hx + 20 * u, hy - 58 * u], [hx + 20 * u, hy - 42 * u], [hx - 12 * u, hy - 42 * u]]), "#7d848c", 2.2 * u);
      p.dot(hx, hy, 5.5 * u);
    }
  }
  if (prop === "shako") { // carried by the left hand
    const [hx, hy] = arms[0].pts[2];
    p.poly([[hx - 14 * u, hy + 3 * u], [hx + 14 * u, hy + 3 * u], [hx + 16 * u, hy + 30 * u], [hx - 16 * u, hy + 30 * u]], "#3a3d47", 2.2 * u);
    p.ell(hx, hy + 31 * u, 3.5 * u, 3.5 * u, "#2b7a4b", 1.5 * u);
    p.dot(hx, hy, 5.5 * u);
  }
  // ---- head: rotates with the body, plus its own tilt about the chin ----
  const Ah = A + headTilt, [cpx, cpy] = rotAbout([300, chin], rad(A), [300, hipY]);
  p.rot = Ah ? [rad(Ah), 300, chin, cpx - 300, cpy - chin] : null;
  hatBehind(p, o, H, 300, hc, light, thick, ow, false);
  const hp = blobPts(300, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, 300, hc, light, seed, facing, false);
  if (o.bandage) {
    p.clip(hp, () => p.band([[300 - 1.2 * H.a, hc - 0.3 * H.b], [300 + 1.2 * H.a, hc - 0.52 * H.b]], "#f4f1ea", 0.3 * HH, 1.6 * u));
    p.ell(300 + 0.98 * H.a, hc - 0.5 * H.b, 9 * u, 6 * u, "#f4f1ea", 2.4 * u, 0, 360, 30);
    p.ell(300 + 1.08 * H.a, hc - 0.38 * H.b, 9 * u, 5 * u, "#f4f1ea", 2.4 * u, 0, 360, -20);
  }
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap" && o.hat !== "bandana";
  faceFront(p, 300, hc, W, expr, facing, look, lid, brim, skin, o.moustache, o.build === "stout", { mask: o.mask, glasses: o.glasses, patch: o.patch, patchUp: o.patchUp, beard: o.beard, shades: o.shades });
  if (o.helmet) helmetFront(p, 300, hc, H.a, H.b, u, o.helmet, chin);
  if (o.phones) phonesFront(p, 300, hc, H.a, H.b, u, o.phones);
  p.rot = null;
  if (o.badge) { const by = chin + 0.32 * Bd.torso * HH; p.ell(300 - 18 * u, by, 8 * u, 8 * u, o.badge, 2.2 * u); }
  if (prop === "nose") for (const a of arms) if (a.front) drawArm(a);
};

export type SideOpts = {
  phase?: number; expr?: Expr; mode?: "march" | "stand" | "swing" | "push"; blink?: boolean | number; stomp?: number; pose?: number;
  /** step length as a multiple of 0.8 m (370 units): matches 1.6 m/s at 2 steps/s; scale by the view's foreshortening */
  stride?: number; light?: number; seed?: number;
  /** push mode: where the hands land at pose 1, in final canvas units (e.g. the swing kid's back) */
  hand?: [number, number];
};

/** two-bone leg, knee bending forward (+x) */
const ik = (hip: P2, ank: P2, l1: number, l2: number): P2 => {
  const dx = ank[0] - hip[0], dy = ank[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01);
  const A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.atan2(dy, dx) - A;
  return [hip[0] + l1 * Math.cos(k), hip[1] + l1 * Math.sin(k)];
};

/** hip height of the seated kid in `swing` mode (design units); swingKid seats the torso bottom on the plank */
const SWING_HIP = 733;

/** side view facing screen-right; march footfalls land at phase 0 (near foot) and 0.5 (far foot), like the front view.
 *  The stance foot is planted: it slides back at exactly the walking speed while the hip rises and falls over it. */
export const bodySide = (p: Pen, o: Outfit, opts: SideOpts) => {
  const { phase = 0, expr = "neutral", mode = "march", blink = false, stomp = 1, pose = 0, stride = 1, light = DEF_LIGHT, seed = 1 } = opts;
  const Bd = BUILD[o.build ?? "adult"], skin = o.skin ?? SKIN, two = Math.PI * 2, lid = lidOf(blink);
  const H: Blob = { ...headBlob(seed, Bd.a, 1), asym: 0.12, rot: rad(3 + 3 * (rnd(seed, 7) - 0.5)) };
  const W = 2 * H.a, HH = 2 * H.b, u = W / 100, sole = 975, ankY = sole - 4 * u;
  const thick = thickAngle(light), ow = 5 * u;
  const legLen = (Bd.legs + 0.12) * HH - 4 * u, l1 = legLen / 2, l2 = legLen / 2;
  const nearCol = mix(o.pants, INK, 0.55), farCol = mix(o.pants, INK, 0.75), footCol = o.boots;
  type LegS = { ank: P2; pitch: number; near: boolean };
  const legs: LegS[] = [];
  let hipY = ankY - legLen * 0.995, lean = 0, nearFwd = 0;
  if (mode === "march") {
    const S = 370 * stride, liftH = Math.max(22, 40 + 70 * (stomp - 1));
    const st = (ph: number) => {
      const c = (((phase + ph) % 1) + 1) % 1;
      if (c < 0.5) { const s = c / 0.5; return { x: S / 2 - S * s, h: 0, stance: true, s }; }
      const s = (c - 0.5) / 0.5; // swing: cycloid in world space, so the foot leaves and lands at zero ground speed
      return { x: -S / 2 + S * s - (S / Math.PI) * Math.sin(2 * Math.PI * s), h: liftH * Math.sin(Math.PI * s), stance: false, s };
    };
    const nL = st(0), fL = st(0.5), stance = nL.stance ? nL : fL;
    const Leff = legLen * (1 - 0.035 * Math.sin(Math.PI * stance.s));
    hipY = ankY - Math.sqrt(Math.max(1, Leff * Leff - stance.x * stance.x));
    for (const [L, near] of [[fL, false], [nL, true]] as const)
      legs.push({ ank: [300 + L.x, ankY - L.h], pitch: L.stance ? 0 : rad(35 * Math.sin(Math.PI * L.s) * (1 - 1.6 * L.s)), near });
    lean = 4 + 3 * Math.cos(2 * two * phase); // 7 deg at contact, 1 deg at passing
    nearFwd = nL.x / (S / 2);
  } else if (mode === "push") {
    hipY = ankY - 0.87 * legLen;
    legs.push({ ank: [300 - 0.5 * legLen, ankY], pitch: rad(-8), near: false }, { ank: [300 + 0.32 * legLen, ankY], pitch: 0, near: true });
    lean = 14 * pose;
  } else if (mode === "swing") {
    hipY = SWING_HIP;
    const a = rad(60 * pose);
    for (const [dx, near] of [[-6, false], [0, true]] as const) {
      const knee: P2 = [300 + l1 * 0.98 + dx * u, hipY + 6 * u];
      legs.push({ ank: [knee[0] + l2 * Math.sin(a), knee[1] + l2 * Math.cos(a)], pitch: -a * 0.5, near });
    }
  } else {
    legs.push({ ank: [300 - 4 * u, ankY], pitch: 0, near: false }, { ank: [300 + 4 * u, ankY], pitch: 0, near: true });
  }
  const torsoBot = hipY + 0.12 * HH, chin = torsoBot - Bd.torso * HH, hc = chin - H.b, crown = hc - H.b, hip: P2 = [300, hipY];
  p.rot = null;
  for (const L of legs) {
    const knee = mode === "swing" ? ([300 + l1 * 0.98 + (L.near ? 0 : -6 * u), hipY + 6 * u] as P2) : ik(hip, L.ank, l1, l2);
    const hp0: P2 = [300 + (L.near ? 0 : -5 * u), hipY];
    p.stroke([hp0, knee, L.ank], 5.8 * u, L.near ? nearCol : farCol);
    const c = Math.cos(L.pitch), s = Math.sin(L.pitch);
    footStroke(p, [L.ank[0] - 3 * u * c, L.ank[1] - 3 * u * s], [L.ank[0] + 13 * u * c, L.ank[1] + 13 * u * s + 0.5 * u],
      7.5 * u, L.near ? footCol : footCol === INK ? INK : shade(footCol, 0.82));
  }
  // ---- upper body leans about the hip ----
  p.rot = lean ? [rad(lean), 300, hipY] : null;
  const T: Blob = { a: (o.build === "stout" ? 0.36 : 0.31) * W, b: 0.5 * (torsoBot - (chin - 0.25 * HH)), nTop: 2.2, nBot: 2.5, egg: 0.1, asym: 0.06,
    rot: 0, noise: 0.006, seed: seed + 7 };
  const tcx = 300 + 2 * u, tcy = torsoBot - T.b, tp = blobPts(tcx, tcy, T);
  const armCol = mix(o.jacket, INK, 0.5), farArm = mix(o.jacket, INK, 0.68);
  const S: P2 = [tcx + 0.05 * T.a, chin + 0.14 * HH], aLen = 0.95 * HH;
  const swingArm = (ang: number): [P2, P2, P2] => {
    const e: P2 = [S[0] + Math.sin(ang) * aLen * 0.5, S[1] + Math.cos(ang) * aLen * 0.5], a2 = ang + rad(16) * Math.sign(ang || 1);
    return [S, e, [e[0] + Math.sin(a2) * aLen * 0.5, e[1] + Math.cos(a2) * aLen * 0.5]];
  };
  const rifle = !!o.rifle && (mode === "march" || mode === "stand");
  const B0: P2 = [tcx + 0.72 * T.a, chin + 0.58 * HH], B1: P2 = [tcx - 0.95 * T.a - 22 * u, crown - 0.4 * HH];
  let near: [P2, P2, P2], far: [P2, P2, P2] | null;
  if (mode === "swing") { near = [S, [S[0] + 12 * u, S[1] - 0.16 * HH], [300 + 6 * u, chin - 0.3 * HH]]; far = [S, [S[0] + 8 * u, S[1] - 0.18 * HH], [300 + 2 * u, chin - 0.36 * HH]]; }
  else if (mode === "push") {
    const reach = 0.55 * HH + 0.45 * HH * pose;
    let hN: P2 = [S[0] + reach, S[1] + 0.06 * HH];
    if (opts.hand) {
      // target is in final canvas units; the arm is drawn inside the lean rotation, so undo it
      const th = -rad(lean), dx = opts.hand[0] - 300, dy = opts.hand[1] - hipY;
      const tg: P2 = [300 + dx * Math.cos(th) - dy * Math.sin(th), hipY + dx * Math.sin(th) + dy * Math.cos(th)];
      hN = [hN[0] + (tg[0] - hN[0]) * pose, hN[1] + (tg[1] - hN[1]) * pose];
    }
    near = [S, [(S[0] + hN[0]) / 2, (S[1] + hN[1]) / 2 + 0.06 * HH], hN];
    far = [S, [(S[0] + hN[0]) / 2 - 4 * u, (S[1] + hN[1]) / 2 - 0.02 * HH], [hN[0] - 6 * u, hN[1] - 0.08 * HH]];
  } else if (rifle) { near = [S, [S[0] - 4 * u, S[1] + 0.42 * HH], B0]; far = mode === "march" ? swingArm(rad(30) * nearFwd) : swingArm(0); }
  else { near = swingArm(rad(-30) * nearFwd); far = mode === "march" ? swingArm(rad(30) * nearFwd) : null; }
  if (far) { p.stroke(curve(far[0], far[1], far[2]), 5.2 * u, farArm); p.dot(far[2][0], far[2][1], 5.5 * u); }
  p.gradFill(tp, o.jacket, mul(o.jacket, SH_CLOTH), light);
  p.clip(tp, () => {
    if (o.belt) p.band([[tcx - 0.65 * T.a, chin - 0.05 * HH], [tcx + 0.75 * T.a, torsoBot - 0.1 * HH]], o.belt!, 5.5 * u, 1.8 * u);
    if (o.sash) p.band([[tcx - 1.3 * T.a, torsoBot - 0.32 * HH], [tcx + 1.3 * T.a, torsoBot - 0.32 * HH]], o.sash, 0.13 * HH, 1.8 * u);
    if (!o.dress) for (let i = 0; i < 3; i++) { const y = chin + 0.16 * HH + i * 0.24 * HH; p.dot(tcx + 0.8 * T.a, y, 3 * u, INK); p.dot(tcx + 0.8 * T.a, y, 2.2 * u, o.buttons ?? shade(o.jacket, 0.7)); }
  });
  p.inkRing(tp, ow, thick);
  if (rifle) {
    p.band([B0, B1], "#7a4b2a", 5 * u, 1.5 * u, "round");
    p.band([lerp2(B0, B1, 0.6), B1], "#8d949c", 2.4 * u, 1.2 * u, "round");
  }
  p.stroke(curve(near[0], near[1], near[2]), 5.2 * u, armCol); p.dot(near[2][0], near[2][1], 5.5 * u);
  // ---- head ----
  const hx = 300 + 4 * u;
  hatBehind(p, o, H, hx, hc, light, thick, ow, true);
  const hp = blobPts(hx, hc, H);
  p.shadedFill(hp, skin, mul(skin, SH_SKIN), light, H.a);
  p.inkRing(hp, ow, thick);
  hatOn(p, o, hp, H, hx, hc, light, seed, 1, true);
  const brim = !!o.hat && o.hat !== "hair" && o.hat !== "bonnet" && o.hat !== "cap";
  faceSide(p, hx, hc, W, expr, lid, brim, skin, o.moustache, o.build === "stout", !!o.shades);
  if (o.helmet) helmetFront(p, hx, hc, H.a, H.b, u, o.helmet, chin);
  if (o.phones) phonesFront(p, hx, hc, H.a, H.b, u, o.phones, true);
  p.rot = null;
};

/** rope + seat + seated kid on a 700 x 2300 canvas; the pivot is design (350, 20); kid drawn at 0.92 scale */
export const swingKid = (p: Pen, o: Outfit, kick: number, expr: Expr, light = DEF_LIGHT, blink: number = 0) => {
  const rope = 1830, k = 1.1, HH = 2 * headBlob(5, BUILD[o.build ?? "adult"].a, 1).b;
  // two ropes from the pivot to the ends of a wide plank, the kid framed between them: a single rope behind the kid
  // ended at the cap and read as a hanging. Far rope behind the kid, near rope drawn over (clear of the face).
  const seat = rope + 18, x0 = 150, x1 = 550;
  p.line([[350, 20], [x0 + 16, seat + 4]], "#a07a4c", 10);
  p.poly(rrect(x0, seat, x1, seat + 36, 10), "#b5653f", 9);
  const g = p.g;
  g.save();
  g.translate(350 - 300 * k, rope + 18 - (SWING_HIP + 0.12 * HH) * k);
  g.scale(k, k);
  bodySide(new Pen(g), o, { expr, mode: "swing", pose: kick, light, seed: 5, blink });
  g.restore();
  p.line([[350, 20], [x1 - 16, seat + 4]], "#a07a4c", 10);
};

// ---------------- effects ----------------
/** seagull on a 400 x 300 canvas: standing (flap < 0) or flying with the wings at flap 0..1 of a beat; faces right */
export const fxGull = (p: Pen, flap: number, peck = 0) => {
  const GREY = "#b9c2cc", TIP = "#2a2d35", BEAK = "#f2b01e";
  if (flap < 0) {
    for (const x of [185, 215]) { p.stroke([[x, 205], [x - 4, 268]], 7, "#e8913a"); p.stroke([[x - 16, 270], [x + 12, 270]], 8, "#e8913a"); }
    p.poly([[110, 160], [60, 150], [74, 182]], TIP, 7);
    p.ell(195, 172, 95, 50, "#ffffff", 8);
    p.ell(180, 158, 80, 34, GREY, 7, 160, 380, -6);
    const hy = 108 + 40 * peck, hx = 272 + 10 * peck;
    p.ell(hx, hy, 40, 36, "#ffffff", 8);
    p.poly([[hx + 34, hy - 2], [hx + 74, hy + 8], [hx + 34, hy + 14]], BEAK, 6);
    p.dot(hx + 12, hy - 8, 6);
    return;
  }
  const w = Math.cos(flap * Math.PI * 2), tipY = 150 - 120 * w, midY = 150 - 55 * w;
  p.poly([[175, 150], [130, midY], [60, tipY], [150, 170]], GREY, 7);
  p.poly([[60, tipY], [88, tipY + (midY - tipY) * 0.35 + 6], [100, tipY + (midY - tipY) * 0.5]], TIP, 0);
  p.poly([[120, 158], [70, 148], [82, 178]], TIP, 7);
  p.ell(200, 160, 88, 36, "#ffffff", 8);
  p.ell(282, 146, 32, 29, "#ffffff", 8);
  p.poly([[308, 144], [348, 152], [308, 158]], BEAK, 6);
  p.dot(292, 138, 5.5);
  p.poly([[225, 150], [270, midY + 10], [340, tipY + 10], [245, 172]], GREY, 7);
  p.poly([[340, tipY + 10], [310, tipY + (midY - tipY) * 0.35 + 14], [300, tipY + (midY - tipY) * 0.5 + 10]], TIP, 0);
};
/** cartoon explosion on a 1000 x 1000 canvas, base at the bottom centre; t 0..1 */
export const fxBoom = (p: Pen, t: number) => {
  const e = 1 - (1 - Math.min(1, t * 1.6)) ** 3, rise = 1 - (1 - t) ** 2;
  const col = (k: number) => t < 0.12 ? "#fff6c8" : k < 0.35 && t < 0.4 ? "#ffd24a" : k < 0.6 && t < 0.55 ? "#ff8c3a" : t < 0.5 ? "#e0622e" : mix("#9a8f8a", "#c9c1b8", k);
  const puffs: [number, number, number][] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, rr = 0.55 + 0.45 * Math.sin(i * 2.3);
    puffs.push([500 + Math.cos(a) * 230 * e * rr, 940 - 330 * rise - 260 * e + Math.sin(a) * 170 * e * rr, (70 + 60 * ((i * 7) % 3) / 2) * e + 20]);
  }
  for (let i = 0; i < 6; i++) puffs.push([500 + (i % 2 ? 1 : -1) * 40 * e, 960 - i * 120 * e * (0.4 + 0.6 * rise), (90 - i * 6) * e + 16]);
  puffs.sort((a, b) => b[2] - a[2]);
  puffs.forEach(([x, y, r], i) => p.ell(x, y, r, r * 0.92, col(i / puffs.length), 10));
  if (t < 0.3) for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2, r0 = 120 * e, r1 = 470 * e;
    p.poly([[500 + r0 * Math.cos(a + 0.08), 700 + r0 * Math.sin(a + 0.08)], [500 + r1 * Math.cos(a), 700 + r1 * Math.sin(a)], [500 + r0 * Math.cos(a - 0.08), 700 + r0 * Math.sin(a - 0.08)]], "#fff3b0", 8);
  }
};
/** three wavy stink lines on a 300 x 400 canvas, drifting up with t */
export const fxStink = (p: Pen, t: number) => {
  for (let k = 0; k < 3; k++) {
    const pts: P2[] = [], x0 = 70 + k * 80, up = ((t + k * 0.33) % 1) * 90;
    for (let i = 0; i <= 14; i++) pts.push([x0 + 18 * Math.sin(i * 0.9 + t * 9 + k), 380 - i * 22 - up]);
    p.stroke(pts, 18, INK); p.stroke(pts, 9, "#9bc45a");
  }
};
/** flat blubber splat seen from above, 300 x 300 */
export const fxSplat = (p: Pen, seed: number) => {
  const pts: P2[] = [];
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = 80 + 35 * rnd(seed, i) + (i % 3 === 0 ? 25 : 0); pts.push([150 + r * Math.cos(a), 150 + r * Math.sin(a)]); }
  p.poly(pts, "#d9aaa0", 9);
  p.ell(150, 150, 55, 40, "#c38c84", 0);
};
/** blubber dollop that sits on a head, 220 x 160 (base at the bottom) */
export const fxGoo = (p: Pen) => {
  p.poly([[20, 150], [36, 96], [70, 70], [104, 40], [138, 62], [178, 74], [202, 118], [200, 150], [180, 156], [176, 136], [150, 150], [120, 158], [96, 150], [86, 172], [70, 152]], "#e3b4aa", 8);
  p.ell(104, 92, 40, 22, "#f2cdc4", 0);
  p.ell(70, 118, 16, 10, "#4b5563", 5);
};
/** side-on shoe with a trouser cuff, toe to the right, 600 x 400 (sole on y 382) */
export const fxShoe = (p: Pen, splat = 0) => {
  p.poly(rrect(120, 0, 330, 210, 18), "#4a5878", 9);
  p.stroke([[150, 190], [300, 190]], 6, "#36405a");
  p.poly(rrect(140, 200, 316, 246, 10), "#e9e3d6", 8);
  p.poly([[110, 372], [110, 270], [150, 236], [330, 236], [420, 270], [560, 300], [582, 340], [570, 372]], "#6b3f26", 10);
  p.poly(rrect(100, 350, 590, 382, 12), "#2c211c", 8);
  p.stroke([[330, 250], [380, 268]], 7, "#4a2b1a"); p.stroke([[350, 240], [400, 262]], 7, "#4a2b1a");
  if (splat > 0) {
    const s = splat;
    p.poly([[120, 300], [180, 270 - 30 * s], [260, 280], [330, 250], [400, 300], [470, 296], [500, 340], [380, 344], [260, 330], [150, 350]], "#d22d22", 8);
    for (const [x, y] of [[200, 230], [300, 210], [420, 250], [520, 280]] as const) p.ell(x, y - 20 * s, 14, 15, "#d22d22", 5);
  }
};
/** ketchup jet shooting right on an 800 x 200 canvas; t 0..1 = length */
export const fxSquirt = (p: Pen, t: number) => {
  const L = 60 + 700 * Math.min(1, t * 1.4), pts: P2[] = [];
  for (let i = 0; i <= 16; i++) { const x = 40 + (L * i) / 16; pts.push([x, 120 - 30 * Math.sin((i / 16) * Math.PI) - 4 * Math.sin(i * 1.7)]); }
  p.stroke(pts, 46, INK); p.stroke(pts, 32, "#d22d22");
  const [ex, ey] = pts[pts.length - 1];
  p.ell(ex, ey, 30, 26, "#d22d22", 8);
  for (let i = 0; i < 4; i++) p.ell(ex - 40 - i * 60, ey + 26 + 10 * (i % 2), 10, 9, "#d22d22", 5);
};

export const fxNote = (p: Pen, kind: number, col = "#1f2a44") => {
  p.ell(70, 200, 46, 34, col, 8, 0, 360, -20);
  p.stroke([[110, 190], [110, 40]], 14);
  if (kind === 0) p.poly([[110, 40], [170, 70], [170, 110], [110, 82]], col, 8);
  else {
    p.ell(150, 170, 40, 30, col, 8, 0, 360, -20);
    p.stroke([[186, 160], [186, 20]], 14);
    p.poly([[110, 40], [186, 20], [186, 50], [110, 70]], col, 8);
  }
};

/** spark / impact star on a 500 x 500 canvas; t in 0..1 */
export const fxBurst = (p: Pen, t: number, col = "#fff3b0", rays = 10, r0 = 40, r1 = 230) => {
  const c = 250, e = 1 - (1 - t) ** 3;
  for (let i = 0; i < rays; i++) {
    const a = rad((i * 360) / rays + 7 * (i % 2)), ra = r0 + (r1 - r0) * e * (0.75 + 0.25 * (i % 2));
    p.poly([[c + r0 * 0.5 * Math.cos(a + 0.18), c + r0 * 0.5 * Math.sin(a + 0.18)], [c + ra * Math.cos(a), c + ra * Math.sin(a)],
      [c + r0 * 0.5 * Math.cos(a - 0.18), c + r0 * 0.5 * Math.sin(a - 0.18)]], col, Math.max(3, 8 * (1 - t)));
  }
  if (t < 0.5) p.ell(c, c, r0 * (1.4 - t), r0 * (1.4 - t), WHITE, 8);
};

/** water splash crown on an 800 x 800 canvas; t in 0..1 */
export const fxSplash = (p: Pen, t: number) => {
  const c = 400, size = 800, rise = Math.sin(Math.min(1, t * 1.3) * Math.PI);
  const blue = "#bfe8ff", deep = "#6cc0f0";
  if (rise > 0.02) {
    const pts: P2[] = [];
    for (let i = 0; i < 19; i++) {
      const h = (i % 2 ? 260 : 130) * rise * (0.7 + 0.3 * Math.sin(i * 1.7));
      pts.push([c - 330 + (660 * i) / 18, size - 120 - h]);
    }
    p.poly([...pts, [c + 330, size - 90], [c - 330, size - 90]], blue, 10);
    p.ell(c, size - 100, 360, 46, deep, 10);
  }
  for (let i = 0; i < 8; i++) {
    const a = rad(200 + i * 18), d = 120 + 380 * t, y = size - 160 + d * Math.sin(a) + 520 * t * t, r = 26 * (1 - t) + 6;
    if (t > 0.08 && y < size - 40) p.ell(c + d * Math.cos(a), y, r, r * 1.25, blue, 7);
  }
};

/** dust puff on a 300 x 300 canvas; t in 0..1 */
export const fxPuff = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(160 + i * 55), d = 40 + 70 * t, r = (34 + 20 * (i % 2)) * (1 - 0.6 * t);
    p.ell(150 + d * Math.cos(a), 180 + d * 0.45 * Math.sin(a), r, r * 0.8, `rgba(238,225,205,${(1 - t).toFixed(3)})`, 0);
  }
};

/** circling stars on a 420 x 210 canvas */
export const fxStars = (p: Pen, t: number) => {
  for (let i = 0; i < 4; i++) {
    const a = t * Math.PI * 2 + (i * Math.PI) / 2, x = 210 + 150 * Math.cos(a), y = 110 + 40 * Math.sin(a), pts: P2[] = [];
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 14 : 34, b = rad(k * 36 - 90); pts.push([x + r * Math.cos(b), y + r * Math.sin(b)]); }
    p.poly(pts, "#ffd84a", 6);
  }
};

/** three jittering strain ticks on a 300 x 300 canvas */
export const fxCreak = (p: Pen, t: number) => {
  const j = 6 * Math.sin(t * 40);
  for (const a of [-30, 0, 30]) {
    const b = rad(a - 90);
    p.stroke([[150 + 70 * Math.cos(b) + j, 230 + 70 * Math.sin(b)], [150 + 100 * Math.cos(b) + 10 + j, 230 + 100 * Math.sin(b)],
      [150 + 130 * Math.cos(b) + j, 230 + 130 * Math.sin(b)]], 10);
  }
};

/** flat water ring (drawn top-down) on a 600 x 600 canvas; t in 0..1 */
export const fxRing = (p: Pen, t: number) => {
  // thin light water rings (white crest, pale blue trailing rings), thinning as they spread
  const g = p.g;
  for (let k = 0; k < 3; k++) {
    const u = t - k * 0.22;
    if (u <= 0 || u >= 1) continue;
    g.beginPath(); g.ellipse(300, 300, 60 + 230 * u, 60 + 230 * u, 0, 0, Math.PI * 2);
    g.strokeStyle = k === 0 ? "#f6fcff" : "#cfe8fa"; g.lineWidth = 9 * (1 - u) + 3; g.stroke();
  }
};

/** text-free sign on a 700 x 520 canvas: "no marching in step on the bridge". A bridge (deck + arch + piers), four
 *  identical pairs of marching legs in the same stride (in step), a bold red X over all of it. */
export const fxSign = (p: Pen) => {
  const g = p.g, RED = "#d42f2f";
  p.poly(rrect(14, 14, 686, 506, 40), "#f6ecd2", 0);
  p.poly(rrect(14, 14, 686, 506, 40), null, 14);
  // bridge: deck, stone arch underneath, two piers
  p.poly(rrect(70, 352, 630, 384, 8), "#8a5a3a", 9);
  g.beginPath(); g.moveTo(112, 470); g.quadraticCurveTo(350, 300, 588, 470);
  g.strokeStyle = INK; g.lineWidth = 16; g.lineCap = "round"; g.stroke();
  for (const x of [88, 612]) p.poly(rrect(x - 16, 384, x + 16, 470, 4), "#8a5a3a", 9);
  // four identical soldiers' legs mid-stride: same leg forward on every one = in step
  for (const x of [150, 278, 406, 534]) {
    p.poly(rrect(x - 30, 150, x + 30, 214, 14), "#357650", 9);                  // coat hem
    p.stroke([[x - 8, 210], [x + 34, 262], [x + 46, 338]], 15, INK);           // front leg
    p.stroke([[x + 6, 210], [x - 12, 274], [x - 36, 336]], 15, INK);           // back leg
    p.poly(rrect(x + 30, 330, x + 74, 350, 9), INK, 0);                          // boots point forward
    p.poly(rrect(x - 52, 328, x - 8, 348, 9), INK, 0);
  }
  // big red X
  for (const [a, b] of [[[96, 70], [604, 452]], [[604, 70], [96, 452]]] as [[number, number], [number, number]][]) {
    p.stroke([a, b], 58, "#ffffff");
    p.stroke([a, b], 42, RED);
  }
};

/** soft cartoon cloud on a 600 x 300 canvas */
export const fxCloud = (p: Pen, seed: number) => {
  const blobs: [number, number, number][] = [[150, 190, 80], [250, 150, 105], [360, 160, 95], [450, 195, 70], [300, 210, 90]];
  for (const [x, y, r] of blobs) p.ell(x + ((seed * 37) % 20) - 10, y, r, r * 0.8, "#ffffff", 0);
  p.ell(300, 235, 230, 40, "#ffffff", 0);
};

/** cast shadow on a 128 x 256 canvas: dark soft contact pool at the feet (y 205) and a softer tail that runs up the
 *  canvas = away from the sun, fading with distance; multiply colour (sRGB-encoded linear ratio), white = no change */
export const fxShadow = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 256);
  g.save(); g.filter = "blur(9px)";
  const lg = g.createLinearGradient(0, 205, 0, 22);
  lg.addColorStop(0, mix(col, WHITE, 0.08)); lg.addColorStop(0.55, mix(col, WHITE, 0.3)); lg.addColorStop(1, mix(col, WHITE, 0.85));
  g.fillStyle = lg;
  g.beginPath(); g.moveTo(40, 205); g.bezierCurveTo(36, 120, 46, 50, 64, 30); g.bezierCurveTo(82, 50, 92, 120, 88, 205); g.closePath(); g.fill();
  g.fillStyle = col; g.beginPath(); g.ellipse(64, 205, 30, 17, 0, 0, Math.PI * 2); g.fill();
  g.restore();
};

/** tight contact shadow right under the feet on a 128 x 128 canvas: dark core, short fall-off (multiply colour) */
export const fxContact = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.32, 0.02], [0.5, 0.22], [0.66, 0.58], [0.82, 0.88], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};

/** floating wooden plank, side-on, on a 320 x 110 canvas */
export const fxPlank = (p: Pen) => {
  p.poly(rrect(14, 30, 306, 78, 10), "#a8744a", 9);
  p.line([[40, 46], [150, 44], [270, 50]], "#7d5234", 4);
  p.line([[60, 62], [200, 64], [284, 60]], "#7d5234", 4);
  p.dot(36, 54, 5, INK); p.dot(284, 54, 5, INK);
};

/** floating marching drum (no text) on a 260 x 240 canvas: white shell, red hoops, ink zig-zag cord */
export const fxDrum = (p: Pen) => {
  p.poly(rrect(40, 70, 220, 190, 16), "#f1ece0", 9);
  p.poly(rrect(32, 58, 228, 86, 12), "#c9373a", 8);
  p.poly(rrect(32, 176, 228, 204, 12), "#c9373a", 8);
  p.line([[52, 88], [82, 172], [112, 88], [142, 172], [172, 88], [202, 172]], INK, 6);
  p.ell(130, 58, 98, 18, "#f7f3ea", 8);
};

/** soft ground contact blob on a 128 x 128 canvas, multiply colour (sRGB-encoded linear ratio) in the centre */
export const fxBlob = (p: Pen, col: string) => {
  const g = p.g;
  g.fillStyle = WHITE; g.fillRect(0, 0, 128, 128);
  // soft contact shadow: flat core, then a long smooth (roughly gaussian) fall-off to white = no change
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, k] of [[0, 0], [0.5, 0.04], [0.64, 0.18], [0.76, 0.42], [0.87, 0.72], [0.95, 0.92], [1, 1]] as const) gr.addColorStop(r, mix(col, WHITE, k));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
};


// ---------------- Phantom Barber props + effects ----------------
const STEEL = "#cfd6de", HANDLE = "#d23b3b";
/** barber scissors: pivot at (x, y), blades pointing up (rotated by `ang` radians), open 0 (shut) .. 1 */
export const drawScissors = (p: Pen, x: number, y: number, u: number, open: number, ang = 0) => {
  const o = 0.06 + 0.32 * clamp(open, 0, 1);
  for (const s of [-1, 1]) {
    const a = ang + s * o, R = (pts: P2[]) => rotPts(pts, a, x, y);
    p.poly(R([[x - 5 * u, y + 4 * u], [x - 3 * u, y - 52 * u], [x + 1 * u, y - 60 * u], [x + 5 * u, y + 2 * u]]), STEEL, 2 * u);
    p.stroke(R([[x, y + 2 * u], [x, y + 14 * u]]), 4 * u, STEEL);
    const [hx, hy] = R([[x, y + 22 * u]])[0];
    p.arc(hx, hy, 9 * u, 8 * u, 0, 360, 6.5 * u, INK);
    p.arc(hx, hy, 9 * u, 8 * u, 0, 360, 3.4 * u, HANDLE);
  }
  p.dot(x, y, 2.5 * u, "#8a929c");
};
export const fxScissors = (p: Pen, open: number) => drawScissors(p, 150, 190, 2.4, open, 0);
const HAIRS = ["#6b4a2a", "#c99a4a", "#2a201a", "#a0522d", "#3a2a1c", "#d8b26a"];
/** a tied bundle of locks of hair */
export const drawBundle = (p: Pen, x: number, y: number, u: number) => {
  const sv = p.ol; p.ol = 1.6 * u;
  HAIRS.forEach((c, i) => {
    const dx = (i - 2.5) * 5 * u, w = 4 * u * (i % 2 ? 1 : -1);
    const up: P2[] = [], dn: P2[] = [];
    for (let k = 0; k <= 8; k++) { up.push([x + dx * (0.4 + 0.15 * k) + w * Math.sin(k * 1.3 + i), y - k * 6 * u]); dn.push([x + dx * (0.4 + 0.12 * k) + w * Math.sin(k * 1.5 + i), y + k * 4.5 * u]); }
    p.line(up, c, 7 * u, true); p.line(dn, c, 7 * u, true);
  });
  p.ol = sv;
  p.poly(rrect(x - 12 * u, y - 4 * u, x + 12 * u, y + 4 * u, 2 * u), "#e9dcc0", 2 * u);
};
/** reward poster: a drawn masked head, scissors, and three bank notes (no text) */
export const drawPoster = (p: Pen, x: number, y: number, u: number) => {
  p.poly(rrect(x - 52 * u, y - 46 * u, x + 52 * u, y + 46 * u, 2 * u), "#f4efe0", 2.6 * u);
  p.ell(x - 20 * u, y - 14 * u, 16 * u, 15 * u, "#3a3d4a", 2 * u);
  p.poly([[x - 36 * u, y - 18 * u], [x - 4 * u, y - 19 * u], [x - 4 * u, y - 11 * u], [x - 36 * u, y - 10 * u]], "#111118", 0);
  for (const s of [-1, 1]) p.ell(x - 20 * u + s * 6 * u, y - 14 * u, 3 * u, 2.6 * u, "#f4f1ea", 0);
  drawScissors(p, x + 24 * u, y - 4 * u, 0.42 * u, 0.7, 0.4);
  for (let i = 0; i < 3; i++) {
    const by = y + 22 * u + i * 3 * u, bx = x - 30 * u + i * 4 * u;
    p.poly(rrect(bx, by - 8 * u, bx + 54 * u, by + 8 * u, 1.5 * u), "#9cc48a", 1.8 * u);
    p.ell(bx + 27 * u, by, 7 * u, 5.5 * u, "#6f9a5e", 1.4 * u);
  }
};
/** a lock of hair falling, 160 x 240 */
export const fxLock = (p: Pen, col: string) => {
  p.line([[80, 20], [110, 70], [60, 120], [100, 175], [70, 220]], col, 26, true);
  p.stroke([[86, 40], [104, 72], [70, 116]], 4, mul(col, [0.7, 0.7, 0.75]));
};
/** shoe print pressed into sand, seen from above, 200 x 400, toe up */
export const fxFootprint = (p: Pen) => {
  const c = "#7d6040";
  const sole: P2[] = [...ellPts(100, 120, 72, 105, 180, 360), [168, 200], [150, 250], [150, 330], ...ellPts(100, 330, 52, 62, 0, 180), [50, 330], [56, 250], [32, 160]];
  p.poly(sole, c, 6);
  p.clip(sole, () => { for (let i = 0; i < 12; i++) p.stroke([[20, 40 + i * 28], [180, 40 + i * 28]], 6, "#5e4730"); });
};
/** bloodhound, side view facing right, 600 x 400 (paws on y ~385). mode 0 = walking nose down, 1 = sitting dazed */
export const fxDog = (p: Pen, mode: 0 | 1, ph = 0) => {
  const BR = "#b0703f", DK = "#6e3f22", two = Math.PI * 2;
  if (mode === 0) {
    for (const [x, o] of [[180, 0], [220, 0.5], [370, 0.25], [410, 0.75]] as const) {
      const sw = 22 * Math.sin(two * (ph + o));
      p.stroke([[x, 230], [x + sw, 380]], 26, INK); p.stroke([[x, 230], [x + sw, 380]], 15, x === 220 || x === 410 ? mul(BR, [0.85, 0.85, 0.9]) : BR);
    }
    const ty = 120 + 10 * Math.sin(two * ph * 2);
    p.stroke([[110, 190], [60, ty]], 24, INK); p.stroke([[110, 190], [60, ty]], 13, BR);
    p.ell(290, 215, 175, 62, BR, 10);
    p.poly([[420, 200], [470, 250], [452, 290], [400, 240]], BR, 9);
    p.ell(480, 285, 58, 46, BR, 9, 0, 360, 35);
    p.poly([[505, 300], [560, 345], [530, 372], [490, 330]], BR, 9);
    p.dot(556, 352, 14);
    p.ell(450, 305, 26, 62, DK, 8, 0, 360, -15);
    p.stroke([[488, 266], [508, 272]], 6);
    return;
  }
  p.stroke([[330, 280], [320, 382]], 28, INK); p.stroke([[330, 280], [320, 382]], 17, BR);
  p.stroke([[372, 280], [380, 382]], 28, INK); p.stroke([[372, 280], [380, 382]], 17, BR);
  p.ell(250, 330, 120, 58, BR, 10);
  p.ell(330, 240, 80, 110, BR, 10, 0, 360, 20);
  p.stroke([[140, 360], [80, 375]], 24, INK); p.stroke([[140, 360], [80, 375]], 13, BR);
  p.ell(390, 120, 60, 52, BR, 9, 0, 360, -15);
  p.poly([[420, 130], [485, 150], [470, 190], [415, 170]], BR, 9);
  p.dot(484, 160, 13);
  p.ell(352, 160, 26, 66, DK, 8, 0, 360, 10);
  const sp: P2[] = [];
  for (let t = 1; t < 15; t++) sp.push([410 + Math.cos(t * 0.9) * t * 0.9, 105 + Math.sin(t * 0.9) * t * 0.9]);
  p.stroke(sp, 4);
};
/** polygraph paper strip with calm traces scrolling left, 800 x 300; t = seconds */
export const fxGraph = (p: Pen, t: number) => {
  p.poly(rrect(10, 20, 790, 280, 6), "#f4efe0", 8);
  for (let x = 30; x < 780; x += 40) p.stroke([[x, 30], [x, 270]], 2, "#e2cfc0");
  for (const [y0, amp, col] of [[90, 14, "#2a3a8a"], [170, 10, "#a8322e"], [235, 8, "#2a6a3a"]] as const) {
    const pts: P2[] = [];
    for (let x = 30; x <= 690; x += 6) pts.push([x, y0 + amp * Math.sin((x + t * 160) * 0.05) + 0.4 * amp * Math.sin((x + t * 160) * 0.13)]);
    p.stroke(pts, 5, col);
    const [ex, ey] = pts[pts.length - 1];
    p.stroke([[ex, ey], [760, ey - 50]], 4, INK);
  }
};
/** hanging shop sign: scissors (open) or a crescent moon (shut), 400 x 300 */
export const fxShopSign = (p: Pen, shut: boolean) => {
  p.stroke([[110, 0], [110, 50]], 8); p.stroke([[290, 0], [290, 50]], 8);
  p.poly(rrect(30, 50, 370, 290, 24), shut ? "#2f3a66" : "#f2e3bf", 10);
  if (!shut) drawScissors(p, 200, 190, 1.5, 0.75, 0);
  else {
    p.poly(ellPts(190, 170, 72, 72), "#f6e9a8", 8);
    p.poly(ellPts(225, 150, 62, 62), "#2f3a66", 0);
    for (const [x, y] of [[300, 110], [280, 230], [110, 240]] as const) p.ell(x, y, 9, 9, "#f6e9a8", 4);
  }
};
/** whatever `draw` paints, as one flat dark silhouette (a shadow on a wall) */
export const silhouette = (p: Pen, draw: (p: Pen) => void, col = "rgba(10,12,34,0.72)") => {
  draw(p);
  const g = p.g;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = col; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore();
};
/** people in bed seen from the side: pillow, head(s), blanket up to the chin (or the waist when sitting up).
 *  1000 x 560 canvas, mattress top at y 548, pillow end to the left. */
export type Sleeper = { o: Outfit; expr: Expr; blink?: number; seed?: number };
export const fxBed = (p: Pen, who: Sleeper[], blanket: string, sit = false, light = DEF_LIGHT) => {
  const g = p.g, s = 0.55;
  p.poly(rrect(40, sit ? 330 : 400, sit ? 520 : 420, sit ? 470 : 520, 50), "#eef0f4", 9);
  let chinY = 0;
  who.forEach((w, i) => {
    const Bd = BUILD[w.o.build ?? "adult"], H = headBlob(w.seed ?? 3, Bd.a, 0), HH = 2 * H.b;
    const chin = 975 - Bd.legs * HH - Bd.torso * HH, hc = chin - H.b;
    const hx = (sit ? 200 : 190) + i * (sit ? 220 : 150), hy = (sit ? 250 : 385) - i * (sit ? 0 : 8);
    g.save(); g.translate(hx - 300 * s, hy - hc * s); g.scale(s, s);
    bodyFront(new Pen(g), w.o, { mode: "stand", expr: w.expr, blink: w.blink ?? 0, light, seed: w.seed ?? 3 });
    g.restore();
    chinY = Math.max(chinY, hy + (chin - hc) * s + (sit ? Bd.torso * HH * s * 0.75 : -2));
  });
  const top = chinY, x0 = sit ? 70 : 150;
  const pts: P2[] = [[x0, 548], [x0, top + 8], [300, top - 6], [560, top + 10], [760, top - 18], [960, top + 10], [990, 548]];
  p.poly(pts, blanket, 10);
  p.clip(pts, () => { for (let x = 120; x < 1000; x += 90) p.stroke([[x, top - 40], [x + 30, 560]], 10, mul(blanket, [0.82, 0.82, 0.88])); });
  p.poly(pts, null, 10);
};

// ---------------- The Town That Moved (Hibbing 1919) extras ----------------
/** a money sack tied at the neck, with a dollar sign */
export const drawSack = (p: Pen, x: number, y: number, u: number) => {
  p.poly([[x - 8 * u, y - 20 * u], [x + 8 * u, y - 20 * u], [x + 30 * u, y + 6 * u], [x + 26 * u, y + 34 * u], [x, y + 42 * u], [x - 26 * u, y + 34 * u], [x - 30 * u, y + 6 * u]], "#d8b77a", 2.6 * u);
  p.poly(rrect(x - 10 * u, y - 24 * u, x + 10 * u, y - 16 * u, 3 * u), "#8a5a34", 1.8 * u);
  p.stroke([[x + 8 * u, y + 2 * u], [x - 6 * u, y + 2 * u], [x - 8 * u, y + 12 * u], [x + 8 * u, y + 16 * u], [x + 6 * u, y + 26 * u], [x - 8 * u, y + 26 * u]], 3.4 * u, "#2f6a43");
  p.stroke([[x, y - 4 * u], [x, y + 32 * u]], 2.6 * u, "#2f6a43");
};
/** a lump of red iron ore with two glints */
export const drawOre = (p: Pen, x: number, y: number, u: number) => {
  p.poly([[x - 24 * u, y + 6 * u], [x - 16 * u, y - 16 * u], [x + 4 * u, y - 22 * u], [x + 24 * u, y - 10 * u], [x + 26 * u, y + 10 * u], [x + 8 * u, y + 20 * u], [x - 14 * u, y + 18 * u]], "#a8452f", 2.6 * u);
  p.poly([[x - 12 * u, y - 8 * u], [x + 2 * u, y - 14 * u], [x + 10 * u, y - 4 * u], [x - 4 * u, y + 2 * u]], "#c96a4a", 0);
  for (const [gx, gy, r] of [[x + 12 * u, y - 4 * u, 6 * u], [x - 10 * u, y + 8 * u, 4 * u]] as const) {
    p.stroke([[gx - r, gy], [gx + r, gy]], 1.6 * u, "#fff6c8"); p.stroke([[gx, gy - r], [gx, gy + r]], 1.6 * u, "#fff6c8");
  }
};
/** draft horse in harness, side view facing right, 800 x 600 (hooves on y ~585); ph = walk phase 0..1, pull = lean */
export const fxHorse = (p: Pen, ph: number, coat = "#9a6236", pull = 1) => {
  const DK = mul(coat, [0.72, 0.72, 0.78]), MANE = "#3a2a1c", HAR = "#2a201a", two = Math.PI * 2, bob = 6 * Math.sin(two * ph * 2);
  const legs: [number, number, boolean][] = [[230, 0, false], [560, 0.5, false], [270, 0.5, true], [600, 0, true]];
  for (const [x, o, near] of legs) {
    const sw = 34 * Math.sin(two * (ph + o)), lift = Math.max(0, Math.sin(two * (ph + o))) * 26;
    const pts: P2[] = [[x, 330 + bob], [x + sw * 0.4, 460 - lift * 0.4], [x + sw, 575 - lift]];
    p.stroke(pts, 50, INK); p.stroke(pts, 34, near ? coat : DK);
    p.poly(rrect(x + sw - 26, 560 - lift, x + sw + 26, 590 - lift, 6), "#f0e6d0", 7);
  }
  const tail: P2[] = [[150, 270 + bob], [105, 330 + bob], [112, 420 + bob]];
  p.stroke(tail, 44, INK); p.stroke(tail, 30, MANE);
  p.ell(420, 300 + bob, 270, 115, coat, 12);
  p.poly([[600, 240 + bob], [690, 110 + bob], [745, 140 + bob], [700, 300 + bob]], coat, 11);
  p.ell(735, 145 + bob, 70, 44, coat, 11, 0, 360, 35);
  p.poly([[745, 160 + bob], [800, 215 + bob], [770, 238 + bob], [725, 190 + bob]], coat, 10);
  p.ell(682, 92 + bob, 14, 30, coat, 8, 0, 360, -20);
  p.dot(742, 128 + bob, 9);
  const mane: P2[] = [[600, 225 + bob], [650, 140 + bob], [690, 95 + bob]];
  p.stroke(mane, 40, INK); p.stroke(mane, 26, MANE);
  p.ell(640, 250 + bob, 60, 90, "#c9a46a", 10, 0, 360, -30); // collar
  p.ell(640, 250 + bob, 32, 58, coat, 6, 0, 360, -30);
  p.band([[600, 300 + bob], [470, 285 + bob], [300, 290 + bob]], HAR, 16, 4);
  p.band([[300, 250 + bob], [300, 400 + bob]], HAR, 14, 4);
  p.band([[690, 160 + bob], [770, 150 + bob]], HAR, 10, 3);
  void pull;
};
/** wheeled suitcase trailing to the LEFT of its owner, 400 x 400 (ground at y 390). broken = one wheel gone, dragging */
export const fxSuitcase = (p: Pen, broken: boolean) => {
  const g = p.g;
  g.save(); g.translate(70, broken ? 392 : 360); g.rotate(-0.42 + (broken ? -0.12 : 0));
  p.poly(rrect(0, -240, 150, 0, 18), "#c0453c", 9);
  p.poly(rrect(10, -228, 140, -12, 12), null, 4);
  for (const x of [45, 105]) p.stroke([[x, -236], [x, -4]], 8, "#8a2f28");
  p.band([[150, -230], [300, -230]], "#5a5d66", 10, 3, "round");
  p.band([[300, -230], [300, -250]], "#2a201a", 16, 3, "round");
  g.restore();
  if (!broken) { p.ell(70, 370, 20, 20, "#2a201a", 6); p.ell(70, 370, 7, 7, "#8d949c", 0); }
};
/** the lost wheel, 120 x 120 */
export const fxWheel = (p: Pen) => { p.ell(60, 60, 44, 44, "#2a201a", 8); p.ell(60, 60, 15, 15, "#8d949c", 0); };
/** two-man crosscut saw, 1000 x 200 */
export const fxSaw = (p: Pen) => {
  const pts: P2[] = [[120, 60], [880, 60], [860, 130]];
  for (let x = 860; x >= 140; x -= 24) pts.push([x, 130], [x - 12, 158]);
  pts.push([140, 130]);
  p.poly(pts, "#cfd6de", 7);
  p.stroke([[130, 80], [870, 80]], 4, "#9aa3ad");
  for (const x of [70, 930]) { p.poly(rrect(x - 26, 30, x + 26, 170, 14), "#8a5a34", 8); }
};
/** four-point glint, 200 x 200; t 0..1 pulses */
export const fxSparkle = (p: Pen, t: number) => {
  const k = 0.55 + 0.45 * Math.sin(t * Math.PI * 2), r = 90 * k, w = 18 * k;
  p.poly([[100, 100 - r], [100 + w, 100 - w], [100 + r, 100], [100 + w, 100 + w], [100, 100 + r], [100 - w, 100 + w], [100 - r, 100], [100 - w, 100 - w]], "#fff6c8", 5);
};
/** coal smoke puff, 300 x 300; t 0..1 */
export const fxSmoke = (p: Pen, t: number) => {
  for (let i = 0; i < 5; i++) {
    const a = rad(150 + i * 60), d = 30 + 50 * t, r = (40 + 18 * (i % 2)) * (0.7 + 0.5 * t);
    const c = Math.round(80 + 90 * t);
    p.ell(150 + d * Math.cos(a), 150 + d * 0.7 * Math.sin(a), r, r * 0.85, `rgba(${c},${c},${c + 8},${(0.95 - 0.8 * t).toFixed(3)})`, 0);
  }
};
/** the saw cut down a facade, 40 x 512 (drawn from the top) */
export const fxCut = (p: Pen) => {
  const pts: P2[] = [];
  for (let y = 0; y <= 512; y += 32) pts.push([20 + (y % 64 ? 7 : -7), y]);
  for (let y = 512; y >= 0; y -= 32) pts.push([20 + (y % 64 ? 2 : -2), y]);
  p.poly(pts, "#120c0a", 0);
};
/** sweat drops / speed puffs: three droplets, 200 x 200 */
export const fxSweat = (p: Pen) => {
  for (const [x, y, r] of [[60, 70, 18], [120, 40, 14], [150, 110, 12]] as const) p.poly([[x, y - r * 1.8], [x + r, y], ...ellPts(x, y, r, r, 0, 180)], "#9fd4f2", 5);
};
/** scrape marks behind a dragged load: short horizontal dashes, 300 x 120 */
export const fxScrape = (p: Pen) => { for (const [y, x0, x1] of [[30, 20, 240], [60, 60, 290], [92, 10, 200]] as const) p.stroke([[x0, y], [x1, y]], 9, "rgba(90,60,40,0.75)"); };

// ---------------- Pisa extras ----------------
/** a war banner on a pole, 400 x 700 (pole foot at the bottom centre-left x 60). kind: pisa = red, white cross with
 *  ball ends; genoa = white, red cross; lucca = white over red; florence = white, red lily. wave 0..1 ripples the cloth */
export const fxBanner = (p: Pen, kind: "pisa" | "genoa" | "lucca" | "florence", wave: number) => {
  p.line([[60, 690], [60, 40]], "#8a5a34", 16);
  p.ell(60, 34, 16, 16, "#d9a441", 6);
  const w = (x: number, y: number): P2 => [x, y + 14 * Math.sin((x / 340) * Math.PI * 2 + wave * Math.PI * 2) * (x - 60) / 300];
  const cloth = (x0: number, y0: number, x1: number, y1: number): P2[] => {
    const pts: P2[] = [];
    for (let i = 0; i <= 12; i++) pts.push(w(x0 + ((x1 - x0) * i) / 12, y0));
    for (let i = 12; i >= 0; i--) pts.push(w(x0 + ((x1 - x0) * i) / 12, y1));
    return pts;
  };
  const RED = "#c8323a", WH = "#f4f0e6";
  const field = cloth(68, 60, 380, 300);
  p.poly(field, kind === "pisa" ? RED : WH, 0);
  p.clip(field, () => {
    if (kind === "lucca") p.poly(cloth(68, 180, 380, 300), RED, 0);
    if (kind === "genoa") { p.poly(cloth(68, 156, 380, 204), RED, 0); p.poly([w(196, 60), w(250, 60), w(250, 300), w(196, 300)], RED, 0); }
    if (kind === "pisa") {
      p.poly(cloth(120, 166, 330, 196), WH, 0); p.poly([w(210, 80), w(240, 80), w(240, 282), w(210, 282)], WH, 0);
      for (const [x, y] of [[118, 181], [332, 181], [225, 78], [225, 284]] as const) { const q = w(x, y); for (const [dx, dy] of [[-12, 0], [12, 0], [0, -12], [0, 12]]) p.dot(q[0] + dx, q[1] + dy, 8, WH); }
    }
    if (kind === "florence") {
      const c = w(224, 180), [cx, cy] = c;
      p.poly([[cx, cy - 80], [cx + 22, cy - 20], [cx + 10, cy + 40], [cx - 10, cy + 40], [cx - 22, cy - 20]], RED, 0);
      for (const s of [-1, 1]) p.poly([[cx + s * 14, cy - 4], [cx + s * 70, cy - 60], [cx + s * 74, cy - 8], [cx + s * 26, cy + 34]], RED, 0);
      p.poly(rrect(cx - 50, cy + 30, cx + 50, cy + 50, 6), RED, 0);
      for (const s of [-1, 1]) p.poly([[cx + s * 14, cy + 50], [cx + s * 56, cy + 96], [cx + s * 20, cy + 80]], RED, 0);
    }
  });
  p.poly(field, null, 9);
};
/** a painted wooden board with big text (years, "3 m", "45 cm"), 600 x 300 */
export const fxBoard = (p: Pen, text: string, bg = "#f2e3bf", fg = "#8c2f2a") => {
  p.poly(rrect(14, 14, 586, 286, 26), bg, 12);
  p.poly(rrect(30, 30, 570, 270, 18), null, 4);
  const g = p.g;
  let s = 190;
  g.font = `${s}px 'Luckiest Guy', 'Arial Black', sans-serif`;
  while (g.measureText(text).width > 500 && s > 20) { s *= 0.92; g.font = `${s}px 'Luckiest Guy', 'Arial Black', sans-serif`; }
  g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 14; g.strokeStyle = INK; g.lineJoin = "round"; g.strokeText(text, 300, 166);
  g.fillStyle = fg; g.fillText(text, 300, 166);
};
/** a cartoon banana standing up, curving to the right like the tower, 400 x 1000 */
export const fxBanana = (p: Pen) => {
  const L: P2[] = [], R: P2[] = [];
  for (let i = 0; i <= 20; i++) {
    const v = i / 20, y = 940 - 860 * v, x = 150 + 150 * Math.sin(v * 2.2) * 0.9, hw = 80 * Math.sin(Math.PI * (0.06 + 0.88 * v)) + 8;
    L.push([x - hw, y]); R.push([x + hw * 0.85, y]);
  }
  const body = [...L, ...R.reverse()];
  p.poly(body, "#f6d23e", 12);
  p.clip(body, () => { for (const [x, y] of L) p.dot(x + 150, y, 60, "rgba(220,160,30,0.35)"); });
  p.poly(rrect(118, 920, 182, 975, 14), "#5a3b2a", 10);
  const top = L[L.length - 1];
  p.poly(rrect(top[0] + 50, 50, top[0] + 100, 96, 12), "#4d6b2a", 10);
  for (const v of [0.35, 0.6]) { const i = Math.round(v * 20); p.stroke([L[i], [L[i][0] + 50, L[i][1] - 30]], 5, "rgba(120,90,20,0.6)"); }
};
/** water drops falling, 200 x 300; t 0..1 loops */
export const fxDrops = (p: Pen, t: number) => {
  for (const [x, o] of [[50, 0], [110, 0.45], [160, 0.75]] as const) {
    const u = (t + o) % 1, y = 20 + 250 * u * u, r = 13;
    p.poly([[x, y - r * 1.9], [x + r, y], ...ellPts(x, y, r, r, 0, 180)], "#8fc8ef", 5);
  }
};
/** brown soil chunks spat out of the drill pipe, 300 x 300; t 0..1 */
export const fxSoil = (p: Pen, t: number) => {
  for (let i = 0; i < 6; i++) {
    const u = (t + i / 6) % 1, x = 40 + 220 * u, y = 80 + 180 * u * u - 60 * u, r = 16 + 6 * (i % 3);
    p.ell(x, y, r, r * 0.8, ["#7a5534", "#8f6a44", "#5e3f28"][i % 3], 5);
  }
};
/** grey concrete gushing from a hose nozzle, 300 x 300; t 0..1 */
export const fxConcrete = (p: Pen, t: number) => {
  for (let i = 0; i < 7; i++) {
    const u = (t + i / 7) % 1, x = 30 + 200 * u, y = 60 + 160 * u * u, r = 22 + 8 * Math.sin(i * 2.1);
    p.ell(x, y, r, r * 0.75, i % 2 ? "#9a9aa2" : "#b4b4ba", 6);
  }
};
/** quake jolt lines around something, 600 x 600 */
export const fxJolt = (p: Pen) => {
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = 300 + s * (190 + i * 40), y0 = 200 + i * 40;
    p.stroke([[x, y0], [x + s * 18, y0 + 40], [x - s * 6, y0 + 80], [x + s * 18, y0 + 120]], 10);
  }
};
/** a fat arrow pointing left, 400 x 200 */
export const fxArrow = (p: Pen) => {
  p.poly([[20, 100], [150, 15], [150, 65], [380, 65], [380, 135], [150, 135], [150, 185]], "#ffd23e", 12);
};
