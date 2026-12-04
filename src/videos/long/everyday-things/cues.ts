// Word timeline of the whole video (timeline.json, made by scripts/everyday_timeline.py from the tightened voice
// parts) and the phrase lookup every shot, sign card and moving part is timed with: at(part, "phrase") = the global
// time (s) the phrase starts being spoken in that part (0 intro, 1..10 chapters, 11 recap).
import TL from "./timeline.json";

export type TW = { w: string; s: number; e: number; p: number };
export const TIMELINE = TL as { parts: number[]; words: TW[] };
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
const NW = TIMELINE.words.map((w) => ({ ...w, n: norm(w.w) }));
const START: number[] = TIMELINE.parts.reduce((acc, n) => [...acc, acc[acc.length - 1] + n / 30], [0]);
/** start (s) of part p */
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
/** global time the phrase starts in part p (nth = which occurrence) */
export const at = (p: number, phrase: string, nth = 0) => NW[find(p, phrase, nth).i].s;
/** global time the phrase ends */
export const atEnd = (p: number, phrase: string, nth = 0) => { const h = find(p, phrase, nth); return NW[h.i + h.n - 1].e; };

/** moving-part cues used by the sets (sets.ts) and the cast */
export const CUE = {
  mwMagnetron: at(1, "magnetron"),
  mwWaves: at(1, "the waves twist"),
  liftUp0: at(8, "climb on top"),
  liftUp1: at(8, "a stack of heavy"),
  otisUp0: at(8, "in eighteen fifty-four") - 0.2,
  otisUp1: at(8, "and had the rope"),
  otisCut: at(8, "cut"),
  carT0: at(5, "try it next time"),
  jetRoll: at(5, "chapter five") + 0.6,
  gridFinger0: at(3, "your finger is full"),
  gridFinger1: at(3, "a glove doesnt"),
  wifiPackets: at(4, "everything is chopped"),
  cardField: at(6, "the payment reader"),
  cardCurrent: at(6, "electricity starts"),
  cardChip: at(6, "the chip wakes up"),
  soapBall: at(7, "thousands of them"),
  soapRinse: at(7, "so the rinse"),
  virusPry: at(7, "pry it"),
  qrRepair: at(9, "even if up to"),
  ancAnti: at(10, "a chip instantly"),
  ancCancel: at(10, "when the two meet"),
};
