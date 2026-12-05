// Flat world map (Natural Earth, public domain), Mercator. Camera glides between keys; highlights, markers, routes.
import React from "react";
import { COUNTRIES } from "./worldData";
import { INK } from "./Stickman";
import { clamp, ease, lerp, pop, Svg } from "./Common";

export const merc = (lon: number, lat: number): [number, number] => [lon, -(180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))];
export type MapKey = { at: number; lon: number; lat: number; span: number };
export type Marker = { lon: number; lat: number; label: string; at: number; dx?: number; dy?: number; color?: string; big?: boolean };
export type Route = { pts: [number, number][]; at: number; dur: number; color?: string; dash?: boolean };

const camAt = (keys: MapKey[], f: number) => {
  let k0 = keys[0], k1 = keys[0];
  for (let i = 0; i < keys.length; i++) { if (keys[i].at <= f) { k0 = keys[i]; k1 = keys[i + 1] ?? keys[i]; } }
  if (f < keys[0].at) return { ...keys[0] };
  const t = k1 === k0 ? 1 : ease((f - k0.at) / Math.max(1, k1.at - k0.at) > 1 ? 1 : (f - k0.at) / Math.max(1, k1.at - k0.at));
  // glide only during the 36 frames before the next key's `at` (keys mark arrival); hold otherwise
  return { lon: lerp(k0.lon, k1.lon, t), lat: lerp(k0.lat, k1.lat, t), span: Math.exp(lerp(Math.log(k0.span), Math.log(k1.span), t)) };
};

export const MapScene: React.FC<{ f: number; keys: MapKey[]; highlight?: Record<string, string>; markers?: Marker[]; routes?: Route[]; title?: { text: string; at: number }; children?: React.ReactNode }> = ({ f, keys, highlight = {}, markers = [], routes = [], title, children }) => {
  const c = camAt(keys, f);
  const [cx, cy] = merc(c.lon, c.lat);
  const sc = 1920 / c.span;
  const toS = (lon: number, lat: number) => { const [x, y] = merc(lon, lat); return [960 + (x - cx) * sc, 540 + (y - cy) * sc]; };
  return (
    <Svg bg="#8cc0de">
      {/* ocean texture */}
      <g stroke="#a7d0e8" strokeWidth={2} opacity={0.6}>
        {Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} y1={i * 95 + 30} x2={1920} y2={i * 95 + 30} strokeDasharray="14 22" />)}
      </g>
      <g transform={`translate(960,540) scale(${sc}) translate(${-cx},${-cy})`}>
        {Object.entries(COUNTRIES).map(([name, d]) => (
          <path key={name} d={d} fill={highlight[name] ?? "#efe2c4"} stroke="#9c8b68" strokeWidth={1.4} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        ))}
      </g>
      {routes.map((r, i) => {
        const t = clamp((f - r.at) / r.dur);
        if (t <= 0) return null;
        const pts = r.pts.map(([lo, la]) => toS(lo, la));
        let len = 0; const seg: number[] = [];
        for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); seg.push(d); len += d; }
        const d = "M" + pts.map((p) => `${p[0]},${p[1]}`).join(" L");
        return (
          <g key={i}>
            <path d={d} fill="none" stroke={INK} strokeWidth={11} strokeDasharray={`${len * t} ${len}`} strokeLinecap="round" opacity={0.25} />
            <path d={d} fill="none" stroke={r.color ?? "#e63b2e"} strokeWidth={7} strokeDasharray={`${len * t} ${len}`} strokeLinecap="round" />
          </g>
        );
      })}
      {markers.map((m, i) => {
        const s = pop(f, m.at, 9);
        if (s <= 0) return null;
        const [x, y] = toS(m.lon, m.lat);
        const dx = m.dx ?? 0, dy = m.dy ?? -110;
        const fs = m.big ? 64 : 50;
        const w = m.label.length * fs * 0.58 + 50;
        return (
          <g key={i}>
            <g transform={`translate(${x},${y}) scale(${s})`}>
              <circle r={16} fill={m.color ?? "#e63b2e"} stroke={INK} strokeWidth={5} />
              <circle r={30 + ((f - m.at) % 30)} fill="none" stroke={m.color ?? "#e63b2e"} strokeWidth={4} opacity={1 - ((f - m.at) % 30) / 30} />
            </g>
            <g transform={`translate(${x + dx},${y + dy}) scale(${s})`}>
              <line x1={0} y1={fs * 0.75} x2={-dx} y2={-dy - 18} stroke={INK} strokeWidth={5} />
              <rect x={-w / 2} y={-fs * 0.8} width={w} height={fs * 1.55} rx={14} fill="#fffdf4" stroke={INK} strokeWidth={5} />
              <text x={0} y={fs * 0.28} textAnchor="middle" fontFamily="HSans" fontSize={fs} fill={INK}>{m.label}</text>
            </g>
          </g>
        );
      })}
      {children}
      {title ? (
        <g transform={`translate(960,${540}) scale(${pop(f, title.at, 9)})`} opacity={clamp(1 - (f - title.at - 50) / 12)}>
          <text x={0} y={30} textAnchor="middle" fontFamily="HSerif" fontSize={110} fill="#fff" stroke={INK} strokeWidth={14} paintOrder="stroke">{title.text}</text>
        </g>
      ) : null}
    </Svg>
  );
};
