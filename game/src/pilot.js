// The rival autopilot: the same physics as the player, steered by looking at the corner
// ahead. It picks a racing line (inside of the next corner), a target speed from the
// curvature ahead, and boosts on the straights — with a rubber band that keeps the pack
// close without ever gifting a win. The player's own autopilot (screenshots, sim) is
// this same code with skill 1 and no rubber band.
import { BOOST, PHYSICS } from './config.js';

const BOOST_CURVE = 0.004;

/** Steer toward a lateral target: proportional on the offset, damped on the slip angle. */
function steerToward(car, targetD) {
  const error = targetD - car.d;
  const steer = error * 0.045 - car.slip * 1.4;
  return Math.max(-1, Math.min(1, steer));
}

export function driveAutopilot(car, circuit, dt, context) {
  const look = Math.max(180, car.speed * 0.55);
  const ahead = circuit.curveAhead(car.s + 30, look);
  const signed = circuit.sampleAt(car.s + 90).curve;
  // Racing line: drift to the inside of the next corner, up to 45 px off the centre.
  const line = Math.max(-45, Math.min(45, -signed * 2600));
  const steer = steerToward(car, line);
  const boosting = ahead < BOOST_CURVE && car.boost > 35 && car.speed > BOOST.minSpeed && car.grip > 45;
  return {
    steer,
    throttle: 1,
    brake: 0,
    boosting,
    cornerK: ahead,
  };
}

/**
 * The player's stand-in for screenshots and the Node sim: same pilot, full skill, and it
 * drafts the car ahead when one is there — tucks in behind to charge the meter, then
 * pulls out and spends the boost on the next straight to make the pass. The overtake
 * commits (hysteresis): once it starts, it keeps boosting until the meter is low or the
 * pass is done, so the boost meter cannot flicker at the start threshold.
 */
export function drivePlayerBot(car, circuit, dt, context) {
  const base = driveAutopilot(car, circuit, dt, context);
  const target = context && context.draftTarget;
  const gap = context && context.draftGap;
  if (car.overtaking) {
    // Commit to the pass: it ends when the victim is behind, the meter is low, the
    // tires are gone, or the victim is gone — never just because the pull-out broke
    // the draft window.
    const victim = car.overtakeVictim;
    const done = !victim || victim.finished || victim.s < car.s - 10 || car.boost < 20 || car.grip < 35;
    if (done) {
      car.overtaking = false;
      car.overtakeVictim = null;
    } else {
      const side = victim.d >= 0 ? -1 : 1;
      base.steer = Math.max(-1, Math.min(1, ((victim.d + side * 70) - car.d) * 0.05 - car.slip * 1.2));
      base.boosting = true;
      return base;
    }
  }
  if (target) {
    // Only start a pass where the corner ahead can be taken near full speed, and
    // whenever there is half a meter — waiting for a long straight would leave the
    // bot sitting in traffic all race on the twisty tracks.
    const cornerK = circuit.curveAhead(car.s + 30, 220);
    const cornerSpeed = cornerK > 0.0004
      ? Math.sqrt(PHYSICS.latAccel * (car.gripBase / 100) / cornerK)
      : car.topSpeed * 1.2;
    const canPass = cornerSpeed > car.topSpeed * 0.7;
    // Grip is the real budget: never start a pass on worn tires, or the boost that
    // wins the position costs the next two corners.
    if (car.boost > 50 && gap < 130 && canPass && car.grip > 55) {
      car.overtaking = true;
      car.overtakeVictim = target;
      const side = target.d >= 0 ? -1 : 1;
      base.steer = Math.max(-1, Math.min(1, ((target.d + side * 70) - car.d) * 0.05 - car.slip * 1.2));
      base.boosting = true;
      return base;
    }
    // Tuck in behind the leader instead of pulling alongside: hold the line, keep the tow.
    const tuck = Math.max(-1, Math.min(1, (target.d - car.d) * 0.05 - car.slip * 1.2));
    base.steer = tuck;
    base.boosting = false;
  }
  return base;
}

/**
 * Rubber band: a rival behind the player gets a little faster, one ahead a little slower.
 * `carProgress` and `playerProgress` are total race progress (lap * length + s).
 * Returns a multiplier for the rival's skill for this step.
 */
export function rubberBandSpeed(carProgress, playerProgress, trackLength) {
  const gap = (playerProgress - carProgress) / trackLength;
  if (gap > 0.12) return 1 + PHYSICS.rubberBand;
  if (gap < -0.12) return 1 - PHYSICS.rubberBand;
  return 1;
}

export { BOOST_CURVE };
