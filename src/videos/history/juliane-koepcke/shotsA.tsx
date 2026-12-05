// Shots for chapters 1-4: hook, the jungle girl, the Christmas Eve flight, the storm and the fall.
import React from "react";
import { INK } from "../_kit/Stickman";
import { Big, Board, Cam, clamp, ease, fadeIn, Label, lerp, pop, Svg, WordCard } from "../_kit/Common";
import { backForth, hop, jerky, jitter, popIn, shake, sway, travel, tremble, wobble } from "../_kit/Motion";
import { MapScene } from "../_kit/MapScene";
import { Bookcase, Candle, Curtains, CurlyCord, Floor, FloorLamp, Handset, Picture, Plant, RotaryPhone, Rug, SideTable, Wall, Window } from "../_kit/Decor";
import { BigLeaf, CanopyTop, Fern, Hoatzin, LeafCluster, Rainforest, Snake, StationHouse, Stream, Butterfly } from "../_kit/Jungle";
import { Bolt, CabinWall, Electra, Fire, StormSky, Terminal } from "../_kit/Air";
import { DaySky, EiffelStack, LimaStreet, MapleSeed, RadioRoom, SchoolHall, Vignette } from "./sets";
import { Forest, loc, Man, SeatGroup, Toucan, WindLines } from "./parts";
import { S, Shot } from "./time";

// seat-local hand targets: both hands on the armrests
const GRIP = { lh: [-79, -195] as [number, number], rh: [79, -195] as [number, number] };
const J_SEAT = (expr: any = "worried", extra: object = {}) => ({ c: "juliane" as const, expr, ...GRIP, ...extra });
const EMPTY = { c: "juliane" as const, empty: true };

/** The seat row falling through the sky (Juliane alone at the window seat). */
const FallingRow: React.FC<{ f: number; x?: number; y?: number; s?: number; rot?: number; expr?: any }> = ({ f, x = 960, y = 700, s = 1, rot, expr = "surprised" }) => {
  const r = rot ?? Math.sin(f / 9) * 14 + f * 0.4;
  const [jx, jy] = jitter(f, 2.5, 3);
  return <SeatGroup x={x + jx} y={y + jy} s={s} rot={r} f={f} people={[EMPTY, EMPTY, J_SEAT(expr)]} />;
};

/** Cabin cutaway with a back row of passengers and the Koepcke row in front. */
const Cabin: React.FC<{ f: number; d: number; storm?: boolean; flash?: number; bins?: boolean; quake?: number; front?: React.ReactNode; z0?: number; z1?: number; cx?: number; cy?: number; scared?: boolean }> = ({ f, d, storm, flash = 0, bins, quake = 0, front, z0 = 1, z1 = 1.06, cx = 960, cy = 560, scared }) => {
  const j = (seed: number) => (quake ? jitter(f, quake, seed) : [0, 0]) as [number, number];
  const ex = scared ? "worried" : "calm";
  return (
    <Cam f={f} dur={d} cx={cx} cy={cy} z0={z0} z1={z1}>
      <CabinWall f={f} outside={storm ? "storm" : "sky"} flash={flash} binsOpen={bins} />
      <SeatGroup x={430} y={860} s={0.7} f={f} people={[{ c: "paxOld", expr: ex, jit: j(1), lh: [-30, -160], rh: [30, -160] }, { c: "paxLady", expr: ex, jit: j(2) }, { c: "paxBiz", expr: scared ? "surprised" : "suspicious", jit: j(3), lh: [-50, -170], rh: [50, -170] }]} col="#b8602a" />
      <SeatGroup x={1490} y={860} s={0.7} f={f} people={[{ c: "paxMum", expr: ex, jit: j(4), pose: "baby" }, { c: "paxKid", expr: scared ? "surprised" : "happy", jit: j(5) }, { c: "paxMan", expr: ex, jit: j(6) }]} col="#b8602a" />
      {front}
    </Cam>
  );
};

export const SHOTS_A: Shot[] = [
  // ============================================================ 1. HOOK
  S("1_1", undefined, ({ f, d, at }) => {
    const fl = f >= 6 && f < 12 ? 1 - (f - 6) / 6 : 0;
    return (
      <Svg bg="#1c2230"><Cam f={f} dur={d} z0={1.0} z1={1.12} cy={560}>
        <StormSky f={f} flash={fl} />
        <Bolt x1={1500} y1={-40} x2={1700} y2={560} seed={3} o={fl} />
        <WindLines f={f} />
        <FallingRow f={f} y={760 + f * 0.6} s={0.9} />
      </Cam><Vignette />
        <Label f={f} at={at("1_1", "Christmas")} x={960} y={190} text="Christmas Eve, 1971" size={64} />
      </Svg>
    );
  }),
  S("1_1", "fell", ({ f, d, at }) => (
    <Svg bg="#6a8ab0"><Cam f={f} dur={d} z0={1.15} z1={0.95} cy={500}>
      <DaySky f={f * 4} top="#4f78a8" bot="#a8c6e0" />
      <g opacity={0.9}><LeafCluster x={400} y={1260 - f * 2} r={200} seed={2} /><LeafCluster x={1500} y={1300 - f * 2} r={220} seed={5} /></g>
      <WindLines f={f} sp={60} />
      <FallingRow f={f} y={560} s={0.6} rot={f * 3} />
    </Cam>
      {(() => { const p = popIn(f, at("1_1", "three") - 2, 10); return p.s ? <g transform={`translate(1450,420) scale(${p.s * p.sx},${p.s * p.sy})`}><Big f={f} at={0} x={0} y={0} text="3 km" size={130} color="#f2c94c" /></g> : null; })()}
    </Svg>
  )),
  S("1_2", undefined, ({ f, d, at }) => {
    const [tx, ty, tr] = tremble(f, 0, 14, 8);
    const belt = at("1_2", "strapped");
    const glow = f > belt ? 0.5 + 0.5 * Math.sin((f - belt) / 3) : 0;
    return (
      <Svg bg="#3a4256"><g transform={`translate(${tx},${ty}) rotate(${tr} 960 540)`}><Cam f={f} dur={d} z0={1.7} z1={1.9} cx={1110} cy={600}>
        <StormSky f={f} rain={false} />
        <WindLines f={f} sp={70} />
        <SeatGroup x={960} y={820} s={1} rot={-6 + Math.sin(f / 6) * 3} f={f} people={[EMPTY, EMPTY, J_SEAT("surprised", { jit: jitter(f, 2, 2) })]} />
        <ellipse cx={1110} cy={665} rx={90} ry={26} fill="none" stroke="#f2c94c" strokeWidth={8} opacity={glow} transform={`rotate(${-6 + Math.sin(f / 6) * 3} 960 820)`} />
      </Cam></g><Vignette /><Label f={f} at={belt} x={960} y={880} text="Still strapped in" size={56} /></Svg>
    );
  }),
  S("1_3", undefined, ({ f, d, at }) => {
    const h = hop(f, at("1_3", "Kepka") + 4, 26, 14);
    return (
      <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.07} cy={600}>
        <Man c="juliane" x={960} y={950 + h.y} s={1.5} squash={[h.sx, h.sy]} frame={f} seed={2} expr="happy" pose={f > at("1_3", "Kepka") ? "wave" : "stand"} />
      </Cam>
        <Label f={f} at={at("1_3", "name")} x={960} y={190} text="JULIANE KOEPCKE" size={84} />
        <Label f={f} at={at("1_3", "Kepka") + 8} x={1450} y={520} text="17 years old" size={54} rot={3} />
        <Label f={f} at={at("1_3", "Kepka") + 14} x={480} y={560} text="Germany / Peru" size={46} rot={-3} />
      </Svg>
    );
  }),
  S("1_4", undefined, ({ f, at }) => (
    <MapScene f={f} keys={[{ at: 0, lon: -30, lat: 5, span: 260 }, { at: 34, lon: -62, lat: -12, span: 70 }, { at: 70, lon: -70, lat: -9, span: 34 }]}
      highlight={{ Peru: "#f2a541", Brazil: "#cfe3b0", Colombia: "#cfe3b0", Ecuador: "#e6dcb6", Bolivia: "#e6dcb6" }}
      markers={[{ lon: -65, lat: -5, label: "Amazon rainforest", at: at("1_4", "Amazon"), dy: -100, color: "#3fae5a" }, { lon: -75.5, lat: -10, label: "PERU", at: at("1_4", "Peru"), dy: 120, big: true }]}>
      {/* rainforest hatching over the Amazon basin */}
      <g opacity={fadeIn(f, at("1_4", "Amazon"), 12) * 0.5}>{Array.from({ length: 40 }, (_, i) => <circle key={i} cx={760 + (i % 8) * 70 + (Math.floor(i / 8) % 2) * 35} cy={380 + Math.floor(i / 8) * 60} r={20} fill="#3fae5a" />)}</g>
    </MapScene>
  )),
  S("1_5", undefined, ({ f, d, at }) => (
    <Forest f={f} d={d} seed={2} z0={1.05} z1={1.12} dim={0.15}
      over={<Label f={f} at={at("1_5", "only")} x={960} y={230} text="The only survivor" size={70} />}>
      <SeatGroup x={760} y={940} s={0.8} rot={-24} f={f} people={[EMPTY, EMPTY, EMPTY]} belts={[false, false, true]} />
      {[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${520 + i * 160},${880 - i * 30}) rotate(${i * 50})`}><path d="M0,0 l40,10 l-10,30 Z" fill="#d8dbe2" stroke={INK} strokeWidth={3} /></g>)}
      <Man c="julianeJ" x={1240} y={960} s={1.05} frame={f} seed={3} expr="sad" lh={[-30, -150]} rh={[30, -150]} look_dir={-0.6} />
    </Forest>
  )),
  S("1_6", undefined, ({ f, d }) => {
    const x = lerp(300, 1500, clamp(f / d));
    return (
      <Forest f={f} d={d} seed={4} cx={x + 100} cy={600} z0={1.1} z1={1.1}>
        <Stream f={f} y={960} h={120} />
        <Butterfly x={x + 200 + Math.sin(f / 10) * 40} y={600} f={f} />
        <Man c="julianeJ" x={x} y={940} s={1.0} frame={f} seed={3} pose="walk" expr="calm" />
      </Forest>
    );
  }),
  S("1_7", undefined, ({ f, d }) => (
    <Svg bg="#1c2230"><Cam f={f} dur={d} z0={1} z1={1.05}>
      <StormSky f={f} rain={false} />
      <WindLines f={f} o={0.3} />
      <FallingRow f={f} y={620 + f * 0.8} s={0.35} rot={f * 4} />
    </Cam><Vignette />
      {(() => { const p = popIn(f, 4, 12); return p.s ? <g transform={`translate(960,300) scale(${p.s * p.sx},${p.s * p.sy})`}><Big f={f} at={0} x={0} y={0} text="How do you survive that?" size={92} color="#fff" /></g> : null; })()}
    </Svg>
  )),
  S("1_8", undefined, ({ f, d, at }) => (
    <Forest f={f} d={d} seed={6} z0={1.08} z1={1.0} cy={600}>
      <Snake x={1500} y={990} f={f} s={0.7} />
      <Man c="julianeJ" x={900} y={960} s={1.15} frame={f} seed={3} expr="worried" look_dir={Math.sin(f / 14)} pose="sign" prop={{ kind: "sign", text: "Now what?", hand: "R", size: 0.9 }} />
    </Forest>
  )),

  // ============================================================ 2. THE JUNGLE GIRL
  S("2_1", undefined, ({ f, at }) => (
    <MapScene f={f} keys={[{ at: 0, lon: -75, lat: -9, span: 34 }, { at: 40, lon: -76.5, lat: -11.5, span: 14 }]}
      highlight={{ Peru: "#f2a541" }}
      markers={[{ lon: -77.04, lat: -12.05, label: "Lima", at: at("2_1", "Lima"), dy: -110, big: true }]}>
      <Label f={f} at={at("2_1", "nineteen")} x={1400} y={760} text="Born 1954" size={70} />
    </MapScene>
  )),
  S("2_2", undefined, ({ f, d, at }) => (
    <Svg bg="#d9cfb0"><Cam f={f} dur={d} cx={960} cy={600} z0={1.02} z1={1.1}>
      <Wall base="#d9cfb0" stripe="#d2c7a6" motif="#c9bd98" panel="#6b4a2e" dado={620} floorY={880} />
      <Bookcase x={140} floorY={880} />
      <Picture x={600} y={300} w={200} h={150} kind="landscape" frame="#6b4a2e" />
      {/* museum display case with butterflies + stuffed bird */}
      <g stroke={INK} strokeWidth={4}>
        <rect x={1380} y={240} width={360} height={240} fill="#efe6cf" /><rect x={1380} y={240} width={360} height={240} fill="none" strokeWidth={8} />
        {Array.from({ length: 6 }, (_, i) => <g key={i} transform={`translate(${1430 + (i % 3) * 120},${300 + Math.floor(i / 3) * 110})`}><path d="M0,0 q-30,-26 -32,4 q16,16 32,-4 Z M0,0 q30,-26 32,4 q-16,16 -32,-4 Z" fill={["#2f7fe0", "#d9a441", "#d22", "#3fae5a", "#9a5ab0", "#f2c94c"][i]} strokeWidth={2} /></g>)}
        <rect x={1460} y={600} width={200} height={280} fill="#8a6a48" /><rect x={1470} y={560} width={180} height={40} fill="#cfe6d8" opacity={0.7} />
      </g>
      <Toucan x={1560} y={520} f={f} s={0.8} />
      <Floor y={880} />
      <Rug x={900} y={980} w={900} h={140} />
      <Man c="hansHome" x={800} y={990} s={1.05} frame={f} seed={2} expr="happy" talk={f % 60 < 30} pose={{ la: [12, -8] }} rh={[60, -120]} />
      <Man c="maria" x={1080} y={990} s={1.05} frame={f} seed={4} expr="happy" pose="baby" prop={{ kind: "baby" }} />
    </Cam><Vignette o={0.35} />
      <Label f={f} at={at("2_2", "German")} x={960} y={200} text="German zoologists" size={66} />
    </Svg>
  )),
  S("2_3", undefined, ({ f, d, at }) => {
    const bx = 940, by = 980;
    return (
      <Forest f={f} d={d} seed={8} z0={1.0} z1={1.08} cx={1100}>
        <path d="M1200,520 L1900,480" stroke="#6c5844" strokeWidth={22} strokeLinecap="round" />
        <Toucan x={1480} y={432} f={f} s={1.0} flip />
        <Toucan x={1720} y={424} f={f + 20} s={0.8} flip />
        <Man c="maria" x={bx} y={by} s={1.15} frame={f} seed={4} expr="happy" look_dir={0.6} lh={[-14, -262]} rh={[34, -262]} />
        {/* binoculars at her eyes */}
        <g transform={`translate(${bx + 12 * 1.15 * 0.98},${by - 262 * 1.15 * 0.98})`} stroke={INK} strokeWidth={3.5}><rect x={-30} y={-14} width={26} height={30} rx={6} fill="#2a2a30" /><rect x={4} y={-14} width={26} height={30} rx={6} fill="#2a2a30" /><rect x={-6} y={-6} width={12} height={10} fill="#555" /></g>
        <Label f={f} at={at("2_3", "Maria")} x={940} y={330} text="Maria: birds" size={58} />
      </Forest>
    );
  }),
  S("2_4", undefined, ({ f, d, at }) => {
    const sw = backForth(f, 22, 0, 0.6);
    const hx = 700, hy = 990, hs = 1.0;
    const net: [number, number] = [hx + 90 + sw * 70, hy - 330 + Math.abs(sw) * 30];
    const tags = ["Beetles", "Frogs", "Fish", "Spiders", "Snakes", "Ants"];
    return (
      <Forest f={f} d={d} seed={9} z0={1.04} z1={1.0}>
        <Man c="hans" x={hx} y={hy} s={hs} frame={f} seed={2} expr="happy" rh={loc(hx, hy, hs * 1.12, net[0] - 30, net[1] + 120)} lh={[-50, -150]} />
        <line x1={net[0] - 30} y1={net[1] + 120} x2={net[0]} y2={net[1]} stroke="#8a6a44" strokeWidth={8} strokeLinecap="round" />
        <g transform={`translate(${net[0]},${net[1]}) rotate(${sw * 30})`}><ellipse cx={0} cy={-30} rx={44} ry={34} fill="#fff" opacity={0.5} stroke={INK} strokeWidth={4} /><path d="M-40,-20 Q0,60 40,-20" fill="#fff" opacity={0.4} stroke={INK} strokeWidth={2} /></g>
        <Butterfly x={net[0] + 80 - sw * 30} y={net[1] - 60} f={f} />
        {/* specimen jar in his other hand */}
        <g transform={`translate(${hx - 52},${hy - 150 * 1.12 + 10})`} stroke={INK} strokeWidth={3}><rect x={-20} y={-40} width={40} height={50} rx={6} fill="#cfe6d8" opacity={0.85} /><rect x={-22} y={-48} width={44} height={10} fill="#8a6a48" /><ellipse cx={0} cy={-12} rx={10} ry={7} fill="#3a5a2a" /></g>
        {tags.map((t, i) => <Label key={t} f={f} at={at("2_4", "everything") + i * 5} x={1150 + (i % 2) * 380} y={300 + Math.floor(i / 2) * 150} text={t} size={46} rot={(i % 3) - 1} />)}
      </Forest>
    );
  }),
  S("2_5", undefined, ({ f, at }) => (
    <MapScene f={f} keys={[{ at: 0, lon: -76.5, lat: -11.5, span: 14 }, { at: 40, lon: -75.8, lat: -10.8, span: 9 }]}
      highlight={{ Peru: "#f2a541" }}
      markers={[{ lon: -77.04, lat: -12.05, label: "Lima", at: 0, dy: 110 }, { lon: -74.95, lat: -9.6, label: "Panguana", at: at("2_5", "rainforest"), dy: -110, color: "#3fae5a", big: true }]}
      routes={[{ pts: [[-77.04, -12.05], [-76.2, -11.0], [-75.5, -10.2], [-74.95, -9.6]], at: at("2_5", "left"), dur: 40 }]}>
      <Label f={f} at={at("2_5", "fourteen")} x={560} y={300} text="1968, age 14" size={62} />
    </MapScene>
  )),
  S("2_5", "research", ({ f, d, at }) => {
    const x = travel(f, 4, 40, 300, 760);
    return (
      <Forest f={f} d={d} seed={10} z0={1.0} z1={1.06} cx={1000} front={false}>
        <StationHouse x={1260} floorY={900} f={f} s={0.95} sign="PANGUANA" />
        <Man c="hans" x={x - 160} y={990} s={0.95} frame={f} seed={2} pose={f < 44 ? "walk" : "stand"} expr="happy" prop={{ kind: "bag", hand: "R" }} />
        <Man c="maria" x={x} y={990} s={0.95} frame={f} seed={4} pose={f < 44 ? "walk" : "stand"} expr="happy" prop={{ kind: "book", hand: "R" }} />
        <Man c="julianeKid" x={x + 150} y={990} s={0.95} frame={f} seed={6} pose={f < 44 ? "walk" : "wave"} expr="happy" />
        <BigLeaf x={1980} y={1160} s={1.2} rot={-30} f={f} />
        <Label f={f} at={at("2_5", "Panguana")} x={960} y={200} text="Panguana research station" size={60} />
      </Forest>
    );
  }),
  S("2_6", undefined, ({ f, d }) => {
    const p = jerky(f, 0, d, 5);
    const cx = lerp(200, 1300, p);
    return (
      <Svg bg="#7fb3da"><Cam f={f} dur={d} z0={1.04} z1={1.0} cy={600}>
        <LimaStreet f={f * 0} />
        <g transform={`translate(${cx},${980})`} stroke={INK} strokeWidth={4} strokeLinejoin="round">
          <Man c="mate1" x={-30} y={-6} s={0.55} frame={f} seed={2} expr="worried" lh={[-40, -150]} rh={[40, -150]} shadow={false} />
          <Man c="teacher" x={60} y={-6} s={0.55} frame={f} seed={5} expr={Math.floor(f / 20) % 2 ? "surprised" : "worried"} pose="scared" shadow={false} />
          <path d="M-200,0 L-190,-60 L-110,-72 L-70,-130 L80,-130 L130,-72 L200,-60 L210,0 Z" fill="#d9534f" opacity={0.95} />
          <path d="M-60,-120 L70,-120 L110,-74 L-100,-74 Z" fill="#9fd0ea" opacity={0.6} />
          <circle cx={-120} cy={6} r={32} fill="#222" /><circle cx={140} cy={6} r={32} fill="#222" />
          <rect x={-40} y={-200} width={80} height={40} fill="#f2c94c" /><text x={0} y={-170} textAnchor="middle" fontFamily="HSans" fontSize={26} fill={INK} stroke="none">LEARNER</text>
        </g>
        {f % 30 < 8 ? <g fill="#777" opacity={0.7}><circle cx={cx - 240} cy={970} r={14} /><circle cx={cx - 270} cy={960} r={20} /></g> : null}
      </Cam><Vignette o={0.3} /></Svg>
    );
  }),
  S("2_7", undefined, ({ f, d, at }) => {
    const st = at("2_7", "step");
    const h = hop(f, st - 4, 40, 14);
    const back = f > st ? Math.min(60, (f - st) * 4) : 0;
    return (
      <Forest f={f} d={d} seed={11} z0={1.1} z1={1.18} cx={960} cy={720}>
        <Snake x={1080} y={995} f={f} s={0.9} />
        <Man c="julianeKid" x={840 - back} y={995 + h.y} s={1.1} squash={[h.sx, h.sy]} frame={f} seed={6} expr={f > st - 6 ? "surprised" : "calm"} pose={f > st ? "sign" : { la: [20, -10], ra: [30, -10], ll: 8, rl: 30 }} prop={f > st ? { kind: "sign", text: "No thank you", hand: "R", size: 0.85 } : undefined} />
      </Forest>
    );
  }),
  S("2_8", undefined, ({ f, d }) => (
    <Forest f={f} d={d} seed={12} z0={1.0} z1={1.07} cy={640}>
      <Stream f={f} y={930} h={150} />
      <Man c="hans" x={720} y={950} s={1.0} frame={f} seed={2} expr="happy" talk={f % 50 < 30} pose="pointR" lean={8} />
      <Man c="julianeKid" x={1100} y={960} s={1.0} frame={f} seed={6} expr="calm" look_dir={-0.4} prop={{ kind: "clipboard", hand: "R" }} rh={[30, -150]} />
      {/* footprints on the bank */}
      {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={400 + i * 70} cy={912 + (i % 2) * 14} rx={14} ry={7} fill="#3a2a18" opacity={0.6} />)}
    </Forest>
  )),
  S("2_9", undefined, ({ f, d }) => (
    <Forest f={f} d={d} seed={13} z0={1.06} z1={1.0} cx={1000}>
      <path d="M1250,560 L1950,520" stroke="#6c5844" strokeWidth={22} strokeLinecap="round" />
      <Hoatzin x={1560} y={470} f={f} s={0.9} call={f % 40 < 20} flip />
      <Man c="maria" x={760} y={980} s={1.05} frame={f} seed={4} expr="happy" pose="pointR" talk={f % 50 < 30} />
      <Man c="julianeKid" x={1040} y={985} s={1.0} frame={f} seed={6} expr="happy" look_dir={0.7} lh={[-14, -262]} rh={[34, -262]} />
      <g transform={`translate(${1040 + 12 * 0.78},${985 - 262 * 0.78})`} stroke={INK} strokeWidth={3}><rect x={-26} y={-12} width={22} height={26} rx={5} fill="#2a2a30" /><rect x={4} y={-12} width={22} height={26} rx={5} fill="#2a2a30" /></g>
    </Forest>
  )),
  S("2_10", undefined, ({ f, d }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.08} cy={620}>
      <Man c="hans" x={720} y={960} s={1.2} frame={f} seed={2} expr="calm" rh={loc(720, 960, 1.2 * 1.12, 900, 640)} />
      <Man c="julianeKid" x={960} y={970} s={1.2} frame={f} seed={6} expr="calm" />
      <Man c="maria" x={1200} y={960} s={1.2} frame={f} seed={4} expr="calm" lh={loc(1200, 960, 1.2 * 0.98, 1010, 660)} />
    </Cam></Svg>
  )),

  // ============================================================ 3. CHRISTMAS EVE FLIGHT
  S("3_1", undefined, ({ f, d, at }) => {
    const clap = backForth(f, 10) * 14;
    return (
      <Svg bg="#d9cfb0"><Cam f={f} dur={d} z0={1.0} z1={1.07} cy={620}>
        <SchoolHall f={f} />
        <Man c="teacher" x={1200} y={700} s={0.9} frame={f} seed={5} expr="happy" talk={f < 40} lh={loc(1200, 700, 0.9 * 1.02, 1080, 520)} />
        <Man c="julianeGrad" x={960} y={700} s={0.9} frame={f} seed={2} expr="happy" rh={loc(960, 700, 0.9 * 0.95, 1060, 520)} />
        <g transform="translate(1070,520) rotate(-10)" stroke={INK} strokeWidth={3}><rect x={-40} y={-12} width={80} height={24} rx={10} fill="#fffdf4" /><rect x={-6} y={-14} width={12} height={28} fill="#c8102e" /></g>
        {[[400, "mate1"], [1560, "mate2"], [220, "paxLady"], [1740, "paxMan"]].map(([x, c], i) => (
          <Man key={i} c={c as any} x={x as number} y={1040} s={0.85} frame={f} seed={i + 7} expr="happy" lh={[-10 + clap, -190]} rh={[10 - clap, -190]} />
        ))}
      </Cam><Vignette o={0.35} /><Label f={f} at={at("3_1", "December")} x={960} y={420} text="December 1971" size={58} /></Svg>
    );
  }),
  S("3_2", undefined, ({ f, d, at }) => <CalendarScene f={f} d={d} who="maria" mark={[19, 20]} markAt={at("3_2", "earlier")} />),
  S("3_3", undefined, ({ f, d, at }) => <CalendarScene f={f} d={d} who="juliane" mark={[23]} markAt={at("3_3", "graduation")} prev={[19, 20]} />),
  S("3_4", undefined, ({ f }) => <WordCard f={f} text="24 DEC 1971" sub="Christmas Eve" />),
  S("3_5", undefined, ({ f, d, at }) => {
    const pay = clamp((f - 30) / 20);
    return (
      <Svg bg="#d9d2be"><Cam f={f} dur={d} z0={1.0} z1={1.06} cy={620}>
        <Terminal f={f} board={["FAUCETT  PUCALLPA  FULL", "APSA  PUCALLPA  FULL", "LANSA 508  PUCALLPA  SEATS", "LANSA 508  IQUITOS  --"]} />
        <Man c="clerk" x={430} y={700} s={0.9} frame={f} seed={2} expr="happy" talk={f > at("3_5", "LANSA") - 10} lh={loc(430, 700, 0.9 * 0.95, lerp(400, 560, pay), 600)} />
        <Man c="maria" x={760} y={1010} s={1.05} frame={f} seed={4} expr="calm" lh={loc(760, 1010, 1.05 * 0.98, lerp(700, 600, pay), 600)} prop={{ kind: "bag", hand: "R" }} />
        <g transform={`translate(${lerp(700, 600, pay)},590)`} stroke={INK} strokeWidth={2.5}><rect x={-30} y={-12} width={60} height={24} fill="#9ac08a" /></g>
        <Man c="juliane" x={980} y={1010} s={1.0} frame={f} seed={2} expr="happy" look_dir={-0.5} />
      </Cam><Vignette o={0.3} />
        <Label f={f} at={at("3_5", "LANSA")} x={1300} y={360} text="LANSA" size={84} />
      </Svg>
    );
  }),
  S("3_6", undefined, ({ f, d }) => (
    <Svg bg="#a8845a"><Cam f={f} dur={d} z0={1.35} z1={1.45} cx={760} cy={700}>
      <RadioRoom f={f} />
      <Man c="hansHome" x={600} y={990} s={1.0} frame={f} seed={2} expr="worried" rh={loc(600, 990, 1.12, 700, 540)} lh={[-40, -150]} lean={10} />
    </Cam><Vignette o={0.4} /></Svg>
  )),
  S("3_7", undefined, ({ f, d }) => (
    <Svg bg="#a8845a"><Cam f={f} dur={d} z0={1.7} z1={1.85} cx={680} cy={720}>
      <RadioRoom f={f} />
      <Man c="hansHome" x={600} y={990} s={1.0} frame={f} seed={2} expr="worried" talk rh={loc(600, 990, 1.12, 700, 540)} lh={[-60, -230]} lean={10} />
    </Cam><Vignette o={0.4} />
      <Big f={f} at={2} x={1300} y={380} text={'"Please don\'t fly'} size={78} font="HHand" /><Big f={f} at={10} x={1300} y={490} text={'with LANSA."'} size={78} font="HHand" />
    </Svg>
  )),
  S("3_8", undefined, ({ f, d }) => {
    const mx = 900, my = 990, ms = 1.15;
    const hs = [mx - 44 * ms, my - 252 * ms];
    return (
      <Svg bg="#4a3f5c"><Cam f={f} dur={d} z0={1.06} z1={1.12} cx={1000} cy={600}>
        <Wall base="#cdb89a" stripe="#c6b090" motif="#bba585" panel="#6b4a2e" dado={600} floorY={860} />
        <Window id="limawin" x={1350} y={170} w={380} h={380} outside={<g><rect x={1350} y={170} width={380} height={380} fill="#9fc6d8" /><rect x={1350} y={420} width={380} height={130} fill="#d98a6a" /></g>} />
        <Curtains x={1350} y={170} w={380} h={380} col="#3e5c76" dark="#2f4a62" move={Math.sin(f / 20) * 5} />
        <Picture x={420} y={300} w={240} h={170} kind="landscape" />
        <Picture x={700} y={270} w={110} h={140} kind="portrait" seed={2} frame="#8a6a44" />
        <Floor y={860} />
        <Rug x={960} y={970} w={900} h={140} col="#2f6b5a" />
        <SideTable x={620} floorY={880} />
        <RotaryPhone x={620} y={665} />
        <Plant x={1660} y={860} s={0.6} f={f} />
        <CurlyCord x1={592} y1={655} x2={hs[0] + 2} y2={hs[1] + 36} sag={100} />
        <Man c="maria" x={mx} y={my} s={ms} frame={f} seed={4} expr="happy" talk lh={loc(mx, my, ms * 0.98, hs[0], hs[1])} rh={[50, -160]} look_dir={0.3} />
        <Handset x={hs[0]} y={hs[1]} rot={-78} s={1.05} />
      </Cam><Vignette o={0.4} />
        <Big f={f} at={6} x={1340} y={760} text={'"I think it will be okay."'} size={70} font="HHand" />
      </Svg>
    );
  }),
  S("3_9", undefined, ({ f, d }) => {
    const sw = sway(f, 8, 40);
    return (
      <Svg bg="#d9d2be"><Cam f={f} dur={d} z0={1.0} z1={1.06} cx={600} cy={620}>
        <Terminal f={f} />
        <g transform={`translate(430,${760}) rotate(${sw} 120 -60)`}><rect x={0} y={-90} width={240} height={90} fill="#2f5a9a" stroke={INK} strokeWidth={4} /><text x={120} y={-30} textAnchor="middle" fontFamily="HSerif" fontSize={56} fill="#fff">S</text></g>
        <Man c="clerk" x={430} y={700} s={0.9} frame={f} seed={2} expr="happy" pose="shrug" />
        {[0, 1, 2, 3, 4].map((i) => <g key={i} transform={`translate(${760 + i * 80},480) scale(${pop(f, 10 + i * 4)})`}><path d="M0,-40 L11,-13 L40,-12 L17,6 L25,35 L0,18 L-25,35 L-17,6 L-40,-12 L-11,-13 Z" fill={i === 0 ? "#f2c94c" : "#9a9aa2"} stroke={INK} strokeWidth={4} /></g>)}
      </Cam><Vignette o={0.3} /><Label f={f} at={8} x={960} y={250} text="Reputation" size={62} /></Svg>
    );
  }),
  S("3_10", undefined, ({ f, d, at }) => {
    const roll = clamp(f / 50), lift = clamp((f - 30) / 60);
    const px = lerp(300, 1600, ease(roll * 0.5 + lift * 0.5)), py = 820 - lift * 380;
    return (
      <Svg bg="#9fc6d8"><Cam f={f} dur={d} z0={1.0} z1={1.05} cx={px * 0.4 + 600} cy={600}>
        <DaySky f={f} top="#a8c4d8" bot="#e8eef0" />
        {/* Lima's grey coastal sky, hills, terminal */}
        <path d="M-400,780 L200,640 L600,720 L1000,600 L1500,700 L2320,620 L2320,900 L-400,900 Z" fill="#b8a888" stroke={INK} strokeWidth={4} />
        <g stroke={INK} strokeWidth={4}><rect x={-100} y={680} width={500} height={170} fill="#e8e0cc" /><rect x={160} y={620} width={60} height={60} fill="#9fd0ea" /><rect x={150} y={600} width={80} height={24} fill="#e8e0cc" />{Array.from({ length: 6 }, (_, i) => <rect key={i} x={-80 + i * 80} y={720} width={50} height={60} fill="#3a4a5a" />)}</g>
        <rect x={-400} y={850} width={2720} height={400} fill="#6f8a5a" stroke={INK} strokeWidth={4} />
        <rect x={-400} y={860} width={2720} height={90} fill="#5a5a5a" stroke={INK} strokeWidth={3} />
        <g stroke="#fff" strokeWidth={6} strokeDasharray="60 50"><line x1={-400} y1={905} x2={2320} y2={905} /></g>
        <Electra x={px} y={py} s={0.55} f={f} rot={-lift * 8} />
        {lift < 0.2 ? <g fill="#ddd" opacity={0.6}>{[0, 1, 2].map((i) => <circle key={i} cx={px - 300 - i * 50} cy={880} r={16 + i * 6} />)}</g> : null}
      </Cam><Vignette o={0.3} />
        <Label f={f} at={at("3_10", "noon")} x={960} y={190} text="Flight 508" size={70} />
        <Label f={f} at={at("3_10", "noon") + 8} x={960} y={300} text="24 Dec, just before noon" size={46} />
      </Svg>
    );
  }),
  S("3_10", "took", ({ f, at }) => {
    const t = clamp(f / 70);
    const lon = lerp(-77.04, -74.55, t), lat = lerp(-12.05, -8.38, t);
    return (
      <MapScene f={f} keys={[{ at: 0, lon: -75.8, lat: -10.2, span: 9 }]} highlight={{ Peru: "#f2a541" }}
        markers={[{ lon: -77.04, lat: -12.05, label: "Lima", at: 0, dy: 110 }, { lon: -74.55, lat: -8.38, label: "Pucallpa", at: at("3_10", "Pucallpa"), dy: -110, big: true }]}
        routes={[{ pts: [[-77.04, -12.05], [-74.55, -8.38]], at: 0, dur: 70, dash: true }]}>
        {(() => { const sc = 1920 / 9; const [x0] = [960 + (lon + 75.8) * sc]; const merc = (la: number) => -(180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (la * Math.PI) / 360)); const y0 = 540 + (merc(lat) - merc(-10.2)) * sc; return <g transform={`translate(${x0},${y0}) rotate(-56) scale(0.13)`}><Electra x={0} y={0} f={f} /></g>; })()}
        <Label f={f} at={20} x={1450} y={820} text="Over the Andes" size={46} />
      </MapScene>
    );
  }),
  S("3_11", undefined, ({ f, d, at }) => {
    const st = { x: travel(f, 0, 60, 300, 1100), y: 1040, s: 1.0 };
    const trayY = st.y - 172 * 0.95;
    return (
      <Svg bg="#e8e0cc">
        <Cabin f={f} d={d} front={<g>
          <Man c="stewardess" x={st.x} y={st.y} s={st.s} frame={f} seed={2} pose={f < 60 ? "walk" : "stand"} expr="happy" lh={loc(st.x, st.y, 0.95, st.x - 46, trayY + 4)} rh={loc(st.x, st.y, 0.95, st.x + 50, trayY + 4)} />
          <g transform={`translate(${st.x},${trayY}) rotate(${f < 60 ? sway(f, 3, 20) : wobble(f, 60, 4)})`} stroke={INK} strokeWidth={3}><ellipse cx={0} cy={0} rx={80} ry={11} fill="#cfd0d6" />{[-40, 0, 40].map((cx) => <path key={cx} d={`M${cx - 12},-4 L${cx - 14},-28 L${cx + 14},-28 L${cx + 12},-4 Z`} fill="#fffdf4" />)}</g>
        </g>} />
        <Vignette o={0.3} />
        <Label f={f} at={at("3_11", "Ninety")} x={960} y={540} text="92 people on board" size={68} />
      </Svg>
    );
  }),
  S("3_12", undefined, ({ f, d, at }) => (
    <Svg bg="#e8e0cc">
      <Cabin f={f} d={d} z0={1.25} z1={1.35} cx={1100} cy={640} front={
        <g>
          <SeatGroup x={1000} y={1100} s={1.05} f={f} people={[{ c: "paxMan", expr: "calm" }, { c: "mariaFlight", expr: "calm", lh: [-50, -175], rh: [50, -175] }, { c: "juliane", expr: "happy", look_dir: 0.8, ...GRIP }]} />
          <g transform="translate(990,960)" stroke={INK} strokeWidth={3}><rect x={-60} y={-70} width={120} height={60} fill="#f2ecdc" /><text x={0} y={-30} textAnchor="middle" fontFamily="HSerif" fontSize={20} fill={INK} stroke="none">REVISTA</text></g>
          <g transform="translate(1000,215)"><rect x={-40} y={-26} width={80} height={44} rx={6} fill="#fffdf4" stroke={INK} strokeWidth={3} /><text x={0} y={10} textAnchor="middle" fontFamily="HSans" fontSize={30} fill={INK}>19</text></g>
        </g>
      } />
      <Vignette o={0.3} />
      <Label f={f} at={at("3_12", "window")} x={1400} y={330} text="Window seat" size={54} />
      <Label f={f} at={at("3_12", "row")} x={560} y={330} text="Row 19" size={60} />
    </Svg>
  )),

  // ============================================================ 4. THE STORM AND THE FALL
  S("4_1", undefined, ({ f, d, at }) => {
    const k = clamp(f / (d * 0.7));
    return (
      <Svg bg="#7fb3da"><Cam f={f} dur={d} z0={1.0} z1={1.1} cx={900}>
        <DaySky f={f} />
        <g opacity={k}><StormSky f={f} rain={k > 0.6} /></g>
        <Electra x={lerp(500, 1000, k)} y={560 + Math.sin(f / 5) * 8 * k} s={0.6} f={f} rot={Math.sin(f / 7) * 3 * k} />
      </Cam><Vignette /><Label f={f} at={at("4_1", "fifteen")} x={960} y={200} text="15 minutes before landing" size={58} /></Svg>
    );
  }),
  S("4_2", undefined, ({ f, d }) => {
    const [tx, ty, tr] = tremble(f % 24, 0, 20, 18, Math.floor(f / 24));
    const light = Math.floor(f / 7) % 4 === 0 ? 0.25 : 0;
    return (
      <Svg bg="#e8e0cc"><g transform={`translate(${tx},${ty}) rotate(${tr} 960 540)`}>
        <Cabin f={f} d={d} storm quake={3} scared front={<SeatGroup x={1000} y={1100} s={1.05} f={f} people={[{ c: "paxMan", expr: "worried", ...GRIP }, { c: "mariaFlight", expr: "worried", ...GRIP, jit: jitter(f, 2, 3) }, J_SEAT("worried", { jit: jitter(f, 2, 5) })]} />} z0={1.1} z1={1.16} cy={600} />
      </g><rect width={1920} height={1080} fill="#000" opacity={light} /><Vignette /></Svg>
    );
  }),
  S("4_3", undefined, ({ f, d, at }) => {
    const [tx, ty, tr] = tremble(f % 20, 0, 16, 14, 2);
    const items = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const at0 = 4 + i * 4;
      const t = clamp((f - at0) / 18);
      const x = -100 + (i % 4) * 400 + (i > 3 ? 200 : 0), y0 = 120;
      const y = y0 + t * t * 700;
      const land = f > at0 + 18 ? hop(f, at0 + 18, 30, 12).y : 0;
      const kind = i % 3;
      return (
        <g key={i} transform={`translate(${x},${(f > at0 + 18 ? 820 : y) + land}) rotate(${t * (i % 2 ? 200 : -160)})`} stroke={INK} strokeWidth={4}>
          {kind === 0 ? <g><rect x={-40} y={-34} width={80} height={60} fill={["#c8102e", "#3fae5a", "#2f7fe0"][i % 3]} /><rect x={-6} y={-34} width={12} height={60} fill="#f2c94c" /><rect x={-40} y={-8} width={80} height={10} fill="#f2c94c" /><path d="M0,-34 q-20,-22 -30,-6 M0,-34 q20,-22 30,-6" fill="none" strokeWidth={4} /></g>
            : kind === 1 ? <path d="M-60,-30 L60,-30 L70,30 L-70,30 Z" fill="#5a4a6a" /> : <g><rect x={-40} y={-30} width={80} height={56} rx={8} fill="#8a5a32" /><path d="M-14,-30 q14,-20 28,0" fill="none" /></g>}
        </g>
      );
    });
    return (
      <Svg bg="#e8e0cc"><g transform={`translate(${tx},${ty}) rotate(${tr} 960 540)`}>
        <Cabin f={f} d={d} storm bins quake={4} scared front={<g>{items}<SeatGroup x={1000} y={1100} s={1.05} f={f} people={[{ c: "paxMan", expr: "surprised", pose: "armsUp" }, { c: "mariaFlight", expr: "worried", ...GRIP }, J_SEAT("surprised")]} /></g>} />
      </g><Vignette /><Label f={f} at={at("4_3", "Christmas")} x={960} y={380} text="Christmas presents" size={56} /></Svg>
    );
  }),
  S("4_4", undefined, ({ f, d, at }) => {
    const hit = at("4_4", "white");
    const fl = f >= hit && f < hit + 14 ? 1 - (f - hit) / 14 : 0;
    const [tx, ty] = shake(f, hit, 16, 20);
    return (
      <Svg bg="#3a4256"><g transform={`translate(${tx},${ty})`}><Cam f={f} dur={d} z0={1.0} z1={1.08}>
        <StormSky f={f} flash={fl} />
        {/* wing seen from the window */}
        <g stroke={INK} strokeWidth={6} strokeLinejoin="round">
          <path d="M-100,760 L1500,520 L1560,560 L-100,880 Z" fill="#d8dbe2" />
          <path d="M-100,820 L1530,540 L1560,560 L-100,880 Z" fill="#b9bcc4" strokeWidth={0} />
          <rect x={700} y={560} width={260} height={70} rx={30} fill="#e6e8ee" transform="rotate(-9 830 595)" />
          <ellipse cx={980} cy={565} rx={14} ry={64} fill="#cfd6e0" opacity={0.4} />
        </g>
        {f >= hit && f < hit + 10 ? <Bolt x1={900} y1={-60} x2={850} y2={580} seed={7} w={14} /> : null}
        {f > hit + 6 ? <Fire x={830} y={580} f={f} s={0.9} trail={200} /> : null}
      </Cam></g>
        {/* window frame */}
        <path d="M0,0 H1920 V1080 H0 Z M560,120 Q560,40 760,40 H1160 Q1360,40 1360,120 V960 Q1360,1040 1160,1040 H760 Q560,1040 560,960 Z" fill="#cfc6ae" fillRule="evenodd" stroke={INK} strokeWidth={8} transform="scale(1.4) translate(-274,-154)" />
        <rect width={1920} height={1080} fill="#fff" opacity={fl * 0.8} />
      </Svg>
    );
  }),
  S("4_5", undefined, ({ f, d }) => (
    <Svg bg="#2a2433">
      <Cabin f={f} d={d} storm quake={1.5} z0={1.6} z1={1.75} cx={1080} cy={760} front={
        <SeatGroup x={1000} y={1100} s={1.05} f={f} people={[{ c: "paxMan", expr: "worried", ...GRIP }, { c: "mariaFlight", expr: "sad", talk: f > 6 && f < 40, lh: [-50, -175], rh: [72, -176] }, J_SEAT("worried", { lh: [-72, -176], look_dir: -0.5 })]} />
      } />
      <rect width={1920} height={1080} fill="#0a0814" opacity={0.35} />
      <Vignette o={0.7} />
      <Big f={f} at={6} x={960} y={260} text={'"Now it\'s all over."'} size={84} font="HHand" />
    </Svg>
  )),
  S("4_6", undefined, ({ f, d }) => {
    const fl = f < 8 ? 1 - f / 8 : 0;
    return (
      <Svg bg="#1c2230"><Cam f={f} dur={d} z0={1.0} z1={1.12} cx={900}>
        <StormSky f={f} flash={fl} />
        {f < 6 ? <Bolt x1={1200} y1={-60} x2={980} y2={600} seed={5} /> : null}
        <Electra x={900} y={540 + Math.sin(f / 4) * 10} s={0.75} f={f} rot={-2 + Math.sin(f / 5) * 3} fire />
      </Cam><Vignette /></Svg>
    );
  }),
  S("4_7", undefined, ({ f, d }) => {
    const p = clamp(f / 26);
    const [tx, ty, tr] = tremble(f, 2, 22, 26);
    return (
      <Svg bg="#1c2230"><g transform={`translate(${tx},${ty}) rotate(${tr} 960 540)`}><Cam f={f} dur={d} z0={1.05} z1={0.9}>
        <StormSky f={f} />
        <Electra x={900} y={520 + p * 120} s={0.75} f={f} rot={p * 18} wingOff={ease(p)} split={ease(clamp((f - 12) / 30))} fire />
        {Array.from({ length: 12 }, (_, i) => { const t = clamp((f - 8) / 40); const a = (i / 12) * Math.PI * 2; return <g key={i} transform={`translate(${900 + Math.cos(a) * t * (300 + i * 20)},${560 + Math.sin(a) * t * 260 + t * t * 200}) rotate(${t * 400 + i * 30})`}><path d="M-14,-8 L16,-10 L10,12 L-12,10 Z" fill={i % 3 ? "#d8dbe2" : "#f4f2ec"} stroke={INK} strokeWidth={2.5} /></g>; })}
      </Cam></g><Vignette /></Svg>
    );
  }),
  S("4_8", undefined, ({ f, d }) => (
    <Svg bg="#3a4256"><Cam f={f} dur={d} z0={1.25} z1={1.05}>
      <StormSky f={f} rain={false} drift={2} />
      <WindLines f={f} sp={60} />
      <FallingRow f={f} y={640} s={0.75} expr="surprised" />
    </Cam><Vignette /></Svg>
  )),
  S("4_9", undefined, ({ f, d }) => (
    <Svg bg="#4b5468"><Cam f={f} dur={d} z0={1.9} z1={2.05} cx={1060} cy={600}>
      <StormSky f={f} rain={false} drift={2} />
      <WindLines f={f} sp={60} />
      <SeatGroup x={960} y={760} s={1} rot={8} f={f} people={[EMPTY, EMPTY, J_SEAT("surprised", { jit: jitter(f, 2, 1) })]} />
    </Cam><Vignette /></Svg>
  )),
  S("4_10", undefined, ({ f, d }) => (
    <Svg bg="#c8d4e4"><Cam f={f} dur={d} z0={1.0} z1={1.04}>
      <DaySky f={f * 0.3} top="#9fb4cc" bot="#e8eef4" />
      <g opacity={0.7}>{[0, 1, 2].map((i) => <ellipse key={i} cx={300 + i * 700} cy={400 + i * 140} rx={260} ry={60} fill="#ffffff" />)}</g>
      <FallingRow f={f} y={560} s={0.55} rot={20 + f * 0.3} expr="calm" />
    </Cam><Big f={f} at={8} x={960} y={880} text="silence" size={80} color="#5a667c" font="HHand" /></Svg>
  )),
  S("4_11", undefined, ({ f, d }) => (
    <Svg bg="#2c5a2b">
      <CanopyTop f={f} spin={f * 2.4} zoom={0.55 + (f / d) * 0.35} />
      <WindLines f={f} sp={50} o={0.35} />
      {/* her dangling feet at the bottom of the frame (POV) */}
      <g stroke={INK} strokeWidth={7} strokeLinecap="round">
        <line x1={860} y1={1180} x2={880 + Math.sin(f / 4) * 10} y2={980} /><line x1={1060} y1={1180} x2={1040 - Math.sin(f / 5) * 10} y2={990} />
        <ellipse cx={880 + Math.sin(f / 4) * 10} cy={975} rx={20} ry={14} fill="#f4efe0" strokeWidth={4} />
        <ellipse cx={1040 - Math.sin(f / 5) * 10} cy={985} rx={18} ry={12} fill="#fdf0e2" strokeWidth={4} />
      </g>
      <Vignette o={0.5} />
    </Svg>
  )),
  S("4_12", undefined, ({ f, d, at }) => {
    const p = clamp(f / d);
    const sy = lerp(170, 900, ease(p));
    return (
      <Svg bg="#7fa8d0">
        <DaySky f={f} top="#5a7aa8" bot="#cfe0ec" />
        <g transform={`translate(0,${-p * 40})`}>
          {Array.from({ length: 7 }, (_, i) => <LeafCluster key={i} x={300 + i * 230} y={1010} r={120} seed={i} />)}
        </g>
        <g stroke={INK} strokeWidth={6}><line x1={1500} y1={140} x2={1500} y2={960} /><line x1={1460} y1={140} x2={1540} y2={140} /><line x1={1460} y1={960} x2={1540} y2={960} /></g>
        {[0, 1, 2, 3].map((i) => <g key={i}><line x1={1480} y1={140 + i * 273} x2={1520} y2={140 + i * 273} stroke={INK} strokeWidth={5} /><text x={1550} y={150 + i * 273} fontFamily="HSans" fontSize={40} fill="#fff" stroke={INK} strokeWidth={5} paintOrder="stroke">{3 - i} km</text></g>)}
        <FallingRow f={f} x={1000} y={sy + 40} s={0.32} rot={f * 5} />
        <path d={`M1490,${sy} l-60,-20 l0,40 Z`} fill="#f2c94c" stroke={INK} strokeWidth={4} />
        <Label f={f} at={at("4_12", "three")} x={620} y={300} text="About 3,000 m" size={66} />
      </Svg>
    );
  }),
  S("4_13", undefined, ({ f, at }) => (
    <Svg bg="#1a2a44">
      <g opacity={0.5}>{Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 337) % 1920} cy={(i * 191) % 1080} r={2} fill="#fff" />)}</g>
      <EiffelStack f={f} at={at("4_13", "nine") - 6} step={4} />
      <g transform="translate(760,108) scale(0.18)"><SeatGroup x={0} y={0} f={f} people={[EMPTY, EMPTY, J_SEAT("surprised")]} /></g>
      <Label f={f} at={at("4_13", "Eiffel")} x={1390} y={480} text="9 Eiffel Towers" size={66} />
      <Label f={f} at={at("4_13", "stacked")} x={1390} y={620} text="= 3 km" size={60} />
    </Svg>
  )),
  S("4_14", undefined, ({ f }) => <WordCard f={f} text="???" size={220} />),
  S("4_15", undefined, ({ f, d }) => (
    <Svg bg="#e8e0cc"><Cam f={f} dur={d} z0={1.04} z1={1.0} cy={600}>
      <Wall base="#cfd8e0" stripe="#c6d0d8" motif="#bcc6d0" panel="#5a6a7a" dado={620} floorY={880} />
      <Board f={f} at={0} text="Why?" x={960} y={380} w={700} />
      <Floor y={880} col="#8a8a86" dark="#7a7a76" />
      {[["investigator", 560], ["doctor", 960], ["teacher", 1360]].map(([c, x], i) => <Man key={i} c={c as any} x={x as number} y={1010} s={1.0} frame={f} seed={i + 2} pose="shrug" expr="worried" lean={wobble(f, 6 + i * 4, 4)} />)}
    </Cam><Vignette o={0.3} /></Svg>
  )),
  S("4_16", undefined, ({ f, d, at }) => {
    const k = Math.cos(f / 4);
    return (
      <Svg bg="#1a2a44"><Cam f={f} dur={d} z0={1} z1={1.04}>
        <MapleSeed x={520} y={420 + f * 1.2} f={f} s={1.4} />
        <g transform={`translate(1400,${470 + f * 1.2}) scale(${k * 0.45},0.45)`}><SeatGroup x={0} y={200} f={f} people={[EMPTY, EMPTY, J_SEAT("surprised")]} /></g>
        <ellipse cx={1400} cy={360 + f * 1.2} rx={220} ry={40} fill="none" stroke="#fff" strokeWidth={4} strokeDasharray="14 12" opacity={0.7} />
      </Cam>
        <Label f={f} at={at("4_16", "maple")} x={520} y={180} text="Maple seed" size={56} />
        <Label f={f} at={at("4_16", "slowed")} x={1400} y={180} text="Spinning = slower" size={56} />
      </Svg>
    );
  }),
  S("4_17", undefined, ({ f, d, at }) => (
    <Svg bg="#3a4256"><Cam f={f} dur={d} z0={1.0} z1={1.05}>
      <StormSky f={f} rain={false} />
      {Array.from({ length: 6 }, (_, i) => { const t = ((f * 2 + i * 30) % 180) / 180; const x = 500 + i * 180; return <path key={i} d={`M${x},${900 - t * 600} l0,-120 m-30,30 l30,-30 l30,30`} stroke="#f2c94c" strokeWidth={10} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={Math.sin(t * Math.PI)} />; })}
      <FallingRow f={f} y={520 + Math.sin(f / 10) * 20} s={0.45} rot={Math.sin(f / 8) * 20} />
    </Cam><Vignette /><Label f={f} at={at("4_17", "updraft")} x={960} y={200} text="Storm updraft" size={64} /></Svg>
  )),
  S("4_18", undefined, ({ f, d, at }) => {
    const p = jerky(f, 4, Math.min(d - 4, 60), 4);
    const y = lerp(140, 820, p);
    return (
      <Svg bg="#7fa8d0"><Cam f={f} dur={d} z0={1.0} z1={1.05}>
        <DaySky f={f} top="#7f9fc0" bot="#cfe0ec" />
        {/* canopy layers, cut away */}
        {[420, 600, 780].map((ly, k) => <g key={k}>{Array.from({ length: 9 }, (_, i) => <LeafCluster key={i} x={-60 + i * 250 + k * 60} y={ly} r={150 - k * 10} seed={i + k * 9} col={["#4f8a45", "#3f7a3a", "#2c6a2b"][k]} dark={["#3a6a35", "#2c5a2b", "#1f4a20"][k]} />)}</g>)}
        {[0, 1, 2].map((k) => { const hit = 4 + (k + 1) * 15; return f > hit ? Array.from({ length: 5 }, (_, i) => { const t = clamp((f - hit) / 20); return <path key={k * 10 + i} d="M0,0 q10,-10 22,0 q-10,10 -22,0 Z" fill="#5f9a4a" stroke={INK} strokeWidth={2} transform={`translate(${960 + (i - 2) * 60 * t * 3},${420 + k * 180 + t * 80}) rotate(${t * 300})`} opacity={1 - t} />; }) : null; })}
        <FallingRow f={f} y={y} s={0.5} rot={-20 + p * 40} />
        <rect x={-400} y={940} width={2720} height={300} fill="#4a3b26" stroke={INK} strokeWidth={4} />
      </Cam><Vignette o={0.4} /><Label f={f} at={at("4_18", "treetops")} x={960} y={160} text="Thick treetops" size={62} /></Svg>
    );
  }),
  S("4_19", undefined, ({ f, at }) => (
    <Svg bg="#1a2a44">
      {[["Spin", 420, "4_19", "Probably"], ["Updraft", 960, "4_19", "bit"], ["Trees", 1500, "4_19", "three"]].map(([t, x, id, w], i) => {
        const s = pop(f, at(id as string, w as string), 9);
        return s ? (
          <g key={i} transform={`translate(${x},500) scale(${s})`}>
            <circle r={190} fill="#2f4a6a" stroke={INK} strokeWidth={6} />
            {i === 0 ? <MapleSeed x={0} y={-10} f={f} s={0.7} /> : i === 1 ? <g stroke="#f2c94c" strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round">{[-60, 0, 60].map((ax) => <path key={ax} d={`M${ax},90 l0,-160 m-30,30 l30,-30 l30,30`} />)}</g> : <g><rect x={-14} y={0} width={28} height={110} fill="#7a5f45" stroke={INK} strokeWidth={4} /><LeafCluster x={0} y={-30} r={110} /></g>}
            <text x={0} y={270} textAnchor="middle" fontFamily="HSans" fontSize={64} fill="#fff" stroke={INK} strokeWidth={8} paintOrder="stroke">{t}</text>
          </g>
        ) : null;
      })}
      {[690, 1230].map((x, i) => pop(f, at("4_19", i ? "three" : "bit"), 8) ? <text key={x} x={x} y={530} textAnchor="middle" fontFamily="HSerif" fontSize={110} fill="#fff">+</text> : null)}
    </Svg>
  )),
];

/** Lima apartment with a wall calendar: who points at the days in `mark` (circled at markAt). */
const CalendarScene: React.FC<{ f: number; d: number; who: "maria" | "juliane"; mark: number[]; markAt: number; prev?: number[] }> = ({ f, d, who, mark, markAt, prev = [] }) => {
  const cx = 1180, cy = 200, cell = 74;
  const pos = (day: number) => { const i = day + 2; return [cx + (i % 7) * cell + cell / 2, cy + 110 + Math.floor(i / 7) * cell + cell / 2]; };
  const target = pos(mark[0]);
  const px = who === "maria" ? 940 : 980, py = 1000, ps = 1.1, h = who === "maria" ? 0.98 : 0.95;
  return (
    <Svg bg="#cdb89a"><Cam f={f} dur={d} z0={1.0} z1={1.06} cx={1050} cy={560}>
      <Wall base="#cdb89a" stripe="#c6b090" motif="#bba585" panel="#6b4a2e" dado={600} floorY={860} />
      <Picture x={380} y={300} w={240} h={170} kind="landscape" />
      <Floor y={860} />
      <Rug x={760} y={970} w={800} h={140} col="#2f6b5a" />
      <Plant x={300} y={860} s={0.7} f={f} />
      {/* calendar */}
      <g stroke={INK} strokeWidth={3}>
        <rect x={cx - 10} y={cy - 10} width={7 * cell + 20} height={110 + 5 * cell + 20} fill="#fffdf4" strokeWidth={5} />
        <rect x={cx - 10} y={cy - 10} width={7 * cell + 20} height={100} fill="#c8102e" strokeWidth={5} />
        <text x={cx + 3.5 * cell} y={cy + 62} textAnchor="middle" fontFamily="HSerif" fontSize={52} fill="#fff" stroke="none">DICIEMBRE 1971</text>
        {Array.from({ length: 31 }, (_, k) => { const [x, y] = pos(k + 1); return <text key={k} x={x} y={y + 12} textAnchor="middle" fontFamily="HSans" fontSize={34} fill={k + 1 === 24 ? "#c8102e" : INK} stroke="none">{k + 1}</text>; })}
        {prev.map((dd) => { const [x, y] = pos(dd); return <g key={dd}><circle cx={x} cy={y} r={32} fill="none" stroke="#2f7fe0" strokeWidth={5} /><path d={`M${x - 30},${y + 26} L${x + 30},${y - 26}`} stroke="#555" strokeWidth={5} opacity={clamp((f - markAt) / 8)} /></g>; })}
        {mark.map((dd, i) => { const [x, y] = pos(dd); const t = clamp((f - markAt - i * 6) / 10); return <circle key={dd} cx={x} cy={y} r={32} fill="none" stroke={who === "maria" ? "#2f7fe0" : "#e63b2e"} strokeWidth={6} strokeDasharray={`${t * 202} 202`} />; })}
      </g>
      {who === "juliane" ? <Big f={f} at={markAt + 4} x={pos(23)[0]} y={pos(23)[1] + 110} text="Graduation!" size={44} font="HHand" color="#e63b2e" /> : null}
      <Man c="maria" x={who === "maria" ? px : 640} y={py} s={ps} frame={f} seed={4} expr={who === "maria" ? "calm" : "suspicious"} talk={who === "maria" && f < 50} rh={who === "maria" ? loc(px, py, ps * h, target[0] - 10, target[1] + 6) : undefined} pose={who === "maria" ? undefined : "hips"} />
      {who === "juliane" ? <Man c="juliane" x={px} y={py} s={ps} frame={f} seed={2} expr="happy" talk={f < 60} rh={loc(px, py, ps * h, target[0] - 10, target[1] + 6)} /> : null}
    </Cam><Vignette o={0.35} /></Svg>
  );
};
