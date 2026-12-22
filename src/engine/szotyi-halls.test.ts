import { describe, expect, it } from 'vitest';
import { emptyFame, loadFame, recordGameFame, recordTurn } from './fame';
import {
  loadStats,
  recordBank,
  recordBlessing,
  recordFarkle,
  recordGame,
  recordHotDice,
  type Stats,
} from './stats';

describe('Szotyi stays out of the halls', () => {
  it('his turns never reach the Hall of Fame', () => {
    let f = recordTurn(emptyFame(), 'Szotyi', 8000);
    f = recordTurn(f, 'Little SZOTYI', 8000);
    expect(f.topTurns).toHaveLength(0);
    f = recordTurn(f, 'Tomi', 300);
    expect(f.topTurns.map((t) => t.name)).toEqual(['Tomi']);
  });

  it('games with Szotyi on either side set no epic-game record', () => {
    let f = recordGameFame(emptyFame(), 'Szotyi', 'Évi', 8000, 0);
    f = recordGameFame(f, 'Tomi', 'Szotyi', 1000, 0);
    expect(f.biggestWin).toBeNull();
    expect(f.closestWin).toBeNull();
    f = recordGameFame(f, 'Tomi', 'Évi', 4100, 4000);
    expect(f.biggestWin).toMatchObject({ winner: 'Tomi' });
  });

  it('none of his counters are tracked, while the opponent still counts', () => {
    let s: Stats = {};
    s = recordBank(s, 'Szotyi', 8000);
    s = recordFarkle(s, 'Szotyi', 0);
    s = recordHotDice(s, 'Szotyi');
    s = recordBlessing(s, 'Szotyi');
    s = recordGame(s, ['Szotyi', 'Évi'], 0, 0);
    expect(Object.keys(s)).toEqual(['évi']);
    expect(s['évi']).toMatchObject({ gamesPlayed: 1, gamesWon: 0, matchesPlayed: 1 });
  });

  it('drops Szotyi entries that were saved before the exclusion', () => {
    const fameStorage = {
      getItem: () =>
        JSON.stringify({
          topTurns: [
            { name: 'Szotyi', points: 8000, at: 1 },
            { name: 'Évi', points: 900, at: 2 },
          ],
          biggestWin: { winner: 'Szotyi', loser: 'Évi', winnerScore: 8000, loserScore: 0, margin: 8000, at: 3 },
          closestWin: { winner: 'Tomi', loser: 'Évi', winnerScore: 4050, loserScore: 4000, margin: 50, at: 4 },
        }),
    };
    const fame = loadFame(fameStorage);
    expect(fame.topTurns.map((t) => t.name)).toEqual(['Évi']);
    expect(fame.biggestWin).toBeNull();
    expect(fame.closestWin).toMatchObject({ winner: 'Tomi' });

    const blank = { gamesPlayed: 1, gamesWon: 1, matchesPlayed: 0, matchesWon: 0, banks: 1, farkles: 0, biggestTurn: 8000, biggestFarkleLoss: 0 };
    const statsStorage = {
      getItem: () =>
        JSON.stringify({
          'little szotyi': { name: 'Little Szotyi', ...blank },
          tomi: { name: 'Tomi', ...blank },
        }),
    };
    expect(Object.keys(loadStats(statsStorage))).toEqual(['tomi']);
  });
});
