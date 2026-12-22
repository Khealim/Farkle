import { useState } from 'react';
import type { Fame } from '../engine/fame';
import { farkleRate, type PlayerStats, type Stats } from '../engine/stats';
import { HoldButton } from './HoldButton';

interface Props {
  stats: Stats;
  fame: Fame;
  onBack: () => void;
  onReset: () => void;
}

type Tab = 'fame' | 'shame';

const MEDALS = ['🥇', '🥈', '🥉', '4', '5'];
const pct = (x: number) => `${Math.round(x * 100)}%`;
const day = (at: number) =>
  new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export function StatsScreen({ stats, fame, onBack, onReset }: Props) {
  const [tab, setTab] = useState<Tab>('fame');
  const players = Object.values(stats).sort(
    (a, b) => b.gamesWon - a.gamesWon || b.matchesWon - a.matchesWon,
  );
  const hasAnything = players.length > 0 || fame.topTurns.length > 0;

  return (
    <div className="stats">
      <h1 className="stats-title">The Halls</h1>

      <div className="stats-tabs">
        <button className={`chip ${tab === 'fame' ? 'chip-active' : ''}`} onClick={() => setTab('fame')}>
          🏆 Hall of Fame
        </button>
        <button className={`chip ${tab === 'shame' ? 'chip-active' : ''}`} onClick={() => setTab('shame')}>
          🐈 Shame &amp; Records
        </button>
      </div>

      {!hasAnything ? (
        <p className="stats-empty">No games played yet. Go roll some dice!</p>
      ) : tab === 'fame' ? (
        <FameTab stats={stats} fame={fame} players={players} />
      ) : (
        <ShameTab players={players} />
      )}

      <div className="stats-actions">
        <button className="btn btn-primary" onClick={onBack}>
          Back
        </button>
        {hasAnything && (
          <HoldButton
            label="Hold to reset all"
            className="btn-quiet btn-danger"
            holdMs={1500}
            onConfirm={onReset}
          />
        )}
      </div>
    </div>
  );
}

function FameTab({
  fame,
  players,
}: {
  stats: Stats;
  fame: Fame;
  players: PlayerStats[];
}) {
  const { topTurns, biggestWin, closestWin } = fame;
  const feats = players.filter(
    (p) => p.bestWinStreak > 0 || p.bestMatchStreak > 0 || p.hotDice > 0 || p.blessingsUsed > 0,
  );

  return (
    <>
      <section className="stats-section fame">
        <h2>🏆 Best turns</h2>
        {topTurns.length === 0 ? (
          <p className="stats-empty">Bank a turn to claim a place here.</p>
        ) : (
          <ol className="fame-list">
            {topTurns.map((t, i) => (
              <li key={`${t.at}-${i}`}>
                <span className="fame-medal">{MEDALS[i]}</span>
                <span className="fame-name">
                  {t.name}
                  <small>{day(t.at)}</small>
                </span>
                <span className="fame-points">{t.points}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="stats-section fame">
        <h2>🔥 Streaks &amp; feats</h2>
        {feats.length === 0 ? (
          <p className="stats-empty">Win a game or roll hot dice to start a streak.</p>
        ) : (
          <table className="stats-table">
            <thead>
              <tr>
                <th></th>
                <th>Win streak</th>
                <th>Match run</th>
                <th>🎲 Hot</th>
                <th>🐾</th>
              </tr>
            </thead>
            <tbody>
              {feats.map((p) => (
                <tr key={p.name}>
                  <td>{p.name}</td>
                  <td>
                    {p.bestWinStreak}
                    <small className="now"> now {p.winStreak}</small>
                  </td>
                  <td>
                    {p.bestMatchStreak}
                    <small className="now"> now {p.matchStreak}</small>
                  </td>
                  <td>{p.hotDice}</td>
                  <td>{p.blessingsUsed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="stats-note">Streaks show the best run, with the current one in grey.</p>
      </section>

      <section className="stats-section fame">
        <h2>⚔️ Epic games</h2>
        {!biggestWin && !closestWin ? (
          <p className="stats-empty">Finish a game to set the first records.</p>
        ) : (
          <div className="epic">
            {biggestWin && (
              <p>
                <b>Biggest win</b>
                <span>
                  {biggestWin.winner} beat {biggestWin.loser}{' '}
                  <em>
                    {biggestWin.winnerScore}&ndash;{biggestWin.loserScore}
                  </em>{' '}
                  <small>({biggestWin.margin} ahead &middot; {day(biggestWin.at)})</small>
                </span>
              </p>
            )}
            {closestWin && (
              <p>
                <b>Closest game</b>
                <span>
                  {closestWin.winner} edged {closestWin.loser}{' '}
                  <em>
                    {closestWin.winnerScore}&ndash;{closestWin.loserScore}
                  </em>{' '}
                  <small>({closestWin.margin} ahead &middot; {day(closestWin.at)})</small>
                </span>
              </p>
            )}
          </div>
        )}
      </section>
    </>
  );
}

function ShameTab({ players }: { players: PlayerStats[] }) {
  const shame = [...players].filter((p) => p.farkles > 0).sort((a, b) => b.farkles - a.farkles);
  const worst = [...players].sort((a, b) => b.biggestFarkleLoss - a.biggestFarkleLoss)[0];
  const luckless = [...players]
    .filter((p) => p.banks + p.farkles >= 5)
    .sort((a, b) => farkleRate(b) - farkleRate(a))[0];
  const coldest = [...players].sort((a, b) => b.bestFarkleStreak - a.bestFarkleStreak)[0];

  return (
    <>
      <section className="stats-section">
        <h2>Records</h2>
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
                Costliest farkle: <b>{worst.name}</b>, who lost <b>{worst.biggestFarkleLoss}</b>{' '}
                points in one turn.
              </p>
            )}
            {luckless && (
              <p className="shame-fact">
                Farkle-proneness: <b>{luckless.name}</b> busts {pct(farkleRate(luckless))} of their
                turns.
              </p>
            )}
            {coldest && coldest.bestFarkleStreak >= 2 && (
              <p className="shame-fact">
                Coldest streak: <b>{coldest.name}</b> farkled <b>{coldest.bestFarkleStreak}</b>{' '}
                turns in a row.
              </p>
            )}
          </>
        )}
      </section>
    </>
  );
}
