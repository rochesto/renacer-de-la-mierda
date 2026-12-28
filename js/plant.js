// LA FÁBRICA: las máquinas son edificios de la ciudad y trabajan solas, estés en la pantalla que estés
// (no avanza con el juego cerrado: sin esperas de tiempo real).
// Importa en qué manzana van: eso está en js/blocks.js.
(function () {
  const R = (window.R = window.R || {});

  R.LIMITS = [0, 5, 10, 20, 40, 999]; // cuánto producto se guarda; 0: parada, 999: sin límite
  const LIMIT = 20;
  const SPARE = 2, SPARE_WATER = 4;  // lo que las máquinas no tocan: para la mesa y para los humanos
  const SPARE_NICKEL = 4;            // desde la tercera lluvia, el níquel de un mural: si no, el horno se lo come todo
  R.PLANT_LEVELS = [null, null, { bloque: 6 }, { bloque: 8, armado: 2 }];

  Object.assign(R.BUILDINGS, {
    prensa: { machine: true, name: 'Prensa', short: 'Prensa', cost: { grava: 10 }, desc: 'Hace bloques de piedra.' },
    horno: { machine: true, name: 'Horno', short: 'Horno', cost: { grava: 12, hierro: 4 }, desc: 'Hace acero.' },
    fusor: { machine: true, name: 'Fusor de hielo', short: 'Fusor', cost: { bloque: 3, hierro: 3 }, desc: 'Derrite el hielo: da agua y oxígeno.' },
    hormigonera: { machine: true, name: 'Hormigonera', short: 'Hormigonera', pop: 3, cost: { bloque: 4, acero: 2 }, desc: 'Hace el doble de bloques.' },
    electro: { machine: true, name: 'Electrolizador', short: 'Electroliz.', pop: 6, cost: { bloque: 4, acero: 2 }, desc: 'Saca mucho oxígeno del agua.' },
  });
  const machine = (id) => R.MACHINES.find((m) => m.id === id);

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
    // lo que gasta y lo que da un trabajo, sin contar el producto de más (js/blocks.js)
    recipe(b) { const m = machine(b.type); return { in: m.in, out: R.machineOut(m, this.save), time: m.time }; }
    limit(type) { return this.save.limits[type]; }
    changeLimit(type, step) { const i = R.LIMITS.indexOf(this.limit(type)) + step; if (i < 0 || i >= R.LIMITS.length) return false; this.save.limits[type] = R.LIMITS[i]; return true; }
    // lo que pide la misión en curso se guarda además de lo de siempre: si no, la prensa se come la grava del horno
    wanted(k) { const st = this.city.story; return (st && st.wants[k]) || 0; }
    spare(k) { return this.wanted(k) + this.basic(k); }
    basic(k) { return k === 'aguaL' ? (this.save.stock.oxigeno > 0 ? SPARE_WATER : SPARE) : k === 'niquel' && this.save.runs > 2 ? SPARE_NICKEL : SPARE; }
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
          b.on = true; b.t = 0; b.g = b.plus = 0; b.did = (b.did || 0) + 1;
        }
        b.t += dt;
        if (b.t < this.recipe(b).time) continue;
        b.on = false; b.t = 0; done++;
        b.acc = (b.acc || 0) + this.bonus(b) + 1e-9;
        const more = Math.floor(b.acc); b.acc -= more;
        Object.entries(this.recipe(b).out).forEach(([k, v], i) => {
          const n = v + (i ? 0 : more + (b.plus || 0));
          if (!i) b.n = (b.n || 0) + n; // lo hecho desde la última lluvia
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
    // mover es gratis: así se puede probar. Si allí hay otro edificio, se cambian el sitio
    canMove(b, c, r) {
      const city = this.city, o = city.at(c, r);
      return o !== b && c >= 0 && r >= 0 && c < city.n && r < city.n && this.owns(c, r) && city.fits(b.type, c, r) && (!o || city.fits(o.type, b.c, b.r));
    }
    move(b, c, r) {
      if (!this.canMove(b, c, r)) return false;
      const o = this.city.at(c, r);
      if (o) { o.c = b.c; o.r = b.r; }
      b.c = c; b.r = r; this.city.version++;
      return true;
    }
    // un gesto por trabajo: perfecto da uno más y lo termina, bien adelanta la mitad
    canGesture(b) { return !!machine(b.type).gesture && this.ok(b) && !!b.on && !b.g; }
    applyGesture(b, result) {
      if (!b.on) return;
      const time = this.recipe(b).time;
      b.g = 1;
      if (result === 'perfecto') { b.plus = 1; b.t = time; }
      else if (result === 'bien') b.t = Math.min(time, b.t + time * 0.5);
    }

  }
  R.Plant = Plant;

})();
