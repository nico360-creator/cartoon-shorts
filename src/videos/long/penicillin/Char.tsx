// 2D bean-head characters (toon.ts) drawn once per pose to an offscreen canvas and reused (speed rule 5).
import React, { useLayoutEffect, useRef } from "react";
import { useCurrentFrame } from "remotion";
import { Pen, bodyFront, bodySide, Outfit, Expr, Prop } from "./toon";

// design space 600 x 1000 (soles at 975); padded so waving arms and hats never clip
const PADX = 120, PADT = 140, PADB = 30, DW = 600 + 2 * PADX, DH = 1000 + PADT + PADB;
const cache = new Map<string, HTMLCanvasElement>();

const drawn = (key: string, k: number, draw: (p: Pen) => void) => {
  const full = `${k.toFixed(3)}|${key}`;
  let cv = cache.get(full);
  if (!cv) {
    if (cache.size > 400) cache.clear();
    cv = document.createElement("canvas");
    cv.width = Math.ceil(DW * k); cv.height = Math.ceil(DH * k);
    const g = cv.getContext("2d")!;
    g.setTransform(k, 0, 0, k, PADX * k, PADT * k);
    draw(new Pen(g));
    cache.set(full, cv);
  }
  return cv;
};

export type Mode = "march" | "stroll" | "stand" | "sit" | "fall";
export type CharProps = {
  o: Outfit; id: string; x: number; y: number; h: number; // x = centre, y = soles, h = body height in px (design 1000)
  expr?: Expr; mode?: Mode; facing?: -1 | 0 | 1; seed?: number; wave?: number; look?: number; prop?: Prop;
  side?: boolean; flip?: boolean; walk?: number; tilt?: number; headTilt?: number; opacity?: number;
};

/** blink: 4 frames, every 0.5-2.3 s, different per character */
export const blinkAt = (f: number, seed: number) => {
  const per = 15 + Math.floor(((seed * 9301 + 49297) % 233280) / 233280 * 54);
  const ph = (f + seed * 17) % per;
  return ph < 4 ? [0.5, 1, 1, 0.5][ph] : 0;
};

export const Char: React.FC<CharProps> = (pr) => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const { o, id, x, y, h, expr = "neutral", mode = "stand", facing = 0, seed = 1, wave, look = 0, prop = null, side = false,
    flip = false, walk = 1.6, tilt = 0, headTilt = 0, opacity = 1 } = pr;
  const k = Math.max(0.02, Math.min(2.2, (h / 1000) * 1.4)); // design body is ~0.78 of 1000: x1.4 = readable size
  const moving = mode === "march" || mode === "stroll";
  const phase = moving ? Math.round(((f / 30) * walk) % 1 * 16) / 16 : 0;
  const blink = Math.round(blinkAt(f, seed) * 2) / 2;
  const wq = wave === undefined ? undefined : Math.round(wave * 12) / 12;
  const key = `${id}|${expr}|${mode}|${facing}|${seed}|${wq}|${look}|${JSON.stringify(prop)}|${side}|${phase}|${blink}|${tilt}|${headTilt}`;
  const W = DW * k, H = DH * k;
  useLayoutEffect(() => {
    const src = drawn(key, k, (p) =>
      side
        ? bodySide(p, o, { phase, expr, mode: mode === "stand" ? "stand" : "march", blink, seed })
        : bodyFront(p, o, { phase, expr, mode, look, blink, prop, tilt, headTilt, wave: wq, facing, seed }));
    if (!ref.current || src.width < 1 || src.height < 1) return;
    const g = ref.current.getContext("2d")!;
    g.clearRect(0, 0, ref.current!.width, ref.current!.height);
    g.drawImage(src, 0, 0);
  });
  if (h < 8) return null; // pop-in starts at size 0: draw nothing until it has a size
  return (
    <canvas ref={ref} width={Math.ceil(W)} height={Math.ceil(H)}
      style={{ position: "absolute", left: x - (PADX + 300) * k, top: y - (PADT + 975) * k, width: Math.ceil(W), height: Math.ceil(H),
        transform: flip ? "scaleX(-1)" : undefined, opacity }} />
  );
};
