// Flat 2D backgrounds and props, SVG, 1920x1080 design space, thick plum-black outlines, no filters (speed rule 6).
import React from "react";
import { COLORS as C } from "./constants";

const INK = C.ink;
export const ol = (w = 6) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round" as const, strokeLinecap: "round" as const });
export const Svg: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, ...style }}>{children}</svg>
);
const G: React.FC<{ x?: number; y?: number; s?: number; r?: number; o?: number; children: React.ReactNode }> = ({ x = 0, y = 0, s = 1, r = 0, o = 1, children }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o}>{children}</g>
);
const rnd = (i: number, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- props
export const Face: React.FC<{ x?: number; y?: number; s?: number; mood?: "happy" | "evil" | "dead" | "shock" | "sad" | "stuck" }> = ({ x = 0, y = 0, s = 1, mood = "happy" }) => (
  <G x={x} y={y} s={s}>
    {mood === "dead" ? (<>
      <path d="M-30 -14 l16 16 M-14 -14 l-16 16 M14 -14 l16 16 M30 -14 l-16 16" {...ol(6)} />
      <path d="M-14 26 q14 -10 28 0" fill="none" {...ol(6)} /></>
    ) : mood === "shock" || mood === "stuck" ? (<>
      <circle cx={-20} cy={-6} r={9} fill="#fff" {...ol(4)} /><circle cx={20} cy={-6} r={9} fill="#fff" {...ol(4)} />
      <circle cx={-20} cy={-6} r={3.5} fill={INK} /><circle cx={20} cy={-6} r={3.5} fill={INK} />
      <ellipse cx={0} cy={24} rx={10} ry={13} fill="#5a1e28" {...ol(5)} /></>
    ) : (<>
      <circle cx={-20} cy={-6} r={7} fill={INK} /><circle cx={20} cy={-6} r={7} fill={INK} />
      {mood === "evil" && <path d="M-34 -24 l22 10 M34 -24 l-22 10" {...ol(7)} />}
      {mood === "sad" ? <path d="M-16 26 q16 -14 32 0" fill="none" {...ol(6)} />
        : <path d={mood === "evil" ? "M-22 14 q22 22 44 0 z" : "M-20 12 q20 24 40 0"} fill={mood === "evil" ? "#5a1e28" : "none"} {...ol(6)} />}
    </>)}
  </G>
);

/** staphylococcus: a grape-like cluster of yellow balls; the front one has a face */
export const Staph: React.FC<{ x: number; y: number; s?: number; mood?: "happy" | "evil" | "dead" | "shock" | "sad"; wob?: number; col?: string }> = ({ x, y, s = 1, mood = "evil", wob = 0, col = C.staph }) => (
  <G x={x} y={y} s={s}>
    {[[-60, -40], [0, -62], [58, -38], [-72, 20], [70, 22], [-30, 50], [34, 52]].map(([a, b], i) => (
      <circle key={i} cx={a + Math.sin(wob + i) * 4} cy={b + Math.cos(wob * 1.3 + i) * 4} r={40} fill={mood === "dead" ? "#cfc6a8" : col} {...ol(6)} />
    ))}
    <circle cx={0} cy={0} r={62} fill={mood === "dead" ? "#ddd4b4" : col} {...ol(7)} />
    <circle cx={-22} cy={-26} r={12} fill="#fff" opacity={0.6} />
    <Face y={6} s={1.1} mood={mood} />
  </G>
);

/** penicillin molecule mascot: a ring (beta-lactam square + five ring) in light blue */
export const PenRing: React.FC<{ x: number; y: number; s?: number; mood?: "happy" | "evil" | "shock"; r?: number }> = ({ x, y, s = 1, mood = "happy", r = 0 }) => (
  <G x={x} y={y} s={s} r={r}>
    <rect x={-70} y={-50} width={90} height={90} rx={10} fill={C.pen} {...ol(7)} />
    <path d="M20 -50 L80 -70 L110 -10 L70 40 L20 40 Z" fill="#a8e2ff" {...ol(7)} />
    <Face x={-25} y={0} s={0.8} mood={mood} />
  </G>
);

export const Spore: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <G x={x} y={y} s={s}><circle r={18} fill={C.mouldBlue} {...ol(5)} /><circle cx={-5} cy={-5} r={4} fill="#fff" /></G>
);

/** fuzzy mould blob (top view) */
export const Mould: React.FC<{ x: number; y: number; r: number; face?: boolean; mood?: "happy" | "evil" }> = ({ x, y, r, face = true, mood = "happy" }) => {
  const pts = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2, rr = r * (i % 2 ? 0.86 : 1.06 + rnd(i) * 0.08); return `${x + Math.cos(a) * rr},${y + Math.sin(a) * rr}`; });
  return (<g>
    <polygon points={pts.join(" ")} fill={C.mould} {...ol(7)} />
    <circle cx={x} cy={y} r={r * 0.6} fill={C.mouldBlue} />
    <circle cx={x - r * 0.25} cy={y - r * 0.25} r={r * 0.18} fill="#e8fff0" opacity={0.8} />
    {face && r > 40 && <Face x={x} y={y + r * 0.1} s={r / 110} mood={mood} />}
  </g>);
};

export const Dish: React.FC<{ x: number; y: number; s?: number; staph?: boolean; mould?: boolean; dead?: boolean }> = ({ x, y, s = 1, staph = true, mould = false, dead = false }) => (
  <G x={x} y={y} s={s}>
    <ellipse cx={0} cy={10} rx={110} ry={34} fill="#9cc9cf" {...ol(6)} />
    <ellipse cx={0} cy={0} rx={110} ry={34} fill={C.agar} {...ol(6)} />
    {staph && [-60, -25, 15, 55, -40, 30].map((a, i) => <circle key={i} cx={a} cy={(i % 3 - 1) * 9} r={8} fill={dead ? "#d6cfb2" : C.staph} {...ol(3)} />)}
    {mould && <ellipse cx={20} cy={-2} rx={30} ry={12} fill={C.mould} {...ol(4)} />}
    <ellipse cx={-40} cy={-12} rx={30} ry={6} fill="#fff" opacity={0.6} />
  </G>
);
export const DishStack: React.FC<{ x: number; y: number; n?: number; s?: number; tilt?: number }> = ({ x, y, n = 5, s = 1, tilt = 0 }) => (
  <G x={x} y={y} s={s}>{Array.from({ length: n }, (_, i) => <Dish key={i} x={(rnd(i, 3) - 0.5) * 30 + i * tilt} y={-i * 34} s={0.9} />)}</G>
);

export const Bottle: React.FC<{ x: number; y: number; s?: number; label?: string; liquid?: string; level?: number; r?: number }> = ({ x, y, s = 1, label, liquid = C.mould, level = 0.7, r = 0 }) => (
  <G x={x} y={y} s={s} r={r}>
    <path d="M-60 0 L-60 -170 Q-60 -200 -30 -210 L-30 -260 L30 -260 L30 -210 Q60 -200 60 -170 L60 0 Z" fill={C.glass} {...ol(7)} />
    {level > 0 && <path d={`M-56 -4 L-56 ${-170 * level} L56 ${-170 * level} L56 -4 Z`} fill={liquid} />}
    <rect x={-36} y={-290} width={72} height={34} rx={6} fill="#8a5a3a" {...ol(6)} />
    <path d="M-60 0 L-60 -170 Q-60 -200 -30 -210 L-30 -260 L30 -260 L30 -210 Q60 -200 60 -170 L60 0 Z" fill="none" {...ol(7)} />
    {label && (<>
      <rect x={-78} y={-140} width={156} height={70} rx={10} fill="#fff" {...ol(6)} />
      <text x={0} y={-92} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={label.length > 8 ? 22 : 30} fill={C.red}>{label}</text>
    </>)}
  </G>
);

export const Flask: React.FC<{ x: number; y: number; s?: number; liquid?: string; bubbles?: number }> = ({ x, y, s = 1, liquid = C.mould, bubbles = 0 }) => (
  <G x={x} y={y} s={s}>
    <path d="M-25 -180 L-25 -110 L-90 0 L90 0 L25 -110 L25 -180 Z" fill={C.glass} {...ol(7)} />
    <path d="M-62 -50 L62 -50 L86 -6 L-86 -6 Z" fill={liquid} />
    {Array.from({ length: 4 }, (_, i) => <circle key={i} cx={-30 + i * 20} cy={-60 - ((bubbles * 40 + i * 30) % 90)} r={7} fill="#fff" opacity={0.8} />)}
    <path d="M-25 -180 L-25 -110 L-90 0 L90 0 L25 -110 L25 -180 Z" fill="none" {...ol(7)} />
    <rect x={-35} y={-196} width={70} height={20} rx={6} fill={C.glass} {...ol(6)} />
  </G>
);

export const Suitcase: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <G x={x} y={y} s={s}>
    <path d="M-30 -110 v-24 h60 v24" fill="none" {...ol(9)} />
    <rect x={-90} y={-112} width={180} height={112} rx={14} fill="#c0533a" {...ol(7)} />
    <path d="M-50 -112 v112 M50 -112 v112" {...ol(5)} stroke="#7a2e1e" />
    <rect x={-90} y={-112} width={180} height={112} rx={14} fill="none" {...ol(7)} />
  </G>
);

export const Paper: React.FC<{ x: number; y: number; s?: number; title?: string; r?: number; dust?: number }> = ({ x, y, s = 1, title = "PENICILLIN", r = 0, dust = 0 }) => (
  <G x={x} y={y} s={s} r={r}>
    <rect x={-150} y={-200} width={300} height={400} rx={8} fill="#fffdf2" {...ol(7)} />
    <text x={0} y={-140} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={26} fill={C.ink}>BRIT. J. EXP. PATH.</text>
    <text x={0} y={-95} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={40} fill={C.cardBlue}>{title}</text>
    {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M-110 ${-50 + i * 26} h${180 + rnd(i) * 40}`} {...ol(5)} stroke="#b9b29a" />)}
    {dust > 0 && <rect x={-150} y={-200} width={300} height={400} rx={8} fill="#b8a888" opacity={dust * 0.55} />}
  </G>
);

export const Mouse: React.FC<{ x: number; y: number; s?: number; dead?: boolean; flip?: boolean; bob?: number }> = ({ x, y, s = 1, dead = false, flip = false, bob = 0 }) => (
  <G x={x} y={y + (dead ? 0 : Math.abs(Math.sin(bob)) * -8)} s={s}>
    <g transform={`scale(${flip ? -1 : 1} ${dead ? -1 : 1}) translate(0 ${dead ? 70 : 0})`}>
      <path d="M70 -20 q60 -10 70 -60" fill="none" {...ol(6)} stroke="#e58aa0" />
      <path d="M70 -20 q60 -10 70 -60" fill="none" stroke="#f3a9bb" strokeWidth={3} />
      <ellipse cx={0} cy={-35} rx={80} ry={45} fill="#f1f1f4" {...ol(7)} />
      <circle cx={-62} cy={-80} r={24} fill="#f1f1f4" {...ol(6)} /><circle cx={-62} cy={-80} r={12} fill="#f3a9bb" />
      <circle cx={-92} cy={-30} r={6} fill="#f3a9bb" {...ol(3)} />
      {dead ? <path d="M-62 -48 l12 12 M-50 -48 l-12 12" {...ol(4)} /> : <circle cx={-56} cy={-44} r={6} fill={INK} />}
    </g>
  </G>
);

export const Syringe: React.FC<{ x: number; y: number; s?: number; r?: number; fill?: number }> = ({ x, y, s = 1, r = 0, fill = 1 }) => (
  <G x={x} y={y} s={s} r={r}>
    <path d="M-10 -10 L-10 -40 M-24 -40 h28" {...ol(6)} />
    <rect x={-30} y={-10} width={40} height={150} rx={6} fill={C.glass} {...ol(6)} />
    <rect x={-26} y={140 - 140 * fill} width={32} height={140 * fill - 4} fill={C.pen} />
    <path d="M-10 140 v60" {...ol(6)} />
    <rect x={-30} y={-10} width={40} height={150} rx={6} fill="none" {...ol(6)} />
  </G>
);

export const Bedpan: React.FC<{ x: number; y: number; s?: number; mould?: boolean }> = ({ x, y, s = 1, mould = true }) => (
  <G x={x} y={y} s={s}>
    <ellipse cx={0} cy={0} rx={130} ry={42} fill="#e9eef2" {...ol(7)} />
    <ellipse cx={0} cy={-4} rx={104} ry={30} fill={mould ? C.agar : "#cfd8de"} {...ol(5)} />
    {mould && [-50, 0, 50].map((a, i) => <ellipse key={i} cx={a} cy={-4} rx={26} ry={10} fill={C.mould} {...ol(3)} />)}
    <path d="M130 0 h70 q16 0 16 14 v6" fill="none" {...ol(9)} />
  </G>
);

export const Pot: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <G x={x} y={y} s={s}>
    <path d="M60 -96 v-40 h40 v40" fill="#f3ead6" {...ol(6)} />
    <rect x={-120} y={-100} width={240} height={100} rx={18} fill="#f3ead6" {...ol(7)} />
    <path d="M-120 -40 h240" stroke="#5b8fd6" strokeWidth={12} />
    <rect x={-120} y={-100} width={240} height={100} rx={18} fill="none" {...ol(7)} />
    <ellipse cx={-50} cy={-70} rx={34} ry={10} fill={C.mould} {...ol(3)} />
  </G>
);

export const Tank: React.FC<{ x: number; y: number; s?: number; t?: number }> = ({ x, y, s = 1, t = 0 }) => (
  <G x={x} y={y} s={s}>
    <rect x={-120} y={-420} width={240} height={420} rx={50} fill="#c7d3dc" {...ol(8)} />
    <rect x={-80} y={-330} width={40} height={250} rx={18} fill="#a9e0a9" {...ol(5)} />
    <rect x={-80} y={-330 + (1 - (0.4 + 0.5 * ((t % 60) / 60))) * 250} width={40} height={(0.4 + 0.5 * ((t % 60) / 60)) * 250} rx={10} fill={C.mould} />
    <path d="M40 -380 v-80 h80" fill="none" {...ol(10)} />
    <circle cx={40} cy={-220} r={30} fill="#fff" {...ol(6)} /><path d={`M40 -220 l${Math.cos(t / 6) * 22} ${Math.sin(t / 6) * 22}`} {...ol(5)} stroke={C.red} />
  </G>
);

export const Melon: React.FC<{ x: number; y: number; s?: number; mould?: boolean; glow?: number }> = ({ x, y, s = 1, mould = false, glow = 0 }) => (
  <G x={x} y={y} s={s}>
    {glow > 0 && Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <path key={i} d={`M${Math.cos(a) * 110} ${Math.sin(a) * 100 - 60} L${Math.cos(a) * (110 + 90 * glow)} ${Math.sin(a) * (100 + 80 * glow) - 60}`} {...ol(10)} stroke={C.gold} />; })}
    <ellipse cx={0} cy={-60} rx={95} ry={80} fill="#e7c77a" {...ol(7)} />
    {[-50, -15, 20, 55].map((a, i) => <path key={i} d={`M${a} -136 q${a * 0.4} 76 0 152`} fill="none" {...ol(3)} stroke="#b89a4a" />)}
    {mould && <><ellipse cx={20} cy={-90} rx={46} ry={30} fill={C.mould} {...ol(5)} /><circle cx={40} cy={-96} r={10} fill={C.mouldBlue} /></>}
  </G>
);

export const Crate: React.FC<{ x: number; y: number; s?: number; label?: string }> = ({ x, y, s = 1, label = "PENICILLIN" }) => (
  <G x={x} y={y} s={s}>
    <rect x={-110} y={-150} width={220} height={150} fill="#c8955a" {...ol(7)} />
    <path d="M-110 -150 L110 0 M110 -150 L-110 0" {...ol(4)} stroke="#9a6c3a" />
    <rect x={-96} y={-98} width={192} height={46} fill="#fff" {...ol(5)} />
    <text x={0} y={-62} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={label.length > 8 ? 30 : 36} fill={C.red}>{label}</text>
    <rect x={-110} y={-150} width={220} height={150} fill="none" {...ol(7)} />
  </G>
);

export const Plane: React.FC<{ x: number; y: number; s?: number; r?: number }> = ({ x, y, s = 1, r = 0 }) => (
  <G x={x} y={y} s={s} r={r}>
    <path d="M-120 0 q0 -26 30 -26 h150 q40 0 60 26 q-20 26 -60 26 h-150 q-30 0 -30 -26 z" fill="#e8eef3" {...ol(7)} />
    <path d="M-10 0 L-60 -90 L-20 -90 L50 0 Z M-10 6 L-50 90 L-14 90 L50 6 Z" fill="#c6d3dd" {...ol(6)} />
    <path d="M-110 -10 L-140 -60 L-110 -60 L-80 -14 Z" fill="#c6d3dd" {...ol(6)} />
    {[0, 34, 68].map((a) => <circle key={a} cx={a} cy={-6} r={8} fill={C.window} {...ol(3)} />)}
  </G>
);

export const Magnifier: React.FC<{ x: number; y: number; s?: number; r?: number }> = ({ x, y, s = 1, r = 0 }) => (
  <G x={x} y={y} s={s} r={r}>
    <path d="M60 60 L150 150" {...ol(26)} /><path d="M60 60 L150 150" stroke="#8a5a3a" strokeWidth={14} strokeLinecap="round" />
    <circle r={80} fill="#dff6ff" fillOpacity={0.55} {...ol(12)} /><path d="M-40 -30 q20 -30 50 -34" fill="none" stroke="#fff" strokeWidth={10} strokeLinecap="round" />
  </G>
);

export const Bread: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <G x={x} y={y} s={s}>
    <path d="M-110 0 v-150 q0 -70 110 -70 q110 0 110 70 v150 z" fill="#e8b46a" {...ol(7)} />
    <path d="M-88 -10 v-136 q0 -50 88 -50 q88 0 88 50 v136 z" fill="#fbe7bd" />
    {[[-40, -120, 26], [30, -70, 34], [-20, -40, 20], [50, -150, 18]].map(([a, b, r], i) => <circle key={i} cx={a} cy={b} r={r} fill={C.mould} {...ol(4)} />)}
  </G>
);

export const Medal: React.FC<{ x: number; y: number; s?: number; r?: number }> = ({ x, y, s = 1, r = 0 }) => (
  <G x={x} y={y} s={s} r={r}>
    <path d="M-50 -200 L-20 -60 M50 -200 L20 -60" {...ol(26)} /><path d="M-50 -200 L-20 -60 M50 -200 L20 -60" stroke={C.cardBlue} strokeWidth={16} />
    <circle cx={0} cy={0} r={80} fill={C.gold} {...ol(9)} /><circle cx={0} cy={0} r={52} fill="#ffe08a" {...ol(5)} />
    <text x={0} y={16} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={40} fill="#9a6a10">1945</text>
  </G>
);

export const PillBottle: React.FC<{ x: number; y: number; s?: number; col?: string }> = ({ x, y, s = 1, col = "#f39a2b" }) => (
  <G x={x} y={y} s={s}>
    <rect x={-50} y={-130} width={100} height={130} rx={12} fill={col} {...ol(6)} />
    <rect x={-58} y={-160} width={116} height={36} rx={8} fill="#fff" {...ol(6)} />
    <rect x={-40} y={-100} width={80} height={60} rx={6} fill="#fff" {...ol(4)} />
    <path d="M-26 -78 h52 M-26 -60 h36" {...ol(4)} stroke="#c9c2b0" />
  </G>
);

export const Microscope: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <G x={x} y={y} s={s}>
    <rect x={-80} y={-24} width={160} height={24} rx={6} fill="#4a4f63" {...ol(6)} />
    <path d="M20 -24 q60 -80 0 -170" fill="none" {...ol(22)} /><path d="M20 -24 q60 -80 0 -170" fill="none" stroke="#4a4f63" strokeWidth={12} />
    <rect x={-60} y={-90} width={90} height={14} fill="#6b7085" {...ol(5)} />
    <rect x={-42} y={-250} width={36} height={130} rx={6} fill="#d0d4dc" {...ol(6)} r={0} transform="rotate(-18 -24 -185)" />
  </G>
);

export const BigX: React.FC<{ x: number; y: number; s?: number; t?: number }> = ({ x, y, s = 1, t = 1 }) => (
  <G x={x} y={y} s={s * Math.min(1, t)}>
    <path d="M-120 -120 L120 120 M120 -120 L-120 120" {...ol(64)} /><path d="M-120 -120 L120 120 M120 -120 L-120 120" stroke={C.red} strokeWidth={44} strokeLinecap="round" />
  </G>
);
export const RedCross: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <G x={x} y={y} s={s}><circle r={90} fill="#fff" {...ol(8)} /><path d="M-22 -60 h44 v38 h38 v44 h-38 v38 h-44 v-38 h-38 v-44 h38 z" fill={C.red} {...ol(6)} /></G>
);
export const Question: React.FC<{ x: number; y: number; s?: number; r?: number }> = ({ x, y, s = 1, r = 0 }) => (
  <G x={x} y={y} s={s} r={r}><text x={0} y={0} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={240} fill={C.cardYellow} stroke={INK} strokeWidth={12} paintOrder="stroke">?</text></G>
);
export const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; col?: string; t?: number }> = ({ x1, y1, x2, y2, col = C.red, t = 1 }) => {
  const xe = x1 + (x2 - x1) * t, ye = y1 + (y2 - y1) * t, a = Math.atan2(ye - y1, xe - x1);
  const h = (d: number) => `${xe - 46 * Math.cos(a + d)},${ye - 46 * Math.sin(a + d)}`;
  return (<g>
    <path d={`M${x1} ${y1} L${xe} ${ye}`} {...ol(30)} /><path d={`M${x1} ${y1} L${xe} ${ye}`} stroke={col} strokeWidth={16} strokeLinecap="round" />
    <polygon points={`${xe},${ye} ${h(0.5)} ${h(-0.5)}`} fill={col} {...ol(6)} />
  </g>);
};
export const Sparkles: React.FC<{ x: number; y: number; t: number; r?: number; n?: number }> = ({ x, y, t, r = 160, n = 6 }) => (
  <g>{Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + t * 0.02, k = 0.6 + 0.4 * Math.sin(t / 4 + i * 2);
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    return <path key={i} d={`M${px} ${py - 26 * k} L${px + 8 * k} ${py - 8 * k} L${px + 26 * k} ${py} L${px + 8 * k} ${py + 8 * k} L${px} ${py + 26 * k} L${px - 8 * k} ${py + 8 * k} L${px - 26 * k} ${py} L${px - 8 * k} ${py - 8 * k} Z`} fill={C.cardYellow} {...ol(4)} />;
  })}</g>
);
export const Calendar: React.FC<{ x: number; y: number; s?: number; year: string; r?: number }> = ({ x, y, s = 1, year, r = 0 }) => (
  <G x={x} y={y} s={s} r={r}>
    <rect x={-110} y={-140} width={220} height={250} rx={14} fill="#fff" {...ol(7)} />
    <rect x={-110} y={-140} width={220} height={70} rx={14} fill={C.red} {...ol(7)} />
    <text x={0} y={50} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={78} fill={C.ink}>{year}</text>
  </G>
);
export const Bed: React.FC<{ x: number; y: number; s?: number; empty?: boolean; children?: React.ReactNode }> = ({ x, y, s = 1, empty = false }) => (
  <G x={x} y={y} s={s}>
    <path d="M-300 0 v-260 M300 0 v-170" {...ol(16)} /><path d="M-300 0 v-260 M300 0 v-170" stroke="#9aa6b5" strokeWidth={8} />
    <rect x={-300} y={-170} width={600} height={80} rx={20} fill="#fff" {...ol(7)} />
    <rect x={-120} y={-200} width={420} height={90} rx={30} fill={empty ? "#fff" : "#a9cbe8"} {...ol(7)} />
    <ellipse cx={-220} cy={-185} rx={70} ry={34} fill="#fff" {...ol(6)} />
  </G>
);
export const Lectern: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <G x={x} y={y} s={s}><path d="M-120 -330 L120 -330 L90 -260 L-90 -260 Z" fill="#8c5a32" {...ol(7)} /><rect x={-60} y={-260} width={120} height={260} fill="#a8693a" {...ol(7)} /><rect x={-100} y={-10} width={200} height={14} fill="#8c5a32" {...ol(6)} /></G>
);
export const WarnSign: React.FC<{ x: number; y: number; s?: number; r?: number }> = ({ x, y, s = 1, r = 0 }) => (
  <G x={x} y={y} s={s} r={r}><path d="M0 -130 L130 100 L-130 100 Z" fill={C.cardYellow} {...ol(10)} /><text x={0} y={80} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={170} fill={C.ink}>!</text></G>
);
export const Cobweb: React.FC<{ x: number; y: number; s?: number; flip?: boolean }> = ({ x, y, s = 1, flip }) => (
  <G x={x} y={y} s={s}><g transform={`scale(${flip ? -1 : 1} 1)`} opacity={0.75}>
    {[0, 22, 45, 68, 90].map((a) => <path key={a} d={`M0 0 L${Math.cos((a * Math.PI) / 180) * 200} ${Math.sin((a * Math.PI) / 180) * 200}`} stroke="#fff" strokeWidth={4} />)}
    {[60, 110, 160].map((r) => <path key={r} d={`M${r} 0 Q${r * 0.8} ${r * 0.3} ${r * 0.7} ${r * 0.7} Q${r * 0.3} ${r * 0.8} 0 ${r}`} fill="none" stroke="#fff" strokeWidth={4} />)}
  </g></G>
);
export const Sun: React.FC<{ x: number; y: number; s?: number; t?: number }> = ({ x, y, s = 1, t = 0 }) => (
  <G x={x} y={y} s={s} r={t * 0.4}>
    {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <path key={i} d={`M${Math.cos(a) * 110} ${Math.sin(a) * 110} L${Math.cos(a) * 160} ${Math.sin(a) * 160}`} {...ol(18)} stroke={C.gold} />; })}
    <circle r={90} fill="#ffd84a" {...ol(8)} />
  </G>
);
export const Cloud: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <G x={x} y={y} s={s}><path d="M-120 20 q-50 0 -40 -50 q10 -40 60 -30 q20 -60 90 -50 q60 10 60 60 q50 0 50 40 q0 30 -40 30 z" fill="#fff" {...ol(6)} /></G>
);

// ---------------------------------------------------------------- backgrounds (full frame)
export const LabRoom: React.FC<{ messy?: boolean; dark?: number; window?: boolean }> = ({ messy = true, dark = 0, window = true }) => (
  <Svg>
    <rect width={1920} height={1080} fill={C.labWall} />
    <rect y={0} width={1920} height={60} fill={C.labWallDark} />
    {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 170 - 20} y={470} width={160} height={80} fill={C.tile} {...ol(3)} stroke="#c3d2cc" />)}
    {window && (<g>
      <rect x={1300} y={110} width={420} height={330} fill={C.window} {...ol(9)} />
      <path d="M1300 330 h420 v110 h-420 z" fill="#b6c2cf" />
      {[1320, 1400, 1470, 1560, 1630].map((a, i) => <rect key={i} x={a} y={300 - (i % 3) * 30} width={70} height={140} fill={["#a7514a", "#c4553d", "#8d6b5a"][i % 3]} {...ol(4)} />)}
      <rect x={1330} y={250} width={22} height={60} fill="#7a4a3a" {...ol(3)} /><rect x={1580} y={230} width={22} height={70} fill="#7a4a3a" {...ol(3)} />
      <path d="M1510 110 v330 M1300 275 h420" {...ol(9)} />
    </g>)}
    {/* shelves */}
    {[200, 340].map((y, k) => (<g key={y}>
      <rect x={140} y={y} width={900} height={22} fill={C.shelf} {...ol(6)} />
      {Array.from({ length: 9 }, (_, i) => { const x = 180 + i * 95, h = 60 + rnd(i, k + 2) * 60, c = ["#7fd3ff", "#ffb84a", "#9be07a", "#ff8fa3", "#c9a7ff"][(i + k) % 5];
        return <g key={i}><rect x={x} y={y - h} width={56} height={h} rx={8} fill={C.glass} {...ol(5)} /><rect x={x + 4} y={y - h * 0.55} width={48} height={h * 0.55 - 4} fill={c} /><rect x={x} y={y - h} width={56} height={h} rx={8} fill="none" {...ol(5)} /></g>; })}
    </g>))}
    {/* back bench */}
    <rect x={0} y={640} width={1920} height={60} fill={C.benchTop} {...ol(7)} />
    <rect x={0} y={700} width={1920} height={380} fill={C.bench} {...ol(7)} />
    {Array.from({ length: 6 }, (_, i) => <g key={i}><rect x={60 + i * 320} y={740} width={260} height={150} rx={10} fill="#b97a45" {...ol(5)} /><circle cx={190 + i * 320} cy={815} r={12} fill="#6b4a2e" {...ol(4)} /></g>)}
    {messy && (<g>
      <DishStack x={360} y={640} n={6} tilt={4} /><DishStack x={520} y={640} n={4} tilt={-6} /><DishStack x={1540} y={640} n={5} tilt={3} />
      <Flask x={760} y={640} s={0.6} liquid="#ffb84a" /><Flask x={1680} y={640} s={0.55} liquid="#9be07a" />
      <Paper x={1160} y={630} s={0.35} r={-70} /><Paper x={1230} y={636} s={0.32} r={-96} />
    </g>)}
    {dark > 0 && <rect width={1920} height={1080} fill="#1b2140" opacity={dark} />}
  </Svg>
);

export const Hospital: React.FC<{ sign?: string; t?: number }> = ({ sign = "ST MARY'S HOSPITAL", t = 0 }) => (
  <Svg>
    <rect width={1920} height={1080} fill={C.sky} />
    <Cloud x={300 + t * 0.3} y={140} s={1.1} /><Cloud x={1500 - t * 0.2} y={110} s={0.8} />
    <rect x={260} y={230} width={1400} height={680} fill={C.brickRed} {...ol(9)} />
    <path d="M220 230 L960 120 L1700 230 Z" fill="#7a3a2e" {...ol(9)} />
    {Array.from({ length: 3 }, (_, r) => Array.from({ length: 8 }, (_, i) => (
      <g key={`${r}-${i}`}><rect x={330 + i * 165} y={300 + r * 170} width={90} height={120} fill={C.window} {...ol(6)} /><path d={`M${375 + i * 165} ${300 + r * 170} v120`} {...ol(4)} /></g>)))}
    <rect x={560} y={640} width={800} height={110} rx={14} fill="#fff" {...ol(8)} />
    <text x={960} y={725} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={78} fill={C.cardBlue}>{sign}</text>
    <rect x={0} y={900} width={1920} height={180} fill="#b9b2a2" {...ol(7)} />
    <rect x={0} y={890} width={1920} height={20} fill="#d8d2c2" {...ol(5)} />
  </Svg>
);

export const SciBg: React.FC<{ col?: string }> = ({ col = C.sciBg }) => (
  <Svg>
    <rect width={1920} height={1080} fill={col} />
    {Array.from({ length: 21 }, (_, i) => <path key={`v${i}`} d={`M${i * 96} 0 v1080`} stroke={C.sciGrid} strokeWidth={3} />)}
    {Array.from({ length: 12 }, (_, i) => <path key={`h${i}`} d={`M0 ${i * 96} h1920`} stroke={C.sciGrid} strokeWidth={3} />)}
  </Svg>
);

/** big petri dish seen from above, on a wooden bench */
export const DishTop: React.FC<{ mould?: number; halo?: number; dead?: boolean; t?: number; colonies?: boolean }> = ({ mould = 0, halo = 0, dead = false, t = 0, colonies = true }) => {
  const cx = 960, cy = 520, R = 430;
  return (
    <Svg>
      <rect width={1920} height={1080} fill={C.benchTop} />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${i * 130 + 40} h1920`} stroke="#b77a45" strokeWidth={6} />)}
      <circle cx={cx + 14} cy={cy + 20} r={R + 24} fill="#8a5a32" opacity={0.5} />
      <circle cx={cx} cy={cy} r={R + 24} fill="#cfeff4" {...ol(9)} />
      <circle cx={cx} cy={cy} r={R} fill={C.agar} {...ol(6)} />
      {halo > 0 && <circle cx={cx + 90} cy={cy - 40} r={halo} fill={C.halo} />}
      {colonies && Array.from({ length: 70 }, (_, i) => {
        const a = rnd(i, 5) * Math.PI * 2, d = Math.sqrt(rnd(i, 7)) * (R - 50), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        const dh = Math.hypot(x - cx - 90, y - cy + 40);
        if (halo > 0 && dh < halo - 10) return null;
        const r = 16 + rnd(i, 9) * 16, near = halo > 0 && dh < halo + 70;
        return (<g key={i}>
          <circle cx={x} cy={y + Math.sin(t / 8 + i) * 1.5} r={r} fill={dead && near ? "#d6cfb2" : C.staph} {...ol(4)} />
          {r > 26 && <g transform={`translate(${x} ${y + 3}) scale(${r / 70})`}><Face mood={dead && near ? "dead" : near && halo > 0 ? "shock" : "happy"} /></g>}
        </g>);
      })}
      {mould > 0 && <Mould x={cx + 90} y={cy - 40} r={mould} mood="happy" />}
      <path d={`M${cx - 300} ${cy - 250} q120 -110 300 -140`} fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" opacity={0.7} />
    </Svg>
  );
};

/** two-floor cutaway: Fleming's lab upstairs, a mould lab downstairs */
export const Cutaway: React.FC = () => (
  <Svg>
    <rect width={1920} height={1080} fill={C.sky} />
    <rect x={200} y={60} width={1520} height={1020} fill={C.brickRed} {...ol(9)} />
    <rect x={250} y={110} width={1420} height={400} fill={C.labWall} {...ol(7)} />
    <rect x={250} y={570} width={1420} height={400} fill="#d8f0d2" {...ol(7)} />
    <rect x={250} y={440} width={1420} height={70} fill={C.benchTop} {...ol(6)} />
    <rect x={250} y={900} width={1420} height={70} fill={C.benchTop} {...ol(6)} />
    {/* stairs */}
    {Array.from({ length: 7 }, (_, i) => <rect key={i} x={1460 + i * 30} y={570 + i * 57} width={210 - i * 30} height={57} fill="#a8693a" {...ol(4)} />)}
    <rect x={1460} y={510} width={210} height={60} fill={C.brickRed} {...ol(5)} />
    {[400, 560, 720, 880, 1040].map((x, i) => <g key={x}><Bottle x={x} y={900} s={0.55} liquid={i % 2 ? C.mould : C.mouldBlue} level={0.8} /></g>)}
    <DishStack x={500} y={440} n={3} s={0.9} /><Dish x={880} y={432} s={1} staph /><DishStack x={1200} y={440} n={4} s={0.9} />
  </Svg>
);

export const Shelf: React.FC<{ dust?: number }> = ({ dust = 0 }) => (
  <Svg>
    <rect width={1920} height={1080} fill="#d9c7a0" />
    {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${i * 200 + 40} 0 v1080`} stroke="#ccb88e" strokeWidth={8} />)}
    <rect x={160} y={640} width={1600} height={50} fill={C.shelf} {...ol(8)} />
    <path d="M300 690 l40 120 M1620 690 l-40 120" {...ol(14)} />
    {dust > 0 && Array.from({ length: 40 }, (_, i) => <circle key={i} cx={200 + rnd(i, 4) * 1520} cy={150 + rnd(i, 6) * 460 + (dust * 200 * rnd(i, 8)) % 460} r={4 + rnd(i) * 4} fill="#fff" opacity={0.5 * dust} />)}
  </Svg>
);

export const OxfordSky: React.FC<{ t?: number }> = ({ t = 0 }) => (
  <Svg>
    <rect width={1920} height={1080} fill="#ffd9a0" />
    <rect y={0} width={1920} height={360} fill="#ffc98a" />
    <Sun x={1560} y={250} s={0.9} t={t} />
    {/* spires + dome skyline */}
    <path d="M0 760 V600 h120 v-60 h60 v60 h80 V470 l40 -170 l40 170 v290 Z" fill="#e8dcc0" {...ol(8)} />
    <path d="M520 760 V560 q120 -190 240 0 V760 Z" fill="#e8dcc0" {...ol(8)} />
    <path d="M600 410 q40 -50 80 0 Z M630 380 v-50" fill="#d2c3a0" {...ol(7)} />
    <path d="M860 760 V520 l50 -260 l50 260 V760 Z" fill="#e8dcc0" {...ol(8)} />
    <path d="M1040 760 V580 h80 v-40 h40 v40 h80 V760 Z" fill="#d9cba8" {...ol(8)} />
    <path d="M1300 760 V500 l35 -170 l35 170 V760 Z M1420 760 V560 h200 V760 Z" fill="#e8dcc0" {...ol(8)} />
    <path d="M1650 760 V620 l60 -100 l60 100 V760 Z M1800 760 V600 h120 V760 Z" fill="#d9cba8" {...ol(8)} />
    {[560, 640, 720, 1060, 1180, 1450, 1540].map((x) => <rect key={x} x={x} y={630} width={36} height={60} rx={18} fill="#6b8fb5" {...ol(5)} />)}
    <rect x={0} y={760} width={1920} height={320} fill={C.grass} {...ol(8)} />
    <path d="M0 900 q480 -60 960 0 t960 0 V1080 H0 Z" fill={C.grassDark} />
  </Svg>
);

export const Ward: React.FC<{ dark?: number }> = ({ dark = 0 }) => (
  <Svg>
    <rect width={1920} height={1080} fill="#d6ecd8" />
    <rect y={0} width={1920} height={420} fill="#e4f3e2" />
    <rect x={0} y={420} width={1920} height={20} fill="#b9d6bb" {...ol(4)} />
    {[260, 1180].map((x) => <g key={x}><rect x={x} y={110} width={460} height={260} fill={dark > 0.3 ? "#2d3a6b" : C.window} {...ol(8)} /><path d={`M${x + 230} 110 v260 M${x} 240 h460`} {...ol(6)} /></g>)}
    <rect x={0} y={800} width={1920} height={280} fill="#cfd8de" {...ol(7)} />
    {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${i * 200} 800 v280`} stroke="#b7c2ca" strokeWidth={5} />)}
    <RedCross x={960} y={310} s={0.7} />
    {dark > 0 && <rect width={1920} height={1080} fill="#1b2140" opacity={dark} />}
  </Svg>
);

/** flat map: Britain (right) and North America (left) across the Atlantic */
export const MapBg: React.FC = () => (
  <Svg>
    <rect width={1920} height={1080} fill={C.sea} />
    {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${rnd(i) * 1800} ${rnd(i, 2) * 1000} q20 -14 40 0 q20 14 40 0`} fill="none" stroke="#8fd0f2" strokeWidth={6} strokeLinecap="round" />)}
    <path d="M-40 120 Q200 60 420 140 Q560 120 620 260 Q560 360 600 470 Q520 560 560 680 Q470 760 380 900 Q300 1000 160 1100 L-40 1100 Z" fill={C.grass} {...ol(9)} />
    <path d="M1500 300 Q1560 240 1610 300 Q1660 380 1640 460 Q1700 540 1660 600 Q1600 640 1540 620 Q1500 560 1530 500 Q1470 420 1500 300 Z" fill={C.grass} {...ol(9)} />
    <path d="M1420 420 Q1460 400 1480 440 Q1470 500 1430 500 Q1400 470 1420 420 Z" fill={C.grassDark} {...ol(7)} />
    <circle cx={1590} cy={560} r={14} fill={C.red} {...ol(5)} />
    <circle cx={330} cy={430} r={14} fill={C.red} {...ol(5)} />
    <text x={1590} y={680} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={52} fill="#fff" stroke={INK} strokeWidth={8} paintOrder="stroke">OXFORD</text>
    <text x={330} y={400} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={52} fill="#fff" stroke={INK} strokeWidth={8} paintOrder="stroke">PEORIA</text>
  </Svg>
);

export const Factory: React.FC<{ t?: number }> = ({ t = 0 }) => (
  <Svg>
    <rect width={1920} height={1080} fill="#cfe3ef" />
    <path d="M0 220 L240 120 L240 220 L480 120 L480 220 L720 120 L720 220 L960 120 L960 220 L1200 120 L1200 220 L1440 120 L1440 220 L1680 120 L1680 220 L1920 120 V0 H0 Z" fill="#8ea3b3" {...ol(7)} />
    <rect y={820} width={1920} height={260} fill="#8a96a3" {...ol(7)} />
    {/* conveyor */}
    <rect x={0} y={760} width={1920} height={60} fill="#4a4f63" {...ol(7)} />
    {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={((i * 130 + t * 6) % 2080) - 80} cy={790} r={20} fill="#9aa3ad" {...ol(4)} />)}
  </Svg>
);

export const Market: React.FC = () => (
  <Svg>
    <rect width={1920} height={1080} fill={C.sky} />
    <Cloud x={400} y={150} /><Cloud x={1500} y={120} s={0.8} />
    <rect x={200} y={360} width={1520} height={560} fill="#f6e6c4" {...ol(8)} />
    {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${200 + i * 152} 230 h152 v140 q-76 50 -152 0 z`} fill={i % 2 ? "#fff" : C.red} {...ol(7)} />)}
    <rect x={560} y={260} width={800} height={90} rx={14} fill="#fff" {...ol(7)} />
    <text x={960} y={330} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={66} fill={C.cardBlue}>PEORIA MARKET</text>
    <rect x={160} y={760} width={1600} height={180} fill="#a8693a" {...ol(8)} />
    <rect y={940} width={1920} height={140} fill="#c9c2b0" {...ol(6)} />
  </Svg>
);

export const Beach: React.FC<{ t?: number }> = ({ t = 0 }) => (
  <Svg>
    <rect width={1920} height={1080} fill="#b8d9ef" />
    <Cloud x={300 + t * 0.4} y={140} /><Cloud x={1400 - t * 0.3} y={100} s={0.9} />
    <rect y={380} width={1920} height={300} fill="#4f9fd0" {...ol(7)} />
    {[300, 820, 1380].map((x, i) => (<g key={x} transform={`translate(${x} ${470 + Math.sin(t / 10 + i) * 6})`}>
      <path d="M-160 0 h320 l-40 70 h-240 z" fill="#7a8a6a" {...ol(7)} /><rect x={-60} y={-60} width={90} height={60} fill="#6a7a5a" {...ol(6)} />
    </g>))}
    {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${i * 200 + ((t * 2) % 200)} 650 q50 -20 100 0`} fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" />)}
    <rect y={680} width={1920} height={400} fill={C.sand} {...ol(7)} />
  </Svg>
);

export const Stage: React.FC = () => (
  <Svg>
    <rect width={1920} height={1080} fill="#3b2a4a" />
    {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${i * 330 - 20} 0 q-30 500 0 1080 h340 q30 -580 0 -1080 z`} fill={i % 2 ? "#b3262b" : "#c9312f"} {...ol(6)} />)}
    <ellipse cx={960} cy={560} rx={760} ry={500} fill="#fff3c4" opacity={0.85} />
    <rect y={0} width={1920} height={120} fill="#8e1f24" {...ol(7)} />
    <path d="M0 120 q160 60 320 0 q160 60 320 0 q160 60 320 0 q160 60 320 0 q160 60 320 0 q160 60 320 0" fill="#8e1f24" {...ol(7)} />
    <rect y={880} width={1920} height={200} fill="#8c5a32" {...ol(8)} />
  </Svg>
);

export const Hills: React.FC<{ sky?: string; t?: number }> = ({ sky = C.sky, t = 0 }) => (
  <Svg>
    <rect width={1920} height={1080} fill={sky} />
    <Sun x={1650} y={170} s={0.8} t={t} /><Cloud x={350 + t * 0.3} y={150} /><Cloud x={1050 - t * 0.2} y={110} s={0.7} />
    <path d="M0 640 Q400 520 800 620 T1920 580 V1080 H0 Z" fill={C.grassDark} {...ol(8)} />
    <path d="M0 760 Q500 680 1000 760 T1920 740 V1080 H0 Z" fill={C.grass} {...ol(8)} />
  </Svg>
);

export const Pharmacy: React.FC = () => (
  <Svg>
    <rect width={1920} height={1080} fill="#e6f4f1" />
    {[220, 470, 720].map((y, k) => (<g key={y}>
      <rect x={120} y={y} width={1680} height={24} fill={C.shelf} {...ol(6)} />
      {Array.from({ length: 13 }, (_, i) => <PillBottle key={i} x={190 + i * 128} y={y} s={0.7} col={["#f39a2b", "#5fb0e8", "#ff7eb6", "#7fd36a"][(i + k) % 4]} />)}
    </g>))}
    <rect y={820} width={1920} height={260} fill="#d0e3df" {...ol(7)} />
    <RedCross x={1780} y={120} s={0.6} />
  </Svg>
);
