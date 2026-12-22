import { useReducer, useState } from 'react';
import { newGame, reducer } from './engine/game';
import {
  alternatingStarter,
  isDecider,
  matchWinner,
  newMatch,
  recordGameWin,
  type BestOf,
  type Match,
  type PlayerIndex,
} from './engine/match';
import { GameScreen } from './ui/GameScreen';
import { LandingScreen } from './ui/LandingScreen';
import { SetupScreen } from './ui/SetupScreen';
import { StarterRoll } from './ui/StarterRoll';

type Stage = 'landing' | 'setup' | 'starterRoll' | 'game';

export default function App() {
  const [stage, setStage] = useState<Stage>('landing');
  const [match, setMatch] = useState<Match>(() => newMatch(['Tomi', 'Évi'], 4000, 3));
  const [state, dispatch] = useReducer(reducer, newGame(['Tomi', 'Évi'], 4000));

  const startGame = (m: Match, starter: PlayerIndex) => {
    dispatch({ type: 'NEW_GAME', names: m.names, target: m.target, starter });
    setStage('game');
  };

  const startMatch = (names: [string, string], target: number, bestOf: BestOf) => {
    const m = newMatch(names, target, bestOf);
    setMatch(m);
    startGame(m, alternatingStarter(m));
  };

  const onGameFinished = () => {
    if (state.winner === null) return;
    const next = recordGameWin(match, state.winner);
    setMatch(next);
    if (matchWinner(next) !== null) setStage('setup');
    else if (isDecider(next)) setStage('starterRoll');
    else startGame(next, alternatingStarter(next));
  };

  if (stage === 'landing') {
    return <LandingScreen onDone={() => setStage('setup')} />;
  }

  if (stage === 'setup') {
    return <SetupScreen onStart={startMatch} />;
  }

  if (stage === 'starterRoll') {
    return <StarterRoll names={match.names} onDone={(starter) => startGame(match, starter)} />;
  }

  return (
    <GameScreen
      key={match.gamesPlayed}
      state={state}
      dispatch={dispatch}
      match={match}
      onContinue={onGameFinished}
    />
  );
}
