import { useEffect, useMemo, useState, type CSSProperties, type Dispatch } from 'react';
import type { Action, GameState } from '../engine/types';
import { canAct, canBless, canFlip, rollableCount, selectionScore } from '../engine/game';
import { matchWinner, recordGameWin, winsNeeded, type Match } from '../engine/match';
import { SPECIALS, rollValues } from '../engine/specials';
import { isSzotyi } from '../engine/szotyi';
import { DiceTray } from '../three/DiceTray';
import { SZOTYI_WINS, randomCat, randomHerPhoto } from './cats';
import { HoldButton } from './HoldButton';
import { RulesModal } from './Rules';
import { useEffectiveLayout, useSettings } from './SettingsContext';
import type { Layout } from './settings';

const NEXT_LAYOUT: Record<Layout, Layout> = { auto: 'portrait', portrait: 'landscape', landscape: 'auto' };
const LAYOUT_ICON: Record<Layout, string> = { auto: 'A', portrait: '▯', landscape: '▭' };
const LAYOUT_NAME: Record<Layout, string> = { auto: 'Auto', portrait: 'Portrait', landscape: 'Landscape' };

interface Props {
  state: GameState;
  dispatch: Dispatch<Action>;
  match: Match;
  /** Called after a non-final game ends; the parent records the win and moves on. */
  onContinue: () => void;
  onRematch: () => void;
  onSetup: () => void;
  onStats: () => void;
}

const REVEAL_MS = 1450;
const FORGIVE_MS = 1900;

function Badges({ state, i, onOpen }: { state: GameState; i: 0 | 1; onOpen: () => void }) {
  const kind = state.specials[i];
  return (
    <div className="badges">
      <button
        className={`badge ${state.blessings[i] ? 'badge-on' : 'badge-off'}`}
        aria-label={`Szotyi's Blessing: ${state.blessings[i] ? 'available' : 'used'}`}
        onClick={onOpen}
      >
        🐾
      </button>
      {kind && (
        <button
          className="badge badge-die"
          style={{ '--tint': SPECIALS[kind].tint } as CSSProperties}
          aria-label={SPECIALS[kind].name}
          onClick={onOpen}
        >
          {SPECIALS[kind].icon}
        </button>
      )}
    </div>
  );
}

export function GameScreen({
  state,
  dispatch,
  match,
  onContinue,
  onRematch,
  onSetup,
  onStats,
}: Props) {
  const { players, current, phase, target, fun } = state;
  const { layout, theme, update } = useSettings();
  const effectiveLayout = useEffectiveLayout();
  const actionable = canAct(state);
  const selScore = phase === 'selecting' ? selectionScore(state) : null;
  const showPot =
    (phase === 'rolling' || phase === 'selecting') && (state.turnScore > 0 || selScore !== null);
  const isMatch = match.bestOf > 1;
  const need = winsNeeded(match.bestOf);
  const [showRules, setShowRules] = useState(false);
  const [dismissedSzotyi, setDismissedSzotyi] = useState(-1);
  const [forgiveCat, setForgiveCat] = useState<string | null>(null);
  // one cat per roll, so each farkle gets a fresh Szotyi
  const farkleCat = useMemo(() => randomCat(), [state.rollId]);
  const herPhoto = useMemo(() => randomHerPhoto(), []);

  const mySpecial = state.specials[current];
  const inPlay = state.specials.filter((s): s is NonNullable<typeof s> => s !== null);
  const blessable = canBless(state);
  const flippable = canFlip(state);
  const phoenixSaves =
    phase === 'farkle' &&
    state.dice.some((d) => d.special === 'phoenix' && d.kept) &&
    state.turnScore >= 100;

  useEffect(() => {
    if (phase !== 'rolling') return;
    const t = setTimeout(() => dispatch({ type: 'REVEAL' }), REVEAL_MS);
    return () => clearTimeout(t);
  }, [phase, state.rollId, dispatch]);

  useEffect(() => {
    if (!forgiveCat) return;
    const t = setTimeout(() => setForgiveCat(null), FORGIVE_MS);
    return () => clearTimeout(t);
  }, [forgiveCat]);

  const roll = () => {
    dispatch({ type: 'ROLL', values: rollValues(state) });
  };

  const bless = () => {
    setForgiveCat(farkleCat);
    dispatch({ type: 'BLESS', values: rollValues(state) });
  };

  const showSzotyiWins =
    phase === 'selecting' &&
    isSzotyi(players[current].name) &&
    state.dice.every((d) => d.selected && !d.kept && d.value === 1) &&
    dismissedSzotyi !== state.rollId;

  // Preview of the match after this game, for the game-over card.
  const after = phase === 'gameOver' && state.winner !== null ? recordGameWin(match, state.winner) : null;
  const matchOver = after ? matchWinner(after) !== null : false;

  // The same controls are mirrored on both sides of the screen, so either player can use them.
  // Roll is always the bottom button; Bank sits above it and needs a press-and-hold.
  const renderStack = (side: 'left' | 'right') => (
    <div key={side} className={`btn-stack btn-stack-${side}`}>
      {phase === 'selecting' && (
        <HoldButton
          label="Hold to Bank"
          className="btn-primary btn-bank"
          disabled={!actionable}
          onConfirm={() => dispatch({ type: 'BANK' })}
        />
      )}
      {phase === 'turnStart' && (
        <button className="btn btn-primary btn-roll" onClick={roll}>
          🎲 Roll the dice
        </button>
      )}
      {phase === 'rolling' && (
        <button className="btn btn-roll" disabled>
          Rolling&hellip;
        </button>
      )}
      {phase === 'selecting' && (
        <button className="btn btn-roll" disabled={!actionable} onClick={roll}>
          Roll {rollableCount(state)}
        </button>
      )}
    </div>
  );
  const showButtons = phase === 'turnStart' || phase === 'rolling' || phase === 'selecting';

  return (
    <div className={`game layout-${effectiveLayout} theme-${theme}`}>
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
            {fun && <Badges state={state} i={i as 0 | 1} onOpen={() => setShowRules(true)} />}
          </div>
        ))}
        <div className="target-badge">
          {isMatch ? `Game ${match.gamesPlayed + 1} · ` : ''}to {target}
        </div>
      </header>

      <div className="tray">
        <DiceTray
          dice={state.dice}
          theme={theme}
          rolling={phase === 'rolling'}
          rollId={state.rollId}
          onTap={(id) => phase === 'selecting' && dispatch({ type: 'TOGGLE', id })}
        />
        {showPot && (
          <div className="turn-pot" aria-live="polite">
            <div className="pot-cell">
              <span className="pot-label">Set aside</span>
              <span className="pot-value" key={`a${state.turnScore}`}>
                {state.turnScore}
              </span>
            </div>
            {selScore !== null && (
              <div className="pot-cell pot-potential">
                <span className="pot-label">Potential +{selScore}</span>
                <span className="pot-value" key={`p${state.turnScore + selScore}`}>
                  {state.turnScore + selScore}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <footer className="controls">
        <div className="turn-info">
          <span className="turn-label">{players[current].name}&rsquo;s turn</span>
          {fun && mySpecial && (
            <span
              className="die-chip"
              style={{ '--tint': SPECIALS[mySpecial].tint } as CSSProperties}
            >
              {SPECIALS[mySpecial].icon} {SPECIALS[mySpecial].name}
            </span>
          )}
          {phase === 'selecting' && !actionable && (
            <em className="sel-score">pick scoring dice</em>
          )}
          {phase === 'selecting' && flippable && (
            <button className="btn btn-quiet flip-btn" onClick={() => dispatch({ type: 'FLIP' })}>
              ⏳ Flip the die
            </button>
          )}
        </div>

        {showButtons && (
          <div className="btn-sides">
            {renderStack('left')}
            {renderStack('right')}
          </div>
        )}

        <div className="tools">
          <button className="tool" aria-label="Rules" title="Rules" onClick={() => setShowRules(true)}>
            ?
          </button>
          <button
            className="tool tool-layout"
            aria-label={`Layout: ${LAYOUT_NAME[layout]}. Tap to change`}
            title={`Layout: ${LAYOUT_NAME[layout]}`}
            onClick={() => update({ layout: NEXT_LAYOUT[layout] })}
          >
            {LAYOUT_ICON[layout]}
          </button>
          <button
            className="tool"
            aria-label={`Table: ${theme}. Tap to change`}
            title={`Table: ${theme}`}
            onClick={() => update({ theme: theme === 'medieval' ? 'regular' : 'medieval' })}
          >
            {theme === 'medieval' ? '🏰' : '🎲'}
          </button>
        </div>
      </footer>

      {showRules && <RulesModal onClose={() => setShowRules(false)} fun={fun} inPlay={inPlay} />}

      {showSzotyiWins && (
        <div className="overlay" onPointerDown={() => setDismissedSzotyi(state.rollId)}>
          <div className="overlay-card szotyi-wins">
            <img className="szotyi-wins-img" src={SZOTYI_WINS} alt="Szotyi, victorious" />
            <div className="win-text">Szotyi can never lose</div>
            <p className="tap-hint">tap to continue</p>
          </div>
        </div>
      )}

      {phase === 'farkle' && (
        <div className="overlay">
          <div className="overlay-card">
            <div className={`farkle-cat-wrap ${blessable ? 'blessable' : ''}`}>
              <img className="farkle-cat" src={farkleCat} alt="Szotyi judges you" />
            </div>
            <div className="farkle-text">FARKLE!</div>
            <p>
              {players[current].name} loses the turn
              {phoenixSaves ? ' — but the Phoenix saves half of it' : ''}.
            </p>
            {blessable && (
              <button className="btn btn-blessing" onClick={bless}>
                🐾 Szotyi&rsquo;s Blessing
                <small>Szotyi forgives you &mdash; roll again</small>
              </button>
            )}
            {flippable && (
              <button className="btn btn-primary" onClick={() => dispatch({ type: 'FLIP' })}>
                ⏳ Flip the Hourglass Die
              </button>
            )}
            <button
              className={blessable || flippable ? 'btn btn-dark' : 'btn btn-primary'}
              onClick={() => dispatch({ type: 'PASS' })}
            >
              Pass the dice
            </button>
          </div>
        </div>
      )}

      {forgiveCat && (
        <div className="forgive" aria-live="polite">
          <div className="forgive-rays" />
          <img className="forgive-cat" src={forgiveCat} alt="" />
          <div className="forgive-text">Szotyi forgives you</div>
        </div>
      )}

      {phase === 'gameOver' && state.winner !== null && (
        <div className="overlay">
          <div className="overlay-card">
            {matchOver && <img className="winner-photo" src={herPhoto} alt="" />}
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
            {matchOver ? (
              <div className="overlay-actions">
                <button className="btn btn-primary" onClick={onRematch}>
                  Rematch
                </button>
                <button className="btn btn-dark" onClick={onStats}>
                  Stats
                </button>
                <button className="btn btn-dark" onClick={onSetup}>
                  Change setup
                </button>
              </div>
            ) : (
              <button className="btn btn-primary" onClick={onContinue}>
                Next game
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
