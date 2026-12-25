// Las misiones de cada ciudad, que llevan hasta su final. Las de piedra enseñan el juego.
// Solo hay una misión activa. Una misión cumplida queda cumplida para siempre.
(function () {
  const R = (window.R = window.R || {});

  const GOAL_POP = 8, GOAL_ATM = 15;
  const has = (type) => (s) => s.city.list(type).length >= 1;

  // where: pantalla donde se hace. val/max: progreso que se enseña (opcional).
  R.MISSIONS = { piedra: [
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
  ], desierto: [
    { id: 'arena', where: 'lluvia', text: 'Recoge 40 de arena. Ojo: el viento arrastra los montones', max: 40, val: (s) => s.made('arena') },
    { id: 'vidrio', where: 'taller', text: 'Enciende el horno de vidrio: haz 4 de vidrio', max: 4, val: (s) => s.made('vidrio') },
    { id: 'cupula', where: 'ciudad', text: 'Construye una cúpula: protege lo que tiene alrededor', done: has('cupula') },
    { id: 'abrigo', where: 'ciudad', text: 'Ten 2 viviendas bajo una cúpula', max: 2, val: (s) => s.city.list('vivienda').filter((b) => s.city.covered(b)).length },
    { id: 'huertos', where: 'ciudad', text: 'Aquí cae poco hielo: construye 2 huertos', max: 2, val: (s) => s.city.list('huerto').length },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera del desierto al 25%', max: 25, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: 'Que vivan 12 humanos en el desierto', max: 12, val: (s) => s.city.pop },
  ], helada: [
    { id: 'carbon', where: 'lluvia', text: 'Recoge 40 de carbón. Ojo: con la ventisca el robot patina', max: 40, val: (s) => s.made('carbon') },
    { id: 'calor', where: 'taller', text: 'Enciende la caldera: haz 4 de calor', max: 4, val: (s) => s.made('calor') },
    { id: 'estufa', where: 'ciudad', text: 'Construye una gran estufa: lo helado no funciona', done: has('estufa') },
    { id: 'caliente', where: 'ciudad', text: 'Ten 2 viviendas calientes, junto a una estufa', max: 2, val: (s) => s.city.working('vivienda') },
    { id: 'servicio', where: 'ciudad', text: 'Los humanos piden servicios: construye 2 junto a una estufa', max: 2, val: (s) => s.city.services },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera helada al 30%', max: 30, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: 'Que vivan 16 humanos en la ciudad helada', max: 16, val: (s) => s.city.pop },
  ], costa: [
    { id: 'sal', where: 'lluvia', text: 'Recoge 40 de sal. Con la marea alta vas más lento, pero nada aplasta', max: 40, val: (s) => s.made('sal') },
    { id: 'coral', where: 'taller', text: 'Mezcla sal y agua en el vivero: haz 4 de coral', max: 4, val: (s) => s.made('coral') },
    { id: 'muelle', where: 'ciudad', text: 'Toca el mar y construye 2 muelles: ganan sitio para la ciudad', max: 2, val: (s) => s.city.d.piers.length },
    { id: 'faro', where: 'ciudad', text: 'Construye un faro: con él la marea ya no te frena', done: has('faro') },
    { id: 'puerto', where: 'ciudad', text: 'Ten 2 viviendas sobre muelles', max: 2, val: (s) => s.city.list('vivienda').filter((b) => s.city.pier(b.c, b.r)).length },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera de la costa al 35%', max: 35, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: 'Que vivan 20 humanos en la costa', max: 20, val: (s) => s.city.pop },
  ], capital: [
    { id: 'chip', where: 'lluvia', text: 'Recoge 40 circuitos de los satélites viejos', max: 40, val: (s) => s.made('chip') },
    { id: 'nucleo', where: 'taller', text: 'Enciende la ensambladora: haz 4 núcleos', max: 4, val: (s) => s.made('nucleo') },
    { id: 'nave', where: 'ciudad', text: 'Construye una nave: las máquinas también necesitan casa', done: has('nave') },
    { id: 'amigo', where: 'lluvia', text: 'Convence a 3 centinelas de la guerra: dales con un tiro', max: 3, val: (s) => s.made('amigo') },
    { id: 'vecinos', where: 'ciudad', text: 'Ten 2 viviendas pegadas a una nave: que se conozcan', max: 2, val: (s) => s.city.list('vivienda').filter((b) => s.city.mixed(b)).length },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera de la capital al 40%', max: 40, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: 'Que vivan 16 humanos y 16 máquinas', max: 16, val: (s) => s.city.peace },
    { id: 'paz', where: 'ciudad', text: 'Construye el monumento a la paz, con algo de cada ciudad', done: has('monumento') },
  ] };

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
    get missions() { return (this.save.map ? R.MISSIONS_MAP : R.MISSIONS)[this.city.id]; }
    get mission() { return this.missions[this.d.step] || null; }
    get finished() { return this.d.step >= this.missions.length; }
    // la primera lluvia es una lección; se repite hasta cumplir la primera misión
    get firstRain() { return this.city.id === 'piedra' && this.d.step === 0; }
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
