// Âm thanh tổng hợp bằng WebAudio (không cần file): hiệu ứng nút bấm, tương tác, nhạc nền, tiếng nước.
const SCALE = [293.66, 329.63, 369.99, 440, 493.88]; // Rê Mi Fa# La Si (ngũ cung)

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.vol = { master: 0.8, music: 0.45, sfx: 0.9, amb: 0.6, muted: false };
    this.timers = [];
    this.musicOn = false;
    this.ambOn = false;
    this.lastHover = 0;
  }

  /** Phải gọi trong lúc người dùng chạm / bấm (trình duyệt chặn âm thanh tự phát). */
  resume() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      const ctx = (this.ctx = new AC());
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);
      this.sfxBus = ctx.createGain();
      this.musicBus = ctx.createGain();
      this.ambBus = ctx.createGain();
      this.rev = ctx.createConvolver();
      this.rev.buffer = this._impulse(2.2);
      this.revGain = ctx.createGain();
      this.revGain.gain.value = 0.5;
      this.rev.connect(this.revGain).connect(this.master);
      for (const b of [this.sfxBus, this.musicBus, this.ambBus]) b.connect(this.master);
      this.musicBus.connect(this.rev);
      this.ambBus.connect(this.rev);
      this._applyVol();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }

  _impulse(sec) {
    const rate = this.ctx.sampleRate, n = Math.floor(rate * sec);
    const buf = this.ctx.createBuffer(2, n, rate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
    }
    return buf;
  }

  setVolumes(v) {
    Object.assign(this.vol, v);
    this._applyVol();
  }
  _applyVol() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, v = this.vol;
    this.master.gain.setTargetAtTime(v.muted ? 0 : v.master, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(v.sfx, t, 0.05);
    this.musicBus.gain.setTargetAtTime(v.music, t, 0.2);
    this.ambBus.gain.setTargetAtTime(v.amb, t, 0.2);
  }

  // ---------- khối âm cơ bản ----------
  tone({ f = 440, f2 = null, dur = 0.15, type = 'sine', vol = 0.2, a = 0.005, delay = 0, bus = 'sfxBus', det = 0 }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    o.detune.value = det;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this[bus]);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  noise({ dur = 0.1, f0 = 800, f1 = null, q = 1, type = 'bandpass', vol = 0.15, delay = 0, bus = 'sfxBus' }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf;
    fl.type = type;
    fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t0);
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl).connect(g).connect(this[bus]);
    s.start(t0);
  }

  // ---------- hiệu ứng ----------
  play(name, o = {}) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const S = this.sfx;
    S[name]?.call(this, o);
  }

  sfx = {
    click() { this.tone({ f: 620, f2: 900, dur: 0.07, type: 'sine', vol: 0.16 }); this.noise({ dur: 0.03, f0: 3000, vol: 0.04, type: 'highpass' }); },
    hover() { const n = performance.now(); if (n - this.lastHover < 60) return; this.lastHover = n; this.tone({ f: 1250, dur: 0.04, vol: 0.025 }); },
    open() { this.tone({ f: 523, dur: 0.12, vol: 0.14 }); this.tone({ f: 784, dur: 0.18, vol: 0.14, delay: 0.07 }); },
    close() { this.tone({ f: 784, dur: 0.1, vol: 0.12 }); this.tone({ f: 523, dur: 0.16, vol: 0.12, delay: 0.06 }); },
    tab() { this.tone({ f: 740, dur: 0.06, type: 'triangle', vol: 0.12 }); },
    toggle() { this.tone({ f: 480, f2: 720, dur: 0.08, type: 'triangle', vol: 0.14 }); },
    coin(o) { const k = o.n ?? 1; for (let i = 0; i < Math.min(3, k); i++) { this.tone({ f: 1318, dur: 0.09, vol: 0.13, delay: i * 0.07 }); this.tone({ f: 1760, dur: 0.22, vol: 0.12, delay: 0.05 + i * 0.07 }); } },
    sell() { this.tone({ f: 988, dur: 0.1, vol: 0.14 }); this.tone({ f: 1318, dur: 0.1, vol: 0.14, delay: 0.07 }); this.tone({ f: 1760, dur: 0.25, vol: 0.13, delay: 0.14 }); },
    buy() { this.tone({ f: 130, f2: 90, dur: 0.12, type: 'triangle', vol: 0.2 }); this.tone({ f: 880, dur: 0.12, vol: 0.12, delay: 0.05 }); this.tone({ f: 1175, dur: 0.2, vol: 0.12, delay: 0.11 }); },
    error() { this.tone({ f: 200, f2: 150, dur: 0.16, type: 'square', vol: 0.08 }); this.tone({ f: 150, f2: 110, dur: 0.2, type: 'square', vol: 0.08, delay: 0.12 }); },
    pop() { this.tone({ f: 380 + Math.random() * 200, f2: 900, dur: 0.07, vol: 0.12 }); },
    collect() { [0, 2, 4].forEach((k, i) => this.tone({ f: SCALE[k] * 2, dur: 0.18, vol: 0.13, delay: i * 0.06, type: 'triangle' })); this.noise({ dur: 0.08, f0: 500, f1: 1800, q: 2, vol: 0.06 }); },
    swim() { this.noise({ dur: 0.22, f0: 280, f1: 900, q: 0.9, vol: 0.05 }); },
    build() { this.tone({ f: 110, f2: 70, dur: 0.18, type: 'triangle', vol: 0.3 }); this.noise({ dur: 0.12, f0: 500, type: 'lowpass', vol: 0.18 }); [0, 2, 4].forEach((k, i) => this.tone({ f: SCALE[k], dur: 0.25, vol: 0.12, delay: 0.1 + i * 0.08, type: 'triangle' })); },
    place() { this.tone({ f: 140, f2: 90, dur: 0.12, type: 'triangle', vol: 0.22 }); },
    upgrade() { [0, 1, 2, 3, 4].forEach((k, i) => this.tone({ f: SCALE[k] * 2, dur: 0.2, vol: 0.12, delay: i * 0.07, type: 'triangle' })); },
    sparkle() { for (let i = 0; i < 3; i++) this.tone({ f: 1800 + Math.random() * 1600, dur: 0.12, vol: 0.05, delay: i * 0.05 }); },
    talk(o) { const p = o.pitch ?? 200; this.tone({ f: p * (0.9 + Math.random() * 0.25), dur: 0.05, type: 'triangle', vol: 0.06 }); },
    fanfare() { [0, 2, 4, 2, 4].forEach((k, i) => this.tone({ f: SCALE[k] * 2, dur: 0.3, vol: 0.13, delay: i * 0.11, type: 'triangle' })); this.tone({ f: SCALE[0], dur: 0.8, vol: 0.12, type: 'sine' }); },
    nope() { this.tone({ f: 330, f2: 260, dur: 0.14, type: 'triangle', vol: 0.08 }); },
  };

  // ---------- âm thanh nền ----------
  startAmbient() {
    if (!this.ctx || this.ambOn) return;
    this.ambOn = true;
    const ctx = this.ctx;
    const n = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    src.buffer = buf; src.loop = true;
    lp.type = 'lowpass'; lp.frequency.value = 520;
    g.gain.value = 0.5;
    lfo.frequency.value = 0.12; lg.gain.value = 0.18;
    lfo.connect(lg).connect(g.gain);
    src.connect(lp).connect(g).connect(this.ambBus);
    src.start(); lfo.start();
    const bubble = () => {
      if (!this.ctx) return;
      const k = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < k; i++) this.tone({ f: 500 + Math.random() * 500, f2: 1100 + Math.random() * 800, dur: 0.08, vol: 0.05, delay: i * 0.09, bus: 'ambBus' });
      this.timers.push(setTimeout(bubble, 2500 + Math.random() * 5000));
    };
    this.timers.push(setTimeout(bubble, 2000));
  }

  startMusic() {
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    let beat = 0;
    const chords = [[0, 2, 4], [3, 0, 2], [1, 3, 0], [4, 1, 3]];
    const step = () => {
      if (!this.ctx) return;
      if (beat % 16 === 0) {
        const ch = chords[(beat / 16) % chords.length];
        ch.forEach((k, i) => this.tone({ f: SCALE[k] / (i ? 1 : 2), dur: 6.5, a: 1.6, vol: 0.05, type: i ? 'sine' : 'triangle', bus: 'musicBus', det: i * 4 }));
      }
      if (beat % 2 === 0 && Math.random() < 0.55) this.tone({ f: SCALE[Math.floor(Math.random() * 5)] * 2, dur: 1.4, a: 0.02, vol: 0.05, type: 'triangle', bus: 'musicBus' });
      if (beat % 4 === 0 && Math.random() < 0.3) this.tone({ f: SCALE[Math.floor(Math.random() * 5)] * 4, dur: 0.8, a: 0.01, vol: 0.025, type: 'sine', bus: 'musicBus' });
      beat++;
      this.timers.push(setTimeout(step, 520));
    };
    step();
  }

  stopAll() {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
    this.musicOn = this.ambOn = false;
  }
}

export const audio = new AudioEngine();
