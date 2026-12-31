// MANZANAS CONECTADAS: las reglas de las cinco ciudades.
// Cada manzana cuenta con lo suyo y con lo de las manzanas que tiene al otro lado de la calle. Cinco reglas:
//   cadena: las máquinas iguales que se tocan dan más cuantas más son;
//   energía: las máquinas, las casas y algunas zonas verdes gastan, y los generadores la dan. Sin ella, van a medias;
//   manos: una casa con gente cerca hace que una máquina trabaje algo más. Es un premio: sin ellas no pasa nada;
//   humo: el trabajo ensucia su manzana y algo las de al lado, y lo verde limpia;
//   fundir: tres iguales en una manzana se convierten en una grande.
(function () {
  const R = (window.R = window.R || {});

  // manzanas que comparten calle en el dibujo (js/plan.js): no son las vecinas de la cuadrícula, porque las calles se curvan
  const NEAR = {
    piedra: '00-01 00-11 01-02 01-11 01-12 02-03 02-12 02-31 03-04 03-13 04-13 04-14 10-20 11-12 11-21 12-21 12-22 12-31 13-14 13-23 13-31 13-33 14-23 20-21 20-30 21-22 21-30 22-30 22-31 22-32 22-33 22-42 23-24 23-33 23-34 24-34 30-41 30-42 31-33 32-42 32-43 33-34 33-43 33-44 34-44 40-41 41-42 43-44',
    desierto: '00-01 00-10 01-02 01-11 01-12 02-03 02-12 03-04 04-13 04-14 10-11 10-20 11-12 11-21 11-22 12-13 12-22 13-14 13-22 13-23 14-24 20-21 20-31 21-22 21-31 22-23 22-32 23-24 23-32 23-33 24-34 30-40 30-41 31-41 31-43 32-33 32-43 33-34 33-43 33-44 34-44 41-43 42-43',
    helada: '00-01 00-10 00-11 01-02 01-11 01-12 02-03 02-12 02-13 03-04 03-13 04-13 04-14 10-11 10-20 11-12 11-21 12-13 12-21 12-22 13-14 13-23 14-23 14-24 20-21 20-30 21-22 21-30 22-23 22-32 22-33 23-24 23-33 24-33 31-32 31-42 31-43 32-33 32-43 33-34 33-43 34-43 40-41 24-44 34-44',
    costa: '00-01 00-10 01-02 01-11 02-03 02-11 02-12 03-04 03-12 03-13 04-13 04-14 10-11 10-20 10-21 11-12 11-21 12-13 12-22 13-14 13-22 13-23 13-24 14-24 20-21 20-30 21-22 21-30 21-31 22-23 22-32 22-33 23-24 23-33 23-34 24-34 30-31 30-40 31-32 31-41 31-42 32-33 32-42 33-34 33-43 34-44 40-41 41-42 42-43 43-44',
    capital: '00-01 00-10 00-11 01-11 02-03 02-11 02-12 03-04 03-12 03-24 04-13 10-11 10-20 10-21 10-22 11-12 11-22 12-22 12-23 12-24 13-14 13-24 14-24 14-34 20-21 21-22 21-30 21-31 22-23 22-30 22-32 23-24 23-32 23-33 23-34 24-34 30-31 30-32 30-40 30-41 31-40 32-33 32-41 32-42 33-34 33-42 33-44 40-41 41-42 41-43 42-43 42-44',
  };
  const near = {}; // por ciudad: para cada manzana (a * 5 + b), las que la tocan
  const pairs = (id) => { const l = Array.from({ length: 25 }, () => []); for (const p of NEAR[id].split(' ')) { const [x, y] = p.split('-').map((q) => +q[0] * 5 + +q[1]); l[x].push(y); l[y].push(x); } return l; };
  // en un mapa con semilla se sacan del propio mapa (js/mapa.js)
  const nearOf = ({ id, d: { seed } }) => near[id + (seed || '')] || (near[id + (seed || '')] = (seed && R.seedNear(id, seed)) || pairs(id));

  const JOBS = 5, SLOW = 3, EXTRA = 1;    // trabajos que hace cada máquina por lluvia, los que hace sin energía y los de más si tiene manos
  const CHAIN = 0.1, CHAIN_MAX = 0.5;     // producto de más por cada máquina que se suma a la cadena
  const WATTS = { dinamo: 4, generador: 10, solar: 15, central: 20, reactor: 60 }; // energía que da cada generador
  const FAR = 'reactor';                  // el que llega a toda la ciudad
  const NEXT = { dinamo: 'generador', generador: 'central' }; // en qué se convierte cada uno al mejorarlo
  const USES = { vivienda: 1, pisos: 2, nave: 1, mixta: 2, plaza: 1, jardin: 1, planta: 1 }; // la que gastan los edificios; cada máquina, 1
  const HANDS = 2;                        // máquinas a las que ayuda una vivienda con gente (4 camas)
  const BIG = { work: 3, need: 4, smoke: 4, plus: 0.5, cost: { bloque: 6, acero: 3 } }; // la grande trabaja por tres y gasta y ensucia por cuatro
  const SMOKE = [2, 1];                   // humo de una máquina: en su manzana y en cada una de al lado
  const CLEAN = { jardin: 2, invernadero: 2, depuradora: 2, huerto: 1, planta: 1, molino: 1, acueducto: 1 }, WASH = [3, 1]; // lo que limpia lo verde
  const LEVEL = [0, 0, 1 / 3, 2 / 3], ENGINEER = 0.02, ENGINEER_MAX = 0.5, SCHOOL = 0.1, SCHOOL_MAX = 0.5;
  R.NET = { JOBS, SLOW, EXTRA, WATTS, FAR, NEXT, USES, HANDS, BIG, CHAIN, CHAIN_MAX };

  // lo que dice cada edificio: en una línea y entero. {e} es el rayo de la energía
  const TEXT = {
    dinamo: [`Da ${WATTS.dinamo}{e}`, `Da ${WATTS.dinamo} de energía a las casas, las máquinas y los parques de su manzana y de las de al lado. No echa humo. Se puede mejorar sin moverlo.`],
    generador: [`Da ${WATTS.generador}{e}`, `Da ${WATTS.generador} de energía a las casas, las máquinas y los parques de su manzana y de las de al lado. Una fábrica grande gasta ${BIG.need}. No echa humo. Se puede mejorar a central de vapor sin moverlo.`],
    central: [`Da ${WATTS.central}{e}. Echa humo`, `Da ${WATTS.central} de energía a su manzana y a las de al lado. Echa tanto humo como una máquina: mejor lejos de las casas, o con algo verde cerca.`],
    solar: [`Da ${WATTS.solar}{e} sin humo`, `Da ${WATTS.solar} de energía a su manzana y a las de al lado, sin humo. Máximo 2.`],
    reactor: [`Da ${WATTS.reactor}{e} a toda la ciudad`, `Da ${WATTS.reactor} de energía a toda la ciudad, esté donde esté, y no echa humo. Máximo 1.`],
    vivienda: ['Duermen 4{h}', 'Casa para 4 humanos. Si está a oscuras, no se muda nadie nuevo; los que ya viven en ella se quedan.'],
    pisos: ['Duermen 8{h}', 'Casa para 8 humanos en una sola casilla. Si están a oscuras, no se muda nadie nuevo; los que ya viven en ellos se quedan.'],
    plaza: ['2 servicios', 'Vale por dos servicios. Sin energía, la fuente se para y vale por uno.'],
    huerto: ['+2{aguaL} y +1{oxigeno} por lluvia. Limpia', 'Cada lluvia da 2 agua y 1 oxígeno, y limpia el humo de su manzana y algo el de las de al lado.'],
    planta: ['+1% de aire, y otro por cada 2{gas}. Limpia', 'Cada lluvia da +1% de atmósfera, y +1% más por cada 2 gas (gasta hasta 6). También limpia el humo de alrededor. Sin energía solo da el primer 1%.'],
    jardin: ['+2{oxigeno} y +1% de aire. Limpia el doble', 'Cada lluvia da 2 de oxígeno y +1% de atmósfera, sin gastar nada. Limpia el doble de humo que un huerto. Sin energía da 1 de oxígeno y limpia la mitad.'],
    invernadero: [null, 'Da lo mismo que dos huertos, limpia el doble de humo y no se hiela.'],
    molino: [null, 'Saca agua del suelo: +3 por lluvia, y el doble en el desierto, donde sopla el viento. También limpia el humo de alrededor.'],
    depuradora: [null, 'Limpia el agua sucia, +5 de agua por lluvia, y el doble de humo que un huerto. No se hiela.'],
    fusor: [null, 'Derrite el hielo: da agua y oxígeno. No echa humo.'],
    vivero: [null, 'Hace coral con sal y agua. No echa humo.'],
    nave: [null, 'Casa para 4 máquinas: los humanos solo vienen si hay más máquinas que humanos. El humo no les molesta, pero a oscuras no se muda ninguna nueva.'],
    mixta: [null, 'Casa para 4 humanos y 4 máquinas: se conocen en el ascensor. A oscuras no se muda nadie nuevo.'],
  };
  for (const [id, [gist, desc]] of Object.entries(TEXT)) { if (gist) R.BUILDINGS[id].gist = gist; R.BUILDINGS[id].desc = desc; }
  const s = (n) => (n === 1 ? '' : 's'), D = () => R.BUILDINGS, isMachine = (b) => !!D()[b.type].machine, size = (b) => (b.big ? BIG.work : 1);
  const home = (b) => !!(D()[b.type].beds || D()[b.type].robots), helpers = (b) => (HANDS * (D()[b.type].beds || D()[b.type].robots)) / 4; // a cuántas máquinas ayuda una casa, de humanos o de máquinas
  const pct = (v) => Math.round(v * 100) + '%';

  // lo que ya hacía cada máquina por su cuenta (js/plant.js)
  const was = Object.getOwnPropertyDescriptors(R.Plant.prototype), old = (name) => was[name].value;

  Object.defineProperties(R.Plant.prototype, Object.getOwnPropertyDescriptors({
    beside(a, b) { return nearOf(this.city)[a * 5 + b].map((i) => [Math.floor(i / 5), i % 5]); },

    // ---------- quién se conecta con quién ----------
    // se calcula una vez y se guarda hasta que cambia algo en la ciudad
    get web() {
      const c = this.city, key = [c.version, c.d.buildings.length, c.pop, c.machines].join('|');
      if (!this._web || this._web.key !== key || this._web.of !== c.d) this._web = Object.assign(this.weave(), { key, of: c.d });
      return this._web;
    },
    weave() {
      const city = this.city, N = nearOf(city), at = (b) => { const [x, y] = this.parcel(b.c, b.r); return x * 5 + y; };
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
      // users: quién la gasta, por orden: si no hay para todos, los últimos se quedan sin ella
      const share = (sources, users, needs) => {
        const src = sources.map(([b, cap]) => ({ b, cap, at: at(b), far: b.type === FAR, to: [] })), got = new Map();
        const take = (m, seen) => {
          for (const q of src) {
            if (seen.has(q) || !(q.far || reach(q.at, at(m)))) continue; // m: quien la gasta
            seen.add(q);
            if (q.to.length < q.cap) { q.to.push(m); return true; }
            for (let i = 0; i < q.to.length; i++) if (q.to[i] !== m && take(q.to[i], seen)) { q.to[i] = m; return true; }
          }
          return false;
        };
        for (const m of users) {
          const need = needs(m); let k = 0;
          while (k < need && take(m, new Set())) k++;
          if (k < need) for (const q of src) q.to = q.to.filter((o) => o !== m);
        }
        for (const q of src) for (const m of q.to) { const l = got.get(m) || []; if (!l.includes(q.b)) l.push(q.b); got.set(m, l); }
        got.src = src;
        return got;
      };
      const homes = on.filter((b) => city.occupied(b));
      // la luz de las casas es lo primero; luego, las máquinas, y los parques al final
      const rank = (b) => (home(b) ? 0 : isMachine(b) ? 1 : 2), users = on.filter((b) => this.uses(b)).sort((a, b) => rank(a) - rank(b));
      // los generadores mayores van primero: así uno nuevo se nota aunque los pequeños ya llegaran a todo
      const power = share(on.filter((b) => WATTS[b.type]).map((b) => [b, WATTS[b.type]]).sort((x, y) => y[1] - x[1]), users, (b) => this.uses(b));
      const hands = share(homes.map((b) => [b, helpers(b)]), ms.filter((m) => power.has(m)).concat(ms.filter((m) => !power.has(m))), (m) => (m.big ? BIG.need : 1));
      // humo y limpieza de cada manzana
      const smoke = Array(25).fill(0), clean = Array(25).fill(0);
      const spread = (l, i, [here, by], k) => { l[i] += here * k; for (const j of N[i]) l[j] += by * k; };
      for (const b of on) {
        if (this.dirty(b)) spread(smoke, at(b), SMOKE, b.big ? BIG.smoke : 1);
        if (CLEAN[b.type]) spread(clean, at(b), WASH, CLEAN[b.type] * (b.type === 'jardin' && !power.has(b) ? 0.5 : 1));
      }
      return { chain, chains: chains.filter((l) => l.length > 1), power, hands, users, smoke, clean };
    },
    // lo que echa humo
    dirty(b) { return b.type === 'central' || (isMachine(b) && D()[b.type].kind === 'trabajo'); },
    // energía que gasta un edificio, y si le llega
    uses(b) { return isMachine(b) ? (b.big ? BIG.need : 1) : USES[b.type] || 0; },
    served(b) { return !this.uses(b) || this.web.power.has(b); },
    // los que funcionan, pero sin energía
    get dark() { return this.web.users.filter((b) => !this.web.power.has(b)); },
    // toda la ciudad: lo que se gasta y lo que dan los generadores
    get watts() { const w = this.web; return { use: w.users.reduce((n, b) => n + this.uses(b), 0), cap: w.power.src.reduce((n, q) => n + q.cap, 0) }; },
    // un generador se cambia por el siguiente en el mismo sitio
    upgradeCost(b) { const to = NEXT[b.type]; return to && this.city.unlocked(to) ? this.city.cost(to) : null; },
    upgrade(b) {
      const cost = this.upgradeCost(b);
      if (!cost || !this.ok(b) || !this.city.canPay(cost)) return false;
      this.city.pay(cost); b.type = NEXT[b.type]; this.city.version++;
      return true;
    },
    chainOf(b) { const l = this.web.chain.get(b) || [b]; return l.reduce((n, o) => n + size(o), 0); },
    get longest() { return this.list.reduce((n, b) => Math.max(n, this.chainOf(b)), 0); },

    // ---------- lo que da cada manzana ----------
    quarter(a, b) {
      const city = this.city, w = this.web, i = a * 5 + b, list = this.inBlock(a, b), on = list.filter((o) => city.works(o));
      const homes = on.reduce((n, o) => n + (D()[o.type].beds || 0) / 4, 0), dirt = w.smoke[i], clean = w.clean[i], smoke = homes > 0 && dirt > clean, full = homes >= 2 && !smoke && clean > 0;
      return { a, b, list, on, homes, dirt, clean, smoke, full, used: list.reduce((n, o) => n + size(o), 0), humans: (full ? 1 : 0) - (smoke ? 1 : 0),
        spare: ['power', 'hands'].map((k) => w[k].src.filter((o) => o.far || o.at === i || nearOf(city)[i].includes(o.at)).reduce((n, o) => n + o.cap - o.to.length, 0)) }; // corriente y manos sin usar que llegan aquí
    },
    // de dónde sale el producto de más de una máquina: [qué, cuánto, color]
    extras(b) {
      const city = this.city, out = [], n = this.chainOf(b), lv = this.levels(b), add = (name, v, kind) => { if (v > 0) out.push([name, v, kind]); };
      add(`cadena de ${n}`, Math.min(CHAIN_MAX, CHAIN * (n - 1)), 'trabajo');
      if (b.big) add('fábrica grande', BIG.plus, 'trabajo');
      add(b.big ? 'niveles' : `nivel ${lv[0]}`, lv.reduce((q, l) => q + LEVEL[l], 0) / lv.length);
      add('ingenieros', Math.min(ENGINEER_MAX, ENGINEER * (city.d.humans.ingeniero + city.others('ingeniero'))));
      add('escuela', Math.min(SCHOOL_MAX, SCHOOL * city.working('escuela')), 'barrio');
      return out;
    },

    // ---------- trabajos por lluvia ----------
    jobs(b) { return ((this.served(b) ? JOBS : SLOW) + (this.web.hands.has(b) ? EXTRA : 0)) * size(b); },
    left(b) { return Math.max(0, this.jobs(b) - (b.did || 0)); },
    recipe(b) { const r = old('recipe').call(this, b); if (b.big) r.time /= BIG.work; return r; },
    block(b) { return this.ok(b) && this.limit(b.type) && !this.left(b) ? 'descanso' : old('block').call(this, b); },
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
    mates(b) { return isMachine(b) && !b.big ? this.inBlock(...this.parcel(b.c, b.r)).filter((o) => o.type === b.type && !o.big && this.ok(o)) : []; },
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
      const b = { type, c, r, state: 'ok' }, d = D()[type], l = this.city.d.buildings, good = [], bad = [];
      if (!d.kind) return [good, bad];
      if (this.city.frozen(b)) return [good, ['Se helará: pon antes una estufa']];
      const cold = this.inBlock(...this.parcel(c, r)).filter((o) => this.city.frozen(o)).length;
      const look = () => ({ q: this.quarter(...this.parcel(c, r)), appeal: this.appeal, dark: this.dark, w: this.web });
      const before = look(); l.push(b); const after = look(), n = d.machine ? this.chainOf(b) : 0, ok = this.served(b), use = this.uses(b), free = WATTS[type] ? after.w.power.src.find((q) => q.b === b) : null, mates = this.mates(b).length, w = after.w;
      l.pop();
      if (n > 1) good.push(`Cadena de ${n}: +${pct(Math.min(CHAIN_MAX, CHAIN * (n - 1)))} cada una`);
      if (mates >= BIG.work) good.push('Ya se podrán fundir en una grande');
      if (use && ok) good.push('Le llega energía');
      if (!ok) bad.push(home(b) ? 'A oscuras: nadie se mudará aquí' : 'Sin energía: irá a medias');
      if (d.machine && w.hands.has(b)) good.push('Con manos: trabajará más');
      if (free) { const k = before.dark.length - after.dark.length; if (k > 0) good.push(`Da energía a ${k} que no tenía${k > 1 ? 'n' : ''}`); if (free.to.length < free.cap) good.push(`Le sobrará${free.cap - free.to.length > 1 ? 'n' : ''} ${free.cap - free.to.length} de energía para ${type === FAR ? 'el resto de la ciudad' : 'lo de alrededor'}`); }
      if (home(b)) { const N = nearOf(this.city), i = this.at25(b), k = this.list.filter((o) => this.ok(o) && !before.w.hands.has(o) && (this.at25(o) === i || N[i].includes(this.at25(o)))).length, m = Math.min(k, helpers(b)); if (m) good.push(`Manos para ${m} máquina${s(m)} cuando viva alguien`); }
      const lost = after.dark.find((o) => o !== b && !before.dark.includes(o)); // no hay para todos: otro se queda sin ella
      if (lost) bad.push(`No hay energía para todo: se quedará sin ella otro edificio (${D()[lost.type].short.toLowerCase()})`);
      const more = after.appeal - before.appeal;
      if (more > 0) good.push(after.q.full && !before.q.full ? `Casas con aire limpio: +${more} humano${s(more)}` : `Quita humo: +${more} humano${s(more)}`);
      if (more < 0) bad.push(`Humo en las casas: −${-more} humano${s(-more)}`);
      if (type === 'estufa' && cold) good.push(`Deshiela ${cold}`);
      if (type === 'cupula' && before.q.list.length) good.push(`Protege ${before.q.list.length}`);
      return [good, bad];
    },
    at25(b) { const [x, y] = this.parcel(b.c, b.r); return x * 5 + y; },

    // un consejo: { text, c, r, kind }
    advice() {
      const city = this.city, w = this.web, N = nearOf(city), blds = city.d.buildings, free = (i) => this.tilesOf(Math.floor(i / 5), i % 5).find(([c, r]) => this.owns(c, r) && !city.sea(c, r) && !city.at(c, r));
      const can = (id) => city.unlocked(id) && !city.full(id), tip = (l, text, kind) => { for (const i of l) { const t = free(i); if (t) return { text, kind, c: t[0], r: t[1] }; } return null; };
      const broken = blds.find((b) => b.state !== 'ok' && city.canPay(city.repairCost(b)));
      if (broken) return { text: `Hay averías (${D()[broken.type].short.toLowerCase()}): mientras no se repare, no funciona ni conecta`, c: broken.c, r: broken.r };
      const cold = blds.find((b) => city.frozen(b));
      if (cold && can('estufa')) return { text: `Aquí hay algo helado (${D()[cold.type].short.toLowerCase()}): esta manzana necesita una estufa`, c: cold.c, r: cold.r, kind: 'vida' };
      const all = [...Array(25).keys()], fit = city.def.cold ? all.filter((i) => city.warm(2 * Math.floor(i / 5), 2 * (i % 5))) : all, warm = (l) => l.filter((i) => fit.includes(i)); // donde no se helaría
      const stove = () => (city.def.cold && can('estufa') && !fit.some(free) ? tip(all, 'No queda sitio caliente: aquí iría bien otra estufa', 'vida') : null);
      for (const b of this.dark) {
        const i = this.at25(b), l = [i, ...N[i]], name = D()[b.type].short.toLowerCase(), what = home(b) ? 'Hay una casa a oscuras y nadie se mudará a ella' : `Hay un edificio sin energía (${name}) y va a medias`;
        const small = blds.find((o) => NEXT[o.type] && this.ok(o) && l.includes(this.at25(o)) && this.upgradeCost(o) && city.canPay(this.upgradeCost(o)));
        if (small) return { text: `${what}: mejora este generador`, c: small.c, r: small.r, kind: 'trabajo' };
        const t = tip(l, `${what}: aquí un generador se la daría`, 'trabajo'); if (t) return t;
      }
      const greens = Object.keys(CLEAN).filter(can);
      for (const q of this.quarters) if (q.smoke && greens.length) { const i = q.a * 5 + q.b, t = tip(warm([i, ...N[i]]), 'Llega humo a unas casas: aquí iría bien algo verde, como un huerto', 'vida'); if (t) return t; }
      for (const b of this.list) { const m = this.mates(b); if (m.length >= BIG.work && city.canPay(BIG.cost)) return { text: `Aquí hay 3 iguales (${D()[b.type].short.toLowerCase()}): se pueden fundir en una fábrica grande`, c: b.c, r: b.r, kind: 'trabajo' }; }
      const f = city.forecast(), clean = [...fit].sort((x, y) => w.smoke[x] - w.clean[x] - w.smoke[y] + w.clean[y]);
      if (f.low === 'casa' && f.bots < f.free) return tip([...all].sort((x, y) => w.smoke[y] - w.smoke[x]), 'Solo vienen humanos si hay más máquinas que ellos: aquí iría bien una nave', 'casa');
      const more = stove(); if (more) return more;
      if (f.low === 'casa') return tip(clean, 'Falta sitio para más gente: aquí una casa tendría el aire limpio', 'casa');
      if (f.low === 'vida') return tip([...fit].sort((x, y) => w.smoke[y] - w.smoke[x]), 'Falta agua o aire: aquí iría bien algo de vida', 'vida');
      for (const q of this.quarters) if (q.homes >= 1 && !q.full && greens.length) { const i = q.a * 5 + q.b, t = q.homes < 2 ? tip(warm([i]), 'Con dos casas y algo verde en la misma manzana, viene un humano más', 'casa') : tip(warm([i, ...N[i]]), 'Estas casas no tienen nada verde cerca: con algo que limpie, viene un humano más', 'vida'); if (t) return t; }
      return tip(clean, 'Para que venga más gente, aquí iría bien algo morado', 'barrio');
    },
  }));

  // ---------- la ciudad ----------
  Object.defineProperties(R.City.prototype, Object.getOwnPropertyDescriptors({
    // las casillas de un edificio: una grande ocupa tres
    cells(b) { return [b].concat(b.big || []); },
    at(c, r) { return this.d.buildings.find((b) => (b.c === c && b.r === r) || (b.big && b.big.some((o) => o.c === c && o.r === r))) || null; },
  }));
  Object.assign(R.City.prototype, {
    // cómo se dibuja: 0, no gasta energía o da igual; 1, casa con luz; 2, sin energía
    light(b) { const p = this.plant; return !this.works(b) || !p.uses(b) ? 0 : !p.served(b) ? 2 : home(b) ? 1 : 0; },
    dim(type) { return this.list(type).filter((b) => this.light(b) === 2).length; }, // cuántos hay sin energía
  });
  const repair = R.City.prototype.repairCost;
  // al quitar una grande se devuelve la mitad de las tres máquinas y de la fusión
  const refund = R.City.prototype.refund;
  R.City.prototype.refund = function (b) { const out = refund.call(this, b); if (b.big) { for (const k in out) out[k] *= BIG.work; for (const [k, v] of Object.entries(BIG.cost)) out[k] = (out[k] || 0) + Math.floor(v / 2); } return out; };
  // un generador averiado apaga medio barrio: se repara sin pasar por la mesa
  R.City.prototype.repairCost = function (b) { const out = repair.call(this, b); if (out.cable && WATTS[b.type]) { const { cable, bloque, acero } = out; for (const k in out) delete out[k]; Object.assign(out, bloque ? { bloque } : { acero }, { hierro: cable }); } if (b.big) for (const k in out) out[k] *= BIG.work; return out; };
})();
