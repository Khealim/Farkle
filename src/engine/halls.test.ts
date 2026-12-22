import { describe, expect, it } from 'vitest';
import {
  emptyFame,
  loadFame,
  recordGameFame,
  recordTurn,
  saveFame,
  TOP_TURNS,
} from './fame';
import {
  loadStats,
  recordBank,
  recordBlessing,
  recordFarkle,
  recordGame,
  recordHotDice,
  type Stats,
} from './stats';

const names: [string, string] = ['Tomi', 'Évi'];

describe('streaks', () => {
  it('tracks the current and best game win streak', () => {
    let s: Stats = {};
    for (const w of [0, 0, 0, 1, 0] as const) s = recordGame(s, names, w, null);
    expect(s['tomi'].winStreak).toBe(1);
    expect(s['tomi'].bestWinStreak).toBe(3);
    expect(s['évi'].winStreak).toBe(0);
    expect(s['évi'].bestWinStreak).toBe(1);
  });

  it('match streaks only move when a match ends', () => {
    let s: Stats = {};
    s = recordGame(s, names, 0, null); // mid-match game
    expect(s['tomi'].matchStreak).toBe(0);
    s = recordGame(s, names, 0, 0);
    s = recordGame(s, names, 0, 0);
    expect(s['tomi'].matchStreak).toBe(2);
    s = recordGame(s, names, 1, 1);
    expect(s['tomi'].matchStreak).toBe(0);
    expect(s['tomi'].bestMatchStreak).toBe(2);
    expect(s['évi'].matchStreak).toBe(1);
  });

  it('counts farkles in a row and a bank breaks the run', () => {
    let s: Stats = {};
    s = recordFarkle(s, 'Tomi', 0);
    s = recordFarkle(s, 'Tomi', 100);
    s = recordFarkle(s, 'Tomi', 0);
    expect(s['tomi'].farkleStreak).toBe(3);
    s = recordBank(s, 'Tomi', 300);
    s = recordFarkle(s, 'Tomi', 0);
    expect(s['tomi'].farkleStreak).toBe(1);
    expect(s['tomi'].bestFarkleStreak).toBe(3);
  });

  it('counts hot dice and blessings per player', () => {
    let s: Stats = {};
    s = recordHotDice(recordHotDice(s, 'Évi'), 'évi');
    s = recordBlessing(s, 'Tomi');
    expect(s['évi'].hotDice).toBe(2);
    expect(s['tomi'].blessingsUsed).toBe(1);
  });

  it('upgrades stats saved by older versions', () => {
    const old = {
      tomi: { name: 'Tomi', gamesPlayed: 4, gamesWon: 3, matchesPlayed: 1, matchesWon: 1, banks: 9, farkles: 2, biggestTurn: 800, biggestFarkleLoss: 300 },
    };
    const storage = { getItem: () => JSON.stringify(old) };
    const loaded = loadStats(storage);
    expect(loaded['tomi'].gamesWon).toBe(3);
    expect(loaded['tomi'].bestWinStreak).toBe(0);
    expect(recordHotDice(loaded, 'Tomi')['tomi'].hotDice).toBe(1);
  });
});

describe('hall of fame', () => {
  it('keeps the best turns, highest first, capped', () => {
    let f = emptyFame();
    for (const p of [300, 1200, 450, 900, 150, 2000, 600]) f = recordTurn(f, 'Tomi', p, p);
    expect(f.topTurns.map((t) => t.points)).toEqual([2000, 1200, 900, 600, 450]);
    expect(f.topTurns).toHaveLength(TOP_TURNS);
  });

  it('ignores empty turns and remembers who and when', () => {
    let f = recordTurn(emptyFame(), 'Évi', 0, 1);
    expect(f.topTurns).toHaveLength(0);
    f = recordTurn(f, ' Évi ', 750, 1234);
    expect(f.topTurns[0]).toEqual({ name: 'Évi', points: 750, at: 1234 });
  });

  it('tracks the biggest and the closest win', () => {
    let f = emptyFame();
    f = recordGameFame(f, 'Tomi', 'Évi', 4050, 1200, 1);
    f = recordGameFame(f, 'Évi', 'Tomi', 4100, 4000, 2);
    f = recordGameFame(f, 'Tomi', 'Évi', 4500, 500, 3);
    expect(f.biggestWin).toMatchObject({ winner: 'Tomi', margin: 4000 });
    expect(f.closestWin).toMatchObject({ winner: 'Évi', margin: 100 });
  });

  it('round-trips through storage and survives garbage', () => {
    const mem: Record<string, string> = {};
    const storage = {
      getItem: (k: string) => mem[k] ?? null,
      setItem: (k: string, v: string) => void (mem[k] = v),
    };
    const f = recordTurn(emptyFame(), 'Tomi', 500, 9);
    saveFame(f, storage);
    expect(loadFame(storage)).toEqual(f);
    mem['farkle.fame.v1'] = '{nope';
    expect(loadFame(storage)).toEqual(emptyFame());
  });
});
