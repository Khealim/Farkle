import { useEffect, useMemo, useState } from 'react';
import type { Face } from '../engine/types';
import { rollStarterDuel, type PlayerIndex } from '../engine/match';
import { randomFaces } from '../engine/game';

const PIP_CELLS: Record<Face, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function Die2D({ value, state }: { value: Face; state: 'rolling' | 'winner' | 'loser' | 'tie' }) {
  return (
    <div className={`die2d die2d-${state}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={PIP_CELLS[value].includes(i) ? 'pip' : ''} />
      ))}
    </div>
  );
}

interface Props {
  names: [string, string];
  onDone: (starter: PlayerIndex) => void;
}

const ROLL_MS = 1000;
const TIE_PAUSE_MS = 1300;

export function StarterRoll({ names, onDone }: Props) {
  const duel = useMemo(() => rollStarterDuel(), []);
  const [round, setRound] = useState(0);
  const [settled, setSettled] = useState(false);
  const [shown, setShown] = useState<Face[]>([1, 1]);

  const last = round === duel.rounds.length - 1;
  const [a, b] = duel.rounds[round];

  useEffect(() => {
    setSettled(false);
    const spin = setInterval(() => setShown(randomFaces(2)), 90);
    const stop = setTimeout(() => {
      clearInterval(spin);
      setShown([a, b]);
      setSettled(true);
    }, ROLL_MS);
    return () => {
      clearInterval(spin);
      clearTimeout(stop);
    };
  }, [round, a, b]);

  useEffect(() => {
    if (!settled || last) return;
    const t = setTimeout(() => setRound((r) => r + 1), TIE_PAUSE_MS);
    return () => clearTimeout(t);
  }, [settled, last]);

  const stateFor = (i: PlayerIndex) => {
    if (!settled) return 'rolling' as const;
    if (!last) return 'tie' as const;
    return duel.winner === i ? ('winner' as const) : ('loser' as const);
  };

  return (
    <div className="starter">
      <h2 className="starter-title">The deciding game</h2>
      <p className="starter-sub">One die each &mdash; the higher roll starts</p>

      <div className="starter-dice">
        {([0, 1] as const).map((i) => (
          <div key={i} className="starter-player">
            <div className="starter-name">{names[i]}</div>
            <Die2D value={shown[i]} state={stateFor(i)} />
          </div>
        ))}
      </div>

      <div className="starter-result">
        {settled && !last && <span className="starter-tie">Tie! Roll again&hellip;</span>}
        {settled && last && (
          <>
            <div className="starter-winner">{names[duel.winner]} starts!</div>
            <button className="btn btn-primary" onClick={() => onDone(duel.winner)}>
              Play the deciding game
            </button>
          </>
        )}
      </div>
    </div>
  );
}
