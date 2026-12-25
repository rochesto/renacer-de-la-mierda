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
  const ALL_MATS = R.MATS.concat(R.PRODUCTS, 'chispa', Object.keys(R.ALLOYS));
  function fixSave() {
    if (!save.robot || typeof save.robot !== 'object') save.robot = {};
    for (const m of ALL_MATS) if (typeof save.stock[m] !== 'number') save.stock[m] = 0; }
  fixSave();
  // la mesa de fusiones convierte las partidas de antes: se guarda una copia de cómo estaban
  if (save.runs && !(save.mix && save.mix.found)) try { localStorage.setItem(SAVE_KEY + '.antes', localStorage.getItem(SAVE_KEY)); } catch (e) { /* sin almacenamiento */ }
  let fusion = new R.Fusion(save); // antes que lo demás: dice qué está descubierto
  let workshop = new R.Workshop(save);
  let city = new R.City(save);
  let plant = new R.Plant(save, city);
  let story = new R.Story(save, city);
  const track = () => { workshop.onMade = (k, v) => story.add(k, v); fusion.onMade = workshop.onMade; if (plant) plant.onMade = workshop.onMade; };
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

  // un material no se enseña hasta conocerlo: lo que cae, al llegar a su ciudad; lo demás, al descubrirlo
  const shown = (m) => fusion.has(m);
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
    city = new R.City(save); plant = new R.Plant(save, city); story = new R.Story(save, city); track();
    justDone = []; missionKey = ''; stockKey = ''; clearTable();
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
      upgrades: activeUpgrades(), control: control(), mode: mode(), tips: save.tips || (save.tips = {}), piece: control() === 'tiro' ? fusion.piece : null,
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
    const used = game.piece; fusion.spend(used);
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
    turn.machines = save.map ? [] : opened(R.MACHINES.filter((m) => m.pop)); turn.services = opened(Object.entries(R.BUILDINGS).filter(([id]) => city.offers(id)).map(([, b]) => b));
    turn.mood = city.happy !== wasHappy ? (city.happy ? 'up' : 'down') : '';
    persist();
    showCityReport(turn, res.town);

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
    $('res-stats').innerHTML = (used ? `Pieza gastada: <b>${R.PIECES[used].name}</b>${fusion.d.on === used ? ` (te quedan ${fusion.count(used)})` : ''}<br>` : '') +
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
      let secret = 0, any = 0; // lo que se podría construir aquí, pero falta descubrirlo en la mesa
      for (const [type, d] of Object.entries(R.BUILDINGS)) {
        if (!city.offers(type) || !!d.pier !== !!sea || city.full(type)) continue; // en el mar solo caben muelles
        if (!city.known(type)) { secret++; continue; }
        any++;
        const open = city.unlocked(type);
        const el = document.createElement('button');
        el.innerHTML = `<canvas width="56" height="64"></canvas><b>${d.short}</b><span class="cost">${open ? costHtml(city.cost(type)) : `Con ${d.pop} humanos`}</span>`;
        el.title = d.desc;
        el.disabled = !open || !city.canPay(city.cost(type));
        if (save.map && open) {
          const [good, bad] = plant.preview(type, sel.c, sel.r);
          el.lastChild.insertAdjacentHTML('beforeend', good.map((g) => `<i class="good">${g}</i>`).join('') + bad.map((g) => `<i class="bad">${g}</i>`).join(''));
        }
        R.drawBuildingIcon(el.querySelector('canvas').getContext('2d'), type, lookNow());
        el.addEventListener('click', act(() => city.build(type, sel.c, sel.r), 'thud'));
        (d.machine ? grids[0] : save.map && !d.special ? grids[1] : grids[grids.length - 1]).appendChild(el);
      }
      for (const g of grids) if (!g.children.length) { if (save.map) g.previousSibling.remove(); g.remove(); }
      if (secret) {
        box.insertAdjacentHTML('beforeend', `<div class="small">${any ? '' : `<b>Aún no sabes construir nada${sea ? ' sobre el mar' : ' aquí'}.</b> `}${secret > 1 ? `Quedan ${secret} por descubrir` : 'Queda 1 por descubrir'} en la mesa de fusiones.</div><div class="actions"><button class="mini">Ir a la mesa</button></div>`);
        box.lastChild.firstChild.addEventListener('click', () => showTaller('mesa'));
      }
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
      box.innerHTML = '<div><b>Toca una casilla</b> para construir, reparar o quitar.</div>' +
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
  $('btn-taller').addEventListener('click', () => showTaller());
  $('btn-to-taller').addEventListener('click', () => showTaller());
  $('t-rain').addEventListener('click', startRain);
  $('t-menu').addEventListener('click', showTitle);
  for (const id of ['btn-ciudad', 'btn-to-ciudad', 't-ciudad']) $(id).addEventListener('click', showCity);
  $('c-rain').addEventListener('click', startRain);
  $('c-news').addEventListener('click', () => showNews(showCity));
  $('c-taller').addEventListener('click', () => showTaller());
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
    save = s; fixSave(); fusion = new R.Fusion(save); workshop = new R.Workshop(save); city = new R.City(save); plant = new R.Plant(save, city);
    clearTable(); tab = 'mesa';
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
    s.at = id; s.cities = {}; s.story = { step: 0, made: {} }; s.robot = {}; s.mix = { found: n ? R.treeOf(ids.slice(0, n)) : [] };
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
    if (n) { Object.assign(s.stock, { armado: 4, grava: 60 }); s.mix = { found: R.treeOf(Object.keys(s.cities), true) }; }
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


  // ---------- taller: tres pestañas (con la fábrica en la ciudad, las máquinas no están aquí) ----------
  const TABS = ['mesa', 'maquinas', 'robot'];
  let tab = 'mesa';
  function openTab(id) {
    tab = save.map && id === 'maquinas' ? 'mesa' : id;
    for (const t of TABS) { $('p-' + t).classList.toggle('hidden', t !== tab); $('tab-' + t).setAttribute('aria-selected', t === tab); }
  }
  $('t-tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { openTab(b.dataset.tab); R.audio.init(); R.audio.play('catch'); refreshTaller(); } });
  const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  // ---------- máquinas ----------
  const cards = {};
  let lockKey = '';
  const lockState = () => R.MACHINES.map((m) => +R.machineLocked(m, save)).join('');
  function buildTaller() {
    lockKey = lockState();
    const box = $('t-machines');
    box.innerHTML = '';
    for (const k in cards) delete cards[k];
    for (const m of R.MACHINES) {
      if (R.machineLocked(m, save)) continue;
      const el = document.createElement('div');
      el.className = 'mach';
      el.innerHTML = '<canvas width="80" height="80"></canvas><div class="mi"><div class="mh"><b></b><span></span></div><div class="m-bar"><s></s></div><div class="small m-why"></div>' +
        `<div class="m-row">Hasta <button data-a="-1" aria-label="Guardar menos">−</button><b></b><button data-a="1" aria-label="Guardar más">+</button>${m.gesture ? '<button data-a="g" class="gest"></button>' : ''}</div></div>`;
      el.querySelector('.mh b').textContent = m.name;
      if (m.gesture) el.querySelector('.gest').textContent = m.gestureName + ' ★';
      el.querySelector('.m-row').addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        R.audio.init();
        if (b.dataset.a === 'g') return openGesture(m);
        if (!workshop.changeLimit(m.id, +b.dataset.a)) return;
        workshop.work(); R.audio.play('catch'); persist(); refreshTaller();
      });
      box.appendChild(el);
      const [less, more, gest] = el.querySelectorAll('.m-row button');
      cards[m.id] = { el, cv: el.querySelector('canvas').getContext('2d'), recipe: el.querySelector('.mh span'), bar: el.querySelector('.m-bar s'), why: el.querySelector('.m-why'), limit: el.querySelector('.m-row b'), less, more, gest };
    }
    const wait = R.MACHINES.filter((m) => m.pop && R.savePop(save) < m.pop);
    $('t-locked').innerHTML = (Object.keys(cards).length ? '' : '<p>Aún no hay máquinas. Descubre algo en la mesa y se pondrá en marcha la que lo fabrica.</p>') +
      wait.map((m) => `<p><b>${m.name}.</b> ${m.locked} Con ${m.pop} humanos.</p>`).join('');
  }
  function refreshMachines() {
    for (const m of R.MACHINES) {
      const c = cards[m.id]; if (!c) continue;
      const j = workshop.job(m.id), lim = workshop.limit(m.id), w = j ? '' : workshop.block(m);
      put(c.recipe, `${R.recipeText({ in: m.in, out: R.machineOut(m, save) })} · ${Math.round(m.time / (workshop.speed || 1))}\u00a0s`);
      c.bar.style.width = j ? Math.min(100, (j.t / m.time) * 100) + '%' : '0';
      put(c.why, j ? 'Trabajando.' : w === 'parada' ? 'Parada.' : w === 'tope' ? `En pausa: ya tienes ${lim}.` : w ? `Espera más ${matLabel(w, 2)}${save.stock[w] ? `: guarda ${workshop.spare(w)} para otras cosas` : ''}.` : '');
      put(c.limit, !lim ? 'parada' : lim === 999 ? 'sin límite' : `${lim}`);
      c.less.disabled = !lim; c.more.disabled = lim === 999;
      if (c.gest) c.gest.disabled = !workshop.canGesture(m);
    }
  }

  // ---------- mesa de fusiones ----------
  const SHELVES = [['base', 'Cae en la lluvia'], ['medio', 'Siguen reaccionando'], ['robot', 'Finales para el robot'], ['ciudad', 'Finales para la ciudad']];
  let fA = null, fB = null, fOut = null, fNew = null, fBusy = false, fSay = null, fKey = '';
  const fLow = (id) => R.elName(id).toLowerCase();
  const fFrom = (id) => `${R.elName(R.TREE[id].mix[0])} + ${fLow(R.TREE[id].mix[1])}`;
  const short = (n) => (n.length > 10 ? n.slice(0, 8) + '.' : n); // en la ficha caben diez letras
  const elUrls = {};
  function elIcon(id) {
    if (R.TREE[id].t !== 'ciudad') return R.matIcon(id);
    const k = id + Math.round(lookNow() * 10);
    if (!elUrls[k]) { const cv = document.createElement('canvas'); cv.width = 56; cv.height = 64; R.drawBuildingIcon(cv.getContext('2d'), id, lookNow()); elUrls[k] = cv.toDataURL(); }
    return `<img src="${elUrls[k]}" alt="">`;
  }
  // acts: botones bajo el texto, [qué hace, elemento, texto]
  function tableSay(title, cls, lines, acts) { fSay = { title, cls, lines: lines.filter(Boolean), acts: acts || [] }; fKey = ''; }
  function clearTable() {
    fA = fB = fOut = null; fKey = '';
    const m = story && story.mission;
    tableSay('Toca dos elementos', '', [m && m.el && !fusion.has(m.el) ? m.text + '.' : 'Si reaccionan, sale uno nuevo, que también reacciona. Puedes tocar dos veces el mismo.']);
  }
  const maker = (id) => R.MACHINES.find((m) => m.opens === id && !m.pop);
  function actsOf(id) {
    const t = R.TREE[id].t, acts = [];
    if (t === 'ciudad') acts.push(['city', id, 'Ir a la ciudad']);
    if (t === 'robot' && fusion.count(id)) acts.push(['mount', id, fusion.d.on === id ? 'Quitar' : 'Montar']);
    if (fusion.byHand(id)) acts.push(['make', id, `Hacer ${t === 'robot' || /a$/.test(R.elName(id)) ? 'otra' : 'otro'} (${fFrom(id).toLowerCase()})`]);
    return acts;
  }
  function whatFor(id) {
    const t = R.TREE[id].t, m = maker(id);
    if (t === 'robot') return fusion.d.on === id ? 'El robot la lleva puesta.' : 'Pieza para el robot: dura una lluvia.';
    if (t === 'ciudad') return 'Ya se puede construir.';
    if (m) return save.map ? `Lo hace la máquina «${m.name}», que se construye en la ciudad.` : `La máquina «${m.name}» lo hace sola.`;
    return id === 'oxigeno' ? 'Ahora el fusor de hielo también lo guarda.' : '';
  }
  function leftText(id) {
    const n = fusion.open(id).length;
    return n ? `Le queda${n > 1 ? 'n' : ''} ${n} ${n > 1 ? 'reacciones' : 'reacción'} con lo que conoces.` : 'Con lo que conoces, no reacciona más.';
  }
  const tale = (id) => (R.TREE[id].t === 'base' ? 'Cae en la lluvia.' : fusion.byHand(id) ? R.elText(id) : `${fFrom(id)}. ${R.elText(id)}`);
  function about(id) {
    const t = R.TREE[id].t;
    tableSay(R.elName(id), t, [tale(id), whatFor(id), fusion.isFinal(id) ? '' : leftText(id)], actsOf(id));
  }
  const animate = (cls) => { const j = $('f-play'); j.classList.remove('join', 'bump', 'fresh'); void j.offsetWidth; if (cls) j.classList.add(cls); };
  const pauseFor = (ms) => new Promise((done) => setTimeout(done, ms));
  // cuando algo sale: qué es, y qué se puede hacer ahora con ello
  function tell(res) {
    const id = res.id, t = R.TREE[id].t, n = fusion.open(id).length;
    tableSay((res.fresh ? '¡Nuevo! ' : '+1 ') + R.elName(id), t, [tale(id), res.fresh && !fusion.missing.length ? 'Y con esto lo has descubierto todo, por ahora.' : whatFor(id), fusion.isFinal(id) ? '' : res.fresh && n ? `Y también reacciona: ${n > 1 ? `${n} fusiones nuevas` : '1 fusión nueva'}.` : leftText(id)], actsOf(id));
  }
  function missing(id) {
    const m = maker(id);
    R.audio.play('thud');
    tableSay(`Te falta ${fLow(id)}`, 'bad', [R.TREE[id].t === 'base' ? 'Cae en la lluvia.' : m ? `Lo hace la máquina «${m.name}».` : `Se hace aquí: ${fFrom(id).toLowerCase()}.`], m || R.TREE[id].t === 'base' ? [] : actsOf(id));
  }
  async function pick(id) {
    if (fBusy) return;
    R.audio.init();
    if (fOut) fA = fB = fOut = null;
    if (fusion.isFinal(id)) { fA = null; about(id); R.audio.play('shield'); return refreshTaller(); }
    if (!fA) { fA = id; about(id); R.audio.play('catch'); return refreshTaller(); }
    const a = fA, r = fusion.result(a, id), known = r && fusion.has(r), lack = fusion.lacks(a, id);
    if (known && !fusion.byHand(r)) { fA = null; about(r); R.audio.play('shield'); return refreshTaller(); }
    if (!r && fusion.tried(a, id)) { tableSay('No reaccionan', 'bad', ['Esto ya lo probaste.', `${R.elName(a)}: ${leftText(a).toLowerCase()}`]); R.audio.play('thud'); return refreshTaller(); }
    if (lack) { missing(lack); return refreshTaller(); }
    fB = id; fKey = ''; refreshTable(); fBusy = true;
    // se paga y se guarda ya; lo que se ve después es solo la animación
    const mine = fusion, res = fusion.fuse(a, id);
    persist(); animate('join'); R.audio.play('catch');
    await pauseFor(330);
    if (mine === fusion && !res.ok) {
      animate('bump'); R.audio.play('thud');
      tableSay('No reaccionan', 'bad', [`${R.elName(a)} y ${fLow(id)} no hacen nada juntos.`, `${R.elName(a)}: ${leftText(a).toLowerCase()}`]); paintSay();
      await pauseFor(260);
    }
    fBusy = false; animate('');
    if (mine !== fusion) return;
    if (!res.ok) { fB = null; if (!fusion.open(a).length) fA = null; fKey = ''; return refreshTaller(); }
    fA = fB = null; fOut = res.id; fNew = res.fresh ? res.id : null; tell(res);
    refreshMissions(); refreshTaller();
    if (res.fresh) animate('fresh');
    R.audio.play(!res.fresh ? 'catch' : fusion.isFinal(res.id) ? 'end' : 'friend');
  }
  function giveHint() {
    if (fBusy) return;
    R.audio.init(); fOut = fB = null;
    const h = fusion.hint(fA, story.mission && story.mission.el);
    if (!h) tableSay('Todo descubierto', '', ['No queda nada por descubrir con lo que conoces. En otra ciudad caerán materiales nuevos.']);
    else {
      const t = R.TREE[h.id].t;
      fA = h.a;
      tableSay(`${R.elName(h.a)} + …`, '', [h.a === h.b ? 'Júntalo consigo mismo.' : `Le falta ${R.TREE[h.b].t === 'base' ? 'algo que cae en la lluvia' : 'algo que has descubierto'}. Empieza por «${R.elName(h.b)[0]}».`,
        t === 'robot' ? 'Saldrá un final para el robot.' : t === 'ciudad' ? 'Saldrá un edificio.' : 'Saldrá algo que sigue reaccionando.']);
    }
    R.audio.play('shield'); refreshTaller();
  }
  function paintSay() {
    const s = fSay;
    $('f-say').innerHTML = `<b class="${s.cls}">${s.title}</b>` + s.lines.map((l) => `<span>${l}</span>`).join('') + (s.acts.length ? `<div class="mb">${s.acts.map(([a, id, text]) => `<button data-act="${a}" data-id="${id}">${text}</button>`).join('')}</div>` : '');
  }
  function refreshTable() {
    if (fBusy) return;
    const k = JSON.stringify([fA, fB, fOut, fusion.d.found.length, fusion.d.tried.length, save.at, !!save.map, Object.keys(save.cities).length, Math.round(lookNow() * 10)]);
    if (k !== fKey) {
      fKey = k;
      for (const [slot, id] of [['f-a', fA], ['f-b', fB]]) { $(slot).innerHTML = id ? R.matIcon(id) : ''; $(slot).classList.toggle('full', !!id); $(slot).style.visibility = fOut ? 'hidden' : ''; }
      $('f-plus').style.visibility = fOut ? 'hidden' : '';
      $('f-out').className = fOut ? R.TREE[fOut].t : 'hidden'; $('f-out').innerHTML = fOut ? elIcon(fOut) : '';
      paintSay();
      const goals = fusion.goals;
      $('f-count').textContent = `${goals.filter((id) => fusion.has(id)).length} de ${goals.length}`;
      $('f-shelves').innerHTML = SHELVES.map(([t, name]) => {
        const list = fusion.list(t), got = t === 'base' ? list : fusion.d.found.filter((id) => R.TREE[id].t === t);
        return `<h3 class="${t}">${name}${t === 'base' ? '' : `<i>${got.length} de ${list.length}</i>`}</h3><div class="shelf">` + got.map((id) => {
          const final = fusion.isFinal(id), n = final ? 0 : fusion.open(id).length, dead = fA && !final && !fusion.result(fA, id) && fusion.tried(fA, id);
          return `<button class="el ${t}${n ? ' live' : final ? '' : ' spent'}${dead ? ' dead' : ''}${id === fA ? ' on' : ''}${id === fNew ? ' born' : ''}" data-id="${id}" aria-label="${R.elName(id)}${n ? ', aún reacciona' : ''}">${t === 'ciudad' ? '' : '<s></s>'}${elIcon(id)}${short(R.elName(id))}</button>`;
        }).join('') + `<div class="el empty ${t}" aria-label="Por descubrir">?</div>`.repeat(Math.max(0, list.length - got.length)) + '</div>';
      }).join('');
      fNew = null;
    }
    // las cantidades van aparte: si se rehicieran los botones mientras las máquinas trabajan, se perderían toques
    for (const el of $('f-shelves').querySelectorAll('.el s')) {
      const id = el.parentNode.dataset.id, n = R.PIECES[id] ? fusion.count(id) : save.stock[id];
      put(el, String(n)); el.parentNode.classList.toggle('none', !n);
    }
    for (const b of $('f-say').querySelectorAll('[data-act=make]')) b.disabled = !fusion.canPay(...R.TREE[b.dataset.id].mix);
  }
  $('f-shelves').addEventListener('click', (e) => { const b = e.target.closest('button.el'); if (b) pick(b.dataset.id); });
  $('f-a').addEventListener('click', () => { if (fBusy || !fA) return; clearTable(); refreshTaller(); });
  $('f-hint').addEventListener('click', giveHint);
  function pieceAct(act, id) {
    R.audio.init();
    if (act === 'city') return showCity();
    if (act === 'mount') { fusion.mount(id); R.audio.play('catch'); } else if (act === 'bait') { nextBait(); R.audio.play('catch'); }
    else if (act === 'make') { const res = fusion.make(id); if (!res) return; R.audio.play('catch'); if (tab === 'mesa') { fA = null; fOut = id; tell(res); } }
    if (act === 'mount' && tab === 'mesa') about(id);
    persist(); refreshMissions(); fKey = ''; refreshTaller();
  }
  for (const id of ['f-say', 't-pieces']) $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !fBusy) pieceAct(b.dataset.act, b.dataset.id); });

  // ---------- piezas del robot ----------
  let pieceKey = '';
  function refreshPieces() {
    const d = fusion.d, baits = R.baitMats(city.def);
    if (!baits.includes(d.bait)) d.bait = baits[0];
    const k = JSON.stringify([fusion.pieces, d.have, d.on, d.bait]);
    if (k !== pieceKey) {
      pieceKey = k;
      $('t-pieces').innerHTML = fusion.pieces.map((id) => {
        const p = R.PIECES[id], on = d.on === id, n = fusion.count(id);
        return `<div class="piece${on ? ' on' : ''}">${R.matIcon(id)}<div><b>${p.name}</b> · tienes ${n}<br>${p.desc}<div class="mb">` +
          (n ? `<button data-act="mount" data-id="${id}">${on ? 'Quitar' : 'Montar'}</button>` : '') + `<button data-act="make" data-id="${id}">Hacer otra (${fFrom(id).toLowerCase()})</button>` +
          (p.bait ? `<button data-act="bait" data-id="${id}">Atrae: ${matLabel(d.bait, 2)}</button>` : '') + '</div></div></div>';
      }).join('') || '<p class="small">Aún no tienes ninguna. Son los finales dorados de la mesa de fusiones.</p>';
    }
    for (const b of $('t-pieces').querySelectorAll('[data-act=make]')) b.disabled = !fusion.canPay(...R.TREE[b.dataset.id].mix);
  }
  function nextBait() { const l = R.baitMats(city.def); fusion.d.bait = l[(l.indexOf(fusion.d.bait) + 1) % l.length]; }
  // en el menú: qué pieza lleva el robot; cada toque pasa a la siguiente
  function refreshPiece() {
    const have = fusion.pieces.filter((id) => fusion.count(id)), p = fusion.piece;
    $('btn-piece').classList.toggle('hidden', !have.length || control() !== 'tiro');
    $('btn-piece').textContent = 'Pieza: ' + (p ? R.PIECES[p.id].name + (p.id === 'baliza' ? ` (${matLabel(p.bait, 2)})` : '') : 'ninguna');
  }
  $('btn-piece').addEventListener('click', () => {
    const l = [null, ...fusion.pieces.filter((id) => fusion.count(id))];
    fusion.d.on = l[(l.indexOf(fusion.d.on) + 1) % l.length]; persist(); refreshPiece();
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
    if (tab === 'mesa') return refreshTable();
    if (tab === 'robot') { refreshRobot(); return refreshPieces(); }
    if (lockKey !== lockState()) buildTaller();
    const list = ALL_MATS.filter((m) => shown(m) && (R.MATS.includes(m) || R.PRODUCTS.includes(m))), key = list.map((m) => m + save.stock[m]).join(',');
    if (key !== stockKey) {
      stockKey = key;
      $('t-stock').innerHTML = list.map((m) => `<div class="${R.PRODUCTS.includes(m) ? 'prod' : ''}">${R.matIcon(m)}<span>${R.MAT_INFO[m].short || R.MAT_INFO[m].name}</span><b>${save.stock[m]}</b></div>`).join('');
    }
    refreshMachines();
  }

  const sceneCtx = $('t-scene').getContext('2d');
  function updateTaller(t) {
    const look = lookNow(), busy = save.map ? plant.list.some((b) => b.on) : workshop.jobs() > 0;
    if (tab === 'maquinas') for (const m of R.MACHINES) {
      const c = cards[m.id]; if (!c) continue;
      const j = workshop.job(m.id);
      R.drawMachine(c.cv, m.id, t, !!j, workshop.flash[m.id] || 0, false, look, j ? j.t / m.time : 0);
    }
    R.drawRoom(sceneCtx, t, look, save.at, busy || fBusy);
    workshop.takeProduced(); // lo que se hace a la vista no sale en el aviso
    refreshTaller();
  }

  function showTaller(where) {
    R.audio.init();
    if (finalPending()) return showFinal();
    state = 'taller';
    R.setPaint(gifts()); R.setLook(lookNow()); // el robot de la sala
    buildTaller();
    $('taller').classList.toggle('map', !!save.map);
    const p = (save.map ? plant : workshop).takeProduced(), note = save.workshop.note;
    const items = Object.entries(p).filter(([, v]) => v > 0).map(([k, v]) => `+${v} ${matLabel(k, v)}`);
    const news = $('t-news');
    news.classList.toggle('hidden', !items.length && !note);
    news.textContent = note ? 'El taller ha cambiado. En la mesa juntas dos elementos y descubres otros, piezas para el robot y edificios. Lo que ya sabías hacer sigue descubierto. Las máquinas ahora trabajan solas.' + (note.back ? ` Los brazos ya no hacen falta: te devolvemos ${note.back} bloques.` : '')
      : items.length ? 'Mientras no mirabas, las máquinas hicieron: ' + items.join(', ') + '.' : '';
    if (note) { delete save.workshop.note; persist(); }
    if (!fBusy) clearTable();
    openTab(where || tab);
    showOnly('taller');
    refreshTaller();
    $('taller').scrollTop = 0;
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
    if (uiT > 0.25) { uiT = 0; if (!save.map && workshop.work()) persist(); if (state !== 'rain') refreshMissions(); const n = state === 'rain' ? 0 : fusion.ready; $('badge').textContent = n ? n : ''; }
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
  R._debug = { get game() { return game; }, get state() { return state; }, get workshop() { return workshop; }, get save() { return save; }, get city() { return city; }, get plant() { return plant; }, get fusion() { return fusion; }, get view() { return view; }, get story() { return story; }, travel, startRain, showTaller, showCity, useSave };
})();
