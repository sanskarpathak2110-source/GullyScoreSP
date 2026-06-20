import React, { useState, useContext, useEffect } from 'react';
import { StorageContext } from '../context/StorageContext';
import Scorecard from '../components/Scorecard';
import ShareCard from '../components/ShareCard';

export default function HistoryScreen({ selectedMatchId, setSelectedMatchId }) {
  const { matches, deleteMatch, teams } = useContext(StorageContext);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all', 'friendly', 'tournament'
  const [filterTeamId, setFilterTeamId] = useState('');

  // Detailed view state
  const [viewingMatch, setViewingMatch] = useState(null);
  const [activeScorecardTab, setActiveScorecardTab] = useState(0); // 0 = Innings 1, 1 = Innings 2
  const [isShareOpen, setIsShareOpen] = useState(false);

  // Auto-open match if redirected with selectedMatchId
  useEffect(() => {
    if (selectedMatchId) {
      const match = matches.find(m => m.id === selectedMatchId);
      if (match) {
        setViewingMatch(match);
        setActiveScorecardTab(0);
      }
      // Reset ID after opening
      setSelectedMatchId(null);
    }
  }, [selectedMatchId, matches, setSelectedMatchId]);

  // Filtered matches
  const filteredMatches = matches.filter(match => {
    const matchesSearch = 
      match.teamA.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      match.teamB.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = 
      filterType === 'all' ||
      (filterType === 'tournament' && !!match.tournamentId) ||
      (filterType === 'friendly' && !match.tournamentId);

    const matchesTeam =
      !filterTeamId ||
      match.teamA.id === filterTeamId ||
      match.teamB.id === filterTeamId;

    return matchesSearch && matchesType && matchesTeam;
  });

  const getTeamColor = (teamName) => {
    const t = teams.find(team => team.name === teamName);
    return t ? t.color : 'var(--primary)';
  };

  const handleExportJSON = (matchObj) => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(matchObj, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `Match_Summary_${matchObj.teamA.name}_vs_${matchObj.teamB.name}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Find Player of the Match Name
  const getPlayerName = (matchObj, pId) => {
    if (!pId) return 'N/A';
    // Resolve from the rosters of Team A/B
    const allTeams = JSON.parse(localStorage.getItem('gullyscore_teams') || '[]');
    for (const t of allTeams) {
      const player = t.players.find(p => p.id === pId);
      if (player) return player.name;
    }
    // Fallback search in sample list
    const fallbackPlayers = [
      { id: 'p-sachin', name: 'Sachin Tendulkar' },
      { id: 'p-rohit', name: 'Rohit Sharma' },
      { id: 'p-virat', name: 'Virat Kohli' },
      { id: 'p-dhoni', name: 'MS Dhoni' },
      { id: 'p-yuvraj', name: 'Yuvraj Singh' },
      { id: 'p-jadeja', name: 'Ravindra Jadeja' },
      { id: 'p-ashwin', name: 'R Ashwin' },
      { id: 'p-bumrah', name: 'Jasprit Bumrah' },
      { id: 'p-rahul', name: 'KL Rahul' },
      { id: 'p-dhawan', name: 'Shikhar Dhawan' },
      { id: 'p-pant', name: 'Rishabh Pant' },
      { id: 'p-hardik', name: 'Hardik Pandya' },
      { id: 'p-krunal', name: 'Krunal Pandya' },
      { id: 'p-bhuvi', name: 'Bhuvi Kumar' },
      { id: 'p-shami', name: 'Mohammed Shami' },
      { id: 'p-chahal', name: 'Yuzi Chahal' },
      { id: 'p-gill', name: 'Shubman Gill' },
      { id: 'p-shreyas', name: 'Shreyas Iyer' },
      { id: 'p-sky', name: 'Suryakumar Yadav' },
      { id: 'p-axar', name: 'Axar Patel' },
      { id: 'p-deepak', name: 'Deepak Chahar' },
      { id: 'p-siraj', name: 'Mohammed Siraj' },
      { id: 'p-kuldeep', name: 'Kuldeep Yadav' },
      { id: 'p-bishnoi', name: 'Ravi Bishnoi' },
      { id: 'p-jaiswal', name: 'Yashasvi Jaiswal' },
      { id: 'p-rinku', name: 'Rinku Singh' },
      { id: 'p-gaikwad', name: 'Ruturaj Gaikwad' },
      { id: 'p-dube', name: 'Shivam Dube' },
      { id: 'p-washi', name: 'Washi Sundar' },
      { id: 'p-harshal', name: 'Harshal Patel' },
      { id: 'p-arshdeep', name: 'Arshdeep Singh' },
      { id: 'p-avesh', name: 'Avesh Khan' }
    ];
    return fallbackPlayers.find(p => p.id === pId)?.name || 'Unknown Player';
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
      
      {/* List Page */}
      {!viewingMatch ? (
        <>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: '800', marginBottom: '16px' }}>
            Match History
          </h2>

          {/* Search and Filter Inputs */}
          <div className="card" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <input 
              type="text" 
              className="form-control" 
              placeholder="🔍 Search teams..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ padding: '8px 12px', fontSize: '0.9rem' }}
            />
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <select 
                className="form-control" 
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                style={{ padding: '8px', fontSize: '0.85rem' }}
              >
                <option value="all">All Match Types</option>
                <option value="friendly">Friendly Games</option>
                <option value="tournament">Tournament Fixtures</option>
              </select>

              <select 
                className="form-control" 
                value={filterTeamId}
                onChange={(e) => setFilterTeamId(e.target.value)}
                style={{ padding: '8px', fontSize: '0.85rem' }}
              >
                <option value="">Filter by Team</option>
                {teams.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* History Matches List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
            {filteredMatches.length === 0 ? (
              <div className="card empty-state">
                <span className="empty-state-title">No Matches Found</span>
                <span className="empty-state-subtitle">Adjust your search parameters or log a new match.</span>
              </div>
            ) : (
              filteredMatches.map(match => (
                <div 
                  key={match.id} 
                  className="card"
                  onClick={() => {
                    setViewingMatch(match);
                    setActiveScorecardTab(0);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="match-card-header">
                    <span>{match.tournamentId ? '🏆 TOURNAMENT' : 'FRIENDLY MATCH'}</span>
                    <span>{match.date}</span>
                  </div>
                  <div className="match-card-teams">
                    <div className="match-card-team-row">
                      <div className="team-info">
                        <span className="team-dot" style={{ backgroundColor: getTeamColor(match.teamA.name) }} />
                        <span className="team-name">{match.teamA.name}</span>
                      </div>
                      <span className="team-score">
                        {match.innings[0]?.runs}/{match.innings[0]?.wickets}
                        <span className="team-overs"> ({match.innings[0]?.overs} ov)</span>
                      </span>
                    </div>
                    <div className="match-card-team-row">
                      <div className="team-info">
                        <span className="team-dot" style={{ backgroundColor: getTeamColor(match.teamB.name) }} />
                        <span className="team-name">{match.teamB.name}</span>
                      </div>
                      <span className="team-score">
                        {match.innings[1] ? `${match.innings[1].runs}/${match.innings[1].wickets}` : 'DNB'}
                        {match.innings[1] && <span className="team-overs"> ({match.innings[1].overs} ov)</span>}
                      </span>
                    </div>
                  </div>
                  <div className="match-card-result">
                    🥇 {match.result?.text}
                  </div>
                  <div className="match-card-performer">
                    🎖️ POTM: {getPlayerName(match, match.playerOfTheMatch)}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      ) : (
        /* Detailed Completed Scorecard Page */
        <div style={{ animation: 'slideUp 0.25s ease-out' }}>
          
          {/* Header Action Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <button 
              type="button" 
              className="btn btn-secondary btn-sm"
              onClick={() => setViewingMatch(null)}
            >
              ⬅ Back
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                type="button" 
                className="btn btn-secondary btn-sm"
                onClick={() => handleExportJSON(viewingMatch)}
              >
                💾 JSON
              </button>
              <button 
                type="button" 
                className="btn btn-primary btn-sm"
                onClick={() => setIsShareOpen(true)}
              >
                📤 Share Card
              </button>
            </div>
          </div>

          {/* Scorecard Box */}
          <div className="scoreboard-panel" style={{ marginBottom: '16px' }}>
            <div className="match-card-header">
              <span>{viewingMatch.tournamentId ? '🏆 TOURNAMENT' : 'FRIENDLY MATCH'}</span>
              <span>{viewingMatch.date}</span>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800' }}>{viewingMatch.teamA.name}</h3>
                <span className="scoreboard-runs-wkts" style={{ fontSize: '1.6rem' }}>
                  {viewingMatch.innings[0]?.runs}/{viewingMatch.innings[0]?.wickets}
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}> ({viewingMatch.innings[0]?.overs} ov)</span>
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '800' }}>{viewingMatch.teamB.name}</h3>
                <span className="scoreboard-runs-wkts" style={{ fontSize: '1.6rem' }}>
                  {viewingMatch.innings[1] ? `${viewingMatch.innings[1].runs}/${viewingMatch.innings[1].wickets}` : 'DNB'}
                  {viewingMatch.innings[1] && <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}> ({viewingMatch.innings[1].overs} ov)</span>}
                </span>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px', marginTop: '10px', fontSize: '0.9rem', fontWeight: '700', color: 'var(--warning)' }}>
              🏆 {viewingMatch.result?.text}
            </div>
            
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
              <span>Toss won by: {teams.find(t => t.id === viewingMatch.toss.wonBy)?.name} ({viewingMatch.toss.choice})</span>
              <span>POTM: <strong>{getPlayerName(viewingMatch, viewingMatch.playerOfTheMatch)}</strong></span>
            </div>
          </div>

          {/* Innings Tabs */}
          <div className="tabs-container" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              className={`tab-btn ${activeScorecardTab === 0 ? 'active' : ''}`}
              onClick={() => setActiveScorecardTab(0)}
              style={{ flex: 1, minWidth: '100px' }}
            >
              1st Inn ({viewingMatch.teamA.name})
            </button>
            <button
              type="button"
              className={`tab-btn ${activeScorecardTab === 1 ? 'active' : ''}`}
              onClick={() => setActiveScorecardTab(1)}
              disabled={!viewingMatch.innings[1]}
              style={{ flex: 1, minWidth: '100px' }}
            >
              2nd Inn ({viewingMatch.teamB.name})
            </button>
            {viewingMatch.innings[2] && (
              <>
                <button
                  type="button"
                  className={`tab-btn ${activeScorecardTab === 2 ? 'active' : ''}`}
                  onClick={() => setActiveScorecardTab(2)}
                  style={{ flex: 1, minWidth: '100px', borderColor: 'var(--secondary)' }}
                >
                  SO 1 ({viewingMatch.teamB.name})
                </button>
                <button
                  type="button"
                  className={`tab-btn ${activeScorecardTab === 3 ? 'active' : ''}`}
                  onClick={() => setActiveScorecardTab(3)}
                  disabled={!viewingMatch.innings[3]}
                  style={{ flex: 1, minWidth: '100px', borderColor: 'var(--secondary)' }}
                >
                  SO 2 ({viewingMatch.teamA.name})
                </button>
              </>
            )}
          </div>

          {/* Innings Scorecard Rendering */}
          <div className="card">
            {(() => {
              if (activeScorecardTab === 0) {
                return (
                  <Scorecard
                    inningsData={viewingMatch.innings[0]}
                    battingTeamName={viewingMatch.teamA.name}
                    bowlingTeamName={viewingMatch.teamB.name}
                    battingSquad={teams.find(t => t.id === viewingMatch.teamA.id)?.players || []}
                    bowlingSquad={teams.find(t => t.id === viewingMatch.teamB.id)?.players || []}
                  />
                );
              } else if (activeScorecardTab === 1) {
                return (
                  <Scorecard
                    inningsData={viewingMatch.innings[1]}
                    battingTeamName={viewingMatch.teamB.name}
                    bowlingTeamName={viewingMatch.teamA.name}
                    battingSquad={teams.find(t => t.id === viewingMatch.teamB.id)?.players || []}
                    bowlingSquad={teams.find(t => t.id === viewingMatch.teamA.id)?.players || []}
                  />
                );
              } else if (activeScorecardTab === 2 && viewingMatch.innings[2]) {
                return (
                  <Scorecard
                    inningsData={viewingMatch.innings[2]}
                    battingTeamName={viewingMatch.teamB.name}
                    bowlingTeamName={viewingMatch.teamA.name}
                    battingSquad={teams.find(t => t.id === viewingMatch.teamB.id)?.players || []}
                    bowlingSquad={teams.find(t => t.id === viewingMatch.teamA.id)?.players || []}
                  />
                );
              } else if (activeScorecardTab === 3 && viewingMatch.innings[3]) {
                return (
                  <Scorecard
                    inningsData={viewingMatch.innings[3]}
                    battingTeamName={viewingMatch.teamA.name}
                    bowlingTeamName={viewingMatch.teamB.name}
                    battingSquad={teams.find(t => t.id === viewingMatch.teamA.id)?.players || []}
                    bowlingSquad={teams.find(t => t.id === viewingMatch.teamB.id)?.players || []}
                  />
                );
              }
              return null;
            })()}
          </div>

          {/* Delete Match Utility */}
          <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              style={{ opacity: 0.5 }}
              onClick={() => {
                if (window.confirm('Delete this match summary permanently from history? (Tournament NRR will remain calculated but stats will change next reload)')) {
                  deleteMatch(viewingMatch.id);
                  setViewingMatch(null);
                }
              }}
            >
              ⚠️ Delete Match History
            </button>
          </div>

          {/* Canvas share card modal */}
          <ShareCard
            match={viewingMatch}
            isOpen={isShareOpen}
            onClose={() => setIsShareOpen(false)}
          />

        </div>
      )}

    </div>
  );
}
