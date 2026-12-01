// NEON HARVEST — entities. Factories for every thing that flies, plus the
// neon shape-drawing for each drone type. No game rules here, only objects.

import { DRONE_TYPES, PLAYER, REACTOR, VIEW, mulberry32 } from './config.js';

export function makePlayer() {
  return {
    x: VIEW.w / 2,
    y: VIEW.h / 2 + 150,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireCd: 0,
    invuln: 0,
    thrust: 0,
  };
}

export function makeDrone(type, x, y, speedMul, rng) {
  const spec = DRONE_TYPES[type];
  const angle = rng ? rng() * Math.PI * 2 : Math.random() * Math.PI * 2;
  const speed = spec.speed * speedMul * (0.85 + (rng ? rng() : Math.random()) * 0.3);
  return {
    type,
    spec,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    hp: spec.hp,
    radius: spec.radius,
    spin: (rng ? rng() - 0.5 : Math.random() - 0.5) * 2,
    rot: rng ? rng() * Math.PI * 2 : Math.random() * Math.PI * 2,
    t: 0,
    phase: rng ? rng() * Math.PI * 2 : Math.random() * Math.PI * 2,
    mode: 'wander',
    modeT: 1 + (rng ? rng() : Math.random()),
    flash: 0,
  };
}

// Pick a random edge point just outside the screen for a drone to drift in from.
export function edgeSpawn(rng) {
  const side = Math.floor((rng ? rng() : Math.random()) * 4);
  const m = 30;
  if (side === 0) return { x: -m, y: (rng ? rng() : Math.random()) * VIEW.h };
  if (side === 1) return { x: VIEW.w + m, y: (rng ? rng() : Math.random()) * VIEW.h };
  if (side === 2) return { x: (rng ? rng() : Math.random()) * VIEW.w, y: -m };
  return { x: (rng ? rng() : Math.random()) * VIEW.w, y: VIEW.h + m };
}

export function makeBullet(x, y, angle) {
  return {
    x,
    y,
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: PLAYER.bulletRadius,
    life: 0.9,
  };
}

export function makeCore(x, y, rng) {
  const a = rng ? rng() * Math.PI * 2 : Math.random() * Math.PI * 2;
  const s = 20 + (rng ? rng() : Math.random()) * 30;
  return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, radius: 7, t: rng ? rng() * 6 : Math.random() * 6 };
}

export function makeParticle(x, y, color, count, speed, life) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.3 + Math.random() * 0.7);
    out.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, radius: 1 + Math.random() * 2.5, color, life: life * (0.6 + Math.random() * 0.4), maxLife: life });
  }
  return out;
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color: color || '#eaf6ff', life: 1.1, maxLife: 1.1 };
}

// Draw one drone's neon shape. Each type reads differently at a glance.
export function drawDroneShape(ctx, d) {
  const c = d.spec.color;
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.rot);
  ctx.strokeStyle = c;
  ctx.fillStyle = c;
  ctx.lineWidth = 2;
  ctx.shadowColor = c;
  ctx.shadowBlur = 12;
  if (d.flash > 0) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
  }
  const r = d.radius;
  ctx.beginPath();
  if (d.spec.shape === 'tri') {
    ctx.moveTo(r, 0);
    ctx.lineTo(-r * 0.8, r * 0.7);
    ctx.lineTo(-r * 0.4, 0);
    ctx.lineTo(-r * 0.8, -r * 0.7);
    ctx.closePath();
  } else if (d.spec.shape === 'diamond') {
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.75, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.75, 0);
    ctx.closePath();
  } else if (d.spec.shape === 'square') {
    ctx.rect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
  } else if (d.spec.shape === 'hex') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  } else {
    // oct — the heavy boss drone
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  }
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.stroke();
  // Inner eye: the weak point, bright so the player knows where to shoot.
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.5, r * 0.22), 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

// Deterministic starfield for the background (seeded so screenshots repeat).
export function makeStars(seed, count) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * VIEW.w,
      y: rng() * VIEW.h,
      r: 0.5 + rng() * 1.6,
      tw: rng() * Math.PI * 2,
      sp: 0.5 + rng() * 2,
    });
  }
  return stars;
}
