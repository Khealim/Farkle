import { useCallback, useReducer, useRef, useState } from 'react';
import { canAct, newGame, reducer, selectionScore } from './engine/game';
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
import {
  clearStats,
  loadStats,
  recordBank,
  recordFarkle,
  recordGame,
  saveStats,
  type Stats,
} from './engine/stats';
import type { Action } from './engine/types';
import { GameScreen } from './ui/GameScreen';
import { LandingScreen } from './ui/LandingScreen';
import { SetupScreen } from './ui/SetupScreen';
import { StarterRoll } from './ui/StarterRoll';
import { StatsScreen } from './ui/StatsScreen';
import { loadHand, saveHand, type Hand } from './ui/settings';

type Stage = 'landing' | 'setup' | 'starterRoll' | 'game' | 'stats';

export default function App() {
  const [stage, setStage] = useState<Stage>('landing');
  const [match, setMatch] = useState<Match>(() => newMatch(['Tomi', 'Évi'], 4000, 3));
  const [state, rawDispatch] = useReducer(reducer, newGame(['Tomi', 'Évi'], 4000));
  const [stats, setStats] = useState<Stats>(() => loadStats());
  const [hand, setHandState] = useState<Hand>(() => loadHand());

  const stateRef = useRef(state);
  stateRef.current = state;
  const statsRef = useRef(stats);
  statsRef.current = stats;

  const updateStats = (next: Stats) => {
    statsRef.current = next;
    setStats(next);
    saveStats(next);
  };

  // Stable dispatch that also records stats for banks and farkles.
  const dispatch = useCallback((action: Action) => {
    const s = stateRef.current;
    const who = s.players[s.current].name;
    if (action.type === 'BANK' && canAct(s)) {
      updateStats(recordBank(statsRef.current, who, s.turnScore + selectionScore(s)!));
    } else if (action.type === 'PASS' && s.phase === 'farkle') {
      updateStats(recordFarkle(statsRef.current, who, s.turnScore));
    }
    rawDispatch(action);
  }, []);

  const setHand = (h: Hand) => {
    setHandState(h);
    saveHand(h);
  };

  const startGame = (m: Match, starter: PlayerIndex) => {
    rawDispatch({ type: 'NEW_GAME', names: m.names, target: m.target, starter });
    setStage('game');
  };

  const startMatch = (
    names: [string, string],
    target: number,
    bestOf: BestOf,
    firstStarter: PlayerIndex = 0,
  ) => {
    const m = newMatch(names, target, bestOf, firstStarter);
    setMatch(m);
    startGame(m, alternatingStarter(m));
  };

  /** Records the finished game (and match, if it ended) and returns the updated match. */
  const finishGame = (): Match => {
    const winner = state.winner;
    if (winner === null) return match;
    const next = recordGameWin(match, winner);
    setMatch(next);
    updateStats(recordGame(statsRef.current, match.names, winner, matchWinner(next)));
    return next;
  };

  const onContinue = () => {
    const next = finishGame();
    if (isDecider(next)) setStage('starterRoll');
    else startGame(next, alternatingStarter(next));
  };

  const onRematch = () => {
    finishGame();
    // the other player gets the first start this time
    startMatch(match.names, match.target, match.bestOf, match.firstStarter === 0 ? 1 : 0);
  };

  const onSetup = () => {
    finishGame();
    setStage('setup');
  };

  const onStatsFromGame = () => {
    finishGame();
    setStage('stats');
  };

  if (stage === 'landing') {
    return <LandingScreen onDone={() => setStage('setup')} />;
  }

  if (stage === 'setup') {
    return (
      <SetupScreen
        initial={{ names: match.names, target: match.target, bestOf: match.bestOf }}
        hand={hand}
        onHandChange={setHand}
        onStart={(n, t, b) => startMatch(n, t, b)}
        onStats={() => setStage('stats')}
      />
    );
  }

  if (stage === 'stats') {
    return (
      <StatsScreen
        stats={stats}
        onBack={() => setStage('setup')}
        onReset={() => {
          clearStats();
          updateStats({});
        }}
      />
    );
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
      hand={hand}
      onHandChange={setHand}
      onContinue={onContinue}
      onRematch={onRematch}
      onSetup={onSetup}
      onStats={onStatsFromGame}
    />
  );
}
