// Las misiones de cada ciudad, que llevan hasta su final. Las de piedra enseñan el juego.
// Solo hay una misión activa. Una misión cumplida queda cumplida para siempre.
(function () {
  const R = (window.R = window.R || {});

  const has = (type) => Object.assign((s) => s.city.list(type).length >= 1, { type }); // type: lo que pide construir
  const all = (type) => (s) => R.countAll(s.save, type) >= 1; // en cualquier ciudad

  // ---------- qué le falta a una misión que parece hecha ----------
  // Devuelven una frase corta, o '' si no hay nada que explicar. Solo se miran cuando ya se ha descubierto lo que piden.
  const STREET = 'Con una calle en medio ya es otra manzana.';
  const ok = (b) => b.state === 'ok';
  // ---------- manzanas conectadas ----------
  const NEAR = 'Al elegir una casilla, las manzanas conectadas salen en azul. Mover es gratis.';
  function noCurrent({ city }) {
    const gens = Object.keys(R.NET.WATTS).filter((t) => t !== 'dinamo').flatMap((t) => city.list(t));
    if (!gens.length) return city.list('dinamo').length ? 'Construye uno, o toca un generador pequeño y mejóralo: se queda en el mismo sitio.' : 'Falta construirlo, cerca de lo que gaste energía.';
    if (!gens.some(ok)) return 'El generador está averiado: tócalo y repáralo.';
    return `El generador no llega a nada que gaste energía: muévelo más cerca. ${NEAR}`;
  }
  // la del desierto. La misión se sigue llamando «huertos», que es lo que pedía antes: las partidas guardadas usan ese nombre
  const sunny = (city) => city.plant.web.power.src.some((q) => q.b.type === 'solar' && q.to.length);
  const noSun = (s) => (!s.city.list('solar').length ? s.short : s.city.list('solar').some(ok) ? `La central no llega a nada que gaste energía: muévela más cerca. ${NEAR}` : 'La central está averiada: tócala y repárala.');
  function noLight({ city }) {
    const gens = Object.keys(R.NET.WATTS).flatMap((t) => city.list(t));
    if (!city.houses.length) return 'Antes hace falta una casa.';
    if (!city.houses.some(ok)) return 'La casa está averiada: tócala y repárala.';
    if (!gens.length) return 'Toca una casilla libre junto a la casa y elige el generador pequeño: el primero es gratis.';
    return gens.some(ok) ? `El generador está lejos de la casa: tócalo y muévelo más cerca. ${NEAR}` : 'El generador está averiado: tócalo y repáralo.';
  }
  function noAir({ city }) {
    const q = city.plant.quarters.filter((o) => o.homes).sort((a, b) => b.homes - a.homes || b.clean - b.dirt - a.clean + a.dirt)[0];
    if (!q) return 'Te faltan 2 viviendas en la misma manzana.';
    if (q.homes < 2) return `Falta otra vivienda en la manzana de una que ya tengas. ${NEAR}`;
    return q.smoke ? `A esas casas les llega más humo (${q.dirt}) del que se limpia (${q.clean}): pon algo verde ahí o al lado, o aleja lo naranja.` : 'Falta algo verde en esa manzana o en una de al lado, como un huerto.';
  }
  function noChain({ city }) {
    const n = city.plant.longest, sum = {}; for (const b of city.plant.list) sum[b.type] = (sum[b.type] || 0) + (b.big ? 3 : 1);
    if (Math.max(0, ...Object.values(sum)) >= 3) return `Tienes 3 iguales, pero alguna está lejos o averiada: tienen que ir en la misma manzana o en manzanas que se toquen. ${NEAR}`;
    return n > 1 ? 'Tu cadena más larga es de 2: añade otra máquina igual.' : 'Construye otra máquina igual que una que ya tengas, en su manzana o en una de al lado.';
  }
  function noBig({ city }) {
    const plant = city.plant, top = Math.max(0, ...plant.list.map((b) => plant.mates(b).length));
    return top >= 3 ? 'Toca una de las tres iguales y elige «Fundir 3 en una grande».' : top ? `Pon ${3 - top} más igual${top === 2 ? '' : 'es'} en la misma manzana. Mover es gratis. ${STREET}` : 'Hacen falta 3 máquinas iguales en la misma manzana.';
  }
  // el edificio que tiene que compartir manzana con dos viviendas
  const besides = (type, name, a) => ({ city }) => {
    const l = city.list(type), homes = city.houses;
    if (!l.length) return `Falta construir ${name}.`;
    if (!l.some(ok)) return `${name[0].toUpperCase() + name.slice(1)} está averiad${a}: hay que repararl${a}.`;
    if (homes.length < 2) return `Te falta${homes.length ? ' una vivienda' : 'n 2 viviendas'}.`;
    if (homes.some((b) => !ok(b) && l.some((o) => ok(o) && city.together(o, b)))) return 'Hay una vivienda averiada: hay que repararla.';
    return `Las viviendas tienen que estar en la misma manzana que ${name}. Puedes moverlas gratis. ${STREET}`;
  };
  const noPier = ({ city }) => (city.houses.length < 2 ? `Te falta${city.houses.length ? ' una vivienda' : 'n 2 viviendas'}.` : 'Las viviendas tienen que ir encima de un muelle. Puedes moverlas gratis.');
  function noService({ city }) {
    const l = city.d.buildings.filter((b) => R.BUILDINGS[b.type].service);
    if (l.some((b) => city.frozen(b))) return `Tienes servicios helados: ponlos en la manzana de una estufa. ${STREET}`;
    return l.some((b) => !ok(b)) ? 'Tienes servicios averiados: hay que repararlos.' : '';
  }
  // cuentan en cualquier ciudad, pero solo si funcionan
  const broken = (...types) => ({ save }) => (types.some((t) => R.listAll(save, t).some((b) => !ok(b))) ? 'Ya lo tienes, pero está averiado: hay que repararlo.' : '');

  // why: si se ha hecho a medias, qué falta. where: pantalla donde se hace. val/max: progreso que se enseña (opcional). el: lo que hay que descubrir
  // en la mesa: hasta entonces, la misión lleva al taller. El texto dice qué buscar, no con qué se hace
  // (salvo hasta el primer humano: la casa, el agua y el oxígeno, para que nadie se atasque al empezar).
  // Si falta por descubrir lo que pide, se puede dejar para luego y seguir con la siguiente. needs: lo que hace falta sin que sea
  // el objetivo (min: cuántos de la lista, 1 si no se dice). told: ya da la receta, no se deja. last: el final del juego, tampoco.
  R.MISSIONS = { piedra: [
    { id: 'grava', where: 'lluvia', text: 'Recoge 25 de grava en la lluvia', max: 25, val: (s) => s.made('grava') },
    // estas tres se hacen con el tutorial guiado (js/main.js)
    { id: 'f-bloque', told: true, where: 'taller', el: 'bloque', text: 'Tu primera casa, 1 de 3: en la mesa del taller, junta grava con grava', done: (s) => s.knows('bloque') },
    { id: 'f-acero', told: true, where: 'taller', el: 'acero', text: 'Tu primera casa, 2 de 3: en la mesa, junta hierro y níquel', done: (s) => s.knows('acero') },
    { id: 'casa', told: true, where: 'ciudad', el: 'vivienda', text: 'Tu primera casa, 3 de 3: junta acero y bloque en la mesa, y construye la vivienda en la ciudad', done: has('vivienda') },
    { id: 'm-luz', told: true, why: noLight, where: 'ciudad', text: 'Da luz a tu casa: pon un generador pequeño a su lado. Da 4 de energía, y la casa y cada máquina gastan 1', done: (s) => s.city.houses.some((b) => s.city.light(b) === 1) },
    { id: 'm-prensa', where: 'ciudad', text: 'Toca una casilla libre y construye una prensa: hará bloques sola', done: has('prensa') },
    { id: 'm-horno', where: 'ciudad', text: 'Construye un horno: hará acero', done: has('horno') },
    { id: 'f-agua', told: true, where: 'taller', el: 'aguaL', text: 'Haz agua en la mesa: junta hielo y gas', done: (s) => s.knows('aguaL') },
    { id: 'm-link', where: 'ciudad', text: 'Construye un fusor: da agua y aire. Con él, tu generador pequeño ya da todo lo que puede', done: has('fusor') },
    { id: 'f-aire', told: true, where: 'taller', el: 'oxigeno', text: 'Haz oxígeno en la mesa: junta agua y níquel para sacar una batería, y luego la batería con más agua', done: (s) => s.knows('oxigeno') },
    { id: 'humano', where: 'lluvia', text: 'Acaba una lluvia con casa, 2 agua y 1 oxígeno: llegará el primer humano', done: (s) => s.city.pop >= 1 },
    { id: 'huerto', where: 'ciudad', el: 'huerto', text: 'Descubre el huerto y constrúyelo: da agua y aire en cada lluvia, y limpia el humo de alrededor', done: has('huerto') },
    { id: 'm-air', why: noAir, where: 'ciudad', text: 'Pon 2 casas en la misma manzana, con algo verde cerca y sin humo: vendrá un humano más en cada lluvia', done: (s) => s.city.plant.fullCount >= 1 },
    { id: 'm-cable', why: noCurrent, where: 'ciudad', el: 'generador', text: 'Descubre el generador y constrúyelo: da 10 de energía. El cobre que pide sale de las rocas con vetas', done: (s) => s.city.plant.web.power.src.some((q) => q.b.type !== 'dinamo' && q.to.length) },
    { id: 'm-mural', where: 'ciudad', el: 'mural', text: 'Descubre el mural y constrúyelo: también atrae a un humano más en cada lluvia', done: has('mural') },
    { id: 'planta', where: 'ciudad', el: 'planta', text: 'Descubre la planta de atmósfera y constrúyela', done: has('planta') },
    { id: 'f-pieza', where: 'taller', el: 'cohete', text: 'Descubre un final dorado: es una pieza para el robot', done: (s) => Object.keys(R.PIECES).some((id) => s.knows(id)) },
    { id: 'm-chain', why: noChain, where: 'ciudad', text: 'Haz una cadena: 3 máquinas iguales en manzanas conectadas. Cada una de más les da un 10% a todas', max: 3, val: (s) => s.city.plant.longest },
    { id: 'm-land', where: 'ciudad', text: 'Amplía la ciudad: toca el terreno de fuera y cómpralo', done: (s) => s.city.d.land.length > R.landStart(s.city.id).length },
    { id: 'm-alloy', where: 'taller', el: 'armado', text: 'Descubre el hormigón armado en la mesa y haz 2', max: 2, val: (s) => s.made('armado') },
    { id: 'm-big', why: noBig, where: 'ciudad', text: 'Funde 3 máquinas iguales de una manzana en una fábrica grande', done: (s) => s.city.plant.list.some((b) => b.big) },
    { id: 'm-level', where: 'ciudad', text: 'Mejora una máquina a nivel 3: dará mucho más', done: (s) => s.city.plant.list.some((b) => s.city.plant.levels(b).some((l) => l >= 3)) },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera al 15%', max: 15, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: 'Que vivan 12 humanos en la ciudad', max: 12, val: (s) => s.city.pop },
  ], desierto: [
    { id: 'arena', where: 'lluvia', text: 'Recoge 40 de arena. Ojo: el viento arrastra los montones', max: 40, val: (s) => s.made('arena') },
    { id: 'vidrio', where: 'ciudad', el: 'vidrio', text: 'Descubre el vidrio, construye su horno y haz 4', max: 4, val: (s) => s.made('vidrio') },
    { id: 'cupula', where: 'ciudad', el: 'cupula', text: 'Descubre la cúpula y constrúyela: protege toda su manzana', done: has('cupula') },
    { id: 'abrigo', why: besides('cupula', 'la cúpula', 'a'), needs: ['cupula'], where: 'ciudad', text: 'Ten 2 viviendas en manzanas con cúpula', max: 2, val: (s) => s.city.houses.filter((b) => s.city.covered(b)).length },
    { id: 'huertos', why: noSun, where: 'ciudad', el: 'solar', text: 'Descubre la central solar y constrúyela: da 15 de energía sin humo. Las casas, las máquinas y los parques la gastan, como en Piedra', done: Object.assign((s) => sunny(s.city), { type: 'solar' }) },
    { id: 'm-pisos', where: 'ciudad', el: 'pisos', text: 'La arenisca con vetas suelta arcilla. Descubre los pisos y constrúyelos: caben 8 humanos', done: has('pisos') },
    { id: 'm-back', why: broken('estacion'), where: 'ciudad', el: 'estacion', text: 'Descubre la estación, vuelve a Piedra y constrúyela allí: te mandará bloques', done: (s) => !!(s.save.trains || {}).piedra || all('estacion')(s) },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera del desierto al 25%', max: 25, val: (s) => s.city.atm },
    { id: 'pop', needs: ['vidrio'], where: 'lluvia', text: 'Que vivan 12 humanos en el desierto', max: 12, val: (s) => s.city.pop },
  ], helada: [
    { id: 'carbon', where: 'lluvia', text: 'Recoge 40 de carbón. Ojo: con la ventisca el viento arrastra al robot', max: 40, val: (s) => s.made('carbon') },
    { id: 'calor', where: 'ciudad', el: 'calor', text: 'Descubre las pilas de calor, construye una caldera y haz 4', max: 4, val: (s) => s.made('calor') },
    { id: 'estufa', where: 'ciudad', el: 'estufa', text: 'Descubre la estufa y ponla en la manzana de lo que esté helado, que así no funciona', done: has('estufa') },
    { id: 'caliente', why: besides('estufa', 'la estufa', 'a'), needs: ['estufa'], where: 'ciudad', text: 'Ten 2 viviendas calientes, con una estufa en su manzana', max: 2, val: (s) => s.city.houses.filter((b) => s.city.works(b)).length },
    { id: 'servicio', why: noService, needs: ['estufa'], where: 'ciudad', text: 'Los humanos piden servicios: ten 2 en manzanas con estufa', max: 2, val: (s) => s.city.services },
    { id: 'm-drone', why: broken('drones'), where: 'ciudad', el: 'drones', text: 'Descubre los drones, construye su centro y dale una tarea', done: all('drones') },
    { id: 'm-laser', where: 'ciudad', el: 'laser', text: 'En el carbón hay diamantes. Descubre la torre láser y constrúyela: te ayudará en la lluvia', done: has('laser') },
    { id: 'm-work1', why: broken('reloj'), where: 'ciudad', el: 'reloj', text: 'Descubre la torre del reloj, vuelve a Piedra y levántala allí', done: all('reloj') },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera helada al 30%', max: 30, val: (s) => s.city.atm },
    { id: 'pop', needs: ['estufa'], where: 'lluvia', text: 'Que vivan 16 humanos en la ciudad helada', max: 16, val: (s) => s.city.pop },
  ], costa: [
    { id: 'sal', where: 'lluvia', text: 'Recoge 40 de sal. Con la marea alta vas más lento, pero nada aplasta', max: 40, val: (s) => s.made('sal') },
    { id: 'coral', where: 'ciudad', el: 'coral', text: 'Descubre el coral, construye un vivero y haz 4', max: 4, val: (s) => s.made('coral') },
    { id: 'muelle', where: 'ciudad', el: 'muelle', text: 'Descubre el muelle y construye 2 tocando el mar', max: 2, val: (s) => s.city.d.piers.length },
    { id: 'faro', where: 'ciudad', el: 'faro', text: 'Descubre el faro y constrúyelo: la marea ya no te frenará', done: has('faro') },
    { id: 'm-barco', where: 'ciudad', el: 'barco', text: 'Descubre el barco y ponlo en el mar, junto a la orilla: traerá coral', done: has('barco') },
    { id: 'puerto', why: noPier, needs: ['muelle'], where: 'ciudad', text: 'Ten 2 viviendas sobre muelles', max: 2, val: (s) => s.city.houses.filter((b) => s.city.pier(b.c, b.r)).length },
    { id: 'm-trains', why: broken('estacion'), where: 'ciudad', el: 'estacion', text: 'Ten 2 estaciones de tren en otras ciudades', max: 2, val: (s) => R.countAll(s.save, 'estacion') },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera de la costa al 35%', max: 35, val: (s) => s.city.atm },
    { id: 'pop', needs: ['coral'], where: 'lluvia', text: 'Que vivan 20 humanos en la costa', max: 20, val: (s) => s.city.pop },
  ], capital: [
    { id: 'chip', where: 'lluvia', text: 'Recoge 40 circuitos de los satélites viejos', max: 40, val: (s) => s.made('chip') },
    { id: 'nucleo', where: 'ciudad', el: 'nucleo', text: 'Descubre el núcleo, construye una ensambladora y haz 4', max: 4, val: (s) => s.made('nucleo') },
    { id: 'nave', where: 'ciudad', el: 'nave', text: 'Descubre la nave y constrúyela: las máquinas también necesitan casa', done: has('nave') },
    { id: 'amigo', where: 'lluvia', text: 'Convence a 3 centinelas de la guerra: dales con un tiro', max: 3, val: (s) => s.made('amigo') },
    { id: 'vecinos', why: besides('nave', 'la nave', 'a'), needs: ['nave'], where: 'ciudad', text: 'Ten 2 viviendas en la manzana de una nave: que se conozcan', max: 2, val: (s) => s.city.houses.filter((b) => s.city.mixed(b)).length },
    { id: 'm-mixta', where: 'ciudad', el: 'mixta', text: 'Descubre la torre mixta y constrúyela: humanos y máquinas en la misma casa', done: has('mixta') },
    { id: 'm-works', why: (s) => broken(...R.WORKS)(s), needs: ['reloj', 'acueducto', 'observatorio', 'puerto'], min: 2, where: 'ciudad', text: 'Levanta 2 grandes obras en las ciudades anteriores', max: 2, val: (s) => R.WORKS.reduce((n, w) => n + R.countAll(s.save, w), 0) },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera de la capital al 40%', max: 40, val: (s) => s.city.atm },
    { id: 'pop', needs: ['nave', 'mixta'], where: 'lluvia', text: 'Que vivan 16 humanos y 16 máquinas', max: 16, val: (s) => s.city.peace },
    { id: 'paz', last: true, where: 'ciudad', el: 'monumento', text: 'Descubre el monumento a la paz y constrúyelo', done: has('monumento') },
  ] };

  class Story {
    constructor(save, city) {
      this.save = save; this.city = city; city.story = this;
      const d = save.story && typeof save.story === 'object' ? save.story : (save.story = {});
      if (typeof d.step !== 'number') d.step = 0;
      if (!Array.isArray(d.later)) d.later = [];
      d.later = d.later.filter((id) => this.missions.some((m) => m.id === id));
      if (!d.made || typeof d.made !== 'object') d.made = {};
    }
    get d() { return this.save.story; }
    get missions() { return R.MISSIONS[this.city.id]; }
    get mission() { return this.missions[this.d.step] || null; }
    get finished() { return this.d.step >= this.missions.length; }
    // la primera lluvia es una lección; se repite hasta cumplir la primera misión
    get firstRain() { return this.city.id === 'piedra' && this.d.step === 0; }
    knows(id) { return R.knows(this.save, id); }
    made(k) { return this.d.made[k] || 0; }
    add(k, v) { this.d.made[k] = this.made(k) + v; }
    // past: las que ya estaban cumplidas cuando cambió el orden (js/migrate.js)
    isPast(m) { return !!this.d.past && this.d.past.includes(m.id); }
    isDone(m) { return this.isPast(m) || (m.done ? m.done(this) : m.val(this) >= m.max); }
    // ¿se puede dejar para luego? Solo si no se ha descubierto lo que hace falta
    canSkip(m = this.mission) {
      if (!m || m.told || m.last || this.isDone(m)) return false;
      return (!!m.el && !this.knows(m.el)) || (!!m.needs && m.needs.filter((id) => this.knows(id)).length < (m.min || 1));
    }
    // lo que le falta a la misión en curso, si hace falta explicarlo
    get why() { const m = this.mission; return m && !(m.el && !this.knows(m.el)) && !this.isDone(m) ? (m.why ? m.why(this) : this.short) : ''; }
    // lo que cuesta el edificio que pide la misión: las máquinas no lo gastan (js/plant.js)
    get wants() { const m = this.mission, t = m && m.done && m.done.type; return t && this.city.known(t) && !this.isDone(m) ? this.city.cost(t) : {}; }
    get short() {
      const l = Object.entries(this.wants).map(([k, v]) => [k, v - (this.save.stock[k] || 0)]).filter(([, v]) => v > 0).map(([k, v]) => `${v}\u00a0${(R.MAT_INFO[k] || R.ALLOYS[k]).name.toLowerCase()}`);
      return l.length ? `Falta: ${l.join(', ')}.${this.city.plant.list.length ? ' Tus máquinas no gastarán lo que pide.' : ''}` : '';
    }
    skip() { if (!this.canSkip()) return false; this.d.later.push(this.mission.id); this.d.step++; return true; }
    // las que se dejaron para luego: siguen pendientes y se cumplen solas en cuanto se hace lo que piden
    get later() { return this.d.later.map((id) => this.missions.find((m) => m.id === id)); }
    // avanza todo lo que se pueda y devuelve las misiones recién cumplidas
    check() {
      const out = [];
      while (this.mission && this.isDone(this.mission)) { if (!this.isPast(this.mission)) out.push(this.mission); this.d.step++; }
      for (const m of this.later) if (this.isDone(m)) { out.push(m); this.d.later.splice(this.d.later.indexOf(m.id), 1); }
      return out;
    }
  }
  R.Story = Story;
})();
