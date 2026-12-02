// The 6 tracks. Each is a closed loop of control points (world units, 2400 x 1600 arena)
// sampled into a dense centerline by track.js. Shapes are deliberately different:
// an oval, a hairpin city, switchbacks, sweepers, a 90-degree street circuit, a ridge mix.
export const TRACKS = [
  {
    id: 'sunset-oval', name: 'SUNSET OVAL', shape: 'High-speed oval', lengthLabel: '3.2 km',
    bestLap: 26.5, points: [[300, 400], [600, 220], [1200, 180], [1800, 200], [2100, 380], [2100, 700], [1900, 950], [1200, 1000], [600, 980], [320, 760]],
    surface: 'sunset', sky: '#ff9f5a', ground: '#3d8b40',
  },
  {
    id: 'harbor-hairpins', name: 'HARBOR HAIRPINS', shape: 'City hairpins', lengthLabel: '4.4 km',
    bestLap: 37.3, points: [[300, 300], [900, 260], [1500, 300], [2050, 320], [2100, 620], [1600, 640], [1550, 900], [2050, 940], [2050, 1180], [1200, 1200], [700, 1150], [650, 850], [300, 800]],
    surface: 'city', sky: '#7fb3e8', ground: '#5a6b7a',
  },
  {
    id: 'canyon-switchbacks', name: 'CANYON SWITCHBACKS', shape: 'Mountain S-curves', lengthLabel: '4.2 km',
    bestLap: 35.8, points: [[400, 350], [1000, 280], [1500, 420], [1100, 620], [600, 600], [900, 820], [1500, 780], [2050, 850], [1900, 1100], [1200, 1150], [650, 1050], [380, 800]],
    surface: 'canyon', sky: '#e8a56b', ground: '#a8763e',
  },
  {
    id: 'jungle-loop', name: 'JUNGLE LOOP', shape: 'Long sweepers + chicane', lengthLabel: '3.6 km',
    bestLap: 33.1, points: [[350, 500], [800, 250], [1500, 220], [2050, 420], [2000, 800], [1500, 950], [1700, 1150], [1100, 1200], [700, 1000], [900, 800], [500, 850]],
    surface: 'jungle', sky: '#8fd0ff', ground: '#2c6e35',
  },
  {
    id: 'neon-docks', name: 'NEON DOCKS', shape: '90-degree street circuit', lengthLabel: '5.0 km',
    bestLap: 42.4, points: [[350, 300], [1200, 300], [2050, 300], [2050, 700], [1300, 700], [1300, 1050], [2050, 1050], [2050, 1200], [600, 1200], [600, 800], [350, 800]],
    surface: 'night', sky: '#1b2340', ground: '#232a3d',
  },
  {
    id: 'storm-ridge', name: 'STORM RIDGE', shape: 'Fast sweepers + hairpin', lengthLabel: '3.5 km',
    bestLap: 31.9, points: [[300, 450], [900, 250], [1600, 280], [2100, 500], [2050, 900], [1500, 800], [1400, 1150], [800, 1180], [700, 850], [350, 900]],
    surface: 'ridge', sky: '#9aa5b1', ground: '#4a6741',
  },
];

export function trackById(id) {
  return TRACKS.find((track) => track.id === id) ?? TRACKS[0];
}
