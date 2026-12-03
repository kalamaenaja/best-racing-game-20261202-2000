// One car's physics step, in s/d coordinates along the circuit. Shared by the player and
// the AI: both are cars with a speed, a lateral offset, a slip angle and a target speed set
// by the corner ahead. Steering changes the slip angle; the slip angle moves the car across
// the track; speed chases the corner-limited target. Pure — no window, no drawing.
import { BOOST, GRIP, PHYSICS, TRACK } from './config.js';

/** Seconds of a pit stop spent stationary on fresh tires. */
const PIT_STOP_SECONDS = 2.2;

/** A fresh car on the grid. `s` is just behind the start line, `d` the grid slot offset. */
export function makeCar(spec) {
  return {
    name: spec.name,
    color: spec.color,
    dark: spec.dark || '#222',
    shape: spec.shape || 'wedge',
    isPlayer: !!spec.isPlayer,
    rivalId: spec.rivalId || null,
    topSpeed: spec.topSpeed,
    accel: spec.accel,
    gripBase: spec.grip,
    boostPower: spec.boostPower,
    skill: spec.skill ?? 1,
    baseSkill: spec.skill ?? 1,
    aggression: spec.aggression ?? 0.5,
    s: spec.s,
    d: spec.d,
    speed: 0,
    slip: 0,
    lap: 0,
    finished: false,
    finishTime: 0,
    lastLapTime: 0,
    bestLap: 0,
    lapStart: 0,
    position: 0,
    pitting: 0,
    pitDone: false,
    overtaking: false,
    overtakeVictim: null,
    onTrack: true,
    boost: 25,
    grip: GRIP.max,
    draftTime: 0,
    boostTime: 0,
    boosts: 0,
    sliding: false,
    hint: 0,
    x: 0,
    y: 0,
    angle: 0,
  };
}

/**
 * Step one car. `steer` is -1..1 (left..right), `throttle` 0..1, `brake` 0..1,
 * `boosting` whether the boost is on this step, `cornerK` the worst curvature ahead,
 * `gripMul` the weather x track grip multiplier. Returns nothing; the car is mutated.
 */
export function stepCar(car, input, dt, circuit, gripMul) {
  if (car.finished) return;
  if (car.pitting > 0) {
    // Pit stop: pull into the pit lane, stop, fresh tires, then go. The timer covers the
    // whole stop; the car only moves again once it has run out.
    car.pitting -= dt;
    car.d += (TRACK.pitLane - car.d) * Math.min(1, 3 * dt);
    if (car.pitting > PIT_STOP_SECONDS) {
      car.speed = Math.max(0, car.speed - PHYSICS.brake * 2.4 * dt);
    } else {
      car.speed = 0;
    }
    car.s += car.speed * dt;
    if (car.pitting <= 0 && !car.pitDone) {
      car.grip = GRIP.max;
      car.pitDone = true;
    }
    return;
  }

  // Corner speed limit from lateral grip: v = sqrt(latAccel / curvature).
  const latAccel = PHYSICS.latAccel * (car.gripBase / 100) * gripMul * (car.grip / GRIP.max * 0.55 + 0.45);
  const cornerSpeed = input.cornerK > 0.0004
    ? Math.sqrt(latAccel / input.cornerK)
    : car.topSpeed * 1.2;
  let target = Math.min(car.topSpeed * car.skill, cornerSpeed);
  if (input.boosting) target *= BOOST.speedMultiplier * (0.9 + 0.1 * car.boostPower);
  if (car.sliding) target *= GRIP.slideSpeedFactor;

  if (input.throttle > 0) {
    car.speed += car.accel * input.throttle * dt;
    if (car.speed > target) car.speed = Math.max(target, car.speed - PHYSICS.brake * dt * 0.5);
  } else if (input.brake > 0) {
    car.speed = Math.max(0, car.speed - PHYSICS.brake * input.brake * dt);
  } else {
    car.speed = Math.max(0, car.speed - 26 * dt);
  }
  if (!car.onTrack) car.speed = Math.max(0, car.speed - PHYSICS.offTrackDrag * dt);
  if (car.speed > target) car.speed = Math.max(target, car.speed - PHYSICS.brake * 0.6 * dt);

  // Steering: slip angle chases the steered angle; low grip halves the response.
  // The track also turns under the car: its curvature drags the slip angle, so holding
  // a corner takes real steering input — a car that is never steered drifts off the
  // line and onto the grass.
  const steerAuthority = car.sliding ? GRIP.slideSteerFactor : 1;
  const wantedSlip = input.steer * PHYSICS.maxSlip * steerAuthority;
  const rate = PHYSICS.steerRate * (0.5 + 0.5 * (car.grip / GRIP.max));
  car.slip += (wantedSlip - car.slip) * Math.min(1, rate * dt);
  car.slip -= (input.curve || 0) * car.speed * PHYSICS.curveCoupling * dt;
  car.slip = Math.max(-1.2, Math.min(1.2, car.slip));
  if (car.sliding) {
    // A sliding car drifts outward, away from the corner's inside.
    car.d += Math.sign(input.cornerK || 1) * -34 * dt * (1 - car.grip / GRIP.slideBelow);
  }
  car.d += Math.sin(car.slip) * car.speed * dt;
  car.s += Math.cos(car.slip) * car.speed * dt;

  // Off the asphalt: drag and grip loss, and the car cannot leave the world.
  const half = TRACK.halfWidth;
  car.onTrack = Math.abs(car.d) <= half + 6;
  if (Math.abs(car.d) > half + 90) {
    car.d = Math.sign(car.d) * (half + 90);
    car.speed *= 0.985;
  }
}

/** Write the car's world position from its s/d, for the renderer and the minimap. */
export function placeCar(car, circuit) {
  const p = circuit.worldAt(car.s, car.d);
  car.x = p.x;
  car.y = p.y;
  car.angle = p.angle + car.slip;
  car.hint = circuit.nearestIndex(car.x, car.y, car.hint);
}
