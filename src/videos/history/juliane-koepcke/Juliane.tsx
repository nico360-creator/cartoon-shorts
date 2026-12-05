// "How She Survived Falling Out of the Sky" (Juliane Koepcke, 1971). Whole video + chapter compositions.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { useFonts } from "../_kit/Common";
import { SHOTS_A } from "./shotsA";
import { SHOTS_B } from "./shotsB";
import { CHAPTERS, TOTAL, wf } from "./time";

export const SHOTS = [...SHOTS_A, ...SHOTS_B].sort((a, b) => a.at - b.at);
export const JULIANE_FRAMES = TOTAL;

const ShotAt: React.FC<{ frame: number }> = ({ frame }) => {
  let i = 0;
  for (let k = 0; k < SHOTS.length; k++) if (SHOTS[k].at <= frame) i = k;
  const sh = SHOTS[i];
  const end = i + 1 < SHOTS.length ? SHOTS[i + 1].at : TOTAL;
  const t0 = sh.at;
  return <>{sh.r({ f: frame - t0, d: end - t0, t0, at: (id, w, nth) => wf(id, w, nth) - t0 })}</>;
};

/** `from` lets chapter compositions start later in the timeline. */
export const JulianeKoepcke: React.FC<{ from?: number }> = ({ from = 0 }) => {
  useFonts();
  const frame = useCurrentFrame() + from;
  return <AbsoluteFill style={{ background: "#000" }}><ShotAt frame={frame} /></AbsoluteFill>;
};

/** Chapter ranges in frames (start 3 frames early so the first shot of each chapter is included). */
export const CHAPTER_RANGES = CHAPTERS.map((c, i) => {
  const a = i === 0 ? 0 : Math.round(c.s * 30) - 3;
  const b = i === CHAPTERS.length - 1 ? TOTAL : Math.round(CHAPTERS[i + 1].s * 30) - 3;
  return { id: `JulianeKoepckeCh0${i + 1}`, from: a, frames: b - a };
});
