// TUTORIAL GUIADO: oscurece la pantalla menos lo que hay que tocar, y el robot dice qué hacer.
// Aquí solo está lo que se ve. Qué paso toca lo decide js/main.js mirando cómo va la partida, sin llevar la cuenta aparte:
// así vale para cualquier partida y no se puede quedar a medias.
(function () {
  const R = (window.R = window.R || {});
  const PAD = 5, GAP = 14, EDGE = 8;

  // Devuelve la función que lo pone al día en cada cuadro. El paso: null (nada), { wait } (solo tapa los toques) o
  // { key, n, of, text, next, el | rect, band, lit }. el: lo que hay que tocar; rect: su sitio si está dibujado en el lienzo;
  // band: [arriba, abajo], por dónde se ve el recuadro que se desplaza; lit: algo más que se deja a la luz, sin poder tocarlo;
  // next: texto del botón, si no hay que tocar nada
  R.makeGuide = function (app, on) {
    const $ = (id) => document.getElementById(id), box = $('guia'), dims = box.querySelectorAll('i'), ring = $('guia-aro'), dark = $('guia-sombra'), say = $('guia-dice');
    const c = $('guia-robot').getContext('2d'), go = $('guia-boton');
    let key = '', next = false;
    go.addEventListener('click', () => (next ? on.next() : on.skip()));
    const put = (el, x, y, w, h) => { const s = el.style; s.left = x + 'px'; s.top = y + 'px'; s.width = Math.max(0, w) + 'px'; s.height = Math.max(0, h) + 'px'; };
    const text = (el, t) => { if (el.textContent !== t) el.textContent = t; };
    // si lo que hay que tocar no se ve entero, se desplaza su recuadro hasta que se vea
    function bring(el, [top, bottom]) {
      const r = el.getBoundingClientRect(), p = el.closest('.panel, .c-panel');
      if (p && (r.top < top + PAD || r.bottom > bottom - PAD)) p.scrollTop += (r.top + r.bottom) / 2 - (top + bottom) / 2;
    }
    return function (s) {
      box.classList.toggle('hidden', !s); app.classList.toggle('guided', !!s);
      if (!s) { key = ''; return; }
      box.classList.toggle('wait', !!s.wait);
      const A = app.getBoundingClientRect(), W = A.width, H = A.height;
      if (s.wait) { put(dims[0], 0, 0, W, H); for (let i = 1; i < 4; i++) put(dims[i], 0, 0, 0, 0); return; }
      if (s.el && s.band) bring(s.el, s.band);
      const q = s.rect || s.el.getBoundingClientRect();
      const x = Math.max(0, q.left - A.left - PAD), y = Math.max(0, q.top - A.top - PAD), w = Math.min(W - x, q.width + 2 * PAD), h = Math.min(H - y, q.height + 2 * PAD);
      put(dims[0], 0, 0, W, y); put(dims[1], 0, y + h, W, H - y - h); put(dims[2], 0, y, x, h); put(dims[3], x + w, y, W - x - w, h);
      const holes = [[x, y, x + w, y + h]];
      if (s.lit) { const l = s.lit.getBoundingClientRect(); holes.push([l.left - A.left, l.top - A.top, l.right - A.left, l.bottom - A.top]); }
      const clip = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${holes.map(([a, t, b, d]) => [[a, t], [b, t], [b, d], [a, d], [a, t]].map(([u, v]) => `${u.toFixed(1)}px ${v.toFixed(1)}px`).join(', ') + ', 0 0').join(', ')})`;
      if (dark.style.clipPath !== clip) dark.style.clipPath = clip;
      put(ring, x, y, w, h); ring.style.pointerEvents = s.next ? 'auto' : 'none';
      if (key !== s.key) { key = s.key; next = !!s.next; ring.style.animation = 'none'; void ring.offsetWidth; ring.style.animation = ''; }
      text($('guia-texto'), s.text); text($('guia-paso'), s.next ? '¡Hecho!' : `Primera casa ${s.n + 1}/${s.of}`);
      text(go, s.next || 'Saltar'); go.className = s.next ? 'mini' : 'ghost mini';
      $('guia-barra').style.width = (100 * s.n) / s.of + '%';
      c.setTransform(R.PX, 0, 0, R.PX, 0, 0); c.imageSmoothingEnabled = false; c.clearRect(0, 0, 30, 32);
      R.drawRobot(c, R.robot[performance.now() % 3200 < 130 ? 'blink' : 'idle'][Math.floor(performance.now() / 90) % 2], 15, 31);
      // el bocadillo va debajo; si no cabe, encima
      const b = say.offsetHeight, under = y + h + GAP, over = y - GAP - b, below = under + b <= H - EDGE || over < EDGE;
      say.style.top = Math.max(EDGE, below ? Math.min(under, H - EDGE - b) : over) + 'px';
      say.classList.toggle('over', !below);
      say.style.setProperty('--x', Math.max(16, Math.min(say.offsetWidth - 16, x + w / 2 - say.offsetLeft)) + 'px');
    };
  };
})();
