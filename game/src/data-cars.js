// The 8 cars the player can pick. Each plays differently: top speed, acceleration,
// grip capacity and boost tank trade against each other. Silhouette is drawn from `body`.
export const CARS = [
  { id: 'comet', name: 'COMET GT', color: '#ff3b30', body: 'coupe', topSpeed: 342, accel: 128, gripMax: 100, boostMax: 100, handling: 1.0, price: 0, blurb: 'Balanced all-rounder. Forgiving in the corners.' },
  { id: 'falcon', name: 'FALCON F1', color: '#ff9f0a', body: 'openwheel', topSpeed: 368, accel: 142, gripMax: 88, boostMax: 90, handling: 1.12, price: 0, blurb: 'Fastest on the straight. Slides when grip runs low.' },
  { id: 'badger', name: 'BADGER 4X4', color: '#34c759', body: 'truck', topSpeed: 318, accel: 118, gripMax: 128, boostMax: 110, handling: 0.9, price: 0, blurb: 'Grips like glue. Slow on the straight, fearless off-line.' },
  { id: 'wasp', name: 'WASP KART', color: '#ffd60a', body: 'kart', topSpeed: 330, accel: 168, gripMax: 92, boostMax: 130, handling: 1.18, price: 0, blurb: 'Rocket acceleration, huge boost tank. Tiny and twitchy.' },
  { id: 'orca', name: 'ORCA LMP', color: '#0a84ff', body: 'prototype', topSpeed: 356, accel: 134, gripMax: 104, boostMax: 100, handling: 1.06, price: 0, blurb: 'Endurance prototype. Strong everywhere, best nowhere.' },
  { id: 'viper', name: 'VIPER S', color: '#bf5af2', body: 'coupe', topSpeed: 350, accel: 136, gripMax: 96, boostMax: 116, handling: 1.04, price: 0, blurb: 'Boost-hungry sprinter. Draft, boost, repeat.' },
  { id: 'titan', name: 'TITAN HAULER', color: '#8e8e93', body: 'truck', topSpeed: 312, accel: 108, gripMax: 140, boostMax: 96, handling: 0.86, price: 0, blurb: 'A wall on wheels. Nobody pushes Titan off the line.' },
  { id: 'zephyr', name: 'ZEPHYR EV', color: '#64d2ff', body: 'prototype', topSpeed: 360, accel: 150, gripMax: 94, boostMax: 124, handling: 1.08, price: 0, blurb: 'Silent electric punch. Instant torque out of every corner.' },
];

export function carById(id) {
  return CARS.find((car) => car.id === id) ?? CARS[0];
}
