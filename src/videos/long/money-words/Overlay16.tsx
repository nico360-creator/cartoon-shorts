// 16:9 overlay for the long video: word-timed captions (1-3 words, white with a thick black outline, the spoken word
// in yellow, bottom of the frame), sign cards (white rounded box, thick black border, bold red or blue text, pop
// 0 -> 1.1 -> 1 over 8 frames on their word) and sound words (POP, THUD...). No channel name (user rule 2026-12-01).
// Rules v2: captions 72 px (was 86), signs top / sound words mid-side / captions bottom: never overlapping.
// Money Words: sign cards per word (definition card on the definition sentence), no "chapter" anywhere.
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
const has = (p: number, ph: string) => { try { at(p, ph); return true; } catch { return false; } };
/** [part, phrase it pops on, seconds, text, colour, second line] */
const SIGN_LIST: [number, string, number, string, string, string?][] = [
  [1, "inflation", 1.6, "INFLATION", RED],
  [1, "inflation is when", 4.2, "PRICES UP", RED, "= money buys less"],
  [1, "two main ways", 1.8, "2 WAYS", PURPLE],
  [1, "too much money", 2.6, "MORE MONEY", GREEN, "same stuff"],
  [1, "two costs go up", 2.2, "COSTS GO UP", RED],
  [1, "giant pretend basket", 2.4, "THE BASKET", BLUE, "prices checked every month"],
  [1, "two percent a year", 1.8, "2% A YEAR", GREEN, "normal"],
  [1, "prices doubled", 2.8, "x2 EVERY 15 HOURS", RED, "Hungary, 1946"],
  // 2. recession
  [2, "a recession is when", 4.0, "ECONOMY SHRINKS", RED, "for months in a row"],
  [2, "your spending is", 2.8, "YOUR SPENDING", GREEN, "= someone's income"],
  [2, "two quarters in a row", 2.4, "2 QUARTERS", BLUE, "about half a year"],
  [2, "the great recession", 3.0, "DEC 2007 – JUNE 2009", RED, "the Great Recession"],
  [2, "seven million", 2.4, "7 MILLION JOBS", RED, "lost in the U.S."],
  // 3. interest
  [3, "interest is the price", 3.6, "THE PRICE OF BORROWING", BLUE, "paid on top of the loan"],
  [3, "its like renting", 2.4, "RENT FOR MONEY", PURPLE],
  [3, "compound interest", 2.4, "COMPOUND INTEREST", GREEN, "interest on interest"],
  [3, "twenty percent a year", 2.4, "MAX 20% A YEAR", RED, "Babylon, ~1750 BC"],
  // 4. taxes
  [4, "a tax is money", 4.0, "MONEY YOU OWE", RED, "the government, by law"],
  [4, "three main taxes", 2.2, "3 MAIN TAXES", BLUE],
  [4, "nothing is certain", 3.0, "DEATH & TAXES", PURPLE, "Benjamin Franklin, 1789"],
  // 5. stocks
  [5, "a stock is a small", 3.6, "A PIECE OF A COMPANY", RED, "1 piece = 1 share"],
  [5, "make money in two ways", 2.2, "2 WAYS TO EARN", GREEN],
  [5, "on the stock market", 2.2, "THE STOCK MARKET", BLUE],
  [5, "the risk", 2.6, "PRICES CAN FALL", RED],
  // 6. crypto
  [6, "crypto short for", 4.0, "DIGITAL MONEY", BLUE, "no bank in the middle"],
  [6, "one big public", 2.6, "1 PUBLIC RECORD BOOK", GREEN],
  [6, "for two pizzas", 2.6, "10,000 BTC = 2 PIZZAS", RED, "May 22, 2010"],
  // 7. debt
  [7, "debt is money you", 3.4, "MONEY YOU OWE", RED, "paid back with interest"],
  [7, "three parts", 2.0, "3 PARTS", BLUE],
  [7, "rolls the other way", 2.6, "THE SNOWBALL FLIPS", RED],
  [7, "credit score is", 2.6, "CREDIT SCORE", PURPLE, "how well you pay back"],
  // 8. mortgage
  [8, "a mortgage is a loan", 4.2, "LOAN + HOUSE AS GUARANTEE", BLUE],
  [8, "the down payment", 2.0, "DOWN PAYMENT", GREEN],
  [8, "its split in two", 2.4, "INTEREST + LOAN", PURPLE],
  [8, "it means dead pledge", 2.6, "DEAD PLEDGE", RED, "old French: mort gage"],
  // outro
  [9, "eight money words", 2.6, "8 / 8", GREEN],
];
const SIGNS: Sign[] = SIGN_LIST.filter(([p, ph]) => has(p, ph)).map(([p, ph, d, txt, col, sub]): Sign => [at(p, ph) - 0.07, at(p, ph) - 0.07 + d, txt, col, "top", sub])
  .sort((a, b) => a[0] - b[0]).map((s, i, all) => (all[i + 1] && all[i + 1][0] < s[1] ? [s[0], all[i + 1][0] - 0.03, ...s.slice(2)] as Sign : s)); // never two at once
/** sound words: [from s, to s, text, x %, y %, colour] */
type Sfx = [number, number, string, number, number, string];
const SFX_LIST: [number, string, string, string, number][] = [
  [1, "and sellers raise", "CHA-CHING!", "#ffd83a", 24],
  [1, "poorer", "SHRINK...", "#ff9ad0", 84],
  [2, "money goes round", "WHOOSH", "#ffd83a", 80],
  [2, "maybe a big bank", "CRASH!", "#ff6b5a", 22],
  [3, "its a snowball", "ROLL!", "#8fe0ff", 80],
  [3, "raise rates", "CLUNK", "#ffd83a", 80],
  [4, "fire trucks", "NEE-NAW", "#ff6b5a", 22],
  [4, "taxed urine", "EWW!", "#c8e86a", 80],
  [5, "own one slice", "MMM!", "#ffd83a", 80],
  [5, "a rollercoaster", "WHOOO!", "#8fe0ff", 22],
  [6, "a blockchain", "CLINK", "#ffd83a", 80],
  [6, "no reset", "GONE!", "#ff6b5a", 22],
  [7, "meet the credit card", "SWIPE", "#8fffb0", 80],
  [7, "a country borrows", "STAMP!", "#ff9ad0", 80],
  [8, "fully yours", "DING!", "#ffd83a", 80],
];
const SFX: Sfx[] = SFX_LIST.filter(([p, ph]) => has(p, ph)).map(([p, ph, txt, col, x]): Sfx => [at(p, ph) - 0.05, at(p, ph) + 1.3, txt, x, 42, col]);
const NO_CAPTIONS: [number, number][] = [];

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
