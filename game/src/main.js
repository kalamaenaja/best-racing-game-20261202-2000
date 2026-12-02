// Slipstream GP — bootstrap, screen state machine, fixed-timestep loop.
// Screens: title, car, track, race, results, garage, codex. ?shot=cover|climax|
// garage|codex stages a deterministic screenshot scene and renders one frame.
import { VIEW, STEP } from './config.js';
import { createRace, stepRace, CREDITS_BY_POSITION } from './race.js';
import { createInput, readRaceInput, wasPressed, endFrame } from './input.js';
import { cameraFor, drawRace } from './render.js';
import { drawHUD, drawTitle, drawCarSelect, drawTrackSelect, drawGarage, drawCodex, drawResults, drawPause } from './hud.js';
import { stageShot } from './shots.js';
import { carById, CARS } from './data-cars.js';
import { trackById, TRACKS } from './data-tracks.js';
import { weatherById, WEATHERS } from './data-weathers.js';
import { UPGRADES, upgradeStatBonus } from './data-upgrades.js';
import { ensureAudio, engineSound, beepCountdown, scrapeSound, finishJingle, silenceEngine } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(window.location.search);

function load(key, fallback) {
  try {
    const raw = window.localStorage.getItem(`slipstream-${key}`);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    window.localStorage.setItem(`slipstream-${key}`, JSON.stringify(value));
  } catch { /* storage unavailable: progress is session-only */ }
}

const game = {
  screen: 'title',
  race: null,
  mode: 'sprint',
  carIndex: 0,
  trackIndex: 0,
  weatherIndex: 0,
  raceIndex: 0,
  standings: null,
  tab: 'rivals',
  paused: false,
  credits: load('credits', 0),
  owned: load('owned', []),
  feats: load('feats', []),
  mouse: input.mouse,
  buttons: [],
  lastCountdown: 4,
  resultsShown: false,
};

function upgrades() {
  return {
    topSpeed: upgradeStatBonus('topSpeed', game.owned),
    accel: upgradeStatBonus('accel', game.owned),
    gripMax: upgradeStatBonus('gripMax', game.owned),
    boostMax: upgradeStatBonus('boostMax', game.owned),
    handling: upgradeStatBonus('handling', game.owned),
  };
}

function grandPrixTrack(index) {
  return TRACKS[(game.trackIndex + index) % TRACKS.length];
}

function startRace() {
  const trackDef = game.mode === 'grandprix' ? grandPrixTrack(game.raceIndex) : TRACKS[game.trackIndex];
  const race = createRace({
    trackDef,
    weather: WEATHERS[game.weatherIndex],
    carDef: carById(CARS[game.carIndex].id),
    mode: game.mode,
    seed: (Date.now() % 100000) + game.raceIndex * 7919,
    upgrades: upgrades(),
    standings: game.standings,
    raceIndex: game.raceIndex,
  });
  if (game.mode === 'grandprix' && game.raceIndex === 0) game.standings = race.standings;
  game.race = race;
  game.screen = 'race';
  game.paused = false;
  game.lastCountdown = 4;
  game.resultsShown = false;
  ensureAudio();
}

function handleButton(id) {
  ensureAudio();
  if (id === 'mode-sprint' || id === 'mode-grandprix' || id === 'mode-timetrial') {
    game.mode = id.slice(5);
    game.raceIndex = 0;
    game.standings = null;
    game.screen = 'car';
  } else if (id.startsWith('car-')) {
    game.carIndex = CARS.findIndex((c) => c.id === id.slice(4));
    game.screen = 'track';
  } else if (id.startsWith('track-')) {
    game.trackIndex = TRACKS.findIndex((t) => t.id === id.slice(6));
  } else if (id.startsWith('weather-')) {
    game.weatherIndex = WEATHERS.findIndex((w) => w.id === id.slice(8));
  } else if (id === 'start-race') {
    startRace();
  } else if (id === 'garage') {
    game.screen = 'garage';
  } else if (id === 'codex') {
    game.screen = 'codex';
  } else if (id.startsWith('tab-')) {
    game.tab = id.slice(4);
  } else if (id.startsWith('buy-')) {
    const upgrade = UPGRADES.find((u) => u.id === id.slice(4));
    if (upgrade && !game.owned.includes(upgrade.id) && game.credits >= upgrade.cost) {
      game.credits -= upgrade.cost;
      game.owned.push(upgrade.id);
      save('credits', game.credits);
      save('owned', game.owned);
    }
  } else if (id === 'next-race') {
    if (game.mode === 'grandprix' && game.raceIndex < 2) {
      game.raceIndex += 1;
      startRace();
    } else {
      game.raceIndex = 0;
      game.standings = null;
      startRace();
    }
  } else if (id === 'back-title') {
    game.screen = 'title';
  } else if (id === 'back-car') {
    game.screen = 'car';
  } else if (id === 'resume') {
    game.paused = false;
  } else if (id === 'quit-title') {
    game.paused = false;
    game.screen = 'title';
    silenceEngine();
  }
}

function handleClick() {
  if (!input.mouse.clicked) return;
  const { clickX, clickY } = input.mouse;
  for (const b of game.buttons) {
    if (clickX >= b.x && clickX <= b.x + b.w && clickY >= b.y && clickY <= b.y + b.h) {
      handleButton(b.id);
      return;
    }
  }
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function frameScale() {
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  const ox = (canvas.width - VIEW.width * scale) / 2;
  const oy = (canvas.height - VIEW.height * scale) / 2;
  return { scale, ox, oy };
}

function render(time) {
  const { scale, ox, oy } = frameScale();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  game.buttons = [];
  if (game.screen === 'race' && game.race) {
    const race = game.race;
    const camera = cameraFor(race, VIEW.width, VIEW.height);
    drawRace(ctx, race, camera, VIEW.width, VIEW.height, time);
    drawHUD(ctx, game);
    if (game.paused) drawPause(ctx, game);
  } else if (game.screen === 'car') {
    drawCarSelect(ctx, game);
  } else if (game.screen === 'track') {
    drawTrackSelect(ctx, game);
  } else if (game.screen === 'garage') {
    drawGarage(ctx, game);
  } else if (game.screen === 'codex') {
    drawCodex(ctx, game);
  } else if (game.screen === 'results' && game.race) {
    drawResults(ctx, game);
  } else {
    drawTitle(ctx, game);
  }
}

function update(dt) {
  handleClick();
  if (wasPressed(input, 'escape')) {
    if (game.screen === 'race') game.paused = !game.paused;
    else if (game.screen !== 'title') game.screen = 'title';
  }
  if (wasPressed(input, 'g') && game.screen !== 'race') game.screen = 'garage';
  if (wasPressed(input, 'c') && game.screen !== 'race') game.screen = 'codex';
  if (wasPressed(input, 'enter') && game.screen === 'title') {
    game.mode = 'sprint';
    game.screen = 'car';
  }
  if (game.screen === 'race' && game.race && !game.paused) {
    const race = game.race;
    const prevCount = Math.ceil(race.countdown);
    stepRace(race, readRaceInput(input), dt);
    const nowCount = Math.ceil(race.countdown);
    if (race.phase === 'countdown' && nowCount !== prevCount && nowCount >= 0) beepCountdown(nowCount === 0);
    if (race.phase === 'racing') {
      engineSound(race.player.speed / race.player.topSpeed, race.player.boosting);
      if (race.player.scraping) scrapeSound();
    }
    if (race.phase === 'results' && !game.resultsShown) {
      game.resultsShown = true;
      game.credits += race.credits;
      for (const feat of race.earnedFeats) if (!game.feats.includes(feat)) game.feats.push(feat);
      save('credits', game.credits);
      save('feats', game.feats);
      finishJingle();
      silenceEngine();
      game.screen = 'results';
    }
  }
  endFrame(input);
}

// Debug handle for automated play-tests (harmless in play).
window.__slipstream = game;

// --- boot: screenshot mode renders one staged frame and stops; otherwise the loop runs.
const shot = params.get('shot');
if (shot) {
  stageShot(shot, game);
  render(0);
  document.title = `Slipstream GP — shot ${shot}`;
} else {
  let last = performance.now();
  let acc = 0;
  function loop(now) {
    const frame = Math.min(now - last, 250);
    last = now;
    acc += frame;
    while (acc >= STEP * 1000) {
      update(STEP);
      acc -= STEP * 1000;
    }
    render(now / 1000);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
