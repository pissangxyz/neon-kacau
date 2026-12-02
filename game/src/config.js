// NEON KACAU — config.js
// One place for every tuning number: field size, player feel, enemy stats,
// wave scaling, combo/rage rules and the neon palette. Nothing else reads
// magic numbers; the world, enemies and renderer all ask here.

export const FIELD = { width: 1280, height: 800 };

export const PLAYER = {
  radius: 14,
  speed: 360, // px per second
  fireInterval: 0.14, // seconds between shots
  bulletSpeed: 720,
  bulletRadius: 5,
  lives: 3,
  invulnerableSeconds: 2,
  shieldRadius: 26,
};

export const ENEMIES = {
  chaser: { radius: 16, speed: 150, hp: 1, score: 100, color: '#ff2d78', name: 'chaser' },
  weaver: { radius: 15, speed: 120, hp: 2, score: 150, color: '#22d3ee', name: 'weaver' },
  splitter: { radius: 20, speed: 95, hp: 2, score: 200, color: '#fb923c', name: 'splitter' },
  mini: { radius: 9, speed: 210, hp: 1, score: 50, color: '#fdba74', name: 'mini' },
  elite: { radius: 34, speed: 70, hp: 12, score: 1000, color: '#f43f5e', name: 'elite' },
};

// Wave N fields 6 + 3*N enemies; mix shifts toward weavers/splitters as N grows.
export function waveComposition(wave) {
  const total = 6 + 3 * wave;
  const elite = wave % 5 === 0 ? 1 : 0;
  const splitterShare = Math.min(0.30, 0.10 + wave * 0.015);
  const weaverShare = Math.min(0.35, 0.15 + wave * 0.02);
  const splitters = Math.round((total - elite) * splitterShare);
  const weavers = Math.round((total - elite) * weaverShare);
  const chasers = total - elite - splitters - weavers;
  return { total, chasers, weavers, splitters, elite };
}

export const COMBO = {
  rageAt: 12, // combo that flips RAGE mode on
  rageScoreTimes: 2,
  rageFireTimes: 1.5,
  decaySeconds: 3.5, // combo resets if no kill within this long
};

// A void well pulls everything toward it; strength falls off with distance.
export const WELL = {
  radius: 46,
  pull: 520, // px/s^2 at the rim, stronger nearer the core
  lifetimeSeconds: 6,
  spawnEverySeconds: 9,
};

// Chaos event rolled at the start of every wave after the first.
export const CHAOS = ['surge', 'rain', 'slow'];
export const SLOW_SECONDS = 3;

export const POWERUPS = {
  spread: { seconds: 12, color: '#a3e635', label: 'SPREAD' },
  shield: { seconds: 0, color: '#60a5fa', label: 'SHIELD' },
  magnet: { seconds: 10, color: '#e879f9', label: 'MAGNET' },
};

export const COLORS = {
  bg: '#070312',
  grid: 'rgba(124, 58, 237, 0.16)',
  player: '#4ade80',
  playerGlow: '#22c55e',
  bullet: '#fde047',
  enemyBullet: '#f472b6',
  text: '#f8fafc',
  muted: '#94a3b8',
  rage: '#f43f5e',
  wellCore: '#c084fc',
};

export const STEP = 1 / 60;
