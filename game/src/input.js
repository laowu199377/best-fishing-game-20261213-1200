// Keyboard + mouse for Brinebell Cove. Holding Space (or the mouse button on
// the cove) is the one big verb: charge the cast, strike the bite, reel in.
// A/D or arrows aim, jiggle the lure and lean against a surging fish.
// One-shot keys are queued as action flags so a press between frames is
// never lost and never counted twice.

export const ACT = {
  press: 1, release: 2, pause: 4, shop: 8, log: 16, quests: 32,
  mute: 64, help: 128, endDay: 256, confirm: 512, sell: 1024,
  buy1: 2048, buy2: 4096, buy3: 8192, restart: 16384,
};

const KEY_ACTIONS = {
  KeyP: ACT.pause, Escape: ACT.pause, KeyB: ACT.shop, KeyL: ACT.log,
  KeyQ: ACT.quests, KeyM: ACT.mute, KeyH: ACT.help, KeyN: ACT.endDay,
  Enter: ACT.confirm, KeyS: ACT.sell, Digit1: ACT.buy1, Digit2: ACT.buy2,
  Digit3: ACT.buy3, KeyR: ACT.restart,
};

export function createInput(canvas, toLogical) {
  let hold = false;
  let left = false;
  let right = false;
  let actions = 0;
  let click = null; // {x, y} in logical coords, for panel buttons

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') {
      if (!event.repeat && !hold) { hold = true; actions |= ACT.press; }
      event.preventDefault();
      return;
    }
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') left = true;
    else if (event.code === 'ArrowRight' || event.code === 'KeyD') right = true;
    else if (KEY_ACTIONS[event.code] && !event.repeat) actions |= KEY_ACTIONS[event.code];
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') {
      if (hold) { hold = false; actions |= ACT.release; }
    } else if (event.code === 'ArrowLeft' || event.code === 'KeyA') left = false;
    else if (event.code === 'ArrowRight' || event.code === 'KeyD') right = false;
  });
  window.addEventListener('blur', () => {
    if (hold) { hold = false; actions |= ACT.release; }
    left = false;
    right = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    click = p;
    if (p.x < 880 && !hold) { hold = true; actions |= ACT.press; }
  });
  window.addEventListener('pointerup', () => {
    if (hold) { hold = false; actions |= ACT.release; }
  });

  return {
    get hold() { return hold; },
    aim() { return (right ? 1 : 0) - (left ? 1 : 0); },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
