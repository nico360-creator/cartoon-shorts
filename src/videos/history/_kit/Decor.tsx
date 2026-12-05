// Detailed room props for weird-history sets. Each piece: base colour + one shadow tone + one highlight tone,
// texture lines, ink outline, and a cast shadow on the floor. Pure functions of props + frame.
import React from "react";
import { INK } from "./Stickman";

const SH = "rgba(20,14,30,0.28)"; // generic shadow overlay
const HI = "rgba(255,255,255,0.18)"; // generic highlight overlay

/** Floor shadow under furniture / characters. */
export const FloorShadow: React.FC<{ x: number; y: number; w: number; h?: number; o?: number }> = ({ x, y, w, h = 18, o = 0.3 }) => (
  <ellipse cx={x} cy={y} rx={w / 2} ry={h} fill="#000" opacity={o} />
);

/** Patterned wallpaper (stripes + small motifs) with dado rail, panelled wainscot and skirting board. */
export const Wall: React.FC<{ base: string; stripe: string; motif: string; panel: string; dado?: number; floorY?: number; x0?: number; x1?: number }> = ({ base, stripe, motif, panel, dado = 640, floorY = 860, x0 = -200, x1 = 2120 }) => {
  const W = x1 - x0;
  return (
    <g>
      <rect x={x0} y={-200} width={W} height={dado + 200} fill={base} />
      {Array.from({ length: Math.ceil(W / 90) }, (_, i) => <rect key={i} x={x0 + i * 90} y={-200} width={34} height={dado + 200} fill={stripe} />)}
      <g fill={motif}>
        {Array.from({ length: Math.ceil(W / 90) }, (_, i) => Array.from({ length: 8 }, (_, j) => {
          const cx = x0 + i * 90 + 62, cy = -150 + j * 100 + (i % 2) * 50;
          return <path key={`${i}-${j}`} d={`M${cx},${cy - 14} q9,10 0,22 q-9,-12 0,-22 Z M${cx - 10},${cy + 2} q10,-2 10,6 q-10,2 -10,-6 Z M${cx + 10},${cy + 2} q-10,-2 -10,6 q10,2 10,-6 Z`} />;
        }))}
      </g>
      {/* picture rail */}
      <rect x={x0} y={70} width={W} height={10} fill={panel} stroke={INK} strokeWidth={3} />
      {/* wainscot */}
      <rect x={x0} y={dado} width={W} height={floorY - dado} fill={panel} />
      {Array.from({ length: Math.ceil(W / 240) }, (_, i) => (
        <g key={i}>
          <rect x={x0 + 30 + i * 240} y={dado + 34} width={180} height={floorY - dado - 80} fill="none" stroke={INK} strokeWidth={3} opacity={0.6} />
          <path d={`M${x0 + 33 + i * 240},${floorY - 49} L${x0 + 33 + i * 240},${dado + 37} L${x0 + 207 + i * 240},${dado + 37}`} fill="none" stroke={HI} strokeWidth={4} />
          <path d={`M${x0 + 207 + i * 240},${dado + 37} L${x0 + 207 + i * 240},${floorY - 49} L${x0 + 33 + i * 240},${floorY - 49}`} fill="none" stroke={SH} strokeWidth={4} />
        </g>
      ))}
      <rect x={x0} y={dado - 12} width={W} height={22} fill={panel} stroke={INK} strokeWidth={4} />
      <rect x={x0} y={dado - 10} width={W} height={5} fill={HI} />
      <rect x={x0} y={floorY - 34} width={W} height={34} fill={panel} stroke={INK} strokeWidth={4} />
      <rect x={x0} y={floorY - 34} width={W} height={6} fill={HI} />
      {/* soft shadow where wall meets ceiling (top) */}
      <rect x={x0} y={-200} width={W} height={260} fill="#000" opacity={0.12} />
    </g>
  );
};

/** Wooden floorboards with joints and grain. */
export const Floor: React.FC<{ y: number; col?: string; dark?: string; x0?: number; x1?: number; h?: number }> = ({ y, col = "#6b4a32", dark = "#5a3d29", x0 = -200, x1 = 2120, h = 400 }) => (
  <g>
    <rect x={x0} y={y} width={x1 - x0} height={h} fill={col} stroke={INK} strokeWidth={4} />
    {Array.from({ length: 9 }, (_, r) => (
      <g key={r}>
        <line x1={x0} y1={y + 22 + r * 26} x2={x1} y2={y + 22 + r * 26} stroke={INK} strokeWidth={2.5} opacity={0.55} />
        {Array.from({ length: 9 }, (_, i) => <line key={i} x1={x0 + ((i * 290 + r * 137) % (x1 - x0))} y1={y + r * 26 - 4} x2={x0 + ((i * 290 + r * 137) % (x1 - x0))} y2={y + 22 + r * 26} stroke={INK} strokeWidth={2} opacity={0.5} />)}
        {r % 2 ? <rect x={x0} y={y + r * 26 - 4} width={x1 - x0} height={26} fill={dark} opacity={0.5} /> : null}
        <path d={`M${x0 + (r * 211) % 600},${y + 10 + r * 26} q60,-5 120,0 t120,0`} stroke={INK} strokeWidth={1.2} fill="none" opacity={0.25} />
        <path d={`M${x0 + 900 + (r * 173) % 700},${y + 10 + r * 26} q50,4 100,0`} stroke={INK} strokeWidth={1.2} fill="none" opacity={0.25} />
      </g>
    ))}
    <rect x={x0} y={y} width={x1 - x0} height={50} fill="#000" opacity={0.18} />
  </g>
);

/** Patterned rug with border, medallion and fringe. */
export const Rug: React.FC<{ x: number; y: number; w: number; h: number; col?: string; border?: string; pat?: string }> = ({ x, y, w, h, col = "#8e2b25", border = "#2f4a6a", pat = "#d9a441" }) => (
  <g transform={`translate(${x},${y})`} stroke={INK} strokeLinejoin="round">
    <g stroke="#e8dcc0" strokeWidth={3}>{Array.from({ length: Math.floor(w / 14) }, (_, i) => <g key={i}><line x1={-w / 2 + 7 + i * 14} y1={-h / 2} x2={-w / 2 + 4 + i * 14} y2={-h / 2 - 14} /><line x1={-w / 2 + 7 + i * 14} y1={h / 2} x2={-w / 2 + 10 + i * 14} y2={h / 2 + 14} /></g>)}</g>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={border} strokeWidth={4} />
    <rect x={-w / 2 + 22} y={-h / 2 + 14} width={w - 44} height={h - 28} fill={col} strokeWidth={3} />
    <g fill={pat} stroke="none">{Array.from({ length: Math.floor(w / 40) }, (_, i) => <path key={i} d={`M${-w / 2 + 20 + i * 40},${-h / 2 + 7} l8,-5 l8,5 l-8,5 Z M${-w / 2 + 20 + i * 40},${h / 2 - 7} l8,-5 l8,5 l-8,5 Z`} />)}</g>
    <path d={`M0,${-h / 2 + 26} L${w * 0.22},0 L0,${h / 2 - 26} L${-w * 0.22},0 Z`} fill={pat} strokeWidth={3} />
    <path d={`M0,${-h / 2 + 46} L${w * 0.14},0 L0,${h / 2 - 46} L${-w * 0.14},0 Z`} fill={border} strokeWidth={2.5} />
    <circle r={h * 0.08} fill={col} strokeWidth={2.5} />
    {[-1, 1].map((sx) => [-1, 1].map((sy) => <path key={`${sx}${sy}`} d={`M${sx * (w / 2 - 40)},${sy * (h / 2 - 30)} l${-sx * 30},0 l${sx * 0},${-sy * 0} M${sx * (w / 2 - 40)},${sy * (h / 2 - 30)} q${-sx * 30},${-sy * 20} ${-sx * 50},${-sy * 4}`} fill="none" stroke={pat} strokeWidth={4} />))}
    <rect x={-w / 2} y={-h / 2} width={w} height={h * 0.35} fill="#fff" opacity={0.06} stroke="none" />
  </g>
);

/** Framed picture. kind: ship / landscape / portrait / photo. */
export const Picture: React.FC<{ x: number; y: number; w: number; h: number; kind?: "ship" | "landscape" | "portrait" | "photo" | "flowers"; frame?: string; seed?: number }> = ({ x, y, w, h, kind = "landscape", frame = "#c9a227", seed = 0 }) => {
  const iw = w - 28, ih = h - 28;
  const inner = () => {
    switch (kind) {
      case "ship": return (
        <g>
          <rect x={0} y={0} width={iw} height={ih * 0.55} fill="#9cc3dd" /><rect x={0} y={ih * 0.55} width={iw} height={ih * 0.45} fill="#3f6f94" />
          <path d={`M0,${ih * 0.68} q${iw * 0.1},-8 ${iw * 0.2},0 t${iw * 0.2},0 t${iw * 0.2},0 t${iw * 0.2},0 t${iw * 0.2},0`} stroke="#bcd9ee" strokeWidth={2} fill="none" />
          <g transform={`translate(${iw * 0.5},${ih * 0.6}) scale(${iw / 520})`} stroke={INK} strokeWidth={4}>
            {[-70, -20, 30, 80].map((fx) => <rect key={fx} x={fx - 10} y={-110} width={20} height={60} fill="#d9a441" />)}
            <rect x={-130} y={-56} width={260} height={22} fill="#f6f4ee" /><path d="M-180,-34 L180,-34 L160,20 L-160,20 Z" fill="#1b1b20" />
          </g>
          <circle cx={iw * 0.82} cy={ih * 0.18} r={ih * 0.08} fill="#f8e7a6" />
        </g>
      );
      case "portrait": return (
        <g>
          <rect width={iw} height={ih} fill={seed % 2 ? "#5a4a6a" : "#4a5a4a"} />
          <path d={`M${iw * 0.2},${ih} Q${iw * 0.5},${ih * 0.55} ${iw * 0.8},${ih} Z`} fill={seed % 2 ? "#2a2a33" : "#6a3a2a"} />
          <circle cx={iw / 2} cy={ih * 0.42} r={iw * 0.18} fill="#f1dcc4" stroke={INK} strokeWidth={2} />
          <path d={`M${iw * 0.32},${ih * 0.38} Q${iw * 0.5},${ih * 0.12} ${iw * 0.68},${ih * 0.38}`} fill={seed % 3 ? "#3a2a1e" : "#bbb"} stroke={INK} strokeWidth={2} />
        </g>
      );
      case "photo": return (
        <g>
          <rect width={iw} height={ih} fill="#d8cdb4" />
          <rect x={iw * 0.08} y={ih * 0.08} width={iw * 0.84} height={ih * 0.84} fill="#8f8574" />
          {Array.from({ length: 1 + (seed % 3) }, (_, i) => {
            const n = 1 + (seed % 3), cx = iw * (0.5 + (i - (n - 1) / 2) * 0.26);
            return <g key={i}><circle cx={cx} cy={ih * 0.4} r={iw * 0.09} fill="#e9dfc8" /><path d={`M${cx - iw * 0.12},${ih * 0.92} Q${cx},${ih * 0.48} ${cx + iw * 0.12},${ih * 0.92} Z`} fill="#3e3830" /></g>;
          })}
        </g>
      );
      case "flowers": return (
        <g>
          <rect width={iw} height={ih} fill="#e9dfc8" />
          <path d={`M${iw * 0.35},${ih} L${iw * 0.4},${ih * 0.7} L${iw * 0.6},${ih * 0.7} L${iw * 0.65},${ih} Z`} fill="#4f6f8f" stroke={INK} strokeWidth={2} />
          {[[0.35, 0.45, "#c94a5a"], [0.55, 0.35, "#e8b94a"], [0.65, 0.52, "#c94a5a"], [0.45, 0.28, "#e07a9a"], [0.5, 0.55, "#f2f2f2"]].map(([px, py, c], i) => <g key={i}><line x1={iw * 0.5} y1={ih * 0.7} x2={iw * (px as number)} y2={ih * (py as number)} stroke="#4f7a5a" strokeWidth={2} /><circle cx={iw * (px as number)} cy={ih * (py as number)} r={iw * 0.07} fill={c as string} stroke={INK} strokeWidth={1.5} /></g>)}
        </g>
      );
      default: return (
        <g>
          <rect width={iw} height={ih * 0.6} fill="#e7c9a0" />
          <circle cx={iw * 0.7} cy={ih * 0.3} r={ih * 0.12} fill="#f4e2b0" />
          <path d={`M0,${ih * 0.6} L${iw * 0.25},${ih * 0.25} L${iw * 0.45},${ih * 0.5} L${iw * 0.65},${ih * 0.3} L${iw},${ih * 0.6} Z`} fill="#7d8fa6" />
          <path d={`M${iw * 0.18},${ih * 0.36} L${iw * 0.25},${ih * 0.25} L${iw * 0.32},${ih * 0.36} Z`} fill="#f4f4f4" />
          <rect y={ih * 0.6} width={iw} height={ih * 0.4} fill="#7c9b5a" />
          <path d={`M0,${ih * 0.8} Q${iw * 0.5},${ih * 0.68} ${iw},${ih * 0.82}`} stroke="#5f7d44" strokeWidth={3} fill="none" />
          {[0.15, 0.3, 0.8].map((p, i) => <g key={i}><rect x={iw * p} y={ih * 0.62} width={4} height={ih * 0.12} fill="#5a3b22" /><circle cx={iw * p + 2} cy={ih * 0.6} r={ih * 0.07} fill="#4f7a3a" /></g>)}
        </g>
      );
    }
  };
  return (
    <g transform={`translate(${x - w / 2},${y - h / 2})`}>
      <rect x={6} y={8} width={w} height={h} fill="#000" opacity={0.25} />
      <rect width={w} height={h} fill={frame} stroke={INK} strokeWidth={4} />
      <path d={`M0,0 L${w},0 L${w - 14},14 L14,14 L14,${h - 14} L0,${h} Z`} fill={HI} />
      <path d={`M${w},0 L${w},${h} L0,${h} L14,${h - 14} L${w - 14},${h - 14} L${w - 14},14 Z`} fill={SH} />
      <g transform="translate(14,14)">
        <svg width={iw} height={ih} overflow="hidden">{inner()}</svg>
        <rect width={iw} height={ih} fill="none" stroke={INK} strokeWidth={2.5} />
        <path d={`M${iw * 0.1},0 L${iw * 0.35},0 L${iw * 0.05},${ih} L0,${ih} L0,${ih * 0.4} Z`} fill="#fff" opacity={0.08} />
      </g>
    </g>
  );
};

/** Sash window with frame, glass, mullions; `outside` draws inside the glass (night rain etc.). */
export const Window: React.FC<{ x: number; y: number; w: number; h: number; outside: React.ReactNode; frame?: string; id: string }> = ({ x, y, w, h, outside, frame = "#efe8d8", id }) => (
  <g>
    <defs><clipPath id={id}><rect x={x} y={y} width={w} height={h} /></clipPath></defs>
    <g clipPath={`url(#${id})`}>{outside}</g>
    <g stroke={INK} strokeWidth={4} fill={frame}>
      <rect x={x - 20} y={y - 20} width={w + 40} height={20} /><rect x={x - 20} y={y + h} width={w + 40} height={20} /><rect x={x - 30} y={y + h + 18} width={w + 60} height={16} />
      <rect x={x - 20} y={y} width={20} height={h} /><rect x={x + w} y={y} width={20} height={h} />
      <rect x={x} y={y + h / 2 - 8} width={w} height={16} /><rect x={x + w / 2 - 6} y={y} width={12} height={h} />
      <rect x={x} y={y + h / 4 - 4} width={w} height={8} strokeWidth={2.5} /><rect x={x} y={y + (3 * h) / 4 - 4} width={w} height={8} strokeWidth={2.5} />
    </g>
    <rect x={x - 30} y={y + h + 34} width={w + 60} height={10} fill="#000" opacity={0.25} />
  </g>
);

/** Heavy curtains with folds, pelmet and tie-backs. `move` swings the hems slightly. */
export const Curtains: React.FC<{ x: number; y: number; w: number; h: number; col?: string; dark?: string; move?: number }> = ({ x, y, w, h, col = "#7a2f3a", dark = "#5a1f2a", move = 0 }) => {
  const side = (sx: number) => {
    const x0 = sx < 0 ? x - 110 : x + w - 50;
    const pw = 160;
    const tie = y + h * 0.55;
    const d = `M${x0},${y} L${x0 + pw},${y} Q${x0 + pw - (sx < 0 ? 70 : -20)},${tie} ${x0 + pw / 2 + (sx < 0 ? -10 : 30)},${tie} Q${x0 + pw + move * sx},${y + h + 30} ${x0 + pw + 10 + move * sx},${y + h + 60} L${x0 - 10 + move * sx},${y + h + 60} Q${x0 + (sx < 0 ? 20 : 60)},${tie} ${x0},${y} Z`;
    return (
      <g key={sx}>
        <path d={d} fill={col} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <g stroke={dark} strokeWidth={10} fill="none" opacity={0.9}>
          {[0.25, 0.5, 0.75].map((k) => <path key={k} d={`M${x0 + pw * k},${y + 10} Q${x0 + pw * k + (sx < 0 ? -20 : 10)},${tie - 30} ${x0 + pw / 2 + (sx < 0 ? -10 : 30)},${tie} Q${x0 + pw * k + move * sx},${y + h} ${x0 + pw * k + move * sx},${y + h + 55}`} />)}
        </g>
        <path d={`M${x0 + pw * 0.1},${y + 10} L${x0 + pw * 0.1},${tie - 40}`} stroke="#fff" strokeWidth={6} opacity={0.15} />
        <ellipse cx={x0 + pw / 2 + (sx < 0 ? -10 : 30)} cy={tie} rx={30} ry={12} fill="#d9a441" stroke={INK} strokeWidth={3} />
        <path d={`M${x0 + pw / 2 + (sx < 0 ? -10 : 30)},${tie + 10} l-8,36 l16,0 Z`} fill="#d9a441" stroke={INK} strokeWidth={2.5} />
      </g>
    );
  };
  return (
    <g>
      {side(-1)}{side(1)}
      <rect x={x - 130} y={y - 50} width={w + 260} height={60} rx={6} fill={col} stroke={INK} strokeWidth={4} />
      <path d={`M${x - 130},${y + 10} ${Array.from({ length: 10 }, (_, i) => `q${(w + 260) / 20},24 ${(w + 260) / 10},0`).join(" ")}`} fill={col} stroke={INK} strokeWidth={4} />
      <rect x={x - 130} y={y - 50} width={w + 260} height={12} fill="#d9a441" stroke={INK} strokeWidth={3} />
    </g>
  );
};

/** Fireplace with brick surround, mantel, grate and flickering fire. */
export const Fireplace: React.FC<{ x: number; floorY: number; f: number; w?: number }> = ({ x, floorY, f, w = 400 }) => {
  const h = 330, top = floorY - h;
  const fl = (i: number) => Math.sin(f / 3 + i * 1.7) * 6 + Math.sin(f / 5.3 + i) * 4;
  return (
    <g>
      <rect x={x - w / 2 - 20} y={top - 6} width={w + 40} height={h + 6} fill="#000" opacity={0.2} transform="translate(8,6)" />
      <rect x={x - w / 2} y={top} width={w} height={h} fill="#e9e1cf" stroke={INK} strokeWidth={5} />
      <rect x={x - w / 2} y={top} width={22} height={h} fill={HI} />
      <rect x={x + w / 2 - 22} y={top} width={22} height={h} fill={SH} />
      {/* bricks around opening */}
      <rect x={x - w / 2 + 50} y={top + 70} width={w - 100} height={h - 70} fill="#9a4a35" stroke={INK} strokeWidth={4} />
      {Array.from({ length: 9 }, (_, r) => Array.from({ length: 8 }, (_, i) => (
        <rect key={`${r}${i}`} x={x - w / 2 + 50 + i * 38 - (r % 2) * 19} y={top + 70 + r * 28} width={38} height={28} fill="none" stroke="#6e3022" strokeWidth={2} />
      )))}
      {/* opening */}
      <path d={`M${x - 110},${floorY} L${x - 110},${top + 140} Q${x},${top + 90} ${x + 110},${top + 140} L${x + 110},${floorY} Z`} fill="#1a1210" stroke={INK} strokeWidth={5} />
      <defs><radialGradient id="fireglow" cx="0.5" cy="0.8" r="0.6"><stop offset="0" stopColor="#ffb347" stopOpacity="0.85" /><stop offset="1" stopColor="#ffb347" stopOpacity="0" /></radialGradient></defs>
      <ellipse cx={x} cy={floorY - 50} rx={150 + fl(9)} ry={110} fill="url(#fireglow)" />
      {/* logs + flames */}
      <g stroke={INK} strokeWidth={3}>
        <rect x={x - 80} y={floorY - 44} width={160} height={22} rx={10} fill="#5a3b22" /><rect x={x - 60} y={floorY - 62} width={130} height={20} rx={10} fill="#6b4a2e" transform={`rotate(-8 ${x} ${floorY - 52})`} />
      </g>
      {[-50, -15, 20, 52].map((dx, i) => (
        <g key={i}>
          <path d={`M${x + dx - 24},${floorY - 50} Q${x + dx - 26 + fl(i)},${floorY - 110 - i * 8} ${x + dx + fl(i + 3) * 0.6},${floorY - 150 - (i % 2) * 20 + fl(i + 1)} Q${x + dx + 26 + fl(i + 2)},${floorY - 100} ${x + dx + 24},${floorY - 50} Z`} fill="#f2873a" stroke={INK} strokeWidth={3} />
          <path d={`M${x + dx - 12},${floorY - 50} Q${x + dx - 10 + fl(i)},${floorY - 90} ${x + dx + fl(i + 3) * 0.4},${floorY - 110 + fl(i + 1)} Q${x + dx + 12},${floorY - 86} ${x + dx + 12},${floorY - 50} Z`} fill="#ffd166" />
        </g>
      ))}
      <rect x={x - 120} y={floorY - 26} width={240} height={10} fill="#2a2a2e" stroke={INK} strokeWidth={3} />
      {/* mantel shelf */}
      <rect x={x - w / 2 - 30} y={top - 24} width={w + 60} height={30} fill="#7a5532" stroke={INK} strokeWidth={5} />
      <rect x={x - w / 2 - 30} y={top - 24} width={w + 60} height={8} fill={HI} />
      <rect x={x - w / 2 - 14} y={top + 6} width={w + 28} height={14} fill="#6b4a2e" stroke={INK} strokeWidth={3} />
      {/* hearth */}
      <rect x={x - w / 2 - 30} y={floorY - 6} width={w + 60} height={26} fill="#8a8580" stroke={INK} strokeWidth={4} />
      {/* poker set */}
      <g stroke={INK} strokeWidth={4}><line x1={x + w / 2 + 40} y1={floorY} x2={x + w / 2 + 40} y2={floorY - 130} /><circle cx={x + w / 2 + 40} cy={floorY - 136} r={8} fill="#c9a227" /><line x1={x + w / 2 + 50} y1={floorY} x2={x + w / 2 + 62} y2={floorY - 110} /><rect x={x + w / 2 + 26} y={floorY - 8} width={44} height={10} fill="#3a3a3e" /></g>
    </g>
  );
};

/** Mantel clock with swinging pendulum window. */
export const MantelClock: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => {
  const a = Math.sin(f / 9) * 14;
  const min = (f * 0.5) % 360;
  return (
    <g transform={`translate(${x},${y})`} stroke={INK} strokeWidth={3.5}>
      <path d="M-50,0 L-50,-90 Q-50,-140 0,-140 Q50,-140 50,-90 L50,0 Z" fill="#6b4a2e" />
      <path d="M30,-130 Q50,-120 50,-90 L50,0 L36,0 L36,-90 Z" fill={SH} stroke="none" />
      <circle cx={0} cy={-92} r={32} fill="#f3ecd8" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={Math.sin((i * Math.PI) / 6) * 26} y1={-92 - Math.cos((i * Math.PI) / 6) * 26} x2={Math.sin((i * Math.PI) / 6) * 22} y2={-92 - Math.cos((i * Math.PI) / 6) * 22} strokeWidth={2} />)}
      <line x1={0} y1={-92} x2={Math.sin((min * Math.PI) / 180) * 22} y2={-92 - Math.cos((min * Math.PI) / 180) * 22} strokeWidth={2.5} />
      <line x1={0} y1={-92} x2={12} y2={-98} strokeWidth={3} />
      <rect x={-18} y={-52} width={36} height={44} fill="#2a1e14" strokeWidth={2.5} />
      <g transform={`translate(0,-52) rotate(${a})`}><line x1={0} y1={0} x2={0} y2={32} stroke="#c9a227" strokeWidth={2.5} /><circle cx={0} cy={34} r={6} fill="#c9a227" strokeWidth={2} /></g>
      <rect x={-58} y={0} width={116} height={10} fill="#5a3b22" />
    </g>
  );
};

/** Candlestick with flickering flame. */
export const Candle: React.FC<{ x: number; y: number; f: number; seed?: number }> = ({ x, y, f, seed = 0 }) => (
  <g transform={`translate(${x},${y})`} stroke={INK} strokeWidth={3}>
    <path d="M-18,0 L18,0 L10,-10 L4,-50 L-4,-50 L-10,-10 Z" fill="#c9a227" />
    <rect x={-7} y={-100} width={14} height={50} fill="#f6efdc" />
    <path d={`M0,-102 q${-8 + Math.sin(f / 3 + seed) * 2},-14 ${Math.sin(f / 4 + seed) * 3},-28 q8,14 0,28 Z`} fill="#ffd166" />
  </g>
);

/** Wing-back armchair with cushion and lace antimacassar. */
export const Armchair: React.FC<{ x: number; floorY: number; col?: string; dark?: string; flip?: boolean }> = ({ x, floorY, col = "#4f6f5a", dark = "#3c5646", flip }) => (
  <g transform={`translate(${x},${floorY}) scale(${flip ? -1 : 1},1)`} stroke={INK} strokeLinejoin="round">
    <ellipse cx={0} cy={4} rx={170} ry={16} fill="#000" opacity={0.3} stroke="none" />
    <g strokeWidth={4} fill="#4a2f1e"><path d="M-120,-10 L-128,4 L-114,4 Z" /><path d="M120,-10 L128,4 L114,4 Z" /></g>
    <path d="M-110,-330 Q-115,-380 -60,-385 L60,-385 Q115,-380 110,-330 L110,-150 L-110,-150 Z" fill={col} strokeWidth={5} />
    <path d="M60,-385 Q115,-380 110,-330 L110,-150 L70,-150 L70,-370 Z" fill={dark} stroke="none" />
    {[-50, 0, 50].map((bx) => [-320, -260, -200].map((by) => <circle key={`${bx}${by}`} cx={bx} cy={by} r={4} fill={dark} strokeWidth={1.5} />))}
    <path d="M-60,-385 L60,-385 L52,-330 Q0,-318 -52,-330 Z" fill="#f2ecdd" strokeWidth={2.5} />
    <path d="M-52,-330 q8,8 16,0 q8,8 16,0 q8,8 16,0 q8,8 16,0 q8,8 16,0 q8,8 16,0 q8,8 8,0" fill="none" strokeWidth={2} />
    <path d="M-150,-260 Q-160,-300 -120,-300 L-100,-300 L-100,-120 L-150,-120 Z" fill={col} strokeWidth={5} />
    <path d="M150,-260 Q160,-300 120,-300 L100,-300 L100,-120 L150,-120 Z" fill={dark} strokeWidth={5} />
    <path d="M-140,-150 L140,-150 L135,-10 L-135,-10 Z" fill={col} strokeWidth={5} />
    <path d="M70,-150 L140,-150 L135,-10 L70,-10 Z" fill={dark} stroke="none" />
    <path d="M-100,-175 Q0,-200 100,-175 L100,-140 Q0,-128 -100,-140 Z" fill={col} strokeWidth={4} />
    <path d="M-100,-150 Q0,-142 100,-150" fill="none" strokeWidth={2} opacity={0.6} />
    <path d="M-80,-230 q30,-20 70,-6 q10,30 -10,44 q-40,8 -60,-8 Z" fill="#c9a227" strokeWidth={3} />
    <path d="M-60,-220 q20,-6 40,4" fill="none" strokeWidth={2} opacity={0.5} />
    <rect x={-140} y={-24} width={280} height={14} fill="#000" opacity={0.15} stroke="none" />
  </g>
);

/** Small round side table with lace doily. */
export const SideTable: React.FC<{ x: number; floorY: number; top?: number }> = ({ x, floorY, top = 210 }) => (
  <g transform={`translate(${x},${floorY})`} stroke={INK} strokeLinejoin="round">
    <ellipse cx={0} cy={4} rx={90} ry={12} fill="#000" opacity={0.3} stroke="none" />
    <path d={`M-8,${-top} L-8,-30 L-60,0 M8,${-top} L8,-30 L60,0 M0,-30 L0,0`} fill="none" stroke="#4a2f1e" strokeWidth={9} strokeLinecap="round" />
    <path d={`M-8,${-top} L-8,-30 L-60,0 M8,${-top} L8,-30 L60,0`} fill="none" strokeWidth={2.5} />
    <ellipse cx={0} cy={-top} rx={95} ry={18} fill="#6b4a2e" strokeWidth={4} />
    <path d={`M-95,${-top} q0,14 95,18 q95,-4 95,-18 l0,12 q0,16 -95,20 q-95,-4 -95,-20 Z`} fill="#4a2f1e" strokeWidth={3} />
    <ellipse cx={0} cy={-top - 2} rx={60} ry={11} fill="#f2ecdd" strokeWidth={2} />
    <path d={`M-60,${-top - 2} ${Array.from({ length: 8 }, () => "q7.5,8 15,0").join(" ")}`} fill="none" strokeWidth={1.5} transform={`translate(0,4)`} />
  </g>
);

/** Rotary telephone base (cradle empty or with handset). Returns also the cord socket at (x-30, y-10). */
export const RotaryPhone: React.FC<{ x: number; y: number; handset?: boolean; ring?: number }> = ({ x, y, handset, ring = 0 }) => (
  <g transform={`translate(${x + ring},${y})`} stroke={INK} strokeWidth={3.5} strokeLinejoin="round">
    <path d="M-62,0 L-48,-46 L48,-46 L62,0 Z" fill="#20202a" />
    <path d="M30,-46 L48,-46 L62,0 L40,0 Z" fill="#000" opacity={0.35} stroke="none" />
    <path d="M-40,-44 L-30,-30 L30,-30 L40,-44" fill="none" strokeWidth={2} opacity={0.6} />
    <circle cx={0} cy={-22} r={20} fill="#e2ddcc" strokeWidth={3} />
    {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={Math.cos((i / 10) * Math.PI * 1.6 + 2.2) * 13} cy={-22 + Math.sin((i / 10) * Math.PI * 1.6 + 2.2) * 13} r={3} fill="#20202a" strokeWidth={1} />)}
    <circle cx={0} cy={-22} r={5} fill="#c9a227" strokeWidth={1.5} />
    <path d="M-44,-46 L-38,-58 L-24,-58 L-20,-46 M44,-46 L38,-58 L24,-58 L20,-46" fill="#20202a" />
    {handset ? <path d="M-50,-62 Q0,-78 50,-62 L54,-52 Q0,-66 -54,-52 Z" fill="#20202a" /> : null}
  </g>
);

/** Phone handset held at the ear, drawn at the hand position (hx, hy) in screen coords. */
export const Handset: React.FC<{ x: number; y: number; rot?: number; s?: number }> = ({ x, y, rot = -60, s = 1 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} stroke={INK} strokeWidth={3.5} strokeLinejoin="round">
    <path d="M-48,-6 Q0,-22 48,-6 L50,6 Q0,-8 -50,6 Z" fill="#20202a" />
    <ellipse cx={-46} cy={4} rx={14} ry={10} fill="#20202a" /><ellipse cx={46} cy={4} rx={14} ry={10} fill="#20202a" />
    <path d="M-30,-10 Q0,-18 30,-10" fill="none" stroke="#fff" strokeWidth={2} opacity={0.3} />
  </g>
);

/** Curly phone cord between two points. */
export const CurlyCord: React.FC<{ x1: number; y1: number; x2: number; y2: number; sag?: number }> = ({ x1, y1, x2, y2, sag = 80 }) => {
  const n = 40;
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const bx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const by = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    pts.push(`${bx + Math.cos(i * 1.9) * 6},${by + Math.sin(i * 1.9) * 6}`);
  }
  return <polyline points={pts.join(" ")} fill="none" stroke="#20202a" strokeWidth={3} strokeLinejoin="round" />;
};

/** Standard lamp with fringed shade and warm light cone. */
export const FloorLamp: React.FC<{ x: number; floorY: number; f: number; on?: boolean }> = ({ x, floorY, f, on = true }) => (
  <g>
    {on ? <path d={`M${x - 70},${floorY - 420} L${x + 70},${floorY - 420} L${x + 260},${floorY} L${x - 260},${floorY} Z`} fill="#ffd98a" opacity={0.1 + Math.sin(f / 13) * 0.01} /> : null}
    {on ? <ellipse cx={x} cy={floorY - 470} rx={120} ry={90} fill="#ffd98a" opacity={0.14} /> : null}
    <g stroke={INK} strokeLinejoin="round">
      <ellipse cx={x} cy={floorY + 2} rx={60} ry={10} fill="#000" opacity={0.3} stroke="none" />
      <path d={`M${x - 40},${floorY} L${x + 40},${floorY} L${x + 20},${floorY - 20} L${x - 20},${floorY - 20} Z`} fill="#c9a227" strokeWidth={3.5} />
      <rect x={x - 5} y={floorY - 420} width={10} height={400} fill="#c9a227" strokeWidth={3} />
      <rect x={x - 3} y={floorY - 420} width={3} height={400} fill="#fff" opacity={0.4} stroke="none" />
      <path d={`M${x - 60},${floorY - 520} L${x + 60},${floorY - 520} L${x + 90},${floorY - 420} L${x - 90},${floorY - 420} Z`} fill={on ? "#f6d58e" : "#d8c49a"} strokeWidth={4} />
      <path d={`M${x + 30},${floorY - 520} L${x + 60},${floorY - 520} L${x + 90},${floorY - 420} L${x + 50},${floorY - 420} Z`} fill="#000" opacity={0.12} stroke="none" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={x - 86 + i * 15.6} y1={floorY - 420} x2={x - 86 + i * 15.6 + Math.sin(f / 10 + i) * 1.5} y2={floorY - 404} strokeWidth={2.5} stroke="#a8812a" />)}
    </g>
  </g>
);

/** Bookcase with varied books, a few lying flat, and ornaments. */
export const Bookcase: React.FC<{ x: number; floorY: number; w?: number; h?: number }> = ({ x, floorY, w = 240, h = 560 }) => {
  const top = floorY - h;
  const shelves = 4;
  const sh = (h - 60) / shelves;
  const cols = ["#8e2b25", "#2f4a6a", "#4f7a5a", "#c9a227", "#6b4f36", "#5a4a6a", "#a0522d"];
  return (
    <g stroke={INK} strokeLinejoin="round">
      <rect x={x - w / 2 + 8} y={top + 8} width={w} height={h} fill="#000" opacity={0.25} stroke="none" />
      <rect x={x - w / 2} y={top} width={w} height={h} fill="#5a3b22" strokeWidth={5} />
      <rect x={x - w / 2 + 16} y={top + 30} width={w - 32} height={h - 50} fill="#2e1e12" strokeWidth={3} />
      {Array.from({ length: shelves }, (_, r) => {
        const by = top + 30 + (r + 1) * sh;
        let cx = x - w / 2 + 20;
        const books: React.ReactNode[] = [];
        let k = 0;
        while (cx < x + w / 2 - 40) {
          const bw = 14 + ((r * 7 + k * 5) % 4) * 4, bh = sh - 18 - ((r + k * 3) % 4) * 8;
          if ((r * 5 + k) % 9 === 4) { // flat stack
            books.push(<g key={k}><rect x={cx} y={by - 14} width={56} height={14} fill={cols[(k + 2) % 7]} strokeWidth={2} /><rect x={cx + 4} y={by - 28} width={50} height={14} fill={cols[(k + 4) % 7]} strokeWidth={2} /></g>);
            cx += 60;
          } else {
            books.push(<g key={k}><rect x={cx} y={by - bh} width={bw} height={bh} fill={cols[(r * 3 + k) % 7]} strokeWidth={2} /><line x1={cx + 2} y1={by - bh + 10} x2={cx + bw - 2} y2={by - bh + 10} stroke="#e0c070" strokeWidth={2} /><line x1={cx + 2} y1={by - 12} x2={cx + bw - 2} y2={by - 12} stroke="#e0c070" strokeWidth={2} /></g>);
            cx += bw + 1;
          }
          k++;
        }
        return <g key={r}>{books}<rect x={x - w / 2 + 16} y={by} width={w - 32} height={12} fill="#6b4a2e" strokeWidth={3} /></g>;
      })}
      <rect x={x - w / 2 - 10} y={top - 16} width={w + 20} height={22} fill="#6b4a2e" strokeWidth={4} />
      <rect x={x + w / 2 - 22} y={top} width={22} height={h} fill={SH} stroke="none" />
    </g>
  );
};

/** Potted fern / plant. */
export const Plant: React.FC<{ x: number; y: number; s?: number; f: number; pot?: string }> = ({ x, y, s = 1, f, pot = "#b5553a" }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} stroke={INK} strokeLinejoin="round">
    {Array.from({ length: 9 }, (_, i) => {
      const a = -80 + i * 20 + Math.sin(f / 30 + i) * 2;
      const r = 90 + (i % 3) * 20;
      const ex = Math.sin((a * Math.PI) / 180) * r, ey = -Math.cos((a * Math.PI) / 180) * r * 0.9 - 40;
      return <path key={i} d={`M0,-40 Q${ex * 0.4},${ey * 0.9} ${ex},${ey} Q${ex * 0.5},${ey * 0.6 + 10} 0,-40 Z`} fill={i % 2 ? "#4f7a3a" : "#5e8c46"} strokeWidth={2.5} />;
    })}
    <path d="M-40,-50 L40,-50 L30,0 L-30,0 Z" fill={pot} strokeWidth={4} />
    <rect x={-46} y={-60} width={92} height={14} fill={pot} strokeWidth={4} />
    <path d="M14,-46 L30,-46 L22,0 L10,0 Z" fill="#000" opacity={0.2} stroke="none" />
  </g>
);

/** Sleeping cat (tail flicks). */
export const Cat: React.FC<{ x: number; y: number; f: number; col?: string; s?: number }> = ({ x, y, f, col = "#d98a3a", s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} stroke={INK} strokeWidth={3.5} strokeLinejoin="round">
    <ellipse cx={0} cy={4} rx={70} ry={10} fill="#000" opacity={0.25} stroke="none" />
    <path d={`M50,-10 Q${90 + Math.sin(f / 12) * 10},${-20 + Math.sin(f / 12) * 6} ${70 + Math.sin(f / 12) * 14},-46`} fill="none" stroke={col} strokeWidth={12} strokeLinecap="round" />
    <path d={`M50,-10 Q${90 + Math.sin(f / 12) * 10},${-20 + Math.sin(f / 12) * 6} ${70 + Math.sin(f / 12) * 14},-46`} fill="none" strokeWidth={2} opacity={0} />
    <ellipse cx={0} cy={-20} rx={60} ry={26 + Math.sin(f / 20) * 1.5} fill={col} />
    <path d="M-20,-44 q10,10 0,24 M0,-46 q10,10 0,24 M20,-44 q10,10 0,24" fill="none" stroke="#a8622a" strokeWidth={3} />
    <circle cx={-52} cy={-26} r={22} fill={col} />
    <path d="M-68,-40 L-66,-60 L-54,-46 Z M-46,-46 L-36,-62 L-34,-40 Z" fill={col} />
    <path d="M-62,-26 q5,4 10,0 M-46,-26 q5,4 10,0" fill="none" strokeWidth={2.5} />
    <circle cx={-50} cy={-18} r={2.5} fill="#e88" stroke="none" />
  </g>
);

/** Night sky with stars, optional moon, and lightning bolt at `flash` > 0. */
export const NightSkyFill: React.FC<{ f: number; w: number; h: number; x?: number; y?: number; flash?: number; rain?: boolean; seed?: number }> = ({ f, w, h, x = 0, y = 0, flash = 0, rain, seed = 0 }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={flash > 0.5 ? "#c9d4ff" : "#141a33"} />
    <rect x={x} y={y + h * 0.6} width={w} height={h * 0.4} fill="#1d2546" opacity={flash > 0.5 ? 0 : 1} />
    {/* far trees/hedge silhouette */}
    <path d={`M${x},${y + h * 0.78} ${Array.from({ length: 12 }, (_, i) => `q${w / 24},${-30 - ((i + seed) % 3) * 12} ${w / 12},0`).join(" ")} L${x + w},${y + h} L${x},${y + h} Z`} fill={flash > 0.5 ? "#5a6a8a" : "#0c1022"} />
    {flash > 0.3 ? <path d={`M${x + w * 0.62},${y} L${x + w * 0.55},${y + h * 0.3} L${x + w * 0.62},${y + h * 0.3} L${x + w * 0.5},${y + h * 0.65} L${x + w * 0.66},${y + h * 0.25} L${x + w * 0.59},${y + h * 0.25} L${x + w * 0.68},${y} Z`} fill="#fffbe0" stroke={INK} strokeWidth={2} /> : null}
    {rain ? <g stroke="#7d8fc4" strokeWidth={2.5} strokeLinecap="round">{Array.from({ length: 40 }, (_, i) => {
      const xx = x + ((i * 61 + f * 3) % w), yy = y + ((i * 97 + f * 26) % (h + 40)) - 40;
      return <line key={i} x1={xx} y1={yy} x2={xx - 6} y2={yy + 30} />;
    })}</g> : null}
    {/* drops running down the glass */}
    {rain ? <g fill="#9fb3e0" opacity={0.8}>{Array.from({ length: 10 }, (_, i) => {
      const xx = x + ((i * 137) % w), yy = y + ((i * 53 + f * (1.5 + (i % 3))) % h);
      return <g key={i}><circle cx={xx} cy={yy} r={4} /><line x1={xx} y1={yy - 22} x2={xx} y2={yy} stroke="#9fb3e0" strokeWidth={2} /></g>;
    })}</g> : null}
  </g>
);
