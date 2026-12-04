// Planet names, types and flavour facts for STARWARD SURVEY.
// Names are built from syllable tables (no borrowed fiction), types carry a
// palette + icon + data value, and each planet gets one generated fact line
// for the discovery log.

// Syllable tables: first / middle / last fragments combine into names.
const NAME_START = ['Vel', 'Thre', 'Ka', 'Os', 'Mir', 'Zan', 'El', 'Cor', 'Ny', 'Ta', 'Bel', 'Rho'];
const NAME_MID = ['o', 'a', 'e', 'i', 'an', 'or', 'il', 'ur', 'ael'];
const NAME_END = ['ra', 'nos', 'th', 'ia', 'on', 'is', 'ara', 'eth', ' Prime', ' Minor'];

export function makePlanetName(rng) {
  const start = rng.pick(NAME_START);
  const mid = rng.next() < 0.6 ? rng.pick(NAME_MID) : '';
  const end = rng.pick(NAME_END);
  return start + mid + end;
}

// Planet type table. `data` is the DATA reward for scanning one; `rare`
// marks the single crystal world of the sector (worth much more).
export const PLANET_TYPES = {
  ocean:   { label: 'Ocean World',  icon: '◉', base: '#3f8fd2', dark: '#1d4e79', light: '#8ec6ef', data: 80,  fact: 'Liquid water oceans under a thin nitrogen sky.' },
  desert:  { label: 'Desert World', icon: '◎', base: '#d2a24f', dark: '#7d5a22', light: '#f2d492', data: 60,  fact: 'Dune seas stretch pole to pole; no standing water found.' },
  ice:     { label: 'Ice World',    icon: '○', base: '#a8d8e8', dark: '#5b8fa3', light: '#e6f6fb', data: 70,  fact: 'A frozen crust hides a salt ocean 40 km down.' },
  jungle:  { label: 'Jungle World', icon: '●', base: '#4fae5e', dark: '#226b32', light: '#9fe0a8', data: 90,  fact: 'Canopy cover 96%; chlorophyll signatures everywhere.' },
  volcanic:{ label: 'Volcanic World', icon: '▲', base: '#d2543a', dark: '#6e2417', light: '#f2a58e', data: 100, fact: 'Active lava flows; surface temperature 412°C.' },
  crystal: { label: 'Crystal World', icon: '◆', base: '#b678e8', dark: '#5e2f8a', light: '#e3c2fa', data: 180, fact: 'Rare! Kilometre-tall crystal spires sing in the solar wind.', rare: true },
  gas:     { label: 'Gas Giant',    icon: '◍', base: '#d8b06a', dark: '#8a6a33', light: '#f2dfae', data: 70,  fact: 'Banded storms wider than continents; no solid surface.' },
  barren:  { label: 'Barren World', icon: '△', base: '#9a938a', dark: '#57534c', light: '#cfc9bf', data: 60,  fact: 'Airless rock, pocked by ancient impacts.' },
};

export const TYPE_KEYS = Object.keys(PLANET_TYPES);

// One generated flavour fact per planet: type fact + a measured detail.
export function makePlanetFact(rng, type) {
  const base = PLANET_TYPES[type].fact;
  const temp = rng.int(-180, 420);
  const detail = rng.pick([
    `Mean temperature ${temp}°C.`,
    `Orbital period ${rng.int(90, 900)} days.`,
    `Atmosphere: ${rng.pick(['thin CO₂', 'dense methane', 'trace argon', 'nitrogen-oxygen mix', 'sulphur haze'])}.`,
    `Notable: ${rng.pick(['a ring system', 'three small moons', 'polar auroras', 'a Great Dark Spot storm', 'subsurface geysers'])}.`,
  ]);
  return `${base} ${detail}`;
}
