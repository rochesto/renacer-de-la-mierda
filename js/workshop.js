// Fase 2: TALLER.
// Las máquinas transforman lo recogido. Cada una tiene una cola de 5 trabajos que
// avanza mientras juegas, estés en la pantalla que estés (no avanza con el juego cerrado:
// sin esperas de tiempo real).
(function () {
  const R = (window.R = window.R || {});

  R.PRODUCTS = ['bloque', 'acero', 'aguaL', 'oxigeno', 'vidrio'];
  Object.assign(R.MAT_INFO, {
    bloque: { name: 'Bloques de piedra', short: 'Bloques', one: 'bloque', color: '#b5a593' },
    acero: { name: 'Acero', short: 'Acero', color: '#7fa6d6' },
    aguaL: { name: 'Agua', short: 'Agua', color: '#3fa7e0' },
    oxigeno: { name: 'Oxígeno', short: 'Oxígeno', color: '#e8f4ff' },
    vidrio: { name: 'Vidrio', short: 'Vidrio', color: '#7fe0c8' },
  });
  R.QUEUE_MAX = 5;

  R.MACHINES = [
    { id: 'prensa', name: 'Prensa', in: { grava: 5 }, out: { bloque: 1 }, time: 8, gesture: 'press', gestureName: 'Prensar' },
    { id: 'horno', name: 'Horno', in: { hierro: 3, niquel: 1 }, out: { acero: 1 }, time: 12, gesture: 'heat', gestureName: 'Templar' },
    { id: 'fusor', name: 'Fusor de hielo', in: { agua: 3 }, out: { aguaL: 2, oxigeno: 1 }, time: 10 },
    { id: 'vidrio', name: 'Horno de vidrio', in: { arena: 4 }, out: { vidrio: 1 }, time: 10, needs: 'desierto', locked: 'Arena → vidrio. Se abre en la ciudad del desierto.' },
  ];

  function matName(k) { return (R.MAT_INFO[k] && (R.MAT_INFO[k].short || R.MAT_INFO[k].name)) || k; }
  R.recipeText = function (m) {
    const side = (o) => Object.entries(o).map(([k, v]) => `${v} ${(v === 1 && R.MAT_INFO[k] && R.MAT_INFO[k].one) || matName(k).toLowerCase()}`).join(' + ');
    return `${side(m.in)} → ${side(m.out)}`;
  };

  // una máquina con `needs` se abre al llegar a esa ciudad
  R.machineLocked = (m, save) => !!m.needs && !R.cityVisited(save, m.needs);

  // ---------- modelo ----------
  class Workshop {
    constructor(save) {
      this.save = save;
      if (!save.workshop || !save.workshop.queues) save.workshop = { queues: {} };
      for (const m of R.MACHINES) if (!Array.isArray(save.workshop.queues[m.id])) save.workshop.queues[m.id] = [];
      this.flash = {};
      this.produced = {}; // lo hecho desde la última vez que miraste el taller
    }
    q(id) { return this.save.workshop.queues[id]; }
    canAfford(m) { return !R.machineLocked(m, this.save) && Object.entries(m.in).every(([k, v]) => (this.save.stock[k] || 0) >= v); }
    enqueue(m, n = 1) {
      const q = this.q(m.id);
      let added = 0;
      while (added < n && q.length < R.QUEUE_MAX && this.canAfford(m)) {
        for (const [k, v] of Object.entries(m.in)) this.save.stock[k] -= v;
        q.push({ t: 0, g: 0, bonus: 0 });
        added++;
      }
      return added;
    }
    // quitar un trabajo que aún no ha empezado devuelve los materiales
    cancel(m, idx) {
      const q = this.q(m.id);
      if (idx <= 0 || idx >= q.length) return false;
      q.splice(idx, 1);
      for (const [k, v] of Object.entries(m.in)) this.save.stock[k] += v;
      return true;
    }
    update(dt) {
      let done = 0;
      for (const m of R.MACHINES) {
        const q = this.q(m.id);
        if (!q.length || this.hold === m.id) continue;
        const j = q[0];
        j.t += dt * (this.speed || 1); // los ingenieros de la ciudad aceleran las máquinas
        if (j.t >= m.time) {
          q.shift();
          const outs = Object.entries(m.out);
          for (const [k, v] of outs) {
            this.save.stock[k] = (this.save.stock[k] || 0) + v;
            this.produced[k] = (this.produced[k] || 0) + v;
            if (this.onMade) this.onMade(k, v);
          }
          if (j.bonus) {
            const k = outs[0][0];
            this.save.stock[k] += j.bonus;
            this.produced[k] = (this.produced[k] || 0) + j.bonus;
          }
          this.flash[m.id] = 0.6;
          done++;
        }
      }
      for (const k in this.flash) this.flash[k] = Math.max(0, this.flash[k] - dt);
      return done;
    }
    canGesture(m) { const q = this.q(m.id); return !!m.gesture && q.length > 0 && !q[0].g; }
    applyGesture(m, result) {
      const q = this.q(m.id); if (!q.length) return;
      const j = q[0]; j.g = 1;
      if (result === 'perfecto') { j.bonus = 1; j.t = m.time; }
      else if (result === 'bien') j.t = Math.min(m.time, j.t + m.time * 0.5);
    }
    jobs() { return R.MACHINES.reduce((s, m) => s + this.q(m.id).length, 0); }
    takeProduced() { const p = this.produced; this.produced = {}; return p; }
  }
  R.Workshop = Workshop;

  // ---------- iconos de máquinas (24x24) ----------
  function px(c, col, x, y, w = 1, h = 1) { c.fillStyle = col; c.fillRect(x, y, w, h); }

  R.drawMachineIcon = function (c, id, t, working, flash, locked) {
    c.clearRect(0, 0, 24, 24);
    if (id === 'prensa') {
      px(c, '#3c4255', 2, 2, 2, 20); px(c, '#3c4255', 20, 2, 2, 20); px(c, '#6f7890', 2, 2, 20, 3);
      px(c, '#aeb8cc', 3, 2, 18, 1);
      const ph = working ? Math.round(3 + 6 * (0.5 + 0.5 * Math.sin(t * 6))) : 3;
      px(c, '#6f7890', 11, 5, 2, ph); px(c, '#f2c14e', 7, 5 + ph, 10, 3); px(c, '#14161f', 7, 8 + ph, 10, 1);
      if (working) px(c, '#a8957f', 8, 16, 8, 2);
      px(c, '#4a3f37', 4, 18, 16, 4); px(c, '#6f7890', 4, 18, 16, 1);
    } else if (id === 'horno') {
      px(c, '#5a2a22', 3, 5, 18, 17); px(c, '#7a3b2e', 4, 6, 16, 15);
      for (let y = 8; y < 21; y += 3) px(c, '#5a2a22', 4, y, 16, 1);
      px(c, '#3c4255', 15, 0, 4, 5);
      const glow = working ? (Math.sin(t * 20) > 0 ? '#ffb347' : '#ff6b3d') : '#2a1a18';
      px(c, '#14161f', 8, 12, 8, 7); px(c, glow, 9, 13, 6, 6);
      if (working) { px(c, '#ffe08a', 10, 16, 4, 3); const sy = Math.floor((t * 8) % 5); px(c, 'rgba(180,180,190,0.7)', 16, 4 - sy, 2, 1); }
    } else if (id === 'fusor') {
      px(c, '#1d3d52', 6, 2, 12, 19); px(c, '#bfe7f5', 7, 3, 10, 17);
      const lvl = working ? 9 + Math.round(2 * Math.sin(t * 2)) : 9;
      px(c, '#3fa7e0', 7, 20 - lvl, 10, lvl);
      if (working) for (let i = 0; i < 3; i++) { const by = 19 - Math.floor((t * 10 + i * 4) % lvl); px(c, '#e8f9ff', 9 + i * 3, by, 1, 1); }
      px(c, '#6f7890', 18, 6, 4, 2); px(c, '#6f7890', 2, 14, 4, 2);
      px(c, '#3c4255', 5, 21, 14, 2);
    } else if (id === 'vidrio' && !locked) {
      px(c, '#7a5a34', 3, 6, 18, 16); px(c, '#a37f4b', 4, 7, 16, 14);
      px(c, '#3c4255', 9, 1, 6, 6); px(c, '#6f7890', 10, 1, 4, 5);
      px(c, '#14161f', 6, 10, 12, 9);
      px(c, working ? (Math.sin(t * 16) > 0 ? '#ffb347' : '#ff8a4d') : '#2a1a18', 7, 11, 10, 7);
      const g = working ? 2 + Math.round(1.5 + 1.5 * Math.sin(t * 3)) : 3;
      px(c, '#7fe0c8', 12 - g, 18 - g, g * 2, g); px(c, '#e8fff8', 12 - g, 18 - g, 1, 1);
    } else {
      px(c, '#2b2e3a', 3, 5, 18, 17); px(c, '#3c4255', 4, 6, 16, 15);
      px(c, '#7d879c', 9, 9, 6, 2); px(c, '#7d879c', 9, 9, 1, 4); px(c, '#7d879c', 14, 9, 1, 4);
      px(c, '#f2c14e', 8, 13, 8, 6); px(c, '#14161f', 11, 15, 2, 2);
    }
    if (flash > 0) { c.fillStyle = `rgba(255,255,255,${(flash * 0.8).toFixed(2)})`; c.fillRect(0, 0, 24, 24); }
  };

  // ---------- gestos opcionales ----------
  // Horno: mantén el dedo para calentar y suelta para enfriar. Mantén la aguja en la
  // franja verde 2,5 s antes de que acabe el tiempo.
  const HW = 0.065; // media anchura de la franja verde
  class HeatGesture {
    constructor() {
      this.temp = 0.1; this.hold = false; this.time = 0; this.inside = 0;
      this.dur = 8; this.goal = 2.5; this.done = null; this.endT = 0;
      this.title = 'Templar el acero';
      this.help = 'Mantén pulsado para calentar, suelta para enfriar. Deja la aguja en la franja verde.';
    }
    get band() { return 0.55 + 0.25 * Math.sin(this.time * 1.4) + 0.06 * Math.sin(this.time * 3.7); }
    down() { this.hold = true; }
    up() { this.hold = false; }
    update(dt) {
      if (this.done) { this.endT += dt; return; }
      this.time += dt;
      this.temp += (this.hold ? 0.45 + this.temp * 0.25 : -0.32) * dt;
      this.temp = Math.max(0, Math.min(1, this.temp));
      if (Math.abs(this.temp - this.band) < HW) {
        this.inside += dt;
        if (Math.random() < 0.3) R.audio.play('collect', 20 + Math.random() * 10);
      }
      if (this.inside >= this.goal) { this.done = 'perfecto'; }
      else if (this.time >= this.dur) this.done = this.inside >= 1 ? 'bien' : 'fallo';
    }
    draw(c, W, H) {
      c.fillStyle = '#14161f'; c.fillRect(0, 0, W, H);
      // horno
      px(c, '#5a2a22', 10, 30, 70, 90); px(c, '#7a3b2e', 12, 32, 66, 86);
      for (let y = 38; y < 118; y += 8) px(c, '#5a2a22', 12, y, 66, 1);
      const hot = this.temp;
      const r = Math.round(60 + 195 * hot), g = Math.round(20 + 200 * hot * hot), b = Math.round(20 + 80 * hot * hot * hot);
      px(c, '#14161f', 24, 62, 42, 40);
      px(c, `rgb(${r},${g},${b})`, 26, 64, 38, 36);
      // lingote
      px(c, `rgb(${Math.round(120 + 135 * hot)},${Math.round(130 + 90 * hot)},${Math.round(150 - 60 * hot)})`, 32, 88, 26, 6);
      if (this.hold && Math.random() < 0.6) px(c, '#ffe08a', 28 + Math.floor(Math.random() * 34), 66 + Math.floor(Math.random() * 20), 1, 1);
      // termómetro
      const tx = 94, ty = 20, th = 100;
      px(c, '#0a0b10', tx - 1, ty - 1, 14, th + 2); px(c, '#262a38', tx, ty, 12, th);
      const by = ty + Math.round((1 - this.band - HW) * th);
      px(c, '#3ddc84', tx, by, 12, Math.round(2 * HW * th));
      const ny = ty + Math.round((1 - this.temp) * th);
      px(c, '#ffffff', tx - 3, ny, 18, 2);
      // progreso y tiempo
      px(c, '#262a38', 10, 128, 100, 5);
      px(c, '#3ddc84', 10, 128, Math.round(Math.min(1, this.inside / this.goal) * 100), 5);
      px(c, '#ffb347', 10, 136, Math.round(Math.max(0, 1 - this.time / this.dur) * 100), 2);
      R.drawText(c, this.hold ? 'CALENTANDO' : 'ENFRIANDO', 45, 12, this.hold ? '#ffb347' : '#8fd3e8', 'center');
    }
  }

  // Prensa: el pistón sube y baja cada vez más rápido. Toca cuando esté abajo, 3 veces.
  class PressGesture {
    constructor() {
      this.phase = -Math.PI / 2; this.speed = 3; this.taps = []; this.done = null; this.endT = 0;
      this.feedback = 0; this.last = '';
      this.title = 'Prensar la piedra';
      this.help = 'Toca justo cuando el pistón llegue abajo. Tres golpes.';
    }
    get pos() { return 0.5 + 0.5 * Math.sin(this.phase); } // 1 = abajo
    down() {
      if (this.done) return;
      const hit = this.pos > 0.86;
      this.taps.push(hit); this.last = hit ? 'BIEN!' : 'FALLO';
      this.feedback = 0.5;
      R.audio.play(hit ? 'catch' : 'thud');
      this.speed += 1.1;
      if (this.taps.length >= 3) {
        const n = this.taps.filter(Boolean).length;
        this.done = n === 3 ? 'perfecto' : n === 2 ? 'bien' : 'fallo';
      }
    }
    up() {}
    update(dt) {
      if (this.done) { this.endT += dt; return; }
      this.phase += this.speed * dt;
      this.feedback = Math.max(0, this.feedback - dt);
    }
    draw(c, W, H) {
      c.fillStyle = '#14161f'; c.fillRect(0, 0, W, H);
      px(c, '#3c4255', 14, 10, 8, 118); px(c, '#3c4255', 98, 10, 8, 118);
      px(c, '#6f7890', 14, 10, 92, 10); px(c, '#aeb8cc', 14, 10, 92, 2);
      const hits = this.taps.filter(Boolean).length;
      // piedra que se va aplastando
      const sh = 22 - hits * 5;
      px(c, '#a8957f', 36, 112 - sh, 48, sh); px(c, '#7a6a5c', 36, 112 - sh, 48, 2);
      // zona de acierto
      px(c, 'rgba(61,220,132,0.25)', 24, 112 - sh - 14, 72, 14);
      // pistón
      const bottom = 112 - sh - 10;
      const py = Math.round(22 + (bottom - 22) * this.pos);
      px(c, '#6f7890', 56, 20, 8, py - 20); px(c, '#f2c14e', 30, py, 60, 10); px(c, '#14161f', 30, py + 10, 60, 1);
      px(c, '#4a3f37', 24, 112, 72, 16); px(c, '#6f7890', 24, 112, 72, 2);
      for (let i = 0; i < 3; i++) {
        const t = this.taps[i];
        px(c, t === undefined ? '#262a38' : t ? '#3ddc84' : '#ff6b6b', 42 + i * 14, 134, 10, 6);
      }
      if (this.feedback > 0) R.drawText(c, this.last, 60, 2, this.last === 'FALLO' ? '#ff6b6b' : '#3ddc84', 'center');
    }
  }

  R.makeGesture = (type) => (type === 'heat' ? new HeatGesture() : new PressGesture());
  R.GESTURE_TEXT = {
    perfecto: 'PERFECTO: +1 de extra y trabajo terminado',
    bien: 'BIEN: el trabajo avanza la mitad',
    fallo: 'FALLO: no pasa nada, sigue a su ritmo',
  };
})();
