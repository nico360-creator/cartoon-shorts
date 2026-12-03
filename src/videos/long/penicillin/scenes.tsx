// One scene per script line (SCRIPT.md). f = frames since the line started, d = frames until the next line,
// at("word") = frame where that word is spoken (from timeline.json), so every pop lands on its word.
import React from "react";
import { interpolate, spring } from "remotion";
import { Char } from "./Char";
import { Label, Line } from "./ui";
import {
  Svg, LabRoom, Hospital, SciBg, DishTop, Cutaway, Shelf, OxfordSky, Ward, MapBg, Factory, Market, Beach, Stage, Hills, Pharmacy,
  Staph, PenRing, Spore, Mould, Dish, DishStack, Bottle, Flask, Suitcase, Paper, Mouse, Syringe, Bedpan, Pot, Tank, Melon, Crate,
  Plane, Magnifier, Bread, Medal, PillBottle, Microscope, BigX, RedCross, Question, Arrow, Sparkles, Calendar, Bed, Lectern,
  WarnSign, Cobweb, ol, Face,
} from "./art";
import { COLORS as C, FLEMING, FLOREY, CHAIN, HEATLEY, ASSIST1, ASSIST2, MOULDMAN, PATIENT, NURSE, SOLDIER, WORKER, PERSON } from "./constants";

export type Ctx = { f: number; d: number; at: (w: string, n?: number) => number; L: Line };
export type Cam = { z0?: number; z1?: number; ox?: number; oy?: number; px?: number; py?: number };
export type Scene = { r: (c: Ctx) => React.ReactNode; cam?: Cam; shake?: string };

const cl = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
const lin = (f: number, a: number, b: number, v0: number, v1: number) => interpolate(f, [a, b], [v0, v1], cl);
const pp = (f: number, at = 0) => (f < at ? 0 : spring({ frame: f - at, fps: 30, config: { damping: 10, stiffness: 170 } }));
const wv = (f: number, k = 4) => 0.5 + 0.5 * Math.sin(f / k);
const PopG: React.FC<{ f: number; at?: number; x: number; y: number; children: React.ReactNode }> = ({ f, at = 0, x, y, children }) => {
  const s = pp(f, at);
  return s <= 0 ? null : <g transform={`translate(${x} ${y}) scale(${s}) translate(${-x} ${-y})`}>{children}</g>;
};

// ------------------------------------------------------------- reusable bits
const crowd = (f: number, rows: number[], y0: number, gap: number, h0: number, seed0 = 0, popEvery = 1.2, total = 0) => {
  const out: React.ReactNode[] = [];
  let n = 0;
  rows.forEach((cnt, r) => {
    const y = y0 + r * gap, h = h0 * (1 + r * 0.16), w = 1920 / cnt;
    for (let i = 0; i < cnt; i++, n++) {
      const v = seed0 + n * 3 + r * 5, delay = total ? (n / (rows.reduce((a, b) => a + b, 0))) * total : n * popEvery;
      if (f < delay) continue;
      const jump = Math.max(0, Math.sin((f - delay) / 5 + i)) * 10 * (r % 2 ? 1 : 0.6);
      out.push(<Char key={`${r}-${i}`} id={`p${v % 420}`} o={PERSON(v % 420)} x={w * (i + 0.5) + ((r % 2) * w) / 3} y={y - jump} h={h}
        expr={n % 3 ? "grin" : "laugh"} seed={v} wave={n % 2 ? wv(f + i * 3) : undefined} />);
    }
  });
  return out;
};

/** the bacterium-in-a-brick-wall analogy */
const CellWall: React.FC<{ f: number; bricks?: number; workers?: number; jam?: number; gaps?: number; rb?: number; cracks?: number; pop?: number; push?: number; newB?: number; glue?: number }> =
  ({ f, bricks = 1, workers = 0, jam = 0, gaps = 0, rb = 230, cracks = 0, pop = 0, push = 0, newB = 0, glue = 0 }) => {
    const cx = 960, cy = 500, R = 330, N = 30, gapSet = new Set([2, 9, 16, 23, 27]);
    const breathe = rb + Math.sin(f / 6) * 6 * (1 + push);
    return (
      <Svg>
        {pop < 1 && Array.from({ length: N }, (_, i) => {
          if (i / N > bricks) return null;
          if (gaps > 0 && gapSet.has(i) && gaps > 0.2 + 0.1 * (i % 3)) return null;
          const a = (i / N) * 360, isNew = i % 6 === 0 && newB > 0, s = isNew ? Math.min(1, newB * 1.5 - (i / N) * 0.5) : 1;
          if (s <= 0) return null;
          const wob = cracks ? Math.sin(f / 2 + i) * 3 * cracks : 0;
          return (<g key={i} transform={`translate(${cx} ${cy}) rotate(${a + wob}) translate(${R + (isNew ? (1 - s) * 260 : 0)} 0)`}>
            <rect x={-30} y={-36} width={60} height={72} rx={6} fill={isNew ? "#f08a4c" : C.brick} {...ol(6)} />
            {glue > 0 && <rect x={-36} y={30} width={72} height={12} rx={6} fill="#f7f7f7" opacity={glue} {...ol(3)} />}
            {cracks > 0 && i % 2 === 0 && <path d="M-20 -30 l14 22 l-10 14 l16 22" fill="none" {...ol(4)} opacity={cracks} />}
          </g>);
        })}
        {pop < 1 ? (<g transform={`translate(${cx} ${cy})`}>
          <circle r={breathe} fill={C.staph} {...ol(9)} />
          <circle cx={-breathe * 0.35} cy={-breathe * 0.4} r={breathe * 0.16} fill="#fff" opacity={0.6} />
          {push > 0 && [0, 90, 180, 270, 45, 135, 225, 315].map((a) => <g key={a} transform={`rotate(${a})`}><Arrow x1={breathe * 0.55} y1={0} x2={breathe * 0.92} y2={0} col={C.red} t={Math.min(1, push)} /></g>)}
          <Face s={1.6} mood={cracks > 0.5 ? "shock" : jam > 0 ? "sad" : "happy"} />
        </g>) : (<g transform={`translate(${cx} ${cy})`}>
          {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, d = 60 + pop * 18 * 30; return (
            <path key={i} d="M-30 -20 L30 -26 L24 24 L-26 18 Z" fill={C.staph} {...ol(6)} transform={`translate(${Math.cos(a) * d} ${Math.sin(a) * d}) rotate(${i * 40 + pop * 200})`} />); })}
          {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <path key={`r${i}`} d={`M${Math.cos(a) * 80} ${Math.sin(a) * 80} L${Math.cos(a) * (140 + pop * 80)} ${Math.sin(a) * (140 + pop * 80)}`} {...ol(14)} stroke={C.cardYellow} />; })}
        </g>)}
        {workers > 0 && pop < 1 && [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy], i) => {
          const x = cx + sx * 520, y = cy + sy * 250, s = Math.min(1, workers * 2 - i * 0.25);
          if (s <= 0) return null;
          const stuck = jam > 0.5;
          return (<g key={i} transform={`translate(${x} ${y + (stuck ? 0 : Math.sin(f / 3 + i) * 6)}) scale(${s})`}>
            <ellipse cx={0} cy={0} rx={70} ry={80} fill="#7cc4ff" {...ol(7)} />
            <Face y={-10} s={0.9} mood={stuck ? "stuck" : "happy"} />
            <g transform={`scale(${-sx} 1)`}>
              <rect x={40} y={10} width={110} height={44} rx={10} fill="#9aa3ad" {...ol(6)} /><rect x={60} y={50} width={26} height={44} fill="#6b7085" {...ol(5)} />
              {jam > 0 && <g transform={`translate(${150 + (1 - Math.min(1, jam * 1.6)) * 300} 30) scale(0.4)`}><PenRing x={0} y={0} mood={stuck ? "happy" : "happy"} /></g>}
              {!jam && glue > 0 && <circle cx={168} cy={32} r={10 + 4 * Math.sin(f / 2)} fill="#fff" {...ol(4)} />}
            </g>
          </g>);
        })}
      </Svg>
    );
  };

const Finger: React.FC<{ cut?: boolean }> = ({ cut = true }) => (
  <g><rect x={560} y={330} width={800} height={260} rx={130} fill="#ffd2b0" {...ol(9)} />
    <rect x={1160} y={360} width={170} height={200} rx={70} fill="#ffe9da" {...ol(6)} />
    {cut && <path d="M820 420 l40 30 l-30 20 l40 30" fill="none" stroke={C.red} strokeWidth={12} strokeLinecap="round" />}</g>
);

const MiceRow: React.FC<{ f: number; deadRight?: boolean; split?: boolean; bounceLeft?: boolean; y?: number }> = ({ f, deadRight = false, split = false, bounceLeft = false, y = 680 }) => (
  <Svg>
    {Array.from({ length: 8 }, (_, i) => {
      const left = i < 4, x = (left ? 260 : 1100) + (i % 4) * 190 + (split ? (left ? -40 : 40) : 0);
      return <Mouse key={i} x={x} y={y} s={0.9} dead={!left && deadRight} bob={bounceLeft && left ? f / 4 + i : 0} />;
    })}
    {split && <path d="M960 300 v500" {...ol(10)} strokeDasharray="30 24" />}
  </Svg>
);

// ------------------------------------------------------------- chapter 1: the messy lab
const ch1: Scene[] = [
  { r: ({ f, d }) => { const x = lin(f, 0, d, 520, 1240); return (<>
      <LabRoom />
      <Char id="fl" o={FLEMING} x={x} y={1010} h={600} mode="stroll" expr="whistle" seed={3} />
      <Svg><Suitcase x={x + 150} y={985} s={0.8} /></Svg>
    </>); }, cam: { z0: 1, z1: 1.06, ox: 960, oy: 700 } },
  { r: ({ f }) => (<><Hills t={f} />{crowd(f, [8, 9, 10], 760, 120, 250, 0, 1.5)}</>), cam: { z0: 1.08, z1: 1 } },
  { r: ({ f, at }) => (<>
      <Hospital t={f} />
      {f >= at("Fleming") && <Char id="fl" o={FLEMING} x={1500} y={1040} h={620 * pp(f, at("Fleming"))} expr="grin" wave={wv(f)} seed={3} />}
      <Label text="ALEXANDER FLEMING" x={1500} y={330} age={f - at("Fleming")} />
    </>), cam: { z0: 1, z1: 1.05, ox: 960, oy: 600 } },
  { r: ({ f, at }) => (<>
      <LabRoom messy={false} />
      <Svg><Microscope x={1180} y={650} s={1.1} />
        <PopG f={f} at={at("bacteria")} x={1480} y={300}><circle cx={1480} cy={300} r={220} fill="#fff" {...ol(9)} /><Staph x={1480} y={310} s={1.2} mood="evil" wob={f / 5} /></PopG>
      </Svg>
      <Char id="fl" o={FLEMING} x={820} y={1030} h={640} expr="neutral" look={1} seed={3} />
      <Label text="STAPHYLOCOCCUS" x={1480} y={580} age={f - at("staphylococcus")} size={50} />
    </>), cam: { z0: 1, z1: 1.05, ox: 1200, oy: 500 } },
  { r: ({ f, at }) => (<>
      <SciBg col="#ffd1c4" />
      <Svg><Staph x={960} y={540} s={2.2} mood="evil" wob={f / 4} /></Svg>
      <Label text="BOILS" x={360} y={420} age={f - at("boils")} size={64} bg="#ffb3a7" />
      <Label text="ABSCESSES" x={1560} y={420} age={f - at("abscesses")} size={64} bg="#ffb3a7" />
      <Label text="WOUND INFECTIONS" x={960} y={140} age={f - at("infections")} size={64} bg="#ffb3a7" />
    </>), cam: { z0: 1, z1: 1.08 } },
  { r: ({ f, at }) => (<>
      <LabRoom />
      <Svg>{[260, 1640].map((x, i) => <PopG key={x} f={f} at={at("tidy") + i * 3} x={x} y={1060}><DishStack x={x} y={1060} n={7} s={1.3} tilt={i ? -5 : 5} /></PopG>)}</Svg>
      <Char id="fl" o={FLEMING} x={960} y={1020} h={620} expr={f > at("tidy") ? "nervous" : "neutral"} seed={3} />
    </>), cam: { z0: 1.12, z1: 1 } },
  { r: ({ f, d }) => { const x = lin(f, 0, d, 400, 1500); return (<>
      <Hills t={f} />
      <Char id="fl" o={FLEMING} x={x} y={1000} h={560} mode="stroll" expr="grin" seed={3} />
      <Svg><Suitcase x={x + 140} y={975} s={0.75} /></Svg>
    </>); }, cam: { z0: 1, z1: 1.04 } },
  { r: ({ f }) => (<>
      <Svg><rect width={1920} height={1080} fill={C.labWall} /><rect y={700} width={1920} height={380} fill={C.benchTop} {...ol(7)} />
        <DishStack x={960} y={760} n={7} s={1.8} tilt={4} />
        {[[560, 600], [1360, 640], [700, 380], [1250, 360]].map(([x, y], i) => <Staph key={i} x={x} y={y + Math.sin(f / 5 + i) * 12} s={0.6} mood="happy" wob={f / 4} />)}
      </Svg>
    </>), cam: { z0: 1, z1: 1.08, oy: 600 } },
  { r: ({ f, d }) => { const x = lin(f, 0, d * 0.6, -100, 900); return (<>
      <LabRoom />
      <Char id="fl" o={FLEMING} x={x} y={1020} h={620} mode={f < d * 0.6 ? "stroll" : "stand"} expr="neutral" seed={3} />
      <Svg><Suitcase x={x + 150} y={995} s={0.8} /></Svg>
    </>); }, cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, at }) => (<>
      <LabRoom />
      <Char id="fl" o={FLEMING} x={760} y={1060} h={760} expr={f > at("Gross") ? "pained" : "neutral"} look={1} seed={3} />
      <Svg><DishStack x={1280} y={1060} n={5} s={1.6} /></Svg>
    </>), cam: { z0: 1.05, z1: 1.12, ox: 1000, oy: 600 } },
  { r: ({ f, at }) => <DishTop t={f} mould={lin(f, at("visitor") - 6, at("mould") + 10, 0, 120)} />, cam: { z0: 1, z1: 1.06 } },
  { r: ({ f, at, d }) => <DishTop t={f} mould={120} halo={lin(f, 4, Math.max(at("gone"), 10), 0, 270)} />, cam: { z0: 1.06, z1: 1.14, ox: 1050, oy: 480 } },
  { r: ({ f }) => <DishTop t={f} mould={120} halo={270} dead />, cam: { z0: 1.14, z1: 1.2, ox: 1050, oy: 480 }, shake: "Dead" },
  { r: ({ f, at }) => (<>
      <LabRoom messy={false} />
      <Char id="fl" o={FLEMING} x={820} y={1150} h={880} expr={f > at("closer") ? "shock" : "neutral"} seed={3} />
      <Svg><Dish x={1360} y={560} s={1.5} mould /><Magnifier x={1340} y={500} s={1.1 + 0.1 * pp(f, at("closer"))} r={-10} /></Svg>
    </>), cam: { z0: 1, z1: 1.1, ox: 1100, oy: 600 } },
];

// ------------------------------------------------------------- chapter 2: mould juice
const ch2: Scene[] = [
  { r: ({ f }) => (<><LabRoom /><Char id="fl" o={FLEMING} x={900} y={1030} h={640} expr="nervous" seed={3} />
      <Svg><Question x={1260} y={420} s={1 + 0.06 * Math.sin(f / 5)} r={10} /><Dish x={1500} y={640} mould /></Svg></>), cam: { z0: 1, z1: 1.06 } },
  { r: ({ f }) => (<><LabRoom /><Char id="fl" o={FLEMING} x={900} y={1030} h={640} expr="dazed" seed={3} />
      <Svg>{[[600, 360], [1260, 420], [1480, 300]].map(([x, y], i) => <PopG key={i} f={f} at={i * 6} x={x} y={y}><Question x={x} y={y} s={0.8} r={i * 12 - 10} /></PopG>)}</Svg></>), cam: { z0: 1.04, z1: 1.1 } },
  { r: ({ f, at }) => (<><Cutaway />
      <Char id="mm" o={MOULDMAN} x={1240} y={905} h={300} expr="grin" wave={wv(f)} seed={8} />
      <Label text="MOULD LAB" x={760} y={640} age={f - at("floor")} size={46} bg="#c8f0c0" />
    </>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, d }) => { const p = lin(f, 6, d - 10, 0, 1);
      const pts: [number, number][] = [[700, 700], [1560, 760], [1600, 560], [1300, 300], [880, 390]];
      const seg = Math.min(3.999, p * 4), i = Math.floor(seg), u = seg - i, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u - Math.sin(u * Math.PI) * 50;
      return (<><Cutaway /><Svg>
        <path d={`M${pts.map((q) => q.join(" ")).join(" L")}`} fill="none" stroke="#fff" strokeWidth={8} strokeDasharray="4 26" strokeLinecap="round" opacity={0.8} />
        <Spore x={x} y={y} s={1.6} />{p >= 1 && <Sparkles x={880} y={400} t={f} r={90} />}</Svg></>); }, cam: { z0: 1, z1: 1.06 } },
  { r: ({ f, at }) => (<><SciBg />
      <Svg><Mould x={600} y={500} r={210} /><PopG f={f} at={at("bread")} x={1340} y={700}><Bread x={1340} y={700} s={1.5} /></PopG></Svg>
      <Label text="PENICILLIUM" x={600} y={200} age={f - at("Penicillium")} size={60} bg="#c8f0c0" />
      <Label text="COUSINS!" x={960} y={300} age={f - at("cousin")} size={60} />
    </>), cam: { z0: 1, z1: 1.06 } },
  { r: ({ f }) => (<><LabRoom messy={false} /><Char id="fl" o={FLEMING} x={700} y={1030} h={640} expr="grin" seed={3} />
      <Svg><Flask x={1250} y={1000} s={2.2} bubbles={f / 20} /></Svg></>), cam: { z0: 1, z1: 1.06, ox: 1000 } },
  { r: ({ f, at }) => (<><SciBg />
      <Svg><Flask x={560} y={720} s={1.6} bubbles={f / 20} /><PopG f={f} at={at("waters")} x={300} y={560}><Bottle x={300} y={700} s={0.9} label="WATER" liquid="#9fd7ff" r={-30} /></PopG>
        <Arrow x1={760} y1={560} x2={1080} y2={560} t={lin(f, 4, 20, 0, 1)} col={C.green} />
        <Dish x={1440} y={600} s={2.4} dead={f > at("kills") + 6} />
      </Svg></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f }) => (<><SciBg col="#d8f5d0" /><Char id="fl" o={FLEMING} x={620} y={1030} h={640} expr="grin" seed={3} />
      <Svg><Bottle x={1250} y={900} s={1.8} label="MOULD JUICE" /><Sparkles x={1250} y={640} t={f} r={260} /></Svg></>), cam: { z0: 1, z1: 1.06 } },
  { r: ({ f, at }) => (<><SciBg col="#d8f5d0" /><Char id="fl" o={FLEMING} x={620} y={1030} h={640} expr="laugh" seed={3} />
      <Svg><g transform={`translate(1250 900) scale(${1.8 + 0.15 * pp(f, at("Penicillin"))}) translate(-1250 -900)`}><Bottle x={1250} y={900} s={1} label={f >= at("Penicillin") ? "PENICILLIN" : "MOULD JUICE"} /></g><Sparkles x={1250} y={640} t={f} r={280} n={8} /></Svg></>), cam: { z0: 1.04, z1: 1.1, ox: 1150 } },
  { r: ({ f }) => (<><SciBg /><Svg><Staph x={560} y={560} s={1.8} mood="evil" wob={f / 4} /><PenRing x={1360} y={560} s={1.8} mood="happy" r={Math.sin(f / 8) * 6} /><Question x={960} y={420} s={0.9} /></Svg></>), cam: { z0: 1, z1: 1.06 } },
  // the wall analogy
  { r: ({ f, d }) => (<><SciBg /><CellWall f={f} bricks={lin(f, 0, d * 0.7, 0, 1)} /></>), cam: { z0: 1.08, z1: 1 } },
  { r: ({ f }) => (<><SciBg /><CellWall f={f} push={lin(f, 0, 20, 0, 1)} /></>), cam: { z0: 1, z1: 1.04 } },
  { r: ({ f, d }) => (<><SciBg /><CellWall f={f} newB={lin(f, 4, d - 8, 0, 1)} /></>), cam: { z0: 1, z1: 1.04 } },
  { r: ({ f, at }) => (<><SciBg /><CellWall f={f} workers={lin(f, at("workers") - 4, at("workers") + 20, 0, 1)} glue={lin(f, at("glue"), at("glue") + 15, 0, 1)} /></>), cam: { z0: 1.04, z1: 1 } },
  { r: ({ f, at }) => (<><SciBg /><CellWall f={f} workers={1} glue={1} jam={lin(f, at("jams") - 10, at("jams") + 14, 0.01, 1)} /></>), cam: { z0: 1, z1: 1.06 } },
  { r: ({ f }) => (<><SciBg /><CellWall f={f} workers={1} glue={0.4} jam={1} /><Label text="STUCK!" x={960} y={120} age={f - 10} size={70} /></>), cam: { z0: 1.06, z1: 1.12 } },
  { r: ({ f, d }) => (<><SciBg /><CellWall f={f} workers={1} jam={1} gaps={lin(f, 0, d * 0.7, 0, 1)} /><Label text="NO GLUE!" x={960} y={110} age={f - 6} size={64} bg="#ffb3a7" /></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, d }) => (<><SciBg /><CellWall f={f} workers={1} jam={1} gaps={1} rb={lin(f, 0, d, 230, 320)} push={0.6} /></>), cam: { z0: 1.05, z1: 1.12 } },
  { r: ({ f, d }) => (<><SciBg /><CellWall f={f} workers={1} jam={1} gaps={1} rb={320 + Math.sin(f / 2) * 4} cracks={lin(f, 0, d, 0.1, 1)} push={1} /></>), cam: { z0: 1.12, z1: 1.2 } },
  { r: ({ f }) => (<><SciBg col="#fff3c4" /><CellWall f={f} pop={lin(f, 0, 14, 0.01, 1)} /></>), cam: { z0: 1.2, z1: 1.1 }, shake: "Pop" },
  { r: ({ f, at }) => (<><SciBg col="#ffe1e8" /><Svg>
      {[[560, 520, 1.3], [1000, 400, 1], [1380, 580, 1.2], [820, 760, 0.9]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y + Math.sin(f / 7 + i) * 8}) scale(${s})`}><circle r={130} fill={C.humanCell} {...ol(8)} /><circle r={42} fill="#d46a86" {...ol(5)} /><Face y={-60} s={0.8} mood="happy" /></g>)}
    </Svg><Label text="NO WALL" x={960} y={140} age={f - at("wall")} size={66} /></>), cam: { z0: 1, z1: 1.06 } },
  { r: ({ f, d }) => (<><SciBg col="#ffe1e8" /><Svg>
      {[[560, 520, 1.3], [1000, 400, 1], [1380, 580, 1.2], [820, 760, 0.9]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y + Math.sin(f / 7 + i) * 8}) scale(${s})`}><circle r={130} fill={C.humanCell} {...ol(8)} /><circle r={42} fill="#d46a86" {...ol(5)} /><Face y={-60} s={0.8} mood="happy" /></g>)}
      <PenRing x={lin(f, 0, d, -150, 2050)} y={640 + Math.sin(f / 4) * 30} s={1.1} mood="happy" r={Math.sin(f / 3) * 10} />
    </Svg></>), cam: { z0: 1, z1: 1.04 } },
];

// ------------------------------------------------------------- chapter 3: ten years on a shelf
const ch3: Scene[] = [
  { r: ({ f }) => (<><LabRoom /><Char id="fl" o={FLEMING} x={760} y={1030} h={640} expr="grin" seed={3} />
      <Svg><Bottle x={1260} y={820} s={1.4} label="PENICILLIN" /><Sparkles x={1230} y={760} t={f} r={230} /></Svg></>), cam: { z0: 1, z1: 1.06 } },
  { r: ({ f }) => (<><SciBg col="#fff3c4" /><Svg><Paper x={960} y={lin(f, 0, 14, 1300, 560)} s={1.5} r={-4} /></Svg></>), cam: { z0: 1, z1: 1.06 } },
  { r: ({ f, d }) => (<><LabRoom /><Char id="fl" o={FLEMING} x={960} y={1030} h={640} expr="neutral" seed={3} look={Math.sin(f / 20)} />
      <Svg><g transform={`translate(${lin(f, 0, d, -200, 2100)} 990) rotate(${f * 8})`}><circle r={60} fill="none" stroke="#a8824a" strokeWidth={10} strokeDasharray="40 14" /><circle r={36} fill="none" stroke="#a8824a" strokeWidth={8} /></g></Svg></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, at }) => (<><LabRoom /><Char id="fl" o={FLEMING} x={420} y={1030} h={620} expr="pained" seed={3} />
      <Svg>{[900, 1240, 1580].map((x, i) => <Flask key={x} x={x} y={1000} s={1.4} liquid={i === 2 ? "#8a6a3a" : "#b59a5a"} bubbles={f / 15 + i} />)}</Svg>
      <Label text="HARD TO MAKE" x={1240} y={380} age={f - at("make")} size={54} />
      <Label text="HARDER TO PURIFY" x={1240} y={480} age={f - at("purify")} size={54} bg="#ffb3a7" />
    </>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, d }) => { const k = lin(f, 0, d, 0, 1); return (<><SciBg />
      <Svg><Bottle x={960} y={900} s={1.8} label="PENICILLIN" level={0.7 - 0.55 * k} liquid={k > 0.5 ? "#8a6a3a" : C.mould} r={Math.sin(f / 2) * 2 * k} /></Svg>
      <Label text="BREAKS DOWN" x={960} y={140} age={f - 8} size={60} bg="#ffb3a7" /></>); }, cam: { z0: 1, z1: 1.06 } },
  { r: ({ f, at }) => (<><LabRoom messy={false} />
      <Char id="a1" o={ASSIST1} x={620} y={1030} h={620} expr="smile" seed={11} />
      <Char id="a2" o={ASSIST2} x={1300} y={1030} h={600} expr="smile" seed={12} />
      <Svg><Flask x={960} y={1000} s={1.2} bubbles={f / 15} /></Svg>
      <Label text="STUART CRADDOCK" x={620} y={300} age={f - at("Craddock")} size={50} />
      <Label text="FREDERICK RIDLEY" x={1300} y={300} age={f - at("Ridley")} size={50} />
    </>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, at }) => (<><LabRoom messy={false} />
      <Char id="a1" o={ASSIST1} x={620} y={1030} h={620} expr={f > at("breaking") ? "dazed" : "grin"} seed={11} />
      <Char id="a2" o={ASSIST2} x={1300} y={1030} h={600} expr={f > at("breaking") ? "pained" : "grin"} seed={12} />
      <Svg><Flask x={960} y={1000} s={1.2} liquid={f > at("breaking") ? "#8a6a3a" : C.mould} bubbles={f / 15} /></Svg>
    </>), cam: { z0: 1.05, z1: 1.1, oy: 700 } },
  { r: ({ f, at }) => (<><LabRoom /><Char id="fl" o={FLEMING} x={700} y={1030} h={640} expr="nervous" seed={3} />
      <Svg><Flask x={1320} y={780} s={1.5} liquid="#8a6a3a" bubbles={f / 15} /><BigX x={1320} y={620} s={1} t={pp(f, at("fix"))} /></Svg>
      <Label text="NOT A CHEMIST" x={1320} y={150} age={f - at("chemist")} size={56} /></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, at }) => (<><SciBg />
      <Svg><Bottle x={480} y={820} s={1.4} label="MOULD JUICE" /><Arrow x1={700} y1={560} x2={1180} y2={560} t={lin(f, 4, 22, 0, 1)} col={C.grey} />
        <PillBottle x={1420} y={800} s={2.2} /><BigX x={1420} y={600} s={1} t={pp(f, at("medicine"))} /></Svg></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, d }) => { const yr = 1929 + Math.min(10, Math.floor(lin(f, 0, d * 0.85, 0, 10.99))); return (<><Shelf dust={lin(f, 0, d, 0, 0.6)} />
      <Svg><Paper x={700} y={460} s={0.85} dust={lin(f, 0, d, 0, 0.6)} /><Bottle x={1100} y={640} s={0.9} label="PENICILLIN" level={0.5} /><Calendar x={1560} y={360} s={1.1} year={String(yr)} r={Math.sin(f / 3) * 3} /></Svg></>); }, cam: { z0: 1, z1: 1.06 } },
  { r: ({ f }) => (<><Shelf dust={0.8} /><Svg><Dish x={760} y={630} s={1.3} mould /><Paper x={1180} y={460} s={0.85} dust={0.7} /><Cobweb x={160} y={0} s={1.4} /><Cobweb x={1760} y={0} s={1.2} flip /></Svg></>), cam: { z0: 1, z1: 1.08, oy: 500 } },
  { r: ({ f, at }) => { const k = lin(f, at("shares"), at("shares") + 30, 0, 1); return (<><LabRoom messy={false} />
      <Char id="fl" o={FLEMING} x={560} y={1030} h={620} expr="smile" seed={3} />
      <Svg><Bottle x={830} y={860} s={0.8} label="MOULD" level={0.6} />
        {[[1300, 260], [1600, 480], [1350, 720]].map(([x, y], i) => (<g key={i}><Arrow x1={950} y1={620} x2={x - 120} y2={y} t={k} col={C.cardBlue} />
          <PopG f={f} at={at("labs") + i * 4} x={x} y={y}><rect x={x - 110} y={y - 70} width={220} height={140} rx={18} fill="#fff" {...ol(7)} /><Bottle x={x} y={y + 50} s={0.35} level={0.6} /></PopG></g>))}</Svg>
      <Label text="SHARED" x={1450} y={110} age={f - at("shares")} size={56} /></>); }, cam: { z0: 1, z1: 1.04 } },
  { r: ({ f }) => (<><Svg><rect width={1920} height={1080} fill={C.night} /><circle cx={960} cy={560} r={360} fill="#fff3c4" opacity={0.9} /></Svg>
      <Svg><Bottle x={960} y={760} s={1.6} label="MOULD" level={0.6} /><Sparkles x={960} y={520} t={f} r={300} n={8} /></Svg></>), cam: { z0: 1, z1: 1.14, oy: 560 } },
];

// ------------------------------------------------------------- chapter 4: the Oxford team
const team = (f: number, e: [any, any, any], y = 1030, h = 600, hammer?: number) => (<>
  <Char id="ch" o={CHAIN} x={560} y={y} h={h} expr={e[1]} seed={21} />
  <Char id="fo" o={FLOREY} x={960} y={y} h={h * 1.04} expr={e[0]} seed={22} />
  <Char id="he" o={HEATLEY} x={1360} y={y} h={h} expr={e[2]} seed={23} prop={hammer !== undefined ? ["hammer", hammer] : null} />
</>);
const ch4: Scene[] = [
  { r: ({ f }) => (<><OxfordSky t={f} /><Label text="OXFORD" x={960} y={200} age={f - 4} size={110} bg="#fff" color={C.cardBlue} /></>), cam: { z0: 1.08, z1: 1 } },
  { r: ({ f }) => (<><LabRoom messy={false} /><Svg><Paper x={960} y={235} s={0.55 + 0.04 * pp(f, 4)} r={3} /><Sparkles x={960} y={235} t={f} r={170} /></Svg>{team(f, ["neutral", "grin", "smile"])}</>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, at }) => (<><LabRoom messy={false} />{team(f, [f > at("Florey") ? "stern" : "neutral", f > at("Chain") ? "grin" : "neutral", "neutral"])}
      <Label text="HOWARD FLOREY" x={960} y={250} age={f - at("Florey")} size={48} /><Label text="THE BOSS" x={960} y={330} age={f - at("boss")} size={40} bg="#fff" color={C.cardRed} />
      <Label text="ERNST CHAIN" x={560} y={420} age={f - at("Chain")} size={48} /><Label text="THE CHEMIST" x={560} y={500} age={f - at("chemist")} size={40} bg="#fff" color={C.cardRed} />
    </>), cam: { z0: 1, z1: 1.04 } },
  { r: ({ f, at }) => (<><LabRoom messy={false} />
      <Char id="he" o={HEATLEY} x={760} y={1040} h={680} expr="grin" seed={23} prop={["hammer", Math.round(wv(f, 2.5) * 4) / 4]} />
      <Svg><PopG f={f} at={at("build")} x={1300} y={1000}><Pot x={1300} y={1000} s={1.1} /></PopG><PopG f={f} at={at("anything")} x={1560} y={1000}><Flask x={1560} y={1000} s={1} /></PopG></Svg>
      <Label text="NORMAN HEATLEY" x={760} y={220} age={f - at("Heatley")} size={52} />
    </>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f }) => (<><LabRoom messy={false} /><Svg>
      {[560, 1360].map((x) => <g key={x}><rect x={x - 340} y={360} width={680} height={340} rx={16} fill="#f4f1e6" {...ol(8)} />
        {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${x - 340 + i * 56} 360 v340`} stroke={C.ink} strokeWidth={4} />)}</g>)}
    </Svg><MiceRow f={f} y={680} /></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, at }) => (<><SciBg /><MiceRow f={f} />
      <Svg>{Array.from({ length: 8 }, (_, i) => { const x = (i < 4 ? 260 : 1100) + (i % 4) * 190; return <PopG key={i} f={f} at={at("deadly") + i * 2} x={x} y={420}><Syringe x={x - 70} y={300} s={0.8} r={-20} fill={1} /></PopG>; })}</Svg>
      <Label text="DEADLY BACTERIA" x={960} y={170} age={f - at("bacteria")} size={56} bg="#ffb3a7" /></>), cam: { z0: 1, z1: 1.04 } },
  { r: ({ f, at }) => (<><SciBg /><MiceRow f={f} split />
      <Svg><PopG f={f} at={at("penicillin")} x={540} y={300}><PenRing x={540} y={330} s={0.9} /></PopG></Svg>
      <Label text="PENICILLIN" x={540} y={200} age={f - at("penicillin")} size={54} bg={C.pen} />
      <Label text="NOTHING" x={1380} y={200} age={f - at("don't")} size={54} bg="#ddd" /></>), cam: { z0: 1, z1: 1.04 } },
  { r: ({ f, at }) => (<><SciBg col={f < 18 ? "#5a6aa0" : C.sciBg} /><MiceRow f={f} split deadRight={f >= at("dead")} /><Label text="TREATED" x={540} y={200} age={20} size={50} bg={C.pen} /><Label text="UNTREATED" x={1380} y={200} age={20} size={50} bg="#ddd" /></>), cam: { z0: 1, z1: 1.06, ox: 1380 } },
  { r: ({ f }) => (<><SciBg col="#d8f5d0" /><MiceRow f={f} split deadRight bounceLeft /><Svg><Sparkles x={540} y={600} t={f} r={360} n={8} /></Svg></>), cam: { z0: 1.06, z1: 1.12, ox: 560 } },
  { r: ({ f, at }) => (<><LabRoom messy={false} /><Char id="fo" o={FLOREY} x={760} y={1040} h={680} expr="nervous" seed={22} />
      <Svg><Bottle x={1200} y={900} s={0.5} level={0.15} label="P" /></Svg>
      <Label text="MORE!" x={1400} y={420} age={f - at("lot")} size={90 + 30 * pp(f, at("lot"))} bg="#fff" color={C.cardRed} /></>), cam: { z0: 1, z1: 1.06 } },
  { r: ({ f, at }) => (<><LabRoom messy={false} />
      <Svg>{Array.from({ length: 10 }, (_, i) => i === 2 || i === 7 ? null : <PopG key={i} f={f} at={at("factory") + i * 2} x={160 + i * 180} y={640}><Bottle x={160 + i * 180} y={640} s={0.5} level={0.7} /></PopG>)}</Svg>
      <Char id="ch" o={CHAIN} x={460} y={1030} h={560} expr="grin" seed={21} /><Char id="he" o={HEATLEY} x={1460} y={1030} h={560} expr="laugh" seed={23} wave={wv(f)} />
      <Label text="PENICILLIN FACTORY" x={960} y={500} age={f - at("factory")} size={60} /></>), cam: { z0: 1.04, z1: 1 } },
  { r: ({ f, at }) => (<><SciBg col="#e8f0f4" /><Svg>
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <PopG key={`${r}${c}`} f={f} at={at("bedpans") - 6 + (r * 3 + c) * 2} x={420 + c * 540} y={300 + r * 220}><Bedpan x={420 + c * 540} y={300 + r * 220} s={1} /></PopG>))}
    </Svg><Label text="BEDPANS!" x={960} y={110} age={f - at("bedpans")} size={70} /></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, at }) => (<><LabRoom messy={false} /><Char id="he" o={HEATLEY} x={520} y={1040} h={640} expr="grin" seed={23} />
      <Svg>{[0, 1, 2].map((r) => [0, 1, 2].map((c) => <PopG key={`${r}${c}`} f={f} at={at("pottery") + (r * 3 + c) * 2} x={1000 + c * 300} y={980 - r * 150}><Pot x={1000 + c * 300} y={980 - r * 150} s={1} /></PopG>))}</Svg>
      <Label text="HEATLEY'S POTS" x={1300} y={300} age={f - at("pottery")} size={56} /></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f }) => (<><Ward /><Svg><Bed x={1000} y={820} s={1.2} /></Svg><Char id="pa" o={PATIENT} x={870} y={620} h={380} mode="sit" expr="pained" seed={41} /><Char id="nu" o={NURSE} x={1600} y={1040} h={560} expr="smile" seed={31} />
      <Label text="RADCLIFFE INFIRMARY" x={420} y={460} age={f - 14} size={50} bg="#fff" color={C.cardBlue} /></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, at }) => (<><Ward /><Svg><Bed x={1000} y={820} s={1.2} /></Svg>
      <Char id="pa" o={PATIENT} x={870} y={620} h={380} mode="sit" expr="pained" seed={41} />
      <Label text="ALBERT ALEXANDER" x={960} y={140} age={f - at("Alexander")} size={56} />
      <Label text="POLICE OFFICER" x={960} y={225} age={f - at("police")} size={42} bg="#22345f" color="#fff" /></>), cam: { z0: 1, z1: 1.06, ox: 900 } },
  { r: ({ f, at }) => { const better = f > at("better"); return (<><Ward /><Svg><Bed x={1000} y={820} s={1.2} /></Svg>
      <Char id="pa" o={PATIENT} x={870} y={620} h={380} mode="sit" expr={better ? "grin" : "pained"} seed={41} />
      <Char id="fo" o={FLOREY} x={1560} y={1050} h={620} expr={better ? "grin" : "neutral"} seed={22} />
      <Svg><Syringe x={1340} y={560} s={1} r={-60} fill={lin(f, 0, at("better"), 1, 0.2)} />{better && <Sparkles x={870} y={420} t={f} r={200} />}</Svg></>); }, cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, at }) => (<><Ward /><Svg><Bed x={1000} y={820} s={1.2} /></Svg>
      <Char id="pa" o={PATIENT} x={870} y={620} h={380} mode="sit" expr="nervous" seed={41} />
      <Char id="fo" o={FLOREY} x={1560} y={1050} h={620} expr={f > at("out") ? "shock" : "neutral"} seed={22} />
      <Svg><Bottle x={1330} y={640} s={1.25} level={0} label="EMPTY" r={-12} /></Svg></>), cam: { z0: 1, z1: 1.08, ox: 1400 } },
  { r: ({ f }) => (<><LabRoom messy={false} />
      <Char id="ch" o={CHAIN} x={560} y={1030} h={600} expr="nervous" seed={21} /><Char id="he" o={HEATLEY} x={1360} y={1030} h={600} expr="pained" seed={23} />
      <Svg><Flask x={960} y={1000} s={1.4} liquid="#f2d64a" bubbles={f / 15} /><Arrow x1={960} y1={620} x2={960} y2={430} t={lin(f, 20, 40, 0, 1)} col={C.pen} /><Syringe x={960} y={180} s={1} r={0} fill={lin(f, 30, 70, 0, 1)} /></Svg></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f }) => (<><Ward dark={0.55} /><Svg><Bed x={1000} y={820} s={1.2} empty /></Svg></>), cam: { z0: 1, z1: 1.08 } },
  { r: ({ f, at }) => (<><SciBg /><Svg><Syringe x={760} y={360} s={2.2} fill={0.08} r={0} /></Svg>
      <Label text="IT WORKED" x={1320} y={380} age={f - at("worked")} size={64} bg="#c8f0c0" />
      <Label text="NOT ENOUGH" x={1320} y={560} age={f - at("enough")} size={64} bg="#ffb3a7" /></>), cam: { z0: 1, z1: 1.05 } },
];

// ------------------------------------------------------------- chapter 5: the melon
const ch5: Scene[] = [
  { r: ({ f, d }) => (<><Hills sky="#9fb3c8" t={f} />
      {[0, 1, 2, 3, 4].map((i) => <Char key={i} id={`so${i}`} o={SOLDIER(i)} x={lin(f, 0, d, -200, 500) + i * 300} y={1000} h={480} mode="march" expr={i === 2 ? "pained" : "stern"} seed={50 + i} />)}
      <Svg><PopG f={f} at={20} x={1700} y={300}><RedCross x={1700} y={300} s={1} /></PopG></Svg></>), cam: { z0: 1, z1: 1.04 } },
  { r: ({ f }) => (<><SciBg col="#ffe1d8" /><Svg><Finger />{[0, 1, 2].map((i) => <PopG key={i} f={f} at={14 + i * 10} x={760 + i * 200} y={240}><Staph x={760 + i * 200} y={240} s={0.7} mood="evil" wob={f / 4} /></PopG>)}</Svg>
      <Label text="DEADLY" x={960} y={700} age={f - 30} size={66} bg="#ffb3a7" /></>), cam: { z0: 1, z1: 1.08 } },
  { r: ({ f, d }) => { const p = lin(f, 6, d - 6, 0, 1), x = 1590 + (330 - 1590) * p, y = 560 + (430 - 560) * p - Math.sin(p * Math.PI) * 280; return (<><MapBg />
      <Svg><path d={`M1590 560 Q960 ${495 - 560} 330 430`} fill="none" stroke="#fff" strokeWidth={8} strokeDasharray="20 20" opacity={0.7} /><Plane x={x} y={y} s={0.9} r={180 + (p < 0.5 ? 12 : -12)} /></Svg></>); }, cam: { z0: 1, z1: 1.04 } },
  { r: ({ f }) => (<><Factory t={f} /><Svg>{[300, 720, 1140, 1560].map((x, i) => <Tank key={x} x={x} y={760} s={1} t={f + i * 15} />)}</Svg>
      <Label text="GIANT TANKS" x={960} y={130} age={f - 10} size={60} /></>), cam: { z0: 1.06, z1: 1 } },
  { r: ({ f }) => (<><SciBg /><Svg>{Array.from({ length: 12 }, (_, i) => <Dish key={i} x={300 + (i % 6) * 264} y={360 + Math.floor(i / 6) * 300} s={0.95} staph={false} mould />)}
      <Magnifier x={300 + ((f * 12) % 1500)} y={480 + Math.sin(f / 10) * 120} s={1} /></Svg><Label text="THE HUNT FOR BETTER MOULD" x={960} y={130} age={f - 6} size={54} /></>), cam: { z0: 1, z1: 1.04 } },
  { r: ({ f, at }) => (<><Market /><Svg>
      {[[420, 770], [600, 770], [780, 770], [1140, 770], [1320, 770], [1500, 770], [510, 640], [690, 640], [1230, 640], [1410, 640]].map(([x, y], i) => <Melon key={i} x={x} y={y + 20} s={0.85} />)}
      <Melon x={960} y={790} s={1.25} mould glow={pp(f, at("cantaloupe"))} />
    </Svg></>), cam: { z0: 1, z1: 1.1, ox: 960, oy: 700 } },
  { r: ({ f, d }) => { const h = lin(f, 10, d - 10, 40, 520); return (<><SciBg /><Svg>
      <rect x={520} y={740 - 80} width={260} height={80} fill={C.grey} {...ol(8)} /><rect x={1140} y={740 - h} width={260} height={h} fill={C.mould} {...ol(8)} />
      <path d="M400 740 h1120" {...ol(10)} />
      <text x={650} y={800} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={50} fill={C.ink}>OLD MOULD</text>
      <text x={1270} y={800} textAnchor="middle" fontFamily="Luckiest Guy" fontSize={50} fill={C.ink}>MELON MOULD</text>
      <Melon x={1270} y={740 - h - 10} s={0.7} mould />
    </Svg></>); }, cam: { z0: 1, z1: 1.04 } },
  { r: ({ f }) => (<><Factory t={f} />
      <Svg>{[300, 1620].map((x, i) => <Tank key={x} x={x} y={760} s={0.9} t={f + i * 20} />)}
        {Array.from({ length: 12 }, (_, i) => <Bottle key={i} x={((i * 170 + f * 6) % 2040) - 60} y={760} s={0.38} level={0.7} label="P" />)}</Svg>
      {[0, 1, 2].map((i) => <Char key={i} id={`w${i}`} o={WORKER(i)} x={660 + i * 300} y={940} h={380} expr="grin" wave={i === 1 ? wv(f) : undefined} seed={60 + i} />)}
    </>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f }) => (<><Beach t={f} />{[0, 1, 2, 3].map((i) => <Char key={i} id={`so${i}`} o={SOLDIER(i)} x={360 + i * 400} y={1010 + (i % 2) * 30} h={420} expr="stern" seed={50 + i} />)}</>), cam: { z0: 1.06, z1: 1 } },
  { r: ({ f, at }) => (<><Beach t={f} /><Svg>{Array.from({ length: 14 }, (_, i) => { const r = Math.floor(i / 5), c = i % 5; return (
      <PopG key={i} f={f} at={at("million") - 14 + i * 2} x={560 + c * 200 + r * 100} y={1000 - r * 150}><Crate x={560 + c * 200 + r * 100} y={1000 - r * 150} s={0.9} /></PopG>); })}</Svg></>), cam: { z0: 1, z1: 1.06, oy: 800 } },
  { r: ({ f, at }) => (<><Hills t={f} />
      <Char id="so1" o={SOLDIER(1)} x={760} y={1020} h={620} expr={f > at("heal") ? "laugh" : "pained"} seed={51} wave={f > at("heal") ? wv(f) : undefined} />
      <Char id="nu" o={NURSE} x={1220} y={1020} h={580} expr="grin" seed={31} />
      <Svg><rect x={700} y={500} width={120} height={36} rx={14} fill="#fff" {...ol(5)} transform="rotate(-12 760 518)" />{f > at("heal") && <Sparkles x={760} y={520} t={f} r={220} />}<RedCross x={1620} y={300} s={0.8} /></Svg></>), cam: { z0: 1, z1: 1.05 } },
];

// ------------------------------------------------------------- chapter 6: two hundred million
const ch6: Scene[] = [
  { r: ({ f, at }) => (<><Stage />
      <Char id="ch" o={CHAIN} x={560} y={960} h={560} expr="grin" seed={21} /><Char id="fl" o={FLEMING} x={960} y={960} h={580} expr="laugh" seed={3} /><Char id="fo" o={FLOREY} x={1360} y={960} h={570} expr="grin" seed={22} />
      <Svg>{[560, 960, 1360].map((x, i) => <PopG key={x} f={f} at={at("Nobel") + i * 4} x={x} y={640}><Medal x={x} y={700} s={0.5} r={Math.sin(f / 8 + i) * 8} /></PopG>)}</Svg></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, at }) => (<><Stage /><Char id="fl" o={FLEMING} x={800} y={960} h={620} expr={f > at("warning") ? "stern" : "neutral"} seed={3} />
      <Svg><Lectern x={800} y={970} s={1} /><PopG f={f} at={at("warning")} x={1400} y={500}><WarnSign x={1400} y={500} s={1.4} r={Math.sin(f / 6) * 5} /></PopG></Svg></>), cam: { z0: 1, z1: 1.06 } },
  { r: ({ f, at }) => (<><SciBg col="#ffd1c4" /><Svg>
      <PenRing x={420} y={560} s={0.5} mood="shock" />
      {[[960, 520], [1300, 420], [1340, 700]].map(([x, y], i) => <g key={i}><Staph x={x} y={y} s={1.1} mood="evil" wob={f / 4 + i} />
        {f > at("survive") && <path d={`M${x - 80} ${y - 60} q80 -110 160 0 z`} fill="#6f7b3c" {...ol(7)} />}</g>)}
    </Svg><Label text="TOO LITTLE" x={420} y={360} age={f - at("little")} size={56} bg="#ffb3a7" /></>), cam: { z0: 1, z1: 1.06 } },
  { r: ({ f, at }) => (<><Pharmacy /><Svg><PillBottle x={960} y={700} s={2.4} /><Calendar x={1460} y={520} s={0.9} year="RX" /></Svg>
      <Label text="AS PRESCRIBED" x={960} y={140} age={f - at("exactly")} size={62} /></>), cam: { z0: 1, z1: 1.06 } },
  { r: ({ f }) => (<><Hills t={f} />{crowd(f, [9], 1090, 0, 300, 5, 4)}<Svg><Question x={960} y={420} s={1.3 + 0.08 * Math.sin(f / 5)} /></Svg></>), cam: { z0: 1, z1: 1.08 } },
  { r: ({ f, d }) => (<><Pharmacy /><Svg><PenRing x={960} y={560} s={2.2} mood="happy" r={Math.sin(f / 8) * 8} /><Sparkles x={960} y={560} t={f} r={330} n={10} /></Svg></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f }) => (<><Pharmacy /><Char id="p3" o={PERSON(3)} x={700} y={1040} h={600} expr="grin" seed={71} />
      <Char id="nu" o={NURSE} x={1240} y={1040} h={580} expr="smile" seed={31} wave={wv(f)} /><Svg><PillBottle x={880} y={760} s={0.9} /></Svg></>), cam: { z0: 1, z1: 1.05 } },
  { r: ({ f, d, at }) => { const n = Math.round(lin(f, 0, Math.max(at("lives") , 20), 0, 200) ) * 1e6; return (<><Hills t={f} />
      {crowd(f, [12, 13, 14, 15], 700, 110, 210, 3, 0, Math.max(20, d * 0.6))}
      {f < at("lives") && <Label text={n.toLocaleString("en-US")} x={960} y={300} age={4} size={90} bg="#fff" color={C.cardRed} />}</>); }, cam: { z0: 1, z1: 1.06 } },
  { r: ({ f }) => (<><Hills t={f} />{crowd(f, [16, 18, 20, 22], 640, 120, 170, 9, 0, 1)}</>), cam: { z0: 1.12, z1: 1 } },
  { r: ({ f, at }) => (<><LabRoom />
      <Char id="fl" o={FLEMING} x={760} y={1030} h={660} expr={f > at("dishes") ? "laugh" : "grin"} seed={3} wave={f > at("dishes") ? wv(f) : undefined} />
      <Svg><DishStack x={1300} y={1040} n={8} s={1.5} tilt={6} /><Dish x={1350} y={1040 - 8 * 46} s={1.35} mould />{f > at("dishes") && <Sparkles x={1350} y={640} t={f} r={170} />}</Svg></>), cam: { z0: 1, z1: 1.08, ox: 1000, oy: 650 } },
];

export const SCENES: Scene[][] = [ch1, ch2, ch3, ch4, ch5, ch6];
