// Amazon rainforest parts for weird-history videos (made for Juliane Koepcke, reusable).
// Same rules as Decor/ShipDetail: base colour + shadow tone + highlight tone, texture lines, ink outline, cast shadows.
// Every part is a pure function of props + frame.
import React from "react";
import { INK } from "./Stickman";

const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const SH = "rgba(10,20,10,0.30)";
const HI = "rgba(255,255,230,0.20)";

/** A cluster of leaves (canopy blob), drawn as overlapping lobes with a darker underside. */
export const LeafCluster: React.FC<{ x: number; y: number; r: number; col?: string; dark?: string; light?: string; seed?: number; f?: number; sway?: number }> = ({ x, y, r, col = "#3f7a3a", dark = "#2c5a2b", light = "#5f9a4a", seed = 0, f = 0, sway = 0 }) => {
  const n = 7;
  const dx = Math.sin((f + seed * 13) / 40) * sway;
  const lobes = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + seed;
    const rr = r * (0.55 + rnd(seed * 7 + i) * 0.25);
    return { cx: Math.cos(a) * r * 0.45, cy: Math.sin(a) * r * 0.32, rr };
  });
  return (
    <g transform={`translate(${x + dx},${y})`}>
      <g fill={dark} stroke={INK} strokeWidth={3.5}>{lobes.map((l, i) => <circle key={i} cx={l.cx} cy={l.cy + r * 0.08} r={l.rr} />)}</g>
      <g fill={dark}>{lobes.map((l, i) => <circle key={i} cx={l.cx} cy={l.cy + r * 0.08} r={l.rr - 2} />)}</g>
      <g fill={col}>{lobes.map((l, i) => <circle key={i} cx={l.cx - r * 0.04} cy={l.cy - r * 0.04} r={l.rr * 0.86} />)}</g>
      <g fill={light} opacity={0.8}>{lobes.slice(0, 4).map((l, i) => <circle key={i} cx={l.cx - r * 0.12} cy={l.cy - r * 0.14} r={l.rr * 0.4} />)}</g>
      <g stroke={INK} strokeWidth={2} opacity={0.35} fill="none">{lobes.map((l, i) => <path key={i} d={`M${l.cx - l.rr * 0.4},${l.cy + l.rr * 0.2} q${l.rr * 0.3},${-l.rr * 0.25} ${l.rr * 0.6},0`} />)}</g>
    </g>
  );
};

/** Tall rainforest trunk with buttress roots, bark lines, moss patches and a liana. */
export const TreeTrunk: React.FC<{ x: number; floorY: number; w?: number; top?: number; col?: string; dark?: string; seed?: number; liana?: boolean }> = ({ x, floorY, w = 90, top = -200, col = "#7a5f45", dark = "#5c4532", seed = 0, liana = true }) => {
  const h = floorY - top;
  return (
    <g>
      <ellipse cx={x} cy={floorY + 6} rx={w * 1.6} ry={18} fill="#000" opacity={0.25} />
      {/* buttress roots */}
      <path d={`M${x - w / 2},${floorY - 160} Q${x - w * 0.9},${floorY - 40} ${x - w * 1.7},${floorY + 4} L${x - w * 0.4},${floorY + 4} Z`} fill={dark} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M${x + w / 2},${floorY - 180} Q${x + w * 0.95},${floorY - 50} ${x + w * 1.5},${floorY + 4} L${x + w * 0.35},${floorY + 4} Z`} fill={col} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <rect x={x - w / 2} y={top} width={w} height={h + 4} fill={col} stroke={INK} strokeWidth={4} />
      <rect x={x + w * 0.18} y={top} width={w * 0.32} height={h + 4} fill={dark} opacity={0.7} />
      <rect x={x - w * 0.42} y={top} width={w * 0.12} height={h} fill={HI} />
      {/* bark */}
      <g stroke={INK} strokeWidth={2.2} opacity={0.4} fill="none">
        {Array.from({ length: Math.floor(h / 70) }, (_, i) => <path key={i} d={`M${x - w * 0.3 + rnd(seed + i) * w * 0.5},${top + 30 + i * 70} q6,22 -2,44`} />)}
      </g>
      {/* moss */}
      <g fill="#6f9a3e" stroke={INK} strokeWidth={2}>
        {Array.from({ length: 3 }, (_, i) => <path key={i} d={`M${x - w / 2},${top + 120 + i * (h / 3.2)} q${w * 0.3},-18 ${w * 0.55},4 q-${w * 0.2},14 -${w * 0.55},10 Z`} />)}
      </g>
      {/* liana */}
      {liana ? <path d={`M${x - w / 2 - 6},${top + 40} Q${x + w},${top + h * 0.3} ${x - w / 2},${top + h * 0.55} T${x + w * 0.6},${floorY - 60}`} fill="none" stroke="#4d6b2a" strokeWidth={9} strokeLinecap="round" /> : null}
      {liana ? <path d={`M${x - w / 2 - 6},${top + 40} Q${x + w},${top + h * 0.3} ${x - w / 2},${top + h * 0.55} T${x + w * 0.6},${floorY - 60}`} fill="none" stroke={INK} strokeWidth={2} opacity={0.5} strokeDasharray="10 14" /> : null}
      {/* bromeliad perched on the trunk */}
      <g transform={`translate(${x - w / 2},${top + h * 0.38})`} stroke={INK} strokeWidth={2.5}>
        <path d="M0,0 q-30,-30 -40,-60 q24,20 40,46 q-6,-34 6,-64 q8,34 2,64 q16,-26 40,-40 q-14,30 -48,54 Z" fill="#8fb24a" />
        <path d="M-2,-6 l-4,-22 l8,0 Z" fill="#d6453a" />
      </g>
    </g>
  );
};

/** Fern that sways a little. */
export const Fern: React.FC<{ x: number; y: number; s?: number; f: number; col?: string; seed?: number; flip?: boolean }> = ({ x, y, s = 1, f, col = "#4f8a3a", seed = 0, flip }) => {
  const a = Math.sin((f + seed * 20) / 35) * 3;
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
      {[-60, -30, 0, 28, 56].map((ang, i) => (
        <g key={i} transform={`rotate(${ang + a})`}>
          <path d="M0,0 Q10,-80 0,-150" fill="none" stroke="#2f5a26" strokeWidth={4} />
          {Array.from({ length: 7 }, (_, k) => {
            const yy = -18 - k * 19, w = 34 - k * 4;
            return <g key={k}><path d={`M1,${yy} q${w * 0.6},-12 ${w},${-2}`} fill={i % 2 ? col : "#3f7a30"} /><path d={`M-1,${yy} q${-w * 0.6},-12 ${-w},${-2}`} fill={i % 2 ? "#3f7a30" : col} /></g>;
          })}
        </g>
      ))}
    </g>
  );
};

/** Big foreground leaf (banana / heliconia type) with midrib and side veins, optional tear. */
export const BigLeaf: React.FC<{ x: number; y: number; s?: number; rot?: number; f?: number; col?: string; dark?: string; seed?: number }> = ({ x, y, s = 1, rot = 0, f = 0, col = "#3d7f3a", dark = "#2b5e2a", seed = 0 }) => {
  const sw = Math.sin((f + seed * 30) / 30) * 2.5;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot + sw}) scale(${s})`} stroke={INK} strokeWidth={4} strokeLinejoin="round">
      <path d="M0,0 L0,-60" stroke="#2f5a26" strokeWidth={10} />
      <path d="M0,-50 Q-120,-150 -20,-420 Q120,-260 0,-50 Z" fill={col} />
      <path d="M0,-50 Q60,-220 -20,-420 Q120,-260 0,-50 Z" fill={dark} strokeWidth={0} />
      <path d="M0,-50 Q30,-240 -20,-418" fill="none" strokeWidth={3} />
      <g strokeWidth={2} opacity={0.5} fill="none">{Array.from({ length: 9 }, (_, i) => { const t = 0.12 + i * 0.09; const cy = -50 - t * 360; const cx = 30 * Math.sin(t * Math.PI) - 20 * t; return <g key={i}><path d={`M${cx},${cy} q-40,-6 -64,-34`} /><path d={`M${cx},${cy} q30,-8 50,-36`} /></g>; })}</g>
      <path d="M-58,-200 l26,8 l-22,14" fill="none" strokeWidth={3} />
    </g>
  );
};

/** Hanging vines from the top of frame. */
export const Vines: React.FC<{ f: number; xs: number[]; y0?: number; len?: number }> = ({ f, xs, y0 = -40, len = 380 }) => (
  <g>
    {xs.map((x, i) => {
      const l = len * (0.6 + rnd(i + x) * 0.6);
      const sw = Math.sin((f + i * 17) / 45) * 12;
      return (
        <g key={i}>
          <path d={`M${x},${y0} Q${x + sw},${y0 + l * 0.5} ${x + sw * 1.6},${y0 + l}`} fill="none" stroke="#3e5f24" strokeWidth={6} strokeLinecap="round" />
          <path d={`M${x},${y0} Q${x + sw},${y0 + l * 0.5} ${x + sw * 1.6},${y0 + l}`} fill="none" stroke={INK} strokeWidth={1.6} opacity={0.6} />
          {Array.from({ length: 5 }, (_, k) => { const t = 0.2 + k * 0.17; const lx = x + sw * t * 1.4, ly = y0 + l * t; return <path key={k} d={`M${lx},${ly} q${k % 2 ? 18 : -18},4 ${k % 2 ? 22 : -22},20 q${k % 2 ? -14 : 14},-2 ${k % 2 ? -22 : 22},-20 Z`} fill="#5f9a3e" stroke={INK} strokeWidth={2} />; })}
        </g>
      );
    })}
  </g>
);

/** Full rainforest set (interior of the forest). floorY = ground line. Layers: hazy far trees, mid trunks, canopy, vines, light rays, floor litter. */
export const Rainforest: React.FC<{ f: number; floorY?: number; seed?: number; rays?: boolean; dim?: number; ground?: boolean }> = ({ f, floorY = 900, seed = 0, rays = true, dim = 0, ground = true }) => (
  <g>
    <defs>
      <linearGradient id="rfSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfe6b8" /><stop offset="1" stopColor="#7fa86a" /></linearGradient>
      <linearGradient id="rfRay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff8d0" stopOpacity="0.55" /><stop offset="1" stopColor="#fff8d0" stopOpacity="0" /></linearGradient>
    </defs>
    <rect x={-400} y={-300} width={2720} height={1700} fill="url(#rfSky)" />
    {/* far hazy trees */}
    <g opacity={0.55}>
      {Array.from({ length: 12 }, (_, i) => { const x = -200 + i * 210 + rnd(seed + i) * 80; return <rect key={i} x={x} y={-100} width={26 + rnd(i) * 20} height={floorY + 100} fill="#6d9264" />; })}
      {Array.from({ length: 14 }, (_, i) => <LeafCluster key={i} x={-200 + i * 180} y={60 + rnd(seed + i * 3) * 120} r={130} col="#7aa06a" dark="#698f5c" light="#8fb47c" seed={seed + i} />)}
    </g>
    {/* mid trunks */}
    {Array.from({ length: 5 }, (_, i) => { const x = 120 + i * 430 + rnd(seed * 3 + i) * 120; return <TreeTrunk key={i} x={x} floorY={floorY - 40} w={52 + rnd(i + seed) * 30} top={-120} col="#8a7258" dark="#6c5844" seed={i + seed} liana={i % 2 === 0} />; })}
    {/* canopy */}
    {Array.from({ length: 11 }, (_, i) => <LeafCluster key={i} x={-160 + i * 210} y={-20 + rnd(seed + i * 5) * 90} r={150} seed={seed + i * 2} f={f} sway={4} />)}
    {/* light rays */}
    {rays ? Array.from({ length: 4 }, (_, i) => { const x = 300 + i * 420 + rnd(seed + i) * 100; const o = 0.6 + 0.4 * Math.sin((f + i * 40) / 50); return <path key={i} d={`M${x},-40 L${x + 90},-40 L${x + 300},${floorY + 40} L${x + 120},${floorY + 40} Z`} fill="url(#rfRay)" opacity={o} />; }) : null}
    <Vines f={f} xs={[80, 380, 760, 1150, 1500, 1820].map((v) => v + rnd(seed) * 60)} />
    {ground ? (
      <g>
        <path d={`M-400,${floorY - 30} Q400,${floorY - 60} 960,${floorY - 36} T2320,${floorY - 30} L2320,1500 L-400,1500 Z`} fill="#5c4a30" stroke={INK} strokeWidth={4} />
        <path d={`M-400,${floorY - 10} Q500,${floorY - 30} 960,${floorY - 14} T2320,${floorY - 10} L2320,1500 L-400,1500 Z`} fill="#4a3b26" />
        {/* leaf litter */}
        {Array.from({ length: 70 }, (_, i) => { const x = -300 + rnd(seed + i * 2) * 2500, y = floorY - 20 + rnd(seed + i * 3) * 220; const c = ["#a0743a", "#7a5a2c", "#b58a45", "#6b7a34"][i % 4]; return <path key={i} d={`M${x},${y} q12,-10 26,0 q-12,10 -26,0 Z`} fill={c} stroke={INK} strokeWidth={1.5} transform={`rotate(${rnd(i) * 180} ${x + 13} ${y})`} />; })}
        {Array.from({ length: 8 }, (_, i) => <Fern key={i} x={-100 + i * 300 + rnd(seed + i) * 80} y={floorY + 10 + (i % 2) * 30} s={0.7 + rnd(i) * 0.4} f={f} seed={i} flip={i % 2 === 1} />)}
      </g>
    ) : null}
    {dim ? <rect x={-400} y={-300} width={2720} height={1700} fill="#0a1a10" opacity={dim} /> : null}
  </g>
);

/** Small jungle stream seen from the side/above: water band with ripples, stones, muddy banks with roots. */
export const Stream: React.FC<{ f: number; y: number; h?: number; flow?: number; col?: string; wide?: boolean }> = ({ f, y, h = 160, flow = 1, col = "#6f8f7a", wide }) => (
  <g>
    <path d={`M-400,${y - 18} Q400,${y - 34} 960,${y - 20} T2320,${y - 16} L2320,${y + h + 30} Q1300,${y + h + 10} 960,${y + h + 24} T-400,${y + h + 20} Z`} fill="#6b5232" stroke={INK} strokeWidth={4} />
    <path d={`M-400,${y} Q400,${y - 14} 960,${y} T2320,${y + 4} L2320,${y + h} Q1300,${y + h - 16} 960,${y + h} T-400,${y + h - 6} Z`} fill={col} stroke={INK} strokeWidth={4} />
    <path d={`M-400,${y + h * 0.55} Q400,${y + h * 0.45} 960,${y + h * 0.58} T2320,${y + h * 0.6} L2320,${y + h} Q1300,${y + h - 16} 960,${y + h} T-400,${y + h - 6} Z`} fill="#000" opacity={0.15} />
    {/* moving ripples */}
    <g stroke="#e8f2ea" strokeWidth={3.5} strokeLinecap="round" opacity={0.75} fill="none">
      {Array.from({ length: wide ? 22 : 14 }, (_, i) => { const x = ((i * 233 + f * 3 * flow) % 2600) - 340; const yy = y + 18 + ((i * 47) % (h - 40)); return <path key={i} d={`M${x},${yy} q20,-6 40,0 q20,6 40,0`} />; })}
    </g>
    {/* stones */}
    {Array.from({ length: wide ? 4 : 7 }, (_, i) => { const x = 80 + i * 290 + rnd(i) * 60, yy = y + 30 + rnd(i + 9) * (h - 60); return <g key={i}><ellipse cx={x} cy={yy} rx={30 + rnd(i) * 20} ry={14} fill="#8a8a7c" stroke={INK} strokeWidth={3} /><ellipse cx={x - 8} cy={yy - 5} rx={14} ry={5} fill="#b2b2a2" /><path d={`M${x - 46},${yy + 4} q20,-8 40,0`} stroke="#e8f2ea" strokeWidth={3} fill="none" opacity={0.7} /></g>; })}
    {/* roots poking into the water */}
    <g stroke={INK} strokeWidth={3} fill="#6c5844">{[200, 900, 1600].map((x, i) => <path key={i} d={`M${x},${y - 20} q30,20 10,50 q-6,10 -14,0 q8,-26 -16,-44 Z`} />)}</g>
  </g>
);

/** Wide jungle river: far bank of forest, water with reflections and drift lines, near bank. */
export const RiverScene: React.FC<{ f: number; water?: number; col?: string; nearBank?: boolean }> = ({ f, water = 560, col = "#8a7a52", nearBank = true }) => (
  <g>
    <defs><linearGradient id="rvSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9fc6d8" /><stop offset="1" stopColor="#e6efe0" /></linearGradient></defs>
    <rect x={-400} y={-300} width={2720} height={water + 300} fill="url(#rvSky)" />
    {/* clouds */}
    <g fill="#ffffff" stroke={INK} strokeWidth={3}>{[0, 1, 2].map((i) => { const x = ((i * 760 + f * 0.3) % 2600) - 300, yy = 90 + i * 50; return <path key={i} d={`M${x},${yy} q20,-40 60,-26 q24,-34 70,-10 q40,-14 54,20 q30,6 20,26 h-200 q-26,-4 -4,-10 Z`} />; })}</g>
    {/* far forest bank */}
    {Array.from({ length: 16 }, (_, i) => <LeafCluster key={i} x={-200 + i * 160} y={water - 70 - rnd(i) * 50} r={110} col="#4f8a45" dark="#3a6a35" light="#6fa858" seed={i} f={f} sway={2} />)}
    <rect x={-400} y={water - 40} width={2720} height={44} fill="#3a6a35" />
    <path d={`M-400,${water - 4} L2320,${water - 4}`} stroke={INK} strokeWidth={4} />
    {/* water */}
    <rect x={-400} y={water} width={2720} height={1080 - water + 300} fill={col} />
    <rect x={-400} y={water} width={2720} height={60} fill="#2f4a2c" opacity={0.35} />
    <g stroke="#e6dcc0" strokeWidth={3.5} strokeLinecap="round" opacity={0.7} fill="none">
      {Array.from({ length: 26 }, (_, i) => { const x = ((i * 197 + f * 1.6) % 2600) - 340; const yy = water + 50 + ((i * 61) % (1080 - water - 60)); const w = 40 + (yy - water) * 0.15; return <path key={i} d={`M${x},${yy} q${w / 2},-6 ${w},0 q${w / 2},6 ${w},0`} />; })}
    </g>
    {/* drifting branch */}
    <g transform={`translate(${((f * 1.6 + 500) % 2400) - 200},${water + 140})`} stroke={INK} strokeWidth={3}><path d="M0,0 L120,-6" stroke="#6c5844" strokeWidth={10} strokeLinecap="round" /><path d="M60,-4 l20,-24 M90,-6 l16,16" stroke="#6c5844" strokeWidth={5} /></g>
    {nearBank ? (
      <g>
        <path d={`M-400,${1080 - 60} Q300,${1080 - 140} 900,${1080 - 90} T2320,${1080 - 70} L2320,1500 L-400,1500 Z`} fill="#7a6040" stroke={INK} strokeWidth={4} />
        <path d={`M-400,${1080 - 30} Q300,${1080 - 100} 900,${1080 - 56} T2320,${1080 - 40} L2320,1500 L-400,1500 Z`} fill="#5f4a30" />
      </g>
    ) : null}
  </g>
);

/** Aerial view of the canopy (looking down), for the fall. `spin` rotates the whole thing, `zoom` grows it. */
export const CanopyTop: React.FC<{ f: number; spin?: number; zoom?: number; cx?: number; cy?: number }> = ({ f, spin = 0, zoom = 1, cx = 960, cy = 540 }) => (
  <g transform={`translate(${cx},${cy}) rotate(${spin}) scale(${zoom})`}>
    <rect x={-2400} y={-2400} width={4800} height={4800} fill="#2c5a2b" />
    {/* river winding */}
    <path d="M-2400,600 Q-1200,200 -500,700 T700,500 T2400,900" fill="none" stroke="#8a7a52" strokeWidth={90} />
    <path d="M-2400,600 Q-1200,200 -500,700 T700,500 T2400,900" fill="none" stroke={INK} strokeWidth={96} opacity={0.25} strokeDasharray="1 0" />
    <path d="M-2400,600 Q-1200,200 -500,700 T700,500 T2400,900" fill="none" stroke="#9a8a5f" strokeWidth={80} />
    {Array.from({ length: 160 }, (_, i) => {
      const x = -2300 + rnd(i * 3) * 4600, y = -2300 + rnd(i * 5 + 1) * 4600;
      const r = 60 + rnd(i * 7) * 90;
      const cols = [["#3f7a3a", "#2c5a2b", "#5f9a4a"], ["#4f8a45", "#3a6a35", "#74ad5c"], ["#5a8a3a", "#44702c", "#7fae52"], ["#3a6e4a", "#2a5238", "#5a9468"]][i % 4];
      return <LeafCluster key={i} x={x} y={y} r={r} col={cols[0]} dark={cols[1]} light={cols[2]} seed={i} />;
    })}
  </g>
);

/** Rain streaks (light jungle rain). */
export const JungleRain: React.FC<{ f: number; o?: number; n?: number }> = ({ f, o = 0.5, n = 90 }) => (
  <g stroke="#e6f0ff" strokeWidth={2.5} opacity={o} strokeLinecap="round">
    {Array.from({ length: n }, (_, i) => { const x = (i * 211) % 2100 - 90; const y = ((i * 137 + f * 38) % 1300) - 120; return <line key={i} x1={x} y1={y} x2={x - 8} y2={y + 34} />; })}
  </g>
);

/** Blue morpho butterfly flapping along a path. */
export const Butterfly: React.FC<{ x: number; y: number; f: number; s?: number; col?: string }> = ({ x, y, f, s = 1, col = "#2f7fe0" }) => {
  const k = Math.abs(Math.sin(f / 2.6));
  return (
    <g transform={`translate(${x},${y + Math.sin(f / 7) * 10}) scale(${s})`} stroke={INK} strokeWidth={2.5}>
      <path d={`M0,0 Q${-34 * k},-30 ${-30 * k},-4 Q${-26 * k},14 0,4 Z`} fill={col} />
      <path d={`M0,0 Q${34 * k},-30 ${30 * k},-4 Q${26 * k},14 0,4 Z`} fill={col} />
      <path d={`M0,2 Q${-18 * k},22 ${-10 * k},24 Q0,14 0,4 Z M0,2 Q${18 * k},22 ${10 * k},24 Q0,14 0,4 Z`} fill="#1f4f9a" />
      <ellipse cx={0} cy={6} rx={3} ry={11} fill={INK} />
    </g>
  );
};

/** Hoatzin: brown body, chestnut wings, blue bare face, red eye, spiky crest. Calls with beak open. */
export const Hoatzin: React.FC<{ x: number; y: number; f: number; s?: number; call?: boolean; flip?: boolean }> = ({ x, y, f, s = 1, call, flip }) => {
  const open = call && Math.floor(f / 5) % 2 === 0;
  const bob = Math.sin(f / 10) * 3;
  return (
    <g transform={`translate(${x},${y + bob}) scale(${flip ? -s : s},${s})`} stroke={INK} strokeWidth={3.5} strokeLinejoin="round">
      {/* tail */}
      <path d="M-40,10 L-120,70 L-104,84 L-30,30 Z" fill="#5a3a22" />
      <path d="M-104,78 L-116,72" stroke="#e8d8b0" strokeWidth={6} />
      {/* body */}
      <ellipse cx={0} cy={0} rx={62} ry={42} fill="#8a6a44" />
      <path d="M-30,-10 Q10,-40 50,-10 Q20,30 -40,20 Z" fill="#a0522d" />
      <g stroke="#e8d8b0" strokeWidth={3} opacity={0.8}>{[0, 1, 2].map((i) => <line key={i} x1={-20 + i * 18} y1={-14 + i * 4} x2={-4 + i * 18} y2={0 + i * 4} />)}</g>
      <ellipse cx={20} cy={22} rx={30} ry={14} fill="#d9a35a" />
      {/* neck + head */}
      <path d="M40,-20 Q56,-60 70,-74 L90,-60 Q70,-36 60,-6 Z" fill="#8a6a44" />
      <circle cx={80} cy={-78} r={22} fill="#7a5a38" />
      <ellipse cx={86} cy={-78} rx={12} ry={10} fill="#4aa8d8" />
      <circle cx={88} cy={-79} r={5} fill="#d22" strokeWidth={2} /><circle cx={89} cy={-80} r={2} fill={INK} stroke="none" />
      {/* crest */}
      {[-30, -15, 0, 15, 30].map((a, i) => <path key={i} d={`M76,-98 l${Math.sin((a * Math.PI) / 180) * 30 - 6},${-28 - (i % 2) * 6}`} stroke="#5a3a22" strokeWidth={4} strokeLinecap="round" />)}
      {/* beak */}
      <path d={open ? "M98,-80 L116,-84 L100,-72 Z M98,-74 L114,-64 L98,-70 Z" : "M98,-80 L116,-76 L98,-70 Z"} fill="#3a3a3a" />
      {/* legs on branch */}
      <path d="M-6,38 L-10,62 M14,38 L18,62" stroke={INK} strokeWidth={5} />
      {open ? <g stroke="#fff" strokeWidth={3} fill="none" opacity={0.9}><path d="M124,-92 q12,10 0,24" /><path d="M136,-100 q20,18 0,40" /></g> : null}
    </g>
  );
};

/** Coiled snake (fer-de-lance colours), tongue flicks. */
export const Snake: React.FC<{ x: number; y: number; f: number; s?: number }> = ({ x, y, f, s = 1 }) => {
  const tongue = Math.floor(f / 6) % 3 === 0;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`} stroke={INK} strokeWidth={3.5}>
      <ellipse cx={0} cy={10} rx={110} ry={20} fill="#000" opacity={0.2} stroke="none" />
      <ellipse cx={0} cy={0} rx={100} ry={30} fill="#8a6a3a" />
      <ellipse cx={-6} cy={-18} rx={76} ry={24} fill="#9a7a44" />
      <ellipse cx={-10} cy={-34} rx={52} ry={18} fill="#8a6a3a" />
      <g fill="#3e2c18" stroke="none">{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-90 + i * 22},${-4 + (i % 2) * 6} l10,-10 l10,10 l-10,10 Z`} />)}</g>
      <path d="M30,-40 Q60,-80 90,-74 Q116,-68 104,-54 Q80,-46 50,-40 Z" fill="#9a7a44" />
      <circle cx={92} cy={-66} r={4} fill="#f2c94c" /><circle cx={92} cy={-66} r={1.6} fill={INK} stroke="none" />
      {tongue ? <path d="M108,-58 l18,2 l6,-6 M126,-56 l6,6" stroke="#d22" strokeWidth={3} fill="none" /> : null}
    </g>
  );
};

/** Little cloud of flies circling a point. */
export const Flies: React.FC<{ x: number; y: number; f: number; n?: number; r?: number }> = ({ x, y, f, n = 6, r = 40 }) => (
  <g fill={INK}>
    {Array.from({ length: n }, (_, i) => { const a = f / (5 + i) + i * 2; const px = x + Math.cos(a) * r * (0.6 + (i % 3) * 0.2), py = y + Math.sin(a * 1.3) * r * 0.6; return <g key={i}><ellipse cx={px} cy={py} rx={4} ry={3} /><g fill="#dfe6ff" opacity={0.8}><ellipse cx={px - 3} cy={py - 4} rx={3} ry={2} /><ellipse cx={px + 3} cy={py - 4} rx={3} ry={2} /></g></g>; })}
  </g>
);

/** Dugout canoe (side view). Children are drawn sitting inside (feet at y=-10). */
export const Canoe: React.FC<{ x: number; y: number; s?: number; rot?: number; children?: React.ReactNode }> = ({ x, y, s = 1, rot = 0, children }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    <g>{children}</g>
    <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
      <path d="M-420,-60 Q-440,-80 -470,-86 Q-430,30 -300,40 L300,40 Q430,30 470,-86 Q440,-80 420,-60 Z" fill="#7a4e2c" />
      <path d="M-420,-60 L420,-60" strokeWidth={6} />
      <path d="M-400,-40 Q0,-20 400,-40" fill="none" stroke="#a8744a" strokeWidth={8} />
      <path d="M-300,40 L300,40 Q380,30 430,-20 Q0,10 -430,-20 Q-380,30 -300,40 Z" fill="#5a3820" strokeWidth={0} />
      <g stroke={INK} strokeWidth={2} opacity={0.4} fill="none">{[-260, -120, 40, 200].map((xx) => <path key={xx} d={`M${xx},-30 q40,6 80,0`} />)}</g>
    </g>
  </g>
);

/** Metal gasoline can (1970s jerrycan style). */
export const GasCan: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} stroke={INK} strokeWidth={4} strokeLinejoin="round">
    <ellipse cx={0} cy={4} rx={56} ry={10} fill="#000" opacity={0.25} stroke="none" />
    <rect x={-46} y={-120} width={92} height={124} rx={8} fill="#b8352a" />
    <rect x={14} y={-120} width={32} height={124} rx={6} fill="#8e2a22" strokeWidth={0} />
    <rect x={-40} y={-112} width={12} height={108} fill="rgba(255,255,255,0.22)" strokeWidth={0} />
    <path d="M-36,-90 L36,-30 M36,-90 L-36,-30" stroke="#8e2a22" strokeWidth={6} />
    <path d="M-30,-120 L-30,-142 L10,-142 L10,-120" fill="none" strokeWidth={6} />
    <rect x={20} y={-142} width={18} height={24} rx={3} fill="#c9c9cf" />
  </g>
);

/** Lumberjacks' / hunters' hut (tambo): palm-thatch roof on poles, raised plank floor, hammock, machete, pots, bananas. */
export const Hut: React.FC<{ x: number; floorY: number; f: number; s?: number; inside?: React.ReactNode }> = ({ x, floorY, f, s = 1, inside }) => {
  const deck = -150;
  return (
    <g transform={`translate(${x},${floorY}) scale(${s})`}>
      <ellipse cx={0} cy={6} rx={460} ry={26} fill="#000" opacity={0.25} />
      {/* back posts + back wall slats */}
      <g stroke={INK} strokeWidth={4}>
        {[-360, -120, 120, 360].map((px) => <rect key={px} x={px - 12} y={-560} width={24} height={560} fill="#6c5040" />)}
        <rect x={-372} y={-440} width={744} height={290} fill="#8a6a48" />
        {Array.from({ length: 24 }, (_, i) => <line key={i} x1={-372 + i * 31} y1={-440} x2={-372 + i * 31} y2={deck} strokeWidth={2} opacity={0.5} />)}
        <rect x={-372} y={-440} width={744} height={290} fill="#000" opacity={0.25} />
      </g>
      {/* hammock */}
      <path d={`M-330,-380 Q-120,${-230 + Math.sin(f / 25) * 8} 90,-380`} fill="none" stroke="#c94f3a" strokeWidth={10} />
      <path d={`M-300,-370 Q-120,${-250 + Math.sin(f / 25) * 8} 60,-370 Q-120,${-200 + Math.sin(f / 25) * 8} -300,-370 Z`} fill="#d97a3a" stroke={INK} strokeWidth={3.5} />
      <g stroke="#f2c94c" strokeWidth={4}>{[-250, -190, -130, -70, -10].map((hx) => <line key={hx} x1={hx} y1={-330} x2={hx + 10} y2={-286} />)}</g>
      {/* hanging bananas + pot + machete on the wall */}
      <g stroke={INK} strokeWidth={3}>
        <line x1={240} y1={-440} x2={240} y2={-400} strokeWidth={3} />
        {[0, 1, 2, 3].map((i) => <path key={i} d={`M${230 + i * 8},-400 q-16,30 4,56 q6,-24 8,-56 Z`} fill="#8fb24a" />)}
        <path d="M290,-300 L300,-220 L320,-216 Z" fill="#c9c9cf" /><rect x={286} y={-314} width={10} height={22} fill="#5a3a22" />
        <ellipse cx={170} cy={-200} rx={38} ry={10} fill="#3a3a3a" /><path d="M132,-200 Q132,-168 170,-166 Q208,-168 208,-200" fill="#4a4a4a" />
      </g>
      {inside}
      {/* raised floor */}
      <g stroke={INK} strokeWidth={4}>
        <rect x={-400} y={deck} width={800} height={26} fill="#8a6a48" />
        {Array.from({ length: 12 }, (_, i) => <line key={i} x1={-400 + i * 68} y1={deck} x2={-400 + i * 68} y2={deck + 26} strokeWidth={2} />)}
        <rect x={-400} y={deck + 2} width={800} height={6} fill="rgba(255,255,255,0.2)" strokeWidth={0} />
        {[-380, -130, 130, 380].map((px) => <rect key={px} x={px - 10} y={deck + 26} width={20} height={124} fill="#5c4532" />)}
        {/* ladder */}
        <line x1={420} y1={deck + 10} x2={470} y2={0} strokeWidth={8} /><line x1={460} y1={deck + 10} x2={510} y2={0} strokeWidth={8} />
        {[0, 1, 2, 3].map((i) => <line key={i} x1={428 + i * 12} y1={deck + 34 + i * 32} x2={468 + i * 12} y2={deck + 34 + i * 32} strokeWidth={5} />)}
      </g>
      {/* thatched roof */}
      <g stroke={INK} strokeWidth={4} strokeLinejoin="round">
        <path d="M-520,-480 L0,-720 L520,-480 L470,-450 L-470,-450 Z" fill="#c9a35a" />
        <path d="M0,-720 L520,-480 L470,-450 L60,-450 Z" fill="#a8843f" strokeWidth={0} />
        {Array.from({ length: 6 }, (_, r) => <path key={r} d={`M${-500 + r * 80},${-476 - r * 40} L${500 - r * 80},${-476 - r * 40}`} strokeWidth={2.5} opacity={0.5} />)}
        <g stroke="#7a5a28" strokeWidth={2.5} opacity={0.8}>{Array.from({ length: 40 }, (_, i) => { const xx = -500 + i * 25; return <line key={i} x1={xx} y1={-450} x2={xx + 6 + Math.sin(f / 30 + i) * 2} y2={-420 - (i % 3) * 6} />; })}</g>
      </g>
    </g>
  );
};

/** Panguana-style research station house on stilts with screened windows and a sign. */
export const StationHouse: React.FC<{ x: number; floorY: number; f: number; s?: number; sign?: string }> = ({ x, floorY, f, s = 1, sign = "PANGUANA" }) => (
  <g transform={`translate(${x},${floorY}) scale(${s})`}>
    <ellipse cx={0} cy={6} rx={420} ry={24} fill="#000" opacity={0.25} />
    <g stroke={INK} strokeWidth={4} strokeLinejoin="round">
      {[-330, -110, 110, 330].map((px) => <rect key={px} x={px - 12} y={-170} width={24} height={170} fill="#5c4532" />)}
      <rect x={-380} y={-460} width={760} height={290} fill="#b8906a" />
      <rect x={60} y={-460} width={320} height={290} fill="#9a7654" strokeWidth={0} />
      {Array.from({ length: 10 }, (_, i) => <line key={i} x1={-380} y1={-450 + i * 29} x2={380} y2={-450 + i * 29} strokeWidth={2} opacity={0.45} />)}
      {/* screened windows */}
      {[-250, 160].map((wx) => (
        <g key={wx}>
          <rect x={wx} y={-410} width={150} height={120} fill="#2f3a32" />
          <g stroke="#7a8a7a" strokeWidth={1.5} opacity={0.8}>{Array.from({ length: 9 }, (_, i) => <line key={i} x1={wx + i * 17} y1={-410} x2={wx + i * 17} y2={-290} />)}{Array.from({ length: 7 }, (_, i) => <line key={i} x1={wx} y1={-410 + i * 17} x2={wx + 150} y2={-410 + i * 17} />)}</g>
          <rect x={wx} y={-410} width={150} height={120} fill="none" strokeWidth={5} />
        </g>
      ))}
      {/* door */}
      <rect x={-50} y={-400} width={100} height={230} fill="#6c5040" />
      <circle cx={30} cy={-290} r={6} fill="#e0b53a" />
      {/* veranda floor + steps */}
      <rect x={-420} y={-190} width={840} height={24} fill="#8a6a48" />
      {[0, 1, 2].map((i) => <rect key={i} x={-60 + i * 0} y={-160 + i * 52} width={120} height={14} fill="#8a6a48" />)}
      {/* roof */}
      <path d="M-470,-450 L0,-640 L470,-450 L430,-430 L-430,-430 Z" fill="#c9a35a" />
      <path d="M0,-640 L470,-450 L430,-430 L40,-430 Z" fill="#a8843f" strokeWidth={0} />
      <g stroke="#7a5a28" strokeWidth={2.5} opacity={0.8}>{Array.from({ length: 36 }, (_, i) => <line key={i} x1={-450 + i * 25} y1={-430} x2={-446 + i * 25 + Math.sin(f / 30 + i) * 2} y2={-404 - (i % 3) * 6} />)}</g>
      {/* sign */}
      <g transform="translate(-260,-120)"><rect x={-10} y={0} width={14} height={120} fill="#5c4532" /><rect x={-110} y={-60} width={220} height={66} rx={6} fill="#efe6cf" /><text x={0} y={-16} textAnchor="middle" fontFamily="HSans" fontSize={38} fill={INK} stroke="none">{sign}</text></g>
    </g>
  </g>
);
