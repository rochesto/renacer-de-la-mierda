// CIUDAD DE PIEDRA: la cadena de misiones que enseña el juego y lleva hasta su final.
// Solo hay una misión activa. Una misión cumplida queda cumplida para siempre.
(function () {
  const R = (window.R = window.R || {});

  const GOAL_POP = 8, GOAL_ATM = 15;
  const has = (type) => (s) => s.city.list(type).length >= 1;

  // where: pantalla donde se hace. val/max: progreso que se enseña (opcional).
  R.MISSIONS = [
    { id: 'grava', where: 'lluvia', text: 'Recoge 25 de grava en la lluvia', max: 25, val: (s) => s.made('grava') },
    { id: 'bloque', where: 'taller', text: 'Prensa la grava: haz 4 bloques', max: 4, val: (s) => s.made('bloque') },
    { id: 'acero', where: 'taller', text: 'Funde hierro y níquel: haz 1 acero', max: 1, val: (s) => s.made('acero') },
    { id: 'casa', where: 'ciudad', text: 'Construye una vivienda', done: has('vivienda') },
    { id: 'agua', where: 'taller', text: 'Funde hielo: consigue 2 de agua', max: 2, val: (s) => s.made('aguaL') },
    { id: 'humano', where: 'lluvia', text: 'Acaba una lluvia con casa, 2 agua y 1 oxígeno: llegará el primer humano', done: (s) => s.city.pop >= 1 },
    { id: 'huerto', where: 'ciudad', text: 'Construye un huerto: dará agua y oxígeno', done: has('huerto') },
    { id: 'planta', where: 'ciudad', text: 'Construye una planta de atmósfera: con gas rinde más', done: has('planta') },
    { id: 'mural', where: 'ciudad', text: 'Construye un mural: las máquinas no saben imaginar', done: has('mural') },
    { id: 'atm', where: 'lluvia', text: `Sube la atmósfera al ${GOAL_ATM}%`, max: GOAL_ATM, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: `Que vivan ${GOAL_POP} humanos en la ciudad`, max: GOAL_POP, val: (s) => s.city.pop },
  ];

  class Story {
    constructor(save, city) {
      this.save = save; this.city = city;
      const old = !save.story || typeof save.story !== 'object';
      if (old) save.story = {};
      const d = save.story;
      if (typeof d.step !== 'number') d.step = 0;
      if (!d.made || typeof d.made !== 'object') d.made = {};
      if (old && city.d.buildings.length) {
        // partida anterior a las misiones: si ya construyó, sabe usar el taller
        Object.assign(d.made, { grava: 25, bloque: 4, acero: 1, aguaL: 2 });
      } else if (old) {
        for (const k in save.stock) d.made[k] = save.stock[k];
      }
    }
    get d() { return this.save.story; }
    get mission() { return R.MISSIONS[this.d.step] || null; }
    get finished() { return this.d.step >= R.MISSIONS.length; }
    // la primera lluvia es una lección; se repite hasta cumplir la primera misión
    get firstRain() { return this.d.step === 0; }
    made(k) { return this.d.made[k] || 0; }
    add(k, v) { this.d.made[k] = this.made(k) + v; }
    isDone(m) { return m.done ? m.done(this) : m.val(this) >= m.max; }
    // avanza todo lo que se pueda y devuelve las misiones recién cumplidas
    check() {
      const out = [];
      while (this.mission && this.isDone(this.mission)) { out.push(this.mission); this.d.step++; }
      return out;
    }
  }
  R.Story = Story;
})();
