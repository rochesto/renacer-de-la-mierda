// LAS MANZANAS: el terreno va en manzanas de 2 × 2 con calles entre ellas. Cada edificio tiene un color, que dice para qué sirve.
// Aquí están los colores y las cuentas por manzana. Lo que pasa entre unas y otras (energía, cadenas, humo) está en js/net.js.
(function () {
  const R = (window.R = window.R || {});

  R.KINDS = {
    casa: { name: 'Casas', color: '#ffcf3a', does: 'Donde se duerme. Con gente dentro, ayudan a las máquinas de su manzana y de las de al lado.' },
    trabajo: { name: 'Trabajo', color: '#ff8a4c', does: 'Hace material con lo que recoges. Echa humo en su manzana y algo en las de al lado.' },
    vida: { name: 'Vida', color: '#3ccf8e', does: 'Agua, aire y abrigo. Lo verde que no es una máquina limpia el humo.' },
    barrio: { name: 'Barrio', color: '#b58cff', does: 'Lo que hace que la gente quiera venir.' },
  };
  const KEYS = Object.keys(R.KINDS);

  // de qué color es cada edificio y, en pocas palabras, qué da. {x} es el dibujo de un material; {h}, un humano; {m}, una máquina
  const OF = {
    casa: { vivienda: 'Duermen 4{h}', pisos: 'Duermen 8{h}', nave: 'Duermen 4{m}', mixta: 'Duermen 4{h} y 4{m}' },
    trabajo: { prensa: '', horno: '', hormigonera: '', vidrio: '', caldera: '', ensambla: '', dinamo: '', central: '', generador: '', reactor: '', solar: '', drones: 'Hace una tarea en cada lluvia', estacion: 'Manda material a otras ciudades', barco: '+2{coral} y +4{sal} por lluvia' },
    vida: { fusor: '', electro: '', vivero: '', huerto: '+2{aguaL} y +1{oxigeno} por lluvia', invernadero: '+4{aguaL} y +2{oxigeno} por lluvia. Limpia el doble', molino: '+3{aguaL} por lluvia, 6 con viento. Limpia', jardin: '+2{oxigeno} y +1% de aire por lluvia', depuradora: '+5{aguaL} por lluvia. Limpia el doble', planta: '+1% de aire, y otro por cada 2{gas}', cupula: 'Protege su manzana', estufa: 'Calienta su manzana', acueducto: '+3{aguaL} y +2{oxigeno} en todas partes. Limpia' },
    barrio: { mural: '+1{h} por lluvia', escuela: '1 servicio y +10% a las máquinas', mercado: '1 servicio y cambia lo que sobra', bomberos: '1 servicio y repara una avería', faro: '1 servicio y guía con marea alta', plaza: '2 servicios', farolas: '1 servicio', termas: '2 servicios', acuario: '1 servicio y +3{oxigeno} por lluvia', teatro: '3 servicios', hospital: '2 servicios y cura antes al robot', laser: 'Rompe meteoritos grandes', monumento: 'Aquí se firma la paz', reloj: '+1{h} por lluvia en todas partes', observatorio: '+15% de cámara lenta', puerto: 'Los trenes traen la mitad más' },
  };
  for (const kind of KEYS) for (const [id, gist] of Object.entries(OF[kind])) Object.assign(R.BUILDINGS[id], { kind, gist });
  R.BUILDINGS.muelle.gist = 'Una casilla más de tierra';

  Object.defineProperties(R.Plant.prototype, Object.getOwnPropertyDescriptors({
    inBlock(a, b) { return this.city.d.buildings.filter((o) => { const [x, y] = this.parcel(o.c, o.r); return x === a && y === b; }); },
    quarterOf(b) { return this.quarter(...this.parcel(b.c, b.r)); },
    get quarters() {
      const seen = new Map();
      for (const b of this.city.d.buildings) { const [x, y] = this.parcel(b.c, b.r); seen.set(x + ',' + y, [x, y]); }
      return [...seen.values()].map(([x, y]) => this.quarter(x, y));
    },
    get fullCount() { return this.quarters.filter((q) => q.full).length; }, // manzanas con casas de aire limpio
    // humanos de más o de menos en cada lluvia por cómo están las manzanas
    get appeal() { return this.quarters.reduce((n, q) => n + q.humans, 0); },
    bonus(b) { return this.extras(b).reduce((n, e) => n + e[1], 0); },

  }));
})();
