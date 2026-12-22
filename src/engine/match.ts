import type { Face } from './types';
import { randomFaces } from './rng';

export type BestOf = 1 | 3 | 5;
export type PlayerIndex = 0 | 1;

export interface Match {
  bestOf: BestOf;
  names: [string, string];
  target: number;
  wins: [number, number];
  gamesPlayed: number;
  /** Who starts game 1; later games alternate. */
  firstStarter: PlayerIndex;
  /** Fun mode: Szotyi's Blessing and a special-dice draft each game. */
  fun: boolean;
}

export function newMatch(
  names: [string, string],
  target: number,
  bestOf: BestOf,
  firstStarter: PlayerIndex = 0,
  fun = false,
): Match {
  return { bestOf, names, target, wins: [0, 0], gamesPlayed: 0, firstStarter, fun };
}

export function winsNeeded(bestOf: BestOf): number {
  return (bestOf + 1) / 2;
}

export function matchWinner(m: Match): PlayerIndex | null {
  const need = winsNeeded(m.bestOf);
  if (m.wins[0] >= need) return 0;
  if (m.wins[1] >= need) return 1;
  return null;
}

/** Final game of a Bo3/Bo5 (1-1 or 2-2): its starter is decided by a die roll. */
export function isDecider(m: Match): boolean {
  if (m.bestOf === 1 || matchWinner(m) !== null) return false;
  const need = winsNeeded(m.bestOf) - 1;
  return m.wins[0] === need && m.wins[1] === need;
}

/** Starter of the next game for the alternating (non-decider) games. */
export function alternatingStarter(m: Match): PlayerIndex {
  const flip = m.gamesPlayed % 2 === 1;
  return flip ? (m.firstStarter === 0 ? 1 : 0) : m.firstStarter;
}

export function recordGameWin(m: Match, winner: PlayerIndex): Match {
  const wins: [number, number] = [m.wins[0], m.wins[1]];
  wins[winner]++;
  return { ...m, wins, gamesPlayed: m.gamesPlayed + 1 };
}

export interface StarterDuel {
  /** Every throw-off, one [player0, player1] pair per attempt; ties re-roll. */
  rounds: [Face, Face][];
  winner: PlayerIndex;
}

/** One die each, repeated until the dice differ; the higher die starts. */
export function rollStarterDuel(rng: () => number = Math.random): StarterDuel {
  const rounds: [Face, Face][] = [];
  for (;;) {
    const [a, b] = randomFaces(2, rng);
    rounds.push([a, b]);
    if (a !== b) return { rounds, winner: a > b ? 0 : 1 };
  }
}
