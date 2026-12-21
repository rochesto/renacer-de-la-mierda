// Pantallas, guardado, entrada y bucle principal.
(function () {
  const R = window.R;
  const W = 180; // ancho lógico en píxeles; el alto depende de la pantalla
  const SAVE_KEY = 'renacer.v1';

  const $ = (id) => document.getElementById(id);
  const canvas = $('game');
  const ctx = canvas.getContext('2d');
  const app = $('app');

  // ---------- guardado ----------
  function freshSave() {
    const stock = {}; for (const m of R.MATS) stock[m] = 0;
    return { stock, runs: 0, bestChain: 0, history: [], settings: { atm: 0, upgrades: {}, muted: false } };
  }
  let save;
  try { save = Object.assign(freshSave(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); } catch (e) { save = freshSave(); }
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* sin almacenamiento */ } }

  // ---------- tamaño ----------
  let H = 320;
  function computeH() {
    const r = app.getBoundingClientRect();
    return Math.max(300, Math.min(420, Math.round((W * r.height) / r.width)));
  }
  function resize() {
    const nh = computeH();
    if (state === 'rain' && game) return; // no cambiar el mundo a mitad de partida
    if (nh !== H || canvas.height !== nh) {
      H = nh; canvas.width = W; canvas.height = H;
      if (state !== 'rain') startDemo();
    }
  }

  // ---------- estado ----------
  let state = 'title';
  let game = null;

  function startDemo() {
    game = new R.Rain(W, H, { demo: true, atm: save.settings.atm / 100, upgrades: {} });
    game.time = 0;
  }

  function startRain() {
    R.audio.init();
    H = computeH(); canvas.width = W; canvas.height = H;
    state = 'rain';
    $('title').classList.add('hidden');
    $('results').classList.add('hidden');
    game = new R.Rain(W, H, {
      atm: save.settings.atm / 100,
      upgrades: Object.assign({}, save.settings.upgrades),
      onEnd: showResults,
    });
  }

  function showTitle() {
    state = 'title';
    $('results').classList.add('hidden');
    $('title').classList.remove('hidden');
    refreshStock();
    startDemo();
  }

  function refreshStock() {
    const parts = R.MATS.filter((m) => save.stock[m] > 0).map((m) => `${R.MAT_INFO[m].name} ${save.stock[m]}`);
    $('stock-line').textContent = parts.length ? 'Almacén: ' + parts.join(' · ') : '';
  }

  function showResults(res) {
    state = 'results';
    save.runs++;
    save.bestChain = Math.max(save.bestChain, res.bestChain);
    for (const m of R.MATS) save.stock[m] += res.cargo[m];
    const ups = Object.keys(save.settings.upgrades).filter((k) => save.settings.upgrades[k]);
    const perMin = res.time > 0 ? Math.round((res.load / res.time) * 60) : 0;
    save.history.unshift({ atm: Math.round(res.atm * 100), ups: ups.join(','), load: res.load, perMin, chain: res.bestChain });
    save.history = save.history.slice(0, 8);
    persist();

    $('res-reason').textContent = res.reason;
    const list = $('res-list');
    list.innerHTML = '';
    for (const m of R.MATS) {
      const v = res.cargo[m];
      const info = R.MAT_INFO[m];
      const row = document.createElement('div');
      row.className = 'mat';
      row.innerHTML = `<i style="background:${info.color}"></i><span>${info.name}</span><b>${v}</b>` +
        `<div class="bar"><span style="width:${Math.round((v / res.capacity) * 100)}%;background:${info.color}"></span></div>`;
      list.appendChild(row);
    }
    const s = res.stats;
    const t = Math.floor(res.time);
    $('res-stats').innerHTML =
      `Bodega ${res.load}/${res.capacity} en ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')} · <b>${perMin} u/min</b><br>` +
      `Mejor cadena x${res.bestChain} · Meteoritos ${s.meteors} · Roturas ${s.broken}<br>` +
      `Perdidos: suelo ${s.lostGround} · gas ${s.lostGas} · evaporados ${s.evaporated} · quemados ${s.burned}`;
    $('res-history').innerHTML =
      '<table><tr><th>Atm</th><th>Mejoras</th><th>u/min</th><th>Cad.</th></tr>' +
      save.history.map((h) => `<tr><td>${h.atm}%</td><td>${h.ups || '—'}</td><td>${h.perMin}</td><td>x${h.chain}</td></tr>`).join('') +
      '</table>';
    $('results').classList.remove('hidden');
  }

  // ---------- entrada ----------
  let activePointer = null;
  function toLogical(e) {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (state !== 'rain' || activePointer !== null) return;
    R.audio.init();
    const p = toLogical(e);
    if (game.pointerDown(p.x, p.y)) {
      activePointer = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
    }
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (state !== 'rain' || e.pointerId !== activePointer) return;
    game.pointerMove(toLogical(e).x);
  });
  const release = (e) => {
    if (e.pointerId !== activePointer) return;
    activePointer = null;
    if (game) game.pointerUp();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- menú y laboratorio ----------
  $('btn-play').addEventListener('click', startRain);
  $('btn-again').addEventListener('click', startRain);
  $('btn-menu').addEventListener('click', showTitle);

  const atm = $('atm');
  atm.value = save.settings.atm;
  $('atm-val').textContent = atm.value + '%';
  atm.addEventListener('input', () => {
    save.settings.atm = +atm.value;
    $('atm-val').textContent = atm.value + '%';
    persist();
    startDemo();
  });

  const upBox = $('upgrades');
  for (const [k, u] of Object.entries(R.UPGRADES)) {
    const l = document.createElement('label');
    l.innerHTML = `<input type="checkbox" data-k="${k}"> ${u.name} <span class="d">${u.desc}</span>`;
    const cb = l.querySelector('input');
    cb.checked = !!save.settings.upgrades[k];
    cb.addEventListener('change', () => { save.settings.upgrades[k] = cb.checked; persist(); });
    upBox.appendChild(l);
  }

  const mute = $('mute');
  mute.checked = R.audio.muted = !!save.settings.muted;
  mute.addEventListener('change', () => { R.audio.muted = save.settings.muted = mute.checked; persist(); });

  $('btn-reset').addEventListener('click', () => {
    const keep = save.settings;
    save = freshSave(); save.settings = keep; persist(); refreshStock();
  });

  // ---------- bucle ----------
  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    if (game) {
      if (state !== 'results') game.update(dt);
      ctx.imageSmoothingEnabled = false;
      game.draw(ctx);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  canvas.width = W; canvas.height = H;
  resize();
  if (!game) startDemo();
  refreshStock();
  requestAnimationFrame(frame);

  // acceso para pruebas automáticas
  R._debug = { get game() { return game; }, get state() { return state; }, startRain };
})();
