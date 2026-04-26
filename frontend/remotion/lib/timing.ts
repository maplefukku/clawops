export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
export const DURATION_IN_FRAMES = 3120;

export const sceneTimings = {
  opening: { start: 0, duration: 180 },
  chaos: { start: 180, duration: 270 },
  reveal: { start: 450, duration: 180 },
  goal: { start: 630, duration: 330 },
  planning: { start: 960, duration: 420 },
  delegation: { start: 1380, duration: 480 },
  work: { start: 1860, duration: 360 },
  approval: { start: 2220, duration: 390 },
  evidenceBrief: { start: 2610, duration: 360 },
  closing: { start: 2970, duration: 150 },
} as const;

export type SceneKey = keyof typeof sceneTimings;
