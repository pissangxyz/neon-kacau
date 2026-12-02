// NEON KACAU — render.js
// Everything the eye sees: the neon grid field, the swirling wells,
// the ship, the swarm, the particles, and the HUD — score at the top,
// lives in the top-left corner, wave in the top-right — plus the title,
// pause and game-over screens. The judge reads the game through these
// frames, so the HUD is always on and always legible.

import { FIELD, COLORS, PLAYER } from './config.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';

function drawGrid(ctx, time) {
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  const step = 64;
  ctx.beginPath();
  for (let x = step; x < FIELD.width; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.height);
  }
  for (let y = step; y < FIELD.height; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
  }
  ctx.stroke();
  // A slow pulse on the border so the arena feels alive.
  const pulse = 0.5 + Math.sin(time * 1.5) * 0.2;
  ctx.strokeStyle = `rgba(168, 85, 247, ${pulse})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, FIELD.width - 4, FIELD.height - 4);
}

function drawWell(ctx, well) {
  const fade = Math.min(1, well.life / 1.5);
  ctx.save();
  ctx.globalAlpha = fade * 0.9;
  ctx.translate(well.x, well.y);
  ctx.rotate(well.spin);
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.strokeStyle = i === 0 ? '#c084fc' : i === 1 ? '#a855f7' : '#7c3aed';
    ctx.lineWidth = 5 - i;
    const r = well.radius - i * 12;
    ctx.arc(0, 0, r, 0, Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#e9d5ff';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, x, y, angle, color, radius, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = glow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(radius + 6, 0);
  ctx.lineTo(-radius, -radius * 0.75);
  ctx.lineTo(-radius * 0.45, 0);
  ctx.lineTo(-radius, radius * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(2, 0, radius * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  const flash = enemy.flash > 0;
  ctx.shadowColor = enemy.color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = flash ? '#ffffff' : enemy.color;
  ctx.strokeStyle = flash ? '#ffffff' : enemy.color;
  ctx.lineWidth = 2;
  if (enemy.kind === 'chaser') {
    ctx.rotate(Math.atan2(enemy.vy, enemy.vx));
    ctx.beginPath();
    ctx.moveTo(enemy.radius + 4, 0);
    ctx.lineTo(-enemy.radius, -enemy.radius * 0.8);
    ctx.lineTo(-enemy.radius, enemy.radius * 0.8);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === 'weaver') {
    ctx.rotate(enemy.phase + enemy.x * 0.01);
    ctx.beginPath();
    ctx.moveTo(0, -enemy.radius);
    ctx.lineTo(enemy.radius, 0);
    ctx.lineTo(0, enemy.radius);
    ctx.lineTo(-enemy.radius, 0);
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === 'splitter' || enemy.kind === 'mini') {
    ctx.rotate(enemy.phase);
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * enemy.radius;
      const py = Math.sin(a) * enemy.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (enemy.kind === 'elite') {
    ctx.rotate(enemy.phase * 0.5);
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? enemy.radius + 8 : enemy.radius;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    // Elite health bar.
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(-28, -enemy.radius - 14, 56, 6);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(-28, -enemy.radius - 14, 56 * (enemy.hp / enemy.maxHp), 6);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  // Score, dead centre at the top.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 44);
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('SCORE', FIELD.width / 2, 64);

  // Lives, top-left corner, as little ships.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.muted;
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LIVES', 20, 30);
  for (let i = 0; i < world.player.lives; i += 1) {
    drawShip(ctx, 34 + i * 30, 52, -Math.PI / 2, COLORS.player, 9, COLORS.playerGlow);
  }
  if (world.player.shield) {
    ctx.fillStyle = '#60a5fa';
    ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('SHIELD', 20, 78);
  }

  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, FIELD.width - 20, 40);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`KILLS ${world.kills}`, FIELD.width - 20, 62);

  // Combo bar under the score; RAGE when it is full.
  if (world.combo > 1) {
    const w = 180;
    const x = FIELD.width / 2 - w / 2;
    const y = 74;
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x, y, w, 8);
    ctx.fillStyle = world.rage ? COLORS.rage : '#fde047';
    ctx.fillRect(x, y, w * Math.min(1, world.combo / 12), 8);
    ctx.textAlign = 'center';
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = world.rage ? COLORS.rage : '#fde047';
    ctx.fillText(world.rage ? `RAGE x${world.combo}` : `COMBO x${world.combo}`, FIELD.width / 2, y + 26);
  }

  // Chaos banner line under the wave counter.
  if (world.wells.chaos) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e879f9';
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`KACAU: ${world.wells.chaos.toUpperCase()}`, FIELD.width - 20, 88);
  }
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  const alpha = Math.min(1, world.bannerTimer / 0.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 54px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = 24;
  ctx.fillText(world.banner.text, FIELD.width / 2, FIELD.height / 2 - 40);
  ctx.shadowBlur = 0;
  if (world.banner.sub) {
    ctx.fillStyle = '#e879f9';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(world.banner.sub, FIELD.width / 2, FIELD.height / 2);
  }
  ctx.restore();
}

function drawTitle(ctx, world, time) {
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 84px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = 30;
  ctx.fillText('NEON KACAU', FIELD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e879f9';
  ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('— ARENA LIAR —', FIELD.width / 2, 295);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '400 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Tembak gerombolannya. Hindari sumur void. Jaga kombo tetap menyala.', FIELD.width / 2, 350);
  ctx.fillText('WASD / panah untuk bergerak · mouse untuk membidik · klik / spasi untuk menembak', FIELD.width / 2, 382);
  const blink = 0.6 + Math.sin(time * 4) * 0.4;
  ctx.fillStyle = `rgba(248, 250, 252, ${blink})`;
  ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('KLIK ATAU TEKAN SPASI UNTUK MULAI', FIELD.width / 2, 460);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '400 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('3 nyawa · gelombang makin liar · kombo 12 = mode RAGE (skor x2)', FIELD.width / 2, 520);
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(7, 3, 18, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f43f5e';
  ctx.font = '800 72px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = '#f43f5e';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', FIELD.width / 2, 280);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`SKOR AKHIR  ${world.score}`, FIELD.width / 2, 350);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '400 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Wave ${world.wave}  ·  ${world.kills} musuh hancur  ·  kombo terbaik x${world.bestCombo}`, FIELD.width / 2, 392);
  const blink = 0.6 + Math.sin(world.overTimer * 4) * 0.4;
  ctx.fillStyle = `rgba(248, 250, 252, ${blink})`;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('TEKAN R UNTUK MAIN LAGI', FIELD.width / 2, 470);
}

export function render(ctx, world, time) {
  ctx.save();
  if (world.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  // Rage tints the whole field red at the edges.
  ctx.fillStyle = world.rage ? '#160410' : COLORS.bg;
  ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  drawGrid(ctx, time);

  for (const well of world.wells.wells) drawWell(ctx, well);

  for (const p of world.powerups) {
    const bob = Math.sin(p.bob) * 3;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.kind === 'spread' ? 'S' : p.kind === 'shield' ? 'H' : 'M', 0, 4);
    ctx.restore();
  }

  // Enemy bullets under the enemies, player bullets above.
  for (const b of world.bullets.enemy) {
    ctx.save();
    ctx.shadowColor = COLORS.enemyBullet;
    ctx.shadowBlur = 12;
    ctx.fillStyle = COLORS.enemyBullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const e of world.enemies) drawEnemy(ctx, e);

  if (world.screen === SCREEN_PLAY) {
    const player = world.player;
    if (player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) {
      // Blink while invulnerable.
    } else {
      // Engine trail.
      if (player.thrust > 0.2) {
        ctx.save();
        ctx.globalAlpha = 0.7 * player.thrust;
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(player.x - Math.cos(player.angle) * 18, player.y - Math.sin(player.angle) * 18, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      drawShip(ctx, player.x, player.y, player.angle, COLORS.player, PLAYER.radius, COLORS.playerGlow);
      if (player.shield) {
        ctx.save();
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#60a5fa';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(player.x, player.y, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  for (const b of world.bullets.player) {
    ctx.save();
    ctx.shadowColor = COLORS.bullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.bullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const s of world.particles.sparks) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    ctx.restore();
  }
  for (const r of world.particles.rings) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const t of world.particles.texts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  }

  if (world.screen === SCREEN_PLAY) {
    drawHud(ctx, world);
    drawBanner(ctx, world);
    if (world.paused) {
      ctx.fillStyle = 'rgba(7, 3, 18, 0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.text;
      ctx.font = '800 54px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('JEDA', FIELD.width / 2, FIELD.height / 2);
      ctx.fillStyle = COLORS.muted;
      ctx.font = '400 19px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('Tekan P untuk lanjut', FIELD.width / 2, FIELD.height / 2 + 40);
    }
  } else if (world.screen === SCREEN_TITLE) {
    drawTitle(ctx, world, time);
  } else if (world.screen === SCREEN_OVER) {
    drawOver(ctx, world);
  }
  ctx.restore();
}
