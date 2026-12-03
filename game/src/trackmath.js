// The track as a closed Catmull-Rom spline, sampled finely (t step 0.01 per segment, about
// 1000 samples, ~6 px apart) so curvature is real, not noise. Cars live in s/d coordinates:
// s = distance along the centreline, d = lateral offset. Every rule (corners, drafting,
// laps, positions) works in s/d, so the same code drives any track shape.
const SAMPLE_STEP = 0.01;

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildCircuit(points) {
  const n = points.length;
  const raw = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    for (let t = 0; t < 1; t += SAMPLE_STEP) raw.push(catmullRom(p0, p1, p2, p3, t));
  }
  // Arc lengths and tangent angles.
  const samples = [];
  let length = 0;
  let minX = Infinity; let minY = Infinity; let maxX = -Infinity; let maxY = -Infinity;
  for (let i = 0; i < raw.length; i += 1) {
    const [x, y] = raw[i];
    const [nx, ny] = raw[(i + 1) % raw.length];
    const seg = Math.hypot(nx - x, ny - y);
    samples.push({ x, y, angle: Math.atan2(ny - y, nx - x), s: length, curve: 0 });
    length += seg;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  // Signed curvature from the turn of the tangent, smoothed over neighbours so one
  // noisy sample cannot fake a hairpin. With ~6 px spacing, curvature is ~0.002 on a
  // sweeper and ~0.017 on a 60 px hairpin.
  const m = samples.length;
  for (let i = 0; i < m; i += 1) {
    let sum = 0;
    for (let k = -2; k <= 2; k += 1) {
      const a = samples[(i + k + m) % m].angle;
      const b = samples[(i + k + 1 + m) % m].angle;
      const ds = Math.max(1, samples[(i + k + 1 + m) % m].s - samples[(i + k + m) % m].s || 6);
      sum += wrapAngle(b - a) / ds;
    }
    samples[i].curve = sum / 5;
  }
  const spacing = length / m;

  function wrapS(s) {
    let v = s % length;
    if (v < 0) v += length;
    return v;
  }

  function sampleAt(s) {
    const w = wrapS(s);
    const idx = Math.floor(w / spacing) % m;
    const a = samples[idx];
    const b = samples[(idx + 1) % m];
    const f = (w - a.s) / Math.max(0.001, (b.s > a.s ? b.s - a.s : length - a.s));
    return {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      angle: a.angle + wrapAngle(b.angle - a.angle) * f,
      curve: a.curve,
      index: idx,
    };
  }

  function worldAt(s, d) {
    const p = sampleAt(s);
    const nx = -Math.sin(p.angle);
    const ny = Math.cos(p.angle);
    return { x: p.x + nx * d, y: p.y + ny * d, angle: p.angle, curve: p.curve };
  }

  // Worst curvature within `ahead` px of s — what the driver (or AI) must slow for.
  function curveAhead(s, ahead) {
    const start = Math.floor(wrapS(s) / spacing);
    const steps = Math.ceil(ahead / spacing);
    let worst = 0;
    for (let i = 0; i <= steps; i += 1) {
      const c = Math.abs(samples[(start + i) % m].curve);
      if (c > worst) worst = c;
    }
    return worst;
  }

  // Nearest sample index to a world point, searching around a hint first (cars move a
  // little per step, so the hint is almost always right) and the whole loop if lost.
  function nearestIndex(x, y, hint) {
    const start = hint == null ? 0 : hint;
    const window = hint == null ? m : 60;
    let best = start % m;
    let bestD = Infinity;
    for (let k = -window; k <= window; k += 1) {
      const i = (((start + k) % m) + m) % m;
      const dx = samples[i].x - x;
      const dy = samples[i].y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD) {
        bestD = d2;
        best = i;
      }
    }
    if (bestD > 400 * 400) {
      for (let i = 0; i < m; i += 1) {
        const dx = samples[i].x - x;
        const dy = samples[i].y - y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD) {
          bestD = d2;
          best = i;
        }
      }
    }
    return best;
  }

  return {
    samples, length, spacing, bounds: { minX, minY, maxX, maxY },
    wrapS, sampleAt, worldAt, curveAhead, nearestIndex,
  };
}
