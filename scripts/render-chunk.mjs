// Render one slice of a composition (used by the GitHub Actions cloud render, works locally too).
// usage: node scripts/render-chunk.mjs <Composition> <index> <total> <out.mp4> [scale] [frameRange "a-b" to limit]
// env: GL (default "swangle" = software WebGL, for servers without a GPU; use "angle" on Windows),
//      CONCURRENCY (parallel browser tabs, default 2), REMOTION_TMP (temp folder for bundles).
// Prints "frames a-b of N". Exits 0 without writing a file when this slice is empty.
import fs from "node:fs";
if (process.env.REMOTION_TMP) { fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP; }
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const [id, idxS, totalS, out, scaleS = "1", limit] = process.argv.slice(2);
const idx = Number(idxS), total = Number(totalS), scale = Number(scaleS);
const chromiumOptions = { gl: process.env.GL || "swangle" };
const concurrency = Number(process.env.CONCURRENCY || 2);

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id, chromiumOptions });
let lo = 0, hi = composition.durationInFrames - 1;
if (limit) { const [a, b] = limit.split("-").map(Number); lo = Math.max(lo, a); hi = Math.min(hi, b); }
const n = hi - lo + 1, per = Math.ceil(n / total);
const a = lo + idx * per, b = Math.min(hi, a + per - 1);
if (a > b) { console.log(`slice ${idx}/${total}: empty`); process.exit(0); }
console.log(`slice ${idx}/${total}: frames ${a}-${b} of ${composition.durationInFrames} (scale ${scale}, gl ${chromiumOptions.gl})`);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const t0 = Date.now();
let last = -1;
await renderMedia({
  composition, serveUrl, codec: "h264", crf: 16, outputLocation: out, frameRange: [a, b], scale, muted: true,
  chromiumOptions, concurrency, timeoutInMilliseconds: 300000,
  onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; console.log(`  ${p * 10}% (${((Date.now() - t0) / 1000).toFixed(0)} s)`); } },
});
console.log(`done ${out} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
