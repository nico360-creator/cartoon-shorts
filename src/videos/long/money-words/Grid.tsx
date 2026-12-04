// "Money Words You Need to Understand": the white topic grid (style v3). Flat 2D, crisp SVG, no 3D, no texture.
// 8 circles (rows of 5 + 3 centred), thick black outline, bright fill, object drawing only, name below.
// Used by the intro (still grid + slow push-in, then portal zoom into circle 1) and between words (done = grey + check).
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import "@fontsource/luckiest-guy/400.css";

export type Topic = { name: string; fill: string; x: number; y: number; icon: React.FC };

const INK = "#1d1420";
const S = { stroke: INK, strokeWidth: 7, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

// Icons are drawn in a 200x200 box centred on (0,0).
const Inflation: React.FC = () => (
  <g>
    <path d="M-86,-4 L-36,-54 L34,-54 L34,16 L-16,66 Z" fill="#fff6d8" {...S} />
    <circle cx={12} cy={-32} r={9} fill="#fff" {...S} />
    <text x={-18} y={34} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={58} fill={INK}>$</text>
    <path d="M70,62 L70,-26" {...S} strokeWidth={12} fill="none" />
    <path d="M48,-10 L70,-46 L92,-10 Z" fill={INK} {...S} />
  </g>
);
const Recession: React.FC = () => (
  <g>
    <path d="M-80,70 L80,70" {...S} fill="none" />
    <rect x={-68} y={-40} width={30} height={110} fill="#fff" {...S} />
    <rect x={-24} y={-10} width={30} height={80} fill="#fff" {...S} />
    <rect x={20} y={20} width={30} height={50} fill="#fff" {...S} />
    <path d="M-70,-70 L-10,-30 L10,-48 L62,0" stroke="#e23b3b" strokeWidth={11} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M44,8 L76,12 L66,-20 Z" fill="#e23b3b" stroke="#e23b3b" strokeWidth={6} strokeLinejoin="round" />
  </g>
);
const Interest: React.FC = () => (
  <g>
    <ellipse cx={0} cy={10} rx={74} ry={56} fill="#ffb3c9" {...S} />
    <circle cx={-70} cy={4} r={20} fill="#ffb3c9" {...S} />
    <circle cx={-76} cy={2} r={3} fill={INK} /><circle cx={-64} cy={2} r={3} fill={INK} />
    <path d="M-30,-40 L-18,-66 L-4,-44" fill="#ffb3c9" {...S} />
    <rect x={-46} y={56} width={18} height={26} fill="#ffb3c9" {...S} />
    <rect x={30} y={56} width={18} height={26} fill="#ffb3c9" {...S} />
    <path d="M-12,-44 L24,-44" {...S} strokeWidth={9} fill="none" />
    <text x={18} y={36} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={58} fill={INK}>%</text>
    <circle cx={4} cy={-74} r={16} fill="#ffd23f" {...S} />
  </g>
);
const Taxes: React.FC = () => (
  <g>
    <path d="M-84,-30 L0,-80 L84,-30 Z" fill="#fff" {...S} />
    <rect x={-80} y={-30} width={160} height={16} fill="#fff" {...S} />
    {[-58, -20, 20, 58].map((x) => <rect key={x} x={x - 10} y={-14} width={20} height={64} fill="#fff" {...S} />)}
    <rect x={-90} y={50} width={180} height={18} fill="#fff" {...S} />
    <circle cx={0} cy={-46} r={10} fill="#ffd23f" {...S} strokeWidth={5} />
  </g>
);
const Stocks: React.FC = () => (
  <g>
    <path d="M-80,74 L-80,-74 M-80,74 L80,74" {...S} fill="none" />
    {[[-58, 20, 40], [-24, 0, 44], [10, -26, 40], [44, -50, 44]].map(([x, y, h]) => (
      <g key={x}><path d={`M${x + 10},${y - 14} L${x + 10},${y + h + 14}`} {...S} strokeWidth={5} fill="none" /><rect x={x} y={y} width={20} height={h} fill="#4cd07d" {...S} strokeWidth={5} /></g>
    ))}
    <path d="M-70,54 L-20,24 L10,34 L66,-56" stroke="#fff" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M44,-56 L74,-68 L70,-36 Z" fill="#fff" stroke="#fff" strokeWidth={5} strokeLinejoin="round" />
  </g>
);
const Crypto: React.FC = () => (
  <g>
    <circle cx={6} cy={8} r={74} fill="#c99a12" {...S} />
    <circle cx={0} cy={0} r={74} fill="#ffcf33" {...S} />
    <circle cx={0} cy={0} r={56} fill="none" stroke={INK} strokeWidth={4} />
    <path d="M-10,-56 L-10,-40 M10,-56 L10,-40 M-10,40 L-10,56 M10,40 L10,56" {...S} strokeWidth={8} />
    <text x={2} y={30} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={92} fill={INK}>B</text>
  </g>
);
const Debt: React.FC = () => (
  <g>
    <path d="M-66,-72 L50,-72 L70,-52 L70,76 L-66,76 Z" fill="#fff" {...S} />
    <path d="M50,-72 L50,-52 L70,-52" fill="#e9e3d8" {...S} />
    <text x={2} y={6} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={64} fill="#e23b3b">IOU</text>
    <path d="M-44,32 L46,32 M-44,54 L20,54" {...S} strokeWidth={6} fill="none" />
  </g>
);
const Mortgage: React.FC = () => (
  <g>
    <path d="M-76,-6 L-6,-72 L64,-6" fill="none" {...S} strokeWidth={10} />
    <rect x={-60} y={-14} width={108} height={86} fill="#fff6d8" {...S} />
    <path d="M-84,-2 L-6,-76 L72,-2 L60,8 L-6,-56 L-72,8 Z" fill="#e2563b" {...S} />
    <rect x={-22} y={20} width={30} height={52} fill="#8a5a3c" {...S} />
    <rect x={20} y={6} width={20} height={20} fill="#9fd8ff" {...S} strokeWidth={5} />
    <g transform="translate(58 46) rotate(-30)">
      <circle cx={0} cy={0} r={16} fill="#ffcf33" {...S} />
      <path d="M14,0 L52,0 L52,12 M40,0 L40,10" {...S} fill="none" stroke={INK} strokeWidth={8} />
      <circle cx={0} cy={0} r={5} fill="#fff" />
    </g>
  </g>
);

const X5 = [280, 620, 960, 1300, 1640];
export const TOPICS: Topic[] = [
  { name: "Inflation", fill: "#ff8a3d", x: X5[0], y: 270, icon: Inflation },
  { name: "Recession", fill: "#4da6ff", x: X5[1], y: 270, icon: Recession },
  { name: "Interest", fill: "#4cd07d", x: X5[2], y: 270, icon: Interest },
  { name: "Taxes", fill: "#a77bff", x: X5[3], y: 270, icon: Taxes },
  { name: "Stocks", fill: "#ff5a5f", x: X5[4], y: 270, icon: Stocks },
  { name: "Crypto", fill: "#ffd23f", x: X5[1], y: 670, icon: Crypto },
  { name: "Debt", fill: "#ff7eb6", x: X5[2], y: 670, icon: Debt },
  { name: "Mortgage", fill: "#2ec4b6", x: X5[3], y: 670, icon: Mortgage },
];
export const R = 140;

const Check: React.FC = () => (
  <g transform={`translate(${R * 0.72} ${-R * 0.72})`}>
    <circle r={36} fill="#3cc46b" stroke={INK} strokeWidth={8} />
    <path d="M-16,0 L-4,13 L18,-12" stroke="#fff" strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

/** Static board. done = indexes already explained (grey + check); checkK = pop scale of the newest check. */
export const GridBoard: React.FC<{ done?: number[]; checkK?: number; children?: React.ReactNode }> = ({ done = [], checkK = 1, children }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
    <rect width={1920} height={1080} fill="#ffffff" />
    {TOPICS.map((t, i) => {
      const isDone = done.includes(i);
      const Icon = t.icon;
      return (
        <g key={t.name} transform={`translate(${t.x} ${t.y})`}>
          <g style={{ filter: isDone ? "grayscale(1)" : undefined }} opacity={isDone ? 0.45 : 1}>
            <circle r={R} fill={t.fill} stroke={INK} strokeWidth={10} />
            <g transform="scale(1.05)"><Icon /></g>
            <text y={R + 70} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={54} fill={INK}>{t.name}</text>
          </g>
          {isDone ? <g transform={`scale(${i === done[done.length - 1] ? checkK : 1})`}><Check /></g> : null}
        </g>
      );
    })}
    {children}
  </svg>
);

/** Camera over the flat board: slow push-in (pushFrom..zoomAt), then a portal zoom into circle `into`
 *  that ends with the circle filling the frame (its colour = the hand-off to the subject's 3D scene). */
export const GridCamera: React.FC<{ done?: number[]; into: number; zoomAt: number; zoomLen?: number; children?: React.ReactNode; checkAt?: number; frame?: number }> = ({ done, into, zoomAt, zoomLen = 16, children, checkAt, frame }) => {
  const f0 = useCurrentFrame(), f = frame ?? f0;
  const checkK = checkAt === undefined ? 1 : interpolate(f, [checkAt, checkAt + 5, checkAt + 8], [0, 1.2, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const t = TOPICS[into];
  const push = interpolate(f, [0, zoomAt], [1, 1.05], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.sin) });
  const z = interpolate(f, [zoomAt, zoomAt + zoomLen], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  // scale so the circle (diameter 2R) covers the 1920 diagonal at the end
  const end = Math.hypot(1920, 1080) / (2 * R) * 1.1;
  const s = push * (1 + (end - 1) * z);
  // scale around the circle itself while it slides to frame centre: the target never leaves the frame
  const dx = (960 - t.x) * z, dy = (540 - t.y) * z;
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff", overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, transformOrigin: `${t.x}px ${t.y}px` }}>
        <GridBoard done={done} checkK={checkK} />
      </AbsoluteFill>
      {/* hand-off: the circle's own colour fills the frame at the end of the zoom */}
      <AbsoluteFill style={{ backgroundColor: t.fill, opacity: interpolate(z, [0.55, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }} />
      {children}
    </AbsoluteFill>
  );
};

/** the outro board: all 8 checked, then glowing links draw between circles on their words, then every circle lights up */
export const OutroBoard: React.FC<{ f: number; links: [number, number, number][]; litAt: number; endAt: number }> = ({ f, links, litAt, endAt }) => {
  const lit = interpolate(f, [litAt, litAt + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const push = interpolate(f, [0, endAt], [1, 1.06], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.sin) });
  const done = lit > 0.5 ? [] : [0, 1, 2, 3, 4, 5, 6, 7];
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff", transform: `scale(${push})` }}>
      <GridBoard done={done}>
        {links.map(([a, b, t0], i) => {
          const k = interpolate(f, [t0, t0 + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          if (k <= 0) return null;
          const A = TOPICS[a], B = TOPICS[b], dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
          const sx = A.x + (dx / L) * R, sy = A.y + (dy / L) * R, ex = A.x + (dx / L) * R + (dx - (2 * dx / L) * R) * k, ey = A.y + (dy / L) * R + (dy - (2 * dy / L) * R) * k;
          const pulse = 0.75 + 0.25 * Math.sin((f - t0) / 4);
          return (
            <g key={i}>
              <line x1={sx} y1={sy} x2={ex} y2={ey} stroke="#1d1420" strokeWidth={26} strokeLinecap="round" />
              <line x1={sx} y1={sy} x2={ex} y2={ey} stroke="#ffd23f" strokeWidth={14} strokeLinecap="round" opacity={pulse} />
              {k >= 1 ? <circle cx={ex - (dx / L) * 6} cy={ey - (dy / L) * 6} r={16} fill="#ffd23f" stroke="#1d1420" strokeWidth={6} /> : null}
            </g>
          );
        })}
      </GridBoard>
    </AbsoluteFill>
  );
};
