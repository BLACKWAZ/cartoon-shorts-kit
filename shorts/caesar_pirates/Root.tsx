import React from "react";
import { Composition } from "remotion";
import { CaesarPirates } from "./CaesarPirates";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition id="CaesarSet" component={CaesarPirates} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ hour: "afternoon" as const, skeleton: false }} />
    <Composition id="CaesarSetWide" component={CaesarPirates} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ hour: "afternoon" as const, skeleton: false, wide: true }} />
  </>
);
