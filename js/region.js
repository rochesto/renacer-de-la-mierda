// LA REGIÓN (prueba, save.map): lo que une las cinco ciudades de la fábrica.
// Terreno que se compra, aleaciones, trenes entre ciudades, grandes obras y drones.
(function () {
  const R = (window.R = window.R || {});

  // ---------- más máquinas: una por ciudad ----------
  Object.assign(R.BUILDINGS, {
    vidrio: { machine: true, needs: 'desierto', name: 'Horno de vidrio', short: 'Vidriera', cost: { bloque: 4, acero: 2 }, desc: 'Hace vidrio con arena. No echa humo.' },
    caldera: { machine: true, smoke: true, needs: 'helada', name: 'Caldera', short: 'Caldera', cost: { bloque: 4, acero: 2 }, desc: 'Hace calor con carbón.' },
    vivero: { machine: true, green: true, needs: 'costa', name: 'Vivero de coral', short: 'Vivero', cost: { bloque: 4, acero: 2 }, desc: 'Hace coral con sal y agua. Limpia el humo, como un huerto.' },
    ensambla: { machine: true, needs: 'capital', name: 'Ensambladora', short: 'Ensambladora', cost: { bloque: 4, acero: 3 }, desc: 'Hace núcleos con circuitos. No echa humo.' },
    drones: { special: true, max: 3, roam: true, name: 'Centro de drones', short: 'Drones', cost: { acero: 2, bateria: 2 }, desc: 'Un dron hace por ti la tarea que elijas al acabar cada lluvia. Te sigue a todas las ciudades. Máximo 3.' },
    estacion: { special: true, max: 1, next: true, name: 'Estación de tren', short: 'Estación', cost: { armado: 4 }, at: { piedra: { blindado: 2 }, desierto: { termo: 2 }, helada: { nacar: 2 }, costa: { vivo: 2 } }, desc: 'Cuando estés en otra ciudad, esta te mandará su producto después de cada lluvia.' },
    reloj: { special: true, max: 1, only: 'piedra', needs: 'helada', name: 'Torre del reloj', short: 'Reloj', cost: { blindado: 4, termo: 4 }, desc: 'Gran obra. En todas las ciudades puede llegar un humano más por lluvia.' },
    acueducto: { special: true, max: 1, only: 'desierto', needs: 'costa', name: 'Acueducto', short: 'Acueducto', cost: { termo: 4, nacar: 4 }, desc: 'Gran obra. +3 agua y +2 oxígeno por lluvia en todas las ciudades.' },
    observatorio: { special: true, max: 1, only: 'helada', needs: 'capital', name: 'Observatorio', short: 'Observatorio', cost: { nacar: 4, vivo: 4 }, desc: 'Gran obra. La cámara lenta dura un 15% más en todas las lluvias.' },
    puerto: { special: true, max: 1, only: 'costa', needs: 'capital', name: 'Gran puerto', short: 'Puerto', cost: { armado: 6, vivo: 4 }, desc: 'Gran obra. Los trenes traen la mitad más.' },
  });
  for (const k in R.BUILDINGS) if (R.BUILDINGS[k].special) R.BUILDINGS[k].map = true;
  R.WORKS = ['reloj', 'acueducto', 'observatorio', 'puerto'];
  R.LINKS.push(
    { from: 'horno', to: 'vidrio', item: 'calor', save: { arena: 1 }, text: 'el calor del horno ahorra 1 arena al horno de vidrio' },
    { from: 'prensa', to: 'vidrio', item: 'arena', save: { arena: 1 }, text: 'la prensa muele: el horno de vidrio ahorra 1 arena' },
    { from: 'electro', to: 'caldera', item: 'oxigeno', save: { carbon: 1 }, text: 'con oxígeno, la caldera ahorra 1 carbón' },
    { from: 'vidrio', to: 'caldera', item: 'vidrio', save: { carbon: 1 }, text: 'el vidrio guarda el calor: la caldera ahorra 1 carbón' },
    { from: 'fusor', to: 'vivero', item: 'aguaL', save: { aguaL: 2 }, text: 'el fusor pone el agua del vivero' },
    { from: 'caldera', to: 'vivero', item: 'calor', save: { sal: 1 }, text: 'agua templada: el vivero ahorra 1 sal' },
    { from: 'horno', to: 'ensambla', item: 'acero', save: { chip: 1 }, text: 'con acero fresco, la ensambladora ahorra 1 circuito' },
    { from: 'electro', to: 'ensambla', item: 'oxigeno', save: { chip: 1 }, text: 'con aire limpio, la ensambladora ahorra 1 circuito' },
  );

  // ---------- aleaciones: se descubren en la mesa juntando un producto con otra cosa ----------
  R.FUSE_COST = 4; R.FUSE_GIVES = 2; // 4 + 4 dan 2
  R.ALLOYS = {
    armado: { name: 'Hormigón armado', short: 'Armado', color: '#c8a878', mix: ['acero', 'bloque'], use: 'terreno, nivel 3 y estaciones',
      hint: { bloque: 'Los bloques se agrietan: por dentro les vendría bien algo que no se doble.', acero: 'Unas varillas de acero sujetarían algo de piedra.' } },
    bateria: { name: 'Baterías', short: 'Baterías', color: '#ffd24d', mix: ['aguaL', 'niquel'], use: 'drones',
      hint: { aguaL: 'El agua conduce la corriente: falta un metal dorado.', niquel: 'El níquel guardaría energía dentro de un líquido.' } },
    blindado: { name: 'Cristal blindado', short: 'Blindado', color: '#9ce8ff', from: 'desierto', mix: ['acero', 'vidrio'], use: 'la estación de Piedra y el reloj',
      hint: { vidrio: 'El vidrio se rompe: un marco de metal fuerte lo protegería.', acero: 'Con acero se podría enmarcar algo transparente.' } },
    termo: { name: 'Placa térmica', short: 'Térmica', color: '#ff9c50', from: 'helada', mix: ['bloque', 'calor'], use: 'la estación del desierto, el reloj y el acueducto',
      hint: { calor: 'El calor se escapa: habría que encerrarlo en piedra.', bloque: 'Un bloque caliente tardaría mucho en enfriarse.' } },
    nacar: { name: 'Nácar', short: 'Nácar', color: '#ffb8d8', from: 'costa', mix: ['coral', 'vidrio'], use: 'la estación helada, el acueducto y el observatorio',
      hint: { coral: 'El coral brillaría con algo transparente encima.', vidrio: 'El vidrio, con algo del mar, cambiaría de color.' } },
    vivo: { name: 'Circuito vivo', short: 'Vivo', color: '#7cffb0', from: 'capital', mix: ['aguaL', 'nucleo'], use: 'la estación de la costa, el observatorio y el puerto',
      hint: { nucleo: 'Los núcleos piensan solos: para estar vivos les falta lo mismo que a las plantas.', aguaL: 'El agua da vida: con algo que piense, despertaría.' } },
  };
  for (const [k, a] of Object.entries(R.ALLOYS)) R.MAT_INFO[k] = { name: a.name, short: a.short, color: a.color };

  // cuántos edificios de un tipo hay en todas las ciudades
  R.listAll = (save, type) => [save.city].concat(Object.values(save.cities || {}).map((c) => c.city)).flatMap((c) => ((c && c.buildings) || []).filter((b) => b.type === type));
  R.countAll = (save, type) => R.listAll(save, type).filter((b) => b.state === 'ok').length;

  // ---------- terreno: parcelas de 2 × 2 ----------
  const P = 2, SIDE = 5;
  const id = (a, b) => a + ',' + b;
  const LATER = ['blindado', 'termo', 'nacar', 'vivo'];
  // se empieza con una cruz de 20 casillas; en la costa, con más, porque una parte es mar
  R.landStart = (city) => { const l = []; for (let a = 1; a < 4; a++) for (let b = 1; b < 4; b++) if (city === 'costa' || a === 2 || b === 2) l.push(id(a, b)); return l; };

  // ---------- drones ----------
  R.TASKS = {
    recoger: { name: 'Recoger', desc: 'trae 10 de lo que menos tienes de esta ciudad' },
    reparar: { name: 'Reparar', desc: 'arregla las averías, pagando el material' },
    fusionar: { name: 'Fusionar', desc: 'mantiene 6 de cada aleación que conozcas y gasta 3 y 3 en vez de 4 y 4. Solo usa lo que pase de 12' },
    mezclar: { name: 'Mezclar', desc: 'rehace tu última pieza cuando se acaba' },
  };
  const RAW = { rock: 'grava', metal: ['hierro', 'niquel'], ice: 'agua', gas: 'gas', sand: 'arena', coal: 'carbon', salt: 'sal', sat: 'chip' };
  // producto que manda cada ciudad en tren y máquinas que lo hacen
  R.TRAINS = { piedra: ['bloque', ['prensa', 'hormigonera']], desierto: ['vidrio', ['vidrio']], helada: ['calor', ['caldera']], costa: ['coral', ['vivero']] };

  Object.defineProperties(R.Plant.prototype, Object.getOwnPropertyDescriptors({
    parcel(c, r) { return [Math.floor(c / P), Math.floor(r / P)]; },
    owns(c, r) { return this.city.sea(c, r) || this.city.pier(c, r) || this.city.d.land.includes(id(...this.parcel(c, r))); },
    tilesOf(a, b) { const l = []; for (let i = 0; i < P; i++) for (let j = 0; j < P; j++) l.push([a * P + i, b * P + j]); return l; },
    canClear(a, b) {
      if (a < 0 || b < 0 || a >= SIDE || b >= SIDE || this.city.d.land.includes(id(a, b))) return false;
      if (this.tilesOf(a, b).every(([c, r]) => this.city.sea(c, r))) return false;
      return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => this.city.d.land.includes(id(a + x, b + y)));
    },
    // las esquinas piden aleaciones de ciudades más avanzadas: hay que volver a por ellas
    landLater(a, b) {
      const corner = [[0, 0], [4, 0], [0, 4], [4, 4]].findIndex(([x, y]) => x === a && y === b);
      if (corner < 0) return null;
      return LATER.slice(Object.keys(R.CITIES).indexOf(this.city.id))[corner] || null;
    },
    landCost(a, b) {
      const k = Math.max(0, this.city.d.land.length - R.landStart(this.city.id).length), out = { bloque: Math.min(16, 5 + k), armado: 1 + Math.floor(k / 3) }, m = this.landLater(a, b);
      if (!k) delete out.armado; // el primero es fácil
      if (m) out[m] = 2;
      return out;
    },
    clear(a, b) {
      const cost = this.landCost(a, b);
      if (!this.canClear(a, b) || !this.city.canPay(cost)) return false;
      this.city.pay(cost); this.city.d.land.push(id(a, b)); this.city.version++;
      return true;
    },

    // lo que mandará esta ciudad en tren cuando te vayas: cuenta el nivel de sus máquinas y sus hogares completos
    get cargo() {
      const t = R.TRAINS[this.city.id];
      if (!t || !this.city.working('estacion')) return null;
      const n = 3 + this.list.filter((b) => this.ok(b) && t[1].includes(b.type)).reduce((q, b) => q + (b.lvl || 1), 0) + Math.min(3, this.homes.filter((b) => this.complete(b)).length);
      return [t[0], Math.min(12, n)];
    },
    leave() { this.save.trains = this.save.trains || {}; const c = this.cargo; if (c) this.save.trains[this.city.id] = c; else delete this.save.trains[this.city.id]; },
    // lo que se enseña en el almacén de la ciudad: lo que cae aquí, lo básico, lo de aquí y las aleaciones
    useful() {
      const raw = this.city.def.meteors.flatMap(([t]) => RAW[t] || []), own = { desierto: ['vidrio'], helada: ['calor'], costa: ['coral'], capital: ['vidrio', 'calor', 'coral', 'nucleo'] }[this.city.id] || [];
      return [...new Set(raw.concat('bloque', 'acero', 'aguaL', 'oxigeno', own, Object.keys(R.ALLOYS)))];
    },
    get arriving() {
      const out = {}, k = R.countAll(this.save, 'puerto') ? 1.5 : 1;
      for (const [from, c] of Object.entries(this.save.trains || {})) if (from !== this.city.id && c) out[c[0]] = (out[c[0]] || 0) + Math.round(c[1] * k);
      return out;
    },

    // al acabar cada lluvia, antes de que lleguen los humanos
    region(rep) {
      const s = this.save.stock;
      rep.trains = this.arriving; rep.drones = [];
      for (const [k, v] of Object.entries(rep.trains)) this.add(k, v);
      if (R.countAll(this.save, 'acueducto')) { rep.agua += 3; rep.oxigeno += 2; }
      for (const b of R.listAll(this.save, 'drones')) if (b.state === 'ok') { const t = this.task(b); if (t) rep.drones.push(t); }
    },
    task(b) {
      const s = this.save.stock, kind = R.TASKS[b.task] ? b.task : 'recoger';
      if (kind === 'recoger') {
        const raw = this.city.def.meteors.flatMap(([t]) => RAW[t] || []), k = raw.sort((a, c) => s[a] - s[c])[0];
        this.add(k, 10); return `+10 ${R.MAT_INFO[k].name.toLowerCase()}`;
      }
      if (kind === 'reparar') { const n = this.city.d.buildings.filter((o) => o.state !== 'ok' && this.city.repair(o)).length; return n ? `${n} reparado${n > 1 ? 's' : ''}` : ''; }
      const mix = new R.Mix(this.save);
      if (kind === 'fusionar') {
        const done = [];
        for (const k of mix.d.alloys) if (s[k] < 6 && R.ALLOYS[k].mix.every((m) => s[m] >= 12)) { mix.mix(...R.ALLOYS[k].mix); for (const m of R.ALLOYS[k].mix) s[m]++; this.count(k, R.FUSE_GIVES); done.push(R.ALLOYS[k].name.toLowerCase()); }
        return done.length ? 'fusión de ' + done.join(' y ') : '';
      }
      const p = mix.d.last;
      if (!p || mix.count(p) || !R.PIECES[p] || !mix.canMix(...R.PIECES[p].mix)) return '';
      mix.mix(...R.PIECES[p].mix); return 'otra pieza: ' + R.PIECES[p].name;
    },
    count(k, v) { if (this.onMade) this.onMade(k, v); },
  }));

  // ---------- misiones y novedades de cada ciudad con la fábrica dentro ----------
  const has = (t) => (s) => s.city.list(t).length >= 1;
  const M = R.MISSIONS, over = (list, map) => list.map((m) => Object.assign({}, m, map[m.id] ? { text: map[m.id] } : {}, m.where === 'taller' ? { where: 'ciudad' } : {}));
  const all = (t) => (s) => R.countAll(s.save, t) >= 1;
  const land = { id: 'm-land', where: 'ciudad', text: 'Amplía la ciudad: toca el terreno de fuera y cómpralo', done: (s) => s.city.d.land.length > R.landStart(s.city.id).length };
  const put = (list, at, ...m) => { list.splice(list.findIndex((q) => q.id === at), 0, ...m); return list; };
  put(M.mapa, 'm-level', land, { id: 'm-alloy', where: 'taller', text: 'En la mesa del taller, junta bloques y acero: sacarás hormigón armado', max: 2, val: (s) => s.made('armado') });
  R.MISSIONS_MAP = {
    piedra: M.mapa,
    desierto: put(over(M.desierto, { vidrio: 'Construye un horno de vidrio y haz 4 de vidrio' }), 'atm',
      { id: 'm-back', where: 'ciudad', text: 'Descubre el cristal blindado, vuelve a Piedra y construye allí su estación: te mandará bloques', done: (s) => !!(s.save.trains || {}).piedra || all('estacion')(s) }),
    helada: put(over(M.helada, { calor: 'Construye una caldera y haz 4 de calor' }), 'atm',
      { id: 'm-drone', where: 'ciudad', text: 'Construye un centro de drones y dale una tarea', done: all('drones') },
      { id: 'm-work1', where: 'ciudad', text: 'Con placas térmicas, vuelve a Piedra y levanta la torre del reloj', done: all('reloj') }),
    costa: put(over(M.costa, { coral: 'Construye un vivero y haz 4 de coral' }), 'atm',
      { id: 'm-trains', where: 'ciudad', text: 'Ten 2 estaciones de tren en otras ciudades', max: 2, val: (s) => R.countAll(s.save, 'estacion') }),
    capital: put(over(M.capital, { nucleo: 'Construye una ensambladora y haz 4 núcleos' }), 'atm',
      { id: 'm-works', where: 'ciudad', text: 'Levanta 2 grandes obras en las ciudades anteriores', max: 2, val: (s) => R.WORKS.reduce((n, w) => n + R.countAll(s.save, w), 0) }),
  };
  R.NEWS.mapa.push(['bld:planta', 'Terreno', 'La ciudad crece: toca el terreno de fuera para comprarlo. Acerca y aleja con dos dedos o con los botones, y arrastra para moverte.']);
  R.NEWS_MAP = {
    desierto: [['bld:vidrio', 'Horno de vidrio', 'Aquí también se construye en el mapa. El calor de un horno al lado le ahorra arena.'],
      ['bld:estacion', 'Vuelve a Piedra', 'Con aleaciones de esta ciudad se abren cosas en la anterior: la estación te mandará bloques en cada lluvia.']],
    helada: [['bld:caldera', 'Caldera', 'Hace calor con carbón y echa humo. Las máquinas, los drones y las estaciones no se hielan.'], ['bld:reloj', 'Grandes obras', 'En las ciudades anteriores puedes levantar una obra que ayuda en todas.']],
    costa: [['bld:vivero', 'Vivero', 'Hace coral y además limpia el humo de las casas de al lado.']],
    capital: [['bld:ensambla', 'Ensambladora', 'Hace núcleos. Con un horno y un electrolizador al lado gasta la mitad.'],
      ['bld:estacion', 'Algo de cada ciudad', 'El monumento pide vidrio, calor y coral. Si te faltan, pon estaciones en esas ciudades o vuelve y juega allí una lluvia.']],
  };
})();
