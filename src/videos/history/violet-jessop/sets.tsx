// Backgrounds for the Violet Jessop video. Flat 2D, ink outlines, one shade + one highlight tone.
import React from "react";
import { INK } from "../_kit/Stickman";
import { Sea } from "../_kit/Ship";

export const Sky: React.FC<{ top: string; bot: string; h?: number }> = ({ top, bot, h = 1080 }) => (
  <g>
    <defs><linearGradient id={`sky${top}${bot}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bot} /></linearGradient></defs>
    <rect x={-400} y={-300} width={2720} height={h + 300} fill={`url(#sky${top}${bot})`} />
  </g>
);

export const Clouds: React.FC<{ f: number; y?: number; col?: string; n?: number; sp?: number }> = ({ f, y = 160, col = "#ffffff", n = 4, sp = 0.4 }) => (
  <g fill={col} stroke={INK} strokeWidth={3} opacity={0.95}>
    {Array.from({ length: n }, (_, i) => {
      const x = ((i * 610 + f * sp * (1 + (i % 2) * 0.4)) % 2600) - 300;
      const yy = y + (i % 3) * 60;
      return <path key={i} d={`M${x},${yy} q20,-40 60,-26 q24,-34 70,-10 q40,-14 54,20 q30,6 20,26 h-200 q-26,-4 -4,-10 Z`} />;
    })}
  </g>
);

export const Stars: React.FC<{ f: number; n?: number }> = ({ f, n = 60 }) => (
  <g fill="#fff">
    {Array.from({ length: n }, (_, i) => {
      const x = (i * 337) % 1920, y = (i * 191) % 520;
      return <circle key={i} cx={x} cy={y} r={1.5 + (i % 3)} opacity={0.5 + 0.5 * Math.sin(f / 9 + i)} />;
    })}
  </g>
);

const Sheep: React.FC<{ x: number; y: number; f: number; s?: number; flip?: boolean; seed?: number }> = ({ x, y, f, s = 1, flip, seed = 0 }) => {
  const graze = Math.sin(f / 20 + seed) > 0.3;
  return (
    <g transform={`translate(${x},${y}) scale(${flip ? -s : s},${s})`} stroke={INK} strokeWidth={3.5}>
      <line x1={-22} y1={10} x2={-22} y2={40} /><line x1={-8} y1={10} x2={-8} y2={40} /><line x1={14} y1={10} x2={14} y2={40} /><line x1={26} y1={10} x2={26} y2={40} />
      <path d="M-40,0 q-6,-26 16,-30 q10,-18 30,-8 q20,-12 30,6 q20,4 12,26 q4,20 -18,22 h-50 q-24,-2 -20,-16 Z" fill="#f4f1ea" />
      <ellipse cx={46} cy={graze ? 14 : -6} rx={13} ry={10} fill="#3a3330" />
    </g>
  );
};

/** Argentine pampas near Bahía Blanca: estancia, windmill, sheep, ombú tree. */
export const Pampas: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <Sky top="#7fb8e0" bot="#d8ecf5" />
    <Clouds f={f} y={140} />
    <path d="M-400,640 Q300,600 900,630 T2320,620 L2320,1100 L-400,1100 Z" fill="#c9cf8a" stroke={INK} strokeWidth={3} />
    <path d="M-400,700 Q500,670 1100,700 T2320,690 L2320,1100 L-400,1100 Z" fill="#b5c06e" />
    {Array.from({ length: 40 }, (_, i) => <path key={i} d={`M${(i * 97) % 1920},${760 + (i * 53) % 280} l6,-18 l6,18`} stroke="#8c9a4c" strokeWidth={3} fill="none" />)}
    {/* ombu tree */}
    <g stroke={INK} strokeWidth={4}>
      <path d="M1580,700 Q1560,600 1600,540 L1640,540 Q1670,610 1660,700 Z" fill="#6b4f36" />
      <path d="M1450,560 q-20,-90 80,-110 q40,-80 140,-40 q100,-10 100,80 q60,50 -10,90 Z" fill="#5e8c46" />
    </g>
    {/* estancia */}
    <g stroke={INK} strokeWidth={4} strokeLinejoin="round">
      <rect x={180} y={500} width={420} height={170} fill="#f1ead8" />
      <path d="M160,505 L390,420 L620,505 Z" fill="#b5553a" />
      {Array.from({ length: 8 }, (_, i) => <line key={i} x1={200 + i * 52} y1={470 - (i < 4 ? i : 7 - i) * 0} x2={200 + i * 52} y2={500} strokeWidth={1.5} opacity={0.4} />)}
      <rect x={350} y={570} width={70} height={100} fill="#6b4f36" />
      <rect x={230} y={550} width={70} height={60} fill="#9fc6dd" /><line x1={265} y1={550} x2={265} y2={610} strokeWidth={2} />
      <rect x={480} y={550} width={70} height={60} fill="#9fc6dd" /><line x1={515} y1={550} x2={515} y2={610} strokeWidth={2} />
      <rect x={440} y={430} width={30} height={50} fill="#a0a0a0" />
    </g>
    {/* windmill */}
    <g stroke={INK} strokeWidth={4}>
      <path d="M760,700 L800,430 L820,430 L860,700" fill="none" />
      <line x1={775} y1={600} x2={845} y2={600} strokeWidth={3} /><line x1={785} y1={520} x2={835} y2={520} strokeWidth={3} />
      <g transform={`translate(810,425) rotate(${f * 4})`}>{Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30})`} d="M0,0 L-8,-70 L8,-70 Z" fill="#e2e2e2" strokeWidth={2} />)}<circle r={8} fill="#666" /></g>
    </g>
    {/* fence */}
    <g stroke={INK} strokeWidth={4}>
      {Array.from({ length: 14 }, (_, i) => <line key={i} x1={-20 + i * 150} y1={760} x2={-20 + i * 150} y2={840} />)}
      <line x1={-40} y1={780} x2={1960} y2={780} strokeWidth={3} /><line x1={-40} y1={815} x2={1960} y2={815} strokeWidth={3} />
    </g>
    <Sheep x={1050} y={690} f={f} s={0.8} seed={1} /><Sheep x={1200} y={705} f={f} s={0.85} flip seed={2} /><Sheep x={1350} y={690} f={f} s={0.75} seed={3} /><Sheep x={960} y={720} f={f} s={0.9} flip seed={4} /><Sheep x={1700} y={720} f={f} s={0.8} seed={5} />
  </g>
);

/** 1890s bedroom: wallpaper, iron bed, quilt, washstand, window. Bed at x 900-1500, mattress y ~700. */
export const Bedroom: React.FC<{ f: number; night?: boolean }> = ({ f, night }) => (
  <g>
    <rect x={-200} y={-200} width={2320} height={1100} fill={night ? "#3e3a52" : "#e6d6b8"} />
    {Array.from({ length: 22 }, (_, i) => <g key={i} fill={night ? "#4a4660" : "#d8c49e"}>{Array.from({ length: 10 }, (_, j) => <path key={j} d={`M${i * 100 - 100 + (j % 2) * 50},${j * 90} l10,20 l-10,20 l-10,-20 Z`} />)}</g>)}
    <rect x={-200} y={860} width={2320} height={400} fill="#8a6a4a" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 12 }, (_, i) => <line key={i} x1={i * 190 - 100} y1={860} x2={i * 190 - 160} y2={1080} stroke="#6b5036" strokeWidth={3} />)}
    <rect x={-200} y={840} width={2320} height={22} fill="#6b5036" stroke={INK} strokeWidth={3} />
    {/* window */}
    <g stroke={INK} strokeWidth={5}>
      <rect x={260} y={180} width={300} height={380} fill={night ? "#1c2340" : "#bfe0f2"} />
      {night ? <circle cx={470} cy={260} r={36} fill="#f4f0d8" /> : <path d="M260,470 Q380,430 560,460 L560,560 L260,560 Z" fill="#b5c06e" />}
      <line x1={410} y1={180} x2={410} y2={560} /><line x1={260} y1={370} x2={560} y2={370} />
      <path d="M230,160 L590,160 L590,180 L230,180 Z" fill="#6b4f36" />
      <path d="M230,180 Q270,380 240,600 L200,600 Q210,380 230,180 Z" fill="#a8475a" />
      <path d="M590,180 Q550,380 580,600 L620,600 Q610,380 590,180 Z" fill="#a8475a" />
    </g>
    {/* washstand */}
    <g stroke={INK} strokeWidth={4}>
      <rect x={1600} y={640} width={220} height={220} fill="#8a6a4a" /><rect x={1590} y={620} width={240} height={24} fill="#efe9de" />
      <ellipse cx={1710} cy={620} rx={70} ry={14} fill="#f6f6f2" /><path d="M1680,620 L1690,540 Q1710,520 1730,540 L1740,620 Z" fill="#f6f6f2" />
      <rect x={1620} y={680} width={180} height={60} fill="#7a5a3e" strokeWidth={3} /><circle cx={1710} cy={710} r={6} fill="#e0b53a" />
      <rect x={1640} y={300} width={140} height={180} fill="#cfe3ee" /><rect x={1630} y={290} width={160} height={200} fill="none" strokeWidth={8} stroke="#6b4f36" />
    </g>
    {/* iron bed */}
    <g stroke={INK} strokeWidth={5} fill="none">
      <path d="M880,860 L880,520 Q880,480 920,480 L940,480 Q980,480 980,520 L980,860" stroke="#3a3a40" strokeWidth={8} />
      {[905, 930, 955].map((x) => <line key={x} x1={x} y1={500} x2={x} y2={700} stroke="#3a3a40" strokeWidth={5} />)}
      <path d="M1500,860 L1500,620" stroke="#3a3a40" strokeWidth={8} />
    </g>
    <g stroke={INK} strokeWidth={4}>
      <rect x={890} y={700} width={620} height={80} rx={10} fill="#f4f1ea" />
      <rect x={960} y={660} width={540} height={90} rx={14} fill="#c95f5f" />
      {Array.from({ length: 6 }, (_, i) => <line key={i} x1={960 + i * 90} y1={660} x2={960 + i * 90} y2={750} strokeWidth={2} />)}
      <line x1={960} y1={705} x2={1500} y2={705} strokeWidth={2} />
      <ellipse cx={940} cy={680} rx={60} ry={30} fill="#ffffff" />
    </g>
    {/* candle on nightstand */}
    <g stroke={INK} strokeWidth={4}>
      <rect x={700} y={700} width={120} height={160} fill="#7a5a3e" />
      <rect x={748} y={640} width={24} height={60} fill="#f4f1ea" />
      <path d={`M760,640 q${-8 + Math.sin(f / 3) * 3},-20 0,-34 q${8 + Math.sin(f / 4) * 3},14 0,34`} fill="#f8c84a" strokeWidth={2} />
    </g>
  </g>
);

/** English dock (Southampton-type): brick warehouses, crane, lamps, bollards, ship hull on the right. */
export const Dock: React.FC<{ f: number; hull?: string; name?: string; dusk?: boolean }> = ({ f, hull = "#1b1b20", name, dusk }) => (
  <g>
    <Sky top={dusk ? "#e8a27a" : "#9cc4e0"} bot={dusk ? "#f6d8b0" : "#e7f1f6"} />
    <Clouds f={f} y={120} col={dusk ? "#f6e1d0" : "#fff"} />
    {/* warehouses */}
    <g stroke={INK} strokeWidth={4}>
      {[[-80, 330, 360], [270, 380, 300], [560, 300, 280]].map(([x, y, w], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={840 - y} fill={i % 2 ? "#b0563d" : "#9c4a33"} />
          <path d={`M${x - 10},${y} L${x + w / 2},${y - 70} L${x + w + 10},${y} Z`} fill="#4b4b52" />
          {Array.from({ length: 4 }, (_, r) => Array.from({ length: 3 }, (_, c) => <rect key={`${r}${c}`} x={x + 30 + c * (w - 60) / 3} y={y + 40 + r * 110} width={50} height={64} fill="#2f3440" strokeWidth={3} />))}
          {Array.from({ length: 10 }, (_, r) => <line key={r} x1={x} y1={y + 20 + r * 50} x2={x + w} y2={y + 20 + r * 50} strokeWidth={1.5} opacity={0.35} />)}
        </g>
      ))}
    </g>
    {/* crane */}
    <g stroke={INK} strokeWidth={5} fill="none">
      <path d="M900,840 L940,300 L980,840" /><line x1={940} y1={300} x2={1300} y2={240} /><line x1={940} y1={300} x2={860} y2={320} />
      {[400, 500, 600, 700, 800].map((y) => <line key={y} x1={940 - (840 - y) * 0.074} y1={y} x2={940 + (840 - y) * 0.074} y2={y} strokeWidth={3} />)}
      <line x1={1250} y1={248} x2={1250} y2={480 + Math.sin(f / 25) * 20} strokeWidth={2.5} />
      <rect x={1215} y={480 + Math.sin(f / 25) * 20} width={70} height={50} fill="#b5864a" strokeWidth={4} />
    </g>
    {/* ship hull wall */}
    <g stroke={INK} strokeWidth={5}>
      <path d="M1380,120 L2200,120 L2200,900 L1380,900 Z" fill={hull} />
      <rect x={1380} y={60} width={820} height={60} fill="#f6f4ee" />
      {Array.from({ length: 4 }, (_, r) => Array.from({ length: 9 }, (_, c) => <circle key={`${r}${c}`} cx={1420 + c * 85} cy={200 + r * 120} r={14} fill="#d8d4c6" strokeWidth={3} />))}
      <line x1={1380} y1={150} x2={2200} y2={150} stroke="#e0b53a" strokeWidth={5} />
      {name ? <text x={1440} y={760} fontFamily="HSerif" fontSize={60} fill="#e0b53a" stroke="none">{name}</text> : null}
    </g>
    {/* gangway */}
    <g stroke={INK} strokeWidth={4}><path d="M1180,840 L1420,560 L1440,575 L1210,850 Z" fill="#8a6a4a" />{Array.from({ length: 8 }, (_, i) => <line key={i} x1={1200 + i * 30} y1={830 - i * 35} x2={1215 + i * 30} y2={842 - i * 35} strokeWidth={2} />)}<line x1={1180} y1={790} x2={1420} y2={510} strokeWidth={3} /></g>
    {/* quay */}
    <rect x={-200} y={840} width={2400} height={300} fill="#9a958a" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 14 }, (_, i) => <line key={i} x1={i * 160 - 100} y1={840} x2={i * 160 - 100} y2={1080} stroke="#7d786e" strokeWidth={3} />)}
    {/* lamp + bollards + crates */}
    <g stroke={INK} strokeWidth={4}>
      <line x1={140} y1={840} x2={140} y2={560} strokeWidth={8} /><path d="M115,560 L165,560 L155,510 L125,510 Z" fill={dusk ? "#ffe08a" : "#e8e4d0"} />
      <path d="M1090,840 v-40 q20,-14 40,0 v40 Z" fill="#2a2a2e" />
      <rect x={700} y={760} width={90} height={80} fill="#b5864a" /><rect x={760} y={700} width={70} height={60} fill="#c99a5c" /><line x1={700} y1={800} x2={790} y2={800} strokeWidth={2} />
    </g>
  </g>
);

/** Shipping-line office, ~1908: panelling, desk, ledger, poster, clock. Desk across x 1000-1700. */
export const Office: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect x={-200} y={-200} width={2320} height={1100} fill="#d8c9a5" />
    <rect x={-200} y={560} width={2320} height={300} fill="#7a5a3e" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-160 + i * 190} y={600} width={150} height={220} fill="none" stroke="#5b4430" strokeWidth={4} />)}
    <rect x={-200} y={860} width={2320} height={300} fill="#5b4430" />
    {/* poster */}
    <g stroke={INK} strokeWidth={4}>
      <rect x={150} y={140} width={330} height={400} fill="#f3e6c4" />
      <rect x={170} y={160} width={290} height={200} fill="#7fb3d5" />
      <path d="M190,320 L440,320 L425,345 L205,345 Z" fill="#1b1b20" /><rect x={240} y={290} width={140} height={30} fill="#fff" /><rect x={260} y={240} width={20} height={50} fill="#d9a441" /><rect x={320} y={240} width={20} height={50} fill="#d9a441" />
      <text x={315} y={420} textAnchor="middle" fontFamily="HSerif" fontSize={34} fill="#8e2b25" stroke="none">ROYAL MAIL</text>
      <text x={315} y={470} textAnchor="middle" fontFamily="HSerif" fontSize={28} fill={INK} stroke="none">STEAM PACKET</text>
    </g>
    {/* clock */}
    <g stroke={INK} strokeWidth={4}><circle cx={900} cy={250} r={80} fill="#f6f1e2" /><circle cx={900} cy={250} r={90} fill="none" stroke="#6b4f36" strokeWidth={14} />
      <line x1={900} y1={250} x2={900 + Math.sin(f / 90) * 50} y2={250 - Math.cos(f / 90) * 50} strokeWidth={5} /><line x1={900} y1={250} x2={940} y2={250} strokeWidth={6} />
      {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={900 + Math.sin(i * 0.5236) * 64} cy={250 - Math.cos(i * 0.5236) * 64} r={4} fill={INK} />)}
    </g>
    {/* window */}
    <g stroke={INK} strokeWidth={5}><rect x={1400} y={120} width={360} height={360} fill="#bfdcef" /><path d="M1400,400 L1500,360 L1520,300 L1540,360 L1760,330 L1760,480 L1400,480 Z" fill="#9aa5b0" /><line x1={1580} y1={120} x2={1580} y2={480} /><line x1={1400} y1={300} x2={1760} y2={300} /></g>
    {/* filing cabinet */}
    <g stroke={INK} strokeWidth={4}><rect x={560} y={600} width={180} height={260} fill="#6b5036" />{[0, 1, 2].map((i) => <g key={i}><rect x={575} y={615 + i * 82} width={150} height={70} fill="#7a5a3e" /><rect x={630} y={640 + i * 82} width={40} height={12} fill="#e0b53a" /></g>)}</g>
  </g>
);
export const Desk: React.FC = () => (
  <g stroke={INK} strokeWidth={5}>
    <rect x={980} y={700} width={760} height={50} fill="#6b4f36" />
    <rect x={1000} y={750} width={120} height={200} fill="#5b4430" /><rect x={1600} y={750} width={120} height={200} fill="#5b4430" />
    <path d="M1150,700 L1180,660 L1330,660 L1300,700 Z" fill="#f4efe0" strokeWidth={3} /><line x1={1240} y1={662} x2={1225} y2={698} strokeWidth={2} />
    <rect x={1420} y={670} width={30} height={30} fill="#222" strokeWidth={3} /><line x1={1440} y1={672} x2={1470} y2={620} strokeWidth={3} />
    <rect x={1520} y={650} width={90} height={50} fill="#8e2b25" strokeWidth={3} />
  </g>
);

/** Convent school courtyard: stone arches, chapel window, bell. */
export const Convent: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <Sky top="#a9c8de" bot="#e9eef0" />
    <rect x={-200} y={180} width={2320} height={700} fill="#cdbfa6" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 14 }, (_, r) => Array.from({ length: 16 }, (_, c) => <rect key={`${r}${c}`} x={-200 + c * 150 + (r % 2) * 75} y={180 + r * 50} width={150} height={50} fill="none" stroke="#b4a68c" strokeWidth={2} />))}
    {[160, 560, 1360, 1760].map((x) => (
      <g key={x} stroke={INK} strokeWidth={5}><path d={`M${x - 120},880 L${x - 120},520 Q${x},380 ${x + 120},520 L${x + 120},880 Z`} fill="#5d5a66" /><rect x={x - 150} y={500} width={30} height={380} fill="#e2d6be" /><rect x={x + 120} y={500} width={30} height={380} fill="#e2d6be" /></g>
    ))}
    <g stroke={INK} strokeWidth={5}>
      <path d="M860,560 L860,330 Q960,230 1060,330 L1060,560 Z" fill="#5c8fc4" />
      {[[860, 380, 1060, 380], [960, 280, 960, 560], [860, 470, 1060, 470]].map(([a, b, c, d], i) => <line key={i} x1={a} y1={b} x2={c} y2={d} strokeWidth={4} />)}
      <circle cx={960} cy={420} r={34} fill="#e8c34a" strokeWidth={4} /><path d="M910,520 L1010,520" stroke="#b5553a" strokeWidth={14} />
      <path d="M900,180 L960,90 L1020,180 Z" fill="#7a6a58" /><line x1={960} y1={90} x2={960} y2={40} strokeWidth={5} /><line x1={940} y1={60} x2={980} y2={60} strokeWidth={5} />
      <g transform={`translate(960,140) rotate(${Math.sin(f / 10) * 12})`}><path d="M-20,0 Q-20,-36 0,-36 Q20,-36 20,0 Z" fill="#c9a227" /></g>
    </g>
    <rect x={-200} y={880} width={2320} height={300} fill="#a89c88" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 16 }, (_, i) => <line key={i} x1={i * 140 - 100} y1={880} x2={i * 140 - 160} y2={1080} stroke="#8a7f6c" strokeWidth={3} />)}
  </g>
);

/** Ship's bridge interior, day: wheel, engine telegraph, binnacle, windows to sea. */
export const Bridge: React.FC<{ f: number; night?: boolean }> = ({ f, night }) => (
  <g>
    <rect x={-200} y={-200} width={2320} height={1300} fill={night ? "#3a3a46" : "#c9b48a"} />
    <rect x={-200} y={160} width={2320} height={420} fill={night ? "#0e1530" : "#9cc8e6"} />
    {!night ? <Clouds f={f} y={220} n={3} /> : <Stars f={f} n={30} />}
    <rect x={-200} y={470} width={2320} height={110} fill={night ? "#16203d" : "#3f7fb0"} />
    {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${((i * 260 + f * 2) % 2300) - 200},${500 + (i % 3) * 25} q20,-10 40,0 q20,10 40,0`} stroke={night ? "#3a4d78" : "#a9d0ec"} strokeWidth={3} fill="none" />)}
    {Array.from({ length: 7 }, (_, i) => <rect key={i} x={-200 + i * 330} y={150} width={40} height={440} fill={night ? "#2a2a33" : "#8a6a4a"} stroke={INK} strokeWidth={4} />)}
    <rect x={-200} y={580} width={2320} height={600} fill={night ? "#2e2e38" : "#a5865e"} stroke={INK} strokeWidth={4} />
    {Array.from({ length: 12 }, (_, i) => <line key={i} x1={-200} y1={620 + i * 40} x2={2120} y2={620 + i * 40} stroke={night ? "#262630" : "#93754f"} strokeWidth={3} />)}
    {/* telegraph */}
    <g stroke={INK} strokeWidth={4}><rect x={1380} y={700} width={36} height={180} fill="#c9a227" /><circle cx={1398} cy={690} r={60} fill="#e0c25a" /><circle cx={1398} cy={690} r={46} fill="#f6f1e2" /><line x1={1398} y1={690} x2={1398 + Math.sin(0.6) * 50} y2={690 - Math.cos(0.6) * 50} strokeWidth={6} /><text x={1398} y={672} textAnchor="middle" fontFamily="HSans" fontSize={14} fill={INK} stroke="none">AHEAD</text></g>
    {/* binnacle */}
    <g stroke={INK} strokeWidth={4}><path d="M480,880 L500,700 L580,700 L600,880 Z" fill="#7a5a3e" /><ellipse cx={540} cy={690} rx={56} ry={30} fill="#c9a227" /><circle cx={480} cy={700} r={18} fill="#c22" /><circle cx={600} cy={700} r={18} fill="#2a8" /></g>
    {/* wheel */}
    <g transform={`translate(960,720) rotate(${Math.sin(f / 30) * 10})`} stroke={INK} strokeWidth={5}>
      {Array.from({ length: 8 }, (_, i) => <line key={i} transform={`rotate(${i * 45})`} x1={0} y1={0} x2={0} y2={-150} stroke="#6b4f36" strokeWidth={12} />)}
      <circle r={110} fill="none" stroke="#6b4f36" strokeWidth={20} /><circle r={110} fill="none" stroke={INK} strokeWidth={3} /><circle r={26} fill="#c9a227" />
    </g>
  </g>
);

/** Night cabin: bunk, porthole with moon, swinging lamp (angle a). */
export const CabinNight: React.FC<{ f: number; swing?: number }> = ({ f, swing = 0 }) => (
  <g>
    <rect x={-200} y={-200} width={2320} height={1300} fill="#2f3346" />
    {Array.from({ length: 30 }, (_, i) => <line key={i} x1={-200 + i * 80} y1={-200} x2={-200 + i * 80} y2={860} stroke="#363b52" strokeWidth={4} />)}
    <rect x={-200} y={860} width={2320} height={300} fill="#3a3040" stroke={INK} strokeWidth={4} />
    <g stroke={INK} strokeWidth={6}><circle cx={1480} cy={330} r={110} fill="#0f1530" /><circle cx={1480} cy={330} r={110} fill="none" stroke="#b08a3a" strokeWidth={22} /><circle cx={1510} cy={300} r={30} fill="#f4f0d8" strokeWidth={3} />{[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={1480 + Math.cos(a * 0.01745) * 122} cy={330 + Math.sin(a * 0.01745) * 122} r={6} fill="#6b5a2a" strokeWidth={2} />)}</g>
    {/* bunks */}
    <g stroke={INK} strokeWidth={5}>
      <rect x={300} y={340} width={760} height={40} fill="#6b4f36" /><rect x={300} y={680} width={760} height={40} fill="#6b4f36" />
      <rect x={290} y={260} width={30} height={600} fill="#5b4430" /><rect x={1040} y={260} width={30} height={600} fill="#5b4430" />
      <rect x={320} y={300} width={720} height={40} rx={8} fill="#e8e3d6" /><rect x={320} y={640} width={720} height={40} rx={8} fill="#e8e3d6" />
      <rect x={560} y={622} width={480} height={56} rx={10} fill="#4a6a8a" />
    </g>
    {/* lamp */}
    <g transform={`translate(1200,60) rotate(${swing})`} stroke={INK} strokeWidth={4}><line x1={0} y1={0} x2={0} y2={150} /><path d="M-40,150 L40,150 L28,210 L-28,210 Z" fill="#f2d27a" /></g>
    <circle cx={1200} cy={240} r={340} fill="#f8d66d" opacity={0.08} />
  </g>
);

/** Boat deck at night: rail, lifeboats on davits, funnel base, stars. */
export const BoatDeck: React.FC<{ f: number; list?: number }> = ({ f, list = 0 }) => (
  <g>
    <rect x={-300} y={-300} width={2520} height={1500} fill="#0c1230" />
    <Stars f={f} n={80} />
    <g transform={`rotate(${list},960,900)`}>
      <g stroke={INK} strokeWidth={5}>
        <path d="M1500,-100 L1720,-100 L1760,560 L1540,560 Z" fill="#d9a441" /><path d="M1500,-100 L1720,-100 L1725,-30 L1504,-30 Z" fill="#1b1b20" />
        <rect x={-300} y={480} width={2520} height={110} fill="#efeee8" />
        {Array.from({ length: 20 }, (_, i) => <rect key={i} x={-280 + i * 130} y={505} width={60} height={60} fill="#ffe9a6" strokeWidth={3} />)}
        {[120, 800].map((bx) => (
          <g key={bx}>
            <path d={`M${bx - 40},590 L${bx - 40},300 Q${bx - 40},250 ${bx + 10},250`} fill="none" stroke="#e8e6e0" strokeWidth={14} />
            <path d={`M${bx + 360},590 L${bx + 360},300 Q${bx + 360},250 ${bx + 310},250`} fill="none" stroke="#e8e6e0" strokeWidth={14} />
            <path d={`M${bx - 20},330 L${bx + 340},330 Q${bx + 320},400 ${bx + 260},410 L${bx + 60},410 Q${bx},400 ${bx - 20},330 Z`} fill="#f6f4ee" />
            <line x1={bx + 10} y1={250} x2={bx + 10} y2={330} strokeWidth={3} /><line x1={bx + 310} y1={250} x2={bx + 310} y2={330} strokeWidth={3} />
          </g>
        ))}
        <rect x={-300} y={830} width={2520} height={400} fill="#b8935f" />
        {Array.from({ length: 30 }, (_, i) => <line key={i} x1={-300} y1={850 + i * 24} x2={2220} y2={850 + i * 24} stroke="#9c7a4a" strokeWidth={3} />)}
        <rect x={-300} y={590} width={2520} height={240} fill="#1a2140" strokeWidth={0} />
        <line x1={-300} y1={700} x2={2220} y2={700} stroke="#e8e6e0" strokeWidth={10} />
        <line x1={-300} y1={640} x2={2220} y2={640} stroke="#e8e6e0" strokeWidth={4} />
        {Array.from({ length: 26 }, (_, i) => <line key={i} x1={-300 + i * 100} y1={640} x2={-300 + i * 100} y2={830} stroke="#e8e6e0" strokeWidth={6} />)}
      </g>
    </g>
  </g>
);

/** Calm dark ocean at night with stars, horizon at y. */
export const NightOcean: React.FC<{ f: number; y?: number }> = ({ f, y = 600 }) => (
  <g>
    <Sky top="#05081a" bot="#18224a" />
    <Stars f={f} n={120} />
    <Sea f={f} y={y} col="#0e1a38" dark="#0a1430" night />
  </g>
);

/** Dawn with ice floes (Carpathia rescue). */
export const DawnIce: React.FC<{ f: number; y?: number }> = ({ f, y = 640 }) => (
  <g>
    <Sky top="#7d8fc4" bot="#f6c9a0" />
    <circle cx={1500} cy={y} r={120} fill="#ffd9a0" opacity={0.9} />
    <Sea f={f} y={y} col="#5b7fa8" dark="#4d6f96" />
    {[[200, y + 30, 120], [700, y + 18, 70], [1700, y + 40, 140], [1250, y + 60, 60]].map(([x, yy, w], i) => (
      <path key={i} d={`M${x},${yy} l${w * 0.2},${-w * 0.35} l${w * 0.3},${-w * 0.1} l${w * 0.3},${w * 0.25} l${w * 0.2},${w * 0.2} Z`} fill="#eef6fb" stroke={INK} strokeWidth={3} />
    ))}
  </g>
);

/** Ship deck rail (daytime/dawn): foreground deck boards + rail. */
export const DeckRail: React.FC<{ y?: number; col?: string }> = ({ y = 700, col = "#efeee8" }) => (
  <g stroke={INK} strokeWidth={5}>
    <rect x={-300} y={y + 130} width={2520} height={400} fill="#b8935f" />
    {Array.from({ length: 12 }, (_, i) => <line key={i} x1={-300} y1={y + 150 + i * 26} x2={2220} y2={y + 150 + i * 26} stroke="#9c7a4a" strokeWidth={3} />)}
    <line x1={-300} y1={y} x2={2220} y2={y} stroke={col} strokeWidth={12} />
    <line x1={-300} y1={y + 60} x2={2220} y2={y + 60} stroke={col} strokeWidth={5} />
    {Array.from({ length: 26 }, (_, i) => <line key={i} x1={-300 + i * 100} y1={y} x2={-300 + i * 100} y2={y + 130} stroke={col} strokeWidth={7} />)}
  </g>
);

/** WW1 hospital ward: beds with patients' blankets, tall windows, Red Cross flag. */
export const Ward: React.FC<{ f: number; onShip?: boolean }> = ({ f, onShip }) => (
  <g>
    <rect x={-200} y={-200} width={2320} height={1300} fill={onShip ? "#e9e6dc" : "#e3dccb"} />
    {onShip ? Array.from({ length: 7 }, (_, i) => <g key={i} stroke={INK} strokeWidth={5}><circle cx={100 + i * 300} cy={260} r={50} fill="#bfe0f2" /><circle cx={100 + i * 300} cy={260} r={50} fill="none" stroke="#b08a3a" strokeWidth={12} /></g>) :
      Array.from({ length: 4 }, (_, i) => <g key={i} stroke={INK} strokeWidth={5}><path d={`M${80 + i * 520},560 L${80 + i * 520},200 Q${180 + i * 520},120 ${280 + i * 520},200 L${280 + i * 520},560 Z`} fill="#cfe7f4" /><line x1={180 + i * 520} y1={140} x2={180 + i * 520} y2={560} strokeWidth={3} /></g>)}
    <g transform="translate(1520,160)" stroke={INK} strokeWidth={4}><rect x={0} y={0} width={160} height={110} fill="#fff" /><rect x={62} y={18} width={36} height={74} fill="#d22" stroke="none" /><rect x={42} y={38} width={76} height={36} fill="#d22" stroke="none" /></g>
    <rect x={-200} y={700} width={2320} height={500} fill={onShip ? "#b9c2c9" : "#b8a58a"} stroke={INK} strokeWidth={4} />
    {Array.from({ length: 10 }, (_, i) => <line key={i} x1={-200} y1={730 + i * 40} x2={2120} y2={730 + i * 40} stroke={onShip ? "#a7b0b8" : "#a3916f"} strokeWidth={3} />)}
  </g>
);
export const Bed: React.FC<{ x: number; y: number; blanket?: string }> = ({ x, y, blanket = "#9aa8b6" }) => (
  <g stroke={INK} strokeWidth={5}>
    <line x1={x - 160} y1={y} x2={x - 160} y2={y - 150} stroke="#5a5a62" strokeWidth={8} /><line x1={x + 160} y1={y} x2={x + 160} y2={y - 110} stroke="#5a5a62" strokeWidth={8} />
    <rect x={x - 160} y={y - 90} width={320} height={40} fill="#f4f1ea" /><rect x={x - 90} y={y - 110} width={250} height={55} rx={10} fill={blanket} />
    <ellipse cx={x - 130} cy={y - 100} rx={34} ry={16} fill="#fff" />
  </g>
);

/** Ship mess room at breakfast: long table, plates, portholes showing a Greek island. */
export const Mess: React.FC<{ f: number; jolt?: number }> = ({ f, jolt = 0 }) => (
  <g>
    <rect x={-200} y={-200} width={2320} height={1300} fill="#e6dcc4" />
    {[300, 960, 1620].map((x) => (
      <g key={x} stroke={INK} strokeWidth={5}><circle cx={x} cy={280} r={90} fill="#8cc4e6" /><path d={`M${x - 90},300 Q${x - 30},230 ${x + 20},260 Q${x + 60},240 ${x + 90},300 L${x + 90},380 L${x - 90},380 Z`} fill="#b9a56a" clipPath="none" opacity={0.95} /><circle cx={x} cy={280} r={90} fill="none" stroke="#b08a3a" strokeWidth={20} /></g>
    ))}
    <rect x={-200} y={520} width={2320} height={30} fill="#7a5a3e" stroke={INK} strokeWidth={4} />
    <rect x={-200} y={900} width={2320} height={300} fill="#8a6a4a" stroke={INK} strokeWidth={4} />
    <g stroke={INK} strokeWidth={5} transform={`translate(0,${jolt})`}>
      <rect x={200} y={760} width={1520} height={40} fill="#f6f4ee" /><rect x={240} y={800} width={30} height={100} fill="#6b4f36" /><rect x={1650} y={800} width={30} height={100} fill="#6b4f36" />
      {[340, 620, 900, 1180, 1460].map((x, i) => (
        <g key={x} transform={`translate(0,${-jolt * (i % 2 ? 2.4 : 1.6)})`}><ellipse cx={x} cy={752} rx={60} ry={12} fill="#fff" /><path d={`M${x + 70},752 L${x + 75},712 L${x + 105},712 L${x + 110},752 Z`} fill="#fff" strokeWidth={3} /><path d={`M${x - 40},746 q20,-16 40,0`} fill="#e7c86a" strokeWidth={3} /></g>
      ))}
    </g>
  </g>
);

/** Thatched Suffolk cottage with garden fence and hens. */
export const Cottage: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <Sky top="#8fc0e0" bot="#e9f3f6" />
    <Clouds f={f} y={130} n={3} />
    <path d="M-300,620 Q600,560 1300,610 T2300,600 L2300,1200 L-300,1200 Z" fill="#8fbf6a" stroke={INK} strokeWidth={3} />
    <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
      <rect x={980} y={430} width={640} height={300} fill="#f4ecd6" />
      {[1040, 1180, 1320, 1460, 1580].map((x) => <line key={x} x1={x} y1={430} x2={x} y2={730} stroke="#6b4f36" strokeWidth={10} />)}
      <line x1={980} y1={560} x2={1620} y2={560} stroke="#6b4f36" strokeWidth={10} />
      <path d="M940,450 Q1000,250 1300,230 Q1600,250 1660,450 Q1300,480 940,450 Z" fill="#c9a861" />
      {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${960 + i * 48},${440 - (i > 6 ? 13 - i : i) * 4} q10,-60 30,-120`} fill="none" stroke="#a5873f" strokeWidth={3} />)}
      <rect x={1260} y={600} width={90} height={130} fill="#4f6f8a" /><rect x={1070} y={600} width={90} height={80} fill="#bfdcef" /><rect x={1440} y={600} width={90} height={80} fill="#bfdcef" />
      <rect x={1460} y={200} width={50} height={90} fill="#9c4a33" />
    </g>
    <g fill="#c9a0c9" stroke={INK} strokeWidth={3}>{[1000, 1060, 1550, 1600].map((x) => <circle key={x} cx={x} cy={740} r={16} />)}</g>
    <g stroke={INK} strokeWidth={4}>{Array.from({ length: 18 }, (_, i) => <line key={i} x1={-100 + i * 120} y1={820} x2={-100 + i * 120} y2={900} />)}<line x1={-140} y1={840} x2={2100} y2={840} /><line x1={-140} y1={875} x2={2100} y2={875} /></g>
  </g>
);

export const Hen: React.FC<{ x: number; y: number; f: number; seed?: number; flip?: boolean; s?: number }> = ({ x, y, f, seed = 0, flip, s = 1 }) => {
  const peck = Math.max(0, Math.sin(f / 7 + seed * 2)) > 0.85;
  const wx = Math.sin(f / 40 + seed) * 30;
  return (
    <g transform={`translate(${x + wx},${y}) scale(${flip ? -s : s},${s})`} stroke={INK} strokeWidth={3.5}>
      <line x1={-6} y1={10} x2={-8} y2={36} /><line x1={8} y1={10} x2={10} y2={36} />
      <path d="M-40,-10 Q-50,-50 -20,-40 Q0,-30 20,-24 Q40,-20 34,6 Q20,22 -14,18 Q-40,14 -40,-10 Z" fill="#c8763a" />
      <g transform={peck ? "translate(10,26) rotate(40)" : ""}>
        <circle cx={30} cy={-40} r={16} fill="#c8763a" /><path d="M24,-56 q4,-12 10,-2 q6,-10 8,4 Z" fill="#d23" /><path d="M44,-42 l14,4 l-14,4 Z" fill="#e7b43a" /><circle cx={34} cy={-44} r={2.5} fill={INK} stroke="none" />
      </g>
    </g>
  );
};

/** Cottage interior at night, rain on the window, lightning flash at `flashAt`. */
export const StormRoom: React.FC<{ f: number; flashAt?: number }> = ({ f, flashAt }) => {
  const flash = flashAt !== undefined && f >= flashAt && f < flashAt + 6 ? 1 - (f - flashAt) / 6 : 0;
  return (
    <g>
      <rect x={-200} y={-200} width={2320} height={1300} fill="#3b3346" />
      {Array.from({ length: 24 }, (_, i) => <rect key={i} x={-200 + i * 100} y={-200} width={50} height={1100} fill="#40384c" />)}
      <g stroke={INK} strokeWidth={6}>
        <rect x={1250} y={180} width={420} height={420} fill={flash ? "#dfe6ff" : "#141a33"} />
        {Array.from({ length: 30 }, (_, i) => { const yy = ((i * 47 + f * 18) % 420); return <line key={i} x1={1260 + (i * 61) % 400} y1={180 + yy} x2={1250 + (i * 61) % 400} y2={180 + Math.min(420, yy + 30)} stroke="#7d8fc4" strokeWidth={2} />; })}
        <line x1={1460} y1={180} x2={1460} y2={600} /><line x1={1250} y1={390} x2={1670} y2={390} />
      </g>
      <rect x={-200} y={860} width={2320} height={300} fill="#4a3a30" stroke={INK} strokeWidth={4} />
      <g stroke={INK} strokeWidth={5}>
        <rect x={340} y={640} width={260} height={220} fill="#5b4430" /><rect x={320} y={620} width={300} height={24} fill="#6b4f36" />
        {/* 1960s telephone */}
        <path d="M400,620 L420,570 L520,570 L540,620 Z" fill="#20202a" /><circle cx={470} cy={595} r={20} fill="#d8d4c6" strokeWidth={3} />
        <path d="M420,640 q-60,40 -40,120" fill="none" strokeWidth={3} />
        <rect x={700} y={560} width={160} height={300} fill="#6b5a7a" /><rect x={690} y={540} width={180} height={40} fill="#7a6a8a" />
        <path d="M730,540 L750,400 L810,400 L830,540 Z" fill="#e8d6a0" opacity={0.9} />
      </g>
      <rect x={-200} y={-200} width={2320} height={1300} fill="#dfe6ff" opacity={flash * 0.35} />
    </g>
  );
};

/** Writer's study (biographer). */
export const Study: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect x={-200} y={-200} width={2320} height={1300} fill="#5b4a3a" />
    {Array.from({ length: 5 }, (_, r) => (
      <g key={r}>
        <rect x={-200} y={80 + r * 160} width={2320} height={18} fill="#3e3026" />
        {Array.from({ length: 46 }, (_, i) => <rect key={i} x={-190 + i * 50 + (r * 13) % 20} y={80 + r * 160 - 110 + ((i * 7 + r) % 4) * 6} width={38} height={110 - ((i * 7 + r) % 4) * 6} fill={["#8e2b25", "#2f4a6a", "#4f7a5a", "#c9a227", "#6b4f36"][(i + r) % 5]} stroke={INK} strokeWidth={2} />)}
      </g>
    ))}
    <g stroke={INK} strokeWidth={5}>
      <rect x={900} y={700} width={900} height={50} fill="#6b4f36" /><rect x={920} y={750} width={80} height={200} fill="#4a3a2e" /><rect x={1700} y={750} width={80} height={200} fill="#4a3a2e" />
      <rect x={1050} y={640} width={180} height={60} fill="#e8e3d6" strokeWidth={3} /><path d="M1300,700 L1320,600 L1340,600 L1360,700 Z" fill="#2f4a6a" /><path d="M1290,600 L1370,600 L1350,560 L1310,560 Z" fill="#c9a227" />
    </g>
    <rect x={-200} y={950} width={2320} height={200} fill="#3a2e26" />
  </g>
);

/** Night river/bay with a ship far away (used for Solent dusk etc.). */
export const Solent: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <Sky top="#8fc0e0" bot="#eef5f6" />
    <Clouds f={f} y={150} n={4} />
    <path d="M-300,560 Q200,470 700,520 Q1100,480 1500,530 Q1900,500 2300,540 L2300,640 L-300,640 Z" fill="#8fae6a" stroke={INK} strokeWidth={3} />
    <path d="M-300,600 Q400,560 900,590 Q1500,560 2300,600 L2300,640 L-300,640 Z" fill="#7c9b5a" />
    <Sea f={f} y={620} col="#4d8ab8" dark="#3f7aa6" />
  </g>
);
