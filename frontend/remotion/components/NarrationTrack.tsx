import { Audio, Sequence, staticFile } from "remotion";
import { narrationCues } from "../data/narration";

export function NarrationTrack() {
  return (
    <>
      {narrationCues.map((cue) => (
        <Sequence key={cue.id} from={cue.start}>
          <Audio src={staticFile(cue.src)} volume={0.96} />
        </Sequence>
      ))}
    </>
  );
}
