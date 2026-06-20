import React, { useState, useContext } from 'react';
import { StorageContext } from '../context/StorageContext';

export default function TeamManager() {
  const { teams, addTeam, deleteTeam, updateTeam, getPlayerStats } = useContext(StorageContext);
  
  const [isCreating, setIsCreating] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamColor, setNewTeamColor] = useState('#00e676');
  const [newPlayerInput, setNewPlayerInput] = useState('');
  const [expandedTeamId, setExpandedTeamId] = useState(null);
  
  const [activePlayerStats, setActivePlayerStats] = useState(null);
  const [activePlayerName, setActivePlayerName] = useState('');

  const [addPlayerToTeamId, setAddPlayerToTeamId] = useState(null);
  const [singlePlayerName, setSinglePlayerName] = useState('');

  const colorOptions = [
    '#00e676', // Green
    '#ff9100', // Orange
    '#2979ff', // Blue
    '#f50057', // Pink
    '#d500f9', // Purple
    '#00b0ff', // Light Blue
    '#ffd700'  // Gold
  ];

  const handleCreateTeamSubmit = (e) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;

    // Parse comma-separated or newline-separated player names
    const playerNames = newPlayerInput
      .split(/[\n,]+/)
      .map(name => name.trim())
      .filter(name => name.length > 0);

    if (playerNames.length === 0) {
      alert('Please add at least one player name!');
      return;
    }

    addTeam(newTeamName.trim(), newTeamColor, playerNames);
    
    // Reset state
    setNewTeamName('');
    setNewPlayerInput('');
    setIsCreating(false);
  };

  const handleAddSinglePlayer = (e, teamId) => {
    e.preventDefault();
    if (!singlePlayerName.trim()) return;

    const team = teams.find(t => t.id === teamId);
    if (!team) return;

    const updatedPlayers = [
      ...team.players,
      {
        id: `p-${Math.random().toString(36).substring(2, 9)}`,
        name: singlePlayerName.trim()
      }
    ];

    updateTeam(teamId, { ...team, players: updatedPlayers });
    setSinglePlayerName('');
    setAddPlayerToTeamId(null);
  };

  const handleRemovePlayer = (teamId, playerId) => {
    if (!window.confirm('Are you sure you want to remove this player? All historical match data will remain, but the player will be removed from future team selections.')) {
      return;
    }

    const team = teams.find(t => t.id === teamId);
    if (!team) return;

    const updatedPlayers = team.players.filter(p => p.id !== playerId);
    updateTeam(teamId, { ...team, players: updatedPlayers });
  };

  const handleViewStats = (playerId, playerName) => {
    const stats = getPlayerStats(playerId);
    setActivePlayerName(playerName);
    setActivePlayerStats(stats);
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
      
      {/* Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: '800' }}>
          Teams & Rosters
        </h2>
        {!isCreating && (
          <button 
            type="button" 
            className="btn btn-primary btn-sm"
            onClick={() => setIsCreating(true)}
          >
            + Create Team
          </button>
        )}
      </div>

      {/* Create Team Form Card */}
      {isCreating && (
        <div className="card" style={{ border: '1px solid var(--primary)', animation: 'slideUp 0.25s ease-out' }}>
          <div className="card-title">Create New Team</div>
          <form onSubmit={handleCreateTeamSubmit}>
            
            <div className="form-group">
              <label className="form-label">Team Name</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="e.g. Colony Gladiators"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                required 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Team Accent Color</label>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '6px' }}>
                {colorOptions.map(c => (
                  <button
                    key={c}
                    type="button"
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      backgroundColor: c,
                      border: newTeamColor === c ? '3px solid #ffffff' : 'none',
                      cursor: 'pointer',
                      boxShadow: newTeamColor === c ? '0 0 10px rgba(255,255,255,0.4)' : 'none'
                    }}
                    onClick={() => setNewTeamColor(c)}
                  />
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Players List (Comma or Line separated)</label>
              <textarea 
                className="form-control" 
                rows="4"
                placeholder="Sachin, Rohit, Virat, Dhoni, Bumrah"
                value={newPlayerInput}
                onChange={(e) => setNewPlayerInput(e.target.value)}
                required
              />
              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'block', marginTop: '4px' }}>
                Tip: Enter one name per line, or separate them with commas. Add at least 5 players.
              </span>
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setIsCreating(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Create Team
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Teams List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {teams.length === 0 ? (
          <div className="card empty-state">
            <span className="empty-state-title">No Teams Created Yet</span>
            <span className="empty-state-subtitle">Create teams and add player rosters to start matches.</span>
          </div>
        ) : (
          teams.map(team => {
            const isExpanded = expandedTeamId === team.id;
            return (
              <div key={team.id} className="card" style={{ padding: '0', overflow: 'hidden' }}>
                {/* Team Header Panel */}
                <div 
                  style={{ 
                    padding: '16px', 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    cursor: 'pointer',
                    background: isExpanded ? 'rgba(255,255,255,0.02)' : 'none'
                  }}
                  onClick={() => setExpandedTeamId(isExpanded ? null : team.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span 
                      style={{ 
                        width: '14px', 
                        height: '14px', 
                        borderRadius: '50%', 
                        backgroundColor: team.color,
                        boxShadow: `0 0 10px ${team.color}50` 
                      }} 
                    />
                    <span style={{ fontWeight: '700', fontSize: '1.05rem' }}>{team.name}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span className="chip" style={{ fontSize: '0.7rem' }}>{team.players.length} Players</span>
                    <span style={{ 
                      fontSize: '0.8rem', 
                      color: 'var(--text-secondary)',
                      transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s'
                    }}>
                      ▼
                    </span>
                  </div>
                </div>

                {/* Team Details Expansion */}
                {isExpanded && (
                  <div style={{ padding: '16px', borderTop: '1px solid var(--border-color)', animation: 'fadeIn 0.2s ease-out' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                        Squad Roster
                      </span>
                      <button 
                        type="button" 
                        className="btn btn-secondary btn-sm"
                        onClick={() => setAddPlayerToTeamId(team.id)}
                      >
                        + Add Player
                      </button>
                    </div>

                    {/* Single Player Add Inline Form */}
                    {addPlayerToTeamId === team.id && (
                      <form 
                        onSubmit={(e) => handleAddSinglePlayer(e, team.id)}
                        style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}
                      >
                        <input 
                          type="text" 
                          className="form-control" 
                          placeholder="Player Name"
                          value={singlePlayerName}
                          onChange={(e) => setSinglePlayerName(e.target.value)}
                          required
                          style={{ padding: '6px 10px', fontSize: '0.85rem' }}
                        />
                        <button type="submit" className="btn btn-primary btn-sm">Add</button>
                        <button 
                          type="button" 
                          className="btn btn-secondary btn-sm" 
                          onClick={() => setAddPlayerToTeamId(null)}
                        >
                          Cancel
                        </button>
                      </form>
                    )}

                    {/* Player Squad List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {team.players.map(player => (
                        <div 
                          key={player.id} 
                          style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center',
                            padding: '10px 12px',
                            backgroundColor: 'rgba(255, 255, 255, 0.02)',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)'
                          }}
                        >
                          <span style={{ fontWeight: '500', fontSize: '0.9rem' }}>{player.name}</span>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button 
                              type="button" 
                              className="btn btn-secondary btn-sm"
                              style={{ padding: '4px 8px', fontSize: '0.7rem' }}
                              onClick={() => handleViewStats(player.id, player.name)}
                            >
                              Stats
                            </button>
                            <button 
                              type="button" 
                              className="player-remove-btn"
                              onClick={() => handleRemovePlayer(team.id, player.id)}
                            >
                              &times;
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Delete Team Button */}
                    <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
                      <button 
                        type="button" 
                        className="btn btn-danger btn-sm"
                        style={{ background: 'none', border: '1px solid var(--danger)', color: 'var(--danger)', boxShadow: 'none' }}
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete ${team.name}? This will remove the team and roster, but matches played by them will remain in history.`)) {
                            deleteTeam(team.id);
                          }
                        }}
                      >
                        Delete Team
                      </button>
                    </div>

                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Dynamic Player Statistics Overlay Modal */}
      {activePlayerStats && (
        <div className="modal-overlay" onClick={() => setActivePlayerStats(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h3 className="modal-title">{activePlayerName} Career Stats</h3>
              <button 
                type="button" 
                className="modal-close-btn" 
                onClick={() => setActivePlayerStats(null)}
              >
                &times;
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Batting Card */}
              <div>
                <div style={{ borderLeft: '3px solid var(--primary)', paddingLeft: '8px', fontWeight: '700', fontSize: '0.9rem', color: 'var(--primary)', textTransform: 'uppercase', marginBottom: '10px' }}>
                  BATTING STATISTICS
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Matches</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'var(--font-display)' }}>{activePlayerStats.batting.matches}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Innings</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'var(--font-display)' }}>{activePlayerStats.batting.innings}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Runs</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'var(--font-display)', color: 'var(--primary)' }}>{activePlayerStats.batting.runs}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Average</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'var(--font-display)' }}>{activePlayerStats.batting.average}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Strike Rate</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'var(--font-display)' }}>{activePlayerStats.batting.strikeRate}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>High Score</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'var(--font-display)' }}>{activePlayerStats.batting.highScore}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Not Outs</div>
                    <div style={{ fontSize: '1rem', fontWeight: '700' }}>{activePlayerStats.batting.notOuts}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>4s / 6s</div>
                    <div style={{ fontSize: '1rem', fontWeight: '700' }}>{activePlayerStats.batting.fours} / {activePlayerStats.batting.sixes}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>50s / 100s</div>
                    <div style={{ fontSize: '1rem', fontWeight: '700' }}>{activePlayerStats.batting.fifties} / {activePlayerStats.batting.hundreds}</div>
                  </div>
                </div>
              </div>

              {/* Bowling Card */}
              <div>
                <div style={{ borderLeft: '3px solid var(--secondary)', paddingLeft: '8px', fontWeight: '700', fontSize: '0.9rem', color: 'var(--secondary)', textTransform: 'uppercase', marginBottom: '10px' }}>
                  BOWLING STATISTICS
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Overs</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'var(--font-display)' }}>{activePlayerStats.bowling.overs}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Wickets</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'var(--font-display)', color: 'var(--danger)' }}>{activePlayerStats.bowling.wickets}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Economy</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'var(--font-display)' }}>{activePlayerStats.bowling.economy}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Runs Conceded</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'var(--font-display)' }}>{activePlayerStats.bowling.runsConceded}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Average</div>
                    <div style={{ fontSize: '1.2rem', fontWeight: '700', fontFamily: 'var(--font-display)' }}>{activePlayerStats.bowling.average}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Best Figures</div>
                    <div style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--warning)', paddingTop: '2px' }}>
                      {activePlayerStats.bowling.bestBowling.wickets} - {activePlayerStats.bowling.bestBowling.runs}
                    </div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Maidens</div>
                    <div style={{ fontSize: '1rem', fontWeight: '700' }}>{activePlayerStats.bowling.maidens}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Wides</div>
                    <div style={{ fontSize: '1rem', fontWeight: '700' }}>{activePlayerStats.bowling.wides}</div>
                  </div>
                  <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>No Balls</div>
                    <div style={{ fontSize: '1rem', fontWeight: '700' }}>{activePlayerStats.bowling.noballs}</div>
                  </div>
                </div>
              </div>

            </div>
            <div className="modal-footer" style={{ padding: '12px' }}>
              <button 
                type="button" 
                className="btn btn-secondary btn-sm" 
                onClick={() => setActivePlayerStats(null)}
                style={{ width: '100%' }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
