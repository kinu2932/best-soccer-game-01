// Gelora Senja — AI: teammates finding space, opponents pressing,
// keepers holding their line and diving, and the demo autopilot that
// drives the blue team when nobody is at the keyboard.
function distTo(ax, ay, bx, by) {
  var dx = ax - bx;
  var dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

function moveToward(p, tx, ty, dt, speed) {
  var dx = tx - p.x;
  var dy = ty - p.y;
  var len = Math.sqrt(dx * dx + dy * dy);
  if (len < 4) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  movePlayer(p, dt, dx, dy, speed);
}

function keeperHome(p) {
  var goalX = teamGoalX(p.team);
  var gx = goalX + (p.team.attacks === 1 ? 26 : -26);
  var gy = PITCH_CY + (GS.ball.y - PITCH_CY) * 0.42;
  if (gy < PITCH_CY - 62) gy = PITCH_CY - 62;
  if (gy > PITCH_CY + 62) gy = PITCH_CY + 62;
  return { x: gx, y: gy };
}

function updateKeeper(p, dt) {
  if (p.diveT > 0) {
    p.diveT -= dt;
    p.x += p.diveX * dt;
    p.y += p.diveY * dt;
    clampToPitch(p);
    return;
  }
  var b = GS.ball;
  var goalX = teamGoalX(p.team);
  var ballComing = false;
  var speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  if (!GS.possession && speed > 560) {
    var towardGoal = p.team.attacks === 1 ? b.vx < 0 : b.vx > 0;
    var nearGoal = Math.abs(b.x - goalX) < 330;
    ballComing = towardGoal && nearGoal && b.z < 60;
  }
  if (ballComing) {
    // Dive at the ball's line: lunge sideways to cut the shot off.
    var t = Math.abs(b.x - goalX) / Math.max(120, Math.abs(b.vx));
    var interceptY = b.y + b.vy * t * 0.6;
    var dx = (goalX + (p.team.attacks === 1 ? 14 : -14)) - p.x;
    var dy = interceptY - p.y;
    var len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    p.diveX = (dx / len) * 430;
    p.diveY = (dy / len) * 430;
    p.diveT = 0.42;
    sfxNoise(0.12, 0.12, 500);
    return;
  }
  var home = keeperHome(p);
  // The keeper also comes off the line to smother a loose ball nearby.
  if (!GS.possession && Math.abs(b.x - goalX) < 170 && b.z < 20 &&
      distTo(p.x, p.y, b.x, b.y) < 150) {
    moveToward(p, b.x, b.y, dt, KEEPER_SPEED);
    return;
  }
  moveToward(p, home.x, home.y, dt, KEEPER_SPEED * 0.85);
}

function updateTeammate(p, dt) {
  // A teammate without the ball finds space: home spot shifted
  // toward the ball, plus a forward run when the team is attacking.
  var hasBall = GS.possession && GS.possession.team === p.team;
  var shift = (GS.ball.x - PITCH_CX) * 0.32;
  var tx = p.homeX + shift * p.team.attacks;
  var ty = p.homeY + (GS.ball.y - PITCH_CY) * 0.28;
  if (hasBall && p.role === 'FW') tx += p.team.attacks * 120;
  if (hasBall && p.role === 'MF') tx += p.team.attacks * 70;
  if (tx < PITCH.x + 40) tx = PITCH.x + 40;
  if (tx > PITCH.x + PITCH.w - 40) tx = PITCH.x + PITCH.w - 40;
  if (ty < PITCH.y + 30) ty = PITCH.y + 30;
  if (ty > PITCH.y + PITCH.h - 30) ty = PITCH.y + PITCH.h - 30;
  // The closest outfielder chases a loose ball.
  if (!GS.possession && GS.pickupTimer <= 0) {
    var squad = p.team === TEAM_BLUE ? GS.blue : GS.red;
    var closest = null;
    var closestD = Infinity;
    for (var i = 0; i < squad.length; i++) {
      if (squad[i].role === 'GK') continue;
      var d = distTo(squad[i].x, squad[i].y, GS.ball.x, GS.ball.y);
      if (d < closestD) {
        closestD = d;
        closest = squad[i];
      }
    }
    if (closest === p) {
      moveToward(p, GS.ball.x, GS.ball.y, dt, AI_SPEED);
      return;
    }
  }
  moveToward(p, tx, ty, dt, AI_SPEED * 0.8);
}

function updateOpponent(p, dt) {
  var carrier = GS.possession;
  if (p.role === 'GK') {
    updateKeeper(p, dt);
    return;
  }
  if (carrier && carrier.team === TEAM_BLUE) {
    // Press: the nearest red shirt hunts the carrier, the rest mark.
    var squad = GS.red;
    var closest = null;
    var closestD = Infinity;
    for (var i = 0; i < squad.length; i++) {
      if (squad[i].role === 'GK') continue;
      var d = distTo(squad[i].x, squad[i].y, carrier.x, carrier.y);
      if (d < closestD) {
        closestD = d;
        closest = squad[i];
      }
    }
    if (closest === p) {
      moveToward(p, carrier.x, carrier.y, dt, AI_SPEED * 1.05);
    } else {
      // Mark the nearest blue player, goal-side.
      var mark = null;
      var markD = Infinity;
      for (var j = 0; j < GS.blue.length; j++) {
        var d2 = distTo(p.x, p.y, GS.blue[j].x, GS.blue[j].y);
        if (d2 < markD) {
          markD = d2;
          mark = GS.blue[j];
        }
      }
      if (mark) {
        var goalX = teamGoalX(TEAM_RED);
        var mx = mark.x + (goalX - mark.x) * 0.12;
        moveToward(p, mx, mark.y, dt, AI_SPEED * 0.85);
      }
    }
    return;
  }
  if (carrier && carrier.team === TEAM_RED) {
    if (carrier === p) {
      // Red has the ball: dribble at the blue goal, shoot when close,
      // pass when a blue shirt gets tight.
      var attackX = teamAttackX(TEAM_RED);
      var dGoal = distTo(p.x, p.y, attackX, PITCH_CY);
      var presser = null;
      var pressD = Infinity;
      for (var j = 0; j < GS.blue.length; j++) {
        var d3 = distTo(p.x, p.y, GS.blue[j].x, GS.blue[j].y);
        if (d3 < pressD) {
          pressD = d3;
          presser = GS.blue[j];
        }
      }
      if (dGoal < 250 && GS.ball.z === 0) {
        var aimY = PITCH_CY + (p.y > PITCH_CY ? -52 : 52);
        shootBall(p, attackX, aimY, 0.55 + Math.random() * 0.3);
        return;
      }
      if (presser && pressD < 55 && Math.random() < 0.9 * dt) {
        passToBestTeammate(p);
        return;
      }
      moveToward(p, attackX, PITCH_CY + (p.y - PITCH_CY) * 0.4, dt, AI_SPEED * 1.06);
      return;
    }
    updateTeammate(p, dt);
    return;
  }
  // Loose ball: the nearest red shirt goes for it.
  updateTeammate(p, dt);
}

// Drive the human's player from the keyboard, or hand blue to the
// AI when the demo autopilot is on.
function updateControlledPlayer(dt) {
  var p = GS.controlled;
  if (!p) return;
  if (GS.autoPlay) {
    updateOpponentAsBlue(p, dt);
    return;
  }
  var mv = inputMoveVector();
  var wantsSprint = inputWantsSprint() && p.stamina > STAMINA_SPRINT_FLOOR;
  var speed = wantsSprint ? SPRINT_SPEED : WALK_SPEED;
  if (mv.x !== 0 || mv.y !== 0) {
    movePlayer(p, dt, mv.x, mv.y, speed);
  } else {
    p.vx = 0;
    p.vy = 0;
  }
  updateStamina(p, dt, wantsSprint && (mv.x !== 0 || mv.y !== 0));
  // When the human has the ball, the controlled player is whoever
  // holds it; when not, control follows the nearest blue shirt.
  if (GS.possession && GS.possession.team === TEAM_BLUE) {
    GS.controlled = GS.possession;
  } else if (!GS.possession) {
    GS.controlled = nearestPlayerToBall(GS.blue);
  }
}

// The demo autopilot plays blue the way the red AI plays: press when
// defending, dribble and shoot when attacking.
function updateOpponentAsBlue(p, dt) {
  var carrier = GS.possession;
  if (p.role === 'GK') {
    updateKeeper(p, dt);
    return;
  }
  if (carrier && carrier.team === TEAM_RED) {
    var squad = GS.blue;
    var closest = null;
    var closestD = Infinity;
    for (var i = 0; i < squad.length; i++) {
      if (squad[i].role === 'GK') continue;
      var d = distTo(squad[i].x, squad[i].y, carrier.x, carrier.y);
      if (d < closestD) {
        closestD = d;
        closest = squad[i];
      }
    }
    if (closest === p) moveToward(p, carrier.x, carrier.y, dt, AI_SPEED * 1.05);
    else updateTeammate(p, dt);
    return;
  }
  if (carrier === p) {
    var attackX = teamAttackX(TEAM_BLUE);
    var dGoal = distTo(p.x, p.y, attackX, PITCH_CY);
    if (dGoal < 250) {
      shootBall(p, attackX, PITCH_CY + (p.y > PITCH_CY ? -52 : 52), 0.6);
      return;
    }
    // Pressed hard: lay it off to a teammate instead of losing it.
    var presser = null;
    var pressD = Infinity;
    for (var j = 0; j < GS.red.length; j++) {
      var d3 = distTo(p.x, p.y, GS.red[j].x, GS.red[j].y);
      if (d3 < pressD) {
        pressD = d3;
        presser = GS.red[j];
      }
    }
    if (presser && pressD < 55 && Math.random() < 0.9 * dt) {
      passToBestTeammate(p);
      return;
    }
    moveToward(p, attackX, PITCH_CY + (p.y - PITCH_CY) * 0.4, dt, AI_SPEED * 1.06);
    return;
  }
  if (carrier && carrier.team === TEAM_BLUE) {
    updateTeammate(p, dt);
    return;
  }
  updateTeammate(p, dt);
}
