// Gelora Senja — input: keyboard (WASD/arrows, X/Space pass, Z shoot,
// Shift sprint) and mouse (click to pass toward a spot, hold to charge
// a shot at the clicked point). Edge-triggered actions are consumed
// once by the main loop, so holding a key never repeats a pass.
var inputKeys = {};
var inputMouse = { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 };
var inputPassQueued = false;
var inputShootHeld = false;
var inputShootReleased = false;
var inputAnyQueued = false; // any key/click: used to start from menus

function inputIsDown(code) {
  return !!inputKeys[code];
}

function inputMoveVector() {
  var x = 0;
  var y = 0;
  if (inputKeys['KeyA'] || inputKeys['ArrowLeft']) x -= 1;
  if (inputKeys['KeyD'] || inputKeys['ArrowRight']) x += 1;
  if (inputKeys['KeyW'] || inputKeys['ArrowUp']) y -= 1;
  if (inputKeys['KeyS'] || inputKeys['ArrowDown']) y += 1;
  if (x !== 0 && y !== 0) {
    var len = Math.sqrt(x * x + y * y);
    x /= len;
    y /= len;
  }
  return { x: x, y: y };
}

function inputWantsSprint() {
  return !!(inputKeys['ShiftLeft'] || inputKeys['ShiftRight']);
}

function inputConsumePass() {
  var p = inputPassQueued;
  inputPassQueued = false;
  return p;
}

function inputConsumeShootRelease() {
  var r = inputShootReleased;
  inputShootReleased = false;
  return r;
}

function inputConsumeAny() {
  var a = inputAnyQueued;
  inputAnyQueued = false;
  return a;
}

function inputConsumeClick() {
  var c = inputMouse.clicked;
  inputMouse.clicked = false;
  return c;
}

function inputAttach(canvas) {
  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
      e.preventDefault();
    }
    if (!e.repeat) {
      inputAnyQueued = true;
      if (e.code === 'KeyX' || e.code === 'Space') inputPassQueued = true;
      if (e.code === 'KeyZ') inputShootHeld = true;
      if (e.code === 'KeyM') sfxMuted = !sfxMuted;
    }
    inputKeys[e.code] = true;
  });
  window.addEventListener('keyup', function (e) {
    inputKeys[e.code] = false;
    if (e.code === 'KeyZ') {
      inputShootHeld = false;
      inputShootReleased = true;
    }
  });
  canvas.addEventListener('mousemove', function (e) {
    var rect = canvas.getBoundingClientRect();
    inputMouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    inputMouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('mousedown', function (e) {
    sfxEnsureContext();
    var rect = canvas.getBoundingClientRect();
    inputMouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    inputMouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
    inputMouse.down = true;
    inputMouse.clicked = true;
    inputMouse.clickX = inputMouse.x;
    inputMouse.clickY = inputMouse.y;
    inputAnyQueued = true;
  });
  window.addEventListener('mouseup', function () {
    if (inputMouse.down) inputShootReleased = true;
    inputMouse.down = false;
  });
  window.addEventListener('blur', function () {
    inputKeys = {};
    inputMouse.down = false;
    inputShootHeld = false;
  });
}
