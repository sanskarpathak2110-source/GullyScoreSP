import React, { useState, useContext, useEffect } from 'react';
import { StorageContext } from '../context/StorageContext';

export default function MatchSetup({ setScreen, tournamentFixture = null }) {
  const { teams, saveOngoingMatchState } = useContext(StorageContext);

  // Setup stages: 'config' -> 'toss' -> 'openers'
  const [stage, setStage] = useState('config');

  // Stage 1 Config state
  const [teamAId, setTeamAId] = useState('');
  const [teamBId, setTeamBId] = useState('');
  const [oversCount, setOversCount] = useState(5);
  const [customOvers, setCustomOvers] = useState('');
  const [squadSize, setSquadSize] = useState(8); // Default 8-a-side common in gully
  const [activeSquadA, setActiveSquadA] = useState([]); // List of player IDs
  const [activeSquadB, setActiveSquadB] = useState([]); // List of player IDs
  
  // Custom Gully Rules
  const [rebowlWides, setRebowlWides] = useState(true);
  const [rebowlNoBalls, setRebowlNoBalls] = useState(true);
  const [freeHits, setFreeHits] = useState(true);
  const [wideValue, setWideValue] = useState(1);
  const [noBallValue, setNoBallValue] = useState(1);

  // Stage 2 Toss state
  const [tossCallerId, setTossCallerId] = useState('');
  const [tossChoice, setTossChoice] = useState('heads'); // heads or tails
  const [isFlipping, setIsFlipping] = useState(false);
  const [tossResult, setTossResult] = useState(''); // heads or tails
  const [tossWinnerId, setTossWinnerId] = useState('');
  const [tossDecision, setTossDecision] = useState('bat'); // bat or bowl

  // Stage 3 Openers state
  const [strikerId, setStrikerId] = useState('');
  const [nonStrikerId, setNonStrikerId] = useState('');
  const [openingBowlerId, setOpeningBowlerId] = useState('');

  // Handle tournament fixture pre-selection
  useEffect(() => {
    if (tournamentFixture && teams.length > 0) {
      setTeamAId(tournamentFixture.teamAId);
      setTeamBId(tournamentFixture.teamBId);
      if (tournamentFixture.overs) {
        setOversCount(tournamentFixture.overs);
      }
    } else if (teams.length >= 2) {
      setTeamAId(teams[0].id);
      setTeamBId(teams[1].id);
    }
  }, [tournamentFixture, teams]);

  // Set default squads based on selected teams
  useEffect(() => {
    const teamA = teams.find(t => t.id === teamAId);
    const teamB = teams.find(t => t.id === teamBId);

    if (teamA) {
      setActiveSquadA(teamA.players.slice(0, squadSize).map(p => p.id));
    }
    if (teamB) {
      setActiveSquadB(teamB.players.slice(0, squadSize).map(p => p.id));
    }
  }, [teamAId, teamBId, squadSize, teams]);

  const teamA = teams.find(t => t.id === teamAId);
  const teamB = teams.find(t => t.id === teamBId);

  // Navigate to Toss Stage
  const handleProceedToToss = (e) => {
    e.preventDefault();
    if (!teamAId || !teamBId || teamAId === teamBId) {
      alert('Please select two distinct teams.');
      return;
    }
    if (activeSquadA.length < 2 || activeSquadB.length < 2) {
      alert('Each playing squad must have at least 2 players.');
      return;
    }

    setTossCallerId(teamAId);
    setStage('toss');
  };

  // Coin Flipping Logic
  const handleFlipCoin = () => {
    if (isFlipping) return;
    setIsFlipping(true);
    setTossWinnerId('');

    // Simulate 3D coin flip delay
    setTimeout(() => {
      const isHeads = Math.random() < 0.5;
      const result = isHeads ? 'heads' : 'tails';
      setTossResult(result);

      // Determine toss winner
      const playerWon = result === tossChoice;
      const callerId = tossCallerId;
      const opponentId = callerId === teamAId ? teamBId : teamAId;
      
      const winner = playerWon ? callerId : opponentId;
      setTossWinnerId(winner);
      setIsFlipping(false);
    }, 2000);
  };

  // Proceed to Openers Selection Stage
  const handleProceedToOpeners = () => {
    if (!tossWinnerId) {
      alert('Please perform the toss first!');
      return;
    }

    // Set default opener selections
    const battingTeamId = tossWinnerId === teamAId 
      ? (tossDecision === 'bat' ? teamAId : teamBId)
      : (tossDecision === 'bat' ? teamBId : teamAId);

    const bowlingTeamId = battingTeamId === teamAId ? teamBId : teamAId;

    const batTeam = teams.find(t => t.id === battingTeamId);
    const bowlTeam = teams.find(t => t.id === bowlingTeamId);
    
    const playingBatSquad = battingTeamId === teamAId ? activeSquadA : activeSquadB;
    const playingBowlSquad = bowlingTeamId === teamAId ? activeSquadA : activeSquadB;

    if (playingBatSquad.length > 0) setStrikerId(playingBatSquad[0]);
    if (playingBatSquad.length > 1) setNonStrikerId(playingBatSquad[1]);
    if (playingBowlSquad.length > 0) setOpeningBowlerId(playingBowlSquad[0]);

    setStage('openers');
  };

  // Launch Scorer
  const handleStartMatch = () => {
    if (!strikerId || !nonStrikerId || !openingBowlerId) {
      alert('Please select opening batsmen and bowler.');
      return;
    }
    if (strikerId === nonStrikerId) {
      alert('Striker and Non-Striker cannot be the same player.');
      return;
    }

    const battingTeamId = tossWinnerId === teamAId 
      ? (tossDecision === 'bat' ? teamAId : teamBId)
      : (tossDecision === 'bat' ? teamBId : teamAId);

    const bowlingTeamId = battingTeamId === teamAId ? teamBId : teamAId;

    const squadABattingOrder = battingTeamId === teamAId ? activeSquadA : activeSquadB;
    const squadBBowlingSquad = bowlingTeamId === teamAId ? activeSquadA : activeSquadB;

    const finalOvers = oversCount === 'custom' ? parseInt(customOvers, 10) : oversCount;

    // Initialize Ongoing Match State
    const matchState = {
      id: `match-${Math.random().toString(36).substring(2, 9)}`,
      date: new Date().toLocaleDateString(),
      tournamentId: tournamentFixture ? tournamentFixture.tournamentId : null,
      fixtureId: tournamentFixture ? tournamentFixture.id : null,
      teamA: { id: battingTeamId, name: teams.find(t => t.id === battingTeamId).name },
      teamB: { id: bowlingTeamId, name: teams.find(t => t.id === bowlingTeamId).name },
      overs: finalOvers,
      squadA: squadABattingOrder, // Batting team playing squad
      squadB: squadBBowlingSquad, // Bowling team playing squad
      toss: {
        wonBy: tossWinnerId,
        choice: tossDecision
      },
      settings: {
        rebowlWides,
        rebowlNoBalls,
        freeHits,
        wideValue: parseInt(wideValue, 10),
        noBallValue: parseInt(noBallValue, 10)
      },
      status: 'ongoing',
      currentInnings: 1,
      balls1: [],
      balls2: null,
      innings: [
        {
          runs: 0,
          wickets: 0,
          ballsCount: 0,
          overs: '0.0',
          strikerId,
          nonStrikerId,
          currentBowlerId: openingBowlerId,
          initialBowlerId: openingBowlerId,
          batsmenStats: squadABattingOrder.map(id => ({
            id,
            runs: 0,
            balls: 0,
            fours: 0,
            sixes: 0,
            out: false,
            outDesc: 'not out',
            bowlerId: null,
            fielderId: null
          })),
          bowlersStats: squadBBowlingSquad.map(id => ({
            id,
            overs: '0.0',
            balls: 0,
            maidens: 0,
            runs: 0,
            wickets: 0,
            wides: 0,
            noballs: 0
          })),
          extras: { wide: 0, noball: 0, bye: 0, legbye: 0, total: 0 },
          fow: [],
          oversLog: [],
          currentOverBalls: [],
          isFreeHit: false
        },
        null
      ]
    };

    saveOngoingMatchState(matchState);
    setScreen('scorer');
  };

  // Toggle player selection in playing squad
  const handleTogglePlayerSelection = (teamType, playerId) => {
    if (teamType === 'A') {
      if (activeSquadA.includes(playerId)) {
        setActiveSquadA(activeSquadA.filter(id => id !== playerId));
      } else {
        setActiveSquadA([...activeSquadA, playerId]);
      }
    } else {
      if (activeSquadB.includes(playerId)) {
        setActiveSquadB(activeSquadB.filter(id => id !== playerId));
      } else {
        setActiveSquadB([...activeSquadB, playerId]);
      }
    }
  };

  return (
    <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
      
      {/* Configuration Stage */}
      {stage === 'config' && (
        <form onSubmit={handleProceedToToss}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: '800', marginBottom: '20px' }}>
            New Match Configuration
          </h2>

          {/* Teams Selection */}
          <div className="card">
            <div className="card-title">Select Playing Teams</div>
            <div className="form-group">
              <label className="form-label">Batting First Team / Team A</label>
              <select
                className="form-control"
                value={teamAId}
                onChange={(e) => setTeamAId(e.target.value)}
                disabled={!!tournamentFixture}
                required
              >
                <option value="">-- Choose Team A --</option>
                {teams.map(t => (
                  <option key={t.id} value={t.id} disabled={t.id === teamBId}>{t.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Bowling First Team / Team B</label>
              <select
                className="form-control"
                value={teamBId}
                onChange={(e) => setTeamBId(e.target.value)}
                disabled={!!tournamentFixture}
                required
              >
                <option value="">-- Choose Team B --</option>
                {teams.map(t => (
                  <option key={t.id} value={t.id} disabled={t.id === teamAId}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Match Settings */}
          <div className="card">
            <div className="card-title">Match Settings</div>
            <div className="form-group">
              <label className="form-label">Overs Limit</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '8px' }}>
                {[2, 5, 10, 20].map(ov => (
                  <button
                    key={ov}
                    type="button"
                    className={`btn btn-secondary ${oversCount === ov ? 'btn-primary' : ''}`}
                    style={{ padding: '8px' }}
                    onClick={() => setOversCount(ov)}
                  >
                    {ov}
                  </button>
                ))}
                <button
                  type="button"
                  className={`btn btn-secondary ${oversCount === 'custom' ? 'btn-primary' : ''}`}
                  style={{ padding: '8px' }}
                  onClick={() => setOversCount('custom')}
                >
                  Custom
                </button>
              </div>
              {oversCount === 'custom' && (
                <input
                  type="number"
                  className="form-control"
                  style={{ marginTop: '10px' }}
                  placeholder="Enter number of overs"
                  value={customOvers}
                  onChange={(e) => setCustomOvers(e.target.value)}
                  min="1"
                  required
                />
              )}
            </div>

            <div className="form-group">
              <label className="form-label">Squad Playing Size (Max players batting)</label>
              <select
                className="form-control"
                value={squadSize}
                onChange={(e) => setSquadSize(parseInt(e.target.value, 10))}
              >
                {[5, 6, 7, 8, 9, 10, 11].map(sz => (
                  <option key={sz} value={sz}>{sz}-a-side ({sz} Players)</option>
                ))}
              </select>
            </div>
          </div>

          {/* Squad Selectors */}
          {teamA && teamB && (
            <div className="card">
              <div className="card-title">Playing Squad Selection</div>
              
              <div style={{ marginBottom: '16px' }}>
                <span className="form-label">{teamA.name} Squad ({activeSquadA.length} selected):</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                  {teamA.players.map(p => {
                    const isSelected = activeSquadA.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => handleTogglePlayerSelection('A', p.id)}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="form-label">{teamB.name} Squad ({activeSquadB.length} selected):</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '6px' }}>
                  {teamB.players.map(p => {
                    const isSelected = activeSquadB.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`btn btn-sm ${isSelected ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => handleTogglePlayerSelection('B', p.id)}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Custom Gully Rules */}
          <div className="card">
            <div className="card-title">Gully Scoring Rules</div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={rebowlWides} 
                  onChange={(e) => setRebowlWides(e.target.checked)} 
                  style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }}
                />
                Re-bowl Wides (counts as extra ball)
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={rebowlNoBalls} 
                  onChange={(e) => setRebowlNoBalls(e.target.checked)} 
                  style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }}
                />
                Re-bowl No-Balls (counts as extra ball)
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', cursor: 'pointer' }}>
                <input 
                  type="checkbox" 
                  checked={freeHits} 
                  onChange={(e) => setFreeHits(e.target.checked)} 
                  style={{ width: '18px', height: '18px', accentColor: 'var(--primary)' }}
                />
                Enable Free Hit after No-Ball
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '6px' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Wide run penalty</label>
                  <select className="form-control" value={wideValue} onChange={(e) => setWideValue(e.target.value)}>
                    <option value="1">+1 Run</option>
                    <option value="2">+2 Runs</option>
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">No-Ball penalty</label>
                  <select className="form-control" value={noBallValue} onChange={(e) => setNoBallValue(e.target.value)}>
                    <option value="1">+1 Run</option>
                    <option value="2">+2 Runs</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-full" style={{ padding: '14px' }}>
            Proceed to Toss
          </button>
        </form>
      )}

      {/* Toss Stage */}
      {stage === 'toss' && teamA && teamB && (
        <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: '800', marginBottom: '20px' }}>
            Interactive Coin Toss
          </h2>

          <div className="card">
            <div className="form-group">
              <label className="form-label">Who will call the coin?</label>
              <select
                className="form-control"
                value={tossCallerId}
                onChange={(e) => setTossCallerId(e.target.value)}
              >
                <option value={teamA.id}>{teamA.name}</option>
                <option value={teamB.id}>{teamB.name}</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Select Choice</label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <button
                  type="button"
                  className={`btn btn-secondary ${tossChoice === 'heads' ? 'btn-primary' : ''}`}
                  onClick={() => setTossChoice('heads')}
                >
                  Heads
                </button>
                <button
                  type="button"
                  className={`btn btn-secondary ${tossChoice === 'tails' ? 'btn-primary' : ''}`}
                  onClick={() => setTossChoice('tails')}
                >
                  Tails
                </button>
              </div>
            </div>

            {/* Spinning coin animation */}
            <div className="toss-visualizer">
              <div className={`coin ${isFlipping ? 'flipping' : ''}`} onClick={handleFlipCoin}>
                {isFlipping ? '?' : tossResult.toUpperCase() || 'SPIN'}
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {isFlipping ? 'Coin is in the air...' : 'Tap the coin to flip!'}
              </p>
            </div>

            {tossWinnerId && (
              <div style={{ animation: 'slideUp 0.2s ease-out', borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginTop: '16px' }}>
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <span style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--primary)' }}>
                    🏆 {teams.find(t => t.id === tossWinnerId).name} won the toss!
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label">Decision</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <button
                      type="button"
                      className={`btn btn-secondary ${tossDecision === 'bat' ? 'btn-primary' : ''}`}
                      onClick={() => setTossDecision('bat')}
                    >
                      🏏 Bat First
                    </button>
                    <button
                      type="button"
                      className={`btn btn-secondary ${tossDecision === 'bowl' ? 'btn-primary' : ''}`}
                      onClick={() => setTossDecision('bowl')}
                    >
                      🥎 Bowl First
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStage('config')}>
              Back
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 2 }}
              onClick={handleProceedToOpeners}
              disabled={!tossWinnerId || isFlipping}
            >
              Configure Openers
            </button>
          </div>
        </div>
      )}

      {/* Openers Selection Stage */}
      {stage === 'openers' && teamA && teamB && (
        <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: '800', marginBottom: '20px' }}>
            Select Match Openers
          </h2>

          {(() => {
            const battingTeamId = tossWinnerId === teamAId 
              ? (tossDecision === 'bat' ? teamAId : teamBId)
              : (tossDecision === 'bat' ? teamBId : teamAId);

            const bowlingTeamId = battingTeamId === teamAId ? teamBId : teamAId;

            const batTeamObj = teams.find(t => t.id === battingTeamId);
            const bowlTeamObj = teams.find(t => t.id === bowlingTeamId);

            const playingBatSquad = battingTeamId === teamAId ? activeSquadA : activeSquadB;
            const playingBowlSquad = bowlingTeamId === teamAId ? activeSquadA : activeSquadB;

            return (
              <div className="card">
                <div style={{ marginBottom: '16px' }}>
                  <label className="form-label">🏏 Striker Batsman ({batTeamObj.name})</label>
                  <select
                    className="form-control"
                    value={strikerId}
                    onChange={(e) => setStrikerId(e.target.value)}
                  >
                    {playingBatSquad.map(id => {
                      const p = batTeamObj.players.find(pl => pl.id === id);
                      return <option key={id} value={id}>{p?.name}</option>;
                    })}
                  </select>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label className="form-label">🏏 Non-Striker Batsman ({batTeamObj.name})</label>
                  <select
                    className="form-control"
                    value={nonStrikerId}
                    onChange={(e) => setNonStrikerId(e.target.value)}
                  >
                    {playingBatSquad.map(id => {
                      const p = batTeamObj.players.find(pl => pl.id === id);
                      return <option key={id} value={id} disabled={id === strikerId}>{p?.name}</option>;
                    })}
                  </select>
                </div>

                <div style={{ marginBottom: '8px' }}>
                  <label className="form-label">🥎 Opening Bowler ({bowlTeamObj.name})</label>
                  <select
                    className="form-control"
                    value={openingBowlerId}
                    onChange={(e) => setOpeningBowlerId(e.target.value)}
                  >
                    {playingBowlSquad.map(id => {
                      const p = bowlTeamObj.players.find(pl => pl.id === id);
                      return <option key={id} value={id}>{p?.name}</option>;
                    })}
                  </select>
                </div>
              </div>
            );
          })()}

          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStage('toss')}>
              Back
            </button>
            <button type="button" className="btn btn-primary" style={{ flex: 2 }} onClick={handleStartMatch}>
              Start Match 🚀
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
