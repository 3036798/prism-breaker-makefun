// Input: arrows / A-D slide the paddle, mouse move does the same, Space or a
// click confirms (start, launch the ball, restart), P pauses. The game loop
// pulls the state once per frame; held keys report a direction of -1, 0 or 1.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const keys = new Set();
  let confirm = false;
  let pause = false;
  // Mouse position in canvas pixels; null until the mouse has moved.
  let mouseX = null;

  function isPlayKey(code) {
    return (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowDown' ||
      code === 'ArrowUp' ||
      code === 'Space' ||
      code === 'KeyA' ||
      code === 'KeyD' ||
      code === 'KeyP'
    );
  }

  window.addEventListener('keydown', (event) => {
    if (!isPlayKey(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') confirm = true;
    if (event.code === 'KeyP') pause = true;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    keys.clear();
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    confirm = true;
  });

  return {
    /** -1 for left, 1 for right, 0 for still, from the held keys. */
    direction() {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    /** The latest mouse x in canvas pixels, or null. */
    mouse() {
      return mouseX;
    },
    /** Actions pressed since the last call, as a bitmask. */
    takeActions() {
      let actions = 0;
      if (confirm) actions |= ACTION_CONFIRM;
      if (pause) actions |= ACTION_PAUSE;
      confirm = false;
      pause = false;
      return actions;
    },
  };
}
