// Every screen the player sees, drawn on the canvas: title, car select, track select,
// garage (40 upgrades), codex (12 rivals + counters), the race HUD and results.
// One visual language everywhere: dark panels, cyan accents, gold for the player.
// Buttons are registered as rects so the boot loop can hit-test clicks.
import { PALETTE, STAT_BANNER, VIEW } from './config.js';
import { CARS } from './data-cars.js';
import { RIVALS } from './data-rivals.js';
import { TRACKS } from './data-tracks.js';
import { weatherById } from './data-weathers.js';
import { UPGRADE_CATEGORIES, UPGRADES } from './data-upgrades.js';
import { FEATS } from './race.js';

let buttons = [];
export function getButtons() {
  return buttons;
}

function text(ctx, value, x, y, size, color, align = 'left', weight = '') {
  ctx.font = `${weight ? `${weight} ` : ''}${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function panel(ctx, x, y, w, h, fill = PALETTE.panel) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function button(ctx, id, label, x, y, w, h, opts = {}) {
  const active = !!opts.active;
  ctx.fillStyle = active ? PALETTE.accent : opts.fill || '#1d2a44';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = active ? '#ffffff' : PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  text(ctx, label, x + w / 2, y + h / 2 + (opts.size || 20) * 0.36, opts.size || 20,
    active ? '#06222b' : opts.color || PALETTE.text, 'center', 'bold');
  buttons.push({ id, x, y, w, h, action: opts.action || id });
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = '#0a0f1c';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = 'rgba(242,245,250,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (label) text(ctx, label, x + 6, y + h - 5, 12, PALETTE.text, 'left', 'bold');
}

function banner(ctx) {
  ctx.fillStyle = '#0a0f1c';
  ctx.fillRect(0, 0, VIEW.width, 30);
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(0, 30, VIEW.width, 2);
  text(ctx, `SLIPSTREAM GP  ·  ${STAT_BANNER}`, VIEW.width / 2, 21, 15, PALETTE.accent, 'center', 'bold');
}

function footer(ctx, left, right) {
  text(ctx, left, 24, VIEW.height - 16, 15, PALETTE.muted);
  if (right) text(ctx, right, VIEW.width - 24, VIEW.height - 16, 15, PALETTE.muted, 'right');
}

function drawTitle(ctx, ui) {
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Speed lines.
  ctx.strokeStyle = 'rgba(0,229,255,0.14)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const y = 120 + i * 74;
    ctx.beginPath();
    ctx.moveTo(60, y);
    ctx.lineTo(220 + i * 40, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(VIEW.width - 60, y);
    ctx.lineTo(VIEW.width - 220 - i * 40, y);
    ctx.stroke();
  }
  banner(ctx);
  text(ctx, 'SLIPSTREAM', VIEW.width / 2, 150, 84, PALETTE.text, 'center', 'bold');
  text(ctx, 'GP', VIEW.width / 2, 225, 84, PALETTE.accent, 'center', 'bold');
  text(ctx, 'Draft the rival ahead. Charge BOOST. Spend it on the straight.',
    VIEW.width / 2, 268, 22, PALETTE.muted, 'center');
  text(ctx, 'Every boost burns GRIP. Pit for fresh tires — or nurse it home.',
    VIEW.width / 2, 296, 22, PALETTE.muted, 'center');
  const bw = 300;
  const bx = VIEW.width / 2 - bw / 2;
  button(ctx, 'mode-sprint', 'SPRINT — 3 LAPS', bx, 340, bw, 56, { action: 'mode:sprint', size: 22 });
  button(ctx, 'mode-gp', 'GRAND PRIX — 3 RACES', bx, 408, bw, 56, { action: 'mode:gp', size: 22 });
  button(ctx, 'mode-time', 'TIME TRIAL — SOLO', bx, 476, bw, 56, { action: 'mode:time', size: 22 });
  button(ctx, 'garage', 'GARAGE — 40 UPGRADES', bx, 556, bw, 48, { action: 'screen:garage', size: 19 });
  button(ctx, 'codex', 'CODEX — 12 RIVALS', bx, 614, bw, 48, { action: 'screen:codex', size: 19 });
  text(ctx, `CREDITS ${ui.save.credits}  ·  FEATS ${ui.save.feats.length}/10  ·  BEST LAP ${ui.save.bestLap ? `${ui.save.bestLap.toFixed(1)}s` : '—'}`,
    VIEW.width / 2, 700, 18, PALETTE.gold, 'center', 'bold');
  footer(ctx, 'Arrows / WASD drive · SHIFT boost · P pit · G garage · C codex',
    'v2 · built for make.fun');
}

function drawCarSelect(ctx, ui) {
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  banner(ctx);
  text(ctx, 'PICK YOUR CAR', 90, 92, 40, PALETTE.text, 'left', 'bold');
  text(ctx, '8 cars — top speed vs grip vs boost. No wrong answer, only tradeoffs.',
    90, 122, 18, PALETTE.muted, 'left');
  const cw = 270;
  const ch = 160;
  for (let i = 0; i < CARS.length; i += 1) {
    const car = CARS[i];
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 90 + col * (cw + 20);
    const y = 190 + row * (ch + 24);
    const sel = ui.carIndex === i;
    panel(ctx, x, y, cw, ch, sel ? '#1a2c4a' : PALETTE.panel);
    if (sel) {
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
    }
    // Car silhouette.
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.ellipse(x + 60, y + 44, 34, 12, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.beginPath();
    ctx.ellipse(x + 56, y + 42, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, car.name, x + 108, y + 40, 24, PALETTE.text, 'left', 'bold');
    text(ctx, car.blurb, x + 16, y + 78, 14, PALETTE.muted, 'left');
    text(ctx, 'TOP', x + 16, y + 108, 13, PALETTE.muted, 'left', 'bold');
    bar(ctx, x + 62, y + 96, 120, 13, (car.topSpeed - 290) / 60, PALETTE.accent);
    text(ctx, 'GRIP', x + 16, y + 132, 13, PALETTE.muted, 'left', 'bold');
    bar(ctx, x + 62, y + 120, 120, 13, (car.grip - 80) / 40, PALETTE.grip);
    text(ctx, `BOOST x${car.boostPower.toFixed(2)}`, x + 200, y + 108, 13, PALETTE.boost, 'left', 'bold');
    buttons.push({ id: `car:${i}`, x, y, w: cw, h: ch, action: `car:${i}` });
  }
  button(ctx, 'to-track', 'NEXT: PICK A TRACK →', VIEW.width / 2 - 160, 620, 320, 54,
    { action: 'screen:track', size: 21 });
  footer(ctx, 'Click a car, or use ← → then Enter', 'Esc: back to title');
}

function drawTrackSelect(ctx, ui) {
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  banner(ctx);
  text(ctx, 'PICK YOUR TRACK', 90, 92, 40, PALETTE.text, 'left', 'bold');
  text(ctx, '6 tracks — each with its own weather, grip and best lap.',
    90, 122, 18, PALETTE.muted, 'left');
  const cw = 360;
  const ch = 200;
  for (let i = 0; i < TRACKS.length; i += 1) {
    const track = TRACKS[i];
    const weather = weatherById(track.weather);
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 90 + col * (cw + 20);
    const y = 160 + row * (ch + 22);
    const sel = ui.trackIndex === i;
    panel(ctx, x, y, cw, ch, sel ? '#1a2c4a' : PALETTE.panel);
    if (sel) {
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
    }
    text(ctx, track.name, x + 18, y + 40, 26, PALETTE.text, 'left', 'bold');
    text(ctx, track.desc, x + 18, y + 70, 15, PALETTE.muted, 'left');
    text(ctx, `WEATHER ${weather.name} — ${weather.desc}`, x + 18, y + 100, 14,
      weather.id === 'storm' ? PALETTE.danger : PALETTE.accent, 'left', 'bold');
    text(ctx, `GRIP x${(track.grip * weather.gripMul).toFixed(2)}`, x + 18, y + 128, 15, PALETTE.text, 'left');
    text(ctx, `BEST LAP ${track.bestLap.toFixed(1)}s`, x + 18, y + 154, 15, PALETTE.gold, 'left', 'bold');
    text(ctx, `${track.laps} LAPS`, x + cw - 18, y + 154, 15, PALETTE.text, 'right', 'bold');
    buttons.push({ id: `track:${i}`, x, y, w: cw, h: ch, action: `track:${i}` });
  }
  button(ctx, 'start-race', 'START RACE', 540, 660, 200, 56, { action: 'start', size: 24, fill: '#0a5f73' });
  footer(ctx, `${CARS[ui.carIndex].name} · ${ui.mode === 'gp' ? 'GRAND PRIX' : ui.mode === 'time' ? 'TIME TRIAL' : 'SPRINT'} · ${ui.save.credits} cr`,
    'Esc: back to cars');
}

function drawGarage(ctx, ui) {
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  banner(ctx);
  text(ctx, 'GARAGE', 90, 92, 40, PALETTE.text, 'left', 'bold');
  text(ctx, `40 upgrades — ${ui.save.credits} credits. Owned parts stay on the car for every race.`,
    90, 122, 18, PALETTE.muted, 'left');
  const colW = 280;
  const rowH = 46;
  for (let c = 0; c < UPGRADE_CATEGORIES.length; c += 1) {
    const cat = UPGRADE_CATEGORIES[c];
    const x = 60 + c * (colW + 20);
    text(ctx, `${cat.name} — ${cat.note}`, x, 168, 16, PALETTE.accent, 'left', 'bold');
    const ups = UPGRADES.filter((u) => u.cat === cat.id);
    for (let i = 0; i < ups.length; i += 1) {
      const up = ups[i];
      const y = 182 + i * rowH;
      const owned = ui.save.owned.includes(up.id);
      const afford = ui.save.credits >= up.cost;
      panel(ctx, x, y, colW, rowH - 8, owned ? '#173a2a' : PALETTE.panel);
      text(ctx, `${owned ? '✓ ' : ''}${up.name}`, x + 10, y + 20, 15, owned ? PALETTE.grip : PALETTE.text, 'left', 'bold');
      text(ctx, `${up.cost} cr`, x + colW - 10, y + 20, 15, owned ? PALETTE.grip : afford ? PALETTE.gold : PALETTE.danger, 'right', 'bold');
      const e = up.effect;
      const bits = [];
      if (e.top) bits.push(`+${e.top} top`);
      if (e.accel) bits.push(`+${e.accel} acc`);
      if (e.grip) bits.push(`+${e.grip} grip`);
      if (e.boost) bits.push(`+${Math.round(e.boost * 100)}% boost`);
      text(ctx, bits.join(' · '), x + 10, y + 34, 12, PALETTE.muted, 'left');
      if (!owned) buttons.push({ id: `buy:${up.id}`, x, y, w: colW, h: rowH - 8, action: `buy:${up.id}` });
    }
  }
  button(ctx, 'garage-back', '← BACK TO TITLE', 60, 700, 220, 44, { action: 'screen:title', size: 17 });
  footer(ctx, 'Click a part to buy it. Upgrades apply to your car immediately.',
    `${ui.save.owned.length}/40 owned`);
}

function drawCodex(ctx, ui) {
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  banner(ctx);
  text(ctx, 'RIVAL CODEX', 90, 92, 40, PALETTE.text, 'left', 'bold');
  text(ctx, '12 rivals — every one has a style, and one counter that beats them.',
    90, 122, 18, PALETTE.muted, 'left');
  const colW = 560;
  const rowH = 92;
  for (let i = 0; i < RIVALS.length; i += 1) {
    const rival = RIVALS[i];
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 70 + col * (colW + 20);
    const y = 150 + row * rowH;
    panel(ctx, x, y, colW, rowH - 12);
    ctx.fillStyle = rival.color;
    ctx.beginPath();
    ctx.arc(x + 34, y + 30, 16, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, rival.name, x + 60, y + 30, 20, PALETTE.text, 'left', 'bold');
    text(ctx, rival.style, x + 60, y + 52, 14, PALETTE.muted, 'left');
    text(ctx, `SKILL ${Math.round(rival.skill * 100)}`, x + colW - 16, y + 30, 14, PALETTE.text, 'right', 'bold');
    text(ctx, `COUNTER: ${rival.counter}`, x + 16, y + 72, 14, PALETTE.accent, 'left');
  }
  button(ctx, 'codex-back', '← BACK TO TITLE', 70, 716, 220, 44, { action: 'screen:title', size: 17 });
  footer(ctx, 'Learn the counters. The race is won in the codex first.', '');
}

function drawHud(ctx, ui, race) {
  const player = race.player;
  // Stat banner, like every other screen.
  ctx.fillStyle = '#0a0f1c';
  ctx.fillRect(0, 0, VIEW.width, 30);
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(0, 30, VIEW.width, 2);
  text(ctx, `SLIPSTREAM GP  ·  ${STAT_BANNER}`, VIEW.width / 2, 21, 13, PALETTE.accent, 'center', 'bold');
  // Top strip: position, lap, time, credits, speed.
  ctx.fillStyle = 'rgba(10,15,28,0.88)';
  ctx.fillRect(0, 30, VIEW.width, 64);
  text(ctx, `P${player.position}/13`, 24, 74, 34, PALETTE.gold, 'left', 'bold');
  text(ctx, `LAP ${Math.max(1, Math.min(race.laps, player.lap))}/${race.laps}`, 170, 74, 30, PALETTE.text, 'left', 'bold');
  const t = race.time;
  const mm = Math.floor(t / 60);
  const ss = (t % 60).toFixed(1).padStart(4, '0');
  text(ctx, `${mm}:${ss}`, 330, 74, 30, PALETTE.text, 'left', 'bold');
  text(ctx, `${ui.save.credits} cr`, 470, 74, 22, PALETTE.gold, 'left', 'bold');
  text(ctx, `${Math.round(player.speed * 1.1)} km/h`, VIEW.width - 24, 74, 30, PALETTE.text, 'right', 'bold');
  text(ctx, race.weather.name, VIEW.width - 24, 46, 15, PALETTE.accent, 'right', 'bold');
  // Boost + grip bars, bottom left.
  const bx = 24;
  const by = VIEW.height - 96;
  text(ctx, 'BOOST  [SHIFT]', bx, by - 8, 14, PALETTE.boost, 'left', 'bold');
  bar(ctx, bx, by, 260, 20, player.boost / 100, PALETTE.boost);
  text(ctx, `GRIP  ${Math.round(player.grip)}${player.sliding ? ' — SLIDING!' : ''}`,
    bx, by + 44, 14, player.sliding ? PALETTE.danger : PALETTE.grip, 'left', 'bold');
  bar(ctx, bx, by + 52, 260, 20, player.grip / 100, player.sliding ? PALETTE.danger : PALETTE.grip);
  // Draft indicator.
  if (player.drafting) {
    text(ctx, '▲ DRAFTING — BOOST CHARGING ▲', VIEW.width / 2, VIEW.height - 56, 22, PALETTE.accent, 'center', 'bold');
  } else if (player.boosting) {
    text(ctx, 'BOOST!', VIEW.width / 2, VIEW.height - 56, 22, PALETTE.boost, 'center', 'bold');
  }
  // Rival intel: nearest rival ahead, with their counter.
  const ahead = race.cars
    .filter((c) => !c.isPlayer && !c.finished)
    .map((c) => {
      let gap = c.s - player.s;
      if (gap < 0) gap += race.circuit.length;
      return { car: c, gap };
    })
    .sort((a, b) => a.gap - b.gap)[0];
  if (ahead && ahead.gap < 900) {
    const rival = RIVALS.find((r) => r.id === ahead.car.rivalId);
    const px = VIEW.width - 470;
    const py = 110;
    panel(ctx, px, py, 446, 110, 'rgba(19,28,46,0.88)');
    const gapText = ahead.gap < 15 ? 'right alongside you' : `${Math.round(ahead.gap / 10)} m ahead`;
    text(ctx, `RIVAL INTEL — ${ahead.car.name}  ·  ${gapText}`,
      px + 14, py + 26, 16, PALETTE.text, 'left', 'bold');
    if (rival) {
      // Wrap the counter so it never runs past the panel's right edge.
      const words = `COUNTER: ${rival.counter}`.split(' ');
      let line = '';
      let ly = py + 54;
      ctx.font = '14px system-ui, sans-serif';
      for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width > 418 && line) {
          text(ctx, line, px + 14, ly, 14, PALETTE.accent, 'left');
          line = word;
          ly += 20;
        } else {
          line = next;
        }
      }
      if (line) text(ctx, line, px + 14, ly, 14, PALETTE.accent, 'left');
    }
    text(ctx, `${rival ? rival.style : ''} · P${ahead.car.position}`, px + 14, py + 96, 13, PALETTE.muted, 'left');
  }
  // Messages feed — each line lives 4.5 seconds, then it is gone.
  let my = 210;
  for (const m of race.messages.filter((msg) => race.time - msg.t < 4.5).slice(-4)) {
    text(ctx, m.text, 24, my, 17, PALETTE.text, 'left', 'bold');
    my += 26;
  }
  // Countdown.
  if (race.phase === 'countdown') {
    const n = Math.ceil(race.countdown);
    text(ctx, n > 0 ? String(n) : 'GO!', VIEW.width / 2, VIEW.height / 2 - 40, 120,
      n > 0 ? PALETTE.danger : PALETTE.grip, 'center', 'bold');
    text(ctx, `${race.track.name} · ${race.weather.name}`, VIEW.width / 2, VIEW.height / 2 + 40, 26,
      PALETTE.text, 'center', 'bold');
  }
  // Pit prompt.
  if (!player.pitDone && player.pitting <= 0) {
    const sInLap = ((player.s % race.circuit.length) + race.circuit.length) % race.circuit.length;
    if (sInLap >= 0 && sInLap <= 520 && player.grip < 55) {
      text(ctx, 'PRESS P — PIT FOR FRESH TIRES', VIEW.width / 2, 130, 20, PALETTE.gold, 'center', 'bold');
    }
  }
  if (player.pitting > 0) {
    text(ctx, 'PIT STOP — FRESH TIRES…', VIEW.width / 2, 130, 24, PALETTE.gold, 'center', 'bold');
  }
  if (race.phase === 'finished') {
    ctx.fillStyle = 'rgba(10,15,28,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

function drawResults(ctx, ui, race) {
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  banner(ctx);
  const won = race.player.position === 1;
  text(ctx, won ? 'VICTORY!' : `P${race.player.position} — RACE OVER`, VIEW.width / 2, 110, 52,
    won ? PALETTE.gold : PALETTE.text, 'center', 'bold');
  text(ctx, `${race.track.name} · ${race.weather.name} · ${race.mode === 'gp' ? 'GRAND PRIX' : race.mode === 'time' ? 'TIME TRIAL' : 'SPRINT'}`,
    VIEW.width / 2, 146, 20, PALETTE.muted, 'center');
  const x = 240;
  let y = 190;
  text(ctx, 'STANDINGS', x, y, 20, PALETTE.accent, 'left', 'bold');
  y += 12;
  for (const r of race.results.slice(0, 8)) {
    y += 30;
    const isYou = r.name === 'YOU';
    text(ctx, `P${r.position}`, x, y, 18, isYou ? PALETTE.gold : PALETTE.text, 'left', 'bold');
    text(ctx, r.name, x + 70, y, 18, isYou ? PALETTE.gold : PALETTE.text, 'left', isYou ? 'bold' : '');
    text(ctx, r.time != null ? `${r.time.toFixed(1)}s` : '—', x + 420, y, 18, PALETTE.muted, 'left');
    text(ctx, r.bestLap ? `best ${r.bestLap.toFixed(1)}s` : '', x + 540, y, 18, PALETTE.muted, 'left');
  }
  const rx = 900;
  let ry = 190;
  text(ctx, 'EARNINGS', rx, ry, 20, PALETTE.accent, 'left', 'bold');
  ry += 42;
  text(ctx, `+${race.credits} credits this race`, rx, ry, 20, PALETTE.gold, 'left', 'bold');
  ry += 34;
  text(ctx, `Total: ${ui.save.credits} cr`, rx, ry, 18, PALETTE.text, 'left');
  ry += 40;
  text(ctx, 'FEATS THIS RACE', rx, ry, 20, PALETTE.accent, 'left', 'bold');
  ry += 12;
  if (race.feats.length === 0) {
    ry += 30;
    text(ctx, 'None — draft more, boost smarter.', rx, ry, 16, PALETTE.muted, 'left');
  }
  for (const id of race.feats) {
    const f = FEATS.find((v) => v.id === id);
    ry += 30;
    text(ctx, `★ ${f.name} (+${f.credits} cr)`, rx, ry, 16, PALETTE.gold, 'left', 'bold');
  }
  if (race.gp) {
    ry += 44;
    text(ctx, 'CHAMPIONSHIP', rx, ry, 20, PALETTE.accent, 'left', 'bold');
    ry += 12;
    const table = Object.entries(race.gp.points).sort((a, b) => b[1] - a[1]).slice(0, 5);
    for (const [name, pts] of table) {
      ry += 28;
      text(ctx, `${name} — ${pts} pts`, rx, ry, 16, name === 'YOU' ? PALETTE.gold : PALETTE.text, 'left', name === 'YOU' ? 'bold' : '');
    }
  }
  const again = race.gp && race.gp.raceIndex < 3;
  button(ctx, 'next', again ? `NEXT RACE (${race.gp.raceIndex + 1}/3)` : 'RACE AGAIN', 320, 700, 260, 54,
    { action: again ? 'next-gp' : 'start', size: 20 });
  button(ctx, 'to-garage', 'GARAGE', 600, 700, 180, 54, { action: 'screen:garage', size: 20 });
  button(ctx, 'to-title', 'TITLE', 800, 700, 160, 54, { action: 'screen:title', size: 20 });
  footer(ctx, `Best lap this race: ${race.player.bestLap ? `${race.player.bestLap.toFixed(1)}s` : '—'} · Draft time ${Math.round(race.player.draftTime)}s · Boosts ${race.player.boosts}`, '');
}

function drawPaused(ctx, ui) {
  ctx.fillStyle = 'rgba(10,15,28,0.8)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', VIEW.width / 2, 300, 64, PALETTE.text, 'center', 'bold');
  button(ctx, 'resume', 'RESUME', VIEW.width / 2 - 130, 360, 260, 56, { action: 'resume', size: 22 });
  button(ctx, 'quit', 'QUIT TO TITLE', VIEW.width / 2 - 130, 432, 260, 56, { action: 'screen:title', size: 22 });
}

/** Draw the current screen. `ui` carries selections + save; `race` is the live race or null. */
export function drawScreen(ctx, ui, race) {
  buttons = [];
  const screen = ui.screen;
  if (screen === 'title') drawTitle(ctx, ui);
  else if (screen === 'car') drawCarSelect(ctx, ui);
  else if (screen === 'track') drawTrackSelect(ctx, ui);
  else if (screen === 'garage') drawGarage(ctx, ui);
  else if (screen === 'codex') drawCodex(ctx, ui);
  else if (screen === 'results') drawResults(ctx, ui, race);
  else if (screen === 'paused') {
    if (race) drawHud(ctx, ui, race);
    drawPaused(ctx, ui);
  } else if (screen === 'race' && race) {
    drawHud(ctx, ui, race);
  }
}
