// NEON KACAU — world.js
// The whole game state and its rules: title -> playing -> game over,
// waves that escalate, kills that feed the combo and RAGE mode, void
// wells that bend every trajectory, chaos events, power-ups, and the
// collisions between bullets, enemies and the player. No drawing here.

import { FIELD, PLAYER, ENEMIES, COMBO, POWERUPS, STEP } from './config.js';
import { waveComposition } from './config.js';
import { mulberry32, range, pick } from './random.js';
import { createPlayer, stepPlayer, hurtPlayer } from './player.js';
import { spawnEnemy, stepEnemy } from './enemies.js';
import { createBullets, firePlayerBullet, fireEnemyBullet, stepBullets, hitCircle } from './bullets.js';
import { createParticles, explode, thrust, floatText, stepParticles } from './particles.js';
import { createWells, rollChaos, stepWells, wellPull, spawnPowerup } from './wells.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createWorld(seed) {
  const rng = mulberry32(seed);
  return {
    seed,
    rng,
    screen: SCREEN_TITLE,
    paused: false,
    time: 0,
    player: createPlayer(),
    enemies: [],
    bullets: createBullets(),
    particles: createParticles(),
    wells: createWells(),
    powerups: [],
    wave: 0,
    toSpawn: [],
    spawnTimer: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    kills: 0,
    rage: false,
    shake: 0,
    hitstop: 0,
    banner: null,
    bannerTimer: 0,
    overTimer: 0,
    muted: false,
  };
}

function showBanner(world, text, sub, seconds) {
  world.banner = { text, sub, seconds };
  world.bannerTimer = seconds;
}

function startWave(world) {
  world.wave += 1;
  const comp = waveComposition(world.wave);
  const queue = [];
  for (let i = 0; i < comp.chasers; i += 1) queue.push('chaser');
  for (let i = 0; i < comp.weavers; i += 1) queue.push('weaver');
  for (let i = 0; i < comp.splitters; i += 1) queue.push('splitter');
  for (let i = 0; i < comp.elite; i += 1) queue.push('elite');
  // Shuffle the queue so the wave never arrives in kind order.
  for (let i = queue.length - 1; i > 0; i -= 1) {
    const j = Math.floor(world.rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  world.toSpawn = queue;
  world.spawnTimer = 0.5;
  const chaos = rollChaos(world.wells, world.wave, world.rng);
  const chaosText = chaos === 'surge' ? 'KACAU: SURGE!' : chaos === 'rain' ? 'KACAU: POWER RAIN!' : chaos === 'slow' ? 'KACAU: SLOW-MO!' : null;
  showBanner(world, `WAVE ${world.wave}`, chaosText || `${comp.total} musuh masuk arena`, 2);
}

function killEnemy(world, enemy, index, audio) {
  world.enemies.splice(index, 1);
  world.kills += 1;
  world.combo += 1;
  world.comboTimer = COMBO.decaySeconds;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  const wasRage = world.rage;
  world.rage = world.combo >= COMBO.rageAt;
  if (world.rage && !wasRage && audio) audio.rage();
  const gained = enemy.score * (world.rage ? COMBO.rageScoreTimes : 1);
  world.score += gained;
  explode(world.particles, enemy.x, enemy.y, enemy.color, enemy.kind === 'elite' ? 40 : 18, 320);
  floatText(world.particles, enemy.x, enemy.y - 10, `+${gained}`, world.rage ? '#f43f5e' : '#fde047');
  world.shake = Math.max(world.shake, enemy.kind === 'elite' ? 14 : 7);
  world.hitstop = Math.max(world.hitstop, 0.045);
  if (audio) audio.kill();
  if (enemy.kind === 'splitter') {
    for (let i = 0; i < 2; i += 1) {
      const mini = spawnEnemy('mini', world.rng, world.player);
      mini.x = enemy.x + range(world.rng, -24, 24);
      mini.y = enemy.y + range(world.rng, -24, 24);
      world.enemies.push(mini);
    }
  }
  if (enemy.kind === 'elite') {
    spawnPowerup(world.powerups, world.rng, enemy.x, enemy.y, pick(world.rng, ['spread', 'shield', 'magnet']));
  } else if (world.rng() < 0.06) {
    spawnPowerup(world.powerups, world.rng, enemy.x, enemy.y, pick(world.rng, ['spread', 'shield', 'magnet']));
  }
}

function damagePlayer(world, audio) {
  const result = hurtPlayer(world.player);
  if (result === false) return;
  world.combo = 0;
  world.rage = false;
  world.shake = 16;
  world.hitstop = 0.09;
  explode(world.particles, world.player.x, world.player.y, '#4ade80', 26, 380);
  if (audio) audio.hurt();
  if (result === 'hit' && world.player.lives <= 0) {
    world.screen = SCREEN_OVER;
    world.overTimer = 0;
    if (audio) {
      audio.over();
      audio.stopBgm();
    }
  }
}

export function startGame(world, audio) {
  const fresh = createWorld(world.seed);
  Object.assign(world, fresh);
  world.screen = SCREEN_PLAY;
  startWave(world);
  if (audio) {
    audio.unlock();
    audio.startBgm();
    audio.wave();
  }
}

export function stepWorld(world, input, audio, dt) {
  if (world.screen !== SCREEN_PLAY || world.paused) return;
  // Hit-stop freezes the world for a beat after a kill: the punch lands.
  if (world.hitstop > 0) {
    world.hitstop -= dt;
    return;
  }
  const slow = world.wells.slowTimer > 0 ? 0.45 : 1;
  const step = dt * slow;
  world.time += step;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 40 * dt);
  if (world.comboTimer > 0) {
    world.comboTimer -= step;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.rage = false;
    }
  }

  // Spawn the wave in a trickle, never all at once.
  if (world.toSpawn.length > 0) {
    world.spawnTimer -= step;
    if (world.spawnTimer <= 0) {
      world.spawnTimer = 0.45;
      const kind = world.toSpawn.shift();
      world.enemies.push(spawnEnemy(kind, world.rng, world.player));
      if (world.wells.chaos === 'surge' && world.toSpawn.length > 0) {
        world.enemies.push(spawnEnemy(world.toSpawn.shift(), world.rng, world.player));
      }
    }
  } else if (world.enemies.length === 0 && world.bannerTimer <= 0) {
    startWave(world);
    if (audio) audio.wave();
  }

  // Chaos: RAIN drops a power-up shower while it lasts.
  if (world.wells.chaos === 'rain' && world.rng() < step * 0.8) {
    spawnPowerup(world.powerups, world.rng, null, null, pick(world.rng, ['spread', 'shield', 'magnet']));
  }

  const player = world.player;
  const move = input ? input.moveVector() : { x: 0, y: 0 };
  const aim = input ? input.aim() : { x: player.x, y: player.y - 100 };
  const firing = input ? input.firing() : true;
  const fired = stepPlayer(player, move, aim, firing, step, world.rage, (a) => {
    firePlayerBullet(world.bullets, player.x + Math.cos(a) * 20, player.y + Math.sin(a) * 20, a, 720, 5);
  });
  if (fired && audio) audio.shoot();
  if (player.thrust > 0.2 && Math.random() < 0.5) {
    thrust(world.particles, player.x, player.y, player.angle + Math.PI, '#22c55e');
  }

  // Void wells bend everything that moves.
  const pullP = wellPull(world.wells, player.x, player.y, step);
  player.vx += pullP.ax;
  player.vy += pullP.ay;
  for (const b of world.bullets.player) {
    const pull = wellPull(world.wells, b.x, b.y, step);
    b.vx += pull.ax * 1.4;
    b.vy += pull.ay * 1.4;
  }
  for (const e of world.enemies) {
    const pull = wellPull(world.wells, e.x, e.y, step);
    e.vx += pull.ax * 0.8;
    e.vy += pull.ay * 0.8;
  }

  // Magnet power-up reels pickups in.
  for (const p of world.powerups) {
    if (player.magnetTimer > 0) {
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      p.x += (dx / d) * 260 * step;
      p.y += (dy / d) * 260 * step;
    }
    p.bob += step * 3;
    p.life -= step;
  }
  world.powerups = world.powerups.filter((p) => p.life > 0);

  for (const enemy of world.enemies) {
    stepEnemy(enemy, player, step, world.time, (x, y, nx, ny, speed) => {
      fireEnemyBullet(world.bullets, x, y, nx, ny, speed);
    });
  }
  stepBullets(world.bullets, step);
  stepWells(world.wells, step, world.rng, world.player);
  stepParticles(world.particles, step);

  // Player bullets vs enemies.
  for (let i = world.bullets.player.length - 1; i >= 0; i -= 1) {
    const b = world.bullets.player[i];
    let consumed = false;
    for (let j = world.enemies.length - 1; j >= 0; j -= 1) {
      const e = world.enemies[j];
      if (hitCircle(b.x, b.y, b.radius, e.x, e.y, e.radius)) {
        e.hp -= 1;
        e.flash = 0.08;
        world.bullets.player.splice(i, 1);
        consumed = true;
        explode(world.particles, b.x, b.y, '#fde047', 4, 160);
        if (e.hp <= 0) killEnemy(world, e, j, audio);
        break;
      }
    }
    if (consumed) continue;
  }

  // Enemy bullets vs player.
  if (player.invulnerable <= 0) {
    for (let i = world.bullets.enemy.length - 1; i >= 0; i -= 1) {
      const b = world.bullets.enemy[i];
      if (hitCircle(b.x, b.y, b.radius, player.x, player.y, PLAYER.radius - 2)) {
        world.bullets.enemy.splice(i, 1);
        damagePlayer(world, audio);
        break;
      }
    }
  }

  // Enemies vs player (contact).
  if (player.invulnerable <= 0) {
    for (let j = world.enemies.length - 1; j >= 0; j -= 1) {
      const e = world.enemies[j];
      if (hitCircle(player.x, player.y, PLAYER.radius - 2, e.x, e.y, e.radius - 2)) {
        if (e.kind === 'mini' || e.kind === 'chaser') {
          killEnemy(world, e, j, null);
        }
        damagePlayer(world, audio);
        break;
      }
    }
  }

  // Wells swallow the player whole if they drift into the core.
  if (player.invulnerable <= 0) {
    for (const w of world.wells.wells) {
      if (hitCircle(player.x, player.y, PLAYER.radius, w.x, w.y, 14)) {
        damagePlayer(world, audio);
        player.x = FIELD.width / 2;
        player.y = FIELD.height - 80;
        player.vx = 0;
        player.vy = 0;
        break;
      }
    }
  }

  // Power-up pickups.
  for (let i = world.powerups.length - 1; i >= 0; i -= 1) {
    const p = world.powerups[i];
    if (hitCircle(player.x, player.y, PLAYER.radius + 6, p.x, p.y, 16)) {
      world.powerups.splice(i, 1);
      if (p.kind === 'spread') player.spreadTimer = POWERUPS.spread.seconds;
      if (p.kind === 'shield') player.shield = true;
      if (p.kind === 'magnet') player.magnetTimer = POWERUPS.magnet.seconds;
      floatText(world.particles, player.x, player.y - 24, p.label + '!', p.color);
      explode(world.particles, p.x, p.y, p.color, 10, 200);
      if (audio) audio.pickup();
    }
  }

  if (world.screen === SCREEN_OVER) world.overTimer += dt;
}

export function togglePause(world) {
  if (world.screen === SCREEN_PLAY) world.paused = !world.paused;
}
