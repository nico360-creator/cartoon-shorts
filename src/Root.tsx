import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { WhaleShort, WHALE_FRAMES } from "./videos/whale/Whale";
import { BarberShort, BARBER_FRAMES } from "./videos/barber/Barber";
import { HibbingShort, HIBBING_FRAMES } from "./videos/hibbing/Hibbing";
import { PisaShort, PISA_FRAMES } from "./videos/pisa/Pisa";
import { EiffelShort, EIFFEL_FRAMES } from "./videos/eiffel/Eiffel";
import { RomanShort, ROMAN_FRAMES } from "./videos/roman/Roman";
import { PirateShort, PIRATE_FRAMES } from "./videos/pirate/Pirate";
import { PigShort, PIG_FRAMES } from "./videos/pig/Pig";
import { LaughShort, LAUGH_FRAMES } from "./videos/laugh/Laugh";
import { VioletJessop, VIOLET_FRAMES } from "./videos/history/violet-jessop/VioletJessop";
import { KitDemo, KIT_DEMO_FRAMES } from "./videos/history/_demo/KitDemo";
import { JulianeKoepcke, JULIANE_FRAMES, CHAPTER_RANGES as JK_CH } from "./videos/history/juliane-koepcke/Juliane";
import VIOLET_T from "./videos/history/violet-jessop/timing.json";
import { PenicillinVideo, PENICILLIN_FRAMES, CHAPTERS as PEN_CH, chapterComp as penCh } from "./videos/long/penicillin/Penicillin";
import { UniverseEndVideo, UNIVERSE_END_FRAMES, CHAPTERS as UE_CH, chapterComp as ueCh } from "./videos/long/universe-end/UniverseEnd";

// Register each new short here, next to BridgeShort (the skill's example video).
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WhaleShort" component={WhaleShort} durationInFrames={WHALE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="HibbingShort" component={HibbingShort} durationInFrames={HIBBING_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EiffelShort" component={EiffelShort} durationInFrames={EIFFEL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PisaShort" component={PisaShort} durationInFrames={PISA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="RomanShort" component={RomanShort} durationInFrames={ROMAN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PirateShort" component={PirateShort} durationInFrames={PIRATE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PigShort" component={PigShort} durationInFrames={PIG_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="LaughShort" component={LaughShort} durationInFrames={LAUGH_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BarberShort" component={BarberShort} durationInFrames={BARBER_FRAMES} fps={30} width={1080} height={1920} />
    {/* long videos (16:9): whole video + one composition per chapter for stills */}
    <Composition id="Penicillin" component={PenicillinVideo} durationInFrames={PENICILLIN_FRAMES} fps={30} width={1920} height={1080} />
    {PEN_CH.map((c, i) => <Composition key={c.id} id={`PenicillinCh0${i + 1}`} component={penCh(i)} durationInFrames={c.frames} fps={30} width={1920} height={1080} />)}
    <Composition id="UniverseEnd" component={UniverseEndVideo} durationInFrames={UNIVERSE_END_FRAMES} fps={30} width={1920} height={1080} />
    {UE_CH.map((c, i) => <Composition key={c.id} id={c.id} component={ueCh(i)} durationInFrames={c.frames} fps={30} width={1920} height={1080} />)}

    <Composition id="HistoryKitDemo" component={KitDemo} durationInFrames={KIT_DEMO_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="VioletJessop" component={VioletJessop} durationInFrames={VIOLET_FRAMES} fps={30} width={1920} height={1080} />
    {VIOLET_T.chapters.map((c, i) => {
      const a = i === 0 ? 0 : Math.round(c.s * 30) - 3;
      const b = i === VIOLET_T.chapters.length - 1 ? VIOLET_FRAMES : Math.round(VIOLET_T.chapters[i + 1].s * 30) - 3;
      return <Composition key={c.id} id={`VioletJessopCh0${i + 1}`} component={VioletJessop} defaultProps={{ from: a }} durationInFrames={b - a} fps={30} width={1920} height={1080} />;
    })}
    <Composition id="JulianeKoepcke" component={JulianeKoepcke} durationInFrames={JULIANE_FRAMES} fps={30} width={1920} height={1080} />
    {JK_CH.map((c) => <Composition key={c.id} id={c.id} component={JulianeKoepcke} defaultProps={{ from: c.from }} durationInFrames={c.frames} fps={30} width={1920} height={1080} />)}
  </>
);
