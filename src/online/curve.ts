/** Focused minutes where each range on the curve starts. The last one has no end. */
export const BUCKET_MINUTES: readonly number[] = [0, 15, 30, 60, 120, 180, 300, 420, 600, 900, 1200, 1800];

/** Nobody can focus longer than a week in a week. Only used to place scores inside the last range. */
const WEEK_MINUTES = 7 * 24 * 60;

export function bucketFor(focusedSec: number): number {
  let bucket = 0;
  while (bucket + 1 < BUCKET_MINUTES.length && focusedSec >= BUCKET_MINUTES[bucket + 1] * 60) bucket++;
  return bucket;
}

/** Always at least 1, so nobody is in the "top 0%". */
export function topPercent(rank: number, players: number): number {
  return Math.max(1, Math.ceil((rank / players) * 100));
}

/** Where a score sits from left (0) to right (1). Every range is equally wide, so short and long weeks both stay readable. */
export function curvePosition(focusedSec: number): number {
  const bucket = bucketFor(focusedSec);
  const start = BUCKET_MINUTES[bucket];
  const end = BUCKET_MINUTES[bucket + 1] ?? WEEK_MINUTES;
  const inside = Math.min(1, (focusedSec / 60 - start) / (end - start));
  return (bucket + inside) / BUCKET_MINUTES.length;
}

/** How many dots each dot sits above the line, so dots of `size` never cover each other. */
export function stackDots(xs: number[], size: number): number[] {
  const levels: number[] = [];
  xs.forEach((x, i) => {
    let level = 0;
    while (xs.some((other, j) => j < i && levels[j] === level && Math.abs(other - x) < size)) level++;
    levels[i] = level;
  });
  return levels;
}
