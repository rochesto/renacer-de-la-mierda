// FÁBRICA EN LA CIUDAD (prueba, save.map): las máquinas son edificios del mapa y trabajan solas.
// Importa dónde van: las vecinas se ayudan, las casas ponen trabajadores y el humo molesta.
(function () {
  const R = (window.R = window.R || {});

  const LIMITS = [5, 10, 20, 40, 0]; // cuánto producto se quiere tener; 0: sin límite
  const SPARE = 6, SPARE_WATER = 4;  // lo recogido y el agua que no se tocan
  const WORKERS = 1 / 2, BIG = 1 / 3; // producto extra por trabajo: con vecinos humanos y en el nivel 3
  const HOMES_MAX = 3;               // hogares completos que cuentan
  const FAST = 2;                    // velocidad desde el nivel 2
  R.PLANT_LEVELS = [null, null, { bloque: 6 }, { bloque: 8, armado: 2 }];

  Object.assign(R.BUILDINGS, {
    prensa: { machine: true, smoke: true, name: 'Prensa', short: 'Prensa', cost: { grava: 10 }, desc: 'Hace bloques de piedra.' },
    horno: { machine: true, smoke: true, name: 'Horno', short: 'Horno', cost: { grava: 12, hierro: 4 }, desc: 'Hace acero.' },
    fusor: { machine: true, name: 'Fusor de hielo', short: 'Fusor', cost: { bloque: 3, hierro: 3 }, desc: 'Hace agua y oxígeno. No echa humo.' },
    hormigonera: { machine: true, smoke: true, name: 'Hormigonera', short: 'Hormigonera', pop: 3, cost: { bloque: 4, acero: 2 }, desc: 'Hace el doble de bloques.' },
    electro: { machine: true, name: 'Electrolizador', short: 'Electroliz.', pop: 6, cost: { bloque: 4, acero: 2 }, desc: 'Saca mucho oxígeno del agua. No echa humo.' },
  });
  // de quién a quién: qué pasa y cuánto ahorra. Solo cuenta si están pegadas por un lado
  R.LINKS = [
    { from: 'horno', to: 'fusor', item: 'acero', save: { agua: 2 }, text: 'el calor del horno ahorra 2 hielo al fusor' },
    { from: 'fusor', to: 'hormigonera', item: 'aguaL', save: { aguaL: 1 }, text: 'el fusor pone el agua de la hormigonera' },
    { from: 'prensa', to: 'hormigonera', item: 'grava', save: { grava: 2 }, text: 'la prensa muele: la hormigonera ahorra 2 grava' },
    { from: 'fusor', to: 'electro', item: 'aguaL', save: { aguaL: 1 }, text: 'el fusor pone 1 agua al electrolizador' },
    { from: 'electro', to: 'horno', item: 'oxigeno', save: { hierro: 1, niquel: 1 }, text: 'con oxígeno, el horno ahorra 1 hierro y 1 níquel' },
    { from: 'fusor', to: 'huerto', item: 'aguaL', text: 'el fusor riega: +1 oxígeno por lluvia' },
    { from: 'electro', to: 'planta', item: 'oxigeno', text: 'con oxígeno, la planta da +2% por lluvia' },
  ];
  const machine = (id) => R.MACHINES.find((m) => m.id === id);
  const near = (a, b) => Math.abs(a.c - b.c) + Math.abs(a.r - b.r) === 1;

  class Plant {
    constructor(save, city) {
      this.save = save; this.city = city;
      city.plant = this;
      if (!save.plant || typeof save.plant !== 'object') save.plant = {};
      for (const m of R.MACHINES) if (!LIMITS.includes(save.plant[m.id])) save.plant[m.id] = 20;
      this.produced = {};
    }
    get list() { return this.city.d.buildings.filter((b) => R.BUILDINGS[b.type].machine); }
    ok(b) { return b.state === 'ok'; }
    around(b) { return this.city.d.buildings.filter((o) => o !== b && near(o, b) && this.ok(o)); }
    // ayudas que recibe un edificio (una de cada clase como mucho)
    helps(b) {
      const n = this.around(b);
      return R.LINKS.filter((l) => l.to === b.type && n.some((o) => o.type === l.from)).map((l) => ({ l, from: n.find((o) => o.type === l.from) }));
    }
    gives(b) {
      const n = this.around(b);
      return R.LINKS.filter((l) => l.from === b.type).flatMap((l) => n.filter((o) => o.type === l.to).map((to) => ({ l, to })));
    }
    get linkCount() { return this.city.d.buildings.reduce((n, b) => n + (this.ok(b) ? this.helps(b).length : 0), 0); }
    // humo: molesta a las casas pegadas, salvo que tengan un huerto o un mural al lado.
    // Una casa con una máquina (trabajo) y un huerto o mural al lado es un hogar completo y atrae gente
    smoky(b) { return this.around(b).some((o) => R.BUILDINGS[o.type].smoke); }
    clean(b) { return this.around(b).some((o) => o.type === 'huerto' || o.type === 'mural' || R.BUILDINGS[o.type].green); }
    get homes() { return this.city.list('vivienda').filter((b) => this.ok(b)); }
    bad(b) { return this.smoky(b) && !this.clean(b); }
    complete(b) { return this.clean(b) && this.around(b).some((o) => R.BUILDINGS[o.type].machine); }
    // cuántos humanos de más o de menos llegan en cada lluvia por cómo está colocada la ciudad
    get appeal() { const h = this.homes; return Math.min(HOMES_MAX, h.filter((b) => this.complete(b)).length) - h.filter((b) => this.bad(b)).length; }
    workers(b) { return this.around(b).some((o) => this.city.occupied(o)); }
    recipe(b) {
      const m = machine(b.type), inp = Object.assign({}, m.in);
      for (const { l } of this.helps(b)) for (const k in l.save || {}) inp[k] -= l.save[k];
      for (const k in inp) if (inp[k] <= 0) delete inp[k];
      return { in: inp, out: R.machineOut(m, this.save), time: m.time };
    }
    rate(b) { return this.city.machineSpeed * ((b.lvl || 1) >= 2 ? FAST : 1); }
    bonus(b) { return (this.workers(b) ? WORKERS : 0) + ((b.lvl || 1) >= 3 ? BIG : 0); }
    // por qué está parada: '', 'tope', 'avería' o el material que falta
    block(b) {
      if (!this.ok(b)) return 'avería';
      const r = this.recipe(b), s = this.save.stock, out = Object.keys(r.out)[0], lim = this.save.plant[b.type];
      const coming = this.list.reduce((n, o) => n + (o.on && machine(o.type).out[out] || 0), 0);
      if (lim && s[out] + coming >= lim) return 'tope';
      for (const [k, v] of Object.entries(r.in)) {
        const spare = R.MATS.includes(k) ? (this.save.runs > 2 ? SPARE : 0) : this.save.stock.oxigeno > 0 && b.type === 'electro' ? SPARE_WATER : 2;
        if (s[k] - v < spare) return k;
      }
      return '';
    }
    update(dt) {
      let done = 0;
      for (const b of this.list) {
        if (!this.ok(b)) continue;
        if (!b.on) {
          if (this.block(b)) continue;
          for (const [k, v] of Object.entries(this.recipe(b).in)) this.save.stock[k] -= v;
          b.on = true; b.t = 0;
        }
        const m = machine(b.type);
        b.t += dt * this.rate(b);
        if (b.t < m.time) continue;
        b.on = false; b.t = 0; done++;
        b.acc = (b.acc || 0) + this.bonus(b) + 1e-9;
        const extra = b.acc >= 1 ? 1 : 0; b.acc -= extra;
        Object.entries(this.recipe(b).out).forEach(([k, v], i) => this.add(k, v + (i ? 0 : extra)));
      }
      return done;
    }
    add(k, v) {
      this.save.stock[k] += v; this.produced[k] = (this.produced[k] || 0) + v;
      if (this.onMade) this.onMade(k, v);
    }
    takeProduced() { const p = this.produced; this.produced = {}; return p; }
    levelCost(b) { return R.PLANT_LEVELS[(b.lvl || 1) + 1] || null; }
    level(b) {
      const cost = this.levelCost(b);
      if (!cost || !this.ok(b) || !this.city.canPay(cost)) return false;
      this.city.pay(cost); b.lvl = (b.lvl || 1) + 1; this.city.version++;
      return true;
    }
    // mover es gratis: así se puede probar
    move(b, c, r) {
      if (this.city.at(c, r) || c < 0 || r < 0 || c >= this.city.n || r >= this.city.n || !this.owns(c, r) || this.city.sea(c, r)) return false;
      b.c = c; b.r = r; this.city.version++;
      return true;
    }
    nextLimit(type) { this.save.plant[type] = LIMITS[(LIMITS.indexOf(this.save.plant[type]) + 1) % LIMITS.length]; this.city.version++; return true; }

    // qué pasaría al construir esto aquí: [bien, mal]
    preview(type, c, r) {
      const b = { type, c, r, state: 'ok' }, d = R.BUILDINGS[type], n = this.around(b), good = [], bad = [];
      for (const { l } of this.helps(b)) good.push('Ayuda: ' + R.BUILDINGS[l.from].short.toLowerCase());
      for (const g of this.gives(b)) good.push('Ayuda a: ' + R.BUILDINGS[g.l.to].short.toLowerCase());
      if (d.machine && this.workers(b)) good.push('Con trabajadores');
      const was = this.appeal, l = this.city.d.buildings;
      l.push(b); const now = this.appeal; l.pop();
      if (now > was) good.push(`Atrae: +${now - was} humano${now - was > 1 ? 's' : ''}`);
      if (now < was) bad.push(`Humo: −${was - now} humano${was - now > 1 ? 's' : ''}`);
      if (type === 'vivienda' && n.some((o) => R.BUILDINGS[o.type].machine)) good.push('Da trabajadores');
      return [[...new Set(good)], bad];
    }
  }
  R.Plant = Plant;

  R.NEWS.mapa = [
    ['bld:prensa', 'Máquinas en la ciudad', 'Descubre su producto en la mesa del taller. Se construyen como un edificio y trabajan solas con lo que recoges.'],
    ['bld:fusor', 'Vecinas que se ayudan', 'Pega dos máquinas por un lado y una puede ahorrar material a la otra. Al tocar una casilla verás qué conviene.'],
    ['bld:vivienda', 'Trabajadores', 'Una máquina pegada a una casa con humanos saca 1 extra cada 2 trabajos.'],
    ['bld:horno', 'Humo', 'Prensa, horno y hormigonera echan humo: por cada casa pegada llega un humano menos en cada lluvia. Un huerto o un mural junto a la casa lo limpia.'],
    ['bld:huerto', 'Hogar completo', 'Una casa con una máquina y un huerto o un mural al lado atrae a un humano más en cada lluvia.'],
  ];
  const has = (t) => (s) => s.city.list(t).length >= 1;
  R.MISSIONS.mapa = [
    { id: 'grava', where: 'lluvia', text: 'Recoge 25 de grava en la lluvia', max: 25, val: (s) => s.made('grava') },
    { id: 'f-bloque', add: true, where: 'taller', el: 'bloque', text: 'En la mesa del taller, junta grava con grava', done: (s) => s.knows('bloque') },
    { id: 'm-prensa', where: 'ciudad', text: 'Toca una casilla y construye una prensa', done: has('prensa') },
    { id: 'f-acero', add: true, where: 'taller', el: 'acero', text: 'Junta en la mesa dos metales distintos', done: (s) => s.knows('acero') },
    { id: 'm-horno', where: 'ciudad', text: 'Construye un horno', done: has('horno') },
    { id: 'acero', where: 'ciudad', text: 'Espera a que el horno haga 1 acero', max: 1, val: (s) => s.made('acero') },
    { id: 'f-agua', add: true, where: 'taller', el: 'aguaL', text: 'Derrite el hielo en la mesa: júntalo con algo que arda', done: (s) => s.knows('aguaL') },
    { id: 'm-link', where: 'ciudad', text: 'Construye un fusor pegado al horno: el calor le ahorra hielo', done: (s) => s.city.plant.linkCount >= 1 },
    { id: 'casa', where: 'ciudad', el: 'vivienda', text: 'Descubre la vivienda (acero y bloque) y constrúyela. Ojo con el humo', done: has('vivienda') },
    { id: 'f-aire', add: true, where: 'taller', el: 'oxigeno', text: 'Descubre el oxígeno: junta agua y níquel, y lo que salga, otra vez con agua', done: (s) => s.knows('oxigeno') },
    { id: 'humano', where: 'lluvia', text: 'Acaba una lluvia con casa, 2 agua y 1 oxígeno: llegará el primer humano', done: (s) => s.city.pop >= 1 },
    { id: 'huerto', where: 'ciudad', el: 'huerto', text: 'Descubre el huerto (agua y bloque) y constrúyelo. Junto a una casa, limpia el humo', done: has('huerto') },
    { id: 'm-home', where: 'ciudad', text: 'Haz un hogar completo: una casa con una máquina y un huerto o mural al lado', done: (s) => s.city.plant.homes.some((b) => s.city.plant.complete(b)) },
    { id: 'planta', where: 'ciudad', el: 'planta', text: 'Descubre la planta de atmósfera (acero y gas) y constrúyela', done: has('planta') },
    { id: 'm-links', where: 'ciudad', text: 'Consigue 3 ayudas entre vecinas', max: 3, val: (s) => s.city.plant.linkCount },
    { id: 'm-level', where: 'ciudad', text: 'Mejora una máquina a nivel 3: será una fábrica', done: (s) => s.city.plant.list.some((b) => b.lvl >= 3) },
    { id: 'atm', where: 'lluvia', text: 'Sube la atmósfera al 15%', max: 15, val: (s) => s.city.atm },
    { id: 'pop', where: 'lluvia', text: 'Que vivan 12 humanos en la ciudad', max: 12, val: (s) => s.city.pop },
  ];
})();
