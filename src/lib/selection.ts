import { clamp } from "./audio";

export interface AudioSelection {
  start: number;
  end: number;
}

export function timeFromPointer(
  clientX: number,
  left: number,
  width: number,
  duration: number,
): number {
  if (width <= 0 || duration <= 0) {
    return 0;
  }
  return clamp((clientX - left) / width, 0, 1) * duration;
}

export function normalizeSelection(
  anchor: number,
  current: number,
  duration: number,
  minimumDuration = 0.01,
): AudioSelection {
  const safeDuration = Math.max(0, duration);
  const first = clamp(anchor, 0, safeDuration);
  const second = clamp(current, 0, safeDuration);
  let start = Math.min(first, second);
  let end = Math.max(first, second);
  const minimum = Math.min(Math.max(0, minimumDuration), safeDuration);

  if (end - start < minimum) {
    if (start <= 0) {
      start = 0;
      end = minimum;
    } else if (end >= safeDuration) {
      end = safeDuration;
      start = Math.max(0, safeDuration - minimum);
    } else {
      end = Math.min(safeDuration, start + minimum);
      if (end - start < minimum) {
        start = Math.max(0, end - minimum);
      }
    }
  }

  return { start, end };
}
