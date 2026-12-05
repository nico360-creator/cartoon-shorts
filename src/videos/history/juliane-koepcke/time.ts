// Timing helpers: every shot is placed on a word of the narration (timing.json from scripts/history_assemble.py).
import React from "react";
import TIMING from "./timing.json";

export const FPS = 30;
type Line = { id: string; s: number; e: number; words: { w: string; s: number; e: number }[] };
const LINES: Record<string, Line> = Object.fromEntries((TIMING as any).lines.map((l: Line) => [l.id, l]));
export const TOTAL = Math.ceil((TIMING as any).dur * FPS);
export const CHAPTERS: { id: string; s: number }[] = (TIMING as any).chapters;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** absolute frame of the first word containing `w` (after `nth` matches) in line `id`; line start if `w` omitted. */
export const wf = (id: string, w?: string, nth = 0): number => {
  const l = LINES[id];
  if (!l) throw new Error("no line " + id);
  if (!w) return Math.round(l.s * FPS);
  let k = 0;
  for (const x of l.words) if (norm(x.w).includes(norm(w))) { if (k++ === nth) return Math.round(x.s * FPS); }
  throw new Error(`word "${w}" not in line ${id}: ${l.words.map((x) => x.w).join(" ")}`);
};
export const lineEnd = (id: string) => Math.round(LINES[id].e * FPS);

export type Ctx = { f: number; d: number; t0: number; at: (id: string, w?: string, nth?: number) => number };
export type Shot = { at: number; r: (c: Ctx) => React.ReactNode };
/** Shot that starts 3 frames before word `w` of line `id`. */
export const S = (id: string, w: string | undefined, r: Shot["r"], nth = 0): Shot => ({ at: Math.max(0, wf(id, w, nth) - 3), r });
