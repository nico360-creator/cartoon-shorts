// Word timeline of the 3D parts of "Money Words" (timeline.json, made by scripts/money_timeline.py from the
// tightened voice takes) and the phrase lookup every shot, sign card and moving part is timed with:
// at(part, "phrase") = time (s, from the start of part 1) the phrase starts. Parts: 1..8 = the words, 9 = outro.
import TL from "./timeline.json";

export type TW = { w: string; s: number; e: number; p: number };
export const TIMELINE = TL as { parts: number[]; words: TW[]; voiceAt: number[] };
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
const NW = TIMELINE.words.map((w) => ({ ...w, n: norm(w.w) }));
const START: number[] = TIMELINE.parts.reduce((acc, n) => [...acc, acc[acc.length - 1] + n / 30], [0]);
export const partStart = (p: number) => START[p];
export const partEnd = (p: number) => START[p + 1];
const find = (p: number, phrase: string, nth = 0) => {
  const q = phrase.split(/\s+/).map(norm).filter(Boolean);
  let hit = -1, k = 0;
  for (let i = 0; i < NW.length; i++) {
    if (NW[i].p !== p) continue;
    let ok = true;
    for (let j = 0; j < q.length; j++) if (!NW[i + j] || NW[i + j].p !== p || NW[i + j].n !== q[j]) { ok = false; break; }
    if (ok) { if (k === nth) { hit = i; break; } k++; }
  }
  if (hit < 0) throw new Error(`phrase not found in part ${p}: "${phrase}"`);
  return { i: hit, n: q.length };
};
export const at = (p: number, phrase: string, nth = 0) => NW[find(p, phrase, nth).i].s;
export const atEnd = (p: number, phrase: string, nth = 0) => { const h = find(p, phrase, nth); return NW[h.i + h.n - 1].e; };
const has = (p: number) => NW.some((w) => w.p === p);
const A = (p: number, phrase: string, nth = 0) => (has(p) ? at(p, phrase, nth) : 1e9);

/** moving-part cues used by the sets and the cast */
export const CUE = {
  rise: A(1, "rise over time"),
  scaleShrink: A(1, "buys less"),
  sellers: A(1, "and sellers raise"),
  costs: A(1, "two costs go up"),
  passOn: A(1, "pass that cost"),
  bread: A(1, "bread"),
  rent: A(1, "rent"),
  gas: A(1, "gas"),
  haircut: A(1, "haircuts"),
  month: A(1, "every month"),
  gauge: A(1, "two percent a year"),
  hungary: A(1, "prices doubled"),
};
