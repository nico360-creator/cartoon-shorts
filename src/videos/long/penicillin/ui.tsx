// Captions (1-3 words, key word yellow), sign cards, sound-word text, chapter banner. 1920x1080.
import React from "react";
import { interpolate, spring } from "remotion";
import "@fontsource/luckiest-guy/400.css";
import { COLORS, FONT } from "./constants";

export type Word = { w: string; s: number; e: number; key: boolean };
export type Card = { kind: "CARD" | "SFX-TEXT"; text: string; t: number };
export type Line = { text: string; s: number; e: number; words: Word[]; cards: Card[] };

export const outline = (px: number, col = COLORS.ink) => {
  const s: string[] = [];
  for (let a = 0; a < 20; a++) s.push(`${(Math.cos((a / 20) * Math.PI * 2) * px).toFixed(1)}px ${(Math.sin((a / 20) * Math.PI * 2) * px).toFixed(1)}px 0 ${col}`);
  return s.join(", ");
};
const clean = (w: string) => w.replace(/[^A-Za-z0-9'’,.!?-]/g, "").replace(/[,.]+$/, "").toUpperCase();

type Chunk = { words: Word[]; s: number; e: number };
const BIND_NEXT = new Set(["the", "a", "an", "of", "to", "and", "his", "their", "in", "with", "from", "for", "on", "at", "by", "into", "your", "my", "one", "no", "very", "so", "it's", "he", "they", "that's", "but", "just", "far", "two", "four", "eight"]);
const BIND_PREV = new Set(["it", "of", "them", "that", "up", "in", "down", "out", "back", "off", "too", "more", "less", "either"]);
const low = (w: Word) => w.w.toLowerCase().replace(/[^a-z']/g, "");
/** split a phrase (no inner punctuation/pauses) into 1-3 word chunks with the lowest cost */
const splitPhrase = (ws: Word[]): Word[][] => {
  const n = ws.length, best: number[] = Array(n + 1).fill(1e9), from: number[] = Array(n + 1).fill(0);
  best[0] = 0;
  for (let j = 1; j <= n; j++) for (let k = 1; k <= 3 && j - k >= 0; k++) {
    const c = ws.slice(j - k, j), letters = c.reduce((m, x) => m + clean(x.w).length, 0);
    if (letters > 15 && k > 1) continue;
    let cost = best[j - k] + 1;
    if (k === 1 && !c[0].key) cost += 1.2;
    if (j - k > 0 && BIND_PREV.has(low(c[0]))) cost += ["it", "them"].includes(low(c[0])) ? 3 : 2;
    if (j < n && BIND_NEXT.has(low(c[k - 1]))) cost += 2;
    if (k === 2) cost -= 0.15;
    if (cost < best[j]) { best[j] = cost; from[j] = j - k; }
  }
  const out: Word[][] = [];
  for (let j = n; j > 0; j = from[j]) out.unshift(ws.slice(from[j], j));
  return out;
};
export const chunkLines = (lines: Line[]): Chunk[] => {
  const out: Chunk[] = [];
  for (const L of lines) {
    let cur: Word[] = [];
    const flush = () => { for (const c of splitPhrase(cur)) out.push({ words: c, s: c[0].s, e: c[c.length - 1].e }); cur = []; };
    L.words.forEach((w, i) => {
      cur.push(w);
      const next = L.words[i + 1];
      if (!next || /[.,:;?!]$/.test(w.w) || next.s - w.e > 0.3) flush();
    });
  }
  return out.map((c, i) => ({ ...c, e: out[i + 1] ? Math.min(out[i + 1].s, c.e + 0.8) : c.e + 0.6 }));
};

export const Captions: React.FC<{ chunks: Chunk[]; t: number }> = ({ chunks, t }) => {
  const c = chunks.find((x) => t >= x.s - 0.03 && t < x.e);
  if (!c) return null;
  const age = (t - c.s) * 30;
  const sc = interpolate(age, [0, 3, 6], [0.82, 1.06, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ fontFamily: FONT, fontSize: 96, lineHeight: 1, letterSpacing: 2, transform: `scale(${sc})`, transformOrigin: "50% 100%", whiteSpace: "nowrap",
        textShadow: outline(9) + `, 0 10px 0 ${COLORS.ink}` }}>
        {c.words.map((w, i) => (
          <span key={i} style={{ color: w.key ? COLORS.capKey : COLORS.capText, marginRight: i < c.words.length - 1 ? 26 : 0 }}>{clean(w.w)}</span>
        ))}
      </div>
    </div>
  );
};

/** white rounded card, thick black border, red or blue text; pops 0 -> 1.1 -> 1 over 8 frames */
export const SignCard: React.FC<{ text: string; age: number; x?: number; y?: number; color?: string; size?: number; rot?: number }> =
  ({ text, age, x = 960, y = 150, color = COLORS.cardRed, size = 92, rot = -3 }) => {
    if (age < 0) return null;
    const sc = interpolate(age, [0, 5, 8], [0, 1.1, 1], { extrapolateRight: "clamp" });
    return (
      <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${sc})`,
        background: "#fff", border: `9px solid ${COLORS.ink}`, borderRadius: 30, padding: "14px 38px 6px",
        boxShadow: `0 10px 0 ${COLORS.ink}`, fontFamily: FONT, fontSize: size, color, whiteSpace: "nowrap", lineHeight: 1.05 }}>
        {text}
      </div>
    );
  };

export const SfxText: React.FC<{ text: string; age: number; x?: number; y?: number; color?: string; size?: number }> =
  ({ text, age, x = 1400, y = 330, color = COLORS.sfxPink, size = 130 }) => {
    if (age < 0 || age > 60) return null;
    const sc = interpolate(age, [0, 4, 8], [0.2, 1.2, 1], { extrapolateRight: "clamp" });
    const op = interpolate(age, [45, 60], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <div style={{ position: "absolute", left: x, top: y - age * 0.8, transform: `translate(-50%,-50%) rotate(${Math.sin(age / 5) * 6}deg) scale(${sc})`,
        fontFamily: FONT, fontSize: size, color, opacity: op, textShadow: outline(8) + `, 0 8px 0 ${COLORS.ink}`, whiteSpace: "nowrap" }}>
        {text}
      </div>
    );
  };

/** small label that pops on (names, "STAPHYLOCOCCUS") */
export const Label: React.FC<{ text: string; x: number; y: number; age: number; size?: number; color?: string; bg?: string }> =
  ({ text, x, y, age, size = 54, color = COLORS.ink, bg = COLORS.cardYellow }) => {
    if (age < 0) return null;
    const sc = interpolate(age, [0, 5, 8], [0, 1.12, 1], { extrapolateRight: "clamp" });
    return (
      <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) scale(${sc})`, background: bg,
        border: `7px solid ${COLORS.ink}`, borderRadius: 22, padding: "8px 24px 2px", fontFamily: FONT, fontSize: size, color,
        whiteSpace: "nowrap", boxShadow: `0 7px 0 ${COLORS.ink}` }}>{text}</div>
    );
  };

export const ChapterBanner: React.FC<{ n: number; title: string; f: number }> = ({ n, title, f }) => {
  if (f > 100) return null;
  const x = interpolate(f, [0, 10, 85, 100], [-700, 40, 40, -700], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: x, top: 40, background: COLORS.ink, color: "#fff", borderRadius: 18,
      padding: "12px 28px 4px", fontFamily: FONT, fontSize: 44, letterSpacing: 1 }}>
      <span style={{ color: COLORS.capKey }}>PART {n}</span>&nbsp; {title.toUpperCase()}
    </div>
  );
};

export const pop = (f: number, fps = 30, delay = 0) => spring({ frame: f - delay, fps, config: { damping: 11, stiffness: 160 } });
