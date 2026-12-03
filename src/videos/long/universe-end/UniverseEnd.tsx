// "Ways the Universe Can End": a 6 min 53 s long video in the shorts' look (flat bean-head cards in a lit 3D toon
// world), 1920x1080. One three.js world (world.ts) posed per frame from the timeline (story.ts). Post chain:
//   InkPass (world ink lines) -> [bloom (emissive only) + NEUTRAL tone mapping + colour grade], MSAA 4.
// No lens blur, no grain (user rule: everything crisp). Captions, sign cards and sound words: Overlay16.
// UniverseEnd = the whole video; UniverseEndCh01..09 = single chapters (stills and the one-chapter-per-run cloud render).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, SHOTS, CHAPTER_STARTS, layersAt } from "./story";
import { Word } from "../../../overlay/Overlay";
import { Overlay16 } from "./Overlay16";
import WORDS_JSON from "./words.json";
const WORDS = WORDS_JSON as Word[];

export const UNIVERSE_END_FRAMES = TOTAL;

type PostToggles = { ink: boolean; bloom: boolean; grade: boolean };
const toggles = (): PostToggles => ({ ink: true, bloom: true, grade: true, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** Bloom for emissive sources only. Its MIP chain always starts at 1080 px tall whatever the output size, so the
 *  glow keeps the same size relative to the frame at --scale 0.5 and 1. ADD blend: HDR-safe. */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1080 * w) / Math.max(h, 1)), 1080);
  return b;
};

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("universe kit"));
  useEffect(() => { document.fonts.load("80px 'Luckiest Guy'").catch(() => null).then(() => loadKit()).then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.space, GRADE_STRENGTH.space),
  }), [camera, scene]);
  useEffect(() => () => { const d = (fx.ink as unknown as { dispose?: () => void }).dispose; if (typeof d === "function") d.call(fx.ink); }, [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  world.update(id, f, camera as THREE.PerspectiveCamera, scene);
  noInkFallback(world.root);
  gradeFor(fx.grade, SHOTS[id - 1].light);
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

/** test stills only: inputProps `{ post: { dpr: 0.5 } }` forces the WebGL buffer size */
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1920} height={1080} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 34, near: 0.12, far: 3000 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const UniverseEndVideo: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  return (
    <AbsoluteFill style={{ background: "#12163c" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      <Overlay16 words={WORDS} />
    </AbsoluteFill>
  );
};

/** chapter i (0-based): the same video, shifted so frame 0 = the chapter's first frame */
export const CHAPTERS = CHAPTER_STARTS.slice(0, -1).map((a, i) => ({ id: `UniverseEndCh0${i + 1}`, from: a, frames: CHAPTER_STARTS[i + 1] - a }));
export const chapterComp = (i: number): React.FC => {
  const C: React.FC = () => (
    <Sequence from={-CHAPTERS[i].from} layout="none">
      <UniverseEndVideo />
    </Sequence>
  );
  return C;
};
