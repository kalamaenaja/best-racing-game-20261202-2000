// Race state: grid, countdown, laps, positions, credits, feats, championship.
// One race is 3 laps, 12 cars; the player starts P8 and fights through the field.
import { buildTrack } from './track.js';
import { makeRng, clamp } from './random.js';
import { stepCar, carWorld } from './physics.js';
import { aiDrive, findDraftTarget, resolveCarContact } from './ai.js';
import { RIVALS } from './data-rivals.js';
import { STEP } from './config.js';

export const CREDITS_BY_POSITION = [400, 300, 240, 190, 150, 120, 100, 80, 60, 40, 25, 15];
export const POINTS_BY_POSITION = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0];

export const FEATS = [
  { id: 'draft-king', name: 'DRAFT KING', test: (r) => r.player.draftSeconds >= 30, blurb: 'Draft for 30 seconds in one race' },
  { id: 'clean-racer', name: 'CLEAN RACER', test: (r) => r.player.finished && r.player.wallHits === 0, blurb: 'Finish a race without touching a wall' },
  { id: 'slipstream', name: 'SLIPSTREAM', test: (r) => r.player.overtakes >= 5, blurb: 'Overtake 5 cars in a single lap' },
  { id: 'pit-master', name: 'PIT MASTER', test: (r) => r.player.pitStops > 0 && r.player.position <= 3, blurb: 'Pit for tires and still finish top 3' },
  { id: 'comeback', name: 'COMEBACK', test: (r) => r.player.wasLastAtLap2 && r.player.position <= 3, blurb: 'Last at the end of lap 2, top 3 at the flag' },
  { id: 'night-owl', name: 'NIGHT OWL', test: (r) => r.player.finished && r.player.position === 1 && r.weather.id === 'night', blurb: 'Win a night race' },
  { id: 'rain-dancer', name: 'RAIN DANCER', test: (r) => r.player.finished && r.player.position === 1 && (r.weather.id === 'rain' || r.weather.id === 'storm'), blurb: 'Win in rain or storm' },
  { id: 'pole-to-flag', name: 'POLE TO FLAG', test: (r) => r.player.ledEveryLap, blurb: 'Lead every lap of the race' },
  { id: 'boost-junkie', name: 'BOOST JUNKIE', test: (r) => r.player.boostsUsed >= 10, blurb: 'Use boost 10 times in one race' },
  { id: 'champion', name: 'CHAMPION', test: (r) => r.mode === 'grandprix' && r.standings[0]?.isPlayer, blurb: 'Win a Grand Prix championship' },
];

/** Build a fresh race. `opts`: trackDef, weather, carDef, mode, seed, upgrades, rivals. */
export function createRace(opts) {
  const rng = makeRng(opts.seed);
  const track = buildTrack(opts.trackDef);
  const cars = [];
  const mkCar = (def, isPlayer, index) => {
    const base = {
      s: track.length - 60 - Math.floor(index / 2) * 46,
      d: index % 2 === 0 ? -18 : 18,
      speed: 0, dVel: 0, slip: 0,
      grip: def.gripMax, boost: def.boostMax * 0.6,
      gripMax: def.gripMax, boostMax: def.boostMax,
      topSpeed: def.topSpeed, accel: def.accel, handling: def.handling,
      lap: 0, progress: 0, finished: false, finishTime: null,
      wallHits: 0, boostsUsed: 0, draftSeconds: 0, overtakes: 0, pitStops: 0,
      drafting: false, boosting: false, offTrack: false, scraping: false, pitting: false,
      lastScrape: -10, lastPit: -10, boostActive: false,
      color: def.color, name: def.name, isPlayer,
    };
    return base;
  };
  const playerCar = mkCar({ ...opts.carDef, name: 'YOU' }, true, 7);
  playerCar.boost = playerCar.boostMax * 0.5;
  cars.push(playerCar);
  const rivals = rng.shuffle(RIVALS.slice()).slice(0, 11);
  rivals.forEach((rival, i) => {
    const def = { ...opts.carDef, color: rival.color, name: rival.name, topSpeed: opts.carDef.topSpeed * (0.93 + rival.skill * 0.07), accel: opts.carDef.accel * (0.95 + rival.skill * 0.05), gripMax: 100, boostMax: 100, handling: 1.0 };
    const car = mkCar(def, false, i >= 7 ? i + 1 : i);
    car.style = rival.style;
    car.skill = rival.skill;
    car.lineOffset = rng.range(-34, 34);
    car.weavePhase = rng.range(0, Math.PI * 2);
    car.country = rival.country;
    car.counter = rival.counter;
    cars.push(car);
  });
  // Grid order: fastest rivals ahead, player P8. progress sorts the field.
  const race = {
    track, weather: opts.weather, mode: opts.mode ?? 'sprint', seed: opts.seed,
    cars, player: playerCar, rng, time: 0, phase: 'countdown', countdown: 3,
    laps: opts.mode === 'timetrial' ? 3 : 3,
    messages: [], particles: [], standings: opts.standings ?? null,
    raceIndex: opts.raceIndex ?? 0, upgrades: opts.upgrades ?? { topSpeed: 0, accel: 0, gripMax: 0, boostMax: 0, handling: 0 },
    upgradesAI: 0, finishOrder: [], earnedFeats: [], credits: 0,
    windGust: 0, nextGust: 4,
  };
  updateProgress(race);
  if (race.mode === 'grandprix' && !race.standings) {
    race.standings = cars.map((car) => ({ name: car.name, color: car.color, points: 0, car, isPlayer: car.isPlayer }));
  }
  return race;
}

function updateProgress(race) {
  for (const car of race.cars) {
    car.progress = (car.lap - 1) * race.track.length + car.s;
  }
  // Finished cars hold their places by finish time; the rest rank by progress.
  const finished = race.cars.filter((c) => c.finished).sort((a, b) => (a.finishTime ?? 9999) - (b.finishTime ?? 9999));
  const racing = race.cars.filter((c) => !c.finished).sort((a, b) => b.progress - a.progress);
  finished.forEach((car, i) => { car.position = i + 1; });
  racing.forEach((car, i) => { car.position = finished.length + i + 1; });
}

/** One fixed step of the whole race. Returns nothing; mutates race. */
export function stepRace(race, playerInput, dt = STEP) {
  race.time += dt;
  if (race.phase === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.phase = 'racing';
      pushMessage(race, 'GO!');
    }
    return;
  }
  if (race.phase !== 'racing') return;

  // Storm gusts shove every car sideways for a second at a time.
  if (race.weather.id === 'storm') {
    race.nextGust -= dt;
    if (race.nextGust <= 0) {
      race.windGust = race.rng.range(-90, 90);
      race.nextGust = race.rng.range(2.5, 5);
      pushMessage(race, 'GUST!');
    }
    race.windGust *= 1 - 0.6 * dt;
  }

  const prevRank = race.player.position;
  for (const car of race.cars) {
    if (car.finished) continue;
    const pitZone = car.s < race.track.length * 0.055;
    const inPit = pitZone && Math.abs(car.d - 84) < 22;
    const drafting = !!findDraftTarget(car, race.cars);
    car.drafting = drafting;
    const env = { track: race.track, weather: race.weather, drafting, inPit, upgrades: car.isPlayer ? race.upgrades : { topSpeed: 0, accel: 0, gripMax: 0, boostMax: 0, handling: 0 } };
    const input = car.isPlayer ? playerInput : aiDrive(car, race, dt);
    const flags = stepCar(car, input, env, dt);
    const world = carWorld(race.track, car);
    car.x = world.x;
    car.y = world.y;
    car.heading = world.angle;
    if (race.weather.id === 'storm') car.dVel += race.windGust * dt;
    car.boosting = flags.boosting;
    car.offTrack = flags.offTrack;
    car.scraping = flags.scraping;
    car.pitting = flags.pitting;
    if (flags.scraping && race.time - car.lastScrape > 0.5) {
      car.wallHits += 1;
      car.lastScrape = race.time;
      if (car.isPlayer) pushMessage(race, 'SCRAPE!');
    }
    if (flags.pitting && race.time - car.lastPit > 2) {
      car.pitStops += 1;
      car.lastPit = race.time;
      if (car.isPlayer) pushMessage(race, 'FRESH TIRES!');
    }
    // Lap counting: crossing the start line wraps s around the loop.
    if (car.s >= race.track.length) {
      car.s -= race.track.length;
      car.lap += 1;
      if (car.isPlayer) {
        if (car.lap === 2) { race.player.ledLap1 = race.player.position === 1; }
        if (car.lap === 3) { pushMessage(race, 'FINAL LAP!'); race.player.ledLap2 = race.player.position === 1; race.player.wasLastAtLap2 = race.player.position === 12; }
        if (car.lap === 4) pushMessage(race, 'FINISH!');
      }
      if (car.lap > race.laps && !car.finished) {
        car.finished = true;
        car.finishTime = race.time;
        race.finishOrder.push(car);
        if (car.isPlayer) finishPlayer(race);
      }
    }
  }
  resolveCarContact(race.cars, race.track);
  updateProgress(race);
  const player = race.player;
  if (player.position < prevRank) player.overtakes += 1;
  player.ledEveryLap = !!(player.ledLap1 && player.ledLap2 && player.position === 1);
  race.messages = race.messages.filter((m) => race.time - m.at < 1.6);
  updateParticles(race, dt);
  if (race.finishOrder.length === race.cars.length) race.phase = 'results';
}

function finishPlayer(race) {
  const player = race.player;
  // Final position: one plus every car that already crossed the line before the player.
  const ahead = race.cars.filter((c) => c !== player && c.finished && (c.finishTime ?? 9999) < player.finishTime).length;
  player.position = ahead + 1;
  const position = player.position;
  for (const feat of FEATS) {
    if (feat.id === 'champion') continue;
    if (feat.test(race) && !race.earnedFeats.includes(feat.id)) race.earnedFeats.push(feat.id);
  }
  race.credits = (CREDITS_BY_POSITION[position - 1] ?? 15) + race.earnedFeats.length * 50;
  // The player is home: estimate the rest of the field's finish times from their
  // progress so the results table is complete without waiting for them.
  for (const car of race.cars) {
    if (car.finished) continue;
    const remaining = race.laps * race.track.length - car.progress;
    car.finishTime = race.time + Math.max(1, remaining / Math.max(120, car.speed));
    car.finished = true;
    race.finishOrder.push(car);
  }
  if (race.mode === 'grandprix' && race.standings) {
    race.standings.forEach((entry) => {
      entry.points += POINTS_BY_POSITION[(entry.car.position ?? 12) - 1] ?? 0;
    });
    race.standings.sort((a, b) => b.points - a.points);
    if (race.standings[0]?.isPlayer) {
      for (const feat of FEATS) if (feat.id === 'champion') race.earnedFeats.push(feat.id);
    }
  }
}

export function pushMessage(race, text) {
  race.messages.push({ text, at: race.time });
}

function updateParticles(race, dt) {
  for (const p of race.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  race.particles = race.particles.filter((p) => p.life > 0);
  for (const car of race.cars) {
    if (car.boosting && race.rng.next() < 0.6) {
      race.particles.push({ x: car.x ?? 0, y: car.y ?? 0, vx: -40, vy: 0, life: 0.3, kind: 'flame' });
    }
  }
}
