// The 6 tracks. Each is a closed loop of control points (world pixels, ~2600x1800 world)
// joined by a Catmull-Rom spline. The shapes are deliberately different — oval, S-curves,
// hairpins, chicanes, sweepers, tight mountain twists — so a screenshot of any one of them
// is recognisable at a glance. bestLap is filled in by the autopilot sim (sim.mjs) and
// shown on the track-select screen.
export const TRACKS = [
  {
    id: 'sunset', name: 'SUNSET OVAL', desc: 'Flat-out oval. Drafting decides it.',
    points: [
      [153, 900], [287, 360], [895, 198], [1705, 198], [2313, 360],
      [2448, 900], [2313, 1440], [1705, 1602], [895, 1602], [287, 1440],
    ],
    laps: 3, grip: 1.0, weather: 'clear', bestLap: 20.32,
  },
  {
    id: 'harbor', name: 'HARBOR S', desc: 'S-curves past the docks. Brake late, twice.',
    points: [
      [153, 900], [355, 333], [963, 252], [1368, 495], [1570, 711],
      [1908, 441], [2313, 360], [2448, 900], [2245, 1508], [1570, 1602],
      [1165, 1278], [828, 1602], [287, 1440],
    ],
    laps: 3, grip: 0.98, weather: 'cloud', bestLap: 24.23,
  },
  {
    id: 'canyon', name: 'CANYON HAIRPIN', desc: 'Two hairpins cut into the rock. Grip is king.',
    points: [
      [220, 900], [355, 293], [1165, 158], [1975, 225], [2380, 630],
      [2178, 900], [2380, 1170], [1975, 1575], [1165, 1643], [355, 1508],
      [153, 1103],
    ],
    laps: 3, grip: 0.97, weather: 'heat', bestLap: 24,
  },
  {
    id: 'city', name: 'CITY CHICANE', desc: 'Concrete chicanes. One mistake, one wall.',
    points: [
      [220, 360], [625, 198], [1030, 387], [1435, 198], [1975, 333],
      [2380, 360], [2583, 900], [2380, 1440], [1840, 1602], [1435, 1413],
      [895, 1602], [490, 1467], [220, 1440], [18, 900],
    ],
    laps: 3, grip: 1.0, weather: 'clear', bestLap: 23.02,
  },
  {
    id: 'forest', name: 'FOREST LOOP', desc: 'Long sweepers under the trees. Carry speed.',
    points: [
      [85, 900], [287, 252], [1030, 131], [1840, 198], [2515, 427],
      [2650, 900], [2448, 1440], [1705, 1643], [895, 1575], [153, 1373],
    ],
    laps: 3, grip: 0.99, weather: 'fog', bestLap: 21.9,
  },
  {
    id: 'ridge', name: 'STORM RIDGE', desc: 'Tight mountain twists in the storm. Survive it.',
    points: [
      [220, 765], [490, 225], [1030, 158], [1435, 427], [1840, 198],
      [2313, 360], [2583, 765], [2380, 1170], [1908, 1035], [1705, 1440],
      [1165, 1643], [625, 1440], [355, 1103], [153, 968],
    ],
    laps: 3, grip: 0.96, weather: 'storm', bestLap: 25.25,
  },
];

export function trackById(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}
