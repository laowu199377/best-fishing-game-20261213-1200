// Screenshot scenes behind ?shot=start|play|shop|end. Each one stages a real
// moment of the game — a fish on the line, a counted catch, the ledger panel
// showing the day's worth — by filling the world through the same fields the
// rules use, then letting the ambient life swim for a few seconds. The same
// seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { FISH_BY_ID } from './data.js';
import { SCREEN_PLAY, SCREEN_SETTLED, SCREEN_TITLE } from './render.js';

function addCatch(world, id, kg, value, hour) {
  const entry = { fish: FISH_BY_ID[id], kg, value, day: world.state.day, hour };
  world.state.creel.push(entry);
  world.state.log.unshift(entry);
  world.state.dayCatch += 1;
  world.state.totalCaught += 1;
  world.state.dayValue += value;
  world.state.dayKg += kg;
  world.state.daySpecies.add(id);
  const prev = world.state.dex[id] || { count: 0, bestKg: 0 };
  world.state.dex[id] = { count: prev.count + 1, bestKg: Math.max(prev.bestKg, kg) };
  return entry;
}

function hookOnLine(world, id, kg, value, progress, tension, surge) {
  const fish = FISH_BY_ID[id];
  world.state.castX = 742;
  world.state.hooked = {
    fish, kg, value, day: world.state.day, hour: world.state.hour,
    x: 742 + (370 - 742) * progress,
    y: FIELD.waterY + 30 + fish.depth * 320 * (1 - progress * 0.82),
    progress, tension, surge, surgeTimer: 2, dir: 1, struggle: 1.4,
  };
  world.state.phase = 'reeling';
}

function stockTheDay(world) {
  addCatch(world, 'sprat', 0.32, 9, 7.2);
  addCatch(world, 'dace', 0.84, 27, 8.1);
  addCatch(world, 'perch', 1.24, 44, 9.4);
  addCatch(world, 'trout', 2.18, 108, 10.6);
  addCatch(world, 'koi', 2.64, 286, 11.3);
  addCatch(world, 'glowbelly', 1.12, 84, 12.0);
}

function syncQuests(world) {
  for (const q of world.state.quests) {
    if (world.questProgress(q) >= q.target) { q.done = true; q.paid = true; }
  }
}

export function stageShot(name, world) {
  const state = world.state;
  if (name === 'play') {
    state.hour = 10.7;
    state.weather = 'breezy';
    state.coins = 186;
    state.gear = { rod: 1, bait: 1, line: 1 };
    stockTheDay(world);
    syncQuests(world);
    hookOnLine(world, 'mackerel', 2.92, 284, 0.42, 86, true);
    state.panel = 'log';
    for (let i = 0; i < 150; i += 1) world.ambientStep(STEP);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'shop') {
    state.hour = 15.4;
    state.weather = 'rain';
    state.coins = 412;
    state.gear = { rod: 1, bait: 2, line: 1 };
    stockTheDay(world);
    addCatch(world, 'eel', 2.47, 222, 14.8);
    syncQuests(world);
    hookOnLine(world, 'eel', 3.18, 286, 0.3, 64, false);
    state.panel = 'shop';
    for (let i = 0; i < 150; i += 1) world.ambientStep(STEP);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    state.hour = 19.35;
    state.weather = 'sunny';
    state.coins = 238;
    state.gear = { rod: 2, bait: 2, line: 2 };
    stockTheDay(world);
    addCatch(world, 'eel', 2.47, 222, 16.2);
    addCatch(world, 'ray', 5.86, 892, 18.7);
    syncQuests(world);
    world.endDay();
    state.panel = 'log';
    for (let i = 0; i < 150; i += 1) world.ambientStep(STEP);
    return { screen: SCREEN_SETTLED, best: state.dayValue };
  }
  // start (the cover): the title over a morning already in full swing — an
  // Amber Koi on the line, three fish counted, the log open beside it.
  state.hour = 8.3;
  state.weather = 'sunny';
  state.coins = 96;
  addCatch(world, 'sprat', 0.32, 9, 6.8);
  addCatch(world, 'dace', 0.84, 27, 7.4);
  addCatch(world, 'perch', 1.24, 44, 7.9);
  syncQuests(world);
  hookOnLine(world, 'koi', 2.64, 286, 0.36, 58, false);
  state.panel = 'log';
  for (let i = 0; i < 150; i += 1) world.ambientStep(STEP);
  return { screen: SCREEN_TITLE, best: 612 };
}
