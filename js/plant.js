// LA FÁBRICA: las máquinas son edificios de la ciudad y trabajan solas, estés en la pantalla que estés
// (no avanza con el juego cerrado: sin esperas de tiempo real).
// Importa dónde van: las vecinas se ayudan, las casas ponen trabajadores y el humo molesta.
(function () {
  const R = (window.R = window.R || {});

  R.LIMITS = [0, 5, 10, 20, 40, 999]; // cuánto producto se guarda; 0: parada, 999: sin límite
  const LIMIT = 20;
  const SPARE = 2, SPARE_WATER = 4;  // lo que las máquinas no tocan: para la mesa y para los humanos
  const SPARE_NICKEL = 4;            // desde la tercera lluvia, el níquel de un mural: si no, el horno se lo come todo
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
      if (!save.limits || typeof save.limits !== 'object') save.limits = {};
      for (const m of R.MACHINES) if (!R.LIMITS.includes(save.limits[m.id])) save.limits[m.id] = LIMIT;
      this.produced = {}; // lo hecho durante la lluvia, para contarlo al acabar
      this.pops = [];     // lo que acaba de salir, para que se vea en el mapa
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
    get homes() { return this.city.houses.filter((b) => this.ok(b)); }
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
    rate(b) { return this.city.machineSpeed * ((b.lvl || 1) >= 2 ? FAST : 1) * this.helps(b).reduce((n, { l }) => n * (1 + (l.speed || 0)), 1); }
    bonus(b) { return (this.workers(b) ? WORKERS : 0) + ((b.lvl || 1) >= 3 ? BIG : 0); }
    limit(type) { return this.save.limits[type]; }
    changeLimit(type, step) { const i = R.LIMITS.indexOf(this.limit(type)) + step; if (i < 0 || i >= R.LIMITS.length) return false; this.save.limits[type] = R.LIMITS[i]; return true; }
    spare(k) { return k === 'aguaL' ? (this.save.stock.oxigeno > 0 ? SPARE_WATER : SPARE) : k === 'niquel' && this.save.runs > 2 ? SPARE_NICKEL : SPARE; }
    // por qué no trabaja: '' si puede, 'parada', 'tope' si ya hay bastante, 'avería' o el material que falta
    block(b) {
      if (!this.ok(b)) return 'avería';
      const r = this.recipe(b), s = this.save.stock, lim = this.limit(b.type);
      if (!lim) return 'parada';
      const coming = (k) => this.list.reduce((n, o) => n + (o.on && machine(o.type).out[k] || 0), 0);
      if (lim < 999 && Object.keys(r.out).every((k) => s[k] + coming(k) >= lim)) return 'tope';
      return Object.keys(r.in).find((k) => s[k] - r.in[k] < this.spare(k)) || '';
    }
    update(dt) {
      let done = 0;
      for (const b of this.list) {
        if (!this.ok(b) || b === this.hold) continue; // hold: espera mientras haces su gesto
        if (!b.on) {
          if (this.block(b)) continue;
          for (const [k, v] of Object.entries(this.recipe(b).in)) this.save.stock[k] -= v;
          b.on = true; b.t = 0; b.g = b.plus = 0;
        }
        const m = machine(b.type);
        b.t += dt * this.rate(b);
        if (b.t < m.time) continue;
        b.on = false; b.t = 0; done++;
        b.acc = (b.acc || 0) + this.bonus(b) + 1e-9;
        const more = b.acc >= 1 ? 1 : 0; b.acc -= more;
        Object.entries(this.recipe(b).out).forEach(([k, v], i) => {
          const n = v + (i ? 0 : more + (b.plus || 0));
          this.add(k, n); this.pops.push({ b, k, n, t: -0.35 * i });
        });
        if (this.pops.length > 16) this.pops.splice(0, 4);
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
      if (this.city.at(c, r) || c < 0 || r < 0 || c >= this.city.n || r >= this.city.n || !this.owns(c, r) || !this.city.fits(b.type, c, r)) return false;
      b.c = c; b.r = r; this.city.version++;
      return true;
    }
    // un gesto por trabajo: perfecto da uno más y lo termina, bien adelanta la mitad
    canGesture(b) { return !!machine(b.type).gesture && this.ok(b) && !!b.on && !b.g; }
    applyGesture(b, result) {
      if (!b.on) return;
      const time = machine(b.type).time;
      b.g = 1;
      if (result === 'perfecto') { b.plus = 1; b.t = time; }
      else if (result === 'bien') b.t = Math.min(time, b.t + time * 0.5);
    }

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
      if (d.beds && n.some((o) => R.BUILDINGS[o.type].machine)) good.push('Da trabajadores');
      return [[...new Set(good)], bad];
    }
  }
  R.Plant = Plant;

})();
