// The 6 weathers. Each changes grip and visibility — weather is a racing decision,
// not decoration. The grip multiplier and the on-screen effect are both shown in-race.
export const WEATHERS = [
  { id: 'clear', name: 'CLEAR', icon: '☀', grip: 1.0, visibility: 1.0, blurb: 'Perfect grip. Draft hard, boost early.' },
  { id: 'rain', name: 'RAIN', icon: '🌧', grip: 0.72, visibility: 0.85, blurb: 'Slick asphalt. Grip drains faster, braking zones grow.' },
  { id: 'fog', name: 'FOG', icon: '🌫', grip: 0.9, visibility: 0.45, blurb: 'You can barely see the next corner. Brake on the markers.' },
  { id: 'dusk', name: 'DUSK', icon: '🌇', grip: 0.95, visibility: 0.9, blurb: 'Low sun, long shadows. The track cools and grip fades.' },
  { id: 'night', name: 'NIGHT', icon: '🌙', grip: 0.92, visibility: 0.6, blurb: 'Headlights only. Rivals appear out of the dark.' },
  { id: 'storm', name: 'STORM', icon: '⛈', grip: 0.65, visibility: 0.7, blurb: 'Rain plus gusts that shove the car sideways. Survive it.' },
];

export function weatherById(id) {
  return WEATHERS.find((weather) => weather.id === id) ?? WEATHERS[0];
}
