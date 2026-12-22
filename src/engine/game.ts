import type { Action, Die, Face, GameState, SpecialKind, SpecialPair } from './types';
import { CUTPURSE_STEAL, rollHasScore, scoreDice } from './specials';

export { randomFaces } from './rng';

export function newGame(
  names: [string, string],
  target: number,
  starter: 0 | 1 = 0,
  opts: { fun?: boolean; specials?: SpecialPair } = {},
): GameState {
  const fun = opts.fun ?? false;
  const specials: SpecialPair = fun ? (opts.specials ?? [null, null]) : [null, null];
  return {
    players: [
      { name: names[0], score: 0 },
      { name: names[1], score: 0 },
    ],
    current: starter,
    target,
    dice: freshDice(specials[starter]),
    turnScore: 0,
    phase: 'turnStart',
    winner: null,
    rollId: 0,
    fun,
    specials,
    blessings: [fun, fun],
    flipUsed: false,
  };
}

function freshDice(special: SpecialKind | null = null): Die[] {
  return Array.from({ length: 6 }, (_, i) => ({
    id: i,
    value: 1 as Face,
    kept: false,
    selected: false,
    ...(i === 0 && special ? { special } : {}),
  }));
}

/** Score of the current tap-selection; null if invalid/empty. */
export function selectionScore(state: GameState): number | null {
  return scoreDice(state.dice.filter((d) => d.selected && !d.kept));
}

/** Dice that will be rerolled if the player rolls now (after committing selection). */
export function rollableCount(state: GameState): number {
  const remaining = state.dice.filter((d) => !d.kept && !d.selected).length;
  return remaining === 0 ? 6 : remaining; // hot dice: all scored, roll all 6 again
}

export function canAct(state: GameState): boolean {
  return state.phase === 'selecting' && selectionScore(state) !== null;
}

/** Szotyi's Blessing can be spent right now (on a farkle, once per game). */
export function canBless(state: GameState): boolean {
  return state.fun && state.phase === 'farkle' && state.blessings[state.current];
}

/** The Hourglass die can be flipped right now (and, on a farkle, would rescue the roll). */
export function canFlip(state: GameState): boolean {
  return reducer(state, { type: 'FLIP' }) !== state;
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'NEW_GAME':
      return newGame(action.names, action.target, action.starter, {
        fun: action.fun,
        specials: action.specials,
      });

    case 'ROLL': {
      if (state.phase !== 'turnStart' && !canAct(state)) return state;
      let dice = state.dice;
      let turnScore = state.turnScore;

      if (state.phase === 'selecting') {
        turnScore += selectionScore(state)!;
        dice = dice.map((d) => (d.selected ? { ...d, kept: true, selected: false } : d));
        if (dice.every((d) => d.kept)) {
          dice = dice.map((d) => ({ ...d, kept: false })); // hot dice
        }
      }

      const open = dice.filter((d) => !d.kept);
      if (action.values.length !== open.length) return state;
      let vi = 0;
      dice = dice.map((d) => (d.kept ? d : { ...d, value: action.values[vi++] }));

      return { ...state, dice, turnScore, phase: 'rolling', rollId: state.rollId + 1 };
    }

    case 'REVEAL': {
      if (state.phase !== 'rolling') return state;
      const farkle = !rollHasScore(state.dice.filter((d) => !d.kept));
      return { ...state, phase: farkle ? 'farkle' : 'selecting' };
    }

    case 'TOGGLE': {
      if (state.phase !== 'selecting') return state;
      const dice = state.dice.map((d) =>
        d.id === action.id && !d.kept ? { ...d, selected: !d.selected } : d,
      );
      return { ...state, dice };
    }

    case 'BANK': {
      if (!canAct(state)) return state;
      const gained = state.turnScore + selectionScore(state)!;
      const opponent = other(state.current);
      const special = state.dice.find((d) => d.special);
      const stolen =
        special?.special === 'cutpurse' && (special.kept || special.selected)
          ? Math.min(CUTPURSE_STEAL, state.players[opponent].score)
          : 0;
      const players = state.players.map((p, i) => {
        if (i === state.current) return { ...p, score: p.score + gained + stolen };
        if (i === opponent) return { ...p, score: p.score - stolen };
        return p;
      }) as GameState['players'];

      if (players[state.current].score >= state.target) {
        return { ...state, players, turnScore: 0, phase: 'gameOver', winner: state.current };
      }
      return nextTurn(state, players);
    }

    case 'PASS': {
      if (state.phase !== 'farkle') return state;
      const special = state.dice.find((d) => d.special);
      const saved =
        special?.special === 'phoenix' && special.kept
          ? Math.floor(state.turnScore / 2 / 50) * 50
          : 0;
      if (saved === 0) return nextTurn(state, state.players);

      const players = state.players.map((p, i) =>
        i === state.current ? { ...p, score: p.score + saved } : p,
      ) as GameState['players'];
      if (players[state.current].score >= state.target) {
        return { ...state, players, turnScore: 0, phase: 'gameOver', winner: state.current };
      }
      return nextTurn(state, players);
    }

    case 'BLESS': {
      if (!canBless(state)) return state;
      const open = state.dice.filter((d) => !d.kept);
      if (action.values.length !== open.length) return state;
      let vi = 0;
      const dice = state.dice.map((d) =>
        d.kept ? d : { ...d, value: action.values[vi++], selected: false },
      );
      const blessings: GameState['blessings'] = [...state.blessings];
      blessings[state.current] = false;
      return { ...state, dice, blessings, phase: 'rolling', rollId: state.rollId + 1 };
    }

    case 'FLIP': {
      if (state.flipUsed) return state;
      if (state.phase !== 'selecting' && state.phase !== 'farkle') return state;
      const die = state.dice.find((d) => d.special === 'hourglass');
      if (!die || die.kept) return state;
      const dice = state.dice.map((d) =>
        d.id === die.id ? { ...d, value: (7 - d.value) as Face, selected: false } : d,
      );
      // never burn the flip on a farkle it cannot fix
      if (state.phase === 'farkle' && !rollHasScore(dice.filter((d) => !d.kept))) return state;
      return { ...state, dice, flipUsed: true, phase: 'selecting' };
    }

    default:
      return state;
  }
}

function nextTurn(state: GameState, players: GameState['players']): GameState {
  const next = other(state.current);
  return {
    ...state,
    players,
    current: next,
    dice: freshDice(state.specials[next]),
    turnScore: 0,
    phase: 'turnStart',
    flipUsed: false,
  };
}

function other(p: 0 | 1): 0 | 1 {
  return p === 0 ? 1 : 0;
}
