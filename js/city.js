// Fase 3: CIUDAD.
// Cuadrícula isométrica donde se construye, en manzanas (js/blocks.js). La ciudad avanza un turno al acabar cada
// lluvia (sin esperas de tiempo real): los huertos producen, las plantas convierten gas
// en atmósfera y llegan humanos si hay casa, agua y aire.
(function () {
  const R = (window.R = window.R || {});

  const SIDE = 10;           // casillas por lado; al principio solo son tuyas las del centro (js/region.js)
  const TW = 28, TH = 14;    // tamaño de una casilla en píxeles lógicos
  const SW = R.BUILDING_W, SH = R.BUILDING_H;
  const HOUSE = 4;           // humanos por vivienda
  const WATER = 2;           // agua que gasta cada humano al llegar
  const ROBOT_PACE = 0.9;    // casillas por segundo que recorre el robot por la ciudad
  const BREATHABLE = 50;     // con esta atmósfera ya no hace falta oxígeno
  const PLANT_BASE = 1, GAS_PER = 2, PLANT_GAS = 6; // +1% siempre y +1% más por cada 2 gas
  // desgaste que avería un edificio en una misma lluvia: 2 medianos, o 1 mediano y 30 pequeños
  const WEAR_MAX = 60, WEAR = { 1: 1, 2: 30 };
  const SERVICE_PER = 6;     // humanos por cada servicio que piden
  const SHORE = 8;           // en la costa solo son tierra las casillas del fondo (c + r <= SHORE)
  const TRADE = [10, 5], TRADE_MIN = 25; // mercado: lo que da por lo que trae, y cuánto tiene que haber para que sobre
  const WELL = 3;            // agua de un molino
  const JARDIN = { oxigeno: 2, atm: 1 }, CLEAN = 5, ALGAE = 3; // lo que dan en cada lluvia el jardín, la depuradora y el acuario
  const FIRST_HOME = { grava: 10 }; // la primera casa de la partida: se puede pagar al acabar la primera lluvia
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
      ['bld:prensa', 'Máquinas', 'Descubre su producto en la mesa del taller. Se construyen aquí y trabajan solas con lo que recoges. Sobre el panel hay pestañas: «Producción» dice cuánto llevan hecho, y «Energía», «Cadenas» y «Humo» enseñan cada cosa en el mapa.'],
      ['manz:trabajo,trabajo,trabajo,trabajo', 'Cadenas', 'Cada manzana se conecta con las que tiene al otro lado de la calle. Las máquinas iguales conectadas forman una cadena: cada una de más les da un 10% a todas, hasta un 50%.'],
      ['bld:dinamo', 'Energía', 'Las casas, las máquinas, la planta de atmósfera, la plaza y el jardín botánico gastan energía. La dan los generadores a su manzana y a las de al lado: 4 el pequeño, 10 el normal y 20 la central de vapor, que echa humo. Sin ella, una casa se queda a oscuras y no se muda nadie, y lo demás va a medias.'],
      ['bld:horno', 'Humo', 'Lo naranja ensucia su manzana y algo las de al lado; huertos, plantas y jardines limpian. Si llega humo a unas casas, viene un humano menos.'],
      ['manz:casa,casa,vida,casa', 'Aire limpio', 'Con 2 casas en una manzana sin humo y algo verde cerca, viene un humano más en cada lluvia.'],
      ['big:prensa', 'Fábricas grandes', 'Tres máquinas iguales en la misma manzana se pueden fundir en una. Da un 50% más, pero gasta y ensucia por cuatro. Se puede volver a separar.'],
      ['bld:planta', 'Terreno', 'Toca el terreno de fuera para comprarlo. Acerca y aleja con dos dedos o con los botones, y arrastra para moverte.'],
    ],
    desierto: [
      ['met:sand', 'Arenisca', 'Al lanzarla sale en abanico. Rota, deja arena.'],
      ['wind', 'Viento', 'De vez en cuando empuja lo que cae y arrastra tus montones hacia un lado.'],
      ['bld:vidrio', 'Vidrio', 'Descúbrelo en la mesa y construye su horno. Aquí casi todos los edificios lo piden.'],
      ['bld:cupula', 'Cúpula', 'Protege de los meteoritos lo que haya en su manzana.'],
      ['bld:solar', 'Central solar', 'Las reglas de Piedra valen aquí, y el primer generador pequeño vuelve a ser gratis. Con espejos se hace uno nuevo: da 15 de energía sin humo.'],
      ['bld:estacion', 'Vuelve a Piedra', 'Con lo que descubras aquí se abren cosas en la anterior: la estación te mandará bloques en cada lluvia.'],
    ],
    helada: [
      ['met:coal', 'Carbón', 'Al lanzarlo, lo que rompe explota también.'],
      ['snow', 'Ventisca', 'El viento arrastra al robot: frena antes de llegar.'],
      ['bld:estufa', 'Gran estufa', 'Lo que está helado no funciona. Una estufa deshiela su manzana entera. La energía y el humo sí pasan de una a otra.'],
      ['bld:caldera', 'Caldera', 'Hace calor con carbón. Las máquinas y los generadores no se hielan: ponlos en manzanas sin estufa, y las casas al calor.'],
      ['bld:reloj', 'Grandes obras', 'En las ciudades anteriores puedes levantar una obra que ayuda en todas.'],
    ],
    costa: [
      ['met:salt', 'Sal', 'Al romperse suelta cristales que persiguen a otros meteoritos.'],
      ['tide', 'Marea alta', 'Vas más lento, pero mientras dura nada aplasta tus montones ni daña la ciudad.'],
      ['bld:muelle', 'Muelle', 'Hay poca tierra. Toca una casilla de mar junto a la orilla para ganarla. Hasta ahí también llega la energía.'],
      ['bld:faro', 'Faro', 'Con él, la marea ya no te frena.'],
      ['bld:vivero', 'Vivero', 'Hace coral y no echa humo: puede ir junto a las casas.'],
    ],
    capital: [
      ['met:sat', 'Satélite', 'Al romperse atrae lo que tiene cerca y lo hace chocar. Deja circuitos.'],
      ['sentry', 'Centinela', 'Tira rocas a tus montones. No es malo: dale con cualquier tiro y se hará amigo.'],
      ['bld:nave', 'Nave', 'Casa para máquinas. Los humanos solo vienen si hay más máquinas que ellos. Gasta energía, pero el humo no les molesta.'],
      ['bld:ensambla', 'Ensambladora', 'Hace núcleos con los circuitos de los satélites.'],
      ['bld:estacion', 'Algo de cada ciudad', 'El monumento pide vidrio, calor y coral. Si te faltan, pon estaciones en esas ciudades o vuelve y juega allí una lluvia.'],
    ],
  };
  // lo que llegó con las vetas: a quien ya había visitado la ciudad se le cuenta aparte
  R.NEWS_VEINS = {
    piedra: [
      ['vein:rock', 'Vetas', 'Algunos meteoritos llevan gemas de color. Al romperlos sueltan, además de lo suyo, otro material: en las rocas, cobre.'],
      ['bld:generador', 'Generador', 'Da 10 de energía a su manzana y a las de al lado. Un generador pequeño se puede mejorar sin moverlo.'],
      ['bld:mercado', 'Mercado', 'Es un servicio y, además, cambia lo que te sobra por lo que te falta.'],
    ],
    desierto: [
      ['vein:sand', 'Arcilla', 'Sale de las vetas de la arenisca. Pruébala en la mesa.'],
      ['bld:pisos', 'Pisos', 'Ocupan lo mismo que una vivienda y caben el doble de humanos.'],
      ['bld:molino', 'Molino', 'Saca agua del suelo en cada lluvia. En el desierto, con el viento, el doble.'],
    ],
    helada: [
      ['vein:coal', 'Diamantes', 'Salen de las vetas del carbón. Pruébalos en la mesa.'],
      ['bld:laser', 'Torre láser', 'Mientras llueve, rompe sola los meteoritos grandes que van a caer.'],
      ['bld:invernadero', 'Invernadero', 'Vale por dos huertos y no se hiela.'],
    ],
    costa: [
      ['vein:salt', 'Yodo', 'Sale de las vetas de la sal. Pruébalo en la mesa.'],
      ['bld:hospital', 'Hospital', 'Vale por dos servicios. Con él, el robot se recupera antes de los golpes.'],
      ['bld:barco', 'Barco', 'Va en el mar, junto a la orilla o a un muelle. Trae coral y sal en cada lluvia.'],
    ],
    capital: [
      ['vein:sat', 'Uranio', 'Sale de las vetas de los satélites. Pruébalo en la mesa.'],
      ['bld:reactor', 'Reactor', 'Da 60 de energía a toda la ciudad, esté donde esté.'],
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
    cupula: { name: 'Cúpula de cristal', short: 'Cúpula', needs: 'desierto', cost: { vidrio: 4, acero: 2 }, desc: 'Protege de los meteoritos lo que haya en su manzana. Ella sí se puede romper.' },
    estufa: { name: 'Gran estufa', short: 'Estufa', only: 'helada', cost: { calor: 2, acero: 1 }, desc: 'Deshiela su manzana. En esta ciudad, lo que está helado no funciona.' },
    muelle: { name: 'Muelle', short: 'Muelle', only: 'costa', pier: true, cost: { coral: 1, bloque: 3 }, desc: 'Gana una casilla al mar. Encima se puede construir.' },
    nave: { robots: HOUSE, name: 'Nave de máquinas', short: 'Nave', only: 'capital', cost: { nucleo: 3, acero: 3 }, desc: `Casa para ${HOUSE} máquinas. Los humanos solo vienen si hay más máquinas que humanos.` },
    monumento: { name: 'Monumento a la paz', short: 'Monumento', only: 'capital', cost: { vidrio: 5, calor: 5, coral: 5, nucleo: 5 }, desc: 'Hecho con algo de cada ciudad. Aquí se firma la paz.' },
    faro: { name: 'Faro', short: 'Faro', only: 'costa', service: 1, cost: { coral: 4, acero: 3 }, desc: 'Servicio. Su luz guía al robot: con la marea alta ya no va más lento.' },
    escuela: { name: 'Escuela', short: 'Escuela', pop: 5, service: 1, cost: { bloque: 4, acero: 2 }, desc: 'Servicio. Todas las máquinas de la ciudad dan un 10% más.' },
    bomberos: { name: 'Parque de bomberos', short: 'Bomberos', pop: 7, service: 1, cost: { bloque: 4, acero: 2, aguaL: 3 }, desc: 'Servicio. Después de cada lluvia repara gratis un edificio con averías.' },
    plaza: { name: 'Plaza con fuente', short: 'Plaza', pop: 10, service: 2, cost: { bloque: 5, aguaL: 4, niquel: 3 }, desc: 'Vale por dos servicios.' },
    mural: { name: 'Mural', short: 'Mural', cost: { bloque: 3, niquel: 4 }, desc: 'Atrae a un humano más por lluvia.' },
    mercado: { name: 'Mercado', short: 'Mercado', service: 1, cost: { bloque: 4, cobre: 6 }, desc: `Servicio. Después de cada lluvia cambia ${TRADE[0]} de lo que más te sobra por ${TRADE[1]} de lo que menos tienes.` },
    pisos: { beds: 2 * HOUSE, name: 'Bloque de pisos', short: 'Pisos', needs: 'desierto', cost: { ladrillo: 3, acero: 3, bloque: 3 }, desc: `Casa para ${2 * HOUSE} humanos en una sola casilla.` },
    molino: { name: 'Molino de viento', short: 'Molino', needs: 'desierto', cost: { ladrillo: 2, cable: 1, acero: 2 }, desc: `Saca agua del suelo: +${WELL} por lluvia, y el doble en el desierto, donde sopla el viento.` },
    invernadero: { warm: true, name: 'Invernadero', short: 'Invernadero', needs: 'helada', cost: { vidrio: 4, calor: 2, aguaL: 4 }, desc: 'Da lo mismo que dos huertos y no se hiela.' },
    hospital: { name: 'Hospital', short: 'Hospital', needs: 'costa', service: 2, cost: { medicina: 3, bloque: 5, acero: 2 }, desc: 'Vale por dos servicios. Y el robot se levanta antes de los golpes.' },
    barco: { boat: true, max: 3, name: 'Barco de pesca', short: 'Barco', only: 'costa', cost: { cobre: 5, acero: 3, sal: 6 }, desc: `Va en el mar, junto a la orilla o a un muelle. En cada lluvia trae ${CATCH.coral} de coral y ${CATCH.sal} de sal. Máximo 3.` },
    farolas: { name: 'Farolas de neón', short: 'Farolas', service: 1, cost: { neon: 2, acero: 2 }, desc: 'Servicio. De noche ya no da miedo salir a la calle.' },
    jardin: { name: 'Jardín botánico', short: 'Jardín', cost: { tierra: 3, aguaL: 3, bloque: 2 }, desc: `Cada lluvia da ${JARDIN.oxigeno} de oxígeno y +${JARDIN.atm}% de atmósfera, sin gastar nada.` },
    termas: { warm: true, name: 'Baños termales', short: 'Termas', needs: 'desierto', service: 2, cost: { ceramica: 3, vapor: 2, bloque: 3 }, desc: 'Valen por dos servicios y no se hielan.' },
    depuradora: { warm: true, name: 'Depuradora', short: 'Depuradora', needs: 'helada', cost: { filtro: 3, ladrillo: 2, acero: 2 }, desc: `Limpia el agua sucia: +${CLEAN} de agua por lluvia. No se hiela.` },
    acuario: { name: 'Acuario', short: 'Acuario', needs: 'costa', service: 1, cost: { alga: 2, vidrio: 4, aguaL: 4 }, desc: `Servicio. Sus algas dan además ${ALGAE} de oxígeno por lluvia.` },
    teatro: { name: 'Teatro de hologramas', short: 'Teatro', needs: 'capital', service: 3, cost: { holograma: 3, neon: 2, bloque: 4 }, desc: 'Vale por tres servicios. Todas las noches, la misma película: una de robots.' },
    mixta: { beds: HOUSE, robots: HOUSE, name: 'Torre mixta', short: 'T. mixta', only: 'capital', cost: { nucleo: 3, cable: 2, acero: 3 }, desc: `Casa para ${HOUSE} humanos y ${HOUSE} máquinas: se conocen en el ascensor.` },
  };
  R.HUMANS = {
    ingeniero: { name: 'Ingenieros', one: 'ingeniero', color: '#f2c14e', desc: 'las máquinas dan un 2% más por cada uno' },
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
      for (const b of d.buildings) if (b.big && !(Array.isArray(b.big) && b.big.length === 2 && b.big.every((o) => o && o.c >> 1 === b.c >> 1 && o.r >> 1 === b.r >> 1))) delete b.big;
      d.piers = (Array.isArray(d.piers) ? d.piers : []).filter((p) => p && p.c >= 0 && p.c < this.n && p.r >= 0 && p.r < this.n);
      if (!Array.isArray(d.land)) d.land = R.landStart(this.id);
      for (const b of d.buildings) { if (this.sea(b.c, b.r)) continue; const k = Math.floor(b.c / 2) + ',' + Math.floor(b.r / 2); if (!d.land.includes(k)) d.land.push(k); }
      if (!(d.seed > 0)) delete d.seed; // sin semilla, el plano dibujado (js/mapa.js)
      if (typeof d.atm !== 'number') d.atm = 0;
      if (typeof d.machines !== 'number') d.machines = 0; // máquinas que viven en la capital
      if (!d.humans) d.humans = {};
      for (const k in R.HUMANS) if (typeof d.humans[k] !== 'number') d.humans[k] = 0;
      this.walkers = [];
      this.version = 0; // cambia cada vez que hay que volver a dibujar
    }
    get d() { return this.save.city; }
    get plan() { return R.planOf(this.id, this.d.seed); }
    // por el borde del río no hay calle: solo se cruza, por los puentes
    along(c, dc) { return !dc && c === 2 * (this.plan.river + 1); }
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
    together(a, b) { return Math.floor(a.c / 2) === Math.floor(b.c / 2) && Math.floor(a.r / 2) === Math.floor(b.r / 2); } // en la misma manzana
    mixed(b) { return !!R.BUILDINGS[b.type].robots || this.docks.some((n) => this.together(n, b)); }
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
    // plazas de un edificio
    places(b, what) { return R.BUILDINGS[b.type][what] || 0; }
    room(what, ready) { return this.d.buildings.reduce((n, b) => n + (!ready || this.works(b) ? this.places(b, what) : 0), 0); }
    get berths() { return this.room('robots'); }
    works(b) { return b.state === OK && !this.frozen(b); }
    working(type) { return this.list(type).filter((b) => this.works(b)).length; }
    // en la ciudad helada solo funciona lo que tiene una estufa en marcha en su manzana
    warm(c, r) { return this.list('estufa').some((e) => e.state === OK && this.together(e, { c, r })); }
    frozen(b) { return !!this.def.cold && b.type !== 'estufa' && !R.BUILDINGS[b.type].machine && !R.BUILDINGS[b.type].special && !R.BUILDINGS[b.type].warm && !this.warm(b.c, b.r); }
    // servicios: si hay bastantes, la ciudad está contenta y atrae a un humano más
    get services() { let n = 0; for (const k in R.BUILDINGS) if (R.BUILDINGS[k].service) n += R.BUILDINGS[k].service * this.working(k); return n - this.dim('plaza'); }
    get servicesNeeded() { return Math.floor(this.pop / SERVICE_PER); }
    get happy() { return this.servicesNeeded > 0 && this.services >= this.servicesNeeded; }
    // lo que se puede construir aquí
    offers(type) { const d = R.BUILDINGS[type]; return (!d.needs || R.cityVisited(this.save, d.needs)) && (!d.only || d.only === this.id) && (!d.next || (!!this.def.next && R.cityVisited(this.save, this.def.next))); }
    full(type) { const d = R.BUILDINGS[type]; return !!d.max && (d.roam ? R.listAll(this.save, type) : this.list(type)).length >= d.max; }
    // un edificio del árbol, o el producto de una máquina, hay que descubrirlo antes en la mesa de fusiones
    known(type) { const m = R.BUILDINGS[type].machine && R.MACHINES.find((q) => q.id === type); return R.knows(this.save, m ? m.opens : type); }
    unlocked(type) { return this.offers(type) && this.known(type) && this.totalPop >= (R.BUILDINGS[type].pop || 0); }
    // plazas libres. A una casa a oscuras no se muda nadie nuevo, así que las suyas no cuentan
    vacant(what, living) {
      const all = Math.max(0, this.room(what, true) - living); let left = living, off = 0;
      if (all) for (const b of this.d.buildings) { const n = this.places(b, what), k = Math.min(n, left); left -= k; if (n && this.light(b) === 2) off += n - k; }
      return Math.max(0, all - off);
    }
    get free() { return this.vacant('beds', this.pop); }
    get newRobots() { return this.def.peace ? Math.min(3, this.vacant('robots', this.machines)) : 0; } // máquinas que se mudan en cada lluvia
    get beds() { return this.room('beds'); }
    // aspecto: el nivel de una máquina o los colores de una casa, que dependen de su solar; con 10 más, la han pintado
    skin(b) { return b.type === 'mural' ? R.muralKey(this, b.art) : R.BUILDINGS[b.type].machine ? Math.min(b.lvl || 1, ...(b.big || []).map((o) => o.lvl || 1)) : b.type === 'vivienda' || b.type === 'pisos' ? (b.c + b.r * 2 + (b.r >> 1)) % 4 + (this.painted(b) ? 10 : 0) : 0; }
    // se ocupan en el orden en que se construyeron, las de humanos y las de máquinas
    lives(b, what, living) { if (!this.places(b, what)) return false; let n = 0; for (const o of this.d.buildings) { if (o === b) return n < living; n += this.places(o, what); } return false; }
    occupied(b) { return this.lives(b, 'beds', this.pop) || this.lives(b, 'robots', this.machines); }
    painted(b) { return b.type === 'vivienda' && this.list('vivienda').indexOf(b) < this.d.humans.artista; }

    // coste en esta ciudad: algunas piden un material de más. El primer generador pequeño es gratis (d.lit: ya se ha puesto)
    cost(type) { return type === 'dinamo' && !this.d.lit ? {} : type === 'vivienda' && this.noHome ? Object.assign({}, FIRST_HOME) : Object.assign({}, R.BUILDINGS[type].cost, (this.def.extra || {})[type], (R.BUILDINGS[type].at || {})[this.id]); }
    get noHome() { return this.id === 'piedra' && !this.pop && !this.list('vivienda').length; }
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
      else this.d.buildings.push({ type, c, r, state: OK, rain: this.save.runs || 0 }); // rain: para el vídeo (js/postal.js)
      if (type === 'dinamo') this.d.lit = true;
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
      const { beds, robots } = R.BUILDINGS[b.type], l = this.d.buildings;
      if (!beds && !robots) return true;
      const i = l.indexOf(b); l.splice(i, 1);
      const ok = (!robots || this.berths >= this.machines) && (!beds || this.beds >= this.pop);
      l.splice(i, 0, b);
      return ok;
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
      return b.type !== 'cupula' && this.list('cupula').some((d) => d.state === OK && this.together(d, b));
    }

    // Un meteorito toca el suelo en x. `run` lleva la cuenta de los daños de esta lluvia,
    // que tienen un tope para que una mala lluvia no borre el progreso.
    hit(x, size, run) {
      const col = Math.round((x - 90) / (TW / 2));
      const b = this.d.buildings
        .filter((o) => this.cells(o).some((q) => q.c - q.r === col) && o.state !== RUIN)
        .sort((p, q) => q.c + q.r - p.c - p.r)[0]; // el de delante protege a los de detrás
      if (!b || this.covered(b)) return null;
      if ((b.type === 'vivienda' || b.type === 'dinamo') && this.id === 'piedra' && !this.pop) return null; // la primera casa y su generador aguantan hasta que llegue alguien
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

    // lo que da la ciudad en cada lluvia, antes de que lleguen los humanos
    yields() {
      const orch = this.working('huerto') + 2 * this.working('invernadero'), far = R.countAll(this.save, 'acueducto') ? 1 : 0;
      return {
        agua: orch * 2 + Math.min(orch * 2, this.d.humans.agricultor) + this.working('molino') * WELL * (this.def.wind ? 2 : 1) + this.working('depuradora') * CLEAN + 3 * far,
        oxigeno: orch + this.working('jardin') * JARDIN.oxigeno - this.dim('jardin') * (JARDIN.oxigeno / 2) + this.working('acuario') * ALGAE + 2 * far,
        atm: (this.working('jardin') - this.dim('jardin')) * JARDIN.atm,
      };
    }
    // cuántos llegarán al acabar la próxima lluvia: tantos como el más bajo de los tres, uno por color.
    // casa: dónde duermen; vida: agua y aire; barrio: cuántos quieren venir
    forecast() {
      const s = this.save.stock, y = this.yields(), INF = 99;
      const bots = this.def.peace ? this.machines + this.newRobots - this.pop : INF;
      const agua = Math.floor((s.aguaL + y.agua) / WATER), aire = this.atm >= BREATHABLE ? INF : s.oxigeno + y.oxigeno;
      const f = { free: this.free, bots, agua, aire, casa: Math.max(0, Math.min(this.free, bots)), vida: Math.max(0, Math.min(agua, aire)), barrio: this.coming };
      f.low = ['casa', 'vida', 'barrio'].reduce((a, k) => (f[k] < f[a] ? k : a), 'casa'); f.n = f[f.low];
      return f;
    }
    // humanos que quieren venir en cada lluvia; el humo resta, pero siempre viene al menos uno
    get coming() { return Math.max(1, 1 + this.working('mural') + (this.happy ? 1 : 0) + this.plant.appeal + (R.countAll(this.save, 'reloj') ? 1 : 0)); }
    // un turno: se llama al acabar cada lluvia
    turn() {
      const s = this.save.stock, h = this.d.humans;
      const rep = { agua: 0, oxigeno: 0, atm: 0, gas: 0, arrivals: [], fixed: [], robots: 0 };
      this.plant.rest(); // las máquinas tienen trabajo nuevo
      for (let i = this.working('bomberos'); i > 0; i--) {
        const b = this.d.buildings.find((o) => o.state === BROKEN);
        if (b) { b.state = OK; rep.fixed.push(b); }
      }
      const y = this.yields();
      rep.agua = y.agua; rep.oxigeno = y.oxigeno;
      rep.boats = {}; for (let i = this.working('barco'); i > 0; i--) for (const k in CATCH) { rep.boats[k] = (rep.boats[k] || 0) + CATCH[k]; this.plant.add(k, CATCH[k]); }
      this.plant.region(rep);
      s.aguaL += rep.agua; s.oxigeno += rep.oxigeno;
      rep.trades = [];
      for (let i = this.working('mercado'); i > 0; i--) {
        const l = R.rawOf(this.def).sort((a, b) => s[b] - s[a]), a = l[0], b = l[l.length - 1];
        if (s[a] < TRADE_MIN || s[a] - s[b] < 2 * TRADE[0]) break;
        s[a] -= TRADE[0]; this.plant.add(b, TRADE[1]); rep.trades.push([TRADE[0], a, TRADE[1], b]);
      }

      for (let i = this.working('planta'), dim = this.dim('planta'); i > 0 && this.d.atm < 100; i--) {
        const room = 100 - this.d.atm - PLANT_BASE;
        const extra = Math.min(room, i <= dim ? 0 : Math.floor(Math.min(PLANT_GAS, s.gas) / GAS_PER)); // sin energía, solo lo fijo
        const up = PLANT_BASE + extra, used = extra * GAS_PER;
        s.gas -= used; rep.gas += used;
        this.d.atm += up; rep.atm += up;
      }

      const plus = Math.min(100 - this.d.atm, y.atm); this.d.atm += plus; rep.atm += plus;

      if (this.def.peace) { rep.robots = this.newRobots; this.d.machines += rep.robots; }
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
      // van por las calles, que pasan cada dos casillas; en la costa, sin pisar el agua
      const dry = (c, r) => c >= 0 && r >= 0 && c < this.n && r < this.n && !(this.def.sea && c + r > SHORE) && this.owns(c, r), on = (c, r) => !this.def.sea || c + r <= SHORE;
      const path = (c, r, dc, dr) => { if ((dc ? r : c) % 2 || !on(c + dc, r + dr) || this.along(c, dc)) return false; const a = Math.min(c, c + dc), b = Math.min(r, r + dr); return dc ? dry(a, r - 1) || dry(a, r) : dry(c - 1, b) || dry(c, b); };
      while (this.walkers.length > n) this.walkers.pop();
      while (this.walkers.length < n) {
        let c, r;
        do { c = 2 * Math.floor(Math.random() * (this.n / 2 + 1)); r = 2 * Math.floor(Math.random() * (this.n / 2 + 1)); } while (!on(c, r) || (!dry(c, r) && !dry(c - 1, r) && !dry(c, r - 1) && !dry(c - 1, r - 1)));
        this.walkers.push({ c, r, tc: c, tr: r, wait: Math.random() * 2 });
      }
      this.walkers.forEach((w, i) => {
        // reparte los que se ven entre todos los oficios
        const at = Math.floor((i * kinds.length) / n); w.kind = kinds[at]; w.id = i;
        // uno de los vecinos de ese oficio (js/gente.js)
        const same = (this.d.who || []).flatMap((k, j) => (Object.keys(R.HUMANS)[k] === w.kind ? [j] : [])); w.look = same.length ? R.folk(this, same[(at - kinds.indexOf(w.kind)) % same.length]).look : undefined;
        if (w.wait > 0) { w.wait -= dt; return; }
        const step = 0.42 * dt, dc = w.tc - w.c, dr = w.tr - w.r;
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
    for (const b of [...city.d.buildings].sort(byDepth)) {
      const l = city.cells(b), avg = (f) => l.reduce((n, o) => n + f(o), 0) / l.length, side = R.snap(avg((o) => o.c - o.r) * (TW / 2)), rise = Math.floor((2 * city.n - 2 - Math.max(...l.map((o) => o.c + o.r))) / 2);
      R.blit(x, R.buildingSprite(b.type, b.state, city.skin(b), R.look, city.frozen(b), !!b.big, city.light(b)), W / 2 + side - (b.big ? R.BIG_W : SW) / 2, R.TOWN_H - (b.big ? R.BIG_H : SH) - rise + 1);
    }
    // algo fundido con el aire, para que los meteoritos y el robot se lean bien
    x.globalCompositeOperation = 'source-atop';
    x.globalAlpha = 0.22;
    x.fillStyle = R.haze; x.fillRect(0, 0, W, R.TOWN_H);
    return cv;
  };

  // ---------- vista ----------
  const POP = 1.3; // segundos que se ve lo que sale de una máquina
  const BIG_SIDE = 1.5; // lado de una fábrica grande, en solares
  const KIND = {}, tone = (k) => KIND[k] || (KIND[k] = R.art.hex(R.KINDS[k].color));
  // lo que se repite en cada cuadro se dibuja una vez y se guarda
  const STAMP = {};
  const stamp = (key, w, h, paint) => {
    if (STAMP[key]) return STAMP[key];
    const cv = document.createElement('canvas'), x = cv.getContext('2d');
    cv.width = w * R.PX; cv.height = h * R.PX; x.scale(R.PX, R.PX); paint(x);
    return (STAMP[key] = cv);
  };
  // la línea al pie de un edificio, del color de su función
  const foot = (col) => stamp('pie' + col, TW, TH / 2 + 2, (x) => { x.fillStyle = col; for (let dx = -TW / 2; dx < TW / 2; dx += 0.5) x.fillRect(dx + TW / 2, R.snap((TW / 2 - Math.floor(Math.abs(dx + 0.25) * 2) / 2) / 2), 0.5, 1.5); });
  class CityView {
    constructor(city, W, H, atm, look, full) { // full: a pantalla completa, con poco encima
      this.city = city; this.W = W; this.H = H;
      this.mid = Math.round(H * (full ? 0.47 : 0.365)); this.room = full ? [2.4, 1.35, 0.6, 1.2] : [1.8, 0.94, 0.34, 0.85]; // el zoom se hace alrededor de este punto
      this.plan = city.plan; this.size = this.plan.size; // dónde cae cada casilla (js/plan.js)
      this.oy = this.mid - (this.size * TH) / 2;
      this.k = 1; this.px = 0; this.py = 0;
      this.min = Math.min(1, (W * 0.98) / (this.size * TW)); // de lejos se ve el mapa entero
      this.fit();
      this.sel = null; this.t = 0; this.photo = false; // photo: para la postal y el vídeo, sin avisos encima
      this.still = false; // still: el robot se queda donde está
      this.cars = []; this.lines = new Map(); // cables ya dibujados
      this.atm = atm; this.look = look || 0;
    }
    // de medidas del plano a píxeles
    iso(u, v) { return { x: this.W / 2 + (u - v) * (TW / 2), y: this.oy + (u + v) * (TH / 2) }; }
    pos(c, r) { const [u, v] = this.plan.lot(Math.floor(c), Math.floor(r)); return this.iso(u + (c % 1), v + (r % 1)); }
    middle(a, b) { return this.iso(...this.plan.mid(a, b)); }
    // una fábrica grande va en el centro de sus tres solares, sin pisar el cuarto ni la acera
    seat(b) {
      if (!b.big) return this.plan.lot(b.c, b.r);
      const P = this.plan, l = this.city.cells(b), id = l.map((o) => '' + o.c + o.r).join(), seats = this.seats || (this.seats = {});
      if (seats[id]) return seats[id];
      const a = b.c >> 1, q = b.r >> 1, three = l.map((o) => P.lot(o.c, o.r)), four = this.city.plant.tilesOf(a, q).find(([c, r]) => !l.some((o) => o.c === c && o.r === r)), o = P.lot(...four), S = BIG_SIDE;
      const u0 = three.reduce((n, x) => n + x[0], 0) / 3 + 0.5 - S / 2, v0 = three.reduce((n, x) => n + x[1], 0) / 3 + 0.5 - S / 2; let best = null;
      for (let du = -1.5; du <= 1.5; du += 0.1) for (let dv = -1.5; dv <= 1.5; dv += 0.1) {
        const u = u0 + du, v = v0 + dv, gap = Math.max(o[0] - u - S, u - o[0] - 1, o[1] - v - S, v - o[1] - 1); let d = 9;
        for (const [x, y] of [[0, 0], [S, 0], [0, S], [S, S], [S / 2, 0], [0, S / 2], [S, S / 2], [S / 2, S]]) { const k = P.look(u + x, v + y); d = Math.min(d, k.c.a === a && k.c.b === q && !(k.ring && k.r < P.ringR) ? k.d : -1); }
        const bad = 6 * Math.max(0, 0.05 - gap) + 6 * Math.max(0, 0.12 - d) + 0.3 * Math.hypot(du, dv);
        if (!best || bad < best[0]) best = [bad, u, v];
      }
      return (seats[id] = [best[1], best[2]]);
    }
    // dónde se dibuja un edificio: como pos, y up, lo que sobresale una grande por encima de las demás
    spot(b) { const p = this.iso(...this.seat(b)); return b.big ? { x: p.x, y: p.y + (BIG_SIDE - 1) * TH, up: 14 } : { x: p.x, y: p.y, up: 0 }; }
    depth(b) { const [u, v] = this.seat(b); return u + v + (b.big ? BIG_SIDE - 1 : 0); }
    // ---------- cámara ----------
    // al abrir, lo tuyo; a pantalla completa, más cerca: los bordes se ven arrastrando
    fit() {
      let a = 99, b = -99, t = 99, d = -99;
      for (let c = 0; c < SIDE; c++) for (let r = 0; r < SIDE; r++) if (this.city.owns(c, r) && !(this.city.sea(c, r))) { const [u, v] = this.plan.lot(c, r); a = Math.min(a, u - v - 1); b = Math.max(b, u - v + 1); t = Math.min(t, u + v); d = Math.max(d, u + v + 2); }
      this.k = Math.max(this.room[3], Math.min(this.room[0], (this.W * this.room[1]) / ((b - a) * (TW / 2)), (this.H * this.room[2]) / ((d - t) * (TH / 2))));
      if ((b - a) * (TW / 2) * this.k > this.W) { // no cabe todo: en el centro, tus edificios (o tus solares si no hay ninguno)
        const l = this.city.d.buildings.length ? this.city.d.buildings : this.city.d.land.map((q) => { const [x, y] = q.split(',').map(Number); return { c: 2 * x, r: 2 * y }; }).filter((o) => !this.city.sea(o.c, o.r)), at = l.map((o) => this.plan.lot(o.c, o.r)), avg = (f) => at.reduce((n, q) => n + f(q), 0) / at.length;
        a = b = avg(([u, v]) => u - v); t = avg(([u, v]) => u + v) + 0.5; d = t + 1;
      }
      this.px = (-(a + b) / 2) * (TW / 2) * this.k; this.py = -((t + d) / 2 - this.size) * (TH / 2) * this.k;
    }
    clamp() {
      const w = (this.size * TW * this.k) / 2, h = (this.size * TH * this.k) / 2;
      this.px = Math.max(-w, Math.min(w, this.px)); this.py = Math.max(-h, Math.min(h, this.py));
    }
    // acercar dejando quieto el punto (x, y) de la pantalla
    zoom(f, x = this.W / 2, y = this.mid) {
      const k = Math.max(this.min, Math.min(3.5, this.k * f)), q = k / this.k, dx = x - this.W / 2, dy = y - this.mid;
      this.px = dx - (dx - this.px) * q; this.py = dy - (dy - this.py) * q; this.k = k;
      this.clamp();
    }
    // deja una casilla a la vista, en el centro del mapa
    show(c, r) { const p = this.pos(c, r), k = this.k; this.px = -(p.x - this.W / 2) * k; this.py = -(p.y + TH / 2 - this.mid) * k; this.clamp(); }
    pan(dx, dy) { this.px += dx; this.py += dy; this.clamp(); }
    toWorld(x, y) { return [(x - this.W / 2 - this.px) / this.k + this.W / 2, (y - this.mid - this.py) / this.k + this.mid]; }
    toScreen(x, y) { return [(x - this.W / 2) * this.k + this.W / 2 + this.px, (y - this.mid) * this.k + this.mid + this.py]; }
    tileAt(sx, sy) {
      const [x, y] = this.toWorld(sx, sy);
      const u = (x - this.W / 2) / (TW / 2), v = (y - this.oy) / (TH / 2), p = (v + u) / 2, q = (v - u) / 2;
      const inside = this.plan.hit(p, q), [c, r, exact] = inside || [];
      const one = exact && this.city.at(c, r); if (one) return { c: one.c, r: one.r };
      // tocar la fachada o el tejado también elige el edificio
      for (const b of [...this.city.d.buildings].sort((a, b) => this.depth(b) - this.depth(a))) {
        const p = this.spot(b);
        if (b.state !== RUIN && b.type !== 'huerto' && Math.abs(x - p.x) <= (b.big ? 15 : 6) && y <= p.y + (b.big ? TH / 2 : TH) && y >= p.y - 9 - p.up) return { c: b.c, r: b.r };
      }
      return inside ? { c, r } : null; // en la calle, la casilla de al lado
    }
    tap(x, y) {
      const t = this.tileAt(x, y);
      this.sel = t && this.sel && t.c === this.sel.c && t.r === this.sel.r ? null : t;
    }
    update(dt) {
      this.t += dt; this.city.updateWalkers(dt);
      this.drive(dt); this.rove(dt); this.city.walkers.forEach((w, i) => this.stroll(w, i % 2 ? 0.52 : -0.52, dt));
      const p = this.city.plant; for (const o of p.pops) o.t += dt;
      p.pops = p.pops.filter((o) => o.t < POP);
    }

    // ---------- plano libre: gente por la acera y coches por su carril ----------
    // sitio de algo que va de (c, r) a (tc, tr), a un lado del centro de la calle; llega poco a poco, para doblar las esquinas sin saltos
    stroll(w, side, dt, quick = 4) {
      const go = Math.abs(w.tc - w.c) + Math.abs(w.tr - w.r) > 0.02, h = 0.12, dc = Math.sign(w.tc - w.c) * h, dr = Math.sign(w.tr - w.r) * h, p = this.plan.way(w.c, w.r);
      if (go) { const q = this.plan.way(Math.max(0, Math.min(10, w.c + dc)), Math.max(0, Math.min(10, w.r + dr))), l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > 0.01) w.dir = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }
      const d = w.dir || [1, 0], u = p[0] - d[1] * side, v = p[1] + d[0] * side, k = w.u === undefined ? 1 : Math.min(1, dt * quick);
      const x = w.u === undefined ? u - v : w.u - w.v; w.u = w.u === undefined ? u : w.u + (u - w.u) * k; w.v = w.v === undefined ? v : w.v + (v - w.v) * k;
      w.go = (w.go || 0) + ((w.u - w.v - x) / (dt || 1) - (w.go || 0)) * Math.min(1, dt * 12); if (Math.abs(w.go) > 0.12) w.face = w.go < 0 ? -1 : 1; // mira hacia donde va en la pantalla
    }
    // ¿hay calle, junto a algo tuyo, de este cruce al siguiente?
    street(c, r, dc, dr) {
      const city = this.city, on = (c, r) => !city.def.sea || c + r <= SHORE, mine = (c, r) => c >= 0 && r >= 0 && c < SIDE && r < SIDE && on(c, r) && city.owns(c, r);
      if (c + dc < 0 || r + dr < 0 || c + dc > SIDE || r + dr > SIDE || !on(c + dc, r + dr) || city.along(c, dc)) return false; const a = Math.min(c, c + dc), b = Math.min(r, r + dr); return dc ? mine(a, r - 1) || mine(a, r) : mine(c - 1, b) || mine(c, b);
    }
    // ---------- el robot da vueltas por la ciudad ----------
    // va de manzana en manzana por las calles y se para un momento en cada una; si hay algo averiado, suele ir a verlo.
    // Se guarda en la ciudad (city.bot), para que siga donde estaba al volver a entrar
    rove(dt) {
      const city = this.city, P = this.plan.plaza; let b = city.bot;
      if (!b) { // empieza junto a la fuente
        let best = 1e9, at = [4, 4]; for (let c = 0; c <= SIDE; c += 2) for (let r = 0; r <= SIDE; r += 2) { const p = this.plan.way(c, r), d = Math.hypot(p[0] - P[0], p[1] - P[1]); if (d < best && [[2, 0], [-2, 0], [0, 2], [0, -2]].some(([x, y]) => this.street(c, r, x, y))) { best = d; at = [c, r]; } }
        b = city.bot = { c: at[0], r: at[1], tc: at[0], tr: at[1], u: P[0] + 0.95, v: P[1] - 0.7, wait: 1.5, path: [], face: 0 };
      }
      if (this.still) return;
      if (b.wait > 0) { b.wait -= dt; b.face = 0; return; }
      const s = ROBOT_PACE * dt, dc = b.tc - b.c, dr = b.tr - b.r, p = this.plan.way(b.c, b.r), far = Math.hypot(p[0] - b.u, p[1] - b.v);
      if (far > 0.7) { /* se ha quedado atrás, rodeando la fuente: primero la alcanza */ }
      else if (Math.abs(dc) + Math.abs(dr) > s) { b.c += Math.sign(dc) * Math.min(s, Math.abs(dc)); b.r += Math.sign(dr) * Math.min(s, Math.abs(dr)); }
      else {
        b.c = b.tc; b.r = b.tr;
        if (!b.path.length) { b.path = this.route(b.c, b.r); if (b.trips) b.wait = 1.2 + Math.random() * 1.8; b.trips = 1; }
        const to = b.path.shift(); if (to) [b.tc, b.tr] = to;
      }
      const x = b.u - b.v, go = Math.min(1, dt * 6, (ROBOT_PACE * 4.2 * dt) / (far || 1)); b.u += (p[0] - b.u) * go; b.v += (p[1] - b.v) * go;
      const du = b.u - P[0], dv = b.v - P[1], h = Math.hypot(du, dv); // la fuente no se atraviesa
      if (h < 1.18) { const a = Math.atan2(dv, du) + (1.18 - h) * 0.6; b.u = P[0] + Math.cos(a) * 1.18; b.v = P[1] + Math.sin(a) * 1.18; }
      const v = (b.u - b.v - x) / (dt || 1); b.face = v > 0.35 ? 1 : v < -0.35 ? -1 : 0; // a los lados mira hacia donde va
    }
    // el camino más corto hasta la esquina de una manzana con edificios
    route(c, r) {
      const from = new Map([[c + ',' + r, null]]), l = [[c, r]];
      for (const [x, y] of l) for (const [dc, dr] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const k = (x + dc) + ',' + (y + dr); if (!from.has(k) && this.street(x, y, dc, dr)) { from.set(k, [x, y]); l.push([x + dc, y + dr]); } }
      const all = this.city.d.buildings, hurt = all.filter((b) => b.state !== OK), pool = hurt.length && Math.random() < 0.6 ? hurt : all, b = pool[Math.floor(Math.random() * pool.length)];
      const near = b ? l.filter(([x, y]) => [0, 2].includes(x - 2 * (b.c >> 1)) && [0, 2].includes(y - 2 * (b.r >> 1)) && (x !== c || y !== r)) : [], ends = near.length ? near : l.slice(1);
      let at = ends[Math.floor(Math.random() * ends.length)]; const out = [];
      while (at && (at[0] !== c || at[1] !== r)) { out.unshift(at); at = from.get(at.join()); }
      return out;
    }
    // los coches vuelven con la gente, cuando el mundo ya no está en ruinas
    drive(dt) {
      const city = this.city, n = this.look > 0.4 ? Math.min(8, Math.floor(Object.values(city.d.humans).reduce((a, b) => a + b, 0) / 4)) : 0, l = this.cars;
      const on = (c, r) => !city.def.sea || c + r <= SHORE, open = (...a) => this.street(...a);
      l.length = Math.min(l.length, n);
      for (let k = 0; l.length < n && k < 40; k++) { const c = 2 * Math.floor(Math.random() * 6), r = 2 * Math.floor(Math.random() * 6), to = on(c, r) && [[2, 0], [-2, 0], [0, 2], [0, -2]].find(([x, y]) => open(c, r, x, y)); if (to) l.push({ c, r, tc: c + to[0], tr: r + to[1], i: l.length }); }
      for (const w of l) {
        const s = 1.1 * dt, dc = w.tc - w.c, dr = w.tr - w.r;
        if (Math.abs(dc) + Math.abs(dr) > s) { w.c += Math.sign(dc) * Math.min(s, Math.abs(dc)); w.r += Math.sign(dr) * Math.min(s, Math.abs(dr)); }
        else {
          const from = w.from || [0, 0]; w.c = w.tc; w.r = w.tr;
          const ways = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([x, y]) => open(w.c, w.r, x, y)), on = ways.filter(([x, y]) => x !== -from[0] || y !== -from[1]), to = (on.length ? on : ways)[Math.floor(Math.random() * (on.length || ways.length))];
          if (to) { w.from = to; w.tc = w.c + to[0]; w.tr = w.r + to[1]; }
        }
        this.stroll(w, 0.2, dt, 10);
      }
    }

    // casilla elegida
    diamond(ctx, c, r, col, big) {
      const p = big ? this.iso(...this.seat(big)) : this.pos(c, r), w = TW * (big ? BIG_SIDE : 1);
      ctx.fillStyle = col;
      for (let dx = -w / 2; dx < w / 2; dx += 0.5) {
        const e = Math.floor(dx < 0 ? -dx - 0.5 : dx) / 2;
        ctx.fillRect(p.x + dx, p.y + e, 0.5, w / 2 - 2 * e);
      }
    }
    // borde de una manzana, por fuera del bordillo
    ring(ctx, a, b, col) { const e = this.plan.edge(a, b, col); if (e) R.blit(ctx, e.img, this.W / 2 - (this.size * TW) / 2 + e.x, this.oy + e.y); }
    // el cartel de una manzana, en su esquina de delante: el humo que le llega, lo que limpia lo verde y la gente que gana o pierde
    foot(q) {
      const wet = this.city.sea(2 * q.a + 1, 2 * q.b + 1) && q.list.length, b = wet && q.list.reduce((x, o) => (this.depth(o) > this.depth(x) ? o : x)); // si la esquina es mar, al pie del edificio de delante
      return b ? { x: this.spot(b).x, y: this.spot(b).y + TH + 4 } : this.iso(...this.plan.front(q.a, q.b));
    }
    airSign(ctx, q, full = true) {
      const n = q.humans; if (this.photo) return;
      if (!full) { if (n) { const p = this.foot(q); this.tag(ctx, p.x, p.y + 2, (n > 0 ? '+' : '-') + Math.abs(n), n > 0 ? '#ffe58a' : '#ff9a8c', 'gente'); } return; }
      const num = (v) => String(v), a = num(q.dirt), b = num(q.clean), wa = 8 + 4 * a.length, w = wa + 8 + 4 * b.length + (n ? 15 : 0), p = this.foot(q), X = R.snap(p.x - w / 2), Y = R.snap(p.y - 1.5);
      R.blit(ctx, stamp(['aire', a, b, n].join(), w + 1, 8, (c) => {
        c.fillStyle = n > 0 ? '#ffd24d' : n < 0 ? '#ff6a5c' : '#5a5670'; c.fillRect(0, 0.5, w + 1, 7); c.fillRect(0.5, 0, w, 8);
        c.fillStyle = '#181220'; c.fillRect(0.5, 0.5, w, 7);
        c.fillStyle = '#9a94a8'; for (const [x, y, e, f] of [[2, 4, 4.5, 2], [2.5, 3, 3, 2], [4, 2, 2, 2]]) c.fillRect(x, y, e, f); // humo
        R.drawText(c, a, 7.5, 1.5, '#d8d4e4');
        const L = wa + 0.5; c.fillStyle = '#5cd890'; for (const [x, y, e, f] of [[L + 1, 2, 3.5, 3], [L + 0.5, 2.5, 3.5, 3]]) c.fillRect(x, y, e, f); c.fillStyle = '#2f8c58'; c.fillRect(L, 5.5, 1, 1); // hoja
        R.drawText(c, b, L + 6, 1.5, '#a4f0c0');
        if (!n) return;
        const col = n > 0 ? '#ffe58a' : '#ff9a8c', x = w - 14.5;
        R.drawText(c, (n > 0 ? '+' : '-') + Math.abs(n), x, 1.5, col); c.fillStyle = col; c.fillRect(x + 10, 1.5, 2, 2); c.fillRect(x + 9, 4, 4, 2.5);
      }), X - 0.5, Y - 0.5);
    }
    // un letrero pequeño, con su icono, centrado en x
    tag(ctx, x, y, text, col, icon) {
      const ic = icon ? 7 : 0, w = R.textWidth(text) + 4 + ic;
      R.blit(ctx, stamp(['letrero', text, col, icon].join(), w + 1, 9, (c) => {
        c.fillStyle = col; c.fillRect(0, 0, w + 1, 9); c.fillStyle = '#181220'; c.fillRect(0.5, 0.5, w, 8); c.fillStyle = col;
        const art = { rayo: ['..##', '.##.', '####', '.##.', '##..', '#...'], gente: ['.##.', '.##.', '....', '####', '####', '####'], robot: ['####', '#..#', '####', '.##.', '####', '#..#'], hoja: ['..##', '.###', '####', '###.', '#...', '....'] }[icon];
        if (art) art.forEach((l, j) => [...l].forEach((ch, i) => { if (ch === '#') c.fillRect(2 + i, 1.5 + j, 1, 1); }));
        R.drawText(c, text, 2.5 + ic, 2, col, 'left', 1, 'rgba(0,0,0,0)');
      }), R.snap(x - w / 2) - 0.5, R.snap(y) - 4.5);
    }
    // cadenas, energía y manos, de tejado a tejado: las del edificio elegido (sb) o, sin elegir nada, las de la vista en curso
    wires(ctx, sb) {
      const luz = this.lens === 'energia', cad = this.lens === 'cadenas';
      const plant = this.city.plant, w = plant.web, top = (b, h) => { const p = this.spot(b); return { x: p.x, y: p.y - h - p.up }; };
      // el dibujo de un cable de a hasta b se guarda: solo se repinta lo que se mueve. at: el punto k de 0 a 1
      const at = (a, b, sag, k) => [R.snap(a.x + (b.x - a.x) * k), R.snap(a.y + (b.y - a.y) * k + sag * 4 * k * (1 - k))];
      const long = (a, b) => Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 4) * 2);
      const line = (what, a, b, sag, coats) => {
        const A = { x: R.snap(a.x), y: R.snap(a.y) }, B = { x: R.snap(b.x), y: R.snap(b.y) }, x0 = Math.min(A.x, B.x) - 2, y0 = Math.min(A.y, B.y) - 2, n = long(A, B);
        const wide = Math.abs(B.x - A.x) + 4, high = Math.abs(B.y - A.y) + Math.ceil(sag) + 4, k = [what, B.x - A.x, B.y - A.y].join();
        if (!this.lines.has(k)) {
          if (this.lines.size > 300) this.lines.clear();
          const cv = document.createElement('canvas'); cv.width = wide * 2; cv.height = high * 2;
          const c = cv.getContext('2d'); c.scale(2, 2); c.translate(-x0, -y0);
          for (const [col, w] of coats) { c.fillStyle = col; for (let i = 0; i <= n; i++) { const [x, y] = at(A, B, sag, i / n); c.fillRect(x - w / 2, y - w / 2, w, w); } }
          this.lines.set(k, cv);
        }
        ctx.drawImage(this.lines.get(k), x0, y0, wide, high);
      };
      for (const [m, l] of w.hands) for (const h of l) {
        if (sb ? sb !== m && sb !== h : !luz) continue;
        const a = top(h, 12), b = top(m, 7), sag = 2 + Math.abs(b.x - a.x) * 0.04;
        line('manos', a, b, sag, [['#4a3410', 1.5], ['#ffd24d', 0.5]]);
        ctx.fillStyle = '#fff0b0'; const [x, y] = at(a, b, sag, (this.t * 0.4) % 1); ctx.fillRect(x - 1, y - 1, 2, 2);
      }
      for (const [m, l] of w.power) for (const g of l) {
        if (sb ? sb !== m && sb !== g : !luz || g.type === R.NET.FAR) continue; // los del reactor irían a todas partes: solo al elegirlo
        const a = top(g, 18), b = top(m, 11), sag = 3 + Math.abs(b.x - a.x) * 0.06;
        line('cable', a, b, sag, [['#1c2438', 1.5], ['#5cc8ff', 0.5]]);
        { ctx.fillStyle = '#ffffff'; for (const o of [0, 0.5]) { const [x, y] = at(a, b, sag, (this.t * 0.7) % 0.5 + o); ctx.fillRect(x - 1, y - 0.75, 2, 1.5); } }
      }
      for (const l of w.chains) {
        if (sb ? !l.includes(sb) : !cad) continue;
        const links = [], inn = [l[0]], out = l.slice(1);
        // cada una se une con la más cercana de las ya unidas
        while (out.length) {
          let best = null;
          for (const a of inn) for (const b of out) { const p = top(a, 4), q = top(b, 4), d = Math.hypot(p.x - q.x, 2 * (p.y - q.y)); if (!best || d < best[0]) best = [d, a, b]; }
          links.push(best); inn.push(best[2]); out.splice(out.indexOf(best[2]), 1);
        }
        for (const [, a, b] of links) { const p = top(a, 3), q = top(b, 3), n = long(p, q); line('cadena', p, q, 0, [['#3c2018', 3], ['#ff9a4c', 2]]); ctx.fillStyle = '#ffe0b0'; for (let i = Math.floor(this.t * 6) % 8; i <= n; i += 8) { const [x, y] = at(p, q, 0, i / n); ctx.fillRect(x - 0.75, y - 0.5, 1.5, 1); } }
        // lo que gana cada una
        const [, a, b] = links.sort((x, y) => y[0] - x[0])[0], p = top(a, 3), q = top(b, 3), t = '+' + Math.round(Math.min(R.NET.CHAIN_MAX, R.NET.CHAIN * (plant.chainOf(l[0]) - 1)) * 100) + '%', wide = R.textWidth(t) + 4, x = R.snap((p.x + q.x) / 2 - wide / 2), y = R.snap((p.y + q.y) / 2 - 4);
        R.blit(ctx, stamp('cadena' + t, wide + 1, 9, (c) => { c.fillStyle = '#ff9a4c'; c.fillRect(0, 0, wide + 1, 9); c.fillStyle = '#181220'; c.fillRect(0.5, 0.5, wide, 8); R.drawText(c, t, 2.5, 2, '#ffd8a8', 'left', 1, 'rgba(0,0,0,0)'); }), x - 0.5, y - 0.5);
      }
      ctx.globalAlpha = 1;
    }
    // bocanada de humo pixelada
    cloud(ctx, x, y, k = 1) { R.blit(ctx, stamp('nube' + k, 18, 14, (c) => { for (const [dx, dy, s, col] of [[-4, 0, 5, '#5c5462'], [0, -2, 5, '#6e6674'], [-1.5, 1, 4.5, '#4c4652']]) { c.fillStyle = col; c.fillRect(R.snap(7 + dx * k), R.snap(5 + dy * k), R.snap(s * k), R.snap((s - 1) * k)); c.fillRect(R.snap(7.5 + dx * k), R.snap(4.5 + dy * k), R.snap(s * k - 1), R.snap(s * k)); } }), R.snap(x) - 7, R.snap(y) - 5); }
    // el humo que queda sobre una manzana cuando lo verde no basta
    haze(ctx, a, b, n) {
      const p = this.middle(a, b);
      for (let i = 0; i < Math.min(5, 1 + n); i++) {
        const k = (this.t * 0.07 + i * 0.37) % 1, g = i * 2.4 + a + b * 2;
        ctx.globalAlpha = 0.5 * Math.sin(k * Math.PI);
        this.cloud(ctx, p.x + Math.cos(g) * 15 + 12 * (k - 0.5), p.y - 6 + Math.sin(g) * 7 - 5 * k, 0.8 + (i % 3) * 0.25);
      }
      ctx.globalAlpha = 1;
    }

    draw(ctx) {
      const city = this.city, plant = city.plant;
      const depth = (b) => this.depth(b);
      ctx.save();
      ctx.translate(this.W / 2 + this.px - (this.W / 2) * this.k, this.mid + this.py - this.mid * this.k); ctx.scale(this.k, this.k);
      // el campo, hasta donde llegue la pantalla
      const F = R.FIELD, img = R.fieldTile(this.look, this.plan.skin), [x0, y0] = this.toWorld(0, 0), [x1, y1] = this.toWorld(this.W, this.H);
      for (let y = Math.floor(y0 / F) * F; y < y1; y += F) for (let x = Math.floor(x0 / F) * F; x < x1; x += F) ctx.drawImage(img, x, y, F + 0.5, F + 0.5);
      if (this.plan.shore) R.drawSea(ctx, this.plan, this.W / 2 - (this.size * TW) / 2, this.oy, [x0, y0, x1, y1], this.look, this.t);
      const web = plant.web, qs = plant.quarters, qOf = (b) => qs.find((q) => q.a === b.c >> 1 && q.b === b.r >> 1);
      // el suelo solo se rehace cuando cambia algo que se ve en él
      const lens = this.lens, sbNow = this.sel && city.at(this.sel.c, this.sel.r), D0 = R.BUILDINGS;
      const key = [city.d.buildings.map((b) => b.type + b.c + b.r + b.state + (b.big ? 'g' : '')), city.d.land.length, city.d.piers.length, Math.round(this.atm * 20)].join('|');
      if (this.floorKey !== key) {
        this.floorKey = key;
        const orch = city.d.buildings.filter((b) => (b.type === 'huerto' || b.type === 'invernadero') && b.state === OK);
        // el verde sale de los huertos y crece con la atmósfera
        const green = (c, r) => {
          let g = this.atm * 0.5 + this.look * 0.12;
          for (const o of orch) g += Math.max(0, 0.7 - 0.22 * Math.hypot(o.c - c, o.r - r));
          if (city.def.cold) return city.warm(c, r) ? Math.min(1, 0.6 + g * 0.5) : 0; // el resto es nieve
          return Math.min(1, g);
        };
        const rim = (c, r) => { const b = city.at(c, r); return b && b.big ? -1 : b ? tone(R.BUILDINGS[b.type].kind) : 0; };
        const kerb = (a, b) => { const q = qs.find((o) => o.a === a && o.b === b); return !q ? 0 : q.full ? 0xffd24d : q.smoke ? 0xff6a5c : 0; };
        this.floor = this.plan.floor(this.look, (a, b) => city.owns(2 * a, 2 * b), (a, b) => Math.min(1, this.look * this.plan.theme.lush + green(2 * a, 2 * b)), rim, kerb, city.def.sea && city.d.piers);
      }
      R.blit(ctx, this.floor, this.W / 2 - (this.size * TW) / 2, this.oy);
      // destellos que se mueven en el mar
      if (city.def.sea) for (let i = 0; i < 26; i++) {
        const c = (i * 1.37) % city.n, r = (i * 2.71) % city.n, k = (this.t * 0.35 + i * 0.19) % 1;
        if (!city.sea(Math.floor(c), Math.floor(r))) continue;
        const p = this.pos(c, r), w = R.snap(1 + 2.5 * Math.sin(k * Math.PI));
        ctx.globalAlpha = 0.65 * Math.sin(k * Math.PI); ctx.fillStyle = '#e8ffff';
        ctx.fillRect(R.snap(p.x - w / 2 + k * 3), R.snap(p.y), w, 0.5);
        ctx.globalAlpha = 1;
      }
      // terreno que ya se puede pagar
      if (!this.sel) for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (plant.canClear(a, b) && city.canPay(plant.landCost(a, b))) {
        const p = this.middle(a, b), x = R.snap(p.x), y = R.snap(p.y);
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(this.t * 3); ctx.fillStyle = '#ffd24d'; ctx.fillRect(x - 4, y - 0.75, 8, 1.5); ctx.fillRect(x - 0.75, y - 4, 1.5, 8); ctx.globalAlpha = 1;
      }
      const sb = this.sel && city.at(this.sel.c, this.sel.r), mine = this.sel && plant.parcel(this.sel.c, this.sel.r);
      if (this.sel) {
        const own = city.owns(this.sel.c, this.sel.r);
        ctx.globalAlpha = 0.6 + 0.25 * Math.sin(this.t * 6);
        if (own) this.diamond(ctx, this.sel.c, this.sel.r, '#ffd24d', sb && sb.big ? sb : null);
        else for (const [c, r] of plant.tilesOf(...mine)) this.diamond(ctx, c, r, '#ffd24d');
        ctx.globalAlpha = 1;
        if (own && !(city.def.sea && this.sel.c + this.sel.r > SHORE)) this.ring(ctx, ...mine, '#ffffff');
        // con cuáles se conecta
        if (own) { ctx.globalAlpha = 0.75; for (const [x, y] of plant.beside(...mine)) if (city.owns(2 * x, 2 * y)) this.ring(ctx, x, y, '#7cd4ff'); ctx.globalAlpha = 1; }
      }

      // lo que va de un edificio a otro: manos, corriente y humo
      const flows = [], flow = (from, to, what) => flows.push({ z: Math.max(depth(from), depth(to)) + 1.2, from, to, what });
      {
        const D = R.BUILDINGS, dirty = city.d.buildings.filter((o) => city.works(o) && plant.dirty(o));
        for (const m of plant.list.filter((o) => o.on && sbNow && lens !== 'humo')) { for (const g of web.power.get(m) || []) if (sbNow === g || sbNow === m) flow(g, m, 'chispa'); for (const h of web.hands.get(m) || []) if (sbNow === h || sbNow === m) flow(h, m, 'manos'); }
        for (const q of qs) if (q.smoke && (lens === 'humo' || (mine && q.a === mine[0] && q.b === mine[1]))) { const near = plant.beside(q.a, q.b).map((o) => o.join()).concat(q.a + ',' + q.b), from = dirty.filter((o) => near.includes(plant.parcel(o.c, o.r).join())); if (from.length) q.on.filter((o) => D[o.type].beds).forEach((h, i) => flow(from[i % from.length], h, 'humo')); }
      }
      const domes = city.list('cupula').filter((b) => b.state === OK).map((b) => ({ z: Math.max(...plant.tilesOf(b.c >> 1, b.r >> 1).map(([c, r]) => depth({ c, r }))) + 1.5, dome: [b.c >> 1, b.r >> 1] }));
      const items = city.d.buildings.map((b) => ({ z: depth(b) + 1, b }))
        .concat(city.walkers.map((w) => ({ z: w.u !== undefined ? w.u + w.v : this.plan.way(w.c, w.r).reduce((x, y) => x + y), w })))
        .concat(flows, domes, this.scenery())
        .sort((a, b) => a.z - b.z);
      // en una vista, lo que no cuenta se apaga
      const veil = !!lens && !this.sel, tells = { energia: (b) => plant.uses(b) || R.NET.WATTS[b.type], cadenas: (b) => D0[b.type].machine, humo: (b) => D0[b.type].beds || plant.dirty(b) || D0[b.type].kind === 'vida', produccion: (b) => D0[b.type].machine }[lens] || (() => true);
      if (veil) {
        ctx.fillStyle = 'rgba(28,24,44,0.42)'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        if (lens === 'energia') { const seen = new Set(); for (const { b: g, far } of web.power.src) { if (far) for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (city.owns(2 * a, 2 * b)) seen.add(a + ',' + b); const [a, b] = plant.parcel(g.c, g.r); for (const [x, y] of [[a, b], ...plant.beside(a, b)]) if (city.owns(2 * x, 2 * y)) seen.add(x + ',' + y); } for (const q of seen) this.ring(ctx, ...q.split(',').map(Number), '#7cd4ff'); }
        if (lens === 'humo') for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (city.owns(2 * a, 2 * b)) { const n = web.smoke[a * 5 + b] - web.clean[a * 5 + b]; this.ring(ctx, a, b, n > 0 ? '#ff6a5c' : '#5cd890'); }
      }
      for (const it of items) {
        if (it.paint) { ctx.globalAlpha = veil ? 0.35 : 1; it.paint(ctx); ctx.globalAlpha = 1; continue; }
        if (it.what) {
          const a = this.spot(it.from), b = this.spot(it.to), k = (this.t * (it.what === 'humo' ? 0.4 : 0.6) + it.z * 0.37) % 1;
          const x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k, up = 9 * Math.sin(k * Math.PI);
          ctx.globalAlpha = Math.min(1, 5 * Math.min(k, 1 - k));
          if (it.what === 'manos') R.person(ctx, x, y - up + 7, 'ingeniero', Math.floor(this.t * 7) % 4, undefined, b.x < a.x ? -1 : 1);
          else if (it.what === 'humo') { ctx.globalAlpha *= 0.85; this.cloud(ctx, x, y - 12); }
          else ctx.drawImage(R.matImage(it.what), R.snap(x - 3.5), R.snap(y - 8 - up), 7, 7);
          ctx.globalAlpha = 1;
          continue;
        }
        if (it.dome) {
          const p = this.middle(...it.dome), D = this.domes || (this.domes = R.domeSprites(TW * 1.3, TH * 1.3));
          ctx.globalAlpha = 0.13; R.blit(ctx, D.glass, p.x - D.dx, R.snap(p.y) - D.dy);
          ctx.globalAlpha = 0.6; R.blit(ctx, D.bars, p.x - D.dx, R.snap(p.y) - D.dy); ctx.globalAlpha = 1;
          continue;
        }
        if (it.w) {
          if (veil) continue;
          const p = this.iso(...(it.w.u !== undefined ? [it.w.u, it.w.v] : this.plan.way(it.w.c, it.w.r))), go = !(it.w.wait > 0), h = it.w.kind === 'maquina' && go ? (Math.floor(this.t * 6) % 2) * 0.5 : 0;
          ctx.fillStyle = 'rgba(10,8,20,0.3)';
          ctx.fillRect(R.snap(p.x) - 2, R.snap(p.y) - 0.5, 4, 1);
          R.person(ctx, p.x, p.y - h, it.w.kind, go ? Math.floor(this.t * 8.5 + (it.w.id || 0) * 1.3) % 4 : 'quieto', it.w.look, it.w.face);
          continue;
        }
        const b = it.b, p = this.spot(b), kind = R.BUILDINGS[b.type].kind;
        const on = city.works(b), bob = b.type === 'barco' ? R.snap(Math.sin(this.t * 1.6 + b.c) * 0.8) : 0;
        // las aspas del molino giran, más deprisa donde sopla el viento
        const skin = b.type === 'molino' ? (on ? Math.floor(this.t * (city.def.wind ? 9 : 5)) % 4 : 0) : city.skin(b);
        const faint = veil && !tells(b); if (faint) ctx.globalAlpha = 0.35;
        R.blit(ctx, R.buildingSprite(b.type, b.state, skin, this.look, city.frozen(b), !!b.big, city.light(b)), p.x - (b.big ? R.BIG_W : SW) / 2, p.y + TH - (b.big ? R.BIG_H : SH) + 1 + bob);
        // al pie, el color de su función; apagado si no funciona
        if (!bob && !b.big) R.blit(ctx, foot(on ? R.KINDS[kind].color : '#6a6470'), p.x - TW / 2, p.y + TH / 2 - 0.5);
        ctx.globalAlpha = 1; if (faint) continue;
        const puff = (col, px, py, sp, rise = 14) => {
          for (let i = 0; i < 4; i++) {
            const k = (this.t * sp + i / 4) % 1, q = R.snap(1 + k * 1.6);
            ctx.globalAlpha = 0.75 * (1 - k);
            ctx.fillStyle = col;
            ctx.fillRect(R.snap(px + Math.sin(k * 5 + i) * 2 - q / 2), R.snap(py - k * rise - q / 2), q, q);
          }
          ctx.globalAlpha = 1;
        };
        const soot = this.look > 0.6 ? '#d8d4dc' : '#6c6470';
        if (b.state === BROKEN) puff('#4a4450', p.x, p.y - 6, 0.6);
        else if (kind === 'trabajo' && !(R.NET.WATTS[b.type] && !plant.dirty(b)) && (R.BUILDINGS[b.type].machine ? b.on : on)) {
          const n = b.big ? 3 : R.BUILDINGS[b.type].machine ? b.lvl || 1 : 1;
          if (b.big) for (let i = 0; i < 3; i++) puff(soot, p.x + (i - 1) * 8, p.y - 28 - (i % 2) * 4, 0.36 + i * 0.07, 20);
          else for (let i = 0; i < n; i++) puff(soot, p.x - (n > 1 || ['horno', 'caldera', 'barco'].includes(b.type) ? 4 : 0) + i * 4, p.y - 14, 0.4 + i * 0.07, 16);
        } else if (b.type === 'faro') {
          // el haz gira
          const a = this.t * 1.3, len = 26 * Math.cos(a), hh = 3 + 3 * Math.abs(Math.sin(a));
          ctx.fillStyle = '#fff4b0'; ctx.globalAlpha = 0.35;
          for (let q = 2; q < Math.abs(len); q += 0.5) { const e = R.snap(1 + (hh * q) / 26); ctx.fillRect(R.snap(p.x + Math.sign(len) * q), R.snap(p.y - 20.5 - e / 2), 0.5, e); }
          ctx.globalAlpha = 1;
        } else if (b.type === 'reactor') puff('#d8ff9c', p.x - 4, p.y - 15, 0.4);
        else if (b.type === 'estufa') puff('#ffb050', p.x, p.y - 17, 0.7);
        else if (on && b.type === 'planta' && city.save.stock.gas > 0) puff('#f0e4ff', p.x - 3.5, p.y - 13, 0.45);
      }
      // en el plano libre, el cartel solo sale en el barrio elegido y donde el humo espanta; lo demás lo dice el color del bordillo
      if ((!veil || lens === 'humo')) for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) { const n = web.smoke[a * 5 + b] - web.clean[a * 5 + b]; if (n > 0 && city.owns(2 * a, 2 * b)) this.haze(ctx, a, b, n); }
      if (mine && city.owns(this.sel.c, this.sel.r) && !city.sea(this.sel.c, this.sel.r)) this.airSign(ctx, plant.quarter(...mine));
      if (lens === 'humo' && veil) { for (const q of qs) this.airSign(ctx, q); }
      else if (!veil) for (const q of qs) if (q.humans < 0 && !(mine && q.a === mine[0] && q.b === mine[1])) this.airSign(ctx, q, false);
      this.wires(ctx, sb);
      // máquinas: lo que acaba de salir sube, y si le falta material se ve cuál
      if (lens === 'energia' && veil) {
        const src = (l, icon, col) => { for (const q of l) { const p = this.spot(q.b); this.tag(ctx, p.x, p.y - 24, `${q.to.length}/${q.cap}`, col, icon); } };
        src(web.power.src, 'rayo', '#7cd4ff'); src(web.hands.src, 'gente', '#ffd24d');
        for (const b of web.users) if (web.power.has(b) && !city.occupied(b)) { const p = this.spot(b); this.tag(ctx, p.x, p.y - 21 - p.up, 'OK', '#5cff9c', ''); }
      }
      if (lens === 'produccion' && veil) for (const b of plant.list) if (plant.ok(b)) {
        const p = this.spot(b), k = Object.keys(R.MACHINES.find((o) => o.id === b.type).out)[0], t = '+' + (b.n || 0), w = R.textWidth(t) + 13, x = R.snap(p.x - w / 2), y = R.snap(p.y - 20 - p.up), stuck = !b.on && R.MAT_INFO[plant.block(b)];
        ctx.fillStyle = stuck ? '#ff6a5c' : '#5cff9c'; ctx.fillRect(x - 0.5, y - 5.5, w + 1, 11); ctx.fillStyle = '#181220'; ctx.fillRect(x, y - 5, w, 10);
        ctx.drawImage(R.matImage(k), x + 1, y - 4, 8, 8); R.drawText(ctx, t, x + 10.5, y - 2.5, '#ffffff', 'left', 1, 'rgba(0,0,0,0)');
      }
      const dark = plant.dark;
      for (const b of dark.concat(plant.list.filter((o) => !dark.includes(o)))) {
        if (this.photo || (veil && lens !== 'energia')) break; // las otras vistas ya dicen lo suyo
        const poor = b !== sb && dark.includes(b) && 'corriente', lack = poor || (!veil && b !== sb && plant.ok(b) && !b.on && plant.block(b));
        if (!poor && !R.MAT_INFO[lack]) continue;
        const p = this.spot(b), x = R.snap(p.x), y = R.snap(p.y - 21 - p.up);
        ctx.fillStyle = '#ff6a5c'; ctx.fillRect(x - 5.5, y - 5.5, 11, 11); ctx.fillRect(x - 1, y + 5.5, 2, 1.5);
        ctx.fillStyle = '#2a3142'; ctx.fillRect(x - 4.5, y - 4.5, 9, 9);
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(this.t * 4); if (lack === 'corriente') { ['...##', '..##.', '.####', '..##.', '.##..', '.#...'].forEach((l, j) => [...l].forEach((ch, i) => { if (ch === '#') { ctx.fillStyle = '#ffe04c'; ctx.fillRect(x - 3.75 + i * 1.25, y - 3.75 + j * 1.25, 1.25, 1.25); } })); ctx.fillStyle = '#ff6a5c'; for (let i = 0; i < 16; i++) ctx.fillRect(x - 4 + i * 0.5, y - 4 + i * 0.5, 1, 1); } // rayo tachado
        else ctx.drawImage(R.matImage(lack), x - 3.5, y - 3.5, 7, 7);
        ctx.globalAlpha = 1;
      }
      for (const o of plant.pops) {
        if (o.t < 0 || veil) continue;
        const p = this.spot(o.b), k = o.t / POP, x = R.snap(p.x), y = R.snap(p.y - p.up - (o.b === sb ? 28 : 16) - 12 * Math.sqrt(k)); // elegida, por encima de la flecha
        ctx.globalAlpha = Math.min(1, 3 * (1 - k));
        ctx.drawImage(R.matImage(o.k), x - 9, y - 4, 8, 8);
        R.outlineText = true; R.drawText(ctx, '+' + o.n, x + 1, y - 2, '#ffffff'); R.outlineText = false;
        ctx.globalAlpha = 1;
      }
      // elegido un edificio: flecha encima, + en quien lo ayuda o recibe su ayuda, y × en quien le echa humo o lo recibe
      if (sb) {
        const mark = (o, col, rows) => {
          const q = this.spot(o), y = R.snap(q.y - 24 - q.up + Math.sin(this.t * 4) * 1.5), px = 1.5, x0 = q.x - (rows[0].length * px) / 2;
          for (const [c, g] of [['#120c18', 0.75], [col, 0]]) { ctx.fillStyle = c; rows.forEach((l, j) => [...l].forEach((ch, i) => { if (ch === '#') ctx.fillRect(x0 + i * px - g, y + j * px - g, px + 2 * g, px + 2 * g); })); }
        };
        const PLUS = ['..#..', '..#..', '#####', '..#..', '..#..'], X = ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'];
        const q = qOf(sb), D = R.BUILDINGS;
        {
          const near = plant.beside(...mine).map((o) => o.join()).concat(mine.join()), at = (o) => plant.parcel(o.c, o.r).join(), dirt = (o) => plant.dirty(o);
          for (const o of city.d.buildings) {
            if (o === sb || !city.works(sb) || !city.works(o)) continue;
            const gives = (a, b) => (web.power.get(b) || []).includes(a) || (web.hands.get(b) || []).includes(a), mates = o.type === sb.type && web.chains.some((l) => l.includes(o) && l.includes(sb));
            if (mates || gives(o, sb) || gives(sb, o)) mark(o, '#5cff9c', PLUS);
            else if (near.includes(at(o)) && ((dirt(o) && D[sb.type].beds && q.smoke) || (dirt(sb) && D[o.type].beds && qOf(o).smoke))) mark(o, '#ff6a5c', X);
          }
        }
        mark(sb, '#ffd24d', ['#####', '.###.', '..#..']);
      }
      if (this.party) { // se acaba de completar una manzana
        const k = (this.t - this.party.t) / 1.4, p = this.middle(this.party.a, this.party.b);
        if (k >= 1) this.party = null;
        else for (let i = 0; i < 28; i++) {
          const a = i * 2.4, d = 8 + 40 * Math.sqrt(k) * (0.6 + 0.4 * Math.sin(i * 7)), s = R.snap(2.5 * (1 - k) + 0.5);
          ctx.fillStyle = Object.values(R.KINDS)[i % 4].color; ctx.fillRect(R.snap(p.x + Math.cos(a) * d), R.snap(p.y - 10 + Math.sin(a) * d * 0.5 - 30 * k + 34 * k * k), s, s);
        }
      }
      ctx.restore();
    }
    // árboles, plaza, coches y el robot
    scenery() {
      const P = this.plan, alive = this.look > 0.45, shade = (ctx, p, w) => { ctx.fillStyle = 'rgba(40,48,68,0.25)'; ctx.fillRect(R.snap(p.x - w / 2), R.snap(p.y) - 0.5, w, 1.5); };
      const put = (u, v, paint, up = 0) => ({ z: u + v + up, paint: (ctx) => paint(ctx, this.iso(u, v)) });
      const out = P.trees.map((o) => put(o.u, o.v, (ctx, p) => { const green = alive && (o.a < 0 || this.city.owns(2 * o.a, 2 * o.b)); shade(ctx, p, 6); R.blit(ctx, R.treeSprite(o.kind, o.r, green), R.snap(p.x) - 9, R.snap(p.y) - 18.5); }));
      for (const w of this.cars) if (w.u !== undefined) out.push(put(w.u, w.v, (ctx, p) => { const [x, y] = w.dir || [1, 0]; R.blit(ctx, R.carSprite(w.i, Math.abs(x) > 1.9 * Math.abs(y) ? 'u' : Math.abs(y) > 1.9 * Math.abs(x) ? 'v' : 'x'), R.snap(p.x) - 13, R.snap(p.y) - 17); }));
      const [u, v] = P.plaza;
      out.push(put(u, v, (ctx, p) => R.blit(ctx, R.fountainSprite(alive ? 1 : 0, alive ? Math.floor(this.t * 8) % 3 : 0), p.x - 14, R.snap(p.y) - 27)));
      if (!this.city.bot) this.rove(0);
      const bot = this.city.bot, pose = bot.face ? (bot.face > 0 ? 'right' : 'left') : this.t % 3.4 < 0.12 ? 'blink' : 'idle';
      out.push(put(bot.u, bot.v, (ctx, p) => { const up = R.snap(2.5 + Math.sin(this.t * 2.6)); shade(ctx, p, 18 - up); R.drawRobot(ctx, R.robot[pose][Math.floor(this.t * 12) & 1], R.snap(p.x), R.snap(p.y) - up); }, 0.2));
      return out;
    }
    cheer(a, b) { this.party = { a, b, t: this.t }; }
  }
  R.CityView = CityView;
  R.CITY_RULES = { OK, BROKEN, RUIN, HOUSE, WATER, BREATHABLE };
})();
