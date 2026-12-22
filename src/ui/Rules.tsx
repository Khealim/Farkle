export function ScoringTable() {
  return (
    <table>
      <tbody>
        <tr><td>Single 1 / 5</td><td>100 / 50</td></tr>
        <tr><td>Three 1s</td><td>1000</td></tr>
        <tr><td>Three of a kind</td><td>face × 100</td></tr>
        <tr><td>4 / 5 / 6 of a kind</td><td>2× / 4× / 8× the triple</td></tr>
        <tr><td>Straight 1–5 / 2–6</td><td>500 / 750</td></tr>
        <tr><td>Full straight 1–6</td><td>1500</td></tr>
      </tbody>
    </table>
  );
}

export function RulesModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="overlay" onPointerDown={onClose}>
      <div className="overlay-card rules-card" onPointerDown={(e) => e.stopPropagation()}>
        <h2 className="rules-title">The rules</h2>
        <ul className="rules-list">
          <li>Roll, then set aside at least one scoring die or combination.</li>
          <li>Roll the rest, or hold <b>Bank</b> to keep your turn&rsquo;s points.</li>
          <li>No scoring dice on a roll? <b>Farkle</b> &mdash; the whole turn is lost.</li>
          <li>All six dice scoring? <b>Hot dice</b> &mdash; roll all six again.</li>
          <li>Reach the target to win the game. Bo3 / Bo5 are won by taking most games.</li>
        </ul>
        <div className="rules-table">
          <ScoringTable />
        </div>
        <button className="btn btn-primary" onClick={onClose}>
          Back to the game
        </button>
      </div>
    </div>
  );
}
