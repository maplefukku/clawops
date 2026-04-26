import { Composition } from "remotion";
import { ClawOpsDemoVideo } from "./ClawOpsDemoVideo";
import { DURATION_IN_FRAMES, FPS, HEIGHT, WIDTH } from "./lib/timing";

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="ClawOpsDemo"
        component={ClawOpsDemoVideo}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ includeNarrationAudio: false, showNarrationCaptions: false }}
      />
      <Composition
        id="ClawOpsDemoCaptions"
        component={ClawOpsDemoVideo}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ includeNarrationAudio: false, showNarrationCaptions: true }}
      />
      <Composition
        id="ClawOpsDemoVoiceover"
        component={ClawOpsDemoVideo}
        durationInFrames={DURATION_IN_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ includeNarrationAudio: true, showNarrationCaptions: true }}
      />
    </>
  );
};
