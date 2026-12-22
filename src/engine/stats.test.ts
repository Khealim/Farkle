import { describe, expect, it } from 'vitest';
import { isSzotyi, rollFor } from './szotyi';
import {
  farkleRate,
  loadStats,
  recordBank,
  recordFarkle,
  recordGame,
  saveStats,
  type Stats,
} from './stats';

describe('szotyi quirk', () => {
  it('detects the name case-insensitively anywhere in the name', () => {
    expect(isSzotyi('Szotyi')).toBe(true);
    expect(isSzotyi('  SZOTYI the cat')).toBe(true);
    expect(isSzotyi('Little szotyi')).toBe(true);
    expect(isSzotyi('Tomi')).toBe(false);
  });

  it('Szotyi only ever rolls ones; others roll normally', () => {
    expect(rollFor('Szotyi', 6)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(rollFor('Szotyi', 3)).toEqual([1, 1, 1]);
    expect(rollFor('Évi', 4, () => 0.99)).toEqual([6, 6, 6, 6]);
  });
});

describe('stats', () => {
  it('tracks banks and the biggest turn', () => {
    let s: Stats = {};
    s = recordBank(s, 'Tomi', 450);
    s = recordBank(s, 'tomi ', 1200);
    s = recordBank(s, 'Tomi', 300);
    expect(s['tomi'].banks).toBe(3);
    expect(s['tomi'].biggestTurn).toBe(1200);
  });

  it('tracks farkles, biggest loss and rate', () => {
    let s: Stats = {};
    s = recordBank(s, 'Évi', 500);
    s = recordFarkle(s, 'Évi', 900);
    s = recordFarkle(s, 'Évi', 100);
    expect(s['évi'].farkles).toBe(2);
    expect(s['évi'].biggestFarkleLoss).toBe(900);
    expect(farkleRate(s['évi'])).toBeCloseTo(2 / 3);
  });

  it('records games and matches for both players', () => {
    let s: Stats = {};
    s = recordGame(s, ['Tomi', 'Évi'], 0, null);
    s = recordGame(s, ['Tomi', 'Évi'], 1, null);
    s = recordGame(s, ['Tomi', 'Évi'], 0, 0);
    expect(s['tomi']).toMatchObject({ gamesPlayed: 3, gamesWon: 2, matchesPlayed: 1, matchesWon: 1 });
    expect(s['évi']).toMatchObject({ gamesPlayed: 3, gamesWon: 1, matchesPlayed: 1, matchesWon: 0 });
  });

  it('round-trips through storage and survives garbage', () => {
    const mem: Record<string, string> = {};
    const storage = {
      getItem: (k: string) => mem[k] ?? null,
      setItem: (k: string, v: string) => void (mem[k] = v),
    };
    const s = recordBank({}, 'Tomi', 100);
    saveStats(s, storage);
    expect(loadStats(storage)).toEqual(s);
    mem['farkle.stats.v1'] = '{not json';
    expect(loadStats(storage)).toEqual({});
  });
});
