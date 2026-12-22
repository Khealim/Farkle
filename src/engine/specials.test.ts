import { describe, expect, it } from 'vitest';
import { canBless, canFlip, newGame, reducer, selectionScore } from './game';
import { ALL_SPECIALS, drawOffers, rollValues, rollHasScore, scoreDice } from './specials';
import type { Die, Face, GameState, SpecialKind } from './types';

const die = (value: number, special?: SpecialKind, id = 0): Die => ({
  id,
  value: value as Face,
  kept: false,
  selected: true,
  special,
});

const roll = (s: GameState, values: number[]) =>
  reducer(reducer(s, { type: 'ROLL', values: values as Face[] }), { type: 'REVEAL' });

const toggle = (s: GameState, ...ids: number[]) =>
  ids.reduce((acc, id) => reducer(acc, { type: 'TOGGLE', id }), s);

const funGame = (special0: SpecialKind | null, special1: SpecialKind | null = null, target = 10000) =>
  newGame(['A', 'B'], target, 0, { fun: true, specials: [special0, special1] });

describe('Jester die (wild 6)', () => {
  it('counts as whatever scores best', () => {
    expect(scoreDice([die(6, 'jester')])).toBe(100); // as a 1
    expect(scoreDice([die(6, 'jester', 0), die(2, undefined, 1), die(2, undefined, 2)])).toBe(200);
    expect(scoreDice([die(6, 'jester', 0), ...[1, 1].map((v, i) => die(v, undefined, i + 1))])).toBe(1000);
  });

  it('is only wild on a 6', () => {
    expect(scoreDice([die(3, 'jester')])).toBeNull();
    expect(scoreDice([die(6)])).toBeNull();
  });

  it('a wild roll can never be a farkle', () => {
    const dice = [die(6, 'jester', 0), die(2, undefined, 1), die(3, undefined, 2), die(4, undefined, 3)];
    expect(rollHasScore(dice)).toBe(true);
    expect(rollHasScore(dice.slice(1))).toBe(false);
  });
});

describe('Gilded die', () => {
  it('adds a bonus on 1s and 5s only', () => {
    expect(scoreDice([die(1, 'gilded')])).toBe(200);
    expect(scoreDice([die(5, 'gilded')])).toBe(100);
    expect(scoreDice([die(2, 'gilded', 0), die(2, undefined, 1), die(2, undefined, 2)])).toBe(200);
  });

  it('the bonus flows into the turn total', () => {
    let s = roll(funGame('gilded'), [1, 2, 3, 4, 6, 6]);
    s = toggle(s, 0);
    expect(selectionScore(s)).toBe(200);
  });
});

describe('Mirror die', () => {
  it('copies another die in the same roll', () => {
    const s = funGame('mirror');
    // faces 1..6, then 0.99 picks the last "other" die (a 6)
    const seq = [0, 0.17, 0.34, 0.5, 0.67, 0.84, 0.99];
    let i = 0;
    const values = rollValues(s, () => seq[i++]);
    expect(values).toEqual([6, 2, 3, 4, 5, 6]);
  });

  it('rolls plainly when it is the only die left', () => {
    const s = { ...funGame('mirror'), phase: 'selecting' as const };
    s.dice = s.dice.map((d) => (d.id === 0 ? d : { ...d, kept: true }));
    expect(rollValues(s, () => 0.5)).toHaveLength(1);
  });
});

describe('Szotyi name quirk still wins', () => {
  it('only rolls ones, special die or not', () => {
    const s = newGame(['Szotyi', 'B'], 4000, 0, { fun: true, specials: ['mirror', null] });
    expect(rollValues(s)).toEqual([1, 1, 1, 1, 1, 1]);
  });
});

describe('Cutpurse die', () => {
  it('steals when banked with the die set aside', () => {
    let s = funGame('cutpurse');
    s = { ...s, players: [s.players[0], { ...s.players[1], score: 500 }] };
    s = roll(s, [1, 2, 3, 4, 6, 6]);
    s = toggle(s, 0);
    s = reducer(s, { type: 'BANK' });
    expect(s.players[0].score).toBe(100 + 200);
    expect(s.players[1].score).toBe(300);
  });

  it('cannot steal more than the opponent has, and not without the die', () => {
    let s = funGame('cutpurse');
    s = { ...s, players: [s.players[0], { ...s.players[1], score: 50 }] };
    s = roll(s, [2, 1, 3, 4, 6, 6]);
    s = toggle(s, 1); // the single 1 is not on the special die (slot 0)
    s = reducer(s, { type: 'BANK' });
    expect(s.players[0].score).toBe(100);
    expect(s.players[1].score).toBe(50);

    let t = funGame('cutpurse');
    t = { ...t, players: [t.players[0], { ...t.players[1], score: 50 }] };
    t = roll(t, [1, 2, 3, 4, 6, 6]);
    t = toggle(t, 0);
    t = reducer(t, { type: 'BANK' });
    expect(t.players[1].score).toBe(0);
    expect(t.players[0].score).toBe(150);
  });
});

describe('Phoenix die', () => {
  it('keeps half the banked turn points on a farkle if set aside', () => {
    let s = roll(funGame('phoenix'), [1, 1, 3, 4, 6, 6]);
    s = toggle(s, 0, 1); // 200
    s = reducer(s, { type: 'ROLL', values: [2, 3, 4, 6] as Face[] });
    s = reducer(s, { type: 'REVEAL' });
    expect(s.phase).toBe('farkle');
    s = reducer(s, { type: 'PASS' });
    expect(s.players[0].score).toBe(100);
    expect(s.current).toBe(1);
  });

  it('saves nothing if it was not set aside', () => {
    let s = roll(funGame('phoenix'), [2, 1, 1, 4, 6, 6]);
    s = toggle(s, 1, 2); // 200 but die 0 (phoenix) not kept
    s = reducer(s, { type: 'ROLL', values: [2, 3, 6, 6] as Face[] });
    s = reducer(s, { type: 'REVEAL' });
    s = reducer(s, { type: 'PASS' });
    expect(s.players[0].score).toBe(0);
  });
});

describe('Hourglass die', () => {
  it('flips to the opposite face once per turn', () => {
    let s = roll(funGame('hourglass'), [1, 2, 3, 4, 6, 6]);
    expect(canFlip(s)).toBe(true);
    s = reducer(s, { type: 'FLIP' });
    expect(s.dice[0].value).toBe(6);
    expect(s.flipUsed).toBe(true);
    expect(canFlip(s)).toBe(false);
  });

  it('rescues a farkle', () => {
    let s = roll(funGame('hourglass'), [2, 3, 4, 6, 6, 3]);
    expect(s.phase).toBe('farkle');
    expect(canFlip(s)).toBe(true);
    s = reducer(s, { type: 'FLIP' }); // 2 -> 5
    expect(s.phase).toBe('selecting');
    expect(s.dice[0].value).toBe(5);
  });

  it('refuses a flip that cannot fix the farkle', () => {
    const s = roll(funGame('hourglass'), [3, 2, 2, 4, 6, 6]);
    expect(s.phase).toBe('farkle');
    expect(canFlip(s)).toBe(false);
    expect(reducer(s, { type: 'FLIP' })).toBe(s);
  });

  it('resets every turn', () => {
    let s = roll(funGame('hourglass', 'hourglass'), [2, 1, 3, 4, 6, 6]);
    s = reducer(s, { type: 'FLIP' }); // 2 -> 5
    expect(s.flipUsed).toBe(true);
    s = toggle(s, 1); // the single 1
    s = reducer(s, { type: 'BANK' });
    expect(s.current).toBe(1);
    expect(s.flipUsed).toBe(false);
    expect(s.dice[0].special).toBe('hourglass');
  });
});

describe("Szotyi's Blessing", () => {
  const farkled = () => roll(funGame(null), [2, 3, 4, 6, 6, 3]);

  it('rerolls the dice after a farkle, once per game', () => {
    let s = farkled();
    expect(s.phase).toBe('farkle');
    expect(canBless(s)).toBe(true);

    s = reducer(s, { type: 'BLESS', values: [1, 1, 5, 2, 3, 4] as Face[] });
    expect(s.phase).toBe('rolling');
    expect(s.blessings).toEqual([false, true]);
    s = reducer(s, { type: 'REVEAL' });
    expect(s.phase).toBe('selecting');
  });

  it('keeps the turn points and the set-aside dice', () => {
    let s = roll(funGame(null), [1, 2, 3, 4, 6, 6]);
    s = toggle(s, 0);
    s = reducer(s, { type: 'ROLL', values: [2, 3, 4, 6, 6] as Face[] });
    s = reducer(s, { type: 'REVEAL' });
    expect(s.phase).toBe('farkle');
    s = reducer(s, { type: 'BLESS', values: [1, 2, 3, 4, 6] as Face[] });
    expect(s.turnScore).toBe(100);
    expect(s.dice[0].kept).toBe(true);
    expect(s.dice[0].value).toBe(1);
    expect(s.dice[1].value).toBe(1);
  });

  it('is gone after use, and a second farkle stands', () => {
    let s = reducer(farkled(), { type: 'BLESS', values: [2, 3, 4, 6, 6, 3] as Face[] });
    s = reducer(s, { type: 'REVEAL' });
    expect(s.phase).toBe('farkle');
    expect(canBless(s)).toBe(false);
    expect(reducer(s, { type: 'BLESS', values: [1, 1, 1, 1, 1, 1] as Face[] })).toBe(s);
  });

  it('each player has their own, and it does nothing outside fun mode', () => {
    const plain = roll(newGame(['A', 'B'], 4000), [2, 3, 4, 6, 6, 3]);
    expect(canBless(plain)).toBe(false);

    let s = reducer(farkled(), { type: 'BLESS', values: [2, 3, 4, 6, 6, 3] as Face[] });
    s = reducer(s, { type: 'REVEAL' });
    s = reducer(s, { type: 'PASS' });
    s = roll(s, [2, 3, 4, 6, 6, 3]);
    expect(s.current).toBe(1);
    expect(canBless(s)).toBe(true);
  });
});

describe('draft', () => {
  it('offers three distinct dice', () => {
    for (let i = 0; i < 50; i++) {
      const offers = drawOffers(3);
      expect(new Set(offers).size).toBe(3);
      offers.forEach((o) => expect(ALL_SPECIALS).toContain(o));
    }
  });

  it('fun-off games ignore specials and blessings', () => {
    const s = newGame(['A', 'B'], 4000, 0, { fun: false, specials: ['jester', 'mirror'] });
    expect(s.specials).toEqual([null, null]);
    expect(s.blessings).toEqual([false, false]);
    expect(s.dice[0].special).toBeUndefined();
  });

  it('puts the starter\u2019s die in slot 0 and swaps it on turn change', () => {
    let s = newGame(['A', 'B'], 4000, 1, { fun: true, specials: ['jester', 'gilded'] });
    expect(s.dice[0].special).toBe('gilded');
    s = roll(s, [2, 3, 4, 6, 6, 3]);
    s = reducer(s, { type: 'BLESS', values: [2, 3, 4, 6, 6, 3] as Face[] });
    s = reducer(s, { type: 'REVEAL' });
    s = reducer(s, { type: 'PASS' });
    expect(s.current).toBe(0);
    expect(s.dice[0].special).toBe('jester');
  });
});
