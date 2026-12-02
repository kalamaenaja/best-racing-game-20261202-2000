// Screenshot scenes behind ?shot=cover|climax|garage|codex. Each one plays the real
// rules forward from a fresh race for a fixed amount of sim time, steered by the same
// AI autopilot the rivals use, so the frame is what a real game looks like and the
// same seed always gives the same frame (the starter kit's shots.js pattern).
import { createRace, stepRace } from './race.js';
import { aiDrive } from './ai.js';
import { carById } from './data-cars.js';
import { trackById } from './data-tracks.js';
import { weatherById } from './data-weathers.js';
import { STEP } from './config.js';

function runSim(race, until, maxSeconds) {
  const steps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = aiDrive(race.player, race, STEP);
    stepRace(race, input, STEP);
    if (until(race)) break;
  }
}

/** Set `game` to the named scene and return the screen to draw. */
export function stageShot(name, game) {
  if (name === 'garage') {
    game.screen = 'garage';
    game.credits = 1250;
    game.owned = ['engine-1', 'engine-2', 'tires-1', 'tires-2', 'aero-1', 'boost-1'];
    return 'garage';
  }
  if (name === 'codex') {
    game.screen = 'codex';
    game.tab = 'rivals';
    return 'codex';
  }
  if (name === 'climax') {
    const race = createRace({
      trackDef: trackById('storm-ridge'),
      weather: weatherById('storm'),
      carDef: carById('falcon'),
      mode: 'sprint',
      seed: 11,
      upgrades: { topSpeed: 0, accel: 0, gripMax: 0, boostMax: 0, handling: 0 },
    });
    runSim(race, (r) => r.player.lap >= 3 && r.player.s > r.track.length - 700, 320);
    race.player.boost = 82;
    race.player.boosting = true;
    race.player.grip = 44;
    game.race = race;
    game.screen = 'race';
    return 'race';
  }
  // Default: cover — bright day race, mid-pack, lap 2, draft charging.
  const race = createRace({
    trackDef: trackById('sunset-oval'),
    weather: weatherById('clear'),
    carDef: carById('comet'),
    mode: 'sprint',
    seed: 7,
    upgrades: { topSpeed: 0, accel: 0, gripMax: 0, boostMax: 0, handling: 0 },
  });
  runSim(race, (r) => r.player.lap >= 2 && r.time > 18, 120);
  race.player.boost = 64;
  race.player.grip = 71;
  game.race = race;
  game.screen = 'race';
  return 'race';
}
