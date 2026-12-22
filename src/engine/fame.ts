import { isSzotyi } from './szotyi';

export interface TurnRecord {
  name: string;
  points: number;
  at: number;
}

export interface GameRecord {
  winner: string;
  loser: string;
  winnerScore: number;
  loserScore: number;
  margin: number;
  at: number;
}

export interface Fame {
  /** Best banked turns ever, highest first. */
  topTurns: TurnRecord[];
  biggestWin: GameRecord | null;
  closestWin: GameRecord | null;
}

export const TOP_TURNS = 5;

const STORAGE_KEY = 'farkle.fame.v1';

export const emptyFame = (): Fame => ({ topTurns: [], biggestWin: null, closestWin: null });

/** Szotyi's turns never count: his dice are rigged, so his records would be meaningless. */
export function recordTurn(fame: Fame, name: string, points: number, at = Date.now()): Fame {
  if (points <= 0 || isSzotyi(name)) return fame;
  const topTurns = [...fame.topTurns, { name: name.trim(), points, at }]
    .sort((a, b) => b.points - a.points || a.at - b.at)
    .slice(0, TOP_TURNS);
  return { ...fame, topTurns };
}

/** Games involving Szotyi are skipped: a match against rigged dice says nothing about skill. */
export function recordGameFame(
  fame: Fame,
  winner: string,
  loser: string,
  winnerScore: number,
  loserScore: number,
  at = Date.now(),
): Fame {
  if (isSzotyi(winner) || isSzotyi(loser)) return fame;
  const game: GameRecord = {
    winner: winner.trim(),
    loser: loser.trim(),
    winnerScore,
    loserScore,
    margin: winnerScore - loserScore,
    at,
  };
  return {
    ...fame,
    biggestWin: !fame.biggestWin || game.margin > fame.biggestWin.margin ? game : fame.biggestWin,
    closestWin: !fame.closestWin || game.margin < fame.closestWin.margin ? game : fame.closestWin,
  };
}

const clean = (g: GameRecord | null | undefined): GameRecord | null =>
  g && !isSzotyi(g.winner) && !isSzotyi(g.loser) ? g : null;

export function loadFame(storage: Pick<Storage, 'getItem'> = localStorage): Fame {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return emptyFame();
    const parsed = JSON.parse(raw) as Partial<Fame>;
    // drop anything saved before Szotyi was excluded
    return {
      topTurns: Array.isArray(parsed.topTurns)
        ? parsed.topTurns.filter((t) => !isSzotyi(t.name)).slice(0, TOP_TURNS)
        : [],
      biggestWin: clean(parsed.biggestWin),
      closestWin: clean(parsed.closestWin),
    };
  } catch {
    return emptyFame();
  }
}

export function saveFame(fame: Fame, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(fame));
  } catch {
    // storage full or unavailable: records are a nice-to-have
  }
}

export function clearFame(storage: Pick<Storage, 'removeItem'> = localStorage): void {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
