// Dibujo del TALLER: máquinas, su sala, los iconos de materiales, los dos gestos y los
// colores de los menús. Igual que el resto, va del óxido (look = 0) al limpio (look = 1).
(function () {
  const R = (window.R = window.R || {});
  const { Px, key, pal, step, noise, mix, hex, css, clamp, smooth, makeMeteor } = R.art;
  const ramp = (t, a, b, c) => key(t, pal(a), pal(b), pal(c));
  const quant = (t) => Math.round(clamp(t) * 10) / 10;

  const steel = (t) => ramp(t, '2a2624 48423c 6c6458 948a78 bcb09a', '2c3448 4c5c74 748ca0 a0b8c4 d4e4e4', '2c4080 4c70bc 80a8e4 b8d8fc ffffff');
  const paint = (t) => ramp(t, '54200f 7c3418 a44c20 c86c30', '8a2c28 b04434 d8603c f48848', 'a82c34 d44438 f4643c ff9448');
  const brick = (t) => ramp(t, '2c1610 4c2418 6c3622 8c4c30', '481c1c 7c3028 a44838 cc6c4c', '701c34 a83040 dc5048 ff8468');
  const amber = (t) => ramp(t, '54361c 7c5428 a87838 cc9c50', '6c3c1c 9c6428 d09038 f0bc5c', '8c4410 c87420 f8a830 ffd868');
  const yellow = (t) => key(t, '#c8902c', '#f0b838', '#ffd03c');
  const line = (t) => key(t, '#120b0a', '#141020', '#0e1230');

  // óxido solo sobre lo ya dibujado
  function rust(p, t, seed) {
    const lim = 0.6 + t * 0.55; if (lim >= 1) return;
    for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) {
      if (!p.d[(j * p.w + i) * 4 + 3]) continue;
      const n = noise(i / 2 + 9, j / 2 + 9, 2.4, seed);
      if (n > lim) p.put(j * p.w + i, n > lim + 0.1 ? 0x6e2c18 : 0xa04c24, 0.8);
    }
  }
  const stripes = (Y) => (x, y) => (((Math.floor((x + y) / 2) % 2) + 2) % 2 ? 0x1c1620 : Y);
  function bricks(p, x, y, w, h, C, k, c = 1, sc = 1) {
    p.plate(x, y, w, h, C[2], 0, undefined, c);
    p.draw(x, y, x + w, y + h, (a, b) => Math.min(a - x, x + w - a) + Math.min(b - y, y + h - b) >= c, (a, b, d) => {
      const row = Math.floor((b - y) / (2 * sc)), u = a - x + (row % 2) * 2 * sc;
      if ((b - y) % (2 * sc) < 0.5 || u % (4 * sc) < 0.5) return C[0];
      return step(0.72 - ((a - x) / w) * 0.4 + (noise(Math.floor(u / (4 * sc)) * 5, row * 5, 1, 12) - 0.5) * 0.4, C.slice(1), k, d);
    });
  }
  function rivets(p, C, list) { for (const [x, y] of list) { p.rect(x, y, 1, 1, C[0]); p.rect(x, y, 0.5, 0.5, C[4]); } }

  // ---------- piezas animadas ----------
  const dot = (c, col, x, y, w = 0.5, h = 0.5) => { c.fillStyle = col; c.fillRect(R.snap(x), R.snap(y), w, h); };
  // llamas entre x y x + w que nacen en y; heat 0..1
  const FIRE = ['#c8341c', '#f8741c', '#ffc038', '#fff4b0'];
  function fire(c, x, y, w, h, time, heat, seed = 0) {
    for (let i = 0; i < w; i += 0.5) {
      const e = 1 - Math.abs((i + 0.25) / w - 0.5) * 1.1;
      const f = h * heat * e * (0.35 + 0.9 * noise(i + 30 + seed, time * 9 + 5, 1.6, 61));
      FIRE.forEach((col, n) => { const q = R.snap(f * (1 - n * 0.25)); if (q > 0) dot(c, col, x + i, y - q, 0.5, q); });
    }
  }
  function lamp(c, x, y, on, time) {
    dot(c, '#120c14', x - 0.5, y - 0.5, 3, 3);
    dot(c, on ? (time % 1 < 0.7 ? '#5cff8c' : '#2f9a54') : '#a83428', x, y, 2, 2);
    dot(c, '#ffffff', x, y, 0.5, 0.5);
  }

  // ---------- máquinas (40x40 píxeles lógicos) ----------
  const MW = 40, FLOOR = 37;
  const BUILD = {
    prensa(p, t) {
      const M = steel(t), O = paint(t), k = 0.5 * smooth(t), Y = yellow(t);
      for (const x of [4, 31]) { p.plate(x, 7, 5, 26, M.slice(0, 4), k); p.rect(x + 1, 11, 0.5, 20, M[4]); rivets(p, M, [[x + 2.5, 13], [x + 2.5, 19], [x + 2.5, 25]]); }
      p.plate(2, 3, 36, 8, O, k); p.rect(3, 3.5, 34, 0.5, O[3]); rivets(p, M, [[4, 5], [35, 5], [4, 8.5], [35, 8.5]]);
      p.ball(12, 7, 2.6, 2.6, 0xf8f4e0, 0, M[0]); p.draw(11, 5, 14, 8, (x, y) => Math.abs(x - 12 - (7 - y)) < 0.5 && y < 7.2, 0xd83c30);
      p.plate(16, 11, 8, 4, M, k); p.rect(16, 14, 8, 1, M[0]);
      p.rect(24.5, 7, 7, 1.5, M[0]); for (let i = 0; i < 3; i++) p.rect(25 + i * 2.2, 7, 1.5, 1, [0xff6a4d, 0xffd03c, 0x5ff4ff][i]);
      p.plate(2, 31, 36, 6, M.slice(0, 4), k); p.rect(3, 31, 34, 1, M[4]); p.draw(3, 33.5, 37, 35.5, null, stripes(Y));
    },
    horno(p, t) {
      const M = steel(t), B = brick(t), k = 0.6 * smooth(t);
      p.plate(26, 1, 6, 12, M.slice(0, 4), k); p.rect(25, 1, 8, 1.5, M[3]); p.rect(26.5, 6, 5, 0.5, M[0]);
      bricks(p, 4, 9, 32, 26, B, k, 4);
      p.draw(4, 9, 36, 35, (x, y) => { const d = Math.hypot(x - 19, (y - 24) * 1.02); return y < 32 && d < 11 && d >= 8.6; }, (x, y) => ((Math.atan2(y - 24, x - 19) * 5.5 + 30) % 1 < 0.14 ? B[0] : B[3]));
      p.draw(4, 9, 36, 35, (x, y) => y < 32 && (Math.hypot(x - 19, (y - 24) * 1.02) < 8.6 || (y > 24 && Math.abs(x - 19) < 8.6)), 0x1a0e10);
      p.plate(2, 32, 36, 5, M.slice(0, 4), k); p.rect(3, 32, 34, 0.5, M[4]); rivets(p, M, [[4, 34], [12, 34], [20, 34], [28, 34], [35, 34]]);
      p.plate(30.5, 17, 5, 7, M, k); p.ball(33, 20, 1.7, 1.7, 0xf8f4e0, 0, M[0]); p.rect(33, 18.8, 0.5, 1.5, 0xd83c30);
    },
    fusor(p, t) {
      const M = steel(t), k = 0.5 * smooth(t), C = ramp(t, '143038 24545c 3c848c', '143c5c 206c94 38a4c4', '1444a0 2078dc 38b4ff');
      p.plate(5, 32, 30, 5, M.slice(0, 4), k); p.rect(6, 32, 28, 0.5, M[4]);
      // depósito de cristal con el hielo arriba y el agua abajo
      p.plate(6, 6, 18, 27, C[0], 0, undefined, 2); p.plate(7, 7, 16, 25, C[1], 0, undefined, 2);
      p.plate(5, 3, 20, 4, M, k); p.plate(5, 31, 20, 3, M, k); p.rect(12, 1.5, 6, 2, M[2]);
      // serpentín caliente
      for (let i = 0; i < 3; i++) p.rect(8, 26.5 + i * 1.6, 14, 0.5, 0xe8542c);
      // botella de oxígeno y tubo
      p.plate(28, 13, 7, 20, ramp(t, '4c5450 748078 a0aca0 d0d8c8', '5c7c84 88acb4 b8d8d8 ecfcf8', '6c98d8 9cc8f8 d4f0ff ffffff'), k, undefined, 2);
      p.rect(30, 10.5, 3, 3, M[1]); p.rect(28.5, 9.5, 6, 1.5, 0xd84c34); p.rect(28, 19, 7, 4, 0x2c70b8); p.rect(29.5, 20, 1.5, 2, 0xffffff); p.rect(30, 20.5, 0.5, 1, 0x2c70b8); p.rect(32, 21, 1, 1, 0xffffff);
      p.rect(24, 5, 8, 1.5, M[3]); p.rect(30.5, 5, 1.5, 5, M[3]); p.rect(24, 6, 6.5, 0.5, M[1]);
      p.rect(2, 27, 4, 2, M[3]); p.rect(2, 27, 1.5, 4, M[2]); p.rect(3, 25.5, 2, 1.5, 0xd84c34);
    },
    vidrio(p, t) {
      const M = steel(t), A = amber(t), k = 0.6 * smooth(t);
      p.plate(8, 1, 9, 8, M.slice(0, 4), k, undefined, 2); p.draw(9, 2, 16, 4, (x) => x > 9.5 && x < 15.5, (x, y) => (noise(x * 3, y * 3, 1.2, 4) > 0.5 ? 0xffe0a0 : 0xe0b468)); p.rect(10.5, 8, 4, 3, M[1]);
      bricks(p, 2, 10, 23, 24, A, k, 3);
      p.draw(2, 10, 25, 34, (x, y) => (x - 13.5) ** 2 / 64 + (y - 22) ** 2 / 49 < 1, A[3]);
      p.draw(2, 10, 25, 34, (x, y) => (x - 13.5) ** 2 / 44 + (y - 22) ** 2 / 32 < 1, 0x1a0e10);
      p.plate(2, 32, 36, 5, M.slice(0, 4), k); p.rect(3, 32, 34, 0.5, M[4]);
      p.plate(26, 27, 11, 2, ramp(t, '4c3020 74502c 9c7040', '5c3824 8c5c34 c08c50', '7c4420 b8743c f0b464'), k); for (const x of [27, 35]) p.rect(x, 29, 1, 3, 0x5c3824);
    },
    hormigonera(p, t) {
      const M = steel(t), O = paint(t), k = 0.5 * smooth(t), Y = yellow(t);
      p.plate(3, 32, 34, 5, M.slice(0, 4), k); p.rect(4, 32, 32, 0.5, M[4]); p.draw(4, 34, 36, 35.5, null, stripes(Y));
      p.draw(4, 14, 36, 33, (x, y) => { const d = Math.abs(x - 19) - (y - 18) * 0.62; return y > 18 && Math.abs(d) < 1.4; }, M[2]);
      p.plate(29, 20, 8, 12, O, k); p.rect(30, 22, 6, 1, M[0]); p.rect(30, 24, 6, 1, M[0]); p.rect(30, 26, 6, 1, M[0]);
      // cubeta
      p.draw(3, 2, 33, 30, (x, y) => { const u = (x - 18) * 0.94 + (y - 17) * 0.34, v = (y - 17) * 0.94 - (x - 18) * 0.34; return Math.abs(v) < (u < -6 ? 6 + (u + 6) * 0.35 + (u < -12 ? 1 : 0) : 8.5 - Math.max(0, u - 5) * 0.8) && u > -13.5 && u < 11; }, (x, y, b) => { const u = (x - 18) * 0.94 + (y - 17) * 0.34, v = (y - 17) * 0.94 - (x - 18) * 0.34; return u < -12.5 ? M[4] : Math.abs(u) < 1 ? M[1] : step(0.6 - v * 0.055, O, k, b); });
      p.ball(29, 21, 2, 2, M[3], 0, M[0]);
    },
    electro(p, t) {
      const M = steel(t), k = 0.5 * smooth(t);
      p.plate(3, 31, 34, 6, M.slice(0, 4), k); p.rect(4, 31, 32, 0.5, M[4]); rivets(p, M, [[5, 34], [14, 34], [24, 34]]);
      p.plate(4, 13, 13, 19, 0x14365c, 0, undefined, 2); p.plate(23, 13, 13, 19, 0x14365c, 0, undefined, 2);
      for (const x of [4, 23]) { p.plate(x - 1, 10, 15, 4, M, k); p.rect(x + 5, 7, 3, 4, M[2]); }
      p.rect(9, 5, 22, 2, M[3]); p.rect(9, 6.5, 22, 0.5, M[1]); p.plate(16, 2, 8, 8, paint(t), k); p.draw(16, 2, 24, 10, (x, y) => Math.abs(x - 20 + (y - 6) * 0.5) < 1 && y > 3 && y < 9, 0xffe860);
      p.rect(17, 24, 6, 2, M[3]);
    },
    caldera(p, t) {
      const M = steel(t), O = paint(t), B = brick(t), k = 0.5 * smooth(t);
      p.plate(9, 1, 6, 12, M.slice(0, 4), k); p.rect(8, 1, 8, 1.5, M[3]);
      p.plate(4, 9, 26, 24, O, k, undefined, 5); for (const y of [13, 28]) { p.rect(4, y, 26, 1.5, M[1]); p.rect(4, y, 26, 0.5, M[3]); } rivets(p, M, [[6, 13], [12, 13], [20, 13], [27, 13], [6, 28], [27, 28]]);
      p.plate(9, 17, 14, 10, M[0], 0, undefined, 2); p.rect(10, 18, 12, 8, 0x2a1210);
      p.ball(26, 20, 2.4, 2.4, 0xf8f4e0, 0, M[0]); p.rect(26, 18.5, 0.5, 2, 0xd83c30);
      bricks(p, 2, 32, 30, 5, B, k, 0);
      p.plate(31, 30, 8, 7, ramp(t, '3c2818 5c4024 7c5a34', '5c3c24 8c6438 b88c54', '8c5020 c88438 f8bc64'), k); for (const [x, y] of [[33, 29.5], [35.5, 29], [37, 30]]) p.ball(x, y, 1.7, 1.5, [0x1c1a28, 0x3c3850, 0x8c88a8], 0);
      p.rect(29, 11, 5, 2, M[3]); p.rect(32, 11, 2, 9, M[3]); p.rect(33.5, 12, 0.5, 8, M[1]);
    },
    ensambla(p, t) {
      const M = steel(t), O = paint(t), Y = yellow(t), k = 0.5 * smooth(t);
      p.plate(2, 31, 36, 6, M.slice(0, 4), k); p.rect(3, 31, 34, 0.5, M[4]); p.draw(3, 34, 37, 35.5, null, stripes(Y));
      p.plate(3, 4, 5, 27, M.slice(0, 4), k); p.plate(32, 4, 5, 27, M.slice(0, 4), k); p.plate(3, 2, 34, 5, O, k); rivets(p, M, [[5, 4], [14, 4], [25, 4], [34, 4]]);
      p.plate(11, 27, 18, 4, M, k); p.rect(12, 27, 16, 0.5, M[4]);
    },
    vivero(p, t) {
      const M = steel(t), O = paint(t), k = 0.5 * smooth(t);
      p.plate(3, 33, 34, 5, O, k); p.rect(4, 33, 32, 0.5, O[3]);
      p.plate(3, 9, 27, 24, 0x14365c, 0, undefined, 2); p.plate(2, 7, 29, 4, M, k); p.rect(8, 7.5, 17, 1, 0xfff4b0);
      p.plate(32, 18, 6, 15, M.slice(0, 4), k, undefined, 1); p.rect(33, 21, 4, 1, M[0]); p.rect(33, 23, 4, 1, M[0]);
      p.rect(33.5, 4, 2, 14, M[3]); p.rect(27, 4, 8, 2, M[3]); p.rect(27, 4, 2, 4, M[2]);
    },
    cerrada(p, t) {
      const M = steel(t), k = 0.5 * smooth(t), W = ramp(t, '2c2018 483424 644a32 80603e', '3c281c 64442c 8c6440 b48858', '5c3420 8c5830 c08448 f0b870');
      p.plate(4, 9, 32, 28, W, k); for (let x = 9; x < 35; x += 5) p.rect(x, 10, 0.5, 26, W[0]);
      for (const y of [11, 31]) { p.rect(4, y, 32, 3, W[3]); p.rect(4, y + 2.5, 32, 0.5, W[0]); rivets(p, M, [[6, y + 1], [19, y + 1], [33, y + 1]]); }
      p.shape(14, 14, 26, 22, (x, y) => { const d = Math.hypot(x - 20, y - 20); return y < 20.5 && d < 5 && d > 3; }, M[3], M[0]);
      p.plate(13, 20, 14, 10, ramp(t, '7c5020 a87430 d8a040', '94601c d09430 ffc850', 'b8700c f0a820 ffdc50'), 0, 0x1c1410); p.ball(20, 24, 1.5, 1.5, 0x1c1410, 0); p.rect(19.5, 24, 1, 3.5, 0x1c1410);
    },
  };
  const built = new Map();
  function body(id, t) {
    const k = id + t;
    let c = built.get(k);
    if (!c) {
      if (built.size > 40) built.clear();
      const p = new Px(MW, MW); BUILD[id](p, t); rust(p, t, id.length * 7 + 1);
      built.set(k, (c = p.outline(line(t)).canvas()));
    }
    return c;
  }

  // working: tiene trabajo; k: cuánto lleva (0..1)
  R.drawMachine = function (c, id, time, working, flash, locked, look, k = 0) {
    const t = quant(look), M = steel(t).map(css);
    c.setTransform(R.PX, 0, 0, R.PX, 0, 0); c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, MW, MW);
    dot(c, 'rgba(0,0,0,0.35)', 1, FLOOR - 0.5, 38, 1.5);
    R.blit(c, body(locked ? 'cerrada' : id, t), 0, 0);
    if (locked) return;
    if (id === 'prensa') {
      // baja despacio y golpea
      const f = (time * 0.9) % 1, down = working ? (f < 0.55 ? (f / 0.55) ** 4 : f < 0.7 ? 1 : 1 - (f - 0.7) / 0.3) : 0, y = 17 + down * 7;
      R.blit(c, icon(working ? (k > 0.5 ? 'bloque' : 'grava') : 'grava'), 15, 21.5 + (working ? 0 : 0.5));
      dot(c, M[0], 17.5, 14, 5, y - 14); dot(c, M[3], 18, 14, 4, y - 14); dot(c, M[4], 18.5, 14, 0.5, y - 14);
      dot(c, '#120c14', 10.5, y - 0.5, 19, 5); dot(c, css(yellow(t)), 11, y, 18, 4); dot(c, '#fff0a0', 11, y, 18, 0.5);
      for (let i = 0; i < 4; i++) dot(c, '#1c1620', 12.5 + i * 4.5, y + 1.5, 2, 1.5);
      if (working && f > 0.55 && f < 0.75) for (let i = 0; i < 6; i++) { const q = (f - 0.55) * 40; dot(c, i % 2 ? '#e8d0a8' : '#b89468', 20 + (i - 2.5) * (3 + q * 0.5), 30 - (i % 3) - q * 0.3, 1, 1); }
    } else if (id === 'horno') {
      if (working) {
        dot(c, '#4c1410', 11, 25, 16, 7); fire(c, 11, 31.5, 16, 13, time, 0.9 + 0.1 * Math.sin(time * 7));
        dot(c, '#120c14', 14.5, 27.5, 9, 3); dot(c, k > 0.5 ? '#fff0b0' : '#ff9c40', 15, 28, 8, 2); dot(c, '#ffffff', 15, 28, 8, 0.5);
        for (let i = 0; i < 3; i++) { const q = (time * 0.6 + i / 3) % 1; c.globalAlpha = 0.6 * (1 - q); dot(c, '#c8bcc0', 28 + Math.sin(q * 6 + i) - q, 1 - q * 1.5 + 0.5, 1.5 + q, 1); } c.globalAlpha = 1;
      } else for (let i = 0; i < 5; i++) dot(c, i % 2 ? '#5c2418' : '#3a2020', 12 + i * 3, 30 - (i % 2) * 0.5, 2.5, 1.5);
    } else if (id === 'fusor') {
      const lvl = working ? 10 + 9 * k : 9;
      dot(c, '#2c9ce8', 8, 31 - lvl, 14, lvl); dot(c, '#a8f0ff', 8, 31 - lvl, 14, 0.5); dot(c, '#1c70c4', 8, 28, 14, 3);
      const s = working ? 1 - k * 0.8 : 1, y = 31 - lvl + 1 + (working ? Math.sin(time * 2) * 0.5 : 0);
      for (const [x, w] of [[9, 5], [15, 6]]) { const q = R.snap(w * s); if (q >= 1) { dot(c, '#5cb8dc', x, y - q, q, q); dot(c, '#d8fbff', x, y - q, q, 1); dot(c, '#ffffff', x + 0.5, y - q + 1, 0.5, q / 2); } }
      for (let i = 0; i < 3; i++) dot(c, working ? (Math.sin(time * 6 + i) > 0 ? '#ffa040' : '#ff6a30') : '#7c3424', 8, 26.5 + i * 1.6, 14, 0.5);
      if (working) for (let i = 0; i < 7; i++) { const q = (time * 0.7 + i * 0.37) % 1; dot(c, '#e8fcff', 9 + ((i * 5) % 12) + Math.sin(q * 7 + i) * 0.5, 30 - q * (lvl - 1), i % 3 ? 0.5 : 1, i % 3 ? 0.5 : 1); }
      dot(c, 'rgba(255,255,255,0.55)', 8.5, 9, 1, 13); dot(c, 'rgba(255,255,255,0.35)', 10.5, 9, 0.5, 9);
      if (working) { const q = (time * 1.1) % 1; dot(c, '#5ccaff', 2, 31 + q * 5, 1.5, 1.5); }
    } else if (id === 'hormigonera') {
      // las aspas giran en la cubeta y cae mezcla
      for (let i = 0; i < 3; i++) { const q = ((working ? time * 1.3 : 0) + i / 3) % 1, v = -7 + q * 14; for (let u = -4; u < 6; u += 0.5) dot(c, M[4], 18 + u * 0.94 - v * 0.34, 17 + u * 0.34 + v * 0.94 + u * 0.25, 0.5, 1); }
      if (working) for (let i = 0; i < 4; i++) { const q = (time * 1.2 + i / 4) % 1; dot(c, i % 2 ? '#bcb0a0' : '#94887c', 5 + Math.sin(i * 3) * 0.8, 15 + q * 16, 1.5, 1.5); }
      R.blit(c, icon('bloque'), 1, 25);
    } else if (id === 'electro') {
      for (const x of [5, 24]) {
        const lvl = 15 - (working ? k * 5 : 0);
        dot(c, '#2c8ce8', x, 31 - lvl, 11, lvl); dot(c, '#a8f0ff', x, 31 - lvl, 11, 0.5); dot(c, M[3], x + 4.5, 14, 2, 14);
        if (working) for (let i = 0; i < 8; i++) { const q = (time * 0.9 + i * 0.29) % 1; dot(c, '#ffffff', x + 1 + ((i * 3) % 9), 30 - q * (lvl - 1), i % 2 ? 1 : 0.5, i % 2 ? 1 : 0.5); }
        dot(c, 'rgba(255,255,255,0.45)', x + 0.5, 15, 1, 12);
      }
      if (working && Math.sin(time * 23) > 0) for (const s of [-1, 1]) for (let i = 0; i < 8; i++) dot(c, i % 2 ? '#ffffff' : '#ffe860', 20 + s * (4 + i), 4 + ((i * 7 + Math.floor(time * 12)) % 3), 1, 0.5);
    } else if (id === 'caldera') {
      if (working) { dot(c, '#5c1810', 10, 18, 12, 8); fire(c, 10, 26, 12, 8, time, 1, 40); for (let i = 0; i < 3; i++) { const q = (time * 0.6 + i / 3) % 1; c.globalAlpha = 0.6 * (1 - q); dot(c, '#d8d0d8', 11 + Math.sin(q * 6 + i) - q, 1 - q * 1.5 + 0.5, 2 + q, 1); } c.globalAlpha = 1; }
      else for (let i = 0; i < 4; i++) dot(c, '#5c2418', 11 + i * 2.7, 24.5, 2, 1.5);
      for (let x = 12; x < 22; x += 3) dot(c, M[0], x, 18, 0.5, 8);
      if (k > 0.3 || !working) R.blit(c, icon('calor'), 28, 20);
    } else if (id === 'ensambla') {
      // dos brazos sueldan el núcleo
      const j = working ? Math.sin(time * 5) * 2.5 : 0;
      for (const s of [-1, 1]) { const x = 20 + s * (6 + (working ? Math.abs(Math.sin(time * 2.5 + s)) * 2 : 3)); dot(c, M[1], x - 1, 7, 2, 9 + s * j * 0.5); dot(c, M[3], x - 1, 7, 0.5, 9 + s * j * 0.5); dot(c, M[4], x - 1.5, 15.5 + s * j * 0.5, 3, 2); dot(c, '#5cf0c8', x - 0.5, 17.5 + s * j * 0.5, 1, 1.5); }
      R.blit(c, icon(working && k < 0.6 ? 'chip' : 'nucleo'), 14.5, 17);
      if (working) for (let i = 0; i < 6; i++) { const q = (time * 2 + i / 6) % 1, a = i * 1.05 + Math.floor(time * 2); dot(c, q < 0.5 ? '#ffffff' : '#8cffe0', 20 + Math.cos(a) * q * 9, 22 + Math.sin(a) * q * 6, 1, 0.5); }
    } else if (id === 'vivero') {
      // el coral crece dentro del acuario
      dot(c, '#1c74b4', 4.5, 13, 24, 18.5); dot(c, '#2c98d0', 4.5, 13, 24, 7); dot(c, '#c0f4ff', 4.5, 13, 24, 0.5); dot(c, '#e8d0a0', 4.5, 30, 24, 1.5);
      const grow = working ? 0.35 + k * 0.65 : 0.6;
      for (const [x, h, col, hi] of [[9, 9, '#ff6a70', '#ffb0a8'], [16, 13, '#ff8c50', '#ffc890'], [23, 10, '#f860a0', '#ffb0d0']]) {
        const H = R.snap(h * grow), sway = Math.sin(time * 1.4 + x) * 0.5;
        dot(c, col, x - 0.5, 30.5 - H, 1.5, H);
        for (const [q, d] of [[0.35, -1], [0.55, 1], [0.8, -1]]) { const y = 30.5 - H * q, w = 3 * grow; dot(c, col, d < 0 ? x - w : x + 0.5, y, w, 1); dot(c, col, x + d * w + (d < 0 ? 0 : -0.5), y - 2.5 * grow, 1, 2.5 * grow); dot(c, hi, x + d * w + (d < 0 ? 0 : -0.5), y - 2.5 * grow, 1, 0.5); }
        dot(c, hi, x - 0.5 + sway * 0.5, 30 - H, 1.5, 1);
      }
      const fx = 7 + ((time * 3) % 38), fish = fx < 26 ? fx : 52 - fx - 7; dot(c, '#ffd84c', Math.max(6, Math.min(25, fish)), 17 + Math.sin(time * 2), 2, 1);
      if (working) for (let i = 0; i < 6; i++) { const q = (time * 0.6 + i * 0.31) % 1; dot(c, '#e8fcff', 7 + ((i * 7) % 19), 29 - q * 15, i % 2 ? 1 : 0.5, i % 2 ? 1 : 0.5); }
      dot(c, 'rgba(255,255,255,0.4)', 5.5, 14, 1, 14);
    } else {
      if (working) { dot(c, '#4c1410', 8.5, 23, 10, 4); fire(c, 8.5, 27, 10, 9, time, 0.95, 20); } else dot(c, '#5c2418', 10, 26, 7, 1);
      // vidrio soplado: crece al final de la caña
      const g = working ? 1.5 + k * 3 + Math.sin(time * 3) * 0.25 : 2.6, x = 31.5, y = 26.5 - g;
      if (working) { dot(c, M[3], 20, 21.5, 9, 1); dot(c, M[1], 20, 22.5, 9, 0.5); }
      for (let j = -g; j < g; j += 0.5) { const w = R.snap(Math.sqrt(Math.max(0, g * g - j * j))); dot(c, working && k < 0.4 ? '#ffb060' : '#6ce0cc', x - w, y + j, w * 2, 0.5); }
      dot(c, '#ffffff', x - g * 0.5, y - g * 0.5, 0.5, 1.5); dot(c, '#6ce0cc', x - 1, y - g - 1.5, 2, 2); dot(c, '#d8fff4', x - 1.5, y - g - 2, 3, 0.5);
    }
    const L = { prensa: [33.5, 5], horno: [8, 34], fusor: [32, 34], vidrio: [32, 34], hormigonera: [32, 29], electro: [32, 34], caldera: [6, 24], vivero: [35, 28], ensambla: [34, 12] }[id];
    lamp(c, L[0], L[1], working, time);
    if (flash > 0) { c.globalCompositeOperation = 'source-atop'; dot(c, `rgba(255,255,230,${(flash * 1.1).toFixed(2)})`, 0, 0, MW, MW); c.globalCompositeOperation = 'source-over'; }
  };

  // ---------- iconos de materiales (10x10) ----------
  const GOLD = ['241408 7c4c10 b87c1c e8b030 ffe070 fffce0'].concat(['241408 7c4c10 b87c1c e8b030 ffe070 fffce0', '241408 8c5410 d08c18 ffc830 ffec80 ffffff']);
  // la chispa y las piezas del robot
  const ink = (s) => pal(s).map(hex);
  const ART = {
    chispa(p) { const Y = [[0.5, -4.5, 2, 1], [0, -3.5, 2, 1], [-1, -2.5, 2.5, 1], [-2, -1.5, 3, 1], [-2.5, -0.5, 5, 1], [0, 0.5, 2, 1], [-0.5, 1.5, 2, 1], [-1, 2.5, 1.5, 1], [-1.5, 3.5, 1, 1]]; for (const q of Y) { p.rect(...q, 0xffb02c); p.rect(q[0], q[1], Math.min(1, q[2]), 1, 0xfff4a0); } for (const [x, y] of [[-4, -3], [3.5, -2], [3, 3], [-4, 2.5]]) p.rect(x, y, 1, 1, 0xff7a2c); },
    cohete(p) { p.plate(-1.8, -3, 3.6, 6, ink('8c98b0 c4d0e0 f4f8ff ffffff'), 0, undefined, 0.5); p.draw(-2, -5, 2, -2.5, (x, y) => Math.abs(x) < (y + 5) * 0.75, 0xe84838); p.rect(-3.5, 0.5, 1.7, 2.5, 0xe84838); p.rect(1.8, 0.5, 1.7, 2.5, 0xb02c2c); p.ball(0, -0.6, 1, 1, 0x38a8f4, 0); p.rect(-1, 3, 2, 1, 0xffc83c); p.rect(-0.5, 4, 1, 1, 0xff7a2c); },
    baliza(p) { p.rect(-3, 3, 6, 1.5, 0x5c6884); p.plate(-2, -1, 4, 4, ink('b02c2c e84838 ff8060'), 0, undefined, 1); p.ball(0, -1.2, 1.4, 1.4, 0xfff4a0, 0); for (const [x, y, w, h] of [[-0.5, -5, 1, 1.5], [-4.5, -1.5, 1.5, 1], [3, -1.5, 1.5, 1], [-3.5, -4, 1, 1], [2.5, -4, 1, 1]]) p.rect(x, y, w, h, 0xffd24d); },
    escarcha(p) { for (const [x, y, w, h] of [[-0.5, -4.5, 1, 9], [-4.5, -0.5, 9, 1]]) p.rect(x, y, w, h, 0xc8fbff); for (let i = -3; i <= 3; i += 0.5) { p.rect(i - 0.25, i - 0.25, 1, 0.5, 0x70e0ff); p.rect(i - 0.25, -i - 0.25, 1, 0.5, 0x70e0ff); } for (const [x, y] of [[-1.5, -3.5], [1, -3.5], [-1.5, 3], [1, 3], [-3.5, -1.5], [-3.5, 1], [3, -1.5], [3, 1]]) p.rect(x, y, 0.5, 0.5, 0xffffff); p.rect(-1, -1, 2, 2, 0xffffff); },
    casco(p) { p.draw(-4.5, -4, 4.5, 2, (x, y) => (x / 4.4) ** 2 + ((y - 1.6) / 5.2) ** 2 < 1 && y < 1.8, (x, y) => (x + y < -3 ? 0xfff0a0 : x > 2 ? 0xc88418 : 0xf4b830)); p.rect(-5, 1.5, 10, 1.5, 0xc88418); p.rect(-5, 1.5, 10, 0.5, 0xffe070); p.rect(-0.5, -3.6, 1, 5, 0xc88418); },
    toldo(p) { p.draw(-5, -4, 5, 1, (x, y) => y > -4 + Math.abs(x) * 0.3 && y < 0.5 + (Math.abs(((x + 10) % 2.5) - 1.25) < 0.9 ? 0.6 : 0), (x) => (Math.floor((x + 10) / 1.25) % 2 ? 0xf4f8ff : 0x38a0d8)); p.rect(-4, 0.5, 1, 4, 0x8c98b0); p.rect(3, 0.5, 1, 4, 0x8c98b0); },
    trabuco(p) { p.draw(-5, -4, 5, 4, (x, y) => { const u = (x - y) * 0.707, v = (x + y) * 0.707; return u > -4.5 && u < 4 && Math.abs(v) < (u > 1 ? 0.9 + (u - 1) * 0.5 : 0.9); }, (x, y) => (x - y < -2.5 ? 0x8c5028 : x + y < -0.4 ? 0xe4ecf8 : 0x8c98b0)); for (const [x, y] of [[4, -1.5], [2, -4.5], [4, -4]]) p.rect(x, y, 1, 1, 0xffe08a); },
    mecha(p) { p.ball(-0.6, 1.2, 3.4, 3.4, ink('1c1a2c 34324c 5c5a80 b4b0d8'), 0); p.rect(0.8, -3, 1.6, 1.4, 0x8c98b0); p.rect(2, -4, 1.5, 0.75, 0xd8b078); p.rect(3.2, -5, 1.2, 1.2, 0xff7a2c); p.rect(3.5, -4.7, 0.6, 0.6, 0xfff4a0); },
    broca(p) { for (let i = 0; i < 6.5; i += 0.5) { const w = 3.6 - i * 0.5; p.rect(-2 + i * 0.75 - w * 0.4, -2.2 + i * 0.75 - w * 0.4, w, w, (i * 2) % 3 < 1 ? 0x4c5c7c : (i * 2) % 3 < 2 ? 0x98b0d0 : 0xf4faff); } p.plate(-5, -5, 4.5, 4.5, ink('b84c14 f08030 ffc070'), 0, undefined, 1); p.draw(1, 1, 5, 5, (x, y) => Math.abs(x - 3) + Math.abs(y - 2.8) < 1.7, (x, y) => (x + y < 5.4 ? 0xffffff : 0x70d8ff)); },
    cobre(p) { const C = ink('8c3410 e06820 ff9c58 ffdcb8'); for (const [x, y, a, b] of [[0.6, -1.8, 2.8, 2.1], [-2.2, 1.7, 2.5, 2.2], [2.4, 2, 2.3, 2]]) p.ball(x, y, a, b, C, 0, 0x5c200c); for (const [x, y] of [[1.5, -1.2], [-1.5, 2.8], [3, 2.6]]) p.rect(x, y, 1, 0.75, 0x48c8a0); },
    arcilla(p) { p.draw(-5, -4, 5, 4.5, (x, y) => (x / 4.6) ** 2 + ((y - 0.6) / 3.6) ** 2 < 1 || Math.hypot(x + 0.8, y + 1.6) < 2.4, (x, y) => (Math.abs((y * 1.2 + Math.sin(x * 0.9) * 0.7 + 20) % 2.2 - 1) < 0.2 ? 0x8c2c1c : x + y < -2 ? 0xffa080 : x + y > 3 ? 0xa03828 : 0xd85838)); },
    diamante(p) { p.draw(-5, -4, 5, 5, (x, y) => (y < -1 ? Math.abs(x) < 4.6 + (y + 1) * 0.6 && y > -3.5 : Math.abs(x) < 4.6 - (y + 1) * 0.8), (x, y) => (y < -1 ? (Math.abs(x) < 1.6 ? 0xffffff : x < 0 ? 0xc8f8ff : 0x8cdcf8) : Math.abs(x) < (4.6 - (y + 1) * 0.8) * 0.4 ? 0xb8f4ff : x < 0 ? 0xe8fcff : 0x58b0e8)); p.rect(-4, -1.2, 8, 0.5, 0x4898d8); },
    yodo(p) { for (const [x, h, w, s] of [[-2.4, 6, 2.2, -0.18], [2.6, 5, 2, 0.2], [0.2, 8.5, 2.8, 0]]) p.draw(x - 4, 4.2 - h, x + 4, 4.2, (a, b) => { const u = a - x - (4 - b) * s, v = 4.2 - b; return v > 0 && Math.abs(u) < Math.min(w / 2, (h - v) * 0.6); }, (a, b) => { const u = a - x - (4 - b) * s; return u < -w * 0.18 ? 0xe4c8ff : u < w * 0.2 ? 0xa868f8 : 0x5c28b0; }); p.rect(-4, 3.6, 8, 1, 0x3c1480); },
    uranio(p) { const C = ink('2c5c14 5cac24 a0f038 f4ffb8'); p.ball(0, 0, 5, 5, 0xc8ff70, 0); for (const [x, y, a, b] of [[0.5, -1.7, 2.7, 2.1], [-2, 1.6, 2.4, 2], [2.2, 1.9, 2.2, 1.8]]) p.ball(x, y, a, b, C, 0, 0x1c4408); },
    cable(p) { const C = [0x8c3410, 0xe87830, 0xffc090]; p.draw(-5, -5, 5, 5, (x, y) => { const d = Math.hypot(x, y * 1.12); return d < 4.7 && d > 1.4; }, (x, y) => { const q = (Math.hypot(x, y * 1.12) * 1.15) % 1; return q < 0.34 ? C[0] : x + y < -1.5 ? C[2] : C[1]; }); p.rect(3.2, 2.4, 1.5, 2.6, C[1]); p.rect(3.2, 4, 1.5, 1, 0xe8f4ff); },
    ladrillo(p) { for (const [x, y] of [[-4.5, 1.4], [0.3, 1.4], [-2.1, -1.4], [-4.5, -4.2], [0.3, -4.2]]) { p.rect(x, y, 4.3, 2.5, 0xd85838); p.rect(x, y, 4.3, 0.6, 0xffa080); p.rect(x + 3.8, y + 0.6, 0.5, 1.9, 0x9c3424); p.rect(x, y + 2, 4.3, 0.5, 0x9c3424); } },
    lente(p) { p.ball(0, 0, 4.6, 4.6, ink('5c4418 c8943c ffd070'), 0); p.ball(0, 0, 3.6, 3.6, ink('2c84b8 6cd8f8 c0f8ff ffffff'), 0); p.draw(-3, -3, 3, 3, (x, y) => Math.abs(x + y + 1.6) < 0.45 && Math.hypot(x, y) < 3, 0xffffff); p.rect(1, 1.4, 1, 1, 0xff5c7c); },
    medicina(p) { p.plate(-3.5, -2.5, 7, 7, ink('a898c8 dcd0f0 ffffff'), 0, undefined, 1); p.rect(-2, -4.5, 4, 2, 0x8c48e8); p.rect(-2, -4.5, 4, 0.5, 0xc898ff); p.rect(-0.6, -1.2, 1.5, 4.5, 0x9c50f8); p.rect(-2.1, 0.3, 4.5, 1.5, 0x9c50f8); },
    combustible(p) { p.plate(-3, -3.6, 6, 7.6, ink('4c9c1c 98e830 e0ff90'), 0, undefined, 0.5); for (const y of [-4.6, 3.2]) { p.plate(-3.6, y, 7.2, 1.9, ink('4c5c78 98acc8 f0f8ff'), 0, undefined, 0.5); } p.rect(-3, -0.6, 6, 0.8, 0x3c4c64); p.rect(-2, -2.2, 0.8, 5, 0xffffff); },
    prisma(p) { p.draw(-4, -4, 4, 3.5, (x, y) => Math.abs(x) < (y + 4) * 0.52, (x, y) => (Math.abs(x) > (y + 4) * 0.52 - 0.6 || y > 2.8 ? 0xf4ffff : x < 0 ? 0xa8e8f4 : 0x70c0dc)); [0xff6a70, 0xffd24d, 0x5cf0a0, 0x6ca8ff].forEach((c, i) => p.rect(1.5 + i * 0.2, -1.5 + i, 3.4 - i * 0.2, 0.75, c)); p.rect(-5, 0.5, 3, 0.5, 0xffffff); },
    vapor(p) { for (const [x, s] of [[-3, 0], [0, 1.6], [3, 3.2]]) for (let y = -4.5; y < 2.5; y += 0.5) p.rect(x - 0.6 + Math.sin(y * 1.1 + s) * 0.9, y, 1.4, 0.5, y < -2 ? 0xffffff : y < 0.5 ? 0xd4e4f4 : 0x9cb8d8); p.rect(-4, 3, 8, 1.5, 0x38a0e0); p.rect(-4, 3, 8, 0.5, 0x9ce0ff); },
    barro(p) { p.ball(0, 1.4, 4.9, 3, ink('5c3418 8c5830 a87040'), 0); p.ball(-0.4, 1, 3.4, 1.7, 0xb47c48, 0); p.ball(-0.8, 0.7, 1.7, 0.7, 0xe4b880, 0); for (const [x, y, r] of [[-3.4, -2.6, 0.9], [0.4, -3.8, 1.1], [3.4, -2.2, 0.8]]) p.ball(x, y, r, r * 1.2, ink('8c5830 c48c54'), 0); },
    musgo(p) { p.ball(0, 2.4, 4.8, 2.3, ink('4c4858 74708c a09cb8'), 0); for (const [x, y, r] of [[-2.8, 0.6, 1.8], [2.7, 0.7, 1.8], [0, -0.7, 2.5]]) p.ball(x, y, r * 1.15, r, ink('1c7030 34a840 74dc50 c4ff88'), 0); for (const [x, y] of [[-1, -4.4], [1.4, -3.8]]) { p.rect(x, y, 0.5, 2, 0x34a840); p.rect(x - 0.25, y - 0.5, 1, 1, 0xffd850); } },
    tierra(p) { p.draw(-5, -1, 5, 4.5, (x, y) => y > -0.4 + Math.abs(x) * 0.28 && Math.abs(x) < 4.8, (x, y) => ((Math.floor(x * 2) * 5 + Math.floor(y * 2) * 7) % 9 === 0 ? 0xc48850 : y < 0.8 + Math.abs(x) * 0.28 ? 0x8c5430 : 0x5c3420)); p.rect(-0.25, -3, 0.75, 3, 0x38b048); p.ball(-1.7, -3.2, 1.7, 1, 0x74dc50, 0); p.ball(1.9, -3.8, 1.7, 1, 0xa8f470, 0); },
    electroiman(p) { p.draw(-4.5, -4.5, 4.5, 4, (x, y) => (y < -0.5 ? Math.hypot(x, y + 0.5) < 4 && Math.hypot(x, y + 0.5) > 1.7 : Math.abs(x) < 4 && Math.abs(x) > 1.7), (x, y) => (y > 2 ? 0xf0f8ff : x + y < -3 ? 0xff9890 : 0xe83c48)); for (const y of [-0.8, 0.4]) for (const x of [-4.4, 1.5]) p.rect(x, y, 2.9, 0.6, 0xffa040); for (const x of [-3, 2.4]) p.rect(x, 4, 0.6, 0.9, 0x8cf0ff); },
    neon(p) { p.draw(-5, -4.5, 5, 4.5, (x, y) => Math.abs(Math.hypot(x, y) - 3.5) < 1.3, 0x8c1c74); p.draw(-5, -4.5, 5, 4.5, (x, y) => Math.abs(Math.hypot(x, y) - 3.5) < 0.8, 0xff60cc); p.draw(-5, -4.5, 5, 4.5, (x, y) => Math.abs(Math.hypot(x, y) - 3.6) < 0.3, 0xffe8fa); p.rect(-1, 2.6, 2, 2, 0x5c6884); p.rect(-0.5, -1.5, 1, 3, 0x70f0ff); p.rect(-1.5, -0.5, 3, 1, 0x70f0ff); },
    ceramica(p) { p.draw(-5, -5, 5, 5, (x, y) => (y < -2.6 ? Math.abs(x) < 1.8 && y > -4.4 : ((x / 3.9) ** 2 + ((y - 1) / 3.7) ** 2) < 1), (x, y) => (Math.abs(y - 0.6) < 0.7 ? 0x3878d8 : y > 1.6 && y < 2.2 ? 0xe86840 : x < -1.4 ? 0xffffff : x > 1.8 ? 0xc8a888 : 0xf4e4d0)); p.rect(-2.3, -4.7, 4.6, 0.9, 0xe86840); },
    espejo(p) { p.ball(0, -0.8, 3.9, 3.9, ink('8c6418 e0a830 ffe480'), 0); p.ball(0, -0.8, 3, 3, 0x98d0f4, 0); p.draw(-3, -4, 3, 2.4, (x, y) => Math.hypot(x, y + 0.8) < 3 && (Math.abs(x + y + 1.8) < 0.8 || Math.abs(x + y - 0.6) < 0.35), 0xffffff); p.rect(-0.6, 3, 1.2, 1.8, 0xe0a830); },
    filtro(p) { p.plate(-3.6, -3.4, 7.2, 7, ink('8c84a4 c8c4dc f8f4ff'), 0, undefined, 0.5); p.rect(-3, -2.8, 6, 1.5, 0xf4c468); p.rect(-3, -1.3, 6, 1.7, 0x3c3850); p.rect(-3, 0.4, 6, 1.2, 0xa89c94); p.rect(-3, 1.6, 6, 1.4, 0x58c8f4); p.rect(-0.8, -4.9, 1.6, 1.5, 0x8c5c38); p.rect(-0.8, 3.6, 1.6, 1.3, 0x58c8f4); },
    fibra(p) { p.draw(-4.5, -4.5, 4.5, 4.5, (x, y) => Math.abs(x) < 4.2 && Math.abs(y) < 4.2, (x, y) => { const a = Math.floor((x + 10) / 1.4), b = Math.floor((y + 10) / 1.4); return (a + b) % 2 ? ((x + 10) % 1.4 < 0.5 ? 0xa4a8cc : 0x54587c) : (y + 10) % 1.4 < 0.5 ? 0x484c6c : 0x24263c; }); },
    alga(p) { for (const [x, h, s] of [[-2.8, 6.5, 0], [0, 9, 2], [2.8, 7, 4]]) for (let i = 0; i < h; i += 0.5) { const q = x + Math.sin(i * 0.9 + s) * 0.9; p.rect(q - 0.7, 4 - i, 1.6, 0.5, i > h - 2 ? 0xa0ffc8 : 0x24a07c); p.rect(q - 0.7, 4 - i, 0.5, 0.5, 0x5ce0a4); } p.rect(-4.5, 4, 9, 0.9, 0xf4d8a0); },
    holograma(p) { p.rect(-3.5, 3.4, 7, 1.4, 0x44506c); p.rect(-2.5, 3.4, 5, 0.5, 0x8cf4ff); p.draw(-4, -5, 4, 3.2, (x, y) => Math.abs(x) < 1.6 + (3.2 - y) * 0.28 && (y + 10) % 1 < 0.5, 0x2c90b8); p.draw(-3, -4.5, 3, 2, (x, y) => Math.hypot(x, y + 2.6) < 1.5 || (y > -1 && y < 1.6 && Math.abs(x) < 1.9 - (y + 1) * 0.2), (x, y) => ((y + 10) % 1 < 0.5 ? 0xe0ffff : 0x70f0ff)); },
    plasma(p) { p.ball(0, 0, 4.7, 4.7, ink('341060 5c1ca0 8c3ce0'), 0); for (const a of [0.4, 1.7, 2.9, 4.1, 5.3]) for (let d = 1; d < 4.2; d += 0.4) { const q = a + Math.sin(d * 2.4 + a) * 0.25; p.rect(Math.cos(q) * d - 0.3, Math.sin(q) * d - 0.3, 0.75, 0.75, d > 3 ? 0xff90f8 : 0xe0b0ff); } p.ball(0, 0, 1.5, 1.5, 0xffffff, 0); },
    turbina(p) { p.ball(0, 0, 4.7, 4.7, ink('4c5c7c 8ca4c8 dcecfc'), 0); p.ball(0, 0, 3.7, 3.7, 0x1c2438, 0); p.draw(-4, -4, 4, 4, (x, y) => { const d = Math.hypot(x, y); return d < 3.6 && d > 0.8 && ((Math.atan2(y, x) / 6.283 + 1) * 6 + d * 0.16) % 1 < 0.5; }, (x, y) => (x + y < 0 ? 0xf4faff : 0x98b0d0)); p.ball(0, 0, 1.2, 1.2, 0xff8c3c, 0); },
    superiman(p) { p.draw(-4, -3, 4, 5, (x, y) => (y > 1 ? Math.hypot(x, y - 1) < 3.7 && Math.hypot(x, y - 1) > 1.5 : Math.abs(x) < 3.7 && Math.abs(x) > 1.5 && y > -2.5), (x, y) => (y < -0.9 ? 0xf4faff : x < -2.8 ? 0xffb060 : 0xf07c28)); for (const [x, y, w, h] of [[-3, -4.8, 0.6, 1.6], [2.4, -4.8, 0.6, 1.6], [-0.3, -4.4, 0.6, 2.4], [-1.2, -3.5, 2.4, 0.6]]) p.rect(x, y, w, h, 0x70f0ff); },
    zahori(p) { p.draw(-5, -5, 5, 5, (x, y) => (y > 0 ? Math.abs(x) < 0.8 && y < 4.8 : Math.abs(Math.abs(x) + y * 0.8) < 0.95 && y > -4.6), (x, y) => (x < -0.2 && y > 0 ? 0xf0b870 : x < 0 ? 0xd08c48 : 0xa06430)); for (const [x, c] of [[-3.7, 0xff7a30], [3.7, 0x70f0ff]]) p.ball(x, -4, 1.2, 1.1, c, 0); p.rect(-0.75, -3.6, 1.5, 1.5, 0xffe070); },
    mochila(p) { p.rect(-1.5, -5, 3, 1, 0x5c3420); p.plate(-3.6, -4, 7.2, 8.6, ink('285c3c 3c9c5c 7cdc88'), 0, undefined, 1.5); p.plate(-2.4, 0.4, 4.8, 3.4, ink('285c3c 48b068 a0f0a0'), 0, undefined, 0.5); p.rect(-3.6, -1.4, 7.2, 0.8, 0x205030); p.rect(-0.7, -1.8, 1.4, 1.6, 0xffd24d); p.rect(-4.7, -0.5, 1, 4, 0x8c5430); p.rect(3.7, -0.5, 1, 4, 0x8c5430); },
    botiquin(p) { p.rect(-1.8, -4.4, 3.6, 0.8, 0x8c98b0); p.rect(-1.8, -4.4, 0.8, 1.8, 0x8c98b0); p.rect(1, -4.4, 0.8, 1.8, 0x8c98b0); p.plate(-4.6, -2.8, 9.2, 7, ink('b8c4d8 e8f0f8 ffffff'), 0, undefined, 1); p.rect(-0.8, -1.8, 1.6, 5, 0x28b878); p.rect(-2.5, -0.1, 5, 1.6, 0x28b878); },
    nova(p) { p.draw(-5, -5, 5, 5, (x, y) => Math.abs(x * y) < 1.5 && Math.hypot(x, y) < 4.9, (x, y) => (Math.hypot(x, y) > 3.2 ? 0xa850f0 : 0xf0a0ff)); p.draw(-4, -4, 4, 4, (x, y) => Math.abs(Math.abs(x) - Math.abs(y)) < 0.45 && Math.hypot(x, y) < 3.9, 0xffd860); p.ball(0, 0, 1.8, 1.8, 0xffffff, 0); },
    aliado(p) { p.plate(-4, -3, 8, 6.5, ink('34584c 4c8c74 7cd0a8 c8ffe4'), 0, undefined, 1.5); p.rect(-2.8, -1.4, 5.6, 2.6, 0x10241c); p.rect(-1.8, -0.9, 1.2, 1.4, 0x7cffb0); p.rect(0.8, -0.9, 1.2, 1.4, 0x7cffb0); p.rect(-0.25, -5, 0.5, 2, 0x8c98b0); p.rect(-0.75, -5, 1.5, 1, 0xff6a70); p.rect(-3, 3.5, 2, 1, 0x34584c); p.rect(1, 3.5, 2, 1, 0x34584c); },
  };
  const icons = {};
  function icon(m) {
    if (icons[m]) return icons[m];
    const raw = { hierro: ['metal', 118], niquel: ['metal', 131, GOLD], agua: ['ice', 125], gas: ['gas', 97], sal: ['salt', 121] }[m];
    if (raw) return (icons[m] = makeMeteor(raw[0], 3.6, raw[1], 0.8, raw[2]));
    const p = new Px(11, 11, 5.5, 5.5), out = 0x141020, f = (s) => pal(s).map(hex);
    if (ART[m]) ART[m](p);
    else if (R.ALLOYS && R.ALLOYS[m]) {
      // lingote facetado con el color de la aleación y su marca
      const c = parseInt(R.ALLOYS[m].color.slice(1), 16);
      p.draw(-5, -5, 5, 5, (x, y) => Math.abs(x) + Math.abs(y) * 0.8 < 4.6 && Math.abs(y) < 4, (x, y) => R.art.mix(c, x + y < -1.5 ? 0xffffff : x + y > 2 ? 0x201830 : c, x + y < -1.5 ? 0.6 : x + y > 2 ? 0.45 : 0));
      const mark = { armado: [[-1.5, -2, 0.5, 4], [1, -2, 0.5, 4], [-2, 0, 4, 0.5]], bateria: [[0, -2, 1, 2], [-1, 0, 2, 0.5], [-1, 0, 1, 2]], blindado: [[-2, -2, 4, 0.5], [-2, 1.5, 4, 0.5], [-2, -2, 0.5, 4], [1.5, -2, 0.5, 4]], termo: [[-1.5, -1.5, 0.5, 3], [0, -1.5, 0.5, 3], [1.5, -1.5, 0.5, 3]], nacar: [[-1, -1, 2, 2]], vivo: [[-0.5, -2, 1, 4], [-2, -0.5, 4, 1]] }[m];
      for (const q of mark) p.rect(...q, m === 'nacar' ? 0xffffff : 0x2a2038);
    } else if (m === 'grava') {
      const C = f('94582c c88a48 eeb86c ffecb4');
      for (const [x, y, a, b] of [[0.6, -1.8, 2.6, 2.1], [-2.3, 1.7, 2.4, 2.2], [2.4, 2.1, 2.3, 1.9]]) p.ball(x, y, a, b, C, 0, 0x58301c);
    } else if (m === 'carbon') {
      const C = f('2a2638 484460 746f94 b8b4d4');
      for (const [x, y, a, b] of [[0.4, -1.8, 2.7, 2.1], [-2.3, 1.6, 2.4, 2.2], [2.4, 2, 2.3, 2]]) p.ball(x, y, a, b, C, 0, 0x0c0a16);
      for (const [x, y] of [[0, -1.5], [-2.5, 2], [2.5, 2.5]]) { p.rect(x, y, 1, 0.5, 0xffb040); p.rect(x + 0.5, y + 0.5, 0.5, 0.5, 0xff6a28); }
    } else if (m === 'calor') {
      p.plate(-3, -3.5, 6, 8, f('8c2c1c d84c24 ff8c38 ffc870'), 0, undefined, 1); p.rect(-1.5, -4.5, 3, 1, 0xd8dcec); p.rect(-3, 3, 6, 0.5, 0x8c2c1c);
      p.draw(-3, -3, 3, 4, (x, y) => { const d = Math.hypot(x, y - 1.2); return (y > 0 && d < 1.8) || (y <= 0 && y > -2.6 && Math.abs(x - 0.2) < (y + 2.6) * 0.6); }, (x, y) => (Math.hypot(x, y - 1.7) < 0.9 ? 0xffffff : 0xffee80));
    } else if (m === 'chip') {
      p.plate(-3.5, -3.5, 7, 7, 0x1c8c64, 0, undefined, 0.5); p.rect(-3.5, -3.5, 7, 0.5, 0x6cf0b8); p.rect(-1.5, -1.5, 3, 3, 0x142c30); p.rect(-1.5, -1.5, 3, 0.5, 0x4c7478);
      for (const q of [-2.5, -0.5, 1.5]) { p.rect(q, -4.5, 1, 1, 0xffd040); p.rect(q, 3.5, 1, 1, 0xffd040); p.rect(-4.5, q, 1, 1, 0xffd040); p.rect(3.5, q, 1, 1, 0xffd040); }
    } else if (m === 'nucleo') {
      p.ball(0, 0, 4.4, 4.4, f('44608c 7ca0cc b8d8f0 ffffff'), 0); p.ball(0, 0, 2.8, 2.8, 0x14504c, 0); p.ball(0, 0, 2.2, 2.2, 0x5cf0c8, 0); p.rect(-1.5, -1.5, 1.5, 1.5, 0xffffff);
    } else if (m === 'coral') {
      for (const [x, y, w, h, c] of [[-0.5, -4, 1.5, 8.5, 0], [-3.5, -1, 1.5, 3, 0], [-3.5, 1, 4, 1.5, 0], [2.5, -2.5, 1.5, 4, 0], [0, 0, 3.5, 1.5, 0], [-2.5, 3.5, 5.5, 1, 1]]) p.rect(x, y, w, h, c ? 0xc83c54 : 0xff6a70);
      for (const [x, y] of [[-0.5, -4], [-3.5, -1], [2.5, -2.5]]) p.rect(x, y, 1, 1, 0xffc8bc);
    } else if (m === 'arena') {
      p.draw(-5, -4, 5, 4, (x, y) => y < 3.5 && y > -3.5 + Math.abs(x) * 1.1 + Math.max(0, Math.abs(x) - 3) * 0.6, (x, y) => ((Math.floor(x * 2) * 7 + Math.floor(y * 2) * 3) % 11 === 0 ? 0xc88c3c : x < -y * 0.3 - 0.4 ? 0xffe8a8 : x > 1.6 ? 0xd8a048 : 0xf4c468));
    } else if (m === 'bloque') {
      const C = f('7c6858 a89480 d0bca4 f0e4d0');
      p.draw(-5, -5, 5, 5, (x, y) => Math.abs(x) < 4.5 && y > -4 + Math.abs(x) / 2 && y < 4.5 - Math.abs(x) / 2, (x, y) => (y < -Math.abs(x) / 2 + 0.5 ? C[3] : x < 0 ? (Math.abs(y - 2 - x / 2) < 0.3 ? C[0] : C[2]) : Math.abs(y - 2 + x / 2) < 0.3 ? C[0] : C[1]));
    } else if (m === 'acero') {
      const C = f('3c5c98 6890cc a0c8f4 ffffff');
      for (const [x, y] of [[-2.4, 2], [2.4, 2], [0, -1.5]]) { p.draw(x - 2.5, y - 2, x + 2.5, y + 2, (a, b) => Math.abs(a - x) < 1.5 + (b - y + 1.75) * 0.25 && Math.abs(b - y) < 1.75, (a, b) => (b < y - 1 ? C[3] : a > x + 1 ? C[0] : C[2 - (b > y + 0.7 ? 1 : 0)]), 1); p.rect(x - 2.4, y + 1.5, 4.8, 0.5, C[0]); }
    } else if (m === 'aguaL') {
      p.draw(-5, -5, 5, 5, (x, y) => (y > 0.8 ? Math.hypot(x, y - 0.8) < 3.6 : Math.abs(x) < (y + 5) * 0.62), (x, y) => (x < -1 && y > 0 && y < 2.4 && x > -2.4 ? 0xe8fcff : x + y > 3 ? 0x1c70d0 : x - y > 3.5 ? 0x68d0ff : 0x38a8f4));
    } else if (m === 'oxigeno') {
      for (const [x, y, r] of [[-1.4, 1, 3.1], [2.6, -2.4, 1.9], [3, 2.8, 1.2]]) { p.ball(x, y, r, r, 0x88c8f0, 0); p.ball(x, y, r - 0.6, r - 0.6, 0xdcf4ff, 0); p.rect(x - r * 0.5, y - r * 0.5, 1, 1, 0xffffff); p.rect(x + r * 0.2, y + r * 0.3, 1, 0.5, 0xb0e0fc); }
    } else {
      p.draw(-4, -4.5, 4, 4.5, (x, y) => Math.abs(x) < 3.5 && Math.abs(y + x * 0.25) < 3.5, (x, y) => (Math.abs(x) > 3 || Math.abs(y + x * 0.25) > 3 ? 0xe8fff8 : Math.abs(x + y - 0.5) < 0.8 || Math.abs(x + y + 2) < 0.35 ? 0xffffff : 0x5cd4bc));
    }
    return (icons[m] = p.outline(out).canvas());
  }
  const urls = {};
  // para usar en HTML: <i class="ic" style="...">
  R.matImage = icon;
  R.matIcon = (m) => `<i class="ic" style="background-image:url(${urls[m] || (urls[m] = icon(m).toDataURL())})"></i>`;

  // ---------- la sala ----------
  const SCENE_H = 50;
  let room = null, roomKey = '';
  function makeRoom(t, theme) {
    const p = new Px(180, SCENE_H), M = steel(t), O = paint(t), k = 0.6 * smooth(t), S = smooth(t);
    const W = ramp(t, '1c1412 2c201c 3e2e26 503c30', '2c2c3c 444458 5c6074 787c8c', '2c4c98 4470c4 6c98e4 98c0fc');
    p.draw(0, 0, 180, 40, null, (x, y, b) => {
      const u = x % 30, v = (y + 6) % 18;
      if (u < 0.5 || v < 0.5) return W[0]; if (u < 1 || v < 1) return W[3];
      if (((u > 2 && u < 3) || (u > 28 && u < 29)) && ((v > 2 && v < 3) || (v > 16 && v < 17))) return W[3];
      return step(0.5 + (noise(x, y, 7, 21) - 0.5) * 0.5 * S, W.slice(1, 3), k, b);
    });
    rust(p, t * 0.7 + 0.28, 31);
    p.draw(0, 40, 180, SCENE_H, null, (x, y, b) => (y < 40.5 ? W[0] : y < 41.5 ? M[3] : Math.abs(((x - 90) / (y - 20)) % 1) < 0.05 ? M[0] : step(0.55 - (y - 41) * 0.03, M.slice(0, 4), k, b)));
    // tuberías
    p.rect(0, 3, 180, 2.5, M[2]); p.rect(0, 3, 180, 0.5, M[4]); p.rect(0, 5, 180, 0.5, M[0]);
    for (const x of [14, 74, 130, 170]) { p.rect(x, 2, 3, 4.5, M[3]); p.rect(x + 2.5, 2, 0.5, 4.5, M[0]); }
    // marco de la ventana
    p.plate(20, 9, 52, 27, M, k, line(t)); p.rect(22, 11, 48, 23, 0x80c0f0);
    // panel de herramientas
    p.plate(126, 11, 44, 17, ramp(t, '3c2a1c 54401c 6c5430', '5c4028 84603c a88454', '8c5424 c88844 f8c47c'), k, line(t));
    const g = (x, y, w, h, c) => { p.rect(x + 0.5, y + 0.5, w, h, 0x281810, 0.5); p.rect(x, y, w, h, c); };
    g(131, 14, 1.5, 11, 0xa8683c); g(129, 13.5, 5.5, 3, M[3]);                       // martillo
    g(139, 15, 1.5, 10, M[3]); g(138, 13.5, 3.5, 2.5, M[3]); g(139, 13.5, 1.5, 1.5, 0x3c2a1c); // llave
    g(146, 13.5, 1, 6, M[4]); g(145.5, 19, 2, 5, O[2]);                              // destornillador
    p.ball(156, 19, 4, 4, M[3], 0, 0x281810); p.ball(156, 19, 2.3, 2.3, 0x4c3420, 0); for (let i = 0; i < 8; i++) p.rect(155.5 + Math.cos(i * 0.785) * 4.4, 18.5 + Math.sin(i * 0.785) * 4.4, 1, 1, M[3]);
    g(163, 14, 4, 1, M[4]); g(163, 14, 1, 9, M[2]); g(165.5, 14, 1, 6, M[2]);
    // cajas y bidón
    p.plate(3, 29, 14, 13, ramp(t, '3c2818 5c4024 7c5a34', '5c3c24 8c6438 b88c54', '8c5020 c88438 f8bc64'), k, line(t)); p.rect(4, 33, 12, 0.5, 0x3c2414); p.rect(4, 37, 12, 0.5, 0x3c2414);
    p.plate(150, 30, 9, 13, O, k, line(t), 1.5); p.rect(150, 34, 9, 0.5, O[0]); p.rect(150, 38, 9, 0.5, O[0]);
    if (t > 0.45) { p.plate(163, 36, 6, 6, 0xd87040, 0, line(t)); for (const [x, y, r] of [[163, 33, 2.4], [169, 32.5, 2.6], [166, 30, 3]]) p.ball(x, y, r, r, ramp(t, '26401c 3c5c28 5c7c34', '1f5a30 338040 58a84c', '148038 28b044 5ce050'), 0.3, line(t)); }
    const c = p.canvas(), x = c.getContext('2d'); x.scale(R.PX, R.PX); x.imageSmoothingEnabled = false;
    // por la ventana se ve el mundo de ahora
    const bg = R.makeBackground(180, 150, 118, t, theme);
    x.save(); x.beginPath(); x.rect(22, 11, 48, 23); x.clip(); R.blit(x, bg, -96, -78); x.restore();
    x.fillStyle = css(M[3]); x.fillRect(45.5, 11, 1, 23); x.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 12; i += 0.5) { x.fillRect(34 - i, 12 + i, 4, 0.5); x.fillRect(62 - i, 12 + i, 2, 0.5); }
    return c;
  }
  R.drawRoom = function (c, time, look, theme, busy) {
    const t = quant(look), k = t + theme;
    if (k !== roomKey) { roomKey = k; room = makeRoom(t, theme); }
    c.setTransform(R.PX, 0, 0, R.PX, 0, 0); c.imageSmoothingEnabled = false;
    R.blit(c, room, 0, 0);
    // el robot trabaja en su banco: chispas cuando hay máquinas en marcha
    const bob = R.snap(1.5 + 0.75 * Math.sin(time * 3)), pose = time % 3.4 < 0.12 ? 'blink' : busy ? 'right' : 'idle';
    dot(c, 'rgba(0,0,0,0.35)', 89, 44, 22, 1.5);
    R.drawRobot(c, R.robot[pose][Math.floor(time * 12) & 1], 100, 45 - bob);
    if (busy) for (let i = 0; i < 6; i++) { const q = (time * 1.6 + i / 6) % 1, a = -0.4 - i * 0.35; dot(c, q < 0.5 ? '#fff4b0' : '#ff9c38', 114 + Math.cos(a) * q * 12, 34 + Math.sin(a) * q * 9 + q * q * 9, q < 0.6 ? 1 : 0.5, q < 0.6 ? 1 : 0.5); }
    dot(c, '#120c14', 111.5, 35, 14, 1.5); dot(c, css(steel(t)[3]), 112, 35, 13, 1); dot(c, css(steel(t)[1]), 113.5, 36.5, 1.5, 7); dot(c, css(steel(t)[1]), 122, 36.5, 1.5, 7);
    R.blit(c, icon('acero'), 113, 26);
    // lámpara
    c.globalAlpha = 0.1 + 0.02 * Math.sin(time * 9); c.fillStyle = '#ffe8a0';
    for (let y = 0; y < 34; y += 0.5) c.fillRect(R.snap(108 - 5 - y * 0.5), 10 + y, R.snap(10 + y), 0.5);
    c.globalAlpha = 1; dot(c, '#120c14', 107.5, 5, 1, 3); dot(c, css(paint(t)[2]), 104, 7.5, 8, 2); dot(c, '#fff8d0', 105.5, 9.5, 5, 1);
  };

  // ---------- escenas de los gestos (120x144) ----------
  const GW = 120, GH = 144;
  function wallFor(t) {
    const p = new Px(GW, GH), W = ramp(t, '15100e 1c1512 251c18', '1c2030 262c40 323a50', '14285c 1c3878 28489c');
    p.draw(0, 0, GW, GH, null, (x, y, b) => (x % 30 < 0.5 || y % 24 < 0.5 ? W[0] : (x % 30 > 27 || x % 30 < 3) && (y % 24 > 21 || y % 24 < 3) && Math.hypot((x % 30 > 15 ? 28 : 2) - (x % 30), (y % 24 > 12 ? 22 : 2) - (y % 24)) < 0.7 ? W[2] : step(0.4 + (noise(x, y, 9, 8) - 0.5) * 0.6 * smooth(t), W.slice(1), 0.5 * smooth(t), b)));
    return p.canvas();
  }
  function onWall(p, t) { const w = wallFor(t); w.getContext('2d').drawImage(p.canvas(), 0, 0); return w; }
  let heatBg = null, heatK = -1, pressBg = null, pressK = -1;
  R.drawHeat = function (c, g, look) {
    const t = quant(look), M = steel(t).map(css);
    if (heatK !== t) {
      heatK = t; const p = new Px(GW, GH), S = steel(t), B = brick(t), k = 0.6 * smooth(t), o = line(t);
      p.plate(54, 14, 14, 26, S.slice(0, 4), k, o); p.rect(52, 16, 18, 2, S[3]);
      p.plate(5, 30, 80, 88, B[0], 0, o, 8); bricks(p, 5, 30, 80, 88, B, k, 8, 2);
      p.draw(5, 30, 85, 118, (x, y) => { const d = Math.hypot(x - 45, y - 78); return y < 104 && (y < 78 ? d < 31 && d > 25 : Math.abs(x - 45) < 31 && Math.abs(x - 45) > 25); }, (x, y, b) => (y < 78 ? ((Math.atan2(y - 78, x - 45) * 5 + 30) % 1 < 0.1 ? B[0] : step(0.8 - (x - 14) / 90, B.slice(1), k, b)) : y % 6 < 0.5 ? B[0] : step(0.8 - (x - 14) / 90, B.slice(1), k, b)));
      p.draw(5, 30, 85, 118, (x, y) => y < 104 && (y < 78 ? Math.hypot(x - 45, y - 78) < 25 : Math.abs(x - 45) < 25), 0x160c0e);
      p.plate(1, 104, 88, 16, S.slice(0, 4), k, o); p.rect(2, 104, 86, 1, S[4]); for (let x = 5; x < 88; x += 12) rivets(p, S, [[x, 111]]);
      p.plate(93, 16, 20, 106, S, k, o, 3); p.rect(97, 19, 12, 100, 0x10101c);
      for (let i = 0; i <= 10; i++) p.rect(109, 19 + i * 9.9, i % 5 ? 1.5 : 3, 0.5, S[0]);
      rust(p, t, 14);
      heatBg = onWall(p, t);
    }
    R.blit(c, heatBg, 0, 0);
    const T = g.temp, time = g.time + g.endT;
    const r = Math.round(50 + 150 * T), gg = Math.round(12 + 60 * T * T);
    for (let y = 53; y < 104; y += 0.5) { const w = R.snap(y < 78 ? Math.sqrt(625 - (y - 78) ** 2) : 25); dot(c, `rgb(${r},${gg},${20})`, 45 - w, y, w * 2, 0.5); if (y < 72) y += 0; }
    fire(c, 22, 104, 46, 46, time, 0.12 + 0.88 * T, 3);
    // lingote al rojo
    const hot = `rgb(${Math.round(110 + 145 * T)},${Math.round(120 + 110 * T * T)},${Math.round(150 - 40 * T)})`;
    dot(c, '#120c14', 25, 97.5, 40, 2); dot(c, M[1], 25.5, 98, 39, 1);
    for (let y = 0; y < 8; y += 0.5) dot(c, y < 1.5 ? '#ffffff' : y > 6.5 ? `rgb(${Math.round(70 + 130 * T)},${Math.round(70 + 40 * T)},${Math.round(100 - 50 * T)})` : hot, 33 - y * 0.4, 90 + y, 24 + y * 0.8, 0.5);
    if (g.hold && !g.done) for (let i = 0; i < 9; i++) { const q = (time * 1.4 + i * 0.29) % 1; dot(c, q < 0.5 ? '#fff4b0' : '#ffb040', 26 + ((i * 17) % 38) + Math.sin(q * 6 + i) * 2, 100 - q * 44, 1, 1); }
    // termómetro: mercurio, franja verde y aguja
    const by = 19 + (1 - g.band - g.half) * 100, ny = 19 + (1 - T) * 100;
    for (let y = 119 - R.snap(T * 100); y < 119; y += 0.5) dot(c, y > 85 ? '#38a0e8' : y > 50 ? '#f8b030' : '#f04c30', 99, y, 8, 0.5);
    c.globalAlpha = 0.75; dot(c, '#3ddc84', 97, by, 12, R.snap(g.half * 200)); c.globalAlpha = 1;
    dot(c, '#d0ffe0', 97, by, 12, 0.5); dot(c, '#d0ffe0', 97, by + g.half * 200, 12, 0.5); dot(c, 'rgba(255,255,255,0.35)', 98, 20, 1, 98);
    dot(c, '#120c14', 91, ny - 1.5, 21, 3); dot(c, '#ffffff', 91.5, ny - 1, 20, 2); dot(c, '#ff5a4d', 91.5, ny - 1, 4, 2);
    bar(c, 6, 128, 108, 6, Math.min(1, g.inside / g.goal), '#3ddc84'); bar(c, 6, 137, 108, 3, Math.max(0, 1 - g.time / g.dur), '#ffb347');
    R.outlineText = true; R.drawText(c, g.hold ? 'CALENTANDO' : 'ENFRIANDO', 45, 5, g.hold ? '#ffb347' : '#8fd3e8', 'center'); R.outlineText = false;
  };
  function bar(c, x, y, w, h, v, col) {
    dot(c, '#0c0a14', x - 0.5, y - 0.5, w + 1, h + 1); dot(c, '#2a2c40', x, y, w, h);
    if (v > 0) { dot(c, col, x, y, R.snap(w * v), h); dot(c, 'rgba(255,255,255,0.5)', x, y, R.snap(w * v), 0.5); }
  }

  R.drawPress = function (c, g, look) {
    const t = quant(look), M = steel(t).map(css);
    if (pressK !== t) {
      pressK = t; const p = new Px(GW, GH), S = steel(t), O = paint(t), k = 0.5 * smooth(t), o = line(t);
      for (const x of [9, 98]) { p.plate(x, 18, 13, 102, S.slice(0, 4), k, o); p.rect(x + 2, 26, 1, 88, S[4]); for (let y = 32; y < 112; y += 14) rivets(p, S, [[x + 6, y], [x + 9, y]]); }
      p.plate(4, 12, 112, 16, O, k, o, 2); p.rect(6, 13, 108, 1, O[3]); for (let x = 8; x < 112; x += 12) if (x < 44 || x > 74) rivets(p, S, [[x, 20]]);
      p.plate(48, 10, 24, 24, S, k, o, 2); p.rect(48, 31, 24, 1, S[0]); p.ball(60, 19, 6, 6, 0xf8f4e0, 0, S[0]);
      for (let i = 0; i < 7; i++) { const a = 2.6 + i * 0.68; p.rect(59.5 + Math.cos(a) * 4.8, 18.5 + Math.sin(a) * 4.8, 1, 1, i > 4 ? 0xd83c30 : 0x3c3440); }
      p.plate(4, 112, 112, 18, S.slice(0, 4), k, o, 2); p.rect(6, 112, 108, 1.5, S[4]); p.draw(8, 120, 112, 125, null, stripes(yellow(t)));
      rust(p, t, 14);
      pressBg = onWall(p, t);
    }
    R.blit(c, pressBg, 0, 0);
    const hits = g.taps.filter(Boolean).length, sh = 22 - hits * 5, top = 112 - sh, half = 21 + hits * 1.5;
    // la piedra se va haciendo bloque: menos bultos con cada golpe
    const C = ['#6c5c50', '#94806c', '#bca890', '#e0d0b8'], rough = [3, 1.8, 0.8, 0][hits];
    for (let x = -half; x < half; x += 0.5) {
      const e = R.snap(rough * (noise(x + 60, 3, 4, 51) * 2 + (Math.abs(x) / half) ** 6 * 2)), h = sh - e;
      dot(c, '#120c14', 60 + x, 112 - h - 0.5, 0.5, h + 0.5); dot(c, C[1], 60 + x, 112 - h, 0.5, h); dot(c, C[3], 60 + x, 112 - h, 0.5, 1.5); dot(c, C[0], 60 + x, 110, 0.5, 2);
      for (let y = 2; y < h - 2; y += 0.5) { const n = noise(x + 60, y + hits * 9, 3, 52); if (n > 0.62) dot(c, C[2], 60 + x, 112 - h + y); else if (n < 0.3) dot(c, C[0], 60 + x, 112 - h + y); }
    }
    dot(c, '#120c14', 60 - half - 0.5, top + 2, 0.5, sh - 2); dot(c, '#120c14', 60 + half, top + 2, 0.5, sh - 2);
    // zona de acierto
    const inside = g.pos > 0.86;
    c.globalAlpha = inside ? 0.5 : 0.22; dot(c, '#3ddc84', 23, top - 14, 74, 14); c.globalAlpha = 1;
    for (let x = 23; x < 97; x += 4) dot(c, '#8cffb8', x, top - 14, 2, 0.5);
    for (const [x, d] of [[23, 1], [96, -1]]) for (let i = 0; i < 3; i += 0.5) dot(c, '#8cffb8', x + d * i, top - 7 - 3 + i, 0.5, (3 - i) * 2);
    // pistón
    const py = R.snap(36 + (top - 10 - 36) * g.pos);
    dot(c, '#120c14', 53.5, 34, 13, py - 34); dot(c, M[2], 54, 34, 12, py - 34); dot(c, M[4], 55.5, 34, 2, py - 34); dot(c, M[1], 63, 34, 3, py - 34);
    dot(c, '#120c14', 29.5, py - 0.5, 61, 11); dot(c, css(yellow(t)), 30, py, 60, 10); dot(c, '#fff0a0', 30, py, 60, 1);
    for (let i = 0; i < 6; i++) for (let y = 0; y < 5; y += 0.5) dot(c, '#1c1620', 34 + i * 10 - y, py + 2.5 + y, 4, 0.5);
    dot(c, M[1], 30, py + 8.5, 60, 1.5);
    // polvo y chispas del golpe
    if (g.feedback > 0) {
      const q = 1 - g.feedback / 0.5, ok = g.last !== 'FALLO';
      if (ok) for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, v = 0.5 + ((i * 37) % 10) / 12; c.globalAlpha = 1 - q; dot(c, i % 3 ? '#e8d4b0' : '#fff4b0', 60 + s * (half + q * 22 * v), 110 - (i % 7) * 2 * q * 2 - i % 4, 1.5, 1.5); }
      c.globalAlpha = 1;
      R.outlineText = true; R.drawText(c, g.last, 60, 2, ok ? '#3ddc84' : '#ff6b6b', 'center'); R.outlineText = false;
    }
    for (let i = 0; i < 3; i++) {
      const v = g.taps[i], x = 41 + i * 14;
      dot(c, '#0c0a14', x - 0.5, 133.5, 11, 7); dot(c, v === undefined ? '#2a2c40' : v ? '#3ddc84' : '#ff6b6b', x, 134, 10, 6); if (v !== undefined) dot(c, 'rgba(255,255,255,0.6)', x, 134, 10, 1);
    }
  };

  // ---------- colores de los menús ----------
  let themed = -1;
  const UI = {
    bg: ['#d8c09c', '#d8dcc8', '#cfe6ee'], card: ['#f0e2c8', '#f6ecd2', '#fbf2dc'], well: ['#faf0dc', '#fdf6e6', '#fffaf0'],
    edge: ['#7c5640', '#54727e', '#4c88a4'], hi: ['#b48860', '#98bcb4', '#8cc8dc'], shine: ['#e0c094', '#d0e6dc', '#d0f0f8'],
    ink: ['#3a2a22', '#322e34', '#2a3142'], soft: ['#5a4434', '#565260', '#4a566c'], title: ['#8a3010', '#a0401a', '#a8441c'],
    accent: ['#e4a860', '#f0b860', '#f8c860'], accentd: ['#8c5428', '#a86c2c', '#c08430'], accentl: ['#f8d4a0', '#fce0a4', '#ffe8a4'],
    gold: ['#c88428', '#d4922a', '#e0a02c'], ok: ['#2c6838', '#246e3e', '#1c7444'], no: ['#a42c24', '#ac2e28', '#b4302c'],
    oro: ['#6c4004', '#744806', '#7c5006'], azul: ['#1c4c6c', '#225e86', '#1c6494'],
  };
  let uiK = -1, uiC;
  R.uiColors = (look) => { const t = quant(look); if (t !== uiK) { uiK = t; uiC = {}; for (const k in UI) uiC[k] = css(key(t, ...UI[k])); } return uiC; };
  R.applyTheme = function (el, look) {
    const t = quant(look);
    if (t === themed) return;
    themed = t;
    const v = UI;
    for (const k in v) el.style.setProperty('--' + k, css(key(t, ...v[k])));
    const g = key(t, ...v.bg); el.style.setProperty('--veil', `rgba(${g >> 16},${(g >> 8) & 255},${g & 255},0.9)`);
    // pared para el fondo de los paneles: placas grandes, con la junta marcada
    const p = new Px(32, 24), W = key(t, pal('ccb08a d8c09c e2cdac'), pal('cad0bc d8dcc8 e4e8d8'), pal('c0dce6 cfe6ee dcf0f6'));
    p.draw(0, 0, 32, 24, null, (x, y) => (x < 0.5 || y < 0.5 ? W[0] : x < 1 || y < 1 ? W[2] : W[1]));
    el.style.setProperty('--wall', `url(${p.canvas().toDataURL()})`);
  };
})();
