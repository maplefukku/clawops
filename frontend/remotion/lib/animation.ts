import { Easing, interpolate } from "remotion";

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export const progress = (frame: number, start: number, duration: number) =>
  clamp((frame - start) / duration);

export const eased = (
  frame: number,
  start: number,
  duration: number,
  easing: (input: number) => number = Easing.out(Easing.cubic),
) => easing(progress(frame, start, duration));

export const fade = (frame: number, start: number, duration: number) =>
  interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

export const fadeOut = (frame: number, start: number, duration: number) =>
  interpolate(frame, [start, start + duration], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });

export const enterY = (
  frame: number,
  start: number,
  duration: number,
  from = 10,
  to = 0,
) =>
  interpolate(frame, [start, start + duration], [from, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

export const enterX = (
  frame: number,
  start: number,
  duration: number,
  from = 18,
  to = 0,
) =>
  interpolate(frame, [start, start + duration], [from, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

export const scaleIn = (
  frame: number,
  start: number,
  duration: number,
  from = 0.98,
  to = 1,
) =>
  interpolate(frame, [start, start + duration], [from, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

export const charsVisible = (
  frame: number,
  start: number,
  duration: number,
  text: string,
) => Math.floor(progress(frame, start, duration) * text.length);

export const typedText = (
  frame: number,
  start: number,
  duration: number,
  text: string,
) => text.slice(0, charsVisible(frame, start, duration, text));

export const drawProgress = (frame: number, start: number, duration: number) =>
  eased(frame, start, duration, Easing.inOut(Easing.cubic));
