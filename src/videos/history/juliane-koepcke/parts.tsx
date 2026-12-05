// Reusable scene builders for the Juliane Koepcke video.
import React from "react";
import { INK, Look, Stickman, StickProps } from "../_kit/Stickman";
import { Cam, clamp, lerp, Svg } from "../_kit/Common";
import { BigLeaf, Fern, Rainforest } from "../_kit/Jungle";
import { SeatRowBack, SeatRowFront } from "../_kit/Air";
import { C } from "./cast";
import { Vignette } from "./sets";

export const loc = (cx: number, cy: number, s: number, sx: number, sy: number, flip = false): [number, number] => [((sx - cx) / s) * (flip ? -1 : 1), (sy - cy) / s];

export const Man: React.FC<Omit<StickProps, "look"> & { c: keyof typeof C | Look; shadow?: boolean }> = ({ c, shadow = true, ...p }) => {
  const look = typeof c === "string" ? C[c] : c;
  const s = (p.s ?? 1) * (look.height ?? 1);
  return (
    <g>
      {shadow ? <ellipse cx={p.x} cy={p.y + 4} rx={62 * s} ry={11 * s} fill="#000" opacity={0.28} /> : null}
      <Stickman look={look} {...p} />
    </g>
  );
};

type Sitter = { c: keyof typeof C; expr?: StickProps["expr"]; lh?: [number, number]; rh?: [number, number]; pose?: StickProps["pose"]; talk?: boolean; look_dir?: number; jit?: [number, number]; empty?: boolean };
/** A 3-seat airline row with people sitting in it (seat order left -> right). Origin = floor centre of the row. */
export const SeatGroup: React.FC<{ x: number; y: number; s?: number; rot?: number; f: number; people: (Sitter | null)[]; belts?: boolean[]; col?: string; flutter?: number }> = ({ x, y, s = 1, rot = 0, f, people, belts, col }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <SeatRowBack x={0} y={0} col={col} />
    {people.map((p, i) => {
      if (!p || p.empty) return null;
      const look = C[p.c];
      const px = (i - 1) * 150 + (p.jit?.[0] ?? 0);
      const hY = -150 + 128 * (look.height ?? 1); // feet y so the hips sit on the cushion
      return <Stickman key={i} x={px} y={hY + (p.jit?.[1] ?? 0)} s={1} look={look} frame={f} seed={i + 3} expr={p.expr ?? "neutral"} lh={p.lh} rh={p.rh} pose={p.pose} talk={p.talk} look_dir={p.look_dir} />;
    })}
    <SeatRowFront x={0} y={0} col={col} belts={belts ?? people.map((p) => !!p && !p.empty)} />
  </g>
);

/** Rainforest scene wrapper: camera + forest + children + foreground leaves + vignette. */
export const Forest: React.FC<{ f: number; d: number; seed?: number; cx?: number; cy?: number; z0?: number; z1?: number; pan?: [number, number]; dim?: number; floorY?: number; front?: boolean; children?: React.ReactNode; over?: React.ReactNode; shake?: [number, number, number] }> = ({ f, d, seed = 0, cx = 960, cy = 560, z0 = 1, z1 = 1.07, pan = [0, 0], dim = 0, floorY = 900, front = true, children, over, shake = [0, 0, 0] }) => (
  <Svg bg="#2c5a2b">
    <g transform={`translate(${shake[0]},${shake[1]}) rotate(${shake[2]} 960 540)`}>
      <Cam f={f} dur={d} cx={cx} cy={cy} z0={z0} z1={z1} pan={pan}>
        <Rainforest f={f} floorY={floorY} seed={seed} dim={dim} />
        {children}
        {front ? (
          <g>
            <BigLeaf x={-40} y={1140} s={1.1} rot={28} f={f} seed={seed + 1} />
            <BigLeaf x={1980} y={1160} s={1.2} rot={-30} f={f} seed={seed + 2} col="#357036" />
            <Fern x={180} y={1100} s={1.2} f={f} seed={seed + 3} />
          </g>
        ) : null}
      </Cam>
      <Vignette o={0.55} />
    </g>
    {over}
  </Svg>
);

/** Thin white motion lines (wind) rushing up past a falling object. */
export const WindLines: React.FC<{ f: number; n?: number; sp?: number; o?: number }> = ({ f, n = 28, sp = 46, o = 0.55 }) => (
  <g stroke="#ffffff" strokeWidth={4} strokeLinecap="round" opacity={o}>
    {Array.from({ length: n }, (_, i) => { const x = (i * 263) % 2000 - 40; const y = 1200 - ((i * 157 + f * sp) % 1500); return <line key={i} x1={x} y1={y} x2={x} y2={y + 70 + (i % 3) * 40} />; })}
  </g>
);

/** One white sandal lying on the ground (prop). */
export const Sandal: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} stroke={INK} strokeWidth={3}>
    <ellipse cx={0} cy={0} rx={34} ry={11} fill="#f4efe0" /><path d="M-14,-4 q14,-16 28,0" fill="none" strokeWidth={5} />
  </g>
);

/** Small paper bag of sweets (open), with candies. `n` = sweets left. */
export const SweetsBag: React.FC<{ x: number; y: number; s?: number; n?: number; rot?: number }> = ({ x, y, s = 1, n = 6, rot = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} stroke={INK} strokeWidth={3.5} strokeLinejoin="round">
    <path d="M-40,0 L40,0 L46,-90 L30,-100 L-30,-100 L-46,-90 Z" fill="#e8d8b0" />
    <path d="M10,0 L40,0 L46,-90 L30,-100 Z" fill="#cdbb90" strokeWidth={0} />
    <path d="M-46,-90 L-30,-80 L-14,-92 L0,-80 L14,-92 L30,-80 L46,-90" fill="none" />
    <text x={0} y={-36} textAnchor="middle" fontFamily="HSans" fontSize={20} fill="#c8102e" stroke="none">DULCES</text>
    {Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${-24 + (i % 3) * 24},${-104 - Math.floor(i / 3) * 16})`}><ellipse rx={12} ry={8} fill={["#e63b2e", "#f2c94c", "#5aa9e6", "#3fae5a"][i % 4]} /><path d="M-12,0 l-8,-6 l0,12 Z M12,0 l8,-6 l0,12 Z" fill={["#e63b2e", "#f2c94c", "#5aa9e6", "#3fae5a"][i % 4]} strokeWidth={2} /></g>)}
  </g>
);

/** Arm close-up drawing (forearm, cut, maggots); `clean` 0..1 = maggots leaving. */
export const ArmCloseUp: React.FC<{ f: number; clean?: number; gas?: number }> = ({ f, clean = 0, gas = 0 }) => (
  <g>
    <path d="M-200,700 Q500,560 1300,600 Q1500,610 1640,560 Q1700,640 1640,700 Q1500,760 1300,720 Q500,720 -200,860 Z" fill="#f6dcc4" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
    <path d="M-200,820 Q500,690 1300,700 Q1500,720 1640,680" fill="none" stroke="#d9b89a" strokeWidth={30} opacity={0.6} />
    {/* the cut */}
    <path d="M620,640 Q760,610 900,640 Q760,672 620,640 Z" fill="#b0453a" stroke={INK} strokeWidth={5} />
    <path d="M650,642 Q760,626 870,642" stroke="#7a2a22" strokeWidth={4} fill="none" />
    {/* maggots (simple pale grubs, not gross) */}
    {Array.from({ length: 9 }, (_, i) => {
      const t = clamp(clean * 1.4 - i * 0.05);
      const bx = 650 + i * 28, by = 640 + Math.sin(f / 4 + i) * 4;
      const x = lerp(bx, bx + (i - 4) * 50, t), y = lerp(by, by - 160 - (i % 3) * 30, t);
      return t >= 1 ? null : <g key={i} opacity={1 - t * 0.6}><ellipse cx={x} cy={y} rx={10} ry={6} fill="#f4efe0" stroke={INK} strokeWidth={2.5} transform={`rotate(${Math.sin(f / 3 + i) * 30} ${x} ${y})`} /></g>;
    })}
    {/* gasoline drops */}
    {gas > 0 ? Array.from({ length: 6 }, (_, i) => { const t = ((f * 3 + i * 18) % 100) / 100; return <path key={i} d={`M${700 + i * 30},${380 + t * 260} q-8,14 0,20 q8,-6 0,-20 Z`} fill="#e8d890" stroke={INK} strokeWidth={2} opacity={gas} />; }) : null}
  </g>
);

/** Toucan on a branch (bobs, beak opens now and then). */
export const Toucan: React.FC<{ x: number; y: number; f: number; s?: number; flip?: boolean }> = ({ x, y, f, s = 1, flip }) => (
  <g transform={`translate(${x},${y + Math.sin(f / 11) * 3}) scale(${flip ? -s : s},${s})`} stroke={INK} strokeWidth={3.5} strokeLinejoin="round">
    <path d="M-20,40 L-40,110 L-20,112 L0,44 Z" fill="#1d1b22" />
    <ellipse cx={0} cy={0} rx={36} ry={52} fill="#1d1b22" />
    <ellipse cx={10} cy={-18} rx={22} ry={22} fill="#f4efe0" />
    <path d="M30,-34 Q110,-40 120,-10 Q90,-6 30,-12 Z" fill="#f2a541" />
    <path d="M30,-22 Q100,-22 120,-10 Q80,-2 30,-12 Z" fill="#e63b2e" />
    <circle cx={22} cy={-26} r={6} fill="#5aa9e6" /><circle cx={23} cy={-26} r={2.5} fill={INK} stroke="none" />
    <path d="M-12,50 l-4,14 M12,50 l4,14" strokeWidth={4} />
  </g>
);

/** Friendly dog (for the "father treated a dog" memory). */
export const Dog: React.FC<{ x: number; y: number; f: number; s?: number }> = ({ x, y, f, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} stroke={INK} strokeWidth={3.5} strokeLinejoin="round">
    <ellipse cx={0} cy={4} rx={80} ry={10} fill="#000" opacity={0.25} stroke="none" />
    {[-44, -24, 30, 48].map((lx) => <rect key={lx} x={lx - 6} y={-50} width={12} height={54} rx={5} fill="#b8844a" />)}
    <ellipse cx={0} cy={-62} rx={70} ry={32} fill="#c9944f" />
    <path d={`M-66,-70 q-30,${-20 + Math.sin(f / 3) * 14} -40,-40`} fill="none" stroke="#c9944f" strokeWidth={10} strokeLinecap="round" />
    <circle cx={70} cy={-98} r={30} fill="#c9944f" />
    <path d="M52,-120 q-14,30 4,40 q8,-20 -4,-40 Z" fill="#8a5a2a" />
    <ellipse cx={98} cy={-90} rx={12} ry={9} fill="#3a2a1e" /><circle cx={78} cy={-104} r={4} fill={INK} stroke="none" />
    <path d="M-10,-80 l30,0" stroke="#e8d890" strokeWidth={8} opacity={0.8} />
  </g>
);

/** Bat flying (wings flap). */
export const Bat: React.FC<{ x: number; y: number; f: number; s?: number }> = ({ x, y, f, s = 1 }) => {
  const k = Math.sin(f / 2.2);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} stroke={INK} strokeWidth={3} strokeLinejoin="round">
      <path d={`M0,0 Q-30,${-30 * k} -70,${-20 * k} Q-56,${4 - 10 * k} -60,${14} Q-40,6 -30,16 Q-18,4 0,10 Z`} fill="#4a3a3a" />
      <path d={`M0,0 Q30,${-30 * k} 70,${-20 * k} Q56,${4 - 10 * k} 60,${14} Q40,6 30,16 Q18,4 0,10 Z`} fill="#4a3a3a" />
      <ellipse cx={0} cy={4} rx={12} ry={16} fill="#5a4646" />
      <path d="M-8,-10 l-4,-12 l8,6 Z M8,-10 l4,-12 l-8,6 Z" fill="#5a4646" />
    </g>
  );
};

/** Thought / memory bubble with a warm sepia scene inside (children drawn in bubble-local coords, 0..w x 0..h). */
export const Memory: React.FC<{ x: number; y: number; w: number; h: number; f: number; at?: number; tail?: [number, number]; children: React.ReactNode; id: string }> = ({ x, y, w, h, f, at = 0, tail, children, id }) => {
  const s = clamp((f - at) / 10);
  if (s <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      {tail ? <g fill="#fffdf4" stroke={INK} strokeWidth={4}><circle cx={tail[0] * 0.5} cy={h / 2 + (tail[1] - h / 2) * 0.55} r={22} /><circle cx={tail[0] * 0.8} cy={h / 2 + (tail[1] - h / 2) * 0.8} r={13} /></g> : null}
      <defs><clipPath id={id}><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={50} /></clipPath></defs>
      <rect x={-w / 2 - 12} y={-h / 2 - 12} width={w + 24} height={h + 24} rx={60} fill="#fffdf4" stroke={INK} strokeWidth={6} />
      <g clipPath={`url(#${id})`}><g transform={`translate(${-w / 2},${-h / 2})`}>{children}</g><rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#c9a26a" opacity={0.28} /></g>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={50} fill="none" stroke={INK} strokeWidth={4} />
    </g>
  );
};
