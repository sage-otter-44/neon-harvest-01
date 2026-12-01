// NEON HARVEST — render. One canvas, neon on dark space: starfield, glowing
// reactor, drones, ship, particles, and the HUD (score top, lives corner, wave).
// Overlays draw the title, pause, wave-clear and game-over screens.

import { PALETTE, PLAYER, REACTOR, VIEW } from './config.js';
import { drawDroneShape } from './entities.js';

export class Renderer {
  constructor(canvas, stars) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = stars;
  }

  draw(world, input, muted) {
    const ctx = this.ctx;
    const t = world.time;
    ctx.save();
    if (world.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawBackground(ctx, t);
    this.drawReactor(ctx, world, t);
    this.drawCores(ctx, world);
    this.drawDrones(ctx, world);
    this.drawBullets(ctx, world);
    if (world.state === 'playing' || world.state === 'paused' || world.state === 'clear') {
      this.drawPlayer(ctx, world, t);
    }
    this.drawParticles(ctx, world);
    this.drawPopups(ctx, world);
    ctx.restore();
    this.drawHud(ctx, world, muted);
    if (world.state === 'title') this.drawTitle(ctx, world);
    if (world.state === 'paused') this.drawPaused(ctx);
    if (world.state === 'clear') this.drawClear(ctx, world);
    if (world.state === 'gameover') this.drawGameOver(ctx, world);
  }

  drawBackground(ctx, t) {
    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(-20, -20, VIEW.w + 40, VIEW.h + 40);
    ctx.strokeStyle = PALETTE.grid;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    for (let x = 0; x <= VIEW.w; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VIEW.h);
      ctx.stroke();
    }
    for (let y = 0; y <= VIEW.h; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VIEW.w, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const s of this.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * s.sp + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawReactor(ctx, world, t) {
    const glow = 0.55 + 0.35 * Math.sin(t * 2.2) + world.reactorPulse * 0.6 + Math.min(0.5, world.bankedThisWave * 0.04);
    const pulse = 1 + world.reactorPulse * 0.18;
    ctx.save();
    ctx.translate(REACTOR.x, REACTOR.y);
    ctx.shadowColor = PALETTE.reactor;
    ctx.shadowBlur = 34 * glow;
    ctx.fillStyle = PALETTE.reactor;
    ctx.globalAlpha = 0.28 * glow + 0.12;
    ctx.beginPath();
    ctx.arc(0, 0, REACTOR.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = PALETTE.reactorRing;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, REACTOR.radius * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(t * 0.6);
    ctx.strokeStyle = PALETTE.reactor;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(REACTOR.radius * 0.55, 0);
      ctx.lineTo(REACTOR.radius * 0.85, 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.fillStyle = PALETTE.reactor;
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = PALETTE.reactor;
    ctx.shadowBlur = 8;
    ctx.fillText('REACTOR — BANK CORES HERE', REACTOR.x, REACTOR.y + REACTOR.radius + 18);
    ctx.restore();
  }

  drawCores(ctx, world) {
    for (const c of world.cores) {
      const bob = Math.sin(c.t * 5) * 2;
      ctx.save();
      ctx.translate(c.x, c.y + bob);
      ctx.shadowColor = PALETTE.core;
      ctx.shadowBlur = 14;
      ctx.fillStyle = PALETTE.coreGlow;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, c.radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawDrones(ctx, world) {
    for (const d of world.drones) drawDroneShape(ctx, d);
  }

  drawBullets(ctx, world) {
    ctx.save();
    ctx.shadowColor = PALETTE.bullet;
    ctx.shadowBlur = 10;
    ctx.fillStyle = PALETTE.bullet;
    for (const b of world.bullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawPlayer(ctx, world, t) {
    const p = world.player;
    if (p.invuln > 0 && Math.floor(t * 12) % 2 === 0) return; // blink while invulnerable
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 16;
    // Thruster flame when moving.
    if (p.thrust > 0.1) {
      const fl = 10 + Math.random() * 8;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(-12, 5);
      ctx.lineTo(-12 - fl, 0);
      ctx.lineTo(-12, -5);
      ctx.closePath();
      ctx.fill();
    }
    // Harvester ship: arrow hull with a scoop notch.
    ctx.fillStyle = PALETTE.player;
    ctx.strokeStyle = PALETTE.playerCore;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, 11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.playerCore;
    ctx.beginPath();
    ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Aim reticle at the mouse.
    ctx.save();
    ctx.strokeStyle = 'rgba(234,246,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(world.aimX, world.aimY, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(world.aimX - 14, world.aimY);
    ctx.lineTo(world.aimX - 6, world.aimY);
    ctx.moveTo(world.aimX + 6, world.aimY);
    ctx.lineTo(world.aimX + 14, world.aimY);
    ctx.moveTo(world.aimX, world.aimY - 14);
    ctx.lineTo(world.aimX, world.aimY - 6);
    ctx.moveTo(world.aimX, world.aimY + 6);
    ctx.lineTo(world.aimX, world.aimY + 14);
    ctx.stroke();
    ctx.restore();
  }

  drawParticles(ctx, world) {
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, world) {
    ctx.save();
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    for (const pp of world.popups) {
      ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
      ctx.fillStyle = pp.color;
      ctx.shadowColor = pp.color;
      ctx.shadowBlur = 6;
      ctx.fillText(pp.text, pp.x, pp.y);
    }
    ctx.restore();
  }

  drawHud(ctx, world, muted) {
    ctx.save();
    // Score, big and centred at the top.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 12;
    ctx.font = 'bold 30px monospace';
    ctx.fillText(`SCORE ${String(world.score).padStart(6, '0')}`, VIEW.w / 2, 38);
    ctx.shadowBlur = 0;
    ctx.font = '13px monospace';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, VIEW.w / 2, 58);
    // Wave timer bar under the score.
    if (world.state === 'playing' || world.state === 'paused') {
      const specMax = 60;
      const frac = Math.max(0, world.timer / specMax);
      ctx.fillStyle = 'rgba(143,163,200,0.35)';
      ctx.fillRect(VIEW.w / 2 - 90, 66, 180, 5);
      ctx.fillStyle = world.timer < 10 ? PALETTE.danger : PALETTE.gold;
      ctx.fillRect(VIEW.w / 2 - 90, 66, 180 * frac, 5);
      ctx.fillStyle = PALETTE.dim;
      ctx.font = '11px monospace';
      ctx.fillText(`${Math.max(0, Math.ceil(world.timer))}s`, VIEW.w / 2, 84);
    }
    // Lives, top-left, as little ships.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 13px monospace';
    ctx.fillText('LIVES', 16, 26);
    for (let i = 0; i < Math.max(0, world.lives); i++) {
      ctx.save();
      ctx.translate(24 + i * 26, 46);
      ctx.fillStyle = PALETTE.player;
      ctx.shadowColor = PALETTE.player;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-8, 7);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, -7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Cores, top-right: carried (to bank) and banked total.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.core;
    ctx.shadowColor = PALETTE.core;
    ctx.shadowBlur = 8;
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`◆ ${world.coresCarried} CARRIED`, VIEW.w - 16, 26);
    ctx.fillStyle = PALETTE.text;
    ctx.shadowBlur = 0;
    ctx.font = '13px monospace';
    ctx.fillText(`BANKED ${world.coresBanked}`, VIEW.w - 16, 46);
    if (muted) {
      ctx.fillStyle = PALETTE.dim;
      ctx.font = '12px monospace';
      ctx.fillText('MUTED (M)', VIEW.w - 16, 66);
    }
    ctx.restore();
  }

  dimScreen(ctx) {
    ctx.fillStyle = 'rgba(5,6,15,0.72)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }

  drawTitle(ctx, world) {
    this.dimScreen(ctx);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.player;
    ctx.shadowColor = PALETTE.player;
    ctx.shadowBlur = 24;
    ctx.font = 'bold 64px monospace';
    ctx.fillText('NEON HARVEST', VIEW.w / 2, 150);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.reactor;
    ctx.shadowColor = PALETTE.reactor;
    ctx.shadowBlur = 12;
    ctx.font = 'bold 18px monospace';
    ctx.fillText('SHOOT THE DRONES · GRAB THEIR CORES · BANK THEM AT THE REACTOR', VIEW.w / 2, 188);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = '15px monospace';
    const lines = [
      'WASD / ARROWS — fly your harvester',
      'MOUSE — aim · CLICK or SPACE — shoot',
      'P — pause · M — mute · R — restart after game over',
      '',
      'Bank cores at the glowing reactor before the wave timer ends.',
      'Every wave is faster. A heavy drone arrives every 5th wave.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, 250 + i * 26));
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 20px monospace';
    const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', VIEW.w / 2, 440);
    ctx.restore();
  }

  drawPaused(ctx) {
    this.dimScreen(ctx);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 44px monospace';
    ctx.shadowColor = PALETTE.text;
    ctx.shadowBlur = 16;
    ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2 - 10);
    ctx.shadowBlur = 0;
    ctx.font = '16px monospace';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('Press P to resume', VIEW.w / 2, VIEW.h / 2 + 28);
    ctx.restore();
  }

  drawClear(ctx, world) {
    this.dimScreen(ctx);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 18;
    ctx.font = 'bold 44px monospace';
    ctx.fillText(`WAVE ${world.wave} CLEAR!`, VIEW.w / 2, VIEW.h / 2 - 40);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = '20px monospace';
    ctx.fillText(`Wave bonus +${world.clearBonus}   ·   Cores banked this wave: ${world.bankedThisWave}`, VIEW.w / 2, VIEW.h / 2 + 4);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = '15px monospace';
    ctx.fillText(`Next wave incoming…`, VIEW.w / 2, VIEW.h / 2 + 40);
    ctx.restore();
  }

  drawGameOver(ctx, world) {
    this.dimScreen(ctx);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.shadowColor = PALETTE.danger;
    ctx.shadowBlur = 22;
    ctx.font = 'bold 56px monospace';
    ctx.fillText('GAME OVER', VIEW.w / 2, 170);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px monospace';
    ctx.fillText(`FINAL SCORE  ${world.score}`, VIEW.w / 2, 240);
    ctx.font = '20px monospace';
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(`Wave reached: ${world.finalWave}    ·    Cores banked: ${world.coresBanked}`, VIEW.w / 2, 282);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 18px monospace';
    const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', VIEW.w / 2, 350);
    ctx.restore();
  }
}
