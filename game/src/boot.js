// Boot and the one loop: input is read every frame, the race advances in fixed 1/60 s
// steps, and the painter plus the screens draw what is there. The game moves between
// title, car select, track select, garage, codex, race, paused and results.
//
// ?seed=N fixes nothing random in the race itself (the grid is set by skill), but it is
// kept for the shot scenes. ?shot=cover|climax|garage|codex stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, SAVE_KEY, STEP } from './config.js';
import { CARS } from './data-cars.js';
import { RIVALS } from './data-rivals.js';
import { TRACKS, trackById } from './data-tracks.js';
import { weatherById } from './data-weathers.js';
import { upgradeBonus, upgradeById } from './data-upgrades.js';
import { buildCircuit } from './trackmath.js';
import { createRace } from './race.js';
import { createPainter, createTrackLayer } from './painter.js';
import { drawScreen, getButtons } from './screens.js';
import {
  ACTION_CODEX, ACTION_CONFIRM, ACTION_GARAGE, ACTION_PAUSE, ACTION_PIT,
  createControls,
} from './controls.js';
import { createSound } from './sound.js';
import { describeShot, playToMoment } from './stage.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const painter = createPainter(canvas);
const controls = createControls(canvas);
const sound = createSound();

function loadSave() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        credits: parsed.credits || 0,
        owned: parsed.owned || [],
        feats: parsed.feats || [],
        best: parsed.best || {},
      };
    }
  } catch {
    // Storage off: the save lasts this visit only.
  }
  return { credits: 0, owned: [], feats: [], best: {} };
}

function persistSave(save) {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore.
  }
}

function readBest() {
  try {
    return Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
  } catch {
    return 0;
  }
}

const ui = {
  screen: 'title',
  mode: 'sprint',
  carIndex: 0,
  trackIndex: 0,
  gp: null,
  race: null,
  controller: null,
  save: loadSave(),
};
ui.save.bestLap = readBest();

function bestLapOverall() {
  const values = Object.values(ui.save.best);
  return values.length === 0 ? 0 : Math.min(...values);
}

function startRace() {
  const track = TRACKS[ui.trackIndex];
  const weather = weatherById(track.weather);
  const circuit = buildCircuit(track.points);
  const bonus = upgradeBonus(ui.save.owned);
  const controller = createRace({
    circuit,
    track,
    weather,
    carSpec: CARS[ui.carIndex],
    rivals: ui.mode === 'time' ? [] : RIVALS,
    mode: ui.mode,
    bonus,
    gp: ui.mode === 'gp' ? ui.gp : null,
  });
  painter.setLayer(createTrackLayer(circuit, track, weather));
  ui.controller = controller;
  ui.race = controller.race;
  ui.screen = 'race';
  sound.unlock();
  status.textContent = `Racing ${track.name}. Draft rivals to charge boost.`;
}

// The handle the CDP driver (and the Node sim, through the page) uses to read the game.
// `screen` is a live getter/setter so the driver can force a screen change.
const handle = {
  get screen() {
    return ui.screen;
  },
  set screen(value) {
    ui.screen = value;
  },
  get race() {
    return ui.race;
  },
  get save() {
    return ui.save;
  },
  ui,
};
window.__slipstream = handle;

function settleResults() {
  const race = ui.race;
  ui.save.credits += race.credits;
  for (const id of race.feats) {
    if (!ui.save.feats.includes(id)) ui.save.feats.push(id);
  }
  const trackId = race.track.id;
  if (race.player.bestLap > 0) {
    const prev = ui.save.best[trackId] || 0;
    if (prev === 0 || race.player.bestLap < prev) ui.save.best[trackId] = race.player.bestLap;
    const overall = bestLapOverall();
    try {
      window.localStorage.setItem(BEST_KEY, String(overall));
    } catch {
      // Ignore.
    }
    ui.save.bestLap = overall;
  }
  persistSave(ui.save);
  if (race.player.position === 1) sound.win();
  ui.screen = 'results';
  status.textContent = `Race over. P${race.player.position}. ${race.credits} credits earned.`;
}

function buyUpgrade(id) {
  const up = upgradeById(id);
  if (!up || ui.save.owned.includes(id)) return;
  if (ui.save.credits < up.cost) return;
  ui.save.credits -= up.cost;
  ui.save.owned.push(id);
  persistSave(ui.save);
  sound.click();
}

function handleAction(action, click) {
  const screen = ui.screen;
  if (action.startsWith('mode:')) {
    ui.mode = action.slice(5);
    ui.gp = ui.mode === 'gp' ? { raceIndex: 0, points: {}, wins: 0 } : null;
    ui.screen = 'car';
    sound.click();
    return;
  }
  if (action.startsWith('car:')) {
    ui.carIndex = Number(action.slice(4));
    ui.screen = 'track';
    sound.click();
    return;
  }
  if (action.startsWith('track:')) {
    ui.trackIndex = Number(action.slice(6));
    sound.click();
    return;
  }
  if (action.startsWith('buy:')) {
    buyUpgrade(action.slice(4));
    return;
  }
  if (action === 'start') {
    startRace();
    return;
  }
  if (action === 'next-gp') {
    ui.trackIndex = (ui.trackIndex + 1) % TRACKS.length;
    startRace();
    return;
  }
  if (action === 'resume') {
    ui.screen = 'race';
    return;
  }
  if (action.startsWith('screen:')) {
    const target = action.slice(7);
    if (target === 'title') ui.race = null;
    ui.screen = target;
    sound.click();
    return;
  }
  if (click && screen === 'race') {
    // Clicks during a race do nothing; keys drive.
    return;
  }
}

function handleKeys(actions) {
  const screen = ui.screen;
  if (actions & ACTION_GARAGE && (screen === 'title' || screen === 'race')) {
    ui.screen = 'garage';
    return;
  }
  if (actions & ACTION_CODEX && (screen === 'title' || screen === 'race')) {
    ui.screen = 'codex';
    return;
  }
  if (actions & ACTION_PAUSE) {
    if (screen === 'race') ui.screen = 'paused';
    else if (screen === 'paused') ui.screen = 'race';
    else if (screen === 'car' || screen === 'track' || screen === 'garage' || screen === 'codex') {
      ui.screen = 'title';
    }
    return;
  }
  if (actions & ACTION_CONFIRM) {
    if (screen === 'title') {
      ui.screen = 'car';
      sound.click();
    } else if (screen === 'car') {
      ui.screen = 'track';
      sound.click();
    } else if (screen === 'track') {
      startRace();
    } else if (screen === 'paused') {
      ui.screen = 'race';
    } else if (screen === 'results') {
      ui.race = null;
      ui.screen = 'title';
    }
  }
}

function runShot(name) {
  const desc = describeShot(name);
  if (desc.kind === 'menu') {
    ui.screen = desc.screen;
    ui.save = { ...ui.save, ...desc.savePatch };
    ui.save.bestLap = bestLapOverall();
    let painted = 0;
    const paint = () => {
      drawScreen(canvas.getContext('2d'), ui, null);
      painted += 1;
      if (painted < 2) requestAnimationFrame(paint);
      else window.__shotReady = true;
    };
    requestAnimationFrame(paint);
    return;
  }
  const track = trackById(desc.trackId);
  const weather = weatherById(desc.weatherId);
  const circuit = buildCircuit(track.points);
  const controller = createRace({
    circuit,
    track,
    weather,
    carSpec: CARS[0],
    rivals: RIVALS,
    mode: 'sprint',
    bonus: { top: 0, accel: 0, grip: 0, boost: 0 },
    gp: null,
  });
  painter.setLayer(createTrackLayer(circuit, track, weather));
  ui.controller = controller;
  ui.race = controller.race;
  ui.screen = 'race';
  const steps = playToMoment(controller, desc);
  window.__shotSteps = steps;
  let painted = 0;
  const paint = () => {
    painter.drawWorld(controller.race, 12);
    painter.drawMinimap(controller.race);
    drawScreen(canvas.getContext('2d'), ui, controller.race);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  let nowSeconds = 0;
  let lastCountdown = -1;
  let lastFeatCount = 0;

  function frame(nowMs) {
    requestAnimationFrame(frame);
    const now = nowMs / 1000;
    const dt = Math.min((nowMs - last) / 1000, MAX_FRAME);
    last = nowMs;
    nowSeconds = now;

    const actions = controls.takeActions();
    const clicks = controls.takeClicks();
    let clickedButton = false;
    for (const click of clicks) {
      for (const b of getButtons()) {
        if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
          handleAction(b.action, true);
          clickedButton = true;
          break;
        }
      }
    }
    if (!clickedButton) handleKeys(actions);

    if (ui.screen === 'race' && ui.controller) {
      const race = ui.race;
      const pitPressed = !!(actions & ACTION_PIT);
      accumulator += dt;
      while (accumulator >= STEP) {
        ui.controller.step(STEP, {
          steer: controls.steer(),
          throttle: controls.throttle() ? 1 : 0.25,
          brake: controls.brake(),
          boost: controls.boosting(),
          pit: pitPressed,
        });
        accumulator -= STEP;
      }
      if (race.phase === 'countdown') {
        const n = Math.ceil(race.countdown);
        if (n !== lastCountdown && n > 0) {
          sound.count();
          lastCountdown = n;
        }
      } else if (race.phase === 'racing' && lastCountdown !== 0) {
        sound.go();
        lastCountdown = 0;
      }
      if (race.feats.length > lastFeatCount) {
        sound.feat();
        lastFeatCount = race.feats.length;
      }
      sound.engine(race.player.speed, race.player.boosting, race.player.drafting);
      if (race.phase === 'finished') settleResults();
    } else {
      accumulator = 0;
    }

    if (ui.race && (ui.screen === 'race' || ui.screen === 'paused')) {
      painter.drawWorld(ui.race, nowSeconds);
      painter.drawMinimap(ui.race);
    }
    drawScreen(canvas.getContext('2d'), ui, ui.race);
  }

  status.textContent = 'Slipstream GP. Press Space or click to start.';
  requestAnimationFrame(frame);
}

if (shotName) runShot(shotName);
else runGame();
