// Gelora Senja — main: the game loop, the state machine
// (menu → playing → goal → fulltime), the human's pass/shoot actions
// and the ?scene= demo states the screenshots are taken from.
var gameCanvas = null;
var gameCtx = null;
var lastFrameTime = 0;

function goalScorerName(team) {
  if (team === TEAM_BLUE) return 'AZURE HERONS CETAK GOL!';
  return 'EMBER FOXES CETAK GOL!';
}

function triggerGoal(scoringTeam) {
  if (scoringTeam === TEAM_BLUE) GS.scoreBlue++;
  else GS.scoreRed++;
  GS.lastScorer = scoringTeam;
  GS.goalMessage = goalScorerName(scoringTeam);
  GS.state = 'goal';
  GS.stateT = 0;
  GS.possession = null;
  GS.charging = false;
  GS.charge = 0;
  GS.crowdExcitement = 1;
  var gx = scoringTeam === TEAM_BLUE ? PITCH.x + PITCH.w : PITCH.x;
  spawnConfetti(gx, PITCH_CY, 160);
  spawnConfetti(PITCH_CX, PITCH_CY, 80);
  sfxGoalCheer();
  sfxWhistle(false);
}

function finishMatch() {
  GS.state = 'fulltime';
  GS.stateT = 0;
  GS.charging = false;
  GS.charge = 0;
  GS.possession = null;
  sfxWhistle(true);
}

function updatePlaying(dt) {
  GS.clock -= dt;
  if (GS.clock <= 0) {
    GS.clock = 0;
    finishMatch();
    return;
  }
  // Crowd excitement decays back toward its idle wave.
  GS.crowdExcitement += (0.25 - GS.crowdExcitement) * dt * 0.5;
  if (GS.pickupTimer > 0) GS.pickupTimer -= dt;
  if (GS.stealTimer > 0) GS.stealTimer -= dt;

  updateControlledPlayer(dt);
  var players = allPlayers();
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    if (p === GS.controlled) continue;
    if (p.team === TEAM_BLUE) {
      if (p.role === 'GK') updateKeeper(p, dt);
      else updateTeammate(p, dt);
    } else {
      updateOpponent(p, dt);
    }
    updateStamina(p, dt, false);
  }

  handleHumanActions(dt);
  stepBall(dt);
  tryTrapBall(dt);
  trySteal(dt);

  var scorer = checkGoalLine();
  if (scorer) {
    triggerGoal(scorer);
    return;
  }
  stepConfetti(dt);
}

// Pass, charged shots and mouse aiming for the human player.
function handleHumanActions(dt) {
  if (GS.autoPlay) return;
  var carrier = GS.possession;
  var isOurs = carrier && carrier.team === TEAM_BLUE;
  // Keyboard pass: X or Space, to the best-placed teammate.
  if (inputConsumePass() && isOurs) {
    passToBestTeammate(carrier);
    return;
  }
  // Mouse click while we hold the ball: a quick click passes toward
  // the clicked spot; holding charges a shot at it.
  if (inputConsumeClick() && isOurs && GS.state === 'playing') {
    GS.charging = true;
    GS.charge = 0;
    GS.chargeAimX = inputMouse.clickX;
    GS.chargeAimY = inputMouse.clickY;
  }
  // Keyboard shot: hold Z to charge, release to fire at the goal.
  if (inputShootHeld && isOurs && !GS.charging) {
    GS.charging = true;
    GS.charge = 0;
    var attackX = teamAttackX(TEAM_BLUE);
    var aimY = PITCH_CY + (carrier.y - PITCH_CY) * 0.35 + (carrier.y > PITCH_CY ? -46 : 46);
    GS.chargeAimX = attackX;
    GS.chargeAimY = aimY;
  }
  if (GS.charging && isOurs) {
    GS.charge += dt / CHARGE_MAX_TIME;
    if (GS.charge > 1) GS.charge = 1;
    // The mouse can re-aim a charged shot while it is held.
    if (inputMouse.down) {
      GS.chargeAimX = inputMouse.x;
      GS.chargeAimY = inputMouse.y;
    }
    var released = inputConsumeShootRelease();
    if (released || (!inputShootHeld && !inputMouse.down)) {
      if (GS.charge < 0.14) {
        // A tap is a pass toward the aim point.
        passBall(carrier, GS.chargeAimX, GS.chargeAimY);
        if (!GS.autoPlay) GS.controlled = nearestPlayerToBall(GS.blue);
      } else {
        shootBall(carrier, GS.chargeAimX, GS.chargeAimY, GS.charge);
      }
      GS.charging = false;
      GS.charge = 0;
    }
  } else {
    inputConsumeShootRelease();
    GS.charging = false;
    GS.charge = 0;
  }
}

function updateState(dt) {
  GS.time += dt;
  GS.stateT += dt;
  if (GS.state === 'menu') {
    stepConfetti(dt);
    // The menu idles over the kickoff formation; Enter/click starts.
    if (inputConsumeAny() || inputConsumeClick()) {
      sfxEnsureContext();
      sfxClick();
      startMatch();
    }
    return;
  }
  if (GS.state === 'playing') {
    updatePlaying(dt);
    return;
  }
  if (GS.state === 'goal') {
    stepConfetti(dt);
    stepBall(dt);
    GS.crowdExcitement = Math.max(0.6, GS.crowdExcitement - dt * 0.25);
    if (GS.stateT >= GOAL_CELEBRATION) {
      var conceded = GS.lastScorer === TEAM_BLUE ? TEAM_RED : TEAM_BLUE;
      resetKickoff(conceded);
      GS.state = 'playing';
      GS.stateT = 0;
    }
    return;
  }
  if (GS.state === 'fulltime') {
    stepConfetti(dt);
    if (inputIsDown('KeyR') || inputConsumeClick() || inputConsumeAny()) {
      sfxClick();
      startMatch();
    }
  }
}

function gameFrame(timestamp) {
  var dt = 0;
  if (lastFrameTime) dt = (timestamp - lastFrameTime) / 1000;
  lastFrameTime = timestamp;
  if (dt > 0.05) dt = 0.05; // clamp a tab-switch hitch
  if (dt > 0) updateState(dt);
  renderGame(gameCtx, gameCanvas);
  window.requestAnimationFrame(gameFrame);
}

// Demo scenes, read from the URL (?scene=menu|action|goal|end).
// They render through the same code paths as real play, so the
// screenshots are true renders of the game.
function applySceneParam() {
  var params = new URLSearchParams(window.location.search);
  var scene = params.get('scene') || 'menu';
  if (scene === 'action') {
    GS.autoPlay = true;
    startMatch();
    GS.clock = 84; // 1:24 left, mid-match
    preSimulate(4.5);
    return;
  }
  if (scene === 'goal') {
    startMatch();
    GS.ball.x = PITCH.x + PITCH.w - 30;
    GS.ball.y = PITCH_CY + 12;
    GS.ball.z = 0;
    triggerGoal(TEAM_BLUE); // scores 1–0: triggerGoal adds the goal
    GS.stateT = 1.1; // banner at full size, confetti mid-fall
    stepConfetti(0.55);
    return;
  }
  if (scene === 'end') {
    startMatch();
    GS.scoreBlue = 2;
    GS.scoreRed = 1;
    GS.clock = 0;
    GS.stats = { blueShots: 9, redShots: 6, bluePasses: 21, redPasses: 17, tackles: 5 };
    finishMatch();
    return;
  }
  // Default: menu over the kickoff formation (the cover shot).
  resetKickoff(TEAM_BLUE);
  GS.state = 'menu';
  GS.stateT = 0;
}

// Run the match forward with both teams on AI, so the action scene
// opens mid-play instead of at a static kickoff.
function preSimulate(seconds) {
  var steps = Math.floor(seconds * 60);
  var dt = 1 / 60;
  for (var i = 0; i < steps; i++) {
    if (GS.state !== 'playing') break;
    updatePlaying(dt);
  }
  GS.stateT = 0;
}

function bootGame() {
  gameCanvas = document.getElementById('game-canvas');
  gameCtx = gameCanvas.getContext('2d');
  GS = createWorld();
  inputAttach(gameCanvas);
  applySceneParam();
  window.addEventListener('error', function (e) {
    document.title = 'GAME ERROR: ' + (e.message || 'unknown');
  });
  renderGame(gameCtx, gameCanvas);
  window.requestAnimationFrame(gameFrame);
}

document.addEventListener('DOMContentLoaded', bootGame);
