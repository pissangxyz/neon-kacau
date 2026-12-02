// NEON KACAU — wells.js
// The wild twist: void wells and chaos events.
// A well is a swirling gravity pit: it drags the player, the bullets and
// the enemies toward its core, then collapses. Chaos events roll at the
// start of each wave after the first: SURGE (a burst of extra enemies),
// RAIN (a shower of power-ups) and SLOW (three seconds of slow motion).

import { FIELD, WELL, SLOW_SECONDS, CHAOS, POWERUPS } from './config.js';
import { range, pick, angle } from './random.js';

export function createWells() {
  return { wells: [], timer: WELL.spawnEverySeconds, slowTimer: 0, chaos: null, chaosTimer: 0 };
}

export function rollChaos(wells, wave, rng) {
  if (wave <= 1) return null;
  const kind = pick(rng, CHAOS);
  wells.chaos = kind;
  wells.chaosTimer = kind === 'slow' ? SLOW_SECONDS : 4;
  if (kind === 'slow') wells.slowTimer = SLOW_SECONDS;
  return kind;
}

export function spawnWell(wells, rng, player) {
  let x;
  let y;
  let tries = 0;
  do {
    x = range(rng, 120, FIELD.width - 120);
    y = range(rng, 120, FIELD.height - 120);
    tries += 1;
  } while (tries < 8 && player && Math.hypot(x - player.x, y - player.y) < 260);
  wells.wells.push({
    x,
    y,
    radius: WELL.radius,
    life: WELL.lifetimeSeconds,
    maxLife: WELL.lifetimeSeconds,
    spin: angle(rng),
  });
}

export function stepWells(wells, dt, rng, player) {
  wells.timer -= dt;
  if (wells.timer <= 0) {
    wells.timer = WELL.spawnEverySeconds;
    spawnWell(wells, rng, player);
  }
  for (let i = wells.wells.length - 1; i >= 0; i -= 1) {
    const w = wells.wells[i];
    w.life -= dt;
    w.spin += dt * 3;
    if (w.life <= 0) wells.wells.splice(i, 1);
  }
  if (wells.slowTimer > 0) wells.slowTimer -= dt;
  if (wells.chaosTimer > 0) wells.chaosTimer -= dt;
  if (wells.chaosTimer <= 0) wells.chaos = null;
}

// Pull applied to any moving thing: stronger near the core, capped so
// nothing gets slingshotted off the field.
export function wellPull(wells, x, y, dt) {
  let ax = 0;
  let ay = 0;
  for (const w of wells.wells) {
    const dx = w.x - x;
    const dy = w.y - y;
    const d = Math.hypot(dx, dy);
    if (d < 4 || d > 320) continue;
    const strength = WELL.pull * (1 - d / 320) * (w.life < 1 ? w.life : 1);
    ax += (dx / d) * strength * dt;
    ay += (dy / d) * strength * dt;
  }
  return { ax, ay };
}

export function spawnPowerup(powerups, rng, x, y, kind) {
  const def = POWERUPS[kind];
  powerups.push({
    x: x ?? range(rng, 60, FIELD.width - 60),
    y: y ?? range(rng, 60, FIELD.height - 60),
    kind,
    color: def.color,
    label: def.label,
    life: 9,
    bob: range(rng, 0, Math.PI * 2),
  });
}
