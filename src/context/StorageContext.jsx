import React, { createContext, useState, useEffect } from 'react';
import { SAMPLE_TEAMS, generateSampleMatches, generateSampleTournaments } from '../utils/sampleData';
import { rebuildInningsState, calculateTournamentNRR } from '../utils/cricketEngine';

export const StorageContext = createContext();

export const StorageProvider = ({ children }) => {
  const [teams, setTeams] = useState([]);
  const [matches, setMatches] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [ongoingMatch, setOngoingMatch] = useState(null);

  // Load initial data
  useEffect(() => {
    // 1. Teams
    const storedTeams = localStorage.getItem('gullyscore_teams');
    let loadedTeams = [];
    if (storedTeams) {
      loadedTeams = JSON.parse(storedTeams);
      setTeams(loadedTeams);
    } else {
      loadedTeams = SAMPLE_TEAMS;
      setTeams(loadedTeams);
      localStorage.setItem('gullyscore_teams', JSON.stringify(loadedTeams));
    }

    // 2. Matches
    const storedMatches = localStorage.getItem('gullyscore_matches');
    let loadedMatches = [];
    if (storedMatches) {
      loadedMatches = JSON.parse(storedMatches);
      setMatches(loadedMatches);
    } else {
      loadedMatches = generateSampleMatches();
      // Rebuild and enrich sample matches with calculated innings state
      const enrichedMatches = loadedMatches.map(match => {
        const inn1 = rebuildInningsState(match.squadA, match.squadB, match.overs, match.balls1, match.settings, match.balls1[0]?.bowlerId || match.squadB[0]);
        let inn2 = null;
        if (match.balls2) {
          const target = inn1.runs + 1;
          inn2 = rebuildInningsState(match.squadB, match.squadA, match.overs, match.balls2, {
            ...match.settings,
            target
          }, match.balls2[0]?.bowlerId || match.squadA[0]);
        }
        return {
          ...match,
          innings: [inn1, inn2]
        };
      });
      loadedMatches = enrichedMatches;
      setMatches(enrichedMatches);
      localStorage.setItem('gullyscore_matches', JSON.stringify(enrichedMatches));
    }

    // 3. Tournaments
    const storedTournaments = localStorage.getItem('gullyscore_tournaments');
    if (storedTournaments) {
      setTournaments(JSON.parse(storedTournaments));
    } else {
      const loadedTournaments = generateSampleTournaments(loadedMatches);
      setTournaments(loadedTournaments);
      localStorage.setItem('gullyscore_tournaments', JSON.stringify(loadedTournaments));
    }

    // 4. Ongoing Match
    const storedOngoing = localStorage.getItem('gullyscore_ongoing_match');
    if (storedOngoing) {
      setOngoingMatch(JSON.parse(storedOngoing));
    }
  }, []);

  // Save changes helper
  const saveTeams = (newTeams) => {
    setTeams(newTeams);
    localStorage.setItem('gullyscore_teams', JSON.stringify(newTeams));
  };

  const saveMatches = (newMatches) => {
    setMatches(newMatches);
    localStorage.setItem('gullyscore_matches', JSON.stringify(newMatches));
  };

  const saveTournaments = (newTournaments) => {
    setTournaments(newTournaments);
    localStorage.setItem('gullyscore_tournaments', JSON.stringify(newTournaments));
  };

  // Team management actions
  const addTeam = (name, color, playerNames) => {
    const newTeam = {
      id: `team-${Math.random().toString(36).substring(2, 9)}`,
      name,
      color: color || '#2979ff',
      players: playerNames.map(pName => ({
        id: `p-${Math.random().toString(36).substring(2, 9)}`,
        name: pName.trim()
      }))
    };
    const updated = [...teams, newTeam];
    saveTeams(updated);
    return newTeam;
  };

  const deleteTeam = (teamId) => {
    const updated = teams.filter(t => t.id !== teamId);
    saveTeams(updated);
  };

  const updateTeam = (teamId, updatedTeam) => {
    const updated = teams.map(t => t.id === teamId ? updatedTeam : t);
    saveTeams(updated);
  };

  // Match actions
  const addMatch = (match) => {
    const updated = [match, ...matches];
    saveMatches(updated);
    
    // If this match belongs to a tournament, update tournament state
    if (match.tournamentId) {
      updateTournamentMatchResult(match.tournamentId, match.id, match.result.winnerId);
    }
  };

  const deleteMatch = (matchId) => {
    const updated = matches.filter(m => m.id !== matchId);
    saveMatches(updated);
  };

  // Ongoing Match persistence (recovers match if app refreshes)
  const saveOngoingMatchState = (matchState) => {
    setOngoingMatch(matchState);
    localStorage.setItem('gullyscore_ongoing_match', JSON.stringify(matchState));
  };

  const clearOngoingMatchState = () => {
    setOngoingMatch(null);
    localStorage.removeItem('gullyscore_ongoing_match');
  };

  // Tournaments actions
  const addTournament = (name, teamIds, overs) => {
    const tournamentId = `tour-${Math.random().toString(36).substring(2, 9)}`;
    
    // Generate Round Robin Fixtures
    const fixtures = [];
    const n = teamIds.length;
    const list = [...teamIds];
    
    // If odd number of teams, add a dummy team for bye
    const hasBye = n % 2 !== 0;
    if (hasBye) {
      list.push('BYE');
    }
    
    const rounds = list.length - 1;
    const half = list.length / 2;
    
    for (let round = 0; round < rounds; round++) {
      for (let i = 0; i < half; i++) {
        const teamA = list[i];
        const teamB = list[list.length - 1 - i];
        
        if (teamA !== 'BYE' && teamB !== 'BYE') {
          fixtures.push({
            id: `match-fixture-${Math.random().toString(36).substring(2, 9)}`,
            teamAId: teamA,
            teamBId: teamB,
            status: 'scheduled',
            winnerId: null
          });
        }
      }
      // Rotate list (keep first element fixed)
      list.splice(1, 0, list.pop());
    }

    const pointsTable = teamIds.map(tId => ({
      teamId: tId,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      points: 0,
      nrr: 0
    }));

    const newTournament = {
      id: tournamentId,
      name,
      teams: teamIds,
      settings: { overs },
      matches: fixtures,
      pointsTable
    };

    const updated = [newTournament, ...tournaments];
    saveTournaments(updated);
    return newTournament;
  };

  const updateTournamentMatchResult = (tournamentId, fixtureId, winnerId, isTie = false) => {
    const updatedTournaments = tournaments.map(tour => {
      if (tour.id !== tournamentId) return tour;

      // Update match status
      const updatedMatches = tour.matches.map(m => {
        if (m.id === fixtureId || (m.teamAId === winnerId && m.teamBId === winnerId)) {
          // This matches the fixture played
          return { ...m, status: 'completed', winnerId, isTie };
        }
        return m;
      });

      // Recalculate Points Table
      // 1. Gather all completed matches for this tournament
      const completedTournamentMatches = matches.map(m => {
        if (m.id === fixtureId) {
          // Add the newly completed match
          return { ...m, status: 'completed', result: { winnerId } };
        }
        return m;
      }).filter(m => m.tournamentId === tournamentId && m.status === 'completed');

      // Add matches in the tournament schema that were completed
      const activeMatchIds = completedTournamentMatches.map(m => m.id);
      
      const tourPointsTable = tour.teams.map(tId => {
        let played = 0;
        let won = 0;
        let lost = 0;
        let tied = 0;

        // Calculate W/L/D
        completedTournamentMatches.forEach(cm => {
          const isTeamA = cm.teamA.id === tId;
          const isTeamB = cm.teamB.id === tId;
          if (!isTeamA && !isTeamB) return;

          played++;
          if (cm.result.winnerId === 'tie' || cm.result.isTie) {
            tied++;
          } else if (cm.result.winnerId === tId) {
            won++;
          } else {
            lost++;
          }
        });

        // Add 2 points for win, 1 for tie/no result
        const points = (won * 2) + (tied * 1);
        
        // Net Run Rate
        const nrr = calculateTournamentNRR(completedTournamentMatches, tId);

        return {
          teamId: tId,
          played,
          won,
          lost,
          tied,
          points,
          nrr
        };
      });

      // Sort points table: points DESC, NRR DESC
      tourPointsTable.sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        return b.nrr - a.nrr;
      });

      return {
        ...tour,
        matches: updatedMatches,
        pointsTable: tourPointsTable
      };
    });

    saveTournaments(updatedTournaments);
  };

  const deleteTournament = (tournamentId) => {
    const updated = tournaments.filter(t => t.id !== tournamentId);
    saveTournaments(updated);
  };

  // Compile individual player statistics from completed match history
  const getPlayerStats = (playerId) => {
    const stats = {
      batting: {
        matches: 0,
        innings: 0,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        notOuts: 0,
        highScore: 0,
        average: 0,
        strikeRate: 0,
        fifties: 0,
        hundreds: 0
      },
      bowling: {
        matches: 0,
        overs: "0.0",
        balls: 0,
        maidens: 0,
        runsConceded: 0,
        wickets: 0,
        economy: 0,
        average: 0,
        wides: 0,
        noballs: 0,
        bestBowling: { wickets: 0, runs: 999 } // lower runs are better
      }
    };

    let bowledInMatches = 0;

    matches.forEach(match => {
      if (match.status !== 'completed') return;

      const isA = match.squadA.includes(playerId);
      const isB = match.squadB.includes(playerId);
      if (!isA && !isB) return;

      // Player was in the squad
      let playedInMatch = false;

      // 1. Process Batting Stats
      match.innings.forEach(inn => {
        if (!inn) return;
        const bStat = inn.batsmenStats.find(p => p.id === playerId);
        if (bStat) {
          playedInMatch = true;
          stats.batting.innings += 1;
          stats.batting.runs += bStat.runs;
          stats.batting.balls += bStat.balls;
          stats.batting.fours += bStat.fours;
          stats.batting.sixes += bStat.sixes;

          if (!bStat.out) {
            stats.batting.notOuts += 1;
          }

          if (bStat.runs > stats.batting.highScore) {
            stats.batting.highScore = bStat.runs;
          }

          if (bStat.runs >= 100) {
            stats.batting.hundreds += 1;
          } else if (bStat.runs >= 50) {
            stats.batting.fifties += 1;
          }
        }
      });

      // 2. Process Bowling Stats
      let bowledThisMatch = false;
      let matchBowlStats = null;
      match.innings.forEach(inn => {
        if (!inn) return;
        const bowlStat = inn.bowlersStats.find(p => p.id === playerId);
        if (bowlStat && bowlStat.balls > 0) {
          playedInMatch = true;
          bowledThisMatch = true;
          matchBowlStats = bowlStat;
          
          stats.bowling.balls += bowlStat.balls;
          stats.bowling.maidens += bowlStat.maidens;
          stats.bowling.runsConceded += bowlStat.runs;
          stats.bowling.wickets += bowlStat.wickets;
          stats.bowling.wides += bowlStat.wides || 0;
          stats.bowling.noballs += bowlStat.noballs || 0;
        }
      });

      if (playedInMatch) {
        stats.batting.matches += 1;
      }
      if (bowledThisMatch) {
        bowledInMatches++;
        // Check if this is the best bowling figures in a match
        const best = stats.bowling.bestBowling;
        const currWkts = matchBowlStats.wickets;
        const currRuns = matchBowlStats.runs;
        
        if (currWkts > best.wickets) {
          stats.bowling.bestBowling = { wickets: currWkts, runs: currRuns };
        } else if (currWkts === best.wickets && currWkts > 0 && currRuns < best.runs) {
          stats.bowling.bestBowling = { wickets: currWkts, runs: currRuns };
        }
      }
    });

    stats.bowling.matches = bowledInMatches;

    // Batting Calculations
    const dismissals = stats.batting.innings - stats.batting.notOuts;
    stats.batting.average = dismissals > 0 
      ? parseFloat((stats.batting.runs / dismissals).toFixed(2)) 
      : (stats.batting.runs > 0 ? stats.batting.runs : 0);
      
    stats.batting.strikeRate = stats.batting.balls > 0 
      ? parseFloat(((stats.batting.runs / stats.batting.balls) * 100).toFixed(2)) 
      : 0;

    // Bowling Calculations
    if (stats.bowling.balls > 0) {
      const totalOvers = Math.floor(stats.bowling.balls / 6);
      const remainderBalls = stats.bowling.balls % 6;
      stats.bowling.overs = `${totalOvers}.${remainderBalls}`;
      
      const oversFraction = stats.bowling.balls / 6;
      stats.bowling.economy = parseFloat((stats.bowling.runsConceded / oversFraction).toFixed(2));
      stats.bowling.average = stats.bowling.wickets > 0 
        ? parseFloat((stats.bowling.runsConceded / stats.bowling.wickets).toFixed(2)) 
        : 0;
    } else {
      stats.bowling.overs = "0.0";
      stats.bowling.economy = 0;
      stats.bowling.average = 0;
    }

    if (stats.bowling.bestBowling.runs === 999) {
      stats.bowling.bestBowling = { wickets: 0, runs: 0 };
    }

    return stats;
  };

  return (
    <StorageContext.Provider value={{
      teams,
      matches,
      tournaments,
      ongoingMatch,
      addTeam,
      deleteTeam,
      updateTeam,
      addMatch,
      deleteMatch,
      saveOngoingMatchState,
      clearOngoingMatchState,
      addTournament,
      deleteTournament,
      updateTournamentMatchResult,
      getPlayerStats
    }}>
      {children}
    </StorageContext.Provider>
  );
};
