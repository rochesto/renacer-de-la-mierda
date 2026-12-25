// Fase 2: TALLER.
// Las máquinas transforman lo recogido. Cada una se abre al descubrir su producto en la mesa de
// fusiones (js/fusion.js) y trabaja sola hasta tener lo que le pidas, estés en la pantalla que
// estés (no avanza con el juego cerrado: sin esperas de tiempo real).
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
    chispa: { name: 'Chispa', short: 'Chispa', color: '#ffb02c' },
  });
  R.LIMITS = [0, 5, 10, 20, 40, 999]; // cuánto producto se guarda; 0: parada, 999: sin límite
  const LIMIT = 20;
  const SPARE = 2, SPARE_WATER = 4;   // lo que las máquinas no tocan: para la mesa y para los humanos
  const SPARE_NICKEL = 4;             // desde la tercera lluvia, el níquel de un mural: si no, el horno se lo come todo

  // opens: el elemento que abre la máquina al descubrirlo
  R.MACHINES = [
    { id: 'prensa', name: 'Prensa', opens: 'bloque', in: { grava: 5 }, out: { bloque: 1 }, time: 8, gesture: 'press', gestureName: 'Prensar' },
    { id: 'horno', name: 'Horno', opens: 'acero', in: { hierro: 3, niquel: 1 }, out: { acero: 1 }, time: 12, gesture: 'heat', gestureName: 'Templar' },
    { id: 'fusor', name: 'Fusor de hielo', opens: 'aguaL', in: { agua: 3 }, out: { aguaL: 2, oxigeno: 1 }, time: 10 },
    { id: 'vidrio', name: 'Horno de vidrio', opens: 'vidrio', in: { arena: 4 }, out: { vidrio: 1 }, time: 10 },
    // las que inventan los humanos cuando son bastantes
    { id: 'hormigonera', name: 'Hormigonera', opens: 'bloque', in: { grava: 6, aguaL: 1 }, out: { bloque: 2 }, time: 10, pop: 9, locked: 'Grava y agua → el doble de bloques.' },
    { id: 'electro', name: 'Electrolizador', opens: 'oxigeno', in: { aguaL: 2 }, out: { oxigeno: 3 }, time: 8, pop: 14, locked: 'Agua → mucho oxígeno.' },
    { id: 'caldera', name: 'Caldera', opens: 'calor', in: { carbon: 4 }, out: { calor: 1 }, time: 9 },
    { id: 'vivero', name: 'Vivero de coral', opens: 'coral', in: { sal: 4, aguaL: 2 }, out: { coral: 1 }, time: 9 },
    { id: 'ensambla', name: 'Ensambladora', opens: 'nucleo', in: { chip: 4 }, out: { nucleo: 1 }, time: 9 },
  ];

  function matName(k) { return (R.MAT_INFO[k] && (R.MAT_INFO[k].short || R.MAT_INFO[k].name)) || k; }
  R.recipeText = function (m) {
    const side = (o) => Object.entries(o).map(([k, v]) => `${v} ${(v === 1 && R.MAT_INFO[k] && R.MAT_INFO[k].one) || matName(k).toLowerCase()}`).join(' + ');
    return `${side(m.in)} → ${side(m.out)}`;
  };

  // con `pop`, además, hacen falta esos humanos
  R.machineLocked = (m, save) => !R.knows(save, m.opens) || (!!m.pop && R.savePop(save) < m.pop);
  // solo sale lo que ya se conoce: el fusor no guarda oxígeno hasta que lo descubres
  R.machineOut = (m, save) => Object.fromEntries(Object.entries(m.out).filter(([k]) => R.knows(save, k)));

  // ---------- modelo ----------
  class Workshop {
    constructor(save) {
      this.save = save;
      const old = save.workshop && save.workshop.queues, d = (this.d = save.workshop && save.workshop.on ? save.workshop : (save.workshop = { on: {}, limit: {} }));
      if (!d.limit || typeof d.limit !== 'object') d.limit = {};
      for (const m of R.MACHINES) {
        if (!d.on[m.id] || typeof d.on[m.id].t !== 'number') d.on[m.id] = null;
        if (!R.LIMITS.includes(d.limit[m.id])) d.limit[m.id] = LIMIT;
      }
      if (old || save.factory) this.convert(old || {}, save.factory);
      delete save.factory; delete save.order;
      this.flash = {};
      this.produced = {}; // lo hecho desde la última vez que miraste el taller
    }
    // partida con colas y brazos: el trabajo en marcha sigue, los que esperaban devuelven el material y los brazos, sus bloques
    convert(queues, factory) {
      for (const m of R.MACHINES) {
        const q = Array.isArray(queues[m.id]) ? queues[m.id].filter((j) => j && typeof j.t === 'number') : [];
        this.d.on[m.id] = q[0] || null;
        for (let i = 1; i < q.length; i++) for (const [k, v] of Object.entries(m.in)) this.save.stock[k] += v;
      }
      let back = 0;
      for (let n = 1; factory && n < Math.min(27, factory.total); n++) back += 3 + Math.floor(n / 2);
      this.save.stock.bloque += back;
      if (this.save.runs) this.d.note = { back }; // el taller lo cuenta una vez
    }
    job(id) { return this.d.on[id]; }
    limit(id) { return this.d.limit[id]; }
    changeLimit(id, step) { const i = R.LIMITS.indexOf(this.limit(id)) + step; if (i < 0 || i >= R.LIMITS.length) return false; this.d.limit[id] = R.LIMITS[i]; return true; }
    spare(k) { return !R.MATS.includes(k) ? SPARE_WATER : k === 'niquel' && this.save.runs > 2 ? SPARE_NICKEL : SPARE; }
    // por qué no trabaja: '' si puede, 'parada', 'tope' si ya hay bastante, o el material que falta
    block(m) {
      const lim = this.limit(m.id), s = this.save.stock;
      if (!lim) return 'parada';
      if (lim < 999 && Object.keys(R.machineOut(m, this.save)).every((k) => s[k] >= lim)) return 'tope';
      return Object.keys(m.in).find((k) => s[k] - m.in[k] < this.spare(k)) || '';
    }
    // pone en marcha las máquinas que puedan trabajar
    work() {
      let n = 0;
      for (const m of R.MACHINES) {
        if (this.job(m.id) || R.machineLocked(m, this.save) || this.block(m)) continue;
        for (const [k, v] of Object.entries(m.in)) this.save.stock[k] -= v;
        this.d.on[m.id] = { t: 0, g: 0, bonus: 0 }; n++;
      }
      return n;
    }
    update(dt) {
      let done = 0;
      for (const m of R.MACHINES) {
        const j = this.job(m.id);
        if (!j || this.hold === m.id) continue;
        j.t += dt * (this.speed || 1); // los ingenieros de la ciudad aceleran las máquinas
        if (j.t < m.time) continue;
        this.d.on[m.id] = null;
        Object.entries(R.machineOut(m, this.save)).forEach(([k, v], i) => {
          const n = v + (i ? 0 : j.bonus || 0);
          this.save.stock[k] = (this.save.stock[k] || 0) + n;
          this.produced[k] = (this.produced[k] || 0) + n;
          if (this.onMade) this.onMade(k, n);
        });
        this.flash[m.id] = 0.6;
        done++;
      }
      for (const k in this.flash) this.flash[k] = Math.max(0, this.flash[k] - dt);
      return done;
    }
    canGesture(m) { const j = this.job(m.id); return !!m.gesture && !!j && !j.g; }
    applyGesture(m, result) {
      const j = this.job(m.id); if (!j) return;
      j.g = 1;
      if (result === 'perfecto') { j.bonus = 1; j.t = m.time; }
      else if (result === 'bien') j.t = Math.min(m.time, j.t + m.time * 0.5);
    }
    jobs() { return R.MACHINES.filter((m) => this.job(m.id)).length; }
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
