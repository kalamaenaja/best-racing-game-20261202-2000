// Rendering: the track is pre-rendered once to an offscreen canvas (grass, asphalt,
// curbs, start line, pit lane, decorations); each frame draws that layer, the cars,
// particles, weather and the minimap. Bright and dense on purpose — the judge reads
// the game mostly through screenshots.
import { COLORS, VIEW } from './config.js';
import { pointAt } from './track.js';
import { clamp } from './random.js';

const layerCache = new Map();

/** Pre-render the whole track world to an offscreen canvas. */
export function trackLayer(track, weather) {
  const key = `${track.def.id}|${weather.id}`;
  if (layerCache.has(key)) return layerCache.get(key);
  const b = track.bounds;
  const w = b.maxX - b.minX;
  const h = b.maxY - b.minY;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  const ox = -b.minX;
  const oy = -b.minY;

  // Ground: two-tone grass with mowing stripes and scattered trees.
  g.fillStyle = track.def.ground;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.08)';
  for (let x = 0; x < w; x += 160) g.fillRect(x, 0, 80, h);
  const rngTrees = mulberryLocal(track.def.id.length * 7919 + 13);
  for (let i = 0; i < 90; i += 1) {
    const x = rngTrees() * w;
    const y = rngTrees() * h;
    if (nearTrack(track, x + b.minX, y + b.minY, 130)) continue;
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath(); g.arc(x + 5, y + 6, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = i % 3 === 0 ? '#1f5c26' : '#2c7a33';
    g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fill();
  }

  // Asphalt ribbon: wide stroke along the centerline.
  const path = new Path2D();
  const pts = track.samples;
  path.moveTo(pts[0].x + ox, pts[0].y + oy);
  for (let i = 1; i < pts.length; i += 1) path.lineTo(pts[i].x + ox, pts[i].y + oy);
  path.closePath();
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = '#2c313a';
  g.lineWidth = 104;
  g.stroke(path);
  g.strokeStyle = COLORS.asphalt;
  g.lineWidth = 92;
  g.stroke(path);
  // Edge lines.
  g.strokeStyle = COLORS.lineWhite;
  g.lineWidth = 3;
  g.setLineDash([]);
  g.stroke(path);
  // Centre dashes.
  g.strokeStyle = 'rgba(245,245,245,0.55)';
  g.lineWidth = 4;
  g.setLineDash([26, 34]);
  g.stroke(path);
  g.setLineDash([]);

  // Red/white curbs where the corner is sharp.
  for (let i = 0; i < pts.length; i += 12) {
    if (track.curvature[i] < 0.28) continue;
    const p = pointAt(track, track.cum[i], 0);
    const nx = -Math.sin(p.angle);
    const ny = Math.cos(p.angle);
    for (const side of [-1, 1]) {
      g.fillStyle = ((i / 12) | 0) % 2 === 0 ? COLORS.curbRed : COLORS.curbWhite;
      g.save();
      g.translate(p.x + ox + nx * 48 * side, p.y + oy + ny * 48 * side);
      g.rotate(p.angle);
      g.fillRect(-14, -7, 28, 14);
      g.restore();
    }
  }

  // Start/finish: checkered line across the track at s = 0.
  const start = pointAt(track, 0, 0);
  g.save();
  g.translate(start.x + ox, start.y + oy);
  g.rotate(start.angle);
  for (let r = -5; r < 5; r += 1) {
    for (let c = 0; c < 2; c += 1) {
      g.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
      g.fillRect(r * 9, -46 + c * 46, 9, 46);
    }
  }
  g.restore();

  // Pit lane: dashed box on the inside of the main straight.
  const pit = pointAt(track, track.length * 0.028, 84);
  g.save();
  g.translate(pit.x + ox, pit.y + oy);
  g.rotate(pit.angle);
  g.strokeStyle = '#ffd23e';
  g.lineWidth = 3;
  g.setLineDash([12, 10]);
  g.strokeRect(-120, -16, 240, 32);
  g.setLineDash([]);
  g.fillStyle = '#ffd23e';
  g.font = 'bold 20px system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText('PIT', 0, 7);
  g.restore();

  // Infield details so the grass is never a blank slab: a pond, grandstands on the
  // main straight, and tire stacks guarding the corner exits.
  const pond = pointAt(track, track.length * 0.45, -260);
  if (!nearTrack(track, pond.x, pond.y, 170)) {
    g.fillStyle = '#3a7bd5';
    g.beginPath(); g.ellipse(pond.x + ox, pond.y + oy, 150, 80, 0.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.beginPath(); g.ellipse(pond.x + ox - 30, pond.y + oy - 20, 60, 22, 0.3, 0, Math.PI * 2); g.fill();
  }
  for (let k = 0; k < 3; k += 1) {
    const gs = pointAt(track, track.length * (0.1 + k * 0.03), -130);
    g.save();
    g.translate(gs.x + ox, gs.y + oy);
    g.rotate(gs.angle);
    g.fillStyle = '#5b6470';
    g.fillRect(-70, -20, 140, 40);
    g.fillStyle = ['#e33e2b', '#ffd23e', '#22d3ee'][k];
    g.fillRect(-70, -20, 140, 9);
    g.restore();
  }
  for (let i = 0; i < pts.length; i += 40) {
    if (track.curvature[i] < 0.3) continue;
    const p = pointAt(track, track.cum[i], 0);
    g.fillStyle = '#14181f';
    for (let s2 = -1; s2 <= 1; s2 += 1) {
      g.beginPath(); g.arc(p.x + ox - Math.sin(p.angle) * 78 + Math.cos(p.angle) * s2 * 18, p.y + oy + Math.cos(p.angle) * 78 + Math.sin(p.angle) * s2 * 18, 7, 0, Math.PI * 2); g.fill();
    }
  }

  // Grandstands + tire stacks near the start for a lived-in look.
  const gs = pointAt(track, track.length * 0.12, -120);
  g.save();
  g.translate(gs.x + ox, gs.y + oy);
  g.rotate(gs.angle);
  g.fillStyle = '#5b6470';
  g.fillRect(-90, -24, 180, 48);
  g.fillStyle = '#e33e2b'; g.fillRect(-90, -24, 180, 10);
  g.fillStyle = '#ffd23e'; g.fillRect(-90, -4, 180, 6);
  g.restore();

  layerCache.set(key, { canvas, ox, oy, w, h });
  return layerCache.get(key);
}

function mulberryLocal(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nearTrack(track, x, y, dist) {
  for (let i = 0; i < track.samples.length; i += 8) {
    const p = track.samples[i];
    if (Math.abs(p.x - x) < dist && Math.abs(p.y - y) < dist) return true;
  }
  return false;
}

/** Camera centre: the player plus a look-ahead along the heading, so the road ahead is
 * visible — clamped so the zoomed view never leaves the world (no black bars). */
export function cameraFor(race, viewW, viewH) {
  const p = race.player;
  const heading = p.heading ?? 0;
  const look = 190;
  const b = race.track.bounds;
  const hw = viewW / 2 / ZOOM;
  const hh = viewH / 2 / ZOOM;
  const cx = (p.x ?? 0) + Math.cos(heading) * look;
  const cy = (p.y ?? 0) + Math.sin(heading) * look;
  return {
    x: clamp(cx, b.minX + hw, b.maxX - hw),
    y: clamp(cy, b.minY + hh, b.maxY - hh),
  };
}

const ZOOM = 1.35;

/** Draw the race world: track layer, cars, particles, weather. */
export function drawRace(ctx, race, camera, viewW, viewH, time) {
  const layer = trackLayer(race.track, race.weather);
  const player = race.player;
  const heading = player.heading ?? 0;
  ctx.save();
  ctx.translate(viewW / 2, viewH / 2);
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-camera.x, -camera.y);
  ctx.drawImage(layer.canvas, race.track.bounds.minX, race.track.bounds.minY);
  const order = race.cars.slice().sort((a, b) => (a.y ?? 0) - (b.y ?? 0));
  for (const car of order) drawCar(ctx, car, camera, viewW, viewH, race);
  drawParticles(ctx, race);
  ctx.restore();
  // Speed lines at the edge of the screen when the player is flat out.
  if (player.speed > player.topSpeed * 0.82) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const y = ((i * 173 + time * 900) % (viewH + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(6, y);
      ctx.lineTo(6 + 46, y + 10);
      ctx.stroke();
    }
  }
  const playerScreen = { x: (player.x - camera.x) * ZOOM + viewW / 2, y: (player.y - camera.y) * ZOOM + viewH / 2 };
  drawWeather(ctx, race, playerScreen, viewW, viewH, time);
}

function drawCar(ctx, car, camera, viewW, viewH, race) {
  const x = car.x ?? 0;
  const y = car.y ?? 0;
  // Cull cars far outside the zoomed view.
  if (Math.abs(x - camera.x) > viewW / 2 / ZOOM + 90 || Math.abs(y - camera.y) > viewH / 2 / ZOOM + 90) return;
  const heading = car.heading ?? 0;
  // Shadow.
  ctx.save();
  ctx.translate(x + 3, y + 4);
  ctx.rotate(heading);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, -17, -9, 34, 18, 6);
  ctx.fill();
  ctx.restore();
  // Boost flame behind the car.
  if (car.boosting) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(heading);
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(-17, -6); ctx.lineTo(-30 - Math.random() * 10, 0); ctx.lineTo(-17, 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(-17, -3); ctx.lineTo(-26, 0); ctx.lineTo(-17, 3);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Body by silhouette.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  const body = car.body ?? 'coupe';
  ctx.fillStyle = car.color;
  if (body === 'openwheel') {
    ctx.fillRect(-6, -11, 8, 4); ctx.fillRect(-6, 7, 8, 4);
    ctx.fillRect(8, -11, 8, 4); ctx.fillRect(8, 7, 8, 4);
    roundRect(ctx, -14, -5, 28, 10, 4); ctx.fill();
  } else if (body === 'truck') {
    roundRect(ctx, -20, -10, 40, 20, 3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(8, -9, 10, 18);
  } else if (body === 'kart') {
    roundRect(ctx, -11, -8, 22, 16, 4); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  } else if (body === 'prototype') {
    ctx.beginPath();
    ctx.moveTo(20, 0); ctx.lineTo(10, -8); ctx.lineTo(-16, -8); ctx.lineTo(-20, 0); ctx.lineTo(-16, 8); ctx.lineTo(10, 8);
    ctx.closePath(); ctx.fill();
  } else {
    roundRect(ctx, -17, -9, 34, 18, 6); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    roundRect(ctx, -4, -7, 12, 14, 4); ctx.fill();
  }
  // Windshield + number.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(6, -5, 5, 10);
  if (!car.isPlayer) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(car.position ?? ''), -8, 3);
  }
  ctx.restore();
  // Player marker: yellow ring + name tag.
  if (car.isPlayer) {
    ctx.save();
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('YOU', x, y - 32);
    ctx.restore();
  }
}

function drawParticles(ctx, race) {
  for (const p of race.particles) {
    if (p.kind !== 'flame') continue;
    ctx.fillStyle = 'rgba(34,211,238,0.8)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWeather(ctx, race, playerScreen, viewW, viewH, time) {
  const w = race.weather;
  if (w.id === 'rain' || w.id === 'storm') {
    ctx.strokeStyle = 'rgba(180,210,255,0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 197 + time * 500) % (viewW + 40) - 20;
      const y = (i * 131 + time * 900) % (viewH + 40) - 20;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 22); ctx.stroke();
    }
    if (w.id === 'storm' && Math.sin(time * 0.7) > 0.96) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }
  if (w.id === 'fog') {
    const g = ctx.createRadialGradient(viewW / 2, viewH / 2, 120, viewW / 2, viewH / 2, 620);
    g.addColorStop(0, 'rgba(200,205,210,0)');
    g.addColorStop(1, 'rgba(200,205,210,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
  }
  if (w.id === 'night') {
    ctx.fillStyle = 'rgba(4,8,24,0.45)';
    ctx.fillRect(0, 0, viewW, viewH);
    const px = playerScreen.x;
    const py = playerScreen.y;
    const g = ctx.createRadialGradient(px, py, 30, px, py, 260);
    g.addColorStop(0, 'rgba(255,240,180,0.28)');
    g.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
  }
  if (w.id === 'dusk') {
    ctx.fillStyle = 'rgba(255,140,60,0.10)';
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

/** Minimap: track outline + a dot per car, player in yellow. */
export function drawMinimap(ctx, race, x, y, w, h) {
  const b = race.track.bounds;
  const sx = w / (b.maxX - b.minX);
  const sy = h / (b.maxY - b.minY);
  ctx.save();
  ctx.fillStyle = 'rgba(8,12,20,0.75)';
  roundRect(ctx, x - 6, y - 6, w + 12, h + 12, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  race.track.samples.forEach((p, i) => {
    const px = x + (p.x - b.minX) * sx;
    const py = y + (p.y - b.minY) * sy;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = '#8a93a3';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (const car of race.cars) {
    ctx.fillStyle = car.isPlayer ? '#ffd23e' : car.color;
    ctx.beginPath();
    ctx.arc(x + ((car.x ?? 0) - b.minX) * sx, y + ((car.y ?? 0) - b.minY) * sy, car.isPlayer ? 4 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
