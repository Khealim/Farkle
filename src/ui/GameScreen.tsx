import { useEffect, useMemo, type Dispatch } from 'react';
import type { Action, GameState } from '../engine/types';
import { canAct, randomFaces, rollableCount, selectionScore } from '../engine/game';
import { bestPossible } from '../engine/scoring';
import { DiceTray } from '../three/DiceTray';
import { randomCat } from './cats';

interface Props {
  state: GameState;
  dispatch: Dispatch<Action>;
  onNewGame: () => void;
}

const REVEAL_MS = 1450;

export function GameScreen({ state, dispatch, onNewGame }: Props) {
  const { players, current, phase, turnScore, target } = state;
  const selScore = selectionScore(state);
  const actionable = canAct(state);
  // one cat per roll, so each farkle gets a fresh Szotyi
  const farkleCat = useMemo(() => randomCat(), [state.rollId]);

  useEffect(() => {
    if (phase !== 'rolling') return;
    const t = setTimeout(() => dispatch({ type: 'REVEAL' }), REVEAL_MS);
    return () => clearTimeout(t);
  }, [phase, state.rollId, dispatch]);

  const roll = () => {
    const n =
      phase === 'turnStart' ? 6 : rollableCount(state);
    dispatch({ type: 'ROLL', values: randomFaces(n) });
  };

  const openFaces = state.dice.filter((d) => !d.kept).map((d) => d.value);
  const maxOnTable = phase === 'selecting' ? bestPossible(openFaces) : 0;

  return (
    <div className="game">
      <header className="scoreboard">
        {players.map((p, i) => (
          <div key={i} className={`player-card ${i === current && phase !== 'gameOver' ? 'player-active' : ''}`}>
            <div className="player-name">{p.name}</div>
            <div className="player-score">{p.score}</div>
          </div>
        ))}
        <div className="target-badge">to {target}</div>
      </header>

      <div className="tray">
        <DiceTray
          dice={state.dice}
          rolling={phase === 'rolling'}
          rollId={state.rollId}
          onTap={(id) => phase === 'selecting' && dispatch({ type: 'TOGGLE', id })}
        />
      </div>

      <footer className="controls">
        <div className="turn-info">
          <span className="turn-label">{players[current].name}&rsquo;s turn</span>
          <span className="turn-score">
            turn: <b>{turnScore + (selScore ?? 0)}</b>
            {phase === 'selecting' && (
              <em className="sel-score">
                {selScore !== null ? ` (+${selScore})` : ' — pick scoring dice'}
              </em>
            )}
          </span>
        </div>

        {phase === 'turnStart' && (
          <button className="btn btn-primary btn-wide" onClick={roll}>
            🎲 Roll the dice
          </button>
        )}

        {phase === 'rolling' && <div className="rolling-hint">Rolling&hellip;</div>}

        {phase === 'selecting' && (
          <div className="btn-row">
            <button className="btn" disabled={!actionable} onClick={roll}>
              Roll {rollableCount(state)}
            </button>
            <button className="btn btn-primary" disabled={!actionable} onClick={() => dispatch({ type: 'BANK' })}>
              Bank {actionable ? turnScore + (selScore ?? 0) : ''}
            </button>
          </div>
        )}

        {phase === 'selecting' && selScore === null && maxOnTable > 0 && (
          <div className="hint">Best available on the table: {maxOnTable}</div>
        )}
      </footer>

      {phase === 'farkle' && (
        <div className="overlay">
          <div className="overlay-card">
            <img className="farkle-cat" src={farkleCat} alt="Szotyi judges you" />
            <div className="farkle-text">FARKLE!</div>
            <p>
              {players[current].name} loses {turnScore > 0 ? `${turnScore} points` : 'the turn'}.
            </p>
            <button className="btn btn-primary" onClick={() => dispatch({ type: 'PASS' })}>
              Pass the dice
            </button>
          </div>
        </div>
      )}

      {phase === 'gameOver' && state.winner !== null && (
        <div className="overlay">
          <div className="overlay-card">
            <div className="win-text">🏆 {players[state.winner].name} wins!</div>
            <p>
              {players[state.winner].score} &ndash; {players[state.winner === 0 ? 1 : 0].score}
            </p>
            <button className="btn btn-primary" onClick={onNewGame}>
              Play again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
