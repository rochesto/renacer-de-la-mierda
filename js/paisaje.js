// PAISAJE: el fondo de la lluvia, de la ventana del Taller y de los finales.
// Colores lisos, sin tramado: del polvo y las ruinas a una ciudad clara, con el mismo estilo que los edificios.
(function () {
  const { Px, key, pal, step, noise, mix, css, clamp, rampAt } = R.art, K = R.PX;

  // cielo, de arriba abajo, en tres momentos. Arriba es más oscuro, para que los meteoritos se lean bien
  const SKY = {
    piedra: ['3c2830 58383a 784c42 9c664c c08860 dcac78 f0d09c', '2f6a86 4f8c94 80aa9c b4c49c ecd8a0 fcd890 fcc484', '1d50c8 2f7ae8 4a9cf4 6cbcfa 98d8fc c0ecfc e8f8fc'],
    desierto: ['40302a 604636 846044 a87e50 c89c60 e0bc7c f0d8a4', '3c6494 6c8ca4 a0a8a4 d4bc94 f4cc88 fcc478 fcb070', '1c68c4 3090e0 58b4ec 90d4f0 c4e8e4 f4ecc4 fce0a0'],
    costa: ['343438 504a48 706258 8e7c6a ac987e ccb898 e4d4b4', '34588c 54809c 84a8b0 b8c4b4 f0d4a4 fcc498 fcb098', '185cc4 2c80e0 48a8f0 70c8f8 a0e2fc ccf4fc f0fcf8'],
    capital: ['2e2834 463840 62484c 845c56 a87a66 cca080 e8c8a0', '2c3c68 4c588c 7470a0 a88ca4 e0b09c fccc94 fce0ac', '204cb8 3874e0 5ca0f4 88c4fc b4e0fc dcf2fc f8fcfc'],
    helada: ['34343c 4c4a52 68646a 867e80 a69a98 c6b8b0 e0d4c8', '2c4878 4c68a0 7490bc 9cb0cc c4c4d8 e8d4d0 fce0c8', '1c48b0 306cd8 5098ec 7cbcf8 a8dcfc d4f2fc f4fcfc'],
  };
  // fachadas de cada ciudad cuando está limpia
  const WALL = {
    piedra: [0xf8ecd4, 0xf0a888, 0xa8d4e4, 0xf4cc80, 0xe4e8ec],
    desierto: [0xf8e4bc, 0xf0c088, 0xfcf4e0, 0xe8a47c, 0xb4dcd4],
    costa: [0xfcfcf4, 0xa8dce4, 0xfcb4a4, 0xf8dc94, 0xb8e4c8],
    capital: [0xf0f4fc, 0xc8c0f0, 0xb4d8f4, 0xf4d4ec, 0xdce4f0],
    helada: [0xf0f4f8, 0xb4cce8, 0xe4b8a8, 0xd0dce8, 0xc4c4e4],
  };
  const LEAF = { piedra: [0x3c9c58, 0x74cc68], desierto: [0x5c9c54, 0x98c868], costa: [0x2c9c7c, 0x6cd098], capital: [0xa080dc, 0xd0b4f4], helada: [0x3c8c84, 0xf0fafc] };
  // el corte del suelo, de la acera hacia abajo
  const EARTH = {
    piedra: ['a07658 8a644c 765442 64483a', 'a88058 94704c 806044 6e523c', 'd09868 bc845a a8724e 946246'],
    desierto: ['ac8458 987048 84603e 705236', 'cca064 b88c56 a47a4c 906a44', 'f0c480 e0b06c d09c5c bc884e'],
    costa: ['94806c 806e5e 6e5e52 5e5048', 'c0a880 ac946e 988060 847054', 'f0d4a0 dcbc88 c8a474 b49064'],
    capital: ['887078 766068 64525c 544650', '908cac 7e7a9c 6c698c 5c5a7c', 'bcb4e4 a69ed4 928ac2 7e78b0'],
    helada: ['98908e 847c7c 706a6c 5e5a5e', 'a4b0c8 909eba 7c8cac 6a7a9c', 'd0e8fc b4d4f4 98bee8 80a8d8'],
  };
  const DUST = 0x9c7860;
  const col1 = (f) => { const m = new Map(); return (x) => { let v = m.get(x); if (v === undefined) m.set(x, (v = f(x))); return v; }; }; // un cálculo por columna, no por píxel

  function cloud(p, x, y, s, C) {
    const B = [[-20, 3, 6], [-12, -2, 9], [-2, -8, 12], [9, -3, 10], [19, 2, 7], [4, 2, 8]], at = (a, b, up) => B.some(([dx, dy, r]) => Math.hypot(a - x - dx * s, b - y - dy * s + up) <= r * s - up * 0.4);
    p.draw(x - 27 * s, y - 21 * s, x + 27 * s, y + 6 * s, (a, b) => b < y + 5 * s && at(a, b, 0), (a, b) => (at(a + 1.5 * s, b, 3 * s) && b < y + 1.5 * s ? C[2] : b > y + 2.5 * s ? C[0] : C[1]));
  }

  // un edificio lejano. C: [luz, pared, sombra, cristal, remate]
  function house(p, x0, w, h, gy, C, ok, form, seed, t, snow) {
    const top = gy - h, x1 = x0 + w, cx = x0 + w / 2;
    if (!ok) { // en ruinas: el borde roto y huecos sin cristal
      const on = (a, b) => a >= x0 && a < x1 && b > top + noise(a, 3, 3.5, seed) * 16 + (a - x0) * ((seed % 3) - 1) * 0.25;
      p.draw(x0, top - 6, x1, gy, on, (a, b) => (!on(a, b - 1) ? C[0] : a > x0 + w * 0.7 ? C[2] : C[1]));
      const r = R.rng(seed);
      for (let y = top + 10; y < gy - 5; y += 7) for (let x = x0 + 2.5; x < x1 - 3; x += 5) if (r() < 0.6) p.draw(x, y, x + 2.5, y + 3.5, (a, b) => a >= x && a < x + 2.5 && b >= y && b < y + 3.5 && on(a, b - 2), C[3]);
      return;
    }
    const wall = (a, y, b, h2) => { p.rect(a, y, b - a, h2, C[1]); p.rect(a + (b - a) * 0.7, y, (b - a) * 0.3, h2, C[2]); p.rect(a, y, 1, h2, C[0]); };
    if (form === 1) p.draw(x0, top - w / 2, x1, top, (a, b) => Math.hypot((a - cx) / (w / 2 - 1), (b - top) / (w * 0.42)) < 1, (a) => (a < cx - w * 0.12 ? mix(C[4], 0xffffff, 0.3) : a > cx + w * 0.25 ? mix(C[4], C[2], 0.4) : C[4])); // cúpula
    else if (form === 2) { wall(x0 + 3, top - 7, x1 - 3, 7); p.rect(x0 + 2, top - 8, w - 4, 1.5, C[4]); } // ático
    else if (form === 3) { p.rect(cx - 0.5, top - 10, 1, 10, C[2]); p.rect(cx - 2.5, top - 7, 5, 1, C[2]); p.rect(cx - 1, top - 11, 2, 2, C[4]); } // antena
    else if (form === 4) p.draw(x0 - 1, top - w * 0.4, x1 + 1, top, (a, b) => top - b < (w / 2 + 1 - Math.abs(a - cx)) * 0.75, (a) => (a < cx ? C[4] : mix(C[4], C[2], 0.5))); // tejado
    else p.draw(x0 + 1, top - 4, x1 - 1, top, (a, b) => top - b < 1.2 + noise(a, 1, 2, seed) * 3, (a, b) => (top - b > 2 ? C[6] : C[5])); // jardín en la azotea
    wall(x0, top, x1, h);
    p.rect(x0 - 0.5, top, w + 1, 1.5, form === 4 ? C[0] : C[4]);
    if (snow) p.draw(x0 - 1, top - w * 0.45, x1 + 1, top + 3, (a, b) => { const y = form === 4 ? top - (w / 2 + 1 - Math.abs(a - cx)) * 0.75 : form === 1 ? top - Math.sqrt(Math.max(0, 1 - ((a - cx) / (w / 2 - 1)) ** 2)) * w * 0.42 : top - 1; return b >= y && b < y + 1.8 + noise(a, 2, 2, 8) * 1.6; }, 0xffffff);
    const dark = mix(C[3], C[2], 0.45), kind = seed % 3, r = R.rng(seed);
    if (kind === 0) for (let y = top + 5; y < gy - 4; y += 6) { p.rect(x0 + 2.5, y, w - 5, 2.5, C[3]); p.rect(x0 + w * 0.7, y, w * 0.3 - 2.5, 2.5, dark); p.rect(x0 + 2.5, y, 2, 1, 0xffffff, 0.6); }
    else if (kind === 1) for (let y = top + 5; y < gy - 5; y += 7) for (let x = x0 + 2.5; x < x1 - 3.5; x += 5) { const c = r() < 0.16 ? 0xffe8a0 : x > x0 + w * 0.66 ? dark : C[3]; p.rect(x, y, 3, 4, c); p.rect(x, y, 1, 1.5, 0xffffff, 0.5); }
    else for (let x = x0 + 2.5; x < x1 - 2.5; x += 4) { p.rect(x, top + 5, 2, h - 9, x > x0 + w * 0.66 ? dark : C[3]); for (let y = top + 11; y < gy - 5; y += 8) p.rect(x, y, 2, 1, x > x0 + w * 0.66 ? C[2] : C[1]); }
  }

  function tree(p, x, gy, h, kind, t, live, seed) {
    const T = key(t, '#6c4c3c', '#74503c', '#8c5c40');
    if (!live) { for (let i = 0; i < h * 0.8; i += 0.5) p.rect(x - 0.5, gy - i, 1, 0.5, T); for (const [d, a] of [[-1, 0.42], [1, 0.55], [-1, 0.68]]) for (let i = 0; i < h * 0.26; i += 0.5) p.rect(R.snap(x + d * i), R.snap(gy - h * a - i), 0.5, 1, T); return; }
    const C = LEAF[kind];
    p.rect(x - 0.5, gy - h * 0.5, 1.5, h * 0.5, T);
    if (kind === 'helada') { p.draw(x - 7, gy - h, x + 7, gy - 1.5, (a, b) => { const v = (b - gy + h) / h; return v >= 0 && Math.abs(a - x) < (((v * 3) % 1) * 0.55 + 0.25 + v * 0.7) * 3; }, (a, b) => { const v = (((b - gy + h) / h) * 3) % 1; return v < 0.32 && a < x + 1 ? C[1] : C[0]; }); return; }
    const r = h * 0.36;
    for (const [dx, dy, q] of [[0, 0, 1], [-r * 0.7, r * 0.5, 0.7], [r * 0.7, r * 0.45, 0.7]]) p.ball(x + dx, gy - h + r + dy, r * q, r * q, C[0], 0);
    p.ball(x - r * 0.3, gy - h + r * 0.8, r * 0.62, r * 0.55, C[1], 0);
  }

  R.makeBackground = function (W, H, gy, t, theme) {
    t = clamp(t); theme = SKY[theme] ? theme : 'piedra';
    const p = new Px(W, H), desert = theme === 'desierto', ice = theme === 'helada', coast = theme === 'costa', rnd = R.rng(4);
    // el decorado está pensado para 180 px de ancho; en un mundo más ancho se reparte
    const wide = W / 180, at = (x) => Math.round(x * wide), ox = Math.round((W - 180) / 2);

    // cielo: franjas finas y casi rectas
    const sky = rampAt(t, SKY[theme]), N = 26, band = Array.from({ length: N }, (_, i) => { const v = (i / (N - 1)) * (sky.length - 1), j = Math.min(sky.length - 2, Math.floor(v)); return mix(sky[j], sky[j + 1], v - j); });
    const wave = col1((x) => 0.012 * Math.sin(x / 31) + 0.006 * Math.sin(x / 11 + 2));
    p.draw(0, 0, W, gy, null, (x, y) => band[clamp(Math.floor((y / gy + wave(x)) * N), 0, N - 1)]);
    const air = band[N - 3];
    if (t < 0.45) for (let i = 0; i < 40; i++) p.rect(R.snap(rnd() * W), R.snap(rnd() * gy * 0.4), 0.5, 0.5, 0xf0d8b8, (0.45 - t) * 1.6);

    // aurora: aparece cuando el cielo de la ciudad helada se abre
    if (ice && t > 0.2) for (const [y0, col, ph] of [[64, 0x6cf4b8, 0], [92, 0xa8a8ff, 2]]) {
      const mid = (x) => y0 + 13 * Math.sin(x / 34 + ph) + 5 * Math.sin(x / 14 + ph * 2), al = clamp((t - 0.2) * 2.5);
      for (const [h, a] of [[26, 0.13], [15, 0.17], [6, 0.24]]) p.draw(0, y0 - 50, W, y0 + 20, (x, y) => { const d = mid(x) - y; return d > 0 && d < h * (0.7 + 0.6 * noise(x, 3, 9, 40 + ph)); }, col, a * al);
    }

    // sol: bajo y velado entre el polvo, alto y limpio al final
    const sx = at(122) + 8 * t, sy = gy - 66 - (gy - 66 - Math.min(84, gy * 0.42)) * t * t, sr = 19 - 6 * t, sun = key(t, '#f8dca4', '#fff0b8', '#ffe45c');
    p.ball(sx, sy, sr + 7, sr + 7, mix(sun, band[clamp(Math.floor((sy / gy) * N), 0, N - 1)], 0.72), 0);
    p.ball(sx, sy, sr + 3, sr + 3, mix(sun, 0xffffff, 0.45), 0); p.ball(sx, sy, sr, sr, sun, 0);

    const CL = key(t, pal('8c6050 a47660 bc9074'), pal('dca884 f4cca0 fce8c8'), pal('b4dcf8 e4f4fc ffffff'));
    for (const [x, y, s] of desert && t >= 0.4 ? [[30, 0.3, 0.7]] : [[26, 0.42, 1.3], [150, 0.33, 1.1], [80, 0.6, 0.8], [8, 0.2, 0.8]]) cloud(p, at(x), gy * y, s, CL);

    // columnas de humo que se apagan
    if (t < 0.5 && !desert) for (const [x0, h] of [[30, 44], [156, 50]]) {
      const al = 0.42 * (1 - 2 * t);
      for (const [d, c, a] of [[0, 0x5c4440, al], [2.5, 0x7c5c50, al * 0.8]]) { // se marca la silueta entera y se funde de una vez
        const hit = new Set();
        for (let i = 0; i < 26; i++) {
          const q = i / 26, r = 4 + q * 9 - d, x = at(x0) + q * 34 + Math.sin(i) * 3 - d, y = gy - h - i * 4 - d;
          p.draw(Math.max(x - r, at(x0) - 10), Math.max(0, y - r), x + r, y + r, (u, v) => { if (Math.hypot(u - x, v - y) < r) hit.add(v * 4096 + u); return false; }, 0);
        }
        p.draw(at(x0) - 10, gy - h - 118, at(x0) + 52, gy - h + 6, (u, v) => hit.has(v * 4096 + u), c, a);
      }
    }

    const dune = (base, amp, k, ph, col, hi) => { const top = col1((x) => gy - base - amp * Math.sin(x * k + ph) - amp * 0.35 * Math.sin(x * k * 2.3 + ph * 2)); p.draw(0, gy - base - amp * 1.4, W, gy, (x, y) => y > top(x), (x, y) => (y - top(x) < 1.5 ? hi : col)); };
    if (ice) for (const [x0, h, w] of [[at(20), 74, 52 * wide], [at(96), 58, 44 * wide], [at(160), 84, 58 * wide]]) {
      const M = [key(t, '#a8a0a0', '#ecf0f8', '#ffffff'), key(t, '#8c8488', '#bccce4', '#c8e4fc'), key(t, '#786c70', '#90a8cc', '#9cc8f0'), key(t, '#665c62', '#7890b8', '#80b0e4')];
      p.draw(x0 - w, gy - h, x0 + w, gy, (x, y) => y > gy - h + (Math.abs(x - x0) * h) / w + (noise(x, y, 9, 71) - 0.5) * 6, (x, y) => { const lit = x < x0 + (noise(x, y, 9, 73) - 0.5) * 9, snow = y - gy + h < h * (0.35 + 0.25 * t) + Math.abs(((x + 400) % 12) - 6) * 1.4; return M[(snow ? 0 : 2) + (lit ? 0 : 1)]; });
    }
    if (desert) dune(30, 8, 0.035, 1, key(t, '#b08058', '#d8a870', '#f4cc88'), key(t, '#c09468', '#e8c08c', '#fce4ac'));

    // La torre central de las máquinas. Su ojo vigila en rojo hasta que se fía de los humanos.
    if (theme === 'capital') {
      const cx = at(64), h = Math.min(118, gy - 34), C = rampAt(t, ['50404a 64505a 78626a 8c747a', '5c6488 7480a4 94a0bc b8c0d0', '8c94d0 b0b8e8 d8dcf8 f8fafc']), top = gy - h;
      const half = (y) => { const v = (gy - y) / h; return v > 0.72 ? 13 + (v - 0.72) * 22 : 11 + (0.72 - v) * 16; };
      p.draw(cx - 26, top, cx + 26, gy, (x, y) => Math.abs(x - cx) < half(y), (x, y) => { const e = (x - cx) / half(y); return (y - top) % 22 < 1 ? C[1] : e < -0.55 ? C[3] : e > 0.5 ? C[1] : C[2]; });
      p.rect(cx - 0.5, top - 20, 1, 20, C[0]); p.rect(cx - 8, top - 9, 1, 9, C[0]); p.rect(cx + 7, top - 12, 1, 12, C[0]);
      const eye = key(t, '#f05440', '#ffb84c', '#4cf0d0'), ey = top + 19;
      for (const [r, a] of [[24, 0.12], [17, 0.18]]) p.draw(cx - r, ey - r, cx + r, ey + r, (x, y) => Math.hypot(x - cx, y - ey) < r, eye, a);
      p.ball(cx, ey, 11, 11, C[0], 0); p.ball(cx, ey, 9, 9, eye, 0); p.ball(cx, ey, 5.5, 5.5, mix(eye, 0xffffff, 0.45), 0); p.ball(cx, ey, 2.6, 2.6, 0x2a3142, 0); p.rect(cx - 4, ey - 5, 2, 2, 0xffffff);
      for (let y = top + 44; y < gy - 4; y += 11) for (const d of [-7, -2, 3]) p.rect(cx + d, y, 3, 3, (y + d) % 3 < 1.4 ? eye : C[0]);
      for (const d of [-1, 1]) p.draw(0, top + 30, W, gy, (x, y) => (x - cx) * d > 12 && Math.abs(y - (top + 34 + Math.abs(x - cx) * 0.25 + 9 * Math.sin((Math.abs(x - cx) / 46) * Math.PI % Math.PI))) < 0.4, C[0]); // cables
    }

    // Dos filas de edificios. Cada uno está en ruinas hasta que la partida llega a su momento.
    const ROOF = [0xe88858, 0x5c9cc8, 0xa88cd8, 0x68b888], lf = LEAF[theme];
    const row = (seed, mn, mx, gap, fog) => {
      const r = R.rng(seed), veil = (c) => mix(mix(c, DUST, clamp(0.72 - t * 1.1)), air, fog);
      for (let x = -6; x < W;) {
        const w = 14 + Math.floor(r() * 12), mid = x + w / 2 > ox + 58 && x + w / 2 < ox + 122, h = Math.round((mn + r() * (mx - mn)) * (mid ? 0.72 : 1)), when = 0.12 + r() * 0.7, ok = t >= when, x0 = x, skip = r() < gap, sd = Math.floor(r() * 900) + 7;
        const c = WALL[theme][Math.floor(r() * 5)], q = r(), form = desert && q < 0.4 ? 1 : (ice || coast) && q < 0.45 && w < 21 ? 4 : Math.floor(q * 4) % 4;
        x += w + Math.floor(r() * 5) + (r() < 0.25 ? 6 : 0);
        if (skip) continue;
        const sh = key(t, '#6c4c44', '#5c6c84', '#7c8cc0');
        house(p, x0, w, h, gy, [veil(mix(c, 0xffffff, 0.45)), veil(c), veil(mix(c, sh, 0.32)), ok ? veil(key(t, '#7c8c8c', '#5ca0b8', '#5cb8e0')) : veil(0x6c5048), veil(ROOF[sd % 4]), veil(lf[0]), veil(lf[1])], ok, form, sd, t, ice && ok);
      }
    };
    row(5, 46, 96, desert ? 0.45 : 0.05, 0.58);
    // la grúa trabaja mientras queda ciudad por levantar
    if (t < 0.85 && !desert) {
      const c = mix(key(t, '#8c5838', '#d8a044', '#f0b444'), air, 0.25), l = mix(c, 0xffffff, 0.3);
      p.rect(ox + 118, gy - 96, 4, 96, c); p.rect(ox + 84, gy - 96, 58, 3, c); p.rect(ox + 136, gy - 93, 6, 6, 0x6c5c5c); p.rect(ox + 119, gy - 106, 2, 10, c);
      p.draw(ox + 84, gy - 107, ox + 142, gy - 95, (x, y) => Math.abs(y - (gy - 106 + Math.abs(x - ox - 120) * (x < ox + 120 ? 0.29 : 0.5))) < 0.5 && y < gy - 95, c);
      p.draw(ox + 118, gy - 93, ox + 122, gy, (x, y) => Math.abs(((y - x * 1.7) % 7 + 7) % 7) < 0.8, l);
      p.rect(ox + 90, gy - 93, 0.5, 18, 0x6c5c5c); p.rect(ox + 87, gy - 75, 7, 4, c); p.rect(ox + 87, gy - 75, 7, 1, l);
    }
    row(23, 22, 54, desert ? 0.5 : 0.22, 0.26);

    if (coast) {
      // el mar llega hasta los edificios; agua turbia al principio y turquesa al final
      const sh = gy - 27, S = rampAt(t, ['5c6860 687468 788470 a4a48c', '3c7c94 4c94a4 68b0b4 e4e4c4', '1c8cd4 2cacdc 58cce4 f0fcfc']);
      p.draw(0, sh, W, gy, null, (x, y) => { const d = (y - sh) / 27, q = Math.floor(y - sh); return q % 5 === 2 && Math.sin(x / (5 + d * 6) + q * 2.1) > 0.72 ? S[3] : S[clamp(Math.floor((d + 0.03 * Math.sin(x / 9)) * 3), 0, 2)]; });
      p.rect(0, sh, W, 1, S[3], 0.7);
      if (t < 0.5) { // barco hundido
        const bx = at(38), by = gy - 10, rust = key(t, '#94604a', '#b47858', '#b47858'), hi = mix(rust, 0xffffff, 0.25);
        p.draw(bx - 16, by - 16, bx + 18, by, (x, y) => y < by - Math.sin(x) * 0.4 && y > by - 5 - (x - bx + 16) * 0.32 && x > bx - 14 && x < bx + 14 - (by - y) * 0.4, (x, y) => (y < by - 4 - (x - bx + 16) * 0.32 ? hi : noise(x, y, 2.4, 53) > 0.66 ? 0x6c4840 : rust));
        p.rect(bx + 1, by - 19, 5, 8, rust); p.rect(bx + 1, by - 19, 5, 1, hi);
      } else for (const [x0, q, sc, c] of [[34, 15, 1, 0xf07858], [150, 19, 0.7, 0xf8c050], [96, 21, 0.5, 0xa88cd8]]) { // veleros
        const x = at(x0), y = gy - q;
        p.draw(x - 8 * sc, y - 2 * sc, x + 8 * sc, y + 2 * sc, (a, b) => Math.abs(a - x) < (7 - (b - y) / sc) * sc && b >= y - 1 * sc && b < y + 1.5 * sc, c);
        p.draw(x - 8 * sc, y - 16 * sc, x + 8 * sc, y, (a, b) => b < y - 1.5 * sc && (a > x + 0.5 ? (a - x) / sc < (b - y + 15 * sc) / sc * 0.45 : a < x - 0.5 && (x - a) / sc < (b - y + 12 * sc) / sc * 0.4), (a) => (a > x ? 0xffffff : 0xffe4b8));
      }
      dune(4, 2.5, 0.05, 2, key(t, '#a89078', '#dcc498', '#fce4b0'), key(t, '#bca488', '#f0dcb4', '#fff4d4'));
      if (t > 0.4) for (const x0 of [12, 170]) { // palmeras
        const x = at(x0), h = 26 * clamp((t - 0.4) * 3), cx = x + Math.sin(h / 16) * 3, cy = gy - h;
        p.draw(x - 5, gy - h, x + 5, gy, (a, b) => Math.abs(a - x - Math.sin((gy - b) / 16) * 3) < 0.9, (a, b) => (Math.floor(b) % 4 ? 0xb88050 : 0x94643c));
        for (let i = 0; i < 7; i++) { const an = -2.9 + i * 0.44; for (let q = 0; q < 10; q += 0.4) p.rect(R.snap(cx + Math.cos(an) * q), R.snap(cy + Math.sin(an) * q * 0.7 + q * q * 0.06), 1, 1.5, i % 2 ? 0x2ca070 : 0x70d484); }
      }
    } else if (desert) dune(13, 6, 0.05, 4, key(t, '#9c7050', '#cc9c60', '#f4c070'), key(t, '#b08460', '#e0b878', '#fcdc98'));
    else if (ice) {
      dune(14, 7, 0.06, 1, key(t, '#94888a', '#c8d4e8', '#d8ecfc'), key(t, '#aca0a0', '#e8eef8', '#ffffff'));
      dune(5, 5, 0.1, 3, key(t, '#80767a', '#b0c0dc', '#bcdcf8'), key(t, '#988c8e', '#dce6f4', '#f4fcff'));
    } else {
      const g = 0.35 + 0.65 * clamp(t * 1.6), G = theme === 'capital' ? ['#78c8b0', '#a8e4c8', '#4cac9c', '#7ccfb4'] : ['#6cc070', '#a4dc80', '#40a060', '#74c868'];
      dune(20 * g - 6, 7, 0.07, 1, key(t, '#9c7058', '#a0a870', G[0]), key(t, '#b08468', '#bcc480', G[1]));
      dune(10 * g - 5, 5, 0.11, 3, key(t, '#845c4c', '#84985c', G[2]), key(t, '#986c58', '#a4b46c', G[3]));
    }
    // árboles sueltos, que reviven uno a uno
    if (!coast) for (let i = 0, n = Math.floor((desert ? 4 : ice ? 11 : 8) * wide); i < n; i++) {
      const x = 5 + ((i + 0.2 + rnd() * 0.6) * (W - 10)) / n, h = 11 + rnd() * 8, live = t > 0.15 + rnd() * 0.6;
      if (!(x > ox + 55 && x < ox + 125)) tree(p, R.snap(x), gy, h, theme, t, live, i);
    }

    // SUELO, en corte: capas lisas de tierra con piedras. Aquí va el dedo, así que es tranquilo
    const E = key(t, ...EARTH[theme].map(pal)), deep = H - gy, LAY = [1, 2, 3].map((i) => col1((x) => 9 + (i * (deep - 9)) / 3.4 + 2.5 * Math.sin(x / (17 + i * 6) + i * 2) + 1.2 * Math.sin(x / 7 + i))), lay = (x, i) => LAY[i - 1](x);
    p.draw(0, gy, W, H, null, (x, y) => { const d = y - gy; for (let i = 3; i > 0; i--) { const e = d - lay(x, i); if (e > 0) return e < 1 ? mix(E[i], 0, 0.12) : E[i]; } return E[0]; });
    for (let i = 0; i < 16 * wide * (deep / 58); i++) {
      const x = rnd() * W, y = gy + 13 + rnd() * (deep - 17), r = 1.2 + rnd() * 2.4, d = y - gy; let k = 0; while (k < 3 && d > lay(x, k + 1)) k++;
      p.ball(R.snap(x), R.snap(y), r * 1.4, r, mix(E[k], 0x201420, 0.14), 0); p.ball(R.snap(x), R.snap(y - 0.5), r * 1.4 - 0.5, r - 0.5, mix(E[k], 0xffffff, 0.16), 0);
    }
    if (t < 0.6) for (const [x, w] of [[at(20), 30], [at(120), 36]]) { // vigas enterradas
      const y = gy + deep * 0.6; p.rect(x, y, w, 6, mix(E[2], 0x74402c, 0.5)); p.rect(x, y, w, 1, mix(E[2], 0xd09468, 0.5)); for (let q = x + 3; q < x + w - 2; q += 6) p.rect(q, y + 2.5, 1.5, 1.5, mix(E[3], 0x201414, 0.4));
    } else { // y, cuando la ciudad funciona, su tubería
      const y = gy + R.snap(deep * 0.66), c = mix(E[2], 0xffffff, 0.3); p.rect(0, y, W, 4, c); p.rect(0, y, W, 1, mix(c, 0xffffff, 0.4)); p.rect(0, y + 3, W, 1, mix(c, 0x201830, 0.2));
      for (let x = 14; x < W; x += 44) { p.rect(x, y - 1, 3, 6, mix(c, 0x201830, 0.12)); p.rect(x, y - 1, 3, 1, mix(c, 0xffffff, 0.5)); }
    }
    // la acera se coloca losa a losa; entre medias, hierba, arena o nieve
    const slab = key(t, '#b89c80', '#d0c8b4', '#f0ece0'), G = ice ? ['#b0a4a0', '#e4ecf8', '#ffffff'] : desert || coast ? ['#b89468', '#e4c080', '#fcdc98'] : theme === 'capital' ? ['#8c7864', '#88b08c', '#6cd0a8'] : ['#8c7850', '#94a850', '#6cc858'], g1 = key(t, ...G), g0 = mix(g1, 0x283048, 0.2);
    for (let x = 0; x < W; x += 12) {
      if (rnd() < (t - 0.2) * 1.3 * (ice ? 0.5 : 0.75)) { p.rect(x, gy, 11.5, 5, slab); p.rect(x, gy + 5, 12, 1.5, mix(slab, 0x584868, 0.35)); p.rect(x + 11.5, gy, 0.5, 5, mix(slab, 0x584868, 0.3)); continue; }
      p.draw(x, gy, x + 12, gy + 9, (a, b) => a >= x && a < x + 12 && b < gy + 4 + noise(a, 1, 3, 3) * 3.4, (a, b) => (b < gy + 2.5 ? g1 : g0));
      if (!ice && t > 0.12) for (let a = x; a < x + 12; a += 1) if (rnd() < (desert || coast ? 0.08 : 0.4) * clamp(t * 2)) { const h = R.snap(1 + rnd() * 1.6); p.rect(a, gy - h, 0.5, h, desert || coast ? 0x68a858 : g0); }
      if (t > 0.55 && !ice && !desert && !coast && rnd() < 0.7) { const a = x + 3 + Math.floor(rnd() * 6), c = [0xffffff, 0xffd04c, 0xff84a0][Math.floor(rnd() * 3)]; p.rect(a - 0.5, gy + 1.5, 1.5, 0.5, c); p.rect(a, gy + 1, 0.5, 1.5, c); }
    }
    p.rect(0, gy, W, 0.5, mix(g1, 0xffffff, 0.5));
    return p.canvas();
  };

  // cráter que se queda marcado en el suelo
  R.stampCrater = function (bg, x, gy, r) {
    const c = bg.getContext('2d');
    c.setTransform(K, 0, 0, K, 0, 0);
    x = Math.round(x);
    for (let d = 0; d < 3; d += 0.5) {
      const w = R.snap((r * 2 + 1) * Math.sqrt(1 - (d / 3) ** 2));
      c.fillStyle = d < 1 ? '#4a3438' : '#6c4c48';
      c.fillRect(x - w, gy + d, w * 2, 0.5);
    }
    c.fillStyle = '#e0b888';
    c.fillRect(x - r * 2 - 2, gy - 0.5, 1.5, 0.5); c.fillRect(x + r * 2 + 1, gy - 0.5, 1.5, 0.5);
  };
})();
