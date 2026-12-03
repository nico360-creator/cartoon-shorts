// 16:9 overlay for the long video: word-timed captions (1-3 words, white with a thick black outline, the spoken word
// in yellow, bottom of the frame), sign cards (white rounded box, thick black border, bold red or blue text, pop
// 0 -> 1.1 -> 1 over 8 frames on their word) and sound words (POP, THUD...). No channel name (user rule 2026-12-01).
// Rules v2: captions 72 px (was 86), signs top / sound words mid-side / captions bottom: never overlapping.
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
];
/** sound words: [from s, to s, text, x %, y %, colour] */
type Sfx = [number, number, string, number, number, string];
const SFX: Sfx[] = [];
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
