// "Money Words You Need to Understand": ~10 min long video, made part by part (intro, then one word at a time).
// Intro (user 2026-12-04): still white grid of the 8 words, voice only ("Money words you need to understand."),
// slow push-in, then a portal zoom into circle 1 (Inflation). Captions bottom, 72 px (rules v2).
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import "@fontsource/luckiest-guy/400.css";
import { GridCamera } from "./Grid";
import introWords from "./intro-words.json";

const FPS = 30;
type W = { word: string; start: number; end: number };

// intro timing (s): voice placed at VOICE_AT; zoom starts after the last word lands
export const INTRO_VOICE_AT = 0.35;
const lastEnd = (introWords as W[])[introWords.length - 1].end + INTRO_VOICE_AT;
export const INTRO_ZOOM_AT = Math.round((lastEnd + 0.55) * FPS);
const ZOOM_LEN = 16;
export const INTRO_FRAMES = INTRO_ZOOM_AT + ZOOM_LEN + 4;

const outline = (px: number, col = "#14101c") => {
  const s: string[] = [];
  for (let a = 0; a < 16; a++) s.push(`${(Math.cos((a / 16) * Math.PI * 2) * px).toFixed(1)}px ${(Math.sin((a / 16) * Math.PI * 2) * px).toFixed(1)}px 0 ${col}`);
  return s.join(", ");
};

/** 1-3 word captions, keyword yellow, bottom band (rules v2: 72 px). */
const Captions: React.FC<{ words: W[]; offset: number; keyword: string; hideFrom: number }> = ({ words, offset, keyword, hideFrom }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps - offset;
  if (f >= hideFrom) return null;
  const chunks: W[][] = [];
  let cur: W[] = [];
  words.forEach((w, i) => { cur.push(w); if (cur.length >= 3 || i === words.length - 1) { chunks.push(cur); cur = []; } });
  const c = [...chunks].reverse().find((ch) => t >= ch[0].start - 0.03);
  if (!c) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 40 }}>
      <div style={{ fontFamily: "Luckiest Guy", fontSize: 72, letterSpacing: 1, textTransform: "uppercase" }}>
        {c.map((w, i) => {
          const on = w.word.toLowerCase().replace(/[^a-z]/g, "") === keyword;
          return <span key={i} style={{ color: on ? "#ffd83a" : "#ffffff", textShadow: `${outline(6.5)}, 0 8px 0 rgba(0,0,0,0.45)`, margin: "0 14px" }}>{w.word.replace(/[.,]$/, "")}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

const useFontReady = () => {
  const [h] = useState(() => delayRender("money font"));
  useEffect(() => { document.fonts.load("80px 'Luckiest Guy'").then(() => continueRender(h), () => continueRender(h)); }, [h]);
};

export const MoneyWordsIntro: React.FC = () => {
  useFontReady();
  return (
    <GridCamera into={0} zoomAt={INTRO_ZOOM_AT} zoomLen={ZOOM_LEN}>
      <Captions words={introWords as W[]} offset={INTRO_VOICE_AT} keyword="understand" hideFrom={INTRO_ZOOM_AT} />
    </GridCamera>
  );
};

/** the whole film: 2D intro, then every word part (3D), the grid returns and the outro */
import { Series } from "remotion";
import { MoneyWords3D, MW3D_FRAMES } from "./Scene3D";
export const MONEY_WORDS_FRAMES = INTRO_FRAMES + MW3D_FRAMES;
export const MoneyWordsFull: React.FC = () => (
  <Series>
    <Series.Sequence durationInFrames={INTRO_FRAMES}><MoneyWordsIntro /></Series.Sequence>
    <Series.Sequence durationInFrames={MW3D_FRAMES}><MoneyWords3D /></Series.Sequence>
  </Series>
);
