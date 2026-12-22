export type Face = 1 | 2 | 3 | 4 | 5 | 6;

/** Fun-mode special dice. Each player may carry one, occupying die slot 0. */
export type SpecialKind = 'jester' | 'mirror' | 'gilded' | 'cutpurse' | 'phoenix' | 'hourglass';

export interface Die {
  id: number;
  value: Face;
  /** Set aside in a previous selection this turn (locked). */
  kept: boolean;
  /** Currently tapped by the player in this roll. */
  selected: boolean;
  special?: SpecialKind;
}

export type Phase = 'turnStart' | 'rolling' | 'selecting' | 'farkle' | 'gameOver';

export interface Player {
  name: string;
  score: number;
}

export type SpecialPair = [SpecialKind | null, SpecialKind | null];

export interface GameState {
  players: [Player, Player];
  current: 0 | 1;
  target: number;
  dice: Die[];
  /** Points locked in from earlier selections this turn (not yet banked). */
  turnScore: number;
  phase: Phase;
  winner: 0 | 1 | null;
  /** Increments every roll — lets the UI re-trigger animations. */
  rollId: number;
  fun: boolean;
  specials: SpecialPair;
  /** Szotyi's Blessing still unspent, per player (fun mode, once per game). */
  blessings: [boolean, boolean];
  /** The Hourglass die has been flipped this turn. */
  flipUsed: boolean;
}

export type Action =
  | {
      type: 'NEW_GAME';
      names: [string, string];
      target: number;
      starter?: 0 | 1;
      fun?: boolean;
      specials?: SpecialPair;
    }
  | { type: 'ROLL'; values: Face[] }
  | { type: 'REVEAL' }
  | { type: 'TOGGLE'; id: number }
  | { type: 'BANK' }
  | { type: 'PASS' }
  | { type: 'BLESS'; values: Face[] }
  | { type: 'FLIP' };
