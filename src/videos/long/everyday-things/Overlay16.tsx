// 16:9 overlay for the long video: word-timed captions (1-3 words, white with a thick black outline, the spoken word
// in yellow, bottom of the frame), sign cards (white rounded box, thick black border, bold red or blue text, pop
// 0 -> 1.1 -> 1 over 8 frames on their word) and sound words (POP, THUD...). No channel name (user rule 2026-12-01).
// Rules v2: captions 72 px (was 86), signs top / sound words mid-side / captions bottom: never overlapping.
// Everything is laid out at 1920x1080 and scales with the frame height; all inside a 5 % safe margin.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import "@fontsource/luckiest-guy/400.css";
import { chunkWords, Word } from "../../../overlay/Overlay";
import { at } from "./cues";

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
  // intro: the name of each machine on its quick picture (captions are off while the list runs)
  [0.00, 0.83, "MICROWAVE", RED],
  [0.83, 1.63, "FRIDGE", BLUE],
  [1.63, 2.35, "TOUCHSCREEN", PURPLE],
  [2.35, 3.11, "WI-FI", GREEN],
  [3.11, 3.97, "AIRPLANE WINGS", RED],
  [3.97, 4.87, "CREDIT CARD TAP", BLUE],
  [4.87, 5.35, "SOAP", PURPLE],
  [5.35, 6.09, "ELEVATOR", GREEN],
  [6.09, 7.05, "QR CODES", RED],
  [7.05, 8.48, "NOISE-CANCELLING HEADPHONES", BLUE],
  // chapter titles (from "Chapter N" until the title has been said + a beat)
  ...([[1, "THE MICROWAVE", "you press"], [2, "THE FRIDGE", "heres the twist"], [3, "THE TOUCHSCREEN", "why does it"], [4, "WI-FI", "heres a weird"],
    [5, "AIRPLANE WINGS", "a full jumbo"], [6, "TAP TO PAY", "heres the strange"], [7, "SOAP", "water alone"], [8, "THE ELEVATOR", "lots of people"],
    [9, "QR CODES", "they were invented"], [10, "NOISE-CANCELLING HEADPHONES", "how do you"]] as [number, string, string][])
    .map(([p, name, nxt], i): Sign => [at(p, "chapter") - 0.07, Math.min(at(p, nxt) + 0.5, at(p, "chapter") + 3.2), name, [RED, BLUE, PURPLE, GREEN][i % 4], "top", `CHAPTER ${p}`]),
  ...([
    [1, "two point four five", 2.6, "2.45 BILLION", RED, "flips per second"], [1, "cant get out", 2.0, "TRAPPED", BLUE], [1, "percy spencer", 2.2, "PERCY SPENCER", PURPLE, "1940s"],
    [2, "moves heat", 2.2, "NO COLD MADE", BLUE], [2, "warmer", 1.8, "NOPE", RED],
    [3, "indium tin oxide", 2.4, "INVISIBLE WIRES", PURPLE], [3, "salty wet", 2.2, "IT WORKS", GREEN],
    [4, "theyre cousins", 2.0, "SAME WAVES?", GREEN], [4, "a router usually", 2.8, "1000 W vs 0.1 W", RED],
    [5, "four hundred tonnes", 2.4, "400 TONNES", RED], [5, "myth", 2.0, "MYTH!", RED],
    [6, "no battery", 2.0, "NO BATTERY", BLUE], [6, "a secret code", 2.6, "NEW CODE", PURPLE, "every single time"],
    [7, "the head loves", 3.0, "HEAD: WATER", BLUE, "tail: oil and fat"], [7, "twenty seconds", 2.2, "20 SECONDS", GREEN],
    [8, "several steel cables", 2.2, "MANY CABLES", BLUE], [8, "in eighteen fifty-four", 2.2, "1854", PURPLE, "New York"], [8, "spring brakes", 2.0, "SAFE!", GREEN],
    [9, "nineteen ninety-four", 2.2, "1994", RED, "Japan"], [9, "thirty percent", 2.6, "30% DAMAGE?", BLUE, "still reads fine"],
    [10, "exact opposite", 2.4, "ANTI-NOISE", BLUE], [10, "a patent", 2.0, "1930s", PURPLE, "first patent"], [10, "seventy-eight", 1.8, "1978", RED],
    [11, "every one", 2.6, "10 / 10", GREEN],
  ] as [number, string, number, string, string, string?][]).map(([p, ph, d, txt, col, sub]): Sign => [at(p, ph) - 0.07, at(p, ph) - 0.07 + d, txt, col, "top", sub]),
];
/** sound words: [from s, to s, text, x %, y %, colour] */
type Sfx = [number, number, string, number, number, string];
const SFX: Sfx[] = ([
  [1, "all that jiggling", "JIGGLE JIGGLE", "#ffd83a"], [2, "boiling soaks", "FSSST", "#8fe0ff"], [2, "squeezed gas", "HUMMM", "#ff9a5a"],
  [3, "pulls a tiny", "ZIP!", "#ffd83a"], [4, "your laptop", "BEEP BOOP", "#8fffb0"], [5, "downward", "WHOOSH", "#8fe0ff"],
  [6, "through thin air", "BZZT", "#ffd83a"], [6, "half a second", "BEEP!", "#8fffb0"], [7, "dont mix", "BLEH", "#c8e86a"], [7, "carries it away", "SWOOSH", "#8fe0ff"],
  [7, "apart", "POP!", "#ff9ad0"], [8, "a stack of heavy", "CLUNK", "#ffd83a"], [8, "cut", "SNAP!", "#ff6b5a"], [9, "and which way", "LOCK ON", "#8fffb0"],
  [10, "listen to the noise", "RUMBLE", "#ff9a5a"], [10, "cancel out", "SHHH...", "#8fe0ff"],
] as [number, string, string, string][]).map(([p, ph, txt, col], i): Sfx => [at(p, ph) - 0.05, at(p, ph) + 1.3, txt, i % 2 ? 76 : 24, 42, col]);
/** spans with no captions: the intro list (its sign cards already name each machine) */
const NO_CAPTIONS: [number, number][] = [[0, 8.55]];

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
  const c = NO_CAPTIONS.some(([a, b]) => t >= a && t < b) ? undefined : chunks.find((x) => t >= x.s && t < x.e);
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
          color: s[5], fontSize: 96 * k, textShadow: outline(8 * k) }}>{sup(s[2])}</div>
      ))}
      {c && (
        <div style={{ position: "absolute", left: 96 * k, right: 96 * k, bottom: 70 * k, textAlign: "center", lineHeight: 1.08,
          transform: `scale(${scale})`, transformOrigin: "50% 100%" }}>
          {c.words.map((w, i) => {
            const on = t >= w.s && (i === c.words.length - 1 || t < c.words[i + 1].s);
            return (
              <span key={i} style={{ color: on ? "#ffd83a" : "#ffffff", fontSize: 72 * k, textShadow: `${outline(6.5 * k)}, 0 ${8 * k}px 0 rgba(0,0,0,0.45)`,
                margin: `0 ${12 * k}px`, display: "inline-block" }}>{clean(w.w)}</span>
            );
          })}
        </div>
      )}
    </AbsoluteFill>
  );
};
