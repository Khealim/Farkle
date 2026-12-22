import { useState } from 'react';
import type { BestOf } from '../engine/match';
import { ScoringTable } from './Rules';
import type { Hand } from './settings';

interface Props {
  initial: { names: [string, string]; target: number; bestOf: BestOf };
  hand: Hand;
  onHandChange: (hand: Hand) => void;
  onStart: (names: [string, string], target: number, bestOf: BestOf) => void;
  onStats: () => void;
}

const TARGETS = [1000, 2000, 4000, 8000];
const MODES: { value: BestOf; label: string }[] = [
  { value: 1, label: 'Single game' },
  { value: 3, label: 'Best of 3' },
  { value: 5, label: 'Best of 5' },
];

export function SetupScreen({ initial, hand, onHandChange, onStart, onStats }: Props) {
  const [p1, setP1] = useState(initial.names[0]);
  const [p2, setP2] = useState(initial.names[1]);
  const [target, setTarget] = useState(initial.target);
  const [bestOf, setBestOf] = useState<BestOf>(initial.bestOf);

  return (
    <div className="setup">
      <h1 className="title">Farkle</h1>
      <p className="subtitle">A dice game of fortune, Bohemia 1403</p>

      <label className="field">
        <span>Player 1</span>
        <input value={p1} onChange={(e) => setP1(e.target.value)} maxLength={14} />
      </label>
      <label className="field">
        <span>Player 2</span>
        <input value={p2} onChange={(e) => setP2(e.target.value)} maxLength={14} />
      </label>

      <div className="field">
        <span>Play to</span>
        <div className="targets">
          {TARGETS.map((t) => (
            <button
              key={t}
              className={`chip ${t === target ? 'chip-active' : ''}`}
              onClick={() => setTarget(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span>Match</span>
        <div className="targets">
          {MODES.map((m) => (
            <button
              key={m.value}
              className={`chip ${m.value === bestOf ? 'chip-active' : ''}`}
              onClick={() => setBestOf(m.value)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span>Your hand</span>
        <div className="targets">
          {(['left', 'right'] as const).map((h) => (
            <button
              key={h}
              className={`chip ${h === hand ? 'chip-active' : ''}`}
              onClick={() => onHandChange(h)}
            >
              {h === 'left' ? '🫲 Left' : 'Right 🫱'}
            </button>
          ))}
        </div>
      </div>

      <button
        className="btn btn-primary"
        onClick={() =>
          onStart([p1.trim() || 'Player 1', p2.trim() || 'Player 2'], target, bestOf)
        }
      >
        Begin the game
      </button>

      <button className="btn btn-quiet" onClick={onStats}>
        Stats &amp; Hall of Shame
      </button>

      <details className="rules">
        <summary>Scoring</summary>
        <ScoringTable />
      </details>
    </div>
  );
}
