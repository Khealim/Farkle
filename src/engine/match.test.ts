import { describe, expect, it } from 'vitest';
import {
  alternatingStarter,
  isDecider,
  matchWinner,
  newMatch,
  recordGameWin,
  rollStarterDuel,
} from './match';

const names: [string, string] = ['Tomi', 'Évi'];

describe('match', () => {
  it('Bo3: first to 2 wins', () => {
    let m = newMatch(names, 4000, 3);
    m = recordGameWin(m, 0);
    expect(matchWinner(m)).toBeNull();
    m = recordGameWin(m, 0);
    expect(matchWinner(m)).toBe(0);
  });

  it('Bo5: first to 3 wins', () => {
    let m = newMatch(names, 4000, 5);
    for (const w of [1, 0, 1, 0] as const) m = recordGameWin(m, w);
    expect(matchWinner(m)).toBeNull();
    m = recordGameWin(m, 1);
    expect(matchWinner(m)).toBe(1);
  });

  it('alternates the starter between games', () => {
    let m = newMatch(names, 4000, 5);
    expect(alternatingStarter(m)).toBe(0);
    m = recordGameWin(m, 0);
    expect(alternatingStarter(m)).toBe(1);
    m = recordGameWin(m, 1);
    expect(alternatingStarter(m)).toBe(0);
  });

  it('Bo3 at 1-1 is a decider; Bo5 only at 2-2', () => {
    let m3 = newMatch(names, 4000, 3);
    expect(isDecider(m3)).toBe(false);
    m3 = recordGameWin(recordGameWin(m3, 0), 1);
    expect(isDecider(m3)).toBe(true);

    let m5 = newMatch(names, 4000, 5);
    m5 = recordGameWin(recordGameWin(m5, 0), 1);
    expect(isDecider(m5)).toBe(false); // 1-1 in a Bo5 is not the last game
    m5 = recordGameWin(recordGameWin(m5, 0), 1);
    expect(isDecider(m5)).toBe(true);
  });

  it('a single game (Bo1) never has a decider', () => {
    expect(isDecider(newMatch(names, 4000, 1))).toBe(false);
  });

  it('starter duel re-rolls ties until the dice differ', () => {
    // faces: (1,1) tie -> (3,3) tie -> (2,5) player 1 wins
    const seq = [0, 0, 0.34, 0.34, 0.17, 0.67];
    let i = 0;
    const duel = rollStarterDuel(() => seq[i++]);
    expect(duel.rounds).toEqual([
      [1, 1],
      [3, 3],
      [2, 5],
    ]);
    expect(duel.winner).toBe(1);
  });

  it('starter duel gives both players a fair chance', () => {
    let p0 = 0;
    for (let i = 0; i < 2000; i++) if (rollStarterDuel().winner === 0) p0++;
    expect(p0).toBeGreaterThan(850);
    expect(p0).toBeLessThan(1150);
  });
});
