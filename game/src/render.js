// Gelora Senja — render: the stadium, the pitch, the players, the
// ball, the scoreboard and every screen, drawn on one canvas.
function drawCrowdStand(ctx, t) {
  ctx.fillStyle = '#101828';
  ctx.fillRect(0, 52, CANVAS_W, 52);
  ctx.fillRect(0, 616, CANVAS_W, 52);
  // Floodlight glow at the corners.
  var glow = ctx.createRadialGradient(70, 60, 4, 70, 60, 190);
  glow.addColorStop(0, 'rgba(255,244,200,0.28)');
  glow.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 52, 260, 52);
  var glow2 = ctx.createRadialGradient(CANVAS_W - 70, 60, 4, CANVAS_W - 70, 60, 190);
  glow2.addColorStop(0, 'rgba(255,244,200,0.28)');
  glow2.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(CANVAS_W - 260, 52, 260, 52);
  // The crowd: dots that bob with a wave, and jump when excited.
  var exc = GS.crowdExcitement;
  var dots = GS.crowdDots;
  for (var i = 0; i < dots.length; i++) {
    var d = dots[i];
    var wave = Math.sin(t * d.speed + d.phase) * (1.5 + exc * 3.5);
    var jump = exc > 0.7 ? Math.abs(Math.sin(t * 7 + d.phase)) * -7 * exc : 0;
    ctx.fillStyle = d.color;
    ctx.fillRect(d.x, d.y + wave + jump, 5, 5);
  }
  // Stand boards.
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 98, CANVAS_W, 6);
  ctx.fillRect(0, 616, CANVAS_W, 6);
  ctx.fillStyle = '#f5c518';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('★ GELORA SENJA ★', 16, 74);
  ctx.textAlign = 'right';
  ctx.fillText('STADION GELORA SENJA — SENJA DERBY', CANVAS_W - 16, 74);
  ctx.textAlign = 'center';
}

function drawPitch(ctx) {
  // Striped grass.
  for (var i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    var sx = PITCH.x + (PITCH.w / 12) * i;
    ctx.fillRect(sx, PITCH.y, PITCH.w / 12 + 1, PITCH.h);
  }
  // Mowing sheen.
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h * 0.5);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, PITCH.y);
  ctx.lineTo(PITCH_CX, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  drawPenaltyBox(ctx, 1);
  drawPenaltyBox(ctx, -1);
  // Corner arcs.
  ctx.lineWidth = 2;
  var corners = [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2]
  ];
  for (var c = 0; c < corners.length; c++) {
    ctx.beginPath();
    ctx.arc(corners[c][0], corners[c][1], 14, corners[c][2], corners[c][2] + Math.PI / 2);
    ctx.stroke();
  }
}

function drawPenaltyBox(ctx, dir) {
  var x0 = dir === 1 ? PITCH.x : PITCH.x + PITCH.w;
  var bx = dir === 1 ? x0 : x0 - 168;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(bx, PITCH_CY - 118, 168, 236);
  var sx = dir === 1 ? x0 : x0 - 72;
  ctx.strokeRect(sx, PITCH_CY - 62, 72, 124);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(dir === 1 ? x0 + 116 : x0 - 116, PITCH_CY, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoals(ctx) {
  var mouth = goalMouthY();
  var top = mouth.top;
  var height = GOAL_MOUTH;
  // Left goal (blue defends it): net sticks out to the left.
  drawOneGoal(ctx, PITCH.x, top, height, -1);
  // Right goal (red defends it): net sticks out to the right.
  drawOneGoal(ctx, PITCH.x + PITCH.w, top, height, 1);
}

function drawOneGoal(ctx, lineX, top, height, dir) {
  var netX = lineX + dir * GOAL_DEPTH;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(Math.min(lineX, netX), top, GOAL_DEPTH, height);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (var i = 0; i <= 4; i++) {
    var y = top + (height / 4) * i;
    ctx.beginPath();
    ctx.moveTo(lineX, y);
    ctx.lineTo(netX, y);
    ctx.stroke();
  }
  for (var j = 0; j <= 3; j++) {
    var x = lineX + dir * (GOAL_DEPTH / 3) * j;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + height);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(lineX, top);
  ctx.lineTo(lineX, top + height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(lineX, top, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(lineX, top + height, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, p, t) {
  var bob = Math.sin(t * 9 + p.wobble) * 1.2;
  var isControlled = GS.controlled === p;
  var isCarrier = GS.possession === p;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R - 2, PLAYER_R * 0.9, PLAYER_R * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kit circle.
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob * 0.4, PLAYER_R, 0, Math.PI * 2);
  ctx.fillStyle = p.team.color;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = p.team.trim;
  ctx.stroke();
  // The controlled player's ring, marker and stamina bar are drawn in
  // a second pass (drawControlledMarker), so they always sit on top
  // of an opponent standing on the same spot.
  // Keeper gloves: a white band.
  if (p.role === 'GK') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob * 0.4, PLAYER_R - 5, -0.6, 0.6);
    ctx.stroke();
  }
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + bob * 0.4 + 0.5);
  ctx.textBaseline = 'alphabetic';
  // Diving keeper stretches out.
  if (p.diveT > 0) {
    ctx.strokeStyle = p.team.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.diveX * 0.09, p.y + p.diveY * 0.09);
    ctx.stroke();
  }
  // Stamina bar under the controlled player: drawn in the second pass.
}

function drawControlledMarker(ctx, t) {
  var p = GS.controlled;
  if (!p || p.team !== TEAM_BLUE) return;
  var bob = Math.sin(t * 9 + p.wobble) * 1.2;
  // Gold ring and a marker above, always on top of any opponent.
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffd60a';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob * 0.4, PLAYER_R + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - PLAYER_R - 14);
  ctx.lineTo(p.x - 7, p.y - PLAYER_R - 24);
  ctx.lineTo(p.x + 7, p.y - PLAYER_R - 24);
  ctx.closePath();
  ctx.fill();
  // Stamina bar under the player.
  var frac = p.stamina / STAMINA_MAX;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(p.x - 18, p.y + PLAYER_R + 6, 36, 5);
  ctx.fillStyle = frac > 0.3 ? '#7CFC66' : '#ffcf3f';
  ctx.fillRect(p.x - 18, p.y + PLAYER_R + 6, 36 * frac, 5);
}

function drawBall(ctx) {
  var b = GS.ball;
  // Ground shadow shrinks as the ball rises.
  var shadowScale = Math.max(0.35, 1 - b.z / 260);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 4, BALL_R * shadowScale + 2, (BALL_R * 0.45) * shadowScale + 1, 0, 0, Math.PI * 2);
  ctx.fill();
  var by = b.y - b.z * 0.55;
  ctx.beginPath();
  ctx.arc(b.x, by, BALL_R, 0, Math.PI * 2);
  ctx.fillStyle = '#f8f9fa';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#222222';
  ctx.stroke();
  // Patches that spin with the ball so it reads at speed.
  ctx.fillStyle = '#222222';
  var a = b.spin;
  ctx.beginPath();
  ctx.arc(b.x + Math.cos(a) * 3.5, by + Math.sin(a) * 3.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x - Math.cos(a + 1.2) * 4, by - Math.sin(a + 1.2) * 4, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // A faint trail when the ball flies.
  var speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  if (speed > 420) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x, by);
    ctx.lineTo(b.x - b.vx * 0.045, by - b.vy * 0.045);
    ctx.stroke();
  }
}

function drawScoreboard(ctx) {
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, CANVAS_W, 52);
  ctx.fillStyle = '#f5c518';
  ctx.fillRect(0, 52, CANVAS_W, 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Team names.
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = TEAM_BLUE.color;
  ctx.fillText('AZURE HERONS', 300, 27);
  ctx.fillStyle = TEAM_RED.color;
  ctx.fillText('EMBER FOXES', CANVAS_W - 300, 27);
  // Score, big, above the clock so the two never overlap.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText(GS.scoreBlue + '  —  ' + GS.scoreRed, CANVAS_W / 2, 21);
  // Clock, smaller, underneath the score.
  var remaining = Math.max(0, Math.ceil(GS.clock));
  var mm = Math.floor(remaining / 60);
  var ss = remaining % 60;
  var clockText = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = GS.clock <= 15 && GS.state === 'playing' ? '#ff5d5d' : '#ffd60a';
  ctx.fillText(clockText, CANVAS_W / 2, 44);
  ctx.textBaseline = 'alphabetic';
}

function drawHudStrip(ctx) {
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 668, CANVAS_W, 52);
  ctx.fillStyle = '#f5c518';
  ctx.fillRect(0, 668, CANVAS_W, 2);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#e8eef7';
  var hint = 'WASD gerak  •  X oper  •  tahan Z tembak  •  Shift sprint  •  klik mouse oper/tembak  •  M suara';
  ctx.fillText(hint, 16, 694);
  // Shot-charge meter (right side).
  if (GS.charging) {
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(CANVAS_W - 260, 684, 180, 12);
    ctx.fillStyle = GS.charge > 0.75 ? '#ff5d5d' : '#ffd60a';
    ctx.fillRect(CANVAS_W - 260, 684, 180 * GS.charge, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('TEMBAKAN', CANVAS_W - 268, 690);
    ctx.textAlign = 'right';
  } else {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9aa7bd';
    ctx.font = 'bold 13px system-ui, sans-serif';
    var s = GS.controlled ? 'STAMINA ' + Math.round(GS.controlled.stamina) + '%' : '';
    ctx.fillText(s + (sfxMuted ? '   •   SUARA MATI (M)' : ''), CANVAS_W - 16, 694);
    ctx.textAlign = 'left';
  }
  ctx.textBaseline = 'alphabetic';
}

function drawAimGuide(ctx) {
  if (!GS.charging || !GS.possession) return;
  var p = GS.possession;
  ctx.strokeStyle = 'rgba(255,214,10,0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(GS.chargeAimX, GS.chargeAimY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,214,10,0.9)';
  ctx.beginPath();
  ctx.arc(GS.chargeAimX, GS.chargeAimY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0b1220';
  ctx.beginPath();
  ctx.arc(GS.chargeAimX, GS.chargeAimY, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawConfetti(ctx) {
  for (var i = 0; i < GS.confetti.length; i++) {
    var c = GS.confetti[i];
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function drawMenuOverlay(ctx) {
  ctx.fillStyle = 'rgba(6,12,24,0.5)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  // Title block.
  ctx.fillStyle = '#f5c518';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('STADION GELORA SENJA  •  SENJA DERBY', CANVAS_W / 2, 168);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('GELORA SENJA', CANVAS_W / 2, 258);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('5 v 5  •  ARCADE SOCCER  •  2 MENIT', CANVAS_W / 2, 306);
  ctx.fillStyle = '#e8eef7';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Azure Herons (biru, kamu) melawan Ember Foxes (merah).', CANVAS_W / 2, 348);
  ctx.fillText('Oper, pressing, sprint pakai stamina — lalu tembak melambung melewati kiper.', CANVAS_W / 2, 376);
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('WASD / panah gerak      X oper      tahan Z tembak      Shift sprint', CANVAS_W / 2, 424);
  ctx.fillText('Klik mouse: oper ke titik itu — tahan lalu lepas untuk menembak ke sana', CANVAS_W / 2, 452);
  var pulse = 0.65 + Math.sin(GS.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('▶  TEKAN ENTER ATAU KLIK UNTUK MULAI', CANVAS_W / 2, 516);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#9aa7bd';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Suara synth WebAudio — M untuk bisu. Pertandingan berakhir saat jam habis.', CANVAS_W / 2, 556);
}

function drawGoalOverlay(ctx) {
  ctx.fillStyle = 'rgba(6,12,24,0.25)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  var scale = 1 + Math.sin(Math.min(1, GS.stateT * 4) * Math.PI) * 0.06;
  ctx.save();
  ctx.translate(CANVAS_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 120px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 24;
  ctx.fillText('GOAL!', 0, 0);
  ctx.restore();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(GS.goalMessage, CANVAS_W / 2, 372);
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(GS.scoreBlue + '  —  ' + GS.scoreRed, CANVAS_W / 2, 428);
}

function drawFulltimeOverlay(ctx) {
  ctx.fillStyle = 'rgba(6,12,24,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.textAlign = 'center';
  var result = 'SERI!';
  var color = '#ffd60a';
  if (GS.scoreBlue > GS.scoreRed) {
    result = 'AZURE HERONS MENANG!';
    color = '#2f7bff';
  } else if (GS.scoreRed > GS.scoreBlue) {
    result = 'EMBER FOXES MENANG!';
    color = '#ff4b2e';
  }
  ctx.fillStyle = '#f5c518';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('PELUIT PANJANG  •  FULL TIME', CANVAS_W / 2, 170);
  ctx.fillStyle = color;
  ctx.font = 'bold 68px system-ui, sans-serif';
  ctx.fillText(result, CANVAS_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText('AZR  ' + GS.scoreBlue + '  —  ' + GS.scoreRed + '  EMB', CANVAS_W / 2, 330);
  ctx.fillStyle = '#e8eef7';
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText('Tembakan  AZR ' + GS.stats.blueShots + ' — ' + GS.stats.redShots + ' EMB      Operan  AZR ' +
    GS.stats.bluePasses + ' — ' + GS.stats.redPasses + ' EMB      Tekel ' + GS.stats.tackles,
    CANVAS_W / 2, 392);
  var pulse = 0.65 + Math.sin(GS.time * 4) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd60a';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('TEKAN R ATAU KLIK UNTUK MAIN LAGI', CANVAS_W / 2, 470);
  ctx.globalAlpha = 1;
}

function renderGame(ctx, canvas) {
  var t = GS.time;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawCrowdStand(ctx, t);
  drawPitch(ctx);
  drawGoals(ctx);
  var players = allPlayers();
  // Sort by y so nearer players draw over farther ones.
  players.sort(function (a, b) { return a.y - b.y; });
  for (var i = 0; i < players.length; i++) drawPlayer(ctx, players[i], t);
  drawControlledMarker(ctx, t);
  drawBall(ctx);
  drawAimGuide(ctx);
  drawConfetti(ctx);
  drawScoreboard(ctx);
  drawHudStrip(ctx);
  if (GS.state === 'menu') drawMenuOverlay(ctx);
  if (GS.state === 'goal') drawGoalOverlay(ctx);
  if (GS.state === 'fulltime') drawFulltimeOverlay(ctx);
}
