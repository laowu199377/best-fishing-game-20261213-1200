// Brinebell Cove's rules and state — no drawing, no browser, no sound in here.
// step() advances one fixed tick and returns event flags so main.js can play
// sounds and announce things. Phases: idle -> charging -> casting -> waiting
// -> bite -> reeling -> caught / escaped / snapped -> idle. A day runs from
// 06:00 to 20:00; when it ends the creel is settled and a new day can start.
import { ANGLER, BITE, CAST, DAY, FIELD, REEL, START_COINS, WEATHER_SECONDS } from './config.js';
import { FISH, FISH_BY_ID, GEAR, GEAR_KEYS, QUEST_TEMPLATES, WEATHER, WEATHER_IDS } from './data.js';

export const EV = {
  cast: 1, plop: 2, nibble: 4, bite: 8, hook: 16, splash: 32,
  caught: 64, escaped: 128, snapped: 256, sold: 512, quest: 1024,
  dayEnd: 2048, weather: 4096, buy: 8192, deny: 16384,
};

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function createWorld(random, savedDex = {}) {
  const state = {
    day: 1, hour: DAY.startHour, weather: 'sunny', weatherTimer: 45,
    coins: START_COINS, gear: { rod: 0, bait: 0, line: 0 },
    phase: 'idle', phaseTime: 0, panel: 'log',
    power: 0, powerDir: 1, aim: 0.55, castX: 640,
    bobber: { x: 640, y: FIELD.waterY, vx: 0, vy: 0 },
    waitTimer: 0, nibbleTimer: 0, biteTimer: 0, jiggle: 0,
    hooked: null, // { fish, kg, value, x, y, progress, tension, surge, surgeTimer, dir, stamina }
    creel: [], log: [], dayCatch: 0, dayValue: 0, dayKg: 0, daySpecies: new Set(),
    dex: { ...savedDex }, quests: [], toast: null, toastTimer: 0,
    lastCatch: null, settlement: null, pendingDayEnd: false,
    ambient: [], particles: [], ripples: [], birds: [], clouds: [],
    time: 0, totalCaught: 0, bestDayValue: 0,
  };

  // Ambient life is seeded once and just swims about, whatever the phase.
  for (let i = 0; i < 14; i += 1) {
    const fish = FISH[random.int(0, 5)];
    state.ambient.push({
      fish, x: random.range(330, 860), y: FIELD.waterY + 40 + fish.depth * 330 + random.range(-24, 24),
      dir: random() < 0.5 ? -1 : 1, speed: random.range(14, 38), phase: random.range(0, 6.28),
    });
  }
  for (let i = 0; i < 6; i += 1) {
    state.clouds.push({ x: random.range(0, 880), y: random.range(36, 170), s: random.range(0.7, 1.6), speed: random.range(4, 11) });
  }
  for (let i = 0; i < 5; i += 1) {
    state.birds.push({ x: random.range(0, 880), y: random.range(60, 200), speed: random.range(18, 34), phase: random.range(0, 6.28) });
  }

  const rod = () => GEAR.rod.tiers[state.gear.rod];
  const bait = () => GEAR.bait.tiers[state.gear.bait];
  const line = () => GEAR.line.tiers[state.gear.line];
  const isDusk = () => state.hour >= 17.6;
  const creelValue = () => state.creel.reduce((sum, c) => sum + c.value, 0);

  function toast(text, sub = '') {
    state.toast = { text, sub };
    state.toastTimer = 3.2;
  }

  function newQuests() {
    const shuffled = [...QUEST_TEMPLATES].sort(() => random() - 0.5);
    state.quests = shuffled.slice(0, 3).map((t) => {
      const target = t.targets[Math.min(t.targets.length - 1, Math.floor((state.day - 1) / 2) + (random() < 0.4 ? 1 : 0))];
      return { id: t.id, text: t.text(target), target, reward: t.reward(target), done: false, paid: false };
    });
  }

  function questProgress(q) {
    if (q.id === 'catchN') return state.dayCatch;
    if (q.id === 'earnN') return state.dayValue;
    if (q.id === 'weightN') return Math.round(state.dayKg * 10) / 10;
    if (q.id === 'rareN') return state.log.filter((c) => c.day === state.day && c.fish.rarity >= 2).length;
    if (q.id === 'speciesN') return state.daySpecies.size;
    return 0;
  }

  function checkQuests() {
    let events = 0;
    for (const q of state.quests) {
      if (!q.done && questProgress(q) >= q.target) {
        q.done = true;
        q.paid = true;
        state.coins += q.reward;
        toast(`Quest complete: ${q.text}`, `+${q.reward} coins`);
        events |= EV.quest;
      }
    }
    return events;
  }

  function pickFish() {
    const castDepth = 0.15 + ((state.castX - CAST.minX) / (CAST.maxX - CAST.minX)) * 0.75;
    return random.weighted(FISH, (f) => {
      let w = f.weight;
      const depthGap = Math.abs(f.depth - castDepth);
      w *= Math.max(0.12, 1.25 - depthGap * 1.7);           // cast far for deep fish
      if (f.rarity >= 2) w *= bait().rarity;                 // better bait, rarer fish
      if (f.likes.includes(state.weather)) w *= 3.2;
      if (isDusk() && f.likes.includes('dusk')) w *= 3.4;
      if (state.hour >= 19 && f.likes.includes('night')) w *= 3.0;
      if (!isDusk() && f.likes.includes('night') && !f.likes.includes(state.weather)) w *= 0.25;
      return w;
    });
  }

  function rollCatch(fish) {
    const t = Math.pow(random(), 1.6); // small fish are common, monsters are not
    const kg = Math.round((fish.minKg + t * (fish.maxKg - fish.minKg)) * 100) / 100;
    const value = Math.max(3, Math.round(kg * fish.priceKg * (0.9 + random() * 0.25)));
    return { fish, kg, value, day: state.day, hour: state.hour };
  }

  function splash(x, y, n = 16, power = 1) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
        x, y, vx: random.range(-70, 70) * power, vy: random.range(-190, -40) * power,
        life: random.range(0.35, 0.8), size: random.range(1.6, 3.6),
      });
    }
    state.ripples.push({ x, y: FIELD.waterY + 2, r: 6, life: 1 });
  }

  function setPhase(phase) {
    state.phase = phase;
    state.phaseTime = 0;
  }

  // ---- player actions (called by input, the bot and the shot stager) ----
  function pressDown() {
    if (state.phase === 'idle') {
      state.power = 0;
      state.powerDir = 1;
      setPhase('charging');
    } else if (state.phase === 'waiting') {
      // Struck too soon: the fish spooks and the wait starts over, longer.
      state.waitTimer += 1.8;
      state.jiggle = 1;
      splash(state.bobber.x, FIELD.waterY, 6, 0.6);
      toast('Too soon — you spooked it!', 'Wait for the bite — watch for the !');
    } else if (state.phase === 'bite') {
      return hookFish();
    }
    return 0;
  }

  function pressUp() {
    if (state.phase !== 'charging') return 0;
    const reach = CAST.minX + (CAST.maxX - CAST.minX) * Math.min(1, state.power * rod().cast);
    state.castX = Math.max(CAST.minX, Math.min(CAST.maxX, reach + (state.aim - 0.55) * 90));
    state.bobber = { x: ANGLER.rodTipX, y: ANGLER.rodTipY, vx: 0, vy: 0 };
    setPhase('casting');
    return EV.cast;
  }

  function hookFish() {
    const fish = pickFish();
    const caught = rollCatch(fish);
    state.hooked = {
      ...caught,
      x: state.castX, y: FIELD.waterY + 34 + fish.depth * 320,
      progress: 0.04, tension: 18, surge: false, surgeTimer: random.range(1.2, 2.4),
      dir: random() < 0.5 ? -1 : 1, struggle: 0,
    };
    setPhase('reeling');
    splash(state.castX, FIELD.waterY, 20, 1.1);
    return EV.hook | EV.splash;
  }

  function landFish() {
    const h = state.hooked;
    const entry = { fish: h.fish, kg: h.kg, value: h.value, day: state.day, hour: state.hour };
    state.creel.push(entry);
    state.log.unshift(entry);
    state.dayCatch += 1;
    state.totalCaught += 1;
    state.dayValue += h.value;
    state.dayKg += h.kg;
    state.daySpecies.add(h.fish.id);
    const prev = state.dex[h.fish.id] || { count: 0, bestKg: 0 };
    state.dex[h.fish.id] = { count: prev.count + 1, bestKg: Math.max(prev.bestKg, h.kg) };
    state.lastCatch = entry;
    setPhase('caught');
    splash(ANGLER.x + 130, FIELD.waterY, 26, 1.3);
    return EV.caught | EV.splash | checkQuests();
  }

  function loseFish(kind) {
    const name = state.hooked ? state.hooked.fish.name : 'fish';
    state.hooked = null;
    setPhase(kind); // 'escaped' or 'snapped'
    toast(kind === 'snapped' ? 'The line snapped!' : 'It slipped the hook…',
      kind === 'snapped' ? `The ${name} took your tackle with it.` : `The ${name} got away.`);
    return kind === 'snapped' ? EV.snapped : EV.escaped;
  }

  function sellAll() {
    const value = creelValue();
    if (value <= 0) { toast('Creel is empty', 'Catch something first.'); return EV.deny; }
    state.coins += value;
    toast(`Sold ${state.creel.length} fish`, `+${value} coins`);
    state.creel = [];
    return EV.sold;
  }

  function buy(key) {
    const track = GEAR[key];
    const next = track.tiers[state.gear[key] + 1];
    if (!next) { toast(`${track.label} is fully upgraded`); return EV.deny; }
    if (state.coins < next.price) {
      toast(`Not enough coins for ${next.name}`, `Needs ${next.price}, you have ${state.coins}. Sell your catch!`);
      return EV.deny;
    }
    state.coins -= next.price;
    state.gear[key] += 1;
    toast(`${next.name} equipped`, track.blurb);
    return EV.buy;
  }

  function endDay() {
    const soldValue = creelValue();
    const questBonus = state.quests.filter((q) => q.done).reduce((s, q) => s + q.reward, 0);
    state.coins += soldValue;
    const best = [...state.log.filter((c) => c.day === state.day)].sort((a, b) => b.value - a.value)[0] || null;
    state.settlement = {
      day: state.day, caught: state.dayCatch, kg: Math.round(state.dayKg * 10) / 10,
      value: state.dayValue, soldValue, questBonus, best,
      species: state.daySpecies.size, coins: state.coins,
      quests: state.quests.map((q) => ({ ...q, progress: questProgress(q) })),
    };
    if (state.dayValue > state.bestDayValue) state.bestDayValue = state.dayValue;
    state.creel = [];
    state.hooked = null;
    state.pendingDayEnd = false;
    setPhase('settled');
    return EV.dayEnd | (soldValue > 0 ? EV.sold : 0);
  }

  function nextDay() {
    state.day += 1;
    state.hour = DAY.startHour;
    state.dayCatch = 0;
    state.dayValue = 0;
    state.dayKg = 0;
    state.daySpecies = new Set();
    state.settlement = null;
    state.weather = random.pick(WEATHER_IDS);
    state.weatherTimer = random.range(WEATHER_SECONDS.min, WEATHER_SECONDS.max);
    newQuests();
    setPhase('idle');
    toast(`Day ${state.day} at Brinebell Cove`, WEATHER[state.weather].note);
  }

  function resetRun() {
    state.day = 1;
    state.coins = START_COINS;
    state.gear = { rod: 0, bait: 0, line: 0 };
    state.creel = [];
    state.log = [];
    state.totalCaught = 0;
    state.hour = DAY.startHour;
    state.dayCatch = 0;
    state.dayValue = 0;
    state.dayKg = 0;
    state.daySpecies = new Set();
    state.hooked = null;
    state.settlement = null;
    state.weather = 'sunny';
    state.weatherTimer = 45;
    newQuests();
    setPhase('idle');
  }

  // ---- simulation ----
  function ambientStep(dt) {
    state.time += dt;
    for (const a of state.ambient) {
      a.x += a.dir * a.speed * dt;
      a.phase += dt * 3;
      if (a.x > 868) a.dir = -1;
      if (a.x < 322) a.dir = 1;
    }
    for (const c of state.clouds) {
      c.x += c.speed * dt * (state.weather === 'breezy' ? 2.4 : 1);
      if (c.x > 980) c.x = -140;
    }
    for (const b of state.birds) {
      b.x += b.speed * dt;
      b.phase += dt * 9;
      if (b.x > 920) { b.x = -30; b.y = random.range(60, 200); }
    }
    state.particles = state.particles.filter((p) => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 520 * dt;
      return p.life > 0;
    });
    state.ripples = state.ripples.filter((r) => {
      r.r += 46 * dt;
      r.life -= dt * 0.9;
      return r.life > 0;
    });
    if (state.toastTimer > 0) state.toastTimer -= dt;
    if (state.jiggle > 0) state.jiggle = Math.max(0, state.jiggle - dt * 2.2);
  }

  function step(dt, input) {
    let events = 0;
    ambientStep(dt);
    state.phaseTime += dt;

    // The clock only runs while you are actually fishing.
    if (state.phase !== 'settled') {
      state.hour += ((DAY.endHour - DAY.startHour) / DAY.seconds) * dt;
      if (state.hour >= DAY.endHour) {
        state.hour = DAY.endHour;
        state.pendingDayEnd = true;
      }
      state.weatherTimer -= dt;
      if (state.weatherTimer <= 0 && !isDusk()) {
        const options = WEATHER_IDS.filter((w) => w !== state.weather);
        state.weather = random.pick(options);
        state.weatherTimer = random.range(WEATHER_SECONDS.min, WEATHER_SECONDS.max);
        toast(`Weather turns: ${WEATHER[state.weather].label}`, WEATHER[state.weather].note);
        events |= EV.weather;
      }
    }
    if (state.pendingDayEnd && ['idle', 'waiting', 'caught', 'escaped', 'snapped'].includes(state.phase)) {
      return events | endDay();
    }

    if (input.aim !== 0 && state.phase === 'idle') {
      state.aim = Math.max(0, Math.min(1, state.aim + input.aim * dt * 0.7));
    }

    switch (state.phase) {
      case 'charging': {
        state.power += state.powerDir * (dt / CAST.chargeSeconds);
        if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
        if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
        break;
      }
      case 'casting': {
        const t = Math.min(1, state.phaseTime / 0.85);
        const x = ANGLER.rodTipX + (state.castX - ANGLER.rodTipX) * t;
        const y = ANGLER.rodTipY + (FIELD.waterY - ANGLER.rodTipY) * t - Math.sin(t * Math.PI) * 130;
        state.bobber.x = x;
        state.bobber.y = y;
        if (t >= 1) {
          const wait = random.range(BITE.minWait, BITE.maxWait)
            / (bait().bite * WEATHER[state.weather].bite * (isDusk() ? 1.25 : 1));
          state.waitTimer = wait;
          state.nibbleTimer = wait * random.range(0.35, 0.7);
          setPhase('waiting');
          splash(state.castX, FIELD.waterY, 10, 0.7);
          events |= EV.plop;
        }
        break;
      }
      case 'waiting': {
        state.bobber.x = state.castX + Math.sin(state.time * 1.7) * 3;
        state.bobber.y = FIELD.waterY + Math.sin(state.time * 2.6) * 2.5 - state.jiggle * 7;
        if (input.aim !== 0) state.jiggle = Math.min(1, state.jiggle + dt * 3); // jiggling the lure
        state.waitTimer -= dt * (1 + state.jiggle * 0.55);
        state.nibbleTimer -= dt;
        if (state.nibbleTimer <= 0 && state.waitTimer > 0.4) {
          state.nibbleTimer = random.range(0.8, 1.8);
          state.jiggle = 0.8;
          state.ripples.push({ x: state.bobber.x, y: FIELD.waterY + 2, r: 4, life: 0.8 });
          events |= EV.nibble;
        }
        if (state.waitTimer <= 0) {
          state.biteTimer = BITE.windowSeconds;
          setPhase('bite');
          splash(state.bobber.x, FIELD.waterY, 12, 0.9);
          events |= EV.bite;
        }
        break;
      }
      case 'bite': {
        state.bobber.y = FIELD.waterY + 9 + Math.sin(state.time * 22) * 2;
        state.biteTimer -= dt;
        if (state.biteTimer <= 0) {
          // Missed it: the fish drifts off, cast again.
          state.hooked = null;
          setPhase('escaped');
          toast('Missed the bite!', 'Strike the moment you see the !');
          events |= EV.escaped;
        }
        break;
      }
      case 'reeling': {
        const h = state.hooked;
        h.struggle += dt * (2 + h.fish.strength);
        h.surgeTimer -= dt;
        if (h.surgeTimer <= 0) {
          h.surge = !h.surge;
          if (h.surge) h.dir = random() < 0.5 ? -1 : 1;
          h.surgeTimer = h.surge ? random.range(0.7, 1.5) / h.fish.strength : random.range(1.1, 2.2);
          if (h.surge) splash(h.x, FIELD.waterY, 8, 0.8);
        }
        const holding = input.hold;
        if (holding) {
          h.progress += REEL.baseProgress * rod().reel / (0.55 + h.fish.strength * 0.55) * dt * (h.surge ? 0.45 : 1);
          h.tension += (REEL.tensionRise + (h.surge ? REEL.surgeTension * h.fish.strength : 0)) * dt;
          events |= EV.splash; // main turns this into reel ticks while holding
        } else {
          h.progress -= REEL.fishPullback * h.fish.strength * dt;
          h.tension -= REEL.tensionFall * dt;
        }
        // Lean against the surge (A/D or arrows) to bleed off tension.
        if (h.surge && input.aim === -h.dir) h.tension -= REEL.steerRelief * dt;
        if (h.surge && input.aim === h.dir) h.tension += REEL.steerRelief * 0.7 * dt;
        h.tension = Math.max(0, h.tension);
        h.progress = Math.max(0, Math.min(1, h.progress));
        const homeX = ANGLER.x + 132;
        h.x = state.castX + (homeX - state.castX) * h.progress + Math.sin(h.struggle * 2.4) * 16 * (h.surge ? 1.6 : 1);
        h.y = FIELD.waterY + 30 + h.fish.depth * 320 * (1 - h.progress * 0.82)
          + Math.sin(h.struggle * 3.1) * 10;
        if (h.tension >= line().hold) events |= loseFish('snapped');
        else if (h.progress >= 1) events |= landFish();
        else if (h.progress <= 0 && state.phaseTime > 6) events |= loseFish('escaped');
        break;
      }
      case 'caught':
      case 'escaped':
      case 'snapped': {
        if (state.phaseTime > (state.phase === 'caught' ? 2.6 : 1.7)) {
          state.hooked = null;
          setPhase('idle');
        }
        break;
      }
      default:
        break;
    }
    return events;
  }

  newQuests();
  return {
    state, step, ambientStep, pressDown, pressUp, sellAll, buy, endDay, nextDay, resetRun,
    creelValue, questProgress, isDusk, toast,
    gearTier: (key) => GEAR[key].tiers[state.gear[key]],
    nextTier: (key) => GEAR[key].tiers[state.gear[key] + 1] || null,
    fishById: (id) => FISH_BY_ID[id],
    gearKeys: GEAR_KEYS,
  };
}
