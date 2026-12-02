// Rival autopilot: each driver follows the racing line, brakes for corners, drafts,
// boosts on straights, and plays their style — blockers weave, late-brakers overshoot,
// drafters sit in slipstreams. Rubber-banding keeps the field close for a whole race.
import { clamp } from './random.js';
import { cornerAhead, cornerSpeed } from './track.js';
import { RIVAL_STYLES } from './data-rivals.js';

/**
 * Drive one AI car for a step. Returns the input { throttle, brake, steer, boost }
 * the physics step consumes. `field` is all cars (for draft + blocking), `playerProgress`
 * drives the rubber band.
 */
export function aiDrive(car, race, dt) {
  const { track, weather } = race;
  const style = RIVAL_STYLES[car.style] ?? RIVAL_STYLES.SMOOTH;
  const topSpeed = car.topSpeed * (1 + race.upgradesAI);
  const look = car.speed * 0.55 + 60;
  const corner = cornerAhead(track, car.s + look);
  const limit = cornerSpeed(topSpeed, corner) * (1 - style.brakeLate * 0.18);

  // --- racing line: weave when blocking, drift wide when a draft is available ---
  let targetD = car.lineOffset ?? 0;
  if (!car.isPlayer && style.weave > 0 && race.player) {
    const behind = race.player.progress - car.progress;
    if (behind > -80 && behind < 260) {
      targetD = race.player.d * 0.8 + Math.sin(race.time * 1.7 + (car.weavePhase ?? 0)) * 26 * style.weave;
    }
  }
  // Late-brakers drift to the outside on corner entry, then cut in.
  if (style.brakeLate > 0 && corner > 0.25) targetD += (car.d > 0 ? -1 : 1) * 14 * style.brakeLate;

  const dError = targetD - car.d;
  const steer = clamp(dError / 26, -1, 1) * (car.speed > 30 ? 1 : 0);

  // --- speed: brake for the corner, lift off-track, rubber-band to the player ---
  let throttle = 1;
  let brake = 0;
  if (car.speed > limit) {
    brake = clamp((car.speed - limit) / 120, 0.25, 1);
    throttle = 0;
  }
  if (Math.abs(car.d) > track.halfWidth) throttle = 0.55;

  // Rubber band: the pack stays within a few seconds of the player all race.
  if (race.player && !race.player.finished) {
    const gap = race.player.progress - car.progress;
    if (gap > 500) throttle = Math.min(1, throttle + 0.12);
    if (gap < -500) brake = Math.max(brake, 0.12);
  }

  // --- draft + boost: drafters boost most, everyone boosts on long straights ---
  // Hysteresis: once boosting, keep it up through gentle curves until the tank runs low.
  let boost = false;
  const boostCorner = car.boostActive ? 0.3 : 0.22;
  if (car.boost > 25 && corner < boostCorner && car.speed > topSpeed * 0.5) {
    const want = style.boostAggression + (car.drafting ? 0.3 : 0);
    boost = car.boostActive ? car.boost > 5 : race.rng.next() < want * dt * 8;
    if (car.drafting && car.boost > 60) boost = true;
  }
  return { throttle, brake, steer, boost };
}

/** Is `car` in another car's slipstream? Returns the car ahead, or null. */
export function findDraftTarget(car, cars) {
  let best = null;
  let bestGap = 120;
  for (const other of cars) {
    if (other === car || other.finished) continue;
    const gap = other.s - car.s;
    if (gap > 4 && gap < 120 && Math.abs(other.d - car.d) < 42 && gap < bestGap) {
      best = other;
      bestGap = gap;
    }
  }
  return best;
}

/** Soft car-to-car contact: push overlapping cars apart laterally, scrub a little speed. */
export function resolveCarContact(cars, track) {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i];
      const b = cars[j];
      const ds = Math.abs(a.s - b.s);
      const dd = a.d - b.d;
      if (ds < 34 && Math.abs(dd) < 30) {
        const push = (30 - Math.abs(dd)) * 0.5 * Math.sign(dd || 1);
        a.d += push * 0.5;
        b.d -= push * 0.5;
        const slower = a.speed < b.speed ? a : b;
        slower.speed *= 0.995;
      }
    }
  }
}
