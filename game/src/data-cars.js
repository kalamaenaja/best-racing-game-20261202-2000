// The 8 cars. Every car has a different top speed, acceleration, base grip and boost
// strength, plus its own silhouette and paint, so the choice on the car-select screen
// is a real tradeoff, not a colour swap. Stats are in px/s (speed) and px/s^2 (accel).
export const CARS = [
  {
    id: 'comet',
    name: 'COMET R',
    blurb: 'Balanced all-rounder. Forgiving in the rain.',
    topSpeed: 318, accel: 155, grip: 100, boostPower: 1.0,
    color: '#ff5252', dark: '#8f1d1d', shape: 'wedge',
  },
  {
    id: 'falcon',
    name: 'FALCON S',
    blurb: 'Fastest on the straights, loose in the corners.',
    topSpeed: 342, accel: 148, grip: 88, boostPower: 1.1,
    color: '#00e5ff', dark: '#0a5f73', shape: 'dart',
  },
  {
    id: 'viper',
    name: 'VIPER X',
    blurb: 'Rocket acceleration. Eats its tires alive.',
    topSpeed: 322, accel: 178, grip: 92, boostPower: 1.15,
    color: '#7dff5e', dark: '#2c6e1a', shape: 'wedge',
  },
  {
    id: 'aurora',
    name: 'AURORA GT',
    blurb: 'Grips like glue. Slow to get going.',
    topSpeed: 308, accel: 142, grip: 112, boostPower: 0.9,
    color: '#c77dff', dark: '#4d2a86', shape: 'rounded',
  },
  {
    id: 'thunder',
    name: 'THUNDERBOLT',
    blurb: 'Boost hits hardest. Grip fades fast under it.',
    topSpeed: 330, accel: 160, grip: 94, boostPower: 1.3,
    color: '#ffd400', dark: '#8a6d00', shape: 'longnose',
  },
  {
    id: 'nebula',
    name: 'NEBULA',
    blurb: 'Smooth and steady. Never slides, never sprints.',
    topSpeed: 312, accel: 150, grip: 106, boostPower: 0.95,
    color: '#ff8fd1', dark: '#7a2b57', shape: 'rounded',
  },
  {
    id: 'hornet',
    name: 'HORNET',
    blurb: 'Darts through chicanes. Tiny top speed.',
    topSpeed: 300, accel: 170, grip: 104, boostPower: 1.0,
    color: '#ff9f1c', dark: '#8a5200', shape: 'dart',
  },
  {
    id: 'phoenix',
    name: 'PHOENIX',
    blurb: 'The veteran. Good everywhere, best nowhere.',
    topSpeed: 324, accel: 158, grip: 98, boostPower: 1.05,
    color: '#f2f5fa', dark: '#5d6b80', shape: 'longnose',
  },
];

export function carById(id) {
  return CARS.find((c) => c.id === id) || CARS[0];
}
