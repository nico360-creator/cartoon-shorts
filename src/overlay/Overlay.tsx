// Shared overlay for every short (user rule 2026-11-30): word-timed captions at the bottom of the frame and the
// channel name at the top. Captions come from the voice's words.json (Kokoro + faster-whisper word times), grouped
// into short chunks; the word being spoken is highlighted. Font: Luckiest Guy (Apache 2.0, bundled via @fontsource,
// so local stills and the GitHub render look the same). Everything is laid out for 1080x1920 and scales with it.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import "@fontsource/luckiest-guy/400.css";

export const CHANNEL = "roberttheexplainer";
export type Word = { w: string; s: number; e: number };
type Chunk = { words: Word[]; s: number; e: number };

const FONT = "'Luckiest Guy', 'Arial Black', sans-serif";
const clean = (w: string) => w.replace(/[^A-Za-z0-9'’¢$%-]/g, "").toUpperCase();

/** group words: at most `max` words or ~16 letters, and always break after . , : ? ! or a pause over 0.3 s */
export const chunkWords = (words: Word[], max = 3, tail = 0.5): Chunk[] => {
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => { if (cur.length) out.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e }); cur = []; };
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1], letters = cur.reduce((n, x) => n + clean(x.w).length, 0);
    if (!next || /[.,:;?!]$/.test(w.w) || cur.length >= max || letters >= 14 || next.s - w.e > 0.3) flush();
  });
  // each chunk stays up until the next one starts (no flicker in short gaps); the last one holds `tail` s
  return out.map((c, i) => ({ ...c, e: out[i + 1] ? Math.min(out[i + 1].s, c.e + 1.2) : c.e + tail }));
};

const useFont = () => {
  const [h] = useState(() => delayRender("caption font"));
  useEffect(() => {
    document.fonts.load(`80px 'Luckiest Guy'`).then(() => continueRender(h), () => continueRender(h));
  }, [h]);
};

const outline = (px: number, col = "#14101c") => {
  const s: string[] = [];
  for (let a = 0; a < 16; a++) s.push(`${(Math.cos((a / 16) * Math.PI * 2) * px).toFixed(1)}px ${(Math.sin((a / 16) * Math.PI * 2) * px).toFixed(1)}px 0 ${col}`);
  return s.join(", ");
};

export const Overlay: React.FC<{ words: Word[]; lead?: number; channel?: boolean }> = ({ words, lead = 0.05, channel = true }) => {
  useFont();
  const f = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const k = height / 1920, t = f / fps + lead;
  const chunks = React.useMemo(() => chunkWords(words), [words]);
  const c = chunks.find((x) => t >= x.s && t < x.e);
  const pop = c ? Math.min(1, (t - c.s) / 0.12) : 1;
  const scale = 0.86 + 0.14 * (1 - (1 - pop) ** 3);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", fontFamily: FONT }}>
      {/* channel name, top centre (off from the Pisa short on: user asked 2026-12-01) */}
      {channel && <div style={{ position: "absolute", top: 92 * k, left: 0, right: 0, textAlign: "center" }}>
        <span style={{
          display: "inline-block", padding: `${10 * k}px ${30 * k}px ${4 * k}px`, borderRadius: 999 * k, background: "rgba(20,16,28,0.5)",
          color: "#ffffff", fontSize: 50 * k, letterSpacing: 1.5 * k, textShadow: outline(3 * k),
        }}>{CHANNEL}</span>
      </div>}
      {/* captions, bottom */}
      {c && (
        <div style={{ position: "absolute", left: 60 * k, right: 60 * k, bottom: 330 * k, textAlign: "center", lineHeight: 1.08,
          transform: `scale(${scale})`, transformOrigin: "50% 100%" }}>
          {c.words.map((w, i) => {
            const on = t >= w.s && (i === c.words.length - 1 || t < c.words[i + 1].s);
            return (
              <span key={i} style={{ color: on ? "#ffd83a" : "#ffffff", fontSize: 104 * k, textShadow: `${outline(7 * k)}, 0 ${10 * k}px ${14 * k}px rgba(0,0,0,0.45)`,
                margin: `0 ${12 * k}px`, display: "inline-block" }}>{clean(w.w)}</span>
            );
          })}
        </div>
      )}
    </AbsoluteFill>
  );
};
