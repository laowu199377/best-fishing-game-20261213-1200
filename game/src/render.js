// Drawing only: Brinebell Cove's state in, pixels out. Everything is canvas
// shapes — sky that follows the clock, a cutaway cove so you can watch the
// fish under the surface, the angler on the dock, and the harbour ledger
// panel (catch log / shop / quests) that always shows what the day is worth.
import { ANGLER, CAST, FIELD, FONT, FONT_UI, PANEL, UI } from './config.js';
import { FISH, GEAR, GEAR_KEYS, RARITY, WEATHER } from './data.js';
import { clockLabel } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_HELP = 'help';
export const SCREEN_SETTLED = 'settled';

const SKY_KEYS = [
  { h: 6, top: '#7fb2d9', mid: '#f6c98b', low: '#fde8c8' },
  { h: 9, top: '#4f9fd8', mid: '#9fd3ec', low: '#e8f6f2' },
  { h: 13, top: '#3d94d6', mid: '#8fd0f0', low: '#e2f4ee' },
  { h: 17, top: '#5d8fc4', mid: '#f2b879', low: '#fde3b8' },
  { h: 19, top: '#3d4a7a', mid: '#e07a5f', low: '#f6c177' },
  { h: 20, top: '#232c52', mid: '#6d5a8a', low: '#c97b63' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}
function skyAt(hour) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && hour > SKY_KEYS[i + 1].h) i += 1;
  const a = SKY_KEYS[i];
  const b = SKY_KEYS[i + 1];
  const t = Math.max(0, Math.min(1, (hour - a.h) / (b.h - a.h)));
  return { top: mix(a.top, b.top, t), mid: mix(a.mid, b.mid, t), low: mix(a.low, b.low, t) };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function toLogical(clientX, clientY) {
    const ratio = window.devicePixelRatio || 1;
    return {
      x: (clientX * ratio - view.x) / view.scale,
      y: (clientY * ratio - view.y) / view.scale,
    };
  }

  function text(str, x, y, size, color, align = 'left', font = FONT_UI, weight = '') {
    ctx.font = `${weight} ${size}px ${font}`.trim();
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function pill(x, y, w, label, value, accent) {
    ctx.fillStyle = 'rgba(16,34,48,0.72)';
    roundRect(x, y, w, 44, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(label, x + 14, y + 19, 13, '#b9d4de', 'left', FONT_UI, '700');
    text(value, x + 14, y + 39, 21, accent, 'left', FONT_UI, '800');
  }

  // ---- one fish, drawn from its species colours and pattern ----
  function drawFish(x, y, fish, scale, dir = -1, angle = 0, opts = {}) {
    const s = scale * fish.size * (fish.ray ? 0.7 : 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(dir * s, s);
    if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
    const body = opts.silhouette ? '#33505e' : fish.body;
    const belly = opts.silhouette ? '#33505e' : fish.belly;
    const fin = opts.silhouette ? '#2a4350' : fish.fin;
    const wag = Math.sin((opts.wag || 0)) * 7;
    if (fish.ray) {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(46, 0);
      ctx.quadraticCurveTo(6, -34, -38, -8 + wag * 0.4);
      ctx.quadraticCurveTo(-14, 2, -38, 12 - wag * 0.4);
      ctx.quadraticCurveTo(6, 30, 46, 0);
      ctx.fill();
      ctx.strokeStyle = fin;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.quadraticCurveTo(-66, 8 + wag, -92, 22 + wag);
      ctx.stroke();
    } else {
      // tail
      ctx.fillStyle = fin;
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(-58, -20 + wag);
      ctx.lineTo(-52, 0);
      ctx.lineTo(-58, 20 + wag);
      ctx.closePath();
      ctx.fill();
      // body
      const grad = ctx.createLinearGradient(0, -24, 0, 24);
      grad.addColorStop(0, body);
      grad.addColorStop(0.62, body);
      grad.addColorStop(1, belly);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(48, 0);
      ctx.quadraticCurveTo(24, -25, -12, -21);
      ctx.quadraticCurveTo(-40, -14, -40, 0);
      ctx.quadraticCurveTo(-40, 14, -12, 21);
      ctx.quadraticCurveTo(24, 25, 48, 0);
      ctx.fill();
      ctx.save();
      ctx.clip();
      if (!opts.silhouette && fish.pattern === 'stripes') {
        ctx.strokeStyle = fin;
        ctx.lineWidth = 5;
        for (let i = 0; i < 4; i += 1) {
          ctx.beginPath();
          ctx.moveTo(22 - i * 15, -24);
          ctx.quadraticCurveTo(14 - i * 15, 0, 22 - i * 15, 24);
          ctx.stroke();
        }
      } else if (!opts.silhouette && fish.pattern === 'bands') {
        ctx.fillStyle = fin;
        ctx.globalAlpha *= 0.55;
        for (let i = 0; i < 3; i += 1) ctx.fillRect(14 - i * 22, -26, 11, 52);
        ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;
      } else if (!opts.silhouette && fish.pattern === 'spots') {
        ctx.fillStyle = belly;
        const spots = [[26, -8], [8, 4], [-8, -10], [-20, 6], [16, 12], [-2, -2]];
        for (const [sx, sy] of spots) {
          ctx.beginPath();
          ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (fish.id === 'glowbelly' && !opts.silhouette) {
        ctx.fillStyle = 'rgba(140,255,220,0.85)';
        ctx.beginPath();
        ctx.ellipse(4, 13, 30, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // dorsal + pectoral fins
      ctx.fillStyle = fin;
      ctx.beginPath();
      ctx.moveTo(8, -20);
      ctx.quadraticCurveTo(-8, -36, -24, -18);
      ctx.quadraticCurveTo(-6, -14, 8, -20);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(16, 10, 13, 6, 0.7 + wag * 0.02, 0, Math.PI * 2);
      ctx.fill();
      // gill + eye + mouth
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(28, 0, 15, -1.1, 1.1);
      ctx.stroke();
      if (!opts.silhouette) {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(36, -6, 5.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#14242e';
        ctx.beginPath(); ctx.arc(37.5, -6, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(45, 3, 4.5, 0.4, 2.2); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawScene(state, world) {
    const sky = skyAt(state.hour);
    const grey = state.weather === 'rain' ? 0.45 : state.weather === 'fog' ? 0.35 : 0;
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.waterY);
    grad.addColorStop(0, grey ? mix('#5d7186', '#5d7186', 0) : sky.top);
    grad.addColorStop(0.65, grey ? '#93a7b4' : sky.mid);
    grad.addColorStop(1, grey ? '#c3cfd2' : sky.low);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.sceneWidth, FIELD.waterY);

    // sun / moon on its arc
    const dayT = (state.hour - 6) / 14;
    const sunX = 90 + dayT * 700;
    const sunY = 250 - Math.sin(dayT * Math.PI) * 185;
    if (state.weather !== 'rain' && state.weather !== 'fog') {
      const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
      glow.addColorStop(0, state.hour > 17.6 ? 'rgba(255,150,80,0.75)' : 'rgba(255,236,170,0.8)');
      glow.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(sunX - 95, sunY - 95, 190, 190);
      ctx.fillStyle = state.hour > 18.6 ? '#f4ecd8' : '#fff3b0';
      ctx.beginPath(); ctx.arc(sunX, sunY, state.hour > 18.6 ? 24 : 30, 0, Math.PI * 2); ctx.fill();
      if (state.hour > 18.6) {
        ctx.fillStyle = sky.top;
        ctx.beginPath(); ctx.arc(sunX + 12, sunY - 7, 20, 0, Math.PI * 2); ctx.fill();
      }
    }

    // clouds
    ctx.fillStyle = state.weather === 'rain' ? 'rgba(90,105,120,0.85)' : 'rgba(255,255,255,0.88)';
    for (const c of state.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 52 * c.s, 17 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - 34 * c.s, c.y + 6 * c.s, 34 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 36 * c.s, c.y + 5 * c.s, 38 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // birds
    if (state.weather !== 'rain') {
      ctx.strokeStyle = 'rgba(30,50,66,0.75)';
      ctx.lineWidth = 2.4;
      for (const b of state.birds) {
        const flap = Math.sin(b.phase) * 6;
        ctx.beginPath();
        ctx.moveTo(b.x - 11, b.y + flap);
        ctx.quadraticCurveTo(b.x, b.y - 4, b.x + 1, b.y);
        ctx.quadraticCurveTo(b.x + 3, b.y - 4, b.x + 13, b.y + flap);
        ctx.stroke();
      }
    }

    // pine headland on the right, low hills on the left
    ctx.fillStyle = state.hour > 17.6 ? '#33513f' : '#4a7a58';
    ctx.beginPath();
    ctx.moveTo(560, FIELD.waterY);
    ctx.quadraticCurveTo(680, 196, 790, 238);
    ctx.quadraticCurveTo(850, 262, 880, 286);
    ctx.lineTo(880, FIELD.waterY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = state.hour > 17.6 ? '#27402f' : '#3c6647';
    for (let i = 0; i < 9; i += 1) {
      const px = 612 + i * 30;
      const py = 268 - Math.sin(i * 0.75) * 34 - i * 1.5;
      const ph = 44 + (i % 3) * 12;
      ctx.beginPath();
      ctx.moveTo(px, py - ph);
      ctx.lineTo(px - 13, py);
      ctx.lineTo(px + 13, py);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(px - 2, py, 4, 9);
    }
    ctx.fillStyle = 'rgba(74,122,88,0.55)';
    ctx.beginPath();
    ctx.moveTo(0, FIELD.waterY);
    ctx.quadraticCurveTo(120, 252, 300, 300);
    ctx.quadraticCurveTo(420, 326, 520, FIELD.waterY);
    ctx.closePath();
    ctx.fill();

    // ---- water: surface band + underwater cutaway ----
    const deep = ctx.createLinearGradient(0, FIELD.waterY, 0, FIELD.height);
    const dusk = state.hour > 17.6;
    deep.addColorStop(0, dusk ? '#2e6f8e' : '#3fa7c4');
    deep.addColorStop(0.35, dusk ? '#1d5270' : '#22779c');
    deep.addColorStop(1, dusk ? '#0d2c46' : '#123f63');
    ctx.fillStyle = deep;
    ctx.fillRect(0, FIELD.waterY, FIELD.sceneWidth, FIELD.height - FIELD.waterY);
    // light rays
    ctx.fillStyle = 'rgba(255,255,220,0.07)';
    for (let i = 0; i < 5; i += 1) {
      const rx = 360 + i * 118 + Math.sin(state.time * 0.4 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(rx, FIELD.waterY);
      ctx.lineTo(rx + 42, FIELD.waterY);
      ctx.lineTo(rx + 110, FIELD.seabedY);
      ctx.lineTo(rx + 30, FIELD.seabedY);
      ctx.closePath();
      ctx.fill();
    }
    // surface sparkle + wavelets
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i += 1) {
      const wx = ((i * 173 + state.time * (state.weather === 'breezy' ? 60 : 26)) % 900) - 10;
      const wy = FIELD.waterY + 4 + (i % 4) * 7;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 13, wy - 3.5, wx + 27, wy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0, FIELD.waterY - 2, FIELD.sceneWidth, 3);

    // seabed, rocks, kelp, coral
    ctx.fillStyle = dusk ? '#8a7350' : '#c2a878';
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    ctx.lineTo(0, FIELD.seabedY + 18);
    for (let x = 0; x <= FIELD.sceneWidth; x += 80) {
      ctx.quadraticCurveTo(x + 40, FIELD.seabedY - 6 + Math.sin(x * 0.05) * 7, x + 80, FIELD.seabedY + 14);
    }
    ctx.lineTo(FIELD.sceneWidth, FIELD.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6d7c84';
    for (const [rx, ry, rw] of [[352, 742, 66], [540, 756, 88], [726, 744, 74], [846, 758, 60], [440, 764, 52]]) {
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw / 2, rw / 4.4, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 11; i += 1) {
      const kx = 330 + i * 52 + (i % 3) * 9;
      const kh = 86 + (i % 4) * 26;
      const sway = Math.sin(state.time * 1.3 + i * 1.7) * 11;
      ctx.strokeStyle = i % 3 === 0 ? '#2e8b6e' : '#3aa655';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(kx, FIELD.seabedY + 16);
      ctx.quadraticCurveTo(kx + sway, FIELD.seabedY - kh * 0.55, kx + sway * 1.7, FIELD.seabedY - kh);
      ctx.stroke();
      ctx.fillStyle = '#57c785';
      ctx.beginPath();
      ctx.ellipse(kx + sway * 1.7, FIELD.seabedY - kh, 6, 11, sway * 0.03, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineCap = 'butt';
    for (const [cx, cy, col] of [[492, 742, '#ef8354'], [668, 752, '#e56b8c'], [806, 738, '#f2a65a']]) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 5;
      for (let b = -1; b <= 1; b += 1) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + 14);
        ctx.quadraticCurveTo(cx + b * 12, cy - 4, cx + b * 19, cy - 20 - Math.abs(b) * -4);
        ctx.stroke();
      }
    }

    // ambient fish + bubbles
    for (const a of state.ambient) {
      drawFish(a.x, a.y + Math.sin(a.phase) * 4, a.fish, 0.52, a.dir, 0, { wag: a.phase * 2.2, alpha: 0.82 });
    }
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    for (let i = 0; i < 18; i += 1) {
      const bx = 340 + ((i * 97) % 520);
      const by = FIELD.seabedY - ((state.time * (16 + (i % 5) * 5) + i * 61) % 380);
      ctx.beginPath();
      ctx.arc(bx + Math.sin(state.time * 2 + i) * 4, by, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }

    // bell buoy, bobbing right
    const buoyY = FIELD.waterY + Math.sin(state.time * 1.8) * 4;
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(806, buoyY + 16);
    ctx.lineTo(818, buoyY - 16);
    ctx.lineTo(830, buoyY + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath(); ctx.arc(818, buoyY - 22, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6d1f';
    ctx.fillRect(814, buoyY - 34, 8, 6);

    drawDock(state);
    drawAnglerAndLine(state, world);

    // ripples + splash particles
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    for (const r of state.ripples) {
      ctx.globalAlpha = Math.max(0, r.life) * 0.8;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(240,250,255,0.92)';
    for (const p of state.particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state.weather === 'rain') {
      ctx.strokeStyle = 'rgba(200,225,245,0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < 90; i += 1) {
        const rx = ((i * 67 + state.time * 260) % 920) - 20;
        const ry = ((i * 113 + state.time * 620) % 800);
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + 17);
      }
      ctx.stroke();
    }
    if (state.weather === 'fog') {
      ctx.fillStyle = 'rgba(235,242,244,0.34)';
      for (let i = 0; i < 4; i += 1) {
        const fy = 210 + i * 62 + Math.sin(state.time * 0.3 + i * 2) * 8;
        ctx.beginPath();
        ctx.ellipse(440 + Math.sin(state.time * 0.16 + i) * 60, fy, 520, 30, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawDock(state) {
    // posts
    ctx.fillStyle = '#5d4630';
    for (const px of [36, 150, 262]) ctx.fillRect(px, 322, 17, 190);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (const px of [36, 150, 262]) ctx.fillRect(px, FIELD.waterY, 17, 180);
    // planks
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i % 2 ? '#8a6a48' : '#96754f';
      ctx.fillRect(i * 40, 310, 38, 15);
    }
    ctx.fillStyle = '#6e5439';
    ctx.fillRect(0, 325, 320, 8);
    // lantern post
    ctx.fillStyle = '#4c3a28';
    ctx.fillRect(28, 196, 8, 116);
    ctx.fillRect(28, 196, 40, 7);
    const lampGlow = state.hour > 16.8 || state.weather === 'fog';
    if (lampGlow) {
      const g = ctx.createRadialGradient(62, 226, 3, 62, 226, 62);
      g.addColorStop(0, 'rgba(255,205,110,0.85)');
      g.addColorStop(1, 'rgba(255,205,110,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 164, 124, 124);
    }
    ctx.fillStyle = '#2e2a26';
    ctx.fillRect(52, 203, 20, 26);
    ctx.fillStyle = lampGlow ? '#ffd98a' : '#cfd8d2';
    ctx.fillRect(55, 207, 14, 18);
    // crate + bucket of catch + coiled rope + sign
    ctx.fillStyle = '#a97e50';
    ctx.fillRect(96, 268, 52, 44);
    ctx.strokeStyle = '#7d5a36';
    ctx.lineWidth = 3;
    ctx.strokeRect(96, 268, 52, 44);
    ctx.beginPath(); ctx.moveTo(96, 290); ctx.lineTo(148, 290); ctx.stroke();
    ctx.fillStyle = '#7d8a91';
    ctx.beginPath();
    ctx.moveTo(168, 284); ctx.lineTo(202, 284); ctx.lineTo(197, 312); ctx.lineTo(173, 312);
    ctx.closePath(); ctx.fill();
    if (state.creel.length > 0) {
      const top = state.creel[state.creel.length - 1];
      drawFish(185, 280, top.fish, 0.42, 1, -0.5, { wag: state.time * 6 });
    }
    ctx.strokeStyle = '#c9b18a';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(282, 304 - i * 4, 21 - i * 4, 7 - i, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#6e5439';
    ctx.fillRect(112, 206, 7, 64);
    ctx.fillStyle = '#8a6a48';
    roundRect(66, 168, 150, 42, 6);
    ctx.fill();
    text('BRINEBELL COVE', 141, 187, 16, '#fdf3d8', 'center', FONT, '700');
    text('est. whenever', 141, 204, 12, '#e8d9b8', 'center', FONT, 'italic');
  }

  function rodTip(state) {
    let bend = 0;
    if (state.phase === 'charging') bend = state.power * 34;
    if (state.phase === 'reeling' && state.hooked) bend = 14 + state.hooked.tension * 0.32;
    if (state.phase === 'caught') bend = 22;
    return { x: ANGLER.rodTipX - bend * 0.55, y: ANGLER.rodTipY + bend, bend };
  }

  function drawAnglerAndLine(state, world) {
    const tip = rodTip(state);
    const hand = { x: ANGLER.x + 34, y: ANGLER.dockY - 78 };
    const lean = state.phase === 'reeling' ? -7 : state.phase === 'charging' ? -state.power * 8 : 0;
    const ax = ANGLER.x + lean;
    const ay = ANGLER.dockY;
    // legs + boots
    ctx.strokeStyle = '#3d4a5a';
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax, ay - 52); ctx.lineTo(ax - 13, ay - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 4, ay - 52); ctx.lineTo(ax + 19, ay - 4); ctx.stroke();
    ctx.fillStyle = '#2b2118';
    ctx.fillRect(ax - 24, ay - 8, 24, 8);
    ctx.fillRect(ax + 10, ay - 8, 26, 8);
    // coat
    ctx.fillStyle = '#c8552e';
    ctx.beginPath();
    ctx.moveTo(ax - 19, ay - 48);
    ctx.quadraticCurveTo(ax - 23, ay - 104, ax - 6, ay - 118);
    ctx.quadraticCurveTo(ax + 18, ay - 122, ax + 22, ay - 100);
    ctx.quadraticCurveTo(ax + 24, ay - 66, ax + 19, ay - 48);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a8431f';
    ctx.fillRect(ax - 19, ay - 58, 40, 9);
    // scarf + head + sou'wester hat
    ctx.fillStyle = '#f2c94c';
    ctx.fillRect(ax - 11, ay - 126, 26, 11);
    ctx.beginPath();
    ctx.moveTo(ax - 8, ay - 116);
    ctx.quadraticCurveTo(ax - 26, ay - 96 + Math.sin(state.time * 3) * 3, ax - 20, ay - 82);
    ctx.lineTo(ax - 6, ay - 90);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f0c297';
    ctx.beginPath(); ctx.arc(ax + 3, ay - 140, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a4030';
    ctx.beginPath(); ctx.arc(ax + 9, ay - 133, 9, 0.2, 2.4); ctx.fill(); // beard
    ctx.fillStyle = '#14242e';
    ctx.beginPath(); ctx.arc(ax + 12, ay - 143, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8b93e';
    ctx.beginPath();
    ctx.ellipse(ax + 1, ay - 152, 27, 7, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ax + 1, ay - 152, 16, Math.PI, Math.PI * 2);
    ctx.fill();
    // arms to the rod handle
    ctx.strokeStyle = '#c8552e';
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(ax + 12, ay - 108); ctx.lineTo(hand.x, hand.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax + 8, ay - 96); ctx.lineTo(hand.x - 16, hand.y + 17); ctx.stroke();
    ctx.fillStyle = '#f0c297';
    ctx.beginPath(); ctx.arc(hand.x, hand.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = 'butt';
    // rod (curved by bend) + reel
    ctx.strokeStyle = '#6e4a2f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hand.x - 30, hand.y + 26);
    ctx.quadraticCurveTo((hand.x + tip.x) / 2, (hand.y + tip.y) / 2 - 16 + tip.bend * 0.5, tip.x, tip.y);
    ctx.stroke();
    ctx.fillStyle = '#39434c';
    ctx.beginPath(); ctx.arc(hand.x - 6, hand.y + 20, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c9d4da';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(hand.x - 6, hand.y + 20, 6, 0, Math.PI * 2); ctx.stroke();

    drawLineAndFish(state, world, tip);
  }

  function drawLineAndFish(state, world, tip) {
    const phase = state.phase;
    ctx.lineWidth = 2;
    if (phase === 'idle' || phase === 'charging') {
      const targetX = CAST.minX + (CAST.maxX - CAST.minX)
        * (phase === 'charging' ? Math.min(1, state.power * world.gearTier('rod').cast) : state.aim);
      // dashed preview arc + landing ring
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + targetX) / 2, tip.y - 150, targetX, FIELD.waterY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(targetX, FIELD.waterY + 3, 26 + Math.sin(state.time * 4) * 4, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      const deep = targetX > 700 ? 'deep water' : targetX > 560 ? 'mid water' : 'the shallows';
      text(deep, targetX, FIELD.waterY + 34, 15, '#eaf6ff', 'center', FONT_UI, '700');
      // line dangling from the tip with the bait on it
      ctx.strokeStyle = 'rgba(240,248,255,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(tip.x + 8, tip.y + 52, tip.x + 2, tip.y + 92);
      ctx.stroke();
      ctx.fillStyle = '#e56b8c';
      ctx.beginPath(); ctx.arc(tip.x + 2, tip.y + 96, 5, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (phase === 'casting' || phase === 'waiting' || phase === 'bite') {
      const b = state.bobber;
      ctx.strokeStyle = 'rgba(240,248,255,0.92)';
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) + 46, b.x, b.y);
      ctx.stroke();
      // bobber: red top, white bottom
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#d93b3b';
      ctx.beginPath(); ctx.arc(b.x, b.y, 9, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#333';
      ctx.fillRect(b.x - 1.5, b.y - 17, 3, 9);
      if (phase !== 'casting') {
        // the bait sinks below the bobber, fish shadows circle it
        ctx.strokeStyle = 'rgba(240,248,255,0.5)';
        ctx.beginPath();
        ctx.moveTo(b.x, b.y + 8);
        ctx.lineTo(b.x + Math.sin(state.time * 2) * 4, b.y + 58);
        ctx.stroke();
        ctx.fillStyle = '#e56b8c';
        ctx.beginPath(); ctx.arc(b.x + Math.sin(state.time * 2) * 4, b.y + 62, 4.5, 0, Math.PI * 2); ctx.fill();
        const shadowFish = FISH[2];
        drawFish(b.x + Math.cos(state.time * 0.9) * 74, b.y + 74 + Math.sin(state.time * 1.4) * 12,
          shadowFish, 0.62, Math.cos(state.time * 0.9) > 0 ? -1 : 1, 0,
          { wag: state.time * 7, alpha: 0.4, silhouette: true });
      }
      if (phase === 'bite') {
        const pop = 1 + Math.sin(state.time * 18) * 0.12;
        ctx.save();
        ctx.translate(b.x, b.y - 52);
        ctx.scale(pop, pop);
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#b8860b';
        ctx.lineWidth = 3;
        ctx.stroke();
        text('!', 0, 13, 36, '#7a4d00', 'center', FONT_UI, '900');
        ctx.restore();
      }
      return;
    }
    if (phase === 'reeling' && state.hooked) {
      const h = state.hooked;
      const hold = world.gearTier('line').hold;
      const danger = h.tension / hold;
      ctx.strokeStyle = danger > 0.82 ? '#ff5a4e' : danger > 0.6 ? '#ffb84d' : 'rgba(240,248,255,0.95)';
      ctx.lineWidth = danger > 0.82 ? 3 : 2.2;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      const sag = Math.max(0, 34 - h.tension * 0.3);
      ctx.quadraticCurveTo((tip.x + h.x) / 2, (tip.y + h.y) / 2 + sag, h.x + 40 * h.fish.size, h.y - 4);
      ctx.stroke();
      const angle = Math.sin(h.struggle * 2.6) * 0.34 + (h.surge ? h.dir * 0.22 : 0);
      drawFish(h.x, h.y, h.fish, 1.05, -1, angle, { wag: h.struggle * 5.2 });
      // species tag above the fish
      const label = `${h.fish.name} · ${h.kg.toFixed(2)} kg`;
      ctx.font = `800 16px ${FONT_UI}`;
      const w = ctx.measureText(label).width + 22;
      ctx.fillStyle = 'rgba(16,34,48,0.78)';
      roundRect(h.x - w / 2, h.y - 74 * h.fish.size, w, 30, 9);
      ctx.fill();
      text(label, h.x, h.y - 74 * h.fish.size + 21, 16, RARITY[h.fish.rarity].color, 'center', FONT_UI, '800');
      return;
    }
    if (phase === 'caught' && state.lastCatch) {
      const c = state.lastCatch;
      const swing = Math.sin(state.time * 2.6) * 0.16;
      const fx = 428 + Math.sin(state.time * 2.6) * 14;
      const fy = 292;
      ctx.strokeStyle = 'rgba(240,248,255,0.95)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + fx) / 2, tip.y + 30, fx + 30, fy - 26);
      ctx.stroke();
      drawFish(fx, fy, c.fish, 1.0, -1, -0.85 + swing, { wag: state.time * 11 });
      drawCatchCard(state, c);
      return;
    }
    if (phase === 'settled' && state.settlement && state.settlement.best) {
      // The day's best fish hangs from the line beside the settlement board.
      const c = state.settlement.best;
      const fx = 738;
      const fy = 398 + Math.sin(state.time * 1.8) * 7;
      ctx.strokeStyle = 'rgba(240,248,255,0.95)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(560, 210, fx + 34, fy - 34);
      ctx.stroke();
      drawFish(fx, fy, c.fish, 1.12, -1, (c.fish.ray ? -0.3 : -0.8) + Math.sin(state.time * 2.2) * 0.12, { wag: state.time * 8 });
      return;
    }
    // escaped / snapped / settled without a catch: line recoils to the dock
    ctx.strokeStyle = 'rgba(240,248,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 46, tip.y + 66, tip.x + 18, tip.y + 118);
    ctx.stroke();
    if (phase === 'snapped') {
      ctx.strokeStyle = '#ff5a4e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(tip.x + 18, tip.y + 118);
      ctx.lineTo(tip.x + 30, tip.y + 132);
      ctx.moveTo(tip.x + 30, tip.y + 118);
      ctx.lineTo(tip.x + 18, tip.y + 132);
      ctx.stroke();
    }
  }

  function drawCatchCard(state, c) {
    const x = 478;
    const y = 196;
    ctx.fillStyle = 'rgba(253,246,227,0.97)';
    roundRect(x, y, 308, 128, 14);
    ctx.fill();
    ctx.strokeStyle = RARITY[c.fish.rarity].color;
    ctx.lineWidth = 4;
    ctx.stroke();
    const isNew = state.dex[c.fish.id] && state.dex[c.fish.id].count === 1;
    text(isNew ? '★ NEW SPECIES! ★' : 'CAUGHT!', x + 154, y + 34, 21, '#8a5a1d', 'center', FONT, '700');
    drawFish(x + 62, y + 78, c.fish, 0.72, 1, 0, { wag: state.time * 8 });
    text(c.fish.name, x + 118, y + 70, 24, '#243b47', 'left', FONT, '700');
    text(`${c.kg.toFixed(2)} kg · ${c.value} coins`, x + 118, y + 98, 19, '#5a6b5e', 'left', FONT_UI, '700');
    text('★'.repeat(RARITY[c.fish.rarity].stars) + ' ' + RARITY[c.fish.rarity].label,
      x + 118, y + 120, 15, '#b8860b', 'left', FONT_UI, '800');
  }

  function drawHud(state, world, screen) {
    pill(16, 14, 128, '🪙 COINS', String(state.coins), '#ffd94d');
    pill(156, 14, 148, '🎣 CAUGHT TODAY', `${state.dayCatch} fish`, '#a8f0e0');
    pill(316, 14, 150, '🧺 CREEL VALUE', `${world.creelValue()} coins`, '#f6c177');
    const w = WEATHER[state.weather];
    pill(478, 14, 196, `${w.icon} DAY ${state.day} · ${w.label.toUpperCase()}`,
      `${clockLabel(state.hour)}${state.hour >= 17.6 ? ' · dusk' : ''}`, '#eaf6ff');
    pill(686, 14, 178, '🏆 DAY WORTH', `${state.dayValue} coins`, '#ffd94d');
    // gear strip
    ctx.fillStyle = 'rgba(16,34,48,0.6)';
    roundRect(16, 66, 560, 32, 10);
    ctx.fill();
    text(`🎣 ${world.gearTier('rod').name}   🪱 ${world.gearTier('bait').name}   🧵 ${world.gearTier('line').name}`,
      30, 88, 16, '#dceef2', 'left', FONT_UI, '700');
    // next quest chip
    const q = state.quests.find((item) => !item.done);
    if (q && screen === SCREEN_PLAY) {
      ctx.fillStyle = 'rgba(16,34,48,0.6)';
      roundRect(588, 66, 276, 32, 10);
      ctx.fill();
      text(`📌 ${q.text} (${world.questProgress(q)}/${q.target})`, 600, 88, 15, '#ffe9a8', 'left', FONT_UI, '700');
    }
    drawPrompt(state, screen);
    if (state.toast && state.toastTimer > 0 && screen === SCREEN_PLAY) {
      const alpha = Math.min(1, state.toastTimer);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(16,34,48,0.85)';
      roundRect(240, 112, 400, state.toast.sub ? 62 : 42, 13);
      ctx.fill();
      text(state.toast.text, 440, 140, 20, '#fff3d6', 'center', FONT_UI, '800');
      if (state.toast.sub) text(state.toast.sub, 440, 164, 15, '#b9d4de', 'center');
      ctx.globalAlpha = 1;
    }
  }

  function drawPrompt(state, screen) {
    let msg = '';
    if (screen === SCREEN_TITLE) msg = 'Press Enter or click to start the day';
    else if (screen === SCREEN_SETTLED) msg = 'Enter — start the next day';
    else if (screen === SCREEN_PAUSED) msg = 'P — back to fishing';
    else if (state.phase === 'idle') msg = 'Hold SPACE / mouse to charge your cast · A/D aim · B shop · L log · Q quests';
    else if (state.phase === 'charging') msg = 'Release to cast! Far casts reach deep-water fish';
    else if (state.phase === 'casting') msg = '…';
    else if (state.phase === 'waiting') msg = 'Wait for the ! — then strike with SPACE. A/D jiggles the lure';
    else if (state.phase === 'bite') msg = 'STRIKE! Press SPACE now!';
    else if (state.phase === 'reeling') msg = 'Hold SPACE to reel · release when tension climbs · lean A/D against surges';
    else if (state.phase === 'caught') msg = 'Into the creel it goes…';
    else if (state.phase === 'escaped' || state.phase === 'snapped') msg = 'Shake it off — cast again';
    ctx.fillStyle = 'rgba(10,26,38,0.78)';
    roundRect(16, 748, 848, 40, 12);
    ctx.fill();
    text(msg, 440, 774, 17.5, '#eaf6ff', 'center', FONT_UI, '700');
  }

  function drawMeters(state, world) {
    if (state.phase === 'charging') {
      const x = 330;
      const y = 560;
      ctx.fillStyle = 'rgba(16,34,48,0.8)';
      roundRect(x, y, 360, 58, 13);
      ctx.fill();
      text('CAST POWER', x + 18, y + 24, 15, '#b9d4de', 'left', FONT_UI, '800');
      ctx.fillStyle = '#243b47';
      roundRect(x + 18, y + 32, 324, 15, 7);
      ctx.fill();
      const grad = ctx.createLinearGradient(x, 0, x + 360, 0);
      grad.addColorStop(0, '#57c785');
      grad.addColorStop(0.7, '#ffd94d');
      grad.addColorStop(1, '#ff7a4d');
      ctx.fillStyle = grad;
      roundRect(x + 18, y + 32, 324 * state.power, 15, 7);
      ctx.fill();
    }
    if (state.phase === 'reeling' && state.hooked) {
      const h = state.hooked;
      const hold = world.gearTier('line').hold;
      const x = 238;
      const y = 636;
      const w = 520;
      ctx.fillStyle = 'rgba(16,34,48,0.85)';
      roundRect(x, y, w, 100, 14);
      ctx.fill();
      text('LINE TENSION', x + 18, y + 26, 15, '#b9d4de', 'left', FONT_UI, '800');
      text(h.surge ? `⚠ SURGE — lean ${h.dir > 0 ? '◀ A' : 'D ▶'}!` : 'steady…',
        x + w - 18, y + 26, 16, h.surge ? '#ff9d8a' : '#8fb8a8', 'right', FONT_UI, '800');
      // tension track with green / amber / red zones scaled to the line's hold
      const tx = x + 18;
      const tw = w - 36;
      const zones = [[0, 0.55, '#3fae6a'], [0.55, 0.8, '#e8b93e'], [0.8, 1, '#d93b3b']];
      for (const [a, b, col] of zones) {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.4;
        ctx.fillRect(tx + tw * a, y + 36, tw * (b - a), 17);
      }
      ctx.globalAlpha = 1;
      const frac = Math.min(1, h.tension / hold);
      ctx.fillStyle = frac > 0.8 ? '#ff5a4e' : frac > 0.55 ? '#ffd94d' : '#7be495';
      roundRect(tx, y + 36, tw * frac, 17, 6);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(tx + tw * frac - 2, y + 32, 4, 25);
      text(`snaps at ${hold}`, tx + tw, y + 68, 12.5, '#8fb8c4', 'right');
      // reel progress
      text('REEL IN', x + 18, y + 84, 14, '#b9d4de', 'left', FONT_UI, '800');
      ctx.fillStyle = '#243b47';
      roundRect(x + 96, y + 70, tw - 78, 15, 7);
      ctx.fill();
      ctx.fillStyle = '#4fc3f7';
      roundRect(x + 96, y + 70, (tw - 78) * h.progress, 15, 7);
      ctx.fill();
      text(`${Math.round(h.progress * 100)}%`, x + w - 18, y + 84, 15, '#eaf6ff', 'right', FONT_UI, '800');
    }
  }

  // ---- the harbour ledger panel ----
  function drawPanel(state, world) {
    const x = PANEL.x;
    const wood = ctx.createLinearGradient(x, 0, x + PANEL.width, 0);
    wood.addColorStop(0, '#5d4630');
    wood.addColorStop(0.08, '#6e5439');
    wood.addColorStop(1, '#5d4630');
    ctx.fillStyle = wood;
    ctx.fillRect(x, 0, PANEL.width, FIELD.height);
    ctx.fillStyle = '#fdf6e3';
    roundRect(x + 12, 12, PANEL.width - 24, FIELD.height - 24, 16);
    ctx.fill();
    text('Harbour Ledger', x + 200, 50, 30, '#5d4630', 'center', FONT, '700');
    text(`Day ${state.day} · ${clockLabel(state.hour)} · ${WEATHER[state.weather].icon} ${WEATHER[state.weather].label}`,
      x + 200, 76, 16, '#8a6a48', 'center', FONT_UI, '700');
    // what the day is worth, always on show
    ctx.fillStyle = '#f3e5c3';
    roundRect(x + 24, 86, PANEL.width - 48, 26, 8);
    ctx.fill();
    text(`Today: ${state.dayCatch} caught · worth ${state.dayValue} coins · creel ${world.creelValue()}`,
      x + 200, 104, 15.5, '#6e4a1d', 'center', FONT_UI, '800');
    for (const tab of UI.tabs) {
      const active = state.panel === tab.id;
      ctx.fillStyle = active ? '#2e6f8e' : '#e4d5b5';
      roundRect(tab.x, tab.y, tab.w, tab.h, 10);
      ctx.fill();
      text(tab.label, tab.x + tab.w / 2, tab.y + 25, 17, active ? '#fff' : '#6e5439', 'center', FONT_UI, '800');
    }
    if (state.panel === 'log') drawLog(state, world);
    else if (state.panel === 'shop') drawShop(state, world);
    else drawQuests(state, world);
    // sell + end day
    const sell = UI.sellButton;
    const value = world.creelValue();
    ctx.fillStyle = value > 0 ? '#3fae6a' : '#b9c4bb';
    roundRect(sell.x, sell.y, sell.w, sell.h, 12);
    ctx.fill();
    text(value > 0 ? `Sell creel — ${value} coins  [S]` : 'Creel empty — go catch something',
      sell.x + sell.w / 2, sell.y + 34, 19, '#fff', 'center', FONT_UI, '800');
    const end = UI.endDayButton;
    ctx.fillStyle = '#e4d5b5';
    roundRect(end.x, end.y, end.w, end.h, 10);
    ctx.fill();
    text('End the day & settle up  [N]', end.x + end.w / 2, end.y + 23, 15, '#6e5439', 'center', FONT_UI, '700');
  }

  function drawLog(state, world) {
    const x = PANEL.x;
    text('Recent catches', x + 28, 188, 19, '#5d4630', 'left', FONT, '700');
    const recent = state.log.slice(0, 5);
    if (recent.length === 0) {
      text('Nothing yet — the cove is waiting.', x + 28, 220, 16, '#8a7a5e');
    }
    recent.forEach((c, i) => {
      const y = 216 + i * 40;
      ctx.fillStyle = i % 2 ? '#f7efdb' : '#fffdf4';
      roundRect(x + 24, y - 24, PANEL.width - 48, 36, 8);
      ctx.fill();
      drawFish(x + 58, y - 6, c.fish, 0.4, 1, 0, { wag: state.time * 5 + i });
      text(c.fish.name, x + 98, y - 1, 16.5, '#243b47', 'left', FONT_UI, '700');
      text(`${c.kg.toFixed(2)} kg`, x + PANEL.width - 88, y - 1, 15, '#8a7a5e', 'right');
      text(`${c.value}c`, x + PANEL.width - 36, y - 1, 16.5, '#b8860b', 'right', FONT_UI, '800');
    });
    const dexY = 216 + 5 * 40 + 14;
    const seen = FISH.filter((f) => state.dex[f.id]).length;
    text(`Species log — ${seen}/${FISH.length} discovered`, x + 28, dexY, 19, '#5d4630', 'left', FONT, '700');
    FISH.forEach((f, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const cx = x + 24 + col * 120;
      const cy = dexY + 12 + row * 62;
      const entry = state.dex[f.id];
      ctx.fillStyle = entry ? '#fffdf4' : '#eee3cb';
      roundRect(cx, cy, 112, 54, 9);
      ctx.fill();
      ctx.strokeStyle = entry ? RARITY[f.rarity].color : '#d8c9a3';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawFish(cx + 56, cy + 22, f, 0.38, 1, 0, { wag: state.time * 4 + i, silhouette: !entry, alpha: entry ? 1 : 0.55 });
      text(entry ? f.name : '???', cx + 56, cy + 48, 11.5, entry ? '#243b47' : '#a08c66', 'center', FONT_UI, '700');
      if (entry) text(`×${entry.count}`, cx + 104, cy + 15, 12, '#b8860b', 'right', FONT_UI, '800');
    });
  }

  function drawShop(state, world) {
    const x = PANEL.x;
    text('Tackle shop — click a card or press 1/2/3', x + 28, 188, 16.5, '#5d4630', 'left', FONT, '700');
    GEAR_KEYS.forEach((key, i) => {
      const row = UI.shopRows[i];
      const track = GEAR[key];
      const cur = world.gearTier(key);
      const next = world.nextTier(key);
      const afford = next && state.coins >= next.price;
      ctx.fillStyle = '#fffdf4';
      roundRect(row.x, row.y, row.w, row.h, 13);
      ctx.fill();
      ctx.strokeStyle = afford ? '#3fae6a' : '#d8c9a3';
      ctx.lineWidth = afford ? 3 : 2;
      ctx.stroke();
      text(`${track.icon} ${track.label}`, row.x + 18, row.y + 32, 21, '#243b47', 'left', FONT, '700');
      text(`[${i + 1}]`, row.x + row.w - 18, row.y + 32, 15, '#a08c66', 'right', FONT_UI, '800');
      // tier pips
      for (let t = 0; t < 4; t += 1) {
        ctx.fillStyle = t <= state.gear[key] ? '#e8b93e' : '#e4d5b5';
        ctx.beginPath();
        ctx.arc(row.x + 26 + t * 22, row.y + 52, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      text(cur.name, row.x + 122, row.y + 58, 16, '#5a6b5e', 'left', FONT_UI, '700');
      text(track.blurb, row.x + 18, row.y + 84, 14.5, '#8a7a5e');
      if (next) {
        ctx.fillStyle = afford ? '#3fae6a' : '#c9bfa5';
        roundRect(row.x + 18, row.y + 94, row.w - 36, 30, 9);
        ctx.fill();
        text(`Upgrade to ${next.name} — ${next.price} coins`, row.x + row.w / 2, row.y + 115, 16, '#fff', 'center', FONT_UI, '800');
      } else {
        text('★ Fully upgraded ★', row.x + row.w / 2, row.y + 114, 16, '#b8860b', 'center', FONT_UI, '800');
      }
    });
    text(`Your purse: ${state.coins} coins. Sell the creel below,`, x + 28, 668, 15, '#8a7a5e');
    text('then come back for better tackle.', x + 28, 690, 15, '#8a7a5e');
  }

  function drawQuests(state, world) {
    const x = PANEL.x;
    text("Today's quests", x + 28, 188, 19, '#5d4630', 'left', FONT, '700');
    state.quests.forEach((q, i) => {
      const y = 204 + i * 104;
      const progress = world.questProgress(q);
      ctx.fillStyle = q.done ? '#e6f4e4' : '#fffdf4';
      roundRect(x + 24, y, PANEL.width - 48, 92, 12);
      ctx.fill();
      ctx.strokeStyle = q.done ? '#3fae6a' : '#d8c9a3';
      ctx.lineWidth = 2;
      ctx.stroke();
      text(q.done ? '✓ ' + q.text : q.text, x + 42, y + 32, 17.5, '#243b47', 'left', FONT_UI, '700');
      text(`reward ${q.reward}c`, x + PANEL.width - 42, y + 32, 15, '#b8860b', 'right', FONT_UI, '800');
      ctx.fillStyle = '#e4d5b5';
      roundRect(x + 42, y + 48, PANEL.width - 120, 15, 7);
      ctx.fill();
      ctx.fillStyle = q.done ? '#3fae6a' : '#4fc3f7';
      roundRect(x + 42, y + 48, (PANEL.width - 120) * Math.min(1, progress / q.target), 15, 7);
      ctx.fill();
      text(`${progress}/${q.target}`, x + PANEL.width - 42, y + 62, 15, '#5a6b5e', 'right', FONT_UI, '700');
    });
    text('Quests refresh each morning and pay out', x + 28, 548, 15, '#8a7a5e');
    text('the moment you finish them.', x + 28, 570, 15, '#8a7a5e');
    text('Weather & dusk change what bites:', x + 28, 612, 16, '#5d4630', 'left', FONT, '700');
    const notes = ['🌧 Rain wakes the eels', '🌫 Fog brings the Moonpale Ray', '☀ Sun draws Amber Koi up', '🌇 Dusk stirs Glowbellies'];
    notes.forEach((n, i) => text(n, x + 28, 640 + i * 24, 15, '#5a6b5e'));
  }

  function drawTitle(state, world, bestDay) {
    ctx.fillStyle = 'rgba(13,32,46,0.66)';
    roundRect(30, 104, 486, 456, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,77,0.6)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    text('Brinebell Cove', 273, 184, 52, '#fdf3d8', 'center', FONT, '700');
    text('one angler, one dock, one long day', 273, 218, 19, '#a8d8e8', 'center', FONT, 'italic');
    const lines = [
      'Hold SPACE to charge, release to cast.',
      'Far casts reach the deep-water fish.',
      'Strike with SPACE the moment you see the !',
      'Hold to reel — but mind the tension,',
      'and lean A / D against a surging fish.',
      'Sell the creel, upgrade your tackle,',
      'and fill the species log before dusk.',
    ];
    lines.forEach((line, i) => text(line, 273, 272 + i * 31, 19.5, '#eaf6ff', 'center'));
    const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
    ctx.globalAlpha = pulse;
    text('Press Enter or click to start Day 1', 273, 516, 23, '#ffd94d', 'center', FONT_UI, '800');
    ctx.globalAlpha = 1;
    if (bestDay > 0) text(`Best day so far: ${bestDay} coins of fish`, 273, 544, 16, '#b9d4de', 'center');
    void world;
  }

  function drawSettlement(state) {
    const s = state.settlement;
    if (!s) return;
    ctx.fillStyle = 'rgba(253,246,227,0.97)';
    roundRect(34, 108, 566, 606, 20);
    ctx.fill();
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    text(`Day ${s.day} — Settlement`, 317, 168, 38, '#5d4630', 'center', FONT, '700');
    text('The harbour bell tolls. Here is what the day was worth:', 317, 198, 16.5, '#8a6a48', 'center', FONT, 'italic');
    const rows = [
      ['Fish caught', `${s.caught}`],
      ['Total weight', `${s.kg.toFixed(1)} kg`],
      ['Species landed', `${s.species}`],
      ['Catch value', `${s.value} coins`],
      ['Sold at the dock', `+${s.soldValue} coins`],
      ['Quest rewards', `+${s.questBonus} coins`],
      ['Purse now', `${s.coins} coins`],
    ];
    rows.forEach(([label, value], i) => {
      const y = 244 + i * 40;
      if (i % 2 === 0) {
        ctx.fillStyle = '#f7efdb';
        roundRect(66, y - 26, 502, 36, 8);
        ctx.fill();
      }
      text(label, 86, y, 19, '#5a6b5e');
      text(value, 548, y, 20, '#243b47', 'right', FONT_UI, '800');
    });
    if (s.best) {
      text('Best catch of the day', 86, 556, 18, '#5d4630', 'left', FONT, '700');
      drawFish(142, 596, s.best.fish, 0.66, 1, 0, { wag: state.time * 7 });
      text(`${s.best.fish.name}`, 216, 592, 23, '#243b47', 'left', FONT, '700');
      text(`${s.best.kg.toFixed(2)} kg · ${s.best.value} coins · ${'★'.repeat(RARITY[s.best.fish.rarity].stars)}`,
        216, 620, 17, '#b8860b', 'left', FONT_UI, '700');
    } else {
      text('No fish today. The cove keeps its secrets…', 317, 596, 18, '#8a7a5e', 'center', FONT, 'italic');
    }
    const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
    ctx.globalAlpha = pulse;
    text(`Press Enter for Day ${s.day + 1}`, 317, 682, 23, '#2e6f8e', 'center', FONT_UI, '800');
    ctx.globalAlpha = 1;
  }

  function drawOverlayPanel(title, lines) {
    ctx.fillStyle = 'rgba(13,32,46,0.72)';
    roundRect(190, 170, 500, 110 + lines.length * 34, 18);
    ctx.fill();
    text(title, 440, 232, 36, '#fdf3d8', 'center', FONT, '700');
    lines.forEach((line, i) => text(line, 440, 278 + i * 34, 19, '#eaf6ff', 'center'));
  }

  function draw(state, screen, world, bestDay = 0) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#10222e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawScene(state, world);
    drawPanel(state, world);
    drawHud(state, world, screen);
    drawMeters(state, world);
    if (screen === SCREEN_TITLE) drawTitle(state, world, bestDay);
    else if (screen === SCREEN_SETTLED) drawSettlement(state);
    else if (screen === SCREEN_PAUSED) {
      drawOverlayPanel('Paused', ['The tide waits for no one — except you.', 'P or Esc to keep fishing.']);
    } else if (screen === SCREEN_HELP) {
      drawOverlayPanel('How to fish', [
        'Hold SPACE / mouse — charge the cast',
        'A / D — aim, jiggle, lean against surges',
        'SPACE on the ! — strike!',
        'Hold SPACE — reel · release to cool tension',
        'B shop · L log · Q quests · S sell',
        'N end day · M mute · P pause · H help',
      ]);
    }
  }

  return { draw, toLogical };
}
