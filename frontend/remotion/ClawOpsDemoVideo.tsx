import { AbsoluteFill, Sequence } from "remotion";
import { NarrationCaptionOverlay } from "./components/NarrationCaptionOverlay";
import { NarrationTrack } from "./components/NarrationTrack";
import { colors } from "./lib/tokens";
import { sceneTimings } from "./lib/timing";
import { OpeningScene } from "./scenes/OpeningScene";
import { AgentChaosScene } from "./scenes/AgentChaosScene";
import { ProductRevealScene } from "./scenes/ProductRevealScene";
import { GoalInputScene } from "./scenes/GoalInputScene";
import { PlanningScene } from "./scenes/PlanningScene";
import { DelegationScene } from "./scenes/DelegationScene";
import { WorkMotionScene } from "./scenes/WorkMotionScene";
import { InboxApprovalScene } from "./scenes/InboxApprovalScene";
import { EvidenceBriefScene } from "./scenes/EvidenceBriefScene";
import { ClosingScene } from "./scenes/ClosingScene";

type ClawOpsDemoVideoProps = {
  includeNarrationAudio?: boolean;
  showNarrationCaptions?: boolean;
};

export const ClawOpsDemoVideo = ({
  includeNarrationAudio = false,
  showNarrationCaptions = false,
}: ClawOpsDemoVideoProps) => {
  return (
    <AbsoluteFill style={{ background: colors.bg }}>
      {includeNarrationAudio ? <NarrationTrack /> : null}
      <Sequence
        from={sceneTimings.opening.start}
        durationInFrames={sceneTimings.opening.duration}
      >
        <OpeningScene />
      </Sequence>
      <Sequence
        from={sceneTimings.chaos.start}
        durationInFrames={sceneTimings.chaos.duration}
      >
        <AgentChaosScene />
      </Sequence>
      <Sequence
        from={sceneTimings.reveal.start}
        durationInFrames={sceneTimings.reveal.duration}
      >
        <ProductRevealScene />
      </Sequence>
      <Sequence
        from={sceneTimings.goal.start}
        durationInFrames={sceneTimings.goal.duration}
      >
        <GoalInputScene />
      </Sequence>
      <Sequence
        from={sceneTimings.planning.start}
        durationInFrames={sceneTimings.planning.duration}
      >
        <PlanningScene />
      </Sequence>
      <Sequence
        from={sceneTimings.delegation.start}
        durationInFrames={sceneTimings.delegation.duration}
      >
        <DelegationScene />
      </Sequence>
      <Sequence
        from={sceneTimings.work.start}
        durationInFrames={sceneTimings.work.duration}
      >
        <WorkMotionScene />
      </Sequence>
      <Sequence
        from={sceneTimings.approval.start}
        durationInFrames={sceneTimings.approval.duration}
      >
        <InboxApprovalScene />
      </Sequence>
      <Sequence
        from={sceneTimings.evidenceBrief.start}
        durationInFrames={sceneTimings.evidenceBrief.duration}
      >
        <EvidenceBriefScene />
      </Sequence>
      <Sequence
        from={sceneTimings.closing.start}
        durationInFrames={sceneTimings.closing.duration}
      >
        <ClosingScene />
      </Sequence>
      {showNarrationCaptions ? <NarrationCaptionOverlay /> : null}
    </AbsoluteFill>
  );
};
