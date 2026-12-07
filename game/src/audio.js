// Gelora Senja — sound: every sound is synthesized with WebAudio.
// No audio files, no network. The context is created on the first
// user gesture, so the game stays silent until it is played.
var sfxMuted = false;
var sfxContext = null;
var sfxMaster = null;

function sfxEnsureContext() {
  if (sfxContext) {
    if (sfxContext.state === 'suspended') sfxContext.resume();
    return true;
  }
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    sfxContext = new AC();
    sfxMaster = sfxContext.createGain();
    sfxMaster.gain.value = 0.5;
    sfxMaster.connect(sfxContext.destination);
    return true;
  } catch (e) {
    return false;
  }
}

function sfxTone(freqStart, freqEnd, duration, type, volume, when) {
  if (!sfxContext || sfxMuted) return;
  var t0 = sfxContext.currentTime + (when || 0);
  var osc = sfxContext.createOscillator();
  var gain = sfxContext.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freqStart, t0);
  if (freqEnd && freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + duration);
  }
  gain.gain.setValueAtTime(volume || 0.2, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain);
  gain.connect(sfxMaster);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function sfxNoise(duration, volume, filterFreq, when) {
  if (!sfxContext || sfxMuted) return;
  var t0 = sfxContext.currentTime + (when || 0);
  var len = Math.floor(sfxContext.sampleRate * duration);
  var buffer = sfxContext.createBuffer(1, len, sfxContext.sampleRate);
  var data = buffer.getChannelData(0);
  for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  var src = sfxContext.createBufferSource();
  src.buffer = buffer;
  var filter = sfxContext.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq || 1200;
  filter.Q.value = 0.6;
  var gain = sfxContext.createGain();
  gain.gain.setValueAtTime(volume || 0.25, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(sfxMaster);
  src.start(t0);
}

// A boot hitting the ball: low thump, louder with shot power.
function sfxKick(power) {
  var p = power == null ? 0.5 : power;
  sfxTone(150 + p * 60, 55, 0.12, 'triangle', 0.25 + p * 0.3);
  sfxNoise(0.06, 0.1 + p * 0.12, 900);
}

// Short referee whistle (one blast) or long (three blasts: full time).
function sfxWhistle(long) {
  if (long) {
    sfxTone(2350, 2350, 0.22, 'square', 0.12, 0);
    sfxTone(2350, 2350, 0.22, 'square', 0.12, 0.28);
    sfxTone(2350, 2350, 0.55, 'square', 0.14, 0.56);
  } else {
    sfxTone(2350, 2200, 0.35, 'square', 0.13);
  }
}

// The crowd roars: rising noise swell plus a little air-horn chord.
function sfxGoalCheer() {
  sfxNoise(1.6, 0.5, 900);
  sfxNoise(1.2, 0.35, 1600, 0.15);
  sfxTone(392, 392, 0.5, 'sawtooth', 0.07, 0.05);
  sfxTone(523, 523, 0.5, 'sawtooth', 0.07, 0.05);
  sfxTone(659, 659, 0.5, 'sawtooth', 0.06, 0.05);
}

function sfxClick() {
  sfxTone(880, 660, 0.07, 'sine', 0.15);
}

function sfxPostClang() {
  sfxTone(620, 590, 0.18, 'square', 0.1);
  sfxTone(1240, 1180, 0.12, 'sine', 0.06);
}
