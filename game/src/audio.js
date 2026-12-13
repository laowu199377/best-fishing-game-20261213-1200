// Every sound in Brinebell Cove is synthesised with WebAudio — no audio files.
// A soft harbour bell, plops, splashes and coin chimes, all from oscillators
// and one shared noise buffer. Created lazily on the first user gesture.

export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;
  let lastReelTick = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.46;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return true;
  }

  function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, { gain = 0.2, freq = 800, q = 0.8, type = 'bandpass', delay = 0, slideTo = null } = {}) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    cast() { noise(0.45, { gain: 0.12, freq: 500, slideTo: 1800, q: 2 }); },
    plop() { tone(320, 0.18, { gain: 0.22, slideTo: 90 }); noise(0.15, { gain: 0.1, freq: 900, type: 'lowpass' }); },
    nibble() { tone(880, 0.07, { type: 'triangle', gain: 0.08 }); },
    bite() { tone(1320, 0.12, { type: 'triangle', gain: 0.2 }); tone(1760, 0.16, { type: 'triangle', gain: 0.18, delay: 0.09 }); noise(0.25, { gain: 0.14, freq: 1400, type: 'highpass' }); },
    hook() { tone(520, 0.14, { type: 'triangle', gain: 0.2, slideTo: 780 }); },
    reelTick() {
      const now = performance.now();
      if (now - lastReelTick < 90) return;
      lastReelTick = now;
      noise(0.04, { gain: 0.05, freq: 2600, q: 4 });
    },
    splash(big = false) { noise(big ? 0.7 : 0.4, { gain: big ? 0.3 : 0.18, freq: 1100, type: 'lowpass', slideTo: 300 }); },
    caught(rarity = 0) {
      const base = [523, 659, 784, 1047];
      base.forEach((f, i) => tone(f * (1 + rarity * 0.06), 0.32, { type: 'triangle', gain: 0.16, delay: i * 0.09 }));
      // The cove bell answers a good catch.
      if (rarity >= 2) { tone(1180, 1.4, { gain: 0.12, delay: 0.35 }); tone(1770, 1.1, { gain: 0.05, delay: 0.35 }); }
    },
    coin() { tone(1568, 0.1, { type: 'square', gain: 0.06 }); tone(2093, 0.22, { type: 'square', gain: 0.06, delay: 0.07 }); },
    snap() { noise(0.12, { gain: 0.3, freq: 3200, q: 1, type: 'highpass' }); tone(220, 0.3, { gain: 0.14, slideTo: 70 }); },
    escape() { tone(440, 0.35, { type: 'triangle', gain: 0.14, slideTo: 196 }); },
    quest() { [784, 988, 1319].forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.14, delay: i * 0.1 })); },
    ui() { tone(740, 0.06, { type: 'triangle', gain: 0.07 }); },
    deny() { tone(180, 0.16, { type: 'square', gain: 0.07 }); },
    bell() { tone(1047, 1.6, { gain: 0.1 }); tone(1568, 1.2, { gain: 0.04 }); },
  };
}
