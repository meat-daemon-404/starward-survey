// STARWARD SURVEY — tuning constants. One place for every number the
// designer (me) wants to tweak without hunting through the simulation.
export const CONFIG = {
  // World: a sector bigger than the screen; the camera follows the ship.
  sectorWidth: 3400,
  sectorHeight: 2400,

  // Ship.
  shipRadius: 14,
  thrust: 260,          // px/s^2 while a thrust key is held
  boostMultiplier: 1.9, // Shift: faster, burns twice the fuel
  drag: 0.55,           // per-second velocity damping
  maxSpeed: 340,
  turnRate: 5.2,        // rad/s the nose chases the velocity vector

  // Resources.
  fuelMax: 100,
  hullMax: 100,
  fuelBurnThrust: 1.6,  // per second of thrust
  fuelBurnBoost: 3.4,   // per second of boosted thrust
  fuelBurnScan: 2.2,    // per second while the scanner charges
  fuelBurnNebula: 4.5,  // extra per second inside the radiation nebula
  crystalFuel: 15,      // fuel picked up from one fuel crystal
  coreData: 25,          // DATA picked up from one data core

  // Scanning.
  scanRadius: 150,      // must be this close to a planet to scan it
  scanTime: 2.6,        // seconds of holding E to log a discovery
  scanLockRadius: 190,  // drifting past this breaks the charge

  // Hazards.
  asteroidDamage: 9,
  asteroidFuelLoss: 4,
  collisionCooldown: 0.9, // seconds of mercy after a hit

  // Spaceport (start + refuel dock).
  portRadius: 46,
  portRefuelRate: 40,   // fuel per second while docked
  portRepairRate: 6,    // hull per second while docked

  // Planets.
  planetCount: 8,
  planetRadiusMin: 42,
  planetRadiusMax: 78,

  // Pickups.
  crystalCount: 7,
  coreCount: 5,
  asteroidCount: 26,

  // Presentation.
  viewWidth: 1280,
  viewHeight: 800,
  logLinesMax: 9,
};
