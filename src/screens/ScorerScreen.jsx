import React, { useState, useContext, useEffect } from 'react';
import { StorageContext } from '../context/StorageContext';
import { rebuildInningsState, isInningsComplete, calculateRunRate, ballsToOversString, analyzeBestPerformers } from '../utils/cricketEngine';
import Scorecard from '../components/Scorecard';
import WicketModal from '../components/WicketModal';

export default function ScorerScreen({ setScreen, setSelectedMatchId }) {
  const { ongoingMatch, saveOngoingMatchState, clearOngoingMatchState, addMatch, teams } = useContext(StorageContext);

  const [activeTab, setActiveTab] = useState('scorer'); // 'scorer' or 'scorecard'

  // Combos / Toggles for extras
  const [activeExtra, setActiveExtra] = useState(null); // 'wd', 'nb', 'by', 'lb'

  // Modals state
  const [isWicketModalOpen, setIsWicketModalOpen] = useState(false);
  const [isBowlerPickerOpen, setIsBowlerPickerOpen] = useState(false);
  const [selectedBowlerId, setSelectedBowlerId] = useState('');
  const [isWidePickerOpen, setIsWidePickerOpen] = useState(false);
  const [isNoBallPickerOpen, setIsNoBallPickerOpen] = useState(false);
  
  // Innings transition overlay state
  const [isInningsBreak, setIsInningsBreak] = useState(false);
  const [isMatchComplete, setIsMatchComplete] = useState(false);
  const [potmId, setPotmId] = useState('');
  const [isTieOverlayOpen, setIsTieOverlayOpen] = useState(false);
  const [pendingTieMatchState, setPendingTieMatchState] = useState(null);

  // Ball Editor State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingBallIndex, setEditingBallIndex] = useState(-1); // index in full balls array
  const [editBallType, setEditBallType] = useState('normal'); // 'normal', 'wd', 'nb', 'by', 'lb'
  const [editBallRuns, setEditBallRuns] = useState(0);
  const [editBallWicket, setEditBallWicket] = useState(false);
  const [editWicketType, setEditWicketType] = useState('bowled');
  const [editDismissedId, setEditDismissedId] = useState('');
  const [editFielderId, setEditFielderId] = useState('');
  const [editNewBatsmanId, setEditNewBatsmanId] = useState('');

  // Local state copy of ongoingMatch to ensure rapid touch updates
  const [match, setMatch] = useState(ongoingMatch);

  useEffect(() => {
    setMatch(ongoingMatch);
  }, [ongoingMatch]);

  useEffect(() => {
    if (isMatchComplete && match) {
      const { suggestedPotm } = analyzeBestPerformers(match, teams);
      if (suggestedPotm && suggestedPotm.id && !potmId) {
        setPotmId(suggestedPotm.id);
      }
    }
  }, [isMatchComplete, match, teams, potmId]);

  if (!match) {
    return (
      <div className="empty-state">
        <span className="empty-state-title">No Active Match</span>
        <p className="empty-state-subtitle">Go to Dashboard and click "New Match" to start.</p>
        <button type="button" className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => setScreen('setup')}>
          Setup Match
        </button>
      </div>
    );
  }

  // Derived state from innings (with safe fallback during transitions)
  let inningsIdx = match.currentInnings - 1;
  if (!match.innings[inningsIdx]) {
    inningsIdx = Math.max(0, inningsIdx - 1);
  }
  const currentInnings = match.innings[inningsIdx];
  
  // Team configurations
  const isFirstInnings = match.currentInnings === 1;
  const isBattingA = match.currentInnings === 1 || match.currentInnings === 4;
  const battingTeam = isBattingA ? match.teamA : match.teamB;
  const bowlingTeam = isBattingA ? match.teamB : match.teamA;
  
  // Find playing squad objects
  const batTeamObj = teams.find(t => t.id === battingTeam.id);
  const bowlTeamObj = teams.find(t => t.id === bowlingTeam.id);
  
  const battingSquadIds = isBattingA ? match.squadA : match.squadB;
  const bowlingSquadIds = isBattingA ? match.squadB : match.squadA;
  
  const battingSquadPlayers = batTeamObj ? batTeamObj.players.filter(p => battingSquadIds.includes(p.id)) : [];
  const bowlingSquadPlayers = bowlTeamObj ? bowlTeamObj.players.filter(p => bowlingSquadIds.includes(p.id)) : [];

  const teamAPlayers = teams.find(t => t.id === match.teamA.id)?.players.filter(p => match.squadA.includes(p.id)) || [];
  const teamBPlayers = teams.find(t => t.id === match.teamB.id)?.players.filter(p => match.squadB.includes(p.id)) || [];

  // Striker / Non-Striker details
  const striker = battingSquadPlayers.find(p => p.id === currentInnings?.strikerId);
  const nonStriker = battingSquadPlayers.find(p => p.id === currentInnings?.nonStrikerId);
  
  // Striker/Non-Striker stats
  const strikerStats = currentInnings?.batsmenStats?.find(b => b.id === currentInnings.strikerId);
  const nonStrikerStats = currentInnings?.batsmenStats?.find(b => b.id === currentInnings.nonStrikerId);

  // Active Bowler details
  // The bowler is determined by the last ball's bowlerId, or the selected opening bowler.
  // Wait, we can keep track of the current bowler in a state or extract it from bowler list
  const currentBowlerId = currentInnings?.currentOverBalls[0]?.bowlerId || 
                           (currentInnings?.oversLog[currentInnings.oversLog.length - 1]?.bowlerId) ||
                           match.innings[inningsIdx]?.bowlersStats[0]?.id; // fallback

  const activeBowlerId = currentInnings?.currentBowlerId || null;
  const activeBowler = bowlingSquadPlayers.find(p => p.id === activeBowlerId);
  const activeBowlerStats = currentInnings?.bowlersStats?.find(b => b.id === activeBowlerId);

  // Current over balls list
  const overBalls = currentInnings?.currentOverBalls || [];

  // Target run calculation (if 2nd Innings or Super Over 2)
  const target = (match.currentInnings === 1 || match.currentInnings === 3) 
    ? null 
    : (match.currentInnings === 2 ? (match.innings[0].runs + 1) : (match.innings[2].runs + 1));
  const runsNeeded = target ? (target - (currentInnings?.runs || 0)) : null;
  
  // Calculate Balls remaining (Super Over is 1 over limit)
  const maxOvers = (match.currentInnings === 3 || match.currentInnings === 4) ? 1 : match.overs;
  const totalBallsLimit = maxOvers * 6;
  const ballsRemaining = totalBallsLimit - (currentInnings?.ballsCount || 0);
  
  // Run Rates
  const crr = calculateRunRate(currentInnings?.runs || 0, currentInnings?.ballsCount || 0);
  const rrr = (target && ballsRemaining > 0) ? parseFloat(((runsNeeded / ballsRemaining) * 6).toFixed(2)) : 0;

  // Run scoring handler
  const scoreBall = (runsScored, options = {}) => {
    // 1. Get list of balls in current innings
    const getBallsKey = (innNum) => {
      if (innNum === 1) return 'balls1';
      if (innNum === 2) return 'balls2';
      if (innNum === 3) return 'balls3';
      if (innNum === 4) return 'balls4';
      return 'balls1';
    };
    const ballsKey = getBallsKey(match.currentInnings);
    const ballsList = [...(match[ballsKey] || [])];

    // Determine bowler ID
    // If over has completed, bowler picker must be forced before scoring.
    let bowlerId = activeBowlerId;
    if (!bowlerId) {
      setIsBowlerPickerOpen(true);
      return;
    }

    const ballExtraType = options.extraType !== undefined ? options.extraType : activeExtra;
    const ballOffBat = options.offBat !== undefined ? options.offBat : !['wd', 'by', 'lb'].includes(ballExtraType);
    
    let extraRuns = 0;
    if (ballExtraType === 'wd' || ballExtraType === 'by' || ballExtraType === 'lb') {
      extraRuns = runsScored;
    } else if (ballExtraType === 'nb' && !ballOffBat) {
      extraRuns = runsScored; // byes run on no-ball
    }

    // 2. Compile new ball object
    const newBall = {
      batsmanId: currentInnings.strikerId,
      bowlerId: bowlerId,
      runs: runsScored,
      extraType: ballExtraType,
      extraRuns: extraRuns,
      offBat: ballOffBat,
      isWicket: !!options.isWicket,
      wicket: options.isWicket ? options.wicket : null
    };

    ballsList.push(newBall);

    // 3. Rebuild Innings State using engine
    const getSquadOrders = (innNum) => {
      if (innNum === 1 || innNum === 4) {
        return { batSquad: match.squadA, bowlSquad: match.squadB };
      } else {
        return { batSquad: match.squadB, bowlSquad: match.squadA };
      }
    };
    const { batSquad: squadAOrder, bowlSquad: squadBOrder } = getSquadOrders(match.currentInnings);

    const rebuiltInnings = rebuildInningsState(
      squadAOrder,
      squadBOrder,
      match.currentInnings >= 3 ? 1 : match.overs,
      ballsList,
      {
        ...match.settings,
        isSuperOver: match.currentInnings >= 3
      },
      currentInnings.initialBowlerId
    );

    // 4. Check if innings is complete
    const isCompleted = isInningsComplete(
      rebuiltInnings,
      match.currentInnings >= 3 ? 1 : match.overs,
      squadAOrder.length,
      target
    );

    // 5. Update Match State
    const updatedInnings = [...match.innings];
    updatedInnings[inningsIdx] = rebuiltInnings;

    let nextInningsNum = match.currentInnings;
    let nextStatus = 'ongoing';
    let result = null;

    let proceedToInningsBreak = false;
    let proceedToMatchComplete = false;
    let proceedToTieDecision = false;

    if (isCompleted) {
      if (match.currentInnings === 1) {
        // Innings 1 completes -> Go to innings break
        nextInningsNum = 2;
        proceedToInningsBreak = true;
      } else if (match.currentInnings === 3) {
        // Super Over Innings 1 completes -> Go to innings break
        nextInningsNum = 4;
        proceedToInningsBreak = true;
      } else if (match.currentInnings === 2) {
        // Innings 2 completes -> Match Complete
        const targetRun = match.innings[0].runs + 1;
        const runs2 = rebuiltInnings.runs;
        const wkts2 = rebuiltInnings.wickets;
        const squadSize = match.squadA.length; // team squad sizes
        
        let winnerId = '';
        let winnerName = '';
        let margin = '';
        let text = '';

        if (runs2 >= targetRun) {
          // Team B chased (Batting in 2nd innings)
          winnerId = match.teamB.id;
          winnerName = match.teamB.name;
          const wicketsLeft = (squadSize - 1) - wkts2;
          margin = `${wicketsLeft} wickets`;
          text = `${winnerName} won by ${wicketsLeft} wickets`;
        } else if (runs2 < targetRun - 1) {
          // Team A defended
          winnerId = match.teamA.id;
          winnerName = match.teamA.name;
          const runMargin = (targetRun - 1) - runs2;
          margin = `${runMargin} runs`;
          text = `${winnerName} won by ${runMargin} runs`;
        } else {
          // Tie
          winnerId = 'tie';
          winnerName = 'Tie';
          margin = 'scores level';
          text = 'Match Tied (Scores Level)';
        }

        result = { winnerId, winnerName, margin, text };

        if (winnerId === 'tie') {
          proceedToTieDecision = true;
        } else {
          nextStatus = 'completed';
          proceedToMatchComplete = true;
        }
      } else if (match.currentInnings === 4) {
        // Super Over Innings 2 completes -> Match Complete
        nextStatus = 'completed';
        proceedToMatchComplete = true;

        const superTargetRun = match.innings[2].runs + 1;
        const runsSO = rebuiltInnings.runs;
        
        let winnerId = '';
        let winnerName = '';
        let text = '';

        if (runsSO >= superTargetRun) {
          winnerId = match.teamA.id;
          winnerName = match.teamA.name;
          text = `${winnerName} won via Super Over`;
        } else if (runsSO < superTargetRun - 1) {
          winnerId = match.teamB.id;
          winnerName = match.teamB.name;
          text = `${winnerName} won via Super Over`;
        } else {
          winnerId = 'tie';
          winnerName = 'Tie';
          text = 'Match Tied (Super Over Tied)';
        }

        result = { winnerId, winnerName, margin: 'Super Over', text };
      }
    }

    const updatedMatch = {
      ...match,
      [ballsKey]: ballsList,
      innings: updatedInnings,
      currentInnings: nextInningsNum,
      status: nextStatus,
      result
    };

    if (proceedToTieDecision) {
      setPendingTieMatchState(updatedMatch);
      setIsTieOverlayOpen(true);
    } else {
      saveOngoingMatchState(updatedMatch);
    }

    // Check if over completed (6 legal balls)
    const wasOverComplete = rebuiltInnings.currentOverBalls.length === 0 && rebuiltInnings.ballsCount > 0 && rebuiltInnings.ballsCount % 6 === 0;
    
    // Clear extra states
    setActiveExtra(null);

    // Trigger UI panels
    if (proceedToMatchComplete) {
      setIsMatchComplete(true);
    } else if (proceedToInningsBreak) {
      setIsInningsBreak(true);
    } else if (wasOverComplete) {
      // Force selection of new bowler
      setIsBowlerPickerOpen(true);
    }
  };

  // Undo Last Ball
  const handleUndo = () => {
    const getBallsKey = (innNum) => {
      if (innNum === 1) return 'balls1';
      if (innNum === 2) return 'balls2';
      if (innNum === 3) return 'balls3';
      if (innNum === 4) return 'balls4';
      return 'balls1';
    };
    const ballsKey = getBallsKey(match.currentInnings);
    const ballsList = [...(match[ballsKey] || [])];

    if (ballsList.length === 0) {
      alert('No balls to undo in this innings.');
      return;
    }

    // Remove last ball
    ballsList.pop();

    const getSquadOrders = (innNum) => {
      if (innNum === 1 || innNum === 4) {
        return { batSquad: match.squadA, bowlSquad: match.squadB };
      } else {
        return { batSquad: match.squadB, bowlSquad: match.squadA };
      }
    };
    const { batSquad: squadAOrder, bowlSquad: squadBOrder } = getSquadOrders(match.currentInnings);

    const rebuiltInnings = rebuildInningsState(
      squadAOrder,
      squadBOrder,
      match.currentInnings >= 3 ? 1 : match.overs,
      ballsList,
      {
        ...match.settings,
        isSuperOver: match.currentInnings >= 3
      },
      currentInnings.initialBowlerId
    );

    const updatedInnings = [...match.innings];
    updatedInnings[inningsIdx] = rebuiltInnings;

    const updatedMatch = {
      ...match,
      [ballsKey]: ballsList,
      innings: updatedInnings
    };

    saveOngoingMatchState(updatedMatch);
  };

  // Bowler Selection
  const handleSelectBowler = (bowlerId) => {
    const updatedInnings = {
      ...currentInnings,
      currentBowlerId: bowlerId
    };
    
    // If this bowler is selected for the first over and we didn't have an initial bowler,
    // set it as initialBowlerId so rebuild works correctly.
    if (currentInnings.ballsCount === 0 && !currentInnings.initialBowlerId) {
      updatedInnings.initialBowlerId = bowlerId;
    }
    
    const updatedInningsList = [...match.innings];
    updatedInningsList[inningsIdx] = updatedInnings;

    const updatedMatch = {
      ...match,
      innings: updatedInningsList
    };
    setMatch(updatedMatch);
    saveOngoingMatchState(updatedMatch);
    setIsBowlerPickerOpen(false);
  };

  // Swap Strike manually
  const handleSwapStrike = () => {
    const updatedInnings = {
      ...currentInnings,
      strikerId: currentInnings.nonStrikerId,
      nonStrikerId: currentInnings.strikerId
    };
    const updatedInningsList = [...match.innings];
    updatedInningsList[inningsIdx] = updatedInnings;

    saveOngoingMatchState({
      ...match,
      innings: updatedInningsList
    });
  };

  // Retire Striker
  const handleRetireBatsman = () => {
    const batIds = currentInnings.batsmenStats.filter(b => b.out || b.id === currentInnings.strikerId || b.id === currentInnings.nonStrikerId).map(b => b.id);
    const unbatted = battingSquadPlayers.filter(p => !batIds.includes(p.id));

    if (unbatted.length === 0) {
      alert('No batsmen remaining in the squad to replace.');
      return;
    }

    const newBatId = prompt(
      `Select batsman to replace retired player:\n` + 
      unbatted.map((b, i) => `${i + 1}. ${b.name}`).join('\n')
    );

    if (!newBatId) return;
    const idx = parseInt(newBatId, 10) - 1;
    if (isNaN(idx) || idx < 0 || idx >= unbatted.length) {
      alert('Invalid selection.');
      return;
    }

    const selectedNewBat = unbatted[idx];
    
    // Record retirement ball
    scoreBall(0, {
      isWicket: true,
      wicket: {
        type: 'retired',
        playerOutId: currentInnings.strikerId,
        newBatsmanId: selectedNewBat.id,
        bowlerName: activeBowler?.name || 'Bowler'
      }
    });
  };

  // 2nd Innings initialization
  const handleStartSecondInnings = () => {
    setIsInningsBreak(false);

    if (match.currentInnings === 4) {
      // Super Over Innings 2 Opener selection
      const squad2Batting = match.squadA; // Team A chases
      const squad2Bowling = match.squadB; // Team B bowls

      const strId = squad2Batting[0];
      const nstrId = squad2Batting[1];
      const openerBowlId = squad2Bowling[0];

      const innings4State = {
        runs: 0,
        wickets: 0,
        ballsCount: 0,
        overs: '0.0',
        strikerId: strId,
        nonStrikerId: nstrId,
        currentBowlerId: openerBowlId,
        initialBowlerId: openerBowlId,
        batsmenStats: squad2Batting.map(id => ({
          id, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, outDesc: 'not out', bowlerId: null, fielderId: null
        })),
        bowlersStats: squad2Bowling.map(id => ({
          id, overs: '0.0', balls: 0, maidens: 0, runs: 0, wickets: 0, wides: 0, noballs: 0
        })),
        extras: { wide: 0, noball: 0, bye: 0, legbye: 0, total: 0 },
        fow: [],
        oversLog: [],
        currentOverBalls: [],
        isFreeHit: false,
        isSuperOver: true
      };

      const updatedMatch = {
        ...match,
        currentInnings: 4,
        balls4: [],
        innings: [...match.innings, innings4State]
      };

      setMatch(updatedMatch);
      saveOngoingMatchState(updatedMatch);
      setIsBowlerPickerOpen(true);
      return;
    }

    // Initializing 2nd Innings Openers
    const squad2Batting = match.squadB; // bowling team from innings 1
    const squad2Bowling = match.squadA; // batting team from innings 1

    const batTeam = teams.find(t => t.id === match.teamB.id);
    const bowlTeam = teams.find(t => t.id === match.teamA.id);

    const strId = squad2Batting[0];
    const nstrId = squad2Batting[1];
    const openerBowlId = squad2Bowling[0];

    const targetVal = match.innings[0].runs + 1;

    const innings2State = {
      runs: 0,
      wickets: 0,
      ballsCount: 0,
      overs: '0.0',
      strikerId: strId,
      nonStrikerId: nstrId,
      currentBowlerId: openerBowlId,
      initialBowlerId: openerBowlId,
      batsmenStats: squad2Batting.map(id => ({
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
      bowlersStats: squad2Bowling.map(id => ({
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
    };

    const updatedMatch = {
      ...match,
      currentInnings: 2,
      balls2: [],
      innings: [match.innings[0], innings2State]
    };

    setMatch(updatedMatch);
    saveOngoingMatchState(updatedMatch);
  };

  const handleDeclareTie = () => {
    if (!pendingTieMatchState) return;
    
    // Save match as completed tie
    const completedMatch = {
      ...pendingTieMatchState,
      status: 'completed'
    };
    saveOngoingMatchState(completedMatch);
    setMatch(completedMatch);
    setIsTieOverlayOpen(false);
    setIsMatchComplete(true);
  };

  const handlePlaySuperOver = () => {
    if (!pendingTieMatchState) return;

    // Reset settings for Super Over: 1 over, 2 wickets
    const superOverInnings1 = {
      runs: 0,
      wickets: 0,
      ballsCount: 0,
      overs: '0.0',
      strikerId: pendingTieMatchState.squadB[0],
      nonStrikerId: pendingTieMatchState.squadB[1],
      currentBowlerId: pendingTieMatchState.squadA[0],
      initialBowlerId: pendingTieMatchState.squadA[0],
      batsmenStats: pendingTieMatchState.squadB.map(id => ({
        id, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, outDesc: 'not out', bowlerId: null, fielderId: null
      })),
      bowlersStats: pendingTieMatchState.squadA.map(id => ({
        id, overs: '0.0', balls: 0, maidens: 0, runs: 0, wickets: 0, wides: 0, noballs: 0
      })),
      extras: { wide: 0, noball: 0, bye: 0, legbye: 0, total: 0 },
      fow: [],
      oversLog: [],
      currentOverBalls: [],
      isFreeHit: false,
      isSuperOver: true
    };

    const superOverMatchState = {
      ...pendingTieMatchState,
      currentInnings: 3,
      innings: [
        pendingTieMatchState.innings[0],
        pendingTieMatchState.innings[1],
        superOverInnings1
      ],
      balls3: [],
      status: 'ongoing',
      result: null
    };

    saveOngoingMatchState(superOverMatchState);
    setMatch(superOverMatchState);
    setIsTieOverlayOpen(false);
    
    // Force Bowler selection for Super Over
    setIsBowlerPickerOpen(true);
  };

  // Wicket recording handler
  const handleWicketSubmit = (wicketData) => {
    setIsWicketModalOpen(false);
    scoreBall(0, {
      isWicket: true,
      wicket: wicketData
    });
  };

  // Complete Match & POTM select
  const handleCompleteMatch = () => {
    const { suggestedPotm } = analyzeBestPerformers(match, teams);
    const finalPotmId = suggestedPotm ? suggestedPotm.id : (potmId || null);

    const finalCompletedMatch = {
      ...match,
      status: 'completed',
      playerOfTheMatch: finalPotmId
    };

    // Save to match history array
    addMatch(finalCompletedMatch);
    clearOngoingMatchState();
    
    setSelectedMatchId(match.id);
    setScreen('history'); // route to history detail
  };

  // Over timeline ball clicked -> Open Ball Editor
  const handleBallClick = (ballIndexInOver) => {
    // 1. Resolve clicked ball's index in the full innings balls array
    const completedOversBalls = currentInnings.oversLog.reduce((acc, curr) => acc + curr.balls.length, 0);
    const indexInFullList = completedOversBalls + ballIndexInOver;
    const getBallsKey = (innNum) => {
      if (innNum === 1) return 'balls1';
      if (innNum === 2) return 'balls2';
      if (innNum === 3) return 'balls3';
      if (innNum === 4) return 'balls4';
      return 'balls1';
    };
    const ballsKey = getBallsKey(match.currentInnings);
    const ballObj = match[ballsKey][indexInFullList];

    if (!ballObj) return;

    setEditingBallIndex(indexInFullList);
    setEditBallType(ballObj.extraType || 'normal');
    setEditBallRuns(ballObj.runs);
    setEditBallWicket(ballObj.isWicket);
    
    if (ballObj.isWicket) {
      setEditWicketType(ballObj.wicket.type);
      setEditDismissedId(ballObj.wicket.playerOutId);
      setEditFielderId(ballObj.wicket.fielderId || '');
    }

    // Determine unbatted squad
    const battedIds = currentInnings.batsmenStats.filter(b => b.out || b.id === currentInnings.strikerId || b.id === currentInnings.nonStrikerId).map(b => b.id);
    const unbatted = battingSquadPlayers.filter(p => !battedIds.includes(p.id));
    if (unbatted.length > 0) {
      setEditNewBatsmanId(unbatted[0].id);
    } else {
      setEditNewBatsmanId('');
    }

    setIsEditModalOpen(true);
  };

  // Save Ball Edit Action
  const handleSaveBallEdit = (e) => {
    e.preventDefault();
    const getBallsKey = (innNum) => {
      if (innNum === 1) return 'balls1';
      if (innNum === 2) return 'balls2';
      if (innNum === 3) return 'balls3';
      if (innNum === 4) return 'balls4';
      return 'balls1';
    };
    const ballsKey = getBallsKey(match.currentInnings);
    const ballsList = [...(match[ballsKey] || [])];

    // Compile edited ball object
    const originalBall = ballsList[editingBallIndex];
    const editedBall = {
      ...originalBall,
      runs: editBallRuns,
      extraType: editBallType === 'normal' ? null : editBallType,
      extraRuns: ['wd', 'by', 'lb'].includes(editBallType) ? editBallRuns : 0,
      offBat: !['wd', 'by', 'lb'].includes(editBallType),
      isWicket: editBallWicket,
      wicket: editBallWicket ? {
        type: editWicketType,
        playerOutId: editDismissedId,
        fielderId: editFielderId || null,
        fielderName: editFielderId ? bowlingSquadPlayers.find(p => p.id === editFielderId)?.name : null,
        newBatsmanId: editNewBatsmanId || null,
        bowlerName: bowlingSquadPlayers.find(p => p.id === originalBall.bowlerId)?.name || 'Bowler'
      } : null
    };

    ballsList[editingBallIndex] = editedBall;

    const getSquadOrders = (innNum) => {
      if (innNum === 1 || innNum === 4) {
        return { batSquad: match.squadA, bowlSquad: match.squadB };
      } else {
        return { batSquad: match.squadB, bowlSquad: match.squadA };
      }
    };
    const { batSquad: squadAOrder, bowlSquad: squadBOrder } = getSquadOrders(match.currentInnings);

    const rebuiltInnings = rebuildInningsState(
      squadAOrder,
      squadBOrder,
      match.currentInnings >= 3 ? 1 : match.overs,
      ballsList,
      {
        ...match.settings,
        isSuperOver: match.currentInnings >= 3
      },
      currentInnings.initialBowlerId
    );

    const updatedInnings = [...match.innings];
    updatedInnings[inningsIdx] = rebuiltInnings;

    const updatedMatch = {
      ...match,
      [ballsKey]: ballsList,
      innings: updatedInnings
    };

    // Re-save state
    setMatch(updatedMatch);
    saveOngoingMatchState(updatedMatch);
    setIsEditModalOpen(false);
  };

  // Bowlers list for next over selection (excludes active bowler if overs count > 0)
  // Standard rule: Bowler cannot bowl consecutive overs.
  const lastBowlerId = currentInnings?.oversLog?.[currentInnings.oversLog.length - 1]?.bowlerId;
  const eligibleBowlers = bowlingSquadPlayers.filter(p => p.id !== lastBowlerId);

  // Ball style color helper
  const getBallClass = (ball) => {
    if (ball.isWicket) return 'ball-wicket';
    if (ball.extraType) return 'ball-extra';
    if (ball.runs === 4) return 'ball-4';
    if (ball.runs === 6) return 'ball-6';
    if (ball.runs === 0) return 'ball-dot';
    return 'ball-run';
  };

  const getBallLabel = (ball) => {
    if (ball.isWicket) {
      if (ball.wicket?.type === 'retired' || ball.wicket?.type === 'retired_hurt') return 'Ret';
      return 'W';
    }
    let label = `${ball.runs}`;
    if (ball.extraType) {
      label = ball.extraType.toUpperCase();
      if (ball.extraRuns > 0) label = `${ball.extraRuns}+${label}`;
      else if (ball.extraType === 'nb' && ball.runs > 0) label = `${ball.runs}+NB`;
    }
    return label;
  };

  return (
    <div className="scorer-grid" style={{ animation: 'fadeIn 0.25s ease-out' }}>
      
      {/* Tab bar header */}
      <div className="tabs-container">
        <button 
          type="button" 
          className={`tab-btn ${activeTab === 'scorer' ? 'active' : ''}`}
          onClick={() => setActiveTab('scorer')}
        >
          Scoring Pad
        </button>
        <button 
          type="button" 
          className={`tab-btn ${activeTab === 'scorecard' ? 'active' : ''}`}
          onClick={() => setActiveTab('scorecard')}
        >
          Full Scorecard
        </button>
      </div>

      {activeTab === 'scorer' ? (
        <>
          {/* 1. Scoreboard Panel */}
          <div className="scoreboard-panel">
            <div className="scoreboard-primary">
              <div className="scoreboard-score-info">
                <span className="scoreboard-team-names">
                  {battingTeam.name} <span style={{ fontSize: '0.75rem', fontWeight: '400', color: 'var(--text-secondary)' }}>vs {bowlingTeam.name}</span>
                </span>
                <div className="scoreboard-numbers">
                  <span className="scoreboard-runs-wkts">{currentInnings.runs}/{currentInnings.wickets}</span>
                  <span className="scoreboard-overs">({ballsToOversString(currentInnings.ballsCount)} / {match.overs} ov)</span>
                </div>
              </div>
              
              <div className="scoreboard-crr">
                <div className="crr-value">{crr}</div>
                <div className="crr-label">CRR</div>
              </div>
            </div>

            {/* Target Panel (2nd Innings) */}
            {!isFirstInnings && target && (
              <div className="scoreboard-target-bar">
                <span className="target-text">TARGET: <strong>{target}</strong> (Need {runsNeeded} runs)</span>
                <span className="rrr-text">RRR: <strong>{rrr}</strong> (off {ballsRemaining} balls)</span>
              </div>
            )}

            {/* Free Hit alert */}
            {currentInnings.isFreeHit && (
              <div style={{ textAlign: 'center', background: 'rgba(255, 23, 68, 0.1)', border: '1px solid var(--danger)', borderRadius: '6px', padding: '4px', fontSize: '0.75rem', color: 'var(--danger)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px' }}>
                ⚡ FREE HIT BALL ⚡
              </div>
            )}
          </div>

          {/* 2. Batsmen and Bowler active panels */}
          <div className="match-participants">
            {/* Batsmen Card */}
            <div className="player-status-card">
              <div className={`scorer-player-row ${striker ? 'active-striker' : ''}`}>
                <div className="player-name-label">
                  {striker ? (
                    <>
                      <span className="striker-indicator-dot" />
                      {striker.name}
                    </>
                  ) : 'No Batsman'}
                </div>
                <div className="player-stats-label">
                  {strikerStats ? strikerStats.runs : 0}
                  <span className="player-sub-stats">({strikerStats ? strikerStats.balls : 0}b)</span>
                </div>
              </div>
              
              <div className="scorer-player-row">
                <div className="player-name-label" style={{ paddingLeft: '12px' }}>
                  {nonStriker ? nonStriker.name : 'No Batsman'}
                </div>
                <div className="player-stats-label">
                  {nonStrikerStats ? nonStrikerStats.runs : 0}
                  <span className="player-sub-stats">({nonStrikerStats ? nonStrikerStats.balls : 0}b)</span>
                </div>
              </div>
            </div>

            {/* Bowler Card */}
            <div className="player-status-card">
              {activeBowler ? (
                <div className="scorer-player-row">
                  <div className="player-name-label" style={{ fontWeight: '700', color: 'var(--secondary)' }}>
                    🥎 {activeBowler.name}
                  </div>
                  <div className="player-stats-label" style={{ color: 'var(--secondary)' }}>
                    {activeBowlerStats ? activeBowlerStats.wickets : 0}
                    <span className="player-sub-stats" style={{ color: 'var(--text-secondary)' }}>
                      {activeBowlerStats ? activeBowlerStats.runs : 0}r ({activeBowlerStats ? activeBowlerStats.overs : '0.0'}ov)
                    </span>
                    <span className="bowler-economy-label">Econ: {activeBowlerStats ? activeBowlerStats.economy : 0}</span>
                  </div>
                </div>
              ) : (
                <div className="scorer-player-row" style={{ justifyContent: 'center' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setIsBowlerPickerOpen(true)}>
                    Select Bowler
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 3. Current Over Timeline */}
          <div className="over-timeline-container">
            <div className="timeline-header">
              <span>This Over:</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Click ball bubble to edit</span>
            </div>
            <div className="timeline-balls-scroll">
              {overBalls.length === 0 ? (
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', paddingLeft: '8px' }}>
                  Over started. Score a ball below...
                </span>
              ) : (
                overBalls.map((ball, idx) => (
                  <div 
                    key={idx} 
                    className={`timeline-ball ${getBallClass(ball)}`}
                    onClick={() => handleBallClick(idx)}
                  >
                    <span>{getBallLabel(ball)}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 4. Extras Combo Pills */}
          <div className="extras-panel">
            <button 
              type="button" 
              className={`extra-toggle-btn ${activeExtra === 'by' ? 'active' : ''}`}
              onClick={() => setActiveExtra(activeExtra === 'by' ? null : 'by')}
            >
              🥎 Run Byes (Toggle)
            </button>
          </div>

          {/* 5. Tactile Touch Scoring Pad */}
          <div className="scoring-pad-container">
            {/* Quick runs 0, 1, 2, 3 */}
            <div className="scoring-runs-row">
              {[0, 1, 2, 3].map(run => (
                <button
                  key={run}
                  type="button"
                  className="scoring-btn"
                  onClick={() => scoreBall(run)}
                  disabled={!activeBowlerId}
                >
                  {run}
                </button>
              ))}
            </div>

            {/* Boundaries and Circular Extras */}
            <div className="scoring-runs-row" style={{ marginTop: '12px' }}>
              <button
                type="button"
                className="scoring-btn run-4"
                onClick={() => scoreBall(4)}
                disabled={!activeBowlerId}
              >
                4
              </button>
              <button
                type="button"
                className="scoring-btn run-6"
                onClick={() => scoreBall(6)}
                disabled={!activeBowlerId}
              >
                6
              </button>
              <button
                type="button"
                className="scoring-btn extra-wd"
                onClick={() => setIsWidePickerOpen(true)}
                disabled={!activeBowlerId}
              >
                Wd
              </button>
              <button
                type="button"
                className="scoring-btn extra-nb"
                onClick={() => setIsNoBallPickerOpen(true)}
                disabled={!activeBowlerId}
              >
                Nb
              </button>
            </div>

            {/* Wicket & Undo Actions */}
            <div style={{ display: 'grid', gridTemplateColumns: '2.5fr 1fr', gap: '12px', marginTop: '12px' }}>
              <button
                type="button"
                className="wicket-btn"
                style={{ height: '56px', margin: 0 }}
                onClick={() => setIsWicketModalOpen(true)}
                disabled={!activeBowlerId}
              >
                🔴 Wicket Out
              </button>

              <button
                type="button"
                className="undo-btn"
                style={{ height: '56px' }}
                onClick={handleUndo}
              >
                <svg className="undo-btn-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                </svg>
              </button>
            </div>

            <div className="scoring-secondary-actions" style={{ marginTop: '12px' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleSwapStrike}
              >
                Swap Strike
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleRetireBatsman}
              >
                Retire Batsman
              </button>
            </div>
            
            {/* Manual Innings declaration / End Match */}
            <div style={{ marginTop: '4px' }}>
              <button 
                type="button" 
                className="btn btn-secondary btn-sm btn-full"
                style={{ opacity: 0.6 }}
                onClick={() => {
                  if (window.confirm('Do you want to declare and end this innings?')) {
                    if (match.currentInnings === 1) {
                      setIsInningsBreak(true);
                      const updatedInningsList = [...match.innings];
                      updatedInningsList[0] = currentInnings;
                      saveOngoingMatchState({
                        ...match,
                        currentInnings: 2,
                        innings: updatedInningsList
                      });
                    } else if (match.currentInnings === 3) {
                      setIsInningsBreak(true);
                      const updatedInningsList = [...match.innings];
                      updatedInningsList[2] = currentInnings;
                      saveOngoingMatchState({
                        ...match,
                        currentInnings: 4,
                        innings: updatedInningsList
                      });
                    } else if (match.currentInnings === 2) {
                      const targetRun = match.innings[0].runs + 1;
                      const runs2 = currentInnings.runs;
                      const wkts2 = currentInnings.wickets;
                      const squadSize = match.squadA.length;
                      
                      let winnerId = '';
                      let winnerName = '';
                      let margin = '';
                      let text = '';

                      if (runs2 >= targetRun) {
                        winnerId = match.teamB.id;
                        winnerName = match.teamB.name;
                        const wicketsLeft = (squadSize - 1) - wkts2;
                        margin = `${wicketsLeft} wickets`;
                        text = `${winnerName} won by ${wicketsLeft} wickets`;
                      } else if (runs2 < targetRun - 1) {
                        winnerId = match.teamA.id;
                        winnerName = match.teamA.name;
                        const runMargin = (targetRun - 1) - runs2;
                        margin = `${runMargin} runs`;
                        text = `${winnerName} won by ${runMargin} runs`;
                      } else {
                        winnerId = 'tie';
                        winnerName = 'Tie';
                        margin = 'scores level';
                        text = 'Match Tied (Scores Level)';
                      }

                      const result = { winnerId, winnerName, margin, text };
                      const updatedMatch = {
                        ...match,
                        status: winnerId === 'tie' ? 'ongoing' : 'completed',
                        result
                      };
                      
                      if (winnerId === 'tie') {
                        setPendingTieMatchState(updatedMatch);
                        setIsTieOverlayOpen(true);
                      } else {
                        saveOngoingMatchState(updatedMatch);
                        setIsMatchComplete(true);
                      }
                    } else if (match.currentInnings === 4) {
                      const superTargetRun = match.innings[2].runs + 1;
                      const runsSO = currentInnings.runs;
                      
                      let winnerId = '';
                      let winnerName = '';
                      let text = '';

                      if (runsSO >= superTargetRun) {
                        winnerId = match.teamA.id;
                        winnerName = match.teamA.name;
                        text = `${winnerName} won via Super Over`;
                      } else if (runsSO < superTargetRun - 1) {
                        winnerId = match.teamB.id;
                        winnerName = match.teamB.name;
                        text = `${winnerName} won via Super Over`;
                      } else {
                        winnerId = 'tie';
                        winnerName = 'Tie';
                        text = 'Match Tied (Super Over Tied)';
                      }

                      const result = { winnerId, winnerName, margin: 'Super Over', text };
                      const updatedMatch = {
                        ...match,
                        status: 'completed',
                        result
                      };
                      saveOngoingMatchState(updatedMatch);
                      setIsMatchComplete(true);
                    }
                  }
                }}
              >
                Declare Innings
              </button>
            </div>
          </div>
        </>
      ) : (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <Scorecard 
            inningsData={currentInnings}
            battingTeamName={battingTeam.name}
            bowlingTeamName={bowlingTeam.name}
            battingSquad={battingSquadPlayers}
            bowlingSquad={bowlingSquadPlayers}
          />
        </div>
      )}

      {/* Wicket Modal */}
      <WicketModal
        isOpen={isWicketModalOpen}
        onClose={() => setIsWicketModalOpen(false)}
        onSubmit={handleWicketSubmit}
        battingSquad={battingSquadPlayers}
        fieldingSquad={bowlingSquadPlayers}
        strikerId={currentInnings.strikerId}
        nonStrikerId={currentInnings.nonStrikerId}
        batsmenStats={currentInnings.batsmenStats}
        bowlerName={activeBowler?.name || 'Bowler'}
      />

      {/* Bowler Selection Modal (End of Over) */}
      {isBowlerPickerOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Select Next Bowler</h3>
            </div>
            <div className="modal-body">
              <div className="over-popup-container">
                <span className="over-number-announce">
                  Over Completed!
                </span>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                  Choose a bowler from the squad to start the next over.
                </p>
                <div className="bowler-picker-grid">
                  {eligibleBowlers.map(bowler => (
                    <button
                      key={bowler.id}
                      type="button"
                      className="bowler-picker-btn"
                      onClick={() => handleSelectBowler(bowler.id)}
                    >
                      {bowler.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tie Decision Modal */}
      {isTieOverlayOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '420px', textAlign: 'center' }}>
            <div className="modal-header" style={{ justifyContent: 'center' }}>
              <h3 className="modal-title">🤝 Match Tied!</h3>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                The scores are level at <strong>{match.innings[0].runs} runs</strong>. Choose how you want to resolve the tie:
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '10px' }}>
                <button 
                  type="button" 
                  className="btn btn-secondary btn-full" 
                  style={{ padding: '14px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '4px' }}
                  onClick={handleDeclareTie}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>End Match as Tie 🤝</strong>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>The match completes immediately as a Tied game.</span>
                </button>
                
                <button 
                  type="button" 
                  className="btn btn-primary btn-full" 
                  style={{ padding: '14px', textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '4px' }}
                  onClick={handlePlaySuperOver}
                >
                  <strong style={{ color: '#fff' }}>Play Super Over ⚡</strong>
                  <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.7)' }}>Start a 1-over, 2-wicket mini-match tiebreaker.</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Innings Break Screen */}
      {isInningsBreak && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px', textAlign: 'center' }}>
            <div className="modal-header" style={{ justifyContent: 'center' }}>
              <h3 className="modal-title">
                {match.currentInnings === 4 ? 'End of Super Over Innings 1 ⚡' : 'End of 1st Innings'}
              </h3>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <span style={{ fontSize: '1.1rem', color: 'var(--text-secondary)' }}>
                  {match.currentInnings === 4 ? `${match.teamB.name} Score` : `${match.teamA.name} Score`}
                </span>
                <h2 style={{ fontSize: '3rem', fontFamily: 'var(--font-display)', color: 'var(--primary)', fontWeight: '800', margin: '10px 0' }}>
                  {match.currentInnings === 4 
                    ? `${match.innings[2].runs}/${match.innings[2].wickets}` 
                    : `${match.innings[0].runs}/${match.innings[0].wickets}`}
                </h2>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  ({ballsToOversString(match.currentInnings === 4 ? match.innings[2].ballsCount : match.innings[0].ballsCount)} Overs)
                </span>
              </div>

              <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <span style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  {match.currentInnings === 4 ? `Target for ${match.teamA.name}` : `Target for ${match.teamB.name}`}
                </span>
                <strong style={{ fontSize: '1.8rem', color: 'var(--warning)', fontFamily: 'var(--font-display)' }}>
                  {match.currentInnings === 4 ? `${match.innings[2].runs + 1} Runs` : `${match.innings[0].runs + 1} Runs`}
                </strong>
                {match.currentInnings === 4 ? (
                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Required in 6 balls!
                  </span>
                ) : (
                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Required Run Rate: {(((match.innings[0].runs + 1) / match.overs)).toFixed(2)} runs/over
                  </span>
                )}
              </div>
            </div>
            <div className="modal-footer" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn btn-primary btn-full" onClick={handleStartSecondInnings}>
                {match.currentInnings === 4 ? 'Start Super Over Chase 🚀' : 'Start 2nd Innings 🚀'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Complete / Winner Screen */}
      {isMatchComplete && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '400px', textAlign: 'center' }}>
            <div className="modal-header" style={{ justifyContent: 'center' }}>
              <h3 className="modal-title">🏆 Match Completed!</h3>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <span style={{ color: 'var(--warning)', fontWeight: '700', fontSize: '1.25rem', display: 'block' }}>
                  {match.result?.text.toUpperCase()}
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '12px', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{match.teamA.name}</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800', fontFamily: 'var(--font-display)' }}>{match.innings[0].runs}/{match.innings[0].wickets}</div>
                </div>
                <div style={{ backgroundColor: 'var(--bg-surface-elevated)', padding: '12px', borderRadius: '8px' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{match.teamB.name}</div>
                  <div style={{ fontSize: '1.3rem', fontWeight: '800', fontFamily: 'var(--font-display)' }}>{match.innings[1]?.runs}/{match.innings[1]?.wickets}</div>
                </div>
              </div>

              {/* Match Stats Auto-Analysis Panel */}
              <div style={{ backgroundColor: 'rgba(255, 255, 255, 0.02)', padding: '14px', borderRadius: '12px', border: '1px solid var(--border-color)', textAlign: 'left', fontSize: '0.85rem' }}>
                <strong style={{ display: 'block', color: 'var(--secondary)', marginBottom: '8px', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>⚡ Cricket Rules Auto-Analysis</strong>
                {(() => {
                  const { bestBatsman, bestBowler, suggestedPotm } = analyzeBestPerformers(match, teams);
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', color: 'var(--text-secondary)' }}>
                      <div>🏏 <strong style={{ color: 'var(--text-primary)' }}>Best Batsman:</strong> {bestBatsman ? `${bestBatsman.name} (${bestBatsman.runs} runs off ${bestBatsman.balls}b)` : 'N/A'}</div>
                      <div>🥎 <strong style={{ color: 'var(--text-primary)' }}>Best Bowler:</strong> {bestBowler ? `${bestBowler.name} (${bestBowler.wickets} wkts for ${bestBowler.runsConceded} runs)` : 'N/A'}</div>
                      <div>🏅 <strong style={{ color: 'var(--text-primary)' }}>Suggested POTM:</strong> {suggestedPotm ? `${suggestedPotm.name} (Calculated)` : 'N/A'}</div>
                    </div>
                  );
                })()}
              </div>

              {/* Player of the Match Announcement Banner */}
              <div style={{ backgroundColor: 'rgba(26, 140, 255, 0.05)', padding: '16px', borderRadius: '12px', border: '1px solid var(--primary)', textAlign: 'center', marginTop: '4px' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', display: 'block' }}>🏅 Player of the Match (POTM)</span>
                {(() => {
                  const { suggestedPotm } = analyzeBestPerformers(match, teams);
                  return (
                    <strong style={{ fontSize: '1.4rem', color: 'var(--text-primary)', display: 'block', marginTop: '6px', fontFamily: 'var(--font-display)', fontWeight: '900' }}>
                      🏆 {suggestedPotm ? suggestedPotm.name.toUpperCase() : 'N/A'}
                    </strong>
                  );
                })()}
                <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px' }}>Auto-determined by match analytics and team victory.</span>
              </div>

            </div>
            <div className="modal-footer" style={{ justifyContent: 'center' }}>
              <button 
                type="button" 
                className="btn btn-primary btn-full" 
                onClick={handleCompleteMatch}
              >
                Save & View Scorecard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ball Editor Modal */}
      {isEditModalOpen && (
        <div className="modal-overlay" onClick={() => setIsEditModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Edit Ball #{editingBallIndex + 1}</h3>
              <button type="button" className="modal-close-btn" onClick={() => setIsEditModalOpen(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSaveBallEdit}>
              <div className="modal-body">
                
                {/* Extra Type selection */}
                <div className="form-group">
                  <label className="form-label">Ball Type</label>
                  <select
                    className="form-control"
                    value={editBallType}
                    onChange={(e) => setEditBallType(e.target.value)}
                  >
                    <option value="normal">Normal Ball</option>
                    <option value="wd">Wide</option>
                    <option value="nb">No Ball</option>
                    <option value="by">Byes</option>
                    <option value="lb">Leg Byes</option>
                  </select>
                </div>

                {/* Runs Scored */}
                <div className="form-group">
                  <label className="form-label">Runs Scored</label>
                  <select
                    className="form-control"
                    value={editBallRuns}
                    onChange={(e) => setEditBallRuns(parseInt(e.target.value, 10))}
                  >
                    {[0, 1, 2, 3, 4, 6].map(r => (
                      <option key={r} value={r}>{r} Runs</option>
                    ))}
                  </select>
                </div>

                {/* Wicket checkbox */}
                <div className="form-group">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={editBallWicket}
                      onChange={(e) => setEditBallWicket(e.target.checked)}
                      style={{ width: '18px', height: '18px', accentColor: 'var(--danger)' }}
                    />
                    Wicket fell on this ball
                  </label>
                </div>

                {/* Wicket expansion details */}
                {editBallWicket && (
                  <div style={{ borderLeft: '3px solid var(--danger)', paddingLeft: '12px', marginTop: '12px' }}>
                    <div className="form-group">
                      <label className="form-label">Wicket Type</label>
                      <select
                        className="form-control"
                        value={editWicketType}
                        onChange={(e) => setEditWicketType(e.target.value)}
                      >
                        <option value="bowled">Bowled</option>
                        <option value="caught">Caught</option>
                        <option value="run_out">Run Out</option>
                        <option value="stumped">Stumped</option>
                        <option value="lbw">LBW</option>
                        <option value="hit_wicket">Hit Wicket</option>
                        <option value="retired">Retired Hurt</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Dismissed Batsman</label>
                      <select
                        className="form-control"
                        value={editDismissedId}
                        onChange={(e) => setEditDismissedId(e.target.value)}
                        required
                      >
                        <option value="">-- Select Batsman --</option>
                        {battingSquadPlayers.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>

                    {['caught', 'stumped', 'run_out'].includes(editWicketType) && (
                      <div className="form-group">
                        <label className="form-label">Fielder</label>
                        <select
                          className="form-control"
                          value={editFielderId}
                          onChange={(e) => setEditFielderId(e.target.value)}
                        >
                          <option value="">-- Select Fielder --</option>
                          {bowlingSquadPlayers.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="form-group">
                      <label className="form-label">New batsman entering (if not last wicket)</label>
                      <select
                        className="form-control"
                        value={editNewBatsmanId}
                        onChange={(e) => setEditNewBatsmanId(e.target.value)}
                      >
                        <option value="">-- Choose New Batsman --</option>
                        {battingSquadPlayers.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsEditModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Wide Picker Modal */}
      {isWidePickerOpen && (
        <div className="modal-overlay" onClick={() => setIsWidePickerOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '360px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Wide Ball Extras</h3>
              <button type="button" className="modal-close-btn" onClick={() => setIsWidePickerOpen(false)}>&times;</button>
            </div>
            <div className="modal-body" style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                Select additional runs run on the Wide:
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ height: '56px', fontSize: '1.1rem' }}
                  onClick={() => {
                    scoreBall(0, { extraType: 'wd' });
                    setIsWidePickerOpen(false);
                  }}
                >
                  0 runs
                  <span style={{ fontSize: '0.65rem', display: 'block', color: 'var(--text-secondary)' }}>Just Wide (1r)</span>
                </button>
                {[1, 2, 3, 4].map(run => (
                  <button
                    key={run}
                    type="button"
                    className="btn btn-secondary"
                    style={{ height: '56px', fontSize: '1.1rem' }}
                    onClick={() => {
                      scoreBall(run, { extraType: 'wd' });
                      setIsWidePickerOpen(false);
                    }}
                  >
                    +{run} runs
                    <span style={{ fontSize: '0.65rem', display: 'block', color: 'var(--text-secondary)' }}>Total {run + 1}r</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* No Ball Picker Modal */}
      {isNoBallPickerOpen && (
        <div className="modal-overlay" onClick={() => setIsNoBallPickerOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3 className="modal-title">No Ball Extras</h3>
              <button type="button" className="modal-close-btn" onClick={() => setIsNoBallPickerOpen(false)}>&times;</button>
            </div>
            <div className="modal-body">
              
              <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '8px' }}>
                Runs Scored Off Bat
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '20px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ height: '50px', fontSize: '0.95rem' }}
                  onClick={() => {
                    scoreBall(0, { extraType: 'nb', offBat: true });
                    setIsNoBallPickerOpen(false);
                  }}
                >
                  0 runs
                  <span style={{ fontSize: '0.65rem', display: 'block', color: 'var(--text-secondary)' }}>Total 1r</span>
                </button>
                {[1, 2, 3, 4, 6].map(run => (
                  <button
                    key={run}
                    type="button"
                    className="btn btn-secondary"
                    style={{ height: '50px', fontSize: '0.95rem' }}
                    onClick={() => {
                      scoreBall(run, { extraType: 'nb', offBat: true });
                      setIsNoBallPickerOpen(false);
                    }}
                  >
                    {run} run{run > 1 ? 's' : ''}
                    <span style={{ fontSize: '0.65rem', display: 'block', color: 'var(--primary)' }}>Total {run + 1}r</span>
                  </button>
                ))}
              </div>

              <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '8px' }}>
                Byes Run on No Ball
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                {[1, 2, 3, 4].map(run => (
                  <button
                    key={run}
                    type="button"
                    className="btn btn-secondary"
                    style={{ height: '50px', fontSize: '0.85rem', padding: '4px' }}
                    onClick={() => {
                      scoreBall(run, { extraType: 'nb', offBat: false });
                      setIsNoBallPickerOpen(false);
                    }}
                  >
                    +{run} Bye{run > 1 ? 's' : ''}
                    <span style={{ fontSize: '0.65rem', display: 'block', color: 'var(--text-secondary)' }}>Total {run + 1}r</span>
                  </button>
                ))}
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
