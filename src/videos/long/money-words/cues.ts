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
/** first word of the part's own name ("Recession.", ...) ends: the grid zoom lands just after it */
export const NAMES = ["", "inflation", "recession", "interest", "taxes", "stocks", "crypto", "debt", "mortgage"];
export const gridEnd = (p: number) => (p >= 2 && p <= 8 && has(p) ? atEnd(p, NAMES[p]) + 0.55 : -1);
export const CUE2 = {
  // recession
  scared: A(2, "people get scared"), cutWorker: A(2, "so it cuts a worker"), smaller: A(2, "smaller and smaller"), regrow: A(2, "start spending again"),
  loopStart: A(2, "you buy coffee"),
  // interest
  snow3: A(3, "its a snowball"), raise: A(3, "raise rates"), lower: A(3, "lower them"), hot: A(3, "prices too hot"), cold: A(3, "economy too cold"),
  // taxes
  roads: A(4, "roads"), schools: A(4, "schools"), fire: A(4, "fire trucks"), police: A(4, "police"), hospitals: A(4, "hospitals"),
  flowIn: A(4, "then money flows"), flowOut: A(4, "flows back out"), brick: A(4, "so people bricked"),
  // stocks
  slice: A(5, "own one slice"), build: A(5, "to build factories"), shops: A(5, "open shops"), up: A(5, "the price goes up"), down: A(5, "the price goes down"),
  bust: A(5, "goes bust"), risk: A(5, "the risk"), divi: A(5, "small payments"),
  // crypto
  aside: A(6, "crypto replaces"), send: A(6, "when you send coins"), block: A(6, "in a new page"), chain: A(6, "each new block"), cheat: A(6, "to cheat"), key: A(6, "a secret code"),
  lose: A(6, "and if you lose"),
  // debt
  snow7: A(7, "the snowball that grows"), card: A(7, "meet the credit card"), onTime: A(7, "pay on time"), miss: A(7, "miss payments"),
  // mortgage
  split: A(8, "its split in two"), eachMonth: A(8, "but each month"), last: A(8, "until the last payment"), fore: A(8, "stop paying"), payBack: A(8, "step three"),
};
