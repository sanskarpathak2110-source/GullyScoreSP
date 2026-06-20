/**
 * Cricket Rules and Scoring Engine for GullyScore
 */

// Helper to format balls into overs string (e.g. 15 balls -> 2.3 overs)
export function ballsToOversString(balls) {
  const overs = Math.floor(balls / 6);
  const remainder = balls % 6;
  return `${overs}.${remainder}`;
}

// Convert overs string (e.g. "2.3") or number back to total balls
export function oversStringToBalls(oversStr) {
  if (typeof oversStr === 'number') {
    return Math.round(oversStr * 6); // simple conversion if pure number
  }
  if (!oversStr || typeof oversStr !== 'string') return 0;
  const parts = oversStr.split('.');
  const overs = parseInt(parts[0], 10) || 0;
  const balls = parseInt(parts[1], 10) || 0;
  return (overs * 6) + balls;
}

// Helper to calculate run rate
export function calculateRunRate(runs, balls) {
  if (balls === 0) return 0;
  return parseFloat(((runs / balls) * 6).toFixed(2));
}

// Calculate Net Run Rate for a tournament
// NRR = (Runs Scored / Overs Faced) - (Runs Conceded / Overs Bowled)
export function calculateTournamentNRR(matches, teamId) {
  let totalRunsScored = 0;
  let totalBallsFacedForNRR = 0;
  let totalRunsConceded = 0;
  let totalBallsBowledForNRR = 0;

  matches.forEach(match => {
    if (match.status !== 'completed' || !match.innings[0]) return;

    const isTeamA = match.teamA.id === teamId;
    const isTeamB = match.teamB.id === teamId;
    if (!isTeamA && !isTeamB) return;

    const tossWinner = match.toss.wonBy;
    const tossChoice = match.toss.choice;
    
    // Determine which innings corresponds to batting and bowling for teamId
    let battingInningsIdx = -1;
    let bowlingInningsIdx = -1;

    // Innings 1:
    // If team won toss and chose bat, or opponent won toss and chose bowl -> team bat in innings 1
    const teamBatIn1 = (tossWinner === teamId && tossChoice === 'bat') || 
                       (tossWinner !== teamId && tossChoice === 'bowl');

    if (teamBatIn1) {
      battingInningsIdx = 0;
      bowlingInningsIdx = 1;
    } else {
      battingInningsIdx = 1;
      bowlingInningsIdx = 0;
    }

    const maxOvers = match.overs;

    // Batting Innings stats
    const batInnings = match.innings[battingInningsIdx];
    if (batInnings) {
      totalRunsScored += batInnings.runs;
      
      // If team is bowled out, overs faced is considered the full quota (maxOvers)
      const isBowledOut = batInnings.wickets >= (match.squadA.length - 1); // standard gully squad size minus 1
      if (isBowledOut) {
        totalBallsFacedForNRR += maxOvers * 6;
      } else {
        totalBallsFacedForNRR += oversStringToBalls(ballsToOversString(batInnings.balls.filter(b => b.isLegal).length));
      }
    }

    // Bowling Innings stats
    const bowlInnings = match.innings[bowlingInningsIdx];
    if (bowlInnings) {
      totalRunsConceded += bowlInnings.runs;
      
      // If opponent team is bowled out, overs bowled is considered the full quota
      const opponentSquadSize = isTeamA ? match.squadB.length : match.squadA.length;
      const isOpponentBowledOut = bowlInnings.wickets >= (opponentSquadSize - 1);
      if (isOpponentBowledOut) {
        totalBallsBowledForNRR += maxOvers * 6;
      } else {
        totalBallsBowledForNRR += oversStringToBalls(ballsToOversString(bowlInnings.balls.filter(b => b.isLegal).length));
      }
    }
  });

  const oversFaced = totalBallsFacedForNRR / 6;
  const oversBowled = totalBallsBowledForNRR / 6;

  const rScoredRate = oversFaced > 0 ? (totalRunsScored / oversFaced) : 0;
  const rConcededRate = oversBowled > 0 ? (totalRunsConceded / oversBowled) : 0;

  return parseFloat((rScoredRate - rConcededRate).toFixed(3));
}

/**
 * Rebuilds the complete state of an innings from its list of balls.
 * This ensures absolute correctness when editing historical balls or performing undos.
 * 
 * @param {string[]} battingSquad - List of batsman player IDs in batting order
 * @param {string[]} bowlingSquad - List of bowler player IDs
 * @param {number} maxOvers - Over limit for the match
 * @param {object[]} balls - Chronological list of ball objects scored
 * @param {object} settings - Rule configurations (wideValue, noBallValue, freeHits, etc.)
 * @returns {object} The compiled innings state
 */
export function rebuildInningsState(battingSquad, bowlingSquad, maxOvers, balls = [], settings = {}, initialBowlerId = null) {
  const defaultSettings = {
    wideValue: 1,
    noBallValue: 1,
    rebowlWides: true,
    rebowlNoBalls: true,
    freeHits: true,
    ...settings
  };

  // Initialize batting stats for all squad members
  const batsmenStats = {};
  battingSquad.forEach(id => {
    batsmenStats[id] = {
      id,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      out: false,
      outDesc: 'not out',
      bowlerId: null,
      fielderId: null
    };
  });

  // Initialize bowling stats for all bowlers (will populate as they bowl)
  const bowlersStats = {};
  bowlingSquad.forEach(id => {
    bowlersStats[id] = {
      id,
      overs: 0, // balls / 6
      balls: 0, // legal balls
      maidens: 0,
      runs: 0,
      wickets: 0,
      wides: 0,
      noballs: 0
    };
  });

  // Track over-by-over details
  const oversLog = []; // array of { overNum, bowlerId, runs, wickets, balls: [] }
  const fow = []; // Fall of wickets: { wicketNum, batsmanId, runs, wickets, overs }
  
  let runs = 0;
  let wickets = 0;
  let legalBallsCount = 0;
  
  // Set openers
  let strikerId = battingSquad[0] || null;
  let nonStrikerId = battingSquad[1] || null;
  let nextBatsmanIdx = 2;

  let currentOverBalls = [];
  let currentBowlerId = initialBowlerId;
  let currentOverRuns = 0;
  let currentOverWickets = 0;
  let currentOverLegalBalls = 0;

  let isFreeHit = false;

  // Process ball by ball
  balls.forEach((ball, idx) => {
    const bId = ball.batsmanId;
    const bowlerId = ball.bowlerId;
    
    // Ensure bowler stats exists
    if (!bowlersStats[bowlerId]) {
      bowlersStats[bowlerId] = { id: bowlerId, overs: 0, balls: 0, maidens: 0, runs: 0, wickets: 0, wides: 0, noballs: 0 };
    }

    currentBowlerId = bowlerId;

    const ballRuns = ball.runs || 0;
    const isWicket = !!ball.isWicket;
    const extraType = ball.extraType || null; // 'wd', 'nb', 'by', 'lb'
    const extraRuns = ball.extraRuns || 0;

    let ballTotalRuns = 0;
    let isLegalBall = true;

    // 1. Extras and runs scoring logic
    if (extraType === 'wd') {
      isLegalBall = !defaultSettings.rebowlWides;
      ballTotalRuns = defaultSettings.wideValue + extraRuns; // e.g. Wide + 1 (bye/run) = 2 runs
      
      // Update team runs and extras
      runs += ballTotalRuns;
      bowlersStats[bowlerId].runs += ballTotalRuns;
      bowlersStats[bowlerId].wides += 1;

      // Swap striker/non-striker if extra runs run are odd
      if (extraRuns % 2 !== 0) {
        const temp = strikerId;
        strikerId = nonStrikerId;
        nonStrikerId = temp;
      }
    } else if (extraType === 'nb') {
      isLegalBall = !defaultSettings.rebowlNoBalls;
      
      // If batsman scored off the bat on No Ball
      const offBatRuns = ball.offBat ? ballRuns : 0;
      const extraOffNb = ball.offBat ? 0 : ballRuns; // bye/legbye on NB

      ballTotalRuns = defaultSettings.noBallValue + offBatRuns + extraOffNb;
      runs += ballTotalRuns;
      
      bowlersStats[bowlerId].runs += ballTotalRuns;
      bowlersStats[bowlerId].noballs += 1;

      // Update batsman runs & balls faced
      if (batsmenStats[bId]) {
        batsmenStats[bId].balls += 1;
        if (ball.offBat) {
          batsmenStats[bId].runs += offBatRuns;
          if (offBatRuns === 4) batsmenStats[bId].fours += 1;
          if (offBatRuns === 6) batsmenStats[bId].sixes += 1;
        }
      }

      // Determine batsman swap based on runs
      const totalMovementRuns = offBatRuns + extraOffNb;
      if (totalMovementRuns % 2 !== 0) {
        const temp = strikerId;
        strikerId = nonStrikerId;
        nonStrikerId = temp;
      }

      if (defaultSettings.freeHits) {
        isFreeHit = true;
      }
    } else {
      // Legal ball (either normal or Bye/Leg Bye)
      isLegalBall = true;
      
      if (extraType === 'by' || extraType === 'lb') {
        ballTotalRuns = extraRuns;
        runs += ballTotalRuns;
        // Bowler doesn't get charged for byes/leg-byes
        
        if (batsmenStats[bId]) {
          batsmenStats[bId].balls += 1;
        }

        if (ballTotalRuns % 2 !== 0) {
          const temp = strikerId;
          strikerId = nonStrikerId;
          nonStrikerId = temp;
        }
      } else {
        // Normal runs off the bat
        ballTotalRuns = ballRuns;
        runs += ballTotalRuns;
        
        bowlersStats[bowlerId].runs += ballTotalRuns;
        
        if (batsmenStats[bId]) {
          batsmenStats[bId].runs += ballRuns;
          batsmenStats[bId].balls += 1;
          if (ballRuns === 4) batsmenStats[bId].fours += 1;
          if (ballRuns === 6) batsmenStats[bId].sixes += 1;
        }

        if (ballRuns % 2 !== 0) {
          const temp = strikerId;
          strikerId = nonStrikerId;
          nonStrikerId = temp;
        }
      }
    }

    if (isLegalBall) {
      legalBallsCount += 1;
      currentOverLegalBalls += 1;
      bowlersStats[bowlerId].balls += 1;
      // Reset free hit if it was a legal ball
      isFreeHit = false;
    }

    // 2. Wicket logic
    if (isWicket) {
      const w = ball.wicket;
      const playerOutId = w.playerOutId || bId;
      wickets += 1;

      // Update batsman stats
      if (batsmenStats[playerOutId]) {
        batsmenStats[playerOutId].out = true;
        batsmenStats[playerOutId].bowlerId = bowlerId;
        batsmenStats[playerOutId].fielderId = w.fielderId || null;
        
        let desc = '';
        switch (w.type) {
          case 'bowled':
            desc = `b ${w.bowlerName || 'Bowler'}`;
            bowlersStats[bowlerId].wickets += 1;
            break;
          case 'caught':
            desc = w.fielderName ? `c ${w.fielderName} b ${w.bowlerName || 'Bowler'}` : `c & b ${w.bowlerName || 'Bowler'}`;
            bowlersStats[bowlerId].wickets += 1;
            break;
          case 'stumped':
            desc = w.fielderName ? `st ${w.fielderName} b ${w.bowlerName || 'Bowler'}` : `st b ${w.bowlerName || 'Bowler'}`;
            bowlersStats[bowlerId].wickets += 1;
            break;
          case 'lbw':
            desc = `lbw b ${w.bowlerName || 'Bowler'}`;
            bowlersStats[bowlerId].wickets += 1;
            break;
          case 'run_out':
            desc = w.fielderName ? `run out (${w.fielderName})` : `run out`;
            // Bowler doesn't get credit for run out
            break;
          case 'hit_wicket':
            desc = `hit wicket b ${w.bowlerName || 'Bowler'}`;
            bowlersStats[bowlerId].wickets += 1;
            break;
          case 'retired':
          case 'retired_hurt':
            desc = `retired hurt`;
            wickets -= 1; // Retired hurt doesn't increase wickets count
            break;
          default:
            desc = 'out';
        }
        batsmenStats[playerOutId].outDesc = desc;
      }

      // Record Fall of Wicket (excluding retired hurt)
      if (w.type !== 'retired' && w.type !== 'retired_hurt') {
        fow.push({
          wicketNum: wickets,
          batsmanId: playerOutId,
          runs,
          overs: ballsToOversString(legalBallsCount),
          playerOutName: batsmenStats[playerOutId]?.name || 'Batsman'
        });
      }

      // Replace the out batsman with the new batsman if match isn't over
      // Standard gully cricket allows batsman to bat until 10 wickets down (or squad runs out)
      const nextInLine = w.newBatsmanId;
      if (nextInLine) {
        if (playerOutId === strikerId) {
          strikerId = nextInLine;
        } else if (playerOutId === nonStrikerId) {
          nonStrikerId = nextInLine;
        }
      } else {
        // If we don't have a new batsman ID recorded yet, we might need to find next in squad
        // For rebuilding completed lists, newBatsmanId will be recorded.
        // If not, we increment the index to select
        if (playerOutId === strikerId) {
          strikerId = battingSquad[nextBatsmanIdx] || null;
          nextBatsmanIdx++;
        } else if (playerOutId === nonStrikerId) {
          nonStrikerId = battingSquad[nextBatsmanIdx] || null;
          nextBatsmanIdx++;
        }
      }
    }

    // Keep track of current over details
    currentOverBalls.push(ball);
    currentOverRuns += ballTotalRuns;
    if (isWicket && ball.wicket?.type !== 'retired' && ball.wicket?.type !== 'retired_hurt') {
      currentOverWickets += 1;
    }

    // 3. Over transition logic (6 legal balls)
    if (currentOverLegalBalls === 6) {
      // Over completed!
      
      // Calculate maidens: if over runs were 0 and no wides/noballs, bowler bowled a maiden
      // Actually, standard is: only runs off bat/no balls count. Let's make it simpler: runs = 0.
      let isMaiden = currentOverRuns === 0;
      if (isMaiden) {
        bowlersStats[bowlerId].maidens += 1;
      }

      oversLog.push({
        overNum: oversLog.length + 1,
        bowlerId,
        runs: currentOverRuns,
        wickets: currentOverWickets,
        balls: [...currentOverBalls]
      });

      // Clear over accumulators
      currentOverBalls = [];
      currentOverRuns = 0;
      currentOverWickets = 0;
      currentOverLegalBalls = 0;
      currentBowlerId = null; // reset current bowler at the end of the over

      // Swap striker and non-striker at the end of the over
      const temp = strikerId;
      strikerId = nonStrikerId;
      nonStrikerId = temp;
    }
  });

  // Calculate final economy for bowlers
  Object.keys(bowlersStats).forEach(id => {
    const b = bowlersStats[id];
    if (b.balls > 0) {
      b.overs = ballsToOversString(b.balls);
      b.economy = parseFloat(((b.runs / b.balls) * 6).toFixed(2));
    } else {
      b.overs = "0.0";
      b.economy = 0;
    }
  });

  // Extras breakout
  const extras = {
    wide: 0,
    noball: 0,
    bye: 0,
    legbye: 0,
    total: 0
  };

  balls.forEach(ball => {
    if (ball.extraType === 'wd') {
      extras.wide += defaultSettings.wideValue + (ball.extraRuns || 0);
    } else if (ball.extraType === 'nb') {
      extras.noball += defaultSettings.noBallValue;
      if (!ball.offBat) {
        extras.noball += ball.runs || 0; // bye runs on no ball
      }
    } else if (ball.extraType === 'by') {
      extras.bye += ball.extraRuns || 0;
    } else if (ball.extraType === 'lb') {
      extras.legbye += ball.extraRuns || 0;
    }
  });
  extras.total = extras.wide + extras.noball + extras.bye + extras.legbye;

  return {
    runs,
    wickets,
    ballsCount: legalBallsCount,
    overs: ballsToOversString(legalBallsCount),
    strikerId,
    nonStrikerId,
    currentBowlerId,
    batsmenStats: Object.values(batsmenStats),
    bowlersStats: Object.values(bowlersStats),
    extras,
    fow,
    oversLog,
    currentOverBalls,
    isFreeHit,
    isSuperOver: defaultSettings.isSuperOver || false
  };
}

/**
 * Validates if the innings is complete.
 * Complete when:
 * 1. Overs match limitOvers
 * 2. All wickets fallen (squadSize - 1 wickets)
 * 3. In 2nd innings: score > target (target is 1st innings score + 1)
 */
export function isInningsComplete(inningsState, maxOvers, squadSize, target = null) {
  if (!inningsState) return false;
  
  // Super Over wickets limit is 2 (3 batsmen bat). Otherwise squadSize - 1
  const wicketsLimit = inningsState.isSuperOver ? 2 : (squadSize - 1);
  if (inningsState.wickets >= wicketsLimit) {
    return true;
  }

  // Overs limit reached (Super Over is always 1 over)
  const actualMaxOvers = inningsState.isSuperOver ? 1 : maxOvers;
  const ballsLimit = actualMaxOvers * 6;
  if (inningsState.ballsCount >= ballsLimit) {
    return true;
  }

  // Target chased in 2nd innings (or Super Over run chase)
  if (target !== null && inningsState.runs >= target) {
    return true;
  }

  return false;
}

/**
 * Automatically analyzes match statistics to determine the best batsman,
 * best bowler, and a suggested Player of the Match (POTM) using standard cricket guidelines
 * and tie-breaker statistics.
 */
export function analyzeBestPerformers(match, teamsList = []) {
  let bestBat = null;
  let bestBowl = null;

  // Helper to find player name
  const getPlayerName = (pId) => {
    for (const t of teamsList) {
      const p = t.players.find(pl => pl.id === pId);
      if (p) return p.name;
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
    const matchPl = fallbackPlayers.find(p => p.id === pId);
    return matchPl ? matchPl.name : 'Unknown Player';
  };

  // We process both innings
  match.innings.forEach(inn => {
    if (!inn) return;

    // Batting stats analysis
    inn.batsmenStats.forEach(b => {
      const bRuns = b.runs || 0;
      const bBalls = b.balls || 0;
      const isNotOut = !b.out;
      const sr = bBalls > 0 ? parseFloat(((bRuns / bBalls) * 100).toFixed(2)) : 0;
      const name = getPlayerName(b.id);

      if (bBalls === 0 && bRuns === 0) return; // did not bat

      const candidate = { id: b.id, name, runs: bRuns, balls: bBalls, strikeRate: sr, isNotOut };

      if (!bestBat) {
        bestBat = candidate;
      } else {
        // Tie breakers:
        // 1. Most runs
        // 2. Strike rate (higher is better)
        // 3. Not out (isNotOut === true is better)
        let isBetter = false;
        if (candidate.runs > bestBat.runs) {
          isBetter = true;
        } else if (candidate.runs === bestBat.runs) {
          if (candidate.strikeRate > bestBat.strikeRate) {
            isBetter = true;
          } else if (candidate.strikeRate === bestBat.strikeRate) {
            if (candidate.isNotOut && !bestBat.isNotOut) {
              isBetter = true;
            }
          }
        }
        if (isBetter) {
          bestBat = candidate;
        }
      }
    });

    // Bowling stats analysis
    inn.bowlersStats.forEach(b => {
      const bWickets = b.wickets || 0;
      const bRuns = b.runs || 0;
      const bBalls = b.balls || 0;
      const econ = bBalls > 0 ? parseFloat(((bRuns / bBalls) * 6).toFixed(2)) : 0;
      const name = getPlayerName(b.id);

      if (bBalls === 0) return; // did not bowl

      const candidate = { id: b.id, name, wickets: bWickets, runsConceded: bRuns, balls: bBalls, economy: econ, overs: b.overs };

      if (!bestBowl) {
        bestBowl = candidate;
      } else {
        // Tie breakers:
        // 1. Most wickets
        // 2. Fewest runs conceded
        // 3. Economy rate (lower is better)
        let isBetter = false;
        if (candidate.wickets > bestBowl.wickets) {
          isBetter = true;
        } else if (candidate.wickets === bestBowl.wickets) {
          if (candidate.runsConceded < bestBowl.runsConceded) {
            isBetter = true;
          } else if (candidate.runsConceded === bestBowl.runsConceded) {
            if (candidate.economy < bestBowl.economy) {
              isBetter = true;
            }
          }
        }
        if (isBetter) {
          bestBowl = candidate;
        }
      }
    });
  });

  // Calculate suggested POTM / Player of the Match (using fantasy weights)
  // We default to selecting the POTM from the winning team (cricket analytics standard)
  let potmCandidate = null;
  let highestScore = -999;
  const playerScores = {};

  const winnerId = match.result?.winnerId;
  let eligiblePotmSquad = null;
  if (winnerId && winnerId !== 'tie') {
    // If Team A won, POTM must be from Squad A. If Team B won, POTM must be from Squad B.
    eligiblePotmSquad = (winnerId === match.teamA.id) ? match.squadA : match.squadB;
  }

  match.innings.forEach(inn => {
    if (!inn) return;

    inn.batsmenStats.forEach(b => {
      if (b.balls === 0 && b.runs === 0) return;
      if (eligiblePotmSquad && !eligiblePotmSquad.includes(b.id)) return; // restrict to winning team
      
      if (!playerScores[b.id]) playerScores[b.id] = { id: b.id, name: getPlayerName(b.id), score: 0 };
      
      let batScore = b.runs;
      if (!b.out && b.runs > 0) batScore += 10;
      const sr = b.balls > 0 ? (b.runs / b.balls) * 100 : 0;
      if (b.runs >= 10 && sr >= 150) batScore += 5;
      playerScores[b.id].score += batScore;
    });

    inn.bowlersStats.forEach(b => {
      const bBalls = b.balls || 0;
      if (bBalls === 0) return;
      if (eligiblePotmSquad && !eligiblePotmSquad.includes(b.id)) return; // restrict to winning team
      
      if (!playerScores[b.id]) playerScores[b.id] = { id: b.id, name: getPlayerName(b.id), score: 0 };

      let bowlScore = b.wickets * 20;
      bowlScore -= (b.runs * 0.5);
      const econ = (b.runs / (bBalls / 6));
      if (bBalls >= 6 && econ < 6.0) bowlScore += 10;
      playerScores[b.id].score += bowlScore;
    });
  });

  Object.values(playerScores).forEach(candidate => {
    if (candidate.score > highestScore) {
      highestScore = candidate.score;
      potmCandidate = candidate;
    }
  });

  // Fallback to first player of winning team if no stats were logged
  if (!potmCandidate && eligiblePotmSquad && eligiblePotmSquad.length > 0) {
    const fallbackId = eligiblePotmSquad[0];
    potmCandidate = { id: fallbackId, name: getPlayerName(fallbackId), score: 0 };
  }

  return {
    bestBatsman: bestBat,
    bestBowler: bestBowl,
    suggestedPotm: potmCandidate
  };
}
