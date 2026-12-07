// Gelora Senja — physics: ball flight, dribbling, passing, shooting,
// tackling, stamina and the goal line.
function clampToPitch(p) {
  var margin = PLAYER_R;
  if (p.x < PITCH.x + margin) p.x = PITCH.x + margin;
  if (p.x > PITCH.x + PITCH.w - margin) p.x = PITCH.x + PITCH.w - margin;
  if (p.y < PITCH.y + margin) p.y = PITCH.y + margin;
  if (p.y > PITCH.y + PITCH.h - margin) p.y = PITCH.y + PITCH.h - margin;
}

function updateStamina(p, dt, sprinting) {
  p.sprinting = sprinting;
  if (sprinting) {
    p.stamina -= STAMINA_DRAIN * dt;
    if (p.stamina < 0) p.stamina = 0;
  } else {
    p.stamina += STAMINA_REGEN * dt;
    if (p.stamina > STAMINA_MAX) p.stamina = STAMINA_MAX;
  }
}

function movePlayer(p, dt, mx, my, speed) {
  var len = Math.sqrt(mx * mx + my * my);
  if (len < 0.001) {
    p.vx = 0;
    p.vy = 0;
    return;
  }
  p.vx = (mx / len) * speed;
  p.vy = (my / len) * speed;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.faceX = mx / len;
  p.faceY = my / len;
  clampToPitch(p);
}

function kickBallToward(tx, ty, speed, height) {
  var dx = tx - GS.ball.x;
  var dy = ty - GS.ball.y;
  var len = Math.sqrt(dx * dx + dy * dy);
  if (len < 1) {
    dx = 1;
    dy = 0;
    len = 1;
  }
  GS.ball.vx = (dx / len) * speed;
  GS.ball.vy = (dy / len) * speed;
  GS.ball.vz = height || 0;
  GS.ball.spin = (Math.random() - 0.5) * 10;
}

function passBall(fromPlayer, targetX, targetY) {
  var team = fromPlayer.team;
  kickBallToward(targetX, targetY, PASS_SPEED, 0);
  GS.possession = null;
  GS.pickupTimer = PICKUP_COOLDOWN;
  if (team === TEAM_BLUE) GS.stats.bluePasses++;
  else GS.stats.redPasses++;
  sfxKick(0.35);
}

function shootBall(fromPlayer, targetX, targetY, power) {
  var team = fromPlayer.team;
  var speed = SHOT_MIN_SPEED + (SHOT_MAX_SPEED - SHOT_MIN_SPEED) * power;
  // A charged shot rises: the ball arcs over the keeper's reach.
  var height = 120 + power * 420;
  kickBallToward(targetX, targetY, speed, height);
  GS.possession = null;
  GS.pickupTimer = PICKUP_COOLDOWN;
  if (team === TEAM_BLUE) GS.stats.blueShots++;
  else GS.stats.redShots++;
  sfxKick(0.4 + power * 0.6);
}

function bestPassTarget(passer) {
  var squad = passer.team === TEAM_BLUE ? GS.blue : GS.red;
  var attackDir = passer.team.attacks;
  var best = null;
  var bestScore = -Infinity;
  for (var i = 0; i < squad.length; i++) {
    var mate = squad[i];
    if (mate === passer) continue;
    var dx = mate.x - passer.x;
    var dy = mate.y - passer.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 30) continue;
    var forward = dx * attackDir;
    // Openness: distance to the nearest opponent.
    var nearestOpp = Infinity;
    var foes = passer.team === TEAM_BLUE ? GS.red : GS.blue;
    for (var j = 0; j < foes.length; j++) {
      var ox = foes[j].x - mate.x;
      var oy = foes[j].y - mate.y;
      var od = ox * ox + oy * oy;
      if (od < nearestOpp) nearestOpp = od;
    }
    var openness = Math.sqrt(nearestOpp);
    var score = forward * 1.1 + openness * 0.9 - dist * 0.55;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function passToBestTeammate(passer) {
  var target = bestPassTarget(passer);
  if (!target) return;
  var leadX = target.x + target.vx * 0.3;
  var leadY = target.y + target.vy * 0.3;
  passBall(passer, leadX, leadY);
  // Control switches to the receiver, so a pass feels like a team move.
  if (passer.team === TEAM_BLUE && !GS.autoPlay) GS.controlled = target;
}

function goalMouthY() {
  return { top: PITCH_CY - GOAL_MOUTH / 2, bottom: PITCH_CY + GOAL_MOUTH / 2 };
}

function checkGoalLine() {
  var mouth = goalMouthY();
  var b = GS.ball;
  if (b.z > CROSSBAR_Z) return null; // over the bar: no goal
  if (b.x < PITCH.x - 2 && b.y > mouth.top && b.y < mouth.bottom) return TEAM_BLUE;
  if (b.x > PITCH.x + PITCH.w + 2 && b.y > mouth.top && b.y < mouth.bottom) return TEAM_RED;
  return null;
}

function stepBall(dt) {
  var b = GS.ball;
  if (GS.possession) {
    // The ball rides just ahead of its carrier.
    var carrier = GS.possession;
    b.x = carrier.x + carrier.faceX * DRIBBLE_OFFSET;
    b.y = carrier.y + carrier.faceY * DRIBBLE_OFFSET;
    b.z = 0;
    b.vx = carrier.vx;
    b.vy = carrier.vy;
    b.vz = 0;
    b.spin += dt * 6;
    return;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  // Height arc: gravity pulls the ball back down, it bounces softly.
  if (b.z > 0 || b.vz !== 0) {
    b.z += b.vz * dt;
    b.vz -= BALL_GRAVITY * dt;
    if (b.z < 0) {
      b.z = 0;
      b.vz = -b.vz * 0.45;
      if (Math.abs(b.vz) < 60) b.vz = 0;
    }
  }
  var damp = Math.exp(-(b.z > 0 ? BALL_AIR_DRAG : BALL_FRICTION) * dt);
  b.vx *= damp;
  b.vy *= damp;
  b.spin += dt * (Math.abs(b.vx) + Math.abs(b.vy)) * 0.02;
  if (Math.abs(b.vx) < 4 && Math.abs(b.vy) < 4 && b.z === 0) {
    b.vx = 0;
    b.vy = 0;
  }
  var mouth = goalMouthY();
  var inMouth = b.y > mouth.top && b.y < mouth.bottom;
  // Top and bottom touchlines always bounce the ball back in.
  if (b.y < PITCH.y + BALL_R) {
    b.y = PITCH.y + BALL_R;
    b.vy = Math.abs(b.vy) * 0.55;
  }
  if (b.y > PITCH.y + PITCH.h - BALL_R) {
    b.y = PITCH.y + PITCH.h - BALL_R;
    b.vy = -Math.abs(b.vy) * 0.55;
  }
  // Goal lines bounce, except inside the mouth below the bar (a goal).
  if (b.x < PITCH.x + BALL_R) {
    if (inMouth && b.z < CROSSBAR_Z) return; // goal: let it cross
    b.x = PITCH.x + BALL_R;
    b.vx = Math.abs(b.vx) * 0.5;
    if (inMouth && b.z >= CROSSBAR_Z) sfxPostClang();
  }
  if (b.x > PITCH.x + PITCH.w - BALL_R) {
    if (inMouth && b.z < CROSSBAR_Z) return;
    b.x = PITCH.x + PITCH.w - BALL_R;
    b.vx = -Math.abs(b.vx) * 0.5;
    if (inMouth && b.z >= CROSSBAR_Z) sfxPostClang();
  }
}

// A free ball can be trapped by the nearest player, unless it is
// flying too fast (then it deflects off the body instead).
function tryTrapBall(dt) {
  if (GS.possession) return;
  if (GS.pickupTimer > 0) return;
  var b = GS.ball;
  if (b.z > 26) return;
  var speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  var players = allPlayers();
  for (var i = 0; i < players.length; i++) {
    var p = players[i];
    var dx = p.x - b.x;
    var dy = p.y - b.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < PLAYER_R + BALL_R + 2) {
      if (speed > 720) {
        // A rocket deflects off the body instead of being trapped.
        var len = Math.max(1, d);
        b.vx = (dx / len) * speed * 0.35 + (Math.random() - 0.5) * 120;
        b.vy = (dy / len) * speed * 0.35 + (Math.random() - 0.5) * 120;
        b.vz = 60;
        GS.pickupTimer = 0.15;
        return;
      }
      GS.possession = p;
      b.vx = 0;
      b.vy = 0;
      b.vz = 0;
      if (p.team === TEAM_BLUE && !GS.autoPlay) GS.controlled = p;
      return;
    }
  }
}

// An opponent crowding the carrier can win the ball back.
function trySteal(dt) {
  if (!GS.possession) return;
  var carrier = GS.possession;
  var foes = carrier.team === TEAM_BLUE ? GS.red : GS.blue;
  var closest = null;
  var closestD = Infinity;
  for (var i = 0; i < foes.length; i++) {
    var dx = foes[i].x - carrier.x;
    var dy = foes[i].y - carrier.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < closestD) {
      closestD = d;
      closest = foes[i];
    }
  }
  if (closest && closestD < PLAYER_R + 9) {
    if (Math.random() < STEAL_RATE * dt) {
      GS.possession = closest;
      GS.stats.tackles++;
      GS.pickupTimer = 0.1;
      if (closest.team === TEAM_BLUE && !GS.autoPlay) GS.controlled = closest;
      sfxKick(0.2);
    }
  }
}

function stepConfetti(dt) {
  for (var i = GS.confetti.length - 1; i >= 0; i--) {
    var c = GS.confetti[i];
    c.vy += 420 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vr * dt;
    c.life -= dt;
    if (c.life <= 0 || c.y > CANVAS_H + 20) GS.confetti.splice(i, 1);
  }
}
