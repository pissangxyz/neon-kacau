// NEON KACAU — shots.js
// The screenshot scenes behind ?shot=title|play|rage|over. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot (chase the nearest enemy, keep clear of
// wells and contact, fire whenever something is in range), so every frame
// is what a short game really looks like — and the same seed always gives
// the same frame.

import { STEP } from './config.js';
import { createWorld, startGame, stepWorld, SCREEN_OVER } from './world.js';

// Recomputed on every call: the world changes each step, so a pilot
// that steers once and never looks again just drifts into the swarm.
function autopilotInput(world) {
  function sense() {
    const player = world.player;
    let nearest = null;
    let nearestDist = Infinity;
    for (const e of world.enemies) {
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = e;
      }
    }
    let mx = 0;
    let my = 0;
    // Kite: hold 240-320px from the nearest enemy — close enough to hit,
    // far enough to react. Strafe sideways so the swarm never corners us.
    if (nearest) {
      const d = Math.max(1, nearestDist);
      const nx = (nearest.x - player.x) / d;
      const ny = (nearest.y - player.y) / d;
      if (d < 240) {
        mx -= nx * 1.4;
        my -= ny * 1.4;
      } else if (d > 320) {
        mx += nx * 0.6;
        my += ny * 0.6;
      }
      mx += -ny * 0.7;
      my += nx * 0.7;
    }
    // Dodge enemy bullets: step sideways from any orb closing in.
    for (const b of world.bullets.enemy) {
      const dx = b.x - player.x;
      const dy = b.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d < 150) {
        const approaching = (dx * b.vx + dy * b.vy) / Math.max(1, d) > 0;
        if (approaching) {
          mx += (-dy / Math.max(1, d)) * 1.6;
          my += (dx / Math.max(1, d)) * 1.6;
        }
      }
    }
    // Flee void-well cores hard; their pull is strongest up close.
    for (const w of world.wells.wells) {
      const dx = player.x - w.x;
      const dy = player.y - w.y;
      const d = Math.hypot(dx, dy);
      if (d < 240) {
        const weight = 2.2 * (1 - d / 240) + 0.6;
        mx += (dx / Math.max(1, d)) * weight;
        my += (dy / Math.max(1, d)) * weight;
      }
    }
    // Drift toward the centre when nothing is pressing.
    if (mx === 0 && my === 0) {
      mx = (640 - player.x) / 640;
      my = (400 - player.y) / 400;
    }
    const len = Math.hypot(mx, my) || 1;
    return { mx: mx / len, my: my / len, nearest, nearestDist };
  }
  return {
    moveVector: () => {
      const s = sense();
      return { x: s.mx, y: s.my };
    },
    aim: () => {
      const s = sense();
      const player = world.player;
      return s.nearest ? { x: s.nearest.x, y: s.nearest.y } : { x: player.x, y: player.y - 100 };
    },
    firing: () => {
      const s = sense();
      return s.nearest !== null && s.nearestDist < 620;
    },
    wasPressed: () => false,
    endFrame: () => {},
  };
}

function runSteps(world, input, seconds, audio) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, input, audio, STEP);
    if (world.screen === SCREEN_OVER) break;
  }
}

export function buildShotWorld(shot, seed) {
  const world = createWorld(seed);
  const silent = null; // screenshots run muted
  if (shot === 'title') {
    // Title screen over an idle, animated field: a few drifters for life.
    world.screen = 'title';
    return world;
  }
  startGame(world, silent);
  const input = autopilotInput(world);
  if (shot === 'play') {
    runSteps(world, input, 22, silent);
  } else if (shot === 'rage') {
    runSteps(world, input, 26, silent);
    // Force the RAGE moment, then let the real rules carry it two seconds.
    world.combo = 14;
    world.rage = true;
    world.comboTimer = 3.5;
    runSteps(world, input, 2, silent);
  } else if (shot === 'over') {
    // A real run first (30s of decent play builds a real score), then a
    // careless pilot: never fires, drifts into the swarm until it dies.
    runSteps(world, input, 30, silent);
    const careless = {
      moveVector: () => ({ x: 0.2, y: 0.1 }),
      aim: () => ({ x: world.player.x, y: world.player.y - 100 }),
      firing: () => false,
      wasPressed: () => false,
      endFrame: () => {},
    };
    runSteps(world, careless, 120, silent);
    if (world.screen !== SCREEN_OVER) {
      // Make sure the scene ends on the game-over screen.
      world.player.lives = 0;
      world.screen = SCREEN_OVER;
    }
  }
  return world;
}
