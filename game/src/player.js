// NEON KACAU — player.js
// The ship: position, velocity with a little drift, aim, fire timer,
// lives, invulnerability after a hit, and the active power-ups
// (spread shot, shield, magnet). Pure state + step; drawing lives in render.js.

import { FIELD, PLAYER } from './config.js';

export function createPlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fireTimer: 0,
    lives: PLAYER.lives,
    invulnerable: 0,
    spreadTimer: 0,
    shield: false,
    magnetTimer: 0,
    thrust: 0, // 0..1, how hard the engines are pushing (for the trail)
  };
}

export function stepPlayer(player, move, aim, firing, dt, rage, fireOneShot) {
  const speed = PLAYER.speed * (rage ? 1.1 : 1);
  player.vx += move.x * speed * 6 * dt;
  player.vy += move.y * speed * 6 * dt;
  // Drag: the ship glides, it never stops dead.
  player.vx *= Math.pow(0.12, dt);
  player.vy *= Math.pow(0.12, dt);
  const v = Math.hypot(player.vx, player.vy);
  const max = speed * 1.15;
  if (v > max) {
    player.vx = (player.vx / v) * max;
    player.vy = (player.vy / v) * max;
  }
  player.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, player.x + player.vx * dt));
  player.y = Math.min(FIELD.height - PLAYER.radius, Math.max(PLAYER.radius, player.y + player.vy * dt));
  player.angle = Math.atan2(aim.y - player.y, aim.x - player.x);
  player.thrust = Math.min(1, Math.hypot(move.x, move.y) + v / speed / 3);
  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (player.spreadTimer > 0) player.spreadTimer -= dt;
  if (player.magnetTimer > 0) player.magnetTimer -= dt;

  player.fireTimer -= dt;
  const interval = PLAYER.fireInterval / (rage ? 1.5 : 1);
  if (firing && player.fireTimer <= 0) {
    player.fireTimer = interval;
    const spread = player.spreadTimer > 0;
    const angles = spread ? [-0.22, 0, 0.22] : [0];
    for (const offset of angles) {
      fireOneShot(player.angle + offset);
    }
    return true;
  }
  return false;
}

export function hurtPlayer(player) {
  if (player.invulnerable > 0) return false;
  if (player.shield) {
    player.shield = false;
    player.invulnerable = 1.2;
    return 'shield';
  }
  player.lives -= 1;
  player.invulnerable = PLAYER.invulnerableSeconds;
  return 'hit';
}
