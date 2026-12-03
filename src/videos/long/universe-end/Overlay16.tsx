// 16:9 overlay for the long video: word-timed captions (1-3 words, white with a thick black outline, the spoken word
// in yellow, bottom of the frame), sign cards (white rounded box, thick black border, bold red or blue text, pop
// 0 -> 1.1 -> 1 over 8 frames on their word) and sound words (POP, THUD...). No channel name (user rule 2026-12-01).
// Everything is laid out at 1920x1080 and scales with the frame height; all inside a 5 % safe margin.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import "@fontsource/luckiest-guy/400.css";
import { chunkWords, Word } from "../../../overlay/Overlay";

const FONT = "'Luckiest Guy', 'Arial Black', sans-serif";
const clean = (w: string) => w.replace(/[^A-Za-z0-9'’¢$%-]/g, "").toUpperCase();
const outline = (px: number, col = "#14101c") => {
  const s: string[] = [];
  for (let a = 0; a < 16; a++) s.push(`${(Math.cos((a / 16) * Math.PI * 2) * px).toFixed(1)}px ${(Math.sin((a / 16) * Math.PI * 2) * px).toFixed(1)}px 0 ${col}`);
  return s.join(", ");
};
const RED = "#d8323a", BLUE = "#1f5ab8", GREEN = "#1e8a3a", PURPLE = "#6a3ac8";
/** sign cards: [from s, to s, text, colour, where (top / left / right), second line] */
type Sign = [number, number, string, string?, ("top" | "left" | "right")?, string?];
const SIGNS: Sign[] = [
  [1.3, 9.8, "THE UNIVERSE WILL END", RED],
  [7.4, 9.8, "DARK ENERGY?", PURPLE, "right"],
  [10.8, 15.4, "13.8 BILLION YEARS", BLUE],
  [13.8, 15.4, "SPEEDING UP!", RED, "right"],
  [16.1, 18.3, "HOW DOES IT END?", RED],
  [18.3, 20.2, "7 ENDINGS", BLUE],
  [37.4, 44.7, "DARK ENERGY", PURPLE],
  [39.2, 41.0, "NOBODY KNOWS WHAT IT IS", RED, "right"],
  [42.9, 44.7, "IT SETS THE ENDING", BLUE, "right"],
  // heat death
  [50.5, 52.0, "HEAT DEATH", BLUE],
  [54.8, 57.3, "HOT... THEN COLD", RED, "left"],
  [57.6, 59.1, "NOTHING FLOWS", BLUE],
  [60.2, 62.1, "NO ENGINE", RED],
  [63.4, 67.7, "ENTROPY", PURPLE],
  [66.3, 67.7, "DISORDER GROWS", RED, "right"],
  [67.9, 72.2, "2ND LAW OF THERMODYNAMICS", BLUE],
  [70.6, 72.2, "NEVER BROKEN", RED, "right"],
  [73.7, 75.0, "EVENLY MIXED", PURPLE],
  [77.0, 80.1, "THE BIG FREEZE", BLUE],
  [80.1, 82.5, "100 TRILLION YEARS", RED],
  [82.5, 86.5, "DARK. COLD. STILL.", BLUE],
  [86.9, 88.1, "CERTAIN?", BLUE],
  [88.1, 89.7, "NO!", RED],
  [89.7, 91.0, "A HYPOTHESIS", PURPLE],
  [92.2, 94.5, "THE DATA POINTS HERE", GREEN],
  // big crunch
  [96.9, 98.3, "THE BIG CRUNCH", RED],
  [101.1, 103.4, "UP... SLOWS... FALLS", BLUE],
  [106.2, 108.7, "DARK ENERGY WEAKENS?", PURPLE],
  [108.8, 110.0, "GRAVITY WINS", RED],
  [110.2, 113.4, "SLOWS. STOPS. TURNS.", BLUE],
  [113.4, 115.3, "EVERYTHING FALLS BACK", RED],
  [115.5, 117.3, "GALAXIES CRASH", RED],
  [117.3, 119.3, "STARS COLLIDE", RED],
  [119.3, 121.6, "ONE HOT POINT", RED],
  [124.4, 127.4, "DESI", BLUE, "top", "MAPS MILLIONS OF GALAXIES"],
  [127.4, 131.3, "DARK ENERGY CHANGING?", PURPLE],
  [131.3, 133.6, "4.2 SIGMA", RED],
  [133.6, 135.3, "A HINT, NOT PROOF", BLUE],
  [136.6, 137.8, "POSSIBLE", GREEN],
  [137.8, 141.0, "NOT SETTLED", RED],
  // big rip
  [143.7, 144.9, "THE BIG RIP", RED],
  [148.6, 150.2, "2003", BLUE],
  [150.2, 154.0, "CALDWELL · KAMIONKOWSKI · WEINBERG", BLUE],
  [154.0, 157.5, "DARK ENERGY GROWS?", PURPLE],
  [157.5, 159.4, "PHANTOM ENERGY", PURPLE],
  [162.1, 164.8, "GALAXIES PULLED APART", RED],
  [164.8, 168.5, "MILKY WAY: GONE", RED, "top", "60 MILLION YEARS BEFORE THE END"],
  [168.6, 171.7, "STARS · PLANETS · ATOMS", RED],
  [173.0, 175.6, "~22 BILLION YEARS LEFT", BLUE, "top", "(IN THEIR EXAMPLE)"],
  [175.6, 178.4, "AN EXAMPLE, NOT A FORECAST", PURPLE],
  [178.4, 182.4, "LESS LIKELY", GREEN],
  // vacuum decay
  [185.9, 187.4, "VACUUM DECAY", PURPLE],
  [191.0, 192.2, "STUCK", BLUE, "left"],
  [194.1, 196.4, "THE HIGGS FIELD", PURPLE],
  [196.4, 198.9, "GIVES PARTICLES MASS", BLUE],
  [201.2, 202.7, "NOT THE DEEPEST DIP", RED],
  [204.5, 207.9, "LONGER THAN THE AGE OF THE UNIVERSE", BLUE],
  [209.3, 211.7, "A BUBBLE STARTS", PURPLE],
  [211.7, 214.1, "NEAR LIGHT SPEED", RED],
  [214.1, 216.1, "NO WARNING", RED],
  [216.2, 219.3, "GOOD NEWS", GREEN],
  [219.3, 220.6, "THE ODDS ARE TINY", GREEN],
  [220.6, 224.0, "HIGGS DISCOVERY: NO EXTRA RISK", BLUE],
  [224.0, 227.4, "FAR, FAR AWAY", GREEN],
  // big bounce
  [230.8, 232.4, "THE BIG BOUNCE", GREEN],
  [238.1, 240.6, "THE BIG BANG = A BOUNCE?", PURPLE],
  [240.6, 243.4, "SHRINK, THEN BOUNCE", BLUE],
  [244.8, 248.6, "LOOP QUANTUM COSMOLOGY", BLUE],
  [248.6, 251.4, "NO SINGULARITY", PURPLE],
  [251.6, 254.6, "ROGER PENROSE", BLUE],
  [254.6, 258.0, "CONFORMAL CYCLIC COSMOLOGY", PURPLE],
  [260.7, 263.1, "AN ENDLESS CHAIN OF AEONS", PURPLE],
  [263.4, 264.6, "REAL?", BLUE],
  [264.6, 266.3, "NOT PROVEN", RED],
  [266.3, 269.1, "HYPOTHESIS · SPECULATION", PURPLE],
  // black holes
  [275.7, 276.8, "BLACK HOLES", PURPLE],
  [276.9, 281.6, "STEPHEN HAWKING", BLUE],
  [281.6, 283.8, "HAWKING RADIATION", PURPLE],
  [284.8, 286.1, "SUN'S MASS", BLUE],
  [286.1, 289.2, "10{67} YEARS TO EVAPORATE", RED],
  [289.2, 292.7, "1 + 67 ZEROS", RED],
  [294.2, 296.4, "UNIVERSE: ~10{10} YEARS OLD", BLUE],
  [298.2, 300.9, "THE LAST BIG THINGS", PURPLE],
  [300.9, 304.1, "FREEMAN DYSON, 1979", BLUE],
  [308.2, 313.8, "LATER: OUT OF DATE", RED, "top", "(IT ASSUMED A STEADY EXPANSION)"],
  [316.5, 319.1, "OUTLIVE ALMOST EVERYTHING", PURPLE],
  [319.1, 321.3, "EVER SEEN?", BLUE],
  [321.3, 324.9, "NOT DETECTED YET", RED],
  // proton decay
  [327.6, 329.1, "PROTON DECAY", RED],
  [329.2, 331.8, "EVERY ATOM HAS PROTONS", BLUE],
  [331.8, 333.7, "PROTONS DECAY?", RED],
  [333.7, 336.2, "VERY, VERY SLOWLY", GREEN],
  [336.3, 338.4, "SUPER-KAMIOKANDE", BLUE, "top", "JAPAN"],
  [338.4, 342.0, "UNDER A MOUNTAIN", BLUE, "top", "A GIANT TANK OF WATER"],
  [342.7, 345.8, "WAITING FOR A FLASH", PURPLE],
  [346.3, 347.5, "NONE!", RED],
  [347.5, 354.0, "> 5.9 × 10{33} YEARS", RED, "top", "(ONE DECAY PATH)"],
  [354.0, 358.1, "LONGER THAN THE UNIVERSE", BLUE],
  [359.9, 362.1, "ALL MATTER FADES", RED],
  [362.1, 363.3, "STARS · PLANETS", RED],
  [363.3, 364.1, "YOU", RED],
  [364.1, 369.2, "SLOWLY...", PURPLE],
  // which one?
  [369.3, 371.2, "WHICH ONE?", BLUE],
  [371.2, 374.2, "HEAT DEATH", BLUE, "top", "IF DARK ENERGY STAYS THE SAME"],
  [374.3, 376.6, "BIG CRUNCH", RED, "top", "IF IT WEAKENS"],
  [376.7, 379.2, "BIG RIP", RED, "top", "IF IT GROWS"],
  [379.3, 382.7, "VACUUM DECAY", PURPLE, "top", "IF THE HIGGS BALL ROLLS"],
  [382.8, 385.7, "BIG BOUNCE", GREEN, "top", "IF THERE WAS NO BEGINNING"],
  [385.8, 388.0, "BLACK HOLES", PURPLE, "top", "IF THEY LAST LONGEST"],
  [388.1, 391.1, "PROTON DECAY", RED, "top", "IF THE THEORY IS RIGHT"],
  [391.2, 395.2, "THE UNIVERSE KEEPS SPEEDING UP", BLUE],
  [395.2, 396.8, "A COLD, SLOW END?", BLUE],
  [396.8, 399.9, "OR SOMETHING STRANGER?", PURPLE],
  [401.1, 404.9, "WE DON'T KNOW YET", RED],
  [404.9, 408.8, "EVERY MEASUREMENT COUNTS", GREEN],
  [410.5, 413.4, "SUBSCRIBE!", RED],
];
/** sound words: [from s, to s, text, x %, y %, colour] */
type Sfx = [number, number, string, number, number, string];
const SFX: Sfx[] = [
  [13.9, 15.3, "WHOA!", 72, 30, "#ffd23e"],
  [45.6, 47.9, "WHOOSH!", 70, 62, "#7fd8ff"],
  [103.5, 104.8, "THUD!", 62, 62, "#ffd23e"],
  [147.9, 148.4, "POP!", 64, 30, "#ff9ec0"],
  [164.9, 166.6, "RRRIP!", 50, 34, "#ff6b5a"],
  [170.4, 171.6, "RRRIP!", 70, 30, "#ff6b5a"],
  [235.3, 236.8, "BOING!", 66, 24, "#9cf06a"],
  [242.4, 243.6, "BANG!", 50, 30, "#ffd23e"],
  [281.0, 283.8, "HISS...", 64, 24, "#ffe9a0"],
  [342.8, 344.6, "FLASH?", 30, 26, "#7fd8ff"],
];

/** "10{67}" -> 10 with a raised 67 */
const sup = (x: string) => x.split(/(\{[^}]*\})/).map((p, i) => (p.startsWith("{") ? <sup key={i} style={{ fontSize: "0.6em", verticalAlign: "0.7em" }}>{p.slice(1, -1)}</sup> : <React.Fragment key={i}>{p}</React.Fragment>));
const popScale = (t: number, t0: number) => {
  const u = (t - t0) * 30; // frames
  if (u < 0) return 0;
  if (u < 5) return 1.1 * (u / 5);
  if (u < 8) return 1.1 - 0.1 * ((u - 5) / 3);
  return 1;
};

export const Overlay16: React.FC<{ words: Word[]; lead?: number }> = ({ words, lead = 0.05 }) => {
  const f = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const k = height / 1080, t = f / fps + lead, ts = f / fps;
  const chunks = React.useMemo(() => chunkWords(words), [words]);
  const c = chunks.find((x) => t >= x.s && t < x.e);
  const pop = c ? Math.min(1, (t - c.s) / 0.12) : 1;
  const scale = 0.86 + 0.14 * (1 - (1 - pop) ** 3);
  const signs = SIGNS.filter((s) => ts >= s[0] - 0.03 && ts < s[1]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: FONT }}>
      {signs.map((s, i) => {
        const where = s[4] ?? "top", sc = popScale(ts, s[0] - 0.03);
        const pos: React.CSSProperties = where === "top" ? { top: 62 * k, left: 0, right: 0, textAlign: "center" }
          : where === "left" ? { top: 250 * k, left: 96 * k } : { top: 250 * k, right: 96 * k };
        return (
          <div key={i} style={{ position: "absolute", ...pos }}>
            <div style={{ display: "inline-block", background: "#fbf8f1", border: `${7 * k}px solid #14101c`, borderRadius: 26 * k,
              padding: `${16 * k}px ${34 * k}px ${8 * k}px`, transform: `scale(${sc}) rotate(${where === "top" ? -1.2 : where === "left" ? -3 : 3}deg)`,
              transformOrigin: "50% 50%", boxShadow: `0 ${8 * k}px 0 rgba(20,16,28,0.55)` }}>
              <div style={{ color: s[3] ?? RED, fontSize: (s[2].length > 22 ? 58 : s[2].length <= 8 ? 96 : 74) * k, lineHeight: 1.05, letterSpacing: 1 * k }}>{sup(s[2])}</div>
              {s[5] && <div style={{ color: "#3a3550", fontSize: 46 * k, lineHeight: 1.1 }}>{s[5]}</div>}
            </div>
          </div>
        );
      })}
      {SFX.filter((s) => ts >= s[0] && ts < s[1]).map((s, i) => (
        <div key={"sfx" + i} style={{ position: "absolute", left: `${s[3]}%`, top: `${s[4]}%`, transform: `translate(-50%, -50%) scale(${popScale(ts, s[0])}) rotate(-8deg)`,
          color: s[5], fontSize: 110 * k, textShadow: outline(8 * k) }}>{sup(s[2])}</div>
      ))}
      {c && (
        <div style={{ position: "absolute", left: 96 * k, right: 96 * k, bottom: 70 * k, textAlign: "center", lineHeight: 1.08,
          transform: `scale(${scale})`, transformOrigin: "50% 100%" }}>
          {c.words.map((w, i) => {
            const on = t >= w.s && (i === c.words.length - 1 || t < c.words[i + 1].s);
            return (
              <span key={i} style={{ color: on ? "#ffd83a" : "#ffffff", fontSize: 86 * k, textShadow: `${outline(6.5 * k)}, 0 ${8 * k}px 0 rgba(0,0,0,0.45)`,
                margin: `0 ${12 * k}px`, display: "inline-block" }}>{clean(w.w)}</span>
            );
          })}
        </div>
      )}
    </AbsoluteFill>
  );
};
