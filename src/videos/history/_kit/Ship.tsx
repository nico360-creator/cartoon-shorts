// Flat 2D ships in side profile (ink outlines, simple shading). Origin = waterline centre. Length ~ 1400 px at s=1.
import React from "react";
import { INK } from "./Stickman";

type LinerProps = {
  x: number; y: number; s?: number; f: number; flip?: boolean;
  hull?: string; upper?: string; band?: string; crosses?: boolean; funnels?: number; funnelCol?: string; funnelTop?: string;
  name?: string; smoke?: boolean; lights?: boolean; tilt?: number; sink?: number; boats?: boolean; dummyLast?: boolean;
};

export const Liner: React.FC<LinerProps> = ({ x, y, s = 1, f, flip, hull = "#1b1b20", upper = "#f6f4ee", band, crosses, funnels = 4, funnelCol = "#d9a441", funnelTop = "#1b1b20", name, smoke = true, lights, tilt = 0, sink = 0, boats = true, dummyLast = true }) => {
  const L = 700; // half length
  const deckY = -120, hullBot = 70;
  const fx = Array.from({ length: funnels }, (_, i) => -260 + i * (540 / Math.max(1, funnels - 1 || 1)) * (funnels > 1 ? 1 : 0) + (funnels === 1 ? 140 : 0));
  const port = (yy: number, n: number, x0: number, x1: number, r = 6, col = "#fbe7a0") => (
    <g fill={lights ? col : "#d8d4c6"} stroke={INK} strokeWidth={1.5}>
      {Array.from({ length: n }, (_, i) => <circle key={i} cx={x0 + ((x1 - x0) * i) / (n - 1)} cy={yy} r={r} />)}
    </g>
  );
  return (
    <g transform={`translate(${x},${y + sink}) rotate(${tilt}) scale(${flip ? -s : s},${s})`}>
      {/* masts + rigging */}
      <g stroke={INK} strokeWidth={5}>
        <line x1={-560} y1={deckY} x2={-540} y2={-520} />
        <line x1={470} y1={deckY} x2={490} y2={-500} />
        <line x1={-540} y1={-500} x2={490} y2={-480} strokeWidth={2} />
        <line x1={-540} y1={-500} x2={-690} y2={-40} strokeWidth={2} />
        <line x1={490} y1={-480} x2={690} y2={-50} strokeWidth={2} />
        <line x1={-548} y1={-360} x2={-505} y2={-360} strokeWidth={4} />
      </g>
      {/* smoke */}
      {smoke ? fx.map((xx, i) => (dummyLast && i === funnels - 1 && funnels === 4) ? null : (
        <g key={i} fill="#9a9aa2" opacity={0.55}>
          {[0, 1, 2, 3].map((k) => {
            const t = ((f * 0.9 + k * 22 + i * 9) % 88) / 88;
            return <circle key={k} cx={xx + 30 - t * 260} cy={-430 - t * 110} r={18 + t * 34} opacity={1 - t} />;
          })}
        </g>
      )) : null}
      {/* funnels (raked) */}
      {fx.map((xx, i) => (
        <g key={i} stroke={INK} strokeWidth={4} strokeLinejoin="round">
          <path d={`M${xx - 34},${deckY - 70} L${xx + 26},${deckY - 70} L${xx + 50},${-420} L${xx - 10},${-420} Z`} fill={funnelCol} />
          <path d={`M${xx - 4},${-370} L${xx + 44},${-370} L${xx + 50},${-420} L${xx - 10},${-420} Z`} fill={funnelTop} />
          <line x1={xx - 26} y1={deckY - 100} x2={xx + 32} y2={deckY - 100} strokeWidth={2} opacity={0.5} />
          <path d={`M${xx + 12},${deckY - 72} L${xx + 30},${-372}`} stroke="#ffffff" strokeWidth={6} opacity={0.25} />
        </g>
      ))}
      {/* superstructure */}
      <g stroke={INK} strokeWidth={4} strokeLinejoin="round">
        <rect x={-470} y={deckY - 70} width={880} height={70} fill={upper} />
        <rect x={-430} y={deckY - 110} width={760} height={40} fill={upper} />
        <rect x={-120 - 280} y={deckY - 140} width={110} height={30} fill={upper} />
        {/* bridge */}
        <rect x={-500} y={deckY - 110} width={80} height={110} fill={upper} />
        {port(deckY - 90, 8, -490, -432, 4, "#fff6c9")}
      </g>
      {/* windows rows */}
      <g fill={lights ? "#ffe9a6" : "#c7d3dd"} stroke={INK} strokeWidth={1.5}>
        {Array.from({ length: 34 }, (_, i) => <rect key={i} x={-460 + i * 25.6} y={deckY - 58} width={15} height={22} />)}
        {Array.from({ length: 28 }, (_, i) => <rect key={i} x={-420 + i * 26.5} y={deckY - 100} width={14} height={18} />)}
      </g>
      {/* lifeboats on davits */}
      {boats ? (
        <g stroke={INK} strokeWidth={3}>
          {[-400, -330, -260, -40, 30, 100, 260, 330].map((bx) => (
            <g key={bx}><path d={`M${bx},${deckY - 142} L${bx + 52},${deckY - 142} L${bx + 44},${deckY - 124} L${bx + 8},${deckY - 124} Z`} fill="#ffffff" /><path d={`M${bx - 4},${deckY - 112} Q${bx - 6},${deckY - 150} ${bx + 6},${deckY - 150}`} fill="none" /></g>
          ))}
        </g>
      ) : null}
      {/* hull */}
      <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
        <path d={`M${-L + 20},${deckY} L${L - 10},${deckY - 14} L${L - 40},${hullBot - 20} Q${L - 60},${hullBot} ${L - 120},${hullBot} L${-L + 90},${hullBot} Q${-L + 40},${hullBot} ${-L + 30},${hullBot - 30} Z`} fill={hull} />
        <path d={`M${-L + 32},${0} L${L - 24},${-4} L${L - 40},${hullBot - 20} Q${L - 60},${hullBot} ${L - 120},${hullBot} L${-L + 90},${hullBot} Q${-L + 40},${hullBot} ${-L + 34},${hullBot - 30} Z`} fill={band ? "#e8e6e0" : "#8e2b25"} />
        <line x1={-L + 24} y1={deckY + 6} x2={L - 12} y2={deckY - 8} stroke={band ? "#c9c4b4" : "#e0b53a"} strokeWidth={5} />
      </g>
      {band ? <path d={`M${-L + 26},${deckY + 52} L${L - 18},${deckY + 38} L${L - 22},${deckY + 58} L${-L + 28},${deckY + 72} Z`} fill={band} stroke={INK} strokeWidth={3} /> : null}
      {crosses ? (
        <g fill="#d42020" stroke={INK} strokeWidth={3}>
          {[-300, 120].map((cx) => <path key={cx} d={`M${cx - 16},${deckY + 8} h32 v24 h24 v32 h-24 v24 h-32 v-24 h-24 v-32 h24 Z`} />)}
        </g>
      ) : null}
      {port(deckY + 26, 40, -L + 80, L - 80, 5)}
      {!band ? port(deckY + 56, 36, -L + 110, L - 110, 4.5) : null}
      {/* stern/bow details */}
      <line x1={L - 60} y1={deckY - 6} x2={L - 60} y2={deckY - 40} stroke={INK} strokeWidth={4} />
      {name ? <text x={-L + 70} y={deckY + 30} fontFamily="HSans" fontSize={22} fill={band ? INK : "#e0b53a"}>{name}</text> : null}
    </g>
  );
};

/** Royal Navy protected cruiser (HMS Hawke type): grey, ram bow (on the right), two funnels, guns. */
export const Cruiser: React.FC<{ x: number; y: number; s?: number; f: number; flip?: boolean; dent?: boolean }> = ({ x, y, s = 1, f, flip, dent }) => (
  <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} stroke={INK} strokeLinejoin="round">
    <g fill="#8a8f96" opacity={0.5}>{[0, 1].map((i) => { const t = ((f + i * 30) % 70) / 70; return <circle key={i} cx={-40 + i * 120 - t * 160} cy={-300 - t * 80} r={14 + t * 24} opacity={1 - t} />; })}</g>
    <line x1={-260} y1={-80} x2={-250} y2={-330} strokeWidth={5} />
    <line x1={200} y1={-80} x2={210} y2={-310} strokeWidth={5} />
    {[-60, 60].map((fx) => <g key={fx} strokeWidth={4}><rect x={fx - 24} y={-250} width={48} height={170} fill="#9aa0a6" /><rect x={fx - 24} y={-250} width={48} height={14} fill="#2a2a2e" /></g>)}
    <rect x={-200} y={-120} width={380} height={50} fill="#a9aeb3" strokeWidth={4} />
    <rect x={160} y={-160} width={60} height={50} fill="#a9aeb3" strokeWidth={4} />
    {/* guns */}
    <g strokeWidth={4}><rect x={240} y={-104} width={36} height={30} fill="#7d8389" /><line x1={276} y1={-92} x2={350} y2={-96} strokeWidth={9} /><rect x={-320} y={-104} width={36} height={30} fill="#7d8389" /><line x1={-320} y1={-92} x2={-390} y2={-94} strokeWidth={9} /></g>
    {/* hull with ram bow */}
    <path d={`M-440,-74 L380,-74 L${dent ? 400 : 440},-10 L${dent ? 380 : 470},40 L380,50 L-380,50 Q-430,40 -450,-10 Z`} fill="#7d8389" strokeWidth={5} />
    {dent ? <path d="M380,-74 L400,-10 L380,40" fill="none" stroke="#4a4f55" strokeWidth={6} /> : null}
    <g fill="#d8d4c6" strokeWidth={1.5}>{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={-380 + i * 48} cy={-36} r={5} />)}</g>
    <path d="M-250,-330 L-250,-300 L-210,-310 Z" fill="#fff" strokeWidth={2} />
    <g transform="translate(-250,-330)"><rect x={0} y={0} width={60} height={36} fill="#fff" strokeWidth={2.5} /><rect x={0} y={14} width={60} height={8} fill="#c8102e" stroke="none" /><rect x={26} y={0} width={8} height={36} fill="#c8102e" stroke="none" /></g>
  </g>
);

/** Simple ship with N funnels (Carpathia: 1 red/black funnel; Orinoco: 2 buff; Belgenland: 3). */
export const SmallShip: React.FC<{ x: number; y: number; s?: number; f: number; funnels?: number; funnelCol?: string; funnelTop?: string; hull?: string; name?: string; flip?: boolean; lights?: boolean; masts?: number }> = ({ x, y, s = 1, f, funnels = 1, funnelCol = "#cf4a2a", funnelTop = "#1b1b20", hull = "#1b1b20", name, flip, lights, masts = 2 }) => {
  const fx = Array.from({ length: funnels }, (_, i) => (i - (funnels - 1) / 2) * 120);
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} stroke={INK} strokeLinejoin="round">
      <g fill="#9a9aa2" opacity={0.5}>{fx.map((xx, i) => [0, 1, 2].map((k) => { const t = ((f + k * 25 + i * 11) % 75) / 75; return <circle key={`${i}${k}`} cx={xx + 10 - t * 200} cy={-330 - t * 90} r={14 + t * 30} opacity={1 - t} />; }))}</g>
      {Array.from({ length: masts }, (_, i) => <line key={i} x1={masts === 1 ? 0 : -380 + i * 720} y1={-100} x2={masts === 1 ? 0 : -370 + i * 720} y2={-400} strokeWidth={5} />)}
      {fx.map((xx, i) => <g key={i} strokeWidth={4}><path d={`M${xx - 30},-150 L${xx + 30},-150 L${xx + 40},-330 L${xx - 20},-330 Z`} fill={funnelCol} /><path d={`M${xx - 18},-300 L${xx + 38},-300 L${xx + 40},-330 L${xx - 20},-330 Z`} fill={funnelTop} /></g>)}
      <rect x={-300} y={-150} width={560} height={60} fill="#f6f4ee" strokeWidth={4} />
      <rect x={-200} y={-185} width={300} height={35} fill="#f6f4ee" strokeWidth={4} />
      <g fill={lights ? "#ffe9a6" : "#c7d3dd"} strokeWidth={1.5}>{Array.from({ length: 20 }, (_, i) => <rect key={i} x={-288 + i * 27} y={-138} width={14} height={20} />)}</g>
      <path d="M-480,-90 L480,-96 L450,40 L-430,40 Q-470,20 -480,-90 Z" fill={hull} strokeWidth={5} />
      <path d="M-470,0 L462,-2 L450,40 L-430,40 Q-462,26 -470,0 Z" fill="#8e2b25" strokeWidth={4} />
      <g fill={lights ? "#ffe9a6" : "#d8d4c6"} strokeWidth={1.5}>{Array.from({ length: 22 }, (_, i) => <circle key={i} cx={-420 + i * 40} cy={-50} r={5} />)}</g>
      {name ? <text x={-430} y={-60} fontFamily="HSans" fontSize={24} fill="#e0b53a" stroke="none">{name}</text> : null}
    </g>
  );
};

/** Wooden lifeboat, side view, origin at waterline centre. */
export const Lifeboat: React.FC<{ x: number; y: number; s?: number; num?: string; f: number; rock?: number; children?: React.ReactNode }> = ({ x, y, s = 1, num, f, rock = 2, children }) => (
  <g transform={`translate(${x},${y + Math.sin(f / 14) * 4}) rotate(${Math.sin(f / 18) * rock}) scale(${s})`}>
    {children}
    <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
      <path d="M-260,-60 L260,-60 Q240,30 160,40 L-160,40 Q-240,30 -260,-60 Z" fill="#f6f4ee" />
      <line x1={-250} y1={-40} x2={250} y2={-40} strokeWidth={3} />
      <line x1={-230} y1={-10} x2={230} y2={-10} strokeWidth={2.5} opacity={0.5} />
      <line x1={-200} y1={16} x2={200} y2={16} strokeWidth={2.5} opacity={0.5} />
    </g>
    {num ? <text x={0} y={-12} textAnchor="middle" fontFamily="HSans" fontSize={34} fill={INK}>{num}</text> : null}
  </g>
);

/** Flat sea with moving wave lines. */
export const Sea: React.FC<{ f: number; y: number; col?: string; dark?: string; h?: number; night?: boolean }> = ({ f, y, col = "#3f7fb0", dark = "#356d98", h = 1080, night }) => (
  <g>
    <rect x={-400} y={y} width={2720} height={h} fill={col} />
    {Array.from({ length: 9 }, (_, r) => (
      <g key={r} stroke={night ? "#5d7fa6" : "#a9d0ec"} strokeWidth={3} fill="none" opacity={0.55 - r * 0.04}>
        {Array.from({ length: 14 }, (_, i) => {
          const xx = ((i * 210 + r * 97 + f * (1.2 + r * 0.15)) % 2600) - 340;
          const yy = y + 30 + r * 60;
          return <path key={i} d={`M${xx},${yy} q20,-10 40,0 q20,10 40,0`} />;
        })}
      </g>
    ))}
    <rect x={-400} y={y} width={2720} height={10} fill={dark} />
  </g>
);

/** Four-bladed bronze propeller (front view), spinning. */
export const Propeller: React.FC<{ x: number; y: number; r?: number; f: number; speed?: number }> = ({ x, y, r = 150, f, speed = 6 }) => (
  <g transform={`translate(${x},${y}) rotate(${f * speed})`} stroke={INK} strokeWidth={5}>
    {[0, 90, 180, 270].map((a) => <path key={a} transform={`rotate(${a})`} d={`M0,0 C${r * 0.3},${-r * 0.2} ${r * 0.5},${-r * 0.9} ${r * 0.05},${-r} C${-r * 0.3},${-r * 0.9} ${-r * 0.25},${-r * 0.3} 0,0 Z`} fill="#c58b3a" />)}
    <circle r={r * 0.18} fill="#9b6a2a" />
  </g>
);
