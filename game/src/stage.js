// The screenshot scenes behind ?shot=cover|climax|garage|codex. Each race scene plays the
// real rules forward from a fresh race, steered by the same autopilot that drives the
// player in the Node sim, until a chosen dramatic moment — so the frame is what a real
// game looks like, and the same seed always gives the same frame.
import { STEP } from './config.js';

/** How long, at most, a scene may simulate before the frame is taken. */
const MAX_SECONDS = 200;

/**
 * Describe the named scene. Race scenes give the track/weather and a stop condition
 * over the live race; menu scenes give the screen and a staged save to show.
 */
export function describeShot(name) {
  if (name === 'climax') {
    return {
      kind: 'race',
      trackId: 'ridge',
      weatherId: 'storm',
      seed: 11,
      botSkill: 0.97,
      stopAt(race) {
        const inLap = ((race.player.s % race.circuit.length) + race.circuit.length) % race.circuit.length;
        return race.player.lap >= 3 && inLap > race.circuit.length * 0.55;
      },
    };
  }
  if (name === 'garage') {
    return {
      kind: 'menu',
      screen: 'garage',
      savePatch: {
        credits: 850,
        owned: ['engine-1', 'engine-2', 'aero-1', 'tires-1', 'tires-2', 'boost-1', 'boost-2'],
      },
    };
  }
  if (name === 'codex') {
    return { kind: 'menu', screen: 'codex', savePatch: {} };
  }
  // cover (default): lap 2, mid-pack, tucked in a rival's slipstream, boost charging.
  return {
    kind: 'race',
    trackId: 'sunset',
    weatherId: 'clear',
    seed: 7,
    botSkill: 1,
    stopAt(race) {
      return race.player.lap >= 2 && race.player.drafting && race.player.draftTime > 1.5;
    },
  };
}

/** Run the race forward with the autopilot until `desc.stopAt` is true. Returns steps run. */
export function playToMoment(controller, desc) {
  const race = controller.race;
  if (desc.botSkill && desc.botSkill !== 1) {
    race.player.skill = desc.botSkill;
    race.player.baseSkill = desc.botSkill;
  }
  const maxSteps = Math.floor(MAX_SECONDS / STEP);
  let steps = 0;
  while (steps < maxSteps) {
    controller.step(STEP, null);
    steps += 1;
    if (race.phase === 'finished') break;
    if (desc.stopAt(race)) break;
  }
  return steps;
}
