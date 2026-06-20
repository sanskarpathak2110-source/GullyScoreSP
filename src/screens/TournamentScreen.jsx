import React, { useState, useContext, useEffect } from 'react';
import { StorageContext } from '../context/StorageContext';

export default function TournamentScreen({ 
  selectedTournamentId, 
  setSelectedTournamentId, 
  setScreen, 
  setTournamentFixture 
}) {
  const { tournaments, addTournament, deleteTournament, teams, matches } = useContext(StorageContext);

  const [isCreating, setIsCreating] = useState(false);
  const [tourName, setTourName] = useState('');
  const [selectedTeamIds, setSelectedTeamIds] = useState([]);
  const [tourOvers, setTourOvers] = useState(5);

  const [activeTournament, setActiveTournament] = useState(null);

  // Auto-open tournament if redirected with selectedTournamentId
  useEffect(() => {
    if (selectedTournamentId) {
      const tour = tournaments.find(t => t.id === selectedTournamentId);
      if (tour) {
        setActiveTournament(tour);
      }
      setSelectedTournamentId(null);
    }
  }, [selectedTournamentId, tournaments, setSelectedTournamentId]);

  // Sync active tournament state with context data
  useEffect(() => {
    if (activeTournament) {
      const updated = tournaments.find(t => t.id === activeTournament.id);
      if (updated) {
        setActiveTournament(updated);
      }
    }
  }, [tournaments]);

  const handleCreateTournament = (e) => {
    e.preventDefault();
    if (!tourName.trim()) return;
    if (selectedTeamIds.length < 3) {
      alert('A tournament requires at least 3 teams to schedule matches.');
      return;
    }

    const newTour = addTournament(tourName.trim(), selectedTeamIds, tourOvers);
    setActiveTournament(newTour);
    
    // Reset state
    setTourName('');
    setSelectedTeamIds([]);
    setIsCreating(false);
  };

  const handleToggleTeamSelection = (teamId) => {
    if (selectedTeamIds.includes(teamId)) {
      setSelectedTeamIds(selectedTeamIds.filter(id => id !== teamId));
    } else {
      setSelectedTeamIds([...selectedTeamIds, teamId]);
    }
  };

  const handlePlayFixture = (fixture) => {
    // Inject fixture details into the setup state
    setTournamentFixture({
      id: fixture.id,
      tournamentId: activeTournament.id,
      teamAId: fixture.teamAId,
      teamBId: fixture.teamBId,
      overs: activeTournament.settings?.overs || 5
    });

    setScreen('setup'); // route to match setup screen
  };

  const getTeamName = (id) => {
    const t = teams.find(team => team.id === id);
    return t ? t.name : 'Unknown Team';
  };

  const getTeamColor = (id) => {
    const t = teams.find(team => team.id === id);
    return t ? t.color : 'var(--primary)';
  };

  // Find match details in matches history list
  const getCompletedMatchDetails = (matchId) => {
    return matches.find(m => m.id === matchId || m.fixtureId === matchId);
  };

  const getPlayerName = (pId) => {
    if (!pId) return 'N/A';
    for (const t of teams) {
      const player = t.players.find(p => p.id === pId);
      if (player) return player.name;
    }
    return 'Unknown Player';
  };

  const getPOTWinner = () => {
    if (!activeTournament || !activeTournament.matches) return null;
    const tally = {};
    activeTournament.matches.forEach(fixture => {
      const completedMatch = getCompletedMatchDetails(fixture.id);
      if (completedMatch && completedMatch.playerOfTheMatch) {
        const pId = completedMatch.playerOfTheMatch;
        tally[pId] = (tally[pId] || 0) + 1;
      }
    });

    let maxWins = 0;
    let potId = null;
    Object.entries(tally).forEach(([pId, wins]) => {
      if (wins > maxWins) {
        maxWins = wins;
        potId = pId;
      }
    });

    if (!potId) return null;
    return {
      id: potId,
      name: getPlayerName(potId),
      wins: maxWins
    };
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
      
      {/* Tournament Dashboard list */}
      {!activeTournament && !isCreating && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: '800' }}>
              Colony Tournaments
            </h2>
            <button 
              type="button" 
              className="btn btn-primary btn-sm"
              onClick={() => setIsCreating(true)}
            >
              + New Tournament
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {tournaments.length === 0 ? (
              <div className="card empty-state">
                <span className="empty-state-title">No Tournaments Created</span>
                <span className="empty-state-subtitle">Create a local bracket league with NRR points table calculations.</span>
              </div>
            ) : (
              tournaments.map(tour => (
                <div 
                  key={tour.id} 
                  className="card"
                  onClick={() => setActiveTournament(tour)}
                  style={{ cursor: 'pointer', background: 'linear-gradient(135deg, #131b2e 0%, #121829 100%)' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span className="card-title" style={{ margin: 0 }}>{tour.name}</span>
                    <span className="chip primary" style={{ fontSize: '0.65rem' }}>{tour.settings?.overs} Overs</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Teams: {tour.teams.length}</span>
                    <span>Scheduled: {tour.matches.length} matches</span>
                  </div>
                  
                  {/* Quick standing preview */}
                  {tour.pointsTable && tour.pointsTable.length > 0 && (
                    <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid var(--border-color)', marginTop: '12px', paddingTop: '10px', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      <span>🥇 Leader: <strong>{getTeamName(tour.pointsTable[0].teamId)}</strong> ({tour.pointsTable[0].points} pts)</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* Create Tournament Form */}
      {isCreating && (
        <div className="card" style={{ border: '1px solid var(--primary)', animation: 'slideUp 0.25s ease-out' }}>
          <div className="card-title">Create Tournament</div>
          <form onSubmit={handleCreateTournament}>
            
            <div className="form-group">
              <label className="form-label">Tournament Cup Name</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="e.g. Colony Premier League 2026"
                value={tourName}
                onChange={(e) => setTourName(e.target.value)}
                required 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Match Overs quota</label>
              <select className="form-control" value={tourOvers} onChange={(e) => setTourOvers(parseInt(e.target.value, 10))}>
                <option value="2">2 Overs</option>
                <option value="3">3 Overs</option>
                <option value="5">5 Overs</option>
                <option value="10">10 Overs</option>
                <option value="20">20 Overs</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Select Participating Teams (Select 3+ teams)</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                {teams.map(t => {
                  const isChecked = selectedTeamIds.includes(t.id);
                  return (
                    <label 
                      key={t.id} 
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '10px', 
                        fontSize: '0.9rem',
                        cursor: 'pointer',
                        padding: '8px 12px',
                        backgroundColor: isChecked ? 'rgba(0, 230, 118, 0.03)' : 'rgba(255,255,255,0.01)',
                        borderRadius: '8px',
                        border: isChecked ? '1px solid var(--primary)' : '1px solid var(--border-color)'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleToggleTeamSelection(t.id)}
                        style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }}
                      />
                      <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: t.color }} />
                      <span>{t.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setIsCreating(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={selectedTeamIds.length < 3}>
                Generate League Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tournament Details Screen */}
      {activeTournament && (
        <div style={{ animation: 'slideUp 0.25s ease-out' }}>
          
          <button 
            type="button" 
            className="btn btn-secondary btn-sm"
            style={{ marginBottom: '16px' }}
            onClick={() => setActiveTournament(null)}
          >
            ⬅ Tournaments List
          </button>

          <div style={{ marginBottom: '20px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: '800' }}>
              {activeTournament.name}
            </h2>
            <span className="chip primary" style={{ fontSize: '0.65rem', marginTop: '6px' }}>
              Round-Robin • {activeTournament.settings?.overs} Overs Limit
            </span>
          </div>

          {/* Player of the Tournament (POT) Winner Banner */}
          {(() => {
            const potWinner = getPOTWinner();
            if (!potWinner) return null;
            return (
              <div style={{ 
                background: 'linear-gradient(135deg, rgba(26, 140, 255, 0.08) 0%, rgba(26, 140, 255, 0.02) 100%)',
                border: '1px solid var(--primary)',
                padding: '16px',
                borderRadius: '12px',
                marginBottom: '24px',
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                animation: 'fadeIn 0.4s ease-out'
              }}>
                <span style={{ fontSize: '2.5rem' }}>🏆</span>
                <div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', display: 'block' }}>
                    🏅 Player of the Tournament (POT)
                  </span>
                  <strong style={{ fontSize: '1.25rem', color: 'var(--text-primary)', fontFamily: 'var(--font-display)', display: 'block', marginTop: '4px', fontWeight: '800' }}>
                    {potWinner.name.toUpperCase()}
                  </strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'block', marginTop: '2px' }}>
                    Won <strong style={{ color: 'var(--warning)' }}>{potWinner.wins}</strong> Player of the Match {potWinner.wins === 1 ? 'award' : 'awards'}
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Points Table */}
          <div className="section-title">Points Standing</div>
          
          <div className="points-table-wrapper">
            <table className="points-table">
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', paddingLeft: '12px' }}>Team</th>
                  <th>P</th>
                  <th>W</th>
                  <th>L</th>
                  <th>T</th>
                  <th>NRR</th>
                  <th className="num-col" style={{ paddingRight: '12px' }}>Pts</th>
                </tr>
              </thead>
              <tbody>
                {activeTournament.pointsTable.map((standing, index) => {
                  const nrrFloat = parseFloat(standing.nrr);
                  const isPositive = nrrFloat > 0;
                  const isNegative = nrrFloat < 0;
                  
                  return (
                    <tr key={standing.teamId}>
                      <td className="team-cell" style={{ paddingLeft: '12px' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: '600' }}>{index + 1}</span>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: getTeamColor(standing.teamId) }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '120px' }}>
                          {getTeamName(standing.teamId)}
                        </span>
                      </td>
                      <td>{standing.played}</td>
                      <td>{standing.won}</td>
                      <td>{standing.lost}</td>
                      <td>{standing.tied}</td>
                      <td className={`nrr-cell ${isPositive ? 'nrr-positive' : isNegative ? 'nrr-negative' : ''}`}>
                        {isPositive ? `+${standing.nrr}` : standing.nrr}
                      </td>
                      <td className="points-cell" style={{ paddingRight: '12px' }}>{standing.points}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Fixtures list */}
          <div className="section-title" style={{ marginTop: '24px' }}>Match Fixtures Schedule</div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {activeTournament.matches.map((fixture, idx) => {
              const isCompleted = fixture.status === 'completed';
              
              // Try to find completed match details
              const completedMatch = isCompleted ? getCompletedMatchDetails(fixture.id) : null;
              const resultText = completedMatch?.result?.text || (fixture.winnerId ? `${getTeamName(fixture.winnerId)} won` : 'Scheduled');

              return (
                <div 
                  key={idx} 
                  className="card"
                  style={{ 
                    padding: '12px',
                    borderColor: isCompleted ? 'rgba(255,255,255,0.04)' : 'rgba(0, 230, 118, 0.2)',
                    background: isCompleted ? 'rgba(0,0,0,0.15)' : 'none'
                  }}
                >
                  <div style={{ display: 'flex', justifyItems: 'center', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: isCompleted && completedMatch?.result?.winnerId !== fixture.teamAId ? 0.5 : 1 }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: getTeamColor(fixture.teamAId) }} />
                          <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>{getTeamName(fixture.teamAId)}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: isCompleted && completedMatch?.result?.winnerId !== fixture.teamBId ? 0.5 : 1 }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: getTeamColor(fixture.teamBId) }} />
                          <span style={{ fontWeight: '700', fontSize: '0.9rem' }}>{getTeamName(fixture.teamBId)}</span>
                        </div>
                      </div>
                      
                      <div style={{ fontSize: '0.75rem', color: isCompleted ? 'var(--warning)' : 'var(--text-secondary)', marginTop: '8px', fontWeight: '500' }}>
                        {isCompleted ? `🏆 ${resultText}` : '🥎 Match Scheduled'}
                      </div>
                    </div>

                    <div>
                      {isCompleted ? (
                        <button 
                          type="button" 
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            if (completedMatch) {
                              // We could navigate to this match's scorecard
                              // Let's set selectedMatchId and route to history
                              setSelectedTournamentId(null);
                              setScreen('history');
                              // Set state to trigger load
                              // Wait,setSelectedMatchId requires a small delay to register in React state
                              setTimeout(() => {
                                window.location.hash = `#match-${completedMatch.id}`; // simple hook
                              }, 100);
                              alert('Redirecting to Match scorecard in History...');
                            }
                          }}
                        >
                          View Card
                        </button>
                      ) : (
                        <button 
                          type="button" 
                          className="btn btn-primary btn-sm"
                          onClick={() => handlePlayFixture(fixture)}
                        >
                          Play Now 🏏
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Delete Tournament Utility */}
          <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              style={{ opacity: 0.5 }}
              onClick={() => {
                if (window.confirm('Delete this tournament permanently? (Matches played in history will remain, but the tournament schedule and standing will be deleted)')) {
                  deleteTournament(activeTournament.id);
                  setActiveTournament(null);
                }
              }}
            >
              ⚠️ Delete Tournament
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
