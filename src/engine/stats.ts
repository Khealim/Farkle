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
}

export type Stats = Record<string, PlayerStats>;

const STORAGE_KEY = 'farkle.stats.v1';

const keyOf = (name: string) => name.trim().toLowerCase();

function entry(stats: Stats, name: string): PlayerStats {
  return (
    stats[keyOf(name)] ?? {
      name: name.trim(),
      gamesPlayed: 0,
      gamesWon: 0,
      matchesPlayed: 0,
      matchesWon: 0,
      banks: 0,
      farkles: 0,
      biggestTurn: 0,
      biggestFarkleLoss: 0,
    }
  );
}

function put(stats: Stats, name: string, patch: Partial<PlayerStats>): Stats {
  return { ...stats, [keyOf(name)]: { ...entry(stats, name), name: name.trim(), ...patch } };
}

export function recordBank(stats: Stats, name: string, points: number): Stats {
  const e = entry(stats, name);
  return put(stats, name, { banks: e.banks + 1, biggestTurn: Math.max(e.biggestTurn, points) });
}

export function recordFarkle(stats: Stats, name: string, lost: number): Stats {
  const e = entry(stats, name);
  return put(stats, name, {
    farkles: e.farkles + 1,
    biggestFarkleLoss: Math.max(e.biggestFarkleLoss, lost),
  });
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
    next = put(next, names[i], {
      gamesPlayed: e.gamesPlayed + 1,
      gamesWon: e.gamesWon + (gameWinner === i ? 1 : 0),
      matchesPlayed: e.matchesPlayed + (matchWinner !== null ? 1 : 0),
      matchesWon: e.matchesWon + (matchWinner === i ? 1 : 0),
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
    return raw ? (JSON.parse(raw) as Stats) : {};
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
