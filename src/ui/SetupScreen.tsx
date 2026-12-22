import { useState } from 'react';
import type { BestOf } from '../engine/match';

interface Props {
  onStart: (names: [string, string], target: number, bestOf: BestOf) => void;
}

const TARGETS = [1000, 2000, 4000, 8000];
const MODES: { value: BestOf; label: string }[] = [
  { value: 1, label: 'Single game' },
  { value: 3, label: 'Best of 3' },
  { value: 5, label: 'Best of 5' },
];

export function SetupScreen({ onStart }: Props) {
  const [p1, setP1] = useState('Tomi');
  const [p2, setP2] = useState('Évi');
  const [target, setTarget] = useState(4000);
  const [bestOf, setBestOf] = useState<BestOf>(3);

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

      <button
        className="btn btn-primary"
        onClick={() =>
          onStart([p1.trim() || 'Player 1', p2.trim() || 'Player 2'], target, bestOf)
        }
      >
        Begin the game
      </button>

      <details className="rules">
        <summary>Scoring</summary>
        <table>
          <tbody>
            <tr><td>Single 1 / 5</td><td>100 / 50</td></tr>
            <tr><td>Three 1s</td><td>1000</td></tr>
            <tr><td>Three of a kind</td><td>face × 100</td></tr>
            <tr><td>4 / 5 / 6 of a kind</td><td>2× / 4× / 8× the triple</td></tr>
            <tr><td>Straight 1–5 / 2–6</td><td>500 / 750</td></tr>
            <tr><td>Full straight 1–6</td><td>1500</td></tr>
          </tbody>
        </table>
      </details>
    </div>
  );
}
