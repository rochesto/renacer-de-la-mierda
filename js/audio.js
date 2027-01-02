// Efectos de sonido sintetizados con WebAudio (sin archivos de audio).
(function () {
  const R = (window.R = window.R || {});
  const last = {};

  // vibración del móvil: se apaga en los ajustes
  R.buzz = (ms) => { if (R.buzz.on && navigator.vibrate) navigator.vibrate(ms); };
  R.buzz.on = true;

  R.audio = {
    ctx: null,
    muted: false,

    init() {
      if (!this.ctx) {
        try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; }
      }
      if (this.ctx && this.ctx.state !== 'running') this.ctx.resume(); // el iPhone lo deja 'interrupted' tras una llamada
    },

    tone(freq, dur, type = 'square', vol = 0.05, slide = 0, delay = 0) {
      const c = this.ctx; if (!c) return;
      const t = c.currentTime + delay;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.linearRampToValueAtTime(Math.max(20, freq + slide), t + dur);
      g.gain.value = 0;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + dur + 0.02);
    },

    noise(dur, vol = 0.08, freq = 900) {
      const c = this.ctx; if (!c) return;
      const len = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const s = c.createBufferSource(); s.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
      const g = c.createGain(); g.gain.value = vol;
      s.connect(f).connect(g).connect(c.destination);
      s.start();
    },

    play(name, n = 0) {
      if (this.muted || !this.ctx) return;
      const now = performance.now();
      if (last[name] && now - last[name] < 45) return;
      last[name] = now;
      switch (name) {
        // romper: cada material suena distinto y lo grande suena más grave (n: tamaño 1-3)
        case 'break_rock': this.noise(0.07 + n * 0.05, 0.07 + n * 0.025, 1500 - n * 330); if (n > 1) this.tone(150 - n * 20, 0.06 + n * 0.04, 'triangle', 0.08, -50); break;
        case 'break_metal': this.noise(0.05, 0.06, 3000); this.tone(1500 - n * 300, 0.1 + n * 0.05, 'triangle', 0.06, -60); this.tone(2230 - n * 430, 0.08 + n * 0.04, 'square', 0.015, 0); break;
        case 'break_ice': this.noise(0.08, 0.06, 4200); for (let i = 0; i <= n; i++) this.tone(1500 + Math.random() * 1200, 0.07, 'sine', 0.04, -200, i * 0.03); break;
        case 'break_sand': this.noise(0.12 + n * 0.06, 0.08, 2600 - n * 400); break;
        case 'break_coal': this.noise(0.06 + n * 0.05, 0.08, 1100 - n * 230); this.noise(0.18, 0.025, 5200); break;
        case 'break_salt': this.noise(0.05 + n * 0.03, 0.06, 5200 - n * 700); for (let i = 0; i <= n; i++) this.tone(1900 - i * 330, 0.05, 'triangle', 0.045, -120, i * 0.025); break;
        case 'break_sat': this.noise(0.05, 0.06, 2600); this.tone(1200 - n * 200, 0.05, 'square', 0.03, 0); this.tone(700 - n * 120, 0.09, 'square', 0.03, -200, 0.05); break;
        case 'sentry': this.tone(180, 0.18, 'sawtooth', 0.05, 40); this.tone(180, 0.18, 'sawtooth', 0.05, 40, 0.28); break;
        case 'friend': [523, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.1, 'triangle', 0.07, 0, i * 0.07)); break;
        case 'pull': this.tone(90, 0.7, 'sine', 0.12, 260); this.noise(0.5, 0.03, 500); break;
        case 'zap': this.tone(1800, 0.09, 'sawtooth', 0.035, -1300); break;
        case 'break_gas': this.tone(330, 0.2, 'sine', 0.07, 220); this.noise(0.2, 0.03, 2400); break;
        case 'settle': this.tone(1100 + Math.random() * 300, 0.025, 'triangle', 0.018); break;
        case 'big': this.noise(0.22, 0.14, 500); this.tone(90, 0.18, 'triangle', 0.08, -40); break;
        case 'thud': this.noise(0.15, 0.07, 250); break;
        // recoger: sube por una escala pentatónica mientras no pare de tragar
        case 'collect': {
          const s = Math.min(14, Math.floor(n / 5));
          this.tone(440 * Math.pow(2, Math.floor(s / 5) + [0, 2, 4, 7, 9][s % 5] / 12), 0.06, 'square', 0.03, 60);
          break;
        }
        case 'catch': this.tone(520, 0.08, 'square', 0.05, 0); this.tone(780, 0.1, 'square', 0.05, 0, 0.06); break;
        case 'poof': this.noise(0.2, 0.05, 2400); break;
        case 'wave': this.noise(0.9, 0.06, 700); this.noise(0.5, 0.03, 2600); break;
        case 'steam': this.noise(0.25, 0.04, 3200); break;
        case 'stun': this.tone(160, 0.3, 'sawtooth', 0.07, -110); break;
        case 'chain': this.tone(440 + n * 70, 0.09, 'square', 0.05, 120); break;
        case 'record': [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.12, 'square', 0.05, 0, i * 0.08)); break;
        case 'shield': this.tone(240, 0.05, 'triangle', 0.03, 120); break;
        case 'grab': this.tone(620 - n * 120, 0.09, 'sine', 0.08, -200); this.tone(180, 0.08, 'square', 0.03, 60, 0.05); break;
        case 'freeze': for (let i = 0; i < 6; i++) this.tone(2400 - i * 260, 0.16, 'sine', 0.04, -120, i * 0.045); this.noise(0.35, 0.04, 6000); break;
        case 'clank': this.tone(900 - n * 150, 0.07, 'triangle', 0.06, -80); this.noise(0.04, 0.04, 2200); break;
        case 'dash': this.noise(0.18, 0.08, 2200); this.tone(240, 0.16, 'triangle', 0.07, 520); break;
        case 'sling': this.noise(0.12, 0.07, 1400); this.tone(260 - n * 30, 0.18, 'triangle', 0.09, 420); break;
        case 'basket': this.tone(300, 0.05, 'triangle', 0.03, -80); break;
        case 'burst': this.tone(200, 0.4, 'sawtooth', 0.04, 200); break;
        case 'end':
          [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.15, 'square', 0.05, 0, i * 0.1));
          break;
      }
    },
  };
})();
