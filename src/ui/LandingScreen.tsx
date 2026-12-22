import { useEffect, useMemo, useRef, useState } from 'react';
import { preloadCats, randomCat } from './cats';

interface Props {
  onDone: () => void;
}

const COUNTDOWN = ['3…', '2…', '1…', 'play!'];
const SURPRISE_MS = 1800;
const TICK_MS = 850;
// ignore taps right after the intro starts, so the opening tap can't also skip it
const SKIP_GRACE_MS = 400;

export function LandingScreen({ onDone }: Props) {
  const [phase, setPhase] = useState<'idle' | 'surprise'>('idle');
  const [tick, setTick] = useState(-1); // -1 = "Surprise Szotyi", 0..3 = countdown
  const cat = useMemo(() => randomCat(), []);
  const startedAt = useRef(0);

  useEffect(() => {
    preloadCats();
  }, []);

  useEffect(() => {
    if (phase !== 'surprise') return;
    if (tick === -1) {
      const t = setTimeout(() => setTick(0), SURPRISE_MS);
      return () => clearTimeout(t);
    }
    if (tick < COUNTDOWN.length) {
      const t = setTimeout(() => {
        if (tick === COUNTDOWN.length - 1) onDone();
        else setTick(tick + 1);
      }, TICK_MS);
      return () => clearTimeout(t);
    }
  }, [phase, tick, onDone]);

  const begin = () => {
    startedAt.current = performance.now();
    setPhase('surprise');
  };

  const skip = () => {
    if (performance.now() - startedAt.current >= SKIP_GRACE_MS) onDone();
  };

  if (phase === 'idle') {
    return (
      <div className="landing" onPointerDown={begin}>
        <img className="landing-photo" src="/landing.jpg" alt="" draggable={false} />
        <div className="landing-veil" />
        <div className="landing-content">
          <h1 className="landing-title">Farkle for Babe</h1>
          <p className="landing-tap">tap anywhere to begin</p>
        </div>
      </div>
    );
  }

  return (
    <div className="landing landing-surprise" onPointerDown={skip}>
      <img className="landing-photo szotyi-photo" src={cat} alt="" draggable={false} />
      <div className="landing-veil" />
      <div className="landing-content">
        {tick === -1 ? (
          <h1 className="surprise-text">
            Surprise<br />Szotyi
          </h1>
        ) : (
          <div key={tick} className="countdown-text">
            {COUNTDOWN[tick]}
          </div>
        )}
      </div>
      <p className="skip-hint">tap to skip</p>
    </div>
  );
}
