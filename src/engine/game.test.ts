import { describe, expect, it } from 'vitest';
import { newGame, reducer, selectionScore } from './game';
import type { Face, GameState } from './types';

function roll(state: GameState, values: number[]): GameState {
  const s = reducer(state, { type: 'ROLL', values: values as Face[] });
  return reducer(s, { type: 'REVEAL' });
}

function toggle(state: GameState, ...ids: number[]): GameState {
  return ids.reduce((s, id) => reducer(s, { type: 'TOGGLE', id }), state);
}

describe('game flow', () => {
  it('plays a basic turn: roll, select, bank', () => {
    let s = newGame(['Hans', 'Henry'], 1000);
    s = roll(s, [1, 2, 3, 4, 6, 6]);
    expect(s.phase).toBe('selecting');
    s = toggle(s, 0); // the single 1
    expect(selectionScore(s)).toBe(100);
    s = reducer(s, { type: 'BANK' });
    expect(s.players[0].score).toBe(100);
    expect(s.current).toBe(1);
    expect(s.phase).toBe('turnStart');
  });

  it('farkles and loses the turn total', () => {
    let s = newGame(['A', 'B'], 1000);
    s = roll(s, [1, 1, 2, 3, 4, 6]);
    s = toggle(s, 0, 1); // 200
    s = reducer(s, { type: 'ROLL', values: [2, 3, 4, 6] as Face[] });
    expect(s.turnScore).toBe(200);
    s = reducer(s, { type: 'REVEAL' });
    expect(s.phase).toBe('farkle');
    s = reducer(s, { type: 'PASS' });
    expect(s.players[0].score).toBe(0);
    expect(s.current).toBe(1);
  });

  it('hot dice: all six kept re-rolls all six and keeps turn score', () => {
    let s = newGame(['A', 'B'], 10000);
    s = roll(s, [1, 2, 3, 4, 5, 6]);
    s = toggle(s, 0, 1, 2, 3, 4, 5);
    expect(selectionScore(s)).toBe(1500);
    s = reducer(s, { type: 'ROLL', values: [2, 2, 3, 3, 4, 6] as Face[] });
    expect(s.turnScore).toBe(1500);
    expect(s.dice.every((d) => !d.kept)).toBe(true);
    s = reducer(s, { type: 'REVEAL' });
    expect(s.phase).toBe('farkle'); // and the 1500 is gone on pass
  });

  it('cannot roll or bank with an invalid selection', () => {
    let s = newGame(['A', 'B'], 1000);
    s = roll(s, [1, 2, 3, 4, 6, 6]);
    const before = toggle(s, 1); // a non-scoring 2
    expect(selectionScore(before)).toBeNull();
    expect(reducer(before, { type: 'BANK' })).toBe(before);
    expect(reducer(before, { type: 'ROLL', values: [1, 1, 1, 1, 1] as Face[] })).toBe(before);
  });

  it('wins when banking past the target', () => {
    let s = newGame(['A', 'B'], 500);
    s = roll(s, [1, 1, 1, 2, 3, 4]);
    s = toggle(s, 0, 1, 2);
    s = reducer(s, { type: 'BANK' });
    expect(s.phase).toBe('gameOver');
    expect(s.winner).toBe(0);
    expect(s.players[0].score).toBe(1000);
  });

  it('kept dice are not rerolled', () => {
    let s = newGame(['A', 'B'], 10000);
    s = roll(s, [1, 2, 3, 4, 6, 6]);
    s = toggle(s, 0);
    s = reducer(s, { type: 'ROLL', values: [5, 5, 5, 5, 5] as Face[] });
    s = reducer(s, { type: 'REVEAL' });
    expect(s.dice[0].kept).toBe(true);
    expect(s.dice[0].value).toBe(1);
    expect(s.dice.filter((d) => !d.kept).map((d) => d.value)).toEqual([5, 5, 5, 5, 5]);
    expect(s.turnScore).toBe(100);
  });
});
