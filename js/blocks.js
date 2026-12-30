// LAS MANZANAS: la única regla de la ciudad.
// El terreno va en manzanas de 2 × 2 con calles entre ellas. Lo que comparte manzana trabaja junto; lo de fuera no cuenta.
// Cada edificio tiene un color, que dice para qué sirve. Todos distintos o todos iguales: las dos cosas dan premio.
(function () {
  const R = (window.R = window.R || {});

  R.KINDS = {
    casa: { name: 'Casas', color: '#ffcf3a', lack: 'una casa', does: 'Donde se duerme. Con gente dentro, echan una mano a las máquinas de su manzana.' },
    trabajo: { name: 'Trabajo', color: '#ff8a4c', lack: 'trabajo', does: 'Hace material con lo que recoges. Echa humo a las casas de su manzana.' },
    vida: { name: 'Vida', color: '#3ccf8e', lack: 'vida', does: 'Agua, aire y abrigo. Limpia el humo de su manzana.' },
    barrio: { name: 'Barrio', color: '#b58cff', lack: 'barrio', does: 'Lo que hace que la gente quiera venir.' },
  };
  const KEYS = Object.keys(R.KINDS);

  // de qué color es cada edificio y, en pocas palabras, qué da. {x} es el dibujo de un material; {h}, un humano; {m}, una máquina
  const OF = {
    casa: { vivienda: 'Duermen 4{h}', pisos: 'Duermen 8{h}', nave: 'Duermen 4{m}', mixta: 'Duermen 4{h} y 4{m}' },
    trabajo: { prensa: '', horno: '', hormigonera: '', vidrio: '', caldera: '', ensambla: '', dinamo: '', central: '', generador: '+50% a las máquinas de su manzana', reactor: '+50% a todas las máquinas', solar: '+20% a todas las máquinas', drones: 'Hace una tarea en cada lluvia', estacion: 'Manda material a otras ciudades', barco: '+2{coral} y +4{sal} por lluvia' },
    vida: { fusor: '', electro: '', vivero: '', huerto: '+2{aguaL} y +1{oxigeno} por lluvia', invernadero: '+4{aguaL} y +2{oxigeno} por lluvia', molino: '+3{aguaL} por lluvia, 6 con viento', jardin: '+2{oxigeno} y +1% de aire por lluvia', depuradora: '+5{aguaL} por lluvia', planta: '+1% de aire, y otro por cada 2{gas}', cupula: 'Protege su manzana', estufa: 'Calienta su manzana', acueducto: '+3{aguaL} y +2{oxigeno} en todas partes' },
    barrio: { mural: '+1{h} por lluvia', escuela: '1 servicio y +10% a las máquinas', mercado: '1 servicio y cambia lo que sobra', bomberos: '1 servicio y repara una avería', faro: '1 servicio y guía con marea alta', plaza: '2 servicios', farolas: '1 servicio', termas: '2 servicios', acuario: '1 servicio y +3{oxigeno} por lluvia', teatro: '3 servicios', hospital: '2 servicios y cura antes al robot', laser: 'Rompe meteoritos grandes', monumento: 'Aquí se firma la paz', reloj: '+1{h} por lluvia en todas partes', observatorio: '+15% de cámara lenta', puerto: 'Los trenes traen la mitad más' },
  };
  for (const kind of KEYS) for (const [id, gist] of Object.entries(OF[kind])) Object.assign(R.BUILDINGS[id], { kind, gist });
  R.BUILDINGS.muelle.gist = 'Una casilla más de tierra';
  const kindOf = (b) => R.BUILDINGS[b.type].kind;

  // cuatro del mismo color hacen un distrito
  R.DISTRICTS = {
    casa: { name: 'Vecindario', text: 'cabe uno más en cada casa' },
    trabajo: { name: 'Polígono', text: 'sus máquinas dan un 50% más' },
    vida: { name: 'Pulmón verde', text: '+2 agua, +2 oxígeno y +2% de atmósfera por lluvia' },
    barrio: { name: 'Centro', text: 'vienen 2 humanos más por lluvia' },
  };
  const GREEN = { agua: 2, oxigeno: 2, atm: 2 }, CENTER = 2;
  // producto de más de una máquina. Se suman: con +50%, saca 1 de más cada 2 trabajos
  const HANDS = 0.5, POWER = 0.5, LEVEL = [0, 0, 1 / 3, 2 / 3], ENGINEER = 0.02, ENGINEER_MAX = 0.5, SCHOOL = 0.1, SCHOOL_MAX = 0.5, REACTOR = 0.5, SOLAR = 0.2;
  const s = (n) => (n === 1 ? '' : 's'), people = (n) => `${n} humano${s(n)}`;

  Object.defineProperties(R.Plant.prototype, Object.getOwnPropertyDescriptors({
    inBlock(a, b) { return this.city.d.buildings.filter((o) => { const [x, y] = this.parcel(o.c, o.r); return x === a && y === b; }); },
    // el color del distrito, si las cuatro casillas son del mismo. Lo averiado o helado no cuenta
    district(a, b) {
      const on = this.inBlock(a, b);
      return on.length === 4 && on.every((o) => this.city.works(o) && kindOf(o) === kindOf(on[0])) ? kindOf(on[0]) : null;
    },
    // todo lo que pasa en una manzana
    quarter(a, b) {
      const city = this.city, list = this.inBlock(a, b), on = list.filter((o) => city.works(o));
      const kinds = KEYS.filter((k) => on.some((o) => kindOf(o) === k)), has = (k) => kinds.includes(k);
      const full = kinds.length === 4, same = this.district(a, b), smoke = has('casa') && has('trabajo') && !has('vida');
      return {
        a, b, list, on, kinds, full, same, smoke, lack: KEYS.filter((k) => !has(k)),
        hands: on.some((o) => city.occupied(o) || (R.BUILDINGS[o.type].robots > 0 && city.machines > 0)),
        power: on.some((o) => o.type === 'generador'),
        humans: (full ? 1 : 0) - (smoke ? 1 : 0) + (same === 'barrio' ? CENTER : 0),
      };
    },
    quarterOf(b) { return this.quarter(...this.parcel(b.c, b.r)); },
    get quarters() {
      const seen = new Map();
      for (const b of this.city.d.buildings) { const [x, y] = this.parcel(b.c, b.r); seen.set(x + ',' + y, [x, y]); }
      return [...seen.values()].map(([x, y]) => this.quarter(x, y));
    },
    get fullCount() { return this.quarters.filter((q) => q.full).length; }, // manzanas con los cuatro colores
    get districts() { return this.quarters.filter((q) => q.same); },
    // humanos de más o de menos en cada lluvia por cómo están las manzanas
    get appeal() { return this.quarters.reduce((n, q) => n + q.humans, 0); },
    // lo que dan los pulmones verdes en cada lluvia
    get green() { const n = this.districts.filter((q) => q.same === 'vida').length; return { agua: n * GREEN.agua, oxigeno: n * GREEN.oxigeno, atm: n * GREEN.atm }; },

    // de dónde sale el producto de más de una máquina: [qué, cuánto, color]
    extras(b) {
      const city = this.city, q = this.quarterOf(b), out = [], add = (on, name, v, kind) => { if (on && v > 0) out.push([name, v, kind]); };
      add(q.hands, 'manos', HANDS, 'casa');
      add(q.power, 'generador', POWER, 'trabajo');
      add(q.same === 'trabajo', 'polígono', HANDS, 'trabajo');
      add(true, `nivel ${b.lvl || 1}`, LEVEL[b.lvl || 1]);
      add(true, 'ingenieros', Math.min(ENGINEER_MAX, ENGINEER * (city.d.humans.ingeniero + city.others('ingeniero'))));
      add(true, 'escuela', Math.min(SCHOOL_MAX, SCHOOL * city.working('escuela')), 'barrio');
      add(city.working('reactor'), 'reactor', REACTOR, 'trabajo');
      add(true, 'central solar', SOLAR * city.working('solar'), 'trabajo');
      return out;
    },
    bonus(b) { return this.extras(b).reduce((n, e) => n + e[1], 0); },

    // qué pasaría al poner esto aquí: [bien, mal]. from: el edificio que se está moviendo
    preview(type, c, r) {
      const b = { type, c, r, state: 'ok' }, d = R.BUILDINGS[type], at = this.parcel(c, r), l = this.city.d.buildings, good = [], bad = [];
      if (!d.kind) return [good, bad];
      const was = this.quarter(...at), cold = was.list.filter((o) => this.city.frozen(o)).length;
      l.push(b); const now = this.quarter(...at), frozen = this.city.frozen(b); l.pop();
      const machines = now.on.filter((o) => R.BUILDINGS[o.type].machine).length;
      if (frozen) return [good, ['Se helará: pon antes una estufa']];
      if (now.full && !was.full) good.push('¡Los 4 colores! +1 humano');
      if (now.same) good.push(`${R.DISTRICTS[now.same].name}: ${R.DISTRICTS[now.same].text}`);
      if (was.smoke && !now.smoke) good.push('Limpia el humo: +1 humano');
      if (now.smoke && !was.smoke) bad.push('Humo en las casas: −1 humano');
      if (type === 'generador' && machines) good.push(`+50% a ${machines} máquina${s(machines)}`);
      if (d.machine && now.hands) good.push('Con manos: +50%');
      if (d.machine && now.power) good.push('Con generador: +50%');
      if (d.beds && machines && !was.hands) good.push(`Manos para ${machines} máquina${s(machines)}`);
      if (type === 'estufa' && cold) good.push(`Deshiela ${cold}`);
      if (type === 'cupula' && was.list.length) good.push(`Protege ${was.list.length}`);
      return [good, bad];
    },

    // un consejo para la casilla que más falta hace: { text, c, r, kind }
    advice() {
      const city = this.city, empty = (q) => this.tilesOf(q.a, q.b).find(([c, r]) => this.owns(c, r) && !city.sea(c, r) && !city.at(c, r));
      const tip = (q, text, kind) => { const t = empty(q); return t && { text, kind, c: t[0], r: t[1] }; };
      const can = (kind) => Object.entries(R.BUILDINGS).some(([id, d]) => d.kind === kind && city.unlocked(id) && !city.full(id));
      const broken = city.d.buildings.find((b) => b.state !== 'ok' && city.canPay(city.repairCost(b)));
      if (broken) return { text: `Hay averías (${R.BUILDINGS[broken.type].short.toLowerCase()}): mientras no se repare, no cuenta en su manzana`, c: broken.c, r: broken.r };
      const cold = city.d.buildings.find((b) => city.frozen(b));
      if (cold && can('vida')) return { text: 'Aquí hay algo helado: esta manzana necesita una estufa', kind: 'vida', c: cold.c, r: cold.r };
      const qs = this.quarters;
      for (const q of qs) if (q.smoke && can('vida')) { const t = tip(q, 'Hay humo en las casas de esta manzana: ponles algo de vida', 'vida'); if (t) return t; }
      const ices = (q, k) => city.def.cold && (k === 'casa' || k === 'barrio') && !city.warm(2 * q.a, 2 * q.b); // ahí se helaría
      for (const q of qs) if (q.lack.length === 1 && can(q.lack[0]) && !ices(q, q.lack[0])) { const t = tip(q, `A esta manzana solo le falta ${R.KINDS[q.lack[0]].lack}`, q.lack[0]); if (t) return t; }
      // lo que frena la llegada de gente, donde mejor caiga
      const f = city.forecast(), low = f.low, bots = f.bots < f.free, all = []; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) all.push(this.quarter(a, b));
      const text = { casa: bots ? 'Solo vienen humanos si hay más máquinas que ellos: aquí iría bien una nave' : 'Falta sitio para más gente: aquí iría bien una casa', vida: 'Falta agua o aire: aquí iría bien algo de vida', barrio: 'Para que venga más gente, aquí iría bien algo de barrio' };
      if (can(low)) for (const q of all.filter((o) => o.lack.includes(low) && !ices(o, low)).sort((x, y) => y.kinds.length - x.kinds.length)) { const t = tip(q, text[low], low); if (t) return t; }
      return null;
    },
  }));
  R.people = people;
})();
