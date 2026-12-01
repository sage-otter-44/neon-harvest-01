// NEON HARVEST — sound. Every effect is a WebAudio synth voice built in code:
// no audio files, no network, nothing to load. M toggles mute.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Browsers only let audio start after a user gesture; call on every gesture.
  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo, delay) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + (delay || 0);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.1, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  shoot() { this.tone(920, 0.07, 'square', 0.05, 420); }
  boom() { this.noise(0.28, 0.16); this.tone(170, 0.28, 'sawtooth', 0.09, 45); }
  pickup() { this.tone(660, 0.09, 'sine', 0.09, 1180); }
  bank() {
    this.tone(523, 0.1, 'sine', 0.09);
    this.tone(784, 0.12, 'sine', 0.09, 0, 0.07);
    this.tone(1046, 0.16, 'sine', 0.08, 0, 0.14);
  }
  hurt() { this.noise(0.3, 0.2); this.tone(220, 0.35, 'sawtooth', 0.12, 55); }
  waveClear() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.1, 0, i * 0.09));
  }
  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.1, 0, i * 0.16));
  }
}
