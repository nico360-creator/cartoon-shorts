// 1970s airliner parts for weird-history videos (made for Juliane Koepcke / LANSA 508, reusable):
// Lockheed Electra (side view, breaks up), storm sky + lightning, cabin cutaway, 3-seat row, helicopter, light plane, airport.
import React from "react";
import { INK } from "./Stickman";

const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** Spinning propeller seen edge-on: blurred disc + one visible blade. */
const Prop: React.FC<{ x: number; y: number; f: number; r?: number; spin?: boolean }> = ({ x, y, f, r = 70, spin = true }) => (
  <g transform={`translate(${x},${y})`}>
    <ellipse cx={0} cy={0} rx={10} ry={r} fill="#cfd6e0" opacity={spin ? 0.35 : 0} />
    <rect x={-5} y={-r * Math.cos(spin ? f * 1.3 : 0.4)} width={10} height={Math.abs(r * 2 * Math.cos(spin ? f * 1.3 : 0.4)) + 2} rx={4} fill="#2a2a30" stroke={INK} strokeWidth={2} />
    <ellipse cx={4} cy={0} rx={14} ry={18} fill="#d8d8de" stroke={INK} strokeWidth={3} />
  </g>
);

/** Fire + smoke trail blob (animated). */
export const Fire: React.FC<{ x: number; y: number; f: number; s?: number; trail?: number }> = ({ x, y, f, s = 1, trail = 0 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    {trail ? Array.from({ length: 8 }, (_, i) => { const t = ((f * 2 + i * 12) % 96) / 96; return <circle key={i} cx={-t * trail} cy={-t * 40 + Math.sin(i) * 10} r={20 + t * 50} fill="#3a3a40" opacity={0.55 * (1 - t)} />; }) : null}
    {Array.from({ length: 6 }, (_, i) => { const k = 0.7 + 0.3 * Math.sin(f / 2 + i * 1.7); return <path key={i} d={`M${-30 + i * 10},10 Q${-40 + i * 12},${-40 * k} ${-14 + i * 10},${-80 * k - i * 6} Q${4 + i * 8},${-36 * k} ${10 + i * 8},10 Z`} fill={i % 2 ? "#f7c948" : "#f26b3a"} stroke={INK} strokeWidth={2.5} />; })}
    <path d={`M-20,8 Q-10,${-30 - Math.sin(f / 3) * 8} 8,8 Z`} fill="#fff3b0" />
  </g>
);

/** Lockheed L-188 Electra, side view, facing right. Origin = centre of fuselage. wingOff 0..1 = right wing breaking away. */
export const Electra: React.FC<{ x: number; y: number; s?: number; f: number; rot?: number; wingOff?: number; fire?: boolean; split?: number; name?: string; lights?: boolean }> = ({ x, y, s = 1, f, rot = 0, wingOff = 0, fire, split = 0, name = "LANSA", lights }) => {
  const wx = wingOff * 260, wy = wingOff * 340, wr = wingOff * 70;
  const back = (
    <g>
      {/* tail half */}
      <path d="M-520,-40 L-620,-210 L-560,-212 L-430,-62 Z" fill="#f4f2ec" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d="M-600,-190 L-566,-196 L-470,-80 L-500,-70 Z" fill="#c8102e" />
      <path d="M-540,-6 L-650,-30 L-640,4 L-520,14 Z" fill="#e6e4dc" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
      {/* far-side wing + engines (darker, behind fuselage) */}
      <g opacity={split > 0.3 ? 0 : 1}>
        <path d="M60,-6 L-40,-6 L-210,-120 L-150,-124 Z" fill="#b9bcc4" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <rect x={-70} y={-94} width={150} height={34} rx={14} fill="#9a9ea8" stroke={INK} strokeWidth={4} />
        <Prop x={86} y={-77} f={f + 3} r={52} />
      </g>
      {/* fuselage (front part may separate with split) */}
      <g transform={`translate(${split * 60},${split * 30}) rotate(${split * 12})`}>
        <path d="M-430,-62 L420,-62 Q520,-60 560,-10 Q560,30 520,46 L-470,46 Q-540,30 -540,-6 Q-520,-50 -430,-62 Z" fill="#f4f2ec" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-540,8 L540,8 L548,22 L-536,22 Z" fill="#1f3f7a" />
        <path d="M-470,46 L520,46 Q545,40 556,24 L-536,24 Q-520,40 -470,46 Z" fill="#c8ccd4" stroke={INK} strokeWidth={3} />
        <rect x={-500} y={-56} width={1000} height={10} fill="rgba(255,255,255,0.6)" />
        {/* windows */}
        {Array.from({ length: 19 }, (_, i) => <g key={i}><rect x={-380 + i * 42} y={-36} width={22} height={28} rx={9} fill={lights ? "#ffe9a8" : "#2a3a5a"} stroke={INK} strokeWidth={2.5} /><rect x={-376 + i * 42} y={-32} width={6} height={10} rx={3} fill="#fff" opacity={0.5} /></g>)}
        {/* cockpit */}
        <path d="M470,-46 L520,-44 L540,-22 L476,-22 Z" fill="#2a3a5a" stroke={INK} strokeWidth={3} />
        <rect x={420} y={-40} width={30} height={82} fill="none" stroke={INK} strokeWidth={2.5} />
        <rect x={-310} y={-40} width={30} height={82} fill="none" stroke={INK} strokeWidth={2.5} />
      </g>
      <g transform={`translate(${-split * 60},${split * 40}) rotate(${-split * 18} -430 0)`}>{back}</g>
      {/* name on the roof line */}
      <text x={-120} y={-72} fontFamily="HSans" fontSize={42} fill="#1f3f7a" stroke={INK} strokeWidth={1.5} transform={`translate(${split * 60},${split * 30})`}>{name}</text>
      {/* near-side wing + 2 engines (may break away) */}
      <g transform={`translate(${wx},${wy}) rotate(${wr} 0 20)`}>
        <path d="M140,26 L-60,26 L-300,170 L-190,176 Z" fill="#d8dbe2" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-60,26 L-300,170 L-250,172 L-20,30 Z" fill="#b9bcc4" />
        {[[0, 60], [-150, 140]].map(([ex, ey], i) => (
          <g key={i}>
            <rect x={ex - 70} y={ey - 22} width={190} height={44} rx={18} fill="#e6e8ee" stroke={INK} strokeWidth={4} />
            <rect x={ex - 60} y={ey + 4} width={170} height={10} fill="#b9bcc4" />
            <ellipse cx={ex - 74} cy={ey} rx={8} ry={14} fill="#3a3a40" stroke={INK} strokeWidth={2.5} />
            <Prop x={ex + 128} y={ey} f={f + i * 7} r={66} spin={wingOff < 0.5} />
          </g>
        ))}
        {fire ? <Fire x={-90} y={60} f={f} s={1.3} trail={260} /> : null}
      </g>
    </g>
  );
};

/** Lightning bolt between two points; visible on the frames given by `on`. */
export const Bolt: React.FC<{ x1: number; y1: number; x2: number; y2: number; seed?: number; w?: number; o?: number }> = ({ x1, y1, x2, y2, seed = 1, w = 10, o = 1 }) => {
  const n = 9;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const j = i === 0 || i === n ? 0 : (rnd(seed * 13 + i) - 0.5) * 90;
    return [x1 + (x2 - x1) * t + j, y1 + (y2 - y1) * t + j * 0.3];
  });
  const d = "M" + pts.map((p) => `${p[0]},${p[1]}`).join(" L");
  return (
    <g opacity={o} strokeLinejoin="round" strokeLinecap="round" fill="none">
      <path d={d} stroke="#9fb8ff" strokeWidth={w * 3} opacity={0.35} />
      <path d={d} stroke="#ffffff" strokeWidth={w} />
      <path d={`M${pts[4][0]},${pts[4][1]} l${(rnd(seed) - 0.5) * 140},${60 + rnd(seed + 2) * 60}`} stroke="#ffffff" strokeWidth={w * 0.5} />
    </g>
  );
};

/** Dark thunderstorm sky with layered cumulonimbus clouds, rain, flash. */
export const StormSky: React.FC<{ f: number; flash?: number; rain?: boolean; drift?: number }> = ({ f, flash = 0, rain = true, drift = 0.6 }) => (
  <g>
    <defs><linearGradient id="stormSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c2230" /><stop offset="1" stopColor="#4a5266" /></linearGradient></defs>
    <rect x={-400} y={-300} width={2720} height={1700} fill="url(#stormSky)" />
    {[0, 1, 2].map((layer) => (
      <g key={layer} opacity={0.75 + layer * 0.1}>
        {Array.from({ length: 7 }, (_, i) => {
          const x = ((i * 380 + layer * 170 + f * drift * (layer + 1)) % 2800) - 400;
          const y = 120 + layer * 280 + rnd(i + layer * 10) * 120;
          const r = 140 + layer * 30;
          const c = ["#3a4256", "#4b5468", "#5d667c"][layer];
          return (
            <g key={i} stroke={INK} strokeWidth={3}>
              <circle cx={x} cy={y} r={r} fill={c} /><circle cx={x + r * 0.9} cy={y + r * 0.2} r={r * 0.8} fill={c} /><circle cx={x - r * 0.8} cy={y + r * 0.25} r={r * 0.7} fill={c} />
              <circle cx={x - r * 0.2} cy={y - r * 0.3} r={r * 0.5} fill="#7a84a0" opacity={0.25} stroke="none" />
            </g>
          );
        })}
      </g>
    ))}
    {rain ? <g stroke="#b8c4dc" strokeWidth={2.5} opacity={0.5}>{Array.from({ length: 110 }, (_, i) => { const x = (i * 197) % 2200 - 140; const y = ((i * 131 + f * 44) % 1400) - 160; return <line key={i} x1={x} y1={y} x2={x - 14} y2={y + 40} />; })}</g> : null}
    {flash ? <rect x={-400} y={-300} width={2720} height={1700} fill="#e8eeff" opacity={flash * 0.6} /> : null}
  </g>
);

/** Cabin cutaway back wall: cream panels, oval windows (outside drawn by `outside`), overhead bins, ceiling lights, carpet. */
export const CabinWall: React.FC<{ f: number; floorY?: number; outside?: "storm" | "sky" | "ground"; flash?: number; binsOpen?: boolean; tilt?: number }> = ({ f, floorY = 860, outside = "sky", flash = 0, binsOpen }) => (
  <g>
    <rect x={-400} y={-300} width={2720} height={floorY + 300} fill="#e8e0cc" />
    <rect x={-400} y={-300} width={2720} height={330} fill="#d8cfb8" />
    {/* panel seams */}
    <g stroke={INK} strokeWidth={2} opacity={0.3}>{Array.from({ length: 14 }, (_, i) => <line key={i} x1={-200 + i * 180} y1={30} x2={-200 + i * 180} y2={floorY} />)}</g>
    {/* windows */}
    {Array.from({ length: 9 }, (_, i) => {
      const wx = 30 + i * 230, wy = 330;
      const id = `cw${i}`;
      return (
        <g key={i}>
          <defs><clipPath id={id}><rect x={wx - 46} y={wy - 66} width={92} height={132} rx={40} /></clipPath></defs>
          <rect x={wx - 58} y={wy - 78} width={116} height={156} rx={50} fill="#cfc6ae" stroke={INK} strokeWidth={3} />
          <g clipPath={`url(#${id})`}>
            {outside === "storm" ? (
              <g><rect x={wx - 50} y={wy - 70} width={100} height={140} fill="#3a4256" />
                <circle cx={wx - 20 + ((f * 3 + i * 40) % 120) - 40} cy={wy - 10} r={50} fill="#5d667c" /><circle cx={wx + 30 - ((f * 2 + i * 30) % 100) + 30} cy={wy + 40} r={44} fill="#4b5468" />
                <g stroke="#b8c4dc" strokeWidth={2}>{[0, 1, 2, 3].map((k) => { const y = ((k * 40 + f * 30) % 160) - 80; return <line key={k} x1={wx - 30 + k * 18} y1={wy + y} x2={wx - 40 + k * 18} y2={wy + y + 24} />; })}</g>
                <rect x={wx - 50} y={wy - 70} width={100} height={140} fill="#eef2ff" opacity={flash} /></g>
            ) : outside === "ground" ? (
              <g><rect x={wx - 50} y={wy - 70} width={100} height={140} fill="#9fc6d8" /><rect x={wx - 50} y={wy + 10} width={100} height={60} fill="#6f8a5a" /><rect x={wx - 50} y={wy + 30} width={100} height={40} fill="#8a8a8a" /></g>
            ) : (
              <g><rect x={wx - 50} y={wy - 70} width={100} height={140} fill="#8fc0e8" /><circle cx={wx + 40 - ((f * 1.5 + i * 50) % 160)} cy={wy + 20} r={26} fill="#fff" /><circle cx={wx + 64 - ((f * 1.5 + i * 50) % 160)} cy={wy + 26} r={20} fill="#fff" /><rect x={wx - 50} y={wy + 46} width={100} height={30} fill="#5a8a4a" /></g>
            )}
          </g>
          <rect x={wx - 46} y={wy - 66} width={92} height={132} rx={40} fill="none" stroke={INK} strokeWidth={4} />
          <rect x={wx - 46} y={wy - 66} width={92} height={22} rx={10} fill="#bdb49c" stroke={INK} strokeWidth={2.5} />
        </g>
      );
    })}
    {/* overhead bins */}
    <rect x={-400} y={40} width={2720} height={150} fill="#d0c6aa" stroke={INK} strokeWidth={5} />
    {Array.from({ length: 12 }, (_, i) => {
      const bx = -300 + i * 200;
      const open = binsOpen && i % 2 === 0;
      return (
        <g key={i}>
          {open ? (
            <g>
              <rect x={bx} y={50} width={180} height={130} fill="#3a352c" stroke={INK} strokeWidth={3} />
              <path d={`M${bx},50 L${bx + 180},50 L${bx + 190},-10 L${bx + 10},-10 Z`} fill="#e3dac0" stroke={INK} strokeWidth={4} />
            </g>
          ) : (
            <g><rect x={bx} y={50} width={180} height={130} rx={6} fill="#e3dac0" stroke={INK} strokeWidth={3} /><rect x={bx + 70} y={150} width={40} height={10} rx={4} fill="#9a9a9a" stroke={INK} strokeWidth={2} /></g>
          )}
        </g>
      );
    })}
    <rect x={-400} y={186} width={2720} height={20} fill="#b9ae92" stroke={INK} strokeWidth={3} />
    {/* reading lights */}
    {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={-210 + i * 200} cy={196} r={6} fill="#fff3b0" stroke={INK} strokeWidth={2} />)}
    {/* carpet floor */}
    <rect x={-400} y={floorY} width={2720} height={600} fill="#6a4a5a" stroke={INK} strokeWidth={4} />
    <g fill="#7d5a6c">{Array.from({ length: 60 }, (_, i) => <rect key={i} x={-380 + (i % 20) * 140} y={floorY + 20 + Math.floor(i / 20) * 60} width={60} height={14} rx={6} />)}</g>
    <rect x={-400} y={floorY} width={2720} height={40} fill="#000" opacity={0.2} />
  </g>
);

/** Back half of a 3-seat airline row (seat backs + headrests), drawn BEHIND the sitting passengers. Origin = floor centre. */
export const SeatRowBack: React.FC<{ x: number; y: number; s?: number; col?: string; rot?: number; seats?: number }> = ({ x, y, s = 1, col = "#c46a2a", rot = 0, seats = 3 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} stroke={INK} strokeWidth={4} strokeLinejoin="round">
    {Array.from({ length: seats }, (_, i) => {
      const sx = (i - (seats - 1) / 2) * 150;
      return (
        <g key={i}>
          <rect x={sx - 66} y={-470} width={132} height={330} rx={26} fill={col} />
          <rect x={sx + 20} y={-466} width={40} height={322} rx={18} fill="#000" opacity={0.18} strokeWidth={0} />
          <rect x={sx - 58} y={-462} width={16} height={300} rx={8} fill="#fff" opacity={0.2} strokeWidth={0} />
          <rect x={sx - 50} y={-470} width={100} height={60} rx={8} fill="#f4efe0" />
          <g stroke={INK} strokeWidth={1.5} opacity={0.35}>{[0, 1, 2].map((k) => <line key={k} x1={sx - 54} y1={-360 + k * 60} x2={sx + 54} y2={-360 + k * 60} />)}</g>
        </g>
      );
    })}
  </g>
);

/** Front half of the 3-seat row (cushions, skirt, armrests, lap belts), drawn IN FRONT of the sitting passengers. */
export const SeatRowFront: React.FC<{ x: number; y: number; s?: number; col?: string; rot?: number; seats?: number; belts?: boolean[] }> = ({ x, y, s = 1, col = "#c46a2a", rot = 0, seats = 3, belts = [true, true, true] }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`} stroke={INK} strokeWidth={4} strokeLinejoin="round">
    <rect x={-seats * 75 - 10} y={-150} width={seats * 150 + 20} height={150} rx={14} fill="#8a4a1e" />
    <rect x={-seats * 75 - 10} y={-150} width={seats * 150 + 20} height={18} fill="#000" opacity={0.2} strokeWidth={0} />
    {Array.from({ length: seats }, (_, i) => {
      const sx = (i - (seats - 1) / 2) * 150;
      return (
        <g key={i}>
          <rect x={sx - 66} y={-170} width={132} height={56} rx={18} fill={col} />
          <rect x={sx - 60} y={-166} width={120} height={12} rx={6} fill="#fff" opacity={0.25} strokeWidth={0} />
          {belts[i] ? <g><rect x={sx - 62} y={-158} width={124} height={14} fill="#5a5a60" strokeWidth={2.5} /><rect x={sx - 16} y={-162} width={32} height={22} rx={3} fill="#d8d8de" strokeWidth={2.5} /></g> : null}
        </g>
      );
    })}
    {Array.from({ length: seats + 1 }, (_, i) => { const ax = (i - seats / 2) * 150; return <g key={i}><rect x={ax - 12} y={-210} width={24} height={70} rx={8} fill="#7a7a80" /><rect x={ax - 16} y={-218} width={32} height={18} rx={6} fill="#3a3a40" /></g>; })}
    {/* legs of the row frame */}
    <rect x={-seats * 75 + 20} y={-4} width={30} height={10} fill="#9a9aa2" /><rect x={seats * 75 - 50} y={-4} width={30} height={10} fill="#9a9aa2" />
  </g>
);

/** Small search helicopter (side view, rotor blur). */
export const Helicopter: React.FC<{ x: number; y: number; s?: number; f: number; flip?: boolean }> = ({ x, y, s = 1, f, flip }) => (
  <g transform={`translate(${x},${y + Math.sin(f / 9) * 6}) scale(${flip ? -s : s},${s})`} stroke={INK} strokeWidth={4} strokeLinejoin="round">
    <path d="M-60,-10 L-260,-24 L-264,-4 L-60,14 Z" fill="#d8dbe2" />
    <path d="M-262,-50 L-240,-50 L-232,10 L-256,10 Z" fill="#c8102e" />
    <ellipse cx={-248} cy={-14} rx={6} ry={30 * Math.abs(Math.cos(f * 1.2))} fill="#888" opacity={0.6} />
    <path d="M-70,-40 Q0,-80 80,-50 Q130,-20 110,30 Q60,50 -60,40 Q-90,10 -70,-40 Z" fill="#e0a020" />
    <path d="M10,-60 Q90,-50 110,10 L40,10 Q20,-30 10,-60 Z" fill="#9fd0ea" />
    <path d="M20,-50 Q70,-40 90,0" fill="none" stroke="#fff" strokeWidth={3} opacity={0.6} />
    <line x1={-60} y1={66} x2={100} y2={66} strokeWidth={6} /><line x1={-30} y1={40} x2={-40} y2={66} /><line x1={70} y1={36} x2={76} y2={66} />
    <rect x={-6} y={-86} width={16} height={22} fill="#555" />
    <ellipse cx={2} cy={-90} rx={260} ry={10} fill="#aab" opacity={0.35} />
    <line x1={2 - 250 * Math.cos(f * 0.9)} y1={-90} x2={2 + 250 * Math.cos(f * 0.9)} y2={-90} strokeWidth={6} />
  </g>
);

/** Light search plane (high wing). */
export const LightPlane: React.FC<{ x: number; y: number; s?: number; f: number; flip?: boolean }> = ({ x, y, s = 1, f, flip }) => (
  <g transform={`translate(${x},${y + Math.sin(f / 12) * 5}) scale(${flip ? -s : s},${s})`} stroke={INK} strokeWidth={4} strokeLinejoin="round">
    <path d="M-160,-10 L120,-20 Q160,-16 170,4 Q150,22 110,22 L-150,12 Z" fill="#f2f0ea" />
    <path d="M-150,4 L160,4" stroke="#c8102e" strokeWidth={8} />
    <path d="M-150,-10 L-200,-70 L-170,-70 L-120,-14 Z" fill="#f2f0ea" />
    <path d="M-60,-30 L120,-34 L124,-22 L-60,-18 Z" fill="#d8dbe2" />
    <path d="M60,-20 L110,-20 L120,0 L66,0 Z" fill="#9fd0ea" />
    <ellipse cx={178} cy={4} rx={6} ry={36 * Math.abs(Math.cos(f * 1.4))} fill="#555" />
    <line x1={40} y1={22} x2={30} y2={50} /><circle cx={30} cy={54} r={8} fill="#333" />
  </g>
);

/** 1970s airport terminal interior with airline counter, departures board and window to the apron. */
export const Terminal: React.FC<{ f: number; airline?: string; floorY?: number; board?: string[] }> = ({ f, airline = "LANSA", floorY = 860, board = ["PUCALLPA  508  11:30", "IQUITOS  508  --", "CUZCO  210  CANCEL", "AREQUIPA  112  12:10"] }) => (
  <g>
    <rect x={-400} y={-300} width={2720} height={floorY + 300} fill="#d9d2be" />
    {/* big windows to the apron */}
    <rect x={1100} y={120} width={900} height={520} fill="#9fc6d8" stroke={INK} strokeWidth={5} />
    <rect x={1100} y={460} width={900} height={180} fill="#8a8a86" />
    <g transform="translate(1560,470) scale(0.5)"><Electra x={0} y={0} f={f} /></g>
    {[1100, 1325, 1550, 1775, 2000].map((x) => <rect key={x} x={x - 8} y={120} width={16} height={520} fill="#6a6a70" stroke={INK} strokeWidth={3} />)}
    {/* departures board */}
    <g transform="translate(140,110)">
      <rect x={0} y={0} width={820} height={300} rx={8} fill="#1d1d22" stroke={INK} strokeWidth={6} />
      <text x={30} y={56} fontFamily="HSans" fontSize={40} fill="#f2c94c">SALIDAS</text>
      {board.map((r, i) => <text key={i} x={30} y={116 + i * 52} fontFamily="HSans" fontSize={36} fill="#f4efe0" opacity={i === 0 && Math.floor(f / 15) % 2 ? 0.6 : 1}>{r}</text>)}
    </g>
    {/* counter */}
    <rect x={-100} y={floorY - 260} width={1060} height={40} fill="#1f3f7a" stroke={INK} strokeWidth={5} />
    <rect x={-100} y={floorY - 220} width={1060} height={220} fill="#2f5a9a" stroke={INK} strokeWidth={5} />
    <rect x={-100} y={floorY - 220} width={1060} height={20} fill="#000" opacity={0.2} />
    <text x={430} y={floorY - 100} textAnchor="middle" fontFamily="HSerif" fontSize={78} fill="#fff" stroke={INK} strokeWidth={3} paintOrder="stroke">{airline}</text>
    {/* scale + stamp + papers on counter */}
    <rect x={40} y={floorY - 290} width={110} height={30} fill="#9a9aa2" stroke={INK} strokeWidth={3} />
    <rect x={760} y={floorY - 280} width={90} height={20} fill="#fffdf4" stroke={INK} strokeWidth={2.5} />
    {/* floor tiles */}
    <rect x={-400} y={floorY} width={2720} height={600} fill="#b8ad94" stroke={INK} strokeWidth={4} />
    <g stroke={INK} strokeWidth={2} opacity={0.35}>{Array.from({ length: 24 }, (_, i) => <line key={i} x1={-400 + i * 130} y1={floorY} x2={-700 + i * 160} y2={floorY + 300} />)}{[40, 110, 200].map((y) => <line key={y} x1={-400} y1={floorY + y} x2={2320} y2={floorY + y} />)}</g>
    {/* plant + bench + clock */}
    <g transform="translate(1020,90)"><circle r={50} fill="#fffdf4" stroke={INK} strokeWidth={5} /><line x1={0} y1={0} x2={0} y2={-34} stroke={INK} strokeWidth={5} /><line x1={0} y1={0} x2={26} y2={6} stroke={INK} strokeWidth={4} /></g>
  </g>
);
