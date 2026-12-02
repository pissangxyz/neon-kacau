// NEON KACAU — particles.js
// Juice, nothing more: explosion sparks, engine trail puffs, shockwave
// rings, and floating score text. All of it is cosmetic and fades fast.

import { range } from './random.js';

export function createParticles() {
  return { sparks: [], rings: [], texts: [] };
}

export function explode(particles, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = range(Math.random, speed * 0.3, speed);
    particles.sparks.push({
      x,
      y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: range(Math.random, 0.3, 0.7),
      maxLife: 0.7,
      size: range(Math.random, 2, 5),
      color,
    });
  }
  particles.rings.push({ x, y, radius: 4, maxRadius: 70, life: 0.4, maxLife: 0.4, color });
}

export function thrust(particles, x, y, angle, color) {
  particles.sparks.push({
    x: x - Math.cos(angle) * 16,
    y: y - Math.sin(angle) * 16,
    vx: -Math.cos(angle) * 90 + range(Math.random, -20, 20),
    vy: -Math.sin(angle) * 90 + range(Math.random, -20, 20),
    life: 0.3,
    maxLife: 0.3,
    size: 3,
    color,
  });
}

export function floatText(particles, x, y, text, color) {
  particles.texts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}

export function stepParticles(particles, dt) {
  for (let i = particles.sparks.length - 1; i >= 0; i -= 1) {
    const s = particles.sparks[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= Math.pow(0.1, dt);
    s.vy *= Math.pow(0.1, dt);
    s.life -= dt;
    if (s.life <= 0) particles.sparks.splice(i, 1);
  }
  for (let i = particles.rings.length - 1; i >= 0; i -= 1) {
    const r = particles.rings[i];
    r.radius += (r.maxRadius - r.radius) * 6 * dt;
    r.life -= dt;
    if (r.life <= 0) particles.rings.splice(i, 1);
  }
  for (let i = particles.texts.length - 1; i >= 0; i -= 1) {
    const t = particles.texts[i];
    t.y -= 40 * dt;
    t.life -= dt;
    if (t.life <= 0) particles.texts.splice(i, 1);
  }
}
