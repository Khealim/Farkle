import { useMemo, useState, type CSSProperties } from 'react';
import { SPECIALS, drawOffers } from '../engine/specials';
import type { SpecialKind } from '../engine/types';

interface Props {
  names: [string, string];
  onDone: (specials: [SpecialKind, SpecialKind]) => void;
}

export function DieCard({
  kind,
  onPick,
  compact = false,
}: {
  kind: SpecialKind;
  onPick?: () => void;
  compact?: boolean;
}) {
  const info = SPECIALS[kind];
  const body = (
    <>
      <span className="die-card-icon">{info.icon}</span>
      <span className="die-card-name">{info.name}</span>
      <span className="die-card-tag">{info.tagline}</span>
      {!compact && <span className="die-card-rule">{info.rule}</span>}
    </>
  );
  const style = { '--tint': info.tint } as CSSProperties;
  return onPick ? (
    <button className="die-card" style={style} onClick={onPick}>
      {body}
    </button>
  ) : (
    <div className={`die-card ${compact ? 'die-card-compact' : ''}`} style={style}>
      {body}
    </div>
  );
}

export function DraftScreen({ names, onDone }: Props) {
  const offers = useMemo(() => [drawOffers(3), drawOffers(3)] as const, []);
  const [picks, setPicks] = useState<SpecialKind[]>([]);
  const chooser = picks.length;

  if (chooser === 2) {
    return (
      <div className="draft">
        <h2 className="starter-title">Dice chosen</h2>
        <div className="draft-reveal">
          {([0, 1] as const).map((i) => (
            <div key={i} className="draft-reveal-col">
              <div className="starter-name">{names[i]}</div>
              <DieCard kind={picks[i]} compact />
            </div>
          ))}
        </div>
        <button className="btn btn-primary" onClick={() => onDone([picks[0], picks[1]])}>
          Let the game begin
        </button>
      </div>
    );
  }

  return (
    <div className="draft">
      <h2 className="starter-title">The dice draft</h2>
      <p className="starter-sub">
        <b>{names[chooser]}</b>, choose your die for this game
      </p>
      <div className="draft-cards" key={chooser}>
        {offers[chooser].map((kind) => (
          <DieCard key={kind} kind={kind} onPick={() => setPicks((p) => [...p, kind])} />
        ))}
      </div>
    </div>
  );
}
