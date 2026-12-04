// STARWARD SURVEY — deterministic screenshot staging.
// ?shot=<scene>&seed=1 drives the game into a fixed, readable frame and
// sets window.__shotReady when the frame is painted. Real play never uses
// these paths; the scenes only pre-arrange world state through the same
// rules real play uses (planets are marked scanned, the log is filled,
// the ship is placed — nothing is drawn that the game itself cannot draw).

import { CONFIG as C } from './config.js';
import { stepWorld } from './world.js';

// Mark a planet scanned the honest way: fill its log entry and DATA.
function logPlanet(state, planet) {
  planet.scanned = true;
  planet.scanFlash = 2.5;
  state.surveyed += 1;
  state.data += planet.data;
  state.log.push({
    name: planet.name, type: planet.label, icon: planet.icon,
    data: planet.data, fact: planet.fact, t: state.elapsed,
  });
}

function parkShipNear(state, planet, dx, dy) {
  state.ship.x = planet.x + dx;
  state.ship.y = planet.y + dy;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = Math.atan2(planet.y - state.ship.y, planet.x - state.ship.x);
}

export function stageShot(state, shot) {
  // Every scene starts from a fresh sector and plays for real.
  state.status = 'playing';
  const planets = state.planets;
  const crystal = planets.find((p) => p.type === 'crystal');
  const near = planets[0];

  if (shot === 'start') {
    // Title screen over the live sector: ship at the port, nothing scanned.
    state.status = 'title';
    state.ship.x = state.port.x;
    state.ship.y = state.port.y - 90;
    state.ship.angle = -Math.PI / 2;
    return;
  }

  if (shot === 'flight') {
    // Mid-flight: two worlds charted, ship cruising toward the next planet
    // from its right so the planet sits left of centre, clear of the log.
    logPlanet(state, planets[0]);
    logPlanet(state, planets[1]);
    state.elapsed = 96;
    const target = planets[2];
    parkShipNear(state, target, target.radius + 230, 50);
    state.ship.vx = -150;
    state.ship.vy = 30;
    state.ship.angle = Math.atan2(30, -150);
    return;
  }

  if (shot === 'scan') {
    // The scan climax: crystal world just logged — banner up, log shows
    // the rare find, DATA jumped. Ship sits inside the scan ring.
    logPlanet(state, planets[0]);
    logPlanet(state, planets[1]);
    state.elapsed = 214;
    logPlanet(state, crystal);
    state.banner = { text: 'DISCOVERY LOGGED', sub: `${crystal.name} — Crystal World  ·  +${crystal.data} DATA`, t: 3.2 };
    parkShipNear(state, crystal, -crystal.radius - 60, 20);
    state.ship.angle = 0;
    return;
  }

  if (shot === 'complete') {
    // Full sector surveyed: all 8 planets logged, settlement screen up.
    for (const p of planets) logPlanet(state, p);
    state.elapsed = 318;
    state.status = 'complete';
    state.rating = 'STAR CARTOGRAPHER';
    state.banner = { text: 'SECTOR SURVEYED', sub: `All ${C.planetCount} worlds charted — STAR CARTOGRAPHER`, t: 3.2 };
    return;
  }

  // Unknown scene: just play from the title.
  state.status = 'title';
}

// A few harmless physics frames so motion blur / drift settle before the
// screenshot; the staged state itself is never stepped (scenes must not move).
export function settleFrame(state, dt) {
  if (state.status === 'playing') {
    stepWorld(state, { up: false, down: false, left: false, right: false, boost: false, scan: false, waypoint: null }, dt);
  }
}
