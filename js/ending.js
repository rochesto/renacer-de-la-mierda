// La escena del final de cada ciudad: los humanos se acercan al robot y le dejan un regalo
// pintado en la chapa, que se queda para el resto de la partida.
(function () {
  const R = (window.R = window.R || {});
  const W = 180, H = 170, BAND = 88; // el lienzo y la franja de abajo donde ocurre la escena

  R.makeEnding = function (cv, look, gifts, at, folk = []) { // folk: el aspecto de los vecinos de esta ciudad
    const c = cv.getContext('2d'), base = document.createElement('canvas');
    base.width = cv.width; base.height = cv.height;
    base.getContext('2d').drawImage(cv, 0, 0);
    const before = R.robotWith(look, gifts.filter((g) => g !== at)), after = R.robotWith(look, gifts), blink = R.robotWith(look, gifts, true);
    const bg = R.makeBackground(W, 150, 112, look, at);
    // brochazos: cada uno descubre un trozo del robot nuevo
    const rnd = R.rng(12), strokes = [];
    for (let i = 0; i < 26; i++) strokes.push({ x: 2 + rnd() * 26, y: 14 + (i / 26) * 14 + rnd() * 4, t: 2.4 + i * 0.11 });
    const bits = Array.from({ length: 40 }, (_, i) => ({ x: rnd() * W, v: 16 + rnd() * 22, p: rnd() * 6, c: ['#ffd03c', '#ff6a8c', '#5ff4ff', '#7fe83c', '#ffffff'][i % 5] }));
    const gift = R.CITIES[at].gift, helpers = [['artista', -30, 0], ['agricultor', -46, 1], ['artista', 30, 2], ['ingeniero', 47, 3]].concat(R.CITIES[at].peace ? [['maquina', -62, 4], ['maquina', 63, 5], ['maquina', -76, 6], ['maquina', 77, 7]] : []);
    let t = 0;
    return function (dt) {
      t += dt;
      const s = R.PX;
      c.setTransform(s, 0, 0, s, 0, 0); c.imageSmoothingEnabled = false;
      const k = Math.max(0, Math.min(1, (t - 1.2) / 0.6)), top = R.snap(H - BAND * (1 - (1 - k) ** 3));
      c.drawImage(base, 0, R.snap((top - H) * 0.6), W, H); // la ciudad sube para dejar sitio
      if (k <= 0) return;
      const done = t > strokes[strokes.length - 1].t + 0.5, gy = top + 77;
      c.save(); c.beginPath(); c.rect(0, top, W, BAND); c.clip();
      R.blit(c, bg, 0, gy - 112);
      // robot al doble de tamaño
      const bob = done ? Math.abs(Math.sin(t * 5)) * 2 : 1 + Math.sin(t * 3), rx = W / 2 - 30, ry = gy - 62 - R.snap(bob);
      const big = (img) => c.drawImage(img, rx, ry, 60, 64);
      big(done && t % 3 < 0.12 ? blink : done ? after : before);
      if (!done && t > strokes[0].t) {
        c.save(); c.beginPath();
        for (const b of strokes) { const q = Math.min(1, (t - b.t) / 0.25); if (q > 0) c.rect(rx + b.x * 2 - 9 * q, ry + b.y * 2 - 6, 18 * q, 12); }
        c.clip(); big(after); c.restore();
      }
      for (const [kind, dx, i] of helpers) {
        const come = Math.max(0, 1 - (t - 1.4 - i * 0.12) / 0.9), walk = come > 0, x = W / 2 + dx + Math.sign(dx) * come * 60;
        const hop = done ? Math.abs(Math.sin(t * 6 + i)) * 4 : walk ? 0 : Math.abs(Math.sin(t * 9 + i)) * (i % 2 ? 0 : 1.5);
        const near = folk.filter((l) => l.kind === kind), who = near.length ? near[i % near.length] : undefined, big = kind === 'maquina', img = R.personSprite(kind, walk ? Math.floor(t * 8) % 4 : done ? 'arriba' : i % 2 === 0 ? 'brocha' : 'quieto', who);
        c.save(); c.translate(R.snap(x), R.snap(gy - hop)); if (dx > 0) c.scale(-1, 1);
        if (big) c.drawImage(img, -8, -20, 16, 22); else c.drawImage(img, -10, -28, 20, 28);
        if (!big && !walk && !done && i % 2 === 0) { c.fillStyle = '#7a4a28'; c.fillRect(5, -15, 5, 1); c.fillStyle = ['#ffd03c', '#38a8f4', '#ffffff'][Math.floor(t * 3) % 3]; c.fillRect(10, -16, 2, 3); }
        c.restore();
      }
      if (done) for (const b of bits) { c.fillStyle = b.c; c.fillRect(R.snap(b.x + Math.sin(t * 2 + b.p) * 4), top + ((b.v * (t + b.p)) % BAND), 1.5, 1.5); }
      c.restore();
      c.fillStyle = '#120c14'; c.fillRect(0, top - 1.5, W, 1.5); c.fillStyle = '#ffd24d'; c.fillRect(0, top - 1, W, 0.5);
      c.fillStyle = '#120c14'; c.fillRect(0, top, W, 11);
      R.outlineText = true;
      R.drawText(c, done ? 'TE HAN REGALADO ' + gift : 'ESPERA! NO TE MUEVAS', W / 2, top + 3, done ? '#ffd24d' : '#ffffff', 'center');
      R.outlineText = false;
    };
  };
})();
