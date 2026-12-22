import type { Face } from './types';

export function randomFaces(n: number, rng: () => number = Math.random): Face[] {
  return Array.from({ length: n }, () => (Math.floor(rng() * 6) + 1) as Face);
}
