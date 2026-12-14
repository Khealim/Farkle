import { useReducer, useState } from 'react';
import { newGame, reducer } from './engine/game';
import { GameScreen } from './ui/GameScreen';
import { LandingScreen } from './ui/LandingScreen';
import { SetupScreen } from './ui/SetupScreen';

type Stage = 'landing' | 'setup' | 'game';

export default function App() {
  const [stage, setStage] = useState<Stage>('landing');
  const [state, dispatch] = useReducer(reducer, newGame(['Tomi', 'Évi'], 4000));

  if (stage === 'landing') {
    return <LandingScreen onDone={() => setStage('setup')} />;
  }

  if (stage === 'setup') {
    return (
      <SetupScreen
        onStart={(names, target) => {
          dispatch({ type: 'NEW_GAME', names, target });
          setStage('game');
        }}
      />
    );
  }

  return <GameScreen state={state} dispatch={dispatch} onNewGame={() => setStage('setup')} />;
}
