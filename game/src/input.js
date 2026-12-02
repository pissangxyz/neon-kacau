// NEON KACAU — input.js
// Keyboard (WASD / arrows) plus mouse aim and fire. Tracks the live state
// the world reads each step; also records "pressed this frame" edges for
// pause, restart and mute, and the first gesture that unlocks audio.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false };
  let firstGesture = false;

  function markGesture() {
    firstGesture = true;
  }

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
    if (!keys.has(key)) pressed.add(key);
    keys.add(key);
    markGesture();
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  }

  function onMouseDown(event) {
    if (event.button === 0) mouse.down = true;
    markGesture();
  }

  function onMouseUp(event) {
    if (event.button === 0) mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    // Held movement: WASD or arrows, normalised to a unit vector.
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    firing() {
      return mouse.down || keys.has(' ');
    },
    aim() {
      return { x: mouse.x, y: mouse.y };
    },
    wasPressed(key) {
      return pressed.has(key.toLowerCase());
    },
    endFrame() {
      pressed.clear();
    },
    get firstGesture() {
      return firstGesture;
    },
    consumeGesture() {
      firstGesture = false;
    },
  };
}
