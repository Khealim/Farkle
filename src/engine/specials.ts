import { hasAnyScore, scoreSelection } from './scoring';
import { randomFaces } from './rng';
import { isSzotyi } from './szotyi';
import type { Die, Face, GameState, SpecialKind } from './types';

export interface SpecialInfo {
  kind: SpecialKind;
  name: string;
  icon: string;
  tagline: string;
  rule: string;
  /** Tint applied to the die in the 3D scene and on its badge. */
  tint: string;
}

export const CUTPURSE_STEAL = 200;

export const SPECIALS: Record<SpecialKind, SpecialInfo> = {
  jester: {
    kind: 'jester',
    name: "Jester's Die",
    icon: '🃏',
    tagline: 'Wild at heart',
    rule: 'When it lands on 6 it is wild: it counts as whatever face scores best for you.',
    tint: '#c9a0ff',
  },
  mirror: {
    kind: 'mirror',
    name: 'Mirror Die',
    icon: '🪞',
    tagline: 'Copycat',
    rule: 'Every roll it copies the face of another die on the table. Triples love it.',
    tint: '#a9d6ff',
  },
  gilded: {
    kind: 'gilded',
    name: 'Gilded Die',
    icon: '🪙',
    tagline: 'Worth its weight',
    rule: 'Set aside a 1 on this die for +100 extra, or a 5 for +50 extra.',
    tint: '#ffd66b',
  },
  cutpurse: {
    kind: 'cutpurse',
    name: "Cutpurse's Die",
    icon: '🗡️',
    tagline: 'Light fingers',
    rule: `Bank a turn with this die set aside and you steal ${CUTPURSE_STEAL} points from your opponent.`,
    tint: '#ff9c8f',
  },
  phoenix: {
    kind: 'phoenix',
    name: 'Phoenix Die',
    icon: '🔥',
    tagline: 'Rises from the ashes',
    rule: 'Farkle with this die set aside and you keep half of the points you had banked this turn.',
    tint: '#ffb066',
  },
  hourglass: {
    kind: 'hourglass',
    name: 'Hourglass Die',
    icon: '⏳',
    tagline: 'Turn the tide',
    rule: 'Once per turn, flip it to its opposite face (1↔6, 2↔5, 3↔4) — even to dodge a farkle.',
    tint: '#8fe3d0',
  },
};

export const ALL_SPECIALS = Object.keys(SPECIALS) as SpecialKind[];

/** `count` distinct random special dice to choose from. */
export function drawOffers(count = 3, rng: () => number = Math.random): SpecialKind[] {
  const pool = [...ALL_SPECIALS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

const isWild = (d: Die) => d.special === 'jester' && d.value === 6;

function gildedBonus(selected: Die[]): number {
  const gilded = selected.find((d) => d.special === 'gilded');
  if (!gilded) return 0;
  return gilded.value === 1 ? 100 : gilded.value === 5 ? 50 : 0;
}

/**
 * Score of a selection of dice, including special-die effects.
 * Null means the selection is empty or not made entirely of scoring dice.
 */
export function scoreDice(selected: Die[]): number | null {
  if (selected.length === 0) return null;
  const plain = selected.filter((d) => !isWild(d)).map((d) => d.value);
  let base: number | null;
  if (plain.length === selected.length) {
    base = scoreSelection(plain);
  } else {
    // At most one special die exists, so there is at most one wild.
    base = null;
    for (let face = 1; face <= 6; face++) {
      const s = scoreSelection([...plain, face as Face]);
      if (s !== null && (base === null || s > base)) base = s;
    }
  }
  return base === null ? null : base + gildedBonus(selected);
}

/** True if the open dice contain any scoring combination (a wild always scores). */
export function rollHasScore(open: Die[]): boolean {
  return open.some(isWild) || hasAnyScore(open.map((d) => d.value));
}

/** The dice that a roll right now would throw (all six after hot dice). */
export function rollSet(state: GameState): Die[] {
  if (state.phase === 'turnStart') return state.dice;
  const remaining = state.dice.filter((d) => !d.kept && !d.selected);
  return remaining.length === 0 ? state.dice : remaining;
}

/**
 * Faces for the next roll, in die-id order. Honors the Szotyi name quirk and
 * the Mirror die. Used for both normal rolls and Szotyi's Blessing rerolls.
 */
export function rollValues(state: GameState, rng: () => number = Math.random): Face[] {
  const set = rollSet(state);
  if (isSzotyi(state.players[state.current].name)) return set.map(() => 1 as Face);

  const values = randomFaces(set.length, rng);
  const mirror = set.findIndex((d) => d.special === 'mirror');
  if (mirror !== -1 && set.length > 1) {
    const others = values.filter((_, i) => i !== mirror);
    values[mirror] = others[Math.floor(rng() * others.length)];
  }
  return values;
}
