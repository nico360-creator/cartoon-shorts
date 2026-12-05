// Close-up ship pieces for weird-history sets: hull side with davits (lifeboat lowering seen from outside),
// bow + foremast with crow's nest, iceberg, and first-class cabin furniture. Flat 2D, ink outlines, shade + highlight.
import React from "react";
import { INK } from "./Stickman";

const SH = "rgba(10,10,20,0.3)";
const HI = "rgba(255,255,255,0.2)";

/** Starry night sky (moonless option) with a faint Milky Way band. */
export const StarSky: React.FC<{ f: number; top?: string; bot?: string; n?: number }> = ({ f, top = "#060a1c", bot = "#18234a", n = 140 }) => (
  <g>
    <defs><linearGradient id="starsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bot} /></linearGradient></defs>
    <rect x={-300} y={-300} width={2520} height={1700} fill="url(#starsky)" />
    <path d="M-300,420 Q600,80 2220,-120 L2220,40 Q700,220 -300,560 Z" fill="#2a3566" opacity={0.35} />
    <g fill="#fff">{Array.from({ length: n }, (_, i) => {
      const x = (i * 337 + (i % 7) * 53) % 2200 - 140, y = (i * 191 + (i % 5) * 37) % 760 - 80;
      return <circle key={i} cx={x} cy={y} r={i % 9 === 0 ? 3 : 1.4 + (i % 3) * 0.5} opacity={0.45 + 0.55 * Math.abs(Math.sin(f / 11 + i))} />;
    })}</g>
  </g>
);

/** Flat calm night sea with long low swell lines and lit reflections at given x positions. */
export const CalmNightSea: React.FC<{ f: number; y: number; reflections?: number[]; col?: string }> = ({ f, y, reflections = [], col = "#0b1430" }) => (
  <g>
    <rect x={-300} y={y} width={2520} height={1400} fill={col} />
    <rect x={-300} y={y} width={2520} height={8} fill="#1a2550" />
    {Array.from({ length: 10 }, (_, r) => (
      <g key={r} stroke="#22305e" strokeWidth={2.5} opacity={0.9 - r * 0.05}>
        {Array.from({ length: 10 }, (_, i) => { const xx = ((i * 260 + r * 117 + f * (0.4 + r * 0.05)) % 2600) - 340; return <line key={i} x1={xx} y1={y + 24 + r * 34} x2={xx + 90 + (i % 3) * 30} y2={y + 24 + r * 34} />; })}
      </g>
    ))}
    {reflections.map((rx, i) => (
      <g key={i} fill="#f7d67a" opacity={0.55}>
        {Array.from({ length: 6 }, (_, k) => <rect key={k} x={rx - 10 + Math.sin(f / 6 + k + i) * 6} y={y + 14 + k * 22} width={20 - k * 2} height={6} rx={3} />)}
      </g>
    ))}
  </g>
);

/** A big section of an Olympic-class hull seen from the side, close up: boat deck rail on top, white
 *  superstructure, black hull plates with rivets, lit portholes. Occupies x0..x1, boat deck at y=deck. */
export const HullSide: React.FC<{ f: number; x0: number; x1: number; deck: number; water: number; lights?: boolean }> = ({ f, x0, x1, deck, water, lights = true }) => {
  const W = x1 - x0;
  const supTop = deck - 150;
  const lit = lights ? "#ffe39a" : "#c7d3dd";
  return (
    <g stroke={INK} strokeLinejoin="round">
      {/* superstructure (A deck promenade) */}
      <rect x={x0} y={supTop} width={W} height={150} fill="#efede6" strokeWidth={5} />
      <rect x={x0} y={supTop} width={W} height={14} fill="#d8d4c8" strokeWidth={3} />
      {Array.from({ length: Math.floor(W / 120) }, (_, i) => (
        <g key={i}>
          <rect x={x0 + 30 + i * 120} y={supTop + 34} width={70} height={84} fill={lit} strokeWidth={3} />
          <line x1={x0 + 65 + i * 120} y1={supTop + 34} x2={x0 + 65 + i * 120} y2={supTop + 118} strokeWidth={2} />
          <line x1={x0 + 30 + i * 120} y1={supTop + 70} x2={x0 + 100 + i * 120} y2={supTop + 70} strokeWidth={2} />
          {lights ? <rect x={x0 + 34 + i * 120} y={supTop + 38} width={14} height={30} fill="#fff" opacity={0.4} stroke="none" /> : null}
        </g>
      ))}
      <rect x={x0} y={supTop} width={W} height={150} fill="url(#hullShadeV)" stroke="none" />
      {/* hull */}
      <rect x={x0} y={deck} width={W} height={water - deck + 30} fill="#16161b" strokeWidth={5} />
      <line x1={x0} y1={deck + 8} x2={x1} y2={deck + 8} stroke="#d9a441" strokeWidth={6} />
      {/* plates + rivets */}
      {Array.from({ length: 7 }, (_, r) => (
        <g key={r}>
          <line x1={x0} y1={deck + 60 + r * 90} x2={x1} y2={deck + 60 + r * 90} stroke="#2c2c34" strokeWidth={3} />
          {Array.from({ length: Math.floor(W / 180) + 1 }, (_, i) => <line key={i} x1={x0 + ((i * 180 + (r % 2) * 90) % (W + 180))} y1={deck + 60 + r * 90} x2={x0 + ((i * 180 + (r % 2) * 90) % (W + 180))} y2={deck + 150 + r * 90} stroke="#2c2c34" strokeWidth={3} />)}
          <g fill="#3a3a44" stroke="none">{Array.from({ length: Math.floor(W / 22) }, (_, i) => <circle key={i} cx={x0 + 10 + i * 22} cy={deck + 66 + r * 90} r={2.2} />)}</g>
        </g>
      ))}
      {/* porthole rows */}
      {[deck + 100, deck + 190, deck + 280].map((py, r) => (
        <g key={r}>
          {Array.from({ length: Math.floor(W / 95) }, (_, i) => {
            const px = x0 + 50 + i * 95 + (r % 2) * 30;
            const on = lights && ((i * 7 + r * 3) % 5 !== 0);
            return (
              <g key={i}>
                <circle cx={px} cy={py} r={17} fill="#8a8a90" strokeWidth={3} />
                <circle cx={px} cy={py} r={11} fill={on ? "#ffe39a" : "#2a3050"} strokeWidth={2} />
                {on ? <circle cx={px - 3} cy={py - 3} r={4} fill="#fff" opacity={0.7} stroke="none" /> : null}
              </g>
            );
          })}
        </g>
      ))}
      <defs><linearGradient id="hullShadeV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.15" /></linearGradient></defs>
      {/* boat-deck rail */}
      <g strokeWidth={3}>
        <line x1={x0} y1={supTop - 40} x2={x1} y2={supTop - 40} stroke="#efede6" strokeWidth={7} />
        {Array.from({ length: Math.floor(W / 40) + 1 }, (_, i) => <line key={i} x1={x0 + i * 40} y1={supTop - 40} x2={x0 + i * 40} y2={supTop} stroke="#efede6" strokeWidth={4} />)}
        <line x1={x0} y1={supTop - 20} x2={x1} y2={supTop - 20} stroke="#efede6" strokeWidth={3} />
      </g>
      {/* water line foam slapping against the hull */}
      <path d={`M${x0},${water} ${Array.from({ length: Math.ceil(W / 60) }, (_, i) => `q15,${-6 - Math.sin(f / 7 + i) * 3} 30,0 q15,6 30,0`).join(" ")}`} fill="none" stroke="#5a6a9a" strokeWidth={3} />
    </g>
  );
};

/** Welin-style davit arm (quadrant) at x, from the boat deck top; returns the head point for ropes. */
export const davitHead = (x: number, top: number, out = 150): [number, number] => [x - out, top - 160];
export const Davit: React.FC<{ x: number; top: number; out?: number }> = ({ x, top, out = 150 }) => {
  const [hx, hy] = davitHead(x, top, out);
  return (
    <g stroke={INK} strokeLinejoin="round" strokeLinecap="round">
      <path d={`M${x},${top} L${x},${top - 120} Q${x},${hy} ${hx + 40},${hy} L${hx},${hy}`} fill="none" stroke="#e8e6e0" strokeWidth={18} />
      <path d={`M${x},${top} L${x},${top - 120} Q${x},${hy} ${hx + 40},${hy} L${hx},${hy}`} fill="none" stroke={INK} strokeWidth={3} opacity={0.6} transform="translate(6,0)" />
      <rect x={x - 30} y={top - 20} width={60} height={30} fill="#9a9aa0" strokeWidth={3} />
      <circle cx={x} cy={top - 10} r={12} fill="#6a6a70" strokeWidth={3} />
      <circle cx={hx} cy={hy + 6} r={11} fill="#b8b4a8" strokeWidth={3} />
      <circle cx={hx} cy={hy + 6} r={3} fill={INK} />
    </g>
  );
};

/** Lifeboat seen from the side at larger scale, with oars stowed, thwarts, cover rolled, number plate. */
export const BigLifeboat: React.FC<{ x: number; y: number; s?: number; num?: string; rot?: number; children?: React.ReactNode }> = ({ x, y, s = 1, num, rot = 0, children }) => (
  <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
    {children}
    <g stroke={INK} strokeLinejoin="round">
      <path d="M-300,-60 L300,-60 Q290,10 200,46 L-200,46 Q-290,10 -300,-60 Z" fill="#f6f4ee" strokeWidth={5} />
      <path d="M-300,-60 L300,-60 L296,-44 L-296,-44 Z" fill="#b5553a" strokeWidth={3} />
      {Array.from({ length: 5 }, (_, i) => <line key={i} x1={-270 + i * 4} y1={-30 + i * 16} x2={270 - i * 14} y2={-30 + i * 16} strokeWidth={2} opacity={0.45} />)}
      <path d="M100,-60 L300,-60 Q290,10 200,46 L100,46 Z" fill="#000" opacity={0.12} stroke="none" />
      <path d="M-300,-60 Q-290,10 -200,46" fill="none" stroke="#fff" strokeWidth={5} opacity={0.5} />
      {/* grab-line loops */}
      <path d={`M-260,-20 ${Array.from({ length: 10 }, () => "q26,22 52,0").join(" ")}`} fill="none" strokeWidth={2.5} />
      {num ? <g><rect x={-46} y={-38} width={92} height={40} rx={4} fill="#fffaf0" strokeWidth={3} /><text x={0} y={-8} textAnchor="middle" fontFamily="HSans" fontSize={30} fill={INK} stroke="none">{num}</text></g> : null}
      <path d="M-310,-66 L-300,-60 M310,-66 L300,-60" strokeWidth={4} />
      <rect x={-312} y={-82} width={16} height={22} fill="#8a8a90" strokeWidth={3} /><rect x={296} y={-82} width={16} height={22} fill="#8a8a90" strokeWidth={3} />
    </g>
  </g>
);

/** Rope (fall) between two points, slightly sagging, drawn as a twisted line. */
export const Rope: React.FC<{ x1: number; y1: number; x2: number; y2: number; col?: string }> = ({ x1, y1, x2, y2, col = "#d8c49a" }) => {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.max(2, Math.floor(len / 14));
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth={5} strokeLinecap="round" />
      <g stroke="#9a8460" strokeWidth={1.5}>{Array.from({ length: n }, (_, i) => { const t = i / n, px = x1 + (x2 - x1) * t, py = y1 + (y2 - y1) * t; return <line key={i} x1={px - 2} y1={py - 3} x2={px + 2} y2={py + 3} />; })}</g>
    </g>
  );
};

/** Iceberg: faceted, lit side + shadow side, crevices, and the larger underwater part below `water`. */
export const Iceberg: React.FC<{ x: number; water: number; s?: number; f: number }> = ({ x, water, s = 1, f }) => (
  <g transform={`translate(${x},${water}) scale(${s})`} stroke={INK} strokeLinejoin="round">
    {/* underwater mass */}
    <path d="M-420,0 L-480,180 L-300,380 L80,430 L420,300 L470,80 L380,0 Z" fill="#2c5a7a" opacity={0.75} strokeWidth={3} strokeDasharray="14 10" />
    <path d="M-260,0 L-300,200 L-80,340 L180,300 L300,120 L240,0 Z" fill="#3a6c8c" opacity={0.6} stroke="none" />
    {/* above water */}
    <path d="M-360,0 L-300,-150 L-220,-210 L-160,-380 L-60,-460 L20,-420 L90,-520 L170,-400 L250,-300 L300,-170 L380,0 Z" fill="#eaf4fa" strokeWidth={5} />
    <path d="M90,-520 L170,-400 L250,-300 L300,-170 L380,0 L60,0 L120,-200 L60,-340 Z" fill="#b6d3e6" strokeWidth={3} />
    <path d="M-160,-380 L-60,-460 L-100,-300 L-220,-210 Z" fill="#d4e8f3" strokeWidth={3} />
    <path d="M-360,0 L-300,-150 L-200,-120 L-240,0 Z" fill="#cfe3ef" strokeWidth={3} />
    <path d="M120,-200 L60,0 L200,0 Z" fill="#8fb4cc" strokeWidth={3} />
    <g fill="none" strokeWidth={2.5} opacity={0.55}>
      <path d="M-60,-460 L-40,-300 L-80,-160" /><path d="M20,-420 L0,-260" /><path d="M-240,-180 L-200,-60" /><path d="M250,-300 L210,-140" />
    </g>
    <path d="M-280,-160 L-200,-200 L-150,-360" fill="none" stroke="#fff" strokeWidth={6} opacity={0.7} />
    <path d="M-360,0 L380,0" stroke="#9fc4dc" strokeWidth={6} />
    <path d={`M-380,4 ${Array.from({ length: 12 }, (_, i) => `q16,${-8 - Math.sin(f / 6 + i) * 3} 32,0 q16,8 32,0`).join(" ")}`} fill="none" stroke="#cfe3ef" strokeWidth={3} />
  </g>
);

/** Forward part of an Olympic-class liner (bow at the right), starboard side: forecastle, well deck,
 *  foremast with crow's nest, anchor, name. Origin = waterline at the stem. Hull about 1500 px long. */
export const BowSection: React.FC<{ f: number; x: number; y: number; s?: number; name?: string }> = ({ f, x, y, s = 1, name = "TITANIC" }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} stroke={INK} strokeLinejoin="round">
    {/* foremast + rigging */}
    <g strokeLinecap="round">
      <line x1={-520} y1={-330} x2={-500} y2={-860} strokeWidth={10} />
      <line x1={-500} y1={-860} x2={-10} y2={-310} strokeWidth={2.5} />
      <line x1={-500} y1={-860} x2={-1600} y2={-700} strokeWidth={2.5} />
      <line x1={-512} y1={-640} x2={-460} y2={-640} strokeWidth={5} />
    </g>
    {/* crow's nest */}
    <path d="M-560,-700 L-460,-700 L-470,-640 L-550,-640 Z" fill="#c9a26a" strokeWidth={4} />
    <line x1={-556} y1={-680} x2={-464} y2={-680} strokeWidth={2} opacity={0.6} />
    {/* hull */}
    <path d="M-1600,-330 L-120,-330 Q-30,-330 0,-300 L30,0 L-1600,0 Z" fill="#16161b" strokeWidth={5} />
    <path d="M-1600,-60 L22,-60 L30,0 L-1600,0 Z" fill="#8e2b25" strokeWidth={4} />
    <line x1={-1600} y1={-320} x2={-60} y2={-320} stroke="#d9a441" strokeWidth={5} />
    {/* plates */}
    {Array.from({ length: 3 }, (_, r) => <line key={r} x1={-1600} y1={-250 + r * 70} x2={-10} y2={-250 + r * 70} stroke="#2c2c34" strokeWidth={3} />)}
    {Array.from({ length: 16 }, (_, i) => <line key={i} x1={-1560 + i * 100} y1={-320} x2={-1560 + i * 100} y2={-60} stroke="#2c2c34" strokeWidth={2.5} />)}
    {/* portholes */}
    {[-270, -200, -130].map((py, r) => (
      <g key={r}>{Array.from({ length: 14 }, (_, i) => {
        const px = -1540 + i * 95 + (r % 2) * 40;
        if (px > -140) return null;
        return <g key={i}><circle cx={px} cy={py} r={13} fill="#8a8a90" strokeWidth={2.5} /><circle cx={px} cy={py} r={8} fill={(i + r) % 4 ? "#ffe39a" : "#2a3050"} strokeWidth={1.5} /></g>;
      })}</g>
    ))}
    {/* anchor + hawse pipe */}
    <g transform="translate(-180,-250)" strokeWidth={4}>
      <ellipse cx={0} cy={0} rx={30} ry={22} fill="#2a2a30" />
      <path d="M0,10 L0,90 M-40,70 Q0,110 40,70 M-20,30 L20,30" fill="none" stroke="#8a8a90" strokeWidth={9} />
      <path d="M0,10 L0,90 M-40,70 Q0,110 40,70 M-20,30 L20,30" fill="none" strokeWidth={2.5} />
    </g>
    <text x={-430} y={-280} fontFamily="HSans" fontSize={44} fill="#d9a441" stroke="none" letterSpacing={6}>{name}</text>
    {/* forecastle deck + rail + bulwark */}
    <path d="M-700,-330 L-130,-330 Q-40,-330 -8,-310 L-8,-360 L-700,-360 Z" fill="#efede6" strokeWidth={4} />
    <path d="M-700,-330 L-700,-360" strokeWidth={4} />
    <g stroke="#efede6" strokeWidth={4}>{Array.from({ length: 18 }, (_, i) => <line key={i} x1={-690 + i * 38} y1={-360} x2={-690 + i * 38} y2={-392} />)}</g>
    <line x1={-700} y1={-392} x2={-20} y2={-392} stroke="#efede6" strokeWidth={6} />
    {/* well deck (lower) and the forward superstructure behind it */}
    <rect x={-1600} y={-360} width={900} height={30} fill="#d8d4c8" strokeWidth={4} />
    <rect x={-1600} y={-520} width={560} height={160} fill="#efede6" strokeWidth={5} />
    {Array.from({ length: 6 }, (_, i) => <rect key={i} x={-1580 + i * 90} y={-490} width={56} height={70} fill="#ffe39a" strokeWidth={3} />)}
    <rect x={-1600} y={-560} width={600} height={40} fill="#efede6" strokeWidth={4} />
    {/* cargo cranes in the well deck */}
    {[-960, -820].map((cx) => <g key={cx}><rect x={cx - 18} y={-420} width={36} height={60} fill="#d9a441" strokeWidth={3} /><line x1={cx} y1={-420} x2={cx + 70} y2={-500} strokeWidth={6} /></g>)}
    {/* bow wave */}
    <path d={`M30,0 q40,-30 90,-10 q-30,10 -60,20 Z`} fill="#cfe3ef" strokeWidth={3} />
    <path d={`M-200,4 ${Array.from({ length: 6 }, (_, i) => `q20,${-6 - Math.sin(f / 5 + i) * 3} 40,0`).join(" ")}`} fill="none" stroke="#cfe3ef" strokeWidth={3} />
  </g>
);

/** Ship's bell on a bracket (crow's nest). Swing angle in degrees. */
export const ShipBell: React.FC<{ x: number; y: number; a?: number; s?: number }> = ({ x, y, a = 0, s = 1 }) => (
  <g transform={`translate(${x},${y}) scale(${s})`} stroke={INK} strokeLinejoin="round">
    <line x1={-20} y1={0} x2={20} y2={0} strokeWidth={5} />
    <g transform={`rotate(${a})`}>
      <path d="M-18,40 Q-18,6 0,6 Q18,6 18,40 L24,48 L-24,48 Z" fill="#d9a441" strokeWidth={3.5} />
      <path d="M6,8 Q16,12 16,40 L22,48 L10,48 Z" fill="#000" opacity={0.2} stroke="none" />
      <circle cx={0} cy={52} r={5} fill="#8a6a2a" strokeWidth={2} />
    </g>
  </g>
);

/** Falling ice chunk. */
export const IceChunk: React.FC<{ x: number; y: number; r?: number; rot?: number }> = ({ x, y, r = 24, rot = 0 }) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} stroke={INK} strokeWidth={3} strokeLinejoin="round">
    <path d={`M${-r},${r * 0.3} L${-r * 0.6},${-r * 0.8} L${r * 0.4},${-r} L${r},${-r * 0.1} L${r * 0.5},${r * 0.8} L${-r * 0.4},${r * 0.9} Z`} fill="#eaf4fa" />
    <path d={`M${r * 0.4},${-r} L${r},${-r * 0.1} L${r * 0.5},${r * 0.8} L${0},${0} Z`} fill="#b6d3e6" />
  </g>
);

// ---------------- first-class cabin (1912) ----------------

/** Panelled mahogany wall with moulding, ceiling cornice, and a carpet floor (patterned). */
export const CabinRoom: React.FC<{ floorY?: number }> = ({ floorY = 880 }) => (
  <g stroke={INK} strokeLinejoin="round">
    <rect x={-200} y={-200} width={2320} height={floorY + 200} fill="#e9dcc0" strokeWidth={0} />
    {/* white-painted upper panels with gilt beading (Olympic-class first class), dark wood lower */}
    {Array.from({ length: 11 }, (_, i) => (
      <g key={i}>
        <rect x={-160 + i * 210} y={90} width={170} height={360} fill="#f1e8d2" strokeWidth={3} />
        <rect x={-148 + i * 210} y={102} width={146} height={336} fill="none" stroke="#c9a227" strokeWidth={3} />
        <path d={`M${-130 + i * 210},${140} q${55},-30 ${110},0`} fill="none" stroke="#c9a227" strokeWidth={2.5} />
        <path d={`M${-160 + i * 210 + 170},${90} l0,360 l-170,0`} fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth={5} />
      </g>
    ))}
    <rect x={-200} y={30} width={2320} height={40} fill="#f6eedb" strokeWidth={4} />
    <path d={`M-200,70 ${Array.from({ length: 58 }, () => "q20,16 40,0").join(" ")}`} fill="#f6eedb" strokeWidth={3} />
    <rect x={-200} y={-200} width={2320} height={230} fill="#f4ecd8" strokeWidth={0} />
    <rect x={-200} y={-200} width={2320} height={230} fill="#000" opacity={0.1} stroke="none" />
    <rect x={-200} y={480} width={2320} height={floorY - 480} fill="#6b3a22" strokeWidth={4} />
    {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-170 + i * 190} y={520} width={150} height={floorY - 580} fill="none" stroke="#4a2614" strokeWidth={4} />)}
    {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${-170 + i * 190},${floorY - 60} L${-170 + i * 190},520 L${-20 + i * 190},520`} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth={4} />)}
    <rect x={-200} y={460} width={2320} height={24} fill="#7a4a2a" strokeWidth={4} />
    <rect x={-200} y={floorY - 30} width={2320} height={30} fill="#4a2614" strokeWidth={4} />
    {/* carpet */}
    <rect x={-200} y={floorY} width={2320} height={400} fill="#7a2a2a" strokeWidth={4} />
    <g fill="#a8443a" stroke="none">{Array.from({ length: 30 }, (_, i) => Array.from({ length: 5 }, (_, j) => <path key={`${i}${j}`} d={`M${-180 + i * 76 + (j % 2) * 38},${floorY + 24 + j * 42} l14,-12 l14,12 l-14,12 Z`} />))}</g>
    <g fill="#d9a441" stroke="none" opacity={0.7}>{Array.from({ length: 30 }, (_, i) => Array.from({ length: 5 }, (_, j) => <circle key={`${i}${j}`} cx={-166 + i * 76 + (j % 2) * 38} cy={floorY + 24 + j * 42} r={3} />))}</g>
    <rect x={-200} y={floorY} width={2320} height={40} fill="#000" opacity={0.2} stroke="none" />
  </g>
);

/** Brass porthole with sea + sky outside (moving waves). */
export const Porthole: React.FC<{ x: number; y: number; r?: number; f: number; night?: boolean }> = ({ x, y, r = 70, f, night }) => (
  <g>
    <defs><clipPath id={`ph${x}${y}`}><circle cx={x} cy={y} r={r - 12} /></clipPath></defs>
    <g clipPath={`url(#ph${x}${y})`}>
      <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill={night ? "#101833" : "#9cc8e6"} />
      <rect x={x - r} y={y + 6 + Math.sin(f / 25) * 6} width={2 * r} height={r} fill={night ? "#0b1430" : "#3f7fb0"} />
      {[0, 1, 2].map((k) => <path key={k} d={`M${x - r + ((f * 0.8 + k * 50) % (2 * r))},${y + 20 + k * 14 + Math.sin(f / 25) * 6} q8,-5 16,0`} stroke="#bfe0f5" strokeWidth={2} fill="none" />)}
      <path d={`M${x - r},${y - r * 0.4} L${x - r * 0.2},${y - r} L${x},${y - r} L${x - r},${y}`} fill="#fff" opacity={0.15} />
    </g>
    <circle cx={x} cy={y} r={r} fill="none" stroke="#c9a227" strokeWidth={18} />
    <circle cx={x} cy={y} r={r + 9} fill="none" stroke={INK} strokeWidth={4} />
    <circle cx={x} cy={y} r={r - 9} fill="none" stroke={INK} strokeWidth={3} />
    {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={x + Math.cos((i * Math.PI) / 4) * r} cy={y + Math.sin((i * Math.PI) / 4) * r} r={4} fill="#8a6a2a" stroke={INK} strokeWidth={1.5} />)}
    <path d={`M${x - r * 0.7},${y - r * 0.7} A${r},${r} 0 0 1 ${x + r * 0.2},${y - r}`} fill="none" stroke="#fff3c0" strokeWidth={5} opacity={0.6} />
  </g>
);

/** Brass bed with turned rails, pillows and a folded-down quilt. */
export const BrassBed: React.FC<{ x: number; floorY: number; w?: number; quilt?: string }> = ({ x, floorY, w = 520, quilt = "#3e5c76" }) => (
  <g stroke={INK} strokeLinejoin="round">
    <ellipse cx={x} cy={floorY + 6} rx={w / 2 + 40} ry={18} fill="#000" opacity={0.3} stroke="none" />
    {/* headboard */}
    <g strokeWidth={3.5}>
      <rect x={x - w / 2 - 14} y={floorY - 330} width={14} height={330} fill="#d9a441" />
      <circle cx={x - w / 2 - 7} cy={floorY - 336} r={12} fill="#d9a441" />
      {Array.from({ length: 6 }, (_, i) => <rect key={i} x={x - w / 2 + 12 + i * 22} y={floorY - 300} width={6} height={150} fill="#d9a441" strokeWidth={2} />)}
      <rect x={x - w / 2} y={floorY - 306} width={150} height={10} fill="#d9a441" />
      <rect x={x + w / 2} y={floorY - 230} width={14} height={230} fill="#d9a441" />
      <circle cx={x + w / 2 + 7} cy={floorY - 236} r={12} fill="#d9a441" />
    </g>
    {/* mattress + bedding */}
    <rect x={x - w / 2} y={floorY - 160} width={w} height={70} fill="#f4f1ea" strokeWidth={4} />
    <path d={`M${x - w / 2 + 160},${floorY - 168} L${x + w / 2},${floorY - 168} L${x + w / 2 + 6},${floorY - 70} L${x - w / 2 + 156},${floorY - 70} Z`} fill={quilt} strokeWidth={4} />
    <path d={`M${x - w / 2 + 160},${floorY - 168} L${x - w / 2 + 200},${floorY - 168} L${x - w / 2 + 196},${floorY - 70} L${x - w / 2 + 156},${floorY - 70} Z`} fill="#f4f1ea" strokeWidth={3} />
    {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${x - w / 2 + 220 + i * 50},${floorY - 160} l20,20 l-20,20 l-20,-20 Z`} fill="none" stroke="#d9c9a0" strokeWidth={2} />)}
    <path d={`M${x + w / 2 - 60},${floorY - 168} L${x + w / 2},${floorY - 168} L${x + w / 2 + 6},${floorY - 70} L${x + w / 2 - 50},${floorY - 70} Z`} fill="#000" opacity={0.15} stroke="none" />
    <path d={`M${x - w / 2 + 20},${floorY - 200} q60,-26 120,0 q10,24 -10,40 q-50,10 -100,0 q-20,-16 -10,-40 Z`} fill="#fffdf6" strokeWidth={3.5} />
    <rect x={x - w / 2} y={floorY - 90} width={w} height={20} fill="#d9a441" strokeWidth={3} />
    <g strokeWidth={3} fill="#d9a441"><rect x={x - w / 2} y={floorY - 70} width={12} height={70} /><rect x={x + w / 2 - 12} y={floorY - 70} width={12} height={70} /></g>
  </g>
);

/** Steamer trunk with straps and travel labels. */
export const Trunk: React.FC<{ x: number; floorY: number; s?: number }> = ({ x, floorY, s = 1 }) => (
  <g transform={`translate(${x},${floorY}) scale(${s})`} stroke={INK} strokeLinejoin="round">
    <ellipse cx={0} cy={4} rx={130} ry={12} fill="#000" opacity={0.3} stroke="none" />
    <rect x={-120} y={-150} width={240} height={150} fill="#5a6a4a" strokeWidth={5} />
    <path d="M-120,-150 Q0,-190 120,-150" fill="#6a7a5a" strokeWidth={4} />
    <rect x={60} y={-160} width={60} height={160} fill="#000" opacity={0.15} stroke="none" />
    {[-70, 70].map((sx) => <rect key={sx} x={sx - 10} y={-170} width={20} height={170} fill="#7a4a2a" strokeWidth={3} />)}
    <rect x={-120} y={-110} width={240} height={12} fill="#c9a227" strokeWidth={2.5} />
    <rect x={-12} y={-122} width={24} height={30} fill="#c9a227" strokeWidth={2.5} />
    <rect x={-40} y={-80} width={60} height={40} rx={18} fill="#e8d6a0" strokeWidth={2.5} transform="rotate(-8)" />
    <text x={-30} y={-54} fontFamily="HSans" fontSize={14} fill="#8e2b25" stroke="none" transform="rotate(-8)">PARIS</text>
    <circle cx={50} cy={-50} r={22} fill="#c94a5a" strokeWidth={2.5} />
    <text x={50} y={-45} textAnchor="middle" fontFamily="HSans" fontSize={12} fill="#fff" stroke="none">W.S.L</text>
  </g>
);

/** Wash stand with marble top, jug & basin, and an oval mirror above. */
export const WashStand: React.FC<{ x: number; floorY: number }> = ({ x, floorY }) => (
  <g stroke={INK} strokeLinejoin="round">
    <ellipse cx={x} cy={floorY + 4} rx={140} ry={14} fill="#000" opacity={0.3} stroke="none" />
    <rect x={x - 120} y={floorY - 260} width={240} height={260} fill="#7a4a2a" strokeWidth={5} />
    <rect x={x + 60} y={floorY - 260} width={60} height={260} fill="#000" opacity={0.15} stroke="none" />
    <rect x={x - 100} y={floorY - 220} width={95} height={190} fill="#6b3a22" strokeWidth={3} /><rect x={x + 5} y={floorY - 220} width={95} height={190} fill="#6b3a22" strokeWidth={3} />
    <circle cx={x - 20} cy={floorY - 125} r={5} fill="#c9a227" strokeWidth={2} /><circle cx={x + 20} cy={floorY - 125} r={5} fill="#c9a227" strokeWidth={2} />
    <rect x={x - 135} y={floorY - 280} width={270} height={24} fill="#ece8e2" strokeWidth={4} />
    <path d={`M${x - 110},${floorY - 274} q30,-4 60,2 M${x + 20},${floorY - 270} q30,4 70,-2`} stroke="#b8b4ac" strokeWidth={2} fill="none" />
    <path d={`M${x - 90},${floorY - 280} Q${x - 30},${floorY - 250} ${x + 30},${floorY - 280} Z`} fill="#f4f1ea" strokeWidth={3} />
    <path d={`M${x + 50},${floorY - 280} L${x + 46},${floorY - 340} Q${x + 60},${floorY - 360} ${x + 80},${floorY - 350} L${x + 90},${floorY - 280} Z`} fill="#f4f1ea" strokeWidth={3} />
    <path d={`M${x + 88},${floorY - 340} q22,10 4,40`} fill="none" strokeWidth={3} />
    <path d={`M${x + 52},${floorY - 320} l30,0`} stroke="#3e5c76" strokeWidth={4} />
    <ellipse cx={x} cy={floorY - 470} rx={90} ry={120} fill="#c9a227" strokeWidth={4} />
    <ellipse cx={x} cy={floorY - 470} rx={72} ry={100} fill="#bcd2de" strokeWidth={3} />
    <path d={`M${x - 50},${floorY - 520} L${x - 10},${floorY - 560} L${x + 10},${floorY - 540} L${x - 40},${floorY - 480} Z`} fill="#fff" opacity={0.5} stroke="none" />
  </g>
);

/** Electric wall sconce with tulip glass and glow. */
export const Sconce: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g stroke={INK} strokeLinejoin="round">
    <circle cx={x} cy={y + 10} r={70} fill="#ffe7a8" opacity={0.25} stroke="none" />
    <ellipse cx={x} cy={y + 30} rx={14} ry={20} fill="#c9a227" strokeWidth={3} />
    <path d={`M${x},${y + 20} Q${x + 40},${y + 20} ${x + 40},${y - 10}`} fill="none" stroke="#c9a227" strokeWidth={6} />
    <path d={`M${x + 22},${y - 10} L${x + 58},${y - 10} L${x + 50},${y + 22} L${x + 30},${y + 22} Z`} fill="#fff1c4" strokeWidth={3} />
  </g>
);
