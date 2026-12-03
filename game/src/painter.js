// Drawing only: the world, the camera and the weather. The track is painted once per
// track/weather onto an offscreen layer (grass, kerbs, start line, pit lane, trees), then
// each frame the camera — 1.35x zoom, clamped to the world so no black bars ever show —
// blits the visible slice and the cars are drawn on top. No rules live here.
import { CAMERA_ZOOM, PALETTE, TRACK, VIEW } from './config.js';
import { createSeededRandom } from './rng.js';

const MARGIN = 320;

/** Paint the whole circuit once, onto its own canvas. Returns { canvas, ox, oy }. */
export function createTrackLayer(circuit, track, weather) {
  const { minX, minY, maxX, maxY } = circuit.bounds;
  const ox = minX - MARGIN;
  const oy = minY - MARGIN;
  const width = Math.ceil(maxX - minX + MARGIN * 2);
  const height = Math.ceil(maxY - minY + MARGIN * 2);
  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  const c = layer.getContext('2d');
  c.translate(-ox, -oy);

  // Grass with mown patches.
  c.fillStyle = PALETTE.grassA;
  c.fillRect(ox, oy, width, height);
  const rnd = createSeededRandom(track.id.length * 7919 + track.points.length * 131);
  c.fillStyle = PALETTE.grassB;
  for (let i = 0; i < 90; i += 1) {
    const x = ox + rnd() * width;
    const y = oy + rnd() * height;
    c.beginPath();
    c.arc(x, y, 26 + rnd() * 60, 0, Math.PI * 2);
    c.fill();
  }

  const path = () => {
    c.beginPath();
    c.moveTo(circuit.samples[0].x, circuit.samples[0].y);
    for (let i = 1; i < circuit.samples.length; i += 1) c.lineTo(circuit.samples[i].x, circuit.samples[i].y);
    c.closePath();
  };

  // Run-off, then asphalt.
  c.lineJoin = 'round';
  c.lineCap = 'round';
  path();
  c.strokeStyle = PALETTE.runOff;
  c.lineWidth = TRACK.halfWidth * 2 + 46;
  c.stroke();
  path();
  c.strokeStyle = PALETTE.asphaltEdge;
  c.lineWidth = TRACK.halfWidth * 2 + 8;
  c.stroke();
  path();
  c.strokeStyle = PALETTE.asphalt;
  c.lineWidth = TRACK.halfWidth * 2;
  c.stroke();

  // Kerbs: red/white blocks along both edges, every ~44 px.
  const step = Math.max(1, Math.floor(44 / circuit.spacing));
  for (let i = 0; i < circuit.samples.length; i += step) {
    const s = circuit.samples[i];
    const nx = -Math.sin(s.angle);
    const ny = Math.cos(s.angle);
    const red = (i / step) % 2 === 0;
    c.fillStyle = red ? PALETTE.kerbRed : PALETTE.kerbWhite;
    for (const side of [-1, 1]) {
      const x = s.x + nx * side * (TRACK.halfWidth + 4);
      const y = s.y + ny * side * (TRACK.halfWidth + 4);
      c.save();
      c.translate(x, y);
      c.rotate(s.angle);
      c.fillRect(-11, -9, 22, 18);
      c.restore();
    }
  }

  // Centre dashes.
  path();
  c.strokeStyle = 'rgba(245,245,245,0.55)';
  c.lineWidth = 3;
  c.setLineDash([26, 34]);
  c.stroke();
  c.setLineDash([]);

  // Start line: checkered band across the asphalt at s = 0.
  const start = circuit.sampleAt(0);
  const nx0 = -Math.sin(start.angle);
  const ny0 = Math.cos(start.angle);
  for (let k = -4; k < 4; k += 1) {
    for (let j = 0; j < 2; j += 1) {
      c.fillStyle = (k + j) % 2 === 0 ? '#111' : '#fff';
      const x = start.x + nx0 * k * 21 + Math.cos(start.angle) * j * 9;
      const y = start.y + ny0 * k * 21 + Math.sin(start.angle) * j * 9;
      c.save();
      c.translate(x, y);
      c.rotate(start.angle);
      c.fillRect(-10, -9, 20, 18);
      c.restore();
    }
  }

  // Pit lane: a strip inside the track from the line, plus a PIT box.
  c.strokeStyle = '#2c3038';
  c.lineWidth = 34;
  c.beginPath();
  for (let s = 0; s <= 520; s += 12) {
    const p = circuit.worldAt(s, TRACK.pitLane);
    if (s === 0) c.moveTo(p.x, p.y);
    else c.lineTo(p.x, p.y);
  }
  c.stroke();
  c.strokeStyle = PALETTE.gold;
  c.lineWidth = 3;
  c.stroke();
  const pit = circuit.worldAt(260, TRACK.pitLane);
  c.fillStyle = PALETTE.gold;
  c.font = 'bold 26px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText('PIT', pit.x, pit.y - 30);

  // Trees and tire stacks, kept off the asphalt.
  for (let i = 0; i < 70; i += 1) {
    const x = ox + 60 + rnd() * (width - 120);
    const y = oy + 60 + rnd() * (height - 120);
    const idx = circuit.nearestIndex(x, y, 0);
    const s = circuit.samples[idx];
    if (Math.hypot(s.x - x, s.y - y) < TRACK.halfWidth + 70) continue;
    c.fillStyle = '#1d5c2a';
    c.beginPath();
    c.arc(x, y, 13 + rnd() * 10, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#2f8a44';
    c.beginPath();
    c.arc(x - 4, y - 4, 9 + rnd() * 7, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 10; i += 1) {
    const s = circuit.samples[Math.floor(rnd() * circuit.samples.length)];
    const nx = -Math.sin(s.angle);
    const ny = Math.cos(s.angle);
    const x = s.x + nx * (TRACK.halfWidth + 34);
    const y = s.y + ny * (TRACK.halfWidth + 34);
    c.fillStyle = '#15181d';
    c.beginPath();
    c.arc(x, y, 12, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#3a3f47';
    c.beginPath();
    c.arc(x, y, 5, 0, Math.PI * 2);
    c.fill();
  }
  return { canvas: layer, ox, oy, width, height };
}

function drawCarShape(c, car) {
  const L = 46;
  const W = 24;
  c.fillStyle = '#14181f';
  // Wheels.
  c.fillRect(-L / 2 + 4, -W / 2 - 4, 12, 6);
  c.fillRect(-L / 2 + 4, W / 2 - 2, 12, 6);
  c.fillRect(L / 2 - 16, -W / 2 - 4, 12, 6);
  c.fillRect(L / 2 - 16, W / 2 - 2, 12, 6);
  // Body by silhouette.
  c.fillStyle = car.color;
  c.beginPath();
  if (car.shape === 'dart') {
    c.moveTo(L / 2, 0);
    c.lineTo(L / 2 - 14, -W / 2);
    c.lineTo(-L / 2 + 6, -W / 2 + 3);
    c.lineTo(-L / 2, 0);
    c.lineTo(-L / 2 + 6, W / 2 - 3);
    c.lineTo(L / 2 - 14, W / 2);
  } else if (car.shape === 'rounded') {
    c.roundRect(-L / 2, -W / 2, L, W, 11);
  } else if (car.shape === 'longnose') {
    c.moveTo(L / 2 + 4, 0);
    c.lineTo(L / 2 - 8, -W / 2 + 2);
    c.lineTo(-L / 2 + 4, -W / 2);
    c.lineTo(-L / 2, 0);
    c.lineTo(-L / 2 + 4, W / 2);
    c.lineTo(L / 2 - 8, W / 2 - 2);
  } else {
    c.moveTo(L / 2, 0);
    c.lineTo(L / 2 - 10, -W / 2);
    c.lineTo(-L / 2, -W / 2 + 2);
    c.lineTo(-L / 2, W / 2 - 2);
    c.lineTo(L / 2 - 10, W / 2);
  }
  c.closePath();
  c.fill();
  // Cockpit + stripe.
  c.fillStyle = car.dark;
  c.beginPath();
  c.ellipse(-2, 0, 9, 6, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.75)';
  c.fillRect(-L / 2 + 2, -2, L - 14, 4);
  if (car.isPlayer) {
    c.strokeStyle = PALETTE.gold;
    c.lineWidth = 2.5;
    c.beginPath();
    c.ellipse(0, 0, L / 2 + 2, W / 2 + 2, 0, 0, Math.PI * 2);
    c.stroke();
  }
}

export function createPainter(canvas) {
  const ctx = canvas.getContext('2d');
  let layer = null;
  let cam = { x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(VIEW.width * ratio);
    canvas.height = Math.round(VIEW.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function setLayer(next) {
    layer = next;
  }

  function cameraFor(player, circuit) {
    const viewW = VIEW.width / CAMERA_ZOOM;
    const viewH = VIEW.height / CAMERA_ZOOM;
    const b = circuit.bounds;
    let cx = player.x + Math.cos(player.angle) * 70;
    let cy = player.y + Math.sin(player.angle) * 70;
    const minCx = b.minX - MARGIN + viewW / 2;
    const maxCx = b.maxX + MARGIN - viewW / 2;
    const minCy = b.minY - MARGIN + viewH / 2;
    const maxCy = b.maxY + MARGIN - viewH / 2;
    cx = minCx > maxCx ? (b.minX + b.maxX) / 2 : Math.max(minCx, Math.min(maxCx, cx));
    cy = minCy > maxCy ? (b.minY + b.maxY) / 2 : Math.max(minCy, Math.min(maxCy, cy));
    cam = { x: cx, y: cy };
    return cam;
  }

  function drawWorld(race, time) {
    const { circuit, player } = race;
    const c = cameraFor(player, circuit);
    const viewW = VIEW.width / CAMERA_ZOOM;
    const viewH = VIEW.height / CAMERA_ZOOM;
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.save();
    ctx.translate(VIEW.width / 2, VIEW.height / 2);
    ctx.scale(CAMERA_ZOOM, CAMERA_ZOOM);
    ctx.translate(-c.x, -c.y);
    if (layer) ctx.drawImage(layer.canvas, layer.ox, layer.oy);
    // Cars, rivals first so the player draws on top.
    const order = race.cars.slice().sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
    for (const car of order) {
      ctx.save();
      ctx.translate(car.x, car.y);
      if (car.sliding) {
        ctx.fillStyle = 'rgba(220,220,220,0.35)';
        ctx.beginPath();
        ctx.arc(-14, 0, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.rotate(car.angle);
      drawCarShape(ctx, car);
      if (car.boosting) {
        ctx.fillStyle = '#ff9f1c';
        const flick = 34 + (car.speed % 12);
        ctx.beginPath();
        ctx.moveTo(-24, -8);
        ctx.lineTo(-24 - flick, 0);
        ctx.lineTo(-24, 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      // Name tag over the player, and over rivals close to the player — a full train
      // of tags on top of each other is unreadable, so distant cars stay anonymous.
      const nearPlayer = car.isPlayer || Math.hypot(car.x - race.player.x, car.y - race.player.y) < 320;
      if (nearPlayer) {
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = car.isPlayer ? PALETTE.gold : 'rgba(242,245,250,0.9)';
        const label = car.isPlayer ? `YOU · P${car.position}` : `${car.name.split(' ')[0]} · P${car.position}`;
        ctx.fillText(label, car.x, car.y - 26);
      }
      if (car.isPlayer && car.drafting) {
        ctx.fillStyle = PALETTE.accent;
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('DRAFT', car.x, car.y + 30);
      }
    }
    ctx.restore();

    // Weather on top of the world, in screen space.
    const weather = race.weather;
    if (weather.tint) {
      ctx.fillStyle = weather.tint;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (weather.rain > 0) {
      ctx.strokeStyle = 'rgba(200,220,240,0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 70 * weather.rain; i += 1) {
        const x = (i * 173 + time * 900) % (VIEW.width + 40) - 20;
        const y = (i * 97 + time * 1500) % (VIEW.height + 40) - 20;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 8, y + 22);
      }
      ctx.stroke();
    }
    if (weather.id === 'fog') {
      const px = VIEW.width / 2;
      const py = VIEW.height / 2;
      const g = ctx.createRadialGradient(px, py, 140, px, py, 560);
      g.addColorStop(0, 'rgba(185,194,201,0)');
      g.addColorStop(1, 'rgba(185,194,201,0.5)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (weather.lightning) {
      const flash = Math.sin(time * 1.9) > 0.985 || Math.sin(time * 3.7 + 1.3) > 0.992;
      if (flash) {
        ctx.fillStyle = 'rgba(255,255,230,0.14)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      }
    }
    return cam;
  }

  function drawMinimap(race) {
    const { circuit } = race;
    const b = circuit.bounds;
    const w = 210;
    const h = 132;
    const x0 = VIEW.width - w - 18;
    const y0 = VIEW.height - h - 18;
    const sx = w / (b.maxX - b.minX + 120);
    const sy = h / (b.maxY - b.minY + 120);
    const scale = Math.min(sx, sy);
    const ox = x0 + (w - (b.maxX - b.minX) * scale) / 2 - b.minX * scale;
    const oy = y0 + (h - (b.maxY - b.minY) * scale) / 2 - b.minY * scale;
    ctx.fillStyle = 'rgba(13,21,38,0.82)';
    ctx.fillRect(x0 - 6, y0 - 6, w + 12, h + 12);
    ctx.strokeStyle = 'rgba(242,245,250,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < circuit.samples.length; i += 4) {
      const s = circuit.samples[i];
      if (i === 0) ctx.moveTo(ox + s.x * scale, oy + s.y * scale);
      else ctx.lineTo(ox + s.x * scale, oy + s.y * scale);
    }
    ctx.closePath();
    ctx.stroke();
    for (const car of race.cars) {
      ctx.fillStyle = car.isPlayer ? PALETTE.gold : car.color;
      ctx.beginPath();
      ctx.arc(ox + car.x * scale, oy + car.y * scale, car.isPlayer ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { drawWorld, drawMinimap, setLayer, resize };
}
