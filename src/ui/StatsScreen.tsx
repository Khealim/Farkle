import { farkleRate, type PlayerStats, type Stats } from '../engine/stats';

interface Props {
  stats: Stats;
  onBack: () => void;
  onReset: () => void;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function StatsScreen({ stats, onBack, onReset }: Props) {
  const players = Object.values(stats).sort(
    (a, b) => b.gamesWon - a.gamesWon || b.matchesWon - a.matchesWon,
  );
  const shame = [...players].filter((p) => p.farkles > 0).sort((a, b) => b.farkles - a.farkles);
  const worst = [...players].sort((a, b) => b.biggestFarkleLoss - a.biggestFarkleLoss)[0];
  const luckless = [...players]
    .filter((p) => p.banks + p.farkles >= 5)
    .sort((a, b) => farkleRate(b) - farkleRate(a))[0];

  const confirmReset = () => {
    if (window.confirm('Erase all saved stats on this device?')) onReset();
  };

  return (
    <div className="stats">
      <h1 className="stats-title">Hall of Records</h1>

      {players.length === 0 ? (
        <p className="stats-empty">No games played yet. Go roll some dice!</p>
      ) : (
        <>
          <section className="stats-section">
            <h2>Records</h2>
            <PlayerTable players={players} />
          </section>

          <section className="stats-section shame">
            <h2>🐈 Hall of Shame</h2>
            {shame.length === 0 ? (
              <p className="stats-empty">Nobody has farkled yet. Suspicious.</p>
            ) : (
              <>
                <ol className="shame-list">
                  {shame.map((p, i) => (
                    <li key={p.name}>
                      <span className="shame-rank">{i + 1}</span>
                      <span className="shame-name">{p.name}</span>
                      <span className="shame-count">
                        {p.farkles} farkle{p.farkles === 1 ? '' : 's'}
                      </span>
                    </li>
                  ))}
                </ol>
                {worst && worst.biggestFarkleLoss > 0 && (
                  <p className="shame-fact">
                    Costliest farkle: <b>{worst.name}</b>, who lost{' '}
                    <b>{worst.biggestFarkleLoss}</b> points in one turn.
                  </p>
                )}
                {luckless && (
                  <p className="shame-fact">
                    Farkle-proneness: <b>{luckless.name}</b> busts {pct(farkleRate(luckless))} of
                    their turns.
                  </p>
                )}
              </>
            )}
          </section>
        </>
      )}

      <div className="stats-actions">
        <button className="btn btn-primary" onClick={onBack}>
          Back
        </button>
        {players.length > 0 && (
          <button className="btn btn-quiet" onClick={confirmReset}>
            Reset stats
          </button>
        )}
      </div>
    </div>
  );
}

function PlayerTable({ players }: { players: PlayerStats[] }) {
  return (
    <table className="stats-table">
      <thead>
        <tr>
          <th></th>
          <th>Games</th>
          <th>Matches</th>
          <th>Best turn</th>
        </tr>
      </thead>
      <tbody>
        {players.map((p) => (
          <tr key={p.name}>
            <td>{p.name}</td>
            <td>
              {p.gamesWon}/{p.gamesPlayed}
            </td>
            <td>
              {p.matchesWon}/{p.matchesPlayed}
            </td>
            <td>{p.biggestTurn}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
