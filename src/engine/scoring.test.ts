import { describe, expect, it } from 'vitest';
import { bestPossible, hasAnyScore, scoreSelection } from './scoring';
import type { Face } from './types';

const f = (...v: number[]) => v as Face[];

describe('scoreSelection', () => {
  it('scores singles', () => {
    expect(scoreSelection(f(1))).toBe(100);
    expect(scoreSelection(f(5))).toBe(50);
    expect(scoreSelection(f(1, 5))).toBe(150);
    expect(scoreSelection(f(1, 1))).toBe(200);
  });

  it('rejects non-scoring dice in the selection', () => {
    expect(scoreSelection(f(2))).toBeNull();
    expect(scoreSelection(f(1, 2))).toBeNull();
    expect(scoreSelection(f(3, 4, 6))).toBeNull();
    expect(scoreSelection(f())).toBeNull();
  });

  it('scores triples', () => {
    expect(scoreSelection(f(1, 1, 1))).toBe(1000);
    expect(scoreSelection(f(2, 2, 2))).toBe(200);
    expect(scoreSelection(f(6, 6, 6))).toBe(600);
    expect(scoreSelection(f(5, 5, 5))).toBe(500);
  });

  it('scores 4/5/6 of a kind at 2x/4x/8x the triple', () => {
    expect(scoreSelection(f(3, 3, 3, 3))).toBe(600);
    expect(scoreSelection(f(3, 3, 3, 3, 3))).toBe(1200);
    expect(scoreSelection(f(3, 3, 3, 3, 3, 3))).toBe(2400);
    expect(scoreSelection(f(1, 1, 1, 1))).toBe(2000);
    expect(scoreSelection(f(1, 1, 1, 1, 1, 1))).toBe(8000);
  });

  it('scores straights', () => {
    expect(scoreSelection(f(1, 2, 3, 4, 5))).toBe(500);
    expect(scoreSelection(f(2, 3, 4, 5, 6))).toBe(750);
    expect(scoreSelection(f(1, 2, 3, 4, 5, 6))).toBe(1500);
  });

  it('prefers the best interpretation', () => {
    // 1,1,1,5,5 => triple 1s (1000) + two 5s (100) = 1100
    expect(scoreSelection(f(1, 1, 1, 5, 5))).toBe(1100);
    // 1-5 straight (500) + extra 1 => 600; but 1+1+5 singles + nothing for 2,3,4 is invalid
    expect(scoreSelection(f(1, 1, 2, 3, 4, 5))).toBe(600);
    // five 5s could be 4-of-a-kind(2000? no: 5s triple=500 => 5oak=2000) or ... best is 2000
    expect(scoreSelection(f(5, 5, 5, 5, 5))).toBe(2000);
    // 5,5,5,5 => 4oak = 1000 beats triple(500)+single(50)=550
    expect(scoreSelection(f(5, 5, 5, 5))).toBe(1000);
  });

  it('combines combos', () => {
    expect(scoreSelection(f(2, 2, 2, 1))).toBe(300);
    expect(scoreSelection(f(6, 6, 6, 5, 1))).toBe(750);
    expect(scoreSelection(f(4, 4, 4, 4, 1, 5))).toBe(950);
  });
});

describe('hasAnyScore', () => {
  it('detects farkles', () => {
    expect(hasAnyScore(f(2, 3, 4, 6, 6, 2))).toBe(false);
    expect(hasAnyScore(f(2, 2, 3, 3, 4, 6))).toBe(false);
    expect(hasAnyScore(f(2, 3))).toBe(false);
  });
  it('detects scoring rolls', () => {
    expect(hasAnyScore(f(1, 2, 3, 4, 6, 6))).toBe(true);
    expect(hasAnyScore(f(5, 2, 3, 4, 6, 6))).toBe(true);
    expect(hasAnyScore(f(2, 2, 2, 3, 4, 6))).toBe(true);
    expect(hasAnyScore(f(2, 3, 4, 5, 6, 3))).toBe(true); // 2-6 straight
    expect(hasAnyScore(f(1, 2, 3, 4, 5, 2))).toBe(true); // 1-5 straight
  });
});

describe('bestPossible', () => {
  it('finds the max over subsets', () => {
    expect(bestPossible(f(1, 2, 3, 4, 6, 6))).toBe(100);
    expect(bestPossible(f(2, 3, 4, 6, 6, 2))).toBe(0);
    expect(bestPossible(f(1, 1, 1, 5, 2, 3))).toBe(1050);
    expect(bestPossible(f(1, 2, 3, 4, 5, 6))).toBe(1500);
  });
});
