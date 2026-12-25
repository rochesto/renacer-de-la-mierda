// Pantallas, guardado, entrada y bucle principal.
(function () {
  const R = window.R;
  const W = 180; // ancho lógico en píxeles; el alto depende de la pantalla
  const SAVE_KEY = 'renacer.v1', TEST_KEY = 'renacer.prueba'; // la partida de prueba se guarda aparte

  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const app = $('app');

  // ---------- guardado ----------
  function freshSave() {
    const stock = {}; for (const m of R.MATS) stock[m] = 0;
    return { stock, runs: 0, bestChain: 0, history: [], settings: { atm: 0, upgrades: {}, muted: false } };
  }
  let save, mine = null; // mine: tu partida, apartada mientras juegas una de prueba
  try { save = Object.assign(freshSave(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { save = freshSave(); }
  function persist() { try { localStorage.setItem(mine ? TEST_KEY : SAVE_KEY, JSON.stringify(save));
      if (mine) localStorage.setItem(SAVE_KEY, JSON.stringify(mine)); // los ajustes son comunes a las dos
    } catch (e) { /* sin almacenamiento */ } }
  const ALL_MATS = R.MATS.concat(R.PRODUCTS, Object.keys(R.ALLOYS));
  function fixSave() {
    if (!save.robot || typeof save.robot !== 'object') save.robot = {};
    for (const m of ALL_MATS) if (typeof save.stock[m] !== 'number') save.stock[m] = 0; }
  fixSave();
  let workshop = new R.Workshop(save);
  let city = new R.City(save);
  let mix = new R.Mix(save);
  let order = new R.Order(save, city, workshop);
  let factory = new R.Factory(save, workshop);
  let plant = new R.Plant(save, city);
  let story = new R.Story(save, city);
  const track = () => { workshop.onMade = (k, v) => story.add(k, v); if (plant) plant.onMade = workshop.onMade; };
  track();
  // la atmósfera sale de la ciudad; el Laboratorio puede sumar un extra para probar
  const totalAtm = () => Math.min(100, city.atm + save.settings.atm) / 100;

  // El aspecto va del óxido (0) al mundo limpio (1) con las misiones de la ciudad o con su
  // atmósfera, lo que vaya por delante. El Laboratorio puede fijarlo para verlo.
  function lookNow() {
    if (save.settings.look >= 0) return save.settings.look / 100;
    return Math.max(totalAtm(), Math.min(1, story.d.step / story.missions.length));
  }

  // la lluvia se juega con el tirachinas ('tiro'); el Laboratorio permite volver al escudo original
  const control = () => (save.settings.control === 'escudo' ? 'escudo' : 'tiro');

  // dificultad: se elige en el menú y se puede cambiar entre lluvias sin perder nada
  const mode = () => (R.MODES[save.settings.mode] ? save.settings.mode : 'normal');

  // ---------- tamaño ----------
  let H = 320;
  // el lienzo tiene R.PX píxeles reales por cada píxel lógico
  // con el tirachinas, la lluvia se ve con la cámara alejada (Z > 1): caben más píxeles lógicos
  let Z = 1;
  const rainZoom = () => (control() === 'tiro' ? R.SLING_ZOOM : 1);
  function sizeCanvas(z = 1) { Z = z; canvas.width = Math.round(W * Z) * R.PX; canvas.height = Math.round(H * Z) * R.PX; }
  function computeH() {
    const r = app.getBoundingClientRect();
    return Math.max(300, Math.min(420, Math.round((W * r.height) / r.width)));
  }
  function resize() {
    const nh = computeH();
    if ((state === 'rain' || state === 'pausa') && game) return; // no cambiar el mundo a mitad de partida
    if (nh !== H || canvas.height !== Math.round(nh * Z) * R.PX) {
      H = nh; sizeCanvas(Z);
      if (state === 'ciudad') openView(view && view.sel);
      if (state !== 'rain') startDemo();
    }
  }

  // ---------- estado ----------
  let state = 'title';
  let game = null;
  const SCREENS = ['title', 'results', 'taller', 'gesture', 'ciudad', 'final', 'novedades', 'pausa'];
  // mejoras del robot: las compradas y, para probar, las del Laboratorio
  function activeUpgrades() {
    const out = {};
    for (const k in R.UPGRADES) if (save.robot[k] || save.settings.upgrades[k]) out[k] = true;
    return out;
  }
  // lo que los humanos han pintado en el robot: un regalo por cada ciudad terminada
  function gifts() {
    return Object.keys(R.CITIES).filter((id) => { const s = id === save.at ? save.story : (save.cities[id] || {}).story; return s && s.seen; });
  }
  function showOnly(id) { R.applyTheme(app, lookNow()); for (const sc of SCREENS) $(sc).classList.toggle('hidden', sc !== id); }

  function startDemo() {
    R.setPaint(gifts());
    R.applyTheme(app, lookNow());
    const z = rainZoom();
    if (state !== 'ciudad') sizeCanvas(z); // la ciudad usa este mismo lienzo sin alejar
    game = new R.Rain(Math.round(W * z), Math.round(H * z), { demo: true, zoom: z, control: control(), mode: mode(), atm: totalAtm(), look: lookNow(), upgrades: {}, city });
    game.time = 0;
  }

  // los materiales de cada ciudad no se enseñan hasta conocerla
  const FROM = { arena: 'desierto', vidrio: 'desierto', carbon: 'helada', calor: 'helada', sal: 'costa', coral: 'costa', chip: 'capital', nucleo: 'capital' };
  const shown = (m) => (R.ALLOYS[m] ? !!save.map && mix.d.alloys.includes(m) : !FROM[m] || R.cityVisited(save, FROM[m]));
  // se puede ir a una ciudad ya visitada, o a la siguiente si esta está terminada
  const canTravel = (id) => id !== save.at && (R.cityVisited(save, id) || (R.CITIES[id].after === save.at && story.finished));
  function travel(id) {
    if (!canTravel(id)) return;
    if (save.map) plant.leave(); // el tren de esta ciudad sale al irte
    save.cities[save.at] = { city: save.city, story: save.story };
    const to = save.cities[id] || {};
    delete save.cities[id];
    save.at = id;
    save.city = to.city || {};
    save.story = to.story || { step: 0, made: {} };
    if (save.order) save.order.cell = null; // la casilla era de la otra ciudad
    city = new R.City(save); plant = new R.Plant(save, city); story = new R.Story(save, city); track();
    order = new R.Order(save, city, workshop); choosing = false;
    justDone = []; missionKey = ''; stockKey = '';
    buildTaller(); persist(); refreshMissions();
    R.audio.play('burst');
    showCity();
  }

  // ---------- misiones ----------
  const WHERE = { lluvia: 'Lluvia', taller: 'Taller', ciudad: 'Ciudad' };
  let missionKey = '', justDone = [];
  function refreshMissions() {
    const got = story.check();
    if (got.length) {
      justDone = got; persist(); R.audio.play('end');
      if (story.finished) save.story.runs = save.runs;
    }
    const m = story.mission;
    const key = [story.d.step, justDone.map((g) => g.id), m && m.val ? m.val(story) : ''].join('|');
    if (key === missionKey) return;
    missionKey = key;
    const html = !m ? '' :
      justDone.map((g) => `<div class="ok">✓ ${g.text}</div>`).join('') +
      `<div class="k"><span>MISIÓN ${story.d.step + 1}/${story.missions.length} · ${WHERE[m.where]}</span>` +
      (m.val ? `<span>${Math.min(m.max, m.val(story))}/${m.max}</span>` : '') + `</div>${m.text}`;
    for (const el of document.querySelectorAll('.mission')) el.innerHTML = html;
  }

  // el final se enseña una sola vez, al salir de los resultados o del taller
  function finalPending() { return story.finished && !save.story.seen; }
  let ending = null;
  function showFinal() {
    state = 'final';
    save.story.seen = true; persist();
    showOnly('final');
    const c = $('f-canvas').getContext('2d');
    const v = new R.CityView(city, W, 300, totalAtm(), lookNow());
    city.updateWalkers(0);
    c.setTransform(R.PX, 0, 0, R.PX, 0, 0);
    c.imageSmoothingEnabled = false;
    v.draw(c);
    ending = R.makeEnding($('f-canvas'), lookNow(), gifts(), save.at);
    $('f-title').textContent = city.def.name.toUpperCase();
    $('f-text').textContent = city.def.ending;
    const next = city.def.next;
    $('f-travel').classList.toggle('hidden', !next);
    $('f-end').classList.toggle('hidden', !!next);
    if (next) $('f-travel').textContent = 'Viajar: ' + R.CITIES[next].short;
    $('f-stats').textContent = `${save.story.runs} lluvias · ${city.pop} humanos · ${city.atm}% de atmósfera · mejor cadena x${save.bestChain}`;
    R.audio.play('end');
  }

  // ---------- duración del ciclo (de una lluvia a la siguiente) ----------
  let cycleT = -1;
  function markCycle() {
    if (cycleT > 0) save.cycles = [Math.round(cycleT)].concat(save.cycles || []).slice(0, 8);
    cycleT = 0;
  }
  function refreshCycles() {
    const c = save.cycles || [];
    $('lab-cycles').textContent = c.length
      ? 'Últimos ciclos completos: ' + c.map((t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`).join(' · ') + ' (objetivo: menos de 5:00)' : '';
  }

  function startRain() {
    R.audio.init();
    if (finalPending()) return showFinal();
    if (newsPending()) return showNews(startRain);
    markCycle(); justDone = [];
    const z = rainZoom();
    H = computeH(); sizeCanvas(z);
    state = 'rain'; countT = 0;
    showOnly(null);
    R.setPaint(gifts());
    const look = lookNow(), lookFrom = save.story.look;
    save.story.look = look; persist();
    game = new R.Rain(Math.round(W * z), Math.round(H * z), {
      zoom: z,
      atm: totalAtm(), look, lookFrom, city, lesson: story.firstRain, townMax: city.id === 'piedra' && !story.finished ? 1 : 0,
      upgrades: activeUpgrades(), control: control(), mode: mode(), tips: save.tips || (save.tips = {}), piece: control() === 'tiro' ? mix.piece : null,
      onEnd: showResults,
    });
  }

  function showTitle() {
    state = 'title';
    showOnly('title');
    refreshStock(); refreshTest(); refreshPiece();
    refreshCycles();
    startDemo();
  }

  function refreshStock() {
    const parts = ALL_MATS.filter((m) => save.stock[m] > 0).map((m) => `${R.MAT_INFO[m].name} ${save.stock[m]}`);
    $('stock-line').textContent = parts.length ? 'Almacén: ' + parts.join(' · ') : '';
  }

  function showResults(res) {
    state = 'results';
    save.runs++;
    const used = game.piece; mix.spend(used);
    save.bestChain = Math.max(save.bestChain, res.bestChain);
    for (const m of R.MATS) { save.stock[m] += res.cargo[m]; story.add(m, res.cargo[m]); }
    story.add('amigo', res.stats.friends);
    const ups = Object.keys(activeUpgrades());
    const perMin = res.time > 0 ? Math.round((res.load / res.time) * 60) : 0;
    save.history.unshift({ ctl: control() === 'tiro' ? R.MODES[mode()].name.toLowerCase() : 'escudo', atm: Math.round(res.atm * 100), ups: ups.join(','), load: res.load, perMin, chain: res.bestChain });
    save.history = save.history.slice(0, 8);
    const popBefore = city.totalPop, wasHappy = city.happy;
    const turn = city.turn();
    turn.unlocked = Object.values(R.UPGRADES).filter((u) => u.pop > popBefore && u.pop <= city.totalPop);
    const opened = (list) => list.filter((u) => u.pop > popBefore && u.pop <= city.totalPop);
    turn.machines = save.map ? [] : opened(R.MACHINES); turn.services = opened(Object.entries(R.BUILDINGS).filter(([id]) => city.offers(id)).map(([, b]) => b));
    turn.mood = city.happy !== wasHappy ? (city.happy ? 'up' : 'down') : '';
    persist();
    showCityReport(turn, res.town); reportOrder();

    $('res-reason').textContent = res.reason;
    const list = $('res-list');
    list.innerHTML = '';
    for (const m of R.MATS.filter((k) => res.cargo[k] > 0)) {
      const v = res.cargo[m];
      const info = R.MAT_INFO[m];
      const row = document.createElement('div');
      row.className = 'mat';
      row.innerHTML = `${R.matIcon(m)}<span>${info.name}</span><b>${v}</b>` +
        `<div class="bar"><span style="width:${Math.round((v / res.capacity) * 100)}%;background:${info.color}"></span></div>`;
      list.appendChild(row);
    }
    const s = res.stats;
    const t = Math.floor(res.time);
    $('res-stats').innerHTML = (used ? `Pieza gastada: <b>${R.PIECES[used].name}</b>${mix.d.on === used ? ` (te quedan ${mix.count(used)})` : ''}<br>` : '') +
      `Bodega ${res.load}/${res.capacity} en ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · <b>${perMin} u/min</b><br>` +
      `Mejor cadena x${res.bestChain} · Meteoritos ${s.meteors} · Roturas ${s.broken}<br>` +
      `Material aplastado ${s.crushed} · Meteoritos sin parar ${s.lostGround}`;
    $('res-history').innerHTML =
      '<table><tr><th>Modo</th><th>Atm</th><th>Mejoras</th><th>u/min</th><th>Cad.</th></tr>' +
      save.history.map((h) => `<tr><td>${h.ctl || 'escudo'}</td><td>${h.atm}%</td><td>${h.ups || '—'}</td><td>${h.perMin}</td><td>x${h.chain}</td></tr>`).join('') +
      '</table>';
    showOnly('results');
  }

  // ---------- ciudad ----------
  let view = null, cityKey = '';
  const matLabel = (k, v) => ((v === 1 && R.MAT_INFO[k].one) || (R.MAT_INFO[k].short || R.MAT_INFO[k].name).toLowerCase());
  const costHtml = (cost) => Object.entries(cost)
    .map(([k, v]) => `<span class="${save.stock[k] >= v ? '' : 'no'}">${v}&nbsp;${matLabel(k, v)}</span>`).join(' · ');
  const costText = (cost) => Object.entries(cost).filter(([, v]) => v > 0).map(([k, v]) => `${v}\u00a0${matLabel(k, v)}`).join(' · ');

  function showCityReport(t, town) {
    const out = [];
    const broken = [...town.hit].filter((b) => b !== town.ruined).length;
    if (town.ruined) out.push(`Destruido: ${R.BUILDINGS[town.ruined.type].short.toLowerCase()}.`);
    if (broken) out.push(`${broken} edificio${broken > 1 ? 's' : ''} con averías.`);
    if (t.fixed.length) out.push(`Los bomberos han reparado: ${t.fixed.map((b) => R.BUILDINGS[b.type].short.toLowerCase()).join(', ')}.`);
    if (t.atm) out.push(`Atmósfera +${t.atm}%${t.gas ? ` (−${t.gas} gas)` : ''}.`);
    if (t.agua) out.push(`Huertos: +${t.agua} agua, +${t.oxigeno} oxígeno.`);
    const got = Object.entries(t.trains || {}).map(([k, v]) => `+${v} ${matLabel(k, v)}`);
    if (got.length) out.push(`Llegan trenes: ${got.join(', ')}.`);
    if (t.drones && t.drones.length) out.push(`Drones: ${t.drones.join('; ')}.`);
    if (t.robots) out.push(`Se muda${t.robots > 1 ? 'n' : ''} ${t.robots} máquina${t.robots > 1 ? 's' : ''}.`);
    if (t.arrivals.length) out.push(`¡Llegan humanos! ${t.arrivals.map((k) => '+1 ' + R.HUMANS[k].one).join(', ')}.`);
    for (const u of t.unlocked) out.push(`Ya saben construir una mejora del robot: ${u.name} (en el Taller).`);
    for (const m of t.machines) out.push(`Han inventado una máquina: ${m.name} (en el Taller).`);
    for (const b of t.services) out.push(`Ya puedes construir: ${b.name}.`);
    if (t.mood) out.push(t.mood === 'up' ? 'La ciudad está contenta: vendrá un humano más.' : 'Los humanos piden otro servicio.');
    $('res-city').textContent = 'Ciudad: ' + out.join(' ');
    $('res-city').classList.toggle('hidden', !out.length);
  }

  const cityZoom = () => (save.map ? 1.32 : 1); // con la fábrica dentro, el mapa es mayor y se ve de más lejos
  const newsList = () => (!save.map ? R.NEWS[city.id] : city.id === 'piedra' ? R.NEWS.mapa : R.NEWS_MAP[city.id].concat(R.NEWS[city.id]));
  function openView(sel) {
    view = new R.CityView(city, Math.round(W * Z), Math.round(H * Z), totalAtm(), lookNow());
    view.sel = sel || null;
    cityKey = '';
  }

  // ---------- novedades: lo nuevo de cada ciudad, al llegar ----------
  const newsPending = () => !!newsList() && !save.story.news && save.story.step === 0;
  let newsNext = null;
  function newsIcon(cv, id) {
    const c = cv.getContext('2d'), [kind, what] = id.split(':'), look = lookNow();
    c.imageSmoothingEnabled = false;
    if (kind === 'bld') return R.drawBuildingIcon(c, what, look);
    c.setTransform(R.PX, 0, 0, R.PX, 0, 0); // 28 × 32 lógicos
    const dot = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const mid = (img) => R.blit(c, img, 14 - img.width / R.PX / 2, 16 - img.height / R.PX / 2);
    if (kind === 'met') mid(R.meteorSprites[what][3][0]);
    else if (kind === 'sentry') mid(R.sentrySprite(false));
    else if (kind === 'wind') [[4, 8, 17], [2, 14, 23], [7, 20, 16], [3, 25, 12]].forEach(([x, y, w], i) => { dot(i % 2 ? '#d9a85c' : '#f5dc9a', x, y, w, 1.5); dot('#ffffff', x + w, y - 1, 1.5, 3.5); });
    else if (kind === 'snow') for (let i = 0; i < 22; i++) dot(i % 3 ? '#ffffff' : '#8cd8ff', (i * 7.3 + i * i) % 26, (i * 5.7) % 29, 1.5 + (i % 2), 1.5 + (i % 2));
    else if (kind === 'tide') for (let x = 0; x < 28; x += 0.5) { const y = 13 + Math.sin(x * 0.7) * 2; dot('#1c6c94', x, y, 0.5, 19); dot('#38a4bc', x, y, 0.5, 7); dot('#f0fff4', x, y, 0.5, 1.5); }
    else if (kind === 'mat') { c.canvas.style.display = 'none'; c.canvas.insertAdjacentHTML('afterend', `<span class="n-mat">${R.matIcon(what)}</span>`); }
  }
  function showNews(next) {
    state = 'novedades'; newsNext = next;
    save.story.news = true; persist();
    $('n-title').textContent = city.def.name.toUpperCase();
    const box = $('n-list'); box.innerHTML = '';
    for (const [icon, title, text] of newsList()) {
      const el = document.createElement('div');
      el.className = 'new';
      el.innerHTML = `<canvas width="56" height="64"></canvas><div><b>${title}</b><span>${text}</span></div>`;
      box.appendChild(el);
      newsIcon(el.querySelector('canvas'), icon);
    }
    showOnly('novedades');
    $('novedades').scrollTop = 0;
  }
  $('n-ok').addEventListener('click', () => { const f = newsNext || showCity; newsNext = null; f(); });

  function showCity() {
    R.audio.init();
    if (finalPending()) return showFinal();
    if (newsPending()) return showNews(showCity);
    state = 'ciudad';
    H = computeH(); sizeCanvas(cityZoom());
    openView(); fingers.clear();
    showOnly('ciudad');
    document.querySelector('.c-panel').scrollTop = 0;
    refreshCity();
  }

  function refreshCity() {
    // en el desierto el vidrio ocupa el sitio del gas, que solo usan las plantas
    const CITY_MATS = save.map ? plant.useful().filter(shown) : ['bloque', 'acero', 'aguaL', 'oxigeno', city.def.peace ? 'nucleo' : city.def.sea ? 'coral' : city.def.cold ? 'calor' : shown('vidrio') ? 'vidrio' : 'gas', 'niquel'].concat(city.def.peace ? ['vidrio', 'calor', 'coral'] : []); // el monumento pide algo de cada ciudad
    const sel = view.sel;
    const key = [save.at, story.finished, city.version, sel ? sel.c + ':' + sel.r : '-', view.moving ? 1 : 0, CITY_MATS.map((m) => save.stock[m])].join('|');
    if (key === cityKey) return;
    cityKey = key;
    $('ciudad').classList.toggle('sel', !!sel); $('ciudad').classList.toggle('map', !!save.map);
    const h = city.d.humans, rules = R.CITY_RULES;
    const extra = Math.round(totalAtm() * 100) - city.atm;
    $('c-news').classList.toggle('hidden', !newsList());
    $('c-name').textContent = (city.def.name.length > 20 ? city.def.short : city.def.name).toUpperCase();
    $('c-pop').textContent = `Humanos ${city.pop}/${city.beds}`;
    $('c-atm-bar').style.width = Math.round(totalAtm() * 100) + '%';
    $('c-atm-text').textContent = `Atmósfera ${city.atm}%` + (extra ? ` (+${extra}% del Laboratorio)` : '') + (city.def.peace ? ` · Máquinas ${city.machines}/${city.list('nave').length * rules.HOUSE}` : '');
    $('c-stock').innerHTML = CITY_MATS.map((m) =>
      `<div>${R.matIcon(m)}<span>${R.MAT_INFO[m].short || R.MAT_INFO[m].name}</span><b>${save.stock[m]}</b></div>`).join('');

    const box = $('c-info');
    const b = sel && city.at(sel.c, sel.r);
    const act = (fn, snd) => () => { if (fn()) { R.audio.play(snd); persist(); refreshCity(); } };
    const sea = sel && city.sea(sel.c, sel.r);
    const wild = sel && !city.owns(sel.c, sel.r);
    if (view.moving) {
      box.innerHTML = `<div><b>Mover: ${R.BUILDINGS[view.moving.type].name}.</b> Toca una casilla vacía. Si tocas otra cosa, se queda donde está.</div>`;
    } else if (wild) {
      const [pa, pb] = plant.parcel(sel.c, sel.r), can = plant.canClear(pa, pb), cost = plant.landCost(pa, pb), far = plant.landLater(pa, pb);
      box.innerHTML = `<div><b>Terreno sin limpiar</b></div><div class="small">${can ? 'Son 4 casillas más para construir.' + (far ? ` Este rincón pide ${R.MAT_INFO[far].name.toLowerCase()}: se descubre en una ciudad más avanzada.` : '') : 'Está lejos: compra antes un terreno de al lado.'}</div>` + (can ? '<div class="actions"></div>' : '');
      if (can) {
        const el = document.createElement('button');
        el.className = 'mini'; el.innerHTML = `Comprar: <span class="cost">${costHtml(cost)}</span>`; el.disabled = !city.canPay(cost);
        el.addEventListener('click', act(() => { const ok = plant.clear(pa, pb); if (ok) view.sel = null; return ok; }, 'end'));
        box.lastChild.appendChild(el);
      }
    } else if (sea && !city.canPier(sel.c, sel.r)) {
      box.innerHTML = '<div><b>Mar</b></div><div class="small">Está lejos de la orilla. Construye antes un muelle al lado.</div>';
    } else if (sel && !b) {
      box.innerHTML = save.map ? '<b>Máquinas</b><div class="build"></div><b>Edificios</b><div class="build"></div><b class="b-sp">Automatizar y grandes obras</b><div class="build"></div>' : '<div class="build"></div>';
      const grids = box.querySelectorAll('.build');
      for (const [type, d] of Object.entries(R.BUILDINGS)) {
        if (!city.offers(type) || !!d.pier !== !!sea || city.full(type)) continue; // en el mar solo caben muelles
        const open = city.unlocked(type);
        const el = document.createElement('button');
        el.innerHTML = `<canvas width="56" height="64"></canvas><b>${d.short}</b><span class="cost">${open ? costHtml(city.cost(type)) : `Con ${d.pop} humanos`}</span>`;
        el.title = d.desc;
        const pays = city.canPay(city.cost(type)), mineNow = order.is('casa', type);
        el.disabled = !open || (!!save.map && !pays);
        if (save.map && open) {
          const [good, bad] = plant.preview(type, sel.c, sel.r);
          el.lastChild.insertAdjacentHTML('beforeend', good.map((g) => `<i class="good">${g}</i>`).join('') + bad.map((g) => `<i class="bad">${g}</i>`).join(''));
        }
        el.classList.toggle('lack', open && !pays);
        if (mineNow) { el.classList.add('mine'); el.style.order = -1; }
        if (open && !pays && !save.map) el.lastChild.insertAdjacentHTML('beforeend', `<i>${mineNow ? 'Ya encargado: ver' : 'Encargar al taller'}</i>`);
        R.drawBuildingIcon(el.querySelector('canvas').getContext('2d'), type, lookNow());
        el.addEventListener('click', pays ? act(() => { const ok = city.build(type, sel.c, sel.r); if (ok && mineNow) order.clear(); return ok; }, 'thud') : () => {
          if (!mineNow) order.set('casa', type);
          order.d.cell = { c: sel.c, r: sel.r }; order.d.run = true; choosing = false;
          order.work(); persist(); R.audio.play('catch'); showTaller();
          $('taller').scrollTop = 0;
        });
        (d.machine ? grids[0] : save.map && !d.special ? grids[1] : grids[grids.length - 1]).appendChild(el);
      }
      if (save.map) for (const g of grids) if (!g.children.length) { g.previousSibling.remove(); g.remove(); }
    } else if (b) {
      const d = R.BUILDINGS[b.type];
      box.innerHTML = `<div><b>${d.name}</b>${b.state === rules.OK ? '' : ` <span class="no">${b.state === rules.RUIN ? 'en ruinas' : 'con averías'}: no funciona</span>`}${city.frozen(b) ? ' <span class="ice">Helado: necesita una estufa al lado</span>' : ''}</div><div class="small">${d.desc}${city.covered(b) ? " <span class=\"yes\">Protegido por una cúpula.</span>" : ""}</div><div class="actions"></div>`;
      const row = box.lastChild;
      if (save.map) {
        const say = [];
        for (const { l } of plant.helps(b)) say.push(['yes', l.text]);
        for (const { l } of plant.gives(b)) say.push(['yes', l.text]);
        if (d.machine) say.push(plant.workers(b) ? ['yes', 'los vecinos trabajan aquí: 1 extra cada 2 trabajos'] : ['', 'sin trabajadores: necesita una casa habitada al lado']);
        if (b.type === 'vivienda') {
          if (plant.complete(b)) say.push(['yes', 'hogar completo: atrae a un humano más en cada lluvia']);
          else if (plant.bad(b)) say.push(['no', 'le llega humo: viene un humano menos en cada lluvia. Pon al lado un huerto o un mural']);
          else say.push(['', `para ser un hogar completo le falta al lado ${plant.clean(b) ? 'una máquina' : plant.around(b).some((o) => R.BUILDINGS[o.type].machine) ? 'un huerto o un mural' : 'una máquina y un huerto o mural'}`]);
        }
        if (b.type === 'estacion') { const c = plant.cargo; say.push(['yes', c ? `cuando estés en otra ciudad mandará ${c[1]} ${matLabel(...c)} por lluvia. Sube con el nivel de sus máquinas y con hogares completos` : 'no funciona hasta que la repares']); }
        if (b.type === 'drones') say.push(['', 'elige su tarea: ' + R.TASKS[b.task || 'recoger'].desc]);
        const cap = (t) => t[0].toUpperCase() + t.slice(1);
        let html = '';
        if (d.machine) {
          const rec = plant.recipe(b), n = b.lvl || 1;
          html = `<div class="m-lvl"><b>Nivel ${n}${n === 3 ? ' · FÁBRICA' : ''}</b> ${R.recipeText(rec)} · ${Math.round(rec.time / plant.rate(b))} s</div><div class="m-bar"><s></s></div><div class="small m-why"></div>`;
        }
        row.insertAdjacentHTML('beforebegin', html + say.map(([c, t]) => `<div class="small"><span class="${c}">${cap(t)}.</span></div>`).join(''));
      }
      const add = (cls, text, on, fn, snd) => {
        const el = document.createElement('button');
        el.className = cls; el.textContent = text; el.disabled = !on;
        el.addEventListener('click', act(fn, snd));
        row.appendChild(el);
      };
      if (b.state !== rules.OK) {
        const cost = city.repairCost(b);
        add('mini', `Reparar: ${costText(cost)}`, city.canPay(cost), () => city.repair(b), 'catch');
      }
      if (save.map && d.machine && b.state === rules.OK) {
        const cost = plant.levelCost(b), lim = save.plant[b.type];
        if (cost) add('mini', `Nivel ${(b.lvl || 1) + 1} (${b.lvl === 2 ? '1 extra cada 3' : 'doble de rápida'}): ${costText(cost)}`, city.canPay(cost), () => plant.level(b), 'end');
        add('ghost mini', lim ? `Parar al tener ${lim}` : 'Sin límite', true, () => plant.nextLimit(b.type), 'catch');
      }
      if (b.type === 'drones') for (const [k, t] of Object.entries(R.TASKS)) add((b.task || 'recoger') === k ? 'mini on' : 'ghost mini', t.name, true, () => { b.task = k; city.version++; return true; }, 'catch');
      if (save.map) add('mini', 'Mover (gratis)', true, () => { view.moving = b; return true; }, 'catch');
      const back = costText(city.refund(b));
      if (city.canRemove(b)) add('ghost mini', 'Quitar' + (back ? `: +${back}` : ''), true, () => city.remove(b), 'break');
    } else {
      const n = city.arrivalNeeds();
      const li = (ok, text) => `<li class="${ok ? 'yes' : 'no'}">${ok ? '✓' : '✗'} ${text}</li>`;
      const kinds = Object.entries(R.HUMANS).filter(([k]) => h[k]);
      const got = order.d && order.d.kind === 'casa' && order.plan().ready;
      box.innerHTML = (got ? `<div class="yes"><b class="yes">Encargo listo: ${order.name}.</b> Toca la casilla donde lo quieres.</div>` : '<div><b>Toca una casilla</b> para construir, reparar o quitar.</div>') +
        (save.map ? `<div class="small">Humanos por lluvia: hasta <b>${city.coming}</b>${plant.appeal ? ` (${plant.appeal > 0 ? '+' : '−'}${Math.abs(plant.appeal)} por cómo está colocada)` : ''}. Ayudas entre vecinas: <b>${plant.linkCount}</b>.${Object.keys(plant.arriving).length ? ` Trenes por lluvia: <b>${costText(plant.arriving)}</b>.` : ''}</div>` : '') +
        '<div class="small">Al acabar cada lluvia llegan humanos si hay:</div><ul class="check">' +
        (city.def.peace ? li(n.paz, `Más máquinas que humanos (${city.machines} y ${city.pop})`) : '') +
        li(n.casa, `Vivienda libre (${city.free} plazas)`) +
        li(n.agua, `${rules.WATER} agua por humano`) +
        li(n.aire, city.atm >= rules.BREATHABLE ? 'Aire respirable' : `1 oxígeno por humano (o ${rules.BREATHABLE}% de atmósfera)`) + '</ul>' +
        (city.servicesNeeded ? `<div class="small"><b class="${city.happy ? 'yes' : 'no'}">Servicios ${city.services}/${city.servicesNeeded}</b>: ${city.happy ? 'la ciudad está contenta y atrae a un humano más.' : 'escuela, bomberos o plaza. Con bastantes, llega un humano más por lluvia.'}</div>` : '') +
        kinds.map(([k, i]) => `<div class="small"><b style="color:${i.color}">${i.name} ${h[k]}</b>: ${i.desc}.</div>`).join('');
      for (const id of Object.keys(R.CITIES).filter(canTravel)) {
        const el = document.createElement('button');
        el.className = 'mini travel';
        el.textContent = 'Viajar: ' + R.CITIES[id].name;
        el.addEventListener('click', () => travel(id));
        // un destino nuevo va arriba; volver a una ciudad conocida, abajo
        if (R.cityVisited(save, id)) box.append(el); else box.prepend(el);
      }
    }
  }

  // lo que cambia a cada momento en la máquina elegida, sin rehacer los botones
  function refreshMachine() {
    const b = save.map && view.sel && city.at(view.sel.c, view.sel.r), bar = b && document.querySelector('.m-bar s');
    if (!bar) return;
    const m = R.MACHINES.find((q) => q.id === b.type), w = b.on ? '' : plant.block(b);
    bar.style.width = b.on ? Math.min(100, (b.t / m.time) * 100) + '%' : '0';
    const t = b.on ? 'Trabajando.' : w === 'tope' ? `En pausa: ya tienes ${save.plant[b.type]}.` : w === 'avería' ? '' : w ? `En pausa: falta ${matLabel(w, 2)}.` : '';
    const el = document.querySelector('.m-why'); if (el.textContent !== t) el.textContent = t;
  }

  // ---------- entrada ----------
  let activePointer = null;
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W * Z, y: ((e.clientY - r.top) / r.height) * H * Z };
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (state === 'ciudad') {
      const p = toLogical(e);
      e.preventDefault();
      if (!save.map) { view.tap(p.x, p.y); R.audio.play('shield'); refreshCity(); return; }
      // en el mapa: un dedo arrastra, dos acercan, y un toque corto elige casilla
      if (!fingers.size) dragged = false;
      fingers.set(e.pointerId, { x: p.x, y: p.y, sx: p.x, sy: p.y });
      if (fingers.size > 1) dragged = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
      return;
    }
    if (state !== 'rain' || activePointer !== null) return;
    R.audio.init();
    const p = toLogical(e);
    if (game.pointerDown(p.x, p.y)) {
      activePointer = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
    }
    e.preventDefault();
  });
  const fingers = new Map();
  let dragged = false;
  function tapCity(p) {
      const going = view.moving;
      view.tap(p.x, p.y);
      if (going) {
        view.moving = null;
        if (view.sel && plant.move(going, view.sel.c, view.sel.r)) { R.audio.play('thud'); persist(); }
      }
      R.audio.play('shield');
      refreshCity();
  }
  canvas.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (f && state === 'ciudad') {
      const p = toLogical(e), o = [...fingers.values()].find((q) => q !== f);
      if (!o && !dragged && Math.hypot(p.x - f.sx, p.y - f.sy) < 7) return;
      if (o) {
        const was = Math.hypot(f.x - o.x, f.y - o.y), now = Math.hypot(p.x - o.x, p.y - o.y);
        if (was > 4 && now > 4) view.zoom(now / was, (p.x + o.x) / 2, (p.y + o.y) / 2);
        view.pan((p.x - f.x) / 2, (p.y - f.y) / 2);
      } else view.pan(p.x - f.x, p.y - f.y);
      dragged = true; f.x = p.x; f.y = p.y;
      return;
    }
    if (state !== 'rain' || e.pointerId !== activePointer) return;
    const p = toLogical(e);
    game.pointerMove(p.x, p.y);
  });
  const release = (e) => {
    const f = fingers.get(e.pointerId);
    if (f) {
      fingers.delete(e.pointerId);
      if (!dragged && e.type === 'pointerup' && state === 'ciudad') tapCity({ x: f.sx, y: f.sy });
      return;
    }
    if (e.pointerId !== activePointer) return;
    activePointer = null;
    if (game) game.pointerUp(e.type === 'pointercancel');
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (e) => { if (state !== 'ciudad' || !save.map) return; const p = toLogical(e); view.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y); e.preventDefault(); }, { passive: false });
  $('z-in').addEventListener('click', () => view.zoom(1.4));
  $('z-out').addEventListener('click', () => view.zoom(1 / 1.4));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- pausa ----------
  // La lluvia se congela entera. Al seguir hay una cuenta atrás corta, para volver a poner el dedo
  const COUNT = 1.8;
  let countT = 0, quitSure = false;
  function quitText(sure) { quitSure = sure; $('p-quit').textContent = sure ? '¿Seguro? Toca otra vez' : 'Salir al menú'; }
  function pause() {
    if (state !== 'rain' || !game || game.ended) return false;
    activePointer = null; game.pointerUp(true); // suelta el dedo sin lanzar: lo atrapado sigue en el imán
    countT = 0; state = 'pausa'; quitText(false); showOnly('pausa');
    return true;
  }
  function resume() {
    if (state !== 'pausa') return;
    R.audio.init(); state = 'rain'; countT = COUNT; showOnly(null);
  }
  $('btn-pause').addEventListener('click', pause);
  $('p-go').addEventListener('click', resume);
  $('p-quit').addEventListener('click', () => { if (quitSure) showTitle(); else quitText(true); });
  document.addEventListener('keydown', (e) => {
    if (e.repeat || (e.key !== 'Escape' && e.key !== 'p')) return;
    if (state === 'pausa') resume(); else pause();
  });
  // al salir de la app o cambiar de pestaña: la lluvia se queda en pausa y calla todo
  R.away = (out) => {
    const c = R.audio.ctx;
    if (out) { pause(); if (c) c.suspend(); } else if (c) c.resume();
  };
  document.addEventListener('visibilitychange', () => R.away(document.hidden));

  // ---------- menú y laboratorio ----------
  $('btn-play').addEventListener('click', startRain);
  $('btn-again').addEventListener('click', startRain);
  $('btn-menu').addEventListener('click', showTitle);
  $('btn-taller').addEventListener('click', showTaller);
  $('btn-to-taller').addEventListener('click', showTaller);
  $('t-rain').addEventListener('click', startRain);
  $('t-menu').addEventListener('click', showTitle);
  for (const id of ['btn-ciudad', 'btn-to-ciudad', 't-ciudad']) $(id).addEventListener('click', showCity);
  $('c-rain').addEventListener('click', startRain);
  $('c-news').addEventListener('click', () => showNews(showCity));
  $('c-taller').addEventListener('click', showTaller);
  $('f-travel').addEventListener('click', () => travel(city.def.next));
  $('f-city').addEventListener('click', showCity);
  $('c-menu').addEventListener('click', showTitle);

  function refreshMode() {
    $('modes').classList.toggle('hidden', control() !== 'tiro');
    for (const el of $('mode-list').children) el.setAttribute('aria-pressed', el.dataset.mode === mode());
    $('mode-text').textContent = R.MODES[mode()].text;
  }
  for (const [id, d] of Object.entries(R.MODES)) {
    const el = document.createElement('button');
    el.textContent = d.name; el.dataset.mode = id;
    el.addEventListener('click', () => { save.settings.mode = id; persist(); refreshMode(); startDemo(); });
    $('mode-list').appendChild(el);
  }
  refreshMode();
  const oldShield = $('old-shield');
  oldShield.checked = control() === 'escudo';
  oldShield.addEventListener('change', () => { save.settings.control = oldShield.checked ? 'escudo' : 'tiro'; persist(); refreshMode(); startDemo(); });

  const atm = $('atm');
  atm.value = save.settings.atm;
  $('atm-val').textContent = atm.value + '%';
  atm.addEventListener('input', () => {
    save.settings.atm = +atm.value;
    $('atm-val').textContent = atm.value + '%';
    persist();
    startDemo();
  });

  const look = $('look');
  const lookText = () => { $('look-val').textContent = look.value < 0 ? 'auto' : look.value + '%'; };
  look.value = save.settings.look >= 0 ? save.settings.look : -5;
  lookText();
  look.addEventListener('input', () => { save.settings.look = +look.value; lookText(); persist(); startDemo(); });

  const upBox = $('upgrades');
  for (const [k, u] of Object.entries(R.UPGRADES)) {
    const l = document.createElement('label');
    l.innerHTML = `<input type="checkbox" data-k="${k}"> ${u.name} <span class="d">${u.desc}</span>`;
    const cb = l.querySelector('input');
    cb.checked = !!save.settings.upgrades[k];
    cb.addEventListener('change', () => { save.settings.upgrades[k] = cb.checked; persist(); });
    upBox.appendChild(l);
  }

  // sonido: la música y los efectos se apagan por separado (settings.muted son los efectos)
  function refreshSound() {
    const s = save.settings;
    if (typeof s.music !== 'boolean') s.music = !s.muted; // quien lo tenía todo en silencio sigue en silencio
    R.audio.muted = !!s.muted; R.music.on = s.music;
    for (const id of ['btn-music', 'p-music']) { $(id).textContent = 'Música: ' + (s.music ? 'sí' : 'no'); $(id).setAttribute('aria-pressed', s.music); }
    for (const id of ['btn-fx', 'p-fx']) { $(id).textContent = 'Efectos: ' + (s.muted ? 'no' : 'sí'); $(id).setAttribute('aria-pressed', !s.muted); }
  }
  refreshSound();
  for (const id of ['btn-music', 'p-music']) $(id).addEventListener('click', () => { save.settings.music = !save.settings.music; persist(); refreshSound(); });
  for (const id of ['btn-fx', 'p-fx']) $(id).addEventListener('click', () => { save.settings.muted = !save.settings.muted; persist(); refreshSound(); R.audio.play('catch'); });
  // el navegador solo deja sonar tras el primer toque
  for (const ev of ['pointerup', 'keydown']) document.addEventListener(ev, () => R.audio.init(), true);
  function updateMusic() {
    const rain = state === 'rain' && game && !game.ended && countT <= 0;
    const level = !rain ? 0 : game.phase === 'recoge' ? 1 : 2 + Math.min(2, game.lesson ? 0 : game.wave);
    R.music.set(state === 'final' ? 'final' : city.id, level, lookNow(), !!(rain && game.held && game.anchor && game.slowT < game.slowMax));
  }

  $('btn-reset').addEventListener('click', () => {
    const keep = save.settings;
    const s = freshSave(); s.settings = keep; s.story = { step: 0, made: {} };
    useSave(s);
  });
  function useSave(s) {
    save = s; fixSave(); workshop = new R.Workshop(save); city = new R.City(save); plant = new R.Plant(save, city);
    order = new R.Order(save, city, workshop); choosing = false;
    factory = new R.Factory(save, workshop);
    mix = new R.Mix(save); mixA = mixB = null; mixSay('');
    story = new R.Story(save, city); track(); justDone = []; missionKey = ''; cycleT = -1; refreshCycles();
    buildTaller(); buildRobot(); persist(); refreshStock(); refreshTest(); refreshPiece(); startDemo();
  }

  // ---------- pasar la partida: un código de texto que se copia y se pega ----------
  const PASS = 'RENACER1.';
  const sum = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  function packSave(s) {
    const bytes = new TextEncoder().encode(JSON.stringify(s));
    let b = ''; for (const x of bytes) b += String.fromCharCode(x);
    const t = btoa(b);
    return PASS + sum(t) + '.' + t;
  }
  // el código puede venir de cualquiera: solo se aceptan datos sencillos, nunca texto que la página pueda interpretar
  function clean(v, depth = 0) {
    if (typeof v === 'boolean' || (typeof v === 'number' && isFinite(v)) || v === null) return v;
    if (typeof v === 'string' && /^[^<>&"'`]{0,60}$/.test(v)) return v;
    if (typeof v !== 'object' || depth > 8) throw new Error('dato raro');
    if (Array.isArray(v)) return v.slice(0, 200).map((x) => clean(x, depth + 1));
    const o = {};
    for (const [k, x] of Object.entries(v)) if (/^[A-Za-z]\w{0,30}$/.test(k) && k !== 'constructor') o[k] = clean(x, depth + 1);
    return o;
  }
  function unpackSave(code) {
    const [, h, t] = code.replace(/\s+/g, '').match(/^RENACER1\.(\w+)\.([A-Za-z0-9+/=]+)$/) || [];
    if (!t || sum(t) !== h) throw new Error('incompleto');
    const s = Object.assign(freshSave(), clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t), (c) => c.charCodeAt(0))))));
    const okCity = (c) => !c || !c.buildings || (Array.isArray(c.buildings) && c.buildings.every((b) => b && R.BUILDINGS[b.type]));
    if ((s.at && !R.CITIES[s.at]) || !s.stock || !s.settings || !Array.isArray(s.history) || !okCity(s.city)) throw new Error('no es una partida');
    for (const [id, c] of Object.entries(s.cities || {})) if (!R.CITIES[id] || !c || !okCity(c.city)) throw new Error('no es una partida');
    return s;
  }
  let incoming = null, before = null;
  const passSay = (text, yes, undo) => { $('pass-msg').textContent = text; $('pass-yes').classList.toggle('hidden', !yes); $('pass-undo').classList.toggle('hidden', !undo); };
  function putSave(s) { // siempre sobre tu partida, nunca sobre la de prueba
    endTest();
    const old = JSON.parse(JSON.stringify(save));
    try { useSave(s); } catch (e) { useSave(old); throw e; }
    refreshSound(); refreshMode();
    return old;
  }
  $('pass-copy').addEventListener('click', () => {
    const box = $('pass-code');
    box.value = packSave(mine || save); box.focus(); box.select();
    const hand = () => passSay('Tu partida está en el recuadro: mantén el dedo sobre el código y elige Copiar.');
    try { navigator.clipboard.writeText(box.value).then(() => passSay('Copiada. Pégala en el otro sitio y toca «Cargar esta partida».'), hand); } catch (e) { hand(); }
  });
  $('pass-load').addEventListener('click', () => {
    try { incoming = unpackSave($('pass-code').value); } catch (e) { incoming = null; return passSay('Ese código no vale o está incompleto. Cópialo entero, desde RENACER1 hasta el final.'); }
    passSay(`Partida en ${R.CITIES[incoming.at || 'piedra'].name}, con ${incoming.runs | 0} lluvias. Va a sustituir a la que tienes aquí (${(mine || save).runs} lluvias).`, true);
  });
  $('pass-yes').addEventListener('click', () => {
    try { before = putSave(incoming); passSay('Partida cargada.', false, true); $('pass-code').value = ''; } catch (e) { passSay('No se ha podido cargar. La tuya sigue como estaba.'); }
    incoming = null;
  });
  $('pass-undo').addEventListener('click', () => { if (before) putSave(before); before = null; passSay('Vuelves a tener la de antes.'); });

  // ---------- partida de prueba: saltar a cualquier ciudad sin tocar la tuya ----------
  // llega con las ciudades anteriores terminadas y lo que suele tener un jugador a esas alturas
  function testSave(id) {
    const s = freshSave(), ids = Object.keys(R.CITIES), n = ids.indexOf(id);
    s.at = id; s.cities = {}; s.story = { step: 0, made: {} }; s.robot = {};
    for (const p of ids.slice(0, n)) {
      const at = [['vivienda', 0, 0], ['vivienda', 1, 0], ['vivienda', 0, 1], ['vivienda', 1, 2], ['huerto', 2, 0], ['planta', 0, 2], ['planta', 3, 0], ['mural', 2, 1], [p === 'helada' ? 'estufa' : 'escuela', 1, 1]];
      s.cities[p] = { story: { step: R.MISSIONS[p].length, made: {}, seen: true }, city: { atm: 25, humans: { ingeniero: 5, agricultor: 5, artista: 4 }, buildings: at.map(([type, c, r]) => ({ type, c, r, state: 'ok' })) } };
    }
    if (n) {
      Object.assign(s.stock, { grava: 40, hierro: 12, niquel: 10, bloque: 30, acero: 16, aguaL: 60, oxigeno: 35 });
      if (n > 1) s.stock.vidrio = 20;
      if (n > 2) s.stock.calor = 20;
      if (n > 3) s.stock.coral = 20;
      Object.keys(R.UPGRADES).slice(0, n > 1 ? 5 : 4).forEach((k) => { s.robot[k] = true; });
    }
    return s;
  }
  function startTest(s) {
    if (!mine) { persist(); mine = save; }
    s.settings = mine.settings;
    useSave(s);
  }
  function endTest() {
    if (!mine) return;
    persist();
    const s = mine; s.settings = save.settings; mine = null;
    useSave(s);
  }
  function storedTest() { try { return JSON.parse(localStorage.getItem(TEST_KEY)); } catch (e) { return null; } }
  function refreshTest() {
    $('test-on').classList.toggle('hidden', !mine); $('lab-fill').classList.toggle('hidden', !mine);
    $('test-name').textContent = city.def.name + (save.map ? ', con la fábrica dentro' : '');
    const old = mine ? null : storedTest();
    $('test-resume').classList.toggle('hidden', !old);
    if (old) $('test-resume').textContent = 'Seguir la prueba: ' + (old.map ? 'fábrica en la ciudad' : (R.CITIES[old.at] || R.CITIES.piedra).short);
  }
  for (const [id, c] of Object.entries(R.CITIES)) {
    const el = document.createElement('button');
    el.className = 'mini'; el.textContent = c.short; el.dataset.city = id;
    el.addEventListener('click', () => { startTest(testSave(id)); $('title').scrollTop = 0; });
    $('test-cities').appendChild(el);
  }
  // lo mismo con la fábrica en el mapa: las ciudades de antes llegan terminadas, pero sin estación ni grandes obras
  function mapSave(id) {
    const s = testSave(id), n = Object.keys(R.CITIES).indexOf(id), own = { piedra: 'prensa', desierto: 'vidrio', helada: 'caldera', costa: 'vivero' };
    s.map = 2; s.runs = 2 + n * 9;
    for (const p in s.cities) {
      const at = [['vivienda', 3, 3], ['huerto', 3, 4], [own[p], 2, 3], ['vivienda', 5, 3], ['mural', 5, 4], ['horno', 6, 3], ['fusor', 6, 4], ['vivienda', 3, 5], ['planta', 2, 5], ['vivienda', 4, 4], ['planta', 5, 2], [p === 'helada' ? 'estufa' : 'escuela', 4, 3]];
      s.cities[p].city.buildings = at.map(([type, c, r]) => Object.assign({ type, c, r, state: 'ok' }, R.BUILDINGS[type].machine ? { lvl: 2 } : {}));
      s.cities[p].story.step = R.MISSIONS_MAP[p].length;
    }
    if (n) { Object.assign(s.stock, { armado: 4, grava: 60 }); s.mix = { alloys: ['armado', 'bateria', 'blindado', 'termo', 'nacar'].filter((k) => !R.ALLOYS[k].from || Object.keys(s.cities).includes(R.ALLOYS[k].from)) }; }
    else { Object.assign(s.stock, { grava: 60, hierro: 24, niquel: 12, agua: 18, gas: 6 }); s.story.made = { grava: 60 }; }
    return s;
  }
  for (const [id, c] of Object.entries(R.CITIES)) {
    const el = document.createElement('button');
    el.className = 'mini'; el.textContent = c.short; el.dataset.map = id;
    el.addEventListener('click', () => { startTest(mapSave(id)); showCity(); });
    $('map-cities').appendChild(el);
  }
  $('test-resume').addEventListener('click', () => { const s = storedTest(); if (s) startTest(Object.assign(freshSave(), s)); $('title').scrollTop = 0; });
  $('test-back').addEventListener('click', endTest);
  $('lab-fill').addEventListener('click', () => { if (!mine) return; for (const m of ALL_MATS) save.stock[m] = Math.max(60, save.stock[m]); persist(); refreshStock(); if (save.map) return showCity(); showTaller(); $('taller').scrollTop = 0; });


  // ---------- taller ----------
  const cards = {};
  let lockKey = '';
  const lockState = () => R.MACHINES.map((m) => +R.machineLocked(m, save)).join('');
  function buildTaller() {
    lockKey = lockState();
    const box = $('t-machines');
    box.innerHTML = '';
    for (const k in cards) delete cards[k];
    const locked = R.MACHINES.filter((m) => R.machineLocked(m, save));
    $('t-locked').classList.toggle('hidden', !locked.length);
    $('t-locked').firstChild.textContent = `Máquinas por abrir: ${locked.length}`;
    $('t-locked').lastChild.innerHTML = locked.map((m) => `<p><b>${m.name}.</b> ${m.locked}${m.pop ? ` Con ${m.pop} humanos.` : ''}</p>`).join('');
    for (const m of R.MACHINES) {
      if (R.machineLocked(m, save)) continue;
      const el = document.createElement('div');
      el.className = 'mach';
      el.innerHTML =
        '<canvas width="80" height="80"></canvas><div class="mi"><div class="mh"><b></b><span></span></div>' +
        ('<div class="queue">' + '<i class="slot"><span></span></i>'.repeat(R.QUEUE_MAX) + '</div>' +
          '<div class="mb"><button data-a="1">+1</button><button data-a="5">Llenar</button>' +
          (m.gesture ? '<button data-a="g" class="gest"></button>' : '') + '</div>' +
          `<div class="arms"><button data-f="take" aria-label="Quitar un brazo de ${m.name}">−</button><span class="pips">${'<u></u>'.repeat(R.ARMS_MAX)}</span><button data-f="add" aria-label="Poner un brazo en ${m.name}">+</button><button data-f="limit"></button></div><div class="why"></div>`) +
        '</div>';
      el.querySelector('b').textContent = m.name;
      el.querySelector('.mh span').textContent = `${R.recipeText(m)} · ${m.time} s`;
      if (m.gesture) el.querySelector('.gest').textContent = m.gestureName + ' ★';
      el.querySelectorAll('.mb button').forEach((b) => b.addEventListener('click', () => {
        R.audio.init();
        const a = b.dataset.a;
        if (a === 'g') return openGesture(m);
        if (workshop.enqueue(m, +a)) { R.audio.play('catch'); persist(); refreshTaller(); }
      }));
      el.querySelectorAll('.slot').forEach((sl, i) => sl.addEventListener('click', () => {
        if (workshop.cancel(m, i)) {
          if (order.d) order.d.run = false; // si no, el encargo lo volvería a poner
          R.audio.play('basket'); persist(); refreshTaller(); }
      }));
      el.querySelector('.arms').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        R.audio.init();
        if (b.dataset.f === 'limit') factory.nextLimit(m);
        else if (!factory[b.dataset.f](m)) return;
        R.audio.play(b.dataset.f === 'add' ? (factory.arms(m.id) === R.ARMS_MAX ? 'end' : 'catch') : 'basket');
        factory.work(order); persist(); refreshTaller();
      });
      box.appendChild(el);
      cards[m.id] = { arms: el.querySelector('.arms'), pips: [...el.querySelectorAll('.pips u')], why: el.querySelector('.why'), title: el.querySelector('b'), el, cv: el.querySelector('canvas').getContext('2d'), slots: [...el.querySelectorAll('.slot')], btns: [...el.querySelectorAll('.mb button')] };
    }
  }

  // ---------- encargos ----------
  // misiones que piden un edificio: es el primero que se ofrece
  const WANTED = { casa: 'vivienda', huerto: 'huerto', planta: 'planta', mural: 'mural', cupula: 'cupula', abrigo: 'vivienda', huertos: 'huerto', estufa: 'estufa', caliente: 'vivienda', muelle: 'muelle', faro: 'faro', puerto: 'vivienda', nave: 'nave', vecinos: 'vivienda', paz: 'monumento' };
  let choosing = false, orderKey = '';
  const wanted = () => (story.mission && WANTED[story.mission.id]) || null;
  const secs = (t) => (t < 55 ? `${Math.max(5, Math.ceil(t / 5) * 5)} segundos` : t < 90 ? '1 minuto' : `${Math.round(t / 60)} minutos`);
  function orderStatus(p) {
    if (p.ready) return 'Ya está todo.';
    if (p.lacks) return `Falta recoger en la lluvia: ${costText(p.raw)}.`;
    return order.d.run ? 'Fabricando.' : 'Tienes material para hacerlo.';
  }
  function refreshOrder() {
    const box = $('t-order'), o = order.d, p = o && order.plan();
    const list = !o && choosing ? order.options() : null, want = wanted();
    const k = JSON.stringify([o, p && [p.rows, p.raw, p.jobs, p.ready], list, want, save.at, list && list.map((x) => city.canPay(order.cost(x)))]);
    if (k !== orderKey) {
      orderKey = k;
      if (!o) {
        box.innerHTML = '<h3>Encargo</h3>' + (choosing ? '<div class="build"></div><button class="ghost mini" data-o="close">Ahora no</button>'
          : '<p class="small">Elige qué quieres construir y las máquinas harán lo que falte.</p>' +
            `<div class="mb"><button data-o="open">Elegir encargo</button>${want && order.valid('casa', want) ? `<button class="gest" data-o="want">Para la misión: ${R.BUILDINGS[want].short.toLowerCase()}</button>` : ''}</div>`);
        if (list) {
          list.sort((a, b) => (b.id === want) - (a.id === want));
          for (const x of list) {
            const el = document.createElement('button'), d = order.def(x.kind, x.id);
            el.dataset.o = 'pick'; el.dataset.kind = x.kind; el.dataset.id = x.id;
            el.title = d.desc;
            el.innerHTML = `${x.kind === 'casa' ? '<canvas width="56" height="64"></canvas>' : '<span class="bot">Robot</span>'}<b>${d.short || d.name}</b><span class="cost">${x.id === want ? '<i>Misión</i> ' : ''}${costHtml(order.cost(x))}</span>`;
            if (x.kind === 'casa') R.drawBuildingIcon(el.querySelector('canvas').getContext('2d'), x.id, lookNow());
            box.querySelector('.build').appendChild(el);
          }
        }
      } else {
        const going = o.run && !p.ready;
        box.innerHTML = `<h3>Encargo: ${order.name}</h3><div class="o-body">${o.kind === 'casa' ? '<canvas width="56" height="64"></canvas>' : ''}<div class="o-rows">` +
          p.rows.map((r) => `<div class="o-row${r.have >= r.need ? ' ok' : ''}">${R.matIcon(r.mat)}<span>${R.MAT_INFO[r.mat].short || R.MAT_INFO[r.mat].name}</span><i><u style="width:${((r.have + r.coming) / r.need) * 100}%"></u><s style="width:${(r.have / r.need) * 100}%"></s></i><b>${r.have}/${r.need}</b></div>`).join('') +
          `</div></div><p class="o-say${p.ready ? ' yes' : ''}" role="status">${orderStatus(p)} <span></span></p><div class="mb">` +
          (p.ready ? `<button data-o="done">${o.kind === 'casa' ? 'Construir en la ciudad' : 'Instalar en el robot'}</button>`
            : going ? '<button class="ghost" data-o="stop">Parar</button>' : '<button data-o="run">Fabricar lo que falta</button>') +
          (p.lacks && going ? '<button data-o="rain">Ir a la lluvia</button>' : '') +
          '<button class="ghost" data-o="drop">Quitar encargo</button></div>';
        if (o.kind === 'casa') R.drawBuildingIcon(box.querySelector('canvas').getContext('2d'), o.id, lookNow());
      }
    }
    // el tiempo va aparte para no rehacer los botones mientras los tocas
    if (o) {
      const t = o.run && !p.ready && !p.lacks && p.time > 0 ? `Listo en ${secs(p.time)}, más o menos.` : '', el = box.querySelector('.o-say span');
      if (el.textContent !== t) el.textContent = t;
    }
  }
  $('t-order').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const a = b.dataset.o, o = order.d;
    R.audio.init();
    if (a === 'open' || a === 'close') choosing = a === 'open';
    else if (a === 'pick' || a === 'want') { order.set(b.dataset.kind || 'casa', b.dataset.id || wanted()); choosing = false; order.work(); R.audio.play('catch'); }
    else if (a === 'run') { o.run = true; order.work(); R.audio.play('catch'); }
    else if (a === 'stop') o.run = false;
    else if (a === 'drop') order.clear();
    else if (a === 'rain') return $('t-rain').click();
    else if (a === 'done' && o.kind === 'robot') robotRows[o.id].btn.click();
    else if (a === 'done') {
      const c = o.cell; showCity();
      if (state === 'ciudad' && c && !city.at(c.c, c.r)) { view.sel = { c: c.c, r: c.r }; refreshCity(); }
      return;
    }
    persist(); refreshTaller();
  });
  // al acabar la lluvia, cómo va el encargo
  function reportOrder() {
    const el = $('res-order');
    el.classList.toggle('hidden', !order.d);
    if (!order.d || save.map) return;
    order.work();
    const p = order.plan();
    el.innerHTML = `<b>Encargo: ${order.name}.</b> ${orderStatus(p)}`;
  }

  // ---------- mesa de mezclas ----------
  let mixA = null, mixB = null, mixKey = '';
  const mixOpen = () => control() === 'tiro' && (save.runs >= 2 || !!mine);
  function mixSay(text, good) { $('x-msg').textContent = text; $('x-msg').classList.toggle('yes', !!good); }
  const matName = (m) => R.MAT_INFO[m].name;
  function pieceText(id) { return R.PIECES[id].desc; }
  function refreshMix() {
    const open = mixOpen(), d = mix.d;
    const k = JSON.stringify([open, mixA, mixB, d, save.at, ALL_MATS.map((m) => save.stock[m])]);
    if (k === mixKey) return;
    mixKey = k;
    $('t-mix').classList.toggle('hidden', !open);
    if (!open) return;
    $('x-intro').textContent = save.map ? 'Dos materiales recogidos (6 de cada) dan una pieza para la lluvia. Un producto con otra cosa (4 de cada) da 2 de una aleación, para construir.' : 'Junta 6 de dos materiales. Si sale una pieza, el robot la gasta en una lluvia.';
    $('x-mats').innerHTML = (save.map ? R.MATS.concat(R.PRODUCTS) : R.MATS).filter(shown).map((m) => `<button data-m="${m}" class="${m === mixA || m === mixB ? 'on' : ''}" aria-pressed="${m === mixA || m === mixB}"${save.stock[m] < (save.map ? R.FUSE_COST : R.MIX_COST) && m !== mixA && m !== mixB ? ' disabled' : ''}>${R.matIcon(m)}<span>${matName(m)}</span><b>${save.stock[m]}</b></button>`).join('');
    const both = mixA && mixB, done = both && mix.tried(mixA, mixB);
    $('x-go').disabled = !mix.canMix(mixA, mixB) || done;
    $('x-go').textContent = !both ? 'Elige dos materiales' : done ? 'Esto ya lo probaste' : !mix.canMix(mixA, mixB) ? `Hacen falta ${mix.cost(mixA, mixB)} de cada` : `Mezclar ${matName(mixA).toLowerCase()} y ${matName(mixB).toLowerCase()}`;
    const baits = R.baitMats(city.def);
    if (!baits.includes(d.bait)) d.bait = baits[0];
    const alloys = !save.map ? '' : d.alloys.map((id) => {
      const p = R.ALLOYS[id], [a, b] = p.mix;
      return `<div class="piece alloy">${R.matIcon(id)}<div><b>${p.name}</b> · tienes ${save.stock[id]}<br>Para ${p.use}.</div><div class="mb"><button data-fuse="${id}"${mix.canMix(a, b) ? '' : ' disabled'}>Fundir 2 (4 ${matLabel(a, 4)} y 4 ${matLabel(b, 4)})</button></div></div>`;
    }).join('');
    $('x-list').innerHTML = alloys + d.known.map((id) => {
      const p = R.PIECES[id], on = d.on === id, n = mix.count(id), [a, b] = p.mix;
      return `<div class="piece${on ? ' on' : ''}"><b>${p.name}</b> · tienes ${n}<br>${pieceText(id)}<div class="mb">` +
        `<button data-on="${id}"${n ? '' : ' disabled'}>${on ? 'Quitar del robot' : 'Montar'}</button>` +
        `<button data-mix="${id}"${mix.canMix(a, b) ? '' : ' disabled'}>Hacer otra (${matName(a).toLowerCase()} y ${matName(b).toLowerCase()})</button>` +
        (p.bait ? `<button data-bait="1">Atrae: ${matName(d.bait).toLowerCase()}</button>` : '') + '</div></div>';
    }).join('');
    const left = mix.left, more = mix.open.length < Object.keys(R.PIECES).length;
    const la = mix.leftAlloys;
    $('x-left').textContent = (save.map ? (la ? `Aleaciones por descubrir aquí: ${la}. ` : 'Ya conoces todas las aleaciones de aquí. ') : '') + (left ? `${left > 1 ? `Quedan ${left} piezas` : 'Queda 1 pieza'} por descubrir. Si una mezcla no sale, recuperas casi todo.` : more ? 'Ya conoces todas las piezas de aquí. En otras ciudades hay materiales para más.' : 'Ya conoces todas las piezas.');
  }
  function doMix(a, b) {
    R.audio.init();
    const r = mix.mix(a, b); if (!r) return;
    if (r.alloy) { story.add(r.id, R.FUSE_GIVES); mixSay(r.fresh ? `¡Has descubierto: ${R.ALLOYS[r.id].name}! Sirve para ${R.ALLOYS[r.id].use}.` : `+${R.FUSE_GIVES} ${R.ALLOYS[r.id].name.toLowerCase()}.`, true); } else if (r.ok) mixSay(r.fresh ? `¡Has descubierto: ${R.PIECES[r.id].name}! ${pieceText(r.id)}` : `Otra pieza: ${R.PIECES[r.id].name}.`, true);
    else mixSay(`No ha salido nada. ${r.text}`);
    R.audio.play(r.ok ? 'end' : 'thud');
    if (r.ok) mixA = mixB = null;
    persist(); refreshMissions(); refreshTaller();
  }
  function nextBait() { const l = R.baitMats(city.def); mix.d.bait = l[(l.indexOf(mix.d.bait) + 1) % l.length]; persist(); }
  $('x-mats').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const m = b.dataset.m;
    if (m === mixA) { mixA = mixB; mixB = null; } else if (m === mixB) mixB = null; else if (!mixA) mixA = m; else mixB = m;
    refreshMix();
  });
  $('x-go').addEventListener('click', () => doMix(mixA, mixB));
  $('x-list').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.fuse) return doMix(...R.ALLOYS[b.dataset.fuse].mix);
    if (b.dataset.mix) return doMix(...R.PIECES[b.dataset.mix].mix);
    if (b.dataset.on) { mix.mount(b.dataset.on); persist(); } else nextBait();
    refreshMix();
  });
  // en el menú: qué pieza lleva el robot; cada toque pasa a la siguiente
  function refreshPiece() {
    const have = mix.d.known.filter((id) => mix.count(id)), p = mix.piece;
    $('btn-piece').classList.toggle('hidden', !have.length || control() !== 'tiro');
    $('btn-piece').textContent = 'Pieza: ' + (p ? R.PIECES[p.id].name + (p.id === 'baliza' ? ` (${matName(p.bait).toLowerCase()})` : '') : 'ninguna');
  }
  $('btn-piece').addEventListener('click', () => {
    const l = [null, ...mix.d.known.filter((id) => mix.count(id))];
    mix.d.on = l[(l.indexOf(mix.d.on) + 1) % l.length]; persist(); refreshPiece();
  });

  // ---------- brazos robóticos ----------
  const armsOpen = () => !save.map && (save.runs >= 2 || !!mine);
  let armsKey = '';
  const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  function refreshArms() {
    const open = armsOpen(), f = factory, full = f.d.total >= f.max;
    const k = JSON.stringify([open, f.free, f.d.total, full, save.stock.bloque]);
    if (k !== armsKey) {
      armsKey = k;
      $('t-arms').classList.toggle('hidden', !open);
      $('t-arms').innerHTML = `<div><b>Brazos: ${f.free} de ${f.d.total} libres</b></div>` +
        (full ? '' : `<button${f.canBuy() ? '' : ' disabled'}>Nuevo brazo<span class="cost">${costHtml(f.cost)}</span></button>`) +
        `<p class="small"><b>1</b>: la máquina se carga sola. <b>2</b>: además va más rápida. <b>3</b>: es una fábrica y saca 1 extra cada ${R.FACTORY_EVERY} trabajos.</p>`;
    }
    for (const m of R.MACHINES) {
      const c = cards[m.id]; if (!c) continue;
      const n = open ? f.arms(m.id) : 0, lim = f.d.limit[m.id], out = Object.keys(m.out)[0];
      c.arms.classList.toggle('hidden', !open);
      c.el.classList.toggle('auto', n > 0);
      c.el.classList.toggle('factory', n === R.ARMS_MAX);
      put(c.title, n === R.ARMS_MAX ? `${m.name} · FÁBRICA` : m.name);
      c.pips.forEach((u, i) => u.classList.toggle('on', i < n));
      const [take, add, limit] = c.arms.querySelectorAll('button');
      take.disabled = !n; add.disabled = !f.free || n >= R.ARMS_MAX;
      limit.classList.toggle('hidden', !n);
      put(limit, lim ? `Hasta ${lim}` : 'Sin límite');
      const w = n && !workshop.q(m.id).length ? f.why(m, order) : '';
      put(c.why, !n ? '' : w === 'tope' ? `En pausa: ya tienes ${lim} de ${matLabel(out, 2)}.` : w ? `En pausa: queda poco de ${matLabel(w, 2)}.`
        : n === R.ARMS_MAX ? `Extra en ${R.FACTORY_EVERY - f.d.count[m.id]} trabajo${R.FACTORY_EVERY - f.d.count[m.id] > 1 ? 's' : ''}.` : '');
    }
  }
  $('t-arms').addEventListener('click', (e) => {
    if (!e.target.closest('button')) return;
    R.audio.init();
    if (factory.buy()) { R.audio.play('end'); persist(); refreshTaller(); }
  });

  const robotRows = {};
  function buildRobot() {
    const box = $('t-robot');
    box.innerHTML = '';
    for (const [k, u] of Object.entries(R.UPGRADES)) {
      const el = document.createElement('div');
      el.className = 'upg';
      el.innerHTML = '<div><b></b><span></span></div><button class="mini"></button>';
      el.querySelector('b').textContent = u.name;
      el.querySelector('span').textContent = u.desc;
      el.querySelector('button').addEventListener('click', () => {
        if (save.robot[k] || city.totalPop < u.pop || !city.canPay(u.cost)) return;
        R.audio.init();
        city.pay(u.cost); save.robot[k] = true;
        if (order.is('robot', k)) order.clear();
        R.audio.play('end'); persist(); refreshTaller();
      });
      box.appendChild(el);
      robotRows[k] = { el, btn: el.querySelector('button') };
    }
  }
  function refreshRobot() {
    for (const [k, u] of Object.entries(R.UPGRADES)) {
      const { el, btn } = robotRows[k];
      const own = !!save.robot[k], open = city.totalPop >= u.pop;
      const text = own ? 'Instalada' : open ? costText(u.cost) : `Con ${u.pop} humanos`;
      if (btn.textContent !== text) btn.textContent = text;
      btn.disabled = own || !open || !city.canPay(u.cost);
      el.classList.toggle('own', own);
    }
  }

  let stockKey = '';
  function refreshTaller() {
    refreshRobot(); refreshMix(); if (!save.map) { refreshOrder(); refreshArms(); }
    const key = ALL_MATS.map((m) => save.stock[m]).join(',');
    if (key !== stockKey) {
      stockKey = key;
      $('t-stock').innerHTML = ALL_MATS.filter(shown).map((m) => {
        const info = R.MAT_INFO[m];
        return `<div class="${R.PRODUCTS.includes(m) ? 'prod' : ''}">${R.matIcon(m)}<span>${info.short || info.name}</span><b>${save.stock[m]}</b></div>`;
      }).join('');
    }
    const n = workshop.jobs();
    $('t-jobs').textContent = save.map ? '' : n ? `${n} trabajo${n > 1 ? 's' : ''} en marcha` : 'Máquinas paradas';
    for (const m of R.MACHINES) {
      const c = cards[m.id]; if (!c || R.machineLocked(m, save)) continue;
      const q = workshop.q(m.id);
      c.slots.forEach((sl, i) => {
        const j = q[i];
        sl.className = 'slot' + (j ? ' full' : '') + (i === 0 && j ? ' head' : '') + (j && j.bonus ? ' bonus' : '');
        sl.firstChild.style.width = i === 0 && j ? Math.min(100, (j.t / m.time) * 100) + '%' : '0';
      });
      const afford = workshop.canAfford(m) && q.length < R.QUEUE_MAX;
      for (const b of c.btns) b.disabled = b.dataset.a === 'g' ? !workshop.canGesture(m) : !afford;
    }
  }

  const sceneCtx = $('t-scene').getContext('2d');
  function updateTaller(t) {
    const look = lookNow();
    for (const m of R.MACHINES) {
      const c = cards[m.id]; if (!c) continue;
      const j = workshop.q(m.id)[0];
      R.drawMachine(c.cv, m.id, t, !!j, workshop.flash[m.id] || 0, R.machineLocked(m, save), look, j ? j.t / m.time : 0);
      if (armsOpen()) R.drawArms(c.cv, factory.arms(m.id), t, !!j, look);
    }
    R.drawRoom(sceneCtx, t, look, save.at, workshop.jobs() > 0);
    workshop.takeProduced(); // lo que se hace a la vista no sale en el aviso
    refreshTaller();
  }

  function showTaller() {
    R.audio.init();
    if (finalPending()) return showFinal();
    state = 'taller';
    R.setPaint(gifts()); R.setLook(lookNow()); // el robot de la sala
    if (lockKey !== lockState()) buildTaller();
    $('taller').classList.toggle('map', !!save.map);
    const p = (save.map ? plant : workshop).takeProduced();
    const items = Object.entries(p).filter(([, v]) => v > 0).map(([k, v]) => `+${v} ${(v === 1 && R.MAT_INFO[k].one) || (R.MAT_INFO[k].short || R.MAT_INFO[k].name).toLowerCase()}`);
    const news = $('t-news');
    news.classList.toggle('hidden', !items.length);
    news.textContent = items.length ? 'Mientras no mirabas, las máquinas hicieron: ' + items.join(', ') + '.' : '';
    showOnly('taller');
    refreshTaller();
  }

  // gestos opcionales
  let gesture = null, gestureM = null, gestureShown = false;
  const gcv = $('g-canvas'), gctx = gcv.getContext('2d');
  function openGesture(m) {
    if (!workshop.canGesture(m)) return;
    gesture = R.makeGesture(m.gesture); gestureM = m; gestureShown = false;
    workshop.hold = m.id; // la máquina espera mientras haces el gesto
    $('g-title').textContent = gesture.title;
    $('g-help').textContent = gesture.help;
    $('g-result').textContent = '';
    state = 'gesture';
    showOnly('gesture');
  }
  function closeGesture() {
    if (gesture && !gestureShown) workshop.applyGesture(gestureM, 'fallo');
    gesture = null; workshop.hold = null; persist();
    showTaller();
  }
  function updateGesture(dt) {
    if (!gesture) return;
    gesture.update(dt);
    gctx.setTransform(R.PX, 0, 0, R.PX, 0, 0);
    gctx.imageSmoothingEnabled = false;
    gesture.draw(gctx, lookNow());
    if (gesture.done && !gestureShown) {
      gestureShown = true;
      workshop.hold = null;
      workshop.applyGesture(gestureM, gesture.done);
      $('g-result').textContent = R.GESTURE_TEXT[gesture.done];
      R.audio.play(gesture.done === 'perfecto' ? 'end' : gesture.done === 'bien' ? 'catch' : 'stun');
      persist();
    }
  }
  R._dbgGesture = () => gesture;
  R._dbgGesturePos = () => gesture && gesture.pos;
  gcv.addEventListener('pointerdown', (e) => {
    R.audio.init();
    if (gesture) gesture.down();
    try { gcv.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
    e.preventDefault();
  });
  const gup = () => { if (gesture) gesture.up(); };
  gcv.addEventListener('pointerup', gup);
  gcv.addEventListener('pointercancel', gup);
  gcv.addEventListener('contextmenu', (e) => e.preventDefault());
  $('g-close').addEventListener('click', closeGesture);
  buildTaller();
  buildRobot();

  // ---------- bucle ----------
  let lastT = performance.now(), saveT = 0, uiT = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    // el taller trabaja en todas las pantallas
    workshop.speed = city.machineSpeed;
    if (save.map) { if (plant.update(dt)) persist(); } else if (workshop.update(dt)) { R.audio.play('chain', 2); persist(); }
    saveT += dt;
    if (saveT > 2) { saveT = 0; if (workshop.jobs()) persist(); }
    if (game && state !== 'taller' && state !== 'gesture' && state !== 'ciudad' && state !== 'final') {
      if (countT > 0) countT -= dt;
      else if (state !== 'results' && state !== 'pausa') game.update(dt);
      ctx.setTransform(R.PX, 0, 0, R.PX, 0, 0);
      ctx.imageSmoothingEnabled = false;
      R.outlineText = true; game.draw(ctx);
      if (countT > 0) { ctx.save(); ctx.scale(Z, Z); R.drawText(ctx, String(Math.ceil((countT / COUNT) * 3)), W / 2, Math.round(H * 0.42), '#ffd24d', 'center', 5); ctx.restore(); }
      R.outlineText = false;
    }
    $('btn-pause').classList.toggle('hidden', state !== 'rain' || !game || game.ended || countT > 0);
    if (state === 'ciudad') { view.update(dt); ctx.setTransform(R.PX, 0, 0, R.PX, 0, 0); ctx.imageSmoothingEnabled = false; view.draw(ctx); refreshCity(); refreshMachine(); }
    if (state === 'final' && ending) ending(dt);
    if (state === 'taller') updateTaller(now / 1000);
    if (state === 'gesture') updateGesture(dt);
    updateMusic();
    if (cycleT >= 0) cycleT += dt;
    uiT += dt;
    if (uiT > 0.25) { uiT = 0; if (!save.map && order.work() + (armsOpen() ? factory.work(order) : 0)) persist(); if (state !== 'rain') refreshMissions(); const n = workshop.jobs(); $('badge').textContent = n ? n : ''; }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  sizeCanvas();
  resize();
  if (!game) startDemo();
  refreshStock();
  refreshTest();
  refreshPiece();
  refreshCycles();
  refreshMissions();
  requestAnimationFrame(frame);

  // botón o gesto «atrás» del móvil (lo llama la app). Devuelve false si no hay adónde volver: la app se cierra.
  // En plena lluvia pone la pausa, y otra vez «atrás» la quita
  R.back = () => {
    if (state === 'title') return false;
    if (state === 'gesture') $('g-close').click();
    else if (state === 'novedades') $('n-ok').click();
    else if (state === 'ciudad' && view.sel) { view.sel = view.moving = null; refreshCity(); }
    else if (state === 'pausa') resume();
    else if (state === 'rain') pause();
    else showTitle();
    return true;
  };

  // acceso para pruebas automáticas
  R._debug = { get game() { return game; }, get state() { return state; }, get workshop() { return workshop; }, get save() { return save; }, get city() { return city; }, get factory() { return factory; }, get plant() { return plant; }, get order() { return order; }, get view() { return view; }, get story() { return story; }, travel, startRain, showTaller, showCity };
})();
