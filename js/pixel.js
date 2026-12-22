// Utilidades de pixel art: fuente bitmap 3x5, sprites a partir de texto,
// meteoritos procedurales y fondo. Todo se dibuja sin imágenes externas.
(function () {
  const R = (window.R = window.R || {});

  // ---------- RNG con semilla ----------
  R.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // ---------- Fuente 3x5 ----------
  const F = {
    '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'], '3': ['111', '001', '111', '001', '111'],
    '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'],
    '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '111'],
    A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'],
    C: ['011', '100', '100', '100', '011'], D: ['110', '101', '101', '101', '110'],
    E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
    G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'],
    I: ['111', '010', '010', '010', '111'], J: ['001', '001', '001', '101', '010'],
    K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'],
    M: ['101', '111', '111', '101', '101'], N: ['110', '101', '101', '101', '101'],
    O: ['010', '101', '101', '101', '010'], P: ['110', '101', '110', '100', '100'],
    Q: ['010', '101', '101', '110', '011'], R: ['110', '101', '110', '101', '101'],
    S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'],
    U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'],
    W: ['101', '101', '111', '111', '101'], X: ['101', '101', '010', '101', '101'],
    Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'],
    ' ': ['000', '000', '000', '000', '000'], '+': ['000', '010', '111', '010', '000'],
    '-': ['000', '000', '111', '000', '000'], ':': ['000', '010', '000', '010', '000'],
    '!': ['010', '010', '010', '000', '010'], '.': ['000', '000', '000', '000', '010'],
    '>': ['100', '010', '001', '010', '100'], '<': ['001', '010', '100', '010', '001'],
    '/': ['001', '001', '010', '100', '100'], '%': ['101', '001', '010', '100', '101'],
  };

  function clean(str) {
    return String(str).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  R.textWidth = function (str, s = 1) {
    return clean(str).length * 4 * s - s;
  };

  R.drawText = function (ctx, str, x, y, color, align = 'left', s = 1, shadow = '#0a0b10') {
    str = clean(str);
    const w = str.length * 4 * s - s;
    if (align === 'center') x -= Math.floor(w / 2);
    else if (align === 'right') x -= w;
    x = Math.round(x); y = Math.round(y);
    const pass = (col, ox, oy) => {
      ctx.fillStyle = col;
      for (let i = 0; i < str.length; i++) {
        const g = F[str[i]] || F[' '];
        for (let r = 0; r < 5; r++)
          for (let c = 0; c < 3; c++)
            if (g[r][c] === '1') ctx.fillRect(x + ox + (i * 4 + c) * s, y + oy + r * s, s, s);
      }
    };
    if (shadow) pass(shadow, s, s);
    pass(color, 0, 0);
  };

  // ---------- Sprites desde texto ----------
  R.makeSprite = function (rows, pal) {
    const h = rows.length, w = rows[0].length;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const ch = rows[j][i];
        if (ch !== '.' && pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); }
      }
    return c;
  };

  const ROBOT = [
    '....kkkkkk....',
    '...kgllllgk...',
    '..kgkkkkkkgk..',
    '..kgeekkeegk..',
    '..kgkkkkkkgk..',
    '...kggggggk...',
    '.kdkllllllkdk.',
    '.kdklyyyylkdk.',
    '.kdkllllllkdk.',
    '.kdkggggggkdk.',
    '..kkkkkkkkkk..',
    '.kddddddddddk.',
    '.kdkdkddkdkdk.',
    '..kkkkkkkkkk..',
  ];
  const ROBOT_PAL = {
    k: '#14161f', g: '#6f7890', l: '#aeb8cc', d: '#3c4255', e: '#5ff4ff', y: '#f2c14e',
  };
  R.robotSprite = R.makeSprite(ROBOT, ROBOT_PAL);
  R.robotStunSprite = R.makeSprite(ROBOT, Object.assign({}, ROBOT_PAL, { e: '#ff4d4d' }));

  // ---------- Meteoritos ----------
  R.RADIUS = [1, 2, 4, 7];
  R.METEOR_COLORS = {
    rock: { base: '#7a6a5c', light: '#a8957f', dark: '#4a3f37', out: '#1f1a17' },
    metal: { base: '#6f7f94', light: '#c3d1e2', dark: '#3f4a5a', out: '#161b24' },
    ice: { base: '#8fd3e8', light: '#e8f9ff', dark: '#4f9bbd', out: '#183447' },
    sand: { base: '#d9a85c', light: '#f5dc9a', dark: '#9c6f35', out: '#4a3216' },
    gas: { base: 'rgba(170,110,220,0.70)', light: 'rgba(235,200,255,0.85)', dark: 'rgba(110,60,170,0.60)', out: 'rgba(70,25,110,0.75)' },
  };

  function makeMeteor(type, r, seed) {
    const rnd = R.rng(seed);
    const size = 2 * r + 1;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const x = c.getContext('2d');
    const col = R.METEOR_COLORS[type];
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        // borde irregular salvo en el gas
        const edge = r + 0.35 - (type === 'gas' ? 0 : rnd() * 0.5);
        if (d > edge) continue;
        let f;
        if (d > edge - 1) f = col.out;
        else {
          const sh = (dx + dy) / (2 * Math.max(r, 1));
          f = sh < -0.3 ? col.light : sh > 0.35 ? col.dark : col.base;
          if (type === 'rock' && rnd() < 0.12) f = col.dark;
          if (type === 'metal' && rnd() < 0.06) f = col.light;
          if (type === 'ice' && (dx - dy === 1 || dx - dy === -2) && rnd() < 0.7) f = col.light;
          if (type === 'gas' && rnd() < 0.25) f = col.light;
        }
        x.fillStyle = f;
        x.fillRect(dx + r, dy + r, 1, 1);
      }
    if (type === 'metal' && r >= 2) { x.fillStyle = '#ffffff'; x.fillRect(r - 1, r - 1, 1, 1); }
    return c;
  }

  R.meteorSprites = {};
  for (const t of ['rock', 'metal', 'ice', 'gas', 'sand']) {
    R.meteorSprites[t] = [];
    for (let s = 1; s <= 3; s++) {
      R.meteorSprites[t][s] = [0, 1, 2].map((v) => makeMeteor(t, R.RADIUS[s], s * 97 + v * 13 + t.length * 7));
    }
  }

  // ---------- Fondo ----------
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(c1, c2, t) {
    return 'rgb(' + c1.map((v, i) => Math.round(lerp(v, c2[i], t))).join(',') + ')';
  }

  // El color cuenta la historia: negro sin atmósfera, azul con atmósfera.
  R.skyColors = function (atm) {
    return {
      top: mix([4, 5, 12], [40, 104, 200], atm),
      bottom: mix([20, 24, 40], [150, 205, 240], atm),
    };
  };

  R.makeBackground = function (W, H, groundY, atm, theme) {
    const desert = theme === 'desierto';
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    const rnd = R.rng(1234);
    const top = [lerp(4, 40, atm), lerp(5, 104, atm), lerp(12, 200, atm)];
    const bot = desert ? [lerp(74, 244, atm), lerp(42, 208, atm), lerp(44, 160, atm)] : [lerp(20, 150, atm), lerp(24, 205, atm), lerp(40, 240, atm)];
    // cielo en bandas (degradado "pixelado")
    const bands = 10;
    for (let b = 0; b < bands; b++) {
      const y0 = Math.floor((b * groundY) / bands), y1 = Math.floor(((b + 1) * groundY) / bands);
      x.fillStyle = mix(top, bot, b / (bands - 1));
      x.fillRect(0, y0, W, y1 - y0);
    }
    // estrellas que se apagan con la atmósfera
    for (let i = 0; i < 70; i++) {
      const sx = Math.floor(rnd() * W), sy = Math.floor(rnd() * groundY * 0.85);
      const a = (0.35 + rnd() * 0.65) * (1 - atm);
      if (a <= 0.03) continue;
      x.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
      x.fillRect(sx, sy, 1, 1);
      if (rnd() < 0.08) { x.fillRect(sx - 1, sy, 3, 1); x.fillRect(sx, sy - 1, 1, 3); }
    }
    // planeta lejano
    if (atm < 0.9) {
      x.globalAlpha = 1 - atm;
      x.fillStyle = '#3a4a6a';
      for (let dy = -6; dy <= 6; dy++)
        for (let dx = -6; dx <= 6; dx++)
          if (dx * dx + dy * dy <= 36) x.fillRect(140 + dx, 40 + dy, 1, 1);
      x.fillStyle = '#5a6f99';
      for (let dy = -6; dy <= 6; dy++)
        for (let dx = -6; dx <= 6; dx++)
          if (dx * dx + dy * dy <= 36 && dx + dy < -3) x.fillRect(140 + dx, 40 + dy, 1, 1);
      x.globalAlpha = 1;
    }
    if (desert) {
      // dunas, y las torres de las máquinas medio enterradas
      const dune = (col, base, amp, k, ph) => {
        x.fillStyle = col;
        for (let dx = 0; dx < W; dx++) {
          const h = Math.round(base + amp * Math.sin(dx * k + ph) + amp * 0.4 * Math.sin(dx * k * 2.3 + ph * 2));
          x.fillRect(dx, groundY - h, 1, h);
        }
      };
      dune(mix([62, 40, 42], [214, 160, 104], atm), 26, 8, 0.035, 1);
      x.fillStyle = mix([38, 34, 46], [120, 104, 104], atm);
      for (const [tx, tw, th] of [[24, 9, 34], [70, 7, 22], [118, 11, 40], [150, 6, 26]]) x.fillRect(tx, groundY - th, tw, th);
      dune(mix([84, 56, 44], [232, 184, 118], atm), 13, 6, 0.05, 4);
    }
    // ciudad de máquinas: gris y cúbica
    const city = mix([38, 42, 56], [92, 110, 130], atm);
    const win = mix([70, 78, 100], [210, 225, 160], atm);
    let cx = desert ? W : -4;
    while (cx < W) {
      const bw = 8 + Math.floor(rnd() * 14);
      const bh = 10 + Math.floor(rnd() * 34);
      x.fillStyle = city;
      x.fillRect(cx, groundY - bh, bw, bh);
      x.fillStyle = win;
      for (let wy = groundY - bh + 3; wy < groundY - 3; wy += 4)
        for (let wx = cx + 2; wx < cx + bw - 2; wx += 3)
          if (rnd() < 0.3) x.fillRect(wx, wy, 1, 1);
      cx += bw + Math.floor(rnd() * 4);
    }
    // suelo (aquí va el dedo)
    const g = desert ? ['#6b4c2c', '#c79a5b', '#8a6538', '#5e4226', '#7a5833'] : ['#2b2522', '#4a3f37', '#3a312c', '#231e1b', '#352d29'];
    x.fillStyle = g[0];
    x.fillRect(0, groundY, W, H - groundY);
    x.fillStyle = g[1];
    x.fillRect(0, groundY, W, 1);
    x.fillStyle = g[2];
    x.fillRect(0, groundY + 1, W, 1);
    for (let i = 0; i < 260; i++) {
      x.fillStyle = rnd() < 0.5 ? g[3] : g[4];
      x.fillRect(Math.floor(rnd() * W), groundY + 2 + Math.floor(rnd() * (H - groundY - 2)), 1 + Math.floor(rnd() * 2), 1);
    }
    return c;
  };

  // Cráter que se queda marcado en el suelo
  R.stampCrater = function (bg, x, groundY, r) {
    const c = bg.getContext('2d');
    x = Math.round(x);
    c.fillStyle = '#1a1614';
    c.fillRect(x - r, groundY, r * 2 + 1, 1);
    c.fillRect(x - r + 1, groundY + 1, r * 2 - 1, 1);
    c.fillStyle = '#5a4d44';
    c.fillRect(x - r - 1, groundY - 1, 1, 1);
    c.fillRect(x + r + 1, groundY - 1, 1, 1);
  };
})();
