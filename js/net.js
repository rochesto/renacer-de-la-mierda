// MANZANAS CONECTADAS: las reglas de las ciudades con `net` (de momento, solo Piedra). Las demás siguen con js/blocks.js.
// Cada manzana cuenta con lo suyo y con lo de las manzanas que tiene al otro lado de la calle. Cuatro reglas:
//   cadena: las máquinas iguales que se tocan dan más cuantas más son;
//   corriente y manos: cada máquina necesita un generador y una casa a su alcance (el robot atiende él solo unas pocas);
//   humo: el trabajo ensucia su manzana y algo las de al lado, y lo verde limpia;
//   fundir: tres iguales en una manzana se convierten en una grande.
(function () {
  const R = (window.R = window.R || {});

  // manzanas que comparten calle en el dibujo (js/plan.js): no son las vecinas de la cuadrícula, porque las calles se curvan
  const NEAR = {
    piedra: '00-01 00-11 01-02 01-11 01-12 02-03 02-12 02-31 03-04 03-13 04-13 04-14 10-20 11-12 11-21 12-21 12-22 12-31 13-14 13-23 13-31 13-33 14-23 20-21 20-30 21-22 21-30 22-30 22-31 22-32 22-33 22-42 23-24 23-33 23-34 24-34 30-41 30-42 31-33 32-42 32-43 33-34 33-43 33-44 34-44 40-41 41-42 43-44',
  };
  const near = {}; // por ciudad: para cada manzana (a * 5 + b), las que la tocan
  const nearOf = (id) => near[id] || (near[id] = (() => { const l = Array.from({ length: 25 }, () => []); for (const p of NEAR[id].split(' ')) { const [x, y] = p.split('-').map((q) => +q[0] * 5 + +q[1]); l[x].push(y); l[y].push(x); } return l; })());

  const JOBS = 5, SLOW = 3;               // trabajos que hace cada máquina por lluvia, y los que hace si le falta corriente o manos
  const CHAIN = 0.1, CHAIN_MAX = 0.5;     // producto de más por cada máquina que se suma a la cadena
  const ROBOT = 3;                        // máquinas que atiende el robot, sin generador ni casas
  const WATTS = 4, HANDS = 2;             // máquinas a las que llega un generador, y una vivienda con gente (4 camas)
  const BIG = { work: 3, need: 4, smoke: 4, plus: 0.5, cost: { bloque: 6, acero: 3 } }; // la grande trabaja por tres y gasta y ensucia por cuatro
  const SMOKE = [2, 1];                   // humo de una máquina: en su manzana y en cada una de al lado
  const CLEAN = { jardin: 2, invernadero: 2, depuradora: 2, huerto: 1, planta: 1, molino: 1, acueducto: 1 }, WASH = [3, 1]; // lo que limpia lo verde
  const LEVEL = [0, 0, 1 / 3, 2 / 3], ENGINEER = 0.02, ENGINEER_MAX = 0.5, SCHOOL = 0.1, SCHOOL_MAX = 0.5, REACTOR = 0.5, SOLAR = 0.2;
  R.NET = { JOBS, SLOW, ROBOT, WATTS, HANDS, BIG, CHAIN, CHAIN_MAX };

  // lo que cambia de los textos en estas ciudades
  R.NET_KINDS = { casa: 'Donde se duerme. Con gente dentro, dan manos a las máquinas de su manzana y de las de al lado.', trabajo: 'Hace material con lo que recoges. Echa humo en su manzana y algo en las de al lado.', vida: 'Agua y aire. Lo verde que no es una máquina limpia el humo.', barrio: 'Lo que hace que la gente quiera venir.' };
  R.NET_TEXT = {
    generador: [`Energía para ${WATTS} máquinas`, `Da energía a ${WATTS} máquinas de su manzana o de las de al lado. Una grande gasta por ${BIG.need}. No echa humo.`],
    huerto: ['+2{aguaL} y +1{oxigeno} por lluvia. Limpia', 'Cada lluvia da 2 agua y 1 oxígeno, y limpia el humo de su manzana y algo el de las de al lado.'],
    planta: ['+1% de aire, y otro por cada 2{gas}. Limpia', 'Cada lluvia da +1% de atmósfera, y +1% más por cada 2 gas (gasta hasta 6). También limpia el humo de alrededor.'],
    jardin: ['+2{oxigeno} y +1% de aire. Limpia el doble', 'Cada lluvia da 2 de oxígeno y +1% de atmósfera, sin gastar nada. Limpia el doble de humo que un huerto.'],
    fusor: ['', 'Derrite el hielo: da agua y oxígeno. No echa humo.'],
  };
  const s = (n) => (n === 1 ? '' : 's'), D = () => R.BUILDINGS, isMachine = (b) => !!D()[b.type].machine, size = (b) => (b.big ? BIG.work : 1);
  const pct = (v) => Math.round(v * 100) + '%';

  // ---------- las reglas de antes siguen en las demás ciudades: aquí se elige cuáles ----------
  const was = Object.getOwnPropertyDescriptors(R.Plant.prototype), old = (name) => was[name].value;

  Object.defineProperties(R.Plant.prototype, Object.getOwnPropertyDescriptors({
    get net() { return !!this.city.def.net; },
    beside(a, b) { return this.net ? nearOf(this.city.id)[a * 5 + b].map((i) => [Math.floor(i / 5), i % 5]) : []; },

    // ---------- quién se conecta con quién ----------
    // se calcula una vez y se guarda hasta que cambia algo en la ciudad
    get web() {
      const c = this.city, key = [c.version, c.d.buildings.length, c.pop].join('|');
      if (!this._web || this._web.key !== key || this._web.of !== c.d) this._web = Object.assign(this.weave(), { key, of: c.d });
      return this._web;
    },
    weave() {
      const city = this.city, N = nearOf(city.id), at = (b) => { const [x, y] = this.parcel(b.c, b.r); return x * 5 + y; };
      const on = city.d.buildings.filter((b) => city.works(b)), ms = on.filter(isMachine), reach = (x, y) => x === y || N[x].includes(y);
      // cadenas de máquinas iguales
      const chain = new Map(), chains = [];
      for (const b of ms) {
        if (chain.has(b)) continue;
        const l = [b]; chain.set(b, l);
        for (let i = 0; i < l.length; i++) for (const o of ms) if (o.type === b.type && !chain.has(o) && reach(at(l[i]), at(o))) { chain.set(o, l); l.push(o); }
        chains.push(l);
      }
      // reparto: cada máquina pide unidades a lo que tiene a su alcance. Si hace falta, otra cambia de sitio para que quepan todas
      // first: a cuáles atender antes, para que lo uno y lo otro lleguen a las mismas
      const share = (sources, first) => {
        const src = sources.map(([b, cap]) => ({ b, cap, at: at(b), to: [] })), got = new Map();
        const take = (m, seen) => {
          for (const q of src) {
            if (seen.has(q) || !reach(q.at, at(m))) continue;
            seen.add(q);
            if (q.to.length < q.cap) { q.to.push(m); return true; }
            for (let i = 0; i < q.to.length; i++) if (q.to[i] !== m && take(q.to[i], seen)) { q.to[i] = m; return true; }
          }
          return false;
        };
        for (const m of ms.filter(first).concat(ms.filter((o) => !first(o)))) {
          const need = m.big ? BIG.need : 1; let k = 0;
          while (k < need && take(m, new Set())) k++;
          if (k < need) for (const q of src) q.to = q.to.filter((o) => o !== m);
        }
        for (const q of src) for (const m of q.to) { const l = got.get(m) || []; if (!l.includes(q.b)) l.push(q.b); got.set(m, l); }
        got.src = src;
        return got;
      };
      const homes = on.filter((b) => city.occupied(b));
      const power = share(on.filter((b) => b.type === 'generador').map((b) => [b, WATTS]), (m) => homes.some((h) => reach(at(h), at(m))));
      const hands = share(homes.map((b) => [b, (HANDS * D()[b.type].beds) / 4]), (m) => power.has(m));
      // a las que les falta algo las atiende el robot, por orden de construcción
      const robot = new Set(); let left = ROBOT;
      for (const m of ms) if (!(power.has(m) && hands.has(m)) && size(m) <= left) { robot.add(m); left -= size(m); }
      // humo y limpieza de cada manzana
      const smoke = Array(25).fill(0), clean = Array(25).fill(0);
      const spread = (l, i, [here, by], k) => { l[i] += here * k; for (const j of N[i]) l[j] += by * k; };
      for (const b of on) {
        if (isMachine(b) && D()[b.type].kind === 'trabajo') spread(smoke, at(b), SMOKE, b.big ? BIG.smoke : 1);
        if (CLEAN[b.type]) spread(clean, at(b), WASH, CLEAN[b.type]);
      }
      return { chain, chains: chains.filter((l) => l.length > 1), power, hands, robot, left, smoke, clean };
    },
    served(b) { const w = this.web; return w.robot.has(b) || (w.power.has(b) && w.hands.has(b)); },
    chainOf(b) { const l = this.web.chain.get(b) || [b]; return l.reduce((n, o) => n + size(o), 0); },
    get longest() { return this.list.reduce((n, b) => Math.max(n, this.chainOf(b)), 0); },

    // ---------- lo que da cada manzana ----------
    district(a, b) { return this.net ? null : old('district').call(this, a, b); },
    quarter(a, b) {
      if (!this.net) return old('quarter').call(this, a, b);
      const city = this.city, w = this.web, i = a * 5 + b, list = this.inBlock(a, b), on = list.filter((o) => city.works(o)), kinds = Object.keys(R.KINDS).filter((k) => on.some((o) => D()[o.type].kind === k));
      const homes = on.reduce((n, o) => n + (D()[o.type].beds || 0) / 4, 0), dirt = w.smoke[i], clean = w.clean[i], smoke = homes > 0 && dirt > clean, full = homes >= 2 && !smoke && clean > 0;
      return { a, b, list, on, kinds, lack: Object.keys(R.KINDS).filter((k) => !kinds.includes(k)), homes, dirt, clean, smoke, full, same: null, hands: false, power: false, used: list.reduce((n, o) => n + size(o), 0), humans: (full ? 1 : 0) - (smoke ? 1 : 0),
        spare: ['power', 'hands'].map((k) => w[k].src.filter((o) => o.at === i || nearOf(city.id)[i].includes(o.at)).reduce((n, o) => n + o.cap - o.to.length, 0)) }; // corriente y manos sin usar que llegan aquí
    },
    extras(b) {
      if (!this.net) return old('extras').call(this, b);
      const city = this.city, out = [], n = this.chainOf(b), lv = this.levels(b), add = (name, v, kind) => { if (v > 0) out.push([name, v, kind]); };
      add(`cadena de ${n}`, Math.min(CHAIN_MAX, CHAIN * (n - 1)), 'trabajo');
      if (b.big) add('fábrica grande', BIG.plus, 'trabajo');
      add(b.big ? 'niveles' : `nivel ${lv[0]}`, lv.reduce((q, l) => q + LEVEL[l], 0) / lv.length);
      add('ingenieros', Math.min(ENGINEER_MAX, ENGINEER * (city.d.humans.ingeniero + city.others('ingeniero'))));
      add('escuela', Math.min(SCHOOL_MAX, SCHOOL * city.working('escuela')), 'barrio');
      add('reactor', city.working('reactor') ? REACTOR : 0, 'trabajo');
      add('central solar', SOLAR * city.working('solar'), 'trabajo');
      return out;
    },

    // ---------- trabajos por lluvia ----------
    jobs(b) { return (this.served(b) ? JOBS : SLOW) * size(b); },
    left(b) { return Math.max(0, this.jobs(b) - (b.did || 0)); },
    recipe(b) { const r = old('recipe').call(this, b); if (b.big) r.time /= BIG.work; return r; },
    block(b) { return this.net && this.ok(b) && this.limit(b.type) && !this.left(b) ? 'descanso' : old('block').call(this, b); },
    // una lluvia nueva: todas pueden volver a trabajar
    rest() { for (const b of this.list) { b.did = 0; b.n = 0; } },

    // ---------- fábricas grandes ----------
    levels(b) { return [b.lvl || 1].concat((b.big || []).map((o) => o.lvl || 1)); },
    levelCost(b) { return b.big ? R.PLANT_LEVELS[Math.min(...this.levels(b)) + 1] || null : old('levelCost').call(this, b); },
    level(b) {
      if (!b.big) return old('level').call(this, b);
      const cost = this.levelCost(b), low = Math.min(...this.levels(b));
      if (!cost || !this.ok(b) || !this.city.canPay(cost)) return false;
      const o = (b.lvl || 1) === low ? b : b.big.find((q) => (q.lvl || 1) === low);
      this.city.pay(cost); o.lvl = low + 1; this.city.version++;
      return true;
    },
    // las que se pueden fundir con esta: iguales, en su manzana y sin averías
    mates(b) { return this.net && isMachine(b) && !b.big ? this.inBlock(...this.parcel(b.c, b.r)).filter((o) => o.type === b.type && !o.big && this.ok(o)) : []; },
    melt(b) {
      const l = this.mates(b).filter((o) => o !== b).slice(0, BIG.work - 1), all = this.city.d.buildings;
      if (!this.ok(b) || l.length < BIG.work - 1 || !this.city.canPay(BIG.cost)) return false;
      this.city.pay(BIG.cost);
      for (const o of l) { this.stop(o); all.splice(all.indexOf(o), 1); }
      b.did = l.reduce((n, o) => n + (o.did || 0), b.did || 0);
      b.n = l.reduce((n, o) => n + (o.n || 0), b.n || 0);
      b.big = l.map((o) => ({ c: o.c, r: o.r, lvl: o.lvl || 1 }));
      this.city.version++;
      return true;
    },
    split(b) {
      if (!b.big || !this.ok(b)) return false;
      const each = Math.floor((b.did || 0) / BIG.work);
      this.stop(b);
      for (const o of b.big) this.city.d.buildings.push({ type: b.type, c: o.c, r: o.r, lvl: o.lvl, state: 'ok', did: each });
      delete b.big; b.did = each;
      for (const [k, v] of Object.entries(BIG.cost)) this.save.stock[k] += Math.floor(v / 2);
      this.city.version++;
      return true;
    },
    // lo que estaba a medias vuelve al almacén
    stop(b) { if (b.on) { for (const [k, v] of Object.entries(this.recipe(b).in)) this.save.stock[k] += v; b.did = Math.max(0, (b.did || 0) - 1); } b.on = false; b.t = 0; },
    canMove(b, c, r) { const o = this.city.at(c, r); return !b.big && !(o && o.big) && old('canMove').call(this, b, c, r); },

    // ---------- qué pasaría al poner esto aquí ----------
    preview(type, c, r) {
      if (!this.net) return old('preview').call(this, type, c, r);
      const b = { type, c, r, state: 'ok' }, d = D()[type], l = this.city.d.buildings, good = [], bad = [];
      if (!d.kind) return [good, bad];
      const look = () => ({ q: this.quarter(...this.parcel(c, r)), appeal: this.appeal, idle: this.list.filter((o) => this.ok(o) && !this.served(o)).length, w: this.web, left: this.web.left });
      const before = look(); l.push(b); const after = look(), n = d.machine ? this.chainOf(b) : 0, ok = !d.machine || this.served(b), mates = this.mates(b).length, w = after.w;
      l.pop();
      if (n > 1) good.push(`Cadena de ${n}: +${pct(Math.min(CHAIN_MAX, CHAIN * (n - 1)))} cada una`);
      if (mates >= BIG.work) good.push('Ya se podrán fundir en una grande');
      if (d.machine && ok) good.push(w.robot.has(b) ? 'La atiende el robot' : 'Le llegan energía y manos');
      if (!ok) bad.push(`Irá a medias: sin ${[!w.power.has(b) && 'energía', !w.hands.has(b) && 'manos'].filter(Boolean).join(' ni ')}`);
      if (type === 'generador') { const k = [...w.power.keys()].length - [...before.w.power.keys()].length; good.push(k > 0 ? `Energía para ${k} máquina${s(k)}` : 'Aún no hay máquinas a su alcance'); if (k <= 0) bad.push(good.pop()); }
      if (d.beds) { const N = nearOf(this.city.id), i = this.at25(b), k = this.list.filter((o) => this.ok(o) && !before.w.hands.has(o) && (this.at25(o) === i || N[i].includes(this.at25(o)))).length, m = Math.min(k, (HANDS * d.beds) / 4); if (m) good.push(`Manos para ${m} máquina${s(m)} cuando viva alguien`); }
      if (before.idle > after.idle) good.push(`${before.idle - after.idle} deja${before.idle - after.idle > 1 ? 'n' : ''} de ir a medias`);
      const lost = after.idle - before.idle - (ok ? 0 : 1); // no hay para todas: otra se queda sin lo suyo
      if (d.machine && lost > 0) bad.push('Otra irá a medias: no hay energía y manos para todas');
      const more = after.appeal - before.appeal;
      if (more > 0) good.push(after.q.full && !before.q.full ? `Casas con aire limpio: +${more} humano${s(more)}` : `Quita humo: +${more} humano${s(more)}`);
      if (more < 0) bad.push(`Humo en las casas: −${-more} humano${s(-more)}`);
      if (type === 'cupula' && before.q.list.length) good.push(`Protege ${before.q.list.length}`);
      return [good, bad];
    },
    at25(b) { const [x, y] = this.parcel(b.c, b.r); return x * 5 + y; },

    // un consejo: { text, c, r, kind }
    advice() {
      if (!this.net) return old('advice').call(this);
      const city = this.city, w = this.web, N = nearOf(city.id), blds = city.d.buildings, free = (i) => this.tilesOf(Math.floor(i / 5), i % 5).find(([c, r]) => this.owns(c, r) && !city.at(c, r));
      const can = (id) => city.unlocked(id) && !city.full(id), tip = (l, text, kind) => { for (const i of l) { const t = free(i); if (t) return { text, kind, c: t[0], r: t[1] }; } return null; };
      const broken = blds.find((b) => b.state !== 'ok' && city.canPay(city.repairCost(b)));
      if (broken) return { text: `Hay averías (${D()[broken.type].short.toLowerCase()}): mientras no se repare, no funciona ni conecta`, c: broken.c, r: broken.r };
      const greens = Object.keys(CLEAN).filter(can);
      for (const q of this.quarters) if (q.smoke && greens.length) { const i = q.a * 5 + q.b, t = tip([i, ...N[i]], 'Llega humo a unas casas: aquí iría bien algo verde, como un huerto', 'vida'); if (t) return t; }
      const poor = this.list.filter((b) => this.ok(b) && !this.served(b));
      for (const b of poor) {
        const i = this.at25(b), name = D()[b.type].short.toLowerCase(), l = [i, ...N[i]];
        if (!w.power.has(b) && can('generador')) { const t = tip(l, `Una máquina va a medias (${name}): aquí un generador le daría energía`, 'trabajo'); if (t) return t; }
        if (!w.hands.has(b) && w.power.has(b)) { const t = tip(l.slice().sort((x, y) => w.smoke[x] - w.clean[x] - w.smoke[y] + w.clean[y]), `Una máquina va a medias (${name}): una casa cerca, con gente, le daría manos`, 'casa'); if (t) return t; }
      }
      for (const b of this.list) { const m = this.mates(b); if (m.length >= BIG.work && city.canPay(BIG.cost)) return { text: `Aquí hay 3 iguales (${D()[b.type].short.toLowerCase()}): se pueden fundir en una fábrica grande`, c: b.c, r: b.r, kind: 'trabajo' }; }
      const f = city.forecast(), clean = [...Array(25).keys()].sort((x, y) => w.smoke[x] - w.clean[x] - w.smoke[y] + w.clean[y]);
      if (f.low === 'casa') return tip(clean, 'Falta sitio para más gente: aquí una casa tendría el aire limpio', 'casa');
      if (f.low === 'vida') return tip([...Array(25).keys()].sort((x, y) => w.smoke[y] - w.smoke[x]), 'Falta agua o aire: aquí iría bien algo de vida', 'vida');
      for (const q of this.quarters) if (q.homes >= 1 && !q.full && greens.length) { const i = q.a * 5 + q.b, t = q.homes < 2 ? tip([i], 'Con dos casas y algo verde en la misma manzana, viene un humano más', 'casa') : tip([i, ...N[i]], 'Estas casas no tienen nada verde cerca: con algo que limpie, viene un humano más', 'vida'); if (t) return t; }
      return tip(clean, 'Para que venga más gente, aquí iría bien algo morado', 'barrio');
    },
  }));

  // ---------- la ciudad ----------
  Object.defineProperties(R.City.prototype, Object.getOwnPropertyDescriptors({
    // las casillas de un edificio: una grande ocupa tres
    cells(b) { return [b].concat(b.big || []); },
    at(c, r) { return this.d.buildings.find((b) => (b.c === c && b.r === r) || (b.big && b.big.some((o) => o.c === c && o.r === r))) || null; },
  }));
  const repair = R.City.prototype.repairCost;
  // al quitar una grande se devuelve la mitad de las tres máquinas y de la fusión
  const refund = R.City.prototype.refund;
  R.City.prototype.refund = function (b) { const out = refund.call(this, b); if (b.big) { for (const k in out) out[k] *= BIG.work; for (const [k, v] of Object.entries(BIG.cost)) out[k] = (out[k] || 0) + Math.floor(v / 2); } return out; };
  R.City.prototype.repairCost = function (b) { const out = repair.call(this, b); if (b.big) for (const k in out) out[k] *= BIG.work; return out; };
})();
