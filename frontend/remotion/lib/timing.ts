export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const DURATION_IN_FRAMES = 3540;

export const sceneTimings = {
  opening: { start: 0, duration: 210 },
  chaos: { start: 210, duration: 300 },
  reveal: { start: 510, duration: 210 },
  goal: { start: 720, duration: 390 },
  planning: { start: 1110, duration: 480 },
  delegation: { start: 1590, duration: 540 },
  work: { start: 2130, duration: 420 },
  approval: { start: 2550, duration: 420 },
  evidenceBrief: { start: 2970, duration: 420 },
  closing: { start: 3390, duration: 150 },
} as const;

export type SceneKey = keyof typeof sceneTimings;
