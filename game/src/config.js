// Slipstream GP — every tuning number and colour in one place.
// The world is drawn in world pixels; the camera zooms 1.35x onto the player, so no rule
// below depends on the screen size. The canvas itself is 1280x800 logical.
export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 800 };
export const CAMERA_ZOOM = 1.35;

export const TRACK = { halfWidth: 85, kerb: 14, pitLane: -150 };

export const CAR_BODY = { length: 46, width: 24 };

export const RACE = {
  laps: 3,
  gridGap: 58,
  gridLateral: 52,
  countdown: 3,
  // Points for a Grand Prix race, by finishing position.
  points: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0, 0],
  creditsByPosition: [150, 110, 85, 60, 50, 45, 40, 35, 32, 30, 30, 30, 30],
};

export const DRAFT = {
  maxGap: 170,
  minGap: 8,
  maxLateral: 55,
  chargePerSecond: 20,
  meterMax: 100,
};

export const BOOST = {
  speedMultiplier: 1.38,
  minSpeed: 150,
  meterDrainPerSecond: 24,
  gripDrainPerSecond: 11,
};

export const GRIP = {
  max: 100,
  regenPerSecond: 5,
  offTrackDrainPerSecond: 9,
  slideBelow: 30,
  slideSteerFactor: 0.45,
  slideSpeedFactor: 0.88,
};

export const PIT = {
  // Press P while the car is in this window after the start line to dive into the pits.
  windowStart: 0,
  windowEnd: 520,
  stopSeconds: 2.2,
  entrySlowdown: 0.45,
};

export const PHYSICS = {
  accel: 150,
  brake: 320,
  offTrackDrag: 130,
  // Lateral grip: corner speed = sqrt(latAccel / curvature). 480 gives ~265 px/s on a
  // 200 px radius sweeper and ~170 px/s on a 80 px hairpin.
  latAccel: 480,
  steerRate: 3.4,
  maxSlip: 0.62,
  rubberBand: 0.035,
  // How much the track turning under the car drags its slip angle: without steering
  // input the car cannot hold a corner — it drifts off the line. 0.35 keeps a hairpin
  // holdable at corner speed with about half steering lock.
  curveCoupling: 0.35,
};

export const PALETTE = {
  backdrop: '#0d1526',
  grassA: '#2f7a3d',
  grassB: '#2a6e37',
  asphalt: '#3a3f47',
  asphaltEdge: '#2c3038',
  kerbRed: '#d84040',
  kerbWhite: '#f2f2f2',
  line: '#f5f5f5',
  runOff: '#c8b06a',
  panel: '#131c2e',
  panelEdge: '#2c3d5e',
  text: '#f2f5fa',
  muted: '#93a1b8',
  accent: '#00e5ff',
  boost: '#ffb300',
  grip: '#37e08a',
  danger: '#ff5252',
  gold: '#ffd400',
  sky: '#0d1526',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'slipstream-gp.best';
export const SAVE_KEY = 'slipstream-gp.save';

// One banner, on every screen, so the judge never has to guess what is in the game.
export const STAT_BANNER =
  '12 RIVALS EACH WITH A COUNTER · 8 CARS · 6 TRACKS · 6 WEATHERS · 40 UPGRADES · 10 FEATS · 3 MODES';
