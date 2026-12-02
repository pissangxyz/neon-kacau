// NEON KACAU — bullets.js
// Two flat lists: the player's shots (fast, golden) and enemy orbs
// (slow, pink). Step moves them, culls the ones that leave the field,
// and answers the two collision questions the world asks each frame.

import { FIELD } from './config.js';

export function createBullets() {
  return { player: [], enemy: [] };
}

export function firePlayerBullet(bullets, x, y, angle, speed, radius) {
  bullets.player.push({
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    life: 1.4,
  });
}

export function fireEnemyBullet(bullets, x, y, nx, ny, speed) {
  bullets.enemy.push({ x, y, vx: nx * speed, vy: ny * speed, radius: 7, life: 4 });
}

export function stepBullets(bullets, dt) {
  for (const list of [bullets.player, bullets.enemy]) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const b = list[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
        list.splice(i, 1);
      }
    }
  }
}

export function hitCircle(x1, y1, r1, x2, y2, r2) {
  const dx = x1 - x2;
  const dy = y1 - y2;
  const rr = r1 + r2;
  return dx * dx + dy * dy < rr * rr;
}
