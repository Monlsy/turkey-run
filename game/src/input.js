// Keyboard and pointer input. Jump and slide are held states; start, restart,
// pause and mute are one-shot presses, queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE = new Set(['ArrowDown', 'KeyS']);
const DASH = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let jump = false;
  let slide = false;
  let dash = false;
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) jump = true;
    else if (SLIDE.has(event.code)) slide = true;
    else if (DASH.has(event.code)) dash = true;
    else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (JUMP.has(event.code)) jump = false;
    else if (SLIDE.has(event.code)) slide = false;
    else if (DASH.has(event.code)) dash = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    jump = false;
    slide = false;
    dash = false;
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    jumpHeld() { return jump; },
    slideHeld() { return slide; },
    dashHeld() { return dash; },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
