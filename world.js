// NEON HARVEST — world. All game rules: waves, movement, shooting, collisions,
// cores, banking at the reactor, lives, scoring, game over. Rendering lives in render.js.

import { DRONE_TYPES, PALETTE, PLAYER, REACTOR, VIEW, waveSpec } from './config.js';
import { edgeSpawn, makeBullet, makeCore, makeDrone, makeParticle, makePlayer, makePopup } from './entities.js';

export class World {
  constructor() {
    this.reset();
  }

  reset() {
    this.state = 'title'; // title | playing | paused | clear | gameover
    this.score = 0;
    this.lives = PLAYER.startLives;
    this.wave = 0;
    this.coresCarried = 0;
    this.coresBanked = 0;
    this.bankedThisWave = 0;
    this.timer = 0;
    this.clearBonus = 0;
    this.clearT = 0;
    this.player = makePlayer();
    this.bullets = [];
    this.drones = [];
    this.cores = [];
    this.particles = [];
    this.popups = [];
    this.spawnQueue = [];
    this.spawnT = 0;
    this.shake = 0;
    this.reactorPulse = 0;
    this.time = 0;
    this.finalWave = 0;
  }

  startGame() {
    this.reset();
    this.state = 'playing';
    this.startWave(1);
  }

  startWave(n) {
    this.wave = n;
    const spec = waveSpec(n);
    this.timer = spec.timer;
    this.bankedThisWave = 0;
    this.spawnQueue = [];
    for (let i = 0; i < spec.count; i++) {
      this.spawnQueue.push(spec.types[i % spec.types.length]);
    }
    for (let i = 0; i < spec.heavy; i++) this.spawnQueue.push('heavy');
    // Shuffle so types mix instead of arriving in blocks.
    for (let i = this.spawnQueue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.spawnQueue[i], this.spawnQueue[j]] = [this.spawnQueue[j], this.spawnQueue[i]];
    }
    this.spawnT = 0.4;
    this.popups.push(makePopup(VIEW.w / 2, VIEW.h / 2 - 90, `WAVE ${n}`, PALETTE.gold));
  }

  endWave() {
    const timeBonus = Math.max(0, Math.floor(this.timer)) * 5;
    this.clearBonus = 100 * this.wave + timeBonus;
    this.score += this.clearBonus;
    this.state = 'clear';
    this.clearT = 2.6;
    this.drones = [];
    this.cores = [];
    this.bullets = [];
  }

  damagePlayer() {
    const p = this.player;
    if (p.invuln > 0 || this.state !== 'playing') return;
    this.lives -= 1;
    this.shake = 16;
    this.particles.push(...makeParticle(p.x, p.y, PALETTE.player, 40, 260, 0.9));
    this.coresCarried = 0;
    if (this.lives <= 0) {
      this.state = 'gameover';
      this.finalWave = this.wave;
      this.particles.push(...makeParticle(p.x, p.y, '#ffffff', 60, 340, 1.2));
      return 'gameover';
    }
    p.x = VIEW.w / 2;
    p.y = VIEW.h / 2 + 150;
    p.vx = 0;
    p.vy = 0;
    p.invuln = PLAYER.invulnSeconds;
    this.drones.forEach((d) => {
      const dx = d.x - p.x;
      const dy = d.y - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 120) {
        d.x = p.x + (dx / dist) * 120;
        d.y = p.y + (dy / dist) * 120;
      }
    });
    return 'hit';
  }

  killDrone(d, awardScore) {
    const idx = this.drones.indexOf(d);
    if (idx >= 0) this.drones.splice(idx, 1);
    this.particles.push(...makeParticle(d.x, d.y, d.spec.color, 26, 240, 0.8));
    this.shake = Math.max(this.shake, d.type === 'heavy' ? 12 : 5);
    if (awardScore) {
      this.score += d.spec.score;
      this.popups.push(makePopup(d.x, d.y - 10, `+${d.spec.score}`, d.spec.color));
    }
    const drops = d.type === 'heavy' ? 5 : d.type === 'splitter' ? 2 : 1;
    for (let i = 0; i < drops; i++) this.cores.push(makeCore(d.x, d.y));
    if (d.type === 'splitter') {
      for (let i = 0; i < 2; i++) {
        const m = makeDrone('mini', d.x + (i === 0 ? -14 : 14), d.y, 1 + 0.07 * (this.wave - 1));
        this.drones.push(m);
      }
    }
  }

  bankCores() {
    if (this.coresCarried <= 0) return;
    const n = this.coresCarried;
    this.coresCarried = 0;
    this.coresBanked += n;
    this.bankedThisWave += n;
    const gained = 25 * n;
    this.score += gained;
    this.reactorPulse = 1;
    this.popups.push(makePopup(REACTOR.x, REACTOR.y - REACTOR.radius - 14, `BANKED +${gained}`, PALETTE.core));
    return n;
  }

  update(dt, input, sound) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 30);
    this.reactorPulse = Math.max(0, this.reactorPulse - dt * 1.5);
    this.updateParticles(dt);
    this.updatePopups(dt);
    if (this.state === 'clear') {
      this.clearT -= dt;
      if (this.clearT <= 0) this.startWave(this.wave + 1);
      return;
    }
    if (this.state !== 'playing') return;

    this.timer -= dt;
    const p = this.player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.fireCd = Math.max(0, p.fireCd - dt);

    // Spawning: drones trickle in from the edges.
    this.spawnT -= dt;
    if (this.spawnQueue.length > 0 && this.spawnT <= 0) {
      const type = this.spawnQueue.shift();
      const pos = edgeSpawn();
      const d = makeDrone(type, pos.x, pos.y, waveSpec(this.wave).speedMul);
      // Steer fresh spawns roughly toward the playfield.
      const cx = VIEW.w / 2 - pos.x;
      const cy = VIEW.h / 2 - pos.y;
      const len = Math.hypot(cx, cy) || 1;
      const sp = Math.hypot(d.vx, d.vy) || 1;
      d.vx = (cx / len) * sp;
      d.vy = (cy / len) * sp;
      this.drones.push(d);
      this.spawnT = 0.55;
    }

    // Player movement: acceleration with drag, clamped to the screen.
    const ax = input.axis();
    p.vx += ax.x * PLAYER.accel * dt;
    p.vy += ax.y * PLAYER.accel * dt;
    p.vx *= Math.pow(PLAYER.drag, dt * 60);
    p.vy *= Math.pow(PLAYER.drag, dt * 60);
    const spd = Math.hypot(p.vx, p.vy);
    if (spd > PLAYER.maxSpeed) {
      p.vx = (p.vx / spd) * PLAYER.maxSpeed;
      p.vy = (p.vy / spd) * PLAYER.maxSpeed;
    }
    p.x = Math.max(p.radius, Math.min(VIEW.w - p.radius, p.x + p.vx * dt));
    p.y = Math.max(p.radius, Math.min(VIEW.h - p.radius, p.y + p.vy * dt));
    p.thrust = Math.hypot(ax.x, ax.y);
    p.angle = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);

    // Shooting: hold mouse or Space.
    if (input.firing && p.fireCd <= 0) {
      const nx = p.x + Math.cos(p.angle) * (p.radius + 8);
      const ny = p.y + Math.sin(p.angle) * (p.radius + 8);
      this.bullets.push(makeBullet(nx, ny, p.angle));
      p.fireCd = PLAYER.fireMs / 1000;
      sound.shoot();
      this.particles.push(...makeParticle(nx, ny, PALETTE.bullet, 2, 60, 0.15));
    }

    this.updateBullets(dt, sound);
    this.updateDrones(dt);
    this.updateCores(dt, sound);

    // Banking: fly into the reactor with cores to cash them in.
    const rdx = p.x - REACTOR.x;
    const rdy = p.y - REACTOR.y;
    if (Math.hypot(rdx, rdy) < REACTOR.radius + p.radius + 6 && this.coresCarried > 0) {
      if (this.bankCores()) sound.bank();
    }

    // Drones touching the ship cost a life.
    for (const d of [...this.drones]) {
      const dist = Math.hypot(d.x - p.x, d.y - p.y);
      if (dist < d.radius + p.radius - 2) {
        this.killDrone(d, false);
        const result = this.damagePlayer();
        if (result === 'gameover') sound.gameOver();
        else if (result === 'hit') sound.hurt();
        break;
      }
    }

    // Wave ends when the timer runs out or every drone is gone.
    if (this.timer <= 0 || (this.spawnQueue.length === 0 && this.drones.length === 0)) {
      sound.waveClear();
      this.endWave();
    }
  }

  updateBullets(dt, sound) {
    for (const b of [...this.bullets]) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > VIEW.w + 20 || b.y < -20 || b.y > VIEW.h + 20) {
        this.bullets.splice(this.bullets.indexOf(b), 1);
        continue;
      }
      for (const d of [...this.drones]) {
        if (Math.hypot(b.x - d.x, b.y - d.y) < d.radius + b.radius) {
          this.bullets.splice(this.bullets.indexOf(b), 1);
          d.hp -= 1;
          d.flash = 0.08;
          this.particles.push(...makeParticle(b.x, b.y, d.spec.color, 5, 120, 0.3));
          if (d.hp <= 0) {
            this.killDrone(d, true);
            sound.boom();
          }
          break;
        }
      }
    }
  }

  updateDrones(dt) {
    const p = this.player;
    for (const d of this.drones) {
      d.t += dt;
      d.rot += d.spin * dt;
      d.flash = Math.max(0, d.flash - dt);
      if (d.type === 'weaver') {
        const px = -d.vy;
        const py = d.vx;
        const len = Math.hypot(px, py) || 1;
        const wob = Math.sin(d.t * 4 + d.phase) * 90;
        d.x += (d.vx + (px / len) * wob) * dt;
        d.y += (d.vy + (py / len) * wob) * dt;
      } else if (d.type === 'charger') {
        d.modeT -= dt;
        if (d.mode === 'wander' && d.modeT <= 0) {
          d.mode = 'aim';
          d.modeT = 0.45;
        } else if (d.mode === 'aim' && d.modeT <= 0) {
          const dx = p.x - d.x;
          const dy = p.y - d.y;
          const len = Math.hypot(dx, dy) || 1;
          const lunge = 300 * waveSpec(this.wave).speedMul;
          d.vx = (dx / len) * lunge;
          d.vy = (dy / len) * lunge;
          d.mode = 'lunge';
          d.modeT = 0.55;
        } else if (d.mode === 'lunge' && d.modeT <= 0) {
          d.mode = 'wander';
          d.modeT = 1.1 + Math.random() * 0.8;
          const sp = d.spec.speed * waveSpec(this.wave).speedMul;
          const a = Math.random() * Math.PI * 2;
          d.vx = Math.cos(a) * sp;
          d.vy = Math.sin(a) * sp;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      } else if (d.type === 'heavy' || d.type === 'mini') {
        const dx = p.x - d.x;
        const dy = p.y - d.y;
        const len = Math.hypot(dx, dy) || 1;
        const steer = d.type === 'heavy' ? 0.55 : 0.25;
        const sp = Math.hypot(d.vx, d.vy) || 1;
        d.vx += (dx / len) * sp * steer * dt * 2;
        d.vy += (dy / len) * sp * steer * dt * 2;
        const cur = Math.hypot(d.vx, d.vy) || 1;
        const target = d.spec.speed * waveSpec(this.wave).speedMul;
        d.vx = (d.vx / cur) * target;
        d.vy = (d.vy / cur) * target;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      } else {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      }
      // Soft bounce off the walls so drones stay in the arena.
      if (d.x < d.radius) { d.x = d.radius; d.vx = Math.abs(d.vx); }
      if (d.x > VIEW.w - d.radius) { d.x = VIEW.w - d.radius; d.vx = -Math.abs(d.vx); }
      if (d.y < d.radius) { d.y = d.radius; d.vy = Math.abs(d.vy); }
      if (d.y > VIEW.h - d.radius) { d.y = VIEW.h - d.radius; d.vy = -Math.abs(d.vy); }
    }
  }

  updateCores(dt, sound) {
    const p = this.player;
    for (const c of [...this.cores]) {
      c.t += dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vx *= Math.pow(0.94, dt * 60);
      c.vy *= Math.pow(0.94, dt * 60);
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 110) {
        c.x += (dx / dist) * 260 * dt;
        c.y += (dy / dist) * 260 * dt;
      }
      if (dist < p.radius + c.radius + 6) {
        this.cores.splice(this.cores.indexOf(c), 1);
        this.coresCarried += 1;
        this.score += 10;
        this.popups.push(makePopup(c.x, c.y - 12, '+10', PALETTE.core));
        sound.pickup();
      }
    }
  }

  updateParticles(dt) {
    for (const pt of [...this.particles]) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(this.particles.indexOf(pt), 1);
    }
  }

  updatePopups(dt) {
    for (const pp of [...this.popups]) {
      pp.y -= 34 * dt;
      pp.life -= dt;
      if (pp.life <= 0) this.popups.splice(this.popups.indexOf(pp), 1);
    }
  }
}
