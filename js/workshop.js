// LAS MÁQUINAS: qué hace cada una y los dos gestos opcionales que dan extra.
// Se construyen en la ciudad (js/plant.js) cuando se descubre su producto en la mesa de fusiones (js/fusion.js).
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

  // opens: el elemento que hay que descubrir para poder construirla
  R.MACHINES = [
    { id: 'prensa', name: 'Prensa', opens: 'bloque', in: { grava: 5 }, out: { bloque: 1 }, time: 8, gesture: 'press', gestureName: 'Prensar' },
    { id: 'horno', name: 'Horno', opens: 'acero', in: { hierro: 3, niquel: 1 }, out: { acero: 1 }, time: 12, gesture: 'heat', gestureName: 'Templar' },
    { id: 'fusor', name: 'Fusor de hielo', opens: 'aguaL', in: { agua: 3 }, out: { aguaL: 2, oxigeno: 1 }, time: 10 },
    { id: 'vidrio', name: 'Horno de vidrio', opens: 'vidrio', in: { arena: 4 }, out: { vidrio: 1 }, time: 10 },
    { id: 'hormigonera', name: 'Hormigonera', opens: 'bloque', in: { grava: 6, aguaL: 1 }, out: { bloque: 2 }, time: 10 },
    { id: 'electro', name: 'Electrolizador', opens: 'oxigeno', in: { aguaL: 2 }, out: { oxigeno: 3 }, time: 8 },
    { id: 'caldera', name: 'Caldera', opens: 'calor', in: { carbon: 4 }, out: { calor: 1 }, time: 9 },
    { id: 'vivero', name: 'Vivero de coral', opens: 'coral', in: { sal: 4, aguaL: 2 }, out: { coral: 1 }, time: 9 },
    { id: 'ensambla', name: 'Ensambladora', opens: 'nucleo', in: { chip: 4 }, out: { nucleo: 1 }, time: 9 },
  ];

  function matName(k) { return (R.MAT_INFO[k] && (R.MAT_INFO[k].short || R.MAT_INFO[k].name)) || k; }
  R.recipeText = function (m) {
    const side = (o) => Object.entries(o).map(([k, v]) => `${v} ${(v === 1 && R.MAT_INFO[k] && R.MAT_INFO[k].one) || matName(k).toLowerCase()}`).join(' + ');
    return `${side(m.in)} → ${side(m.out)}`;
  };

  // solo sale lo que ya se conoce: el fusor no guarda oxígeno hasta que lo descubres
  R.machineOut = (m, save) => Object.fromEntries(Object.entries(m.out).filter(([k]) => R.knows(save, k)));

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
