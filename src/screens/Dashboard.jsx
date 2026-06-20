import React, { useContext } from 'react';
import { StorageContext } from '../context/StorageContext';

export default function Dashboard({ setScreen, setSelectedMatchId, setSelectedTournamentId }) {
  const { matches, tournaments, ongoingMatch, teams } = useContext(StorageContext);

  const recentMatches = matches.slice(0, 3);
  const activeTournaments = tournaments.slice(0, 2);

  // Helper to find a team's color
  const getTeamColor = (teamName) => {
    const t = teams.find(team => team.name === teamName);
    return t ? t.color : 'var(--primary)';
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
      
      {/* Welcome Banner */}
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: '800' }}>
          Gully Cricket Scorer
        </h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Track matches, player statistics & tournaments easily.
        </p>
      </div>

      {/* Ongoing Match Banner */}
      {ongoingMatch && (
        <div 
          className="card active-match-card" 
          onClick={() => setScreen('scorer')}
          style={{ cursor: 'pointer' }}
        >
          <span className="live-indicator">In Progress</span>
          <div className="match-card-header">
            <span>LIVE MATCH</span>
            <span>Overs: {ongoingMatch.overs}</span>
          </div>
          <div className="match-card-teams">
            <div className="match-card-team-row">
              <div className="team-info">
                <span className="team-dot" style={{ backgroundColor: getTeamColor(ongoingMatch.teamA.name) }} />
                <span className="team-name batting">{ongoingMatch.teamA.name}</span>
              </div>
              <span className="team-score">
                {ongoingMatch.innings[0]?.runs}/{ongoingMatch.innings[0]?.wickets} 
                <span className="team-overs"> ({ongoingMatch.innings[0]?.overs})</span>
              </span>
            </div>
            <div className="match-card-team-row">
              <div className="team-info">
                <span className="team-dot" style={{ backgroundColor: getTeamColor(ongoingMatch.teamB.name) }} />
                <span className="team-name">{ongoingMatch.teamB.name}</span>
              </div>
              {ongoingMatch.currentInnings === 2 && ongoingMatch.innings[1] ? (
                <span className="team-score">
                  {ongoingMatch.innings[1].runs}/{ongoingMatch.innings[1].wickets} 
                  <span className="team-overs"> ({ongoingMatch.innings[1].overs})</span>
                </span>
              ) : (
                <span className="team-score" style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Yet to Bat</span>
              )}
            </div>
          </div>
          <button 
            type="button" 
            className="btn btn-primary btn-sm btn-full"
            style={{ marginTop: '10px' }}
          >
            Resume Scoring
          </button>
        </div>
      )}

      {/* Quick Actions Panel */}
      <div className="quick-actions">
        <div className="action-card" onClick={() => setScreen('setup')}>
          <div className="action-icon-wrapper">
            <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
          </div>
          <span className="action-label">New Match</span>
        </div>
        
        <div className="action-card" onClick={() => setScreen('tournaments')}>
          <div className="action-icon-wrapper">
            <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <span className="action-label">Tournament</span>
        </div>

        <div className="action-card" onClick={() => setScreen('teams')}>
          <div className="action-icon-wrapper">
            <svg className="nav-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          </div>
          <span className="action-label">Teams</span>
        </div>
      </div>

      {/* Recent Matches Feed */}
      <div style={{ marginBottom: '24px' }}>
        <div className="section-title">
          <span>Recent Matches</span>
          <span className="section-link" onClick={() => setScreen('history')}>View All</span>
        </div>

        {recentMatches.length === 0 ? (
          <div className="card empty-state" style={{ padding: '24px' }}>
            <span className="empty-state-title">No Matches Scored Yet</span>
            <span className="empty-state-subtitle">Start scoring your first street match now!</span>
          </div>
        ) : (
          recentMatches.map(match => (
            <div 
              key={match.id} 
              className="card" 
              onClick={() => {
                setSelectedMatchId(match.id);
                setScreen('history');
              }}
              style={{ cursor: 'pointer' }}
            >
              <div className="match-card-header">
                <span>{match.tournamentId ? 'TOURNAMENT' : 'FRIENDLY MATCH'}</span>
                <span>{match.date}</span>
              </div>
              <div className="match-card-teams">
                <div className="match-card-team-row">
                  <div className="team-info">
                    <span className="team-dot" style={{ backgroundColor: getTeamColor(match.teamA.name) }} />
                    <span className="team-name">{match.teamA.name}</span>
                  </div>
                  <span className="team-score">{match.innings[0]?.runs}/{match.innings[0]?.wickets}</span>
                </div>
                <div className="match-card-team-row">
                  <div className="team-info">
                    <span className="team-dot" style={{ backgroundColor: getTeamColor(match.teamB.name) }} />
                    <span className="team-name">{match.teamB.name}</span>
                  </div>
                  <span className="team-score">
                    {match.innings[1] ? `${match.innings[1].runs}/${match.innings[1].wickets}` : 'DNB'}
                  </span>
                </div>
              </div>
              <div className="match-card-result">
                🏆 {match.result?.text}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Active Tournaments Panel */}
      <div>
        <div className="section-title">
          <span>Active Tournaments</span>
          <span className="section-link" onClick={() => setScreen('tournaments')}>All Tournaments</span>
        </div>

        {activeTournaments.length === 0 ? (
          <div className="card empty-state" style={{ padding: '24px' }}>
            <span className="empty-state-title">No Tournaments Created</span>
            <span className="empty-state-subtitle">Create a round-robin schedule for your colony cup.</span>
          </div>
        ) : (
          activeTournaments.map(tour => (
            <div 
              key={tour.id} 
              className="card"
              onClick={() => {
                setSelectedTournamentId(tour.id);
                setScreen('tournaments');
              }}
              style={{ cursor: 'pointer', background: 'linear-gradient(135deg, #131b2e 0%, #121829 100%)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span className="card-title" style={{ margin: 0 }}>{tour.name}</span>
                <span className="chip primary" style={{ fontSize: '0.65rem' }}>{tour.settings?.overs} Overs</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
                <span>Teams: {tour.teams.length}</span>
                <span>Scheduled: {tour.matches.length} matches</span>
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
}
