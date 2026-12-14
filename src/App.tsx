import { useReducer, useState } from 'react';
import { newGame, reducer } from './engine/game';
import { GameScreen } from './ui/GameScreen';
import { SetupScreen } from './ui/SetupScreen';

export default function App() {
  const [started, setStarted] = useState(false);
  const [state, dispatch] = useReducer(reducer, newGame(['Henry', 'Hans'], 4000));

  if (!started) {
    return (
      <SetupScreen
        onStart={(names, target) => {
          dispatch({ type: 'NEW_GAME', names, target });
          setStarted(true);
        }}
      />
    );
  }

  return <GameScreen state={state} dispatch={dispatch} onNewGame={() => setStarted(false)} />;
}
