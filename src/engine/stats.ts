import { isSzotyi } from './szotyi';

export interface PlayerStats {
  name: string;
  gamesPlayed: number;
  gamesWon: number;
  matchesPlayed: number;
  matchesWon: number;
  banks: number;
  farkles: number;
  biggestTurn: number;
  biggestFarkleLoss: number;
  winStreak: number;
  bestWinStreak: number;
  matchStreak: number;
  bestMatchStreak: number;
  farkleStreak: number;
  bestFarkleStreak: number;
  hotDice: number;
  blessingsUsed: number;
}

export type Stats = Record<string, PlayerStats>;

const STORAGE_KEY = 'farkle.stats.v1';

const keyOf = (name: string) => name.trim().toLowerCase();

const blank = (name: string): PlayerStats => ({
  name: name.trim(),
  gamesPlayed: 0,
  gamesWon: 0,
  matchesPlayed: 0,
  matchesWon: 0,
  banks: 0,
  farkles: 0,
  biggestTurn: 0,
  biggestFarkleLoss: 0,
  winStreak: 0,
  bestWinStreak: 0,
  matchStreak: 0,
  bestMatchStreak: 0,
  farkleStreak: 0,
  bestFarkleStreak: 0,
  hotDice: 0,
  blessingsUsed: 0,
});

/** Merges over defaults so stats saved by older versions gain the new fields. */
function entry(stats: Stats, name: string): PlayerStats {
  return { ...blank(name), ...stats[keyOf(name)] };
}

/** Szotyi can't lose, so he is kept out of every record (the dice are rigged for him). */
function put(stats: Stats, name: string, patch: Partial<PlayerStats>): Stats {
  if (isSzotyi(name)) return stats;
  return { ...stats, [keyOf(name)]: { ...entry(stats, name), name: name.trim(), ...patch } };
}

export function recordBank(stats: Stats, name: string, points: number): Stats {
  const e = entry(stats, name);
  return put(stats, name, {
    banks: e.banks + 1,
    biggestTurn: Math.max(e.biggestTurn, points),
    farkleStreak: 0,
  });
}

export function recordFarkle(stats: Stats, name: string, lost: number): Stats {
  const e = entry(stats, name);
  const streak = e.farkleStreak + 1;
  return put(stats, name, {
    farkles: e.farkles + 1,
    biggestFarkleLoss: Math.max(e.biggestFarkleLoss, lost),
    farkleStreak: streak,
    bestFarkleStreak: Math.max(e.bestFarkleStreak, streak),
  });
}

export function recordHotDice(stats: Stats, name: string): Stats {
  return put(stats, name, { hotDice: entry(stats, name).hotDice + 1 });
}

export function recordBlessing(stats: Stats, name: string): Stats {
  return put(stats, name, { blessingsUsed: entry(stats, name).blessingsUsed + 1 });
}

/** Record one finished game; pass `matchWinner` when it also ended the match. */
export function recordGame(
  stats: Stats,
  names: [string, string],
  gameWinner: 0 | 1,
  matchWinner: 0 | 1 | null,
): Stats {
  let next = stats;
  for (const i of [0, 1] as const) {
    const e = entry(next, names[i]);
    const wonGame = gameWinner === i;
    const gameStreak = wonGame ? e.winStreak + 1 : 0;
    const matchOver = matchWinner !== null;
    const matchStreak = matchOver ? (matchWinner === i ? e.matchStreak + 1 : 0) : e.matchStreak;
    next = put(next, names[i], {
      gamesPlayed: e.gamesPlayed + 1,
      gamesWon: e.gamesWon + (wonGame ? 1 : 0),
      matchesPlayed: e.matchesPlayed + (matchOver ? 1 : 0),
      matchesWon: e.matchesWon + (matchWinner === i ? 1 : 0),
      winStreak: gameStreak,
      bestWinStreak: Math.max(e.bestWinStreak, gameStreak),
      matchStreak,
      bestMatchStreak: Math.max(e.bestMatchStreak, matchStreak),
    });
  }
  return next;
}

export function farkleRate(p: PlayerStats): number {
  const turns = p.banks + p.farkles;
  return turns === 0 ? 0 : p.farkles / turns;
}

export function loadStats(storage: Pick<Storage, 'getItem'> = localStorage): Stats {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Stats;
    const out: Stats = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (isSzotyi(value.name)) continue; // drop entries saved before Szotyi was excluded
      out[key] = { ...blank(value.name), ...value };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveStats(stats: Stats, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // storage full or unavailable (private mode): stats are a nice-to-have
  }
}

export function clearStats(storage: Pick<Storage, 'removeItem'> = localStorage): void {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
