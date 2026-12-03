// The slipstream model, pure functions over a car's state: drafting charges BOOST, boosting
// spends it and burns GRIP, and low grip makes the car slide. No drawing, no browser — the
// Node sim imports this directly, so the race you see is the race the sim measures.
import { BOOST, DRAFT, GRIP } from './config.js';

/** Find the car directly ahead of `car` on the same stretch of track, if any. */
export function findDraftTarget(car, cars, trackLength) {
  let best = null;
  let bestGap = Infinity;
  for (const other of cars) {
    if (other === car || other.finished) continue;
    let gap = other.s - car.s;
    if (gap < 0) gap += trackLength;
    if (gap < DRAFT.minGap || gap > DRAFT.maxGap) continue;
    if (Math.abs(other.d - car.d) > DRAFT.maxLateral) continue;
    if (gap < bestGap) {
      bestGap = gap;
      best = other;
    }
  }
  return best === null ? null : { car: best, gap: bestGap };
}

/**
 * One step of the draft/boost/grip economy. `wantsBoost` is the player's (or AI's) boost
 * key; `drafting` is the car found ahead. Returns what changed, for HUD and feats.
 */
export function stepDraftBoost(car, drafting, wantsBoost, dt, chargeBonus) {
  const events = { drafted: false, boosted: false, slid: false };
  if (drafting) {
    car.boost = Math.min(DRAFT.meterMax, car.boost + DRAFT.chargePerSecond * (1 + chargeBonus) * dt);
    car.draftTime += dt;
    events.drafted = true;
  }
  const boosting = wantsBoost && car.boost > 0 && car.speed > BOOST.minSpeed;
  if (boosting) {
    car.boost = Math.max(0, car.boost - BOOST.meterDrainPerSecond * dt);
    car.grip = Math.max(0, car.grip - BOOST.gripDrainPerSecond * dt);
    car.boostTime += dt;
    car.boosts = car.boosts || 0;
    events.boosted = true;
  } else if (car.onTrack) {
    car.grip = Math.min(GRIP.max, car.grip + GRIP.regenPerSecond * dt);
  }
  if (!car.onTrack) {
    car.grip = Math.max(0, car.grip - GRIP.offTrackDrainPerSecond * dt);
  }
  car.sliding = car.grip < GRIP.slideBelow;
  if (car.sliding) events.slid = true;
  return { ...events, boosting };
}

/** A fresh draft/boost/grip state for a car at the start of a race. */
export function freshDraftState() {
  return { boost: 25, grip: GRIP.max, draftTime: 0, boostTime: 0, boosts: 0, sliding: false };
}
