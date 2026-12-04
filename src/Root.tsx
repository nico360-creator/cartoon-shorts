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
import { FranklinShort, FRANKLIN_FRAMES } from "./videos/franklin/Franklin";
import { PenicillinVideo, PENICILLIN_FRAMES, CHAPTERS as PEN_CH, chapterComp as penCh } from "./videos/long/penicillin/Penicillin";
import { UniverseEndVideo, UNIVERSE_END_FRAMES, CHAPTERS as UE_CH, chapterComp as ueCh } from "./videos/long/universe-end/UniverseEnd";
import { MoneyWordsIntro, INTRO_FRAMES as MW_INTRO_FRAMES, MoneyWordsFull, MONEY_WORDS_FRAMES } from "./videos/long/money-words/MoneyWords";
import { MoneyWords3D, MW3D_FRAMES, WPARTS as MW_PARTS, partComp as mwPart } from "./videos/long/money-words/Scene3D";
import { EverydayThingsVideo, EVERYDAY_FRAMES, CHAPTERS as ET_CH, chapterComp as etCh } from "./videos/long/everyday-things/EverydayThings";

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
    <Composition id="FranklinShort" component={FranklinShort} durationInFrames={FRANKLIN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BarberShort" component={BarberShort} durationInFrames={BARBER_FRAMES} fps={30} width={1080} height={1920} />
    {/* long videos (16:9): whole video + one composition per chapter for stills */}
    <Composition id="Penicillin" component={PenicillinVideo} durationInFrames={PENICILLIN_FRAMES} fps={30} width={1920} height={1080} />
    {PEN_CH.map((c, i) => <Composition key={c.id} id={`PenicillinCh0${i + 1}`} component={penCh(i)} durationInFrames={c.frames} fps={30} width={1920} height={1080} />)}
    <Composition id="UniverseEnd" component={UniverseEndVideo} durationInFrames={UNIVERSE_END_FRAMES} fps={30} width={1920} height={1080} />
    {UE_CH.map((c, i) => <Composition key={c.id} id={c.id} component={ueCh(i)} durationInFrames={c.frames} fps={30} width={1920} height={1080} />)}
    <Composition id="EverydayThings" component={EverydayThingsVideo} durationInFrames={EVERYDAY_FRAMES} fps={30} width={1920} height={1080} />
    {ET_CH.map((c, i) => <Composition key={c.id} id={c.id} component={etCh(i)} durationInFrames={c.frames} fps={30} width={1920} height={1080} />)}
    <Composition id="MoneyWordsIntro" component={MoneyWordsIntro} durationInFrames={MW_INTRO_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="MoneyWords" component={MoneyWordsFull} durationInFrames={MONEY_WORDS_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="MoneyWords3D" component={MoneyWords3D} durationInFrames={MW3D_FRAMES} fps={30} width={1920} height={1080} />
    {MW_PARTS.map((c, i) => <Composition key={c.id} id={c.id} component={mwPart(i)} durationInFrames={c.frames} fps={30} width={1920} height={1080} />)}

  </>
);
