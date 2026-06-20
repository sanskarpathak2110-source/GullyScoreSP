import React from 'react';

export default function Scorecard({ inningsData, battingTeamName, bowlingTeamName, battingSquad, bowlingSquad }) {
  if (!inningsData) {
    return <div className="empty-state">No scorecard data available yet.</div>;
  }

  const {
    runs,
    wickets,
    overs,
    batsmenStats = [],
    bowlersStats = [],
    extras = { wide: 0, noball: 0, bye: 0, legbye: 0, total: 0 },
    fow = [],
    strikerId = null,
    nonStrikerId = null
  } = inningsData;

  // Find players who actually batted (faced balls, were dismissed, or are current striker/non-striker)
  const battedBatsmen = batsmenStats.filter(
    b => b.balls > 0 || b.out || b.id === strikerId || b.id === nonStrikerId
  );

  // Find players who did not bat
  const didNotBat = battingSquad.filter(p => !battedBatsmen.some(b => b.id === p.id));

  // Helper to calculate strike rate
  const getStrikeRate = (r, b) => (b > 0 ? ((r / b) * 100).toFixed(2) : '0.00');

  return (
    <div className="innings-scorecard" style={{ animation: 'slideUp 0.3s ease-out' }}>
      
      {/* Batting Section */}
      <div className="section-title">
        <span>{battingTeamName} Batting</span>
        <span style={{ color: 'var(--primary)', fontFamily: 'var(--font-display)' }}>
          {runs}/{wickets} <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>({overs} ov)</span>
        </span>
      </div>

      <div className="scorecard-table-wrapper">
        <table className="scorecard-table">
          <thead>
            <tr>
              <th>Batsman</th>
              <th className="num-col">R</th>
              <th className="num-col">B</th>
              <th className="num-col">4s</th>
              <th className="num-col">6s</th>
              <th className="num-col">SR</th>
            </tr>
          </thead>
          <tbody>
            {battedBatsmen.map(b => {
              const player = battingSquad.find(p => p.id === b.id);
              const pName = player ? player.name : 'Unknown Batsman';
              return (
                <React.Fragment key={b.id}>
                  <tr>
                    <td className="batsman-name-cell">
                      <div>{pName} {!b.out && <span style={{ color: 'var(--primary)' }}>*</span>}</div>
                      <div className="batsman-dismissal-cell">{b.outDesc}</div>
                    </td>
                    <td className="num-col highlight-col">{b.runs}</td>
                    <td className="num-col">{b.balls}</td>
                    <td className="num-col">{b.fours}</td>
                    <td className="num-col">{b.sixes}</td>
                    <td className="num-col">{getStrikeRate(b.runs, b.balls)}</td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>

        {/* Extras Row */}
        <div className="scorecard-extras-row">
          <span>
            Extras: <strong className="extras-total">{extras.total}</strong> 
            <span style={{ fontSize: '0.75rem', marginLeft: '6px' }}>
              (wd {extras.wide}, nb {extras.noball}, by {extras.bye})
            </span>
          </span>
        </div>
      </div>

      {/* Did Not Bat List */}
      {didNotBat.length > 0 && (
        <div style={{ marginBottom: '20px', padding: '0 4px' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '700', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
            Did Not Bat
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {didNotBat.map(p => (
              <span key={p.id} className="chip">
                {p.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Bowling Section */}
      <div className="section-title" style={{ marginTop: '24px' }}>
        <span>{bowlingTeamName} Bowling</span>
      </div>

      <div className="scorecard-table-wrapper">
        <table className="scorecard-table">
          <thead>
            <tr>
              <th>Bowler</th>
              <th className="num-col">O</th>
              <th className="num-col">M</th>
              <th className="num-col">R</th>
              <th className="num-col">W</th>
              <th className="num-col">Econ</th>
            </tr>
          </thead>
          <tbody>
            {bowlersStats.map(b => {
              const player = bowlingSquad.find(p => p.id === b.id);
              const pName = player ? player.name : 'Unknown Bowler';
              return (
                <tr key={b.id}>
                  <td className="batsman-name-cell">{pName}</td>
                  <td className="num-col">{b.overs}</td>
                  <td className="num-col">{b.maidens}</td>
                  <td className="num-col">{b.runs}</td>
                  <td className="num-col highlight-col" style={{ color: 'var(--danger)' }}>{b.wickets}</td>
                  <td className="num-col">{b.economy}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Fall of Wickets Section */}
      {fow.length > 0 && (
        <div style={{ marginTop: '20px' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: '700', textTransform: 'uppercase', display: 'block' }}>
            Fall of Wickets
          </span>
          <div className="fow-list">
            {fow.map((f, idx) => (
              <span key={idx} className="fow-item">
                <strong>{f.wicketNum}-{f.runs}</strong> ({f.playerOutName}, {f.overs} ov)
              </span>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
