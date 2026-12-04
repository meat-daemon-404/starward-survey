// STARWARD SURVEY — world state and simulation rules.
// Pure-ish: createWorld(seed) builds a sector; stepWorld(state, input, dt)
// advances it one frame and records sound events in state.events.
// The renderer and the screenshot stager only read this state.

import { CONFIG as C } from './config.js';
import { makeRng } from './random.js';
import { PLANET_TYPES, TYPE_KEYS, makePlanetName, makePlanetFact } from './names.js';

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Spread points with a minimum separation (rejection sampling, seeded).
function spreadPoints(rng, count, w, h, minGap, avoid) {
  const pts = [];
  let guard = 0;
  while (pts.length < count && guard < 4000) {
    guard++;
    const x = rng.range(180, w - 180);
    const y = rng.range(180, h - 180);
    if (avoid.some((a) => dist(x, y, a.x, a.y) < a.r)) continue;
    if (pts.some((p) => dist(x, y, p.x, p.y) < minGap)) continue;
    pts.push({ x, y });
  }
  return pts;
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const port = { x: C.sectorWidth / 2, y: C.sectorHeight / 2 };

  // Planets: exactly one rare crystal world, the rest one of each other type
  // (one type repeats to reach 8).
  const types = rng.shuffle([...TYPE_KEYS].filter((t) => t !== 'crystal'));
  const chosen = ['crystal', ...types.slice(0, 7)];
  rng.shuffle(chosen);
  const spots = spreadPoints(rng, C.planetCount, C.sectorWidth, C.sectorHeight, 380, [
    { x: port.x, y: port.y, r: 320 },
  ]);
  const planets = spots.map((p, i) => {
    const type = chosen[i];
    return {
      id: i,
      name: makePlanetName(rng),
      type,
      label: PLANET_TYPES[type].label,
      icon: PLANET_TYPES[type].icon,
      data: PLANET_TYPES[type].data,
      fact: makePlanetFact(rng, type),
      x: p.x,
      y: p.y,
      radius: rng.range(C.planetRadiusMin, C.planetRadiusMax),
      scanned: false,
      scanFlash: 0, // seconds of highlight after being logged
    };
  });

  // Asteroid belt: drifting rocks, kept clear of the port and planets.
  const avoid = [{ x: port.x, y: port.y, r: 260 }, ...planets.map((p) => ({ x: p.x, y: p.y, r: p.radius + 90 }))];
  const rocks = spreadPoints(rng, C.asteroidCount, C.sectorWidth, C.sectorHeight, 120, avoid);
  const asteroids = rocks.map((p) => ({
    x: p.x, y: p.y,
    radius: rng.range(12, 30),
    vx: rng.range(-14, 14), vy: rng.range(-12, 12),
    rot: rng.range(0, Math.PI * 2), vr: rng.range(-0.4, 0.4),
    verts: Array.from({ length: 8 }, () => rng.range(0.75, 1.15)),
  }));

  // Radiation nebula: a big soft hazard zone, far from the port.
  const nebula = { x: rng.range(500, C.sectorWidth - 500), y: rng.range(420, C.sectorHeight - 420), radius: 380 };
  if (dist(nebula.x, nebula.y, port.x, port.y) < 700) nebula.x = port.x + 900;

  const crystalSpots = spreadPoints(rng, C.crystalCount, C.sectorWidth, C.sectorHeight, 200, avoid);
  const crystals = crystalSpots.map((p) => ({ x: p.x, y: p.y, taken: false, bob: rng.range(0, Math.PI * 2) }));
  const coreSpots = spreadPoints(rng, C.coreCount, C.sectorWidth, C.sectorHeight, 200, avoid);
  const cores = coreSpots.map((p) => ({ x: p.x, y: p.y, taken: false, bob: rng.range(0, Math.PI * 2) }));

  return {
    seed,
    status: 'title', // title | playing | complete | failed
    failReason: '',
    elapsed: 0,
    ship: {
      x: port.x, y: port.y - 90,
      vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: C.fuelMax, hull: C.hullMax,
    },
    port,
    nebula,
    planets,
    asteroids,
    crystals,
    cores,
    data: 0,
    surveyed: 0,
    log: [], // discovery log entries, newest last
    scanTarget: null,
    scanProgress: 0, // 0..1
    docked: false,
    inNebula: false,
    collisionCooldown: 0,
    banner: null, // { text, sub, t } big centre announcement
    toast: null,  // { text, t } small transient line
    shake: 0,
    events: [],   // sound events produced this step, drained by main.js
    rating: '',
  };
}

function pushLog(state, entry) {
  state.log.push(entry);
  if (state.log.length > 40) state.log.shift();
}

function showBanner(state, text, sub) {
  state.banner = { text, sub, t: 3.2 };
}

function showToast(state, text) {
  state.toast = { text, t: 2.4 };
}

export function rateSurvey(elapsed, data) {
  if (elapsed <= 240 && data >= 700) return 'STAR CARTOGRAPHER';
  if (elapsed <= 420) return 'PATHFINDER';
  return 'CADET SURVEYOR';
}

export function stepWorld(state, input, dt) {
  state.events = [];
  if (state.status !== 'playing') return;
  if (dt > 0.05) dt = 0.05; // clamp huge frames (tab switch, screenshot)
  const ship = state.ship;
  state.elapsed += dt;
  if (state.collisionCooldown > 0) state.collisionCooldown -= dt;
  if (state.banner) { state.banner.t -= dt; if (state.banner.t <= 0) state.banner = null; }
  if (state.toast) { state.toast.t -= dt; if (state.toast.t <= 0) state.toast = null; }
  if (state.shake > 0) state.shake -= dt;
  for (const p of state.planets) if (p.scanFlash > 0) p.scanFlash -= dt;

  // --- Thrust: WASD / arrows give a direction; Shift boosts. ---
  const tx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ty = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const boosting = input.boost && ship.fuel > 0 && (tx !== 0 || ty !== 0);
  if (tx !== 0 || ty !== 0) {
    const len = Math.hypot(tx, ty);
    const accel = C.thrust * (boosting ? C.boostMultiplier : 1);
    ship.vx += (tx / len) * accel * dt;
    ship.vy += (ty / len) * accel * dt;
    ship.fuel -= (boosting ? C.fuelBurnBoost : C.fuelBurnThrust) * dt;
    state.events.push(boosting ? 'boost' : 'thrust');
  }
  // Mouse: click a point on the star chart to set a heading waypoint.
  if (input.waypoint) {
    const dx = input.waypoint.x - ship.x;
    const dy = input.waypoint.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 24) {
      ship.vx += (dx / d) * C.thrust * 0.8 * dt;
      ship.vy += (dy / d) * C.thrust * 0.8 * dt;
      ship.fuel -= C.fuelBurnThrust * 0.8 * dt;
      state.events.push('thrust');
      if (d < 40) input.waypoint = null;
    } else {
      input.waypoint = null;
    }
  }

  // Drag + speed cap + nose follows velocity.
  ship.vx *= 1 - C.drag * dt;
  ship.vy *= 1 - C.drag * dt;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > C.maxSpeed) {
    ship.vx = (ship.vx / speed) * C.maxSpeed;
    ship.vy = (ship.vy / speed) * C.maxSpeed;
  }
  if (speed > 24) {
    const target = Math.atan2(ship.vy, ship.vx);
    let diff = target - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += Math.max(-C.turnRate * dt, Math.min(C.turnRate * dt, diff));
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft sector walls.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > C.sectorWidth - 40) { ship.x = C.sectorWidth - 40; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > C.sectorHeight - 40) { ship.y = C.sectorHeight - 40; ship.vy = -Math.abs(ship.vy) * 0.4; }

  // --- Nebula: fuel burns three times faster inside. ---
  state.inNebula = dist(ship.x, ship.y, state.nebula.x, state.nebula.y) < state.nebula.radius;
  if (state.inNebula) {
    ship.fuel -= C.fuelBurnNebula * dt;
    state.events.push('nebula');
  }

  // --- Spaceport dock: refuel + repair. ---
  const portDist = dist(ship.x, ship.y, state.port.x, state.port.y);
  state.docked = portDist < C.portRadius + 26;
  if (state.docked) {
    const before = ship.fuel;
    ship.fuel = Math.min(C.fuelMax, ship.fuel + C.portRefuelRate * dt);
    ship.hull = Math.min(C.hullMax, ship.hull + C.portRepairRate * dt);
    if (ship.fuel > before) state.events.push('dock');
  }

  // --- Scanning: hold E inside a planet's scan ring. ---
  let target = null;
  let best = Infinity;
  for (const p of state.planets) {
    if (p.scanned) continue;
    const d = dist(ship.x, ship.y, p.x, p.y) - p.radius;
    if (d < C.scanRadius && d < best) { best = d; target = p; }
  }
  state.scanTarget = target;
  if (target && input.scan && ship.fuel > 0) {
    state.scanProgress += dt / C.scanTime;
    ship.fuel -= C.fuelBurnScan * dt;
    state.events.push('scan');
    if (state.scanProgress >= 1) {
      target.scanned = true;
      target.scanFlash = 2.5;
      state.surveyed += 1;
      state.data += target.data;
      pushLog(state, { name: target.name, type: target.label, icon: target.icon, data: target.data, fact: target.fact, t: state.elapsed });
      showBanner(state, 'DISCOVERY LOGGED', `${target.name} — ${target.label}  ·  +${target.data} DATA`);
      state.events.push('discovery');
      state.scanProgress = 0;
      state.scanTarget = null;
      if (state.surveyed >= C.planetCount) {
        state.status = 'complete';
        state.rating = rateSurvey(state.elapsed, state.data);
        state.events.push('win');
        showBanner(state, 'SECTOR SURVEYED', `All ${C.planetCount} worlds charted — ${state.rating}`);
      }
    }
  } else {
    // Charge decays when the key is released or the ship drifts out.
    state.scanProgress = Math.max(0, state.scanProgress - dt * 1.4);
    if (!target) state.scanTarget = null;
  }

  // --- Asteroids drift; a hit costs hull and fuel. ---
  for (const a of state.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.vr * dt;
    if (a.x < 20) a.x = C.sectorWidth - 20;
    if (a.x > C.sectorWidth - 20) a.x = 20;
    if (a.y < 20) a.y = C.sectorHeight - 20;
    if (a.y > C.sectorHeight - 20) a.y = 20;
    if (state.collisionCooldown <= 0 && dist(ship.x, ship.y, a.x, a.y) < a.radius + C.shipRadius - 2) {
      ship.hull -= C.asteroidDamage;
      ship.fuel = Math.max(0, ship.fuel - C.asteroidFuelLoss);
      state.collisionCooldown = C.collisionCooldown;
      state.shake = 0.35;
      const d = Math.max(1, dist(ship.x, ship.y, a.x, a.y));
      ship.vx += ((ship.x - a.x) / d) * 180;
      ship.vy += ((ship.y - a.y) / d) * 180;
      state.events.push('hit');
      showToast(state, `Hull hit! −${C.asteroidDamage} HULL`);
    }
  }

  // --- Pickups. ---
  for (const c of state.crystals) {
    if (!c.taken && dist(ship.x, ship.y, c.x, c.y) < 30) {
      c.taken = true;
      ship.fuel = Math.min(C.fuelMax, ship.fuel + C.crystalFuel);
      state.events.push('pickup');
      showToast(state, `Fuel crystal  +${C.crystalFuel} FUEL`);
    }
  }
  for (const c of state.cores) {
    if (!c.taken && dist(ship.x, ship.y, c.x, c.y) < 30) {
      c.taken = true;
      state.data += C.coreData;
      state.events.push('pickup');
      showToast(state, `Data core  +${C.coreData} DATA`);
    }
  }

  // --- End states. ---
  if (ship.fuel <= 0) {
    ship.fuel = 0;
    state.status = 'failed';
    state.failReason = 'OUT OF FUEL — the Meridian drifts dark between the stars.';
    state.events.push('lose');
  } else if (ship.hull <= 0) {
    ship.hull = 0;
    state.status = 'failed';
    state.failReason = 'HULL BREACH — the survey ends in a debris field.';
    state.events.push('lose');
  }
}

// Restart a fresh sector with the same seed (R key).
export function resetWorld(state) {
  const fresh = createWorld(state.seed);
  fresh.status = 'playing';
  return fresh;
}
