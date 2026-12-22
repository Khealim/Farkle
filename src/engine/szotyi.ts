import type { Face } from './types';
import { randomFaces } from './game';

/** Players whose name contains "Szotyi" are blessed: every die they roll is a 1. */
export function isSzotyi(name: string): boolean {
  return name.toLowerCase().includes('szotyi');
}

export function rollFor(name: string, count: number, rng: () => number = Math.random): Face[] {
  return isSzotyi(name) ? Array<Face>(count).fill(1) : randomFaces(count, rng);
}
