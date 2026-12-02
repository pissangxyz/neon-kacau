// NEON KACAU — enemies.js
// Five enemy kinds, each with its own movement brain:
// chaser homes in, weaver sways and shoots, splitter bursts into minis,
// mini is fast and fragile, elite is a slow bullet sponge that drops loot.
// Spawning keeps a margin from the player so nothing appears on top of them.

import { FIELD, ENEMIES } from './config.js';
import { range, angle } from './random.js';

let nextId = 1;

export function spawnEnemy(kind, rng, player) {
  const def = ENEMIES[kind];
  let x;
  let y;
  let tries = 0;
  do {
    const side = Math.floor(rng() * 4);
    if (side === 0) { x = range(rng, 0, FIELD.width); y = -30; }
    else if (side === 1) { x = range(rng, 0, FIELD.width); y = FIELD.height + 30; }
    else if (side === 2) { x = -30; y = range(rng, 0, FIELD.height); }
    else { x = FIELD.width + 30; y = range(rng, 0, FIELD.height); }
    tries += 1;
  } while (tries < 8 && Math.hypot(x - player.x, y - player.y) < 220);
  return {
    id: nextId,
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: def.radius,
    hp: def.hp,
    maxHp: def.hp,
    speed: def.speed * range(rng, 0.9, 1.15),
    score: def.score,
    color: def.color,
    phase: angle(rng),
    shootTimer: range(rng, 1.2, 2.4),
    flash: 0,
  };
}

export function stepEnemy(enemy, player, dt, time, spawnBullet) {
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  const nx = dx / dist;
  const ny = dy / dist;
  if (enemy.flash > 0) enemy.flash -= dt;

  if (enemy.kind === 'chaser' || enemy.kind === 'mini') {
    enemy.vx += nx * enemy.speed * 3 * dt;
    enemy.vy += ny * enemy.speed * 3 * dt;
  } else if (enemy.kind === 'weaver') {
    const sway = Math.sin(time * 3 + enemy.phase) * 0.9;
    const px = -ny * sway;
    const py = nx * sway;
    enemy.vx += (nx * 0.7 + px) * enemy.speed * 3 * dt;
    enemy.vy += (ny * 0.7 + py) * enemy.speed * 3 * dt;
    enemy.shootTimer -= dt;
    if (enemy.shootTimer <= 0 && dist < 520) {
      enemy.shootTimer = range(Math.random, 1.6, 2.6);
      spawnBullet(enemy.x, enemy.y, nx, ny, 230);
    }
  } else if (enemy.kind === 'splitter') {
    enemy.vx += nx * enemy.speed * 2.4 * dt;
    enemy.vy += ny * enemy.speed * 2.4 * dt;
  } else if (enemy.kind === 'elite') {
    enemy.vx += nx * enemy.speed * 2 * dt;
    enemy.vy += ny * enemy.speed * 2 * dt;
    enemy.shootTimer -= dt;
    if (enemy.shootTimer <= 0 && dist < 620) {
      enemy.shootTimer = 1.1;
      for (let i = -1; i <= 1; i += 1) {
        const a = Math.atan2(ny, nx) + i * 0.35;
        spawnBullet(enemy.x, enemy.y, Math.cos(a), Math.sin(a), 260);
      }
    }
  }

  // Drag keeps speeds sane; enemies never leave the field.
  enemy.vx *= Math.pow(0.2, dt);
  enemy.vy *= Math.pow(0.2, dt);
  enemy.x = Math.min(FIELD.width + 40, Math.max(-40, enemy.x + enemy.vx * dt));
  enemy.y = Math.min(FIELD.height + 40, Math.max(-40, enemy.y + enemy.vy * dt));
}
