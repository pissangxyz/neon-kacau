// NEON KACAU — main.js
// Boot and the frame loop. Wires input, audio, world and renderer
// together, honours ?shot=<scene>&seed=<n> for screenshot captures,
// and keeps the loop honest: fixed 60 Hz steps, clamped frame time.

import { FIELD, STEP } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, startGame, stepWorld, togglePause, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './world.js';
import { render } from './render.js';
import { buildShotWorld } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '7');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const audio = createAudio();
let world;

if (shot) {
  // Screenshot mode: a staged world, no input, no sound, one frame.
  world = buildShotWorld(shot, seed);
  render(ctx, world, 4.2);
} else {
  const input = createInput(canvas);
  world = createWorld(20261202);
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    if (input.wasPressed('p') || input.wasPressed('escape')) togglePause(world);
    if (input.wasPressed('m')) {
      world.muted = audio.toggleMute();
      if (world.muted) audio.stopBgm();
      else if (world.screen === SCREEN_PLAY) audio.startBgm();
    }
    if (world.screen === SCREEN_TITLE && (input.firing() || input.wasPressed(' '))) {
      startGame(world, audio);
    } else if (world.screen === SCREEN_OVER && (input.wasPressed('r') || input.firing())) {
      startGame(world, audio);
    }
    if (input.firstGesture) {
      audio.unlock();
      input.consumeGesture();
    }
    while (acc >= STEP) {
      stepWorld(world, input, audio, STEP);
      acc -= STEP;
    }
    input.endFrame();
    render(ctx, world, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
