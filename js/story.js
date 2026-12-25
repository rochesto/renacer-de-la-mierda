// Las misiones de cada ciudad, que llevan hasta su final. Las de piedra enseñan el juego.
// Solo hay una misión activa. Una misión cumplida queda cumplida para siempre.
(function () {
  const R = (window.R = window.R || {});

  const GOAL_POP = 8, GOAL_ATM = 15;
  const has = (type) => (s) => s.city.list(type).length >= 1;

  // where: pantalla donde se hace. val/max: progreso que se enseña (opcional). el: lo que hay que descubrir
  // en la mesa, para las pistas. add: misión añadida con la mesa (las partidas de antes no la cuentan).
  R.MISSIONS = { piedra: [
    { id: 'grava', where: 'lluvia', text: 'Recoge 25 de grava en la lluvia', max: 25, val: (s) => s.made('grava') },
    { id: 'bloque', where: 'taller', el: 'bloque', text: 'En la mesa del taller, junta grava con grava', done: (s) => s.knows('bloque') },
    { id: 'acero', where: 'taller', el: 'acero', text: 'Junta en la mesa dos metales distintos', done: (s) => s.knows('acero') },
    { id: 'f-casa', add: true, where: 'taller', el: 'vivienda', text: 'Descubre tu primer edificio: lo que acabas de sacar, los dos juntos', done: (s) => s.knows('vivienda') },
    { id: 'casa', where: 'ciudad', text: 'Construye una vivienda. Las máquinas ya hacen los bloques y el acero', done: has('vivienda') },
    { id: 'agua', where: 'taller', el: 'aguaL', text: 'Derrite el hielo en la mesa: júntalo con algo que arda', done: (s) => s.knows('aguaL') },
    { id: 'f-aire', add: true, where: 'taller', el: 'oxigeno', text: 'Descubre el oxígeno: junta agua y níquel, y lo que salga, otra vez con agua', done: (s) => s.knows('oxigeno') },
    { id: 'humano', where: 'lluvia', text: 'Acaba una lluvia con casa, 2 agua y 1 oxígeno: llegará el primer humano', done: (s) => s.city.pop >= 1 },
    { id: 'huerto', where: 'ciudad', el: 'huerto', text: 'Descubre el huerto en la mesa (agua y piedra) y constrúyelo', done: has('huerto') },
    { id: 'planta', where: 'ciudad', el: 'planta', text: 'Descubre la planta de atmósfera (metal fuerte y gas) y constrúyela', done: has('planta') },
    { id: 'mural', where: 'ciudad', el: 'mural', text: 'Descubre el mural (un bloque y algo que brille) y constrúyelo', done: has('mural') },
    { id: 'f-pieza', add: true, where: 'taller', el: 'cohete', text: 'Descubre un final dorado: es una pieza para el robot', done: (s) => Object.keys(R.PIECES).some((id) => s.knows(id)) },
    { id: 'atm', where: 'lluvia', text: `Sube la atmósfera al ${GOAL_ATM}%`, max: GOAL_ATM, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: `Que vivan ${GOAL_POP} humanos en la ciudad`, max: GOAL_POP, val: (s) => s.city.pop },
  ], desierto: [
    { id: 'arena', where: 'lluvia', text: 'Recoge 40 de arena. Ojo: el viento arrastra los montones', max: 40, val: (s) => s.made('arena') },
    { id: 'vidrio', where: 'taller', el: 'vidrio', text: 'Descubre el vidrio (la arena necesita una chispa) y haz 4', max: 4, val: (s) => s.made('vidrio') },
    { id: 'cupula', where: 'ciudad', el: 'cupula', text: 'Descubre la cúpula (vidrio y metal) y constrúyela: protege lo de alrededor', done: has('cupula') },
    { id: 'abrigo', where: 'ciudad', text: 'Ten 2 viviendas bajo una cúpula', max: 2, val: (s) => s.city.list('vivienda').filter((b) => s.city.covered(b)).length },
    { id: 'huertos', where: 'ciudad', text: 'Aquí cae poco hielo: construye 2 huertos', max: 2, val: (s) => s.city.list('huerto').length },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera del desierto al 25%', max: 25, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: 'Que vivan 12 humanos en el desierto', max: 12, val: (s) => s.city.pop },
  ], helada: [
    { id: 'carbon', where: 'lluvia', text: 'Recoge 40 de carbón. Ojo: con la ventisca el robot patina', max: 40, val: (s) => s.made('carbon') },
    { id: 'calor', where: 'taller', el: 'calor', text: 'Descubre el calor (el carbón necesita una chispa) y haz 4', max: 4, val: (s) => s.made('calor') },
    { id: 'estufa', where: 'ciudad', el: 'estufa', text: 'Descubre la estufa (calor y metal) y constrúyela: lo helado no funciona', done: has('estufa') },
    { id: 'caliente', where: 'ciudad', text: 'Ten 2 viviendas calientes, junto a una estufa', max: 2, val: (s) => s.city.working('vivienda') },
    { id: 'servicio', where: 'ciudad', text: 'Los humanos piden servicios: construye 2 junto a una estufa', max: 2, val: (s) => s.city.services },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera helada al 30%', max: 30, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: 'Que vivan 16 humanos en la ciudad helada', max: 16, val: (s) => s.city.pop },
  ], costa: [
    { id: 'sal', where: 'lluvia', text: 'Recoge 40 de sal. Con la marea alta vas más lento, pero nada aplasta', max: 40, val: (s) => s.made('sal') },
    { id: 'coral', where: 'taller', el: 'coral', text: 'Descubre el coral (sal y agua) y haz 4', max: 4, val: (s) => s.made('coral') },
    { id: 'muelle', where: 'ciudad', el: 'muelle', text: 'Descubre el muelle (coral y piedra) y construye 2 tocando el mar', max: 2, val: (s) => s.city.d.piers.length },
    { id: 'faro', where: 'ciudad', el: 'faro', text: 'Descubre el faro (coral y metal) y constrúyelo: la marea ya no te frenará', done: has('faro') },
    { id: 'puerto', where: 'ciudad', text: 'Ten 2 viviendas sobre muelles', max: 2, val: (s) => s.city.list('vivienda').filter((b) => s.city.pier(b.c, b.r)).length },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera de la costa al 35%', max: 35, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: 'Que vivan 20 humanos en la costa', max: 20, val: (s) => s.city.pop },
  ], capital: [
    { id: 'chip', where: 'lluvia', text: 'Recoge 40 circuitos de los satélites viejos', max: 40, val: (s) => s.made('chip') },
    { id: 'nucleo', where: 'taller', el: 'nucleo', text: 'Descubre el núcleo (circuitos con corriente) y haz 4', max: 4, val: (s) => s.made('nucleo') },
    { id: 'nave', where: 'ciudad', el: 'nave', text: 'Descubre la nave (núcleo y metal) y constrúyela: las máquinas también necesitan casa', done: has('nave') },
    { id: 'amigo', where: 'lluvia', text: 'Convence a 3 centinelas de la guerra: dales con un tiro', max: 3, val: (s) => s.made('amigo') },
    { id: 'vecinos', where: 'ciudad', text: 'Ten 2 viviendas pegadas a una nave: que se conozcan', max: 2, val: (s) => s.city.list('vivienda').filter((b) => s.city.mixed(b)).length },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera de la capital al 40%', max: 40, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: 'Que vivan 16 humanos y 16 máquinas', max: 16, val: (s) => s.city.peace },
    { id: 'paz', where: 'ciudad', el: 'monumento', text: 'Descubre el monumento a la paz, con algo de cada ciudad, y constrúyelo', done: has('monumento') },
  ] };

  class Story {
    constructor(save, city) {
      this.save = save; this.city = city;
      const old = !save.story || typeof save.story !== 'object';
      if (old) save.story = {};
      const d = save.story;
      if (typeof d.step !== 'number') d.step = 0;
      if (!d.made || typeof d.made !== 'object') d.made = {};
      // con la mesa hay misiones nuevas en medio: quien ya iba por delante sigue en la suya
      if (d.v !== 2) {
        const was = this.missions.filter((m) => !m.add)[d.step];
        d.step = was ? this.missions.indexOf(was) : d.step ? this.missions.length : 0; d.v = 2;
        // si su misión cuenta con algo que aún no ha descubierto, antes toca descubrirlo
        while (was && d.step && this.missions[d.step - 1].add && !this.isDone(this.missions[d.step - 1])) d.step--;
      }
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
    knows(id) { return R.knows(this.save, id); }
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
