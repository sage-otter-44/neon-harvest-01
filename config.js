// NEON HARVEST — tuning constants, palette, wave table, seeded RNG.
// One job: every number the game balances on lives here, nowhere else.

export const VIEW = { w: 960, h: 600 };

export const PLAYER = {
  radius: 14,
  accel: 1500,
  maxSpeed: 330,
  drag: 0.88,
  fireMs: 140,
  bulletSpeed: 580,
  bulletRadius: 4,
  startLives: 3,
  invulnSeconds: 2.5,
};

export const REACTOR = { x: VIEW.w / 2, y: VIEW.h / 2, radius: 46 };

export const PALETTE = {
  bg: '#05060f',
  grid: '#0d1230',
  star: '#cfe6ff',
  player: '#39ffdc',
  playerCore: '#eafffb',
  bullet: '#ffe45e',
  core: '#7dff5e',
  coreGlow: '#b6ff9e',
  reactor: '#ff9df5',
  reactorRing: '#ff4fd8',
  drifter: '#38e1ff',
  weaver: '#ff4fd8',
  charger: '#ff9f1c',
  splitter: '#7dff5e',
  mini: '#c6ff4d',
  heavy: '#ff3b30',
  text: '#eaf6ff',
  dim: '#8fa3c8',
  danger: '#ff3b30',
  gold: '#ffe45e',
};

// Drone roster: shape, toughness, speed, score value. New types unlock as waves rise.
export const DRONE_TYPES = {
  drifter: { hp: 1, speed: 55, radius: 15, score: 50, color: PALETTE.drifter, shape: 'tri' },
  weaver: { hp: 1, speed: 72, radius: 14, score: 75, color: PALETTE.weaver, shape: 'diamond' },
  charger: { hp: 2, speed: 52, radius: 16, score: 100, color: PALETTE.charger, shape: 'square' },
  splitter: { hp: 2, speed: 62, radius: 18, score: 125, color: PALETTE.splitter, shape: 'hex' },
  mini: { hp: 1, speed: 115, radius: 9, score: 25, color: PALETTE.mini, shape: 'tri' },
  heavy: { hp: 14, speed: 26, radius: 34, score: 500, color: PALETTE.heavy, shape: 'oct' },
};

// Wave n: which types may spawn, how many, speed multiplier, heavy boss, timer.
export function waveSpec(n) {
  const types = ['drifter'];
  if (n >= 2) types.push('weaver');
  if (n >= 3) types.push('charger');
  if (n >= 4) types.push('splitter');
  return {
    types,
    count: 4 + n * 2,
    speedMul: 1 + 0.07 * (n - 1),
    heavy: n % 5 === 0 ? 1 : 0,
    timer: Math.min(35 + n * 5, 60),
  };
}

// Small deterministic RNG so screenshot scenes reproduce exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
