// Violet Jessop: every shot, timed to the narration (timing.json from scripts/history_voice.py).
import React from "react";
import TIMING from "./timing.json";
import { INK, Stickman, Look, StickProps } from "../_kit/Stickman";
import { Big, Board, Cam, clamp, ease, EndCard, fadeIn, Label, lerp, pop, Svg, Tally, WordCard } from "../_kit/Common";
import { MapScene } from "../_kit/MapScene";
import { Cruiser, Lifeboat, Liner, Propeller, Sea, SmallShip } from "../_kit/Ship";
import { C } from "./cast";
import { Bed, BoatDeck, Bridge, CabinNight, Clouds, Convent, Cottage, DawnIce, DeckRail, Desk, Dock, Hen, Mess, NightOcean, Office, Pampas, Sky, Solent, StormRoom, Study, Ward, Bedroom } from "./sets";

export const FPS = 30;
type Line = { id: string; s: number; e: number; words: { w: string; s: number; e: number }[] };
const LINES: Record<string, Line> = Object.fromEntries((TIMING as any).lines.map((l: Line) => [l.id, l]));
export const TOTAL = Math.ceil(((TIMING as any).dur + 0.6) * FPS);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** absolute frame of a word (first word containing `w`, after `nth` matches) in line `id`; line start if not found */
export const wf = (id: string, w?: string, nth = 0): number => {
  const l = LINES[id];
  if (!l) throw new Error("no line " + id);
  if (!w) return Math.round(l.s * FPS);
  let k = 0;
  for (const x of l.words) if (norm(x.w).includes(norm(w))) { if (k++ === nth) return Math.round(x.s * FPS); }
  return Math.round(l.s * FPS);
};
export const lineEnd = (id: string) => Math.round(LINES[id].e * FPS);

type Ctx = { f: number; d: number; t0: number; at: (id: string, w?: string, nth?: number) => number };
type Shot = { at: number; r: (c: Ctx) => React.ReactNode };
const S = (id: string, w: string | undefined, r: Shot["r"], nth = 0): Shot => ({ at: Math.max(0, wf(id, w, nth) - 3), r });

const Man: React.FC<Omit<StickProps, "look"> & { c: keyof typeof C | Look }> = ({ c, ...p }) => <Stickman look={typeof c === "string" ? C[c] : c} {...p} />;
/** character lying in bed (rotated) */
const Lying: React.FC<{ x: number; y: number; c: keyof typeof C; f: number; expr?: any; s?: number }> = ({ x, y, c, f, expr = "sad", s = 1 }) => (
  <g transform={`translate(${x},${y}) rotate(-90)`}><Man c={c} x={0} y={0} s={s} frame={f} expr={expr} /></g>
);
const Bandage: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x},${y - 268 * s}) scale(${s})`} stroke={INK} strokeWidth={3}><path d="M-38,-14 Q0,-30 38,-14 L36,0 Q0,-14 -36,0 Z" fill="#fff" /><path d="M24,-20 l14,-10 l2,12 Z" fill="#fff" /></g>
);
const Burst: React.FC<{ x: number; y: number; f: number; at: number; s?: number }> = ({ x, y, f, at, s = 1 }) => {
  const t = clamp((f - at) / 14);
  if (f < at) return null;
  return (
    <g transform={`translate(${x},${y}) scale(${s * (0.4 + t * 0.9)})`} opacity={1 - clamp((f - at - 20) / 20)}>
      <path d={Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 90 : 190; const a = (i / 16) * Math.PI * 2; return `${i ? "L" : "M"}${Math.cos(a) * r},${Math.sin(a) * r}`; }).join(" ") + "Z"} fill="#f7c948" stroke={INK} strokeWidth={6} />
      <path d={Array.from({ length: 12 }, (_, i) => { const r = i % 2 ? 40 : 100; const a = (i / 12) * Math.PI * 2 + 0.3; return `${i ? "L" : "M"}${Math.cos(a) * r},${Math.sin(a) * r}`; }).join(" ") + "Z"} fill="#f26b3a" />
    </g>
  );
};
const Splash: React.FC<{ x: number; y: number; f: number; at: number; s?: number }> = ({ x, y, f, at, s = 1 }) => {
  if (f < at) return null;
  const t = clamp((f - at) / 18);
  return <g transform={`translate(${x},${y}) scale(${s},${s * (0.2 + Math.sin(t * Math.PI) * 1.1)})`} fill="#e8f4fb" stroke={INK} strokeWidth={4}><path d="M-120,0 L-90,-160 L-50,-60 L0,-220 L40,-70 L90,-170 L120,0 Z" /></g>;
};
const Ships3: React.FC<{ f: number; flash?: number[] }> = ({ f, flash = [] }) => (
  <g>
    {[["OLYMPIC", "#1b1b20", undefined, false], ["TITANIC", "#1b1b20", undefined, false], ["BRITANNIC", "#f4f4f0", "#3f9a52", true]].map(([nm, hull, band, cr], i) => (
      <g key={i}>
        <Liner x={340 + i * 620} y={712} s={0.4} f={f + i * 20} hull={hull as string} band={band as string} crosses={cr as boolean} />
        {flash[i] !== undefined && f >= flash[i] ? <g opacity={0.5 + 0.5 * Math.sin((f - flash[i]) / 2)}><rect x={340 + i * 620 - 290} y={460} width={580} height={220} rx={30} fill="none" stroke="#e63b2e" strokeWidth={10} /></g> : null}
      </g>
    ))}
  </g>
);

// ---------------------------------------------------------------- SHOTS
export const SHOTS: Shot[] = [
  // ===== 1. HOOK
  S("h1", undefined, ({ f, d, at }) => (
    <Svg bg="#9cc4e0"><Cam f={f} dur={d} z0={1} z1={1.12} cy={560}>
      <Sky top="#7fb3da" bot="#e3eff5" /><Clouds f={f} y={140} /><Sea f={f} y={700} />
      <Liner x={960 - 60 + f * 0.6} y={720} s={0.95} f={f} name="TITANIC" /><Sea f={f} y={748} />
    </Cam><Label f={f} at={at("h1", "titanic")} text="TITANIC" y={240} size={80} /></Svg>
  )),
  S("h2", undefined, ({ f, d, at }) => (
    <Svg bg="#9cc4e0"><Cam f={f} dur={d} z0={1.04} z1={1}>
      <Sky top="#7fb3da" bot="#e3eff5" /><Clouds f={f} y={120} /><Sea f={f} y={700} />
      <Ships3 f={f} /><Sea f={f} y={724} />
    </Cam>
      <Label f={f} at={at("h2", "olympic")} x={340} y={380} text="OLYMPIC" size={54} />
      <Label f={f} at={at("h2", "sister")} x={960} y={380} text="TITANIC" size={54} />
      <Label f={f} at={at("h2", "britannic")} x={1580} y={380} text="BRITANNIC" size={54} />
      <Big f={f} at={at("h2", "sister")} y={880} text="3 sister ships" size={84} color="#fff" />
    </Svg>
  )),
  S("h3", undefined, ({ f }) => <WordCard f={f} text="The strange part..." size={130} />),
  S("h4", undefined, ({ f, d, at }) => {
    const walkX = lerp(120, 1820, clamp(f / (d - 10)));
    return (
      <Svg bg="#9cc4e0"><Cam f={f} dur={d} z0={1} z1={1.04}>
        <Sky top="#7fb3da" bot="#e3eff5" /><Clouds f={f} y={120} /><Sea f={f} y={700} />
        <Ships3 f={f} flash={[at("h4", "exact"), at("h4", "each"), at("h4", "disaster")]} /><Sea f={f} y={724} />
        <Man c="violet" x={walkX} y={940} s={0.62} frame={f} pose="walk" expr="calm" />
      </Cam>
        <Label f={f} at={at("h4", "all")} y={250} text="On board all three" size={70} />
        <Big f={f} at={at("h4", "disaster")} y={430} text="DISASTER x3" size={100} color="#f26b3a" />
      </Svg>
    );
  }),
  S("h5", undefined, ({ f, d, at }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.08} cy={600}>
      <Man c="violet" x={960} y={920} s={1.6} frame={f} expr="happy" pose="wave" />
    </Cam><Label f={f} at={at("h5", "violet")} y={300} text="VIOLET JESSOP" size={84} /></Svg>
  )),
  S("h6", undefined, ({ f, d, at }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1.08} z1={1}>
      <g opacity={0.9}>
        {[0, 1, 2].map((i) => <g key={i} transform={`translate(${380 + i * 580},560) rotate(${clamp((f - 10 - i * 12) / 40) * (i === 0 ? 3 : 12)})`}><Liner x={0} y={0} s={0.32} f={f} smoke={false} hull={i === 2 ? "#f4f4f0" : "#1b1b20"} band={i === 2 ? "#3f9a52" : undefined} crosses={i === 2} /></g>)}
      </g>
      <Man c="violet" x={lerp(300, 1500, clamp(f / d))} y={980} s={1.1} frame={f} pose="walk" expr="calm" />
    </Cam><Big f={f} at={at("h6", "keep")} y={250} text="How did she keep walking away?" size={86} /></Svg>
  )),

  // ===== 2. ARGENTINA + ENGLAND
  S("a1", undefined, ({ f, at }) => (
    <MapScene f={f} keys={[{ at: 0, lon: 0, lat: 15, span: 380 }, { at: 46, lon: -62, lat: -30, span: 90 }, { at: 110, lon: -62.3, lat: -38.5, span: 22 }]}
      highlight={{ Argentina: "#f2a541" }}
      markers={[{ lon: -62.27, lat: -38.72, label: "Bahía Blanca", at: at("a1", "blanca") - 6, dy: -130 }]}
    ><Label f={f} at={at("a1", "eighteen")} x={960} y={860} text="1887" size={90} /></MapScene>
  )),
  S("a2", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={900} cy={600} z0={1} z1={1.07}>
      <Pampas f={f} />
      <Man c="father" x={720} y={900} frame={f} pose="hips" expr="happy" seed={2} />
      <Man c="mother" x={900} y={900} frame={f} pose="wave" expr="happy" seed={3} />
    </Cam><Label f={f} at={at("a2", "irish")} y={300} text="Irish immigrants" size={70} /><Label f={f} at={at("a2", "sheep")} x={1350} y={480} text="sheep farmers" size={52} rot={-4} /></Svg>
  )),
  S("a3", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={960} cy={700} z0={1.05} z1={1.12}>
      <Pampas f={f} />
      <Man c="violetKid" x={760} y={930} frame={f} pose="baby" prop={{ kind: "baby" }} expr="worried" seed={1} />
      <Man c="kidA" x={560} y={930} frame={f} pose="armsUp" expr="happy" seed={4} />
      <Man c="kidB" x={950} y={930} frame={f} pose="walk" walk={1.3} expr="happy" seed={5} />
      <Man c="kidC" x={1100} y={930} frame={f} pose="pointL" expr="angry" seed={6} />
      <Man c="kidD" x={1240} y={930} frame={f} pose="armsUp" expr="surprised" seed={7} />
    </Cam><Label f={f} at={at("a3", "eldest")} y={280} text="Eldest of 9" size={80} /></Svg>
  )),
  S("a4", undefined, ({ f, d }) => (
    <Svg><Cam f={f} dur={d} cx={1100} cy={650} z0={1.05} z1={1.15}>
      <Bedroom f={f} night />
      <Lying x={1300} y={668} c="violetSick" f={f} expr="pain" s={1.25} />
      <Man c="mother" x={640} y={950} frame={f} pose="hug" expr="worried" seed={3} look_dir={1} />
    </Cam></Svg>
  )),
  S("a5", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1050} cy={620} z0={1.12} z1={1.05}>
      <Bedroom f={f} night />
      <Lying x={1300} y={668} c="violetSick" f={f} expr="pain" s={1.25} />
      <Man c="doctor1" x={560} y={950} frame={f} pose="holdR" prop={{ kind: "bag" }} expr="worried" seed={8} talk={f < at("a5", "and") - 0} look_dir={1} />
      <Man c="doctor2" x={1620} y={950} frame={f} pose={f > at("a5", "expect") ? "sign" : "stand"} prop={f > at("a5", "expect") ? { kind: "sign", text: "Bad news" } : undefined} expr="sad" seed={9} look_dir={-1} />
    </Cam><Label f={f} at={at("a5", "tuberculosis")} y={250} text="Tuberculosis?" size={74} /></Svg>
  )),
  S("a6", undefined, ({ f, d }) => (
    <Svg><Cam f={f} dur={d} cx={1050} cy={620} z0={1.08} z1={1.12}>
      <Bedroom f={f} />
      <Man c="violetKid" x={1180} y={700} s={1.2} frame={f} pose="armsUp" expr="happy" />
      <Man c="doctor1" x={560} y={950} frame={f} pose="scared" expr="surprised" seed={8} look_dir={1} />
      <Man c="doctor2" x={1620} y={950} frame={f} pose="armsUp" expr="surprised" seed={9} look_dir={-1} />
    </Cam><Big f={f} at={6} y={240} text="She survived." size={100} /></Svg>
  )),
  S("a7", undefined, ({ f, d, at }) => (
    <Svg bg="#3a2e26"><Cam f={f} dur={d} z0={1} z1={1.05}>
      <Board f={f} at={2} text="Survived: 1" />
      <Man c="violetKid" x={1560} y={1010} s={1.1} frame={f} pose="pointL" expr="happy" />
    </Cam><Big f={f} at={at("a7", "habit")} y={860} text="It becomes a habit" size={70} color="#f2c94c" /></Svg>
  )),
  S("a8", undefined, ({ f, d }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.06} cy={620}>
      <Man c={{ ...C.mother, outfit: { top: "#1c1c22", sleeves: "#1c1c22", skirt: "#1c1c22" } }} x={820} y={920} s={1.2} frame={f} expr="sad" pose="hug" />
      <Man c="violetSchool" x={1060} y={920} s={1.2} frame={f} expr="sad" />
      <Man c="kidA" x={1240} y={920} s={1.2} frame={f} expr="sad" />
      <Man c="kidB" x={620} y={920} s={1.2} frame={f} expr="sad" />
    </Cam><Label f={f} at={8} y={260} text="Father dies, 1903" size={70} /></Svg>
  )),
  S("a8", "moved", ({ f, at }) => (
    <MapScene f={f} keys={[{ at: 0, lon: -35, lat: 5, span: 150 }, { at: 70, lon: -25, lat: 10, span: 140 }]}
      highlight={{ Argentina: "#f2a541", "United Kingdom": "#e66f5c" }}
      routes={[{ pts: [[-62.3, -38.7], [-45, -25], [-30, -5], [-20, 15], [-12, 35], [-5, 48], [-1.4, 50.9]], at: 4, dur: 50 }]}
      markers={[{ lon: -1.4, lat: 50.9, label: "England", at: 48, dy: -100 }]}
    />
  )),
  S("a9", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1100} cy={620} z0={1} z1={1.08}>
      <Dock f={f} />
      <Man c="motherStew" x={1300} y={720} s={0.8} frame={f} pose="wave" expr="happy" />
      <Man c="gent" x={500} y={960} frame={f} pose="walk" walk={0.8} expr="neutral" seed={4} />
      <Man c="lady" x={760} y={960} frame={f} expr="happy" seed={5} />
    </Cam><Label f={f} at={at("a9", "stewardess")} y={260} text="Stewardess" size={74} /></Svg>
  )),
  S("a9", "convent", ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={960} cy={640} z0={1.04} z1={1.1}>
      <Convent f={f} />
      <Man c="nun1" x={560} y={960} frame={f} pose="pointR" expr="calm" seed={2} />
      <Man c="nun2" x={1400} y={960} frame={f} prop={{ kind: "book" }} pose="holdR" expr="suspicious" seed={3} />
      <Man c="violetSchool" x={860} y={960} frame={f} expr="happy" seed={4} />
      <Man c="girl1" x={1060} y={960} frame={f} expr="neutral" seed={5} />
    </Cam><Label f={f} at={4} y={250} text="Convent school" size={70} /></Svg>
  )),
  S("a10", undefined, ({ f, d }) => (
    <Svg><Cam f={f} dur={d} cx={1100} cy={650} z0={1.05} z1={1.13}>
      <Bedroom f={f} />
      <Lying x={1300} y={668} c="motherSick" f={f} expr="sad" s={1.0} />
      <Man c="violetSchool" x={700} y={950} frame={f} pose="hug" expr="worried" look_dir={1} />
    </Cam></Svg>
  )),
  S("a11", undefined, ({ f, at }) => <WordCard f={f} text="1908" sub={f > at("a11", "twenty") ? "Violet, age 21" : undefined} at={0} size={190} />),
  S("a12", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1100} cy={620} z0={1} z1={1.05}>
      <Office f={f} />
      <Man c="manager" x={1360} y={760} frame={f} pose="hips" expr="suspicious" seed={2} />
      <Desk />
      <Man c="clerk" x={1820} y={960} frame={f} prop={{ kind: "clipboard" }} pose="holdR" expr="neutral" seed={5} />
      <Man c="violetSchool" x={620} y={960} s={1.15} frame={f} expr="happy" look_dir={1} />
    </Cam></Svg>
  )),
  S("a13", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1250} cy={560} z0={1.12} z1={1.2}>
      <Office f={f} />
      <Man c="manager" x={1360} y={760} frame={f} pose="pointL" expr="suspicious" talk seed={2} look_dir={-1} />
      <Desk />
      <Man c="violetSchool" x={760} y={960} s={1.15} frame={f} expr="surprised" look_dir={1} />
    </Cam><Label f={f} at={at("a13", "young")} x={700} y={300} text="Too young" size={64} rot={-4} /><Label f={f} at={at("a13", "pretty")} x={1250} y={330} text="Too pretty" size={64} rot={3} /></Svg>
  )),
  S("a14", undefined, ({ f, d }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.06} cy={620}>
      <Man c="friend2" x={560} y={920} s={1.2} frame={f} expr="calm" seed={3} />
      <Man c={{ ...C.motherStew, hairColor: "#9a9a9a", glasses: true }} x={800} y={920} s={1.2} frame={f} expr="calm" seed={6} />
      <Man c="manager" x={1260} y={920} s={1.2} frame={f} pose="sign" prop={{ kind: "sign", text: "Older. Plainer." }} expr="happy" seed={2} />
    </Cam></Svg>
  )),
  S("a15", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1000} cy={620} z0={1} z1={1.08}>
      <Office f={f} />
      <Man c="manager" x={1360} y={760} frame={f} expr="suspicious" seed={2} look_dir={-1} />
      <Desk />
      <Man c="violetPlain" x={lerp(200, 700, clamp(f / 50))} y={960} s={1.15} frame={f} pose={f > at("a15", "boring") ? "sign" : "walk"} prop={f > at("a15", "boring") ? { kind: "sign", text: "Very boring" } : undefined} expr="calm" />
    </Cam><Label f={f} at={at("a15", "dullest")} y={260} text="Dullest clothes" size={70} /></Svg>
  )),
  S("a16", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1150} cy={620} z0={1} z1={1.08}>
      <Dock f={f} name="ORINOCO" />
      <Man c="violet" x={lerp(1200, 1390, clamp(f / d))} y={lerp(840, 610, clamp(f / d))} s={0.85} frame={f} pose="walk" expr="happy" />
      <Man c="manager" x={700} y={960} frame={f} pose="wave" expr="happy" seed={2} />
    </Cam><Label f={f} at={at("a16", "orinoco")} y={250} text="First ship: ORINOCO" size={70} /></Svg>
  )),

  // ===== 3. OLYMPIC
  S("o1", undefined, ({ f }) => <WordCard f={f} text="1911" size={190} />),
  S("o1", "white", ({ f, d, at }) => (
    <Svg bg="#9cc4e0"><Cam f={f} dur={d} z0={1.12} z1={1} cy={560}>
      <Sky top="#7fb3da" bot="#e3eff5" /><Clouds f={f} y={120} /><Sea f={f} y={700} />
      <Liner x={1000 + f * 0.8} y={720} s={1.05} f={f} name="OLYMPIC" /><Sea f={f} y={750} />
      <SmallShip x={180} y={720} s={0.18} f={f} funnels={1} />
    </Cam>
      <Label f={f} at={at("o1", "white")} y={240} text="White Star Line" size={64} />
      <Label f={f} at={at("o1", "olympic")} x={960} y={360} text="OLYMPIC" size={84} />
      <Big f={f} at={at("o1", "biggest")} y={920} text="One of the biggest ships in the world" size={64} />
    </Svg>
  )),
  S("o2", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={900} cy={600} z0={1} z1={1.08}>
      <Bridge f={f} />
      <Man c="smith" x={1180} y={1000} s={1.1} frame={f} expr="calm" pose="holdR" seed={3} look_dir={-0.5} />
      <Man c="sailorA" x={700} y={1000} frame={f} pose="salute" expr="neutral" seed={4} />
      <Man c="violet" x={350} y={1000} s={0.95} frame={f} prop={{ kind: "tray" }} pose="holdR" expr="happy" seed={5} />
    </Cam><Label f={f} at={at("o2", "edward")} y={240} text="Captain Edward Smith" size={70} /></Svg>
  )),
  S("o3", undefined, ({ f, d }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1.05} z1={1.14} cy={560}>
      <Man c="smith" x={960} y={980} s={1.6} frame={f} expr="calm" pose="wave" />
    </Cam><Big f={f} at={4} x={960} y={200} text="Remember him." size={90} color="#f2c94c" /></Svg>
  )),
  S("o4", undefined, ({ f, at }) => (
    <MapScene f={f} keys={[{ at: 0, lon: -3, lat: 53, span: 22 }, { at: 70, lon: -1.3, lat: 50.8, span: 3.2 }]}
      highlight={{ "United Kingdom": "#e66f5c" }}
      markers={[{ lon: -1.4, lat: 50.9, label: "Southampton", at: at("o4", "southampton") - 4, dy: -130, dx: -60 }]}
    ><Label f={f} at={at("o4", "september")} x={960} y={860} text="20 September 1911" size={70} /></MapScene>
  )),
  S("o5", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} z0={1} z1={1.05} cy={600}>
      <Solent f={f} />
      <Liner x={620 + f * 0.9} y={720} s={0.62} f={f} name="OLYMPIC" />
      <Cruiser x={1420 + f * 1.1} y={780} s={0.5} f={f} />
    </Cam><Label f={f} at={at("o5", "hawke")} x={1460} y={420} text="HMS Hawke" size={62} /><Label f={f} at={at("o5", "royal")} x={1460} y={300} text="Royal Navy cruiser" size={46} /></Svg>
  )),
  S("o6", undefined, ({ f, d }) => {
    const t = clamp(f / d);
    return (
      <Svg bg="#4d8ab8"><Cam f={f} dur={d} z0={1} z1={1.03}>
        {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${((i * 240 + f * 3) % 2200) - 140},${120 + (i % 5) * 200} q20,-10 40,0 q20,10 40,0`} stroke="#a9d0ec" strokeWidth={4} fill="none" />)}
        {/* top-down Olympic */}
        <g transform={`translate(${880 + t * 120},420)`} stroke={INK} strokeWidth={6}>
          <path d="M-600,0 Q-600,-70 -480,-80 L520,-80 Q680,-40 700,0 Q680,40 520,80 L-480,80 Q-600,70 -600,0 Z" fill="#1b1b20" />
          <rect x={-420} y={-50} width={800} height={100} fill="#f6f4ee" strokeWidth={4} />
          {[-260, -80, 100, 280].map((x) => <ellipse key={x} cx={x} cy={0} rx={34} ry={26} fill="#d9a441" strokeWidth={4} />)}
        </g>
        {/* top-down Hawke being pulled in */}
        <g transform={`translate(${1120 + t * 60},${720 - t * 150}) rotate(${-t * 14})`} stroke={INK} strokeWidth={6}>
          <path d="M-320,0 Q-320,-40 -250,-46 L260,-46 Q360,-20 400,0 Q360,20 260,46 L-250,46 Q-320,40 -320,0 Z" fill="#7d8389" />
          {[-60, 60].map((x) => <ellipse key={x} cx={x} cy={0} rx={22} ry={18} fill="#9aa0a6" strokeWidth={4} />)}
        </g>
        {/* suction arrows */}
        {[0, 1, 2].map((i) => { const o = clamp((f - 10 - i * 10) / 20); return <path key={i} d={`M${1350 + i * 140},${880} Q${1300 + i * 140},${700} ${1250 + i * 140},${560}`} fill="none" stroke="#fff" strokeWidth={12} strokeDasharray={`${o * 400} 400`} markerEnd="" opacity={0.9} />; })}
        {[0, 1, 2].map((i) => fadeIn(f, 30 + i * 10) > 0 ? <path key={i} d={`M${1235 + i * 140},${540} l-10,40 l40,-14 Z`} fill="#fff" opacity={fadeIn(f, 30 + i * 10)} /> : null)}
      </Cam>
        <Label f={f} at={6} x={600} y={720} text="Suction pulls Hawke in" size={60} />
        <Label f={f} at={2} x={960} y={200} text="Seen from above" size={46} fill="#f2c94c" />
      </Svg>
    );
  }),
  S("o7", undefined, ({ f, d, at }) => {
    const hit = at("o7", "smashed");
    const k = clamp((f - (hit - 16)) / 16);
    return (
      <Svg><Cam f={f} dur={d} z0={1.15} z1={1.22} cx={1000} cy={640} shakeAt={hit}>
        <Solent f={f} />
        <Liner x={760} y={720} s={0.62} f={f} name="OLYMPIC" />
        <Cruiser x={lerp(1700, 1080, k) + 380 * 0.5 - 190} y={800} s={0.5} f={f} flip dent={f > hit} />
        {f > hit ? <g transform="translate(1030,700)" stroke={INK} strokeWidth={4}><path d="M-60,-20 L-20,-50 L10,-24 L50,-56 L60,10 L20,30 L-30,16 Z" fill="#0d0d10" /></g> : null}
        <Burst x={1040} y={700} f={f} at={hit} s={0.6} />
      </Cam><Label f={f} at={at("o7", "below")} y={250} text="Hole below the waterline" size={66} /></Svg>
    );
  }),
  S("o8", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} z0={1} z1={1.06} cy={600}>
      <Solent f={f} />
      <Liner x={1100 - f * 0.6} y={730} s={0.62} f={f} tilt={-1} name="OLYMPIC" />
      <Lifeboat x={400} y={760} s={0.4} f={f} />
    </Cam><Label f={f} at={at("o8", "nobody")} y={250} text="Nobody died" size={74} /><Label f={f} at={at("o8", "limped")} x={1300} y={420} text="back to port" size={54} rot={-3} /></Svg>
  )),
  S("o8", "repairs", ({ f }) => <Tally f={f} n={1} />),
  S("o9", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1200} cy={600} z0={1} z1={1.08}>
      <Dock f={f} name="OLYMPIC" />
      <g stroke={INK} strokeWidth={4}><rect x={1560} y={560} width={260} height={180} fill="#3a3a40" /><line x1={1560} y1={620} x2={1820} y2={620} strokeWidth={2} />{Array.from({ length: 8 }, (_, i) => <circle key={i} cx={1580 + i * 32} cy={575} r={4} fill="#888" />)}</g>
      <Man c="sailorB" x={1480} y={960} frame={f} pose={{ ra: [120 + Math.sin(f / 3) * 25, 40] }} expr="angry" seed={2} />
      <Man c="arthurPriest" x={1000} y={960} frame={f} pose="hips" expr="suspicious" seed={3} />
    </Cam><Label f={f} at={at("o9", "voyage")} y={240} text="Sister ship's first voyage: delayed" size={58} /></Svg>
  )),
  S("o10", undefined, ({ f }) => <WordCard f={f} text="TITANIC" size={200} color="#f2c94c" />),
  S("o11", undefined, ({ f, d, at }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.07} cy={620}>
      <Man c="violet" x={900} y={940} s={1.4} frame={f} prop={{ kind: "book" }} pose="holdR" expr="calm" />
      <Cruiser x={1500} y={600} s={0.25} f={f} />
    </Cam><Label f={f} at={at("o11", "memoir")} y={250} text="Her memoir" size={70} /></Svg>
  )),
  S("o12", undefined, ({ f, d }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1.08} z1={1.14} cy={620}>
      <Man c="violet" x={960} y={980} s={1.4} frame={f} pose="sign" prop={{ kind: "sign", text: "Not worth a chapter" }} expr="calm" />
    </Cam></Svg>
  )),

  // ===== 4. TITANIC
  S("t1", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1150} cy={600} z0={1} z1={1.07}>
      <Dock f={f} name="TITANIC" />
      <Man c="violet" x={1260} y={760} s={0.85} frame={f} pose="wave" expr="happy" />
      <Man c="lady" x={520} y={960} frame={f} expr="happy" seed={3} />
      <Man c="gent" x={330} y={960} frame={f} pose="walk" walk={0.8} expr="neutral" seed={4} />
      <Man c="emigrantDad" x={800} y={960} frame={f} pose="holdR" prop={{ kind: "bag" }} expr="happy" seed={5} />
      <Man c="emigrantKid" x={950} y={960} frame={f} pose="wave" expr="happy" seed={6} />
    </Cam><Label f={f} at={at("t1", "april")} y={230} text="10 April 1912" size={74} /><Label f={f} at={at("t1", "twenty")} x={1300} y={380} text="age 24" size={52} rot={3} /></Svg>
  )),
  S("t2", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={960} cy={600} z0={1.05} z1={1.12}>
      <Bridge f={f} />
      <Man c="smith" x={960} y={1000} s={1.2} frame={f} expr="happy" pose={f > at("t2", "edward") ? "wave" : "holdR"} />
      <Man c="violet" x={420} y={1000} s={1} frame={f} expr="surprised" look_dir={1} />
    </Cam><Big f={f} at={at("t2", "edward")} y={230} text="Edward Smith. Again." size={90} color="#f2c94c" /></Svg>
  )),
  S("t3", undefined, ({ f, at }) => (
    <MapScene f={f} keys={[{ at: 0, lon: -1.4, lat: 50.9, span: 40 }, { at: 70, lon: -28, lat: 46, span: 60 }]}
      highlight={{ "United Kingdom": "#e66f5c" }}
      routes={[{ pts: [[-1.4, 50.9], [-1.62, 49.65], [-5.5, 49.9], [-8.3, 51.6], [-20, 48.5], [-35, 44], [-49.95, 41.73]], at: 0, dur: 70 }]}
      markers={[{ lon: -49.95, lat: 41.73, label: "14 April, 11:40 PM", at: at("t3", "forty") - 6, dy: -120, dx: 160 }]}
    />
  )),
  S("t3", "bunk", ({ f, d, at }) => {
    const hit = at("t3", "crunching");
    return (
      <Svg><Cam f={f} dur={d} cx={760} cy={560} z0={1.05} z1={1.15} shakeAt={hit}>
        <CabinNight f={f} swing={f > hit ? Math.sin((f - hit) / 4) * 14 * Math.max(0, 1 - (f - hit) / 60) : 0} />
        {f < hit ? <Lying x={760} y={640} c="violetNight" f={f} expr="calm" s={1.0} /> : <Man c="violetNight" x={700} y={640} s={0.95} frame={f} pose="scared" expr="surprised" />}
        <Lying x={760} y={300} c="friend1" f={f} expr={f < hit ? "calm" : "surprised"} s={1.0} />
      </Cam><Big f={f} at={hit} y={260} text="CRUNCH" size={120} color="#f26b3a" font="HSans" /></Svg>
    );
  }),
  S("t4", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={960} cy={620} z0={1} z1={1.07}>
      <BoatDeck f={f} />
      <Man c="violetNight" x={960} y={980} s={1.1} frame={f} expr="calm" pose="stand" />
      <Man c="emigrantDad" x={500} y={980} frame={f} expr="worried" seed={2} look_dir={1} />
      <Man c="emigrantMum" x={680} y={980} frame={f} expr="worried" pose="hug" seed={3} look_dir={1} />
      <Man c="emigrantKid" x={330} y={980} frame={f} expr="surprised" seed={4} look_dir={1} />
      <Man c="moody" x={1420} y={980} frame={f} pose="pointL" expr="worried" seed={5} />
      <Man c="lady" x={1650} y={980} frame={f} expr="worried" seed={6} />
    </Cam><Label f={f} at={at("t4", "example")} y={230} text="Stay calm: be an example" size={64} /></Svg>
  )),
  S("t5", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={980} cy={560} z0={1.08} z1={1.15}>
      <BoatDeck f={f} />
      <Lifeboat x={980} y={420} s={0.8} num="16" f={f} rock={0.5}>
        <Man c="violetNight" x={-60} y={-40} s={0.75} frame={f} expr="worried" />
        <Man c="lady" x={100} y={-40} s={0.7} frame={f} expr="worried" seed={3} />
        <Man c="emigrantMum" x={-200} y={-40} s={0.7} frame={f} expr="sad" seed={4} />
      </Lifeboat>
      <Man c="moody" x={1500} y={980} frame={f} pose="pointL" expr="worried" seed={5} />
    </Cam><Label f={f} at={at("t5", "lifeboat")} y={160} text="Lifeboat 16" size={70} /></Svg>
  )),
  S("t6", undefined, ({ f, d, at }) => {
    const hand = at("t6", "handed");
    const lower = clamp(f / d) * 60;
    return (
      <Svg><Cam f={f} dur={d} cx={900} cy={520} z0={1.12} z1={1.18}>
        <BoatDeck f={f} />
        <Lifeboat x={800} y={440 + lower} s={0.9} num="16" f={f} rock={0.5}>
          <Man c="violetNight" x={40} y={-40} s={0.8} frame={f} expr={f > hand ? "surprised" : "worried"} pose={f > hand + 6 ? "baby" : "stand"} prop={f > hand + 6 ? { kind: "baby" } : undefined} />
          <Man c="lady" x={-160} y={-40} s={0.7} frame={f} expr="worried" seed={3} />
        </Lifeboat>
        <Man c="moody" x={1260} y={760} s={1.05} frame={f} pose={f < hand + 6 ? "reachR" : "stand"} flip prop={f < hand + 6 ? { kind: "baby" } : undefined} expr="worried" seed={5} />
      </Cam><Label f={f} at={hand} x={1300} y={220} text="Officer James Moody" size={50} /><Label f={f} at={at("t6", "baby")} y={940} text="A baby" size={70} /></Svg>
    );
  }),
  S("t7", undefined, ({ f, d, at }) => {
    // cross-section: water fills bow compartments, ship sinks bow first
    const t = clamp(f / (d - 6));
    const comps = 16;
    return (
      <Svg bg="#0c1230"><Cam f={f} dur={d} z0={1} z1={1.04}>
        <rect x={-200} y={600} width={2320} height={700} fill="#0e1a38" />
        <line x1={-200} y1={600} x2={2120} y2={600} stroke="#5d7fa6" strokeWidth={4} />
        <g transform={`translate(960,${560 + t * 40}) rotate(${t * 8})`}>
          <rect x={-760} y={-130} width={1520} height={200} rx={20} fill="#1b1b20" stroke={INK} strokeWidth={6} />
          {Array.from({ length: comps }, (_, i) => {
            const x = -760 + (i * 1520) / comps;
            const fill = i >= comps - 6 ? clamp(t * 1.8 - (comps - 1 - i) * 0.08) : clamp((t - 0.45) * 1.8 - (comps - 7 - i) * 0.06);
            return <g key={i}><rect x={x + 4} y={70 - 196 * fill} width={1520 / comps - 8} height={196 * fill} fill="#3f7fb0" opacity={0.9} /><line x1={x} y1={-130} x2={x} y2={70} stroke="#d8d4c6" strokeWidth={3} /></g>;
          })}
          {[-460, -230, 0, 230].map((x) => <rect key={x} x={x - 30} y={-300} width={60} height={170} fill="#d9a441" stroke={INK} strokeWidth={4} />)}
        </g>
        <path d="M1690,600 L1740,470 L1800,500 L1850,430 L1900,600 Z" fill="#eef6fb" stroke={INK} strokeWidth={4} />
      </Cam>
        <Label f={f} at={4} x={960} y={160} text="Water fills the bow" size={56} />
        <Big f={f} at={at("t7", "three")} y={930} text="Under 3 hours" size={90} color="#f2c94c" />
      </Svg>
    );
  }),
  S("t8", undefined, ({ f, d }) => (
    <Svg><Cam f={f} dur={d} z0={1} z1={1.03} cy={600}>
      <NightOcean f={f} y={620} />
      <Lifeboat x={980} y={650} s={0.3} f={f} rock={1} />
    </Cam><g opacity={fadeIn(f, 6, 18)}><text x={960} y={330} textAnchor="middle" fontFamily="HSerif" fontSize={84} fill="#fff">More than 1,500 died</text></g></Svg>
  )),
  S("t9", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} z0={1} z1={1.08} cy={600}>
      <DawnIce f={f} y={640} />
      <SmallShip x={lerp(1500, 1250, clamp(f / d))} y={650} s={0.5} f={f} funnels={1} name="CARPATHIA" lights />
      <Lifeboat x={500} y={690} s={0.42} num="16" f={f} />
    </Cam><Label f={f} at={at("t9", "carpathia")} y={230} text="RMS Carpathia" size={70} /></Svg>
  )),
  S("t10", undefined, ({ f, d, at }) => {
    const grab = at("t10", "grabbed");
    const run = clamp((f - grab - 8) / 30);
    return (
      <Svg><Cam f={f} dur={d} cx={960} cy={600} z0={1.02} z1={1.08}>
        <DawnIce f={f} y={560} /><DeckRail y={620} />
        <Man c="violetNight" x={760} y={1000} s={1.1} frame={f} pose={f < grab + 4 ? "baby" : "shrug"} prop={f < grab + 4 ? { kind: "baby" } : undefined} expr={f < grab ? "calm" : "surprised"} />
        <Man c="babyMum" x={f < grab ? lerp(1500, 1000, clamp(f / (grab - 2))) : lerp(1000, 1900, run)} y={1000} s={1.05} frame={f} walk={1.4} pose={f > grab + 4 ? "baby" : "walk"} prop={f > grab + 4 ? { kind: "baby" } : undefined} expr="worried" flip={f > grab} seed={4} />
        <Man c="sailorA" x={300} y={1000} frame={f} expr="surprised" seed={6} look_dir={1} />
      </Cam></Svg>
    );
  }),
  S("t11", undefined, ({ f, d }) => (
    <Svg><Cam f={f} dur={d} cx={760} cy={640} z0={1.2} z1={1.3}>
      <DawnIce f={f} y={560} /><DeckRail y={620} />
      <Man c="violetNight" x={760} y={1000} s={1.1} frame={f} pose="shrug" expr="surprised" look_dir={1} />
    </Cam><Big f={f} at={2} y={240} text="Not a word." size={90} /></Svg>
  )),
  S("t12", undefined, ({ f }) => <Tally f={f} n={2} />),
  S("t12", "complaint", ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1000} cy={620} z0={1} z1={1.08}>
      <Dock f={f} name="CARPATHIA" dusk />
      <Man c="violetNight" x={760} y={960} s={1.1} frame={f} pose="hips" expr="angry" talk />
      <Man c="friend1" x={1040} y={960} frame={f} expr="suspicious" seed={2} look_dir={-1} />
      <Man c="friend2" x={1240} y={960} frame={f} expr="surprised" seed={3} look_dir={-1} />
    </Cam><Label f={f} at={at("t12", "complaint")} y={240} text="One complaint" size={70} /></Svg>
  )),
  S("t13", undefined, ({ f, d, at }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.1} cy={600}>
      <Man c="violetNight" x={960} y={980} s={1.5} frame={f} pose="shrug" expr="angry" />
    </Cam><Big f={f} at={at("t13", "toothbrush")} y={230} text="No toothbrush!" size={110} color="#5aa9e6" font="HSans" /></Svg>
  )),
  S("t14", undefined, ({ f, d }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1.04} z1={1.1} cy={620}>
      <Man c="friend1" x={700} y={960} s={1.25} frame={f} pose="sign" prop={{ kind: "sign", text: "Got your toothbrush?" }} expr="happy" seed={2} />
      <Man c="friend2" x={1260} y={960} s={1.25} frame={f} pose="armsUp" expr="happy" seed={3} />
      <Man c="violetNight" x={1500} y={960} s={1.25} frame={f} pose="hips" expr="suspicious" flip />
    </Cam></Svg>
  )),

  // ===== 5. BRITANNIC
  S("b1", undefined, ({ f, at }) => <WordCard f={f} text="1914" sub={f > at("b1", "first") ? "The First World War" : undefined} size={190} />),
  S("b2", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={960} cy={600} z0={1} z1={1.07}>
      <Ward f={f} />
      <Bed x={400} y={900} /><Bed x={1500} y={900} blanket="#a8b6a0" />
      <g transform="translate(290,800) rotate(-90)"><Man c="tommy1" x={0} y={0} s={0.8} frame={f} expr="sad" /></g>
      <g transform="translate(1390,800) rotate(-90)"><Man c="tommy2" x={0} y={0} s={0.8} frame={f} expr="happy" /></g>
      <Man c="violetNurse" x={820} y={1000} s={1.05} frame={f} pose="holdR" prop={{ kind: "tray" }} expr="happy" />
      <Man c="matron" x={1080} y={1000} frame={f} prop={{ kind: "clipboard" }} pose="holdR" expr="suspicious" seed={4} />
    </Cam><Label f={f} at={at("b2", "nurse")} y={230} text="Nurse, British Red Cross" size={66} /></Svg>
  )),
  S("b3", undefined, ({ f, d, at }) => (
    <Svg bg="#9cc4e0"><Cam f={f} dur={d} z0={1.1} z1={1} cy={560}>
      <Sky top="#7fb3da" bot="#e3eff5" /><Clouds f={f} y={120} /><Sea f={f} y={700} />
      <Liner x={980 + f * 0.6} y={720} s={1.0} f={f} hull="#f4f4f0" band="#3f9a52" crosses name="BRITANNIC" /><Sea f={f} y={750} />
    </Cam><Label f={f} at={at("b3", "britannic")} y={240} text="BRITANNIC" size={84} /><Big f={f} at={at("b3", "never")} y={930} text="0 paying passengers" size={80} color="#fff" /></Svg>
  )),
  S("b4", undefined, ({ f, d, at }) => (
    <Svg bg="#24304a"><Cam f={f} dur={d} z0={1} z1={1.05}>
      <Liner x={960} y={640} s={1.1} f={f} hull="#f4f4f0" band="#3f9a52" crosses smoke={false} />
    </Cam>
      <Label f={f} at={at("b4", "hospital")} y={180} text="Hospital ship" size={72} fill="#ffffff" />
      <Label f={f} at={at("b4", "white")} x={420} y={930} text="White hull" size={54} />
      <Label f={f} at={at("b4", "green")} x={960} y={930} text="Green stripe" size={54} fill="#cfe8d2" />
      <Label f={f} at={at("b4", "red")} x={1500} y={930} text="Red crosses" size={54} fill="#f6d0cc" />
    </Svg>
  )),
  S("b5", undefined, ({ f, at }) => (
    <MapScene f={f} keys={[{ at: 0, lon: 15, lat: 48, span: 45 }, { at: 60, lon: 23.5, lat: 38.5, span: 12 }, { at: 120, lon: 24.33, lat: 37.66, span: 3 }]}
      highlight={{ Greece: "#7fb5e6" }}
      markers={[{ lon: 24.28, lat: 37.70, label: "Island of Kea", at: at("b5", "island") - 4, dy: -130, dx: -120 }]}
    ><Label f={f} at={at("b5", "november")} x={960} y={860} text="21 November 1916" size={70} /></MapScene>
  )),
  S("b5", "violet", ({ f, d }) => (
    <Svg><Cam f={f} dur={d} cx={960} cy={640} z0={1} z1={1.07}>
      <Mess f={f} />
      <Man c="violetNurse" x={560} y={1000} s={1.05} frame={f} pose="feed" expr="happy" />
      <Man c="nurse2" x={820} y={1000} frame={f} expr="happy" talk seed={3} look_dir={-1} />
      <Man c="doctorRN" x={1200} y={1000} frame={f} pose="holdR" prop={{ kind: "letter" }} expr="calm" seed={4} />
      <Man c="priest" x={1480} y={1000} frame={f} prop={{ kind: "book" }} pose="holdR" expr="calm" seed={5} />
    </Cam><Label f={f} at={4} y={230} text="Breakfast after church" size={62} /></Svg>
  )),
  S("b6", undefined, ({ f, d, at }) => {
    const boom = at("b6", "hit") ;
    return (
      <Svg bg="#9cc4e0"><Cam f={f} dur={d} z0={1.05} z1={1.12} cy={560} shakeAt={boom}>
        <Sky top="#7fb3da" bot="#e3eff5" /><Clouds f={f} y={120} />
        <Liner x={900} y={720} s={0.95} f={f} hull="#f4f4f0" band="#3f9a52" crosses />
        <Sea f={f} y={700} />
        <Splash x={1500} y={720} f={f} at={boom} s={1.2} />
        <Burst x={1500} y={760} f={f} at={boom} s={0.8} />
      </Cam><Label f={f} at={at("b6", "german")} y={230} text="German mine" size={80} /></Svg>
    );
  }),
  S("b7", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={960} cy={600} z0={1.04} z1={1.1}>
      <Sky top="#7fb3da" bot="#e3eff5" /><Sea f={f} y={560} /><DeckRail y={620} />
      <Man c="sailorA" x={1500} y={1000} frame={f} pose="pointL" expr="angry" talk seed={2} />
      <Man c="matron" x={1240} y={1000} frame={f} pose="armsUp" expr="worried" seed={3} />
      <Man c="nurse2" x={600} y={1000} frame={f} pose="walk" walk={1.6} expr="worried" seed={4} />
      <Man c="doctorRN" x={360} y={1000} frame={f} pose="walk" walk={1.5} expr="worried" seed={5} />
    </Cam><Big f={f} at={at("b7", "lifeboats")} y={260} text="To the lifeboats!" size={100} color="#f26b3a" /></Svg>
  )),
  S("b8", undefined, ({ f, d }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1.05} z1={1.12} cy={560}>
      <Man c="violetNurse" x={960} y={980} s={1.55} frame={f} expr="calm" pose="hips" />
    </Cam></Svg>
  )),
  S("b9", undefined, ({ f, d, at }) => {
    const tb = at("b9", "toothbrush");
    return (
      <Svg><Cam f={f} dur={d} cx={900} cy={560} z0={1.04} z1={1.12}>
        <CabinNight f={f} />
        <rect x={-200} y={-200} width={2320} height={1300} fill="#fff6d8" opacity={0.25} />
        <Man c="violetNurse" x={f < tb ? lerp(1700, 760, clamp(f / (tb - 4))) : 760} y={980} s={1.1} frame={f} pose={f < tb ? "walk" : "armsUp"} walk={2} prop={f >= tb ? { kind: "toothbrush" } : undefined} expr={f < tb ? "worried" : "happy"} flip={f < tb} />
      </Cam><Big f={f} at={tb} y={230} text="...her TOOTHBRUSH" size={100} color="#5aa9e6" font="HSans" /></Svg>
    );
  }),
  S("b10", undefined, ({ f, d, at }) => {
    const t = clamp(f / d);
    const mins = Math.round(lerp(0, 55, ease(clamp((f - at("b10", "fifty") + 10) / 30))));
    return (
      <Svg bg="#9cc4e0"><Cam f={f} dur={d} z0={1} z1={1.06} cy={580}>
        <Sky top="#8da9c8" bot="#dfe7ee" />
        <Liner x={960} y={720} s={0.9} f={f} hull="#f4f4f0" band="#3f9a52" crosses tilt={t * 10} sink={t * 80} />
        <Sea f={f} y={700} />
        {[0, 1, 2].map((i) => <Lifeboat key={i} x={300 + i * 180} y={760} s={0.22} f={f + i * 10} />)}
      </Cam><Big f={f} at={at("b10", "fifty")} y={230} text={`${mins} minutes`} size={110} color="#f2c94c" /></Svg>
    );
  }),
  S("b11", undefined, ({ f, d, at }) => {
    const t = clamp(f / d);
    return (
      <Svg bg="#24496e"><Cam f={f} dur={d} z0={1} z1={1.05}>
        <Sky top="#8da9c8" bot="#dfe7ee" h={360} />
        <rect x={-200} y={360} width={2320} height={900} fill="#2f6593" />
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${((i * 280 - f * 4) % 2300 + 2300) % 2300 - 200},${360} q20,-10 40,0 q20,10 40,0`} stroke="#a9d0ec" strokeWidth={4} fill="none" />)}
        {/* stern of the hull, underwater part on the right */}
        <path d="M1100,-100 L2200,-100 L2200,700 L1500,700 Q1300,690 1250,520 L1100,360 Z" fill="#f4f4f0" stroke={INK} strokeWidth={6} />
        <rect x={1100} y={240} width={1100} height={40} fill="#3f9a52" stroke={INK} strokeWidth={4} />
        <rect x={1480} y={540} width={30} height={120} fill="#777" stroke={INK} strokeWidth={4} />
        <g transform="translate(1440,620) scale(0.45,1)"><Propeller x={0} y={0} r={150} f={f} speed={9} /></g>
        {/* water pulled toward the propeller */}
        {[0, 1, 2, 3].map((i) => { const o = ((f * 4 + i * 90) % 360) / 360; return <path key={i} d={`M${300 + o * 900},${420 + i * 60} q60,30 120,${40 + i * 10}`} stroke="#d6ecf9" strokeWidth={8} fill="none" opacity={0.85} strokeLinecap="round" />; })}
        <Lifeboat x={lerp(500, 1000, ease(t))} y={360} s={0.55} f={f} rock={3} />
        <Lifeboat x={lerp(150, 520, ease(t))} y={360} s={0.45} f={f + 7} rock={3} />
      </Cam>
        <Label f={f} at={at("b11", "propellers")} x={1460} y={880} text="Propellers still turning" size={54} />
        <Label f={f} at={at("b11", "dragged")} x={620} y={180} text="Boats dragged in" size={60} />
      </Svg>
    );
  }),
  S("b12", undefined, ({ f, d, at }) => (
    <Svg bg="#24496e"><Cam f={f} dur={d} z0={1.25} z1={1.35} cx={900} cy={420}>
      <Sky top="#8da9c8" bot="#dfe7ee" h={360} />
      <rect x={-200} y={360} width={2320} height={900} fill="#2f6593" />
      <path d="M1100,-100 L2200,-100 L2200,700 L1500,700 Q1300,690 1250,520 L1100,360 Z" fill="#f4f4f0" stroke={INK} strokeWidth={6} />
      <g transform="translate(1440,620) scale(0.45,1)"><Propeller x={0} y={0} r={150} f={f} speed={9} /></g>
      <Lifeboat x={lerp(980, 1080, clamp(f / d))} y={360} s={0.6} f={f} rock={5}>
        <Man c="violetNurse" x={0} y={-40} s={0.55} frame={f} pose="scared" expr="surprised" />
        <Man c="nurse2" x={-140} y={-40} s={0.5} frame={f} pose="scared" expr="worried" seed={3} />
      </Lifeboat>
    </Cam><Label f={f} at={at("b12", "boat")} y={190} text="Violet's boat" size={70} /></Svg>
  )),
  S("b13", undefined, ({ f, d, at }) => {
    const hit = at("b13", "head");
    return (
      <Svg bg="#1d3f63"><Cam f={f} dur={d} z0={1} z1={1.08} shakeAt={hit}>
        <rect x={-200} y={-200} width={2320} height={300} fill="#4d86b8" />
        {Array.from({ length: 14 }, (_, i) => { const y = 1100 - ((f * 5 + i * 97) % 1200); return <circle key={i} cx={300 + (i * 131) % 1300} cy={y} r={6 + (i % 4) * 4} fill="none" stroke="#bfe0f6" strokeWidth={3} />; })}
        <g transform={`translate(960,${lerp(260, 620, ease(clamp(f / 40)))}) rotate(${Math.sin(f / 8) * 10})`}>
          <Man c="violetNurse" x={0} y={300} s={1.1} frame={f} pose="armsUp" expr={f > hit ? "pain" : "surprised"} />
        </g>
        {f > hit ? <g transform={`translate(960,${lerp(260, 620, 1) + 0}) `}>{[0, 1, 2, 3, 4].map((i) => <path key={i} transform={`rotate(${i * 72 + f * 4}) translate(0,-90)`} d="M0,-14 L4,-4 L14,-4 L6,3 L9,14 L0,7 L-9,14 L-6,3 L-14,-4 L-4,-4 Z" fill="#f7c948" stroke={INK} strokeWidth={2} />)}</g> : null}
      </Cam><Label f={f} at={at("b13", "jumped")} y={170} text="Jumped into the sea" size={60} /></Svg>
    );
  }),
  S("b14", undefined, ({ f, d }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1.1} z1={1.2} cy={500}>
      <Man c="violetNurse" x={960} y={1000} s={1.55} frame={f} expr="pain" />
      <Bandage x={960} y={1000} s={1.55} />
    </Cam><Big f={f} at={4} y={200} text="Fractured skull" size={96} color="#f26b3a" /></Svg>
  )),
  S("b15", undefined, ({ f }) => <Tally f={f} n={3} />),
  S("b16", undefined, ({ f, at }) => (
    <Svg bg="#111014">
      <Big f={f} at={at("b16", "one")} y={400} text="1,066 on board" size={110} />
      <Big f={f} at={at("b16", "thirty")} y={640} text="30 died" size={110} color="#f26b3a" />
    </Svg>
  )),
  S("b17", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={960} cy={620} z0={1} z1={1.07}>
      <Sky top="#7fb3da" bot="#e3eff5" /><Sea f={f} y={560} /><DeckRail y={620} />
      <Man c="arthurPriest" x={560} y={1000} s={1.05} frame={f} pose="wave" expr="happy" seed={2} />
      <Man c="violetNurse" x={960} y={1000} s={1.05} frame={f} expr="surprised" />
      <Man c="archieJewell" x={1360} y={1000} s={1.05} frame={f} pose="wave" expr="happy" seed={3} />
    </Cam><Label f={f} at={at("b17", "two")} x={560} y={330} text="Arthur Priest" size={52} /><Label f={f} at={at("b17", "survivors")} x={1360} y={330} text="Archie Jewell" size={52} /><Big f={f} at={at("b17", "titanic")} y={170} text="Titanic survivors too" size={70} /></Svg>
  )),
  S("b18", undefined, ({ f, d, at }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1.04} z1={1.1} cy={620}>
      <Man c="arthurPriest" x={620} y={980} s={1.25} frame={f} pose="sign" prop={{ kind: "sign", text: "Survivors Club" }} expr="happy" seed={2} />
      <Man c="violetNurse" x={1060} y={980} s={1.25} frame={f} pose="armsUp" expr="happy" />
      <Man c="archieJewell" x={1380} y={980} s={1.25} frame={f} pose="armsUp" expr="happy" seed={3} />
    </Cam></Svg>
  )),

  // ===== 6. AFTER THE SEA
  S("e1", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1100} cy={650} z0={1.05} z1={1.12}>
      <Bedroom f={f} />
      <Lying x={1300} y={668} c="violetNight" f={f} expr="calm" s={1.0} />
      <Man c="nurse2" x={700} y={950} frame={f} pose="holdR" prop={{ kind: "tray" }} expr="happy" look_dir={1} seed={3} />
    </Cam><Label f={f} at={at("e1", "years")} y={240} text="Years of recovery" size={70} /></Svg>
  )),
  S("e2", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1150} cy={620} z0={1} z1={1.08}>
      <Dock f={f} name="OLYMPIC" />
      <Man c="violet1920" x={lerp(1200, 1390, clamp(f / d))} y={lerp(840, 610, clamp(f / d))} s={0.85} frame={f} pose="walk" expr="happy" />
      <Man c="friend1" x={760} y={960} frame={f} pose="scared" expr="surprised" seed={2} />
      <Man c="clerk" x={520} y={960} frame={f} pose="shrug" expr="suspicious" seed={3} />
    </Cam><Label f={f} at={at("e2", "nineteen")} y={230} text="1920" size={84} /><Label f={f} at={at("e2", "olympic")} x={1300} y={360} text="the Olympic. Again." size={56} rot={3} /></Svg>
  )),
  S("e3", undefined, ({ f, at }) => (
    <MapScene f={f} keys={[{ at: 0, lon: 10, lat: 15, span: 380 }, { at: 200, lon: 20, lat: 15, span: 360 }]}
      routes={[
        { pts: [[4.4, 51.2], [-5, 48], [-74, 40.7], [-79.9, 9.3], [-157.9, 21.3], [-180, 27]], at: 6, dur: 55 },
        { pts: [[180, 30], [139.7, 35.6], [121.5, 31.2], [103.8, 1.3], [79.9, 6.9], [43, 12.5], [32.5, 29.9], [14, 37.5], [-5.6, 36], [4.4, 51.2]], at: 61, dur: 60 },
      ]}
      markers={[{ lon: -74, lat: 40.7, label: "Belgenland", at: at("e3", "belgenland") - 4, dy: -120, dx: 60 }]}
    ><Big f={f} at={at("e3", "twice")} y={880} text="Around the world x2" size={84} /></MapScene>
  )),
  S("e4", undefined, ({ f, d, at }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.07} cy={620}>
      <Man c="violetBride" x={820} y={960} s={1.3} frame={f} expr="happy" pose="hug" />
      <Man c="husband" x={1120} y={960} s={1.3} frame={f} expr="happy" pose="wave" seed={4} />
      <g fill="#e66f5c" stroke={INK} strokeWidth={4} opacity={fadeIn(f, 10)}>{[0, 1, 2].map((i) => <path key={i} transform={`translate(${880 + i * 90},${360 - ((f * 1.5 + i * 40) % 120)}) scale(0.9)`} d="M0,10 C-30,-20 -10,-40 0,-20 C10,-40 30,-20 0,10 Z" />)}</g>
    </Cam><Label f={f} at={at("e4", "nineteen")} y={230} text="1923: married a steward" size={64} /></Svg>
  )),
  S("e5", undefined, ({ f, d, at }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1.05} z1={1.1} cy={620}>
      <Man c="violet1920" x={760} y={960} s={1.3} frame={f} pose="sign" prop={{ kind: "sign", text: "1 year" }} expr="calm" />
      <Man c="husband" x={lerp(1150, 1900, clamp((f - 20) / 50))} y={960} s={1.3} frame={f} pose="walk" flip={false} expr="neutral" seed={4} />
    </Cam><Big f={f} at={at("e5", "sink")} x={1320} y={440} text="Faster than ships" size={84} color="#f2c94c" /></Svg>
  )),
  S("e6", undefined, ({ f, at }) => (
    <MapScene f={f} keys={[{ at: 0, lon: -2, lat: 53.5, span: 14 }, { at: 60, lon: 0.9, lat: 52.3, span: 2.6 }]}
      highlight={{ "United Kingdom": "#e66f5c" }}
      markers={[{ lon: 0.93, lat: 52.27, label: "Great Ashfield", at: at("e6", "great") - 4, dy: -130 }]}
    ><Label f={f} at={at("e6", "nineteen")} x={960} y={860} text="1950: retired" size={70} /></MapScene>
  )),
  S("e6", "chickens", ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1100} cy={640} z0={1} z1={1.06}>
      <Cottage f={f} />
      <Man c="violetOld" x={760} y={980} s={1.1} frame={f} pose="feed" prop={{ kind: "bucket" }} expr="happy" />
      <Hen x={1050} y={990} f={f} seed={1} /><Hen x={1250} y={1010} f={f} seed={2} flip /><Hen x={1450} y={985} f={f} seed={3} /><Hen x={480} y={1010} f={f} seed={4} flip s={0.9} />
    </Cam><Label f={f} at={at("e6", "chickens")} y={230} text="Chickens" size={74} /></Svg>
  )),
  S("e7", undefined, ({ f, d, at }) => {
    const ring = f < at("e7", "woman");
    return (
      <Svg><Cam f={f} dur={d} cx={700} cy={620} z0={1} z1={1.1} shakeAt={4}>
        <StormRoom f={f} flashAt={2} />
        <Man c="violetOld" x={ring ? lerp(1100, 640, clamp(f / 40)) : 640} y={980} s={1.1} frame={f} pose={ring ? "walk" : "phone"} prop={ring ? undefined : { kind: "phone" }} expr={ring ? "suspicious" : "surprised"} flip={ring} />
        {ring ? <g transform={`translate(470,${520 + Math.sin(f) * 4})`} fill="none" stroke="#f2c94c" strokeWidth={6}><path d="M-70,0 q-20,-30 0,-60" /><path d="M70,0 q20,-30 0,-60" /></g> : null}
      </Cam>
        <Label f={f} at={at("e7", "stormy")} x={1000} y={200} text="One stormy night..." size={58} />
        {f > at("e7", "baby") - 20 ? <g><Big f={f} at={at("e7", "was", 0)} x={1300} y={560} text={'"I was that baby."'} size={74} color="#fff" font="HHand" /></g> : null}
      </Svg>
    );
  }),
  S("e8", undefined, ({ f, d }) => (
    <Svg bg="#3a2e26"><Cam f={f} dur={d} z0={1} z1={1.05}>
      <Board f={f} at={2} text="Legend?" />
    </Cam></Svg>
  )),
  S("e9", undefined, ({ f, d, at }) => (
    <Svg><Cam f={f} dur={d} cx={1100} cy={620} z0={1} z1={1.06}>
      <Study f={f} />
      <Man c="biographer" x={1100} y={960} s={1.05} frame={f} pose="sign" prop={{ kind: "sign", text: "A prank?" }} expr="suspicious" />
      <Man c="villageKid1" x={600} y={960} frame={f} pose="phone" prop={{ kind: "phone" }} expr="happy" seed={2} />
      <Man c="villageKid2" x={420} y={960} frame={f} pose="armsUp" expr="happy" seed={3} />
    </Cam><Label f={f} at={at("e9", "biographer")} x={1300} y={230} text="Her biographer" size={58} /></Svg>
  )),
  S("e9", "records", ({ f, d, at }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.06} cy={620}>
      <Lifeboat x={960} y={720} s={0.9} num="16" f={f} rock={0.5}>
        <Man c="emigrantKid" x={0} y={-40} s={0.9} frame={f} expr="happy" pose="wave" />
      </Lifeboat>
    </Cam><Big f={f} at={at("e9", "boy")} y={260} text="The baby was a boy" size={88} color="#5aa9e6" /></Svg>
  )),
  S("e10", undefined, ({ f, d, at }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.06} cy={600}>
      <Man c="violetOld" x={720} y={960} s={1.4} frame={f} expr="calm" pose="hug" />
      <g transform={`translate(1300,620) scale(${pop(f, at("e10", "memoir"), 10)})`} stroke={INK} strokeWidth={6}>
        <rect x={-150} y={-210} width={300} height={420} rx={10} fill="#22324a" /><rect x={-150} y={-210} width={34} height={420} fill="#1a263a" />
        <text x={14} y={-110} textAnchor="middle" fontFamily="HSerif" fontSize={42} fill="#f2c94c" stroke="none">TITANIC</text>
        <text x={14} y={-60} textAnchor="middle" fontFamily="HSerif" fontSize={42} fill="#f2c94c" stroke="none">SURVIVOR</text>
        <g transform="translate(14,80) scale(0.2)"><Liner x={0} y={0} f={f} smoke={false} /></g>
      </g>
    </Cam><Label f={f} at={at("e10", "died")} x={720} y={220} text="1887 - 1971" size={70} /><Label f={f} at={at("e10", "memoir")} x={1300} y={930} text="Published 1997" size={52} /></Svg>
  )),
  S("e11", undefined, ({ f, d }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1.08} z1={1}>
      {[0, 1, 2].map((i) => <g key={i} transform={`translate(${380 + i * 580},560) rotate(${i ? 10 : 2})`}><Liner x={0} y={0} s={0.32} f={f} smoke={false} hull={i === 2 ? "#f4f4f0" : "#1b1b20"} band={i === 2 ? "#3f9a52" : undefined} crosses={i === 2} /></g>)}
      <Man c="violet" x={lerp(300, 1300, clamp(f / d))} y={980} s={1.1} frame={f} pose="walk" expr="calm" />
    </Cam><Big f={f} at={2} y={230} text="How?" size={110} color="#f2c94c" /></Svg>
  )),
  S("e12", undefined, ({ f, d, at }) => (
    <Svg bg="#111014"><Cam f={f} dur={d} z0={1} z1={1.06} cy={620}>
      <Man c="violetOld" x={960} y={980} s={1.45} frame={f} expr="happy" pose="shrug" />
    </Cam><Label f={f} at={at("e12", "will")} x={560} y={420} text="The will to live" size={62} rot={-3} /><Label f={f} at={at("e12", "faith")} x={1380} y={520} text="Faith" size={70} rot={3} /></Svg>
  )),
  S("e13", undefined, ({ f, d, at }) => (
    <Svg bg="#1a2233"><Cam f={f} dur={d} z0={1} z1={1.1} cy={600}>
      <Man c="violet" x={960} y={980} s={1.45} frame={f} expr="happy" pose="armsUp" prop={{ kind: "toothbrush" }} />
    </Cam><Big f={f} at={at("e13", "toothbrush") + 18} y={220} text="MISS UNSINKABLE" size={110} color="#f2c94c" /></Svg>
  )),
  // ===== 7. OUTRO
  S("z1", undefined, ({ f, at }) => <EndCard f={f} look={C.violet} likeAt={at("z1", "like", 1)} subAt={at("z1", "subscribe")} />),
];

/** Renders the shot active at absolute frame `frame`. */
export const VioletFrame: React.FC<{ frame: number }> = ({ frame }) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (SHOTS[k].at <= frame) i = k;
  const sh = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].at : TOTAL;
  const t0 = sh.at;
  return <>{sh.r({ f: frame - t0, d: end - t0, t0, at: (id, w, nth) => wf(id, w, nth) - t0 })}</>;
};
