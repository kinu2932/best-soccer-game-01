// Gelora Senja — configuration: pitch, teams, physics and tuning.
// All numbers live here so the rest of the game reads them by name.
var CANVAS_W = 1280;
var CANVAS_H = 720;

// Pitch rectangle on the canvas. Stands sit above and below it,
// the scoreboard strip sits on top, the HUD strip at the bottom.
var PITCH = { x: 48, y: 104, w: 1184, h: 512 };
var PITCH_CX = PITCH.x + PITCH.w / 2;
var PITCH_CY = PITCH.y + PITCH.h / 2;

// Goals: mouth height, net depth, and the ball height under the bar.
var GOAL_MOUTH = 150;
var GOAL_DEPTH = 26;
var CROSSBAR_Z = 46;

var MATCH_SECONDS = 120;

var TEAM_BLUE = {
  key: 'blue',
  name: 'AZURE HERONS',
  short: 'AZR',
  color: '#2f7bff',
  dark: '#1748b5',
  trim: '#ffffff',
  attacks: 1 // attacks the right-hand goal
};
var TEAM_RED = {
  key: 'red',
  name: 'EMBER FOXES',
  short: 'EMB',
  color: '#ff4b2e',
  dark: '#b3270f',
  trim: '#ffe08a',
  attacks: -1 // attacks the left-hand goal
};

var PLAYER_R = 13;
var BALL_R = 8;

var WALK_SPEED = 235;
var SPRINT_SPEED = 318;
var AI_SPEED = 228;
var KEEPER_SPEED = 245;

var BALL_FRICTION = 0.55; // exponential damping per second on the ground
var BALL_AIR_DRAG = 0.12;
var BALL_GRAVITY = 950; // px/s^2 on the ball's height axis
var PASS_SPEED = 580;
var SHOT_MIN_SPEED = 500;
var SHOT_MAX_SPEED = 980;
var DRIBBLE_OFFSET = 20; // ball sits this far ahead of its carrier

var STAMINA_MAX = 100;
var STAMINA_DRAIN = 34; // per second while sprinting
var STAMINA_REGEN = 17; // per second while jogging
var STAMINA_SPRINT_FLOOR = 15; // below this, sprint is refused

var CHARGE_MAX_TIME = 0.8; // seconds of holding to reach a full-power shot
var PICKUP_COOLDOWN = 0.28; // seconds after a pass/shot before anyone may trap it
var STEAL_RATE = 0.55; // per second while an opponent crowds the carrier
var GOAL_CELEBRATION = 2.8; // seconds the GOAL! banner stays up
