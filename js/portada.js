// LA PANTALLA PRINCIPAL: el título, que se restaura letra a letra según renace la ciudad, y los iconos de los botones.
(function () {
  const R = (window.R = window.R || {});
  const { Px, mix } = R.art, INK = 0x1c2438;
  const paint = (cv, p) => { const s = p.canvas(), c = cv.getContext('2d'); cv.width = s.width; cv.height = s.height; c.imageSmoothingEnabled = false; c.drawImage(s, 0, 0); };

  // ---------- título ----------
  const L = {
    R: ['1111110', '1111111', '1100011', '1111111', '1111110', '1101110', '1100111', '1100011'],
    E: ['1111111', '1111111', '1100000', '1111110', '1111110', '1100000', '1111111', '1111111'],
    N: ['1100011', '1110011', '1111011', '1111111', '1101111', '1100111', '1100011', '1100011'],
    A: ['0011100', '0111110', '1110111', '1100011', '1111111', '1111111', '1100011', '1100011'],
    C: ['0111110', '1111111', '1100011', '1100000', '1100000', '1100011', '1111111', '0111110'],
  };
  const WORD = 'RENACER', S = 3, STEP = 7 * S + 3, TOP = 9, LW = WORD.length * STEP - 3, LH = 8 * S;
  // oxidada y restaurada: [brillo, cara, sombra, canto]
  const OLD = [0xe8a468, 0xc07040, 0x8c4a30, 0x4c2a28], NEW = [0xffffff, 0xfff0c0, 0xf8c458, 0xb06c28];
  // una rama con dos hojas sobre la letra
  const sprout = (p, x, y, big) => {
    const h = big ? 6 : 4; p.rect(x - 0.5, y - h, 1, h, 0x2c7c44);
    for (const d of [-1, 1]) { const cx = x + d * 2.4, cy = y - h + (d < 0 ? 0.5 : 2); p.ball(cx, cy, 2.3, 1.4, d < 0 ? 0x74d070 : 0x4cb060, 0, 0x1f5c3c); p.rect(cx - 1, cy - 0.5, 1.5, 0.5, 0xc0f0a0); }
  };
  let logoKey = '';
  // look: cuánto ha renacido la ciudad, de 0 a 1. La primera letra ya está restaurada al empezar
  R.drawLogo = function (cv, look) {
    const fixed = Math.max(1, Math.min(7, 1 + Math.floor(look * 6.01))), key = String(fixed); if (key === logoKey && cv.width > 300) return; logoKey = key;
    const p = new Px(LW + 6, TOP + LH + 20), x0 = 3, rnd = R.rng(11);
    [...WORD].forEach((ch, i) => {
      const g = L[ch], x = x0 + i * STEP, ok = i < fixed, C = ok ? NEW : OLD, y0 = TOP;
      const has = (a, b) => { const c = Math.floor((a - x) / S), r = Math.floor((b - y0) / S); return c >= 0 && r >= 0 && c < 7 && r < 8 && g[r][c] === '1'; };
      // a las oxidadas les faltan trozos
      const bites = ok ? [] : Array.from({ length: 3 }, (_, k) => [x + (k ? rnd() * 7 * S : (i % 2) * 7 * S), y0 + rnd() * LH, 0.9 + rnd() * 1.4]);
      const on = (a, b) => has(a, b) && !bites.some(([u, v, r]) => Math.hypot(a - u, b - v) < r);
      p.draw(x - 2, y0 - 2, x + 7 * S + 2, y0 + LH + 5, (a, b) => { for (let d = 0; d <= 3; d += 0.5) if (has(a, b - d)) return true; return has(a - 1, b) || has(a + 1, b) || has(a, b + 1) || has(a - 1, b - 3) || has(a + 1, b - 3) || has(a, b - 4); }, INK);
      p.draw(x, y0, x + 7 * S, y0 + LH + 3, (a, b) => { for (let d = 0.5; d <= 2.5; d += 0.5) if (has(a, b - d)) return true; return false; }, C[3]);
      p.draw(x, y0, x + 7 * S, y0 + LH, on, (a, b) => {
        if (!has(a, b - 0.6)) return C[0];
        if (!ok && R.art.noise(a, b, 2.2, 31 + i) > 0.62) return C[2];
        const v = (b - y0) / LH; return v < 0.45 ? C[1] : v < 0.72 ? mix(C[1], C[2], 0.45) : C[2];
      });
      for (const [u, v, r] of bites) p.draw(u - r, v - r, u + r, v + r, (a, b) => has(a, b) && Math.hypot(a - u, b - v) < r, mix(C[3], INK, 0.45));
      if (ok) sprout(p, x + [5, 12, 17, 10, 14, 6, 9][i], y0 + 0.5, i % 3 === 0);
    });
    paint(cv, p);
    const c = cv.getContext('2d'); c.save(); c.scale(R.PX, R.PX);
    // la M de la fuente pequeña parece una H: aquí va una más ancha
    const q = 1.5, y = TOP + LH + 8, M = ['10001', '11011', '10101', '10001', '10001'], x = Math.round((LW + 6) / 2 - 61);
    const dark = '#1c2438', edge = [[-1, 0], [1, 0], [0, -1], [0, 1], [q, q], [q + 1, q], [q, q + 1]];
    for (const pass of [dark, '#ffe08a']) { let u = x; for (const t of ['LLUVIA DE ', 'M', 'ETEORITOS']) {
      for (const [dx, dy] of pass === dark ? edge : [[0, 0]]) {
        if (t !== 'M') { R.drawText(c, t, u + dx, y + dy, pass, 'left', q, null); continue; }
        c.fillStyle = pass; M.forEach((l, j) => [...l].forEach((v, i) => { if (v === '1') c.fillRect(u + dx + i * q, y + dy + j * q, q, q); }));
      }
      u += t === 'M' ? 6 * q : t.length * 4 * q;
    } }
    c.restore();
  };

  // ---------- iconos: 18 × 18 píxeles lógicos ----------
  const O = 0x2a3142, ICON = {
    ciudad(p) {
      p.plate(2, 7, 6, 9, [0x5c9cc8, 0x8cc8e8, 0xb4e0f4], 0, O, 0); p.plate(8, 3, 8, 13, [0xe0a070, 0xf4c898, 0xfce4c0], 0, O, 0);
      for (const y of [9, 12]) p.rect(4, y, 2, 1.5, 0x2c5c84);
      for (const y of [5, 8, 11]) for (const x of [9.5, 12.5]) p.rect(x, y, 2, 1.5, y === 8 ? 0xffe068 : 0x4c7ca4);
      p.rect(11, 13.5, 2, 2.5, 0x8c5838); p.ball(3.5, 14.8, 2.4, 2, 0x58b860, 0, O); p.rect(1, 16, 16, 1, O);
    },
    taller(p) {
      p.shape(3, 9, 16, 16, (x, y) => (y < 12 ? x > 2 + (y - 9) * 0.9 && x < 16 : y < 14 ? x > 7 && x < 13 : x > 5 && x < 15) && y < 16, (x, y) => (y < 10 ? 0xc8d4e4 : y < 12 ? 0x8ca0bc : 0x687c9c), O);
      p.draw(6, 1, 16, 9, (x, y) => Math.abs((y - 8) + (x - 7) * 0.72) < 0.9 && x > 7 && x < 13, 0xb07840);
      p.shape(10, 1, 16, 6, (x, y) => Math.abs(x - 12.8 + (y - 3.4) * -0.72) < 1.6 && Math.abs((y - 3.4) * 1 + (x - 12.8) * 0.72) < 3, 0xf0a848, O);
      for (const [x, y] of [[4, 5], [6, 3], [3, 7.5]]) p.rect(x, y, 1, 1, 0xffd24d);
    },
    historia(p) {
      for (const d of [-1, 1]) p.shape(1, 3, 17, 15, (x, y) => { const u = (x - 9) * d; return u >= 0 && u < 7.5 && y > 3.6 + Math.abs(u - 4) * 0.22 - 0.4 && y < 14.2 - Math.abs(4 - u) * 0.16; }, (x) => ((x - 9) * d < 1 ? 0xe4d0a4 : 0xfff6dc), O);
      for (const y of [6, 8, 10]) { p.rect(3.5, y, 4, 0.5, 0x94886c); if (y > 6) p.rect(10.5, y, 4, 0.5, 0x94886c); }
      p.ball(12.5, 6.3, 1.5, 1.5, 0xf08848, 0); p.shape(8, 3, 10, 16, (x, y) => Math.abs(x - 9) < 0.5 && y > 4 && y < 14.5, 0xc08858);
      p.draw(4.5, 12, 6.5, 17, (x, y) => x > 4.5 && x < 6.5 && y < 16.8 - Math.abs(x - 5.5) * -1.2 - 1, 0xe0503c);
    },
    logros(p) {
      const star = (r) => (x, y) => { const a = Math.atan2(x - 9, -(y - 9.2)), d = Math.hypot(x - 9, y - 9.2), q = ((a / (Math.PI * 2)) * 5 + 10) % 1, k = Math.abs(q - 0.5) * 2; return d < r * (0.5 + 0.5 * k ** 1.5); };
      p.shape(0, 0, 18, 18, star(8), (x, y) => (y + x * 0.5 < 11 ? 0xffe98c : y < 11 ? 0xffc83c : 0xe89c28), O);
    },
    ajustes(p) {
      const gear = (x, y) => { const a = Math.atan2(y - 9, x - 9), d = Math.hypot(x - 9, y - 9); return d > 2.6 && d < (Math.cos(a * 8) > 0.05 ? 7.6 : 5.7); };
      p.shape(0, 0, 18, 18, gear, (x, y) => (x + y < 14 ? 0xd8e4f0 : x + y < 21 ? 0xa8bcd0 : 0x7890ac), O);
    },
  };
  R.drawIcon = (cv, name) => { const p = new Px(18, 18); ICON[name](p); paint(cv, p); };
})();
