// PARTIDAS DE VERSIONES ANTERIORES
// Antes la ciudad tenía 6 × 6 casillas y las máquinas estaban en el taller: con colas y brazos, y luego solas.
// save.map dice cómo es la partida: 2, con las máquinas en la ciudad; 3, además con vetas y sus edificios; 4, por manzanas;
// 5, con la casa como primera construcción; 6, con las manzanas de Piedra conectadas (js/net.js);
// 7, con la energía también en las casas y los parques, y sin el robot atendiendo máquinas;
// 8, con las reglas de Piedra en las cinco ciudades.
(function () {
  const R = (window.R = window.R || {});

  // misiones que había en Piedra y a cuál de ahora equivale cada una; en las demás ciudades los nombres no han cambiado
  const PIEDRA = [['grava'], ['bloque', 'f-bloque'], ['acero', 'f-acero'], ['f-casa', 'casa', 1], ['casa'], ['agua', 'f-agua'], ['f-aire', 'f-aire', 1], ['humano'], ['huerto'], ['planta'], ['mural', 'f-pieza'], ['f-pieza', 'f-pieza', 1], ['atm'], ['pop']];
  // hasta la versión 4, la casa era la octava misión de Piedra; ahora es lo primero que se construye
  const BEFORE = ['grava', 'f-bloque', 'm-prensa', 'f-acero', 'm-horno', 'f-agua', 'm-link', 'casa', 'f-aire', 'humano', 'huerto', 'm-home', 'planta', 'f-pieza', 'm-links', 'm-land', 'm-alloy', 'm-cable', 'm-level', 'atm', 'pop'];
  // las de Piedra que eran por colores ya no existen: a efectos de contar por dónde iba, basta el nombre
  const missions4 = (at) => (at === 'piedra' ? BEFORE.map((id) => R.MISSIONS.piedra.find((m) => m.id === id) || { id, done: () => false }) : R.MISSIONS[at]);
  // el orden de la versión 5, y lo que llegó con las manzanas conectadas
  const COLORS = ['grava', 'f-bloque', 'f-acero', 'casa', 'm-prensa', 'm-horno', 'f-agua', 'm-link', 'f-aire', 'humano', 'huerto', 'm-home', 'planta', 'f-pieza', 'm-links', 'm-land', 'm-alloy', 'm-cable', 'm-level', 'atm', 'pop'], NET = ['m-air', 'm-mural', 'm-chain', 'm-big'];
  const JOINED = ['grava', 'f-bloque', 'f-acero', 'casa', 'm-prensa', 'm-horno', 'f-agua', 'm-link', 'f-aire', 'humano', 'huerto', 'm-air', 'm-mural', 'planta', 'f-pieza', 'm-cable', 'm-chain', 'm-land', 'm-alloy', 'm-big', 'm-level', 'atm', 'pop'];
  const piedraOf = (save) => (R.CITIES[save.at] ? save.at : 'piedra') === 'piedra' ? { story: save.story, city: save.city } : (save.cities || {}).piedra || {};
  // sigue por la primera que falte; lo cumplido queda cumplido
  // Quien ya había terminado Piedra la sigue teniendo terminada: lo nuevo le queda para luego
  function newOrder(save, list) {
    const { story } = piedraOf(save), now = R.MISSIONS.piedra;
    if (!story || !(story.step > 0)) return;
    const end = story.step >= list.length, later = Array.isArray(story.later) ? story.later : [];
    // las que se dejaron para luego no están cumplidas, aunque ya se pasaran de largo
    story.past = [...new Set((Array.isArray(story.past) ? story.past : []).concat(list.slice(0, story.step)))].filter((id) => !later.includes(id));
    story.later = later.filter((id) => now.some((m) => m.id === id)).concat(end && list !== JOINED ? NET : []);
    if (story.past.includes('casa')) story.past.push('m-luz'); // se regala el generador que haga falta
    const i = now.findIndex((m) => !story.past.includes(m.id) && !story.later.includes(m.id));
    story.step = end || i < 0 ? now.length : i;
  }
  const isNew = (id) => id.startsWith('m-');
  function oldList(at, v) {
    if (at !== 'piedra') return R.MISSIONS[at].map((m) => m.id).filter((id) => !isNew(id));
    return PIEDRA.filter((m) => v === 2 || !m[2]).map((m) => m[1] || m[0]); // las marcadas con 1 llegaron con la mesa
  }

  // lo que quedaba a medias en el taller vuelve al almacén, y los brazos devuelven sus bloques
  function emptyWorkshop(save) {
    const w = save.workshop || {}, on = w.on || {}, queues = w.queues || {};
    for (const m of R.MACHINES) {
      const jobs = (Array.isArray(queues[m.id]) ? queues[m.id] : [on[m.id]]).filter((j) => j && typeof j.t === 'number').length;
      for (const [k, v] of Object.entries(m.in)) save.stock[k] += v * jobs;
    }
    let back = 0;
    if (save.factory) for (let n = 1; n < Math.min(27, save.factory.total); n++) back += 3 + Math.floor(n / 2);
    save.stock.bloque += back;
    save.limits = Object.assign({}, w.limit);
    delete save.workshop; delete save.factory; delete save.order;
    return back;
  }

  // el terreno de antes queda en el centro del nuevo; en la costa, con la orilla en el mismo sitio
  function moveCity(at, d) {
    const dc = 2, dr = at === 'costa' ? 3 : 2;
    const list = (l) => (Array.isArray(l) ? l : []).filter((b) => b && b.c >= 0 && b.c < 6 && b.r >= 0 && b.r < 6);
    d.buildings = list(d.buildings); d.piers = list(d.piers);
    for (const b of d.buildings.concat(d.piers)) { b.c += dc; b.r += dr; }
    d.land = []; for (let a = 1; a < 4; a++) for (let b = 1; b < 4; b++) d.land.push(a + ',' + b);
  }

  // las máquinas que ya tenías se colocan gratis donde mejor caigan
  const OWN = { desierto: 'vidrio', helada: 'caldera', costa: 'vivero', capital: 'ensambla' };
  function placeMachines(save, at, d, pop) {
    const s = { at, city: d, cities: {}, stock: save.stock, mix: save.mix, limits: {}, runs: save.runs };
    const city = new R.City(s), plant = new R.Plant(s, city);
    const want = ['horno', 'fusor', 'prensa', OWN[at], pop >= 9 && 'hormigonera', pop >= 14 && 'electro'].filter(Boolean);
    let n = 0;
    for (const type of want) {
      if (!city.known(type) || city.list(type).length) continue;
      const free = () => { const l = []; for (let c = 0; c < city.n; c++) for (let r = 0; r < city.n; r++) if (city.owns(c, r) && !city.sea(c, r) && !city.at(c, r)) l.push([c, r]); return l; };
      // sin sitio, se regala un terreno de al lado
      for (let a = 0; !free().length && a < 5; a++) for (let b = 0; !free().length && b < 5; b++) if (plant.canClear(a, b)) d.land.push(a + ',' + b);
      let best = null;
      for (const [c, r] of free()) {
        const b = { type, c, r, state: 'ok' };
        d.buildings.push(b);
        const v = plant.appeal * 10 - Math.abs(c - 4.5) - Math.abs(r - 4.5);
        d.buildings.pop();
        if (!best || v > best.v) best = { v, b };
      }
      if (best) { d.buildings.push(best.b); n++; }
    }
    return n;
  }

  function moveStory(save, at, d, story) {
    const s = Object.assign({}, save, { at, city: d, story, cities: {} }), city = new R.City(s);
    new R.Plant(s, city);
    const st = new R.Story(s, city), was = oldList(at, story.v), list = missions4(at), i = list.findIndex((m) => m.id === was[story.step]);
    if (!(story.step < was.length)) story.step = list.length; // terminada, sigue terminada
    else if (story.step) {
      // de lo nuevo que quedaba por el camino, lo primero que no esté hecho ya
      const skipped = list.slice(0, i).findIndex((m) => (isNew(m.id) || m.id.startsWith('f-')) && !st.isDone(m));
      story.step = skipped < 0 ? i : skipped;
    }
    delete story.v;
  }

  // con las vetas llegó una misión más a cada ciudad: se busca por dónde iba, o la nueva si ya la había pasado de largo
  const VEINS = ['m-cable', 'm-pisos', 'm-laser', 'm-barco', 'm-mixta'];
  function addMissions(save) {
    for (const [at, story] of [[save.at, save.story]].concat(Object.entries(save.cities || {}).map(([id, o]) => [id, o && o.story]))) {
      const now = R.MISSIONS[at] && missions4(at).map((m) => m.id);
      if (!now || !story || !(story.step > 0)) continue;
      const was = now.filter((id) => !VEINS.includes(id)), i = now.indexOf(was[story.step]), k = now.findIndex((id) => VEINS.includes(id));
      story.step = i < 0 ? now.length : k < i ? k : i;
    }
  }

  // deja la partida como las de ahora. Si ya se había jugado, save.note cuenta qué ha cambiado
  R.migrate = function (save) {
    if (save.map === 8) return;
    const was = save.map;
    if (was !== 7) {
      if (was !== 5 && was !== 6) { if (was === 2) addMissions(save); else if (was !== 3 && was !== 4) toCity(save); }
      newOrder(save, was === 6 ? JOINED : was === 5 ? COLORS : BEFORE);
    }
    save.map = 8;
    if (!(save.runs > 0)) return;
    const note = (save.note = save.note || {}), older = ![7, 6, 5, 4].includes(was);
    if (older) { if (was !== 3) note.veins = true; note.blocks = toBlocks(save); }
    // joined: las ciudades que estrenan reglas y cuántos generadores se les regalan. Piedra ya las tenía en la 6
    const joined = {};
    if (note.net) { joined.piedra = note.power || 0; delete note.net; } // de la 7, sin haberlo visto
    eachCity(save, (city, plant) => {
      if (city.id === 'piedra' && was === 7) return;
      const big = city.d.buildings.length > 2, n = powerUp(city, plant);
      if (city.id === 'piedra' && was === 6) { if (big) note.power = n; } else if (big) joined[city.id] = n;
    });
    note.joined = joined;
  };

  // ---------- por manzanas ----------
  // cada ciudad de la partida, con su modelo
  function eachCity(save, fn) {
    const all = [[save.at, save.city]].concat(Object.entries(save.cities || {}).map(([at, o]) => [at, o && o.city]));
    for (const [at, d] of all) {
      if (!R.CITIES[at] || !d || !Array.isArray(d.buildings)) continue;
      const cities = {}; for (const [id, c] of all) if (id !== at && c) cities[id] = { city: c };
      const city = new R.City({ at, city: d, cities, stock: save.stock, mix: save.mix, limits: {}, runs: save.runs });
      fn(city, new R.Plant(city.save, city));
    }
  }
  // Antes el robot atendía tres máquinas y las casas no gastaban energía: se regalan los generadores que falten para que nada se apague
  function powerUp(city, plant) {
    let n = 0;
    const l = city.d.buildings, tiles = () => { const q = []; for (let c = 0; c < city.n; c++) for (let r = 0; r < city.n; r++) if (city.owns(c, r) && !city.sea(c, r) && !city.at(c, r)) q.push([c, r]); return q; };
    if (l.length) city.d.lit = true;
    const fed = () => plant.dark.reduce((k, b) => k - plant.uses(b), 0);
    // lo averiado también cuenta: al repararlo tiene que haber energía
    const off = l.filter((b) => b.state !== 'ok').map((b) => [b, b.state]); for (const [b] of off) b.state = 'ok';
    city.version++;
    for (let i = 0; i < 40 && plant.dark.length; i++) {
      const was = fed(); let best = null;
      for (const [c, r] of tiles()) { l.push({ type: 'dinamo', c, r, state: 'ok' }); const v = fed(); l.pop(); city.version++; if (v > was && (!best || v > best[0])) best = [v, c, r]; }
      if (!best) { // sin sitio cerca, se regala un terreno
        const w = plant.dark[0], [a, b] = plant.parcel(w.c, w.r), t = plant.beside(a, b).find(([x, y]) => plant.canClear(x, y)) || [...Array(25).keys()].map((k) => [Math.floor(k / 5), k % 5]).find(([x, y]) => plant.canClear(x, y));
        if (!t) break;
        city.d.land.push(t.join()); continue;
      }
      l.push({ type: 'dinamo', c: best[1], r: best[2], state: 'ok' }); city.version++; n++;
    }
    for (const [b, st] of off) b.state = st;
    city.version++;
    return n;
  }
  R.powerUp = (save) => eachCity(save, powerUp);
  // Antes una estufa calentaba las 8 casillas de alrededor y ahora solo su manzana: se regalan las que falten
  // y se colocan bien, para que siga funcionando todo lo que funcionaba.
  function toBlocks(save) {
    const did = { stoves: 0, ice: false };
    eachCity(save, (city, plant) => {
      if (!city.def.cold) return;
      const near = (b) => city.list('estufa').some((e) => Math.abs(e.c - b.c) <= 1 && Math.abs(e.r - b.r) <= 1);
      const shy = city.d.buildings.filter((b) => { const d = R.BUILDINGS[b.type]; return !d.machine && !d.special && !d.warm && b.type !== 'estufa'; });
      let need = Math.ceil(shy.filter(near).length / 2) - city.list('estufa').length;
      const empty = () => { for (let c = 0; c < city.n; c++) for (let r = 0; r < city.n; r++) if (city.owns(c, r) && !city.at(c, r)) return { c, r }; return null; };
      for (; need > 0; need--) {
        for (let a = 0; !empty() && a < 5; a++) for (let b = 0; !empty() && b < 5; b++) if (plant.canClear(a, b)) city.d.land.push(a + ',' + b);
        const t = empty(); if (!t) break;
        city.d.buildings.push(Object.assign({ type: 'estufa', state: 'ok' }, t)); did.stoves++;
      }
      if (shy.length) { arrange(city, plant); did.ice = true; }
    });
    return did;
  }
  // Recoloca los edificios para que las manzanas rindan: cambia parejas de sitio mientras mejore
  function arrange(city, plant) {
    const D = R.BUILDINGS, l = city.d.buildings, n = city.n; let seed = 7;
    const rnd = (k) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor((seed / 0x80000000) * k); };
    const worth = () => {
      let v = 0;
      for (const q of plant.quarters) v += q.humans * 10 + (q.homes ? Math.min(3, q.clean - q.dirt) * 0.5 : 0);
      for (const b of plant.list) v += (plant.web.hands.has(b) ? 1.5 : 0) + 1.2 * Math.min(6, plant.chainOf(b)) + (b.big ? 0 : 0.4 * Math.min(3, plant.mates(b).length));
      for (const b of plant.web.users) v += plant.served(b) ? 6 * plant.uses(b) : 0;
      v += 4 * Math.min(city.room('beds', true), city.pop); // que nadie se quede sin casa
      for (const b of l) v += (city.frozen(b) ? 0 : 16) + (D[b.type].beds && city.covered(b) ? 2 : 0) + (city.def.peace && D[b.type].beds && city.mixed(b) ? 1 : 0);
      return v;
    };
    if (l.length < 2) return;
    let now = worth();
    for (let i = 0; i < 2500; i++) {
      const b = l[rnd(l.length)], c = b.c, r = b.r;
      if (!plant.move(b, rnd(n), rnd(n))) continue;
      const v = worth();
      if (v >= now) now = v; else plant.move(b, c, r);
    }
  }
  R.tidySave = (save) => eachCity(save, arrange);
  function toCity(save) {
    const played = save.runs > 0, mesa = !!(save.mix && save.mix.found);
    const all = [{ at: R.CITIES[save.at] ? save.at : 'piedra', o: save }].concat(Object.entries(save.cities || {}).filter(([id, o]) => R.CITIES[id] && o).map(([at, o]) => ({ at, o })));
    for (const { o } of all) {
      if (!o.city || typeof o.city !== 'object') o.city = {};
      // de antes de que hubiera misiones: lo que hay en el almacén cuenta como hecho
      if (!o.story || typeof o.story !== 'object') o.story = { step: 0, made: o === save ? Object.assign({}, save.stock) : {} };
      if (!o.story.made || typeof o.story.made !== 'object') o.story.made = {};
      if (typeof o.story.step !== 'number') o.story.step = 0;
    }
    new R.Fusion(save); // da por descubierto lo que ya se había hecho
    const back = emptyWorkshop(save), pop = R.savePop(save);
    let machines = 0;
    if (played) for (const { at, o } of all) {
      moveCity(at, o.city);
      machines += placeMachines(save, at, o.city, pop);
      moveStory(save, at, o.city, o.story);
    }
    if (played) save.note = { city: machines, mesa: !mesa, back };
  }
})();
