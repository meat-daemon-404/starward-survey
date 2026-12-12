// STARWARD SURVEY — entry point: game loop, screen state machine, and the
// screenshot hook. Wires input + world + audio + renderer together.

import { courseAt } from './chart.js';
import { createWorld, stepWorld, resetWorld } from './world.js';
import { render, cameraFor } from './render.js';
import { createInput, attachInput } from './input.js';
import { unlockAudio, playEvents } from './audio.js';
import { stageShot, settleFrame } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

let state = createWorld(seed);
const input = createInput();
let paused = false;
let lastTime = performance.now();
let shotReady = false;

function toWorld(sx, sy) {
  if (state.status !== 'playing' || paused) return null;
  return courseAt(sx, sy, cameraFor(state));
}

function startGame() {
  unlockAudio();
  if (state.status === 'title') {
    state.status = 'playing';
  }
}

attachInput(input, canvas, toWorld, (code) => {
  unlockAudio();
  if (code === 'Enter' || code === 'click') startGame();
  if (code === 'KeyR') {
    state = resetWorld(state);
    input.waypoint = null;
    paused = false;
  }
  if (code === 'KeyP' && state.status === 'playing') paused = !paused;
});

// Screenshot scenes: stage the world, paint one frame, signal readiness.
if (shot) {
  stageShot(state, shot);
  // Two settle frames so the first painted frame is stable, then flag it.
  settleFrame(state, 1 / 60);
  settleFrame(state, 1 / 60);
  const ui = {
    thrusting: false,
    waypoint: input.waypoint,
    paused: false,
  };
  render(ctx, state, { camera: cameraFor(state), time: state.elapsed }, ui);
  shotReady = true;
  window.__shotReady = true;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!shot) {
    if (state.status === 'playing' && !paused) {
      stepWorld(state, input, dt);
      playEvents(state.events);
    } else {
      playEvents([]);
    }
    const ui = {
      thrusting: (input.up || input.down || input.left || input.right || input.waypoint) && state.status === 'playing' && !paused,
      waypoint: input.waypoint,
      paused,
    };
    render(ctx, state, { camera: cameraFor(state), time: now / 1000 }, ui);
  }
  requestAnimationFrame(frame);
}

if (!shot) requestAnimationFrame(frame);

// Status line for the playtest harness.
window.__gameState = () => ({
  status: state.status,
  surveyed: state.surveyed,
  data: state.data,
  fuel: Math.round(state.ship.fuel),
  hull: Math.round(state.ship.hull),
  log: state.log.length,
});
