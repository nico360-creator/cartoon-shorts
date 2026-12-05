// Test scenes for the weird-history kit v2 (detail, shoulders, hands on objects, varied motion).
// 4 scenes x 150 frames. Not part of any video.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { INK, Look, Stickman } from "../_kit/Stickman";
import { Big, Cam, clamp, Label, lerp, Svg, useFonts } from "../_kit/Common";
import { backForth, hop, jerky, jitter, popIn, shake, sway, travel, tremble, wobble } from "../_kit/Motion";
import { Armchair, Bookcase, Candle, Cat, CurlyCord, Curtains, Fireplace, Floor, FloorLamp, Handset, MantelClock, NightSkyFill, Picture, Plant, RotaryPhone, Rug, SideTable, Wall, Window } from "../_kit/Decor";
import { BigLifeboat, BowSection, BrassBed, CabinRoom, CalmNightSea, Davit, davitHead, HullSide, IceChunk, Iceberg, Porthole, Rope, Sconce, ShipBell, StarSky, Trunk, WashStand } from "../_kit/ShipDetail";

export const KIT_DEMO_FRAMES = 600;
const NAVY = "#1f2a4a";
const VH = "#4a2c1d";
const L: Record<string, Look> = {
  violetOld: { hair: "bun", hairColor: "#b9b6b0", glasses: true, cheeks: true, outfit: { top: "#7a8f6a", sleeves: "#7a8f6a", skirt: "#5a4c44", buttons: "#e8dcc0", collar: "#efe6d2" } },
  violet: { hair: "bun", hairColor: VH, cheeks: true, hat: "stewardess", outfit: { top: "#24252c", sleeves: "#24252c", skirt: "#24252c", apron: "#ffffff", collar: "#ffffff" } },
  violetNight: { hair: "bun", hairColor: VH, cheeks: true, outfit: { top: "#24252c", sleeves: "#24252c", skirt: "#24252c", shawl: "#7d5a3c" } },
  lady: { hair: "bun", hairColor: "#c69c5d", hat: "bigHat", outfit: { top: "#7a4b6b", sleeves: "#7a4b6b", skirt: "#7a4b6b", collar: "#f3e8d0", buttons: "#f3e8d0" } },
  gent: { height: 1.08, hair: "slick", hairColor: "#3a2a1e", beard: "mustache", outfit: { top: "#1c1c22", long: true, sleeves: "#1c1c22", trousers: "#2a2a30", collar: "#ffffff", tie: "#7a1f2b", buttons: "#888" } },
  moody: { height: 1.04, hair: "short", hairColor: "#c89b5a", hat: "officer", outfit: { top: NAVY, sleeves: NAVY, trousers: NAVY, buttons: "#e0b53a", braid: true } },
  sailorA: { height: 0.95, hair: "short", hairColor: "#3a2a1e", hat: "sailor", outfit: { top: NAVY, sleeves: NAVY, trousers: NAVY, collar: "#ffffff" } },
  sailorB: { height: 1.0, hair: "curly", hairColor: "#8a5a32", beard: "stubble", outfit: { top: "#efe6d2", sleeves: "#efe6d2", trousers: NAVY, stripe: NAVY } },
  emigrantMum: { height: 0.92, hat: "headscarf", hatColor: "#2f6b5a", outfit: { top: "#8a3d3d", sleeves: "#8a3d3d", skirt: "#3e3a52", shawl: "#b78b4a" } },
  fleet: { height: 0.95, hair: "short", hairColor: "#6b4226", outfit: { top: "#2a2f45", sleeves: "#2a2f45", trousers: "#2a2f45", collar: "#efe6d2" } },
  lee: { height: 1.0, hair: "side", hairColor: "#222", beard: "mustache", outfit: { top: "#2a2f45", sleeves: "#2a2f45", trousers: "#2a2f45" } },
};

/** screen point -> character-local point (for hand targets). */
const loc = (cx: number, cy: number, s: number, sx: number, sy: number, flip = false): [number, number] => [((sx - cx) / s) * (flip ? -1 : 1), (sy - cy) / s];

const Vignette: React.FC<{ o?: number }> = ({ o = 0.55 }) => (
  <g>
    <defs><radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity={o} /></radialGradient></defs>
    <rect x={-300} y={-300} width={2520} height={1680} fill="url(#vig)" />
  </g>
);

// ---------- A: stormy night, the phone call (1970s cottage) ----------
const SceneStorm: React.FC = () => {
  const f = useCurrentFrame();
  const flashes = [18, 96];
  const fl = flashes.reduce((m, a) => Math.max(m, f >= a && f < a + 8 ? 1 - (f - a) / 8 : 0), 0);
  const [tx, ty, tr] = tremble(f, 18, 14, 10);
  const vx = 930, vy = 985, vs = 1.15;
  const shock = f >= 60; // "I was that baby."
  const [jx, jy] = shock ? jitter(f, 3, 4) : [0, 0];
  const lh = loc(vx, vy, vs, vx - 44 * vs + jx, vy - 252 * vs + jy);
  const chest = shock ? loc(vx, vy, vs, vx + 4, vy - 200 * vs) : loc(vx, vy, vs, vx + 40, vy - 140 * vs);
  const hsx = vx - 44 * vs + jx, hsy = vy - 252 * vs + jy;
  const lean = shock ? -4 + wobble(f, 60, 4) : 0;
  return (
    <Svg bg="#2a2433">
      <g transform={`translate(${tx},${ty}) rotate(${tr} 960 540)`}>
        <Cam f={f} dur={150} cx={900} cy={600} z0={1.0} z1={1.08}>
          <Wall base="#4a3f5c" stripe="#51466a" motif="#5f5379" panel="#3a2f45" dado={600} floorY={860} />
          <Window id="stormwin" x={1410} y={170} w={340} h={420} outside={<NightSkyFill f={f} x={1410} y={170} w={340} h={420} flash={fl} rain seed={2} />} />
          <Curtains x={1410} y={170} w={340} h={420} col="#7a2f3a" dark="#5a1f2a" move={Math.sin(f / 20) * 6} />
          <Plant x={1580} y={608} s={0.55} f={f} pot="#4f6f8f" />
          <Bookcase x={110} floorY={860} />
          <Picture x={470} y={300} w={320} h={210} kind="ship" />
          <Fireplace x={470} floorY={860} f={f} />
          <MantelClock x={470} y={506} f={f} />
          <Candle x={300} y={506} f={f} /><Candle x={640} y={506} f={f} seed={2} />
          <Picture x={565} y={466} w={64} h={80} kind="photo" seed={2} frame="#8a6a44" />
          <Picture x={860} y={230} w={110} h={140} kind="portrait" seed={1} frame="#8a6a44" />
          <Picture x={990} y={215} w={120} h={96} kind="photo" seed={1} />
          <Picture x={960} y={370} w={140} h={100} kind="landscape" frame="#6b4a2e" />
          <Picture x={1150} y={300} w={100} h={130} kind="flowers" frame="#c9a227" />
          <Floor y={860} />
          <Rug x={940} y={965} w={980} h={150} />
          <Armchair x={1250} floorY={880} />
          <FloorLamp x={1700} floorY={880} f={f} />
          <SideTable x={700} floorY={880} />
          <RotaryPhone x={700} y={665} ring={0} />
          <Cat x={1420} y={1010} f={f} />
          <CurlyCord x1={672} y1={655} x2={hsx + 2} y2={hsy + 36} sag={120} />
          <ellipse cx={vx} cy={vy + 4} rx={70} ry={12} fill="#000" opacity={0.3} />
          <Stickman x={vx} y={vy} s={vs} look={L.violetOld} frame={f} seed={3} expr={shock ? "surprised" : "suspicious"} talk={f > 30 && f < 58} lh={lh} rh={chest} lean={lean} look_dir={-0.4} />
          <Handset x={hsx} y={hsy} rot={-78} s={1.05} />
          {/* lightning light through the window onto the floor */}
          <path d="M1410,590 L1750,590 L1900,1100 L1200,1100 Z" fill="#dfe6ff" opacity={fl * 0.35} />
        </Cam>
        <Vignette o={0.6} />
        <rect x={-100} y={-100} width={2120} height={1280} fill="#dfe6ff" opacity={fl * 0.28} />
      </g>
      <Label f={f} at={6} x={900} y={250} text="One stormy night..." size={58} />
      {f >= 62 ? <Big f={f} at={62} x={1300} y={470} text={'"I was that baby."'} size={80} color="#fff" font="HHand" /> : null}
    </Svg>
  );
};

// ---------- B: first-class cabin, stewardess at work (shoulders + hands on objects) ----------
const SceneCabin: React.FC = () => {
  const f = useCurrentFrame();
  const vx = travel(f, 4, 34, 640, 860), vy = 1000, vs = 1.1;
  const walking = f > 6 && f < 40;
  const trayY = vy - 172 * vs + (walking ? backForth(f, 12) * 3 : 0);
  const trayR = walking ? sway(f, 3, 24) : wobble(f, 40, 4);
  const lx = 1150, ly = 1000, ls = 1.0;
  const reach = clamp((f - 52) / 16);
  const took = f >= 70;
  const cupX = took ? lerp(vx + 48, lx - 20, clamp((f - 70) / 14)) : vx + 48;
  const cupY = took ? lerp(trayY - 14, ly - 252, clamp((f - 70) / 22)) : trayY - 14;
  const ladyHand = took ? loc(lx, ly, ls, cupX + 4, cupY + 10, true) : loc(lx, ly, ls, lerp(lx - 60, cupX + 6, reach), lerp(ly - 150, cupY + 8, reach), true);
  const gx = 360, gy = 1000, gs = 1.0;
  const page = f > 100 && f < 112;
  const np = backForth(f, 90, 0) * 2;
  return (
    <Svg bg="#e9dcc0">
      <Cam f={f} dur={150} cx={920} cy={600} z0={1.02} z1={1.1} pan={[-30, 0]}>
        <CabinRoom floorY={880} />
        <Porthole x={760} y={290} f={f} /><Porthole x={1120} y={290} f={f} />
        <Sconce x={300} y={230} /><Sconce x={1590} y={230} />
        <Picture x={1500} y={290} w={190} h={150} kind="flowers" />
        <WashStand x={140} floorY={900} />
        <BrassBed x={1520} floorY={900} />
        <Trunk x={1860} floorY={960} s={0.9} />
        {/* gent reading the paper: both hands on the newspaper */}
        <ellipse cx={gx} cy={gy + 4} rx={60} ry={10} fill="#000" opacity={0.3} />
        <Stickman x={gx} y={gy} s={gs} look={L.gent} frame={f} seed={5} expr={f > 74 ? "suspicious" : "calm"} look_dir={f > 74 ? 1 : 0.3} lh={[-52, -165 + np]} rh={[56, -165 - np]} />
        <g transform={`translate(${gx + 2},${gy - 160 + np}) rotate(${page ? -6 : 0})`} stroke={INK} strokeLinejoin="round">
          <path d="M-70,-70 L70,-74 L74,64 L-66,68 Z" fill="#f2ecdc" strokeWidth={3.5} />
          <line x1={2} y1={-72} x2={4} y2={66} strokeWidth={2} />
          <text x={-60} y={-46} fontFamily="HSerif" fontSize={13} fill={INK} stroke="none">THE TIMES</text>
          {Array.from({ length: 7 }, (_, i) => <line key={i} x1={-60} y1={-30 + i * 12} x2={-8} y2={-30 + i * 12} strokeWidth={2} opacity={0.5} />)}
          {Array.from({ length: 7 }, (_, i) => <line key={i} x1={12} y1={-50 + i * 14} x2={64} y2={-50 + i * 14} strokeWidth={2} opacity={0.5} />)}
          <rect x={14} y={-66} width={46} height={10} fill="#9a9a9a" strokeWidth={1.5} />
        </g>
        {/* Violet carries the tray with both hands */}
        <ellipse cx={vx} cy={vy + 4} rx={60} ry={10} fill="#000" opacity={0.3} />
        <Stickman x={vx} y={vy} s={vs} look={L.violet} frame={f} seed={2} pose={walking ? "walk" : "stand"} expr="happy" talk={f > 44 && f < 66} lh={loc(vx, vy, vs, vx - 46, trayY + 4)} rh={loc(vx, vy, vs, vx + 50, trayY + 4)} look_dir={0.5} />
        <g transform={`translate(${vx + 2},${trayY}) rotate(${trayR})`} stroke={INK} strokeLinejoin="round">
          <ellipse cx={0} cy={0} rx={86} ry={12} fill="#cfd0d6" strokeWidth={3.5} />
          <ellipse cx={0} cy={-3} rx={72} ry={7} fill="#e6e7ec" strokeWidth={0} />
          <path d="M-62,-6 Q-62,-48 -36,-50 Q-12,-48 -12,-6 Z" fill="#fffdf6" strokeWidth={3} />
          <path d="M-12,-30 q20,-4 24,-20" fill="none" strokeWidth={3} />
          <path d="M-58,-30 q-14,-2 -12,14" fill="none" strokeWidth={3} />
          <ellipse cx={-37} cy={-52} rx={10} ry={4} fill="#fffdf6" strokeWidth={2.5} />
          <path d="M-56,-38 l38,0" stroke="#3e5c76" strokeWidth={3} />
          <path d="M14,-6 L18,-22 L34,-22 L38,-6 Z" fill="#f2c94c" strokeWidth={2.5} />
          <path d="M14,-22 Q26,-34 38,-22" fill="#e8b94a" strokeWidth={2.5} />
          {!took ? <g transform={`translate(${46 + jitter(f, walking ? 1.2 : 0, 2)[0]},0)`}><path d="M-10,-6 L-12,-26 L12,-26 L10,-6 Z" fill="#fffdf6" strokeWidth={2.5} /><path d="M12,-20 q10,0 6,10" fill="none" strokeWidth={2.5} /><ellipse cx={0} cy={-6} rx={18} ry={4} fill="#fffdf6" strokeWidth={2} /></g> : <ellipse cx={46} cy={-6} rx={18} ry={4} fill="#fffdf6" strokeWidth={2} />}
        </g>
        {/* lady reaches for the cup and drinks */}
        <ellipse cx={lx} cy={ly + 4} rx={70} ry={10} fill="#000" opacity={0.3} />
        <Stickman x={lx} y={ly} s={ls} look={L.lady} frame={f} seed={7} flip expr={took ? "happy" : "neutral"} rh={ladyHand} lh={loc(lx, ly, ls, lx + 6, ly - 150, true)} talk={f > 112} />
        {took ? <g transform={`translate(${cupX},${cupY})`} stroke={INK} strokeWidth={2.5}><path d="M-10,0 L-12,-20 L12,-20 L10,0 Z" fill="#fffdf6" /><path d="M-12,-14 q-10,0 -6,10" fill="none" /></g> : null}
        {/* steam from the teapot */}
        <g stroke="#ffffff" strokeWidth={3} fill="none" opacity={0.7}>{[0, 1].map((k) => { const t = ((f + k * 20) % 40) / 40; return <path key={k} d={`M${vx - 34},${trayY - 56 - t * 40} q-8,-10 0,-20 q8,-10 0,-20`} opacity={1 - t} />; })}</g>
      </Cam>
      <Vignette o={0.35} />
      <Label f={f} at={20} x={960} y={250} text="First-class stewardess" size={60} />
    </Svg>
  );
};

// ---------- C: Lifeboat 16 lowered down the side of the ship (outside view) ----------
const SceneLowering: React.FC = () => {
  const f = useCurrentFrame();
  const deck = 360, water = 900, supTop = deck - 150, boatDeck = supTop - 40;
  const p = jerky(f, 10, 130, 6);
  const by = lerp(120, 830, p);
  const unevenL = Math.sin(f / 9) * 10 * (1 - p);
  const rot = Math.sin(f / 14) * 2.2 + (unevenL / 30);
  const bx = 940, bs = 0.9;
  const [h1x, h1y] = davitHead(820, boatDeck), [h2x, h2y] = davitHead(1360, boatDeck);
  const end1: [number, number] = [bx - 300 * bs, by - 82 * bs + unevenL], end2: [number, number] = [bx + 300 * bs, by - 82 * bs];
  const camY = lerp(470, 600, p);
  // sailors paying out the falls: hands slide along the rope
  const pull = backForth(f, 22, 0, 0.6) * 10;
  const s1 = { x: 700, y: boatDeck + 46, s: 0.55 }, s2 = { x: 1250, y: boatDeck + 46, s: 0.55 };
  return (
    <Svg bg="#060a1c">
      <Cam f={f} dur={150} cx={980} cy={camY} z0={0.9} z1={0.95}>
        <StarSky f={f} />
        <CalmNightSea f={f} y={water} reflections={[700, 900, 1100, 1300, 1500, 1700]} />
        <g transform={`rotate(1.2 1400 ${water})`}>
          <HullSide f={f} x0={600} x1={2300} deck={deck} water={water} />
          {/* sailors on the boat deck, behind the rail */}
          <Stickman x={s1.x} y={s1.y} s={s1.s} look={L.sailorA} frame={f} seed={2} expr="worried" lh={loc(s1.x, s1.y, s1.s, 760 + pull, boatDeck - 70)} rh={loc(s1.x, s1.y, s1.s, 790 + pull, boatDeck - 40)} lean={-6} />
          <Stickman x={s2.x} y={s2.y} s={s2.s} look={L.sailorB} frame={f} seed={4} flip expr="worried" lh={loc(s2.x, s2.y, s2.s, 1310 - pull, boatDeck - 70, true)} rh={loc(s2.x, s2.y, s2.s, 1290 - pull, boatDeck - 40, true)} lean={6} />
          <Stickman x={1080} y={boatDeck + 46} s={0.56} look={L.moody} frame={f} seed={5} lean={18} expr="worried" talk={f % 50 < 25} rh={[90, -120]} lh={[60, -60]} />
          <Rope x1={800} y1={boatDeck - 20} x2={760 + pull} y2={boatDeck - 70} /><Rope x1={1340} y1={boatDeck - 20} x2={1310 - pull} y2={boatDeck - 70} />
          {/* rail in front of them */}
          <g stroke="#efede6"><line x1={600} y1={boatDeck} x2={2300} y2={boatDeck} strokeWidth={7} />{Array.from({ length: 44 }, (_, i) => <line key={i} x1={600 + i * 40} y1={boatDeck} x2={600 + i * 40} y2={supTop} strokeWidth={4} />)}<line x1={600} y1={boatDeck + 20} x2={2300} y2={boatDeck + 20} strokeWidth={3} /></g>
          <Davit x={820} top={boatDeck} /><Davit x={1360} top={boatDeck} />
          <Rope x1={h1x} y1={h1y + 12} x2={end1[0]} y2={end1[1]} /><Rope x1={h2x} y1={h2y + 12} x2={end2[0]} y2={end2[1]} />
          <Rope x1={h1x + 8} y1={h1y + 12} x2={end1[0] + 8} y2={end1[1]} /><Rope x1={h2x + 8} y1={h2y + 12} x2={end2[0] + 8} y2={end2[1]} />
          {/* the boat scrapes down the hull, full of people */}
          <BigLifeboat x={bx} y={by} s={bs} num="16" rot={rot}>
            <Stickman x={-200} y={-40} s={0.8} look={L.emigrantMum} frame={f} seed={6} expr="worried" pose="scared" />
            <Stickman x={-60} y={-40} s={0.85} look={L.violetNight} frame={f} seed={2} expr="worried" pose="baby" prop={{ kind: "baby" }} />
            <Stickman x={90} y={-40} s={0.8} look={L.lady} frame={f} seed={3} expr="sad" lh={[-60, -180]} rh={[70, -180]} />
            <Stickman x={230} y={-40} s={0.85} look={L.sailorA} frame={f} seed={7} expr="calm" rh={[30, -60]} lh={[-30, -150]} />
          </BigLifeboat>
          {/* scrape marks + creak puffs at each jerk */}
          <Stickman x={1560} y={boatDeck + 46} s={0.55} look={L.gent} frame={f} seed={11} expr="worried" lh={[-40, -150]} rh={[60, -120]} />
          <Stickman x={1700} y={boatDeck + 46} s={0.52} look={L.emigrantMum} frame={f} seed={12} expr="sad" pose="hug" />
          {Array.from({ length: 6 }, (_, k) => { const at = 10 + (k * 130) / 6; const t = (f - at) / 10; return t > 0 && t < 1 ? <g key={k} fill="#e8e6e0" opacity={1 - t}><circle cx={bx - 280} cy={by - 70 - t * 30} r={6 + t * 10} /><circle cx={bx + 280} cy={by - 70 - t * 26} r={5 + t * 9} /></g> : null; })}
        </g>
        <CalmNightSea f={f} y={water + 14} reflections={[700, 900, 1100, 1300, 1500, 1700]} />
        {/* another boat already rowing away */}
        <g>
          <BigLifeboat x={290} y={water + 6} s={0.42} rot={Math.sin(f / 16) * 2}>
            <Stickman x={-130} y={-40} s={1.1} look={L.sailorB} frame={f} seed={8} pose="row" expr="worried" lh={[90 + backForth(f, 40, 0, 0.6) * 40, -170]} rh={[110 + backForth(f, 40, 0, 0.6) * 40, -175]} />
            <Stickman x={60} y={-40} s={1.0} look={L.emigrantMum} frame={f} seed={9} expr="sad" />
            <Stickman x={200} y={-40} s={1.05} look={L.lady} frame={f} seed={10} expr="worried" pose="hug" />
          </BigLifeboat>
          <g transform={`translate(${290 - 120 * 0.42},${water - 50})`}><line x1={0} y1={0} x2={-70 + backForth(f, 40, 0, 0.6) * 30} y2={70} stroke="#a57c4f" strokeWidth={7} strokeLinecap="round" /></g>
        </g>
      </Cam>
      <Vignette o={0.5} />
      <Label f={f} at={8} x={390} y={430} text="Lifeboat 16" size={68} />
      <Label f={f} at={40} x={1500} y={150 + 0} text="Officer James Moody" size={44} />
    </Svg>
  );
};

// ---------- D: 11:40 PM, the iceberg ----------
const SceneIceberg: React.FC = () => {
  const f = useCurrentFrame();
  const hit = 48;
  const shipX = lerp(1020, 1240, clamp(f / 150)) - (f > hit ? Math.min(30, (f - hit) * 1.5) : 0);
  const water = 760;
  const [tx, ty, tr] = tremble(f, hit, 22, 22);
  const s = 0.7;
  const nest: [number, number] = [shipX - 510 * s, water - 640 * s];
  const bellA = f > 10 && f < 44 ? backForth(f, 8) * 26 : wobble(f, 44, 14, 20);
  const fs = 0.32;
  const sailor1 = { x: shipX - 560 * s, y: water - 360 * s }, sailor2 = { x: shipX - 430 * s, y: water - 360 * s };
  const h1 = hop(f, hit + 4, 40, 14);
  const [sx, sy] = shake(f, hit, 30, 4);
  const chunks = [0, 1, 2, 3, 4, 5].map((i) => {
    const at = hit + 2 + i * 5; const t = (f - at) / 26;
    if (t < 0) return null;
    const x0 = 1250 + i * 20, y0 = 440 + (i % 3) * 30;
    const x1 = shipX - (380 + i * 60) * s, y1 = water - 360 * s - 10;
    const tt = clamp(t);
    const x = lerp(x0, x1, tt), y = lerp(y0, y1, tt) - Math.sin(tt * Math.PI) * 120;
    return <IceChunk key={i} x={x} y={y} r={14 + (i % 3) * 6} rot={tt * 300 + i * 40} />;
  });
  return (
    <Svg bg="#060a1c">
      <g transform={`translate(${tx},${ty}) rotate(${tr} 960 540)`}>
        <Cam f={f} dur={150} cx={980} cy={520} z0={1.0} z1={1.1}>
          <StarSky f={f} />
          <CalmNightSea f={f} y={water} reflections={[200, 420, 640, 860]} />
          {/* Fleet in the crow's nest rings the bell */}
          <Stickman x={nest[0] - 10} y={nest[1] + 8} s={fs} look={L.fleet} frame={f} seed={2} expr={f > 10 ? "surprised" : "calm"} rh={loc(nest[0] - 10, nest[1] + 8, fs, nest[0] + 42, nest[1] - 50)} lh={loc(nest[0] - 10, nest[1] + 8, fs, nest[0] - 40, nest[1] - 90)} />
          <Stickman x={nest[0] + 22} y={nest[1] + 8} s={fs} look={L.lee} frame={f} seed={3} flip expr="worried" />
          <BowSection f={f} x={shipX} y={water} s={s} />
          <ShipBell x={nest[0] + 40} y={nest[1] - 92} a={bellA} s={0.6} />
          {f > 10 && f < 44 ? <g stroke="#f2c94c" strokeWidth={4} fill="none" opacity={(f % 8) < 5 ? 1 : 0}><path d={`M${nest[0] + 70},${nest[1] - 80} q14,14 0,28`} /><path d={`M${nest[0] + 84},${nest[1] - 90} q22,24 0,48`} /></g> : null}
          {/* sailors on the forecastle */}
          <Stickman x={sailor1.x + sx} y={sailor1.y + h1.y} s={0.42} look={L.sailorA} frame={f} seed={4} squash={[h1.sx, h1.sy]} pose={f > hit ? "scared" : "stand"} expr={f > hit ? "surprised" : "calm"} />
          <Stickman x={sailor2.x + jitter(f, f > hit ? 3 : 0, 9)[0]} y={sailor2.y} s={0.42} look={L.sailorB} frame={f} seed={5} flip pose={f > hit + 30 ? "reachR" : f > hit ? "armsUp" : "stand"} expr={f > hit ? "surprised" : "calm"} />
          {chunks}
          <Iceberg x={1390} water={water} s={0.72} f={f} />
          {/* scrape: sparks + popped rivets along the waterline where the hull rubs the ice */}
          {f > hit ? Array.from({ length: 10 }, (_, i) => { const t = ((f - hit + i * 3) % 18) / 18; const px = 1140 - i * 14; return <g key={i}><line x1={px} y1={water - 30} x2={px - 20 - t * 60} y2={water - 30 - t * 50 + i * 4} stroke="#ffe08a" strokeWidth={3} opacity={1 - t} /><circle cx={px - 40 * t} cy={water - 60 + t * 40} r={3} fill="#9a9aa2" opacity={1 - t} /></g>; }) : null}
          {f > hit ? <path d={`M${1170},${water - 20} l-20,-14 l-16,10 l-22,-12 l-18,14`} stroke="#ffffff" strokeWidth={4} fill="none" opacity={0.8} /> : null}
        </Cam>
        <Vignette o={0.5} />
      </g>
      {(() => { const pp = popIn(f, hit - 2, 12); return pp.s > 0 ? <g transform={`translate(1400,190) scale(${pp.s * pp.sx},${pp.s * pp.sy})`}><Big f={f} at={hit - 2} x={0} y={0} text="11:40 PM" size={110} color="#fff" /></g> : null; })()}
      <Label f={f} at={hit + 14} x={1400} y={300} text="April 14, 1912" size={46} />
    </Svg>
  );
};

export const KitDemo: React.FC = () => {
  useFonts();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence durationInFrames={150}><SceneStorm /></Sequence>
      <Sequence from={150} durationInFrames={150}><SceneCabin /></Sequence>
      <Sequence from={300} durationInFrames={150}><SceneLowering /></Sequence>
      <Sequence from={450} durationInFrames={150}><SceneIceberg /></Sequence>
    </AbsoluteFill>
  );
};
