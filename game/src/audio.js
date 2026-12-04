// STARWARD SURVEY — synthesized sound. Every effect is built with the
// WebAudio API at runtime; the game ships no audio files at all.

let ctx = null;
let master = null;
let thrustNodes = null;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.32;
  master.connect(ctx.destination);
  return ctx;
}

// Call from the first user gesture: browsers block audio before interaction.
export function unlockAudio() {
  const c = ensureContext();
  if (c && c.state === 'suspended') c.resume();
}

// A short oscillator blip with an envelope.
function blip(freq, dur, type, vol, slideTo) {
  const c = ensureContext();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, lowFreq) {
  const c = ensureContext();
  if (!c) return;
  const t = c.currentTime;
  const len = Math.floor(c.sampleRate * dur);
  const buffer = c.createBuffer(1, len, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const gain = c.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t);
}

// Continuous thruster hum while a thrust key is held.
function startThrust(boost) {
  const c = ensureContext();
  if (!c || thrustNodes) return;
  const osc = c.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = boost ? 72 : 52;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = boost ? 520 : 300;
  const gain = c.createGain();
  gain.gain.value = 0.0;
  gain.gain.linearRampToValueAtTime(0.10, c.currentTime + 0.12);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  osc.start();
  thrustNodes = { osc, gain, filter };
}

function stopThrust() {
  if (!thrustNodes || !ctx) return;
  const { osc, gain } = thrustNodes;
  thrustNodes = null;
  gain.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.15);
  osc.stop(ctx.currentTime + 0.2);
}

// One frame of sound events from stepWorld (state.events, drained by main).
export function playEvents(events) {
  if (!events || events.length === 0) { stopThrust(); return; }
  const thrusting = events.includes('thrust');
  const boosting = events.includes('boost');
  if (thrusting || boosting) startThrust(boosting);
  else stopThrust();
  const once = new Set(events);
  if (once.has('scan')) blip(880, 0.08, 'sine', 0.05, 1180);
  if (once.has('nebula')) blip(140, 0.25, 'triangle', 0.05, 90);
  if (once.has('dock')) blip(520, 0.12, 'sine', 0.06, 660);
  if (once.has('pickup')) { blip(660, 0.09, 'sine', 0.09); blip(990, 0.14, 'sine', 0.09); }
  if (once.has('hit')) noiseBurst(0.28, 0.22, 420);
  if (once.has('discovery')) {
    // Discovery arpeggio: C – E – G – C up the octave.
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, 0.35, 'triangle', 0.11), i * 95));
  }
  if (once.has('win')) {
    [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => blip(f, 0.5, 'triangle', 0.11), i * 130));
  }
  if (once.has('lose')) {
    blip(220, 0.9, 'sawtooth', 0.10, 55);
    noiseBurst(0.6, 0.12, 300);
  }
}
