// Gelora Senja — world: the match state, the two squads, the ball,
// kickoff formations and the scoreboard numbers.
var GS = null;

function createPlayer(team, role, num, x, y) {
  return {
    team: team,
    role: role,
    num: num,
    x: x,
    y: y,
    vx: 0,
    vy: 0,
    faceX: team.attacks,
    faceY: 0,
    homeX: x,
    homeY: y,
    stamina: STAMINA_MAX,
    sprinting: false,
    kickCooldown: 0,
    diveT: 0,
    diveX: 0,
    diveY: 0,
    wobble: Math.random() * Math.PI * 2
  };
}

function formationSpots(team) {
  var dir = team.attacks;
  var x0 = PITCH.x;
  var x1 = PITCH.x + PITCH.w;
  var cx = PITCH_CX;
  var cy = PITCH_CY;
  var left = dir === 1 ? x0 : x1;
  var toward = function (d) { return dir === 1 ? left + d : left - d; };
  return [
    { role: 'GK', num: 1, x: toward(34), y: cy },
    { role: 'DF', num: 2, x: toward(230), y: cy - 118 },
    { role: 'DF', num: 3, x: toward(230), y: cy + 118 },
    { role: 'MF', num: 4, x: toward(430), y: cy },
    { role: 'FW', num: 5, x: toward(700), y: cy }
  ];
}

function buildSquad(team) {
  var spots = formationSpots(team);
  var squad = [];
  for (var i = 0; i < spots.length; i++) {
    squad.push(createPlayer(team, spots[i].role, spots[i].num, spots[i].x, spots[i].y));
  }
  return squad;
}

function createBall() {
  return { x: PITCH_CX, y: PITCH_CY, z: 0, vx: 0, vy: 0, vz: 0, spin: 0 };
}

function createCrowdDots() {
  // Two stands (top and bottom) of coloured dots, each with its own
  // phase so the crowd can wave and jump.
  var dots = [];
  var palette = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f8f9fa', '#ff9f1c', '#c77dff'];
  var bands = [
    { y0: 58, y1: 98 },
    { y0: 624, y1: 664 }
  ];
  for (var b = 0; b < bands.length; b++) {
    for (var y = bands[b].y0 + 4; y < bands[b].y1; y += 11) {
      for (var x = 12; x < CANVAS_W - 8; x += 11) {
        if (Math.random() < 0.12) continue; // gaps read as aisles
        dots.push({
          x: x + Math.random() * 4,
          y: y + Math.random() * 3,
          color: palette[Math.floor(Math.random() * palette.length)],
          phase: Math.random() * Math.PI * 2,
          speed: 1.5 + Math.random() * 2.5
        });
      }
    }
  }
  return dots;
}

function createWorld() {
  return {
    state: 'menu', // menu | playing | goal | fulltime
    blue: buildSquad(TEAM_BLUE),
    red: buildSquad(TEAM_RED),
    ball: createBall(),
    scoreBlue: 0,
    scoreRed: 0,
    clock: MATCH_SECONDS,
    stateT: 0, // seconds spent in the current state
    possession: null, // the player currently dribbling, or null
    controlled: null, // the blue player the human drives
    pickupTimer: 0,
    stealTimer: 0,
    charge: 0, // 0..1 while a shot is being charged
    charging: false,
    chargeAimX: 0,
    chargeAimY: 0,
    lastScorer: null,
    goalMessage: '',
    crowdExcitement: 0.25,
    crowdDots: createCrowdDots(),
    confetti: [],
    stats: { blueShots: 0, redShots: 0, bluePasses: 0, redPasses: 0, tackles: 0 },
    autoPlay: false, // demo mode: the AI drives blue too
    time: 0
  };
}

function allPlayers() {
  return GS.blue.concat(GS.red);
}

function teamGoalX(team) {
  // The goal this team defends.
  return team.attacks === 1 ? PITCH.x : PITCH.x + PITCH.w;
}

function teamAttackX(team) {
  return team.attacks === 1 ? PITCH.x + PITCH.w : PITCH.x;
}

function resetKickoff(kickoffTeam) {
  GS.blue = buildSquad(TEAM_BLUE);
  GS.red = buildSquad(TEAM_RED);
  GS.ball = createBall();
  GS.possession = null;
  GS.pickupTimer = 0;
  GS.charge = 0;
  GS.charging = false;
  // The kickoff team starts with the ball at the centre spot.
  var fw = null;
  var squad = kickoffTeam === TEAM_BLUE ? GS.blue : GS.red;
  for (var i = 0; i < squad.length; i++) {
    if (squad[i].role === 'FW') fw = squad[i];
  }
  if (fw) {
    fw.x = PITCH_CX - kickoffTeam.attacks * 26;
    fw.y = PITCH_CY;
    GS.possession = fw;
    GS.ball.x = fw.x + kickoffTeam.attacks * DRIBBLE_OFFSET;
    GS.ball.y = fw.y;
  }
  GS.controlled = nearestPlayerToBall(GS.blue);
}

function nearestPlayerToBall(squad) {
  var best = null;
  var bestD = Infinity;
  for (var i = 0; i < squad.length; i++) {
    var dx = squad[i].x - GS.ball.x;
    var dy = squad[i].y - GS.ball.y;
    var d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = squad[i];
    }
  }
  return best;
}

function startMatch() {
  GS.scoreBlue = 0;
  GS.scoreRed = 0;
  GS.clock = MATCH_SECONDS;
  GS.stats = { blueShots: 0, redShots: 0, bluePasses: 0, redPasses: 0, tackles: 0 };
  GS.confetti = [];
  GS.crowdExcitement = 0.3;
  resetKickoff(TEAM_BLUE);
  GS.state = 'playing';
  GS.stateT = 0;
}

function spawnConfetti(x, y, count) {
  var colors = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#ffffff', '#ff9f1c'];
  for (var i = 0; i < count; i++) {
    GS.confetti.push({
      x: x + (Math.random() - 0.5) * 120,
      y: y + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 260,
      vy: -120 - Math.random() * 260,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 12,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1.6 + Math.random() * 0.9,
      size: 4 + Math.random() * 5
    });
  }
}
