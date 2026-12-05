// Sets and diagrams for the Juliane Koepcke video (detailed flat 2D, KitDemo level).
import React from "react";
import { INK } from "../_kit/Stickman";
import { clamp, ease, lerp, pop } from "../_kit/Common";
import { Floor, Picture, Plant, Rug, Wall, Window, Bookcase, Candle, FloorShadow } from "../_kit/Decor";
import { LeafCluster } from "../_kit/Jungle";

const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export const Vignette: React.FC<{ o?: number }> = ({ o = 0.5 }) => (
  <g>
    <defs><radialGradient id="jvig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity={o} /></radialGradient></defs>
    <rect x={-300} y={-300} width={2520} height={1680} fill="url(#jvig)" />
  </g>
);

export const DaySky: React.FC<{ f: number; top?: string; bot?: string }> = ({ f, top = "#7fb3da", bot = "#e3eff5" }) => (
  <g>
    <defs><linearGradient id={`ds${top}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bot} /></linearGradient></defs>
    <rect x={-400} y={-300} width={2720} height={1700} fill={`url(#ds${top})`} />
    <g fill="#ffffff" stroke={INK} strokeWidth={3}>{[0, 1, 2, 3].map((i) => { const x = ((i * 610 + f * 0.5) % 2600) - 300, y = 120 + (i % 3) * 70; return <path key={i} d={`M${x},${y} q20,-40 60,-26 q24,-34 70,-10 q40,-14 54,20 q30,6 20,26 h-200 q-26,-4 -4,-10 Z`} />; })}</g>
  </g>
);

/** Lima street, colonial style: painted facades, carved wooden closed balconies (balcones), palms, an old car. */
export const LimaStreet: React.FC<{ f: number; floorY?: number }> = ({ f, floorY = 860 }) => {
  const cols = ["#e8c46a", "#d98a6a", "#8ab0c8", "#e8e0cc", "#b8d08a"];
  return (
    <g>
      <DaySky f={f} />
      {/* cathedral towers far behind */}
      <g stroke={INK} strokeWidth={4} fill="#d9c08a">
        <rect x={1380} y={120} width={110} height={360} /><rect x={1660} y={120} width={110} height={360} /><rect x={1490} y={260} width={170} height={220} />
        <path d="M1380,120 L1435,50 L1490,120 Z M1660,120 L1715,50 L1770,120 Z" fill="#b8a070" />
        <rect x={1410} y={170} width={50} height={70} rx={25} fill="#4a3a2a" /><rect x={1690} y={170} width={50} height={70} rx={25} fill="#4a3a2a" />
      </g>
      {/* facades */}
      {Array.from({ length: 5 }, (_, i) => {
        const x = -60 + i * 410, top = 260 + (i % 2) * 40, c = cols[i];
        return (
          <g key={i} stroke={INK} strokeWidth={4} strokeLinejoin="round">
            <rect x={x} y={top} width={400} height={floorY - top} fill={c} />
            <rect x={x + 300} y={top} width={100} height={floorY - top} fill="#000" opacity={0.12} strokeWidth={0} />
            <rect x={x - 6} y={top - 24} width={412} height={28} fill="#efe6cf" />
            {/* closed wooden balcony */}
            <g transform={`translate(${x + 200},${top + 160})`}>
              <rect x={-150} y={-70} width={300} height={150} fill="#6b3f22" />
              {Array.from({ length: 6 }, (_, k) => <g key={k}><rect x={-140 + k * 48} y={-60} width={40} height={70} fill="#8a5a32" strokeWidth={2.5} /><g stroke={INK} strokeWidth={1.5}>{[0, 1, 2].map((q) => <line key={q} x1={-140 + k * 48} y1={-50 + q * 20} x2={-100 + k * 48} y2={-50 + q * 20} />)}</g></g>)}
              <rect x={-150} y={20} width={300} height={60} fill="#5a3420" />
              <path d="M-160,-70 L160,-70 L150,-86 L-150,-86 Z" fill="#4a2a18" />
              <path d="M-140,80 L-120,110 M140,80 L120,110" strokeWidth={6} />
            </g>
            {/* door + windows */}
            <rect x={x + 150} y={floorY - 190} width={100} height={190} rx={40} fill="#5a3a22" />
            <rect x={x + 30} y={floorY - 170} width={80} height={110} fill="#3a4a5a" /><rect x={x + 290} y={floorY - 170} width={80} height={110} fill="#3a4a5a" />
            <g stroke={INK} strokeWidth={3}>{[x + 30, x + 290].map((wx) => [0, 1, 2, 3].map((q) => <line key={wx + q} x1={wx + q * 20 + 10} y1={floorY - 170} x2={wx + q * 20 + 10} y2={floorY - 60} />))}</g>
          </g>
        );
      })}
      {/* palm */}
      <g stroke={INK} strokeWidth={4}>
        <path d={`M300,${floorY + 40} Q280,600 330,360`} stroke="#7a5f45" strokeWidth={22} fill="none" />
        {[-70, -30, 10, 50, 90, 140].map((a, i) => <path key={i} d={`M330,360 q${Math.cos((a * Math.PI) / 180) * 90},${-60 + Math.sin(f / 30 + i) * 6} ${Math.cos((a * Math.PI) / 180) * 180},${20 + Math.abs(a) * 0.4}`} stroke="#4f8a3a" strokeWidth={16} fill="none" strokeLinecap="round" />)}
      </g>
      {/* street + sidewalk */}
      <rect x={-400} y={floorY} width={2720} height={40} fill="#c8c0aa" stroke={INK} strokeWidth={4} />
      <rect x={-400} y={floorY + 40} width={2720} height={600} fill="#7a7468" stroke={INK} strokeWidth={4} />
      <g stroke="#efe6cf" strokeWidth={8} strokeDasharray="60 50">{<line x1={-400} y1={floorY + 150} x2={2320} y2={floorY + 150} />}</g>
      {/* 70s car */}
      <g transform={`translate(${1500 - ((f * 2) % 2600) + 1300},${floorY + 120})`} stroke={INK} strokeWidth={4} strokeLinejoin="round">
        <path d="M-160,0 L-150,-50 L-80,-60 L-50,-100 L60,-100 L100,-60 L160,-50 L170,0 Z" fill="#3f8a6a" />
        <path d="M-40,-92 L50,-92 L80,-60 L-70,-60 Z" fill="#9fd0ea" />
        <circle cx={-100} cy={4} r={26} fill="#222" /><circle cx={110} cy={4} r={26} fill="#222" />
      </g>
    </g>
  );
};

/** German school hall in Lima, graduation night: stage, curtains, banner, flags, chairs, garlands. */
export const SchoolHall: React.FC<{ f: number; floorY?: number }> = ({ f, floorY = 880 }) => (
  <g>
    <Wall base="#d9cfb0" stripe="#d2c7a6" motif="#c9bd98" panel="#8a6a48" dado={620} floorY={floorY} />
    {/* stage curtains */}
    <g stroke={INK} strokeWidth={4}>
      <rect x={300} y={60} width={1320} height={60} fill="#7a1f2b" />
      {Array.from({ length: 22 }, (_, i) => <path key={i} d={`M${300 + i * 60},120 q30,${12 + Math.sin(f / 20 + i) * 4} 60,0`} fill="#7a1f2b" />)}
      <path d="M200,60 L360,60 Q330,400 380,700 L200,700 Z" fill="#8e2b35" /><path d="M1720,60 L1560,60 Q1590,400 1540,700 L1720,700 Z" fill="#8e2b35" />
      <g stroke="#5a1520" strokeWidth={3}>{[230, 270, 310].map((x) => <path key={x} d={`M${x},70 Q${x - 10},400 ${x + 10},690`} fill="none" />)}{[1690, 1650, 1610].map((x) => <path key={x} d={`M${x},70 Q${x + 10},400 ${x - 10},690`} fill="none" />)}</g>
    </g>
    {/* banner */}
    <g transform="translate(960,220)"><path d="M-430,-50 L430,-50 L400,0 L430,50 L-430,50 L-400,0 Z" fill="#efe6cf" stroke={INK} strokeWidth={5} /><text x={0} y={18} textAnchor="middle" fontFamily="HSerif" fontSize={52} fill="#1f3f7a">GRADUATION 1971</text></g>
    {/* flags: Peru + West Germany */}
    <g stroke={INK} strokeWidth={3}>
      <line x1={470} y1={300} x2={470} y2={floorY} strokeWidth={6} /><g transform="translate(476,310)"><rect width={150} height={100} fill="#d91023" /><rect x={50} width={50} height={100} fill="#fff" /></g>
      <line x1={1450} y1={300} x2={1450} y2={floorY} strokeWidth={6} /><g transform="translate(1456,310)"><rect width={150} height={34} fill="#111" /><rect y={33} width={150} height={34} fill="#dd0000" /><rect y={66} width={150} height={34} fill="#ffce00" /></g>
    </g>
    {/* garlands of lights */}
    <path d="M380,140 Q960,260 1540,140" fill="none" stroke={INK} strokeWidth={3} />
    {Array.from({ length: 16 }, (_, i) => { const t = i / 15; const x = lerp(380, 1540, t), y = 140 + Math.sin(t * Math.PI) * 120; return <circle key={i} cx={x} cy={y + 10} r={10} fill={["#f2c94c", "#eb6f92", "#5aa9e6"][i % 3]} stroke={INK} strokeWidth={2} opacity={0.6 + 0.4 * Math.sin(f / 6 + i)} />; })}
    {/* stage floor */}
    <rect x={200} y={700} width={1520} height={40} fill="#8a6a48" stroke={INK} strokeWidth={4} />
    <Floor y={floorY} col="#7a5a3a" dark="#6a4a2e" />
    {/* lectern */}
    <g stroke={INK} strokeWidth={4}><path d="M1250,700 L1360,700 L1340,560 L1270,560 Z" fill="#6b4a2e" /><rect x={1260} y={548} width={90} height={16} fill="#8a6a48" /></g>
    {/* chairs in front */}
    {Array.from({ length: 8 }, (_, i) => <g key={i} stroke={INK} strokeWidth={3.5} transform={`translate(${120 + i * 240},${floorY + 120})`}><rect x={-40} y={-120} width={80} height={70} rx={8} fill="#2f4a6a" /><rect x={-44} y={-50} width={88} height={16} fill="#2f4a6a" /><line x1={-36} y1={-34} x2={-40} y2={30} /><line x1={36} y1={-34} x2={40} y2={30} /></g>)}
  </g>
);

/** Panguana radio corner: Hans at the shortwave radio (wooden table, radio set, specimen jars, insect boxes, lamp). */
export const RadioRoom: React.FC<{ f: number; floorY?: number }> = ({ f, floorY = 880 }) => (
  <g>
    <rect x={-400} y={-300} width={2720} height={floorY + 300} fill="#a8845a" />
    {Array.from({ length: 30 }, (_, i) => <rect key={i} x={-400 + i * 92} y={-300} width={90} height={floorY + 300} fill={i % 2 ? "#a07c52" : "#ae8a5e"} stroke={INK} strokeWidth={2} />)}
    <rect x={-400} y={-300} width={2720} height={360} fill="#000" opacity={0.15} />
    {/* screened window with jungle outside */}
    <defs><clipPath id="rrwin"><rect x={1220} y={170} width={520} height={340} /></clipPath></defs>
    <g clipPath="url(#rrwin)"><rect x={1200} y={150} width={560} height={380} fill="#9fc6a8" />{[0, 1, 2, 3, 4].map((i) => <LeafCluster key={i} x={1240 + i * 120} y={260 + (i % 2) * 90} r={110} seed={i} f={f} sway={3} />)}</g>
    <g stroke="#3a3a30" strokeWidth={1.5} opacity={0.5}>{Array.from({ length: 26 }, (_, i) => <line key={i} x1={1220 + i * 20} y1={170} x2={1220 + i * 20} y2={510} />)}{Array.from({ length: 17 }, (_, i) => <line key={i} x1={1220} y1={170 + i * 20} x2={1740} y2={170 + i * 20} />)}</g>
    <rect x={1220} y={170} width={520} height={340} fill="none" stroke={INK} strokeWidth={8} />
    {/* shelves with specimen jars + insect boxes */}
    <g stroke={INK} strokeWidth={3.5}>
      {[200, 380].map((y) => <rect key={y} x={60} y={y} width={560} height={16} fill="#6b4a2e" />)}
      {Array.from({ length: 7 }, (_, i) => <g key={i}><rect x={80 + i * 76} y={130} width={56} height={70} rx={8} fill="#cfe6d8" opacity={0.85} /><rect x={78 + i * 76} y={122} width={60} height={14} fill="#8a6a48" /><ellipse cx={108 + i * 76} cy={176} rx={14} ry={10} fill={["#a0743a", "#5a8a4a", "#8a3a3a", "#3a5a8a"][i % 4]} /></g>)}
      {Array.from({ length: 4 }, (_, i) => <g key={i}><rect x={80 + i * 136} y={290} width={120} height={90} fill="#efe6cf" /><rect x={80 + i * 136} y={290} width={120} height={90} fill="none" strokeWidth={5} />{[0, 1, 2].map((k) => <path key={k} d={`M${100 + i * 136 + k * 34},${330} l8,-10 l8,10 l-8,10 Z`} fill={["#2f7fe0", "#d9a441", "#d22"][k]} strokeWidth={1.5} />)}</g>)}
    </g>
    {/* table + radio */}
    <g stroke={INK} strokeWidth={4}>
      <rect x={560} y={600} width={760} height={30} fill="#6b4a2e" /><rect x={580} y={630} width={24} height={floorY - 630} fill="#5a3d29" /><rect x={1276} y={630} width={24} height={floorY - 630} fill="#5a3d29" />
      <rect x={760} y={470} width={340} height={130} rx={8} fill="#5a5a52" />
      <rect x={780} y={490} width={160} height={60} fill="#e8d890" /><line x1={800 + (f % 120)} y1={492} x2={800 + (f % 120)} y2={548} stroke="#d22" strokeWidth={3} />
      {[980, 1040].map((x) => <circle key={x} cx={x} cy={520} r={20} fill="#2a2a2a" />)}
      <circle cx={980} cy={520} r={6} fill="#ddd" /><line x1={1060} y1={470} x2={1110} y2={300} strokeWidth={4} />
      {/* microphone */}
      <rect x={690} y={570} width={40} height={30} fill="#3a3a3a" /><line x1={710} y1={570} x2={710} y2={530} strokeWidth={5} /><ellipse cx={710} cy={520} rx={16} ry={20} fill="#555" />
      {/* lamp */}
      <path d="M1180,600 L1200,520 L1260,500" fill="none" strokeWidth={6} /><path d="M1240,480 L1300,500 L1270,540 Z" fill="#2f6b5a" />
      <rect x={600} y={580} width={60} height={20} fill="#fffdf4" />
    </g>
    <path d="M1270,540 L1160,600 L1360,600 Z" fill="#fff3b0" opacity={0.35} />
    <Floor y={floorY} col="#6b4a32" />
  </g>
);

/** Hospital room (1970s Peru mission/clinic): bed, IV stand, window, chair, flowers. */
export const HospitalRoom: React.FC<{ f: number; floorY?: number }> = ({ f, floorY = 880 }) => (
  <g>
    <Wall base="#cfe0d8" stripe="#c6d8cf" motif="#bcd0c6" panel="#7aa090" dado={600} floorY={floorY} />
    <Window id="hospwin" x={1300} y={160} w={380} h={360} outside={<g><rect x={1300} y={160} width={380} height={360} fill="#9fc6d8" />{[0, 1, 2].map((i) => <LeafCluster key={i} x={1340 + i * 150} y={460} r={110} seed={i + 4} f={f} sway={3} />)}</g>} />
    <Picture x={600} y={260} w={180} h={130} kind="flowers" frame="#8a6a44" />
    <g stroke={INK} strokeWidth={3}><rect x={880} y={200} width={110} height={110} rx={55} fill="#fffdf4" /><line x1={935} y1={255} x2={935} y2={215} strokeWidth={4} /><line x1={935} y1={255} x2={965} y2={262} strokeWidth={4} /></g>
    <Floor y={floorY} col="#b8b0a0" dark="#aaa292" />
    {/* bed */}
    <g stroke={INK} strokeWidth={4}>
      <ellipse cx={760} cy={floorY + 30} rx={360} ry={22} fill="#000" opacity={0.25} stroke="none" />
      <rect x={420} y={520} width={30} height={floorY - 500} fill="#d8dbe2" /><rect x={1080} y={600} width={30} height={floorY - 580} fill="#d8dbe2" />
      <rect x={440} y={700} width={660} height={60} fill="#e8e8ee" />
      <rect x={440} y={660} width={660} height={60} rx={20} fill="#f4f4f8" />
      <ellipse cx={540} cy={650} rx={80} ry={30} fill="#ffffff" />
    </g>
    {/* IV stand */}
    <g stroke={INK} strokeWidth={4}><line x1={360} y1={floorY} x2={360} y2={300} /><rect x={330} y={300} width={60} height={90} rx={12} fill="#dfeef5" opacity={0.9} /><path d={`M360,390 Q400,520 470,600`} fill="none" strokeWidth={2.5} /><line x1={320} y1={floorY} x2={400} y2={floorY} /></g>
    <Plant x={1600} y={floorY} s={0.6} f={f} pot="#4f6f8f" />
  </g>
);

// ------------------------------------------------------------ diagrams

/** Stack of Eiffel Towers next to a 3 km height bar; towers pop in one by one from `at`, every `step` frames. */
export const EiffelStack: React.FC<{ f: number; at: number; step?: number; n?: number }> = ({ f, at, step = 4, n = 9 }) => {
  const H = 96; // each tower height in px (stack ~860)
  const base = 980;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const s = pop(f, at + i * step, 8);
        if (s <= 0) return null;
        const y = base - i * H;
        return (
          <g key={i} transform={`translate(760,${y}) scale(${s})`} stroke={INK} strokeWidth={3} strokeLinejoin="round">
            <path d={`M-40,0 L-8,${-H} L8,${-H} L40,0 L24,0 Q0,${-H * 0.3} -24,0 Z`} fill="#8a6a44" />
            <line x1={-30} y1={-H * 0.3} x2={30} y2={-H * 0.3} /><line x1={-18} y1={-H * 0.62} x2={18} y2={-H * 0.62} />
            <path d={`M-20,${-H * 0.32} L14,${-H * 0.6} M20,${-H * 0.32} L-14,${-H * 0.6}`} strokeWidth={1.5} opacity={0.6} />
          </g>
        );
      })}
      {/* height bar */}
      <g opacity={clamp((f - at) / 10)} stroke={INK} strokeWidth={5}>
        <line x1={1000} y1={base} x2={1000} y2={base - H * n} /><line x1={970} y1={base} x2={1030} y2={base} /><line x1={970} y1={base - H * n} x2={1030} y2={base - H * n} />
      </g>
    </g>
  );
};

/** Maple seed (samara) spinning, with motion arrows (diagram of the "spinning seat" theory). */
export const MapleSeed: React.FC<{ x: number; y: number; f: number; s?: number }> = ({ x, y, f, s = 1 }) => {
  const a = (f * 18) % 360;
  const k = Math.cos((a * Math.PI) / 180);
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <ellipse cx={0} cy={-20} rx={170} ry={36} fill="none" stroke="#fff" strokeWidth={4} strokeDasharray="14 12" opacity={0.7} />
      <g transform={`scale(${k},1)`} stroke={INK} strokeWidth={4} strokeLinejoin="round">
        <path d="M0,0 Q60,-60 160,-50 Q170,-20 120,-4 Q60,10 0,0 Z" fill="#c9a24a" />
        <g stroke={INK} strokeWidth={1.5} opacity={0.5}>{[40, 80, 120].map((q) => <path key={q} d={`M${q - 30},-4 Q${q},-30 ${q + 20},-46`} fill="none" />)}</g>
        <ellipse cx={0} cy={0} rx={26} ry={18} fill="#8a5a2a" />
      </g>
      <path d="M-60,60 l0,80 M-80,120 l20,24 l20,-24" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" />
    </g>
  );
};

/** Down arrow chain diagram: small stream -> bigger stream -> river -> village. `k` = how many steps shown (0..4). */
export const WaterChain: React.FC<{ f: number; ats: number[] }> = ({ f, ats }) => {
  const items = [
    { label: "Small stream", w: 14 }, { label: "Bigger stream", w: 32 }, { label: "River", w: 70 }, { label: "People", w: 0 },
  ];
  return (
    <g>
      {items.map((it, i) => {
        const s = pop(f, ats[i] ?? 9999, 9);
        if (s <= 0) return null;
        const x = 300 + i * 440, y = 560;
        return (
          <g key={i}>
            <g transform={`translate(${x},${y}) scale(${s})`} stroke={INK} strokeWidth={4}>
              <rect x={-170} y={-170} width={340} height={300} rx={24} fill="#3e6a45" />
              <rect x={-160} y={-160} width={320} height={280} rx={18} fill="#6f9a5a" strokeWidth={0} />
              {it.w ? (
                <g>
                  <path d={`M-160,${-60} Q-40,${-110} 40,${-40} T160,${20}`} fill="none" stroke="#5a8aa8" strokeWidth={it.w + 8} strokeLinecap="round" />
                  <path d={`M-160,${-60} Q-40,${-110} 40,${-40} T160,${20}`} fill="none" stroke="#8ac0de" strokeWidth={it.w} strokeLinecap="round" />
                  <path d={`M-100,-80 q20,-6 40,0`} stroke="#fff" strokeWidth={3} fill="none" transform={`translate(${(f * 2 + i * 30) % 160 - 40},${((f * 2 + i * 30) % 160) * 0.4 - 10})`} />
                </g>
              ) : (
                <g>
                  <path d="M-160,40 Q0,0 160,60 L160,120 L-160,120 Z" fill="#8ac0de" />
                  {[-90, 0, 90].map((hx, k) => <g key={k} transform={`translate(${hx},${-10 + k * 8})`}><rect x={-40} y={-40} width={80} height={60} fill="#e8d8b0" /><path d="M-56,-36 L0,-80 L56,-36 Z" fill="#c9a35a" /><rect x={-10} y={-10} width={20} height={30} fill="#6b4a2e" /></g>)}
                </g>
              )}
              <text x={0} y={100} textAnchor="middle" fontFamily="HSans" fontSize={40} fill="#fff" stroke={INK} strokeWidth={6} paintOrder="stroke">{it.label}</text>
            </g>
            {i < 3 && f > (ats[i + 1] ?? 9999) - 6 ? <path d={`M${x + 185},${y} l60,0 m-20,-20 l20,20 l-20,20`} stroke="#fff" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
          </g>
        );
      })}
    </g>
  );
};

/** Body diagram labels (injuries) around a character at (cx, cy) feet, scale s. */
export const InjuryTags: React.FC<{ f: number; cx: number; cy: number; s: number; ats: number[] }> = ({ f, cx, cy, s, ats }) => {
  const tags = [
    { t: "Broken collarbone", px: -28, py: -210, lx: -520, ly: -40 },
    { t: "Deep cut on arm", px: 60, py: -170, lx: 480, ly: 20 },
    { t: "Swollen eye", px: 12, py: -272, lx: 470, ly: -180 },
    { t: "Concussion", px: -10, py: -300, lx: -470, ly: -260 },
  ];
  return (
    <g>
      {tags.map((g, i) => {
        const sc = pop(f, ats[i] ?? 9999, 9);
        if (sc <= 0) return null;
        const px = cx + g.px * s, py = cy + g.py * s, lx = px + g.lx, ly = py + g.ly;
        const w = g.t.length * 26 + 50;
        return (
          <g key={i}>
            <line x1={px} y1={py} x2={lx} y2={ly} stroke="#fff" strokeWidth={5} opacity={sc} />
            <circle cx={px} cy={py} r={14 * sc} fill="#e63b2e" stroke={INK} strokeWidth={4} />
            <g transform={`translate(${lx},${ly}) scale(${sc})`}><rect x={-w / 2} y={-38} width={w} height={70} rx={14} fill="#fffdf4" stroke={INK} strokeWidth={5} /><text x={0} y={12} textAnchor="middle" fontFamily="HSans" fontSize={42} fill={INK}>{g.t}</text></g>
          </g>
        );
      })}
    </g>
  );
};

/** Night candle memorial row. */
export const Candles: React.FC<{ f: number; n?: number; y?: number }> = ({ f, n = 14, y = 820 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const x = 960 + (i - (n - 1) / 2) * 110;
      const h = 60 + (i % 3) * 20;
      return (
        <g key={i}>
          <circle cx={x} cy={y - h - 20} r={50} fill="#f7c948" opacity={0.15} />
          <Candle x={x} y={y} f={f + i * 7} seed={i} />
        </g>
      );
    })}
  </g>
);

export { Bookcase, FloorShadow, Rug, Plant };
