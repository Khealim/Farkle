import { useState } from 'react';
import type { BestOf } from '../engine/match';
import { FunRules, ScoringTable } from './Rules';
import { useSettings } from './SettingsContext';
import type { Hand, Layout, Theme } from './settings';

interface Props {
  initial: { names: [string, string]; target: number; bestOf: BestOf };
  onStart: (names: [string, string], target: number, bestOf: BestOf, fun: boolean) => void;
  onStats: () => void;
}

const FUN: { value: 'off' | 'on'; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: '🐾 On' },
];

const TARGETS = [1000, 2000, 4000, 8000];
const MODES: { value: BestOf; label: string }[] = [
  { value: 1, label: 'Single game' },
  { value: 3, label: 'Best of 3' },
  { value: 5, label: 'Best of 5' },
];
const THEMES: { value: Theme; label: string }[] = [
  { value: 'medieval', label: '🏰 Medieval' },
  { value: 'regular', label: '🎲 Regular' },
];
const LAYOUTS: { value: Layout; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'portrait', label: 'Portrait' },
  { value: 'landscape', label: 'Landscape' },
];
const HANDS: { value: Hand; label: string }[] = [
  { value: 'left', label: '🫲 Left' },
  { value: 'right', label: 'Right 🫱' },
];

function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="targets">
      {options.map((o) => (
        <button
          key={o.value}
          className={`chip ${o.value === value ? 'chip-active' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SetupScreen({ initial, onStart, onStats }: Props) {
  const [p1, setP1] = useState(initial.names[0]);
  const [p2, setP2] = useState(initial.names[1]);
  const [target, setTarget] = useState(initial.target);
  const [bestOf, setBestOf] = useState<BestOf>(initial.bestOf);
  const { hand, layout, theme, fun, update } = useSettings();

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
        <span>Fun mode</span>
        <Chips
          options={FUN}
          value={fun ? 'on' : 'off'}
          onChange={(v) => update({ fun: v === 'on' })}
        />
        <small className="field-hint">
          {fun
            ? "Szotyi's Blessing and a special die for each player, every game."
            : 'Classic rules. Turn on for Szotyi’s Blessing and special dice.'}
        </small>
      </div>

      <div className="field">
        <span>Table</span>
        <Chips options={THEMES} value={theme} onChange={(v) => update({ theme: v })} />
      </div>

      <div className="field">
        <span>Layout</span>
        <Chips options={LAYOUTS} value={layout} onChange={(v) => update({ layout: v })} />
      </div>

      <div className="field">
        <span>Your hand</span>
        <Chips options={HANDS} value={hand} onChange={(v) => update({ hand: v })} />
      </div>

      <button
        className="btn btn-primary"
        onClick={() =>
          onStart([p1.trim() || 'Player 1', p2.trim() || 'Player 2'], target, bestOf, fun)
        }
      >
        Begin the game
      </button>

      <button className="btn btn-quiet" onClick={onStats}>
        🏆 Halls of Fame &amp; Shame
      </button>

      <details className="rules">
        <summary>Scoring</summary>
        <ScoringTable />
      </details>

      <details className="rules">
        <summary>Fun mode: Blessing &amp; dice</summary>
        <FunRules />
      </details>

      <p className="version">v{__APP_VERSION__}</p>
    </div>
  );
}
