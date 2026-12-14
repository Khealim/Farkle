import { useState } from 'react';

interface Props {
  onStart: (names: [string, string], target: number) => void;
}

const TARGETS = [1000, 2000, 4000, 8000];

export function SetupScreen({ onStart }: Props) {
  const [p1, setP1] = useState('Henry');
  const [p2, setP2] = useState('Hans');
  const [target, setTarget] = useState(4000);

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

      <button
        className="btn btn-primary"
        onClick={() => onStart([p1.trim() || 'Player 1', p2.trim() || 'Player 2'], target)}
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
