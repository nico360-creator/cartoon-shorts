// Shots for chapters 5-8: waking up alone, eleven days, the hut, after.
import React from "react";
import { INK } from "../_kit/Stickman";
import { Big, Board, Cam, clamp, ease, EndCard, fadeIn, Label, lerp, pop, Svg, WordCard } from "../_kit/Common";
import { backForth, hop, jerky, jitter, popIn, shake, sway, travel, tremble, wobble } from "../_kit/Motion";
import { Floor, Picture, Wall } from "../_kit/Decor";
import { CanopyTop, Canoe, Flies, GasCan, Hoatzin, Hut, JungleRain, LeafCluster, Rainforest, RiverScene, StationHouse, Stream, TreeTrunk, Butterfly } from "../_kit/Jungle";
import { Electra, Helicopter, LightPlane, SeatRowBack, SeatRowFront, Terminal } from "../_kit/Air";
import { Candles, DaySky, HospitalRoom, InjuryTags, RadioRoom, Vignette, WaterChain } from "./sets";
import { ArmCloseUp, Bat, Dog, Forest, loc, Man, Memory, Sandal, SeatGroup, SweetsBag } from "./parts";
import { C } from "./cast";
import { S, Shot } from "./time";

const EMPTY = { c: "juliane" as const, empty: true };
/** Character lying on the ground (rotated around the feet). */
const Lying: React.FC<{ x: number; y: number; c: keyof typeof C; f: number; expr?: any; s?: number; flip?: boolean }> = ({ x, y, c, f, expr = "sad", s = 1, flip }) => (
  <g transform={`translate(${x},${y}) rotate(${flip ? 90 : -90})`}><Man c={c} x={0} y={0} s={s} frame={f} expr={expr} shadow={false} /></g>
);
/** Water covering a character from `wy` down (for wading / swimming). */
const WaterOver: React.FC<{ f: number; wy: number; x0?: number; x1?: number }> = ({ f, wy, x0 = -400, x1 = 2320 }) => (
  <g>
    <path d={`M${x0},${wy} ${Array.from({ length: 30 }, (_, i) => `Q${x0 + i * 100 + 50},${wy + Math.sin(f / 6 + i) * 8} ${x0 + (i + 1) * 100},${wy}`).join(" ")} L${x1},1500 L${x0},1500 Z`} fill="#6f8f7a" opacity={0.92} stroke={INK} strokeWidth={4} />
    <g stroke="#e8f2ea" strokeWidth={3} opacity={0.7} fill="none">{Array.from({ length: 14 }, (_, i) => { const x = ((i * 233 + f * 3) % 2600) - 340; return <path key={i} d={`M${x},${wy + 40 + (i % 4) * 50} q20,-6 40,0 q20,6 40,0`} />; })}</g>
  </g>
);
const DayLabel: React.FC<{ f: number; text: string; at?: number }> = ({ f, text, at = 2 }) => {
  const p = popIn(f, at, 12);
  return p.s ? <g transform={`translate(960,330) scale(${p.s * p.sx},${p.s * p.sy})`}><Big f={f} at={0} x={0} y={0} text={text} size={120} color="#f2c94c" /></g> : null;
};

export const SHOTS_B: Shot[] = [
  // ============================================================ 5. WAKING UP ALONE
  S("5_1", undefined, ({ f, d }) => {
    const drip = (f % 40) / 40;
    return (
      <Forest f={f} d={d} seed={20} dim={0.25} z0={1.25} z1={1.15} cx={900} cy={760}>
        <Lying x={760} y={990} c="julianeJ" f={f} expr={f > 30 ? "worried" : "calm"} s={0.95} />
        <SeatGroup x={980} y={990} s={0.75} rot={-160} f={f} people={[EMPTY, EMPTY, EMPTY]} belts={[false, false, false]} />
        <circle cx={700} cy={500 + drip * 420} r={6} fill="#cfe6f0" opacity={1 - drip * 0.3} />
      </Forest>
    );
  }),
  S("5_2", undefined, ({ f, d }) => (
    <Forest f={f} d={d} seed={20} dim={0.3} z0={1.0} z1={1.15} cx={1060} cy={700}>
      <SeatGroup x={1150} y={990} s={0.85} rot={8} f={f} people={[EMPTY, EMPTY, EMPTY]} belts={[false, false, false]} />
      <Man c="julianeJ" x={700} y={995} s={1.0} frame={f} seed={3} expr="sad" look_dir={0.8} lh={[-30, -150]} rh={[40, -160]} />
    </Forest>
  )),
  S("5_3", undefined, ({ f, d, at }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.04} cy={560}>
      <Man c="julianeJ" x={960} y={990} s={1.6} frame={f} seed={3} expr="pain" lh={loc(960, 990, 1.6 * 0.95, 900, 640)} rh={[30, -160]} />
      <InjuryTags f={f} cx={960} cy={990} s={1.6 * 0.95} ats={[at("5_3", "collarbone"), at("5_3", "cut"), at("5_3", "swollen"), at("5_3", "concussion")]} />
    </Cam></Svg>
  )),
  S("5_4", undefined, ({ f, d, at }) => {
    const ty = lerp(560, 860, ease(clamp(f / (d * 0.8))));
    return (
      <Forest f={f} d={d} seed={21} z0={1.6} z1={1.7} cx={960} cy={ty}>
        <Man c="julianeJ" x={960} y={990} s={1.0} frame={f} seed={3} expr="worried" pose={{ la: [12, -8], ra: [12, -8], ll: 14, rl: 14 }} />
        {/* bare left foot over the shoe */}
        <ellipse cx={960 - 33} cy={990 + 2} rx={16} ry={9} fill="#fdf0e2" stroke={INK} strokeWidth={3} />
        <Label f={f} at={at("5_4", "sandal")} x={1180} y={940} text="1 sandal" size={46} />
        <Label f={f} at={at("5_4", "dress")} x={740} y={760} text="Short dress" size={46} />
      </Forest>
    );
  }),
  S("5_5", undefined, ({ f, d, at }) => (
    <Forest f={f} d={d} seed={22} z0={1.0} z1={1.08} cy={640}>
      <Man c="julianeJ" x={820} y={990} s={1.1} frame={f} seed={3} expr="suspicious" lean={6} pose={{ la: [60, 40], ra: [60, 40] }} look_dir={0.4} />
      <g transform={`translate(1250,${1010}) rotate(14)`} stroke={INK} strokeWidth={4}><circle cx={-24} cy={0} r={22} fill="none" /><circle cx={24} cy={0} r={22} fill="none" /><line x1={-2} y1={0} x2={2} y2={0} /><path d="M-36,-14 L-20,10 M26,-16 L14,6" strokeWidth={2.5} /></g>
      <Label f={f} at={at("5_5", "glasses")} x={1250} y={880} text="No glasses" size={50} />
    </Forest>
  )),
  S("5_6", undefined, ({ f, d, at }) => {
    const p = popIn(f, at("5_6", "sweets") - 4, 12);
    return (
      <Forest f={f} d={d} seed={23} z0={1.5} z1={1.6} cx={960} cy={700}>
        <Man c="julianeJ" x={960} y={1060} s={1.0} frame={f} seed={3} expr="worried" lh={[-40, -140]} rh={[40, -140]} />
        <g transform={`translate(960,${1060 - 140 * 0.95 + 20}) scale(${0.5 + p.s * 0.4})`}><SweetsBag x={0} y={0} s={1} n={6} rot={wobble(f, at("5_6", "sweets"), 6)} /></g>
        <Label f={f} at={at("5_6", "food")} x={960} y={420} text="Food supply" size={46} />
      </Forest>
    );
  }),
  S("5_7", undefined, ({ f, at }) => {
    const items = ["Knife", "Compass", "Water", "Map", "Matches"];
    const right = pop(f, 18, 10);
    return (
      <Svg bg="#1a2a1e">
        <g transform="translate(520,520)">
          <rect x={-360} y={-320} width={720} height={640} rx={30} fill="#2f4a36" stroke={INK} strokeWidth={6} />
          <text x={0} y={-240} textAnchor="middle" fontFamily="HSerif" fontSize={56} fill="#fff">Survival kit</text>
          {items.map((t, i) => <g key={t} transform={`scale(${pop(f, 2 + i * 3)})`}><text x={-200} y={-140 + i * 90} fontFamily="HSans" fontSize={50} fill="#e8f2ea">{t}</text><path d={`M160,${-156 + i * 90} l20,22 l40,-44`} stroke="#3fae5a" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>)}
        </g>
        <g transform={`translate(1400,520) scale(${right})`}>
          <rect x={-360} y={-320} width={720} height={640} rx={30} fill="#4a2f2a" stroke={INK} strokeWidth={6} />
          <text x={0} y={-240} textAnchor="middle" fontFamily="HSerif" fontSize={56} fill="#fff">Juliane's kit</text>
          <SweetsBag x={0} y={140} s={2} n={6} rot={wobble(f, 22, 6)} />
        </g>
        <Big f={f} at={at("5_7", "ideal")} x={1400} y={960} text="not ideal" size={70} font="HHand" color="#f2c94c" />
      </Svg>
    );
  }),
  S("5_8", undefined, ({ f, d, at }) => {
    const kneel = clamp((f - 10) / 14);
    return (
      <Forest f={f} d={d} seed={24} z0={1.15} z1={1.25} cx={960} cy={800}>
        <Stream f={f} y={960} h={90} col="#7a9a84" />
        <Man c="julianeJ" x={820} y={950} s={1.0} frame={f} seed={3} expr={kneel > 0.5 ? "happy" : "calm"} lean={kneel * 28} squash={[1, 1 - kneel * 0.15]} rh={kneel > 0.3 ? loc(820, 950, 0.95, 960, 975) : undefined} />
        {kneel > 0.8 ? <g stroke="#e8f2ea" strokeWidth={3} fill="none">{[0, 1].map((k) => { const t = ((f + k * 12) % 24) / 24; return <ellipse key={k} cx={962} cy={985} rx={10 + t * 40} ry={4 + t * 10} opacity={1 - t} />; })}</g> : null}
        <Label f={f} at={at("5_8", "stream")} x={960} y={420} text="A tiny stream" size={56} />
      </Forest>
    );
  }),
  S("5_9", undefined, ({ f, d }) => (
    <Forest f={f} d={d} seed={24} z0={1.0} z1={1.05} cx={960} cy={600} over={
      <Memory id="mem59" x={1260} y={360} w={640} h={400} f={f} at={6} tail={[-260, 320]}>
        <Rainforest f={f} floorY={340} seed={3} rays={false} />
        <g transform="scale(0.5)"><Stream f={f} y={720} h={120} /><Man c="hans" x={500} y={740} s={0.9} frame={f} seed={2} pose="pointR" expr="happy" talk={f % 40 < 24} /><Man c="julianeKid" x={860} y={750} s={0.9} frame={f} seed={6} expr="calm" look_dir={-0.5} /></g>
      </Memory>
    }>
      <Stream f={f} y={960} h={90} col="#7a9a84" />
      <Man c="julianeJ" x={700} y={950} s={1.0} frame={f} seed={3} expr="calm" look_dir={0.6} lh={[-30, -150]} rh={loc(700, 950, 0.95, 700 + 6, 950 - 230)} />
    </Forest>
  )),
  S("5_10", undefined, ({ f, d }) => (
    <Svg bg="#a8845a"><Cam f={f} dur={d} z0={1.0} z1={1.06} cy={560}>
      <RadioRoom f={f} />
      <Board f={f} at={2} text="Follow the water" x={960} y={330} w={1000} />
      <Man c="hansHome" x={1380} y={1000} s={1.0} frame={f} seed={2} expr="happy" pose="pointL" talk={f % 40 < 24} />
      <Man c="julianeKid" x={560} y={1010} s={1.0} frame={f} seed={6} expr="happy" look_dir={0.3} />
    </Cam><Vignette o={0.35} /></Svg>
  )),
  S("5_11", undefined, ({ f, at }) => (
    <Svg bg="#1f3a26">
      <WaterChain f={f} ats={[at("5_11", "Small"), at("5_11", "bigger"), at("5_12", "rivers"), at("5_13", "people")]} />
    </Svg>
  )),
  S("5_14", undefined, ({ f, d }) => {
    const x = lerp(400, 1300, clamp(f / d));
    return (
      <Forest f={f} d={d} seed={25} cx={x + 100} cy={640} z0={1.15} z1={1.15}>
        <Stream f={f} y={970} h={110} col="#7a9a84" />
        <Man c="julianeJ" x={x} y={960} s={1.0} frame={f} seed={3} pose="walk" expr="calm" />
      </Forest>
    );
  }),
  S("5_15", undefined, ({ f, d, at }) => {
    const t = clamp(f / d);
    const x = lerp(500, 1300, t), y = lerp(640, 920, t);
    return (
      <Svg bg="#2c5a2b"><Cam f={f} dur={d} cx={x} cy={y - 100} z0={1.1} z1={1.1}>
        <Rainforest f={f} floorY={1400} seed={26} ground={false} />
        <path d="M-400,560 L2320,1060 L2320,1500 L-400,1500 Z" fill="#5c4a30" stroke={INK} strokeWidth={4} />
        <path d="M-400,600 L2320,1100 L2320,1500 L-400,1500 Z" fill="#4a3b26" />
        {Array.from({ length: 30 }, (_, i) => { const xx = -300 + i * 90; const yy = 560 + (xx + 400) * (500 / 2720) + 20 + (i % 3) * 30; return <path key={i} d={`M${xx},${yy} q12,-10 26,0 q-12,10 -26,0 Z`} fill={["#a0743a", "#7a5a2c", "#6b7a34"][i % 3]} stroke={INK} strokeWidth={1.5} />; })}
        <Man c="julianeJ" x={x} y={y} s={1.0} frame={f} seed={3} pose="walk" lean={-8} expr="worried" lh={[-80, -120]} />
      </Cam><Vignette /><Big f={f} at={at("5_15", "Downhill")} x={1420} y={330} text="Downhill" size={100} /></Svg>
    );
  }),
  S("5_16", undefined, ({ f, d, at }) => {
    const x = lerp(600, 1100, clamp(f / d));
    return (
      <Forest f={f} d={d} seed={27} cx={x + 100} cy={700} z0={1.2} z1={1.2}>
        <Stream f={f} y={900} h={220} col="#7a9a84" flow={1.5} />
        <Man c="julianeJ" x={x} y={1060} s={1.0} frame={f} seed={3} pose="walk" expr="calm" />
        <WaterOver f={f} wy={1010} />
        <Big f={f} at={at("5_16", "Downstream")} x={x + 150} y={500} text="Downstream  →" size={90} />
      </Forest>
    );
  }),

  // ============================================================ 6. ELEVEN DAYS
  S("6_1", undefined, ({ f, d }) => {
    const x = lerp(400, 1200, clamp(f / d));
    return (
      <Forest f={f} d={d} seed={30} cx={x + 100} cy={680} z0={1.1} z1={1.1}>
        <Stream f={f} y={900} h={200} col="#7a9a84" />
        <Man c="julianeJ" x={x} y={890} s={1.0} frame={f} seed={3} pose="walk" expr="calm" />
      </Forest>
    );
  }),
  S("6_1", "swam", ({ f, d }) => {
    const x = lerp(500, 1100, clamp(f / d));
    const st = backForth(f, 26, 0, 0.5);
    return (
      <Forest f={f} d={d} seed={32} cx={x} cy={760} z0={1.3} z1={1.3}>
        <Stream f={f} y={860} h={300} col="#6f8f7a" flow={1.8} />
        <g transform={`translate(${x},${985}) rotate(80)`}><Man c="julianeJ" x={0} y={0} s={1.0} frame={f} seed={3} expr="worried" shadow={false} pose={{ la: [150 + st * 30, 10], ra: [150 - st * 30, 10] }} /></g>
        <WaterOver f={f} wy={950} />
        {[0, 1].map((k) => { const t = ((f + k * 13) % 26) / 26; return <ellipse key={k} cx={x + 200} cy={950} rx={20 + t * 40} ry={6} fill="none" stroke="#fff" strokeWidth={3} opacity={1 - t} />; })}
      </Forest>
    );
  }),
  S("6_2", undefined, ({ f, d, at }) => (
    <Svg bg="#2c4a30"><Cam f={f} dur={d} z0={1.0} z1={1.05}>
      {/* cross-section of the stream */}
      <rect x={-400} y={-300} width={2720} height={700} fill="#9fc6a8" />
      {Array.from({ length: 10 }, (_, i) => <LeafCluster key={i} x={-100 + i * 230} y={260} r={120} seed={i} f={f} sway={2} />)}
      <path d="M-400,420 L300,440 Q500,470 600,560 Q960,860 1320,560 Q1420,470 1620,440 L2320,420 L2320,1500 L-400,1500 Z" fill="#6b5232" stroke={INK} strokeWidth={5} />
      <path d="M300,470 Q500,480 600,560 Q960,860 1320,560 Q1420,480 1620,470 Z" fill="#6f8f7a" stroke={INK} strokeWidth={4} />
      <path d="M380,474 Q500,480 560,520 L380,520 Z M1540,474 Q1420,480 1360,520 L1540,520 Z" fill="#a8c4a8" />
      {/* current arrows */}
      {[0, 1, 2].map((i) => { const t = ((f * 2 + i * 40) % 120) / 120; return <path key={i} d={`M${760 + t * 400},${600 + i * 50} l60,0 m-20,-16 l20,16 l-20,16`} stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" opacity={Math.sin(t * Math.PI)} />; })}
      <g transform={`translate(${960 + Math.sin(f / 20) * 30},545) rotate(84)`}><Man c="julianeJ" x={0} y={0} s={0.7} frame={f} seed={3} expr="calm" shadow={false} pose={{ la: [100, 0], ra: [100, 0] }} /></g>
      <path d={`M-400,520 L2320,520`} stroke="#e8f2ea" strokeWidth={3} strokeDasharray="20 16" opacity={0.6} />
    </Cam>
      <Label f={f} at={at("6_2", "middle")} x={960} y={880} text="Middle of the current" size={54} />
      <Label f={f} at={at("6_2", "shallow")} x={420} y={700} text="Shallow pools" size={40} rot={-4} />
      <Label f={f} at={at("6_2", "shallow") + 4} x={1500} y={700} text="Shallow pools" size={40} rot={4} />
    </Svg>
  )),
  S("6_3", undefined, ({ f, d, at }) => (
    <Forest f={f} d={d} seed={33} z0={1.0} z1={1.08} cy={520}>
      <Helicopter x={lerp(-200, 2100, clamp(f / (d + 30)))} y={140} s={0.45} f={f} />
      <LightPlane x={lerp(2100, -200, clamp((f - 20) / (d + 40)))} y={70} s={0.35} f={f} flip />
      <LeafCluster x={960} y={120} r={260} seed={9} f={f} sway={4} />
      <g stroke="#fff" strokeWidth={4} fill="none" opacity={0.8}>{[0, 1, 2].map((k) => { const t = ((f + k * 10) % 30) / 30; return <path key={k} d={`M${900 - t * 60},${380 + t * 30} q60,-40 120,0`} opacity={1 - t} />; })}</g>
      <Man c="julianeJ" x={960} y={960} s={1.0} frame={f} seed={3} expr="surprised" lh={[-40, -170]} rh={[40, -170]} />
      <Label f={f} at={at("6_3", "helicopters")} x={1400} y={520} text="Search planes" size={50} />
    </Forest>
  )),
  S("6_4", undefined, ({ f, d }) => {
    const w = backForth(f, 10);
    const h = hop(f, 10, 50, 14), h2 = hop(f, 34, 50, 14);
    return (
      <Forest f={f} d={d} seed={33} z0={1.2} z1={1.3} cy={700}>
        <Man c="julianeJ" x={960} y={960 + h.y + h2.y} squash={[h.sx * h2.sx, h.sy * h2.sy]} s={1.0} frame={f} seed={3} expr="worried" talk pose={{ la: [160 + w * 14, 10], ra: [160 - w * 14, 10] }} />
      </Forest>
    );
  }),
  S("6_5", undefined, ({ f, d, at }) => (
    <Svg bg="#2c5a2b">
      <CanopyTop f={f} zoom={0.9} spin={0} cx={960 + f * 0.6} />
      <g opacity={0.35}><ellipse cx={lerp(300, 1600, clamp(f / d))} cy={620} rx={90} ry={36} fill="#000" /></g>
      <Helicopter x={lerp(300, 1600, clamp(f / d))} y={330} s={0.6} f={f} />
      <Vignette o={0.4} />
      <Big f={f} at={at("6_5", "see")} x={960} y={860} text="?" size={160} color="#fff" />
    </Svg>
  )),
  S("6_6", undefined, ({ f, d }) => (
    <Forest f={f} d={d} seed={34} z0={1.0} z1={1.06} cx={1000} cy={640} over={<DayLabel f={f} text="Day 4" />}>
      <g opacity={0.95}><SeatRowBack x={1300} y={980} s={0.6} rot={-12} /><SeatRowFront x={1300} y={980} s={0.6} rot={-12} belts={[true, true, true]} /></g>
      <path d="M1100,990 Q1300,960 1500,990 L1500,1010 L1100,1010 Z" fill="#3a2a18" />
      <Man c="julianeJ" x={travel(f, 8, 40, 300, 620)} y={980} s={1.0} frame={f} seed={3} pose={f < 48 && f > 8 ? "walk" : "stand"} expr="worried" />
    </Forest>
  )),
  S("6_7", undefined, ({ f, d }) => (
    <Forest f={f} d={d} seed={34} dim={0.35} z0={1.0} z1={1.04} cx={1100} cy={700} front={false}>
      {/* seen from behind and far: only the seat backs */}
      <g transform="translate(1300,980) rotate(-12) scale(0.6)" stroke={INK} strokeWidth={4}>
        {[-150, 0, 150].map((sx) => <rect key={sx} x={sx - 66} y={-470} width={132} height={330} rx={26} fill="#8a4a1e" />)}
        <rect x={-235} y={-150} width={470} height={150} rx={14} fill="#5a3010" />
      </g>
      <Man c="julianeJ" x={620} y={980} s={1.0} frame={f} seed={3} expr="sad" pose="hug" />
    </Forest>
  )),
  S("6_8", undefined, ({ f, d }) => {
    const x = travel(f, 2, 30, 620, 860);
    const [jx] = jitter(f, 1.5, 4);
    const tip: [number, number] = [x + 200, 900 + Math.sin(f / 6) * 6];
    return (
      <Forest f={f} d={d} seed={34} dim={0.35} z0={1.05} z1={1.1} cx={1050} cy={700} front={false}>
        <g transform="translate(1300,980) rotate(-12) scale(0.6)" stroke={INK} strokeWidth={4}>
          {[-150, 0, 150].map((sx) => <rect key={sx} x={sx - 66} y={-470} width={132} height={330} rx={26} fill="#8a4a1e" />)}
          <rect x={-235} y={-150} width={470} height={150} rx={14} fill="#5a3010" />
        </g>
        <Man c="julianeJ" x={x + jx} y={980} s={1.0} frame={f} seed={3} expr="worried" lean={10} rh={loc(x + jx, 980, 0.95, x + 70, 840)} />
        <line x1={x + 70 + jx} y1={840} x2={tip[0]} y2={tip[1]} stroke="#7a5a2c" strokeWidth={9} strokeLinecap="round" />
      </Forest>
    );
  }),
  S("6_9", undefined, ({ f, d }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1.0} z1={1.08} cy={620}>
      <Man c="julianeJ" x={960} y={980} s={1.5} frame={f} seed={3} expr="sad" lh={loc(960, 980, 1.5 * 0.95, 920, 640)} rh={loc(960, 980, 1.5 * 0.95, 990, 650)} />
    </Cam></Svg>
  )),
  S("6_10", undefined, ({ f, d }) => {
    const sh = backForth(f, 10) * 14;
    return (
      <Forest f={f} d={d} seed={35} z0={1.5} z1={1.6} cx={960} cy={720}>
        <Man c="julianeJ" x={960} y={1060} s={1.0} frame={f} seed={3} expr="sad" rh={loc(960, 1060, 0.95, 1010 + sh, 760)} lh={loc(960, 1060, 0.95, 920, 860)} />
        <g transform={`translate(${1010 + sh},${760}) rotate(180)`}><SweetsBag x={0} y={0} s={0.7} n={0} /></g>
        <ellipse cx={920} cy={866} rx={26} ry={10} fill="#fdf0e2" stroke={INK} strokeWidth={3} />
        <Big f={f} at={20} x={1300} y={560} text="0 sweets" size={60} font="HHand" color="#f2c94c" />
      </Forest>
    );
  }),
  S("6_11", undefined, ({ f }) => (
    <Svg bg="#3a5a3a">
      <Rainforest f={f} floorY={1300} seed={36} ground={false} dim={0.3} />
      <ArmCloseUp f={f} clean={1} />
      <Flies x={760} y={560} f={f} n={7} r={90} />
    </Svg>
  )),
  S("6_12", undefined, ({ f, at }) => (
    <Svg bg="#3a5a3a">
      <Rainforest f={f} floorY={1300} seed={36} ground={false} dim={0.3} />
      <g transform={`translate(${960 * (1 - 1.15)},${640 * (1 - 1.15)}) scale(1.15)`}><ArmCloseUp f={f} clean={0} /></g>
      <Label f={f} at={at("6_12", "maggots")} x={960} y={300} text="Maggots" size={70} />
    </Svg>
  )),
  S("6_13", undefined, ({ f, d, at }) => (
    <Forest f={f} d={d} seed={37} z0={1.0} z1={1.06} cx={1000}>
      <path d="M1200,520 L1950,470" stroke="#6c5844" strokeWidth={22} strokeLinecap="round" />
      <Hoatzin x={1520} y={420} f={f} s={1.0} call flip />
      <Man c="julianeJ" x={760} y={980} s={1.05} frame={f} seed={3} expr={f > 10 ? "surprised" : "calm"} look_dir={f > 8 ? 1 : -0.5} lean={wobble(f, 8, 5)} />
      <Label f={f} at={at("6_13", "hoatzin")} x={1520} y={220} text="Hoatzin" size={60} />
    </Forest>
  )),
  S("6_14", undefined, ({ f, d }) => (
    <Forest f={f} d={d} seed={37} z0={1.0} z1={1.04} over={
      <Memory id="mem614" x={1250} y={380} w={660} h={420} f={f} at={4} tail={[-280, 300]}>
        <RiverScene f={f} water={250} nearBank={false} />
        <g transform="scale(0.45)"><Hoatzin x={1000} y={300} f={f} s={1} call /><Man c="maria" x={500} y={900} s={1} frame={f} seed={4} pose="pointR" expr="happy" talk={f % 40 < 24} /></g>
      </Memory>
    }>
      <Man c="julianeJ" x={640} y={980} s={1.05} frame={f} seed={3} expr="calm" look_dir={0.7} />
    </Forest>
  )),
  S("6_15", undefined, ({ f, d, at }) => (
    <Svg bg="#9fc6d8"><Cam f={f} dur={d} z0={1.5} z1={1.0} cx={700} cy={760}>
      <RiverScene f={f} water={600} />
      <path d="M1700,480 L2100,440" stroke="#6c5844" strokeWidth={14} />
      <Hoatzin x={1820} y={420} f={f} s={0.5} call flip />
      <Hoatzin x={1980} y={404} f={f + 15} s={0.45} />
      <Man c="julianeJ" x={travel(f, 2, 30, 300, 560)} y={1010} s={0.9} frame={f} seed={3} pose={f < 32 ? "walk" : "stand"} expr={f > 30 ? "happy" : "worried"} />
    </Cam><Vignette o={0.35} /><Label f={f} at={at("6_15", "wide")} x={1200} y={280} text="A wide river" size={64} /></Svg>
  )),
  S("6_16", undefined, ({ f, d }) => {
    const t = clamp(f / d);
    const n = Math.min(9, 1 + Math.floor(t * 9));
    const x = lerp(260, 1660, t);
    const night = Math.sin(t * Math.PI * 9) < 0;
    return (
      <Svg bg={night ? "#1a2238" : "#7fb3da"}>
        <rect width={1920} height={1080} fill={night ? "#1a2238" : "#7fb3da"} />
        <g transform={`translate(${960 + Math.cos(t * Math.PI * 18) * 700},${360 - Math.abs(Math.sin(t * Math.PI * 9)) * 200})`}>{night ? <circle r={50} fill="#f4efe0" stroke={INK} strokeWidth={4} /> : <circle r={60} fill="#f7c948" stroke={INK} strokeWidth={4} />}</g>
        <rect x={-10} y={720} width={1940} height={400} fill={night ? "#1f3a26" : "#3f7a3a"} />
        <line x1={260} y1={760} x2={1660} y2={760} stroke="#fff" strokeWidth={8} />
        {Array.from({ length: 9 }, (_, i) => <g key={i}><line x1={260 + i * 175} y1={740} x2={260 + i * 175} y2={780} stroke="#fff" strokeWidth={6} /><text x={260 + i * 175} y={850} textAnchor="middle" fontFamily="HSans" fontSize={40} fill={i < n ? "#f2c94c" : "#9aa"}>Day {i + 1}</text></g>)}
        <Man c="julianeJ" x={x} y={740} s={0.75} frame={f} seed={3} pose="walk" expr="calm" />
      </Svg>
    );
  }),
  S("6_17", undefined, ({ f, d }) => {
    const x = lerp(500, 1300, clamp(f / d));
    return (
      <Svg bg="#9fc6d8"><Cam f={f} dur={d} cx={x} cy={760} z0={1.25} z1={1.25}>
        <RiverScene f={f} water={600} />
        <Man c="julianeJ" x={x} y={1010} s={1.0} frame={f} seed={3} pose="walk" expr="calm" />
        <WaterOver f={f} wy={985} />
        <JungleRain f={f} o={0.45} />
      </Cam><Vignette o={0.4} /></Svg>
    );
  }),

  // ============================================================ 7. THE HUT
  S("7_1", undefined, ({ f, d }) => (
    <Svg bg="#9fc6d8"><Cam f={f} dur={d} z0={1.0} z1={1.08} cx={900} cy={700}>
      <RiverScene f={f} water={600} />
      <Man c="julianeJ" x={760} y={1010} s={1.0} frame={f} seed={3} expr="surprised" pose="pointR" lean={wobble(f, 30, 4)} />
    </Cam><Vignette o={0.35} /><DayLabel f={f} text="Day 9" /></Svg>
  )),
  S("7_2", undefined, ({ f, d, at }) => {
    const p = popIn(f, 2, 12);
    return (
      <Svg bg="#9fc6d8"><Cam f={f} dur={d} z0={1.3} z1={1.4} cx={1200} cy={800}>
        <RiverScene f={f} water={600} />
        <g transform={`translate(1250,${960}) scale(${0.6 + 0.4 * p.s})`}><Canoe x={0} y={0} s={0.7} rot={sway(f, 1.5, 50)} /></g>
        <line x1={1500} y1={940} x2={1620} y2={880} stroke="#d8c49a" strokeWidth={5} /><rect x={1610} y={850} width={16} height={60} fill="#6c5844" stroke={INK} strokeWidth={3} />
      </Cam><Vignette o={0.35} /><Big f={f} at={at("7_2", "boat")} x={960} y={280} text="A boat!" size={100} /></Svg>
    );
  }),
  S("7_3", undefined, ({ f, d, at }) => (
    <Svg bg="#2c5a2b"><Cam f={f} dur={d} z0={1.25} z1={1.0} cx={lerp(400, 960, clamp(f / d))} cy={640}>
      <Rainforest f={f} floorY={960} seed={40} />
      <path d="M-200,1100 Q300,1000 600,980 T1200,960" fill="none" stroke="#a08458" strokeWidth={60} strokeLinecap="round" opacity={0.8} />
      <Hut x={1300} floorY={960} f={f} s={0.8} />
      <Man c="julianeJ" x={300} y={1040} s={0.9} frame={f} seed={3} expr="happy" pose="pointR" />
    </Cam><Vignette /><Label f={f} at={at("7_3", "hut")} x={1300} y={240} text="A hut" size={64} /></Svg>
  )),
  S("7_4", undefined, ({ f, d, at }) => {
    const p = popIn(f, at("7_4", "gasoline") - 4, 12);
    return (
      <Svg bg="#9fc6d8"><Cam f={f} dur={d} z0={1.6} z1={1.7} cx={1150} cy={880}>
        <RiverScene f={f} water={600} />
        <Canoe x={1000} y={960} s={0.7} rot={sway(f, 1.5, 50)} />
        <g transform={`translate(1360,${1000}) scale(${p.s * p.sx},${p.s * p.sy})`}><GasCan x={0} y={0} s={0.9} /></g>
      </Cam><Vignette o={0.35} /><Label f={f} at={at("7_4", "gasoline")} x={1300} y={300} text="Gasoline" size={70} /></Svg>
    );
  }),
  S("7_5", undefined, ({ f, d }) => (
    <Svg bg="#2c5a2b"><Cam f={f} dur={d} z0={1.0} z1={1.05}>
      <Rainforest f={f} floorY={960} seed={41} dim={0.2} />
      <Man c="julianeJ" x={460} y={1020} s={1.0} frame={f} seed={3} expr="calm" look_dir={0.6} lh={[-30, -150]} rh={loc(460, 1020, 0.95, 466, 1020 - 230)} />
    </Cam>
      <Memory id="mem75" x={1180} y={480} w={860} h={560} f={f} at={4} tail={[-400, 420]}>
        <rect width={860} height={560} fill="#a8c48a" />
        <g transform="scale(0.55)"><StationHouse x={1200} floorY={900} f={f} s={0.7} /><rect x={-10} y={890} width={1600} height={200} fill="#6b8a4a" />
          <Dog x={700} y={960} f={f} s={1.4} />
          <Man c="hans" x={360} y={960} s={1.1} frame={f} seed={2} expr="calm" lean={16} rh={loc(360, 960, 1.1 * 1.12, 540, 700)} lh={[-40, -150]} />
          <g transform="translate(560,690) rotate(70)"><GasCan x={0} y={0} s={0.8} /></g>
          {Array.from({ length: 5 }, (_, i) => { const t = ((f * 3 + i * 18) % 90) / 90; return <circle key={i} cx={620 + t * 20} cy={700 + t * 130} r={7} fill="#e8d890" stroke={INK} strokeWidth={2} />; })}
        </g>
      </Memory>
      <Vignette o={0.4} />
    </Svg>
  )),
  S("7_6", undefined, ({ f, d }) => {
    const pour = clamp((f - 6) / 14);
    const can: [number, number] = [1080, 640];
    return (
      <Svg bg="#2c5a2b"><Cam f={f} dur={d} z0={1.35} z1={1.45} cx={980} cy={700}>
        <Rainforest f={f} floorY={1000} seed={42} />
        <Hut x={1500} floorY={1000} f={f} s={0.7} />
        <Man c="julianeJ" x={900} y={1000} s={1.0} frame={f} seed={3} expr={pour > 0.5 ? "pain" : "worried"} rh={loc(900, 1000, 0.95, can[0] - 20, can[1] + 20)} lh={loc(900, 1000, 0.95, 820, 760)} />
        <g transform={`translate(${can[0]},${can[1]}) rotate(${-40 - pour * 60})`}><GasCan x={0} y={60} s={0.6} /></g>
        {pour > 0.4 ? Array.from({ length: 6 }, (_, i) => { const t = ((f * 3 + i * 15) % 90) / 90; return <circle key={i} cx={lerp(can[0] - 60, 830, t)} cy={lerp(can[1] - 20, 760, t) - Math.sin(t * Math.PI) * 30} r={7} fill="#e8d890" stroke={INK} strokeWidth={2} />; }) : null}
        <g fill={INK} opacity={jitter(f, 1, 2)[0] > 0 ? 0.9 : 0.6}>{pour > 0.6 ? <path d="M760,700 l-30,-20 M770,690 l-10,-34 M790,690 l10,-34" stroke={INK} strokeWidth={5} /> : null}</g>
      </Cam><Vignette /></Svg>
    );
  }),
  S("7_7", undefined, ({ f, d }) => (
    <Svg bg="#3a5a3a">
      <Rainforest f={f} floorY={1300} seed={36} ground={false} dim={0.3} />
      <ArmCloseUp f={f} clean={clamp(f / (d * 0.8))} gas={1} />
    </Svg>
  )),
  S("7_8", undefined, ({ f, at }) => {
    const n = Math.min(30, Math.max(0, Math.floor((f - 2) * 0.9)));
    return (
      <Svg bg="#111014">
        <g transform="translate(960,470)"><text x={0} y={60} textAnchor="middle" fontFamily="HSerif" fontSize={260} fill="#f2c94c" stroke={INK} strokeWidth={10} paintOrder="stroke">{n}</text></g>
        <g transform={`translate(${n >= 30 ? 960 : -1000},770) scale(${pop(f, 36, 9)})`}><text x={0} y={0} textAnchor="middle" fontFamily="HHand" fontSize={70} fill="#fff">maggots, about</text></g>
      </Svg>
    );
  }),
  S("7_9", undefined, ({ f, at }) => {
    const p = popIn(f, 2, 12);
    const p2 = popIn(f, at("7_9", "anywhere") - 2, 10);
    const [sx, sy] = shake(f, at("7_9", "anywhere"), 14, 16);
    return (
      <Svg bg="#2a1a1a">
        <g transform={`translate(${960 + sx},${520 + sy}) scale(${p.s * p.sx},${p.s * p.sy})`}>
          <rect x={-700} y={-260} width={1400} height={520} rx={40} fill="#fffdf4" stroke="#e63b2e" strokeWidth={30} />
          <rect x={-700} y={-260} width={1400} height={520} rx={40} fill="none" stroke={INK} strokeWidth={6} />
          <path d="M-560,-150 L-480,-10 L-640,-10 Z" fill="#f2c94c" stroke={INK} strokeWidth={6} /><text x={-560} y={-30} textAnchor="middle" fontFamily="HSans" fontSize={80} fill={INK}>!</text>
          <text x={80} y={-60} textAnchor="middle" fontFamily="HSerif" fontSize={84} fill={INK}>DO NOT TRY THIS</text>
          <text x={80} y={40} textAnchor="middle" fontFamily="HSerif" fontSize={84} fill={INK}>AT HOME</text>
          {p2.s ? <g transform={`translate(80,170) rotate(-4) scale(${p2.s * p2.sx},${p2.s * p2.sy})`}><text x={0} y={0} textAnchor="middle" fontFamily="HHand" fontSize={90} fill="#e63b2e">...or anywhere else.</text></g> : null}
        </g>
      </Svg>
    );
  }),
  S("7_10", undefined, ({ f, d }) => (
    <Svg bg="#2c3a3a"><Cam f={f} dur={d} z0={1.3} z1={1.4} cx={1300} cy={620}>
      <Rainforest f={f} floorY={960} seed={43} dim={0.35} rays={false} />
      <Hut x={1300} floorY={960} f={f} s={0.9} inside={<g transform="translate(-60,-160)"><Lying x={0} y={0} c="julianeJ" f={f} expr="calm" s={0.6} /></g>} />
      <JungleRain f={f} o={0.6} />
    </Cam><Vignette o={0.6} /></Svg>
  )),
  S("7_11", undefined, ({ f, d }) => {
    const sit = clamp((f - 8) / 10);
    return (
      <Svg bg="#2c3a3a"><Cam f={f} dur={d} z0={1.5} z1={1.55} cx={1200} cy={600}>
        <Rainforest f={f} floorY={960} seed={43} dim={0.3} rays={false} />
        <Hut x={1300} floorY={960} f={f} s={0.9} inside={<g transform={`translate(-60,-160) rotate(${-90 + sit * 90})`}><Man c="julianeJ" x={0} y={0} s={0.6} frame={f} seed={3} expr={sit > 0.5 ? "surprised" : "calm"} shadow={false} /></g>} />
        <g stroke="#fff" strokeWidth={5} fill="none" opacity={0.85}>{[0, 1, 2].map((k) => { const t = ((f + k * 9) % 27) / 27; return <path key={k} d={`M${560 + t * 40},${700 - k * 10} q30,30 0,60`} opacity={1 - t} />; })}</g>
        <Big f={f} at={6} x={600} y={520} text="...!" size={90} font="HHand" />
      </Cam><Vignette o={0.5} /></Svg>
    );
  }),
  S("7_12", undefined, ({ f, d, at }) => {
    const arrive = (i: number) => travel(f, 2 + i * 5, 34, 100 + i * 140, 600 + i * 190);
    const surp = at("7_12", "found");
    return (
      <Svg bg="#2c5a2b"><Cam f={f} dur={d} z0={1.0} z1={1.06} cx={1000} cy={600}>
        <Rainforest f={f} floorY={980} seed={44} />
        <Hut x={1500} floorY={980} f={f} s={0.8} inside={<Man c="julianeJ" x={-80} y={-150} s={0.75} frame={f} seed={3} expr="worried" shadow={false} pose="sit" />} />
        {(["worker1", "worker2", "worker3"] as const).map((c, i) => {
          const h = hop(f, surp + i * 3, 40, 12);
          return <Man key={c} c={c} x={arrive(i)} y={1040 + h.y} squash={[h.sx, h.sy]} s={0.95} frame={f} seed={i + 5} pose={f < 36 + i * 5 ? "walk" : f > surp ? "scared" : "stand"} expr={f > surp ? "surprised" : "calm"} prop={i === 0 && f < surp ? { kind: "oar", hand: "R" } : undefined} />;
        })}
      </Cam><Vignette o={0.4} /><Label f={f} at={at("7_12", "workers")} x={600} y={260} text="Forest workers" size={60} /></Svg>
    );
  }),
  S("7_13", undefined, ({ f, d }) => (
    <Svg bg="#2c5a2b"><Cam f={f} dur={d} z0={1.0} z1={1.08} cy={620}>
      <Rainforest f={f} floorY={980} seed={44} />
      <Man c="worker1" x={560} y={1010} s={1.25} frame={f} seed={5} expr="surprised" pose="sign" prop={{ kind: "sign", text: "???", hand: "R", size: 0.8 }} />
      <Man c="worker2" x={960} y={1010} s={1.25} frame={f} seed={6} expr="surprised" lean={wobble(f, 4, 6)} pose="scared" />
      <Man c="worker3" x={1360} y={1010} s={1.25} frame={f} seed={7} expr="suspicious" pose="hips" />
    </Cam><Vignette o={0.45} /></Svg>
  )),
  S("7_14", undefined, ({ f, d, at }) => (
    <Svg bg="#2c5a2b"><Cam f={f} dur={d} z0={1.0} z1={1.05} cy={620}>
      <Rainforest f={f} floorY={980} seed={45} />
      <Man c="julianeJ" x={620} y={1010} s={1.1} frame={f} seed={3} expr="worried" talk pose={{ la: [40, 60], ra: [70, 30] }} />
      <Man c="worker1" x={1180} y={1010} s={1.1} frame={f} seed={5} flip expr="calm" />
      <Man c="worker2" x={1420} y={1010} s={1.0} frame={f} seed={6} flip expr="calm" />
      {/* speech bubble with pictures: plane, crash, girl */}
      <g transform={`translate(860,380) scale(${pop(f, 6, 10)})`} stroke={INK} strokeWidth={5}>
        <path d="M-300,-150 H300 Q340,-150 340,-110 V110 Q340,150 300,150 H-120 L-200,230 L-180,150 H-300 Q-340,150 -340,110 V-110 Q-340,-150 -300,-150 Z" fill="#fffdf4" />
        <g transform="translate(-170,0) scale(0.22)"><Electra x={0} y={0} f={0} /></g>
        <path d="M-10,-10 l60,0 m-20,-20 l20,20 l-20,20" stroke={INK} strokeWidth={8} fill="none" />
        <g transform="translate(180,40) scale(0.4)"><LeafCluster x={0} y={-60} r={130} /><path d="M-40,-260 l30,70 l-40,0 l40,90" stroke="#e63b2e" strokeWidth={14} fill="none" /></g>
      </g>
    </Cam><Vignette o={0.4} /><Label f={f} at={at("7_14", "Spanish")} x={960} y={880} text="In Spanish" size={52} /></Svg>
  )),
  S("7_15", undefined, ({ f, d, at }) => {
    const r = backForth(f, 40, 0, 0.6);
    return (
      <Svg bg="#9fc6d8"><Cam f={f} dur={d} z0={1.0} z1={1.06} cy={680}>
        <RiverScene f={f * 2} water={560} nearBank={false} />
        <g transform={`translate(960,${830 + Math.sin(f / 10) * 6}) rotate(${sway(f, 1.5, 60)})`}>
          <Canoe x={0} y={0} s={1.0}>
            <Man c="worker1" x={-300} y={-40} s={0.75} frame={f} seed={5} expr="calm" lh={[80 + r * 40, -170]} rh={[110 + r * 40, -175]} shadow={false} />
            <Lying x={-60} y={-60} c="julianeJ" f={f} expr="calm" s={0.6} flip />
            <Man c="worker2" x={160} y={-40} s={0.7} frame={f} seed={6} expr="calm" shadow={false} />
            <Man c="worker3" x={320} y={-40} s={0.75} frame={f} seed={7} expr="calm" lh={[80 + r * 40, -170]} rh={[110 + r * 40, -175]} shadow={false} />
          </Canoe>
          {[-300 + 60, 320 + 60].map((ox, i) => <line key={i} x1={ox + r * 30} y1={-150} x2={ox - 40 + r * 70} y2={60} stroke="#a57c4f" strokeWidth={9} strokeLinecap="round" />)}
        </g>
        {[0, 1, 2].map((k) => { const t = ((f + k * 14) % 42) / 42; return <path key={k} d={`M${560 - t * 300},${870 + k * 12} q40,-8 80,0`} stroke="#fff" strokeWidth={4} fill="none" opacity={1 - t} />; })}
      </Cam><Vignette o={0.35} /><Label f={f} at={at("7_15", "eleven")} x={960} y={200} text="About 11 hours by canoe" size={58} /></Svg>
    );
  }),
  S("7_16", undefined, ({ f, d }) => (
    <Svg bg="#7fb3da"><Cam f={f} dur={d} z0={1.0} z1={1.05}>
      <DaySky f={f} />
      <g transform="translate(0,300)"><CanopyTop f={f} zoom={0.5} cx={960 + f} cy={700} /></g>
      <LightPlane x={lerp(200, 1700, clamp(f / d))} y={380} s={1.0} f={f} />
    </Cam><Vignette o={0.3} /></Svg>
  )),
  S("7_16", "hospital", ({ f, d, at }) => {
    const enter = travel(f, 0, 30, 1600, 1220);
    const hug = clamp((f - at("7_16", "father") - 4) / 12);
    return (
      <Svg bg="#cfe0d8"><Cam f={f} dur={d} z0={1.0} z1={1.08} cx={900} cy={640}>
        <HospitalRoom f={f} />
        <Man c="julianeJ" x={780} y={720} s={0.95} frame={f} seed={3} expr={hug > 0.3 ? "happy" : "calm"} pose="sit" shadow={false} rh={hug > 0 ? [lerp(30, 90, hug), -190] : undefined} />
        <Man c="nurse" x={300} y={1010} s={0.95} frame={f} seed={8} expr="happy" />
        <Man c="hansHome" x={lerp(enter, 1000, hug)} y={1010} s={1.0} frame={f} seed={2} expr={hug > 0.2 ? "happy" : "surprised"} pose={f < 30 ? "walk" : "hug"} lean={-hug * 14} />
      </Cam><Vignette o={0.3} /><Label f={f} at={at("7_16", "father")} x={960} y={220} text="Reunited" size={66} /></Svg>
    );
  }),

  // ============================================================ 8. AFTER
  S("8_1", undefined, ({ f }) => <WordCard f={f} text="11 DAYS" sub="alone in the jungle" color="#f2c94c" />),
  S("8_2", undefined, ({ f, at }) => (
    <Svg bg="#111014">
      {Array.from({ length: 92 }, (_, i) => {
        const x = 300 + (i % 23) * 60, y = 360 + Math.floor(i / 23) * 90;
        const me = i === 50;
        const o = fadeIn(f, i * 0.4, 6);
        return <g key={i} opacity={o}><circle cx={x} cy={y - 26} r={13} fill={me ? "#f2c94c" : "#6a6a72"} stroke={INK} strokeWidth={2} /><path d={`M${x - 14},${y + 20} Q${x},${y - 20} ${x + 14},${y + 20} Z`} fill={me ? "#f2c94c" : "#6a6a72"} stroke={INK} strokeWidth={2} /></g>;
      })}
      {f >= 0 ? <circle cx={300 + (50 % 23) * 60} cy={360 + 2 * 90 - 10} r={40 + Math.sin(f / 5) * 4} fill="none" stroke="#f2c94c" strokeWidth={5} opacity={fadeIn(f, at("8_2", "only"), 8)} /> : null}
      <Label f={f} at={at("8_2", "only")} x={960} y={820} text="1 survivor of 92" size={64} />
    </Svg>
  )),
  S("8_3", undefined, ({ f, at }) => (
    <Svg bg="#0e0c14"><Candles f={f} n={14} y={760} />
      <Label f={f} at={at("8_3", "fourteen")} x={960} y={300} text="Up to 14 survived the fall" size={56} />
    </Svg>
  )),
  S("8_4", undefined, ({ f, d, at }) => (
    <Svg bg="#0e0c14"><Cam f={f} dur={d} z0={1.0} z1={1.06}>
      <g transform="translate(960,470)" stroke={INK} strokeWidth={6}>
        <rect x={-180} y={-230} width={360} height={420} fill="#c9a227" /><rect x={-150} y={-200} width={300} height={360} fill="#2a2433" />
        <g transform="translate(0,170) scale(0.9)"><Man c="maria" x={0} y={0} s={1} frame={0} seed={4} expr="calm" shadow={false} /></g>
      </g>
      {[-260, 260].map((x, i) => <g key={i} transform={`translate(${960 + x},760)`}><path d="M0,0 L-20,-90 M0,0 L0,-110 M0,0 L20,-90" stroke="#3f7a3a" strokeWidth={6} />{[[-20, -90], [0, -110], [20, -90]].map(([fx, fy], k) => <circle key={k} cx={fx} cy={fy} r={20} fill={["#f4efe0", "#eb6f92", "#f2c94c"][k]} stroke={INK} strokeWidth={3} />)}</g>)}
      <Candles f={f} n={4} y={860} />
    </Cam><Label f={f} at={at("8_4", "January")} x={960} y={130} text="January 12, 1972" size={56} /></Svg>
  )),
  S("8_5", undefined, ({ f, d, at }) => {
    const t = clamp((f - 10) / 50);
    return (
      <Svg bg="#cfd8e0"><Cam f={f} dur={d} z0={1.0} z1={1.05} cy={560}>
        <Wall base="#cfd8e0" stripe="#c6d0d8" motif="#bcc6d0" panel="#5a6a7a" dado={640} floorY={900} />
        <g transform="translate(1080,400)" stroke={INK} strokeWidth={5}>
          <rect x={-560} y={-300} width={1120} height={560} fill="#fffdf4" />
          <g transform="translate(260,-40) scale(0.6)"><g stroke={INK} strokeWidth={4}>{[0, 1, 2].map((i) => <circle key={i} cx={-120 + i * 120} cy={-20 + (i % 2) * 30} r={150} fill="#4b5468" />)}</g><path d="M-60,-40 l-40,120 l50,0 l-40,140" stroke="#f2c94c" strokeWidth={16} fill="none" /></g>
          <path d={`M-500,40 Q-200,${40 - 60} ${lerp(-500, 120, t)},${lerp(40, -20, t)}`} stroke="#e63b2e" strokeWidth={8} strokeDasharray="24 16" fill="none" />
          <g transform={`translate(${lerp(-500, 120, t)},${lerp(40, -20, t)}) scale(0.12)`}><Electra x={0} y={0} f={f} /></g>
          <g transform="translate(-380,-160)"><circle r={70} fill="#fff" /><line x1={0} y1={0} x2={0} y2={-50} strokeWidth={6} /><line x1={0} y1={0} x2={40} y2={10} strokeWidth={6} /></g>
          <text x={-380} y={-50} textAnchor="middle" fontFamily="HSans" fontSize={34} fill={INK} stroke="none">On schedule</text>
        </g>
        <Floor y={900} col="#8a8a86" dark="#7a7a76" />
        <Man c="investigator" x={360} y={1020} s={1.1} frame={f} seed={2} expr="suspicious" pose="pointR" talk={f % 40 < 24} />
      </Cam><Vignette o={0.3} /><Label f={f} at={at("8_5", "purpose")} x={1080} y={860} text="Into the storm, on purpose" size={52} /></Svg>
    );
  }),
  S("8_6", undefined, ({ f, d, at }) => {
    const hit = at("8_6", "permit");
    const p = popIn(f, hit - 2, 8);
    const [tx, ty, tr] = tremble(f, hit + 4, 14, 20);
    return (
      <Svg bg="#d9d2be"><g transform={`translate(${tx},${ty}) rotate(${tr} 960 540)`}><Cam f={f} dur={d} z0={1.05} z1={1.0} cx={600} cy={600}>
        <Terminal f={f} board={["LANSA  ---  CANCELLED", "LANSA  ---  CANCELLED", "LANSA  ---  CANCELLED", "LANSA  ---  CANCELLED"]} />
        <Man c="clerk" x={430} y={700} s={0.9} frame={f} seed={2} expr={f > hit ? "surprised" : "worried"} pose={f > hit ? "scared" : "stand"} />
      </Cam></g>
        {p.s ? <g transform={`translate(960,520) rotate(-12) scale(${p.s * p.sx},${p.s * p.sy})`}><rect x={-440} y={-110} width={880} height={220} rx={20} fill="none" stroke="#e63b2e" strokeWidth={18} /><text x={0} y={46} textAnchor="middle" fontFamily="HSerif" fontSize={130} fill="#e63b2e">GROUNDED</text></g> : null}
      </Svg>
    );
  }),
  S("8_7", undefined, ({ f }) => <WordCard f={f} text="A strange detail..." size={110} />),
  S("8_8", undefined, ({ f, d, at }) => (
    <Svg bg="#d9d2be"><Cam f={f} dur={d} z0={1.0} z1={1.06} cy={620}>
      <Terminal f={f} board={["LANSA 508  PUCALLPA  11:30", "FAUCETT  CUZCO  12:00", "APSA  IQUITOS  13:15", "LANSA  AREQUIPA  14:40"]} />
      <Man c="herzog" x={960} y={1010} s={1.15} frame={f} seed={2} expr="suspicious" rh={[60, -170]} prop={{ kind: "letter", hand: "R" }} />
      <Man c="clerk" x={430} y={700} s={0.9} frame={f} seed={2} expr="happy" />
    </Cam><Vignette o={0.3} />
      <Label f={f} at={at("8_8", "Herzog")} x={1360} y={380} text="Werner Herzog" size={64} />
      <Label f={f} at={at("8_8", "director")} x={1360} y={500} text="film director" size={44} />
    </Svg>
  )),
  S("8_9", undefined, ({ f, d, at }) => {
    const x = travel(f, 14, 40, 960, 1500);
    return (
      <Svg bg="#d9d2be"><Cam f={f} dur={d} z0={1.0} z1={1.04} cy={620}>
        <Terminal f={f} board={["LANSA 508  PUCALLPA  11:30", "FAUCETT  CUZCO  12:00", "APSA  IQUITOS  13:15", "LANSA  AREQUIPA  14:40"]} />
        <g transform={`translate(700,780) rotate(-8) scale(${pop(f, 4)})`} stroke={INK} strokeWidth={4}>
          <rect x={-150} y={-80} width={300} height={160} rx={10} fill="#fffdf4" /><text x={0} y={-20} textAnchor="middle" fontFamily="HSans" fontSize={36} fill={INK} stroke="none">LANSA 508</text><text x={0} y={30} textAnchor="middle" fontFamily="HSans" fontSize={26} fill={INK} stroke="none">HERZOG, W.</text>
          <path d="M-130,-60 L130,60 M130,-60 L-130,60" stroke="#e63b2e" strokeWidth={14} opacity={clamp((f - 8) / 6)} />
        </g>
        <Man c="herzog" x={x} y={1010} s={1.15} frame={f} seed={2} pose={f > 14 && f < 54 ? "walk" : "stand"} expr="calm" prop={{ kind: "bag", hand: "R" }} />
      </Cam><Vignette o={0.3} /><Label f={f} at={at("8_9", "change")} x={960} y={250} text="Change of plans" size={60} /></Svg>
    );
  }),
  S("8_10", undefined, ({ f, d, at }) => {
    const x = lerp(500, 900, clamp(f / d));
    return (
      <Forest f={f} d={d} seed={50} z0={1.0} z1={1.06} cx={960}>
        {/* old wreck piece, mossy */}
        <g transform="translate(1400,960) rotate(-8)" stroke={INK} strokeWidth={5}>
          <path d="M-260,0 L-240,-140 Q0,-170 240,-130 L260,0 Z" fill="#b8bcc0" />
          {Array.from({ length: 6 }, (_, i) => <rect key={i} x={-200 + i * 70} y={-110} width={30} height={40} rx={10} fill="#2a3a2a" strokeWidth={3} />)}
          <path d="M-260,0 Q-100,-60 60,-20 Q160,-70 260,0 Z" fill="#6f9a3e" />
        </g>
        <Man c="julianeOld" x={x} y={990} s={1.0} frame={f} seed={3} pose="walk" expr="calm" />
        <Man c="herzog" x={x - 240} y={990} s={1.0} frame={f} seed={2} expr="calm" lh={loc(x - 240, 990, 1.06, x - 300, 760)} rh={loc(x - 240, 990, 1.06, x - 180, 760)} />
        {/* film camera on his shoulder */}
        <g transform={`translate(${x - 240},${990 - 290})`} stroke={INK} strokeWidth={4}><rect x={-50} y={-40} width={110} height={70} rx={8} fill="#2a2a30" /><circle cx={-26} cy={-58} r={22} fill="#3a3a40" /><circle cx={24} cy={-58} r={22} fill="#3a3a40" /><rect x={60} y={-24} width={40} height={36} fill="#555" /></g>
        <Label f={f} at={at("8_10", "nineteen")} x={960} y={220} text="1998" size={70} />
        <Label f={f} at={at("8_10", "documentary")} x={960} y={330} text={"\"Wings of Hope\""} size={50} />
      </Forest>
    );
  }),
  S("8_11", undefined, ({ f }) => <WordCard f={f} text="And after?" size={130} />),
  S("8_12", undefined, ({ f, d }) => {
    const x = lerp(200, 900, clamp(f / d));
    return (
      <Forest f={f} d={d} seed={51} cx={x + 200} cy={640} z0={1.05} z1={1.05}>
        <Man c="julianeOld" x={x} y={980} s={1.0} frame={f} seed={3} pose="walk" expr="happy" prop={{ kind: "bag", hand: "R" }} />
        <Butterfly x={x + 160} y={640} f={f} />
      </Forest>
    );
  }),
  S("8_13", undefined, ({ f, d }) => (
    <Forest f={f} d={d} seed={51} z0={1.3} z1={1.4} cy={700}>
      <Man c="julianeOld" x={960} y={1000} s={1.1} frame={f} seed={3} expr="happy" pose="sign" prop={{ kind: "sign", text: "Yes, on purpose", hand: "R", size: 0.8 }} />
    </Forest>
  )),
  S("8_14", undefined, ({ f, d, at }) => (
    <Forest f={f} d={d} seed={52} z0={1.0} z1={1.05} cx={1000} front={false}>
      <StationHouse x={1350} floorY={910} f={f} s={0.85} />
      {[0, 1, 2, 3].map((i) => <Bat key={i} x={((f * (4 + i) + i * 400) % 2200) - 100} y={180 + i * 60 + Math.sin(f / 8 + i) * 30} f={f + i * 5} s={0.6 + (i % 2) * 0.2} />)}
      <Man c="julianeOld" x={640} y={990} s={1.05} frame={f} seed={3} expr="happy" prop={{ kind: "clipboard", hand: "R" }} rh={[40, -160]} talk={f % 50 < 30} />
      <Label f={f} at={at("8_14", "biologist")} x={520} y={360} text="Biologist" size={56} />
      <Label f={f} at={at("8_14", "bats")} x={960} y={300} text="Bats" size={56} />
      <Label f={f} at={at("8_14", "Panguana")} x={1350} y={200} text="Runs Panguana" size={56} />
    </Forest>
  )),
  S("8_15", undefined, ({ f, d }) => (
    <Svg bg="#3a4256"><Cam f={f} dur={d} z0={1.0} z1={1.05}>
      <DaySky f={f} top="#4f78a8" bot="#a8c6e0" />
      <g transform="translate(960,560) scale(0.5)"><SeatGroup x={0} y={200} rot={f * 2} f={f} people={[EMPTY, EMPTY, { c: "juliane", expr: "surprised", lh: [-79, -195], rh: [79, -195] }]} /></g>
    </Cam><Big f={f} at={4} x={960} y={200} text="So how?" size={100} /></Svg>
  )),
  S("8_16", undefined, ({ f }) => (
    <Svg bg="#1f3a26">
      <g transform={`translate(960,420) scale(${pop(f, 2, 10)}) rotate(${wobble(f, 12, 8)})`} stroke={INK} strokeWidth={6}>
        {[0, 90, 180, 270].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0,0 Q-90,-60 -50,-130 Q0,-150 0,-90 Q0,-150 50,-130 Q90,-60 0,0 Z" fill="#3fae5a" /></g>)}
        <path d="M0,0 Q30,120 10,200" fill="none" stroke="#2f7a3a" strokeWidth={14} />
      </g>
      <Big f={f} at={8} x={960} y={820} text="LUCK" size={150} color="#f2c94c" />
    </Svg>
  )),
  S("8_17", undefined, ({ f, d, at }) => (
    <Svg bg="#e8b070"><Cam f={f} dur={d} z0={1.0} z1={1.08} cy={620}>
      <Rainforest f={f} floorY={940} seed={53} />
      <rect x={-400} y={-300} width={2720} height={1700} fill="#f2a541" opacity={0.18} />
      <Stream f={f} y={960} h={110} col="#7a9a84" />
      <Man c="hans" x={620} y={960} s={1.0} frame={f} seed={2} expr="happy" pose="pointR" talk={f % 50 < 26} />
      <Man c="julianeKid" x={920} y={965} s={1.0} frame={f} seed={6} expr="happy" look_dir={-0.3} />
      <Man c="maria" x={1220} y={960} s={1.0} frame={f} seed={4} expr="happy" pose="pointL" />
      <Hoatzin x={1600} y={560} f={f} s={0.6} call={f % 50 < 20} flip />
    </Cam><Vignette o={0.35} /><Label f={f} at={at("8_17", "lessons")} x={960} y={220} text="Lessons from her parents" size={58} /></Svg>
  )),
  S("8_18", undefined, ({ f, at }) => (
    <EndCard f={f} look={C.juliane} likeAt={at("8_18", "like", 1)} subAt={at("8_18", "subscribe")} bg={<g opacity={0.35}><Rainforest f={f} floorY={1000} seed={54} /></g>} />
  )),
];
