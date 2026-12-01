// NEON HARVEST — main. Boots the canvas, runs the frame loop, owns the state
// machine (title → playing ⇄ paused → clear → game over) and the ?shot=
// deterministic scenes the screenshots are taken from. No network, no storage.

import { VIEW, mulberry32 } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { edgeSpawn, makeCore, makeDrone, makeParticle, makeStars } from './entities.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '7');

const stars = makeStars(shot ? seed : (Date.now() % 2147483647), 130);
const world = new World();
const input = new Input(canvas);
const sound = new SoundBank();
const renderer = new Renderer(canvas, stars);

// Aim reticle follows the mouse; render reads these off the world.
world.aimX = VIEW.w / 2;
world.aimY = VIEW.h / 2 - 120;

function startFromTitle() {
  sound.ensure();
  world.startGame();
}

function togglePause() {
  if (world.state === 'playing') world.state = 'paused';
  else if (world.state === 'paused') world.state = 'playing';
}

function restartAfterGameOver() {
  sound.ensure();
  world.startGame();
}

canvas.addEventListener('mousedown', () => {
  sound.ensure();
  if (world.state === 'title') startFromTitle();
  else if (world.state === 'gameover') restartAfterGameOver();
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' && world.state === 'title') startFromTitle();
  if (e.code === 'KeyR' && world.state === 'gameover') restartAfterGameOver();
  if (e.code === 'KeyP' && (world.state === 'playing' || world.state === 'paused')) togglePause();
  if (e.code === 'KeyM') sound.toggleMute();
});

// ---- deterministic screenshot scenes -------------------------------------
// ?shot=start|play|clear|end renders a fixed moment of the real game with a
// seeded RNG, so the screenshots are reproducible renders of this code.
function setupShotScene(kind) {
  const rng = mulberry32(seed);
  world.reset();
  if (kind === 'start') {
    world.state = 'title';
    world.score = 0;
    return;
  }
  if (kind === 'play') {
    world.state = 'playing';
    world.wave = 3;
    world.score = 1250;
    world.lives = 3;
    world.coresCarried = 4;
    world.coresBanked = 18;
    world.bankedThisWave = 6;
    world.timer = 32;
    world.player.x = 300;
    world.player.y = 420;
    world.player.angle = -0.6;
    const types = ['drifter', 'weaver', 'charger', 'splitter', 'drifter', 'weaver', 'charger', 'mini'];
    for (let i = 0; i < types.length; i++) {
      const pos = { x: 120 + rng() * 720, y: 110 + rng() * 300 };
      const d = makeDrone(types[i], pos.x, pos.y, 1.14, rng);
      world.drones.push(d);
    }
    for (let i = 0; i < 5; i++) {
      const c = makeCore(200 + rng() * 560, 180 + rng() * 240, rng);
      world.cores.push(c);
    }
    world.particles.push(...makeParticle(620, 210, '#38e1ff', 18, 200, 0.8));
    world.particles.push(...makeParticle(430, 300, '#ff4fd8', 14, 160, 0.7));
    world.aimX = 620;
    world.aimY = 210;
    return;
  }
  if (kind === 'clear') {
    world.state = 'clear';
    world.wave = 2;
    world.score = 2140;
    world.lives = 3;
    world.coresBanked = 14;
    world.bankedThisWave = 9;
    world.clearBonus = 240;
    world.clearT = 2.2;
    world.player.x = VIEW.w / 2 - 40;
    world.player.y = VIEW.h / 2 + 150;
    world.reactorPulse = 0.8;
    for (let i = 0; i < 4; i++) {
      const c = makeCore(380 + rng() * 200, 220 + rng() * 160, rng);
      world.cores.push(c);
    }
    return;
  }
  if (kind === 'end') {
    world.state = 'gameover';
    world.score = 4850;
    world.lives = 0;
    world.finalWave = 6;
    world.coresBanked = 47;
    world.wave = 6;
    world.particles.push(...makeParticle(VIEW.w / 2, VIEW.h / 2 + 150, '#39ffdc', 40, 280, 1.1));
    return;
  }
}

if (shot) setupShotScene(shot);

// ---- frame loop -----------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
  last = now;
  world.aimX = input.mouse.x;
  world.aimY = input.mouse.y;
  if (!shot) {
    // P / M are handled by the keydown listener above; Enter/R/click too.
    world.update(dt, input, sound);
  } else {
    // Frozen scene: only particles and the clock advance, nothing plays.
    world.time += dt;
    world.updateParticles(dt);
    world.updatePopups(dt);
  }
  renderer.draw(world, input, sound.muted);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- play-test handle ------------------------------------------------------
// Small debug surface for automated play-testing (not part of gameplay).
window.__nh = {
  state: () => world.state,
  score: () => world.score,
  lives: () => world.lives,
  wave: () => world.wave,
  drones: () => world.drones.length,
  coresCarried: () => world.coresCarried,
  coresBanked: () => world.coresBanked,
  start: () => startFromTitle(),
  spawnDrone: (type, x, y) => {
    const d = makeDrone(type || 'drifter', x, y, 1);
    world.drones.push(d);
    return world.drones.length;
  },
  damage: () => world.damagePlayer(),
  setTimer: (s) => { world.timer = s; },
};
