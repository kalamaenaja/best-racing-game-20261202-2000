// Car physics: one fixed step of arcade racing. Cars live in (s, d) track coordinates,
// so steering is lateral velocity, corners are speed limits, and grip is the resource
// that boost and hard steering burn. All speeds are px/s on a ~2400x1600 world.
import { clamp, lerp } from './random.js';
import { cornerAhead as cornerAt, cornerSpeed as cornerLimit, pointAt } from './track.js';

const BASE_DRAG = 0.12;
const BOOST_ACCEL = 260;
const BOOST_TOP = 1.28;
const BOOST_DRAIN = 34;
const BOOST_GRIP_DRAIN = 7;
const GRIP_REGEN = 5;
const HARD_STEER_GRIP_DRAIN = 9;

/**
 * Advance one car one fixed step. `input` is { throttle, brake, steer, boost }.
 * `env` is { track, weather, drafting, inPit, upgrades }.
 * Mutates the car and returns a flags object for effects and HUD.
 */
export function stepCar(car, input, env, dt) {
  const { track, weather } = env;
  const flags = { boosting: false, drafting: !!env.drafting, offTrack: false, scraping: false, pitting: false, sliding: false };
  const gripFactor = weather.grip * (car.grip < 30 ? 0.55 : 1);
  const topSpeed = car.topSpeed * (1 + env.upgrades.topSpeed) * (car.speedBoost ?? 1);
  const corner = cornerAt(track, car.s + car.speed * 0.55);
  const limit = cornerLimit(topSpeed, corner);

  // --- longitudinal: throttle, brake, drag, boost ---
  if (input.throttle > 0) car.speed += car.accel * (1 + env.upgrades.accel) * input.throttle * dt;
  if (input.brake > 0) car.speed -= 420 * input.brake * dt;
  car.speed -= car.speed * BASE_DRAG * dt;
  if (input.boost && car.boost > 1 && car.speed > 40) {
    car.speed += BOOST_ACCEL * dt;
    car.boost = Math.max(0, car.boost - BOOST_DRAIN * dt);
    car.grip = Math.max(0, car.grip - BOOST_GRIP_DRAIN * dt);
    flags.boosting = true;
    if (!car.boostActive) { car.boostActive = true; car.boostsUsed += 1; }
  } else {
    car.boostActive = false;
  }
  const cap = flags.boosting ? topSpeed * BOOST_TOP : topSpeed;
  if (car.speed > cap) car.speed = Math.max(cap, car.speed - 300 * dt);
  if (car.speed < 0) car.speed = 0;

  // --- corners: too fast through a corner burns grip and scrubs speed ---
  if (car.speed > limit) {
    const over = (car.speed - limit) / topSpeed;
    car.grip = Math.max(0, car.grip - over * 26 * dt * 60 * 0.16);
    car.speed -= over * 90 * dt;
    if (over > 0.12) flags.sliding = true;
  }

  // --- steering: lateral velocity, damped; low grip slides the car wide ---
  const steerAuthority = car.handling * (1 + env.upgrades.handling) * gripFactor;
  const targetDV = input.steer * 260 * steerAuthority;
  car.dVel = lerp(car.dVel, targetDV, clamp(8 * dt, 0, 1));
  car.d += car.dVel * dt;
  car.slip = clamp(car.dVel / 260, -1, 1) * (car.speed / topSpeed);
  if (Math.abs(car.dVel) > 130 && car.speed > topSpeed * 0.45) {
    car.grip = Math.max(0, car.grip - HARD_STEER_GRIP_DRAIN * dt * Math.abs(car.dVel) / 260);
    flags.sliding = true;
  }

  // --- off track: grass drags, the wall scrapes ---
  const edge = track.halfWidth;
  const wall = edge + 30;
  if (Math.abs(car.d) > edge) {
    flags.offTrack = true;
    car.speed -= car.speed * 0.55 * dt;
    if (Math.abs(car.d) > wall) {
      car.d = Math.sign(car.d) * wall;
      car.dVel *= -0.25;
      car.speed *= 1 - 0.5 * dt * 10;
      flags.scraping = true;
      if (car.speed > 60) car.speed -= 120 * dt;
    }
  }

  // --- draft charges boost; grip recovers on a calm straight ---
  if (flags.drafting && !flags.boosting) {
    car.boost = Math.min(car.boostMax * (1 + env.upgrades.boostMax), car.boost + 26 * dt);
    car.draftSeconds += dt;
  }
  if (!flags.boosting && Math.abs(input.steer) < 0.3 && !flags.offTrack) {
    car.grip = Math.min(car.gripMax * (1 + env.upgrades.gripMax), car.grip + GRIP_REGEN * dt);
  }

  // --- pit lane: slow through the box to refill grip and boost ---
  if (env.inPit && car.speed < 150) {
    car.grip = Math.min(car.gripMax * (1 + env.upgrades.gripMax), car.grip + 45 * dt);
    car.boost = Math.min(car.boostMax * (1 + env.upgrades.boostMax), car.boost + 45 * dt);
    flags.pitting = true;
  }

  // --- advance along the track ---
  car.s += car.speed * dt;
  return flags;
}

/** World position and heading for a car, for rendering and collisions. */
export function carWorld(track, car) {
  const p = pointAt(track, car.s, car.d);
  return { x: p.x, y: p.y, angle: p.angle + car.slip * 0.35 };
}
