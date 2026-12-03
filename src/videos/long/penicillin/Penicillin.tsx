// "Penicillin: The Dirty Dish That Saved Millions" - 2D long explainer, 1920x1080, 30 fps.
// One composition per chapter (stills) + Penicillin (all chapters joined with <Series>, cloud render).
// All timing comes from timeline.json (scripts/long_voice_lines.py): one scene per script line.
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Series, continueRender, delayRender, useCurrentFrame } from "remotion";
import timeline from "./timeline.json";
import { SCENES, Ctx } from "./scenes";
import { Captions, ChapterBanner, SignCard, SfxText, chunkLines, Line } from "./ui";
import { COLORS } from "./constants";

type Chapter = { id: string; title: string; seconds: number; frames: number; lines: Line[] };
export const CHAPTERS = (timeline as unknown as { chapters: Chapter[] }).chapters;
export const PENICILLIN_FRAMES = CHAPTERS.reduce((n, c) => n + c.frames, 0);

const useFont = () => {
  const [h] = useState(() => delayRender("font"));
  useEffect(() => { document.fonts.load("80px 'Luckiest Guy'").then(() => continueRender(h), () => continueRender(h)); }, [h]);
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");

export const ChapterView: React.FC<{ n: number }> = ({ n }) => {
  useFont();
  const f = useCurrentFrame(), ch = CHAPTERS[n], t = f / 30;
  const chunks = useMemo(() => chunkLines(ch.lines), [ch]);
  let li = 0;
  for (let i = 0; i < ch.lines.length; i++) if (t >= (i === 0 ? 0 : ch.lines[i].s - 0.05)) li = i;
  const L = ch.lines[li], start = li === 0 ? 0 : Math.round((L.s - 0.05) * 30);
  const end = li + 1 < ch.lines.length ? Math.round((ch.lines[li + 1].s - 0.05) * 30) : ch.frames;
  const sf = f - start, d = Math.max(1, end - start);
  const at = (w: string, k = 0) => {
    const hits = L.words.filter((x) => norm(x.w).startsWith(norm(w)));
    const x = hits[k] ?? hits[0];
    return x ? Math.round(x.s * 30) - start - 1 : 0; // react 1 frame before the word
  };
  const sc = SCENES[n][li] ?? SCENES[n][SCENES[n].length - 1];
  const cam = sc.cam ?? {};
  const z = (cam.z0 ?? 1) + ((cam.z1 ?? 1.05) - (cam.z0 ?? 1)) * Math.min(1, sf / d);
  let sx = 0, sy = 0;
  if (sc.shake) {
    const k = sf - at(sc.shake);
    if (k >= 0 && k < 8) { const a = (8 - k) / 8; sx = Math.sin(k * 2.7) * 18 * a; sy = Math.cos(k * 3.3) * 14 * a; }
  }
  const ctx: Ctx = { f: sf, d, at, L };
  const cards = ch.lines.flatMap((x) => x.cards);
  return (
    <AbsoluteFill style={{ background: COLORS.labWall, overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px) scale(${z})`, transformOrigin: `${cam.ox ?? 960}px ${cam.oy ?? 540}px` }}>
        {sc.r(ctx)}
      </AbsoluteFill>
      {cards.filter((c) => c.kind === "CARD").map((c, i, arr) => {
        const age = f - Math.round(c.t * 30) + 1, next = arr[i + 1];
        const li = ch.lines.findIndex((x) => x.cards.includes(c)), lineEnd = li + 1 < ch.lines.length ? Math.round((ch.lines[li + 1].s - 0.05) * 30) : ch.frames;
        const until = Math.min(next ? Math.round(next.t * 30) : 1e9, Math.max(lineEnd, Math.round(c.t * 30) + 45), Math.round(c.t * 30) + 110);
        return age >= 0 && f < until ? <SignCard key={i} text={c.text} age={age} color={i % 2 ? COLORS.cardBlue : COLORS.cardRed} /> : null;
      })}
      {cards.filter((c) => c.kind === "SFX-TEXT").map((c, i) => <SfxText key={`s${i}`} text={c.text} age={f - Math.round(c.t * 30) + 1} />)}
      {n > 0 && <ChapterBanner n={n + 1} title={ch.title} f={f} />}
      <Captions chunks={chunks} t={t} />
    </AbsoluteFill>
  );
};

export const PenicillinVideo: React.FC = () => (
  <Series>
    {CHAPTERS.map((c, i) => <Series.Sequence key={c.id} durationInFrames={c.frames}><ChapterView n={i} /></Series.Sequence>)}
  </Series>
);
export const chapterComp = (n: number): React.FC => () => <ChapterView n={n} />;
