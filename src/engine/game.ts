import type { Action, Die, Face, GameState } from './types';
import { hasAnyScore, scoreSelection } from './scoring';

export function newGame(names: [string, string], target: number, starter: 0 | 1 = 0): GameState {
  return {
    players: [
      { name: names[0], score: 0 },
      { name: names[1], score: 0 },
    ],
    current: starter,
    target,
    dice: freshDice(),
    turnScore: 0,
    phase: 'turnStart',
    winner: null,
    rollId: 0,
  };
}

function freshDice(): Die[] {
  return Array.from({ length: 6 }, (_, i) => ({
    id: i,
    value: 1 as Face,
    kept: false,
    selected: false,
  }));
}

export function randomFaces(n: number, rng: () => number = Math.random): Face[] {
  return Array.from({ length: n }, () => (Math.floor(rng() * 6) + 1) as Face);
}

export function selectedFaces(state: GameState): Face[] {
  return state.dice.filter((d) => d.selected && !d.kept).map((d) => d.value);
}

export function availableFaces(state: GameState): Face[] {
  return state.dice.filter((d) => !d.kept).map((d) => d.value);
}

/** Score of the current tap-selection; null if invalid/empty. */
export function selectionScore(state: GameState): number | null {
  return scoreSelection(selectedFaces(state));
}

/** Dice that will be rerolled if the player rolls now (after committing selection). */
export function rollableCount(state: GameState): number {
  const remaining = state.dice.filter((d) => !d.kept && !d.selected).length;
  return remaining === 0 ? 6 : remaining; // hot dice: all scored, roll all 6 again
}

export function canAct(state: GameState): boolean {
  return state.phase === 'selecting' && selectionScore(state) !== null;
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'NEW_GAME':
      return newGame(action.names, action.target, action.starter);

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
      const farkle = !hasAnyScore(availableFaces(state));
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
      const players = state.players.map((p, i) =>
        i === state.current ? { ...p, score: p.score + gained } : p,
      ) as GameState['players'];

      if (players[state.current].score >= state.target) {
        return { ...state, players, turnScore: 0, phase: 'gameOver', winner: state.current };
      }
      return {
        ...state,
        players,
        current: other(state.current),
        dice: freshDice(),
        turnScore: 0,
        phase: 'turnStart',
      };
    }

    case 'PASS': {
      if (state.phase !== 'farkle') return state;
      return {
        ...state,
        current: other(state.current),
        dice: freshDice(),
        turnScore: 0,
        phase: 'turnStart',
      };
    }

    default:
      return state;
  }
}

function other(p: 0 | 1): 0 | 1 {
  return p === 0 ? 1 : 0;
}
