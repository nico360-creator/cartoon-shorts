// Round-head stickman for weird-history videos (flat 2D SVG). Feet at (x, y). Pure function of props + frame.
import React from "react";

export const INK = "#1d1b22";
const SKIN = "#fdf0e2";

export type Arm = [number, number]; // [shoulder angle from straight-down, outward +], elbow bend (deg)
export type PoseName =
  | "stand" | "wave" | "pointR" | "pointL" | "armsUp" | "sign" | "baby" | "hips" | "shrug" | "reachR"
  | "scared" | "holdR" | "walk" | "sit" | "row" | "phone" | "feed" | "salute" | "hug";
export type Expr = "neutral" | "happy" | "sad" | "angry" | "surprised" | "worried" | "suspicious" | "calm" | "pain";

export type Look = {
  height?: number; // 1 = adult medium (~300 px), 1.12 tall, 0.85 short, 0.6 child
  hair?: "bun" | "short" | "bald" | "long" | "bob" | "side" | "curly" | "pigtails" | "slick" | "none";
  hairColor?: string;
  beard?: "full" | "mustache" | "walrus" | "goatee" | "sideburns" | "stubble";
  beardColor?: string;
  glasses?: boolean;
  hat?: "captain" | "officer" | "gaucho" | "bowler" | "flatcap" | "tophat" | "stewardess" | "nurse" | "wimple"
    | "bigHat" | "headscarf" | "sailor" | "naval" | "cloche" | "fedora";
  hatColor?: string;
  outfit?: Outfit;
  cheeks?: boolean;
};
export type Outfit = {
  top?: string; // torso colour (none = bare stick)
  long?: boolean; // coat/top reaches thigh
  sleeves?: string | null;
  skirt?: string; // long skirt / dress colour (covers legs)
  trousers?: string;
  apron?: string;
  collar?: string;
  buttons?: string;
  belt?: string;
  tie?: string;
  cross?: boolean; // red cross on chest/apron
  braid?: boolean; // gold cuff stripes
  soot?: boolean;
  shawl?: string;
  stripe?: string; // sweater stripe
  shoes?: string;
};

export type StickProps = {
  x: number; y: number; s?: number; look: Look; pose?: PoseName | { la?: Arm; ra?: Arm; ll?: number; rl?: number };
  /** Hand targets in the character's own unscaled coords (feet = 0,0; head centre = 0,-268; +x = character's right
   *  before flip). Arms bend to reach them (2-bone IK), so hands really hold phones, ropes, trays, rails. */
  lh?: [number, number]; rh?: [number, number];
  /** Lean in degrees around the feet (+ = forward/right), and squash [sx, sy] around the feet (1 = none). */
  lean?: number; squash?: [number, number];
  expr?: Expr; talk?: boolean; frame: number; seed?: number; look_dir?: number; flip?: boolean;
  prop?: { kind: "sign" | "baby" | "toothbrush" | "bag" | "lantern" | "phone" | "tray" | "oar" | "book" | "bucket" | "clipboard" | "letter"; text?: string; hand?: "L" | "R"; size?: number };
  walk?: number; // walk cycle speed (0 = still)
  opacity?: number;
};

const POSES: Record<string, { la: Arm; ra: Arm; ll?: number; rl?: number }> = {
  stand: { la: [10, -6], ra: [10, -6] },
  wave: { la: [10, -6], ra: [150, 25] },
  pointR: { la: [12, -8], ra: [92, 0] },
  pointL: { la: [92, 0], ra: [12, -8] },
  armsUp: { la: [155, 12], ra: [155, 12] },
  sign: { la: [12, -8], ra: [150, 0] },
  baby: { la: [35, 95], ra: [35, 95] },
  hips: { la: [40, -110], ra: [40, -110] },
  shrug: { la: [55, 85], ra: [55, 85] },
  reachR: { la: [12, -8], ra: [70, -10] },
  scared: { la: [150, -130], ra: [150, -130] },
  holdR: { la: [12, -8], ra: [40, 70] },
  walk: { la: [10, -6], ra: [10, -6] },
  sit: { la: [25, 60], ra: [25, 60], ll: 80, rl: 80 },
  row: { la: [70, 30], ra: [70, 30], ll: 70, rl: 70 },
  phone: { la: [12, -8], ra: [30, 140] },
  feed: { la: [12, -8], ra: [65, 30] },
  salute: { la: [10, -6], ra: [120, 150] },
  hug: { la: [50, 80], ra: [50, 80] },
};

const rad = (d: number) => (d * Math.PI) / 180;

function hash(n: number) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }

export const Stickman: React.FC<StickProps> = (p) => {
  const L = p.look;
  const s = (p.s ?? 1) * (L.height ?? 1);
  const o = L.outfit ?? {};
  const f = p.frame;
  const seed = p.seed ?? 1;
  const pose = typeof p.pose === "object" ? { ...POSES.stand, ...p.pose } : POSES[p.pose ?? "stand"];
  // geometry (unscaled; group is scaled)
  const r = 36;
  const headY = -268, neckY = headY + r, shY = neckY + 12, hipY = -128, legL = 128, up = 58, fo = 56;
  const walkSp = p.walk ?? (p.pose === "walk" ? 1 : 0);
  const ph = walkSp ? Math.sin((f / 30) * Math.PI * 2 * 1.6 * walkSp) : 0;
  const bob = walkSp ? Math.abs(ph) * 6 : Math.sin((f + seed * 17) / 22) * 1.2;
  // arms
  let la = pose.la, ra = pose.ra;
  if (p.pose === "wave") ra = [150 + Math.sin(f / 4) * 14, 25];
  if (walkSp) { la = [10 - ph * 22, -10]; ra = [10 + ph * 22, -10]; }
  const arm = (side: number, a: Arm) => {
    // shoulders sit at the edges of the shirt/coat (torso top is ±30 wide), not on the centre line
    const sx = side * (o.top ? 27 : 6), sy = o.top ? shY + 2 : shY;
    const a1 = rad(a[0]), a2 = rad(a[0] + a[1]);
    const ex = sx + side * Math.sin(a1) * up, ey = sy + Math.cos(a1) * up;
    const hx = ex + side * Math.sin(a2) * fo, hy = ey + Math.cos(a2) * fo;
    return { sx, sy, ex, ey, hx, hy };
  };
  // IK: aim the hand at a target point, elbow bending down/outward
  const ik = (side: number, t: [number, number]): Arm => {
    const sx = side * (o.top ? 27 : 6), sy = o.top ? shY + 2 : shY;
    const dx = (t[0] - sx) * side, dy = t[1] - sy;
    const d = Math.max(4, Math.min(up + fo - 0.5, Math.hypot(dx, dy)));
    const th = Math.atan2(dx, dy);
    const al = Math.acos(Math.max(-1, Math.min(1, (up * up + d * d - fo * fo) / (2 * up * d))));
    const pick = (a0: number) => {
      const ex = Math.sin(a0) * up, ey = Math.cos(a0) * up;
      const hx = Math.sin(th) * d, hy = Math.cos(th) * d;
      const a2 = Math.atan2(hx - ex, hy - ey);
      return { a0, a1: a2 - a0, ey, ex };
    };
    const c1 = pick(th + al), c2 = pick(th - al);
    // prefer the elbow that sits lower; on a tie, the one further outward
    const c = Math.abs(c1.ey - c2.ey) > 4 ? (c1.ey > c2.ey ? c1 : c2) : (c1.ex > c2.ex ? c1 : c2);
    return [(c.a0 * 180) / Math.PI, (c.a1 * 180) / Math.PI];
  };
  if (p.lh) la = ik(-1, p.lh);
  if (p.rh) ra = ik(1, p.rh);
  const A = { L: arm(-1, la), R: arm(1, ra) };
  // legs
  const llA = pose.ll ?? 8, rlA = pose.rl ?? 8;
  const leg = (side: number, ang: number, sw: number) => {
    const a = rad(ang * side + sw);
    const kx = side * 5 + Math.sin(a) * legL * 0.5, ky = hipY + Math.cos(a) * legL * 0.5;
    const knee = p.pose === "sit" || p.pose === "row" ? -rad(85) * side : 0;
    const fx = kx + Math.sin(a + knee) * legL * 0.5, fy = ky + Math.cos(a + knee) * legL * 0.5;
    return { kx, ky, fx, fy };
  };
  const G = { L: leg(-1, llA, 0), R: leg(1, rlA, 0) };
  if (walkSp) { G.L = leg(-1, 6, ph * 0.45); G.R = leg(1, 6, -ph * 0.45); }
  const blink = (() => { const per = 45 + Math.floor(hash(seed) * 30); return (f + Math.floor(hash(seed + 3) * per)) % per < 4; })();
  const talkOpen = p.talk && Math.floor(f / 4 + seed) % 3 !== 0;
  const ld = (p.look_dir ?? 0) * 7;
  const expr = p.expr ?? "neutral";
  const sw = 7; // body line width
  const sleeveW = 22;
  const hc = L.hairColor ?? "#3a2a1e";
  const bc = L.beardColor ?? hc;

  const limb = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, w = sw, c = INK) => (
    <polyline points={`${x1},${y1} ${x2},${y2} ${x3},${y3}`} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  );
  const sleeve = (a: ReturnType<typeof arm>, full: boolean) => o.sleeves ? (
    <g>
      {limb(a.sx, a.sy, a.ex, a.ey, full ? a.ex + (a.hx - a.ex) * 0.8 : a.ex, full ? a.ey + (a.hy - a.ey) * 0.8 : a.ey, sleeveW + 8, INK)}
      {limb(a.sx, a.sy, a.ex, a.ey, full ? a.ex + (a.hx - a.ex) * 0.8 : a.ex, full ? a.ey + (a.hy - a.ey) * 0.8 : a.ey, sleeveW, o.sleeves)}
      {o.braid && full ? <circle cx={a.ex + (a.hx - a.ex) * 0.72} cy={a.ey + (a.hy - a.ey) * 0.72} r={9} fill="none" stroke="#e0b53a" strokeWidth={4} /> : null}
    </g>
  ) : null;
  const torsoTop = shY - 6, torsoBot = o.long ? hipY + 44 : hipY + 8;
  const torso = o.top ? `M${-30},${torsoTop} Q0,${torsoTop - 10} 30,${torsoTop} L${o.long ? 40 : 34},${torsoBot} L${o.long ? -40 : -34},${torsoBot} Z` : "";
  const skirtBot = -14;
  const skirt = o.skirt ? `M-30,${hipY - 20} L30,${hipY - 20} L${58 + (walkSp ? ph * 6 : 0)},${skirtBot} Q0,${skirtBot + 10} ${-58 + (walkSp ? ph * 6 : 0)},${skirtBot} Z` : "";

  const handR = A.R, handL = A.L;
  const propHand = p.prop?.hand === "L" ? handL : handR;

  const face = () => {
    const eyeY = headY - 4;
    const ex = 12;
    const eyes = blink ? (
      <g stroke={INK} strokeWidth={3.5} strokeLinecap="round">
        <line x1={-ex - 5 + ld} y1={eyeY} x2={-ex + 5 + ld} y2={eyeY} />
        <line x1={ex - 5 + ld} y1={eyeY} x2={ex + 5 + ld} y2={eyeY} />
      </g>
    ) : expr === "surprised" ? (
      <g fill={INK}><circle cx={-ex + ld} cy={eyeY} r={6} /><circle cx={ex + ld} cy={eyeY} r={6} /></g>
    ) : expr === "happy" ? (
      <g fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round">
        <path d={`M${-ex - 6 + ld},${eyeY + 2} Q${-ex + ld},${eyeY - 6} ${-ex + 6 + ld},${eyeY + 2}`} />
        <path d={`M${ex - 6 + ld},${eyeY + 2} Q${ex + ld},${eyeY - 6} ${ex + 6 + ld},${eyeY + 2}`} />
      </g>
    ) : expr === "suspicious" ? (
      <g fill={INK}><rect x={-ex - 6 + ld} y={eyeY - 2} width={12} height={5} rx={2} /><rect x={ex - 6 + ld} y={eyeY - 2} width={12} height={5} rx={2} /></g>
    ) : (
      <g fill={INK}><circle cx={-ex + ld} cy={eyeY} r={4.6} /><circle cx={ex + ld} cy={eyeY} r={4.6} /></g>
    );
    const by = eyeY - 13;
    const brows: Record<Expr, string> = {
      neutral: `M${-ex - 7},${by} L${-ex + 6},${by} M${ex - 6},${by} L${ex + 7},${by}`,
      calm: `M${-ex - 7},${by} L${-ex + 6},${by} M${ex - 6},${by} L${ex + 7},${by}`,
      happy: `M${-ex - 7},${by - 2} Q${-ex},${by - 7} ${-ex + 6},${by - 2} M${ex - 6},${by - 2} Q${ex},${by - 7} ${ex + 7},${by - 2}`,
      sad: `M${-ex - 7},${by + 3} L${-ex + 6},${by - 3} M${ex - 6},${by - 3} L${ex + 7},${by + 3}`,
      worried: `M${-ex - 7},${by + 2} L${-ex + 6},${by - 4} M${ex - 6},${by - 4} L${ex + 7},${by + 2}`,
      angry: `M${-ex - 7},${by - 4} L${-ex + 6},${by + 3} M${ex - 6},${by + 3} L${ex + 7},${by - 4}`,
      surprised: `M${-ex - 7},${by - 6} Q${-ex},${by - 11} ${-ex + 6},${by - 6} M${ex - 6},${by - 6} Q${ex},${by - 11} ${ex + 7},${by - 6}`,
      suspicious: `M${-ex - 7},${by + 1} L${-ex + 6},${by + 3} M${ex - 6},${by - 3} L${ex + 7},${by - 5}`,
      pain: `M${-ex - 7},${by - 2} L${-ex + 6},${by + 3} M${ex - 6},${by + 3} L${ex + 7},${by - 2}`,
    };
    const my = headY + 16;
    const mouth = talkOpen ? <ellipse cx={ld * 0.6} cy={my + 1} rx={8} ry={6} fill={INK} /> :
      expr === "happy" ? <path d={`M${-11 + ld * 0.6},${my - 2} Q${ld * 0.6},${my + 10} ${11 + ld * 0.6},${my - 2}`} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" /> :
      expr === "sad" || expr === "pain" ? <path d={`M${-10 + ld * 0.6},${my + 5} Q${ld * 0.6},${my - 4} ${10 + ld * 0.6},${my + 5}`} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" /> :
      expr === "surprised" ? <ellipse cx={ld * 0.6} cy={my + 2} rx={6} ry={8} fill={INK} /> :
      expr === "worried" ? <path d={`M${-10 + ld * 0.6},${my + 2} q5,-5 10,0 q5,5 10,0`} fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" /> :
      expr === "angry" ? <line x1={-9 + ld * 0.6} y1={my + 3} x2={9 + ld * 0.6} y2={my + 1} stroke={INK} strokeWidth={4} strokeLinecap="round" /> :
      <line x1={-8 + ld * 0.6} y1={my + 1} x2={8 + ld * 0.6} y2={my + 1} stroke={INK} strokeWidth={3.5} strokeLinecap="round" />;
    return (
      <g>
        {L.cheeks ? <g fill="#f4a3a3" opacity={0.55}><circle cx={-21 + ld} cy={headY + 9} r={6} /><circle cx={21 + ld} cy={headY + 9} r={6} /></g> : null}
        {eyes}
        <path d={brows[expr]} transform={`translate(${ld},0)`} fill="none" stroke={INK} strokeWidth={3.2} strokeLinecap="round" />
        {mouth}
      </g>
    );
  };

  const hairBack = () => {
    switch (L.hair) {
      case "bun": return <circle cx={0} cy={headY - r - 4} r={15} fill={hc} stroke={INK} strokeWidth={4} />;
      case "long": return <path d={`M${-r - 4},${headY - 6} Q${-r - 10},${headY + 46} ${-r + 6},${headY + 52} L${r - 6},${headY + 52} Q${r + 10},${headY + 46} ${r + 4},${headY - 6} Z`} fill={hc} stroke={INK} strokeWidth={4} />;
      case "bob": return <path d={`M${-r - 5},${headY - 8} L${-r - 6},${headY + 26} L${r + 6},${headY + 26} L${r + 5},${headY - 8} Z`} fill={hc} stroke={INK} strokeWidth={4} />;
      case "pigtails": return <g fill={hc} stroke={INK} strokeWidth={4}><ellipse cx={-r - 8} cy={headY + 12} rx={9} ry={18} /><ellipse cx={r + 8} cy={headY + 12} rx={9} ry={18} /></g>;
      default: return null;
    }
  };
  const hairFront = () => {
    const cap = (d: string) => <path d={d} fill={hc} stroke={INK} strokeWidth={4} strokeLinejoin="round" />;
    switch (L.hair) {
      case "bun": case "long": case "bob": case "pigtails":
        return cap(`M${-r + 1},${headY - 2} Q${-r + 2},${headY - r - 4} 0,${headY - r - 3} Q${r - 2},${headY - r - 4} ${r - 1},${headY - 2} Q${r * 0.4},${headY - r * 0.55} ${-2},${headY - r * 0.7} Q${-r * 0.5},${headY - r * 0.5} ${-r + 1},${headY - 2} Z`);
      case "short": return cap(`M${-r + 2},${headY - 8} Q0,${headY - r - 12} ${r - 2},${headY - 8} Q${r * 0.3},${headY - r * 0.75} ${-r + 2},${headY - 8} Z`);
      case "side": return cap(`M${-r + 1},${headY - 4} Q${-r * 0.2},${headY - r - 12} ${r - 1},${headY - 10} Q${r * 0.2},${headY - r * 0.55} ${-r * 0.3},${headY - r * 0.75} Q${-r * 0.7},${headY - r * 0.4} ${-r + 1},${headY - 4} Z`);
      case "slick": return cap(`M${-r + 1},${headY - 6} Q0,${headY - r - 8} ${r - 1},${headY - 6} L${r - 6},${headY - r * 0.55} Q0,${headY - r * 0.85} ${-r + 6},${headY - r * 0.55} Z`);
      case "curly": return <g fill={hc} stroke={INK} strokeWidth={3.5}>{[-28, -14, 0, 14, 28].map((dx, i) => <circle key={i} cx={dx} cy={headY - r + 4 + Math.abs(dx) * 0.25} r={11} />)}</g>;
      case "bald": return <path d={`M${-r + 2},${headY + 4} Q${-r - 4},${headY - 6} ${-r + 3},${headY - 12} M${r - 2},${headY + 4} Q${r + 4},${headY - 6} ${r - 3},${headY - 12}`} fill="none" stroke={hc} strokeWidth={6} strokeLinecap="round" />;
      default: return null;
    }
  };
  const beard = () => {
    const y0 = headY + 6;
    switch (L.beard) {
      case "full": return <path d={`M${-r + 1},${headY + 2} Q${-r},${headY + r + 26} 0,${headY + r + 30} Q${r},${headY + r + 26} ${r - 1},${headY + 2} Q${r * 0.5},${headY + 30} 0,${headY + 26} Q${-r * 0.5},${headY + 30} ${-r + 1},${headY + 2} Z`} fill={bc} stroke={INK} strokeWidth={3.5} />;
      case "mustache": return <path d={`M${-16},${y0 + 8} Q${-8},${y0} 0,${y0 + 5} Q8,${y0} 16,${y0 + 8} Q8,${y0 + 6} 0,${y0 + 9} Q${-8},${y0 + 6} ${-16},${y0 + 8} Z`} fill={bc} stroke={INK} strokeWidth={2.5} />;
      case "walrus": return <path d={`M${-20},${y0 + 14} Q${-12},${y0} 0,${y0 + 4} Q12,${y0} 20,${y0 + 14} Q8,${y0 + 10} 0,${y0 + 12} Q${-8},${y0 + 10} ${-20},${y0 + 14} Z`} fill={bc} stroke={INK} strokeWidth={2.5} />;
      case "goatee": return <path d={`M-8,${headY + 26} Q0,${headY + 46} 8,${headY + 26} Z`} fill={bc} stroke={INK} strokeWidth={3} />;
      case "sideburns": return <g fill={bc} stroke={INK} strokeWidth={3}><path d={`M${-r + 2},${headY - 6} L${-r + 10},${headY - 6} L${-r + 12},${headY + 20} L${-r + 5},${headY + 18} Z`} /><path d={`M${r - 2},${headY - 6} L${r - 10},${headY - 6} L${r - 12},${headY + 20} L${r - 5},${headY + 18} Z`} /></g>;
      case "stubble": return <g fill={INK} opacity={0.35}>{[-14, -6, 2, 10, -10, 6, -2, 14].map((dx, i) => <circle key={i} cx={dx} cy={headY + 22 + (i % 3) * 5} r={1.6} />)}</g>;
      default: return null;
    }
  };
  const hat = () => {
    const hcol = L.hatColor;
    const top = headY - r;
    switch (L.hat) {
      case "captain": case "officer": case "naval":
        return (
          <g stroke={INK} strokeWidth={4} strokeLinejoin="round">
            <path d={`M${-r - 6},${top + 14} Q0,${top - 8} ${r + 6},${top + 14} L${r},${top + 22} L${-r},${top + 22} Z`} fill={hcol ?? (L.hat === "naval" ? "#f3f3f3" : "#1f2a4a")} />
            <rect x={-r + 2} y={top + 16} width={2 * r - 4} height={10} fill="#1f2a4a" />
            <path d={`M${-r + 4},${top + 26} Q${-4},${top + 40} ${r - 2},${top + 28}`} fill="#121621" />
            <rect x={-r + 4} y={top + 17} width={2 * r - 8} height={4} fill="#e0b53a" stroke="none" />
            <ellipse cx={0} cy={top + 9} rx={8} ry={6} fill="#e0b53a" strokeWidth={2.5} />
          </g>
        );
      case "gaucho": return <g stroke={INK} strokeWidth={4}><ellipse cx={0} cy={top + 10} rx={r + 30} ry={8} fill={hcol ?? "#5b4630"} /><path d={`M${-r + 6},${top + 10} L${-r + 10},${top - 16} L${r - 10},${top - 16} L${r - 6},${top + 10} Z`} fill={hcol ?? "#5b4630"} /><rect x={-r + 8} y={top + 1} width={2 * r - 16} height={6} fill="#2b2118" stroke="none" /></g>;
      case "bowler": return <g stroke={INK} strokeWidth={4}><ellipse cx={0} cy={top + 10} rx={r + 10} ry={6} fill={hcol ?? "#2b2b30"} /><path d={`M${-r + 4},${top + 10} Q${-r + 2},${top - 28} 0,${top - 28} Q${r - 2},${top - 28} ${r - 4},${top + 10} Z`} fill={hcol ?? "#2b2b30"} /></g>;
      case "fedora": return <g stroke={INK} strokeWidth={4}><ellipse cx={0} cy={top + 10} rx={r + 16} ry={7} fill={hcol ?? "#6b5a48"} /><path d={`M${-r + 4},${top + 10} L${-r + 8},${top - 20} Q0,${top - 10} ${r - 8},${top - 20} L${r - 4},${top + 10} Z`} fill={hcol ?? "#6b5a48"} /><rect x={-r + 5} y={top + 1} width={2 * r - 10} height={6} fill="#2b2118" stroke="none" /></g>;
      case "flatcap": return <g stroke={INK} strokeWidth={4}><path d={`M${-r - 2},${top + 16} Q${-r},${top - 6} 6,${top - 4} Q${r + 20},${top} ${r + 22},${top + 16} Z`} fill={hcol ?? "#6a6458"} /></g>;
      case "tophat": return <g stroke={INK} strokeWidth={4}><ellipse cx={0} cy={top + 10} rx={r + 10} ry={6} fill={hcol ?? "#222"} /><rect x={-r + 8} y={top - 46} width={2 * r - 16} height={56} fill={hcol ?? "#222"} /><rect x={-r + 8} y={top - 2} width={2 * r - 16} height={6} fill="#6a1d1d" stroke="none" /></g>;
      case "stewardess": return <g stroke={INK} strokeWidth={3.5}><path d={`M${-r + 2},${top + 14} Q0,${top - 16} ${r - 2},${top + 14} Q0,${top + 2} ${-r + 2},${top + 14} Z`} fill="#ffffff" /><path d={`M${-r + 8},${top + 6} q6,-6 12,0 q6,-6 12,0 q6,-6 12,0 q6,-6 12,0`} fill="none" strokeWidth={2.5} /></g>;
      case "nurse": return (
        <g stroke={INK} strokeWidth={3.5} strokeLinejoin="round">
          <path d={`M${-r - 4},${headY - 8} Q${-r - 2},${top - 8} 0,${top - 10} Q${r + 2},${top - 8} ${r + 4},${headY - 8} L${r + 14},${headY + 52} L${-r - 14},${headY + 52} Z`} fill="#ffffff" />
          <rect x={-8} y={top - 2} width={16} height={5} fill="#d22" stroke="none" /><rect x={-2.5} y={top - 7.5} width={5} height={16} fill="#d22" stroke="none" />
        </g>
      );
      case "wimple": return <g stroke={INK} strokeWidth={3.5}><path d={`M${-r - 8},${headY + 56} L${-r - 6},${headY - 10} Q0,${top - 18} ${r + 6},${headY - 10} L${r + 8},${headY + 56} Z`} fill="#1e1e24" /><path d={`M${-r + 2},${headY + 4} Q${-r + 2},${top + 2} 0,${top + 2} Q${r - 2},${top + 2} ${r - 2},${headY + 4}`} fill="#fff" /></g>;
      case "bigHat": return <g stroke={INK} strokeWidth={4}><ellipse cx={0} cy={top + 8} rx={r + 34} ry={10} fill={hcol ?? "#7a4b6b"} /><path d={`M${-r + 2},${top + 8} Q0,${top - 30} ${r - 2},${top + 8} Z`} fill={hcol ?? "#7a4b6b"} /><circle cx={r - 6} cy={top - 4} r={9} fill="#f2c94c" strokeWidth={3} /><circle cx={r + 8} cy={top + 0} r={7} fill="#eb6f92" strokeWidth={3} /></g>;
      case "cloche": return <g stroke={INK} strokeWidth={4}><path d={`M${-r - 6},${headY - 2} Q${-r - 4},${top - 16} 0,${top - 16} Q${r + 4},${top - 16} ${r + 6},${headY - 2} Z`} fill={hcol ?? "#3e5c76"} /><rect x={-r - 2} y={headY - 14} width={2 * r + 4} height={6} fill="#c9a227" stroke="none" /></g>;
      case "headscarf": return <g stroke={INK} strokeWidth={4}><path d={`M${-r - 4},${headY + 12} Q${-r - 6},${top - 10} 0,${top - 8} Q${r + 6},${top - 10} ${r + 4},${headY + 12} L${r - 2},${headY + 2} Q0,${top + 10} ${-r + 2},${headY + 2} Z`} fill={hcol ?? "#9b3d3d"} /><path d={`M${-6},${headY + r + 2} L0,${headY + r + 18} L6,${headY + r + 2}`} fill={hcol ?? "#9b3d3d"} /></g>;
      case "sailor": return <g stroke={INK} strokeWidth={4}><ellipse cx={0} cy={top + 6} rx={r - 2} ry={10} fill="#fff" /><ellipse cx={0} cy={top + 2} rx={r - 8} ry={7} fill="#1f2a4a" /></g>;
      default: return null;
    }
  };
  const glasses = () => L.glasses ? (
    <g fill="none" stroke={INK} strokeWidth={3}>
      <circle cx={-12 + ld} cy={headY - 4} r={10} /><circle cx={12 + ld} cy={headY - 4} r={10} /><line x1={-2 + ld} y1={headY - 5} x2={2 + ld} y2={headY - 5} />
    </g>
  ) : null;

  const shoes = o.shoes ?? "#2a2320";
  const renderProp = () => {
    if (!p.prop) return null;
    const { kind, text } = p.prop;
    const hx = propHand.hx, hy = propHand.hy;
    const sz = p.prop.size ?? 1;
    switch (kind) {
      case "sign": {
        const w = Math.max(200, (text ?? "").length * 21 + 60) * sz, h = 96 * sz;
        return (
          <g>
            <line x1={hx} y1={hy + 20} x2={hx} y2={hy - 70} stroke="#8a6a44" strokeWidth={9} strokeLinecap="round" />
            <rect x={hx - w / 2} y={hy - 70 - h} width={w} height={h} rx={6} fill="#fffdf6" stroke={INK} strokeWidth={5} />
            <text x={hx} y={hy - 70 - h / 2 + 14 * sz} transform={p.flip ? `translate(${2 * hx},0) scale(-1,1)` : undefined} textAnchor="middle" fontFamily="HHand" fontSize={46 * sz} fill={INK}>{text}</text>
          </g>
        );
      }
      case "baby": return (
        <g transform={`translate(${(A.L.hx + A.R.hx) / 2},${(A.L.hy + A.R.hy) / 2 - 10})`} stroke={INK} strokeWidth={4}>
          <ellipse cx={0} cy={0} rx={38} ry={22} fill="#f2efe6" />
          <path d="M-30,-6 Q-10,-18 10,-8 Q20,4 34,-2" fill="none" strokeWidth={2.5} opacity={0.6} />
          <circle cx={26} cy={-14} r={15} fill={SKIN} />
          <circle cx={30} cy={-16} r={2} fill={INK} stroke="none" /><circle cx={22} cy={-16} r={2} fill={INK} stroke="none" />
        </g>
      );
      case "toothbrush": return (
        <g transform={`translate(${hx},${hy}) rotate(-30)`} stroke={INK} strokeWidth={3.5}>
          <rect x={-6} y={-70} width={12} height={84} rx={6} fill="#5aa9e6" />
          <rect x={-10} y={-98} width={20} height={30} rx={3} fill="#ffffff" />
          {[0, 1, 2, 3].map(i => <line key={i} x1={-10} y1={-94 + i * 7} x2={-22} y2={-94 + i * 7} strokeWidth={3} />)}
        </g>
      );
      case "bag": return <g transform={`translate(${hx},${hy})`} stroke={INK} strokeWidth={4}><path d="M-10,0 Q0,-16 10,0" fill="none" /><path d="M-34,0 L34,0 L40,44 L-40,44 Z" fill="#3b2a22" /><rect x={-6} y={6} width={12} height={8} fill="#d6b04a" /></g>;
      case "lantern": return <g transform={`translate(${hx},${hy})`} stroke={INK} strokeWidth={4}><line x1={0} y1={0} x2={0} y2={14} /><rect x={-16} y={14} width={32} height={40} rx={4} fill="#f8d66d" /><rect x={-20} y={10} width={40} height={6} fill="#555" /><rect x={-20} y={52} width={40} height={6} fill="#555" /></g>;
      case "phone": return <g transform={`translate(${hx},${hy}) rotate(-20)`} stroke={INK} strokeWidth={4}><path d="M-8,-30 Q-18,0 -8,30" fill="none" strokeWidth={10} /><ellipse cx={-6} cy={-32} rx={10} ry={7} fill="#222" /><ellipse cx={-6} cy={32} rx={10} ry={7} fill="#222" /></g>;
      case "tray": return <g transform={`translate(${hx},${hy})`} stroke={INK} strokeWidth={4}><ellipse cx={20} cy={0} rx={56} ry={9} fill="#c9c9cf" /><path d="M0,-8 L4,-34 L22,-34 L26,-8 Z" fill="#fff" /><path d="M34,-8 Q34,-30 46,-30 Q58,-30 58,-8 Z" fill="#e8e3d0" /></g>;
      case "oar": return <g transform={`translate(${hx},${hy}) rotate(30)`} stroke={INK} strokeWidth={4}><rect x={-5} y={-60} width={10} height={160} fill="#a57c4f" /><rect x={-14} y={100} width={28} height={60} rx={10} fill="#a57c4f" /></g>;
      case "book": return <g transform={`translate(${hx},${hy})`} stroke={INK} strokeWidth={4}><rect x={-26} y={-34} width={52} height={40} rx={3} fill="#5b2a2a" /><line x1={0} y1={-34} x2={0} y2={6} /></g>;
      case "bucket": return <g transform={`translate(${hx},${hy})`} stroke={INK} strokeWidth={4}><path d="M-22,0 Q0,-20 22,0" fill="none" /><path d="M-24,4 L24,4 L18,46 L-18,46 Z" fill="#8a8f96" /><g fill="#e7c86a" stroke="none">{[-10, 0, 10].map(d => <circle key={d} cx={d} cy={4} r={4} />)}</g></g>;
      case "clipboard": return <g transform={`translate(${hx},${hy})`} stroke={INK} strokeWidth={4}><rect x={-30} y={-50} width={60} height={78} rx={4} fill="#b98b57" /><rect x={-22} y={-40} width={44} height={60} fill="#fff" strokeWidth={2.5} />{[0, 1, 2, 3].map(i => <line key={i} x1={-16} y1={-30 + i * 12} x2={16} y2={-30 + i * 12} strokeWidth={2} />)}</g>;
      case "letter": return <g transform={`translate(${hx},${hy}) rotate(-8)`} stroke={INK} strokeWidth={4}><rect x={-36} y={-26} width={72} height={48} fill="#fffaf0" /><path d="M-36,-26 L0,4 L36,-26" fill="none" strokeWidth={3} /></g>;
    }
    return null;
  };

  const flip = p.flip ? -1 : 1;
  const sq = p.squash ?? [1, 1];
  return (
    <g transform={`translate(${p.x},${p.y - bob * s}) rotate(${(p.lean ?? 0) * flip}) scale(${s * flip * sq[0]},${s * sq[1]})`} opacity={p.opacity ?? 1}>
      {/* back hair / veil */}
      {hairBack()}
      {L.hat === "nurse" || L.hat === "wimple" ? hat() : null}
      {/* legs */}
      {o.trousers ? (
        <g>
          {limb(-5, hipY, G.L.kx, G.L.ky, G.L.fx, G.L.fy, 26, INK)}{limb(5, hipY, G.R.kx, G.R.ky, G.R.fx, G.R.fy, 26, INK)}
          {limb(-5, hipY, G.L.kx, G.L.ky, G.L.fx, G.L.fy - 6, 18, o.trousers)}{limb(5, hipY, G.R.kx, G.R.ky, G.R.fx, G.R.fy - 6, 18, o.trousers)}
        </g>
      ) : (
        <g>{limb(-3, hipY, G.L.kx, G.L.ky, G.L.fx, G.L.fy)}{limb(3, hipY, G.R.kx, G.R.ky, G.R.fx, G.R.fy)}</g>
      )}
      <ellipse cx={G.L.fx - 8} cy={G.L.fy + 2} rx={15} ry={8} fill={shoes} stroke={INK} strokeWidth={3} />
      <ellipse cx={G.R.fx + 8} cy={G.R.fy + 2} rx={15} ry={8} fill={shoes} stroke={INK} strokeWidth={3} />
      {skirt ? <path d={skirt} fill={o.skirt} stroke={INK} strokeWidth={4} strokeLinejoin="round" /> : null}
      {skirt ? <path d={`M-14,${hipY - 10} L-24,${skirtBot - 6} M14,${hipY - 10} L24,${skirtBot - 6}`} stroke={INK} strokeWidth={2.5} opacity={0.35} /> : null}
      {/* body */}
      {!o.top ? <line x1={0} y1={neckY} x2={0} y2={hipY} stroke={INK} strokeWidth={sw} strokeLinecap="round" /> : null}
      {o.top ? <path d={torso} fill={o.top} stroke={INK} strokeWidth={4.5} strokeLinejoin="round" /> : null}
      {o.top && o.soot ? <g fill="#2a2a2a" opacity={0.35}><circle cx={-12} cy={shY + 30} r={8} /><circle cx={14} cy={shY + 58} r={10} /><circle cx={-6} cy={shY + 80} r={6} /></g> : null}
      {o.stripe ? <g stroke={o.stripe} strokeWidth={6}>{[0, 1, 2].map(i => <line key={i} x1={-30} y1={shY + 22 + i * 18} x2={30} y2={shY + 22 + i * 18} />)}</g> : null}
      {o.shawl ? <path d={`M-38,${shY - 4} Q0,${shY + 40} 38,${shY - 4} L30,${shY + 46} Q0,${shY + 70} -30,${shY + 46} Z`} fill={o.shawl} stroke={INK} strokeWidth={4} /> : null}
      {o.apron ? <path d={`M-20,${shY + 6} L20,${shY + 6} L22,${hipY - 14} L${o.skirt ? 34 : 24},${o.skirt ? skirtBot - 22 : hipY + 6} L${o.skirt ? -34 : -24},${o.skirt ? skirtBot - 22 : hipY + 6} L-22,${hipY - 14} Z`} fill={o.apron} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" /> : null}
      {o.cross ? <g fill="#d22"><rect x={-11} y={shY + 30} width={22} height={7} /><rect x={-3.5} y={shY + 22.5} width={7} height={22} /></g> : null}
      {o.collar ? <path d={`M-16,${shY - 6} L0,${shY + 14} L16,${shY - 6} L8,${shY - 8} L0,${shY + 4} L-8,${shY - 8} Z`} fill={o.collar} stroke={INK} strokeWidth={3} /> : null}
      {o.tie ? <path d={`M-4,${shY + 6} L4,${shY + 6} L7,${shY + 44} L0,${shY + 52} L-7,${shY + 44} Z`} fill={o.tie} stroke={INK} strokeWidth={2.5} /> : null}
      {o.buttons ? <g fill={o.buttons} stroke={INK} strokeWidth={2}>{[0, 1, 2, 3].map(i => <circle key={i} cx={o.tie ? 16 : 0} cy={shY + 20 + i * 20} r={4.2} />)}</g> : null}
      {o.belt ? <rect x={-33} y={hipY - 18} width={66} height={10} fill={o.belt} stroke={INK} strokeWidth={3} /> : null}
      {/* arms */}
      {limb(A.L.sx, A.L.sy, A.L.ex, A.L.ey, A.L.hx, A.L.hy)}
      {limb(A.R.sx, A.R.sy, A.R.ex, A.R.ey, A.R.hx, A.R.hy)}
      {sleeve(A.L, true)}{sleeve(A.R, true)}
      <circle cx={A.L.hx} cy={A.L.hy} r={7.5} fill={SKIN} stroke={INK} strokeWidth={3} />
      <circle cx={A.R.hx} cy={A.R.hy} r={7.5} fill={SKIN} stroke={INK} strokeWidth={3} />
      {/* head */}
      <circle cx={0} cy={headY} r={r} fill={SKIN} stroke={INK} strokeWidth={4.5} />
      {beard()}
      {face()}
      {hairFront()}
      {glasses()}
      {L.hat !== "nurse" && L.hat !== "wimple" ? hat() : null}
      {renderProp()}
    </g>
  );
};
