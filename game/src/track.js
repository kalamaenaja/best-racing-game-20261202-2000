// Track geometry: a closed Catmull-Rom loop sampled into a dense centerline.
// Cars live in (s, d) coordinates — s is distance along the loop, d is lateral offset —
// so the racing line, collisions and off-track checks never need a nearest-point search.
import { clamp } from './random.js';

const SAMPLE_STEP = 6;

/** Sample a closed Catmull-Rom spline through `points` into { x, y, angle } samples. */
function sampleSpline(points, step) {
  const n = points.length;
  const raw = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let t = 0; t < 1; t += 0.01) {
      const t2 = t * t;
      const t3 = t2 * t;
      raw.push({
        x: 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        y: 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      });
    }
  }
  // Resample at even arc-length spacing so s is true distance along the track.
  const samples = [];
  let acc = 0;
  let prev = raw[0];
  samples.push({ x: prev.x, y: prev.y, angle: 0 });
  for (let i = 1; i < raw.length; i += 1) {
    const dx = raw[i].x - prev.x;
    const dy = raw[i].y - prev.y;
    acc += Math.hypot(dx, dy);
    prev = raw[i];
    if (acc >= step) {
      acc = 0;
      samples.push({ x: raw[i].x, y: raw[i].y, angle: 0 });
    }
  }
  for (let i = 0; i < samples.length; i += 1) {
    const a = samples[i];
    const b = samples[(i + 1) % samples.length];
    a.angle = Math.atan2(b.y - a.y, b.x - a.x);
  }
  return samples;
}

/** Build a race-ready track from a TRACKS entry. */
export function buildTrack(def) {
  const samples = sampleSpline(def.points, SAMPLE_STEP);
  const cum = [0];
  for (let i = 1; i <= samples.length; i += 1) {
    const a = samples[i - 1];
    const b = samples[i % samples.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const length = cum[samples.length];
  // Curvature ahead: angle change over a 260px lookahead, used for braking + AI.
  const curvature = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i += 1) {
    const ahead = samples[(i + 44) % samples.length];
    const now = samples[i];
    let diff = ahead.angle - now.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    curvature[i] = Math.abs(diff);
  }
  return {
    def, samples, cum, length, curvature,
    halfWidth: 46,
    bounds: { minX: 80, minY: 60, maxX: 2320, maxY: 1440 },
  };
}

/** Index of the sample at distance s (s wraps around the loop). */
export function sampleIndexAt(track, s) {
  const wrapped = ((s % track.length) + track.length) % track.length;
  let lo = 0;
  let hi = track.cum.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (track.cum[mid] <= wrapped) lo = mid + 1;
    else hi = mid;
  }
  return Math.max(0, lo - 1);
}

/** World position + heading at (s, d). */
export function pointAt(track, s, d) {
  const i = sampleIndexAt(track, s);
  const a = track.samples[i];
  const b = track.samples[(i + 1) % track.samples.length];
  const segLen = track.cum[i + 1] - track.cum[i] || 1;
  const t = clamp(((((s % track.length) + track.length) % track.length) - track.cum[i]) / segLen, 0, 1);
  const x = a.x + (b.x - a.x) * t;
  const y = a.y + (b.y - a.y) * t;
  const angle = a.angle + ((((b.angle - a.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * t);
  const nx = -Math.sin(angle);
  const ny = Math.cos(angle);
  return { x: x + nx * d, y: y + ny * d, angle };
}

/** How sharp the corner ahead is (0 = straight, ~1 = hairpin). */
export function cornerAhead(track, s) {
  return track.curvature[sampleIndexAt(track, s)];
}

/** Target speed for a corner of this sharpness at a given top speed. */
export function cornerSpeed(topSpeed, corner) {
  return topSpeed * (1 - clamp(corner * 1.15, 0, 0.62));
}
