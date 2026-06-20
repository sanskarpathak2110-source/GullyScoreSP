/**
 * GullyScore Realistic Sample Data Generator
 */

// Helper to generate unique IDs
const generateId = () => Math.random().toString(36).substring(2, 9);

export const SAMPLE_TEAMS = [
  {
    id: 'team-gladiators',
    name: 'Gully Gladiators',
    color: '#00e676', // Cricket Green
    players: [
      { id: 'p-sachin', name: 'Sachin Tendulkar' },
      { id: 'p-rohit', name: 'Rohit Sharma' },
      { id: 'p-virat', name: 'Virat Kohli' },
      { id: 'p-dhoni', name: 'MS Dhoni' },
      { id: 'p-yuvraj', name: 'Yuvraj Singh' },
      { id: 'p-jadeja', name: 'Ravindra Jadeja' },
      { id: 'p-ashwin', name: 'R Ashwin' },
      { id: 'p-bumrah', name: 'Jasprit Bumrah' }
    ]
  },
  {
    id: 'team-kings',
    name: 'Colony Kings',
    color: '#ff9100', // Neon Orange
    players: [
      { id: 'p-rahul', name: 'KL Rahul' },
      { id: 'p-dhawan', name: 'Shikhar Dhawan' },
      { id: 'p-pant', name: 'Rishabh Pant' },
      { id: 'p-hardik', name: 'Hardik Pandya' },
      { id: 'p-krunal', name: 'Krunal Pandya' },
      { id: 'p-bhuvi', name: 'Bhuvi Kumar' },
      { id: 'p-shami', name: 'Mohammed Shami' },
      { id: 'p-chahal', name: 'Yuzi Chahal' }
    ]
  },
  {
    id: 'team-strikers',
    name: 'Street Strikers',
    color: '#2979ff', // Power Blue
    players: [
      { id: 'p-gill', name: 'Shubman Gill' },
      { id: 'p-shreyas', name: 'Shreyas Iyer' },
      { id: 'p-sky', name: 'Suryakumar Yadav' },
      { id: 'p-axar', name: 'Axar Patel' },
      { id: 'p-deepak', name: 'Deepak Chahar' },
      { id: 'p-siraj', name: 'Mohammed Siraj' },
      { id: 'p-kuldeep', name: 'Kuldeep Yadav' },
      { id: 'p-bishnoi', name: 'Ravi Bishnoi' }
    ]
  },
  {
    id: 'team-panthers',
    name: 'Park Panthers',
    color: '#f50057', // Hot Pink
    players: [
      { id: 'p-jaiswal', name: 'Yashasvi Jaiswal' },
      { id: 'p-rinku', name: 'Rinku Singh' },
      { id: 'p-gaikwad', name: 'Ruturaj Gaikwad' },
      { id: 'p-dube', name: 'Shivam Dube' },
      { id: 'p-washi', name: 'Washi Sundar' },
      { id: 'p-harshal', name: 'Harshal Patel' },
      { id: 'p-arshdeep', name: 'Arshdeep Singh' },
      { id: 'p-avesh', name: 'Avesh Khan' }
    ]
  }
];

// Helper to generate custom balls for sample matches
function createBall(batsmanId, bowlerId, runs, options = {}) {
  return {
    batsmanId,
    bowlerId,
    runs: options.offBat === false ? 0 : runs,
    extraType: options.extraType || null,
    extraRuns: options.extraRuns || 0,
    isLegal: !['wd', 'nb'].includes(options.extraType),
    offBat: options.offBat !== false,
    isWicket: !!options.isWicket,
    wicket: options.isWicket ? {
      type: options.wicketType || 'bowled',
      playerOutId: options.playerOutId || batsmanId,
      bowlerName: options.bowlerName || 'Bowler',
      fielderName: options.fielderName || null
    } : null
  };
}

export function generateSampleMatches() {
  const matches = [];

  // Match 1: Gully Gladiators vs Colony Kings (Completed, 5 Overs)
  // Gladiators bat first, score 48/4. Kings chase, score 50/2 in 4.2 overs.
  const m1Id = 'match-sample-1';
  const squadA = SAMPLE_TEAMS[0].players.map(p => p.id); // Gladiators
  const squadB = SAMPLE_TEAMS[1].players.map(p => p.id); // Kings
  
  // Innings 1 Balls (Gladiators batting)
  const inn1Balls = [
    // Over 1 (bowled by Bhuvi)
    createBall('p-sachin', 'p-bhuvi', 1),
    createBall('p-rohit', 'p-bhuvi', 4),
    createBall('p-rohit', 'p-bhuvi', 0),
    createBall('p-rohit', 'p-bhuvi', 0, { extraType: 'wd' }),
    createBall('p-rohit', 'p-bhuvi', 1),
    createBall('p-sachin', 'p-bhuvi', 2),
    createBall('p-sachin', 'p-bhuvi', 0, { isWicket: true, wicketType: 'bowled', bowlerName: 'Bhuvi Kumar', newBatsmanId: 'p-virat' }), // Sachin out!
    
    // Over 2 (bowled by Shami)
    createBall('p-rohit', 'p-shami', 6),
    createBall('p-rohit', 'p-shami', 1),
    createBall('p-virat', 'p-shami', 0),
    createBall('p-virat', 'p-shami', 0, { extraType: 'nb', offBat: false }), // No Ball
    createBall('p-virat', 'p-shami', 4), // free hit 4!
    createBall('p-virat', 'p-shami', 1),
    createBall('p-rohit', 'p-shami', 0, { isWicket: true, wicketType: 'caught', bowlerName: 'Mohammed Shami', fielderName: 'KL Rahul', newBatsmanId: 'p-dhoni' }), // Rohit out!

    // Over 3 (bowled by Hardik)
    createBall('p-dhoni', 'p-hardik', 1),
    createBall('p-virat', 'p-hardik', 2),
    createBall('p-virat', 'p-hardik', 1),
    createBall('p-dhoni', 'p-hardik', 4),
    createBall('p-dhoni', 'p-hardik', 1),
    createBall('p-virat', 'p-hardik', 0),

    // Over 4 (bowled by Chahal)
    createBall('p-dhoni', 'p-chahal', 1),
    createBall('p-virat', 'p-chahal', 0, { isWicket: true, wicketType: 'stumped', bowlerName: 'Yuzi Chahal', fielderName: 'Rishabh Pant', newBatsmanId: 'p-yuvraj' }), // Virat out!
    createBall('p-yuvraj', 'p-chahal', 6),
    createBall('p-yuvraj', 'p-chahal', 0),
    createBall('p-yuvraj', 'p-chahal', 0, { extraType: 'wd' }),
    createBall('p-yuvraj', 'p-chahal', 1),
    createBall('p-dhoni', 'p-chahal', 1),

    // Over 5 (bowled by Bhuvi)
    createBall('p-dhoni', 'p-bhuvi', 2),
    createBall('p-dhoni', 'p-bhuvi', 0, { isWicket: true, wicketType: 'run_out', bowlerName: 'Bhuvi Kumar', fielderName: 'Hardik Pandya', playerOutId: 'p-dhoni', newBatsmanId: 'p-jadeja' }), // Dhoni run out!
    createBall('p-jadeja', 'p-bhuvi', 1),
    createBall('p-yuvraj', 'p-bhuvi', 4),
    createBall('p-yuvraj', 'p-bhuvi', 1),
    createBall('p-jadeja', 'p-bhuvi', 1)
  ];

  // Innings 2 Balls (Kings batting, chasing 49 to win)
  const inn2Balls = [
    // Over 1 (bowled by Bumrah)
    createBall('p-rahul', 'p-bumrah', 4),
    createBall('p-rahul', 'p-bumrah', 1),
    createBall('p-dhawan', 'p-bumrah', 0),
    createBall('p-dhawan', 'p-bumrah', 1),
    createBall('p-rahul', 'p-bumrah', 0),
    createBall('p-rahul', 'p-bumrah', 2),

    // Over 2 (bowled by Ashwin)
    createBall('p-dhawan', 'p-ashwin', 4),
    createBall('p-dhawan', 'p-ashwin', 4),
    createBall('p-dhawan', 'p-ashwin', 0, { isWicket: true, wicketType: 'caught', bowlerName: 'R Ashwin', fielderName: 'Rohit Sharma', newBatsmanId: 'p-pant' }), // Dhawan out!
    createBall('p-pant', 'p-ashwin', 1),
    createBall('p-rahul', 'p-ashwin', 1),
    createBall('p-pant', 'p-ashwin', 0),

    // Over 3 (bowled by Jadeja)
    createBall('p-rahul', 'p-jadeja', 0, { isWicket: true, wicketType: 'lbw', bowlerName: 'Ravindra Jadeja', newBatsmanId: 'p-hardik' }), // Rahul out!
    createBall('p-hardik', 'p-jadeja', 6),
    createBall('p-hardik', 'p-jadeja', 1),
    createBall('p-pant', 'p-jadeja', 1),
    createBall('p-hardik', 'p-jadeja', 2),
    createBall('p-hardik', 'p-jadeja', 4),

    // Over 4 (bowled by Yuvraj)
    createBall('p-pant', 'p-yuvraj', 1),
    createBall('p-hardik', 'p-yuvraj', 6),
    createBall('p-hardik', 'p-yuvraj', 1),
    createBall('p-pant', 'p-yuvraj', 2),
    createBall('p-pant', 'p-yuvraj', 4),
    createBall('p-pant', 'p-yuvraj', 1),

    // Over 5 (bowled by Bumrah) - need 4 runs to win
    createBall('p-pant', 'p-bumrah', 4) // Kings win!
  ];

  // We import rebuildInningsState dynamically or do it statically here
  // For sample data we will hardcode the summary, and let rebuild process it if they view it.
  // Actually, we can run rebuildInningsState on them to store clean calculated state.
  // We'll write the state builder for these sample matches.
  
  matches.push({
    id: m1Id,
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toLocaleDateString(), // 2 days ago
    teamA: { id: 'team-gladiators', name: 'Gully Gladiators' },
    teamB: { id: 'team-kings', name: 'Colony Kings' },
    overs: 5,
    squadA,
    squadB,
    toss: { wonBy: 'team-kings', choice: 'bowl' },
    settings: { rebowlWides: true, rebowlNoBalls: true, freeHits: true, wideValue: 1, noBallValue: 1 },
    status: 'completed',
    currentInnings: 2,
    balls1: inn1Balls,
    balls2: inn2Balls,
    result: { 
      winnerId: 'team-kings', 
      winnerName: 'Colony Kings', 
      margin: '6 wickets', 
      text: 'Colony Kings won by 6 wickets' 
    },
    playerOfTheMatch: 'p-hardik'
  });

  // Match 2: Street Strikers vs Park Panthers (Completed, 2 Overs)
  // Strikers: 28/2. Panthers: 21/5. Strikers won by 7 runs.
  const m2Id = 'match-sample-2';
  const squadC = SAMPLE_TEAMS[2].players.map(p => p.id); // Strikers
  const squadD = SAMPLE_TEAMS[3].players.map(p => p.id); // Panthers

  const inn2_1Balls = [
    // Over 1 (bowled by Arshdeep)
    createBall('p-gill', 'p-arshdeep', 1),
    createBall('p-shreyas', 'p-arshdeep', 4),
    createBall('p-shreyas', 'p-arshdeep', 0, { isWicket: true, wicketType: 'bowled', bowlerName: 'Arshdeep Singh', newBatsmanId: 'p-sky' }),
    createBall('p-sky', 'p-arshdeep', 6),
    createBall('p-sky', 'p-arshdeep', 1),
    createBall('p-gill', 'p-arshdeep', 1),

    // Over 2 (bowled by Harshal)
    createBall('p-gill', 'p-harshal', 4),
    createBall('p-gill', 'p-harshal', 1),
    createBall('p-sky', 'p-harshal', 6),
    createBall('p-sky', 'p-harshal', 2),
    createBall('p-sky', 'p-harshal', 0, { isWicket: true, wicketType: 'caught', bowlerName: 'Harshal Patel', fielderName: 'Rinku Singh', newBatsmanId: 'p-axar' }),
    createBall('p-axar', 'p-harshal', 2)
  ];

  const inn2_2Balls = [
    // Over 1 (bowled by Siraj)
    createBall('p-jaiswal', 'p-siraj', 4),
    createBall('p-jaiswal', 'p-siraj', 0, { isWicket: true, wicketType: 'bowled', bowlerName: 'Mohammed Siraj', newBatsmanId: 'p-rinku' }),
    createBall('p-rinku', 'p-siraj', 1),
    createBall('p-gaikwad', 'p-siraj', 0, { isWicket: true, wicketType: 'lbw', bowlerName: 'Mohammed Siraj', newBatsmanId: 'p-dube' }),
    createBall('p-dube', 'p-siraj', 2),
    createBall('p-dube', 'p-siraj', 0, { isWicket: true, wicketType: 'caught', bowlerName: 'Mohammed Siraj', fielderName: 'Shubman Gill', newBatsmanId: 'p-washi' }),

    // Over 2 (bowled by Deepak) - target 29, need 22 runs
    createBall('p-rinku', 'p-deepak', 6),
    createBall('p-rinku', 'p-deepak', 1),
    createBall('p-washi', 'p-deepak', 0, { isWicket: true, wicketType: 'bowled', bowlerName: 'Deepak Chahar', newBatsmanId: 'p-harshal' }),
    createBall('p-harshal', 'p-deepak', 0, { isWicket: true, wicketType: 'stumped', bowlerName: 'Deepak Chahar', fielderName: 'Shreyas Iyer' }), // All out! (squad size is 8, 7 wickets down)
  ];

  matches.push({
    id: m2Id,
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toLocaleDateString(), // yesterday
    teamA: { id: 'team-strikers', name: 'Street Strikers' },
    teamB: { id: 'team-panthers', name: 'Park Panthers' },
    overs: 2,
    squadA: squadC,
    squadB: squadD,
    toss: { wonBy: 'team-strikers', choice: 'bat' },
    settings: { rebowlWides: true, rebowlNoBalls: true, freeHits: true, wideValue: 1, noBallValue: 1 },
    status: 'completed',
    currentInnings: 2,
    balls1: inn2_1Balls,
    balls2: inn2_2Balls,
    result: { 
      winnerId: 'team-strikers', 
      winnerName: 'Street Strikers', 
      margin: '7 runs', 
      text: 'Street Strikers won by 7 runs' 
    },
    playerOfTheMatch: 'p-sky'
  });

  return matches;
}

export function generateSampleTournaments(matches) {
  // A sample tournament: Colony Premier League (CPL)
  // Participating: Gladiators, Kings, Strikers, Panthers
  // Match 1: Gladiators vs Kings (Completed, referenced from matches[0])
  // Match 2: Strikers vs Panthers (Completed, referenced from matches[1])
  // Other matches are scheduled.
  
  const pointsTable = [
    {
      teamId: 'team-kings',
      played: 1,
      won: 1,
      lost: 0,
      tied: 0,
      points: 2,
      nrr: 1.154 // sample NRR
    },
    {
      teamId: 'team-strikers',
      played: 1,
      won: 1,
      lost: 0,
      tied: 0,
      points: 2,
      nrr: 3.500
    },
    {
      teamId: 'team-gladiators',
      played: 1,
      lost: 1,
      won: 0,
      tied: 0,
      points: 0,
      nrr: -1.154
    },
    {
      teamId: 'team-panthers',
      played: 1,
      lost: 1,
      won: 0,
      tied: 0,
      points: 0,
      nrr: -3.500
    }
  ];

  return [
    {
      id: 'tour-cpl',
      name: 'Colony Premier League 2026',
      teams: ['team-gladiators', 'team-kings', 'team-strikers', 'team-panthers'],
      settings: { overs: 5 },
      matches: [
        {
          id: 'match-sample-1',
          teamAId: 'team-gladiators',
          teamBId: 'team-kings',
          status: 'completed',
          winnerId: 'team-kings'
        },
        {
          id: 'match-sample-2',
          teamAId: 'team-strikers',
          teamBId: 'team-panthers',
          status: 'completed',
          winnerId: 'team-strikers'
        },
        {
          id: 'match-fixture-3',
          teamAId: 'team-gladiators',
          teamBId: 'team-strikers',
          status: 'scheduled'
        },
        {
          id: 'match-fixture-4',
          teamAId: 'team-kings',
          teamBId: 'team-panthers',
          status: 'scheduled'
        },
        {
          id: 'match-fixture-5',
          teamAId: 'team-gladiators',
          teamBId: 'team-panthers',
          status: 'scheduled'
        },
        {
          id: 'match-fixture-6',
          teamAId: 'team-kings',
          teamBId: 'team-strikers',
          status: 'scheduled'
        }
      ],
      pointsTable
    }
  ];
}
