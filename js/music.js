// Música generada con WebAudio (sin archivos): un tema por ciudad, que crece por capas con la lluvia.
(function () {
  const R = (window.R = window.R || {});

  const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11];
  // chords: grado de la escala de cada compás. tune: la melodía, un compás por barra y ocho corcheas por
  // compás; número = grado de la escala, '.' = se mantiene, '-' = silencio.
  // bass, kick, snare y hat: 16 semicorcheas; en el bajo, 0 = fundamental, 5 = quinta, 8 = octava
  const THEMES = {
    piedra: {
      bpm: 92, root: 57, scale: MINOR, lead: 'square', arp: [0, 1, 2, 1], swell: 0.8,
      chords: [0, 5, 2, 6, 0, 5, 3, 4, 5, 6, 0, 0, 5, 6, 2, 4],
      tune: '4 . . 2 4 . 3 2|5 . . 4 2 . . .|4 . . 2 4 . 6 .|3 . . . - . 1 .|4 . . 2 4 . 6 4|7 . . 6 5 . 2 .|5 . . 3 5 . 7 5|4 . . . . . - -|' +
        '7 . 5 . 7 . 9 .|8 . . 6 8 . . .|9 . 8 . 7 . 4 .|7 . . . . . - -|5 . 7 . 9 . 7 .|8 . 10 . 8 . 6 .|9 . . 8 6 . 4 .|4 . . 6 8 . . .',
      bass: '0..0..0.0..0..5.', kick: 'x..x..x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx',
    },
    desierto: {
      bpm: 100, root: 50, scale: [0, 1, 4, 5, 7, 8, 10], lead: 'sawtooth', up: 12, arp: [0, 2, 1, 2], swell: 0.6,
      chords: [0, 0, 1, 0, 0, 3, 1, 0, 3, 3, 0, 0, 1, 6, 1, 0],
      tune: '0 . 1 2 . 1 0 .|4 . . 3 2 . 1 .|3 . 4 5 . 4 3 .|2 . 1 . 0 . . -|0 . 1 2 . 3 4 .|5 . . 4 5 . 7 .|5 . 4 3 . 2 1 .|0 . . . . . - -|' +
        '7 . . 8 7 . 5 .|7 . 5 . 3 . . .|4 . 5 4 2 . 1 .|2 . . . 4 . . .|8 . . 7 5 . 3 .|6 . . 5 6 . 8 .|5 . 3 . 1 . 3 .|2 . 1 . 0 . . .',
      bass: '0...0.5.0..0..5.', kick: 'x.....x.x.......', snare: '...x..x....x..x.', hat: 'x.xxx.x.x.xxx.x.',
    },
    helada: {
      bpm: 78, root: 53, scale: [0, 2, 4, 6, 7, 9, 11], lead: 'bell', up: 12, arp: [0, 2, 1, 3], swell: 1,
      chords: [0, 1, 0, 5, 0, 1, 4, 4, 5, 2, 0, 1, 5, 2, 1, 4],
      tune: '4 . . . 2 . . .|3 . . . 5 . . .|7 . . 6 4 . . .|5 . . . . . - -|4 . . . 2 . 4 .|5 . . . 8 . . .|6 . . 5 4 . . .|- - - - 8 . 6 .|' +
        '9 . . . 7 . . .|6 . . . 4 . . .|7 . . . 4 . . .|5 . . . 3 . . .|7 . . 8 9 . . .|11 . . . 9 . . .|8 . . . 5 . . .|6 . . . 4 . . -',
      bass: '0.....0.5.....0.', kick: 'x.........x.....', snare: '........x.......', hat: 'x...x.x.x...x.xx',
    },
    costa: {
      bpm: 104, root: 55, scale: MAJOR, lead: 'triangle', up: 12, arp: [0, 1, 2, 3], swell: 0.7,
      chords: [0, 4, 5, 3, 0, 4, 3, 4, 3, 4, 2, 5, 3, 4, 0, 0],
      tune: '4 . 5 4 2 . 0 .|1 . . 2 4 . . .|5 . 4 . 2 . 0 .|3 . . . 5 . . .|7 . . 5 4 . 2 .|6 . . 5 4 . 1 .|5 . 4 3 . . 5 .|4 . . . . . - -|' +
        '7 . 8 . 10 . 7 .|8 . . 7 6 . 4 .|6 . 7 . 9 . 6 .|7 . . . 5 . . .|5 . 7 . 5 . 3 .|4 . 6 . 8 . 6 .|7 . . . . 4 2 .|0 . . . . . - -',
      bass: '0..5..0.0..5..8.', kick: 'x.....x.x.......', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.',
    },
    capital: {
      bpm: 118, root: 48, scale: MINOR, lead: 'square', up: 12, arp: [0, 1, 2, 3], swell: 0.5,
      chords: [0, 0, 5, 6, 0, 0, 3, 4, 5, 6, 0, 2, 5, 6, 4, 4],
      tune: '4 . 4 . 2 . 4 .|7 . . . 4 . . .|5 . 5 . 2 . 5 .|6 . . . 3 . . .|4 . 4 . 2 . 4 .|7 . . 8 9 . 7 .|7 . 5 . 3 . 5 .|4 . . . . . - -|' +
        '9 . . 7 5 . . .|8 . . 6 3 . . .|7 . 4 . 2 . 4 .|6 . . . 4 . . .|7 . 9 . 12 . 9 .|10 . 8 . 6 . 8 .|11 . . . 8 . . .|6 . . . 4 . . .',
      bass: '0.0.8.0.0.0.8.5.', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.',
    },
    // la melodía de la primera ciudad, ahora en mayor
    final: {
      bpm: 96, root: 60, scale: MAJOR, lead: 'triangle', arp: [0, 1, 2, 3], swell: 1,
      chords: [0, 5, 3, 4, 0, 5, 3, 4, 3, 4, 2, 5, 3, 4, 0, 0],
      tune: '4 . . 2 4 . 3 2|5 . . 4 2 . . .|5 . . 3 5 . 7 5|4 . . . . . 6 .|7 . . 4 7 . 9 7|9 . . 7 5 . 7 .|10 . . 9 7 . 5 .|8 . . . . . - -|' +
        '7 . 5 . 7 . 10 .|8 . . 6 8 . 11 .|9 . . 8 6 . 4 .|7 . . . 5 . . .|5 . 7 . 10 . 7 .|11 . 8 . 6 . 8 .|9 . 8 . 7 . 4 .|7 . . . . . - -',
      bass: '0.....0.5...0...', kick: 'x.......x.......', snare: '........x.......', hat: 'x...x...x...x...',
    },
  };
  for (const t of Object.values(THEMES)) t.bars = t.tune.split('|').map((b) => b.split(' '));

  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
  const deg = (t, d) => t.root + t.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);

  // reproductor de un tema sobre un contexto de audio; sirve igual en directo que para volcarlo a un archivo
  class Player {
    constructor(ctx, id, dest) {
      this.c = ctx; this.id = id; this.t = THEMES[id]; this.step = 0; this.level = 0; this.look = 0;
      this.next = ctx.currentTime + 0.12;
      this.out = ctx.createGain(); this.out.gain.value = 0.85; this.out.connect(dest);
      // eco suave para la melodía
      this.wet = ctx.createGain(); this.wet.gain.value = 0.32;
      const d = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
      d.delayTime.value = Math.min(0.95, (60 / this.t.bpm) * 0.75); fb.gain.value = 0.35; lp.frequency.value = 2200;
      this.wet.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(this.out);
      const len = Math.floor(ctx.sampleRate * 0.3), b = (this.noise = ctx.createBuffer(1, len, ctx.sampleRate)), a = b.getChannelData(0);
      for (let i = 0; i < len; i++) a[i] = Math.random() * 2 - 1;
    }
    // las ganancias parten de 0: si no, el primer instante sonaría al máximo y daría un chasquido
    voice(type, midi, at, dur, vol, { attack = 0.008, cut = 0, detune = 0, echo = false } = {}) {
      const c = this.c, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = hz(midi); o.detune.value = detune;
      g.gain.value = 0; g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(vol, at + attack);
      g.gain.setValueAtTime(vol, Math.max(at + attack, at + dur * 0.55));
      g.gain.linearRampToValueAtTime(0.0001, at + dur);
      let last = o;
      if (cut) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; o.connect(f); last = f; }
      last.connect(g); g.connect(this.out); if (echo) g.connect(this.wet);
      o.start(at); o.stop(at + dur + 0.02);
    }
    bell(midi, at, dur, vol) {
      const c = this.c;
      for (const [k, v] of [[1, 1], [3, 0.22]]) {
        const o = c.createOscillator(), g = c.createGain();
        o.frequency.value = hz(midi) * k;
        g.gain.value = 0; g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol * v, at + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.7, dur) / Math.sqrt(k));
        o.connect(g); g.connect(this.out); g.connect(this.wet);
        o.start(at); o.stop(at + Math.max(0.7, dur) + 0.05);
      }
    }
    hit(at, dur, vol, freq, type) {
      const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.noise; f.type = type; f.frequency.value = freq;
      g.gain.value = 0; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      s.connect(f); f.connect(g); g.connect(this.out); s.start(at); s.stop(at + dur);
    }
    kick(at) {
      const c = this.c, o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.11);
      g.gain.value = 0; g.gain.setValueAtTime(0.09, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
      o.connect(g); g.connect(this.out); o.start(at); o.stop(at + 0.22);
    }
    // nivel 0: ciudad y menús; 1: recogida; 2, 3 y 4: oleadas de la lluvia
    play(at) {
      const t = this.t, s = this.step % 16, bar = Math.floor(this.step / 16) % 16, L = this.level;
      const beat = 60 / t.bpm, six = beat / 4, ch = t.chords[bar], tones = [ch, ch + 2, ch + 4, ch + 7], bright = 700 + 1500 * this.look;
      if (s === 0) for (let i = 0; i < 3; i++) this.voice('sawtooth', deg(t, tones[i]), at, beat * 4.1, 0.0085 * t.swell, { attack: beat * 0.8, cut: 500 + bright * 0.5, detune: i * 6 - 6 });
      // arpegio: corcheas en calma, semicorcheas en la última oleada
      if (L >= 4 || s % 2 === 0) {
        const k = t.arp[(L >= 4 ? s : s / 2) % t.arp.length];
        this.voice('triangle', deg(t, tones[k]) + 12, at, six * 1.7, L ? 0.017 : 0.021, { cut: 2600 });
      }
      // melodía: en un mundo en ruinas deja huecos; al mejorar, suena entera
      const cell = s % 2 === 0 ? t.bars[bar][s / 2] : '.';
      if (cell !== '.' && cell !== '-' && (L > 0 || this.look > 0.3 || bar % 8 < 4)) {
        let n = 1; const row = t.bars[bar];
        while (s / 2 + n < 8 && row[s / 2 + n] === '.') n++;
        const midi = deg(t, +cell) + (t.up || 0), dur = n * beat * 0.5;
        if (t.lead === 'bell') this.bell(midi, at, dur, 0.034);
        else this.voice(t.lead, midi, at, dur * 0.94, { square: 0.018, sawtooth: 0.018, triangle: 0.04 }[t.lead], { cut: 1300 + bright, echo: true, attack: 0.015 });
      }
      const b = t.bass[s];
      if (L >= 1 ? b !== '.' : s === 0 || s === 8) {
        const midi = deg(t, ch) - 12 + (L && b === '5' ? 7 : L && b === '8' ? 12 : 0);
        this.voice('triangle', midi > 47 ? midi - 12 : midi, at, L ? six * 2.2 : beat * 1.8, L ? 0.075 : 0.05, { cut: 900 });
      }
      if (L >= 2) {
        if (t.kick[s] === 'x') this.kick(at);
        if (t.hat[s] === 'x') this.hit(at, 0.045, s % 4 ? 0.012 : 0.02, 7500, 'highpass');
      }
      if (L >= 3 && t.snare[s] === 'x') this.hit(at, 0.14, 0.05, 1700, 'bandpass');
      this.step++;
      return six;
    }
    // deja programado lo que suena hasta `until`
    run(until) { while (this.next < until) this.next += this.play(this.next); }
    stop() {
      const t = this.c.currentTime, o = this.out;
      o.gain.setValueAtTime(o.gain.value, t); o.gain.linearRampToValueAtTime(0, t + 0.7);
      setTimeout(() => { o.disconnect(); this.wet.disconnect(); }, 1400);
    }
  }

  R.music = {
    THEMES, Player, deg, on: true, now: null, want: { theme: 'piedra', level: 0, look: 0, slow: false },
    // lo que está pasando en el juego; se llama en cada fotograma
    set(theme, level, look, slow) {
      Object.assign(this.want, { theme, level, look, slow });
      const c = R.audio.ctx;
      if (!c || !this.lp || this.wasSlow === slow) return;
      this.wasSlow = slow; // al apuntar, la música se oye como bajo el agua
      this.lp.frequency.setTargetAtTime(slow ? 480 : 16000, c.currentTime, slow ? 0.05 : 0.12);
    },
    tick() {
      const c = R.audio.ctx, w = this.want;
      if (!c || c.state !== 'running') return;
      if (!this.on || document.hidden) { if (this.now) { this.now.stop(); this.now = null; } return; }
      if (!this.lp) { this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 16000; this.lp.connect(c.destination); }
      if (this.now && this.now.id !== w.theme) { this.now.stop(); this.now = null; }
      if (!this.now) this.now = new Player(c, w.theme, this.lp);
      const p = this.now;
      p.level = w.level; p.look = w.look;
      if (p.next < c.currentTime) p.next = c.currentTime + 0.05; // el navegador se ha parado un rato: sigue desde aquí
      p.run(c.currentTime + 0.25);
    },
  };
  setInterval(() => R.music.tick(), 60);
})();
