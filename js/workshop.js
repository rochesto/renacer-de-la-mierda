// Fase 2: TALLER.
// Las máquinas transforman lo recogido. Cada una tiene una cola de 5 trabajos que
// avanza mientras juegas, estés en la pantalla que estés (no avanza con el juego cerrado:
// sin esperas de tiempo real).
(function () {
  const R = (window.R = window.R || {});

  R.PRODUCTS = ['bloque', 'acero', 'aguaL', 'oxigeno', 'vidrio', 'calor', 'coral', 'nucleo'];
  Object.assign(R.MAT_INFO, {
    bloque: { name: 'Bloques de piedra', short: 'Bloques', one: 'bloque', color: '#b5a593' },
    acero: { name: 'Acero', short: 'Acero', color: '#7fa6d6' },
    aguaL: { name: 'Agua', short: 'Agua', color: '#3fa7e0' },
    oxigeno: { name: 'Oxígeno', short: 'Oxígeno', color: '#e8f4ff' },
    vidrio: { name: 'Vidrio', short: 'Vidrio', color: '#7fe0c8' },
    calor: { name: 'Pilas de calor', short: 'Calor', color: '#ff8a3c' },
    coral: { name: 'Coral', short: 'Coral', color: '#ff7a78' },
    nucleo: { name: 'Núcleos', short: 'Núcleos', one: 'núcleo', color: '#5cf0c8' },
  });
  R.QUEUE_MAX = 5;

  R.MACHINES = [
    { id: 'prensa', name: 'Prensa', in: { grava: 5 }, out: { bloque: 1 }, time: 8, gesture: 'press', gestureName: 'Prensar' },
    { id: 'horno', name: 'Horno', in: { hierro: 3, niquel: 1 }, out: { acero: 1 }, time: 12, gesture: 'heat', gestureName: 'Templar' },
    { id: 'fusor', name: 'Fusor de hielo', in: { agua: 3 }, out: { aguaL: 2, oxigeno: 1 }, time: 10 },
    { id: 'vidrio', name: 'Horno de vidrio', in: { arena: 4 }, out: { vidrio: 1 }, time: 10, needs: 'desierto', locked: 'Arena → vidrio. Se abre en la ciudad del desierto.' },
    // las que inventan los humanos cuando son bastantes
    { id: 'hormigonera', name: 'Hormigonera', in: { grava: 6, aguaL: 1 }, out: { bloque: 2 }, time: 10, pop: 9, locked: 'Grava y agua → el doble de bloques.' },
    { id: 'electro', name: 'Electrolizador', in: { aguaL: 2 }, out: { oxigeno: 3 }, time: 8, pop: 14, locked: 'Agua → mucho oxígeno.' },
    { id: 'caldera', name: 'Caldera', in: { carbon: 4 }, out: { calor: 1 }, time: 9, needs: 'helada', locked: 'Carbón → calor. Se abre en la ciudad helada.' },
    { id: 'vivero', name: 'Vivero de coral', in: { sal: 4, aguaL: 2 }, out: { coral: 1 }, time: 9, needs: 'costa', locked: 'Sal y agua → coral. Se abre en la costa.' },
    { id: 'ensambla', name: 'Ensambladora', in: { chip: 4 }, out: { nucleo: 1 }, time: 9, needs: 'capital', locked: 'Circuitos → núcleos. Se abre en la capital.' },
  ];

  function matName(k) { return (R.MAT_INFO[k] && (R.MAT_INFO[k].short || R.MAT_INFO[k].name)) || k; }
  R.recipeText = function (m) {
    const side = (o) => Object.entries(o).map(([k, v]) => `${v} ${(v === 1 && R.MAT_INFO[k] && R.MAT_INFO[k].one) || matName(k).toLowerCase()}`).join(' + ');
    return `${side(m.in)} → ${side(m.out)}`;
  };

  // una máquina con `needs` se abre al llegar a esa ciudad; con `pop`, al llegar a esos humanos
  R.machineLocked = (m, save) => (!!m.needs && !R.cityVisited(save, m.needs)) || (!!m.pop && R.savePop(save) < m.pop);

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
    // velocidad de una máquina: la de la ciudad por la de sus brazos (js/factory.js)
    rate(id) { return (this.speed || 1) * (this.factory ? this.factory.rate(id) : 1); }
    update(dt) {
      let done = 0;
      for (const m of R.MACHINES) {
        const q = this.q(m.id);
        if (!q.length || this.hold === m.id) continue;
        const j = q[0];
        j.t += dt * this.rate(m.id); // los ingenieros de la ciudad aceleran las máquinas
        if (j.t >= m.time) {
          q.shift();
          const outs = Object.entries(m.out);
          for (const [k, v] of outs) {
            this.save.stock[k] = (this.save.stock[k] || 0) + v;
            this.produced[k] = (this.produced[k] || 0) + v;
            if (this.onMade) this.onMade(k, v);
          }
          const more = this.factory ? this.factory.extra(m.id) : 0;
          if (more) j.bonus = (j.bonus || 0) + more;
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
    get half() { return HW; }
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
    draw(c, look) { R.drawHeat(c, this, look); }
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
    draw(c, look) { R.drawPress(c, this, look); }
  }

  R.makeGesture = (type) => (type === 'heat' ? new HeatGesture() : new PressGesture());
  R.GESTURE_TEXT = {
    perfecto: 'PERFECTO: +1 de extra y trabajo terminado',
    bien: 'BIEN: el trabajo avanza la mitad',
    fallo: 'FALLO: no pasa nada, sigue a su ritmo',
  };
})();
