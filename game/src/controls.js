// Keyboard and pointer input. Held keys give steering/throttle; one-shot presses (confirm,
// pause, pit, garage, codex) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Clicks report their position
// for the menu hit-testing in boot.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_PIT = 4;
export const ACTION_GARAGE = 8;
export const ACTION_CODEX = 16;
export const ACTION_BACK = 32;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const BOOST = new Set(['ShiftLeft', 'ShiftRight']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['Escape']);
const PIT = new Set(['KeyP']);
const GARAGE = new Set(['KeyG']);
const CODEX = new Set(['KeyC']);

export function createControls(canvas) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let boost = false;
  let actions = 0;
  let clicks = [];

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (BOOST.has(event.code)) boost = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PIT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PIT;
    } else if (GARAGE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_GARAGE;
    } else if (CODEX.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CODEX;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (BOOST.has(event.code)) boost = false;
  });
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    up = false;
    down = false;
    boost = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clicks.push({
      x: (event.clientX - rect.left) * (canvas.width / rect.width / (window.devicePixelRatio || 1)),
      y: (event.clientY - rect.top) * (canvas.height / rect.height / (window.devicePixelRatio || 1)),
    });
    actions |= ACTION_CONFIRM;
  });

  return {
    steer() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    throttle() {
      return up ? 1 : 0;
    },
    brake() {
      return down ? 1 : 0;
    },
    boosting() {
      return boost;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
  };
}
