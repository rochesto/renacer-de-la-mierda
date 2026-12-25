// Fase 3: CIUDAD.
// Cuadrícula isométrica donde se construye. La ciudad avanza un turno al acabar cada
// lluvia (sin esperas de tiempo real): los huertos producen, las plantas convierten gas
// en atmósfera y llegan humanos si hay casa, agua y aire.
(function () {
  const R = (window.R = window.R || {});

  const SIDE = 10;           // casillas por lado; al principio solo son tuyas las del centro (js/region.js)
  const TW = 28, TH = 14;    // tamaño de una casilla en píxeles lógicos
  const SW = R.BUILDING_W, SH = R.BUILDING_H;
  const HOUSE = 4;           // humanos por vivienda
  const WATER = 2;           // agua que gasta cada humano al llegar
  const BREATHABLE = 50;     // con esta atmósfera ya no hace falta oxígeno
  const PLANT_BASE = 1, GAS_PER = 2, PLANT_GAS = 6; // +1% siempre y +1% más por cada 2 gas
  // desgaste que avería un edificio en una misma lluvia: 2 medianos, o 1 mediano y 30 pequeños
  const WEAR_MAX = 60, WEAR = { 1: 1, 2: 30 };
  const SERVICE_PER = 6;     // humanos por cada servicio que piden
  const SHORE = 8;           // en la costa solo son tierra las casillas del fondo (c + r <= SHORE)
  const TRADE = [10, 5], TRADE_MIN = 25; // mercado: lo que da por lo que trae, y cuánto tiene que haber para que sobre
  const WELL = 3;            // agua de un molino
  const CATCH = { coral: 2, sal: 4 }; // lo que trae un barco
  const RUIN_MIN = 4;        // con menos edificios nada se destruye del todo

  const OK = 'ok', BROKEN = 'averiado', RUIN = 'destruido';

  // cada ciudad tiene su atmósfera, sus edificios y su lluvia; el almacén viaja con el robot
  R.CITIES = {
    piedra: {
      name: 'Ciudad de piedra', short: 'Piedra', next: 'desierto', meteors: [['rock', 50], ['metal', 25], ['ice', 15], ['gas', 10]],
      ending: 'Los humanos han vuelto a encender las ventanas. Uno de ellos ha pintado un sol en la chapa del robot.', gift: 'UN SOL',
    },
    desierto: {
      name: 'Ciudad del desierto', short: 'Desierto', after: 'piedra', next: 'helada', wind: true, extra: { vivienda: { vidrio: 5 }, pisos: { vidrio: 4 }, planta: { vidrio: 4 }, huerto: { vidrio: 3 }, mural: { vidrio: 2 }, escuela: { vidrio: 3 }, bomberos: { vidrio: 3 }, plaza: { vidrio: 5 } }, meteors: [['sand', 35], ['rock', 25], ['metal', 20], ['ice', 10], ['gas', 10]],
      ending: 'Bajo las cúpulas hay sombra, agua y música. Los humanos echan de menos el mar, así que le han pintado unas olas al robot.', gift: 'UNAS OLAS',
    },
    helada: {
      name: 'Ciudad helada', short: 'Ciudad helada', after: 'desierto', next: 'costa', cold: true, extra: { vivienda: { calor: 3 }, pisos: { calor: 4 }, planta: { calor: 3 }, huerto: { calor: 2 }, mural: { calor: 2 }, escuela: { calor: 2 }, bomberos: { calor: 2 }, plaza: { calor: 4 } }, meteors: [['ice', 24], ['coal', 27], ['rock', 20], ['metal', 21], ['gas', 8]],
      ending: 'La nieve se queda fuera. Los humanos le han pintado un copo al robot y le han tejido una bufanda. Las máquinas no pasan frío, pero no se la quita.', gift: 'UN COPO Y UNA BUFANDA',
    },
    costa: {
      name: 'Ciudad de la costa', short: 'Costa', after: 'helada', next: 'capital', sea: true, extra: { vivienda: { coral: 3 }, pisos: { coral: 4 }, planta: { coral: 3 }, huerto: { coral: 2 }, mural: { coral: 2 }, escuela: { coral: 2 }, bomberos: { coral: 2 }, plaza: { coral: 4 } }, meteors: [['salt', 30], ['rock', 24], ['metal', 20], ['ice', 16], ['gas', 10]],
      ending: 'El mar vuelve a estar limpio y hay barcos en el puerto. Los humanos le han puesto al robot una gorra de capitán. No sabe nadar, pero ya le están construyendo un bote.', gift: 'UNA GORRA DE CAPITAN',
    },
    capital: {
      name: 'Capital de las máquinas', short: 'Capital', after: 'costa', peace: true, extra: { vivienda: { nucleo: 2 }, pisos: { nucleo: 3 }, planta: { nucleo: 3 }, huerto: { nucleo: 1 }, mural: { nucleo: 1 }, escuela: { nucleo: 2 }, bomberos: { nucleo: 2 }, plaza: { nucleo: 3 } }, meteors: [['sat', 28], ['rock', 21], ['metal', 17], ['ice', 10], ['gas', 9], ['sand', 5], ['coal', 5], ['salt', 5]],
      ending: 'Las máquinas y los humanos han firmado la paz. Nadie ha ganado esta vez, y por eso han ganado todos. Al robot le han pintado un corazón. Dice que no sabe para qué sirve, pero que no se lo quiten.', gift: 'UN CORAZON',
    },
  };
  // lo nuevo de cada ciudad, que se explica al llegar: [dibujo, título, texto]
  R.NEWS = {
    piedra: [
      ['bld:prensa', 'Máquinas', 'Descubre su producto en la mesa del taller. Se construyen aquí y trabajan solas con lo que recoges.'],
      ['bld:fusor', 'Vecinas que se ayudan', 'Pega dos máquinas por un lado y una puede ahorrar material a la otra. Al tocar una casilla verás qué conviene.'],
      ['bld:vivienda', 'Trabajadores', 'Una máquina pegada a una casa con humanos saca 1 extra cada 2 trabajos.'],
      ['bld:horno', 'Humo', 'Prensa, horno y hormigonera echan humo: por cada casa pegada llega un humano menos en cada lluvia. Un huerto o un mural junto a la casa lo limpia.'],
      ['bld:huerto', 'Hogar completo', 'Una casa con una máquina y un huerto o un mural al lado atrae a un humano más en cada lluvia.'],
      ['bld:planta', 'Terreno', 'Toca el terreno de fuera para comprarlo. Acerca y aleja con dos dedos o con los botones, y arrastra para moverte.'],
    ],
    desierto: [
      ['met:sand', 'Arenisca', 'Al lanzarla sale en abanico. Rota, deja arena.'],
      ['wind', 'Viento', 'De vez en cuando empuja lo que cae y arrastra tus montones hacia un lado.'],
      ['bld:vidrio', 'Vidrio', 'Descúbrelo en la mesa con la arena y construye su horno. Aquí casi todos los edificios lo piden.'],
      ['bld:cupula', 'Cúpula', 'Protege de los meteoritos las 8 casillas de alrededor.'],
      ['bld:estacion', 'Vuelve a Piedra', 'Con lo que descubras aquí se abren cosas en la anterior: la estación te mandará bloques en cada lluvia.'],
    ],
    helada: [
      ['met:coal', 'Carbón', 'Al lanzarlo, lo que rompe explota también. En la mesa da calor.'],
      ['snow', 'Ventisca', 'El suelo se hiela y el robot patina: frena antes de llegar.'],
      ['bld:estufa', 'Gran estufa', 'Lo que está helado no funciona. La estufa deshiela las 8 casillas de alrededor.'],
      ['bld:caldera', 'Caldera', 'Hace calor con carbón y echa humo. Las máquinas, los drones y las estaciones no se hielan.'],
      ['bld:reloj', 'Grandes obras', 'En las ciudades anteriores puedes levantar una obra que ayuda en todas.'],
    ],
    costa: [
      ['met:salt', 'Sal', 'Al romperse suelta cristales que persiguen a otros meteoritos.'],
      ['tide', 'Marea alta', 'Vas más lento, pero mientras dura nada aplasta tus montones ni daña la ciudad.'],
      ['bld:muelle', 'Muelle', 'Hay poca tierra. Toca una casilla de mar junto a la orilla para ganarla.'],
      ['bld:faro', 'Faro', 'Con él, la marea ya no te frena.'],
      ['bld:vivero', 'Vivero', 'Hace coral y además limpia el humo de las casas de al lado.'],
    ],
    capital: [
      ['met:sat', 'Satélite', 'Al romperse atrae lo que tiene cerca y lo hace chocar. Deja circuitos.'],
      ['sentry', 'Centinela', 'Tira rocas a tus montones. No es malo: dale con cualquier tiro y se hará amigo.'],
      ['bld:nave', 'Nave', 'Casa para máquinas. Los humanos solo vienen si hay más máquinas que ellos.'],
      ['bld:ensambla', 'Ensambladora', 'Hace núcleos. Con un horno y un electrolizador al lado gasta la mitad.'],
      ['bld:estacion', 'Algo de cada ciudad', 'El monumento pide vidrio, calor y coral. Si te faltan, pon estaciones en esas ciudades o vuelve y juega allí una lluvia.'],
    ],
  };
  // lo que llegó con las vetas: a quien ya había visitado la ciudad se le cuenta aparte
  R.NEWS_VEINS = {
    piedra: [
      ['vein:rock', 'Vetas', 'Algunos meteoritos llevan gemas de color. Al romperlos sueltan, además de lo suyo, otro material: en las rocas, cobre.'],
      ['bld:generador', 'Generador', 'Con cobre se hace cable, y con cable, un generador. Las máquinas que tenga pegadas van un 50% más rápido.'],
      ['bld:mercado', 'Mercado', 'Es un servicio y, además, cambia lo que te sobra por lo que te falta.'],
    ],
    desierto: [
      ['vein:sand', 'Arcilla', 'Sale de las vetas de la arenisca. Cocida, da ladrillos.'],
      ['bld:pisos', 'Pisos', 'Ocupan lo mismo que una vivienda y caben el doble de humanos.'],
      ['bld:molino', 'Molino', 'Saca agua del suelo en cada lluvia. En el desierto, con el viento, el doble.'],
    ],
    helada: [
      ['vein:coal', 'Diamantes', 'Salen de las vetas del carbón. Con ellos se tallan lentes y se hace una broca para el robot.'],
      ['bld:laser', 'Torre láser', 'Mientras llueve, rompe sola los meteoritos grandes que van a caer.'],
      ['bld:invernadero', 'Invernadero', 'Vale por dos huertos y no se hiela.'],
    ],
    costa: [
      ['vein:salt', 'Yodo', 'Sale de las vetas de la sal. Con agua se convierte en medicina.'],
      ['bld:hospital', 'Hospital', 'Vale por dos servicios. Con él, el robot se recupera antes de los golpes.'],
      ['bld:barco', 'Barco', 'Va en el mar, junto a la orilla o a un muelle. Trae coral y sal en cada lluvia.'],
    ],
    capital: [
      ['vein:sat', 'Uranio', 'Sale de las vetas de los satélites. Dentro de acero es combustible.'],
      ['bld:reactor', 'Reactor', 'Todas las máquinas de la ciudad van un 50% más rápido.'],
      ['bld:mixta', 'Torre mixta', 'Casa para 4 humanos y 4 máquinas a la vez.'],
    ],
  };
  for (const id in R.NEWS_VEINS) R.NEWS[id] = R.NEWS[id].concat(R.NEWS_VEINS[id]);
  R.cityVisited = (save, id) => save.at === id || !!(save.cities && save.cities[id]);
  // beds: humanos que caben; robots: máquinas que caben
  R.BUILDINGS = {
    planta: { name: 'Planta de atmósfera', short: 'Planta', cost: { bloque: 3, acero: 3 }, desc: `Cada lluvia da +${PLANT_BASE}% de atmósfera, y +1% más por cada ${GAS_PER} gas (gasta hasta ${PLANT_GAS}).` },
    vivienda: { beds: HOUSE, name: 'Vivienda', short: 'Vivienda', cost: { bloque: 4, acero: 1 }, desc: `Casa para ${HOUSE} humanos.` },
    huerto: { name: 'Huerto', short: 'Huerto', cost: { bloque: 2, aguaL: 4 }, desc: 'Cada lluvia da 2 agua y 1 oxígeno. Los agricultores lo mejoran.' },
    cupula: { name: 'Cúpula de cristal', short: 'Cúpula', needs: 'desierto', cost: { vidrio: 6, acero: 2 }, desc: 'Protege de los meteoritos las 8 casillas de alrededor. Ella sí se puede romper.' },
    estufa: { name: 'Gran estufa', short: 'Estufa', only: 'helada', cost: { calor: 3, acero: 2 }, desc: 'Deshiela las 8 casillas de alrededor. En esta ciudad, lo que está helado no funciona.' },
    muelle: { name: 'Muelle', short: 'Muelle', only: 'costa', pier: true, cost: { coral: 1, bloque: 3 }, desc: 'Gana una casilla al mar. Encima se puede construir.' },
    nave: { robots: HOUSE, name: 'Nave de máquinas', short: 'Nave', only: 'capital', cost: { nucleo: 3, acero: 3 }, desc: `Casa para ${HOUSE} máquinas. Los humanos solo vienen si hay más máquinas que humanos.` },
    monumento: { name: 'Monumento a la paz', short: 'Monumento', only: 'capital', cost: { vidrio: 5, calor: 5, coral: 5, nucleo: 5 }, desc: 'Hecho con algo de cada ciudad. Aquí se firma la paz.' },
    faro: { name: 'Faro', short: 'Faro', only: 'costa', service: 1, cost: { coral: 4, acero: 3 }, desc: 'Servicio. Su luz guía al robot: con la marea alta ya no va más lento.' },
    escuela: { name: 'Escuela', short: 'Escuela', pop: 5, service: 1, cost: { bloque: 4, acero: 2 }, desc: 'Servicio. Las máquinas van un 10% más rápido.' },
    bomberos: { name: 'Parque de bomberos', short: 'Bomberos', pop: 7, service: 1, cost: { bloque: 4, acero: 2, aguaL: 3 }, desc: 'Servicio. Después de cada lluvia repara gratis un edificio con averías.' },
    plaza: { name: 'Plaza con fuente', short: 'Plaza', pop: 10, service: 2, cost: { bloque: 5, aguaL: 4, niquel: 3 }, desc: 'Vale por dos servicios.' },
    mural: { name: 'Mural', short: 'Mural', cost: { bloque: 3, niquel: 4 }, desc: 'Atrae a un humano más por lluvia.' },
    mercado: { name: 'Mercado', short: 'Mercado', service: 1, cost: { bloque: 4, cobre: 6 }, desc: `Servicio. Después de cada lluvia cambia ${TRADE[0]} de lo que más te sobra por ${TRADE[1]} de lo que menos tienes.` },
    pisos: { beds: 2 * HOUSE, name: 'Bloque de pisos', short: 'Pisos', needs: 'desierto', cost: { ladrillo: 3, acero: 3, bloque: 3 }, desc: `Casa para ${2 * HOUSE} humanos en una sola casilla.` },
    molino: { name: 'Molino de viento', short: 'Molino', needs: 'desierto', cost: { ladrillo: 2, cable: 1, acero: 2 }, desc: `Saca agua del suelo: +${WELL} por lluvia, y el doble en el desierto, donde sopla el viento.` },
    invernadero: { green: true, warm: true, name: 'Invernadero', short: 'Invernadero', needs: 'helada', cost: { vidrio: 4, calor: 2, aguaL: 4 }, desc: 'Da lo mismo que dos huertos, limpia el humo y no se hiela.' },
    hospital: { name: 'Hospital', short: 'Hospital', needs: 'costa', service: 2, cost: { medicina: 3, bloque: 5, acero: 2 }, desc: 'Vale por dos servicios. Y el robot se levanta antes de los golpes.' },
    barco: { boat: true, max: 3, name: 'Barco de pesca', short: 'Barco', only: 'costa', cost: { cobre: 5, acero: 3, sal: 6 }, desc: `Va en el mar, junto a la orilla o a un muelle. En cada lluvia trae ${CATCH.coral} de coral y ${CATCH.sal} de sal. Máximo 3.` },
    mixta: { beds: HOUSE, robots: HOUSE, name: 'Torre mixta', short: 'T. mixta', only: 'capital', cost: { nucleo: 3, cable: 2, acero: 3 }, desc: `Casa para ${HOUSE} humanos y ${HOUSE} máquinas: se conocen en el ascensor.` },
  };
  R.HUMANS = {
    ingeniero: { name: 'Ingenieros', one: 'ingeniero', color: '#f2c14e', desc: 'las máquinas van un 5% más rápido por cada uno' },
    agricultor: { name: 'Agricultores', one: 'agricultor', color: '#3ddc84', desc: '+1 agua por lluvia cada uno (hasta 2 por huerto)' },
    artista: { name: 'Artistas', one: 'artista', color: '#ff7ab8', desc: 'cada uno pinta una vivienda' },
  };

  // humanos de todas las ciudades de una partida
  R.savePop = (save) => [save.city].concat(Object.values(save.cities || {}).map((c) => c.city))
    .reduce((n, c) => n + Object.values((c && c.humans) || {}).reduce((a, b) => a + b, 0), 0);

  // ---------- modelo ----------
  class City {
    constructor(save) {
      this.save = save;
      if (!R.CITIES[save.at]) save.at = 'piedra';
      if (!save.cities || typeof save.cities !== 'object') save.cities = {};
      const d = save.city && typeof save.city === 'object' ? save.city : (save.city = {});
      if (!Array.isArray(d.buildings)) d.buildings = [];
      d.buildings = d.buildings.filter((b) => b && R.BUILDINGS[b.type] && b.c >= 0 && b.c < this.n && b.r >= 0 && b.r < this.n);
      d.piers = (Array.isArray(d.piers) ? d.piers : []).filter((p) => p && p.c >= 0 && p.c < this.n && p.r >= 0 && p.r < this.n);
      if (!Array.isArray(d.land)) d.land = R.landStart(this.id);
      for (const b of d.buildings) { if (this.sea(b.c, b.r)) continue; const k = Math.floor(b.c / 2) + ',' + Math.floor(b.r / 2); if (!d.land.includes(k)) d.land.push(k); }
      if (typeof d.atm !== 'number') d.atm = 0;
      if (typeof d.machines !== 'number') d.machines = 0; // máquinas que viven en la capital
      if (!d.humans) d.humans = {};
      for (const k in R.HUMANS) if (typeof d.humans[k] !== 'number') d.humans[k] = 0;
      this.walkers = [];
      this.version = 0; // cambia cada vez que hay que volver a dibujar
    }
    get d() { return this.save.city; }
    get n() { return SIDE; }
    get id() { return this.save.at; }
    get def() { return R.CITIES[this.id]; }
    get atm() { return this.d.atm; }
    // humanos de las otras ciudades: también inventan y trabajan
    others(kind) {
      let n = 0;
      for (const c of Object.values(this.save.cities)) for (const k in R.HUMANS) if (!kind || k === kind) n += (c.city && c.city.humans && c.city.humans[k]) || 0;
      return n;
    }
    get totalPop() { return this.pop + this.others(); }
    get pop() { return Object.values(this.d.humans).reduce((a, b) => a + b, 0); }
    at(c, r) { return this.d.buildings.find((b) => b.c === c && b.r === r) || null; }
    // capital: máquinas y humanos se mudan a la par
    get machines() { return this.d.machines; }
    get peace() { return Math.min(this.pop, this.machines); }
    mixed(b) { return !!R.BUILDINGS[b.type].robots || this.docks.some((n) => Math.abs(n.c - b.c) <= 1 && Math.abs(n.r - b.r) <= 1); }
    // en la costa casi todo es mar: se construye en la orilla o sobre muelles
    pier(c, r) { return this.d.piers.some((p) => p.c === c && p.r === r); }
    sea(c, r) { return !!this.def.sea && c + r > SHORE && !this.pier(c, r); }
    owns(c, r) { return this.plant.owns(c, r); }
    // un muelle sale de la orilla o de otro muelle
    canPier(c, r) {
      const solid = (x, y) => x >= 0 && y >= 0 && x < this.n && y < this.n && !this.sea(x, y) && this.owns(x, y);
      return this.sea(c, r) && (solid(c - 1, r) || solid(c + 1, r) || solid(c, r - 1) || solid(c, r + 1));
    }
    list(type) { return this.d.buildings.filter((b) => b.type === type); }
    // donde viven los humanos y donde viven las máquinas
    get houses() { return this.d.buildings.filter((b) => R.BUILDINGS[b.type].beds); }
    get docks() { return this.d.buildings.filter((b) => R.BUILDINGS[b.type].robots); }
    room(what, ready) { return this.d.buildings.reduce((n, b) => n + (!ready || this.works(b) ? R.BUILDINGS[b.type][what] || 0 : 0), 0); }
    get berths() { return this.room('robots'); }
    works(b) { return b.state === OK && !this.frozen(b); }
    working(type) { return this.list(type).filter((b) => this.works(b)).length; }
    // en la ciudad helada solo funciona lo que está junto a una estufa en marcha
    warm(c, r) { return this.list('estufa').some((e) => e.state === OK && Math.abs(e.c - c) <= 1 && Math.abs(e.r - r) <= 1); }
    frozen(b) { return !!this.def.cold && b.type !== 'estufa' && !R.BUILDINGS[b.type].machine && !R.BUILDINGS[b.type].special && !R.BUILDINGS[b.type].warm && !this.warm(b.c, b.r); }
    // servicios: si hay bastantes, la ciudad está contenta y atrae a un humano más
    get services() { let n = 0; for (const k in R.BUILDINGS) if (R.BUILDINGS[k].service) n += R.BUILDINGS[k].service * this.working(k); return n; }
    get servicesNeeded() { return Math.floor(this.pop / SERVICE_PER); }
    get happy() { return this.servicesNeeded > 0 && this.services >= this.servicesNeeded; }
    // lo que se puede construir aquí
    offers(type) { const d = R.BUILDINGS[type]; return (!d.needs || R.cityVisited(this.save, d.needs)) && (!d.only || d.only === this.id) && (!d.next || (!!this.def.next && R.cityVisited(this.save, this.def.next))); }
    full(type) { const d = R.BUILDINGS[type]; return !!d.max && (d.roam ? R.listAll(this.save, type) : this.list(type)).length >= d.max; }
    // un edificio del árbol, o el producto de una máquina, hay que descubrirlo antes en la mesa de fusiones
    known(type) { const m = R.BUILDINGS[type].machine && R.MACHINES.find((q) => q.id === type); return R.knows(this.save, m ? m.opens : type); }
    unlocked(type) { return this.offers(type) && this.known(type) && this.totalPop >= (R.BUILDINGS[type].pop || 0); }
    get free() { return Math.max(0, this.room('beds', true) - this.pop); }
    get beds() { return this.room('beds'); }
    // aspecto: el nivel de una máquina o la casa pintada
    skin(b) { return R.BUILDINGS[b.type].machine ? b.lvl || 1 : this.painted(b); }
    get machineSpeed() { return Math.min(2, 1 + 0.05 * (this.d.humans.ingeniero + this.others('ingeniero'))) + Math.min(0.5, 0.1 * this.working('escuela')) + (this.working('reactor') ? 0.5 : 0); }
    // los humanos ocupan las viviendas en el orden en que se construyeron
    occupied(b) { if (!R.BUILDINGS[b.type].beds) return false; let n = 0; for (const o of this.houses) { if (o === b) return n < this.pop; n += R.BUILDINGS[o.type].beds; } return false; }
    painted(b) { return b.type === 'vivienda' && this.list('vivienda').indexOf(b) < this.d.humans.artista; }

    // coste en esta ciudad: algunas piden un material de más
    cost(type) { return Object.assign({}, R.BUILDINGS[type].cost, (this.def.extra || {})[type], (R.BUILDINGS[type].at || {})[this.id]); }
    canPay(cost) { return Object.entries(cost).every(([k, v]) => (this.save.stock[k] || 0) >= v); }
    pay(cost) { for (const [k, v] of Object.entries(cost)) this.save.stock[k] -= v; }

    // los muelles y los barcos van en el mar, junto a algo firme; lo demás, en tierra
    fits(type, c, r) { const d = R.BUILDINGS[type]; return d.pier || d.boat ? this.canPier(c, r) : !this.sea(c, r); }
    build(type, c, r) {
      const cost = this.cost(type);
      const pier = !!R.BUILDINGS[type].pier;
      if (!this.unlocked(type) || this.full(type) || !this.owns(c, r) || this.at(c, r) || !this.canPay(cost) || !this.fits(type, c, r)) return false;
      this.pay(cost);
      if (pier) this.d.piers.push({ c, r });
      else this.d.buildings.push({ type, c, r, state: OK });
      this.version++;
      return true;
    }
    // reparar una avería cuesta un cuarto del edificio; levantarlo de las ruinas, la mitad
    repairCost(b) {
      const f = b.state === RUIN ? 0.5 : 0.25, out = {};
      for (const [k, v] of Object.entries(this.cost(b.type))) out[k] = Math.ceil(v * f);
      return out;
    }
    repair(b) {
      const cost = this.repairCost(b);
      if (b.state === OK || !this.canPay(cost)) return false;
      this.pay(cost);
      b.state = OK;
      this.version++;
      return true;
    }
    canRemove(b) {
      const { beds, robots } = R.BUILDINGS[b.type];
      return (!robots || this.berths - robots >= this.machines) && (!beds || this.beds - beds >= this.pop);
    }
    refund(b) {
      const out = {};
      if (b.state !== RUIN) for (const [k, v] of Object.entries(this.cost(b.type))) out[k] = Math.floor(v / 2);
      return out;
    }
    remove(b) {
      if (!this.canRemove(b)) return false;
      for (const [k, v] of Object.entries(this.refund(b))) this.save.stock[k] += v;
      this.d.buildings.splice(this.d.buildings.indexOf(b), 1);
      this.version++;
      return true;
    }

    covered(b) {
      return b.type !== 'cupula' && this.list('cupula').some((d) => d.state === OK && Math.abs(d.c - b.c) <= 1 && Math.abs(d.r - b.r) <= 1);
    }

    // Un meteorito toca el suelo en x. `run` lleva la cuenta de los daños de esta lluvia,
    // que tienen un tope para que una mala lluvia no borre el progreso.
    hit(x, size, run) {
      const col = Math.round((x - 90) / (TW / 2));
      const b = this.d.buildings
        .filter((o) => o.c - o.r === col && o.state !== RUIN)
        .sort((p, q) => q.c + q.r - p.c - p.r)[0]; // el de delante protege a los de detrás
      if (!b || this.covered(b)) return null;
      if (size < 3) {
        const n = (run.wear.get(b) || 0) + WEAR[size];
        run.wear.set(b, n);
        if (n < WEAR_MAX) return null;
      }
      const isNew = !run.hit.has(b);
      if (isNew && run.hit.size >= (run.max || Math.max(1, Math.ceil(this.d.buildings.length / 3)))) return null;
      const safe = this.d.buildings.length < RUIN_MIN || ['mural', 'monumento'].includes(b.type) || R.BUILDINGS[b.type].robots || R.BUILDINGS[b.type].machine || R.BUILDINGS[b.type].special || this.occupied(b);
      // hacen falta dos golpes grandes para destruirlo: el primero solo lo avería
      if (size === 3 && b.state === BROKEN && !safe && !run.ruined) { b.state = RUIN; run.ruined = b; }
      else if (b.state === OK) b.state = BROKEN;
      else return null;
      run.hit.add(b);
      this.version++;
      return b;
    }

    arrivalNeeds() {
      const s = this.save.stock;
      return {
        casa: this.free > 0,
        paz: !this.def.peace || this.pop < this.machines,
        agua: s.aguaL >= WATER,
        aire: this.atm >= BREATHABLE || s.oxigeno >= 1,
      };
    }

    // humanos que pueden llegar por lluvia; el humo resta, pero siempre viene al menos uno
    get coming() { return Math.max(1, 1 + this.working('mural') + (this.happy ? 1 : 0) + this.plant.appeal + (R.countAll(this.save, 'reloj') ? 1 : 0)); }
    // un turno: se llama al acabar cada lluvia
    turn() {
      const s = this.save.stock, h = this.d.humans;
      const rep = { agua: 0, oxigeno: 0, atm: 0, gas: 0, arrivals: [], fixed: [], robots: 0 };
      for (let i = this.working('bomberos'); i > 0; i--) {
        const b = this.d.buildings.find((o) => o.state === BROKEN);
        if (b) { b.state = OK; rep.fixed.push(b); }
      }
      const orch = this.working('huerto') + 2 * this.working('invernadero');
      rep.agua = orch * 2 + Math.min(orch * 2, h.agricultor) + this.working('molino') * WELL * (this.def.wind ? 2 : 1);
      rep.oxigeno = orch;
      const helped = (t) => this.list(t).filter((b) => this.works(b) && this.plant.helps(b).length).length;
      rep.oxigeno += helped('huerto');
      rep.boats = {}; for (let i = this.working('barco'); i > 0; i--) for (const k in CATCH) { rep.boats[k] = (rep.boats[k] || 0) + CATCH[k]; this.plant.add(k, CATCH[k]); }
      this.plant.region(rep);
      s.aguaL += rep.agua; s.oxigeno += rep.oxigeno;
      rep.trades = [];
      for (let i = this.working('mercado'); i > 0; i--) {
        const l = R.rawOf(this.def).sort((a, b) => s[b] - s[a]), a = l[0], b = l[l.length - 1];
        if (s[a] < TRADE_MIN || s[a] - s[b] < 2 * TRADE[0]) break;
        s[a] -= TRADE[0]; this.plant.add(b, TRADE[1]); rep.trades.push([TRADE[0], a, TRADE[1], b]);
      }

      for (let i = this.working('planta'); i > 0 && this.d.atm < 100; i--) {
        const room = 100 - this.d.atm - PLANT_BASE;
        const extra = Math.min(room, Math.floor(Math.min(PLANT_GAS, s.gas) / GAS_PER));
        const up = PLANT_BASE + extra, used = extra * GAS_PER;
        s.gas -= used; rep.gas += used;
        this.d.atm += up; rep.atm += up;
      }

      const plus = Math.min(100 - this.d.atm, 2 * helped('planta')); this.d.atm += plus; rep.atm += plus;

      if (this.def.peace) { rep.robots = Math.max(0, Math.min(3, this.room('robots', true) - this.machines)); this.d.machines += rep.robots; }
      let coming = this.coming;
      while (coming-- > 0) {
        const n = this.arrivalNeeds();
        if (!n.casa || !n.agua || !n.aire || !n.paz) break;
        s.aguaL -= WATER;
        if (this.atm < BREATHABLE) s.oxigeno--;
        const kind = this.nextHuman();
        h[kind]++; rep.arrivals.push(kind);
      }
      this.version++;
      return rep;
    }
    // cada edificio llama a un oficio: viene el que más falta hace
    nextHuman() {
      const h = this.d.humans;
      const want = { ingeniero: 1 + this.working('planta'), agricultor: this.working('huerto') + this.working('invernadero'), artista: this.working('mural') };
      return Object.keys(want).sort((a, b) => want[b] / (h[b] + 1) - want[a] / (h[a] + 1))[0];
    }

    // ---------- paseantes ----------
    updateWalkers(dt) {
      const kinds = [];
      for (const k in R.HUMANS) for (let i = 0; i < this.d.humans[k]; i++) kinds.push(k);
      for (let i = 0; i < this.machines; i++) kinds.push('maquina');
      const n = Math.min(18, kinds.length);
      // van por los bordes de las casillas; en la costa, sin pisar el agua
      const dry = (c, r) => c >= 0 && r >= 0 && c < this.n && r < this.n && !this.sea(c, r) && this.owns(c, r);
      const path = (c, r, dc, dr) => { const a = Math.min(c, c + dc), b = Math.min(r, r + dr); return dc ? dry(a, r - 1) || dry(a, r) : dry(c - 1, b) || dry(c, b); };
      while (this.walkers.length > n) this.walkers.pop();
      while (this.walkers.length < n) {
        let c, r;
        do { c = Math.floor(Math.random() * (this.n + 1)); r = Math.floor(Math.random() * (this.n + 1)); } while (!dry(c, r) && !dry(c - 1, r) && !dry(c, r - 1) && !dry(c - 1, r - 1));
        this.walkers.push({ c, r, tc: c, tr: r, wait: Math.random() * 2 });
      }
      this.walkers.forEach((w, i) => {
        // reparte los que se ven entre todos los oficios
        w.kind = kinds[Math.floor((i * kinds.length) / n)];
        if (w.wait > 0) { w.wait -= dt; return; }
        const step = 0.5 * dt, dc = w.tc - w.c, dr = w.tr - w.r;
        if (Math.abs(dc) + Math.abs(dr) <= step) {
          w.c = w.tc; w.r = w.tr;
          const [mc, mr] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)];
          if (path(w.c, w.r, mc, mr)) { w.tc = w.c + mc; w.tr = w.r + mr; }
          if (Math.random() < 0.25) w.wait = 1 + Math.random() * 2;
        } else { w.c += Math.sign(dc) * Math.min(step, Math.abs(dc)); w.r += Math.sign(dr) * Math.min(step, Math.abs(dr)); }
      });
    }
  }
  R.City = City;
  // max: tope propio de edificios dañados (el tutorial lo baja a 1); 0 = un tercio
  R.newTownRun = (max = 0) => ({ max, hit: new Set(), wear: new Map(), ruined: null });

  // ---------- dibujo (los edificios están en buildings.js) ----------
  // tarjeta de construir: el edificio sin el hueco vacío de arriba
  R.drawBuildingIcon = function (c, type, look) {
    c.setTransform(R.PX, 0, 0, R.PX, 0, 0);
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, SW, 32);
    R.blit(c, R.buildingSprite(type, OK, false, look), 0, 32 - SH);
  };

  const byDepth = (a, b) => a.c + a.r - b.c - b.r;

  // El pueblo visto durante la lluvia: las mismas columnas que en la cuadrícula, a ras de suelo.
  R.TOWN_H = SH + 8; R.TILE_W = TW;
  R.drawTownLayer = function (city, W) {
    const cv = document.createElement('canvas'), x = cv.getContext('2d');
    cv.width = W * R.PX; cv.height = R.TOWN_H * R.PX;
    x.scale(R.PX, R.PX); x.imageSmoothingEnabled = false;
    if (!city.d.buildings.length) return cv;
    x.fillStyle = R.soil[city.id]; x.fillRect(0, R.TOWN_H - 5, W, 5);
    for (const b of [...city.d.buildings].sort(byDepth)) {
      const rise = Math.floor((2 * city.n - 2 - b.c - b.r) / 2);
      R.blit(x, R.buildingSprite(b.type, b.state, city.skin(b), R.look, city.frozen(b)), W / 2 + (b.c - b.r) * (TW / 2) - SW / 2, R.TOWN_H - SH - rise + 1);
    }
    // algo fundido con el aire, para que los meteoritos y el robot se lean bien
    x.globalCompositeOperation = 'source-atop';
    x.globalAlpha = 0.35;
    x.fillStyle = R.haze; x.fillRect(0, 0, W, R.TOWN_H);
    return cv;
  };

  // ---------- vista ----------
  const POP = 1.3; // segundos que se ve lo que sale de una máquina
  class CityView {
    constructor(city, W, H, atm, look) {
      const N = city.n;
      this.city = city; this.W = W; this.H = H;
      this.oy = Math.round(H * 0.33) - (N * TH) / 2;
      this.mid = this.oy + (N * TH) / 2; // el zoom se hace alrededor de este punto
      this.k = 1; this.px = 0; this.py = 0;
      this.fit();
      this.sel = null; this.t = 0;
      this.bg = R.makeBackground(W, H, Math.round(H * 0.27), look, city.id);
      this.atm = atm; this.look = look || 0;
    }
    pos(c, r) { return { x: this.W / 2 + (c - r) * (TW / 2), y: this.oy + (c + r) * (TH / 2) }; }
    // ---------- cámara ----------
    // al abrir, lo justo para ver todo lo que es tuyo
    fit() {
      let a = 99, b = -99, t = 99, d = -99;
      for (let c = 0; c < this.city.n; c++) for (let r = 0; r < this.city.n; r++) if (this.city.owns(c, r) && !(this.city.sea(c, r))) { a = Math.min(a, c - r - 1); b = Math.max(b, c - r + 1); t = Math.min(t, c + r); d = Math.max(d, c + r + 2); }
      this.k = Math.max(1, Math.min(1.8, (this.W * 0.96) / ((b - a) * (TW / 2)), (this.H * 0.36) / ((d - t) * (TH / 2))));
      this.px = (-(a + b) / 2) * (TW / 2) * this.k; this.py = -((t + d) / 2 - this.city.n) * (TH / 2) * this.k;
    }
    clamp() {
      const w = (this.city.n * TW * this.k) / 2, h = (this.city.n * TH * this.k) / 2;
      this.px = Math.max(-w, Math.min(w, this.px)); this.py = Math.max(-h, Math.min(h, this.py));
    }
    // acercar dejando quieto el punto (x, y) de la pantalla
    zoom(f, x = this.W / 2, y = this.mid) {
      const k = Math.max(1, Math.min(3.5, this.k * f)), q = k / this.k, dx = x - this.W / 2, dy = y - this.mid;
      this.px = dx - (dx - this.px) * q; this.py = dy - (dy - this.py) * q; this.k = k;
      this.clamp();
    }
    pan(dx, dy) { this.px += dx; this.py += dy; this.clamp(); }
    toWorld(x, y) { return [(x - this.W / 2 - this.px) / this.k + this.W / 2, (y - this.mid - this.py) / this.k + this.mid]; }
    toScreen(x, y) { return [(x - this.W / 2) * this.k + this.W / 2 + this.px, (y - this.mid) * this.k + this.mid + this.py]; }
    tileAt(sx, sy) {
      const [x, y] = this.toWorld(sx, sy);
      const u = (x - this.W / 2) / (TW / 2), v = (y - this.oy) / (TH / 2);
      const c = Math.floor((v + u) / 2), r = Math.floor((v - u) / 2);
      const inside = c >= 0 && c < this.city.n && r >= 0 && r < this.city.n;
      if (inside && this.city.at(c, r)) return { c, r };
      // tocar la fachada o el tejado también elige el edificio
      for (const b of [...this.city.d.buildings].sort(byDepth).reverse()) {
        const p = this.pos(b.c, b.r);
        if (b.state !== RUIN && b.type !== 'huerto' && Math.abs(x - p.x) <= 6 && y <= p.y + TH && y >= p.y - 9) return { c: b.c, r: b.r };
      }
      return inside ? { c, r } : null;
    }
    tap(x, y) {
      const t = this.tileAt(x, y);
      this.sel = t && this.sel && t.c === this.sel.c && t.r === this.sel.r ? null : t;
    }
    update(dt) {
      this.t += dt; this.city.updateWalkers(dt);
      const p = this.city.plant; for (const o of p.pops) o.t += dt;
      p.pops = p.pops.filter((o) => o.t < POP);
    }

    // casilla elegida
    diamond(ctx, c, r, col) {
      const p = this.pos(c, r);
      ctx.fillStyle = col;
      for (let dx = -TW / 2; dx < TW / 2; dx += 0.5) {
        const e = Math.floor(dx < 0 ? -dx - 0.5 : dx) / 2;
        ctx.fillRect(p.x + dx, p.y + e, 0.5, TH - 2 * e);
      }
    }

    draw(ctx) {
      const city = this.city;
      R.blit(ctx, this.bg, 0, 0);
      ctx.save();
      ctx.translate(this.W / 2 + this.px - (this.W / 2) * this.k, this.mid + this.py - this.mid * this.k); ctx.scale(this.k, this.k);
      // el suelo solo se rehace cuando cambia la ciudad
      if (this.floorVersion !== city.version) {
        this.floorVersion = city.version;
        const orch = city.d.buildings.filter((b) => (b.type === 'huerto' || b.type === 'invernadero') && b.state === OK);
        // el verde sale de los huertos y crece con la atmósfera
        this.floor = R.makePlatform(city.n, TW, TH, this.look, city.id, (c, r) => {
          let g = this.atm * 0.5 + this.look * 0.12;
          for (const o of orch) g += Math.max(0, 0.7 - 0.22 * Math.hypot(o.c - c, o.r - r));
          if (city.def.cold) return city.warm(c, r) ? Math.min(1, 0.6 + g * 0.5) : 0; // el resto es nieve
          return Math.min(1, g);
        }, (c, r) => (city.pier(c, r) ? 'muelle' : city.sea(c, r) ? 'mar' : city.owns(c, r) ? '' : 'monte'));
      }
      R.blit(ctx, this.floor, this.W / 2 - (city.n * TW) / 2 - 2, this.oy - 2);
      // destellos que se mueven en el mar
      if (city.def.sea) for (let i = 0; i < 26; i++) {
        const c = (i * 1.37) % city.n, r = (i * 2.71) % city.n, k = (this.t * 0.35 + i * 0.19) % 1;
        if (!city.sea(Math.floor(c), Math.floor(r))) continue;
        const p = this.pos(c, r), w = R.snap(1 + 2.5 * Math.sin(k * Math.PI));
        ctx.globalAlpha = 0.65 * Math.sin(k * Math.PI); ctx.fillStyle = '#e8ffff';
        ctx.fillRect(R.snap(p.x - w / 2 + k * 3), R.snap(p.y), w, 0.5);
        ctx.globalAlpha = 1;
      }
      if (this.sel) {
        ctx.globalAlpha = 0.6 + 0.25 * Math.sin(this.t * 6);
        if (city.owns(this.sel.c, this.sel.r)) this.diamond(ctx, this.sel.c, this.sel.r, '#ffd24d');
        else for (const [c, r] of city.plant.tilesOf(...city.plant.parcel(this.sel.c, this.sel.r))) this.diamond(ctx, c, r, '#ffd24d');
        ctx.globalAlpha = 1;
      }

      const plant = city.plant, sb = this.sel && city.at(this.sel.c, this.sel.r);
      const flows = city.d.buildings.flatMap((b) => (plant.ok(b) ? plant.helps(b) : []).map((h) => ({ z: Math.max(b.c + b.r, h.from.c + h.from.r) + 1.2, h, to: b })));
      const items = city.d.buildings.map((b) => ({ z: b.c + b.r + 1, b }))
        .concat(city.walkers.map((w) => ({ z: w.c + w.r, w })))
        .concat(flows)
        .sort((a, b) => a.z - b.z);
      for (const it of items) {
        if (it.h) { // el material salta de una vecina a otra
          if (it.to.on === false && R.BUILDINGS[it.to.type].machine) continue;
          const a = this.pos(it.h.from.c, it.h.from.r), b = this.pos(it.to.c, it.to.r), k = (this.t * 0.6 + it.z * 0.37) % 1, im = R.matImage(it.h.l.item);
          ctx.globalAlpha = Math.min(1, 5 * Math.min(k, 1 - k));
          ctx.drawImage(im, R.snap(a.x + (b.x - a.x) * k - 3.5), R.snap(a.y + (b.y - a.y) * k - 8 - 9 * Math.sin(k * Math.PI)), 7, 7);
          ctx.globalAlpha = 1;
          continue;
        }
        if (it.w) {
          const p = this.pos(it.w.c, it.w.r), step = it.w.wait > 0 ? 0 : Math.floor(this.t * 6) % 2;
          ctx.fillStyle = 'rgba(10,8,20,0.3)';
          ctx.fillRect(R.snap(p.x) - 2, R.snap(p.y) - 0.5, 4, 1);
          R.blit(ctx, R.personSprite(it.w.kind, step), R.snap(p.x) - 4, R.snap(p.y) - 10 - step * 0.5);
          continue;
        }
        const b = it.b, p = this.pos(b.c, b.r);
        const on = city.works(b), bob = b.type === 'barco' ? R.snap(Math.sin(this.t * 1.6 + b.c) * 0.8) : 0;
        // las aspas del molino giran, más deprisa donde sopla el viento
        const skin = b.type === 'molino' ? (on ? Math.floor(this.t * (city.def.wind ? 9 : 5)) % 4 : 0) : city.skin(b);
        R.blit(ctx, R.buildingSprite(b.type, b.state, skin, this.look, city.frozen(b)), p.x - SW / 2, p.y + TH - SH + 1 + bob);
        const puff = (col, px, py, sp, rise = 14) => {
          for (let i = 0; i < 4; i++) {
            const k = (this.t * sp + i / 4) % 1, q = R.snap(1 + k * 1.6);
            ctx.globalAlpha = 0.75 * (1 - k);
            ctx.fillStyle = col;
            ctx.fillRect(R.snap(px + Math.sin(k * 5 + i) * 2 - q / 2), R.snap(py - k * rise - q / 2), q, q);
          }
          ctx.globalAlpha = 1;
        };
        if (b.state === BROKEN) puff('#4a4450', p.x, p.y - 6, 0.6);
        else if (R.BUILDINGS[b.type].smoke && b.on) {
          for (let i = 0; i < Math.max(1, (b.lvl || 1) - 0); i++) puff(this.look > 0.6 ? '#d8d4dc' : '#6c6470', p.x - 4 + i * 4, p.y - 14, 0.4 + i * 0.07, 16);
        } else if (R.BUILDINGS[b.type].beds && plant.bad(b)) puff('#7c7480', p.x, p.y - 2, 0.25, 6);
        else if (b.type === 'faro') {
          // el haz gira
          const a = this.t * 1.3, len = 26 * Math.cos(a), hh = 3 + 3 * Math.abs(Math.sin(a));
          ctx.fillStyle = '#fff4b0'; ctx.globalAlpha = 0.35;
          for (let q = 2; q < Math.abs(len); q += 0.5) { const e = R.snap(1 + (hh * q) / 26); ctx.fillRect(R.snap(p.x + Math.sign(len) * q), R.snap(p.y - 20.5 - e / 2), 0.5, e); }
          ctx.globalAlpha = 1;
        } else if (b.type === 'reactor') puff('#d8ff9c', p.x - 4, p.y - 15, 0.4);
        else if (b.type === 'estufa') puff('#ffb050', p.x, p.y - 17, 0.7);
        else if (city.works(b) && b.type === 'planta' && city.save.stock.gas > 0) puff('#f0e4ff', p.x - 3.5, p.y - 13, 0.45);
      }
      // máquinas: lo que acaba de salir sube, y si le falta material se ve cuál
      for (const b of plant.list) {
        const lack = b !== sb && plant.ok(b) && !b.on && plant.block(b);
        if (!R.MAT_INFO[lack]) continue;
        const p = this.pos(b.c, b.r), x = R.snap(p.x), y = R.snap(p.y - 21);
        ctx.fillStyle = '#ff6a5c'; ctx.fillRect(x - 5.5, y - 5.5, 11, 11); ctx.fillRect(x - 1, y + 5.5, 2, 1.5);
        ctx.fillStyle = '#1a1018'; ctx.fillRect(x - 4.5, y - 4.5, 9, 9);
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(this.t * 4); ctx.drawImage(R.matImage(lack), x - 3.5, y - 3.5, 7, 7); ctx.globalAlpha = 1;
      }
      for (const o of plant.pops) {
        if (o.t < 0) continue;
        const p = this.pos(o.b.c, o.b.r), k = o.t / POP, x = R.snap(p.x), y = R.snap(p.y - (o.b === sb ? 28 : 16) - 12 * Math.sqrt(k)); // elegida, por encima de la flecha
        ctx.globalAlpha = Math.min(1, 3 * (1 - k));
        ctx.drawImage(R.matImage(o.k), x - 9, y - 4, 8, 8);
        R.outlineText = true; R.drawText(ctx, '+' + o.n, x + 1, y - 2, '#ffffff'); R.outlineText = false;
        ctx.globalAlpha = 1;
      }
      // elegido un edificio: flecha encima, + en quien lo ayuda o recibe su ayuda, y nube roja en quien da o recibe humo
      if (sb) {
        const mark = (o, col, rows) => {
          const q = this.pos(o.c, o.r), y = R.snap(q.y - 24 + Math.sin(this.t * 4) * 1.5), px = 1.5, x0 = q.x - (rows[0].length * px) / 2;
          for (const [c, g] of [['#120c18', 0.75], [col, 0]]) { ctx.fillStyle = c; rows.forEach((l, j) => [...l].forEach((ch, i) => { if (ch === '#') ctx.fillRect(x0 + i * px - g, y + j * px - g, px + 2 * g, px + 2 * g); })); }
        };
        const PLUS = ['..#..', '..#..', '#####', '..#..', '..#..'], X = ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'];
        for (const o of new Set([...plant.helps(sb).map((h) => h.from), ...plant.gives(sb).map((h) => h.to)])) mark(o, '#5cff9c', PLUS);
        for (const o of plant.around(sb)) if ((R.BUILDINGS[sb.type].smoke && R.BUILDINGS[o.type].beds && plant.bad(o)) || (R.BUILDINGS[sb.type].beds && R.BUILDINGS[o.type].smoke && plant.bad(sb))) mark(o, '#ff6a5c', X);
        mark(sb, '#ffd24d', ['#####', '.###.', '..#..']);
      }
      ctx.restore();
    }
  }
  R.CityView = CityView;
  R.CITY_RULES = { OK, BROKEN, RUIN, HOUSE, WATER, BREATHABLE };
})();
