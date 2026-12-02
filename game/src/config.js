// Slipstream GP — shared constants for every module.
export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 800 };
export const TRACK = {
  halfWidth: 46,
  runoff: 30,
  pitLaneD: 84,
  pitStart: 0.0,
  pitEnd: 0.055,
};
export const RACE = { laps: 3, cars: 12, countdownSeconds: 3 };
export const DRAFT = { range: 120, lane: 42, chargePerSecond: 26 };
export const COLORS = {
  grass: '#2f7d32',
  grassDark: '#2a6e2d',
  asphalt: '#3a3f47',
  asphaltLight: '#444a54',
  curbRed: '#e33e2b',
  curbWhite: '#f2f2f2',
  lineWhite: '#f5f5f5',
  lineYellow: '#ffd23e',
  hudBg: 'rgba(8, 12, 20, 0.82)',
  hudEdge: '#ffd23e',
  bannerBg: '#0b1e3a',
  bannerText: '#ffffff',
  accent: '#ffd23e',
  boost: '#22d3ee',
  grip: '#4ade80',
  danger: '#ef4444',
};
