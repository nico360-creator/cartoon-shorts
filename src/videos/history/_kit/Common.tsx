// Shared bits for weird-history videos: fonts, easing, pops, camera, word cards, labels, boards, end card.
import React from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { INK, Stickman, Look } from "./Stickman";

// ---- fonts (OFL, from fontsource): Serif = Merriweather 900, Hand = Patrick Hand, Sans = Nunito 800
let fontsReady = false;
export const useFonts = () => {
  const [h] = React.useState(() => (fontsReady ? null : delayRender("fonts")));
  React.useEffect(() => {
    if (h === null) return;
    const list = [
      new FontFace("HSerif", `url(${staticFile("history/fonts/serif-bold.woff2")})`),
      new FontFace("HHand", `url(${staticFile("history/fonts/hand.woff2")})`),
      new FontFace("HSans", `url(${staticFile("history/fonts/sans-bold.woff2")})`),
    ];
    Promise.all(list.map((f) => f.load().then((ff) => (document.fonts as any).add(ff)))).then(() => { fontsReady = true; continueRender(h); });
  }, [h]);
};

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (t: number) => { t = clamp(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 2.2);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 -> 1.1 -> 1 over 8 frames, starting at frame `at` */
export const pop = (f: number, at: number, len = 8) => {
  const t = (f - at) / len;
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t < 0.6 ? (t / 0.6) * 1.1 : 1.1 - ((t - 0.6) / 0.4) * 0.1;
};
export const fadeIn = (f: number, at: number, len = 8) => clamp((f - at) / len);

/** Slow push-in camera around (cx, cy); zoom grows from z0 to z1 over dur frames. Optional pan and shake. */
export const Cam: React.FC<{ f: number; dur: number; cx?: number; cy?: number; z0?: number; z1?: number; pan?: [number, number]; shakeAt?: number; children: React.ReactNode }> = ({ f, dur, cx = 960, cy = 540, z0 = 1, z1 = 1.06, pan = [0, 0], shakeAt, children }) => {
  const t = clamp(f / Math.max(1, dur));
  const z = lerp(z0, z1, ease(t));
  let sx = pan[0] * ease(t), sy = pan[1] * ease(t);
  if (shakeAt !== undefined && f >= shakeAt && f < shakeAt + 9) {
    const k = 1 - (f - shakeAt) / 9;
    sx += Math.sin(f * 2.7) * 16 * k; sy += Math.cos(f * 3.3) * 11 * k;
  }
  return <g transform={`translate(${960 + sx},${540 + sy}) scale(${z}) translate(${-cx},${-cy})`}>{children}</g>;
};

export const Svg: React.FC<{ bg?: string; children: React.ReactNode }> = ({ bg = "#000", children }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, background: bg }}>
    {bg === "#111014" ? (
      <g>
        <defs><radialGradient id="spot" cx="0.5" cy="0.72" r="0.62"><stop offset="0" stopColor="#4a4c5a" /><stop offset="0.55" stopColor="#2a2b33" /><stop offset="1" stopColor="#111014" /></radialGradient></defs>
        <rect width={1920} height={1080} fill="url(#spot)" />
      </g>
    ) : null}
    {children}
  </svg>
);

/** Big centred word card on dark background (rule: centre, never top/bottom edge). */
export const WordCard: React.FC<{ f: number; text: string; sub?: string; color?: string; bg?: string; size?: number; at?: number }> = ({ f, text, sub, color = "#fff", bg = "#111014", size = 150, at = 0 }) => {
  const s = pop(f, at, 9);
  const z = 1 + f * 0.0009;
  return (
    <Svg bg={bg}>
      <g transform={`translate(960,520) scale(${s * z})`}>
        <text x={0} y={size * 0.35} textAnchor="middle" fontFamily="HSerif" fontSize={size} fill={color} letterSpacing={2}>{text}</text>
        {sub ? <text x={0} y={size * 0.35 + 110} textAnchor="middle" fontFamily="HSerif" fontSize={58} fill="#d9cfb8" opacity={fadeIn(f, at + 10, 10)}>{sub}</text> : null}
      </g>
    </Svg>
  );
};

/** Centred label pill that pops in (names, dates, numbers). */
export const Label: React.FC<{ f: number; at: number; x?: number; y?: number; text: string; size?: number; fill?: string; color?: string; rot?: number }> = ({ f, at, x = 960, y = 540, text, size = 64, fill = "#fffdf4", color = INK, rot = 0 }) => {
  const s = pop(f, at);
  if (s <= 0) return null;
  const w = text.length * size * 0.6 + size * 1.1;
  return (
    <g transform={`translate(${x},${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-w / 2 + 6} y={-size * 0.78 + 8} width={w} height={size * 1.5} rx={size * 0.3} fill="#000" opacity={0.25} />
      <rect x={-w / 2} y={-size * 0.78} width={w} height={size * 1.5} rx={size * 0.3} fill={fill} stroke={INK} strokeWidth={5} />
      <text x={0} y={size * 0.25} textAnchor="middle" fontFamily="HSans" fontSize={size} fill={color}>{text}</text>
    </g>
  );
};

/** Floating plain text with outline (for moving words). */
export const Big: React.FC<{ f: number; at: number; x?: number; y?: number; text: string; size?: number; color?: string; font?: string }> = ({ f, at, x = 960, y = 540, text, size = 110, color = "#fff", font = "HSerif" }) => {
  const s = pop(f, at);
  if (s <= 0) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <text x={0} y={size * 0.35} textAnchor="middle" fontFamily={font} fontSize={size} fill={color} stroke={INK} strokeWidth={size * 0.12} paintOrder="stroke" strokeLinejoin="round">{text}</text>
    </g>
  );
};

/** Disasters-survived tally: three ship icons, first `n` get a green check. */
export const Tally: React.FC<{ f: number; n: number; at?: number }> = ({ f, n, at = 6 }) => {
  const names = ["OLYMPIC", "TITANIC", "BRITANNIC"];
  return (
    <Svg bg="#111014">
      <g transform={`translate(960,330) scale(${pop(f, 0, 9)})`}>
        <text x={0} y={0} textAnchor="middle" fontFamily="HSerif" fontSize={84} fill="#fff">DISASTERS SURVIVED</text>
      </g>
      {names.map((nm, i) => {
        const x = 960 + (i - 1) * 470, y = 600;
        const on = i < n;
        const isNew = i === n - 1;
        const ss = isNew ? pop(f, at, 10) : on ? 1 : 0;
        return (
          <g key={nm} transform={`translate(${x},${y})`}>
            <g opacity={on ? 1 : 0.35}><MiniLiner hull={i === 2 ? "#f4f4f0" : "#1b1b20"} band={i === 2 ? "#3f9a52" : undefined} /></g>
            <text x={0} y={140} textAnchor="middle" fontFamily="HSans" fontSize={48} fill={on ? "#fff" : "#777"}>{nm}</text>
            {ss > 0 ? <g transform={`translate(150,-120) scale(${ss})`}><circle r={62} fill="#3fae5a" stroke={INK} strokeWidth={6} /><path d="M-30,2 L-8,26 L32,-24" fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" /></g> : null}
          </g>
        );
      })}
      <g transform={`translate(960,880) scale(${pop(f, at + 4, 10)})`}>
        <text x={0} y={30} textAnchor="middle" fontFamily="HSerif" fontSize={120} fill="#f2c94c">{n} / 3</text>
      </g>
    </Svg>
  );
};

export const MiniLiner: React.FC<{ hull?: string; band?: string }> = ({ hull = "#1b1b20", band }) => (
  <g stroke={INK} strokeWidth={4} strokeLinejoin="round">
    {[-90, -40, 10, 60].map((x) => (
      <g key={x}><rect x={x - 12} y={-96} width={24} height={50} fill="#d9a441" /><rect x={x - 12} y={-96} width={24} height={12} fill="#1b1b20" /></g>
    ))}
    <rect x={-150} y={-50} width={290} height={30} fill="#fff" />
    <path d="M-190,-22 L190,-22 L170,40 L-170,40 Z" fill={hull} />
    {band ? <rect x={-180} y={2} width={358} height={10} fill={band} stroke="none" /> : null}
    {band ? <g fill="#d22" stroke="none"><rect x={-30} y={-16} width={30} height={10} /><rect x={-20} y={-26} width={10} height={30} /></g> : null}
  </g>
);

/** Classroom-free chalk board (blackboard scene type). */
export const Board: React.FC<{ f: number; at: number; text: string; x?: number; y?: number; w?: number }> = ({ f, at, text, x = 960, y = 470, w = 900 }) => {
  const shown = Math.floor(clamp((f - at) / 20) * text.length);
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-w / 2 - 22} y={-200} width={w + 44} height={400} rx={10} fill="#7a5532" stroke={INK} strokeWidth={6} />
      <rect x={-w / 2} y={-180} width={w} height={360} fill="#2f4a3a" stroke={INK} strokeWidth={4} />
      <rect x={-w / 2 + 30} y={168} width={140} height={10} fill="#eee" />
      <text x={0} y={30} textAnchor="middle" fontFamily="HHand" fontSize={130} fill="#f1efe6">{text.slice(0, shown)}</text>
    </g>
  );
};

/** End scene: character points at blue Like, then red Subscribe (our own drawn buttons). */
export const EndCard: React.FC<{ f: number; look: Look; likeAt: number; subAt: number; bg?: React.ReactNode }> = ({ f, look, likeAt, subAt, bg }) => {
  const toSub = clamp((f - subAt + 4) / 8);
  const armA = lerp(70, 105, ease(toSub));
  const like = pop(f, likeAt, 9), sub = pop(f, subAt, 9);
  return (
    <Svg bg="#1a2233">
      {bg}
      <Stickman x={560} y={900} s={1.55} look={look} pose={{ ra: [armA, 0] }} expr="happy" frame={f} seed={9} look_dir={0.6} />
      <g transform={`translate(1240,${400}) scale(${like})`}>
        <rect x={-230} y={-80} width={460} height={160} rx={80} fill="#2f6fde" stroke={INK} strokeWidth={6} />
        <g transform="translate(-130,0)" fill="#fff" stroke="none">
          <rect x={-34} y={-6} width={22} height={50} rx={4} />
          <path d="M-6,-6 L10,-50 Q22,-60 26,-40 L20,-12 L52,-12 Q64,-10 60,4 L52,40 Q48,46 40,46 L-6,46 Z" />
        </g>
        <text x={50} y={26} textAnchor="middle" fontFamily="HSans" fontSize={78} fill="#fff">LIKE</text>
      </g>
      <g transform={`translate(1240,${640}) scale(${sub})`}>
        <rect x={-290} y={-80} width={580} height={160} rx={30} fill="#e62117" stroke={INK} strokeWidth={6} />
        <text x={0} y={27} textAnchor="middle" fontFamily="HSans" fontSize={78} fill="#fff">SUBSCRIBE</text>
      </g>
    </Svg>
  );
};
