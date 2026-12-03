// The race itself: grid, countdown, laps, positions, credits, feats and pit stops, for
// Sprint (one race), Grand Prix (three races, points) and Time Trial (solo, best lap).
// Pure — no window, no drawing — so the Node sim runs the exact same race the player does.
import { GRIP, PIT, RACE } from './config.js';
import { findDraftTarget, stepDraftBoost } from './draft.js';
import { makeCar, placeCar, stepCar } from './drive.js';
import { driveAutopilot, drivePlayerBot, rubberBandSpeed } from './pilot.js';

export const FEATS = [
  { id: 'first-win', name: 'FIRST WIN', desc: 'Win a race.', credits: 50 },
  { id: 'draft-king', name: 'DRAFT KING', desc: 'Draft for 45 seconds in one race.', credits: 40 },
  { id: 'slipstream', name: 'SLIPSTREAM', desc: 'Win a race after 30s of drafting.', credits: 60 },
  { id: 'boost-master', name: 'BOOST MASTER', desc: 'Boost 8 times in one race.', credits: 40 },
  { id: 'grip-saver', name: 'GRIP SAVER', desc: 'Finish with grip above 60.', credits: 40 },
  { id: 'pit-perfect', name: 'PIT PERFECT', desc: 'Pit for tires and still win.', credits: 80 },
  { id: 'rain-dancer', name: 'RAIN DANCER', desc: 'Win in rain or storm.', credits: 60 },
  { id: 'comeback', name: 'COMEBACK', desc: 'Win after running P10 or worse on lap 1.', credits: 80 },
  { id: 'hat-trick', name: 'HAT TRICK', desc: 'Win all three Grand Prix races.', credits: 150 },
  { id: 'speed-demon', name: 'SPEED DEMON', desc: 'Beat the track best lap.', credits: 60 },
];

const PIT_TOTAL = 1.3 + 2.2;

function progressOf(car, length) {
  return car.lap * length + car.s;
}

export function createRace(options) {
  const { circuit, track, weather, carSpec, rivals, mode, bonus, gp } = options;
  const length = circuit.length;
  const laps = track.laps;
  const gripMul = weather.gripMul * track.grip;
  const specs = [];
  // Grid: rivals by skill, player last — the comeback starts at the back.
  const ordered = rivals.slice().sort((a, b) => b.skill - a.skill);
  for (const rival of ordered) {
    specs.push({
      name: rival.name, color: rival.color, dark: '#1c2436', shape: 'wedge',
      topSpeed: carSpec.topSpeed * 0.985, accel: carSpec.accel, grip: carSpec.grip,
      boostPower: 1, skill: rival.skill, aggression: rival.aggression,
      rivalId: rival.id, isPlayer: false,
    });
  }
  specs.push({
    name: 'YOU', color: carSpec.color, dark: carSpec.dark, shape: carSpec.shape,
    topSpeed: carSpec.topSpeed + (bonus?.top || 0),
    accel: carSpec.accel + (bonus?.accel || 0),
    grip: carSpec.grip + (bonus?.grip || 0),
    boostPower: carSpec.boostPower + (bonus?.boost || 0),
    skill: 1, aggression: 0.5, isPlayer: true,
  });
  const solo = mode === 'time';
  const grid = solo ? [specs[specs.length - 1]] : specs;
  const cars = grid.map((spec, i) => {
    const row = Math.floor(i / 2);
    const side = i % 2 === 0 ? -1 : 1;
    return makeCar({
      ...spec,
      s: length - 150 - row * RACE.gridGap,
      d: side * RACE.gridLateral,
    });
  });
  const player = cars.find((c) => c.isPlayer);

  const race = {
    mode, track, weather, circuit, cars, player, laps, gripMul,
    phase: 'countdown',
    countdown: RACE.countdown,
    time: 0,
    messages: [],
    feats: [],
    credits: 0,
    gp: gp || null,
    worstPositionLap1: 0,
    boostWasOn: false,
    lastBoostAt: -10,
    finished: false,
    results: null,
  };

  function say(text) {
    race.messages.push({ text, t: race.time });
    if (race.messages.length > 5) race.messages.shift();
  }

  function rankCars() {
    const done = cars.filter((c) => c.finished).sort((a, b) => a.finishTime - b.finishTime);
    const running = cars.filter((c) => !c.finished).sort((a, b) => progressOf(b, length) - progressOf(a, length));
    const order = [...done, ...running];
    order.forEach((c, i) => { c.position = i + 1; });
    return order;
  }

  function crossLine(car) {
    const lap = Math.floor(car.s / length);
    if (lap <= car.lap) return;
    if (car.lap === 0) {
      // First crossing starts lap 1; the grid offset makes this a partial lap, so it is
      // not timed — lap times are only measured between full crossings.
      car.lap = 1;
      car.lapStart = race.time;
      return;
    }
    const lapTime = race.time - car.lapStart;
    car.lastLapTime = lapTime;
    if (car.bestLap === 0 || lapTime < car.bestLap) car.bestLap = lapTime;
    car.lapStart = race.time;
    car.lap = lap;
    if (car.lap > laps) {
      car.finished = true;
      car.finishTime = race.time;
      car.lap = laps;
      if (car.isPlayer) say(`FINISH — P${car.position}`);
    } else if (car.isPlayer && car.lap === laps) {
      say('FINAL LAP — spend it all');
    }
  }

  function unlockFeat(id) {
    if (race.feats.includes(id)) return;
    const feat = FEATS.find((f) => f.id === id);
    if (!feat) return;
    race.feats.push(id);
    race.credits += feat.credits;
    say(`FEAT — ${feat.name} (+${feat.credits} cr)`);
  }

  function settleRace() {
    const order = rankCars();
    const pos = player.position;
    const positionCredits = RACE.creditsByPosition[Math.min(pos - 1, RACE.creditsByPosition.length - 1)];
    const draftBonus = Math.min(40, Math.floor(player.draftTime));
    race.credits += positionCredits + draftBonus;
    if (pos === 1) {
      unlockFeat('first-win');
      if (player.draftTime >= 30) unlockFeat('slipstream');
      if (player.pitDone) unlockFeat('pit-perfect');
      if (weather.id === 'rain' || weather.id === 'storm') unlockFeat('rain-dancer');
      if (race.worstPositionLap1 >= 10) unlockFeat('comeback');
    }
    if (player.draftTime >= 45) unlockFeat('draft-king');
    if (player.boosts >= 8) unlockFeat('boost-master');
    if (player.grip > 60) unlockFeat('grip-saver');
    if (player.bestLap > 0 && player.bestLap < track.bestLap) unlockFeat('speed-demon');
    if (race.gp) {
      const pts = RACE.points[Math.min(pos - 1, RACE.points.length - 1)];
      race.gp.points.YOU = (race.gp.points.YOU || 0) + pts;
      if (pos === 1) race.gp.wins = (race.gp.wins || 0) + 1;
      for (const car of order) {
        if (car.isPlayer) continue;
        const p = RACE.points[Math.min(car.position - 1, RACE.points.length - 1)];
        race.gp.points[car.name] = (race.gp.points[car.name] || 0) + p;
      }
      race.gp.raceIndex += 1;
      if (race.gp.raceIndex >= 3 && race.gp.wins >= 3) unlockFeat('hat-trick');
    }
    race.results = order.map((c) => ({
      name: c.name, position: c.position, time: c.finished ? c.finishTime : null,
      bestLap: c.bestLap,
    }));
    race.phase = 'finished';
    race.finished = true;
  }

  function step(dt, playerInput) {
    if (race.phase === 'finished') return;
    if (race.phase === 'countdown') {
      race.countdown -= dt;
      if (race.countdown <= 0) {
        race.phase = 'racing';
        say('GO!');
      }
      return;
    }
    race.time += dt;
    rankCars();
    const playerProgress = progressOf(player, length);
    if (player.lap === 1 && player.position > race.worstPositionLap1) {
      race.worstPositionLap1 = player.position;
    }

    for (const car of cars) {
      if (car.finished) continue;
      const drafting = findDraftTarget(car, cars, length);
      let input;
      if (car.isPlayer) {
        if (playerInput) {
          input = {
            steer: playerInput.steer || 0,
            throttle: playerInput.throttle ?? 1,
            brake: playerInput.brake || 0,
            boosting: !!playerInput.boost,
            cornerK: circuit.curveAhead(car.s + 30, Math.max(180, car.speed * 0.55)),
          };
          if (playerInput.pit) tryPit(car);
        } else {
          input = drivePlayerBot(car, circuit, dt, {
            draftTarget: drafting?.car || null,
            draftGap: drafting?.gap ?? null,
          });
          input.cornerK = circuit.curveAhead(car.s + 30, Math.max(180, car.speed * 0.55));
        }
      } else {
        car.skill = car.baseSkill * rubberBandSpeed(progressOf(car, length), playerProgress, length);
        // Track-matched rivals: faster on their strong track, slower on their weak one.
        const rival = options.rivals.find((r) => r.id === car.rivalId);
        if (rival) {
          if (rival.strongTrack === track.id) car.skill *= 1.02;
          if (rival.weakTrack === track.id) car.skill *= 0.97;
        }
        input = driveAutopilot(car, circuit, dt, null);
        input.cornerK = circuit.curveAhead(car.s + 30, Math.max(180, car.speed * 0.55));
        if (car.rivalId === 'sofia' && !car.pitDone && car.lap === 1) tryPit(car);
        else if (car.grip < 20 && !car.pitDone) tryPit(car);
      }
      const boostResult = stepDraftBoost(car, drafting, input.boosting, dt, car.isPlayer ? (bonus?.boost || 0) : 0);
      car.boosting = boostResult.boosting;
      car.drafting = !!drafting;
      // Local curvature, for the steering coupling in stepCar.
      input.curve = circuit.sampleAt(car.s).curve;
      // A "boost" is a real stint, not a flicker at the draft window's edge: count a
      // new one only if half a second has passed since the last one started.
      if (car.isPlayer && boostResult.boosting && !race.boostWasOn) {
        if (race.time - race.lastBoostAt > 0.5) car.boosts += 1;
        race.lastBoostAt = race.time;
      }
      if (car.isPlayer) race.boostWasOn = boostResult.boosting;
      stepCar(car, { ...input, boosting: boostResult.boosting }, dt, circuit, gripMul);
      placeCar(car, circuit);
      crossLine(car);
    }
    // Light contact: two cars cannot occupy the same asphalt. Push them apart
    // laterally; no speed is scrubbed, so a draft train keeps its momentum.
    for (let i = 0; i < cars.length; i += 1) {
      for (let j = i + 1; j < cars.length; j += 1) {
        const a = cars[i];
        const b = cars[j];
        if (a.finished || b.finished) continue;
        const ds = Math.abs(a.s - b.s);
        const dd = a.d - b.d;
        if (ds < 42 && Math.abs(dd) < 26) {
          const push = (26 - Math.abs(dd)) / 2 + 2;
          const dir = dd >= 0 ? 1 : -1;
          a.d += dir * push;
          b.d -= dir * push;
          placeCar(a, circuit);
          placeCar(b, circuit);
        }
      }
    }
    rankCars();
    if (player.finished) {
      // Let the rest of the field cross the line before the results are settled, so
      // nobody is shown as DNF just because the player finished first. Cap the wait.
      if (cars.every((c) => c.finished) || race.time > player.finishTime + 30) settleRace();
    }
  }

  function tryPit(car) {
    if (car.pitting > 0 || car.pitDone || car.finished) return;
    const sInLap = ((car.s % length) + length) % length;
    if (sInLap < PIT.windowStart || sInLap > PIT.windowEnd) return;
    car.pitting = PIT_TOTAL;
    if (car.isPlayer) say('PIT STOP — fresh tires');
  }

  rankCars();
  for (const car of cars) placeCar(car, circuit);
  return { race, step, rankCars, settleRace, say };
}

export { PIT_TOTAL };
