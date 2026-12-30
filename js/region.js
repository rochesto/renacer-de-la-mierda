// LA REGIÓN: lo que une las cinco ciudades.
// Terreno que se compra, aleaciones, trenes entre ciudades, grandes obras y drones.
(function () {
  const R = (window.R = window.R || {});

  // ---------- más máquinas: una por ciudad ----------
  Object.assign(R.BUILDINGS, {
    vidrio: { machine: true, needs: 'desierto', name: 'Horno de vidrio', short: 'Vidriera', cost: { bloque: 4, acero: 2 }, desc: 'Hace vidrio con arena.' },
    caldera: { machine: true, needs: 'helada', name: 'Caldera', short: 'Caldera', cost: { bloque: 4, acero: 2 }, desc: 'Hace calor con carbón.' },
    vivero: { machine: true, needs: 'costa', name: 'Vivero de coral', short: 'Vivero', cost: { bloque: 4, acero: 2 }, desc: 'Hace coral con sal y agua.' },
    ensambla: { machine: true, needs: 'capital', name: 'Ensambladora', short: 'Ensambladora', cost: { bloque: 4, acero: 3 }, desc: 'Hace núcleos con circuitos.' },
    dinamo: { special: true, only: 'piedra', name: 'Generador pequeño', short: 'Gen. pequeño', cost: { grava: 8, hierro: 2 }, desc: 'Da 4 de energía a su manzana y a las de al lado.' },
    central: { special: true, only: 'piedra', name: 'Central de vapor', short: 'Central', cost: { bloque: 6, cable: 3, vapor: 2, acero: 3 }, desc: 'En Piedra, da 20 de energía a su manzana y a las de al lado. Echa humo.' },
    generador: { special: true, name: 'Generador', short: 'Generador', cost: { bloque: 3, cable: 2, acero: 1 }, desc: 'Da corriente a su manzana: las máquinas que haya en ella dan un 50% más. En Piedra, da 10 de energía.' },
    laser: { special: true, max: 2, needs: 'helada', name: 'Torre láser', short: 'Láser', cost: { lente: 2, cable: 2, acero: 3 }, desc: 'Mientras llueve en esta ciudad, rompe sola los 3 meteoritos más grandes de cada oleada. Máximo 2.' },
    reactor: { special: true, max: 1, needs: 'capital', name: 'Reactor', short: 'Reactor', cost: { combustible: 3, cable: 2, acero: 4 }, desc: 'Todas las máquinas de la ciudad dan un 50% más. En Piedra, da 60 de energía a toda la ciudad.' },
    solar: { special: true, max: 2, needs: 'desierto', name: 'Central solar', short: 'Solar', cost: { espejo: 3, cable: 2, acero: 2 }, desc: 'Todas las máquinas de la ciudad dan un 20% más. En Piedra, da 15 de energía a su manzana y a las de al lado. Máximo 2.' },
    drones: { special: true, max: 3, roam: true, name: 'Centro de drones', short: 'Drones', cost: { acero: 2, bateria: 2 }, desc: 'Un dron hace la tarea que elijas al acabar cada lluvia, en todas las ciudades. Máximo 3.' },
    estacion: { special: true, max: 1, next: true, name: 'Estación de tren', short: 'Estación', cost: { armado: 4 }, at: { piedra: { blindado: 2 }, desierto: { termo: 2 }, helada: { nacar: 2 }, costa: { vivo: 2 } }, desc: 'Cuando estés en otra ciudad, esta te mandará su producto después de cada lluvia.' },
    reloj: { special: true, max: 1, only: 'piedra', needs: 'helada', name: 'Torre del reloj', short: 'Reloj', cost: { blindado: 4, termo: 4 }, desc: 'Gran obra. En todas las ciudades puede llegar un humano más por lluvia.' },
    acueducto: { special: true, max: 1, only: 'desierto', needs: 'costa', name: 'Acueducto', short: 'Acueducto', cost: { termo: 4, nacar: 4 }, desc: 'Gran obra. +3 agua y +2 oxígeno por lluvia en todas las ciudades.' },
    observatorio: { special: true, max: 1, only: 'helada', needs: 'capital', name: 'Observatorio', short: 'Observatorio', cost: { nacar: 4, vivo: 4 }, desc: 'Gran obra. La cámara lenta dura un 15% más en todas las lluvias.' },
    puerto: { special: true, max: 1, only: 'costa', needs: 'capital', name: 'Gran puerto', short: 'Puerto', cost: { armado: 6, vivo: 4 }, desc: 'Gran obra. Los trenes traen la mitad más.' },
  });
  R.WORKS = ['reloj', 'acueducto', 'observatorio', 'puerto'];

  // ---------- aleaciones: se hacen a mano en la mesa de fusiones (js/fusion.js) ----------
  R.ALLOYS = {
    armado: { name: 'Hormigón armado', short: 'Armado', color: '#c8a878' },
    bateria: { name: 'Baterías', short: 'Batería', color: '#ffd24d' },
    blindado: { name: 'Cristal blindado', short: 'Blindado', color: '#9ce8ff' },
    termo: { name: 'Placa térmica', short: 'Térmica', color: '#ff9c50' },
    nacar: { name: 'Nácar', short: 'Nácar', color: '#ffb8d8' },
    vivo: { name: 'Circuito vivo', short: 'Vivo', color: '#7cffb0' },
    cable: { name: 'Cable', short: 'Cable', color: '#ff9c50' },
    ladrillo: { name: 'Ladrillos', short: 'Ladrillos', one: 'ladrillo', color: '#e06848' },
    lente: { name: 'Lentes', short: 'Lentes', one: 'lente', color: '#b0f4ff' },
    medicina: { name: 'Medicina', short: 'Medicina', color: '#c89cff' },
    combustible: { name: 'Combustible', short: 'Combustible', color: '#b8f850' },
    vapor: { name: 'Vapor', short: 'Vapor', color: '#dce8f4' },
    barro: { name: 'Barro', short: 'Barro', color: '#a0683c' },
    musgo: { name: 'Musgo', short: 'Musgo', color: '#6cc84c' },
    tierra: { name: 'Tierra fértil', short: 'Tierra', color: '#8c5430' },
    electroiman: { name: 'Electroimanes', short: 'Imanes', el: 'Electroimán', one: 'electroimán', color: '#f05c5c' },
    neon: { name: 'Neón', short: 'Neón', color: '#ff70d0' },
    ceramica: { name: 'Cerámica', short: 'Cerámica', color: '#f4e0c8' },
    espejo: { name: 'Espejos', short: 'Espejos', el: 'Espejo', one: 'espejo', color: '#d0ecff' },
    filtro: { name: 'Filtros', short: 'Filtros', el: 'Filtro', one: 'filtro', color: '#a8a0b8' },
    fibra: { name: 'Fibra de carbono', short: 'Fibra', color: '#7c80a0' },
    alga: { name: 'Algas', short: 'Algas', el: 'Alga', one: 'alga', color: '#30b088' },
    holograma: { name: 'Hologramas', short: 'Hologramas', el: 'Holograma', one: 'holograma', color: '#70f0ff' },
    plasma: { name: 'Plasma', short: 'Plasma', color: '#c070ff' },
  };
  for (const [k, a] of Object.entries(R.ALLOYS)) R.MAT_INFO[k] = Object.assign({}, a);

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
    fusionar: { name: 'Fusionar', desc: 'hace 2 de cada aleación que conozcas si tienes menos de 6. Solo usa lo que pase de 12' },
    mezclar: { name: 'Mezclar', desc: 'rehace tu última pieza cuando se acaba' },
  };
  const RAW = { rock: 'grava', metal: ['hierro', 'niquel'], ice: 'agua', gas: 'gas', sand: 'arena', coal: 'carbon', salt: 'sal', sat: 'chip' };
  // todo lo que cae en una ciudad, con lo de las vetas
  R.rawOf = (def) => [...new Set(def.meteors.flatMap(([t]) => (RAW[t] ? [].concat(RAW[t], R.VEINS[t] ? R.VEINS[t][0] : []) : [])))];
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

    // lo que mandará esta ciudad en tren cuando te vayas: cuenta el nivel de sus máquinas y sus manzanas completas
    get cargo() {
      const t = R.TRAINS[this.city.id];
      if (!t || !this.city.working('estacion')) return null;
      const n = 3 + this.list.filter((b) => this.ok(b) && t[1].includes(b.type)).reduce((q, b) => q + (b.lvl || 1) + (b.big || []).reduce((n, o) => n + (o.lvl || 1), 0), 0) + Math.min(3, this.fullCount);
      return [t[0], Math.min(12, n)];
    },
    leave() { this.save.trains = this.save.trains || {}; const c = this.cargo; if (c) this.save.trains[this.city.id] = c; else delete this.save.trains[this.city.id]; },
    // lo que se enseña en el almacén de la ciudad: lo que cae aquí, lo básico, lo de aquí y las aleaciones
    useful() {
      const own = { desierto: ['vidrio'], helada: ['calor'], costa: ['coral'], capital: ['vidrio', 'calor', 'coral', 'nucleo'] }[this.city.id] || [];
      return [...new Set(R.rawOf(this.city.def).concat('bloque', 'acero', 'aguaL', 'oxigeno', own, Object.keys(R.ALLOYS).filter((k) => this.save.stock[k] > 0)))];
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
      for (const b of R.listAll(this.save, 'drones')) if (b.state === 'ok') { const t = this.task(b); if (t) rep.drones.push(t); }
    },
    task(b) {
      const s = this.save.stock, kind = R.TASKS[b.task] ? b.task : 'recoger';
      if (kind === 'recoger') {
        const k = R.rawOf(this.city.def).sort((a, c) => s[a] - s[c])[0];
        this.add(k, 10); return `+10 ${R.MAT_INFO[k].name.toLowerCase()}`;
      }
      if (kind === 'reparar') { const n = this.city.d.buildings.filter((o) => o.state !== 'ok' && this.city.repair(o)).length; return n ? `${n} reparado${n > 1 ? 's' : ''}` : ''; }
      const mix = new R.Fusion(this.save);
      mix.onMade = (k, v) => this.count(k, v);
      if (kind === 'fusionar') {
        const done = [];
        for (const k of Object.keys(R.ALLOYS)) {
          if (!mix.has(k) || s[k] >= 6) continue;
          let n = 0; while (n < 2 && R.TREE[k].mix.every((m) => s[m] > 12) && mix.make(k)) n++;
          if (n) done.push(`${n} de ${R.ALLOYS[k].name.toLowerCase()}`);
        }
        return done.length ? 'fusión de ' + done.join(' y ') : '';
      }
      const p = mix.d.last;
      if (!p || mix.count(p) || !R.PIECES[p] || !mix.make(p)) return '';
      return 'otra pieza: ' + R.PIECES[p].name;
    },
    count(k, v) { if (this.onMade) this.onMade(k, v); },
  }));

})();
