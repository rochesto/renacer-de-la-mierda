// MESA DE FUSIONES: dos elementos dan otro, que a su vez reacciona con más.
// Todo sale de lo que cae en la lluvia. Hay dos clases de finales, que ya no reaccionan:
// las piezas del robot y los edificios. Lo que se descubre abre su máquina o se puede construir.
(function () {
  const R = (window.R = window.R || {});

  // piezas: el robot lleva una y la gasta en una lluvia
  R.PIECES = {
    cohete: { name: 'Cohete', desc: 'Los 3 primeros tiros de cada oleada explotan, y lo que rompen deja el doble.', hud: 'COHETE' },
    baliza: { name: 'Baliza', desc: 'Cae más del material que elijas.', hud: 'BALIZA', bait: true },
    casco: { name: 'Casco', desc: 'Las 3 primeras veces que algo te golpee, lo rompes de un cabezazo y deja todo su material.', hud: 'CASCO' },
    toldo: { name: 'Toldo', desc: 'En cada oleada, los 3 primeros aplastamientos no te quitan material.', hud: 'TOLDO' },
    escarcha: { name: 'Escarcha', desc: 'La cámara lenta dura un 30 % más.', hud: 'ESCARCHA' },
    trabuco: { name: 'Trabuco', desc: 'Los 5 primeros tiros de cada oleada sueltan además dos perdigones.', hud: 'TRABUCO' },
    mecha: { name: 'Mecha', desc: 'Lo primero que rompe cada tiro explota.', hud: 'MECHA' },
    prisma: { name: 'Prisma', desc: 'Tus tiros se curvan solos hacia el meteorito que tengan más a mano.', hud: 'PRISMA' },
    broca: { name: 'Broca', desc: 'Tus tiros atraviesan lo que rompen: 2 golpes más.', hud: 'BROCA' },
    aliado: { name: 'Aliado', desc: 'En cada oleada te ayuda un centinela amigo.', hud: 'ALIADO' },
    turbina: { name: 'Turbina', desc: 'El robot se mueve un 35 % más rápido.', hud: 'TURBINA' },
    superiman: { name: 'Superimán', desc: 'Atrapas los meteoritos desde bastante más lejos.', hud: 'SUPERIMAN' },
    zahori: { name: 'Zahorí', desc: 'Caen el doble de meteoritos con vetas.', hud: 'ZAHORI' },
    mochila: { name: 'Mochila', desc: 'En la bodega cabe un 40 % más.', hud: 'MOCHILA' },
    botiquin: { name: 'Botiquín', desc: 'Si algo te golpea, te levantas casi al momento.', hud: 'BOTIQUIN' },
    nova: { name: 'Nova', desc: 'El primer tiro de cada oleada estalla y rompe casi todo lo que hay en el cielo. Lo que rompe deja el doble.', hud: 'NOVA' },
  };

  // t: 'base' cae en la lluvia (from: desde qué ciudad), 'medio' sigue reaccionando, 'robot' y 'ciudad' son finales.
  // text: lo que se cuenta al descubrirlo; en los finales vale la descripción de la pieza o del edificio
  R.TREE = {
    grava: { t: 'base' }, hierro: { t: 'base' }, niquel: { t: 'base' }, agua: { t: 'base' }, gas: { t: 'base' }, cobre: { t: 'base', vein: 'rock' },
    arena: { t: 'base', from: 'desierto' }, arcilla: { t: 'base', from: 'desierto', vein: 'sand' }, carbon: { t: 'base', from: 'helada' }, diamante: { t: 'base', from: 'helada', vein: 'coal' },
    sal: { t: 'base', from: 'costa' }, yodo: { t: 'base', from: 'costa', vein: 'salt' }, chip: { t: 'base', from: 'capital' }, uranio: { t: 'base', from: 'capital', vein: 'sat' },

    bloque: { t: 'medio', mix: ['grava', 'grava'], text: 'Grava prensada. Casi todo se construye con esto.' },
    acero: { t: 'medio', mix: ['hierro', 'niquel'], text: 'Dos metales juntos aguantan más que cada uno.' },
    aguaL: { t: 'medio', mix: ['agua', 'gas'], text: 'El gas arde y el hielo se derrite.' },
    chispa: { t: 'medio', mix: ['gas', 'hierro'], text: 'Un golpe de hierro y el gas se enciende.' },
    bateria: { t: 'medio', mix: ['aguaL', 'niquel'], text: 'El níquel guarda corriente dentro del agua.' },
    oxigeno: { t: 'medio', mix: ['aguaL', 'bateria'], text: 'La corriente separa el agua. Ya se puede respirar.' },
    armado: { t: 'medio', mix: ['bloque', 'hierro'], text: 'Un bloque con varillas dentro: no se agrieta.' },
    vidrio: { t: 'medio', mix: ['arena', 'chispa'], text: 'Con bastante calor, la arena se vuelve transparente.' },
    blindado: { t: 'medio', mix: ['hierro', 'vidrio'], text: 'Cristal con una malla de hierro dentro.' },
    calor: { t: 'medio', mix: ['carbon', 'chispa'], text: 'El carbón arde despacio y calienta mucho.' },
    termo: { t: 'medio', mix: ['bloque', 'calor'], text: 'Una piedra que tarda mucho en enfriarse.' },
    coral: { t: 'medio', mix: ['aguaL', 'sal'], text: 'En agua salada, el coral vuelve a crecer.' },
    nacar: { t: 'medio', mix: ['coral', 'vidrio'], text: 'Brilla distinto según lo mires.' },
    nucleo: { t: 'medio', mix: ['bateria', 'chip'], text: 'Circuitos con corriente: empiezan a pensar.' },
    vivo: { t: 'medio', mix: ['aguaL', 'nucleo'], text: 'Un núcleo al que le han crecido raíces.' },
    cable: { t: 'medio', mix: ['cobre', 'hierro'], text: 'Hilos de cobre con el alma de hierro. Lleva corriente a cualquier sitio.' },
    ladrillo: { t: 'medio', mix: ['arcilla', 'gas'], text: 'Barro cocido a fuego de gas. Con él se construye hacia arriba.' },
    lente: { t: 'medio', mix: ['diamante', 'vidrio'], text: 'Un cristal tallado con diamante, que junta la luz en un punto.' },
    medicina: { t: 'medio', mix: ['aguaL', 'yodo'], text: 'Unas gotas de yodo en agua limpia curan una herida.' },
    combustible: { t: 'medio', mix: ['acero', 'uranio'], text: 'Uranio encerrado en acero. Calienta durante años.' },
    vapor: { t: 'medio', mix: ['aguaL', 'chispa'], text: 'Agua con prisa por salir. Empuja lo que le pongas delante.' },
    barro: { t: 'medio', mix: ['aguaL', 'grava'], text: 'Mancha todo lo que toca, pero ahí empieza la vida.' },
    musgo: { t: 'medio', mix: ['barro', 'oxigeno'], text: 'Lo primero verde que se ve en años.' },
    tierra: { t: 'medio', mix: ['barro', 'musgo'], text: 'Huele a lluvia. En ella crece cualquier cosa.' },
    electroiman: { t: 'medio', mix: ['cable', 'hierro'], text: 'Un imán que se enciende y se apaga.' },
    neon: { t: 'medio', mix: ['cable', 'gas'], text: 'Gas con corriente: brilla sin quemarse.' },
    ceramica: { t: 'medio', mix: ['arcilla', 'chispa'], text: 'Barro que ha pasado por el fuego. Ni se moja ni se quema.' },
    espejo: { t: 'medio', mix: ['niquel', 'vidrio'], text: 'El robot se ha visto por primera vez. Se ha saludado.' },
    filtro: { t: 'medio', mix: ['arena', 'carbon'], text: 'Lo sucio se queda dentro y el agua sale clara.' },
    fibra: { t: 'medio', mix: ['calor', 'carbon'], text: 'Hilos de carbón: pesan poco y no se rompen.' },
    alga: { t: 'medio', mix: ['musgo', 'sal'], text: 'El musgo ha aprendido a nadar.' },
    holograma: { t: 'medio', mix: ['chip', 'lente'], text: 'Está ahí, pero no lo puedes tocar.' },
    plasma: { t: 'medio', mix: ['neon', 'uranio'], text: 'Un trocito de estrella dentro de un tubo.' },

    cohete: { t: 'robot', mix: ['acero', 'chispa'] }, baliza: { t: 'robot', mix: ['bateria', 'chispa'] },
    casco: { t: 'robot', mix: ['acero', 'armado'] }, toldo: { t: 'robot', mix: ['agua', 'armado'] },
    escarcha: { t: 'robot', mix: ['agua', 'oxigeno'] }, trabuco: { t: 'robot', mix: ['acero', 'arena'] },
    mecha: { t: 'robot', mix: ['calor', 'gas'] }, prisma: { t: 'robot', mix: ['sal', 'vidrio'] },
    aliado: { t: 'robot', mix: ['armado', 'nucleo'] }, broca: { t: 'robot', mix: ['acero', 'diamante'] },
    turbina: { t: 'robot', mix: ['acero', 'vapor'] }, superiman: { t: 'robot', mix: ['bateria', 'electroiman'] },
    zahori: { t: 'robot', mix: ['cobre', 'electroiman'] }, mochila: { t: 'robot', mix: ['acero', 'fibra'] },
    botiquin: { t: 'robot', mix: ['alga', 'medicina'] }, nova: { t: 'robot', mix: ['chispa', 'plasma'] },

    vivienda: { t: 'ciudad', mix: ['acero', 'bloque'] }, huerto: { t: 'ciudad', mix: ['aguaL', 'bloque'] },
    planta: { t: 'ciudad', mix: ['acero', 'gas'] }, mural: { t: 'ciudad', mix: ['bloque', 'niquel'] },
    cupula: { t: 'ciudad', mix: ['acero', 'vidrio'] }, estufa: { t: 'ciudad', mix: ['acero', 'calor'] },
    muelle: { t: 'ciudad', mix: ['bloque', 'coral'] }, faro: { t: 'ciudad', mix: ['acero', 'coral'] },
    nave: { t: 'ciudad', mix: ['acero', 'nucleo'] }, monumento: { t: 'ciudad', mix: ['nacar', 'vivo'] },
    generador: { t: 'ciudad', mix: ['cable', 'chispa'] }, central: { t: 'ciudad', mix: ['cable', 'vapor'] }, mercado: { t: 'ciudad', mix: ['bloque', 'cobre'] },
    pisos: { t: 'ciudad', mix: ['acero', 'ladrillo'] }, molino: { t: 'ciudad', mix: ['cable', 'ladrillo'] },
    laser: { t: 'ciudad', mix: ['cable', 'lente'] }, invernadero: { t: 'ciudad', mix: ['calor', 'vidrio'] },
    hospital: { t: 'ciudad', mix: ['bloque', 'medicina'] }, barco: { t: 'ciudad', mix: ['cobre', 'sal'] },
    reactor: { t: 'ciudad', mix: ['cable', 'combustible'] }, mixta: { t: 'ciudad', mix: ['cable', 'nucleo'] },
    farolas: { t: 'ciudad', mix: ['acero', 'neon'] }, jardin: { t: 'ciudad', mix: ['aguaL', 'tierra'] },
    termas: { t: 'ciudad', mix: ['ceramica', 'vapor'] }, solar: { t: 'ciudad', mix: ['cable', 'espejo'] },
    depuradora: { t: 'ciudad', mix: ['filtro', 'ladrillo'] }, acuario: { t: 'ciudad', mix: ['alga', 'vidrio'] },
    teatro: { t: 'ciudad', mix: ['holograma', 'neon'] },
    // lo que une las ciudades (js/region.js)
    drones: { t: 'ciudad', mix: ['acero', 'bateria'] }, estacion: { t: 'ciudad', mix: ['armado', 'blindado'] },
    reloj: { t: 'ciudad', mix: ['blindado', 'termo'] }, acueducto: { t: 'ciudad', mix: ['nacar', 'termo'] },
    observatorio: { t: 'ciudad', mix: ['vidrio', 'vivo'] }, puerto: { t: 'ciudad', mix: ['armado', 'vivo'] },
  };
  const T = R.TREE, IDS = Object.keys(T), key = (a, b) => [a, b].sort().join('+');
  const RECIPES = {}; for (const id of IDS) if (T[id].mix) RECIPES[key(...T[id].mix)] = id;

  R.elName = (id) => (R.PIECES[id] ? R.PIECES[id].name : T[id].t === 'ciudad' ? R.BUILDINGS[id].short : R.MAT_INFO[id].el || R.MAT_INFO[id].short || R.MAT_INFO[id].name);
  R.elText = (id) => T[id].text || (R.PIECES[id] || R.BUILDINGS[id] || {}).desc || '';
  // ¿ya se ha descubierto? Lo que no está en el árbol (escuela, plaza...) no depende de la mesa
  R.knows = (save, id) => !T[id] || T[id].t === 'base' || !!(save.mix && Array.isArray(save.mix.found) && save.mix.found.includes(id));
  // ciudades que hay que conocer para que caiga todo lo que lleva un elemento
  const cities = (id) => (T[id].mix ? T[id].mix.flatMap(cities) : T[id].from ? [T[id].from] : []);
  const withParents = (ids) => { const out = new Set(), add = (id) => { if (T[id].mix && !out.has(id)) { T[id].mix.forEach(add); out.add(id); } }; ids.forEach(add); return [...out]; };
  // todo lo que se descubre con lo de estas ciudades (para las partidas de prueba)
  R.treeOf = (list) => withParents(IDS.filter((id) => T[id].mix && cities(id).every((c) => list.includes(c))));

  class Fusion {
    constructor(save) {
      this.save = save;
      const d = (this.d = save.mix && typeof save.mix === 'object' ? save.mix : (save.mix = {}));
      if (!d.have || typeof d.have !== 'object') d.have = {};
      if (!Array.isArray(d.found)) { d.found = this.inherit(); d.tried = []; delete d.known; delete d.alloys; }
      d.found = d.found.filter((id) => T[id] && T[id].mix);
      d.tried = (Array.isArray(d.tried) ? d.tried : []).filter((k) => !RECIPES[k]); // lo que antes no reaccionaba puede hacerlo ahora
      if (!R.PIECES[d.on] || !(d.have[d.on] > 0)) d.on = null;
      if (!R.MATS.includes(d.bait)) d.bait = 'hierro';
    }
    // partida anterior a la mesa: se da por descubierto lo que ya se ha hecho, construido o mezclado
    inherit() {
      const s = this.save, d = this.d, all = [{ city: s.city, story: s.story }].concat(Object.values(s.cities || {}));
      const got = [].concat(d.known || [], d.alloys || [], IDS.filter((id) => T[id].t === 'medio' && s.stock[id] > 0));
      for (const c of all) {
        if (!c) continue;
        got.push(...Object.entries((c.story && c.story.made) || {}).filter(([k, v]) => v > 0 && T[k] && T[k].mix).map(([k]) => k));
        got.push(...((c.city && c.city.buildings) || []).map((b) => { const m = b && R.MACHINES.find((q) => q.id === b.type); return m ? m.opens : b && b.type; }));
        if (c.city && c.city.piers && c.city.piers.length) got.push('muelle');
      }
      return withParents(got.filter((id) => T[id] && T[id].mix));
    }

    isFinal(id) { return T[id].t === 'robot' || T[id].t === 'ciudad'; }
    has(id) { return T[id].t === 'base' ? this.near(id) : this.d.found.includes(id); }
    near(id) { return cities(id).every((c) => R.cityVisited(this.save, c)); }
    // lo que existe en esta partida: lo de ciudades sin visitar, no
    exists(id) { return this.d.found.includes(id) || this.near(id); }
    list(t) { return IDS.filter((id) => T[id].t === t && this.exists(id)); }
    get goals() { return IDS.filter((id) => T[id].mix && this.exists(id)); }
    get missing() { return this.goals.filter((id) => !this.has(id)); }
    // cada fusión gasta 1 de cada elemento
    lacks(a, b) { const s = this.save.stock; return a === b ? (s[a] >= 2 ? null : a) : !(s[a] >= 1) ? a : !(s[b] >= 1) ? b : null; }
    canPay(a, b) { return !this.lacks(a, b); }
    result(a, b) { const id = RECIPES[key(a, b)]; return id && this.exists(id) ? id : null; }
    tried(a, b) { return this.d.tried.includes(key(a, b)); }
    // lo que ya se conoce se puede repetir a mano, menos lo que hacen las máquinas y los edificios
    byHand(id) { return T[id].t === 'robot' || (T[id].t === 'medio' && !R.PRODUCTS.includes(id)); }
    fuse(a, b) {
      const id = this.result(a, b), fresh = !!id && !this.has(id);
      if (!this.canPay(a, b) || (id && !fresh && !this.byHand(id)) || (!id && this.tried(a, b))) return null;
      this.save.stock[a]--; this.save.stock[b]--;
      if (!id) { this.d.tried.push(key(a, b)); return { ok: false }; }
      if (fresh) this.d.found.push(id);
      if (T[id].t === 'medio') { this.save.stock[id] = (this.save.stock[id] || 0) + 1; if (this.onMade) this.onMade(id, 1); }
      if (T[id].t === 'robot') { this.d.have[id] = this.count(id) + 1; this.d.last = id; if (!this.d.on) this.d.on = id; }
      return { ok: true, id, fresh };
    }
    make(id) { return this.has(id) && this.byHand(id) ? this.fuse(...T[id].mix) : null; }
    // ---------- piezas del robot ----------
    get pieces() { return this.d.found.filter((id) => R.PIECES[id]); }
    count(id) { return this.d.have[id] || 0; }
    mount(id) { if (this.count(id) > 0) this.d.on = this.d.on === id ? null : id; }
    // lo que lleva el robot a la lluvia; se gasta al terminarla
    get piece() { return this.d.on ? { id: this.d.on, bait: this.d.bait } : null; }
    spend(id) {
      if (!id || !this.count(id)) return;
      this.d.have[id]--;
      if (!this.d.have[id] && this.d.on === id) this.d.on = null;
    }
  }
  R.Fusion = Fusion;
})();
