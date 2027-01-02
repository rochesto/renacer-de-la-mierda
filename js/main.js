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
    return { stock, runs: 0, records: {}, history: [], settings: { atm: 0, upgrades: {}, muted: false } };
  }
  let save, mine = null; // mine: tu partida, apartada mientras juegas una de prueba
  try { save = Object.assign(freshSave(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { save = freshSave(); }
  function persist() { try { localStorage.setItem(mine ? TEST_KEY : SAVE_KEY, JSON.stringify(save));
      if (mine) localStorage.setItem(SAVE_KEY, JSON.stringify(mine)); // los ajustes son comunes a las dos
    } catch (e) { /* sin almacenamiento */ } }
  const ALL_MATS = R.MATS.concat(R.PRODUCTS, 'chispa', Object.keys(R.ALLOYS));
  function fixSave() {
    if (!save.robot || typeof save.robot !== 'object') save.robot = {};
    for (const m of ALL_MATS) if (typeof save.stock[m] !== 'number') save.stock[m] = 0;
    // una ciudad que empieza de cero estrena mapa (js/mapa.js); las empezadas conservan el suyo
    if (!save.city || (!save.runs && !save.city.seed && !(save.city.buildings || []).length)) save.city = Object.assign({}, save.city, { seed: R.newSeed(R.CITIES[save.at] ? save.at : 'piedra') });
    R.migrate(save); R.tale.fix(save); }
  // las partidas de antes se convierten: se guarda una copia de cómo estaban
  if (save.runs && save.map !== 8) try { localStorage.setItem(SAVE_KEY + (save.map === 7 ? '.reglas' : save.map === 6 ? '.energia' : save.map === 5 ? '.conectadas' : save.map === 4 ? '.casa' : save.map === 3 ? '.manzanas' : save.map === 2 ? '.vetas' : '.taller'), localStorage.getItem(SAVE_KEY)); } catch (e) { /* sin almacenamiento */ }
  fixSave();
  let fusion = new R.Fusion(save); // antes que lo demás: dice qué está descubierto
  let city = new R.City(save);
  let plant = new R.Plant(save, city);
  let story = new R.Story(save, city);
  const track = () => { fusion.onMade = plant.onMade = (k, v) => story.add(k, v); };
  track();
  // el diario y los vecinos de la ciudad en la que se está. save.diary: ya se sabe que existen
  const meet = () => { R.fixId(save.city); R.fixOwn(save.city); R.diary.open(city); if (!save.runs) save.diary = true; };
  meet(); if (save.runs) persist();
  // la atmósfera sale de la ciudad; el Laboratorio puede sumar un extra para probar
  const totalAtm = () => Math.min(100, city.atm + save.settings.atm) / 100;

  // El aspecto va del óxido (0) al mundo limpio (1) con las misiones de la ciudad o con su
  // atmósfera, lo que vaya por delante. El Laboratorio puede fijarlo para verlo.
  function lookNow() {
    if (state === 'visita') return guest.look;
    if (save.settings.look >= 0) return save.settings.look / 100;
    return Math.max(totalAtm(), Math.min(1, story.d.step / story.missions.length));
  }

  // la lluvia se juega con el tirachinas ('tiro'); el Laboratorio permite volver al escudo original
  const control = () => (save.settings.control === 'escudo' ? 'escudo' : 'tiro');

  // dificultad: se elige en el menú y se puede cambiar entre lluvias sin perder nada
  const mode = () => (R.MODES[save.settings.mode] ? save.settings.mode : 'normal');

  // ---------- récords (js/score.js) ----------
  // uno por ciudad y dificultad. Con las ayudas del Laboratorio se juega y se puntúa, pero no cuenta
  const labHelp = () => save.settings.atm > 0 || Object.keys(R.UPGRADES).some((k) => save.settings.upgrades[k] && !save.robot[k]);
  const points = (n) => n.toLocaleString('es');
  // el brazo que lleva el robot (js/robot.js); con el escudo original no hay
  const armUsed = () => (control() === 'tiro' ? R.armOf(save) : 'tiro');
  function refreshRecord() {
    const arm = armUsed(), now = R.record(save, city.id, mode(), arm), modes = Object.keys(R.MODES);
    const rows = Object.keys(R.CITIES).map((id) => [id, modes.map((m) => R.record(save, id, m, arm))]).filter(([, l]) => l.some((r) => r.pts));
    $('recs').classList.toggle('hidden', !rows.length);
    $('recs-arm').classList.toggle('hidden', R.armsOf(save).length < 2); $('recs-arm').textContent = `Con ${R.ARMS[arm].the}. Cada brazo tiene los suyos.`;
    $('recs-now').textContent = now.pts ? `Récord: ${points(now.pts)} · combo x${now.combo}` : 'Récords';
    $('recs-all').innerHTML = `<tr><th></th>${modes.map((m) => `<th>${R.MODES[m].name}</th>`).join('')}</tr>` +
      rows.map(([id, l]) => `<tr><th>${R.CITIES[id].short}</th>${l.map((r) => `<td>${r.pts ? `${points(r.pts)}<br>x${r.combo}` : '—'}</td>`).join('')}</tr>`).join('');
  }
  // los puntos de la lluvia que acaba de terminar; won dice qué récords se han batido
  function showScore(res, won) {
    const e = res.score && res.score.total ? res.score : null, where = `${city.def.short}, ${R.MODES[mode()].name}${R.armsOf(save).length > 1 ? ', con ' + R.ARMS[armUsed()].the : ''}`;
    $('res-score').classList.toggle('hidden', !e);
    if (!e) return;
    const best = won && won.pts && won.was.pts, bestCombo = won && won.combo && won.was.combo;
    const extra = [[e.full, 'Bodega llena antes de tiempo'], [e.safe, 'Sin recibir golpes'], [e.saved, `Material a salvo (${Math.round(e.kept * 100)}%)`]].filter(([v]) => v);
    $('res-score').innerHTML = `<div class="pts"><b>${points(e.total)}</b> puntos</div>` +
      `<div class="${best ? 'rec' : ''}">${!won ? 'Con las ayudas del Laboratorio no cuenta para el récord' : best ? `¡Nuevo récord! Antes: ${points(won.was.pts)}` : won.was.pts ? `Récord en ${where}: ${points(won.was.pts)}` : `Tu primera marca en ${where}`}</div>` +
      `<div class="${bestCombo ? 'rec' : ''}">Mejor combo x${res.combo}${bestCombo ? ` · ¡Récord! Antes: x${won.was.combo}` : won && won.was.combo ? ` · Récord x${won.was.combo}` : ''}</div>` +
      `<table><tr><td>Tus tiros${e.air >= 1.05 ? ` (×${e.air.toFixed(1).replace('.', ',')} por la atmósfera)` : ''}</td><td>${points(e.shots)}</td></tr>` +
      extra.map(([v, t]) => `<tr><td>${t}</td><td>+${points(v)}</td></tr>`).join('') + '</table>';
  }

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
      if (state === 'visita') openVisit();
      if (state !== 'rain') startDemo();
    }
  }

  // ---------- estado ----------
  let state = 'title';
  const onMap = () => state === 'ciudad' || state === 'visita'; // el mapa de una ciudad, la tuya o la de otra persona
  let game = null;
  const SCREENS = ['title', 'results', 'taller', 'gesture', 'ciudad', 'final', 'novedades', 'pausa', 'logros', 'trial', 'datos', 'album', 'nombre', 'humano', 'pelicula', 'visita', 'cuento', 'historia', 'ajustes', 'prep'];
  // mejoras del robot: las compradas y, para probar, las del Laboratorio
  function activeUpgrades() {
    const out = {};
    for (const k in R.UPGRADES) if (save.robot[k] || save.settings.upgrades[k]) out[k] = true;
    return out;
  }
  // lo que los humanos han pintado en el robot: un regalo por cada ciudad terminada
  function gifts() {
    if (state === 'visita') return guest.gifts;
    return Object.keys(R.CITIES).filter((id) => { const s = id === save.at ? save.story : (save.cities[id] || {}).story; return s && s.seen; });
  }
  function showOnly(id) { R.applyTheme(app, lookNow()); for (const sc of SCREENS) $(sc).classList.toggle('hidden', sc !== id); }

  // en la portada, el suelo de la escena sube hasta quedar justo encima de los botones
  let rise = 0;
  const crowd = new R.Crowd(); // la gente de la portada
  function startDemo() {
    R.setPaint(gifts());
    R.applyTheme(app, lookNow());
    const z = rainZoom();
    if (!onMap()) sizeCanvas(z); // la ciudad usa este mismo lienzo sin alejar
    rise = state === 'prep' ? rise : state === 'title' && app.clientWidth ? dockRise(z) : 0;
    if (state === 'title') crowd.set(R.coverFolk(save), Math.round(W * z));
    game = new R.Rain(Math.round(W * z), Math.round(H * z), { demo: true, crowd, rise, zoom: z, control: control(), mode: mode(), atm: totalAtm(), look: lookNow(), upgrades: {}, city });
    game.time = 0;
  }

  // un material no se enseña hasta conocerlo: lo que cae, al llegar a su ciudad; lo demás, al descubrirlo
  const shown = (m) => fusion.has(m);
  // se puede ir a una ciudad ya visitada, o a la siguiente si esta está terminada
  const canTravel = (id) => id !== save.at && (R.cityVisited(save, id) || (!R.WEB && R.CITIES[id].after === save.at && story.finished)); // en la web solo está la de piedra
  function travel(id) {
    if (!canTravel(id)) return;
    plant.leave(); // el tren de esta ciudad sale al irte
    save.cities[save.at] = { city: save.city, story: save.story };
    const to = save.cities[id] || {};
    delete save.cities[id];
    save.at = id;
    save.city = to.city || { seed: R.newSeed(id) };
    save.story = to.story || { step: 0, made: {} };
    city = new R.City(save); plant = new R.Plant(save, city); story = new R.Story(save, city); track(); meet();
    justDone = []; missionKey = ''; feats = []; hideFeat(); clearTable();
    persist(); refreshMissions();
    R.audio.play('burst');
    showCity();
  }

  // ---------- misiones ----------
  const WHERE = { lluvia: 'Lluvia', taller: 'Taller', ciudad: 'Ciudad' };
  let missionKey = '', justDone = [], wonT = 0;
  // las misiones de la primera casa llevan un tutorial guiado
  const inLesson = () => city.id === 'piedra' && !!story.mission && ['f-bloque', 'f-acero', 'casa', 'm-luz'].includes(story.mission.id);
  // el rótulo de misión completa. Espera a que acabe el tutorial y no sale en mitad de la lluvia; varias a la vez van juntas
  let feats = [], featT = 0;
  function showFeat() {
    if (!(feats.length || wins.length) || ['rain', 'logros', 'album', 'nombre', 'humano', 'pelicula', 'visita', 'cuento', 'historia', 'ajustes', 'prep'].includes(state) || !$('logro').classList.contains('hidden') || $('app').classList.contains('guided')) return;
    if (!feats.length) return showWins();
    const l = feats.splice(0), m = story.mission, box = $('logro');
    box.classList.remove('win');
    $('logro-t').textContent = l.length > 1 ? `¡${l.length} misiones completas!` : '¡Misión completa!';
    $('logro-l').innerHTML = l.slice(-3).map((q) => `<div>✓ ${q.text.split(/: |\. /)[0]}</div>`).join('');
    $('logro-n').textContent = m ? `Siguiente: ${m.text}` : '¡Has terminado todas las de esta ciudad!';
    box.classList.remove('hidden');
    clearTimeout(featT); featT = setTimeout(hideFeat, 4200);
  }
  // ---------- logros (js/logros.js) ----------
  // no cuentan en las partidas de prueba. El rótulo es pequeño y sale después del de la misión; varios a la vez van juntos
  let wins = [], winT = 0;
  function checkWins() {
    if (mine) return;
    const old = !save.feats && save.runs > 0, got = R.checkFeats(save, city, plant); // old: partida de antes de que hubiera logros
    if (!got.length) return;
    if (old) wins = [null]; else wins = wins.filter((f) => !got.includes(f)).concat(got);
    persist();
  }
  const starsOf = (f) => { const n = R.featStars(save, f); return `<span class="stars" role="img" aria-label="${n} de ${f.steps.length} estrellas">${'★'.repeat(n)}<i>${'★'.repeat(f.steps.length - n)}</i></span>`; };
  function showWins() {
    const l = wins.splice(0), box = $('logro'), all = R.featTotal(save);
    $('logro-t').textContent = !l[0] ? 'Ahora hay logros' : l.length > 1 ? `¡${l.length} logros!` : '¡Logro!';
    $('logro-l').innerHTML = !l[0] ? `<div>Por lo que ya has hecho tienes ${all.got} de ${all.all} estrellas</div>` : l.slice(0, 3).map((f) => `<div>${starsOf(f)} ${f.name}</div>`).join('') + (l.length > 3 ? `<div>y ${l.length - 3} más</div>` : '');
    $('logro-n').textContent = l[0] && l.length === 1 ? l[0].text(l[0].goals[R.featStars(save, l[0]) - 1]) : 'Míralos en el menú.';
    box.classList.add('win'); box.classList.remove('hidden'); R.audio.play('catch');
    clearTimeout(featT); featT = setTimeout(hideFeat, 3600);
  }
  function showLogros() {
    checkWins(); wins = []; hideFeat(); state = 'logros';
    const n = R.featTotal(save);
    $('l-sum').innerHTML = `<b>★ ${n.got} de ${n.all}</b><br>Una estrella ganada no se pierde.`;
    $('l-list').innerHTML = R.FEATS.map(([name, l]) => `<h3>${name}</h3>` + l.map((f) => {
      const goals = f.goals, k = R.featStars(save, f), end = k === goals.length, goal = goals[Math.min(k, goals.length - 1)], v = Math.min(goal, R.featValue(save, f));
      return `<div class="feat${end ? ' end' : ''}"><div><b>${f.name}</b>${starsOf(f)}</div><p>${f.text(goal)}</p>${end ? '' : `<div class="m-p"><span><s style="width:${(100 * v) / goal}%"></s></span><b>${points(v)}/${points(goal)}</b></div>`}</div>`;
    }).join('')).join('');
    showOnly('logros'); $('logros').scrollTop = 0;
  }
  $('btn-logros').addEventListener('click', () => { R.audio.init(); R.audio.play('shield'); showLogros(); });
  $('l-ok').addEventListener('click', () => { R.audio.play('shield'); showTitle(); });
  function hideFeat() { clearTimeout(featT); $('logro').classList.add('hidden'); }
  function refreshMissions() {
    const got = story.check();
    if (got.length) {
      for (const g of got) measure('mision_hecha', { mision: g.id, numero: story.missions.indexOf(g) + 1, lluvias: save.runs });
      if (got.some((g) => g.id === 'm-luz')) measure('tutorial_fin', { lluvias: save.runs });
      feats.push(...got);
      justDone = got; persist(); R.audio.play('end');
      if (story.finished && !save.story.seen) save.story.runs = save.runs;
    }
    const m = story.mission, later = story.later, skip = story.canSkip(), why = story.why;
    const where = m && WHERE[m.el && !fusion.has(m.el) ? 'taller' : m.where]; // lo primero es descubrirlo en la mesa
    const key = [story.d.step, justDone.map((g) => g.id), m && m.val ? m.val(story) : '', where, skip, why, save.story.later].join('|');
    if (key === missionKey) return;
    if (missionKey.split('|')[0] !== key.split('|')[0]) $('c-mission').classList.remove('open');
    missionKey = key;
    const there = m && (m.el && !fusion.has(m.el) ? 'taller' : m.where), n = m && m.val ? Math.min(m.max, m.val(story)) : 0, GO = { taller: 'Ir al taller', ciudad: 'Ir a la ciudad' };
    // at: en qué pantalla está la tarjeta. Si la misión se hace en la otra, lleva allí
    const html = (at) => !m && !later.length ? '' :
      justDone.map((g) => `<div class="ok">✓ ${g.text}</div>`).join('') +
      (!m ? '' : `<div class="k"><i>★</i><span>Misión ${story.d.step + 1} de ${story.missions.length}</span>${at && there !== at && GO[there] && !inLesson() ? `<button class="mini go" data-go="${there}">${GO[there]}</button>` : `<em>${there === at ? 'Aquí mismo' : 'En ' + { lluvia: 'la lluvia', taller: 'el taller', ciudad: 'la ciudad' }[there]}</em>`}</div><div class="m-t">${m.text}</div>` +
      (m.val ? `<div class="m-p"><span><s style="width:${(100 * n) / m.max}%"></s></span><b>${n}/${m.max}</b></div>` : '') + (why ? `<div class="why">${why}</div>` : '') + (inLesson() ? '<button class="mini teach">Enséñame cómo</button>' : '') + (skip ? '<button class="mini ghost skip">Dejar para luego</button>' : '')) +
      (later.length ? `<details class="later"><summary>Para luego: ${later.length}</summary>${later.map((q) => `<div>${q.text}</div>`).join('')}</details>` : '');
    for (const el of document.querySelectorAll('.mission')) el.innerHTML = html(el.dataset.at);
    for (const k of ['taller', 'ciudad']) $('btn-' + k).classList.toggle('goal', there === k); // en la portada, una estrella en el botón al que lleva la misión
    if (got.length) { const el = $('c-mission'); el.classList.add('won'); clearTimeout(wonT); wonT = setTimeout(() => el.classList.remove('won'), 3500); }
  }

  // el final se enseña una sola vez, al salir de los resultados o del taller
  function finalPending() { return story.finished && !save.story.seen; }
  let ending = null;
  function showFinal() {
    state = 'final';
    save.story.seen = true; R.diary.look(city, save.runs); R.diary.hang(city); persist();
    measure('ciudad_fin', { lluvias: save.story.runs || 0, humanos: city.pop });
    showOnly('final');
    const c = $('f-canvas').getContext('2d');
    const v = new R.CityView(city, W, 300, totalAtm(), lookNow());
    city.updateWalkers(0);
    c.setTransform(R.PX, 0, 0, R.PX, 0, 0);
    c.imageSmoothingEnabled = false;
    v.draw(c);
    ending = R.makeEnding($('f-canvas'), lookNow(), gifts(), save.at, R.folks(city).map((p) => p.look));
    $('f-title').textContent = R.cityName(city).toUpperCase();
    $('f-text').textContent = city.def.ending;
    const next = !R.WEB && city.def.next, prize = R.PRIZES[save.at], what = R.ARMS[prize] || R.SKILLS[prize];
    $('f-prize').classList.toggle('hidden', !prize || control() !== 'tiro');
    if (prize) $('f-prize').innerHTML = `Tu robot ha aprendido algo: <b>${what.name}</b>`;
    $('f-travel').classList.toggle('hidden', !next);
    $('f-end').classList.toggle('hidden', !!city.def.next); $('f-app').classList.toggle('hidden', !R.WEB || !city.def.next);
    if (next) $('f-travel').textContent = 'Viajar: ' + R.CITIES[next].short;
    const combo = Math.max(...Object.keys(R.MODES).map((m) => R.bestRecord(save, city.id, m).combo));
    $('f-stats').textContent = `${save.story.runs || 0} lluvias · ${city.pop} humanos · ${city.atm}% de atmósfera` + (combo ? ` · mejor combo x${combo}` : '');
    R.audio.play('end');
  }

  // ---------- la historia (js/cuento.js) ----------
  // un capítulo sale al ir de una pantalla a otra, nunca en la lluvia ni en el tutorial. Al acabar se sigue adonde se iba
  let reading = null; // { list: los capítulos, i, page, t, next, auto: ha salido solo }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function taleTurn(next) {
    if (inLesson()) return false;
    if (save.tale.hello) { save.tale.hello = false; persist(); showTales(next); return true; } // una partida de antes de que se contara
    const t = R.tale.next(save); if (!t) return false;
    const tell = () => readTales([t], next, true);
    if (t.id === 'p-puerta' && !save.met) showHuman(R.tale.home(save), 0, tell, true); else tell(); // antes de conocer a quien llama, se elige cómo es
    return true;
  }
  function readTales(list, next, auto) { state = 'cuento'; R.taleLoad(save, list[0]); reading = { list, i: 0, page: 0, t: 0, next, auto }; hideFeat(); showOnly('cuento'); tellPage(); }
  function tellPage() {
    const t = reading.list[reading.i], [art, text] = t.pages[reading.page], last = reading.page === t.pages.length - 1, more = last && reading.i < reading.list.length - 1;
    $('q-where').textContent = `${R.CITIES[t.at].short} · Capítulo ${R.TALES.indexOf(t) + 1}`;
    $('q-title').textContent = R.tale.say(save, t.title);
    $('q-text').innerHTML = R.tale.say(save, text).split('\n').map((l) => `<p>${esc(l)}</p>`).join('');
    $('q-dots').innerHTML = t.pages.map((_, i) => `<i${i === reading.page ? ' class="on"' : ''}></i>`).join('');
    $('q-next').textContent = more ? 'Siguiente' : last ? (reading.auto ? 'Continuar' : 'Cerrar') : 'Seguir';
    $('q-skip').textContent = reading.auto ? 'Saltar' : 'Cerrar'; $('q-skip').classList.toggle('hidden', last && !more);
    R.taleDraw($('q-canvas'), save, art, calm.matches ? -1 : reading.t);
    $('q-page').style.animation = 'none'; void $('q-page').offsetWidth; $('q-page').style.animation = '';
    $('cuento').scrollTop = 0; $('q-next').focus({ preventScroll: true });
  }
  function turnPage(n) {
    const t = reading.list[reading.i]; R.audio.play(n > 0 ? 'catch' : 'shield');
    if (t.pages[reading.page + n]) { reading.page += n; return tellPage(); }
    R.tale.read(save, t);
    if (n > 0 && reading.list[reading.i + 1]) { reading.i++; reading.page = 0; persist(); R.taleLoad(save, reading.list[reading.i]); return tellPage(); }
    endTale();
  }
  function endTale() {
    const { list, i, next, auto } = reading;
    if (auto) { R.tale.read(save, list[i]); save.tale.run = save.runs; } // también si se salta: se puede leer luego en el menú
    reading = null; persist(); refreshTales(); next();
  }
  function updateTale(dt) { if (!reading || calm.matches) return; reading.t += dt; R.taleDraw($('q-canvas'), save, reading.list[reading.i].pages[reading.page][0], reading.t); }
  $('q-next').addEventListener('click', () => turnPage(1));
  $('q-canvas').addEventListener('click', () => turnPage(1));
  $('q-skip').addEventListener('click', () => { R.audio.play('shield'); endTale(); });
  function refreshTales() {
    const b = $('btn-historia');
    b.classList.toggle('hidden', !save.tale.seen.length && !save.tale.miss.length); b.classList.toggle('new', R.tale.unread(save).length > 0);
    $('btn-logros').classList.toggle('hidden', !!mine); // en las partidas de prueba no hay logros
  }
  // todos los capítulos, para volver a leerlos. next: adónde se iba, si ha salido sola
  function showTales(next) {
    state = 'historia'; hideFeat();
    const open = R.tale.open(save), unread = R.tale.unread(save), back = () => showTales(next), all = R.tale.list();
    $('h-lore').textContent = next ? 'Esta es la historia de tu partida hasta ahora. Seguirá según avances.' : open.length === all.length ? `Los ${all.length} capítulos.` : `${open.length} de ${all.length} capítulos. Los demás llegan al avanzar.`;
    const list = unread.length ? unread : open;
    $('h-all').textContent = unread.length && unread.length < open.length ? `Leer lo que falta: ${unread.length}` : 'Leer desde el principio';
    $('h-all').onclick = () => { R.audio.play('catch'); readTales(list, back); };
    $('h-ok').textContent = next ? 'Seguir jugando' : 'Volver'; $('h-ok').onclick = () => { R.audio.play('shield'); (next || showTitle)(); };
    $('h-list').innerHTML = ''; const small = [], pal = open.some((t) => t.id === 'p-puerta') && R.tale.first(save); // quien acompaña al robot se puede cambiar desde cualquier ciudad
    $('h-who').classList.toggle('hidden', !pal);
    if (pal) { $('h-who').innerHTML = `${face(pal)}<div><b>${esc(pal.name)}</b><p>acompaña al robot en la historia.</p></div><button class="ghost mini">Cambiar</button>`; drawFaces($('h-who'), R.tale.home(save)); $('h-who').lastChild.addEventListener('click', () => { R.audio.play('shield'); showHuman(R.tale.home(save), 0, back); }); }
    for (const at of Object.keys(R.CITIES)) {
      const l = all.filter((t) => t.at === at); if (!l.length) continue;
      const h = document.createElement('h3'); h.textContent = l.some((t) => open.includes(t)) ? R.CITIES[at].name : 'Más adelante'; $('h-list').appendChild(h);
      if (h.textContent === 'Más adelante') { const p = document.createElement('p'); p.className = 'small'; p.textContent = 'Aún queda viaje.'; $('h-list').appendChild(p); break; }
      for (const t of l) {
        const el = document.createElement('button'), is = open.includes(t); el.className = 'chap'; el.disabled = !is;
        el.innerHTML = `<canvas width="120" height="144"></canvas><span><b>${R.TALES.indexOf(t) + 1}. ${is ? esc(R.tale.say(save, t.title)) : '· · ·'}</b>${!is ? 'Todavía no ha pasado' : unread.includes(t) ? '<em>Sin leer</em>' : ''}</span>`;
        if (is) { small.push([el.firstChild, t.pages[0][0]]); el.addEventListener('click', () => { R.audio.play('catch'); readTales([t], back); }); }
        $('h-list').appendChild(el);
      }
    }
    if (R.WEB) $('h-list').insertAdjacentHTML('beforeend', '<p class="small">La historia sigue en la app, en otras cuatro ciudades.</p>');
    showOnly('historia'); $('historia').scrollTop = 0;
    // las miniaturas, de una en una: así la lista sale enseguida
    const paint = () => { const q = small.shift(); if (!q || state !== 'historia' || !q[0].isConnected) return; R.taleDraw(q[0], save, q[1], -1); setTimeout(paint, 30); }; setTimeout(paint, 30);
  }
  $('btn-historia').addEventListener('click', () => { R.audio.init(); R.audio.play('shield'); showTales(); });

  // ---------- métricas (js/metricas.js) ----------
  // las partidas de prueba no cuentan: ensuciarían los datos
  function measure(name, more) { if (!mine) R.metrics.log(name, Object.assign({ ciudad: save.at || 'piedra' }, more)); }
  // el permiso: se pregunta una vez, antes de jugar, y se cambia desde el menú
  let dataBack = null; // adónde se vuelve: a los ajustes, si se ha abierto desde ellos
  function showData(back) {
    state = 'datos'; dataBack = back || showTitle;
    $('d-now').textContent = R.metrics.pending ? '' : 'Ahora: ' + (R.metrics.on ? 'se envían' : 'no se envían');
    showOnly('datos'); $('datos').scrollTop = 0;
  }
  function refreshData() { $('btn-datos').classList.toggle('hidden', !R.metrics.ready); $('btn-datos').lastChild.textContent = R.metrics.on ? 'sí' : 'no'; }
  for (const [id, yes] of [['d-no', false], ['d-yes', true]]) $(id).addEventListener('click', () => { R.metrics.choose(yes); R.audio.play('shield'); refreshData(); dataBack(); });
  $('btn-datos').addEventListener('click', () => { R.audio.play('shield'); showData(showAjustes); });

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
    if (taleTurn(startRain)) return;
    if (finalPending()) return showFinal();
    if (newsPending()) return showNews(startRain);
    if (story.firstRain && !save.runs) measure('tutorial_inicio');
    markCycle(); justDone = []; plant.takeProduced();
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
      arm: armUsed(), skills: R.skillsOf(save, activeUpgrades()),
      record: labHelp() ? null : R.record(save, city.id, mode(), armUsed()),
      onEnd: showResults,
    });
  }

  // ---------- lluvia de prueba: brazos y habilidades del Laboratorio ----------
  // se juega con una copia de la partida, que se tira al acabar. settings.trials guarda las últimas marcas, para comparar
  const armNow = () => (R.ARMS[save.settings.arm] ? save.settings.arm : 'pala');
  const skillsNow = () => { const o = save.settings.skills || {}; return Object.fromEntries(Object.keys(R.SKILLS).map((k) => [k, o[k] !== false])); };
  const armName = (t) => R.ARMS[t.arm].name + Object.keys(R.SKILLS).filter((k) => t.skills[k]).map((k) => ' + ' + R.SKILLS[k].name).join('');
  const trialList = () => (Array.isArray(save.settings.trials) ? save.settings.trials : []).filter((t) => t && R.ARMS[t.arm] && t.skills);
  const trialTable = () => { const l = trialList(); return !l.length ? '' : `<table><tr><th>Con</th><th>Puntos</th><th>Combo</th><th>Material</th><th>Golpes</th></tr>${l.map((t) => `<tr><td>${armName(t)}</td><td>${points(+t.pts || 0)}</td><td>x${+t.combo || 0}</td><td>${+t.load || 0}</td><td>${+t.hits || 0}</td></tr>`).join('')}</table>`; };
  function startTrial() {
    R.audio.init();
    const z = rainZoom(), s = JSON.parse(JSON.stringify(save)), town = new R.City(s), arm = armNow(), skills = skillsNow();
    new R.Plant(s, town);
    H = computeH(); sizeCanvas(z);
    state = 'rain'; countT = 0;
    showOnly(null);
    R.setPaint(gifts());
    game = new R.Rain(Math.round(W * z), Math.round(H * z), {
      zoom: z, atm: totalAtm(), look: lookNow(), city: town, townMax: 1, upgrades: activeUpgrades(), control: 'tiro', mode: mode(), piece: null, record: null,
      tips: save.settings.trialTips || (save.settings.trialTips = {}), arm, skills,
      onEnd: (res) => showTrial(res, { arm, skills }),
    });
  }
  function showTrial(res, t) {
    state = 'trial';
    const now = Object.assign({ pts: res.score ? res.score.total : 0, combo: res.combo, load: res.load, hits: res.stats.hits }, t);
    save.settings.trials = [now].concat(trialList()).slice(0, 8); persist();
    $('tr-arm').textContent = armName(t);
    $('tr-res').innerHTML = `<b>${points(now.pts)}</b> puntos · combo x${now.combo}<br>${now.load} de material · ${now.hits} golpe${now.hits === 1 ? '' : 's'}` +
      (t.arm === 'pala' ? `<br>${many(res.stats.bats, 'rebote', 'rebotes')}` + (res.stats.rally ? ` · hasta ${res.stats.rally + 1} seguidos con la misma piedra` : '') : '') + (t.arm === 'honda' ? `<br>${many(res.stats.spun, 'rotura', 'roturas')} girando` : '') + (t.arm === 'cargador' ? `<br>${many(res.stats.volleys, 'descarga', 'descargas')}` : '') + (t.skills.impulso ? `<br>${many(res.stats.dashes, 'impulso', 'impulsos')}` : '');
    $('tr-all').innerHTML = '<b>Tus últimas pruebas</b>' + trialTable();
    for (const el of $('tr-swap').children) el.classList.toggle('hidden', el.dataset.arm === t.arm);
    showOnly('trial');
  }
  function refreshArms() {
    for (const el of $('arm-list').children) el.setAttribute('aria-pressed', el.dataset.arm === armNow());
    $('arm-text').textContent = R.ARMS[armNow()].text;
    for (const el of $('skill-list').querySelectorAll('input')) el.checked = skillsNow()[el.dataset.k];
    $('trial-last').innerHTML = trialTable();
  }
  for (const [id, a] of Object.entries(R.ARMS)) {
    const el = document.createElement('button');
    el.className = 'mini'; el.textContent = a.name; el.dataset.arm = id;
    el.addEventListener('click', () => { save.settings.arm = id; persist(); refreshArms(); });
    $('arm-list').appendChild(el);
    const go = document.createElement('button');
    go.className = 'ghost mini'; go.textContent = a.name; go.dataset.arm = id;
    go.addEventListener('click', () => { save.settings.arm = id; persist(); startTrial(); });
    $('tr-swap').appendChild(go);
  }
  for (const [k, u] of Object.entries(R.SKILLS)) {
    const l = document.createElement('label');
    l.innerHTML = `<input type="checkbox" data-k="${k}"> <span><b>${u.name}.</b> ${u.text}</span>`;
    l.querySelector('input').addEventListener('change', (e) => { save.settings.skills = Object.assign(skillsNow(), { [k]: e.target.checked }); persist(); refreshArms(); });
    $('skill-list').appendChild(l);
  }
  for (const id of ['btn-trial', 'tr-again']) $(id).addEventListener('click', startTrial);
  $('tr-menu').addEventListener('click', showTitle);

  function showTitle() {
    if (R.metrics.pending) return showData();
    state = 'title';
    showOnly('title');
    refreshTest(); refreshPrep(); checkWins(); refreshTales();
    R.drawLogo($('logo'), lookNow());
    startDemo();
  }
  for (const cv of document.querySelectorAll('[data-icon]')) R.drawIcon(cv, cv.dataset.icon);
  // si los botones ocupan más o menos (una misión más larga, otra pantalla), la ciudad se recoloca
  const dockRise = (z) => Math.max(0, Math.round(($('dock').offsetHeight * W * z) / app.clientWidth - 58 * z));
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (state === 'title' && game && game.demo && Math.abs(dockRise(Z) - rise) > 1) startDemo(); }); ro.observe($('dock')); ro.observe(app); }

  // ---------- ajustes: todo lo que no hace falta para jugar ----------
  function showAjustes() {
    state = 'ajustes'; hideFeat(); resetSure(false); refreshPrep(); refreshData(); refreshTest(); refreshArms(); refreshCycles();
    for (const d of $('ajustes').querySelectorAll('details')) d.open = false;
    showOnly('ajustes'); $('ajustes').scrollTop = 0;
  }
  $('btn-ajustes').addEventListener('click', () => { R.audio.init(); R.audio.play('shield'); showAjustes(); });
  $('s-back').addEventListener('click', () => { R.audio.play('shield'); showTitle(); });

  // mejoras que ya se saben construir y no están puestas
  const canLearn = () => Object.entries(R.UPGRADES).filter(([k, u]) => !save.robot[k] && R.upgradeOpen(save, city, u)).map(([, u]) => u);
  function showResults(res) {
    state = 'results';
    save.runs++;
    measure('lluvia_fin', { dificultad: mode(), segundos: Math.round(res.time), puntos: res.score ? res.score.total : 0, combo: res.combo || 0, lluvias: save.runs, ayudas: labHelp() ? 1 : 0 });
    const used = game.piece; fusion.spend(used);
    showScore(res, res.score && !labHelp() ? R.setRecord(save, city.id, mode(), res.score.total, res.combo, armUsed()) : null);
    for (const m of R.MATS) { save.stock[m] += res.cargo[m]; story.add(m, res.cargo[m]); }
    story.add('amigo', res.stats.friends);
    if (!labHelp()) R.tallyRain(save, res, mode());
    const ups = Object.keys(activeUpgrades());
    const perMin = res.time > 0 ? Math.round((res.load / res.time) * 60) : 0;
    save.history.unshift({ ctl: control() === 'tiro' ? R.MODES[mode()].name.toLowerCase() : 'escudo', atm: Math.round(res.atm * 100), ups: ups.length ? String(ups.length) : '', load: res.load, perMin, combo: res.combo, pts: res.score ? res.score.total : 0 });
    save.history = save.history.slice(0, 8);
    const popBefore = city.totalPop, openBefore = canLearn(), wasHappy = city.happy;
    const made = plant.takeProduced(), turn = city.turn();
    turn.unlocked = canLearn().filter((u) => !openBefore.includes(u));
    const opened = (list) => list.filter((u) => u.pop > popBefore && u.pop <= city.totalPop);
    turn.services = opened(Object.entries(R.BUILDINGS).filter(([id]) => city.offers(id) && city.known(id)).map(([, b]) => b));
    turn.made = made;
    turn.log = R.diary.rain(city, res, save.runs);
    turn.names = turn.arrivals.length ? R.folks(city).slice(-turn.arrivals.length).map((p) => p.name) : [];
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
      (control() === 'tiro' ? '' : `Mejor cadena x${res.combo} · `) + `Meteoritos ${s.meteors} · Roturas ${s.broken}<br>` +
      `Material aplastado ${s.crushed} · Meteoritos sin parar ${s.lostGround}`;
    $('res-history').innerHTML =
      '<table><tr><th>Modo</th><th>Atm</th><th>Mejoras</th><th>u/min</th><th>Combo</th><th>Puntos</th></tr>' +
      save.history.map((h) => `<tr><td>${h.ctl || 'escudo'}</td><td>${h.atm}%</td><td>${h.ups || '—'}</td><td>${h.perMin}</td><td>${h.combo ? 'x' + h.combo : '—'}</td><td>${h.pts ? points(h.pts) : '—'}</td></tr>`).join('') +
      '</table>';
    showOnly('results');
  }

  // ---------- ciudad ----------
  let view = null, cityKey = '', panelOpen = false;
  const matLabel = (k, v) => ((v === 1 && R.MAT_INFO[k].one) || (R.MAT_INFO[k].short || R.MAT_INFO[k].name).toLowerCase());
  const costHtml = (cost) => Object.entries(cost)
    .map(([k, v]) => `<span class="${save.stock[k] >= v ? '' : 'no'}">${v}&nbsp;${matLabel(k, v)}</span>`).join(' · ');
  const costText = (cost) => Object.entries(cost).filter(([, v]) => v > 0).map(([k, v]) => `${v}\u00a0${matLabel(k, v)}`).join(' · ');

  function showCityReport(t, town) {
    const out = [], sums = (o) => Object.entries(o || {}).filter(([, v]) => v > 0).map(([k, v]) => `+${v} ${matLabel(k, v)}`).join(', ');
    if (sums(t.made)) out.push(`Mientras llovía, las máquinas han hecho: ${sums(t.made)}.`);
    const broken = [...town.hit].filter((b) => b !== town.ruined).length;
    if (town.ruined) out.push(`Destruido: ${R.BUILDINGS[town.ruined.type].short.toLowerCase()}.`);
    if (broken) out.push(`${broken} edificio${broken > 1 ? 's' : ''} con averías.`);
    if (t.fixed.length) out.push(`Los bomberos han reparado: ${t.fixed.map((b) => R.BUILDINGS[b.type].short.toLowerCase()).join(', ')}.`);
    if (t.atm) out.push(`Atmósfera +${t.atm}%${t.gas ? ` (−${t.gas} gas)` : ''}.`);
    if (t.agua) out.push(`Huertos y pozos: ${sums({ aguaL: t.agua, oxigeno: t.oxigeno })}.`);
    if (sums(t.boats)) out.push(`Barcos: ${sums(t.boats)}.`);
    if (t.trades && t.trades.length) out.push(`Mercado: ${t.trades.map(([n, a, m, b]) => `${n} ${matLabel(a, n)} por ${m} ${matLabel(b, m)}`).join(', ')}.`);
    if (sums(t.trains)) out.push(`Llegan trenes: ${sums(t.trains)}.`);
    if (t.drones && t.drones.length) out.push(`Drones: ${t.drones.join('; ')}.`);
    if (t.robots) out.push(`Se muda${t.robots > 1 ? 'n' : ''} ${t.robots} máquina${t.robots > 1 ? 's' : ''}.`);
    if (t.arrivals.length) out.push(`¡Llegan humanos! ${t.arrivals.map((k) => '+1 ' + R.HUMANS[k].one).join(', ')}. Se muda${t.names.length > 1 ? 'n' : ''} aquí ${listed(t.names)}.`);
    for (const u of t.unlocked) out.push(`Ya saben construir una mejora del robot: ${u.name} (en el Taller).`);
    for (const b of t.services) out.push(`Ya puedes construir: ${b.name}.`);
    if (t.mood) out.push(t.mood === 'up' ? 'La ciudad está contenta: vendrá un humano más.' : 'Los humanos piden otro servicio.');
    if (t.log.length) out.push(`Para el diario: ${t.log.map((e) => R.diary.say(e, city)).join('; ')}.`);
    $('res-city').textContent = 'Ciudad: ' + out.join(' ');
    $('res-city').classList.toggle('hidden', !out.length);
  }

  const CITY_ZOOM = 1.32; // el mapa es grande: se ve de más lejos que la lluvia
  function openView(sel) {
    view = new R.CityView(city, Math.round(W * Z), Math.round(H * Z), totalAtm(), lookNow(), true);
    view.sel = sel || null; plant.pops = [];
    cityKey = '';
  }

  const BOLT = '<svg class="bolt" viewBox="0 0 8 12" aria-hidden="true"><path d="M5 0 0 7h3l-1 5 6-7H4z"/></svg>';

  // ---------- novedades: lo nuevo de cada ciudad, al llegar ----------
  // en Piedra no: allí lo van enseñando las misiones. A quien viene de una versión anterior se le cuenta el cambio
  const arrived = () => city.id !== 'piedra' && !save.story.news && save.story.step === 0;
  const moved = () => !!save.note && save.note.city !== undefined;
  const veins = () => !!save.note && !!save.note.veins;
  const blocks = () => !!save.note && !!save.note.blocks; // de cuando no había manzanas
  const joined = () => !!save.note && !!save.note.joined && save.note.joined[city.id] !== undefined; // de cuando las manzanas de esta ciudad no se conectaban
  const powered = () => !!save.note && save.note.power !== undefined && city.id === 'piedra'; // de cuando el robot atendía máquinas
  // lo que ha aprendido el robot al terminar una ciudad. save.taught: lo que ya se ha contado
  const taught = () => (control() !== 'tiro' ? [] : R.learned(save).filter((k) => !(Array.isArray(save.taught) ? save.taught : []).includes(k)));
  const older = () => moved() || veins() || blocks() || joined() || powered() || arrived();
  const newsPending = () => taught().length > 0 || older() || !save.diary;
  let newsNext = null, newsArm = null;
  function newsIcon(cv, id) {
    const c = cv.getContext('2d'), [kind, what] = id.split(':'), look = lookNow();
    c.imageSmoothingEnabled = false;
    if (kind === 'bld') return R.drawBuildingIcon(c, what, look);
    if (kind === 'flag') return drawIn(cv, R.flagImage(R.proposals(city).flags[0]));
    c.setTransform(R.PX, 0, 0, R.PX, 0, 0); // 28 × 32 lógicos
    const dot = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const mid = (img) => R.blit(c, img, 14 - img.width / R.PX / 2, 16 - img.height / R.PX / 2);
    if (kind === 'met') mid(R.meteorSprites[what][3][0]);
    else if (kind === 'vein') mid(R.oreSprites[R.VEINS[what][0]][3][0]);
    else if (kind === 'sentry') mid(R.sentrySprite(false));
    else if (kind === 'wind') [[4, 8, 17], [2, 14, 23], [7, 20, 16], [3, 25, 12]].forEach(([x, y, w], i) => { dot(i % 2 ? '#d9a85c' : '#f5dc9a', x, y, w, 1.5); dot('#ffffff', x + w, y - 1, 1.5, 3.5); });
    else if (kind === 'snow') for (let i = 0; i < 22; i++) dot(i % 3 ? '#ffffff' : '#8cd8ff', (i * 7.3 + i * i) % 26, (i * 5.7) % 29, 1.5 + (i % 2), 1.5 + (i % 2));
    else if (kind === 'tide') for (let x = 0; x < 28; x += 0.5) { const y = 13 + Math.sin(x * 0.7) * 2; dot('#1c6c94', x, y, 0.5, 19); dot('#38a4bc', x, y, 0.5, 7); dot('#f0fff4', x, y, 0.5, 1.5); }
    else if (kind === 'big') { const img = R.buildingSprite(what, 'ok', 1, look, false, true); c.imageSmoothingEnabled = true; c.drawImage(img, 2, -3.5, 24, 24 * (img.height / img.width)); }
    else if (kind === 'manz') what.split(',').forEach((k, i) => { // una manzana con sus colores
      const x0 = 14 + [0, -6.5, 6.5, 0][i], y0 = 12.5 + [-3.25, 0, 0, 3.25][i], col = R.KINDS[k].color;
      for (let x = -6; x < 6; x += 0.5) { const e = (6 - Math.abs(x + 0.25)) / 2; dot('rgba(0,0,0,0.45)', x0 + x, y0 + e, 0.5, 5); dot(col, x0 + x, y0 - e, 0.5, 2 * e); dot(col, x0 + x, y0 + e, 0.5, 3); dot(x < 0 ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.36)', x0 + x, y0 + e, 0.5, 3); }
    });
    else if (kind === 'robot') {
      const rock = (s, x, y) => { const q = R.meteorSprites.rock[s][0]; R.blit(c, q, x - q.width / R.PX / 2, y - q.height / R.PX / 2); };
      if (what === 'impulso') [[1, 12, 8], [0, 18, 6], [2, 24, 8]].forEach(([x, y, w]) => dot('#d4643c', x, y, w, 1.5));
      R.drawRobot(c, R.robot.idle[0], what === 'impulso' ? 17 : 14, 31);
      if (what === 'pala') { dot('#2a3142', 1, 3, 26, 4); dot('#f2c14e', 2, 4, 24, 2); }
      if (what === 'honda') { for (let i = 0; i < 8; i++) dot('#2a3142', 14 + i * 1.2, 10 - i * 0.7, 1.5, 1.5); rock(2, 23, 5); }
      if (what === 'cargador') for (const x of [6, 14, 22]) rock(1, x, 4);
    }
    else if (kind === 'mat') { c.canvas.style.display = 'none'; c.canvas.insertAdjacentHTML('afterend', `<span class="n-mat">${R.matIcon(what)}</span>`); }
  }
  function showNews(next) {
    state = 'novedades'; newsNext = next;
    const got = taught(), arm = got.filter((k) => R.ARMS[k]).pop();
    newsArm = arm;
    if (got.length) {
      save.taught = R.learned(save); persist();
      newsPage(got.length > 1 ? 'TU ROBOT HA APRENDIDO' : (R.ARMS[got[0]] || R.SKILLS[got[0]]).name.toUpperCase(), got.map((k) => { const a = R.ARMS[k] || R.SKILLS[k]; return ['robot:' + k, a.name, a.text]; })
        .concat(arm ? [['robot:', 'Cambiar de brazo', 'Elígelo antes de cada lluvia, en el menú o en el Taller, en la pestaña Robot. Cada brazo tiene sus récords.']] : [])
        .concat(city.id === 'capital' ? [] : [['robot:', 'Más mejoras', 'En cada ciudad nueva hay dos mejoras para el robot, que se pagan con lo que se fabrica allí.']]), 'Por las ciudades que has terminado:');
      $('n-tidy').classList.toggle('hidden', !arm); $('n-ok').textContent = arm ? 'Más tarde' : 'Entendido';
      if (arm) $('n-tidy').textContent = `Usar ${R.ARMS[arm].the}`;
      return;
    }
    if (!older()) { // una partida de antes de que hubiera diario
      save.diary = true; persist(); $('n-tidy').classList.add('hidden'); $('n-ok').textContent = 'Entendido';
      return newsPage('TU CIUDAD TIENE HISTORIA', [['bld:mural', 'Murales', 'Ahora pintan lo que pasa en tu partida: tu mejor combo, quién llegó, qué se cayó. Toca uno para cambiar el dibujo.'], ['flag', 'Nombre y bandera', 'El botón de la bandera, en la ciudad, abre lo tuyo: el nombre, el diario y qué opinan tus vecinos.'], ['robot:', 'Postal y vídeo', 'Desde ahí también puedes compartir una postal de tu ciudad y un vídeo del antes y el después.'], ['bld:vivienda', 'Tu mapa', 'Esta ciudad conserva sus calles. Las partidas nuevas y las ciudades a las que llegues tendrán un mapa distinto cada vez.']]);
    }
    $('n-tidy').textContent = 'Ordénala por mí';
    const note = moved() && save.note, fresh = !note && veins(), tidy = !note && !fresh && blocks() && save.note.blocks, net = !note && !fresh && !tidy && joined(), power = !note && !fresh && !tidy && !net && powered(), list = power ? POWER_NEWS(save.note.power) : net ? JOIN_NEWS(save.note.joined[city.id]) : tidy ? BLOCK_NEWS(tidy) : fresh ? Object.keys(R.CITIES).filter((id) => R.cityVisited(save, id) && !(id === city.id && arrived())).flatMap((id) => R.NEWS_VEINS[id]) : !note ? R.NEWS[city.id] : [['bld:prensa', note.city ? 'Tus máquinas ya están puestas' : 'Las máquinas, en la ciudad', (note.city ? 'Las hemos colocado gratis en sitios libres. Toca una para ver qué hace, mejorarla o moverla.' : 'Se construyen como un edificio y trabajan solas con lo que recoges.') + (note.back ? ` Los brazos ya no hacen falta: te devolvemos ${note.back} bloques.` : '')]].concat(R.NEWS.piedra.slice(6).filter((x) => !R.NEWS_VEINS.piedra.includes(x)));
    if (note) delete note.city; else if (fresh) delete save.note.veins; else if (tidy) { delete save.note.blocks; if (save.note.joined) delete save.note.joined[city.id]; } else if (net) { delete save.note.joined[city.id]; if (city.id === 'piedra') delete save.note.power; } else if (power) delete save.note.power; else save.story.news = true;
    persist();
    const title = note ? 'EL TALLER SALE A LA CALLE' : fresh ? 'VETAS Y EDIFICIOS NUEVOS' : tidy ? 'LA CIUDAD, POR MANZANAS' : net ? 'LAS MANZANAS SE CONECTAN' : power ? 'LUZ EN LA CIUDAD' : city.def.name.toUpperCase();
    newsPage(title, list);
    $('n-tidy').classList.toggle('hidden', !(tidy || net)); $('n-ok').textContent = tidy || net ? 'La ordeno yo' : 'Entendido';
  }
  function newsPage(title, list, lore = 'Aquí hay cosas nuevas:') {
    $('n-lore').textContent = lore;
    $('n-title').textContent = title;
    const box = $('n-list'); box.innerHTML = '';
    for (const [icon, title, text] of list) {
      const el = document.createElement('div');
      el.className = 'new';
      el.innerHTML = `<canvas width="56" height="64"></canvas><div><b>${title}</b><span>${text}</span></div>`;
      box.appendChild(el);
      newsIcon(el.querySelector('canvas'), icon);
    }
    showOnly('novedades');
    $('novedades').scrollTop = 0;
  }
  $('c-watt').addEventListener('click', () => { view.sel = null; view.moving = null; view.lens = view.lens === 'energia' ? '' : 'energia'; R.audio.play('shield'); refreshCity(); document.querySelector('.c-panel').scrollTop = 0; });
  $('n-tidy').addEventListener('click', () => { if (newsArm) { save.arm = newsArm; persist(); R.audio.play('catch'); return $('n-ok').click(); } R.tidySave(save); city.version++; persist(); R.audio.play('end'); $('n-ok').click(); });
  const POWER_NEWS = (n) => [R.NEWS.piedra[2], ['bld:generador', 'Generadores', 'El de siempre da ahora 10 en vez de 4. Hay uno pequeño que da 4, y se puede mejorar sin moverlo.'],
    ['bld:vivienda', 'Manos', 'Ya no son obligatorias: una casa con gente cerca hace que una máquina haga un trabajo más por lluvia. El robot ya no atiende máquinas.'],
    ['bld:dinamo', 'Tu ciudad', n ? `Te hemos puesto ${n > 1 ? n + ' generadores pequeños' : 'un generador pequeño'} para que nada se quede sin energía.` : 'Con los generadores que tienes hay energía para todo.']];
  const JOIN_NEWS = (n) => R.NEWS.piedra.slice(1, 6).concat(['reactor', 'solar'].some((t) => city.list(t).length) ? [['bld:solar', 'Solar y reactor', 'Dan energía en vez de producto de más: 15 la central solar y 60, a toda la ciudad, el reactor.']] : [],
    [['bld:mural', 'Tu ciudad', `Conservas todo${n ? ` y te hemos puesto ${n > 1 ? n + ' generadores pequeños' : 'un generador pequeño'} para que nada se quede sin energía` : ''}, pero se colocó con las reglas de antes. ¿Lo ordeno yo o prefieres moverlo tú? Mover es gratis.`]]);
  const BLOCK_NEWS = ({ stoves, ice }) => R.NEWS.piedra.slice(1, 6).concat([['bld:prensa', 'Las mejoras se notan', 'Los niveles, los ingenieros y la escuela ya no dan prisa a las máquinas: dan más producto.']],
    ice ? [['bld:estufa', 'La ciudad helada', `Ahora cada estufa deshiela su manzana. La hemos recolocado${stoves ? ` y te regalamos ${stoves} estufa${stoves > 1 ? 's' : ''}` : ''} para que no se te hiele nada.`]] : [],
    [['bld:mural', 'Tu ciudad', 'Conservas todos tus edificios, pero se colocaron con las reglas de antes. ¿Los ordeno yo o prefieres moverlos tú? Mover es gratis.']]);
  $('n-ok').addEventListener('click', () => { const f = newsNext || showCity; newsNext = null; f(); });

  function showCity() {
    R.audio.init();
    if (taleTurn(showCity)) return;
    if (finalPending()) return showFinal();
    if (newsPending()) return showNews(showCity);
    state = 'ciudad';
    H = computeH(); sizeCanvas(CITY_ZOOM);
    openView(); fingers.clear(); panelOpen = false;
    showOnly('ciudad');
    document.querySelector('.c-panel').scrollTop = 0;
    refreshCity();
  }

  // el tirador del panel: en un renglón, lo que hay dentro. Con algo elegido, lo cierra
  function grip(sel, b) {
    const d = b && R.BUILDINGS[b.type], f = !sel && !view.lens && city.forecast(), W = plant.watts, off = plant.dark.length, fresh = Object.keys(R.CITIES).find((id) => canTravel(id) && !R.cityVisited(save, id));
    $('c-grip').firstChild.innerHTML = view.moving ? `<b>Mover: ${R.BUILDINGS[view.moving.type].name}</b>` : b ? `<b>${d.name}${b.big ? ' grande' : ''}</b><em style="--k:${R.KINDS[d.kind].color}">${R.KINDS[d.kind].name}</em>`
      : sel ? `<b>${!city.owns(sel.c, sel.r) ? 'Ampliar la ciudad' : city.sea(sel.c, sel.r) ? 'Mar' : 'Construir aquí'}</b>`
      : view.lens ? { produccion: '<b>Producción</b> desde la última lluvia', energia: `<b>Energía</b> ${off ? `falta en ${many(off, 'edificio', 'edificios')}` : `se gastan ${W.use} de ${W.cap}`}`, cadenas: '<b>Cadenas</b> máquinas iguales juntas', humo: '<b>Humo</b> rojo: aleja las casas' }[view.lens]
      : fresh ? `<b>¡Ya puedes viajar!</b> ${R.CITIES[fresh].name}`
      : `<b>${f.n ? `+${many(f.n, 'humano', 'humanos')}` : 'No viene nadie'}</b> ${lowText(f)}`;
    $('c-grip').setAttribute('aria-expanded', !$('ciudad').classList.contains('min'));
  }
  $('c-grip').addEventListener('click', () => {
    if (view.moving || view.sel) { view.moving = view.sel = null; panelOpen = false; } else panelOpen = !panelOpen;
    R.audio.play('shield'); refreshCity(); document.querySelector('.c-panel').scrollTop = 0;
  });
  // lo elegido tiene que verse entre lo de arriba y el panel
  function reveal() {
    const s = view.sel; if (!s) return;
    const top = $('c-mission').getBoundingClientRect().bottom || document.querySelector('.c-head').getBoundingClientRect().bottom, low = document.querySelector('.c-panel').getBoundingClientRect().top, q = tileRect(s.c, s.r, true), a = canvas.getBoundingClientRect(), k = (W * Z) / a.width;
    const side = q.left < a.left + 20 ? a.left + 20 - q.left : Math.min(0, a.right - 56 - q.left - q.width), up = q.top + q.height > low - 14 ? low - 14 - q.top - q.height : Math.max(0, top + 14 - q.top);
    if (side || up) view.pan(side * k, up * k);
  }

  // lo que se celebra al conseguirlo, con su manzana: aire limpio, cadenas de tres y fábricas grandes
  const prizes = () => plant.quarters.filter((q) => q.full).map((q) => q.a + ',' + q.b)
    .concat(plant.list.filter((b) => b.big || plant.chainOf(b) >= 3).map((b) => plant.parcel(b.c, b.r).join() + (b.big ? ',grande' : ',' + b.type)));
  function refreshCity() {
    const sel = view.sel, b = sel && city.at(sel.c, sel.r);
    let CITY_MATS = plant.useful().filter(shown);
    if (b) { // de un edificio elegido, solo los materiales que gasta, hace o necesita
      const m = machineOf(b), of = Object.assign({}, m && m.in, m && m.out, m && plant.levelCost(b), m && !b.big && plant.mates(b).length >= 3 && R.NET.BIG.cost, city.repairCost(b));
      CITY_MATS = ALL_MATS.filter((k) => of[k] !== undefined && shown(k));
    }
    const key = [save.at, story.finished, city.version, sel ? sel.c + ':' + sel.r : view.tip || '-', view.moving ? 1 : 0, sel ? '' : running(), view.lens || '', view.lens === 'produccion' ? plant.list.map((o) => [o.n, o.on ? '' : plant.block(o)]) : '', panelOpen, CITY_MATS.map((m) => save.stock[m])].join('|');
    if (key === cityKey) return;
    if (cityKey.split('|')[3] !== key.split('|')[3]) { document.querySelector('.c-panel').scrollTop = 0; Promise.resolve().then(reveal); } // otra casilla: se lee desde arriba
    cityKey = key;
    drawTabs(); $('ciudad').classList.toggle('lente', !!view.lens);
    $('ciudad').classList.toggle('sel', !!sel || !!view.moving); $('ciudad').classList.toggle('min', !panelOpen && !sel && !view.moving); $('ciudad').classList.toggle('one', !!b); // con un edificio elegido, lo suyo va arriba
    const h = city.d.humans, rules = R.CITY_RULES;
    const extra = Math.round(totalAtm() * 100) - city.atm;
    $('c-name').textContent = city.def.short.replace(/^Ciudad /, '').toUpperCase();
    const w = plant.watts, wb = $('c-watt'); wb.classList.toggle('hidden', !(w.use || w.cap) || inLesson());
    { wb.innerHTML = `${BOLT}${w.use}/${w.cap}`; wb.classList.toggle('low', plant.dark.length > 0); wb.setAttribute('aria-label', `Energía: se gastan ${w.use} de ${w.cap}`); }
    $('c-pop').innerHTML = city.def.peace ? `${one('ingeniero')}${city.pop}/${city.beds} ${one('maquina')}${city.machines}/${city.berths}` : `Humanos ${city.pop}/${city.beds}`; // en la capital, con dibujos: hay dos cuentas
    $('c-pop').setAttribute('aria-label', `Humanos ${city.pop} de ${city.beds}` + (city.def.peace ? `, máquinas ${city.machines} de ${city.berths}` : ''));
    $('c-atm-bar').style.width = Math.round(totalAtm() * 100) + '%';
    $('c-atm-text').textContent = `Aire ${city.atm}%` + (extra ? ` +${extra}` : '');
    $('c-stock').innerHTML = CITY_MATS.map((m) =>
      `<div>${R.matIcon(m)}<span>${R.MAT_INFO[m].short || R.MAT_INFO[m].name}</span><b>${save.stock[m]}</b></div>`).join('');

    grip(sel, b); drawFlag($('c-flag').firstChild, 72, 68); $('c-flag').classList.toggle('new-one', canName() && !city.d.id);
    const box = $('c-info');
    // si con esto se completa una manzana, se celebra
    const act = (fn, snd) => () => {
      const was = prizes();
      if (!fn()) return;
      const fresh = prizes().find((k) => !was.includes(k));
      if (fresh) view.cheer(...fresh.split(',').slice(0, 2).map(Number));
      R.audio.play(fresh ? 'end' : snd); persist(); refreshCity();
    };
    const sea = sel && city.sea(sel.c, sel.r);
    const wild = sel && !city.owns(sel.c, sel.r);
    if (view.moving) {
      box.innerHTML = '<div>Toca otra casilla. Si hay un edificio, se cambian el sitio.</div>';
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
      // primero, lo que más falta hace aquí
      const q = plant.quarter(...plant.parcel(sel.c, sel.r)), kinds = Object.keys(R.KINDS), order = sea ? kinds : buildOrder(q);
      box.innerHTML = (sea ? '' : blockHtml(q)) + order.map((k) => `<div class="b-h" style="--k:${R.KINDS[k].color}"><b>${R.KINDS[k].name}</b><span>${R.KINDS[k].does}</span></div><div class="build" data-k="${k}"></div>`).join('') + '<div class="build" data-k="suelo"></div>';
      let secret = 0, any = 0; // lo que se podría construir aquí, pero falta descubrirlo en la mesa
      const due = inLesson() ? (story.mission.id === 'm-luz' ? 'dinamo' : 'vivienda') : story.mission && story.mission.el; // si es lo que pide la misión, se enseña y lleva a la mesa
      for (const [type, d] of Object.entries(R.BUILDINGS)) {
        if (!city.offers(type) || !!(d.pier || d.boat) !== !!sea || city.full(type)) continue; // en el mar solo caben muelles y barcos
        if (!city.known(type)) {
          secret++;
          if (type !== due || !d.kind) continue;
          const el = document.createElement('button');
          el.className = 'due'; el.style.borderLeftColor = R.KINDS[d.kind].color;
          el.innerHTML = `<canvas width="56" height="64"></canvas><b>${d.short}</b><div class="b-t"><span class="gist">Lo pide tu misión</span><span class="cost">Se descubre en la mesa: toca aquí</span></div>`;
          R.drawBuildingIcon(el.querySelector('canvas').getContext('2d'), type, lookNow());
          el.addEventListener('click', () => showTaller('mesa'));
          box.querySelector(`.build[data-k="${d.kind}"]`).prepend(el);
          continue;
        }
        any++;
        const open = city.unlocked(type);
        const el = document.createElement('button');
        if (d.kind) el.style.borderLeftColor = R.KINDS[d.kind].color;
        el.innerHTML = `<canvas width="56" height="64"></canvas><b>${d.short}</b><div class="b-t"><span class="gist">${gist(type)}</span><span class="cost">${open ? (costHtml(city.cost(type)) || 'Gratis') + (plant.uses({ type }) ? ` <span class="use">Gasta ${plant.uses({ type })}${BOLT}</span>` : '') : `Con ${d.pop} humanos`}</span></div>`;
        el.title = d.desc; el.dataset.type = type;
        el.disabled = !open || !city.canPay(city.cost(type));
        if (open) {
          const [good, bad] = plant.preview(type, sel.c, sel.r);
          el.lastChild.insertAdjacentHTML('beforeend', good.map((g) => `<i class="good">${g}</i>`).join('') + bad.map((g) => `<i class="bad">${g}</i>`).join(''));
        }
        R.drawBuildingIcon(el.querySelector('canvas').getContext('2d'), type, lookNow());
        el.addEventListener('click', act(() => city.build(type, sel.c, sel.r), 'thud'));
        box.querySelector(`.build[data-k="${d.kind || 'suelo'}"]`).appendChild(el);
      }
      for (const g of box.querySelectorAll('.build')) if (!g.children.length) { if (g.previousSibling && g.previousSibling.className === 'b-h') g.previousSibling.remove(); g.remove(); }
      if (secret) {
        box.insertAdjacentHTML('beforeend', `<div class="small">${any ? '' : `<b>Aún no sabes construir nada${sea ? ' sobre el mar' : ' aquí'}.</b> `}${secret > 1 ? `Quedan ${secret} por descubrir` : 'Queda 1 por descubrir'} en la mesa de fusiones.</div><div class="actions"><button class="mini">Ir a la mesa</button></div>`);
        box.lastChild.firstChild.addEventListener('click', () => showTaller('mesa'));
      }
    } else if (b) {
      const d = R.BUILDINGS[b.type];
      box.innerHTML = (b.state === rules.OK ? '' : `<div class="no">${b.state === rules.RUIN ? 'En ruinas' : 'Con averías'}: no funciona ni conecta con nada.</div>`) + (city.frozen(b) ? '<div class="ice">Helado: no funciona. Necesita una estufa en su manzana.</div>' : '') +
        `<div class="small">${d.desc}${city.covered(b) ? ' <span class="yes">Protegido por una cúpula.</span>' : ''}</div>${blockHtml(plant.quarterOf(b), b)}<div class="actions"></div>`;
      const row = box.lastChild;
      {
        const say = [];
        if (b.type === 'estacion') { const c = plant.cargo; say.push(['yes', c ? `cuando estés en otra ciudad mandará ${c[1]} ${matLabel(...c)} por lluvia. Sube con el nivel de sus máquinas y con casas de aire limpio` : 'no funciona hasta que la repares']); }
        if (b.type === 'drones') say.push(['', 'elige su tarea: ' + R.TASKS[b.task || 'recoger'].desc]);
        const cap = (t) => t[0].toUpperCase() + t.slice(1);
        if (d.beds) homeCard(row, b);
        if (b.type === 'mural') muralCard(row, b, act);
        if (d.machine) machineCard(box, b, act); else if (plant.uses(b) && b.state === rules.OK) row.insertAdjacentHTML('beforebegin', powerLine(b));
        row.insertAdjacentHTML(d.machine ? 'afterend' : 'beforebegin', say.map(([c, t]) => `<div class="small"><span class="${c}">${cap(t)}.</span></div>`).join(''));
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
      const next = b.state === rules.OK && plant.upgradeCost(b);
      if (next) add('mini', `Mejorar a ${R.BUILDINGS[R.NET.NEXT[b.type]].name.toLowerCase()} (${R.NET.WATTS[R.NET.NEXT[b.type]]} de energía${R.NET.NEXT[b.type] === 'central' ? ', echa humo' : ''}): ${costText(next)}`, city.canPay(next), () => plant.upgrade(b), 'end');
      if (d.machine && b.state === rules.OK) {
        const cost = plant.levelCost(b);
        const low = Math.min(...plant.levels(b));
        if (cost) add('mini', b.big ? `Subir una a nivel ${low + 1}: ${costText(cost)}` : `Nivel ${low + 1} (${low === 2 ? '+67' : '+33'}%): ${costText(cost)}`, city.canPay(cost), () => plant.level(b), 'end');
        if (plant.mates(b).length >= 3) add('mini', `Fundir 3 en una grande: ${costText(R.NET.BIG.cost)}`, city.canPay(R.NET.BIG.cost), () => plant.melt(b), 'end');
      }
      if (b.type === 'drones') for (const [k, t] of Object.entries(R.TASKS)) add((b.task || 'recoger') === k ? 'mini on' : 'ghost mini', t.name, true, () => { b.task = k; city.version++; return true; }, 'catch');
      if (b.big) { if (b.state === rules.OK) add('ghost mini', 'Separar en 3', true, () => plant.split(b), 'break'); }
      else add('mini', 'Mover (gratis)', true, () => { view.moving = b; return true; }, 'catch');
      const back = costText(city.refund(b));
      if (city.canRemove(b)) add('ghost mini', 'Quitar' + (back ? `: +${back}` : ''), true, () => city.remove(b), 'break');
    } else {
      if (view.lens) { lensPanel(box); return; }
      box.innerHTML = forecastHtml(); folkTip(box);
      box.querySelectorAll('.fc-r button').forEach((el) => el.addEventListener('click', () => { view.tip = view.tip === el.dataset.k ? '' : el.dataset.k; R.audio.play('shield'); refreshCity(); }));
      const tip = plant.advice();
      if (tip) {
        const el = document.createElement('button');
        el.className = 'tip'; el.style.setProperty('--k', tip.kind ? R.KINDS[tip.kind].color : '#ff8a8a');
        el.innerHTML = `<b>Consejo</b><span>${tip.text}. <u>Ver</u></span>`;
        el.addEventListener('click', () => { view.sel = { c: tip.c, r: tip.r }; view.show(tip.c, tip.r); R.audio.play('shield'); refreshCity(); });
        box.appendChild(el);
      }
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

  // ---------- tu ciudad: nombre, postal, vecinos y diario (js/diario.js, js/gente.js, js/postal.js) ----------
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  // un cuadro de píxeles en un lienzo de la página, tan grande como quepa sin deformarse
  function drawIn(cv, img) { const c = cv.getContext('2d'), k = Math.min(cv.width / img.width, cv.height / img.height), w = img.width * k, h = img.height * k; c.imageSmoothingEnabled = k < 1; c.clearRect(0, 0, cv.width, cv.height); c.drawImage(img, (cv.width - w) / 2, cv.height - h, w, h); }
  const BLANK = { b: 'franjas', s: 'robot', c: [0xf4f0e4, 0xf4f0e4, 0xf4f0e4] }; // antes de elegir: una bandera blanca
  function drawFlag(cv, w, h) { const f = city.d.id ? city.d.id.flag : BLANK, key = JSON.stringify(f); if (cv.dataset.key === key) return; cv.dataset.key = key; cv.width = w; cv.height = h; drawIn(cv, R.flagImage(f)); }
  const canName = () => city.pop > 0; // hace falta alguien que la llame de alguna manera
  const face = (p) => `<canvas class="face" width="36" height="40" data-face="${p.i}"></canvas>`;
  const drawFaces = (box, of = city) => box.querySelectorAll('[data-face]').forEach((cv) => drawIn(cv, R.portrait(R.folk(of, +cv.dataset.face).look)));
  // en la ciudad: lo que opina un vecino, o la invitación a ponerle nombre
  function folkTip(box) {
    const el = document.createElement('button'), name = canName() && !city.d.id, mine = !name && canName() && city.id === 'piedra' && !save.met && R.folks(city)[0], say = !name && !mine && R.gossip(city, 1)[0]; if (!name && !mine && !say) return;
    el.className = 'tip folk'; el.style.setProperty('--k', '#c07cf0');
    el.innerHTML = name ? '<b>Tu ciudad</b><span>Ya vive gente aquí: hay que ponerle nombre y bandera. <u>Elegir</u></span>' : mine ? `${face(mine)}<div><b>Tu humano</b><span>${esc(mine.name)} llegó antes que nadie. Puedes elegir su aspecto y su nombre. <u>Crear</u></span></div>` : `${face(say[0])}<div><b>${esc(say[0].name)}</b><span>${esc(say[1])} <u>Ver</u></span></div>`;
    el.addEventListener('click', () => { R.audio.play('shield'); if (name) showNaming(showCity); else if (mine) showHuman(city, 0, showCity); else showAlbum(); });
    box.appendChild(el); drawFaces(el);
  }
  // en la ficha de una casa, quién vive en ella
  function homeCard(row, b) {
    const l = b.state === R.CITY_RULES.OK ? R.livingIn(city, b) : []; if (!l.length) return;
    row.insertAdjacentHTML('beforebegin', homesHtml(l, true)); drawFaces(row.parentNode); canChange(row.parentNode, showCity);
  }
  const change = (p) => `<button class="ghost mini" data-who="${p.i}" aria-label="Cambiar el aspecto de ${esc(p.name)}">Cambiar</button>`;
  const canChange = (box, back) => box.querySelectorAll('[data-who]').forEach((el) => el.addEventListener('click', () => { R.audio.play('shield'); showHuman(city, +el.dataset.who, back); }));
  const homesHtml = (l, edit) => `<div class="homes">${l.map((p) => `<div>${face(p)}<span><b>${esc(p.name)}</b> trabaja en ${esc(p.work)}. Le gusta${/^(los|las) /.test(p.likes) ? 'n' : ''} ${esc(p.likes)}.</span>${edit ? change(p) : ''}</div>`).join('')}</div>`;
  // en la de un mural, qué cuenta; el dibujo se puede cambiar por otro recuerdo
  function muralCard(row, b, act) {
    const id = b.art || 'abrazo', e = R.diary.find(city, id), el = document.createElement('div'), n = R.diary.paintable(city).length;
    el.className = 'm-card'; el.innerHTML = `<canvas width="112" height="140"></canvas><div><b>${e ? esc(R.diary.say(e, city)) : 'De la mano'}</b><div class="small">${e ? R.diary.when(e) + '. ' : ''}${n ? 'Los murales pintan lo que pasa en tu partida.' : 'Cuando pase algo que merezca la pena, se podrá pintar aquí.'}</div></div>`;
    drawIn(el.firstChild, R.muralImage(city, id));
    if (n) { const bt = document.createElement('button'); bt.className = 'mini'; bt.textContent = 'Cambiar el dibujo'; bt.addEventListener('click', act(() => R.diary.turn(city, b), 'catch')); el.lastChild.appendChild(bt); }
    row.before(el);
  }

  let cardBlob = null, cardNo = 0;
  const fileName = (ext) => 'renacer-' + R.cityName(city).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.' + ext;
  const shareText = () => `${R.cityName(city)}: ${R.styleOf(city).title.replace(/^./, (c) => c.toLowerCase())}. Mi ciudad en Renacer.${myLink() ? `\nVisítala: ${myLink()}` : ''}`;
  // el enlace lleva la ciudad tal como está ahora (js/enlace.js)
  const myLink = () => R.linkTo(R.packCity(city, lookNow(), gifts()));
  const SAID = { ok: '', no: '', mal: 'No se ha podido. Prueba otra vez o haz una captura de pantalla.', galeria: 'Guardado en la galería, en la carpeta Renacer.', descarga: 'Guardado en las descargas.' };
  // la postal se prepara al entrar: el menú de compartir solo se abre si ya está lista cuando se toca el botón
  async function drawCard() {
    const no = ++cardNo; cardBlob = null; $('a-share').disabled = $('a-save').disabled = true;
    const c = await R.postcard(city, totalAtm(), lookNow()); if (no !== cardNo) return;
    $('a-card').getContext('2d').drawImage(c, 0, 0);
    const blob = await R.toBlob(c); if (no !== cardNo) return;
    cardBlob = blob; $('a-share').disabled = $('a-save').disabled = !blob; $('a-share').classList.toggle('hidden', !!blob && !R.canShare(blob, fileName('png')));
  }
  function showAlbum(top = true) {
    state = 'album'; R.diary.look(city, save.runs); R.diary.hang(city); persist();
    const st = R.styleOf(city), id = city.d.id, folk = R.folks(city), log = R.diary.list(city).slice().sort((a, b) => b.r - a.r), pic = R.diary.pick(city);
    drawFlag($('a-flag'), 102, 96); $('a-name').textContent = R.cityName(city); $('a-style').textContent = st.title; $('a-motto').textContent = id ? `«${id.motto}»` : '';
    $('a-rename').textContent = id ? 'Cambiar nombre y bandera' : 'Ponerle nombre y bandera'; $('a-rename').classList.toggle('hidden', !canName()); $('a-rename').className = id ? 'ghost mini' : canName() ? 'big' : 'hidden';
    $('a-say').textContent = ''; $('a-link').classList.toggle('hidden', !myLink());
    $('a-folk').innerHTML = !folk.length ? '<h3>Vecinos</h3><p class="small">Todavía no vive nadie. Cuando llegue gente, aquí verás quién es y qué opina de tu ciudad.</p>' :
      `<h3>Tu humano</h3><div class="quote">${face(folk[0])}<div><b>${esc(folk[0].name)}</b><p>llegó antes que nadie${city.id === 'piedra' ? ' y acompaña al robot en la historia' : ''}.</p></div>${change(folk[0])}</div>` +
      `<h3>Lo que dicen los vecinos</h3>${R.gossip(city).map(([p, t]) => `<div class="quote">${face(p)}<div><b>${esc(p.name)}</b><p>${esc(t)}</p></div></div>`).join('')}` +
      `<details class="all"><summary>${folk.length === 1 ? 'La única persona que vive aquí' : `Todos los vecinos: ${folk.length}`}</summary><div>${folk.map((p) => `<div>${face(p)}<span><b>${esc(p.name)}</b>${p.i ? '' : ' · llegó antes que nadie'}<br>Trabaja en ${esc(p.work)}. Le gusta${/^(los|las) /.test(p.likes) ? 'n' : ''} ${esc(p.likes)}.</span>${change(p)}</div>`).join('')}</div></details>`;
    $('a-log').innerHTML = `<h3>Diario</h3>${log.length ? '<p class="small">Toca un recuerdo para que salga en la postal.</p>' : '<p class="small">Está en blanco. Aquí se apuntará lo que pase: tu mejor combo, quién llega, qué se cae.</p>'}<div class="memos" role="radiogroup" aria-label="Recuerdo de la postal"></div>`;
    for (const e of log) {
      const el = document.createElement('button'), k = R.diary.idOf(e); el.className = 'memo'; el.setAttribute('role', 'radio'); el.setAttribute('aria-checked', pic === k);
      el.innerHTML = `<canvas width="112" height="140"></canvas><b>${R.diary.when(e)}</b><span>${esc(R.diary.say(e, city))}</span>`; drawIn(el.firstChild, R.muralImage(city, k));
      el.addEventListener('click', () => { city.d.pic = k; persist(); R.audio.play('catch'); for (const o of el.parentNode.children) o.setAttribute('aria-checked', o === el); drawCard(); });
      $('a-log').lastChild.appendChild(el);
    }
    drawFaces($('a-folk')); canChange($('a-folk'), showAlbum); showOnly('album'); if (top) $('album').scrollTop = 0; drawCard();
  }
  $('c-flag').addEventListener('click', () => { R.audio.play('shield'); showAlbum(); });
  $('a-ok').addEventListener('click', () => { cardNo++; R.audio.play('shield'); showCity(); });
  $('a-rename').addEventListener('click', () => { R.audio.play('shield'); showNaming(showAlbum); });
  $('a-share').addEventListener('click', async () => { if (cardBlob) $('a-say').textContent = SAID[await R.shareFile(cardBlob, fileName('png'), shareText())]; });
  $('a-save').addEventListener('click', async () => { if (cardBlob) $('a-say').textContent = SAID[await R.saveFile(cardBlob, fileName('png'))]; });

  $('a-link').addEventListener('click', async () => { R.audio.play('catch'); $('a-say').textContent = await R.copyText(myLink()) ? 'Enlace copiado. Quien lo abra verá tu ciudad como está ahora.' : 'No se ha podido copiar. Usa «Compartir postal»: el enlace va con ella.'; });

  // ---------- de visita en la ciudad de otra persona (js/enlace.js) ----------
  // es una copia aparte: no toca la partida de quien mira
  let guest = null, guestT = 0;
  function showVisit(code) {
    const g = R.unpackCity(code); $('link-bad').classList.toggle('hidden', !!g);
    if (!g) { R.linkGone(); return; }
    if (state === 'rain' || state === 'pausa') activePointer = null;
    if (state === 'pelicula') closeFilm();
    const s = Object.assign(freshSave(), { at: g.at, runs: g.runs, city: g.city, cities: {}, robot: {}, map: 8, diary: true, story: { step: 0, made: {} } }); for (const m of ALL_MATS) s.stock[m] = 50;
    const c = new R.City(s); new R.Plant(s, c); new R.Story(s, c);
    guest = { city: c, look: g.look, gifts: g.gifts }; state = 'visita'; cardNo++; fingers.clear(); hideFeat();
    R.setPaint(gifts()); R.setLook(g.look); openVisit();
    const st = R.styleOf(c), id = c.d.id; $('i-flag').classList.toggle('hidden', !id); if (id) drawIn($('i-flag'), R.flagImage(id.flag));
    $('i-name').textContent = R.cityName(c); $('i-style').textContent = id ? `«${id.motto}»` : st.title;
    $('i-sum').textContent = `${many(s.runs, 'lluvia', 'lluvias')} · ${many(c.pop, 'vecino', 'vecinos')} · ${c.atm} % de aire`;
    $('i-go').textContent = save.runs ? 'Ir a mi partida' : 'Construye tu propia ciudad';
    showOnly('visita'); visitCard();
  }
  function openVisit() { H = computeH(); sizeCanvas(CITY_ZOOM); view = new R.CityView(guest.city, Math.round(W * Z), Math.round(H * Z), guest.city.atm / 100, guest.look, true); view.photo = true; }
  function tapVisit(p) { view.tap(p.x, p.y); R.audio.play('shield'); visitCard(); }
  // abajo: lo que se ha tocado o, si no, lo que dice alguien que vive allí
  function visitCard() {
    const c = guest.city, b = view.sel && c.at(view.sel.c, view.sel.r), box = $('i-card'), say = R.gossip(c);
    if (!b) {
      const q = say[guestT++ % (say.length || 1)];
      box.innerHTML = `<p class="small">Estás de visita. Toca una casa para ver quién vive en ella, o un mural.</p>${q ? `<div class="quote">${face(q[0])}<div><b>${esc(q[0].name)}</b><p>${esc(q[1])}</p></div></div>` : ''}`;
    } else {
      const D = R.BUILDINGS[b.type], e = b.type === 'mural' && R.diary.find(c, b.art), l = b.state === 'ok' ? R.livingIn(c, b) : [], why = { averiado: 'Averiado en la última lluvia.', destruido: 'Destruido en la última lluvia.' }[b.state];
      box.innerHTML = b.type === 'mural' ? `<div class="m-card"><canvas width="112" height="140"></canvas><div><b>${e ? esc(R.diary.say(e, c)) : 'De la mano'}</b><div class="small">${e ? R.diary.when(e) + '. ' : ''}Los murales pintan lo que ha pasado en esta ciudad.</div></div></div>`
        : `<b class="i-what">${D.name}${b.big ? ' grande' : ''}</b>${why ? `<p class="small">${why}</p>` : l.length ? homesHtml(l) : `<p class="small">${D.beds ? 'Todavía no vive nadie aquí.' : esc(D.desc)}</p>`}`;
      if (b.type === 'mural') drawIn(box.querySelector('canvas'), R.muralImage(c, b.art));
    }
    drawFaces(box, c); document.querySelector('#visita .c-panel').scrollTop = 0;
  }
  function leaveVisit() { guest = null; R.linkGone(); view = null; state = 'title'; showTitle(); }
  $('i-go').addEventListener('click', () => { R.audio.play('shield'); leaveVisit(); });
  $('i-in').addEventListener('click', () => view.zoom(1.4)); $('i-out').addEventListener('click', () => view.zoom(1 / 1.4));
  const openLink = () => { const code = R.linkHere(); if (code !== null) showVisit(code); };
  window.addEventListener('hashchange', openLink); // otro enlace con el juego ya abierto

  // ---------- la web: se visitan ciudades y se juega a la de piedra ----------
  if (R.WEB) {
    $('f-app').innerHTML = `Aquí acaba la versión web. El viaje sigue en la app de Android, con otras cuatro ciudades${R.STORE ? `: <a href="${R.STORE}">descárgala</a>` : ', muy pronto'}. Podrás llevarte esta partida: en Ajustes, «Pasar la partida a otro sitio».`;
    $('lab').classList.add('hidden');
    $('btn-web').classList.remove('hidden'); // la web que aloja el juego, en la carpeta de arriba
  }

  // ---------- crear un humano: cómo es y cómo se llama (js/gente.js). Se ve en la ciudad, en los murales y en la historia ----------
  const MAKE = [
    ['Cara', [['s', 'Piel', 'color'], ['specs', 'Gafas', 'cara'], ['beard', 'Barba', 'cara']]],
    ['Pelo', [['cut', 'Peinado', 'cara'], ['h', 'Color', 'color']]],
    ['Gorro', [['hat', 'En la cabeza', 'cara'], ['scarf', 'Bufanda', 'color']]],
    ['Ropa', [['wear', 'Ropa', 'cuerpo'], ['coat', 'Color', 'color']]],
  ];
  const MADE = {
    s: ['Muy clara', 'Clara', 'Dorada', 'Tostada', 'Morena', 'Oscura'], specs: ['Sin gafas', 'Con gafas'], beard: ['Sin barba', 'Con barba'],
    cut: ['Corto', 'Rizado', 'Largo', 'Moño', 'Largo con moño', 'Sin pelo'], h: ['Negro', 'Castaño oscuro', 'Castaño', 'Pelirrojo', 'Rubio', 'Cano', 'Rosa', 'Azul'],
    hat: ['Nada', 'Casco', 'Sombrero de paja', 'Boina', 'Gorro de lana', 'Gorra', 'Pañuelo'], scarf: ['Sin bufanda', 'Amarilla', 'Roja', 'Turquesa', 'Morada', 'Crema'],
    wear: ['De taller', 'De huerta', 'De artista', 'Abrigo'], coat: ['Azul', 'Verde', 'Morado', 'Rojo', 'Naranja', 'Turquesa', 'Rosa', 'Gris'],
  };
  let making = null; // { of: la ciudad, i: el puesto en que llegó, back: adónde se vuelve, first: está llamando a la puerta, q: los rasgos }
  function showHuman(of, i, back, first) {
    const p = R.folk(of, i); making = { of, i, back, first, kind: p.kind, name: p.name, q: R.FOLK.toParts(p.look), tab: 0, t: 0, shot: '', pal: i === 0 && of.d === R.tale.home(save).d };
    state = 'humano'; hideFeat();
    $('u-title').textContent = first ? '¿QUIÉN LLAMA?' : '¿CÓMO ES?';
    $('u-lore').textContent = first ? 'Alguien se ha atrevido a venir. Acompañará al robot en toda la historia: créalo a tu gusto.' : making.pal ? 'Así saldrá en la ciudad, en los murales y en la historia.' : 'Así saldrá en la ciudad y en los murales.';
    $('u-ok').textContent = first ? 'Que pase' : 'Guardar'; $('u-back').textContent = first ? 'Más tarde' : 'Volver';
    $('u-name').value = p.name; $('u-story').classList.toggle('hidden', !making.pal); drawMake(); nameNote();
    showOnly('humano'); $('humano').scrollTop = 0;
  }
  // un nombre escrito a mano no viaja en el enlace (js/enlace.js): allí sale el que tenía
  function nameNote() { const n = R.FOLK.clean($('u-name').value); $('u-note').textContent = n && !R.FOLK.listed(n) && myLink() ? 'Quien visite tu ciudad con el enlace verá otro nombre: en él solo caben los de la lista.' : ''; }
  // en «Pelo» se enseña sin gorro, para que se vea
  const makeLook = (more) => R.FOLK.toLook(Object.assign({}, making.q, MAKE[making.tab][0] === 'Pelo' ? { hat: 0 } : {}, more), making.kind);
  function drawMake() {
    const u = making, box = $('u-parts'); $('u-tabs').innerHTML = ''; box.innerHTML = '';
    MAKE.forEach(([name], j) => {
      const el = document.createElement('button'); el.textContent = name; el.setAttribute('role', 'tab'); el.setAttribute('aria-selected', j === u.tab);
      el.addEventListener('click', () => { u.tab = j; R.audio.play('shield'); drawMake(); }); $('u-tabs').appendChild(el);
    });
    for (const [k, title, how] of MAKE[u.tab][1]) {
      if (k === 'h' && u.q.cut === 5 && !u.q.beard) continue; // sin pelo ni barba no hay qué teñir
      const g = document.createElement('div'); g.className = 'u-part ' + how + (MADE[k].length === 2 ? ' half' : ''); g.style.setProperty('--n', MADE[k].length); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', title); g.innerHTML = `<b>${title}</b><div></div>`;
      MADE[k].forEach((say, v) => {
        const el = document.createElement('button'); el.setAttribute('role', 'radio'); el.setAttribute('aria-checked', u.q[k] === v); el.setAttribute('aria-label', say); el.title = say;
        if (how === 'color') { const c = R.TINTS[k][v]; if (c) el.style.setProperty('--c', '#' + c.toString(16).padStart(6, '0')); else el.className = 'none'; } else {
          const look = makeLook({ [k]: v }), img = how === 'cara' ? R.portrait(look) : R.neighbour(u.kind, 'quieto', look, 0, 1.5), cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; cv.getContext('2d').drawImage(img, 0, 0); el.appendChild(cv);
        }
        el.addEventListener('click', () => { u.q[k] = v; u.t = 0; R.audio.play('catch'); drawMake(); const now = $('u-parts').querySelector(`[data-k="${k}"][aria-checked="true"]`); if (now) now.focus({ preventScroll: true }); });
        el.dataset.k = k; g.lastChild.appendChild(el);
      });
      box.appendChild(g);
    }
    u.shot = ''; u.ink = u.pal ? 0.12 : -1; updateHuman(0);
  }
  // saluda, se queda de pie y da un paseo; el fondo pasa por detrás
  function updateHuman(dt) {
    const u = making; if (!u) return; u.t += dt;
    const t = calm.matches ? 1.5 : u.t % 7, walk = t > 3.4, f = !walk ? 0 : t < 5.2 ? 1 : -1, step = Math.floor(u.t * 7), pose = walk ? step % 4 : t < 1.1 ? 'arriba' : 'quieto', x = !walk ? 0 : t < 5.2 ? (t - 3.4) * 20 : 36 - (t - 5.2) * 20, shot = [pose, f, Math.round(x)].join();
    if (shot !== u.shot) { u.shot = shot; makeScene($('u-now').getContext('2d'), R.neighbour(u.kind, pose, makeLook(), f, 1), Math.round(x)); }
    if (u.ink >= 0 && (u.ink -= Math.max(dt, 0.001)) < 0) { // el de la historia cuesta más: se dibuja cuando se deja de tocar
      const c = $('u-tale').getContext('2d'), W = 156, H = 156, g = c.createLinearGradient(0, 0, 0, H); [[0, '#3c3c74'], [0.45, '#a4607c'], [0.8, '#f0a070'], [1, '#f8c890']].forEach(([a, b]) => g.addColorStop(a, b)); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = '#5c3c64'; for (const [a, w, h] of [[0, 26, 44], [30, 10, 78], [44, 34, 36], [112, 12, 92], [126, 30, 52]]) c.fillRect(a, H - h, w, h); c.fillStyle = '#ffd890'; for (const [a, b] of [[6, 122], [14, 122], [6, 132], [52, 128], [62, 128], [134, 114], [144, 124]]) c.fillRect(a, b, 4, 4);
      const [img, a, b] = R.figure(makeLook(), { x: 86, y: 326, T: 302, o: { f: 1, pack: false, arm: [[-9, -71], [-15, -62]], ha: -0.4, arm2: [[3, -70], [2, -58]], viento: 0.5 }, v: { rim: [[0xffe0b0, 1.4, -0.2, 0.92], [0x8c90e0, -1, 0, 0.5]] } }, W, H); c.drawImage(img, a, b);
    }
  }
  function makeScene(c, img, x) {
    const k = 3, W = 52, H = 52, r = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(a * k, b * k, w * k, h * k); }, wrap = (a, n) => (((a - Math.round(x / 2)) % n) + n) % n;
    c.imageSmoothingEnabled = false; r(0, 0, W, H, '#8cd0f4'); r(0, 14, W, 12, '#acdff8'); r(0, 26, W, 10, '#cceefc');
    for (const [a, w, h, col] of [[2, 11, 15, '#e8b890'], [17, 9, 22, '#b4c4dc'], [34, 13, 12, '#e89c8c'], [54, 10, 19, '#9cc4b4']]) { const X = wrap(a, 68) - 8; r(X, 37 - h, w, h, col); r(X, 37 - h, w, 1, '#ffffff'); for (let b = 40 - h; b < 35; b += 4) for (let q = 2; q < w - 2; q += 3) r(X + q, b, 1, 2, '#fff4b8'); }
    r(0, 37, W, 15, '#7cc868'); r(0, 37, W, 1, '#b0e890'); r(0, 43, W, 6, '#b4b8c8'); r(0, 43, W, 1, '#d8dce8'); r(0, 49, W, 1, '#8c90a8'); for (const a of [0, 13, 26, 39, 52]) r(wrap(a, 65) - 8, 46, 5, 1, '#e8ecf4');
    c.globalAlpha = 0.3; r(18, 46, 16, 2, '#2a3142'); c.globalAlpha = 1;
    c.drawImage(img, 6, 0, img.width * k, img.height * k);
  }
  $('u-name').addEventListener('input', nameNote);
  $('u-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  $('u-other').addEventListener('click', () => { const was = $('u-name').value; for (let i = 0; i < 9 && $('u-name').value === was; i++) $('u-name').value = R.FOLK.name(making.of.d.face); R.audio.play('catch'); nameNote(); });
  $('u-rand').addEventListener('click', () => { making.q = R.FOLK.random(); making.t = 0; R.audio.play('shield'); drawMake(); });
  const endHuman = (later) => { const { back, pal } = making; if (pal && !later) save.met = true; making = null; persist(); back(); }; // save.met: ya se ha creado al primero, o se ha mirado; si no, la ciudad lo recuerda
  $('u-back').addEventListener('click', () => { R.audio.play('shield'); endHuman(making.first); });
  $('u-ok').addEventListener('click', () => { const { of, i, q, name } = making; R.setOwn(of, i, R.FOLK.clean($('u-name').value) || name, q); R.audio.play('end'); endHuman(); });

  // ---------- nombre, bandera y lema: el juego propone y el jugador elige ----------
  let naming = null;
  function showNaming(back) {
    state = 'nombre'; naming = { back, roll: city.d.id ? 1 + (city.d.id.roll || 0) : 0, at: [0, 0, 0] };
    drawNaming(); showOnly('nombre'); $('nombre').scrollTop = 0;
  }
  function drawNaming() {
    const n = naming; n.list = R.proposals(city, n.roll); $('b-lore').textContent = `Tus vecinos han pensado en cómo es: ${R.styleOf(city).title.replace(/^./, (c) => c.toLowerCase())}.`;
    [['b-names', n.list.names], ['b-flags', n.list.flags], ['b-mottos', n.list.mottos]].forEach(([box, l], i) => {
      $(box).innerHTML = '';
      l.forEach((v, j) => {
        const el = document.createElement('button'); el.setAttribute('role', 'radio'); el.setAttribute('aria-checked', n.at[i] === j);
        if (i === 1) { el.innerHTML = '<canvas width="102" height="96"></canvas>'; el.setAttribute('aria-label', 'Bandera ' + (j + 1)); drawIn(el.firstChild, R.flagImage(v)); } else el.textContent = i ? `«${v}»` : v;
        el.addEventListener('click', () => { n.at[i] = j; R.audio.play('catch'); for (const o of $(box).children) o.setAttribute('aria-checked', o === el); });
        $(box).appendChild(el);
      });
    });
  }
  $('b-more').addEventListener('click', () => { naming.roll++; naming.at = [0, 0, 0]; R.audio.play('shield'); drawNaming(); });
  $('b-back').addEventListener('click', () => { R.audio.play('shield'); naming.back(); });
  $('b-ok').addEventListener('click', () => { const { list: l, at, roll, back } = naming; city.d.id = { name: l.names[at[0]], flag: l.flags[at[1]], motto: l.mottos[at[2]], roll }; city.version++; persist(); R.audio.play('end'); back(); });

  // ---------- el vídeo: se graba mientras se ve ----------
  let film = null;
  async function showFilm() {
    const me = film = { t: 0, on: false }; state = 'pelicula'; cardNo++;
    showOnly('pelicula'); $('pelicula').scrollTop = 0; for (const id of ['v-share', 'v-save', 'v-again']) $(id).classList.add('hidden');
    const cv = $('v-canvas'), c = cv.getContext('2d'); c.fillStyle = '#1c2438'; c.fillRect(0, 0, cv.width, cv.height);
    $('v-say').textContent = 'Recordando cómo empezó…';
    const f = await R.film(city, totalAtm(), lookNow(), (k) => { if (film === me) $('v-say').textContent = `Recordando cómo empezó… ${Math.round(k * 100)} %`; }, () => film !== me);
    if (!f || film !== me) return;
    me.f = f; playFilm(true);
  }
  async function playFilm(record) {
    const me = film, cv = $('v-canvas'); me.t = 0; me.f.draw(cv, 0); me.on = true;
    if (!record) return;
    me.rec = R.recordCanvas(cv); $('v-say').textContent = me.rec ? 'Grabando…' : 'Este dispositivo no deja guardar el vídeo. Puedes grabar la pantalla mientras lo ves.';
    if (!me.rec) return;
    const blob = await me.rec.done; me.rec = null; if (film !== me) return;
    me.blob = me.cut ? null : blob; $('v-again').classList.remove('hidden');
    if (!me.blob) { $('v-say').textContent = 'No se ha podido grabar. Toca «Volver» y prueba otra vez.'; return; }
    me.name = fileName(/mp4/.test(blob.type) ? 'mp4' : 'webm'); $('v-save').classList.remove('hidden'); $('v-share').classList.toggle('hidden', !R.canShare(blob, me.name)); $('v-say').textContent = 'Listo.';
  }
  function updateFilm(dt) {
    const me = film; if (!me || !me.on) return;
    me.t += Math.min(dt, 0.1);
    if (me.t < me.f.secs) return me.f.draw($('v-canvas'), me.t);
    me.on = false; if (me.rec) me.rec.stop(); else $('v-again').classList.remove('hidden');
  }
  function closeFilm() { const me = film; film = null; if (me && me.rec) me.rec.stop(); }
  $('a-film').addEventListener('click', () => { R.audio.play('shield'); showFilm(); });
  $('v-ok').addEventListener('click', () => { closeFilm(); R.audio.play('shield'); showAlbum(); });
  $('v-again').addEventListener('click', () => { $('v-again').classList.add('hidden'); playFilm(false); });
  $('v-share').addEventListener('click', async () => { if (film && film.blob) $('v-say').textContent = SAID[await R.shareFile(film.blob, film.name, shareText())]; });
  $('v-save').addEventListener('click', async () => { if (film && film.blob) $('v-say').textContent = SAID[await R.saveFile(film.blob, film.name)]; });

  // ---------- lo que explica cada color ----------
  const little = (k) => R.matIcon(k).replace('class="ic"', 'class="ic s"');
  const folk = {}, one = (kind) => folk[kind] || (folk[kind] = `<i class="ic p" style="background-image:url(${R.headSprite(kind).toDataURL()})"></i>`);
  // en una línea, qué gasta y qué da un edificio
  function gist(type) {
    const m = R.MACHINES.find((o) => o.id === type), side = (o) => Object.entries(o).map(([k, v]) => `<span class="nb">${v}${little(k)}</span>`).join('');
    return m ? `${side(m.in)}<span class="nb">→</span>${side(R.machineOut(m, save))}` : R.BUILDINGS[type].gist.replace(/(\S*)\{(\w+)\}/g, (_, n, k) => `<span class="nb">${n}${k === 'h' ? one('agricultor') : k === 'm' ? one('maquina') : k === 'e' ? BOLT : little(k)}</span>`);
  }
  const listed = (l) => l.length > 1 ? l.slice(0, -1).join(', ') + (/^h?i[^ae]/i.test(l[l.length - 1]) ? ' e ' : ' y ') + l[l.length - 1] : l[0] || '';
  // una manzana: lo que hace el edificio elegido por los demás y cómo está el aire. En un solar vacío, lo que le llegaría
  function blockHtml(q, b) {
    const say = [], [watts] = q.spare.map(Math.floor), free = 4 - q.used, D = R.BUILDINGS, w = plant.web, home = b && (D[b.type].beds || D[b.type].robots), air = !b || D[b.type].beds || D[b.type].kind === 'vida' && !D[b.type].machine;
    const gen = b && w.power.src.find((o) => o.b === b), from = b && w.hands.src.find((o) => o.b === b), left = gen && gen.cap - gen.to.length;
    if (gen) say.push([gen.to.length ? 'yes' : '', `Usan ${gen.to.length} de sus ${gen.cap} de energía. ${left ? `Quedan ${left} para lo que pongas cerca` : 'No le queda más: para seguir creciendo hace falta otro'}.`]);
    else if (from && from.to.length) say.push(['yes', `Da manos a ${many(from.to.length, 'máquina', 'máquinas')}: hacen un trabajo más por lluvia.`]);
    else if (home && city.works(b) && !city.occupied(b)) say.push(['', 'Cuando se mude alguien aquí, dará manos a las máquinas cercanas.']);
    if (!b) say.push(['', `Se conecta con las manzanas de borde azul. ${watts > 0 ? `Aquí ${watts > 1 ? 'llegan' : 'llega'} ${watts} de energía libre` : 'Aquí no llega energía libre: haría falta un generador cerca'}.`]);
    if (!air) return say.length ? `<div class="blk">${say.map(([c, t]) => `<div class="small ${c}">${t}</div>`).join('')}</div>` : '';
    if (q.full) say.push(['yes', 'Casas con aire limpio: viene un humano más en cada lluvia.']);
    else if (q.smoke) say.push(['no', `Llega más humo (${q.dirt}) del que se limpia (${q.clean}): viene un humano menos en cada lluvia. Pon algo verde aquí o al lado, o aleja las casas.`]);
    else if (q.homes) say.push(['', q.homes < 2 ? 'Con 2 casas y aire limpio aquí, viene un humano más en cada lluvia.' : 'Falta algo verde aquí o al lado, como un huerto, para que venga un humano más.']);
    else if (free && q.dirt > q.clean) say.push(['', 'Aquí llega humo: mal sitio para una casa, bueno para trabajar.']);
    else if (free) say.push(['', 'Aire limpio: buen sitio para casas.']);
    return `<div class="blk">${say.map(([c, t]) => `<div class="small ${c}">${t}</div>`).join('')}</div>`;
  }
  // qué enseñar primero en una casilla vacía: lo que más falta hace ahí
  function buildOrder(q) {
    const all = ['trabajo', 'casa', 'vida', 'barrio'], near = [[q.a, q.b], ...plant.beside(q.a, q.b)].map((o) => o.join()), poor = plant.dark.filter((b) => near.includes(plant.parcel(b.c, b.r).join()));
    const first = q.smoke || (q.homes >= 2 && !q.full) ? 'vida' : poor.length || (story.mission && story.mission.id === 'm-luz') ? 'trabajo' : (q.dirt <= q.clean && q.homes === 1) || (story.mission && story.mission.el === 'vivienda') ? 'casa' : story.mission && story.mission.el && (R.BUILDINGS[story.mission.el] || {}).kind;
    return first ? [first, ...all.filter((k) => k !== first)] : all;
  }
  // ---------- las pestañas: cada una enseña una sola cosa en el mapa y la explica en el panel ----------
  const LENSES = [['', 'Ciudad', ''], ['produccion', 'Producción', '#ff9a4c'], ['energia', 'Energía', '#5cc8ff'], ['cadenas', 'Cadenas', '#ff9a4c'], ['humo', 'Humo', '#8a8494']];
  function drawTabs() {
    const mach = plant.list.length > 0, list = LENSES.filter(([id]) => mach || (plant.watts.cap && (id === 'energia' || id === ''))), box = $('c-tabs'), key = list.length + '|' + (view.lens || '');
    if (!list.length) view.lens = '';
    if (box.dataset.key === key) return;
    box.dataset.key = key; box.innerHTML = '';
    for (const [id, name, col] of list) {
      const el = document.createElement('button');
      el.textContent = name; el.setAttribute('role', 'tab'); el.setAttribute('aria-selected', (view.lens || '') === id); if (col) el.style.setProperty('--k', col);
      el.addEventListener('click', () => { view.lens = id; R.audio.play('shield'); refreshCity(); document.querySelector('.c-panel').scrollTop = 0; });
      box.appendChild(el);
    }
  }
  const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
  const row = (col, n, text) => `<div class="lens" style="--k:${col}"><i>${n}</i><span>${text}</span></div>`;
  function lensPanel(box) {
    const N = R.NET, w = plant.web, on = plant.list.filter((o) => plant.ok(o)), name = (o) => R.BUILDINGS[o.type].name + (o.big ? ' grande' : ''), sees = [];
    const see = (b, kind, text) => sees.push([b, kind, text]);
    let html = '';
    if (view.lens === 'produccion') html = productionHtml();
    else if (view.lens === 'energia') {
      const sum = (l) => l.reduce((n, q) => n + q.to.length, 0) + '/' + l.reduce((n, q) => n + q.cap, 0), poor = plant.dark, all = plant.watts;
      html = `<b>La ciudad gasta ${all.use} de energía y tiene ${all.cap}</b><div class="small">Gastan 1 las casas, las máquinas, la planta de atmósfera, la plaza y el jardín; ${city.known('pisos') || city.offers('mixta') ? `los pisos${city.offers('mixta') ? ' y la torre mixta' : ''}, 2; ` : ''}una fábrica grande, ${N.BIG.need}. Sin energía, una casa se queda a oscuras y no se muda nadie; lo demás va a medias.</div>` +
        row('#5cc8ff', sum(w.power.src), `<b>Generadores.</b> ${listed(Object.entries(N.WATTS).filter(([t]) => city.known(t) && city.offers(t)).map(([t, n]) => `${R.BUILDINGS[t].name.toLowerCase()} ${n}`)).replace(/^./, (c) => c.toUpperCase())}. Llegan a las manzanas con borde azul.`) + row('#ffd24d', sum(w.hands.src), `<b>Manos.</b> Son un extra: cada casa con gente ayuda a ${N.HANDS} máquinas cercanas, que hacen ${N.JOBS + N.EXTRA} trabajos por lluvia en vez de ${N.JOBS}.`) +
        `<div class="small ${poor.length ? 'no' : 'yes'}">${poor.length ? `Sin energía: ${many(poor.length, 'edificio', 'edificios')}. ${all.cap >= all.use ? 'Hay de sobra, pero lejos: acércalos a un generador.' : 'Hace falta otro generador cerca.'}` : 'Hay energía para todo.'}</div>`;
      for (const o of poor) see(o, R.BUILDINGS[o.type].kind, `${name(o)}: ${city.places(o, 'beds') || city.places(o, 'robots') ? 'a oscuras' : 'va a medias'}`);
    } else if (view.lens === 'cadenas') {
      html = `<b>Máquinas iguales, juntas, dan más</b><div class="small">Se unen solas si están en la misma manzana o en dos que se tocan. Cada una de más da un ${N.CHAIN * 100}% a todas, hasta un ${N.CHAIN_MAX * 100}%.</div>` + (w.chains.length ? '' : '<div class="small">Aún no hay ninguna cadena: construye otra máquina igual que una que ya tengas, al lado.</div>');
      for (const l of w.chains) { const n = plant.chainOf(l[0]), fuse = l.find((o) => plant.mates(o).length >= 3); see(fuse || l[0], 'trabajo', `${R.BUILDINGS[l[0].type].name}: cadena de ${n}, +${Math.round(Math.min(N.CHAIN_MAX, N.CHAIN * (n - 1)) * 100)}% cada una${fuse ? '. Tres se pueden fundir en una grande' : ''}`); }
    } else {
      const homes = plant.quarters.filter((q) => q.homes), bad = homes.filter((q) => q.smoke), good = homes.filter((q) => q.full);
      html = `<b>El humo espanta a la gente</b><div class="small">Las máquinas naranjas y la central de vapor ensucian su manzana y algo las que la tocan. Huertos, plantas y jardines limpian. Aleja las casas del borde rojo.</div>` +
        row('#ff6a5c', bad.length, `<b>${bad.length === 1 ? 'Manzana' : 'Manzanas'} con casas y humo.</b> ${bad.length ? `Viene${bad.length > 1 ? 'n' : ''} ${many(bad.length, 'humano menos', 'humanos menos')} en cada lluvia.` : 'Ninguna.'}`) + row('#ffd24d', good.length, `<b>${good.length === 1 ? 'Manzana' : 'Manzanas'} con aire limpio.</b> 2 casas, algo verde cerca y sin humo: un humano más en cada lluvia.`);
      for (const q of bad) see(q.list.find((o) => R.BUILDINGS[o.type].beds), 'casa', `Aquí llega ${q.dirt} de humo y se limpia ${q.clean}`);
    }
    box.innerHTML = `<div class="fc">${html}</div>`;
    for (const [b, kind, text] of sees) {
      const el = document.createElement('button');
      el.className = 'tip'; el.style.setProperty('--k', R.KINDS[kind].color); el.innerHTML = `<span>${text}. <u>Ver</u></span>`;
      el.addEventListener('click', () => { view.sel = { c: b.c, r: b.r }; view.show(b.c, b.r); R.audio.play('shield'); refreshCity(); });
      box.appendChild(el);
    }
  }
  // qué hace cada tipo de máquina, cuánto lleva desde la última lluvia y por qué está parada
  function productionHtml() {
    const types = [...new Set(plant.list.map((o) => o.type))], y = city.yields(), gives = [['aguaL', y.agua], ['oxigeno', y.oxigeno]].filter(([, n]) => n).map(([k, n]) => `+${n}\u00a0${matLabel(k, n)}`).concat(y.atm ? [`+${y.atm}%\u00a0de atmósfera`] : []);
    return '<b>Lo que hacen tus máquinas</b><div class="small">Desde la última lluvia. Trabajan solas con lo que recoges, hasta acabar los trabajos que les tocan.</div>' + types.map((t) => {
      const l = plant.list.filter((o) => o.type === t), ok = l.filter((o) => plant.ok(o)), m = machineOf(l[0]), [out, one] = Object.entries(R.machineOut(m, save))[0], n = l.reduce((q, o) => q + (o.n || 0), 0), size = l.reduce((q, o) => q + (o.big ? 3 : 1), 0);
      const can = Math.round(ok.reduce((q, o) => q + plant.jobs(o) * (one + plant.bonus(o)), 0)), busy = ok.filter((o) => o.on).length, why = ok.filter((o) => !o.on).map((o) => plant.block(o)), miss = why.find((k) => R.MAT_INFO[k]);
      const say = !ok.length ? ['no', l.length > 1 ? 'Averiadas.' : 'Averiada.'] : busy ? ['yes', ok.length > 1 ? `Trabajando ${busy} de ${ok.length}.` : 'Trabajando.'] : miss ? ['no', `Parada: falta ${matLabel(miss, 2)}.`] : why.includes('tope') ? ['', `En pausa: ya tienes ${plant.limit(t)}. Súbelo en su ficha.`] : why.includes('descanso') ? ['', 'Ha acabado: seguirá tras la próxima lluvia.'] : why.includes('parada') ? ['no', 'Parada por ti.'] : ['', ''];
      return `<div class="pr">${R.matIcon(out)}<b>${R.MAT_INFO[out].name}</b><em>+${n}${can ? ` <small>de ${can}</small>` : ''}</em><div class="small">${size > 1 ? size + ' × ' : ''}${R.BUILDINGS[t].name} · ${gist(t)} · <span class="${say[0]}">${say[1]}</span></div></div>`;
    }).join('') + (gives.length ? `<div class="small"><b>Y al acabar cada lluvia,</b> lo verde da ${listed(gives)}.</div>` : '');
  }
  const running = () => { const l = plant.list.filter((o) => plant.ok(o)); return l.filter((o) => o.on).length + '/' + l.length; };
  // qué frena la llegada de gente
  function lowText(f) {
    const peace = city.def.peace, dirty = plant.fullCount - plant.appeal, bots = peace && f.bots < f.free, offs = plant.dark.some((o) => R.BUILDINGS[o.type][bots ? 'robots' : 'beds']);
    return { casa: offs ? `Hay ${bots ? 'naves' : 'casas'} a oscuras: pon un generador cerca.` : bots ? 'Faltan máquinas: construye una nave.' : 'Falta sitio: construye casas.', vida: f.agua <= f.aire ? 'Falta agua.' : 'Falta oxígeno.', barrio: `Para que quieran venir más: ${dirty ? 'quita el humo de las casas' : 'pon casas con aire limpio'} o algo morado.` }[f.low];
  }
  // la próxima lluvia: tres cuentas, una por color, y llegan tantos como la más baja
  function forecastHtml() {
    const f = city.forecast(), K = R.KINDS, h = city.d.humans, peace = city.def.peace, tip = view.tip, s = (n) => (n === 1 ? '' : 's');
    const chip = (k, n, text) => `<button data-k="${k}" class="${k === f.low ? 'low' : ''}" aria-pressed="${tip === k}" style="--k:${K[k].color}"><b>${n}</b><span>${text}</span></button>`;
    const murals = city.working('mural'), qs = plant.appeal, plus = (n, t) => (n ? `, ${n > 0 ? '+' : '−'}${Math.abs(n)} ${t}` : '');
    const kinds = Object.entries(R.HUMANS).filter(([k]) => h[k]).map(([k, i]) => `<b class="kt" style="--k:${i.color}">${i.name} ${h[k]}</b>: ${i.desc}.`);
    const mach = plant.list.filter((o) => plant.ok(o)), fed = mach.filter((o) => plant.served(o)).length, jobs = mach.reduce((n, o) => n + plant.left(o), 0), clean = plant.fullCount, dirty = clean - qs, offs = plant.dark.filter((o) => R.BUILDINGS[o.type].beds).length;
    const lack = plant.list.map((o) => plant.ok(o) && !o.on && plant.block(o)).filter((k) => R.MAT_INFO[k]), trains = costText(plant.arriving);
    const text = {
      casa: `<b>Dónde duermen.</b> Hay ${city.free} plaza${s(city.free)} libre${s(city.free)} de ${city.beds}.${offs ? ` En ${many(offs, 'casa', 'casas')} a oscuras no se muda nadie: necesita${offs > 1 ? 'n' : ''} un generador cerca.` : ''}${peace ? ` Aquí solo vienen si hay más máquinas que humanos: ahora, ${city.machines} y ${city.pop}.` : ''} ${kinds.join(' ')}`,
      vida: `<b>Qué beben y respiran.</b> Hay agua para ${f.agua}${f.aire < 99 ? ` y aire para ${f.aire}` : ' y el aire ya se respira'}, con lo que dará la ciudad en la próxima lluvia. Cada humano gasta ${R.CITY_RULES.WATER} de agua${city.atm < R.CITY_RULES.BREATHABLE ? ` y 1 de oxígeno (con ${R.CITY_RULES.BREATHABLE}% de atmósfera ya no hará falta)` : ''}.`,
      barrio: `<b>Por qué vienen.</b> Uno siempre${plus(murals, murals > 1 ? 'por los murales' : 'por el mural')}${plus(clean, 'por casas con aire limpio')}${plus(-dirty, 'por humo en las casas')}${plus(city.happy ? 1 : 0, 'por los servicios')}${plus(R.countAll(save, 'reloj') ? 1 : 0, 'por el reloj')}.${city.servicesNeeded ? ` Servicios: <span class="${city.happy ? 'yes' : 'no'}">${city.services} de ${city.servicesNeeded}</span>${city.happy ? '' : ' que piden'}.` : ' A partir de 6 humanos pedirán servicios.'}`,
      trabajo: `<b>Con qué se construye.</b> ${mach.length ? `${fed} de ${mach.length} máquinas tienen energía: hacen ${R.NET.JOBS} trabajos por lluvia, y uno más si tienen cerca una casa con gente; las demás, solo ${R.NET.SLOW}. Ahora quedan ${jobs} trabajo${s(jobs)} por hacer.${lack.length ? ` Falta ${listed([...new Set(lack)].map((k) => R.MAT_INFO[k].name.toLowerCase()))}.` : ''}` : plant.list.length ? 'Tus máquinas están averiadas.' : 'Aún no hay máquinas.'}${trains ? ` Trenes por lluvia: ${trains}.` : ''}`,
    };
    const now = lowText(f);
    return `<div class="fc"><div class="fc-h"><span>Próxima lluvia</span><b>${f.n ? `+${f.n} humano${s(f.n)}` : 'no viene nadie'}</b></div><div class="fc-r">${chip('casa', f.casa, 'sitio')}${chip('vida', f.vida, 'agua y aire')}${chip('barrio', f.barrio, 'atractivo')}${chip('trabajo', `${fed}/${mach.length}`, 'a tope')}</div>` +
      `<div class="small">${tip ? text[tip] : `Vienen tantos como el más bajo de los tres. ${now}`}</div></div>`;
  }

  // lo que cambia a cada momento en la máquina elegida, sin rehacer los botones
  const machineOf = (b) => R.MACHINES.find((m) => m.id === b.type);
  // si le llega todo lo que necesita
  const powerLine = (b) => { const on = plant.served(b), n = plant.uses(b); return `<div class="small m-fed"><span class="${on ? 'yes' : 'no'}">${on ? `✓ Tiene energía (gasta ${n})` : `✗ ${R.BUILDINGS[b.type].kind === 'casa' ? 'A oscuras' : 'Sin energía'} (gasta ${n}): pon un generador en esta manzana o en una azul`}</span></div>`; };
  function servedHtml(b) {
    if (!plant.ok(b)) return '';
    const hands = plant.web.hands.has(b), mates = plant.mates(b).length, k = b.big ? R.NET.BIG.work : 1;
    return powerLine(b) + `<div class="small m-fed"><span class="${hands ? 'yes' : ''}">${hands ? `✓ Manos de una casa: +${R.NET.EXTRA * k} trabajo${k > 1 ? 's' : ''}` : `Con una casa con gente cerca haría ${R.NET.EXTRA * k} trabajo${k > 1 ? 's' : ''} más`}</span></div>` +
      `<div class="small"><b>${plant.jobs(b)} trabajos por lluvia</b>${plant.served(b) ? '' : `; con energía haría ${plant.jobs(b) + (R.NET.JOBS - R.NET.SLOW) * k}`}. Lleva hechos ${b.n || 0} ${matLabel(Object.keys(machineOf(b).out)[0], b.n || 0)}.</div>` + (mates === 2 ? '<div class="small">Con otra igual en esta manzana, se podrán fundir en una grande.</div>' : '');
  }
  function machineCard(box, b, act) {
    const m = machineOf(b), rec = plant.recipe(b), n = b.lvl || 1, plus = plant.bonus(b), el = document.createElement('div');
    el.className = 'mach';
    el.innerHTML = `<div class="mc"><canvas width="80" height="80"></canvas></div><div class="mi"><div class="mh"><b>${b.big ? 'Niveles ' + plant.levels(b).join(', ') : `Nivel ${n}`}</b><span class="gist">${gist(b.type)} · ${String(Math.round(rec.time * 10) / 10).replace('.', ',')}\u00a0s</span></div>${servedHtml(b)}<div class="m-x">${plus ? `<b>+${Math.round(plus * 100)}% de producto</b>` : 'Sin producto de más'}${plant.extras(b).map(([t, v, k]) => `<span style="--k:${k ? R.KINDS[k].color : '#8fa0c8'}">${t} +${Math.round(v * 100)}</span>`).join('')}</div><div class="m-bar"><s></s></div><div class="small m-why"></div>` +
      '<div class="m-row">Hasta <button aria-label="Guardar menos">−</button><b></b><button aria-label="Guardar más">+</button></div></div>';
    const [less, more] = el.querySelectorAll('button'), lim = plant.limit(b.type);
    el.querySelector('.m-row b').textContent = !lim ? 'parada' : lim === 999 ? 'sin límite' : lim;
    less.disabled = !lim; more.disabled = lim === 999;
    [less, more].forEach((q, i) => q.addEventListener('click', act(() => { city.version++; return plant.changeLimit(b.type, i ? 1 : -1); }, 'catch')));
    if (m.gesture) {
      const g = document.createElement('button');
      g.className = 'gest'; g.textContent = m.gestureName + ' ★'; g.addEventListener('click', () => openGesture(b));
      el.firstChild.appendChild(g);
    }
    box.querySelector('.actions').before(el);
  }
  // cada cuadro, sin rehacer los botones: el dibujo en marcha, cuánto lleva y por qué está parada
  function refreshMachine(t) {
    const b = view.sel && city.at(view.sel.c, view.sel.r), card = b && document.querySelector('#c-info .mach');
    if (!card) return;
    const m = machineOf(b), w = b.on ? '' : plant.block(b), k = b.on ? Math.min(1, b.t / plant.recipe(b).time) : 0, left = plant.left(b), pop = plant.pops.find((o) => o.b === b && o.t >= 0);
    R.drawMachine(card.querySelector('canvas').getContext('2d'), b.type, t, !!b.on, pop ? Math.max(0, 0.6 - pop.t) : 0, false, lookNow(), k);
    card.querySelector('.m-bar s').style.width = k * 100 + '%';
    put(card.querySelector('.m-why'), b.on ? `Trabajando. ${left ? `Le queda${left > 1 ? 'n' : ''} ${left} más` : 'Es el último'} hasta la próxima lluvia.` : w === 'descanso' ? 'Ha hecho todo su trabajo: seguirá tras la próxima lluvia.' : w === 'parada' ? 'Parada.' : w === 'avería' ? 'Averiada.' : w === 'tope' ? `En pausa: ya tienes ${plant.limit(b.type)}.` : w ? `Espera más ${matLabel(w, 2)}${save.stock[w] ? `: guarda ${plant.spare(w)} ${plant.wanted(w) ? 'para la misión' : 'para otras cosas'}` : ''}.` : '');
    const g = card.querySelector('.gest'); if (g) g.disabled = !plant.canGesture(b);
  }

  // ---------- entrada ----------
  let activePointer = null;
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W * Z, y: ((e.clientY - r.top) / r.height) * H * Z };
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (onMap()) {
      const p = toLogical(e);
      e.preventDefault();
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
        const was = prizes();
        if (view.sel && plant.move(going, view.sel.c, view.sel.r)) {
          const best = prizes().find((k) => !was.includes(k));
          if (best) view.cheer(...best.split(',').slice(0, 2).map(Number));
          R.audio.play(best ? 'end' : 'thud'); persist();
        }
      }
      R.audio.play('shield');
      refreshCity();
  }
  canvas.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (f && onMap()) {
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
      if (!dragged && e.type === 'pointerup' && onMap()) (state === 'ciudad' ? tapCity : tapVisit)({ x: f.sx, y: f.sy });
      return;
    }
    if (e.pointerId !== activePointer) return;
    activePointer = null;
    if (game) game.pointerUp(e.type === 'pointercancel');
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (e) => { if (!onMap()) return; const p = toLogical(e); view.zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, p.x, p.y); e.preventDefault(); }, { passive: false });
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

  // ---------- portada, próxima lluvia y Laboratorio ----------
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
  $('f-album').addEventListener('click', () => { R.audio.play('shield'); showAlbum(); });
  $('c-menu').addEventListener('click', showTitle);

  // dificultad, brazo y pieza. Se eligen antes de la lluvia; la dificultad está también en los ajustes
  function seg(box, list, on, text, pick) {
    box.querySelector('.seg').style.setProperty('--n', list.length === 2 || list.length === 4 ? 2 : 3); // sin botones sueltos en la última fila
    box.querySelector('.seg').replaceChildren(...list.map(([id, name]) => {
      const el = document.createElement('button'); el.textContent = name; el.dataset.id = id || ''; el.setAttribute('aria-pressed', id === on);
      el.addEventListener('click', () => { pick(id); persist(); R.audio.init(); R.audio.play('catch'); refreshPrep(); });
      return el;
    }));
    box.querySelector('p').textContent = text;
  }
  function refreshPrep() {
    const tiro = control() === 'tiro', arms = tiro ? R.armsOf(save) : [], arm = R.armOf(save), have = tiro ? fusion.pieces.filter((id) => fusion.count(id)) : [], p = have.length ? fusion.piece : null, m = R.MODES[mode()];
    for (const box of document.querySelectorAll('.modes')) {
      box.classList.toggle('hidden', !tiro);
      seg(box, Object.entries(R.MODES).map(([id, d]) => [id, d.name]), mode(), m.text, (id) => { save.settings.mode = id; });
    }
    $('pr-arm').classList.toggle('hidden', arms.length < 2); seg($('pr-arm'), arms.map((id) => [id, R.ARMS[id].name]), arm, R.ARMS[arm].text, (id) => { save.arm = id; });
    $('pr-piece').classList.toggle('hidden', !have.length);
    seg($('pr-piece'), [[null, 'Ninguna'], ...have.map((id) => [id, R.PIECES[id].name + (fusion.count(id) > 1 ? ' ×' + fusion.count(id) : '')])], p ? p.id : null,
      p ? R.PIECES[p.id].desc + (p.id === 'baliza' ? ` Ahora: ${matLabel(p.bait, 2)}.` : '') : 'Las piezas se hacen en la mesa del Taller y se gastan en una lluvia.', (id) => { fusion.d.on = id; });
    $('btn-prep').classList.toggle('hidden', !tiro);
    $('btn-prep').textContent = arms.length < 2 && !have.length ? 'Dificultad: ' + m.name.toLowerCase() : [m.name].concat(arms.length > 1 ? R.ARMS[arm].name : [], have.length ? (p ? R.PIECES[p.id].name : 'Sin pieza') : []).join(' · ');
    refreshRecord();
  }
  function showPrep() { state = 'prep'; hideFeat(); refreshPrep(); $('recs').open = false; showOnly('prep'); $('prep').firstElementChild.scrollTop = 0; }
  $('btn-prep').addEventListener('click', () => { R.audio.init(); R.audio.play('shield'); showPrep(); });
  $('pr-back').addEventListener('click', () => { R.audio.play('shield'); showTitle(); });
  $('prep').addEventListener('click', (e) => { if (e.target === $('prep')) $('pr-back').click(); }); // tocar fuera lo cierra
  $('pr-go').addEventListener('click', startRain);

  const oldShield = $('old-shield');
  oldShield.checked = control() === 'escudo';
  oldShield.addEventListener('change', () => { save.settings.control = oldShield.checked ? 'escudo' : 'tiro'; persist(); refreshPrep(); startDemo(); });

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
    R.audio.muted = !!s.muted; R.music.on = s.music; R.buzz.on = s.vib !== false;
    for (const [id, name, on] of [['music', 'Música', s.music], ['fx', 'Efectos', !s.muted]]) { $('p-' + id).textContent = `${name}: ${on ? 'sí' : 'no'}`; $('p-' + id).setAttribute('aria-pressed', on); $('btn-' + id).setAttribute('aria-checked', on); }
    $('btn-vib').setAttribute('aria-checked', R.buzz.on);
  }
  refreshSound();
  for (const id of ['btn-music', 'p-music']) $(id).addEventListener('click', () => { save.settings.music = !save.settings.music; persist(); refreshSound(); });
  for (const id of ['btn-fx', 'p-fx']) $(id).addEventListener('click', () => { save.settings.muted = !save.settings.muted; persist(); refreshSound(); R.audio.play('catch'); });
  $('btn-vib').classList.toggle('hidden', !navigator.vibrate || !navigator.maxTouchPoints); // el iPhone y los ordenadores no vibran
  $('btn-vib').addEventListener('click', () => { save.settings.vib = save.settings.vib === false; persist(); refreshSound(); R.buzz(40); R.audio.play('catch'); });
  // el navegador solo deja sonar tras el primer toque
  for (const ev of ['pointerup', 'keydown']) document.addEventListener(ev, () => R.audio.init(), true);
  function updateMusic() {
    const rain = state === 'rain' && game && !game.ended && countT <= 0;
    const level = !rain ? 0 : game.phase === 'recoge' ? 1 : 2 + Math.min(2, game.lesson ? 0 : game.wave);
    R.music.set(state === 'final' ? 'final' : state === 'visita' ? guest.city.id : city.id, level, lookNow(), !!(rain && game.held && game.anchor && game.slowT < game.slowMax));
  }

  // empezar de cero: hay que tocar dos veces. Con una partida de prueba abierta, solo se borra esa
  let sure = false;
  function resetSure(v) {
    sure = v; $('btn-reset').textContent = v ? '¿Seguro? Toca otra vez para borrarlo todo' : mine ? 'Borrar la partida de prueba' : 'Borrar mi partida';
    $('reset-say').textContent = mine ? 'Solo se borra la partida de prueba. La tuya no cambia.' : 'Se borran tu ciudad, tus logros y tu historia, y no se pueden recuperar. Los ajustes se quedan como están.';
  }
  $('btn-reset').addEventListener('click', () => {
    R.audio.play('shield'); if (!sure) return resetSure(true);
    const keep = save.settings;
    const s = freshSave(); s.settings = keep; s.story = { step: 0, made: {} };
    useSave(s); before = null; passSay(''); showTitle();
  });
  function useSave(s) {
    save = s; fixSave(); fusion = new R.Fusion(save); city = new R.City(save); plant = new R.Plant(save, city);
    clearTable(); tab = 'mesa';
    story = new R.Story(save, city); track(); meet(); justDone = []; missionKey = ''; feats = []; wins = []; hideFeat(); cycleT = -1; refreshCycles();
    buildRobot(); persist(); refreshTest(); refreshPrep(); refreshTales(); R.drawLogo($('logo'), lookNow()); startDemo();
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
    refreshSound(); refreshPrep();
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
  // llega con las ciudades anteriores terminadas (sin estación ni grandes obras) y lo que suele tener un jugador a esas alturas
  function testSave(id) {
    const s = freshSave(), ids = Object.keys(R.CITIES), n = ids.indexOf(id);
    s.map = 8; s.diary = true; s.runs = n * 9; s.at = id; s.cities = {}; s.story = { step: 0, made: {} }; s.robot = {}; s.mix = { found: n ? R.treeOf(ids.slice(0, n)) : [] };
    for (const p of ids.slice(0, n)) {
      // tres manzanas, unas completas y otra a medias. En la helada, cada una con su estufa; en la costa, lejos del agua
      const own = { piedra: 'prensa', desierto: 'vidrio', helada: 'caldera', costa: 'vivero' }[p], o = p === 'costa' ? 2 : 4;
      const at = [['vivienda', o, o], [own, o + 1, o], ['mural', o + 1, o + 1]].concat(p === 'helada'
        ? [['estufa', o, o + 1], ['vivienda', 2, 4], ['horno', 3, 4], ['vivienda', 2, 5], ['estufa', 3, 5], ['vivienda', 4, 3], ['huerto', 5, 3], ['planta', 4, 2], ['estufa', 5, 2]]
        : [['huerto', o, o + 1], ['vivienda', 2, 4], ['horno', 3, 4], ['planta', 2, 5], ['escuela', 3, 5], ['vivienda', 4, 3], ['fusor', 5, 3], ['vivienda', 4, 2], ['planta', 5, 2]]);
      s.cities[p] = { story: { step: R.MISSIONS[p].length, made: {}, seen: true }, city: { atm: 25, humans: { ingeniero: 5, agricultor: 5, artista: 4 }, buildings: at.map(([type, c, r]) => Object.assign({ type, c, r, state: 'ok' }, R.BUILDINGS[type].machine ? { lvl: 2 } : {})) } };
    }
    R.tale.fix(s); s.tale = { v: R.tale.VERSION, seen: R.tale.open(s).filter((t) => t.at !== id).map((t) => t.id), miss: [], run: -1, hello: false }; // lo de las ciudades anteriores ya se ha contado
    if (n) {
      R.powerUp(s);
      Object.assign(s.stock, { grava: 60, hierro: 12, niquel: 10, bloque: 30, acero: 16, aguaL: 60, oxigeno: 35, armado: 4 });
      s.stock.cobre = 15;
      if (n > 1) Object.assign(s.stock, { vidrio: 20, arcilla: 8 });
      if (n > 2) Object.assign(s.stock, { calor: 20, diamante: 6 });
      if (n > 3) s.stock.coral = 20;
      Object.keys(R.UPGRADES).filter((k, i) => (i < 5 ? i < (n > 1 ? 5 : 4) : ids.indexOf(R.UPGRADES[k].in) < n)).forEach((k) => { s.robot[k] = true; });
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
    $('test-name').textContent = city.def.name;
    const old = mine ? null : storedTest();
    $('test-resume').classList.toggle('hidden', !old);
    if (old) $('test-resume').textContent = 'Seguir la prueba: ' + (R.CITIES[old.at] || R.CITIES.piedra).short;
  }
  for (const [id, c] of Object.entries(R.CITIES)) {
    const el = document.createElement('button');
    el.className = 'mini'; el.textContent = c.short; el.dataset.city = id;
    el.addEventListener('click', () => { startTest(testSave(id)); R.audio.play('catch'); showTitle(); });
    $('test-cities').appendChild(el);
  }
  $('test-resume').addEventListener('click', () => { const s = storedTest(); if (s) startTest(Object.assign(freshSave(), s)); showTitle(); });
  $('test-back').addEventListener('click', endTest);
  $('lab-fill').addEventListener('click', () => { if (!mine) return; for (const m of ALL_MATS) save.stock[m] = Math.max(60, save.stock[m]); persist(); showCity(); });


  // ---------- taller: la mesa y el robot (las máquinas están en la ciudad) ----------
  const TABS = ['mesa', 'robot'];
  let tab = 'mesa';
  function openTab(id) {
    tab = id;
    for (const t of TABS) { $('p-' + t).classList.toggle('hidden', t !== tab); $('tab-' + t).setAttribute('aria-selected', t === tab); }
  }
  $('t-tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { openTab(b.dataset.tab); R.audio.init(); R.audio.play('catch'); refreshTaller(); } });
  const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };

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
  const maker = (id) => R.MACHINES.find((m) => m.out[id]); // la primera: hormigonera y electrolizador llegan después
  const built = (id) => { const m = maker(id); return !!m && city.list(m.id).length > 0; };
  function actsOf(id) {
    const t = R.TREE[id].t, acts = [];
    if (t === 'ciudad' || (maker(id) && !built(id))) acts.push(['city', id, 'Ir a la ciudad']);
    if (t === 'robot' && fusion.count(id)) acts.push(['mount', id, fusion.d.on === id ? 'Quitar' : 'Montar']);
    if (fusion.byHand(id)) acts.push(['make', id, `Hacer ${t === 'robot' || (/a$|^Lente/.test(R.elName(id)) && !/ma$/.test(R.elName(id))) ? 'otra' : 'otro'} (${fFrom(id).toLowerCase()})`]);
    return acts;
  }
  function whatFor(id) {
    const t = R.TREE[id].t, m = maker(id), name = m && m.name.toLowerCase();
    if (t === 'robot') return fusion.d.on === id ? 'El robot la lleva puesta.' : 'Pieza para el robot: dura una lluvia.';
    if (t === 'ciudad') return 'Ya se puede construir.';
    return !m ? '' : built(id) ? `Ya lo hace tu ${name}.` : `Para más, construye un${/a$/.test(name) ? 'a' : ''} ${name}.`;
  }
  const tale = (id) => (R.TREE[id].t === 'base' ? 'Cae en la lluvia.' : fusion.byHand(id) ? R.elText(id) : `${fFrom(id)}. ${R.elText(id)}`);
  function about(id) {
    const t = R.TREE[id].t;
    tableSay(R.elName(id), t, [tale(id), whatFor(id)], actsOf(id));
  }
  const animate = (cls) => { const j = $('f-play'); j.classList.remove('join', 'bump', 'fresh'); void j.offsetWidth; if (cls) j.classList.add(cls); };
  const pauseFor = (ms) => new Promise((done) => setTimeout(done, ms));
  // cuando algo sale: qué es, y qué se puede hacer ahora con ello
  function tell(res) {
    const id = res.id, t = R.TREE[id].t;
    tableSay((res.fresh ? '¡Nuevo! ' : '+1 ') + R.elName(id), t, [tale(id), res.fresh && !fusion.missing.length ? '¡Lo has descubierto todo, por ahora!' : whatFor(id)], actsOf(id));
  }
  function missing(id) {
    const m = maker(id);
    R.audio.play('thud');
    tableSay(`Te falta ${fLow(id)}`, 'bad', [R.TREE[id].t === 'base' ? 'Cae en la lluvia.' : m ? whatFor(id) : `Se hace aquí: ${fFrom(id).toLowerCase()}.`], R.TREE[id].t === 'base' ? [] : actsOf(id));
  }
  async function pick(id) {
    if (fBusy) return;
    R.audio.init();
    if (fOut) fA = fB = fOut = null;
    if (fusion.isFinal(id)) { fA = null; about(id); R.audio.play('shield'); return refreshTaller(); }
    if (!fA) { fA = id; about(id); R.audio.play('catch'); return refreshTaller(); }
    const a = fA, r = fusion.result(a, id), known = r && fusion.has(r), lack = fusion.lacks(a, id);
    if (known && !fusion.byHand(r)) { fA = null; about(r); R.audio.play('shield'); return refreshTaller(); }
    if (!r && fusion.tried(a, id)) { tableSay('No reaccionan', 'bad', ['Esto ya lo probaste.']); R.audio.play('thud'); return refreshTaller(); }
    if (lack) { missing(lack); return refreshTaller(); }
    fB = id; fKey = ''; refreshTable(); fBusy = true;
    // se paga y se guarda ya; lo que se ve después es solo la animación
    const mine = fusion, res = fusion.fuse(a, id);
    persist(); animate('join'); R.audio.play('catch');
    await pauseFor(330);
    if (mine === fusion && !res.ok) {
      animate('bump'); R.audio.play('thud');
      tableSay('No reaccionan', 'bad', [`${R.elName(a)} y ${fLow(id)} no hacen nada juntos.`]); paintSay();
      await pauseFor(260);
    }
    fBusy = false; animate('');
    if (mine !== fusion) return;
    if (!res.ok) { fB = null; fKey = ''; return refreshTaller(); }
    fA = fB = null; fOut = res.id; fNew = res.fresh ? res.id : null; tell(res);
    refreshMissions(); refreshTaller();
    if (res.fresh) { animate('fresh'); guideWait = performance.now() + 1200; } // el tutorial espera a que se vea qué ha salido
    R.audio.play(!res.fresh ? 'catch' : fusion.isFinal(res.id) ? 'end' : 'friend');
  }
  function paintSay() {
    const s = fSay;
    $('f-say').innerHTML = `<b class="${s.cls}">${s.title}</b>` + s.lines.map((l) => `<span>${l}</span>`).join('') + (s.acts.length ? `<div class="mb">${s.acts.map(([a, id, text]) => `<button data-act="${a}" data-id="${id}">${text}</button>`).join('')}</div>` : '');
  }
  function refreshTable() {
    if (fBusy) return;
    const k = JSON.stringify([fA, fB, fOut, fusion.d.found.length, fusion.d.tried.length, save.at, Object.keys(save.cities).length, Math.round(lookNow() * 10)]);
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
          const final = fusion.isFinal(id), dead = fA && !final && !fusion.result(fA, id) && fusion.tried(fA, id);
          return `<button class="el ${t}${dead ? ' dead' : ''}${id === fA ? ' on' : ''}${id === fNew ? ' born' : ''}" data-id="${id}" aria-label="${R.elName(id)}">${t === 'ciudad' ? '' : '<s></s>'}${elIcon(id)}${short(R.elName(id))}</button>`;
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
  // en el Taller: los brazos, las habilidades y lo siguiente que aprenderá
  let armKey = '';
  function refreshArmsOwned() {
    const own = R.armsOf(save), on = R.armOf(save), skills = Object.keys(R.SKILLS).filter((k) => R.hasSkill(save, k)), off = save.off || {}, k = JSON.stringify([own, on, skills, off, save.at]);
    if (k === armKey) return;
    armKey = k;
    const next = Object.keys(R.PRIZES).find((id) => !R.learned(save).includes(R.PRIZES[id])), what = next && R.PRIZES[next];
    const card = (name, text, act, id, btn, used) => `<div class="piece${used ? ' on' : ''}"><div><b>${name}</b><br>${text}<div class="mb"><button data-act="${act}" data-id="${id}"${btn ? '' : ' disabled'}>${btn || 'Puesto'}</button></div></div></div>`;
    $('t-arms').innerHTML = own.map((id) => card(R.ARMS[id].name, R.ARMS[id].text, 'arm', id, id === on ? '' : 'Usar', id === on)).join('') +
      skills.map((id) => card(R.SKILLS[id].name + (off[id] ? ' · apagado' : ''), R.SKILLS[id].text, 'skill', id, off[id] ? 'Encender' : 'Apagar', !off[id])).join('') +
      (next ? `<p class="small">Al terminar ${R.THE_CITY[next]} aprenderá ${R.ARMS[what] ? 'otro brazo: ' + R.ARMS[what].the : 'una habilidad: el ' + R.SKILLS[what].name}.</p>` : '');
  }
  $('t-arms').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    R.audio.init();
    if (b.dataset.act === 'arm') save.arm = b.dataset.id; else R.flipSkill(save, b.dataset.id);
    R.audio.play('catch'); persist(); refreshTaller();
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
        if (save.robot[k] || !R.upgradeOpen(save, city, u) || !city.canPay(u.cost)) return;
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
      const own = !!save.robot[k], open = R.upgradeOpen(save, city, u);
      const text = own ? 'Instalada' : open ? costText(u.cost) : R.upgradeWait(save, city, u);
      el.classList.toggle('hidden', !own && !R.upgradeSeen(save, u));
      if (btn.textContent !== text) btn.textContent = text;
      btn.disabled = own || !open || !city.canPay(u.cost);
      el.classList.toggle('own', own);
    }
  }

  function refreshTaller() {
    if (tab === 'mesa') return refreshTable();
    refreshRobot(); refreshPieces(); refreshArmsOwned();
  }

  const sceneCtx = $('t-scene').getContext('2d');
  function updateTaller(t) {
    const look = lookNow();
    R.drawRoom(sceneCtx, t, look, save.at, fBusy);
    refreshTaller();
  }

  function showTaller(where) {
    R.audio.init();
    if (taleTurn(() => showTaller(where))) return;
    if (finalPending()) return showFinal();
    state = 'taller';
    R.setPaint(gifts()); R.setLook(lookNow()); // el robot de la sala
    // a quien viene de antes de la mesa se le cuenta una vez
    const note = save.note && save.note.mesa, news = $('t-news');
    news.classList.toggle('hidden', !note);
    news.textContent = note ? 'El taller ha cambiado. En la mesa juntas dos elementos y descubres otros, piezas para el robot y edificios. Lo que ya sabías hacer sigue descubierto, y las máquinas están ahora en la ciudad.' : '';
    if (note) { delete save.note.mesa; persist(); }
    if (!fBusy) clearTable();
    openTab(where || tab);
    showOnly('taller');
    refreshTaller();
    $('taller').scrollTop = 0;
  }

  // gestos opcionales
  let gesture = null, gestureM = null, gestureShown = false;
  const gcv = $('g-canvas'), gctx = gcv.getContext('2d');
  function openGesture(b) {
    if (!plant.canGesture(b)) return;
    R.audio.init();
    gesture = R.makeGesture(machineOf(b).gesture); gestureM = b; gestureShown = false;
    plant.hold = b; // la máquina espera mientras haces el gesto
    $('g-title').textContent = gesture.title;
    $('g-help').textContent = gesture.help;
    $('g-result').textContent = '';
    state = 'gesture';
    showOnly('gesture');
  }
  function closeGesture() {
    if (gesture && !gestureShown) plant.applyGesture(gestureM, 'fallo');
    gesture = null; plant.hold = null; persist();
    showCity(); view.sel = { c: gestureM.c, r: gestureM.r }; refreshCity();
  }
  function updateGesture(dt) {
    if (!gesture) return;
    gesture.update(dt);
    gctx.setTransform(R.PX, 0, 0, R.PX, 0, 0);
    gctx.imageSmoothingEnabled = false;
    gesture.draw(gctx, lookNow());
    if (gesture.done && !gestureShown) {
      gestureShown = true;
      plant.hold = null;
      plant.applyGesture(gestureM, gesture.done);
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
  buildRobot();

  // ---------- la primera casa, paso a paso ----------
  // El paso sale de mirar la partida: qué falta por descubrir, qué hay en la mesa y qué casilla está elegida
  const HOME = ['bloque', 'acero', 'vivienda'], HOME_STEPS = 11;
  const HOME_SAY = {
    bloque: ['grava', 'Vamos a hacer tu primera casa. Toca la grava.', 'Tócala otra vez: grava con grava da un bloque.'],
    acero: ['hierro', 'Ahora hace falta acero. Toca el hierro.', 'Y ahora el níquel: dos metales juntos dan acero.'],
    vivienda: ['bloque', 'Ya hay de todo para una casa. Toca el bloque.', 'Y ahora el acero.'],
  };
  let guideWait = 0, guideGift = null, guideKey = '', newHome = null, newLight = null; // newHome y newLight: lo que se acaba de construir
  const guide = R.makeGuide(app, {
    skip() { save.story.noGuide = true; persist(); R.audio.play('shield'); },
    next() { newHome = newLight = null; view.sel = null; R.audio.play('shield'); refreshCity(); document.querySelector('.c-panel').scrollTop = 0; },
  });
  $('logro').addEventListener('click', hideFeat);
  // «Enséñame cómo», en la tarjeta de la misión: lleva adonde toca y pone el tutorial
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.teach') || !inLesson()) return;
    save.story.noGuide = false; persist();
    if (fusion.has('vivienda')) showCity(); else showTaller('mesa');
  });
  // «Dejar para luego»: la misión queda pendiente y se sigue con la siguiente
  document.addEventListener('click', (e) => {
    const go = e.target.closest('.mission .go');
    if (go) return go.dataset.go === 'taller' ? showTaller('mesa') : showCity();
    // en la ciudad se ve recortada para no tapar el mapa: al tocarla se abre entera
    if (e.target.closest('#c-mission') && !e.target.closest('button, details')) $('c-mission').classList.toggle('open');
    if (!e.target.closest('.mission .skip') || !story.skip()) return;
    if (story.finished) save.story.runs = save.runs;
    justDone = []; R.audio.init(); R.audio.play('shield'); persist(); refreshMissions();
    if (state === 'taller' && !fA && !fOut) { clearTable(); refreshTaller(); }
  });
  // si falta material para el paso, el robot lo pone: el tutorial no se puede atascar
  function guideSupply(id, need) {
    const got = Object.keys(need).filter((k) => save.stock[k] < need[k]);
    if (got.length) { for (const k of got) save.stock[k] = need[k]; guideGift = { id, text: `He encontrado ${listed(got.map((k) => R.elName(k).toLowerCase()))} entre las ruinas. ` }; persist(); cityKey = ''; }
    return guideGift && guideGift.id === id ? guideGift.text : '';
  }
  // el sitio de una casilla en la pantalla; con tall, también lo que sobresale el edificio
  function tileRect(c, r, tall) {
    const p = view.pos(c, r), [x, y] = view.toScreen(p.x, p.y + R.TILE_W / 4), q = canvas.getBoundingClientRect(), s = q.width / (W * Z), w = R.TILE_W * view.k * s;
    const h = tall ? w * 1.02 : w / 2;
    return { left: q.left + x * s - w / 2, top: q.top + y * s + w / 4 - h, width: w, height: h };
  }
  // dónde proponer la casa: cerca del centro y sin humo
  // el generador: en la manzana de la casa o, si no cabe, en una de las que toca
  let spotKey = '', spotAt = null;
  function homeSpot(type = 'vivienda') {
    const k = save.at + city.version + type; if (k === spotKey) return spotAt;
    spotKey = k; spotAt = null; let top = -Infinity;
    for (let c = 0; c < city.n; c++) for (let r = 0; r < city.n; r++) {
      if (!city.owns(c, r) || city.at(c, r)) continue;
      const [good, bad] = plant.preview(type, c, r), h = type === 'dinamo' && city.houses[0], [a, b] = plant.parcel(c, r), v = (h ? (city.together(h, { c, r }) ? 40 : plant.beside(a, b).some(([x, y]) => x === h.c >> 1 && y === h.r >> 1) ? 20 : 0) : 3 * good.length - 9 * bad.length) - Math.abs(c - 4.2) - Math.abs(r - 4.2);
      if (v > top) { top = v; spotAt = [c, r]; }
    }
    return spotAt;
  }
  function guideStep() {
    const of = HOME_STEPS, say = (key, n, text, more) => Object.assign({ key, n, of, text }, more);
    if (state !== 'ciudad') newHome = newLight = null;
    else if (guideKey === 'enchufar' && !newLight) newLight = city.houses.find((b) => city.light(b) === 1) || null;
    else if (guideKey === 'poner' && !newHome) newHome = city.list('vivienda')[0] || null; // se acaba de construir
    if (newHome) return say('fin', 9, city.light(newHome) === 2 ? '¡Tu primera casa! Pero está a oscuras: sin energía no se mudará nadie.' : '¡Tu primera casa!', { rect: tileRect(newHome.c, newHome.r, true), next: 'Seguir' });
    if (newLight) return say('luz', of, `¡Se han encendido las ventanas! Este generador da ${R.NET.WATTS.dinamo} de energía y la casa gasta 1: te quedan ${R.NET.WATTS.dinamo - 1} para tus primeras máquinas.`, { rect: tileRect(newLight.c, newLight.r, true), next: 'Seguir' });
    if (!inLesson() || save.story.noGuide || (state !== 'taller' && state !== 'ciudad')) return null;
    if (fBusy || performance.now() < guideWait) return { wait: true };
    const goal = HOME.find((id) => !fusion.has(id));
    const luz = story.mission.id === 'm-luz', what = luz ? 'dinamo' : 'vivienda';
    if (state === 'taller') {
      if (!goal) return luz ? say('volver', 9, 'Tu casa está a oscuras. Vamos a la ciudad a darle energía.', { el: $('t-ciudad') }) : say('ir', 6, '¡Ya sabes hacer casas! Vamos a la ciudad a construir la tuya.', { el: $('f-say').querySelector('[data-act=city]') || $('t-ciudad') });
      const n = 2 * HOME.indexOf(goal), mix = R.TREE[goal].mix, [first, one, two] = HOME_SAY[goal];
      if (tab !== 'mesa') return say('mesa', n, 'Esto se hace en la mesa.', { el: $('tab-mesa') });
      const on = fOut ? null : fA;
      if (on && !mix.includes(on)) return say('quitar', n, 'Quita esto de la mesa: ahora hace falta otra cosa.', { el: $('f-a') });
      const need = {}; for (const k of mix) need[k] = (need[k] || 0) + 1;
      const gift = guideSupply(goal, need), id = !on ? first : mix[0] === on ? mix[1] : mix[0];
      const el = $('f-shelves').querySelector(`button[data-id="${id}"]`);
      return el && say(goal + (on ? 2 : 1), n + (on ? 1 : 0), on ? two : gift + one, { el, lit: $('f-play'), band: [$('f-mesa').getBoundingClientRect().bottom, document.querySelector('.t-nav').getBoundingClientRect().top] });
    }
    if (goal) return say('taller', 2 * HOME.indexOf(goal), 'Antes hay que descubrir la casa en la mesa del taller.', { el: $('c-taller') });
    if (view.moving || (luz && (plant.watts.cap || !city.houses.some((b) => b.state === 'ok')))) return null;
    const sel = view.sel, panel = document.querySelector('.c-panel').getBoundingClientRect();
    if (!sel || !city.owns(sel.c, sel.r) || city.at(sel.c, sel.r)) {
      const at = homeSpot(what); if (!at) return null; // sin sitio libre: la misión sigue ahí
      let rect = tileRect(...at);
      if (rect.top < Math.max($('c-mission').getBoundingClientRect().bottom, document.querySelector('.c-head').getBoundingClientRect().bottom) || rect.top + rect.height > panel.top || rect.left < panel.left || rect.left + rect.width > panel.right) { view.show(...at); rect = tileRect(...at); }
      return luz ? say('hueco', 9, 'He encontrado un generador pequeño entre las ruinas. Vamos a ponerlo al lado: toca esta casilla.', { rect }) : say('casilla', 7, 'Elige dónde irá. Toca esta casilla.', { rect });
    }
    const gift = guideSupply('poner', city.cost(what)), el = $('c-info').querySelector(`[data-type=${what}]`);
    if (luz) return el && say('enchufar', 10, 'Toca «Gen. pequeño». El primero es gratis.', { el, band: [panel.top, document.querySelector('.c-panel > .actions').getBoundingClientRect().top] });
    return el && say('poner', 8, gift + 'Toca «Vivienda». La primera se hace solo con grava.', { el, band: [panel.top, document.querySelector('.c-panel > .actions').getBoundingClientRect().top] });
  }
  function refreshGuide() { const s = guideStep() || null; if (!s || !s.wait) guideKey = s ? s.key : ''; guide(s); }

  // ---------- bucle ----------
  let lastT = performance.now(), saveT = 0, uiT = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000)); // el primer fotograma puede traer una hora anterior
    lastT = now;
    // las máquinas trabajan en todas las pantallas
    if (plant.update(dt)) persist();
    saveT += dt;
    if (saveT > 2) { saveT = 0; if (plant.list.some((b) => b.on)) persist(); }
    if (game && state !== 'taller' && state !== 'gesture' && !onMap() && state !== 'final' && state !== 'cuento') {
      if (countT > 0) countT -= dt;
      else if (state !== 'results' && state !== 'pausa') game.update(dt);
      ctx.setTransform(R.PX, 0, 0, R.PX, 0, 0);
      ctx.imageSmoothingEnabled = false;
      R.outlineText = true; game.draw(ctx);
      if (countT > 0) { ctx.save(); ctx.scale(Z, Z); R.drawText(ctx, String(Math.ceil((countT / COUNT) * 3)), W / 2, Math.round(H * 0.42), '#ffd24d', 'center', 5); ctx.restore(); }
      R.outlineText = false;
    }
    $('btn-pause').classList.toggle('hidden', state !== 'rain' || !game || game.ended || countT > 0);
    if (state === 'ciudad') { view.update(dt); ctx.setTransform(R.PX, 0, 0, R.PX, 0, 0); ctx.imageSmoothingEnabled = false; view.draw(ctx); refreshCity(); refreshMachine(now / 1000); }
    if (state === 'visita') { view.update(dt); ctx.setTransform(R.PX, 0, 0, R.PX, 0, 0); ctx.imageSmoothingEnabled = false; view.draw(ctx); }
    if (state === 'final' && ending) ending(dt);
    if (state === 'cuento') updateTale(dt);
    if (state === 'humano') updateHuman(dt);
    if (state === 'taller') updateTaller(now / 1000);
    refreshGuide();
    if (state === 'gesture') updateGesture(dt);
    if (state === 'pelicula') updateFilm(dt);
    updateMusic();
    if (cycleT >= 0) cycleT += dt;
    uiT += dt;
    if (uiT > 0.25) { uiT = 0; if (state === 'visita') hideFeat(); else if (state !== 'rain' && state !== 'trial') { refreshMissions(); if (++winT % 4 === 0) checkWins(); showFeat(); } else hideFeat(); }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  sizeCanvas();
  resize();
  if (!game) startDemo();
  refreshTest(); refreshPrep(); refreshCycles();
  refreshMissions(); checkWins(); refreshTales(); refreshArms(); R.drawLogo($('logo'), lookNow());
  R.metrics.start(() => { refreshData(); if (state === 'title' && R.metrics.pending) showData(); });
  openLink();
  requestAnimationFrame(frame);

  // botón o gesto «atrás» del móvil (lo llama la app). Devuelve false si no hay adónde volver: la app se cierra.
  // En plena lluvia pone la pausa, y otra vez «atrás» la quita
  R.back = () => {
    if (state === 'title' || (state === 'datos' && R.metrics.pending)) return false;
    if (state === 'datos') dataBack();
    else if (state === 'gesture') $('g-close').click();
    else if (state === 'novedades') $('n-ok').click();
    else if (state === 'cuento') { if (reading.page) turnPage(-1); else $('q-skip').click(); }
    else if (state === 'nombre') $('b-back').click();
    else if (state === 'humano') $('u-back').click();
    else if (state === 'pelicula') $('v-ok').click();
    else if (state === 'album') $('a-ok').click();
    else if (state === 'ciudad' && view.sel) { view.sel = view.moving = null; refreshCity(); }
    else if (state === 'pausa') resume();
    else if (state === 'rain') pause();
    else if (state === 'visita') leaveVisit();
    else showTitle();
    return true;
  };

  // acceso para pruebas automáticas
  R._debug = { get game() { return game; }, get state() { return state; }, get save() { return save; }, get city() { return city; }, get plant() { return plant; }, get fusion() { return fusion; }, get view() { return view; }, get story() { return story; }, travel, startRain, showTaller, showCity, useSave, get guest() { return guest; }, get link() { return R.packCity(city, lookNow(), gifts()); } };
})();
