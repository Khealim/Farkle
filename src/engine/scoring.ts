import type { Face } from './types';

/** KCD2 Farkle scoring tables. */
const SINGLE: Partial<Record<Face, number>> = { 1: 100, 5: 50 };
const TRIPLE: Record<Face, number> = { 1: 1000, 2: 200, 3: 300, 4: 400, 5: 500, 6: 600 };
/** 3, 4, 5, 6 of a kind multiply the triple by 1x, 2x, 4x, 8x. */
const OF_A_KIND_MULT = [1, 2, 4, 8];

function toCounts(faces: Face[]): number[] {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const f of faces) counts[f]++;
  return counts;
}

function hasRun(counts: number[], from: number, to: number): boolean {
  for (let f = from; f <= to; f++) if (counts[f] < 1) return false;
  return true;
}

function removeRun(counts: number[], from: number, to: number): number[] {
  const next = counts.slice();
  for (let f = from; f <= to; f++) next[f]--;
  return next;
}

/**
 * Best score for a multiset of dice where EVERY die must contribute to a
 * scoring combination. Returns null if the dice cannot be fully partitioned
 * into scoring combos (i.e. the selection is invalid).
 */
function best(counts: number[]): number | null {
  if (counts.every((c) => c === 0)) return 0;
  let max: number | null = null;
  const consider = (points: number, rest: number[]) => {
    const sub = best(rest);
    if (sub !== null && (max === null || points + sub > max)) max = points + sub;
  };

  if (hasRun(counts, 1, 6)) consider(1500, removeRun(counts, 1, 6));
  if (hasRun(counts, 1, 5)) consider(500, removeRun(counts, 1, 5));
  if (hasRun(counts, 2, 6)) consider(750, removeRun(counts, 2, 6));

  for (let f = 1; f <= 6; f++) {
    if (counts[f] >= 3) {
      for (let k = 3; k <= counts[f]; k++) {
        const next = counts.slice();
        next[f] -= k;
        consider(TRIPLE[f as Face] * OF_A_KIND_MULT[k - 3], next);
      }
    }
  }
  for (const f of [1, 5] as Face[]) {
    if (counts[f] >= 1) {
      const next = counts.slice();
      next[f]--;
      consider(SINGLE[f]!, next);
    }
  }
  return max;
}

/**
 * Score of a selection. Null means invalid (empty, or contains dice that
 * don't belong to any scoring combination).
 */
export function scoreSelection(faces: Face[]): number | null {
  if (faces.length === 0) return null;
  return best(toCounts(faces));
}

/** True if the roll contains at least one scoring combination. */
export function hasAnyScore(faces: Face[]): boolean {
  const counts = toCounts(faces);
  if (counts[1] > 0 || counts[5] > 0) return true;
  for (let f = 2; f <= 6; f++) if (counts[f] >= 3) return true;
  if (hasRun(counts, 1, 5) || hasRun(counts, 2, 6)) return true;
  return false;
}

/** Highest score obtainable from a roll (not all dice need to score). */
export function bestPossible(faces: Face[]): number {
  let max = 0;
  const n = faces.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    const subset: Face[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) subset.push(faces[i]);
    const s = scoreSelection(subset);
    if (s !== null && s > max) max = s;
  }
  return max;
}
