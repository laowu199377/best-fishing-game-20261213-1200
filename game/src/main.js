// Boot and the one loop for Brinebell Cove: input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints the cove and
// the ledger. Screens: title, play, paused, help, and the day settlement.
// ?seed=N fixes the day's luck. ?shot=start|play|shop|end stages that scene,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, DEX_KEY, STEP, UI, pointIn } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EV } from './world.js';
import { ACT, createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  createRenderer, SCREEN_HELP, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SETTLED, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

/** Longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be off (private windows): progress then lasts this visit only.
  }
}

const world = createWorld(createRandom(seed), shot ? {} : readJson(DEX_KEY, {}));
const renderer = createRenderer(canvas);
const audio = createAudio();
let bestDay = shot ? 0 : (readJson(BEST_KEY, 0) || 0);

// A small handle for automated play-testing; harmless in normal play.
window.__brinebell = { world, state: world.state };

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      announce(`Screenshot scene ${name} ready.`);
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toLogical);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function startDay() {
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.bell();
    announce(`Day ${world.state.day} at Brinebell Cove. Hold Space to charge a cast.`);
  }

  function handleEvents(events) {
    const s = world.state;
    if (events & EV.cast) audio.cast();
    if (events & EV.plop) audio.plop();
    if (events & EV.nibble) audio.nibble();
    if (events & EV.bite) { audio.bite(); announce('Bite! Strike with Space!'); }
    if (events & EV.hook) audio.hook();
    if (events & EV.caught) {
      audio.splash(true);
      audio.caught(s.lastCatch ? s.lastCatch.fish.rarity : 0);
      if (s.lastCatch) {
        announce(`Caught a ${s.lastCatch.fish.name}, ${s.lastCatch.kg.toFixed(2)} kg, worth ${s.lastCatch.value} coins. ${s.dayCatch} caught today.`);
      }
      writeJson(DEX_KEY, s.dex);
    } else if (events & EV.splash) {
      if (s.phase === 'reeling') audio.reelTick();
      else audio.splash(false);
    }
    if (events & EV.snapped) { audio.snap(); announce('The line snapped!'); }
    if (events & EV.escaped) { audio.escape(); announce('The fish got away.'); }
    if (events & EV.sold) audio.coin();
    if (events & EV.buy) audio.coin();
    if (events & EV.deny) audio.deny();
    if (events & EV.quest) audio.quest();
    if (events & EV.weather) audio.ui();
    if (events & EV.dayEnd) {
      screen = SCREEN_SETTLED;
      audio.bell();
      if (s.settlement && s.settlement.value > bestDay) {
        bestDay = s.settlement.value;
        writeJson(BEST_KEY, bestDay);
      }
      announce(s.settlement
        ? `Day ${s.settlement.day} settled: ${s.settlement.caught} fish worth ${s.settlement.value} coins.`
        : 'Day settled.');
    }
  }

  function handleClick(click) {
    if (!click) return;
    audio.unlock();
    if (screen === SCREEN_TITLE) { startDay(); return; }
    if (screen === SCREEN_SETTLED) {
      world.nextDay();
      screen = SCREEN_PLAY;
      audio.bell();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const s = world.state;
    for (const tab of UI.tabs) {
      if (pointIn(tab, click.x, click.y)) {
        s.panel = tab.id;
        audio.ui();
        return;
      }
    }
    if (pointIn(UI.sellButton, click.x, click.y)) { handleEvents(world.sellAll()); return; }
    if (pointIn(UI.endDayButton, click.x, click.y)) { handleEvents(world.endDay()); return; }
    if (s.panel === 'shop') {
      UI.shopRows.forEach((row, i) => {
        if (pointIn(row, click.x, click.y)) handleEvents(world.buy(world.gearKeys[i]));
      });
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    handleClick(input.takeClick());
    if (!actions) return;
    audio.unlock();
    const s = world.state;
    if (actions & ACT.mute) {
      const muted = audio.toggleMute();
      world.toast(muted ? 'Sound off' : 'Sound on');
      return;
    }
    if (screen === SCREEN_TITLE) {
      if (actions & (ACT.confirm | ACT.press)) startDay();
      return;
    }
    if (screen === SCREEN_SETTLED) {
      if (actions & (ACT.confirm | ACT.press)) {
        world.nextDay();
        screen = SCREEN_PLAY;
        audio.bell();
        announce(`Day ${s.day}. Hold Space to charge a cast.`);
      }
      return;
    }
    if (actions & ACT.help) {
      screen = screen === SCREEN_HELP ? SCREEN_PLAY : SCREEN_HELP;
      return;
    }
    if (actions & ACT.pause) {
      screen = screen === SCREEN_PAUSED ? SCREEN_PLAY : SCREEN_PAUSED;
      announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Fishing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACT.shop) { s.panel = s.panel === 'shop' ? 'log' : 'shop'; audio.ui(); }
    if (actions & ACT.log) { s.panel = 'log'; audio.ui(); }
    if (actions & ACT.quests) { s.panel = 'quests'; audio.ui(); }
    if (actions & ACT.sell) handleEvents(world.sellAll());
    if (actions & ACT.buy1) handleEvents(world.buy('rod'));
    if (actions & ACT.buy2) handleEvents(world.buy('bait'));
    if (actions & ACT.buy3) handleEvents(world.buy('line'));
    if (actions & ACT.endDay) handleEvents(world.endDay());
    if (actions & ACT.restart) {
      world.resetRun();
      world.toast('A fresh start at the cove');
      announce('Restarted. Day 1.');
    }
    if (actions & ACT.press) handleEvents(world.pressDown());
    if (actions & ACT.release) handleEvents(world.pressUp());
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_SETTLED) {
      world.ambientStep(Math.min(accumulator, MAX_FRAME));
      accumulator = 0;
    } else if (screen === SCREEN_PLAY) {
      const inputState = { hold: input.hold, aim: input.aim() };
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        handleEvents(world.step(STEP, inputState));
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, world, bestDay);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Brinebell Cove. Press Enter or click to start the day.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
