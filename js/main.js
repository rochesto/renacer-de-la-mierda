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
  const ALL_MATS = R.MATS.concat(R.PRODUCTS);
  function fixSave() { for (const m of ALL_MATS) if (typeof save.stock[m] !== 'number') save.stock[m] = 0; }
  fixSave();
  let workshop = new R.Workshop(save);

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
  const SCREENS = ['title', 'results', 'taller', 'gesture'];
  function showOnly(id) { for (const sc of SCREENS) $(sc).classList.toggle('hidden', sc !== id); }

  function startDemo() {
    game = new R.Rain(W, H, { demo: true, atm: save.settings.atm / 100, upgrades: {} });
    game.time = 0;
  }

  function startRain() {
    R.audio.init();
    H = computeH(); canvas.width = W; canvas.height = H;
    state = 'rain';
    showOnly(null);
    game = new R.Rain(W, H, {
      atm: save.settings.atm / 100,
      upgrades: Object.assign({}, save.settings.upgrades),
      onEnd: showResults,
    });
  }

  function showTitle() {
    state = 'title';
    showOnly('title');
    refreshStock();
    startDemo();
  }

  function refreshStock() {
    const parts = ALL_MATS.filter((m) => save.stock[m] > 0).map((m) => `${R.MAT_INFO[m].name} ${save.stock[m]}`);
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
    showOnly('results');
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
  $('btn-taller').addEventListener('click', showTaller);
  $('btn-to-taller').addEventListener('click', showTaller);
  $('t-rain').addEventListener('click', startRain);
  $('t-menu').addEventListener('click', showTitle);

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
    save = freshSave(); save.settings = keep; fixSave(); workshop = new R.Workshop(save);
    buildTaller(); persist(); refreshStock();
  });


  // ---------- taller ----------
  const cards = {};
  function buildTaller() {
    const box = $('t-machines');
    box.innerHTML = '';
    for (const m of R.MACHINES) {
      const el = document.createElement('div');
      el.className = 'mach' + (m.locked ? ' locked' : '');
      el.innerHTML =
        '<canvas width="24" height="24"></canvas><div class="mi"><div class="mh"><b></b><span></span></div>' +
        (m.locked ? '' :
          '<div class="queue">' + '<i class="slot"><span></span></i>'.repeat(R.QUEUE_MAX) + '</div>' +
          '<div class="mb"><button data-a="1">+1</button><button data-a="5">Llenar</button>' +
          (m.gesture ? '<button data-a="g" class="gest"></button>' : '') + '</div>') +
        '</div>';
      el.querySelector('b').textContent = m.name;
      el.querySelector('.mh span').textContent = m.locked ? m.locked : `${R.recipeText(m)} · ${m.time} s`;
      if (m.gesture) el.querySelector('.gest').textContent = m.gestureName + ' ★';
      el.querySelectorAll('.mb button').forEach((b) => b.addEventListener('click', () => {
        R.audio.init();
        const a = b.dataset.a;
        if (a === 'g') return openGesture(m);
        if (workshop.enqueue(m, +a)) { R.audio.play('catch'); persist(); refreshTaller(); }
      }));
      el.querySelectorAll('.slot').forEach((sl, i) => sl.addEventListener('click', () => {
        if (workshop.cancel(m, i)) { R.audio.play('basket'); persist(); refreshTaller(); }
      }));
      box.appendChild(el);
      cards[m.id] = { el, cv: el.querySelector('canvas').getContext('2d'), slots: [...el.querySelectorAll('.slot')], btns: [...el.querySelectorAll('.mb button')] };
    }
  }

  let stockKey = '';
  function refreshTaller() {
    const key = ALL_MATS.map((m) => save.stock[m]).join(',');
    if (key !== stockKey) {
      stockKey = key;
      $('t-stock').innerHTML = ALL_MATS.map((m) => {
        const info = R.MAT_INFO[m];
        return `<div class="${R.PRODUCTS.includes(m) ? 'prod' : ''}"><i style="background:${info.color}"></i><span>${info.short || info.name}</span><b>${save.stock[m]}</b></div>`;
      }).join('');
    }
    const n = workshop.jobs();
    $('t-jobs').textContent = n ? `${n} trabajo${n > 1 ? 's' : ''} en marcha` : 'Máquinas paradas';
    for (const m of R.MACHINES) {
      const c = cards[m.id]; if (!c || m.locked) continue;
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

  function updateTaller(t) {
    for (const m of R.MACHINES) {
      const c = cards[m.id]; if (!c) continue;
      R.drawMachineIcon(c.cv, m.id, t, workshop.q(m.id).length > 0, workshop.flash[m.id] || 0);
    }
    workshop.takeProduced(); // lo que se hace a la vista no sale en el aviso
    refreshTaller();
  }

  function showTaller() {
    R.audio.init();
    state = 'taller';
    const p = workshop.takeProduced();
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
    gctx.imageSmoothingEnabled = false;
    gesture.draw(gctx, gcv.width, gcv.height);
    if (gesture.done && !gestureShown) {
      gestureShown = true;
      workshop.hold = null;
      workshop.applyGesture(gestureM, gesture.done);
      $('g-result').textContent = R.GESTURE_TEXT[gesture.done];
      R.audio.play(gesture.done === 'perfecto' ? 'end' : gesture.done === 'bien' ? 'catch' : 'stun');
      persist();
    }
  }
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

  // ---------- bucle ----------
  let lastT = performance.now(), saveT = 0, uiT = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    // el taller trabaja en todas las pantallas
    if (workshop.update(dt)) { R.audio.play('chain', 2); persist(); }
    saveT += dt;
    if (saveT > 2) { saveT = 0; if (workshop.jobs()) persist(); }
    if (game && state !== 'taller' && state !== 'gesture') {
      if (state !== 'results') game.update(dt);
      ctx.imageSmoothingEnabled = false;
      game.draw(ctx);
    }
    if (state === 'taller') updateTaller(now / 1000);
    if (state === 'gesture') updateGesture(dt);
    uiT += dt;
    if (uiT > 0.25) { uiT = 0; const n = workshop.jobs(); $('badge').textContent = n ? n : ''; }
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', resize);
  canvas.width = W; canvas.height = H;
  resize();
  if (!game) startDemo();
  refreshStock();
  requestAnimationFrame(frame);

  // acceso para pruebas automáticas
  R._debug = { get game() { return game; }, get state() { return state; }, get workshop() { return workshop; }, get save() { return save; }, startRain, showTaller };
})();
