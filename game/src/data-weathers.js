// The 6 weathers. Weather is gameplay, not decoration: grip and visibility change what
// is safe, and the rain master rival (DARIO FONTE) is a different driver in the wet.
// gripMul scales cornering grip; visMul scales how far ahead the track stays readable.
export const WEATHERS = [
  {
    id: 'clear', name: 'CLEAR', desc: 'Blue sky, full grip. The fair fight.',
    gripMul: 1.0, visMul: 1.0, rain: 0, lightning: false,
    tint: 'rgba(64, 140, 255, 0.05)', sky: '#7ec8f7',
  },
  {
    id: 'cloud', name: 'CLOUD', desc: 'Grey and cool. Grip just off its best.',
    gripMul: 0.98, visMul: 0.95, rain: 0, lightning: false,
    tint: 'rgba(120, 130, 150, 0.08)', sky: '#9aa7b8',
  },
  {
    id: 'rain', name: 'RAIN', desc: 'Wet asphalt. Grip down, spray up.',
    gripMul: 0.85, visMul: 0.8, rain: 1, lightning: false,
    tint: 'rgba(70, 110, 160, 0.10)', sky: '#5d7d99',
  },
  {
    id: 'storm', name: 'STORM', desc: 'Lightning, standing water, treacherous grip.',
    gripMul: 0.75, visMul: 0.65, rain: 2, lightning: true,
    tint: 'rgba(40, 50, 90, 0.16)', sky: '#3c4a6b',
  },
  {
    id: 'fog', name: 'FOG', desc: 'Thick fog. Corners arrive late.',
    gripMul: 0.92, visMul: 0.45, rain: 0, lightning: false,
    tint: 'rgba(200, 205, 210, 0.12)', sky: '#b9c2c9',
  },
  {
    id: 'heat', name: 'HEAT', desc: 'Shimmering tarmac. Tires cook, grip fades.',
    gripMul: 0.95, visMul: 0.9, rain: 0, lightning: false,
    tint: 'rgba(255, 180, 80, 0.08)', sky: '#f7c873',
  },
];

export function weatherById(id) {
  return WEATHERS.find((w) => w.id === id) || WEATHERS[0];
}
