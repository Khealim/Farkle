import { useEffect, useMemo, type Dispatch } from 'react';
import type { Action, GameState } from '../engine/types';
import { canAct, randomFaces, rollableCount } from '../engine/game';
import { matchWinner, recordGameWin, winsNeeded, type Match } from '../engine/match';
import { DiceTray } from '../three/DiceTray';
import { randomCat } from './cats';

interface Props {
  state: GameState;
  dispatch: Dispatch<Action>;
  match: Match;
  /** Called after a game ends; the parent records the win and moves on. */
  onContinue: () => void;
}

const REVEAL_MS = 1450;

export function GameScreen({ state, dispatch, match, onContinue }: Props) {
  const { players, current, phase, target } = state;
  const actionable = canAct(state);
  const isMatch = match.bestOf > 1;
  const need = winsNeeded(match.bestOf);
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

  // Preview of the match after this game, for the game-over card.
  const after = phase === 'gameOver' && state.winner !== null ? recordGameWin(match, state.winner) : null;
  const matchOver = after ? matchWinner(after) !== null : false;

  return (
    <div className="game">
      <header className="scoreboard">
        {players.map((p, i) => (
          <div key={i} className={`player-card ${i === current && phase !== 'gameOver' ? 'player-active' : ''}`}>
            <div className="player-name">{p.name}</div>
            <div className="player-score">{p.score}</div>
            {isMatch && (
              <div className="win-pips" aria-label={`${match.wins[i]} game wins`}>
                {Array.from({ length: need }, (_, k) => (
                  <span key={k} className={k < match.wins[i] ? 'win-pip win-pip-on' : 'win-pip'} />
                ))}
              </div>
            )}
          </div>
        ))}
        <div className="target-badge">
          {isMatch ? `Game ${match.gamesPlayed + 1} · ` : ''}to {target}
        </div>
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
          {phase === 'selecting' && !actionable && (
            <em className="sel-score">pick scoring dice</em>
          )}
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
              Bank
            </button>
          </div>
        )}
      </footer>

      {phase === 'farkle' && (
        <div className="overlay">
          <div className="overlay-card">
            <img className="farkle-cat" src={farkleCat} alt="Szotyi judges you" />
            <div className="farkle-text">FARKLE!</div>
            <p>{players[current].name} loses the turn.</p>
            <button className="btn btn-primary" onClick={() => dispatch({ type: 'PASS' })}>
              Pass the dice
            </button>
          </div>
        </div>
      )}

      {phase === 'gameOver' && state.winner !== null && (
        <div className="overlay">
          <div className="overlay-card">
            <div className="win-text">
              🏆 {players[state.winner].name} wins{isMatch && matchOver ? ' the match' : ''}!
            </div>
            <p>
              {players[state.winner].score} &ndash; {players[state.winner === 0 ? 1 : 0].score}
            </p>
            {isMatch && after && (
              <p className="match-score">
                {players[0].name} {after.wins[0]} &ndash; {after.wins[1]} {players[1].name}
              </p>
            )}
            <button className="btn btn-primary" onClick={onContinue}>
              {matchOver ? 'Play again' : 'Next game'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
