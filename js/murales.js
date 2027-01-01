// LOS DIBUJOS QUE CUENTAN LA PARTIDA: murales con lo que ha pasado (js/diario.js), retratos de los vecinos y banderas.
// Un mural mide 56 × 70 píxeles lógicos. En la pared de la ciudad se ve en pequeño (js/buildings.js lo muestrea).
(function () {
  const R = (window.R = window.R || {});
  const { Px, mix } = R.art, W = 56, H = 70, INK = 0x2a3142;
  const ctx = (c) => { const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return x; };

  // ---------- pinceles ----------
  // cielo por franjas curvas alrededor de (28, cy)
  const sky = (p, l, cy = 90, r0 = 28, dr = 12) => p.draw(0, 0, W, H, null, (x, y) => l[Math.min(l.length - 1, Math.max(0, Math.floor((Math.hypot(x - W / 2, y - cy) - r0) / dr)))]);
  const hill = (p, y, a, f, k, c, top) => p.draw(0, 0, W, H, null, (x, v) => { const h = y + a * Math.sin(x * f + k); return v > h ? (v < h + 1.2 && top !== undefined ? top : c) : -1; });
  const stars = (p, n, c, s) => { const r = R.rng(s); for (let i = 0; i < n; i++) { const x = r() * W, y = r() * 40, big = r() > 0.75; p.rect(x, y, 0.5, big ? 1.5 : 0.5, c); if (big) p.rect(x - 0.5, y + 0.5, 1.5, 0.5, c); } };
  const rays = (p, x0, y0, n, c, al = 1, from = 0, off = 0) => p.draw(0, 0, W, H, (x, y) => Math.floor((Math.atan2(y - y0, x - x0) / (Math.PI * 2) + 1 + off) * n * 2) % 2 === 0 && Math.hypot(x - x0, y - y0) > from, c, al);
  const inHeart = (x, y, s) => (a, b) => { const u = Math.abs(a - x) / s, v = (b - y) / s; return v < 0 ? (u - 0.5) ** 2 + (v + 0.02) ** 2 < 0.27 : u + v * 0.95 < 1.02; };
  const heart = (p, x, y, s, c, hi) => { p.shape(x - s, y - s, x + s, y + s * 1.2, inHeart(x, y, s), c, INK); p.rect(x - s * 0.62, y - s * 0.28, s * 0.3, s * 0.3, hi); };
  const cloud = (p, a, b) => { p.ball(a - 4, b, 4, 3.4, 0xffffff, 0); p.ball(a + 4, b, 4.4, 3.4, 0xffffff, 0); p.ball(a, b - 2, 5, 4.4, 0xffffff, 0); p.rect(a - 7, b, 14, 3.4, 0xffffff); };
  const flowers = (p) => { for (const [a, b, q] of [[5, 63, 0xff78ac], [9, 66, 0xffffff], [50, 62, 0xffd24d], [52, 66, 0xff78ac]]) { p.rect(a, b, 0.5, 2.5, 0x2c7c44); p.ball(a + 0.2, b - 0.5, 1.4, 1.4, q, 0); p.rect(a, b - 0.8, 0.5, 0.5, 0xffc020); } };
  const rainbow = (p, y0) => { const B = [0xff6a7c, 0xffa04c, 0xffe068, 0x70d488, 0x5c9cf0], at = (x, y) => Math.hypot(x - W / 2, y - y0); p.draw(0, 0, W, H, (x, y) => at(x, y) > 20 && at(x, y) < 32.5, (x, y) => B[4 - Math.floor((at(x, y) - 20) / 2.5)]); };
  // meteorito, con su cola si viene cayendo (t: cuánto mide)
  const rock = (p, x, y, r, c, t = 0) => {
    if (t) p.draw(0, 0, W, H, (a, b) => { const u = (a - x) * 0.6 - (b - y) * 0.8, v = (a - x) * 0.8 + (b - y) * 0.6; return u > 0 && u < t && Math.abs(v) < r * 0.8 * (1 - u / t); }, 0xffc060);
    p.ball(x, y, r, r * 0.95, [mix(c, INK, 0.45), mix(c, INK, 0.15), c, mix(c, 0xffffff, 0.4)], 0, INK); p.rect(x - r * 0.5, y - r * 0.35, r * 0.4, r * 0.4, mix(c, INK, 0.4)); p.rect(x + r * 0.15, y + r * 0.2, r * 0.35, r * 0.3, mix(c, INK, 0.4));
  };
  const ROCKS = [0xc88a48, 0x7c9cc4, 0x70c8e4];
  const put = (x, img, cx, by, k = 1) => { const w = img.width * k, h = img.height * k; x.drawImage(img, Math.round(cx * 2 - w / 2), Math.round(by * 2 - h), w, h); };
  const big = (x, s, cx, y, k, col, out = '#2a3142') => { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1], [0, 2], [1, 2], [-1, 2]]) R.drawText(x, s, cx * 2 + a * 2, y * 2 + b * 2, out, 'center', k, null); R.drawText(x, s, cx * 2, y * 2, col, 'center', k, null); };
  let bot = null; const robot = () => bot || (bot = R.robotWith(1, []));

  // ---------- personas ----------
  const SKIN = [0xf8d4b4, 0xf4c8a4, 0xe8b48f, 0xc88c60, 0x9c6444, 0x6c4430], HAIR = [0x241820, 0x4a2c20, 0x8c4c28, 0xc8642c, 0xe8b850, 0xb4bcc8, 0xe070a8, 0x4c8cc8], SHIRT = { ingeniero: 0x3c8cd8, agricultor: 0x48a860, artista: 0xb468f0 }, SCARF = [0, 0xffd24d, 0xff6a7c, 0x5cd0c0];
  R.LOOKS = { SKIN, HAIR };
  // de pie en (x, y), que es el suelo; mide 12 × 24. o: el look de un vecino (js/gente.js); up: con un brazo en alto
  function person(p, x, y, o, up) {
    const skin = SKIN[o.s], hair = HAIR[o.h], shirt = SHIRT[o.kind], beard = o.beard ? HAIR[o.beard - 1] : 0, S = (a, b, w, h, c) => p.plate(x + a, y + b, w, h, c, 0, INK, 0.5);
    for (const a of [-3, 0.5]) S(a, -8, 2.5, 8, 0x34487c); for (const a of [-3.5, 0.5]) S(a, -1.5, 3, 1.5, 0x5c3828);
    S(3.4, up ? -20 : -15, 2, 6, skin); S(-5.4, -15, 2, 6, skin);
    S(-4, -16, 8, 9, shirt); p.rect(x - 4, y - 16, 2.5, 8.5, mix(shirt, 0xffffff, 0.25)); if (o.bib) S(-2.4, -13, 4.8, 5.5, 0x4c6cb0);
    if (o.long) p.shape(x - 5.6, y - 26, x + 5.6, y - 13, (a, b) => (b < y - 21 ? ((a - x) / 5.5) ** 2 + ((b - y + 21) / 5) ** 2 < 1 : Math.abs(a - x) < 5.4 && b < y - 14), hair, INK);
    p.ball(x, y - 20.5, 4.4, 4.6, skin, 0, INK);
    p.draw(x - 5, y - 26, x + 5, y - 20, (a, b) => ((a - x) / 4.9) ** 2 + ((b - y + 20.5) / 5.2) ** 2 < 1 && b < y - 21.6 - Math.abs(a - x + 1) * 0.12, hair);
    if (o.bun) p.ball(x + 1, y - 27, 2.4, 2.2, hair, 0, INK);
    if (beard) p.draw(x - 5, y - 21, x + 5, y - 15, (a, b) => ((a - x) / 4.4) ** 2 + ((b - y + 20.5) / 4.8) ** 2 < 1 && b > y - 19.2, beard);
    p.rect(x - 2, y - 20.5, 1, 1.5, INK); p.rect(x + 1.2, y - 20.5, 1, 1.5, INK); p.rect(x - 1, y - 18, 2.2, 0.5, beard ? 0x7c3c34 : INK);
    if (o.specs) { for (const q of [-2.9, 0.5]) p.shape(x + q, y - 21.4, x + q + 2.6, y - 18.8, (a, b) => a > x + q && a < x + q + 2.6 && b > y - 21.4 && b < y - 18.8, 0xd4f4ff, INK); p.rect(x - 1.9, y - 20.6, 0.8, 1.2, INK); p.rect(x + 1.4, y - 20.6, 0.8, 1.2, INK); p.rect(x - 0.4, y - 20.3, 1, 0.5, INK); }
    if (o.scarf) p.plate(x - 4.4, y - 16.6, 8.8, 2.2, SCARF[o.scarf], 0, INK, 0.5);
    if (o.hat === 'casco') { p.shape(x - 5, y - 27, x + 5, y - 21, (a, b) => ((a - x) / 5) ** 2 + ((b - y + 21.8) / 5) ** 2 < 1 && b < y - 21.8, 0xffd03c, INK); p.plate(x - 6, y - 22.4, 12, 1.4, 0xe0a020, 0, INK, 0.5); }
    if (o.hat === 'paja') { p.shape(x - 3.4, y - 27, x + 3.4, y - 22, (a, b) => Math.abs(a - x) < 3.2 && b > y - 26.4 && b < y - 22.4, 0xf0d080, INK); p.plate(x - 7, y - 23.4, 14, 1.6, 0xd8a850, 0, INK, 0.5); }
    if (o.hat === 'boina') { p.ball(x - 0.6, y - 24.4, 5.2, 2.2, 0x8c3cc8, 0, INK); p.rect(x - 1, y - 27.5, 0.8, 1.4, INK); }
  }
  R.art.person = person; // también sale en la historia (js/cuento.js)
  // retrato de un vecino: de cintura para arriba, 18 × 20
  const faces = new Map();
  R.portrait = (look) => { const id = JSON.stringify(look); if (!faces.has(id)) { if (faces.size > 150) faces.clear(); const p = new Px(18, 20, 9, 30); person(p, 0, 0, look); faces.set(id, p.canvas()); } return faces.get(id); };

  // ---------- los murales ----------
  const dawn = [0xfff0a8, 0xffd87c, 0xffb868, 0xf88c74, 0xdc6888], clear = [0xd4f4ff, 0xa8e0fc, 0x78c4f0, 0x5ca8e0];
  const meadow = (p) => { hill(p, 49, 2.6, 0.13, 1, 0x7cc46c, 0xb4e48c); hill(p, 57, 1.6, 0.17, 3, 0x4ca45c, 0x84cc70); };
  const PAINT = {
    // el dibujo de siempre: de la mano
    abrazo(city) {
      const p = new Px(W, H); sky(p, clear, 80, 30, 12); rainbow(p, 50); cloud(p, 13, 12); cloud(p, 44, 8); meadow(p); person(p, 38, 66, R.folk(city, 0).look); flowers(p);
      const c = p.canvas(); put(ctx(c), robot(), 20, 66.5); return c;
    },
    combo(city, e) {
      const p = new Px(W, H), F = [[0xf0587c, 0xc84488, 0x8c3c90, 0x5c3484, 0x3c2c70], [0xf4783c, 0xd84c48, 0xa03458, 0x642c5c, 0x3c2450], [0x3cb8b0, 0x2c8ca8, 0x2c6498, 0x2c4884, 0x24306c]][e.n >= 20 ? 1 : e.n >= 12 ? 0 : 2];
      sky(p, F, 26, 14, 9); rays(p, W / 2, 24, 9, 0xffd24d, 0.9, 0, 0.03); p.ball(W / 2, 24, 16, 16, 0xfff0a8, 0); p.ball(W / 2, 24, 13, 13, 0xffc850, 0); hill(p, 60, 2, 0.12, 0, 0x3c3468, 0x6c5ca8);
      const n = Math.min(12, 5 + Math.floor(e.n / 4)); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.35, q = 17 + (i % 3) * 3.5; rock(p, W / 2 + Math.cos(a) * q, 24 + Math.sin(a) * q, 2.6 + (i % 3) * 0.8, ROCKS[i % 3]); }
      const c = p.canvas(), x = ctx(c); big(x, 'x' + e.n, W / 2 + 1, 18.5, e.n > 99 ? 4 : 5, '#ffffff'); put(x, robot(), W / 2, 67); return c;
    },
    amigo() {
      const p = new Px(W, H); sky(p, [0x3c8c9c, 0x2c6c8c, 0x24507c, 0x1c3868, 0x18285c], 62, 16, 10); stars(p, 26, 0xf4f8ff, 9); p.ball(12, 12, 6, 6, 0xf4f0d8, 0); p.ball(14.6, 10.6, 5, 5, 0x1c3868, 0);
      hill(p, 55, 2.4, 0.14, 2, 0x2c7460, 0x4ca880); hill(p, 61, 1.6, 0.2, 0, 0x1f5a50, 0x388c74); heart(p, W / 2 + 1, 21, 8, 0xff5a78, 0xffc4cc); for (const [a, b, s] of [[42, 14, 2.6], [47, 25, 2], [9, 28, 2]]) heart(p, a, b, s, 0xff9cb0, 0xffffff);
      const c = p.canvas(), x = ctx(c); put(x, robot(), 16, 65); put(x, R.sentrySprite(true), 40, 55); return c;
    },
    primera(city) {
      const p = new Px(W, H); sky(p, dawn, 46, 13, 9); rays(p, W / 2, 46, 11, 0xfff4c8, 0.45, 14); p.ball(W / 2, 46, 13, 13, 0xffffff, 0); p.ball(W / 2, 46, 12, 12, 0xffe48c, 0); meadow(p);
      p.draw(0, 48, W, H, (a, b) => Math.abs(a - W / 2 - Math.sin(b * 0.18) * 3) < (b - 47) * 0.42 && b > 50, 0xf0d8a0);
      person(p, 39, 66, R.folk(city, 0).look, true); flowers(p); const c = p.canvas(); put(ctx(c), robot(), 17, 66.5); return c;
    },
    golpe(city, e) {
      const p = new Px(W, H); sky(p, [0xf08850, 0xd45c4c, 0xa43c50, 0x702c50, 0x481f48], 76, 18, 12); hill(p, 58, 1.4, 0.2, 0, 0x4c2c44, 0x84506c);
      rock(p, 34, 17, 4.6, ROCKS[0], 20); rock(p, 9, 13, 3, ROCKS[1], 14); rock(p, 47, 38, 2.6, ROCKS[0], 10);
      const c = p.canvas(), x = ctx(c); put(x, R.buildingSprite(R.BUILDINGS[e.t] ? e.t : 'vivienda', R.CITY_RULES.BROKEN, 0, 0.8, false, false, 0), 38, 66, 1.5);
      const q = new Px(W, H); for (const [a, y, s] of [[31, 40, 4], [38, 35, 5], [45, 41, 3.6]]) { q.ball(a, y, s, s * 1.25, 0xff8a3c, 0, INK); q.ball(a, y + s * 0.4, s * 0.6, s * 0.8, 0xffe48c, 0); } x.drawImage(q.canvas(), 0, 0); put(x, robot(), 14, 66); return c;
    },
    lluvia(city) {
      const p = new Px(W, H); sky(p, clear, 80, 30, 12); rainbow(p, 52); cloud(p, 12, 13); cloud(p, 42, 9); const r = R.rng(8); for (let i = 0; i < 34; i++) p.rect(r() * W, 18 + r() * 34, 0.5, 2, 0x3c8cd8);
      hill(p, 53, 2, 0.13, 1, 0x7ccc74, 0xb8ec9c); hill(p, 60, 1.4, 0.19, 3, 0x4cac60, 0x88d47c); person(p, 41, 67, R.folk(city, Math.min(1, city.pop - 1)).look, true); const c = p.canvas(); put(ctx(c), robot(), 18, 67); return c;
    },
    gente(city, e) {
      const p = new Px(W, H); sky(p, [0xfff0c0, 0xffe08c, 0xffc470, 0xf8a070], 74, 26, 13); rays(p, W / 2, 40, 12, 0xffffff, 0.4); hill(p, 52, 1.5, 0.15, 2, 0x5cb468, 0xa4e08c);
      for (const [n, x, y] of [[3, 9, 57], [4, 21, 55], [5, 34, 55], [6, 47, 57], [0, 13, 68], [1, 28, 69], [2, 43, 68]]) person(p, x, y, R.folk(city, n % Math.max(1, city.pop)).look, n % 2 === 0);
      const c = p.canvas(); big(ctx(c), String(e.n), W / 2 + 1, 6, 6, '#ffffff', '#a8441c'); return c;
    },
    limpia() {
      const p = new Px(W, H); sky(p, [0x74e0d4, 0x44b8cc, 0x3088b8, 0x285c9c, 0x243c7c], 50, 14, 9); hill(p, 58, 1.6, 0.14, 0, 0x285878, 0x5ca0b8);
      for (const [x, y, r, k, t] of [[7, 26, 3.4, 0, 13], [47, 20, 4, 1, 15], [40, 48, 2.6, 2, 9], [20, 10, 2.6, 2, 9]]) rock(p, x, y, r, ROCKS[k], t);
      p.draw(0, 0, W, H, (x, y) => { const d = Math.hypot(x - 26, y - 50); return d > 14 && d < 15.6; }, 0xf0ffff); p.draw(0, 0, W, H, (x, y) => Math.hypot(x - 26, y - 50) < 14, 0xc8f8ff, 0.35);
      for (const [x, y] of [[13, 34], [40, 36], [26, 28]]) { p.rect(x - 1.5, y, 3.5, 0.5, 0xffffff); p.rect(x, y - 1.5, 0.5, 3.5, 0xffffff); }
      const c = p.canvas(); put(ctx(c), robot(), 26, 65); return c;
    },
    // un edificio, en grande
    obra(city, e) { return hero(e.t, false, [[0xc8f4e4, 0x8cdccc, 0x5cb8c4, 0x3c8cb0], [0xffe4b0, 0xffc484, 0xf09874, 0xc46c80], [0xe4d4ff, 0xc0a4f0, 0x9478d8, 0x6454b0]][e.t.length % 3], city); },
    grande(city) { const b = city.d.buildings.find((o) => o.big); return hero(b ? b.type : 'prensa', true, [0xffd48c, 0xf4a05c, 0xd87048, 0x9c4c4c], city); },
    fin(city) {
      const p = new Px(W, H); sky(p, [0x5c5cb4, 0x44449c, 0x303080, 0x242464, 0x1c1c50], 74, 26, 11); stars(p, 22, 0xf4f8ff, 5);
      for (const [x, y, r, c] of [[14, 16, 11, 0xff6a8c], [42, 12, 10, 0xffd24d], [30, 30, 8, 0x74f0d0]]) for (let i = 0; i < 14; i++) for (let k = 0.4; k <= 1; k += 0.2) { const a = (i / 14) * Math.PI * 2; p.rect(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, k > 0.9 ? 1.5 : 0.75, k > 0.9 ? 1.5 : 0.75, k > 0.9 ? 0xffffff : c); }
      hill(p, 58, 1.4, 0.16, 1, 0x3c6c8c, 0x7cb4c4); person(p, 9, 67, R.folk(city, 0).look, true); person(p, 47, 67, R.folk(city, Math.min(1, Math.max(0, city.pop - 1))).look, true); const c = p.canvas(); put(ctx(c), robot(), W / 2, 67); return c;
    },
  };
  function hero(type, huge, l, city) {
    const p = new Px(W, H); sky(p, l, 74, 24, 13); rays(p, W / 2, 42, 10, 0xffffff, 0.35, 0, 0.02); hill(p, 56, 1.5, 0.15, 2, 0x4ca45c, 0x98d87c); person(p, 48, 68, R.folk(city, 0).look, true);
    const c = p.canvas(), img = R.buildingSprite(type, 'ok', type === 'molino' ? 0 : 1, 1, false, huge), k = huge ? 1.25 : 1.6; put(ctx(c), img, 26, 66, k); return c;
  }
  // pintado sobre bloques: juntas finas y un marco blanco
  const wall = (c) => {
    const x = ctx(c); x.globalAlpha = 0.1; x.fillStyle = '#1c2438'; for (let j = 0, n = 0; j < c.height; j += 14, n++) { x.fillRect(0, j, c.width, 1); for (let i = n % 2 ? 0 : 14; i < c.width; i += 28) x.fillRect(i, j, 1, 14); } x.globalAlpha = 1;
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, c.width, 3); x.fillRect(0, c.height - 3, c.width, 3); x.fillRect(0, 0, 3, c.height); x.fillRect(c.width - 3, 0, 3, c.height); return c;
  };
  // los colores de la pared, en pequeño: la media de lo que cae en cada punto. (u, v) de 0 a 1
  const sampler = (c) => {
    const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data;
    return (u, v) => { const x0 = Math.floor(u * w - 1.8), y0 = Math.floor(v * h - 1.8); let r = 0, g = 0, b = 0, n = 0; for (let y = Math.max(0, y0); y < Math.min(h, y0 + 4); y++) for (let x = Math.max(0, x0); x < Math.min(w, x0 + 4); x++) { const i = (y * w + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } return n ? (Math.round(r / n) << 16) | (Math.round(g / n) << 8) | Math.round(b / n) : 0xffffff; };
  };
  const done = new Map(); // por dibujo: { img, at }
  // la clave de un dibujo dice todo lo que cambia en él: así vale para guardarlo aquí y en la caché de los edificios
  R.muralKey = (city, id) => {
    const e = id && id !== 'abrazo' && R.diary.find(city, id); if (id !== 'abrazo' && !(e && PAINT[e.k])) return 0;
    const key = [id, (e && (e.n || e.t)) || '', city.d.face || 0, id === 'grande' || id === 'lluvia' || id === 'gente' || id === 'fin' ? Math.min(7, city.pop) : 0].join('.');
    if (!done.has(key)) { if (done.size > 40) done.clear(); done.set(key, { paint: () => PAINT[e ? e.k : 'abrazo'](city, e) }); }
    return key;
  };
  const get = (key) => { const o = done.get(key); if (o && !o.img) { o.img = wall(o.paint()); o.at = sampler(o.img); } return o; };
  // el dibujo entero de un recuerdo de la ciudad, y el color de un punto para la pared
  R.muralImage = (city, id) => get(R.muralKey(city, id) || R.muralKey(city, 'abrazo')).img;
  R.muralAt = (key) => { const o = get(key); return o ? o.at : null; };

  // ---------- banderas ----------
  // fondo: (u, v) de 0 a 1 y los tres colores. Símbolo: se pinta en (x, y), de unos 14 píxeles
  const BG = {
    franjas: (u, v, c) => c[Math.min(2, Math.floor(v * 3))], palos: (u, v, c) => c[Math.min(2, Math.floor(u * 3))], diagonal: (u, v, c) => (Math.abs(u - v) < 0.12 ? c[2] : u > v ? c[0] : c[1]),
    pico: (u, v, c) => (u < 0.42 - Math.abs(v - 0.5) * 0.84 ? c[1] : v < 0.5 ? c[0] : c[2]), sol: (u, v, c) => (Math.floor((Math.atan2(v * 2 - 1, u * 3 - 1.5) / Math.PI + 1.0625) * 8) % 2 ? c[0] : c[1]),
    onda: (u, v, c) => { const h = 0.62 + 0.07 * Math.sin(u * 12); return v > h + 0.13 ? c[1] : v > h ? c[2] : c[0]; },
  };
  const SYM = {
    arbol: (p, x, y) => { p.plate(x - 1, y + 2, 2, 6, 0x7c4c30, 0, INK, 0.5); p.ball(x, y - 2, 6, 5.4, 0x4cb45c, 0, INK); p.ball(x - 2, y - 3.4, 2, 1.6, 0xa8ec90, 0); },
    pino: (p, x, y) => { p.plate(x - 1, y + 4, 2, 4, 0x7c4c30, 0, INK, 0.5); for (const [a, w] of [[4, 6], [0, 4.6], [-4, 3.2]]) p.shape(x - w, y + a - 6, x + w, y + a + 1, (m, n) => Math.abs(m - x) < ((n - (y + a - 5)) * w) / 5 && n < y + a, 0x2c9c78, INK); },
    engranaje: (p, x, y) => p.shape(x - 7, y - 7, x + 7, y + 7, (a, b) => { const d = Math.hypot(a - x, b - y), t = Math.atan2(b - y, a - x); return d < 4.8 + (Math.cos(t * 8) > 0.1 ? 1.8 : 0) && d > 1.9; }, 0xffd24d, INK),
    meteoro: (p, x, y) => { p.shape(x - 8, y - 8, x + 8, y + 8, (a, b) => { const u = (a - x + 2.5) * 0.7 - (b - y - 2.5) * 0.7, v = (a - x + 2.5) * 0.7 + (b - y - 2.5) * 0.7; return u > 0 && u < 12 && Math.abs(v) < 4 * (1 - u / 12); }, 0xffd24d, INK); p.ball(x - 2.5, y + 2.5, 4, 4, 0xf07848, 0, INK); p.rect(x - 4, y + 1, 1.4, 1.4, 0xffd8b0); p.rect(x - 2, y + 4, 1, 1, 0xb84c30); },
    corazon: (p, x, y) => heart(p, x, y, 6, 0xff5a78, 0xffc4cc),
    robot: (p, x, y) => { p.rect(x - 0.5, y - 8, 1, 3, INK); p.ball(x, y - 8, 1.2, 1.2, 0xffffff, 0, INK); p.plate(x - 7, y - 5.5, 14, 11, 0xf0f4f8, 0, INK, 2); p.plate(x - 5.2, y - 3.4, 10.4, 6.8, 0x285c84, 0, INK, 1.5); p.rect(x - 3.2, y - 1.4, 2, 2.4, 0x74f0ff); p.rect(x + 1.2, y - 1.4, 2, 2.4, 0x74f0ff); },
    espiga: (p, x, y) => { p.rect(x - 0.5, y - 4, 1, 12, 0x5c8c2c); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.ball(x + s * 2.2, y - 5 + i * 2.8, 1.8, 1.5, 0xffe068, 0, INK); p.ball(x, y - 7.6, 1.4, 2, 0xffe068, 0, INK); },
    pincel: (p, x, y) => { const at = (a, b) => [(a - x) * 0.7 - (b - y) * 0.7, (a - x) * 0.7 + (b - y) * 0.7]; p.shape(x - 8, y - 8, x + 8, y + 8, (a, b) => { const [u, v] = at(a, b); return u > -2 && u < 9 && Math.abs(v) < 1; }, 0xc48850, INK); p.shape(x - 8, y - 8, x + 8, y + 8, (a, b) => { const [u, v] = at(a, b); return u > -8 && u <= -2 && Math.abs(v) < 2.2 * Math.min(1, (u + 8) / 4); }, 0xff5a84, INK); },
    pez: (p, x, y) => { p.shape(x - 8, y - 5, x + 8, y + 5, (a, b) => ((a - x + 1.5) / 5.5) ** 2 + ((b - y) / 3.6) ** 2 < 1 || (a > x + 2.5 && a < x + 7 && Math.abs(b - y) < (a - x - 2) * 0.85), 0x5cc4ec, INK); p.rect(x - 4.5, y - 1.5, 1, 1, INK); p.rect(x - 1, y - 2.5, 0.5, 5, 0x2c84b4); },
    ola: (p, x, y) => { for (const [k, c] of [[-4, 0xffffff], [0, 0x8ce4f4], [4, 0xffffff]]) p.shape(x - 8, y + k - 3, x + 8, y + k + 3, (a, b) => Math.abs(a - x) < 7 && Math.abs(b - y - k - 1.4 * Math.sin((a - x) * 0.9)) < 1.1, c, INK); },
  };
  R.flagOk = (f) => !!(f && BG[f.b] && SYM[f.s] && Array.isArray(f.c) && f.c.length === 3 && f.c.every((n) => Number.isInteger(n) && n >= 0 && n <= 0xffffff));
  R.FLAG = { bg: Object.keys(BG), sym: Object.keys(SYM) };
  const flags = new Map();
  // la bandera en su mástil: 51 × 48 píxeles lógicos
  R.flagImage = (f) => {
    const id = JSON.stringify(f); if (flags.has(id)) return flags.get(id); if (flags.size > 30) flags.clear();
    const FW = 42, FH = 28, q = new Px(FW, FH), at = f.b === 'pico' ? 0.17 : 0.5; q.draw(0, 0, FW, FH, null, (x, y) => BG[f.b](x / FW, y / FH, f.c)); SYM[f.s](q, FW * at, FH * 0.5);
    const flat = q.canvas(), mk = () => { const c = document.createElement('canvas'); c.width = flat.width + 18; c.height = flat.height + 40; return c; }, w = mk(), out = mk(), y = ctx(w), x = ctx(out);
    // ondea: cada columna sube o baja un poco, con su luz y su sombra
    for (let i = 0; i < flat.width; i++) { const k = i / flat.width, dy = Math.round(Math.sin(i / 11 + 0.6) * 3.4 * Math.min(1, k * 2.4)), s = Math.cos(i / 11 + 0.6); y.drawImage(flat, i, 0, 1, flat.height, 9 + i, 12 + dy, 1, flat.height); y.globalAlpha = Math.abs(s) * 0.16 * Math.min(1, k * 3); y.fillStyle = s < 0 ? '#fff' : '#1c2438'; y.fillRect(9 + i, 12 + dy, 1, flat.height); y.globalAlpha = 1; }
    const d = y.getImageData(0, 0, w.width, w.height), a = (i, j) => i >= 0 && j >= 0 && i < w.width && j < w.height && d.data[(j * w.width + i) * 4 + 3] > 0; x.fillStyle = '#2a3142'; for (let j = 0; j < w.height; j++) for (let i = 0; i < w.width; i++) if (!a(i, j) && (a(i - 1, j) || a(i + 1, j) || a(i, j - 1) || a(i, j + 1))) x.fillRect(i, j, 1, 1);
    const P = new Px(out.width / 2, out.height / 2); P.plate(2, 3, 2.5, out.height / 2 - 4, 0xb08050, 0, INK, 0.5); P.rect(2, 3, 0.8, out.height / 2 - 4, 0xe0b880); P.ball(3.2, 3, 2.2, 2.2, 0xffd24d, 0, INK);
    x.drawImage(w, 0, 0); x.drawImage(P.canvas(), 0, 0); flags.set(id, out); return out;
  };
})();
