import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { useFonts } from "../_kit/Common";
import { VioletFrame, TOTAL } from "./shots";

export const VIOLET_FRAMES = TOTAL;
/** Full video. `from` lets chapter/test compositions start later in the timeline. */
export const VioletJessop: React.FC<{ from?: number }> = ({ from = 0 }) => {
  useFonts();
  const frame = useCurrentFrame() + from;
  return <AbsoluteFill style={{ background: "#000" }}><VioletFrame frame={frame} /></AbsoluteFill>;
};
