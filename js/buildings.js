// Dibujo de la CIUDAD: edificios isométricos, su suelo y sus habitantes.
// Todo nace cubierto de polvo, roto y tapiado, y se limpia con el aspecto del mundo.
(function () {
  const R = (window.R = window.R || {});
  const { Px, key, step, noise, mix, hex, clamp } = R.art;

  const SW = 28, SH = 40, CX = SW / 2, BY = SH - 2;

  // Prisma isométrico. (cx, by) es la esquina de delante, A lo que ocupa hacia la izquierda,
  // B hacia la derecha y h la altura. Cada cara recibe sus propias coordenadas:
  // izquierda y derecha (distancia a la esquina, altura); techo (a, b).
  function prism(p, cx, by, A, B, h, left, right, top) {
    const y0 = by - h - (A + B) / 2;
    p.draw(cx - A, y0, cx, by, (x, y) => { const v = by - (cx - x) / 2 - y; return x < cx && x >= cx - A && v >= 0 && v < h; },
      typeof left === 'function' ? (x, y, b) => left(cx - x, by - (cx - x) / 2 - y, b) : left);
    p.draw(cx, y0, cx + B, by, (x, y) => { const v = by - (x - cx) / 2 - y; return x >= cx && x < cx + B && v >= 0 && v < h; },
      typeof right === 'function' ? (x, y, b) => right(x - cx, by - (x - cx) / 2 - y, b) : right);
    if (top !== undefined) plane(p, cx, by - h, A, B, top);
  }
  function plane(p, cx, by, A, B, col) {
    const at = (x, y) => { const s = 2 * (by - y), d = x - cx; return [(s - d) / 2, (s + d) / 2]; };
    p.draw(cx - A, by - (A + B) / 2, cx + B, by, (x, y) => { const [a, b] = at(x, y); return a >= 0 && a < A && b >= 0 && b < B; },
      typeof col === 'function' ? (x, y, d) => { const [a, b] = at(x, y); return col(a, b, d); } : col);
  }
  // cilindro de pie: (x, y) es el centro de la base; shape(v) cambia el radio con la altura
  function tube(p, x, y, r, h, C, k, shape = () => 1, top = C[C.length - 1]) {
    p.draw(x - r * 1.4, y - h - r, x + r * 1.4, y + r, (a, b) => {
      const v = clamp((y - b) / h), q = r * shape(v), e = (a - x) / q;
      return Math.abs(e) <= 1 && b <= y + (q / 2) * Math.sqrt(1 - e * e) && b >= y - h;
    }, (a, b, d) => { const q = r * shape(clamp((y - b) / h)); return step(0.68 - ((a - x) / q) * 0.42 + 0.12 * Math.sin(((a - x) / q) * 5), C, k, d); });
    p.ball(x, y - h, r * shape(1), (r * shape(1)) / 2, top, 0);
  }

  const over = (base, ...parts) => (u, v, b) => { for (const f of parts) { const c = f(u, v, b); if (c >= 0) return c; } return base(u, v, b); };



  // ---------- estilo claro: lo que comparten los edificios ya redibujados ----------
  // Sin tramado. Los colores nacen cubiertos de polvo y se limpian con el aspecto; las ventanas pasan de tapiadas a cristal.
  const INK = 0x2a3142, HUE = { casa: 0xffc83c, trabajo: 0xff8a4c, vida: 0x44cc84, barrio: 0xa87cf0 };
  const GL = [0x2c7088, 0x4898b4, 0x74c4d4, 0xb4ecf0], WARM = [0xffd880, 0xfff0b8];
  // paredes: [luz, sombra, remate]
  const SKIN = { crema: [0xf2ead8, 0xcfc6b8, 0xfffaf0], naranja: [0xe8a868, 0xbc7c4c, 0xf8cc94], lila: [0xc09cdc, 0x9470b8, 0xe0c4f0], gris: [0xe0e6ec, 0xacb8c6, 0xfafcfd], arena: [0xe8c894, 0xbc9a6e, 0xf8dfb4], teja: [0xe08870, 0xb06050, 0xf4ac94], cielo: [0xb4d4ec, 0x84a8c8, 0xdcf0fc], menta: [0xb4e0cc, 0x80b4a0, 0xdcf8ec] };
  const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const dust = (c, t) => mix(mix(c, 0x94745a, 0.56), c, ease(t * 1.15));
  const tones = (l, t) => l.map((c) => dust(c, t));
  // muro liso con desconchones mientras hay ruina
  const plain = (c, t, seed = 0) => { const old = mix(c, 0x4c3428, 0.34), pale = mix(c, 0xe0c8a4, 0.3); return (u, v) => { if (t > 0.6) return c; const n = noise(u + seed * 7, v + 30, 2.4, 41); return n > 0.68 + t * 0.4 ? old : n < 0.24 - t * 0.3 ? pale : c; }; };
  // cristal de una ventana: (a, b) dentro de ella y su tamaño; id decide si hay luz y si sigue tapiada
  let light = 0; // la energía de lo que se está dibujando (city.light): 1, ventanas encendidas; 2, apagadas
  function pane(a, b, w, h, id, t, dark) {
    if (light) return light === 2 ? (b > h * 0.55 ? 0x2c3448 : 0x1c2234) : b > h * 0.5 ? WARM[1] : WARM[0];
    const n = (Math.sin(id * 12.9898) * 43758.5453) % 1, q = Math.abs(n);
    if (q > 0.25 + t * 1.6) return Math.floor(b * 1.4) % 2 ? 0x6c4c38 : 0x543a2c; // tablas
    if (q * 10 % 1 > 0.62) return tint(b > h * 0.5 ? WARM[1] : WARM[0], t);
    return tint((a + b) % 4.4 > 3.2 ? GL[3] : b > h * 0.55 ? (dark ? GL[1] : GL[2]) : dark ? GL[0] : GL[1], t);
  }
  const tint = (c, t) => mix(mix(c, 0x6c5c50, 0.38), c, ease(t * 1.4));
  // ventana suelta con su marco, o -1
  const glass = (u, v, u0, v0, w, h, frame, id, t, dark) => { const a = u - u0, b = v - v0; return a < -0.5 || b < -0.5 || a >= w + 0.5 || b >= h + 0.5 ? -1 : a < 0 || b < 0 || a >= w || b >= h ? frame : pane(a, b, w, h, id, t, dark); };
  // toldo a rayas del color de la función
  const awning = (u, v, u0, u1, v0, col, dark) => (u < u0 || u >= u1 || v < v0 || v >= v0 + 2.2 ? -1 : v < v0 + 0.5 && Math.floor((u - u0) * 2) % 3 === 2 ? -1 : Math.floor((u - u0) / 1.25) % 2 ? (dark ? 0xdcd4c8 : 0xfff8ec) : dark ? mix(col, INK, 0.2) : col);
  // la peana: acera clara y, si ya hay verde, césped
  const base = (p, t, s, grass = true) => {
    const P = tones([0xb0b6bc, 0xc6cacc, 0xe6e8e6], t), G = tones([0x5cb058, 0x74c464], t);
    prism(p, CX, BY, s, s, 1.5, (u, v) => (v > 1 ? P[2] : P[1]), (u, v) => (v > 1 ? P[1] : P[0]), (a, b) => (grass && t > 0.45 && a > 0.8 && b > 0.8 ? G[noise(a, b, 1.5, 5) > 0.5 ? 1 : 0] : P[2]));
  };
  // en el tejado: (a, b) es el punto desde la esquina de delante, z la altura
  const on = (by, h, a, b) => [CX - a + b, by - h - (a + b) / 2];
  const bush = (p, x, y, r, t, bloom) => { if (t < 0.4) return p.ball(x, y - r * 0.4, r, r * 0.7, 0x7c6444, 0); p.ball(x, y - r * 0.6, r, r * 0.85, [0x2f7c44, 0x4ca854, 0x78cc68], 0); if (bloom) p.rect(R.snap(x - 0.5), R.snap(y - r), 1, 1, bloom); };
  // árbol seco: tronco y tres ramas torcidas
  const dry = (p, x, y, h) => { const C = 0x6c4c38, arm = (a, b, dx, dy) => { for (let i = 0; i <= 8; i++) p.rect(R.snap(a + (dx * i) / 8), R.snap(b + (dy * i) / 8), 0.75, 0.75, C); }; p.rect(x - 0.5, y - h, 1, h, C); arm(x - 0.5, y - h * 0.55, -h * 0.4, -h * 0.4); arm(x, y - h * 0.7, h * 0.36, -h * 0.5); arm(x - 0.25, y - h, -h * 0.14, -h * 0.25); };
  // placas solares echadas sobre la azotea
  const solar = (p, by, h, a, b, A, B, t) => { const [x, y] = on(by, h, a, b), C = tones([0x34589c, 0x5c8cd0, 0xa8c8ec, 0xffffff], t); plane(p, x, y - 0.8, A, B, (u, v) => (u < 0.4 || v < 0.4 ? C[3] : u % 2.2 < 0.4 || v % 2.2 < 0.4 ? C[2] : (u + v) % 5 < 1.4 ? C[1] : C[0])); };

  // metal limpio, de sombra a luz, y nave de máquinas: zócalo, franja del color de su función y muro liso
  const METAL = [0x8494a8, 0xb4c0cc, 0xdce4ea, 0xfafcfd];
  const hull = (p, t, by, s, h, skin, kind, parts = [], partsR = []) => {
    const W = tones(SKIN[skin], t), K = dust(HUE[kind], t), L = plain(W[0], t), D = plain(W[1], t, 4);
    const f = (wall, c, dark) => (u, v, b) => (v < 0.7 ? mix(c, INK, 0.25) : v > h - 0.7 ? (dark ? W[0] : W[2]) : v > h - 2.4 && v < h - 1.2 ? (dark ? mix(K, INK, 0.2) : K) : wall(u, v, b));
    prism(p, CX, by, s, s, h, over(f(L, W[0], false), ...parts), over(f(D, W[1], true), ...partsR), (a, b) => (a < 0.8 || b < 0.8 || a > s - 0.8 || b > s - 0.8 ? W[2] : a < 1.6 || b < 1.6 ? mix(W[1], INK, 0.2) : mix(W[0], 0x9aa4ac, 0.35)));
    return W;
  };
  // aro alrededor de un cilindro con centro de base en (x, y)
  const hoop = (p, x, y, r, v, w, col) => p.draw(x - r - 1, y - v - 2, x + r + 1, y - v + r, (a, b) => { const e = (a - x) / (r + 0.3); return Math.abs(e) <= 1 && Math.abs(b - (y - v + (r / 2) * Math.sqrt(1 - e * e))) < w; }, col);
  // chimenea corta, con boca oscura y aro del color de la función
  const stack = (p, x, y, r, h, t, kind) => { tube(p, x, y, r, h, tones(METAL, t), 0, () => 1, dust(0x3c4458, t)); hoop(p, x, y, r, h - 1.6, 0.6, dust(HUE[kind], t)); };
  // depósito de cristal con líquido y tapa de metal
  const tank = (p, x, y, r, h, C, t) => { const M = tones(METAL, t), L = tones(C, t); tube(p, x, y, r, h, L, 0, () => 1, M[3]); p.draw(x - r, y - h, x + r, y, (a, b) => Math.abs(a - x + r * 0.5) < 0.5 && b > y - h + 1.5 + r / 3 && b < y - 1, mix(L[L.length - 1], 0xffffff, 0.6)); hoop(p, x, y, r, 0.4, 0.6, M[2]); hoop(p, x, y, r, h, 0.6, M[2]); };
  const WATER = [0x2c78a8, 0x44a4d0, 0x74cce8, 0xc4f0fa];

  // ---------- edificios ----------
  const DRAW = {
    // skin: de 0 a 3, los colores de la casa; con 10 más, los artistas le han pintado un mural
    vivienda(p, t, skin) {
      const s = 10.5, h = 11.5, by = BY - 2, painted = skin >= 10, [W0, F0] = [[SKIN.crema, [0xb84038, 0xd85848, 0xec7860, 0xffa890]], [SKIN.cielo, [0x3c5c98, 0x5078b8, 0x6c98d4, 0xa4c8f0]], [SKIN.arena, [0x2c7c74, 0x3c9c90, 0x5cbcac, 0x98e4d4]], [SKIN.menta, [0xb8642c, 0xdc8440, 0xf0a058, 0xffc88c]]][(skin % 10 || 0) % 4];
      const W = tones(W0, t), F = tones(F0, t), frame = dust(0xffffff, t), K = dust(HUE.casa, t), L = plain(W[0], t), D = plain(W[1], t, 3), kk = 1.05, roofTop = (b) => h + kk * Math.min(b, s - b), wood = tones([0x3c6c84, 0x7cc4d4], t);
      // mural: olas y soles en la franja entre plantas, flores a los lados
      const mural = (u, v) => { if (v > 5.4 && v < 7.4) { const w = v - 6.3 - 0.6 * Math.sin(u * 1.5); return Math.abs(v - 6.4) < 0.45 && u % 4.2 > 1.7 && u % 4.2 < 2.6 ? 0xffd24d : w < -0.3 ? 0x3cb8e0 : w < 0.35 ? 0xfff4e0 : 0xff78ac; } return -1; };
      base(p, t, 12);
      // la cara derecha acaba en el triángulo del tejado
      p.draw(CX, by - h - s, CX + s, by, (x, y) => { const u = x - CX, v = by - u / 2 - y; return u >= 0 && u < s && v >= 0 && v < roofTop(u); }, (x, y) => {
        const u = x - CX, v = by - u / 2 - y, q = Math.hypot(u - s / 2, v - h - 1.6);
        if (q < 1.6) return q > 1.1 ? frame : tint(WARM[1], t);
        const a = awning(u, v, 0.8, 5.8, 5.9, K, true); if (a >= 0) return a;
        if (u > 1.6 && u < 5 && v < 5.6) return u < 2.1 || u > 4.5 || v > 5.1 ? frame : u > 3.9 && Math.abs(v - 2.6) < 0.4 ? WARM[1] : v > 3 ? wood[1] : wood[0];
        for (const [i, a0, b0, w] of [[3, 6.6, 1.8, 2.8], [4, 2.1, 8.9, 2.4], [5, 6.6, 8.9, 2.4]]) { const c = glass(u, v, a0, b0, w, i === 3 ? 3.4 : 2.4, frame, i + skin * 7, t, true); if (c >= 0) return c; }
        return v < 0.6 ? mix(W[1], INK, 0.2) : D(u, v);
      });
      prism(p, CX, by, s, 0, h, (u, v) => {
        const m = painted ? mural(u, v) : -1; if (m >= 0) return dust(m, t);
        if (t > 0.45 && v > 1.1 && v < 2 && u > 0.9 && u < 9.7) return [0x4ca854, 0xff8cb0, 0x78cc68, 0xffd24d][Math.floor(u * 1.7) % 4];
        for (const [i, a, b, w, g] of [[0, 1.2, 2.4, 3.4, 2.8], [1, 6, 2.4, 3.4, 2.8], [2, 1.4, 7.6, 3, 2.5], [6, 6.2, 7.6, 3, 2.5]]) { const c = glass(u, v, a, b, w, g, frame, i + skin * 7, t); if (c >= 0) return c; }
        return v < 0.6 ? W[1] : L(u, v);
      }, 0);
      // tejado: la vertiente de la izquierda, con hileras y una placa solar
      const ry = by - h + 0.6, at = (x, y) => { const d = x - CX, b = (ry - y + d / 2) / (1 + kk); return [b - d, b]; };
      const pan = tones([0x34589c, 0x5c8cd0, 0xa8c8ec], t);
      p.draw(CX - s - 1, ry - s * 1.7, CX + s, ry + 2, (x, y) => { const [a, b] = at(x, y); return b >= -0.6 && b < s / 2 && a >= -1 && a < s + 1; }, (x, y) => {
        const [a, b] = at(x, y);
        if (b > s / 2 - 0.5) return F[3];
        if (t > 0.55 && a > 2 && a < 8.4 && b > 1.2 && b < 4.2) return a < 2.4 || a > 8 || b < 1.5 || b > 3.9 || (a - 2) % 2 < 0.35 || Math.abs(b - 2.7) < 0.15 ? pan[2] : (a + b * 2) % 5 < 1.4 ? pan[1] : pan[0];
        if (t < 0.5 && noise(a + 20, b * 2, 2.2, 9) > 0.62 + t * 0.4) return 0x4c342c; // agujeros
        return b < 0 ? F[0] : (b + 0.1) % 1.2 < 0.3 ? F[1] : F[2];
      });
      p.draw(CX - 1, by - h - s * 1.3, CX + s + 1.5, by, (x, y) => { const u = x - CX, v = by - u / 2 - y; return u >= -0.6 && u < s + 0.8 && Math.abs(v - roofTop(clamp(u, -1, s + 1)) - 0.3) < 0.75; }, F[1]);
      prism(p, CX - 1.5, by - h - 6, 1.8, 1.8, 4, W[0], W[1], frame);
      bush(p, CX + 9.4, by - 2.6, 1.9, t, 0xff8cb0); bush(p, CX - 9.8, by - 3, 1.6, t);
    },

    planta(p, t) {
      const by = BY - 2, M = tones(METAL, t), K = dust(HUE.vida, t), glow = key(t, '#a8745c', '#90d8b0', '#7cf0c0'), leaf = t > 0.45;
      base(p, t, 12.5, false);
      hull(p, t, by, 11.5, 5, 'gris', 'vida', [(u, v) => (v < 2.4 ? glass(u, v, 6.6, 0.9, 3.4, 1.4, M[3], 1, t) : -1)], [(u, v) => (v < 2.4 ? glass(u, v, 2, 0.9, 3.4, 1.4, M[3], 2, t, true) : -1)]);
      // torre de aire: cintura estrecha, dos aros y la boca encendida
      const x = CX - 3.6, y = by - 11, wide = (v) => 1 - 0.8 * v + 0.66 * v * v;
      tube(p, x, y, 5.4, 15, M, 0, wide, M[1]);
      p.ball(x, y - 15, 3.9, 1.7, dust(0x3c4c60, t), 0); p.ball(x, y - 15, 2.9, 1.1, glow, 0);
      for (const [v, c] of [[3, K], [12.6, K]]) { const r = 5.4 * wide(v / 15); hoop(p, x, y, r, v, 0.75, c); }
      // depósito de cristal donde se junta el aire bueno
      tank(p, CX + 5.6, by - 6.6, 3.1, 8, [0x3c9c7c, 0x5cc49c, 0x94e4c0, 0xd4f8e8], t);
      p.ball(CX + 5.6, by - 15, 1.2, 0.9, K, 0);
      p.rect(CX - 0.5, by - 9, 3.5, 1, M[3]); p.rect(CX - 0.5, by - 8, 3.5, 0.5, M[0]);
      bush(p, ...on(by, 5, 2, 9.6), 1.4, t, leaf ? 0xff8cb0 : 0); bush(p, ...on(by, 5, 2, 2), 1.3, t);
    },

    // máquinas de la fábrica: el nivel (1 a 3) les suma cuerpo y chimeneas
    prensa(p, t, lv) {
      const n = lv || 1, by = BY - 2, h = 4 + n, M = tones(METAL, t), K = tones([0xc86830, 0xff8a4c, 0xffb488], t), y = by - h, stone = tones([0x988c80, 0xb8aca0, 0xdcd4c8], t);
      base(p, t, 12.5, false);
      hull(p, t, by, 11, h, 'arena', 'trabajo', [(u, v) => (v < h - 2.6 ? glass(u, v, 1.6, 1, 2.6, h - 4.2, M[3], 3, t) : -1)], [(u, v) => (v < h - 2.6 && u > 5 && u < 9 ? (u < 5.5 || u > 8.5 ? M[3] : Math.floor(v * 2) % 2 ? stone[0] : stone[1]) : -1)]);
      // cuatro guías, el bloque recién hecho y la maza
      for (const [x, d] of [[0, 9.5], [-8, 5.5], [8, 5.5]]) prism(p, CX + x, y - d + 1, 1, 1, 11.5, M[2], M[0], M[3]);
      prism(p, CX, y - 2.6, 4, 4, 2.6, stone[1], stone[0], stone[2]);
      prism(p, CX, y - 7.4, 3, 3, 3.6, M[2], M[0], M[3]);
      prism(p, CX, y - 9.8, 9.5, 9.5, 3, (u, v) => (v < 1 ? K[0] : Math.floor((u + v) / 1.6) % 4 ? K[1] : M[3]), (u, v) => (v < 1 ? mix(K[0], INK, 0.2) : Math.floor((u + v) / 1.6) % 4 ? K[0] : M[2]), (a, b) => (a < 0.8 || b < 0.8 || a > 8.7 || b > 8.7 ? K[2] : K[1]));
      prism(p, CX, y - 1.5, 1, 1, 11.4, M[3], M[1], M[3]);
      if (n > 1) prism(p, CX - 3, y - 15.2, 3, 3, 2.6, M[2], M[0], M[3]);
      if (n > 2) prism(p, CX + 4, y - 15.6, 3, 3, 4, (u, v) => (v > 1.4 && v < 2.6 ? K[1] : M[2]), (u, v) => (v > 1.4 && v < 2.6 ? K[0] : M[0]), M[3]);
    },
    horno(p, t, lv) {
      const n = lv || 1, by = BY - 2, h = 9 + n, M = tones(METAL, t), hot = tones([0xf0682c, 0xffa83c, 0xffe48c], t);
      const mouth = (u, v) => { const q = Math.hypot((u - 5.5) / 3.3, Math.max(0, v - 2.8) / 2.8); return q > 1.28 || v < 0.7 ? -1 : q > 1 ? M[3] : v > 4 ? hot[0] : v > 2.2 ? hot[1] : hot[2]; };
      base(p, t, 12.5, false);
      hull(p, t, by, 11, h, 'teja', 'trabajo', [mouth], [(u, v) => glass(u, v, 1.6, 2, 3, 3.4, M[3], 3, t, true), (u, v) => glass(u, v, 6.4, 2, 3, 3.4, M[3], 8, t, true)]);
      for (let i = n - 1; i >= 0; i--) stack(p, CX - 4 + i * 4, by - h - 5.6 + (i === 1 ? -2.4 : 0), 2, 9 + (i === 1 ? 1 : 0), t, 'trabajo');
      if (n < 3) { const [x, y] = on(by, h, 2, 7); prism(p, x, y, 2.6, 2.6, 2.4, M[2], M[0], M[3]); }
    },
    fusor(p, t, lv) {
      const n = lv || 1, by = BY - 2, M = tones(METAL, t), K = dust(HUE.vida, t), ice = tones([0x8cd0ec, 0xc4ecf8, 0xf4fdff], t), big = 5 + n * 0.5, H = 10 + n * 1.5;
      base(p, t, 12.5, false);
      hull(p, t, by, 11, 4, 'cielo', 'vida');
      if (n > 2) tank(p, CX - 7, by - 9.5, 2.6, 11, WATER, t);
      tank(p, CX - 1, by - 10, big, H, WATER, t);
      hoop(p, CX - 1, by - 10, big, H * 0.5, 0.6, K);
      // hielo a medio derretir en la boca
      for (const [x, y, r] of [[-2.6, -0.8, 1.8], [1, -1, 1.6], [-0.6, 0.4, 1.7]]) prism(p, CX - 1 + x, by - 10 - H + y + 0.8, r, r, r, ice[1], ice[0], ice[2]);
      if (n > 1) tank(p, CX + 7.2, by - 6.6, 2, 8, [0x3c9c7c, 0x5cc49c, 0x94e4c0, 0xd4f8e8], t);
      p.rect(CX + 3, by - 7, 3, 1, M[3]); p.rect(CX + 3, by - 6, 3, 0.5, M[0]);
    },
    hormigonera(p, t, lv) {
      const n = lv || 1, by = BY - 2, M = tones(METAL, t), O = tones([0xc86830, 0xf08444, 0xffa468, 0xffcca4], t), r = 5.8 + n * 0.7, y = by - 13.5, white = dust(0xfff8ec, t);
      base(p, t, 12.5, false);
      hull(p, t, by, 11, 4, 'arena', 'trabajo');
      if (n > 1) { prism(p, CX - 7, by - 9.5, 2.5, 2.5, 11, (u, v) => (v > 8 && v < 9.2 ? O[2] : M[2]), (u, v) => (v > 8 && v < 9.2 ? O[1] : M[0]), M[3]); }
      if (n > 2) stack(p, CX + 8, by - 9.5, 1.7, 12, t, 'trabajo');
      for (const x of [-r * 0.8, r * 0.8]) prism(p, CX + x, by - 6, 1.3, 1.3, 7, M[2], M[0], M[3]);
      p.ball(CX, y, r, r * 0.85, O, 0);
      p.draw(CX - r, y - r, CX + r, y + r, (x, q) => { const e = (x - CX) / r, f = (q - y) / (r * 0.85); return e * e + f * f < 0.92 && Math.abs(((x - CX) + (q - y) * 0.7 + 40) % 5 - 1) < 0.8; }, white);
      p.ball(CX + r * 0.5, y - r * 0.5, 3, 2.5, M[3], 0); p.ball(CX + r * 0.5, y - r * 0.5, 2.1, 1.7, dust(0x3c4458, t), 0);
      // sacos en la acera
      prism(p, CX + 2.6, by - 4.4 + 1, 2, 2, 1.6, white, M[1], white);
    },
    electro(p, t, lv) {
      const n = lv || 1, by = BY - 2, M = tones(METAL, t), K = dust(HUE.vida, t), E = [0x2c98a0, 0x48c0c0, 0x84e4dc, 0xd4faf4], bolt = key(t, '#c8904c', '#f0c458', '#ffd84c');
      base(p, t, 12.5, false);
      hull(p, t, by, 11, 5, 'menta', 'vida', [(u, v) => (v > 0.9 && v < 2.3 && u > 1 && u < 10 ? (u % 2.2 < 1.4 ? tint(GL[2], t) : M[3]) : -1)], [(u, v) => (v > 0.9 && v < 2.3 && u > 1 && u < 10 ? (u % 2.2 < 1.4 ? tint(GL[1], t) : M[2]) : -1)]);
      const spots = [[-5, -10.4], [5, -10.4], [0, -13.4], [0, -7.6]].slice(0, n + 1).sort((a, b) => a[1] - b[1]);
      for (const [x, y] of spots) {
        tank(p, CX + x, by + y, 2.8, 10.5, E, t);
        for (const v of [4, 7]) hoop(p, CX + x, by + y, 2.8, v, 0.4, K);
        p.rect(R.snap(CX + x - 0.5), by + y - 14, 1, 3.5, M[1]); p.ball(CX + x, by + y - 14.4, 1.4, 1.4, bolt, 0);
      }
    },

    huerto(p, t) {
      const by = BY - 1.5, s = 12, W = tones([0x9c6438, 0xc48850, 0xe4b478], t), E = tones([0x6c4830, 0x845c3c], t), V = tones([0x2f7c44, 0x4ca854, 0x78cc68], clamp(t * 1.3 + 0.15)), ripe = clamp(t * 1.4 + 0.2);
      const plank = (a, b) => (u, v) => (v > 2.4 ? W[2] : u % 6 < 0.5 || Math.abs(v - 1.2) < 0.25 ? b : a);
      prism(p, CX, by, s, s, 3, plank(W[1], W[0]), plank(W[0], mix(W[0], INK, 0.2)), W[2]);
      plane(p, CX, by - 3.4, s - 1, s - 1, (a) => (a % 3.6 < 1.4 ? E[0] : E[1]));
      // hileras: cuanto más limpio el mundo, más frondosas
      for (let i = 2; i >= 0; i--) for (let j = 3; j >= 0; j--) {
        const a = 2.2 + i * 3.6, b = 1.6 + j * 2.7, x = R.snap(CX - a + b), y = R.snap(by - 4 - (a + b) / 2), g = 1.2 + t * 0.9;
        if (t < 0.35 && (i * 3 + j) % 4 === 1) { p.rect(x - 0.5, y - 1.5, 0.5, 2, E[0]); continue; }
        if (i === 1) { p.rect(x - 0.5, y - 3 - g, 1, 3 + g, V[1]); p.rect(x - 1.5, y - 2 - g, 1, 1.5, V[2]); p.rect(x + 0.5, y - 3 - g, 1, 1.5, V[2]); p.rect(x - 0.5, y - 4 - g, 1, 1.5, dust(0xffd24d, ripe)); } // maíz
        else { p.ball(x, y - g * 0.7, g * 1.15, g, V, 0); p.rect(x + (j % 2 ? 0.5 : -1), y - g * 0.7, 1, 1, dust(i ? 0xff6a5c : 0xffa03c, ripe)); }
      }
      // cartelito verde: aquí hay vida
      p.rect(CX - 9.5, by - 9, 0.5, 4.5, W[0]); p.rect(CX - 11, by - 11.5, 3.5, 3, dust(HUE.vida, t)); p.rect(CX - 10, by - 10.5, 1.5, 1, dust(0xffffff, t));
    },

    // painted: qué recuerdo tiene pintado (js/murales.js); sin él, el robot y una niña de la mano
    mural(p, t, painted) {
      const A = 14, B = 3, h = 17.5, cx = CX + 5.5, by = BY - 3.6, M = tones(METAL, t), K = tones([0x8458cc, 0xa87cf0, 0xd0b4ff], t), W = tones([0x9c6438, 0xc48850], t);
      base(p, t, 12);
      const art = painted && R.muralAt(painted);
      const scene = (a, v) => {
        const u = A - a, w = h - v; // u: de izquierda a derecha; w: desde arriba
        if (u < 0.5 || u > A - 0.5 || v < 1 || w < 0.5) return 0xfffaf0;
        if (art) return art((u - 0.5) / (A - 1), (w - 0.5) / (h - 1.5));
        const ball = (x, y, r) => Math.hypot(u - x, v - y) < r;
        // el robot, flotando, con su antena
        if (u > 2.4 && u < 5.8 && v > 5.4 && v < 8.4) return v > 6 && v < 7.7 && u > 3 && u < 5.2 ? ((u > 3.4 && u < 3.9) || (u > 4.4 && u < 4.9) ? 0x74f0ff : 0x2c4468) : 0xe8eef4;
        if (u > 3.8 && u < 4.4 && v > 8 && v < 10) return 0xb4c0cc;
        if (u > 2.8 && u < 5.4 && v > 3 && v < 5.5) return 0xf08c44;
        if ((ball(3.4, 2.3, 0.6) || ball(4.8, 2.3, 0.6))) return 0x9cf0ff;
        if (u > 5.6 && u < 7 && Math.abs(v - 4.6) < 0.4) return 0xf2b48c; // de la mano
        if (u > 6.8 && u < 8.6 && v > 2.5) { if (v < 3.6) return 0x4c64a8; if (v < 5.2) return 0xff5a84; if (v < 6.6) return 0xf2b48c; if (v < 7.3) return 0x6c3c2c; }
        if (ball(10.6, 12.6, 2.1)) return 0xffe48c; if (ball(10.6, 12.6, 2.8)) return 0xffc850;
        const hill = 3.6 + 1.4 * Math.sin(u * 0.7 + 1), far = 7 + 1.6 * Math.sin(u * 0.5 + 3.4);
        if (v < hill) return 0x4ca854; if (v < far) return 0x8cd874;
        const arc = Math.hypot(u - 3, v - 7); if (arc > 4.4 && arc < 7.4) return [0xff7a84, 0xffd24d, 0x74dca4][Math.floor(arc - 4.4)];
        return w < 5 ? 0x74b8ec : 0xa8dcf8;
      };
      prism(p, cx, by, A, B, h, (a, v) => { const n = noise(a + 5, v + 9, 2.6, 41); return n > 0.62 + t * 0.6 ? M[1] : dust(scene(a, v), t * 1.1); }, (u, v) => (v < 0.7 ? mix(K[0], INK, 0.2) : K[0]), K[2]);
      // cornisa morada: es de los de barrio
      prism(p, cx, by - h, A, B, 1, K[1], K[0], K[2]);
      // escalera y botes de pintura
      p.draw(CX + 5, by - 14, CX + 12, by + 2, (x, y) => { const d = x - CX - 8.6 + (y - by) * 0.12; return y > by - 13 && y < by && (Math.abs(d + 1.3) < 0.35 || Math.abs(d - 1.3) < 0.35 || (Math.abs(d) < 1.3 && ((y - by) % 2 + 2) % 2 < 0.5)); }, W[1]);
      for (const [x, y, c] of [[-4.5, 1, 0xff78ac], [-2, 2, 0xffd24d], [0.6, 2.8, 0x5cc0ec]]) { p.rect(CX + x, by + y - 2, 2, 2, M[3]); p.rect(CX + x + 1.5, by + y - 2, 0.5, 2, M[1]); p.rect(CX + x, by + y - 2.5, 2, 0.5, dust(c, t)); }
    },

    cupula(p, t) {
      const y = BY - 7, r = 12.4, M = tones(METAL, t), K = dust(HUE.vida, t), G = tones([0x5cb058, 0x74c464], t), g = key(t, '#b8b8a0', '#a0dcd0', '#a8ecf4'), top = y - 2.5, H = 14, line = dust(0xffffff, t);
      tube(p, CX, y, 13, 2.5, M, 0, undefined, M[3]); hoop(p, CX, y, 13, 1.2, 0.6, K);
      // jardín de dentro
      p.ball(CX, y - 2.5, 11.6, 5.8, G[0], 0); p.draw(CX - 12, y - 9, CX + 12, y + 4, (a, b) => ((a - CX) / 11.6) ** 2 + ((b - y + 2.5) / 5.8) ** 2 <= 1 && noise(a, b * 2, 2.4, 4) > 0.55, G[1]);
      if (t > 0.35) { p.rect(CX + 2.5, y - 8, 1, 5, 0x7c5434); p.ball(CX + 1.6, y - 9, 2.6, 2.4, [0x2f7c44, 0x4ca854, 0x78cc68], 0); p.ball(CX + 4.4, y - 9.4, 2.8, 2.6, [0x2f7c44, 0x4ca854, 0x78cc68], 0); }
      else { p.rect(CX + 2.5, y - 9, 1, 6, 0x6c4c38); p.rect(CX + 3.5, y - 8, 2, 0.5, 0x6c4c38); p.rect(CX + 5, y - 9.5, 0.5, 1.5, 0x6c4c38); }
      bush(p, CX - 5, y - 2.4, 2, t, 0xff8cb0); bush(p, CX - 1.4, y - 0.4, 1.4, t, 0xffd24d); bush(p, CX + 7.4, y - 1.6, 1.5, t, 0xffffff);
      // cristal por gajos, con un brillo
      const cap = (a, b) => { const e = (a - CX) / r, q = Math.sqrt(Math.max(0, 1 - e * e)); return Math.abs(e) <= 1 && b >= top - H * q && b <= top + (r / 2) * q; };
      p.draw(CX - r, top - H, CX + r, top + 7, cap, g, 0.2);
      p.draw(CX - r, top - H, CX + r, top + 7, cap, (a, b) => {
        const e = (a - CX) / r, q = Math.sqrt(1 - e * e), v = clamp((top + 6 * q - b) / ((H + 6) * q + 0.01)), w = Math.sqrt(Math.max(0.02, 1 - (clamp((top + 2 - b) / (H + 2))) ** 2)), m = e / w;
        if (t < 0.45 && noise(a + 3, b, 2.6, 9) > 0.7) return 0x5c4c40; // cristales rotos
        return [-0.62, 0, 0.62].some((k) => Math.abs(m - k) < 0.045 / w) || Math.abs(v - 0.42) < 0.02 || Math.abs(v - 0.74) < 0.02 ? line : -1;
      }, 0.8);
      p.draw(CX - r, top - H, CX + r, top + 7, (a, b) => cap(a, b) && Math.hypot(a - CX - 1.5, (b - top) * 0.92 - 0.5) > 11.2 && a < CX - 3 && b < top - 2, 0xffffff, 0.6);
      p.ball(CX, top - H, 1.6, 1.1, K, 0);
    },

    estufa(p, t) {
      const by = BY - 2, M = tones(METAL, t), K = dust(HUE.vida, t), R3 = tones([0xb84c40, 0xe07058, 0xf49c80, 0xffc8b0], t), fire = [0xf0682c, 0xffb040, 0xfff0a8], dark = dust(0x3c3444, t);
      base(p, t, 12, false);
      for (const [x, y] of [[0, -9.4], [-8, -5.4], [8, -5.4]]) { p.rect(CX + x - 0.5, by + y - 4.5, 1, 5, M[0]); p.ball(CX + x, by + y - 5, 1.5, 1.5, fire[1], 0); p.ball(CX + x, by + y - 5, 0.8, 0.8, fire[2], 0); }
      tube(p, CX, by - 5.6, 7, 2.5, M, 0, () => 1, M[3]); hoop(p, CX, by - 5.6, 7, 1.2, 0.6, K);
      tube(p, CX, by - 8.4, 5.7, 11.4, R3, 0, (v) => 1 - 0.22 * v, R3[2]);
      // la boca, con fuego
      p.ball(CX, by - 11, 4.1, 4.7, M[3], 0); p.ball(CX, by - 11, 3.4, 4, dark, 0);
      p.draw(CX - 4, by - 16, CX + 4, by - 6, (x, y) => ((x - CX) / 3.4) ** 2 + ((y - by + 11) / 4) ** 2 < 1, (x, y) => { const h = by - 7.2 - y, a = Math.abs(x - CX); return h < 2.6 - a * 0.4 ? fire[2] : h < 4.6 - a * 1.1 + Math.sin(x * 3) * 0.6 ? fire[1] : h < 6.4 - a * 1.5 + Math.sin(x * 2.4 + 1) * 0.8 ? fire[0] : -1; });
      hoop(p, CX, by - 8.4, 4.6, 10.8, 0.6, M[2]);
      stack(p, CX, by - 19.4, 1.8, 6.4, t, 'vida');
    },

    escuela(p, t) {
      const by = BY - 2, s = 11, h = 9, W = tones(SKIN.crema, t), F = tones([0x7448b4, 0x9468d4, 0xb08cec, 0xd8c4ff], t), K = dust(HUE.barrio, t), frame = dust(0xffffff, t), L = plain(W[0], t), D = plain(W[1], t, 3), T = tones(SKIN.naranja, t);
      base(p, t, 12.5);
      const foot = (c) => (u, v) => (v < 0.7 ? mix(c, INK, 0.2) : -1);
      prism(p, CX, by, s, s, h, over(L, ...[1, 4.3, 7.6].map((a, i) => (u, v) => glass(u, v, a, 2.2, 2.4, 4, frame, i * 3 + 2, t)), foot(W[0])),
        over(D, (u, v) => awning(u, v, 0.6, 5.8, 5.6, K, true), (u, v) => (u > 1.2 && u < 5.2 && v < 5.6 ? (u < 1.7 || u > 4.7 || Math.abs(u - 3.2) < 0.26 ? frame : dust(v > 3 ? 0x7cc4d4 : 0x3c6c84, t)) : -1), (u, v) => glass(u, v, 7, 2.2, 2.6, 4, frame, 9, t, true), foot(W[1])), F[1]);
      // tejado a cuatro aguas
      for (let i = 0; i < 5; i += 0.5) plane(p, CX, by - h - i - i * 0.5, s + 0.8 - i * 1.6, s + 0.8 - i * 1.6, (a, b) => (t < 0.5 && noise(a + i, b + i * 2, 2.2, 9) > 0.66 + t * 0.4 ? 0x4c342c : b < a ? F[i % 1 ? 0 : 1] : F[i % 1 ? 1 : 2]));
      // torre con reloj y campana
      prism(p, CX, by - h - 5, 3.2, 3.2, 8, (u, v) => { const q = Math.hypot(u - 1.6, v - 4.4); return q < 1.5 ? (q > 1.1 ? dust(0x3c4458, t) : frame) : T[0]; }, (u, v) => (u > 0.8 && u < 2.5 && v > 2.4 && v < 5.8 ? (v < 4.4 ? dust(0xffd24d, t) : dust(0x3c4458, t)) : T[1]), F[2]);
      for (let i = 0; i < 3.5; i += 0.5) plane(p, CX, by - h - 13 - i * 1.4, 3.8 - i, 3.8 - i, (a, b) => (b < a ? F[1] : F[2]));
      p.rect(CX - 0.25, by - h - 22, 0.5, 4, dust(0x6c7888, t)); p.rect(CX + 0.25, by - h - 22, 3, 2, dust(0xff8a4c, t));
      bush(p, CX - 10, by - 2.8, 1.5, t, 0xffd24d);
    },

    bomberos(p, t) {
      const by = BY - 2, s = 11.5, h = 9.5, W = tones([0xe46c60, 0xb44c48, 0xf89484], t), K = dust(HUE.barrio, t), M = tones(METAL, t), frame = dust(0xffffff, t), L = plain(W[0], t), D = plain(W[1], t, 3), gold = dust(0xffd24d, t);
      base(p, t, 12.5, false);
      // portón con el camión asomado
      const door = (u, v) => (u > 1.4 && u < 10 && v < 6.6 ? (u < 2 || u > 9.4 || v > 6 ? frame : v > 4.8 ? (v % 0.8 < 0.3 ? M[0] : M[1]) : v < 0.8 ? dust(0x3c4458, t) : v < 1.8 ? (Math.abs(u - 3.7) < 0.7 || Math.abs(u - 7.7) < 0.7 ? gold : M[3]) : v < 3 ? W[0] : u > 3 && u < 8.4 && v < 4.4 ? tint(GL[2], t) : W[1]) : -1);
      const trim = (c, k) => (u, v) => (v < 0.7 ? mix(c, INK, 0.25) : v > h - 0.7 ? frame : v > h - 2.3 && v < h - 1.2 ? k : -1);
      prism(p, CX, by, s, s, h, over(L, door, trim(W[0], K)), over(D, ...[1.4, 4.7, 8].map((a, i) => (u, v) => glass(u, v, a, 2.4, 2.2, 3.4, frame, i * 4 + 3, t, true)), trim(W[1], mix(K, INK, 0.2))), (a, b) => (a < 0.8 || b < 0.8 || a > s - 0.8 || b > s - 0.8 ? frame : a < 1.6 || b < 1.6 ? M[0] : M[1]));
      // torre de mangueras y sirena
      const x = CX + 3.5, y = by - h - 6;
      prism(p, x, y, 3.4, 3.4, 10, over(L, (u, v) => glass(u, v, 0.7, 5.6, 2, 2.6, frame, 3, t)), over(D, (u, v) => (u > 1.2 && u < 2.2 && v > 1 && v < 8 ? gold : -1)), K);
      p.ball(x, y - 14, 1.7, 1.7, tones([0xc84048, 0xff6a60, 0xffc8bc], t), 0);
      const [cx, cy] = on(by, h, 2, 8.4); prism(p, cx, cy, 2, 2, 2, M[2], M[0], M[3]);
    },

    plaza(p, t) {
      const y = BY - 8.5, P = tones([0xb0b6bc, 0xc6cacc, 0xe6e8e6, 0xf8faf8], t), K = dust(HUE.barrio, t), A = tones([0x44a4d0, 0x74cce8, 0xc4f0fa], t), wet = t > 0.3;
      prism(p, CX, BY, 13, 13, 1.5, (u, v) => (v > 1 ? P[3] : P[1]), (u, v) => (v > 1 ? P[2] : P[0]), (a, b) => (Math.min(a, b, 13 - a, 13 - b) < 0.9 ? P[3] : Math.min(a, b, 13 - a, 13 - b) < 1.7 ? K : (Math.floor(a / 2.2) + Math.floor(b / 2.2)) % 2 ? P[3] : P[2]));
      const tree = (a, b) => { const x = CX - a + b, q = BY - 2 - (a + b) / 2; if (!wet) return dry(p, x, q, 6); p.rect(x - 0.5, q - 4, 1, 4, 0x7c5434); p.ball(x, q - 5.5, 2.6, 2.5, [0x2f7c44, 0x4ca854, 0x78cc68], 0); };
      tree(11, 11); tree(11, 2); tree(2, 11);
      tube(p, CX, y + 0.5, 7.2, 2, P, 0, undefined, P[3]); p.ball(CX, y - 1.5, 6, 2.9, wet ? A[0] : dust(0x8c9098, t), 0); if (wet) p.ball(CX, y - 1.1, 5.2, 2.2, A[1], 0);
      p.rect(CX - 1, y - 6, 2, 5, P[2]); p.rect(CX, y - 6, 1, 5, P[1]); p.ball(CX, y - 6, 3.4, 1.4, P[3], 0); if (!wet) return;
      p.ball(CX, y - 6.3, 2.8, 0.9, A[1], 0);
      p.rect(CX - 0.5, y - 12, 1, 5.5, 0xf4fdff);
      p.draw(CX - 5, y - 13, CX + 5, y, (x, b) => { const u = Math.abs(x - CX), v = y - 12.4 + u * u * 0.62; return u < 4.6 && Math.abs(b - v) < 0.7; }, (x, b) => (Math.floor((x + b) * 2) % 3 ? A[2] : 0xffffff));
    },
  };
  DRAW.nave = function (p, t) {
    const by = BY - 2, s = 11, W = tones(SKIN.cielo, t), G = tones(SKIN.gris, t), K = dust(HUE.casa, t), neon = key(t, '#d88c4c', '#7cd8b8', '#5cf0e0'), slot = tones([0x26324c, 0x3c4c70], t), L = plain(G[0], t), D = plain(G[1], t, 4);
    base(p, t, 12.5, false);
    // un vecino asomado a la puerta: pantalla oscura y dos ojos
    const door = (u, v) => (u < 2 || u > 9 || v > 6.2 ? -1 : u < 2.6 || u > 8.4 || v > 5.6 ? K : v < 0.6 ? slot[1] : v > 1 && v < 4.8 && u > 3.6 && u < 7.4 ? (v > 1.9 && v < 4.1 && u > 4.1 && u < 6.9 ? (v > 2.5 && v < 3.6 && ((u > 4.5 && u < 5.2) || (u > 5.8 && u < 6.5)) ? neon : 0x1c2438) : G[2]) : slot[0]);
    const strip = (c) => (u, v) => (v > 6.4 && v < 7.2 ? neon : v < 0.7 ? mix(c, INK, 0.25) : -1);
    prism(p, CX, by, s, s, 8, over(L, door, strip(G[0])), over(D, strip(G[1]), (u, v) => glass(u, v, 1.6, 2, 3, 3, G[2], 2, t, true), (u, v) => glass(u, v, 6.4, 2, 3, 3, G[2], 4, t, true)), G[2]);
    // techo abovedado, por costillas
    for (let i = 0; i < 8; i += 0.5) { const g = s * Math.sqrt(1 - (i / 8) ** 2), side = (s - g) / 2; plane(p, CX + side, by - 8 - i - side / 2, s, g, (a, b) => (t < 0.5 && noise(a, b + i, 2.4, 9) > 0.66 + t * 0.4 ? 0x5c4434 : a % 3.7 < 0.5 ? W[1] : b < 1.2 ? W[1] : i > 6 ? W[2] : W[0])); }
    // antena con anillo
    p.rect(CX - 4, by - 26.5, 0.75, 6, G[1]); p.ball(CX - 3.6, by - 27, 1.6, 1.6, neon, 0); p.ball(CX - 3.6, by - 27, 0.7, 0.7, 0xffffff, 0);
  };
  DRAW.monumento = function (p, t0) {
    const t = Math.max(t0, 0.6), by = BY - 0.5, P = tones([0xb0b6bc, 0xc6cacc, 0xe6e8e6, 0xfafcfc], t), K = tones([0x8458cc, 0xa87cf0, 0xd0b4ff], t), G = tones([0xd89c30, 0xf4c44c, 0xffe48c], t), S = tones([0x8ca4b8, 0xc0d0dc, 0xecf4f8], t);
    prism(p, CX, by, 13, 13, 1.5, P[1], P[0], (a, b) => ((Math.floor(a / 2.6) + Math.floor(b / 2.6)) % 2 ? P[3] : P[2]));
    prism(p, CX, by - 4, 8, 8, 3, (u, v) => (v > 1 && v < 2 ? K[1] : P[3]), (u, v) => (v > 1 && v < 2 ? K[0] : P[0]), P[3]);
    // un trozo de cada ciudad en las esquinas
    for (const [x, y, c, l] of [[-10, -7.5, 0x5cc8b4, 0xc8f4e8], [0, -2.6, 0xff7a80, 0xffccc4], [10, -7.5, 0xffa050, 0xffdc94]]) { p.rect(CX + x - 1.5, by + y - 4, 3, 4, c); p.rect(CX + x - 1.5, by + y - 4, 3, 1, l); p.rect(CX + x - 1.5, by + y - 4, 0.5, 4, l); }
    const y = by - 10.5, glow = 0x74f0ff;
    // el robot, flotando, y el humano, de la mano
    for (const x of [-6.8, -4.8, -2.8]) p.rect(CX + x, y - 1.6, 1, 1.4, glow);
    p.plate(CX - 7.5, y - 6.2, 6, 4.6, G[0], 0, INK, 1); p.rect(CX - 5.5, y - 4.8, 2, 1, G[2]);
    p.plate(CX - 8, y - 12, 7, 6, S[2], 0, INK, 1); p.rect(CX - 7, y - 10.7, 5, 3.2, 0x2c4468); p.rect(CX - 6.5, y - 10.2, 1.5, 1.5, glow); p.rect(CX - 4, y - 10.2, 1.5, 1.5, glow);
    p.rect(CX - 4.75, y - 14, 0.5, 2, S[0]); p.ball(CX - 4.5, y - 14.4, 0.9, 0.9, S[0], 0);
    p.rect(CX + 2, y - 4, 1.5, 4, G[0]); p.rect(CX + 4.5, y - 4, 1.5, 4, G[0]); p.plate(CX + 1.5, y - 8.5, 5, 5, G[1], 0, INK, 0.5); p.ball(CX + 4, y - 10.5, 2.2, 2.2, G[2], 0, INK);
    p.rect(CX - 1.5, y - 5.5, 1.8, 1.2, S[1]); p.rect(CX + 0.3, y - 5.5, 1.7, 1.2, G[1]);
    // núcleo encendido encima
    p.draw(CX - 9, y - 25, CX + 9, y - 10, (x, q) => { const d = Math.hypot(x - CX, q - y + 17.5), a = Math.atan2(q - y + 17.5, x - CX); return d > 3.8 && d < 6.4 && Math.abs(Math.sin(a * 4)) < 0.25 && q < y - 16; }, 0xffe48c);
    p.ball(CX, y - 17.5, 2.8, 2.8, 0x5cf0c8, 0, 0x2c7c74); p.ball(CX - 0.6, y - 18.1, 1.2, 1.2, 0xffffff, 0);
  };
  DRAW.muelle = function (p, t) {
    const W = tones([0x9c6438, 0xc48850, 0xe4b478, 0xf0c894], t), A = tones([0x44a4d0, 0x5cb8dc, 0xc4f0fa], t), by = BY - 5;
    p.draw(CX - 14, BY - 14, CX + 14, BY, (x, y) => Math.abs(x - CX) / 2 + Math.abs(y - BY + 7) < 7, (x, y) => (Math.sin(x * 0.9 + y * 2.3) > 0.8 ? A[2] : noise(x, y * 2, 3, 6) > 0.5 ? A[1] : A[0]));
    for (const [x, y] of [[-9, -5], [9, -5], [0, -0.5]]) { p.rect(CX + x - 1, by + y, 2, 5, W[0]); p.rect(CX + x - 1, by + y, 0.5, 5, W[1]); p.rect(CX + x - 2, by + y + 4.5, 4, 0.5, A[2]); }
    prism(p, CX, by, 11, 11, 1.5, W[1], W[0], (a, b) => (a % 2.2 < 0.4 ? W[0] : (Math.floor(a / 2.2) + (b > 5.5 ? 1 : 0)) % 2 ? W[2] : W[3]));
    // norays y un salvavidas
    for (const [x, y] of [[-9.6, -6.2], [9.6, -6.2]]) { p.rect(CX + x - 0.75, by + y - 2.5, 1.5, 2.5, W[0]); p.rect(CX + x - 0.75, by + y - 3, 1.5, 1, dust(0xfff8ec, t)); }
  };
  DRAW.faro = function (p, t) {
    const by = BY - 2, W = tones([0xb4c0cc, 0xdce4ea, 0xfafcfd], t), Q = tones([0xb84c48, 0xe46c60, 0xf89484], t), K = tones([0x8458cc, 0xa87cf0, 0xd0b4ff], t), P = tones(METAL, t), stone = tones([0x8c8c94, 0xacacb0, 0xccccc8], t), light = key(t, '#d8a860', '#ffd880', '#fff0b8');
    base(p, t, 12);
    for (const [x, y, r] of [[-8, -5, 2.2], [7.8, -5, 2.6], [-3.6, -2.6, 1.7], [4.4, -2.8, 1.5]]) p.ball(CX + x, by + y, r * 1.2, r, stone, 0);
    const h = 23, sh = (v) => 1 - 0.38 * v, y0 = by - 5.5;
    tube(p, CX, y0, 5.6, h, W, 0, sh);
    // franjas de color
    p.draw(CX - 7, y0 - h - 3, CX + 7, y0 + 4, (x, y) => { const v = clamp((y0 - y) / h), q = 5.6 * sh(v), e = (x - CX) / q; if (Math.abs(e) > 1) return false; const u = y0 - y + (q / 2) * Math.sqrt(1 - e * e); return u >= 0 && u < h && Math.floor(u / 4.6) % 2 === 1; }, (x) => step(0.68 - ((x - CX) / 5) * 0.42, Q, 0, 0.5));
    p.rect(CX - 1.5, y0 - 2, 3, 4.5, W[2]); p.rect(CX - 1, y0 - 1.5, 2, 4, dust(0x3c6c84, t));
    for (const [v, id] of [[9.5, 3], [17, 6]]) { p.rect(CX - 1, y0 - v - 0.5, 2.5, 3, W[2]); p.rect(CX - 0.5, y0 - v, 1.5, 2, pane(1, 1, 1.5, 2, id, t)); }
    // galería y linterna, con tejado morado: es de los de barrio
    const ly = y0 - h;
    p.ball(CX, ly, 5, 2.2, K[1], 0); p.ball(CX, ly - 0.7, 4.4, 1.8, P[2], 0);
    p.rect(CX - 2.5, ly - 5.5, 5, 5, light); p.rect(CX - 1, ly - 4.5, 2, 3, 0xffffff); for (const x of [-2.5, 2]) p.rect(CX + x, ly - 5.5, 0.5, 5, P[0]);
    for (let i = 0; i < 3; i += 0.5) p.rect(CX - 3.5 + i, ly - 6 - i, 7 - i * 2, 0.5, K[i < 1 ? 0 : i < 2 ? 1 : 2]);
  };
  // ---------- máquinas de otras ciudades y edificios de la región ----------
  const G4 = [0x5cb8c4, 0x8cdce0, 0xc4f4f4, 0xffffff];
  Object.assign(DRAW, {
    vidrio(p, t, lv) {
      const n = lv || 1, by = BY - 2, h = 7 + n, M = tones(METAL, t), Q = tones(G4, t), hot = tones([0xf0682c, 0xffa83c, 0xffe48c], t), sand = tones([0xd8a85c, 0xf0cc80], t);
      const hole = (u, v) => { const q = Math.hypot((u - 5.5) / 2.9, (v - 3.4) / 2.4); return q > 1.25 ? -1 : q > 1 ? M[3] : v > 4 ? hot[1] : hot[2]; };
      base(p, t, 12.5, false);
      hull(p, t, by, 11, h, 'arena', 'trabajo', [hole], [(u, v) => glass(u, v, 1.6, 1.6, 3, 3, M[3], 3, t, true), (u, v) => glass(u, v, 6.4, 1.6, 3, 3, M[3], 8, t, true)]);
      if (n > 2) stack(p, CX + 7, by - h - 4.6, 1.7, 8, t, 'trabajo');
      // la gran bola de vidrio soplado, en su soporte
      const y = by - h - 6; tube(p, CX, y + 1.4, 3, 1.6, M, 0, () => 1, M[3]);
      p.ball(CX, y - 2.4, 4.5 + n * 0.5, 4 + n * 0.45, Q, 0); p.rect(R.snap(CX - 2.5), R.snap(y - 4.5), 1.5, 1.5, 0xffffff);
      // planchas acabadas y un montón de arena
      for (let i = 0; i < n; i++) prism(p, CX - 8 + i * 2.2, by - 1.6 + i * 1.1, 0.6, 2.6, 4, Q[2], Q[1], Q[3]);
      p.ball(CX + 8.6, by - 3.4, 2.6, 1.7, sand, 0);
    },
    caldera(p, t, lv) {
      const n = lv || 1, by = BY - 2, M = tones(METAL, t), Q = tones([0xb04c3c, 0xd8684c, 0xf08c6c, 0xffb89c], t), K = dust(HUE.trabajo, t), hot = tones([0xf0682c, 0xffb040, 0xfff0a8], t), H = 9 + n;
      base(p, t, 12.5, false); hull(p, t, by, 11, 4, 'gris', 'trabajo');
      // chimeneas detrás, una por nivel
      for (const i of [1, 0, 2].filter((i) => i < n)) stack(p, CX - 4 + i * 4, by - 9.5 - H * 0.6 - (i === 1 ? 1.5 : 0), 1.7, 9, t, 'trabajo');
      tube(p, CX, by - 8.4, 6.6, H, Q, 0, (v) => 1 - 0.1 * v, M[2]);
      hoop(p, CX, by - 8.4, 6.6, 1, 0.6, M[2]); hoop(p, CX, by - 8.4, 6, H - 1, 0.6, K);
      { const y = by - 8.6; p.ball(CX, y, 3.5, 3.5, M[3], 0); p.ball(CX, y, 2.7, 2.7, hot[0], 0); p.draw(CX - 3, y - 1, CX + 3, y + 3, (x, q) => Math.hypot(x - CX, q - y) < 2.7 && q > y + 0.4 + Math.sin(x * 3) * 0.5, hot[1]); p.draw(CX - 3, y, CX + 3, y + 3, (x, q) => Math.hypot(x - CX, q - y) < 2.7 && q > y + 1.6, hot[2]); }
      // carbón junto a la puerta
      for (const [x, y] of [[-8.6, -4.4], [-7, -3.4], [-8, -5.6]]) p.ball(CX + x, by + y, 1.5, 1.2, tones([0x343c4c, 0x4c5668], t), 0);
    },
    vivero(p, t, lv) {
      const n = lv || 1, by = BY - 2, h = 7 + n * 1.5, M = tones(METAL, t), K = dust(HUE.vida, t), A = tones([0x2c88b0, 0x48a8cc, 0x74cce8, 0xc4f0fa], t), C = tones([0xd85c6c, 0xff8088, 0xffc4bc], t), sand = dust(0xf0d49c, t);
      const wall = (d) => (u, v) => (v > h - 0.7 ? M[3] : v > h - 1.9 ? (d ? K : mix(K, INK, 0.2)) : u < 0.6 || u > 10.4 || v < 0.6 ? M[d ? 3 : 1] : v < 1.6 + Math.sin(u) * 0.4 ? sand : (u + v) % 7 > 6 ? A[3] : v > h * 0.55 ? A[d ? 2 : 1] : A[d ? 1 : 0]);
      base(p, t, 12.5, false);
      prism(p, CX, by, 11, 11, h, wall(1), wall(0), (a, b) => (a < 0.9 || b < 0.9 || a > 10.1 || b > 10.1 ? M[3] : noise(a, b * 1.6, 2, 8) > 0.66 ? A[3] : A[2]));
      // corales dentro, uno más por nivel
      [[-7, 1], [-3, 1.4], [3, 1.2], [7, 1]].slice(0, n + 1).forEach(([x, k], i) => { for (const [a, b, c, d] of [[-0.5, -5, 1, 5], [-2, -3.5, 1, 2], [-2, -2, 2, 1], [1, -4.5, 1, 2.5], [0, -2.5, 2, 1]]) p.rect(CX + x + a * k, by - Math.abs(x) / 2 + b * k - 1, c * k, d * k, i % 2 ? dust(0xffa86c, t) : C[1]); });
      if (n > 1) for (const [x, y] of [[-4, 0], [3, -2], [0, 2]]) p.ball(CX + x, by - h - 5.5 + y, 1.9, 1.5, C, 0);
      // burbujas
      if (t > 0.4) for (const [x, y] of [[-5, 4.5], [-4.5, 6.5], [5, 5]]) p.rect(R.snap(CX + x), R.snap(by - Math.abs(x) / 2 - y), 0.5, 0.5, 0xffffff);
    },
    ensambla(p, t, lv) {
      const n = lv || 1, by = BY - 2, M = tones(METAL, t), O = tones([0xc86830, 0xff8a4c, 0xffb488], t), neon = key(t, '#a87854', '#60ccb0', '#5cf0c8'), slot = dust(0x2c3c5c, t), C = tones([0x2c9484, 0x48c8a8, 0x8cf4d4, 0xe4fff4], t);
      const lights = (c) => (u, v) => (v > 0.9 && v < 2.6 && u > 1 && u < 10 ? (u % 2.4 < 1.4 && v > 1.3 && v < 2.2 ? c : slot) : -1);
      base(p, t, 12.5, false);
      hull(p, t, by, 11, 5.4, 'gris', 'trabajo', [lights(neon)], [lights(mix(neon, INK, 0.2))]);
      // el núcleo en su cuna
      const y = by - 11; tube(p, CX, y + 1.6, 4.4, 1.4, M, 0, () => 1, slot);
      p.ball(CX, y - 1.6, 3 + n * 0.5, 3 + n * 0.5, C, 0); p.rect(CX - 1.5, R.snap(y - 3.4), 1, 1, 0xffffff);
      // brazos que lo montan, uno más por nivel
      for (const [x, d] of [[-8, 1], [8, -1], [0, 0]].slice(0, Math.min(3, n + 1))) {
        if (!d) { p.rect(CX - 0.75, y - 13.5, 1.5, 6, O[1]); p.rect(CX - 5, y - 14.5, 10, 1.5, O[2]); p.rect(CX - 1.5, y - 8, 3, 1.5, M[3]); p.rect(CX - 5, y - 13, 1, 8, M[1]); p.rect(CX + 4, y - 13, 1, 8, M[0]); continue; }
        const y0 = by - 10;
        p.rect(CX + x - 1.5, y0 - 1, 3, 2.5, M[2]); p.rect(CX + x - 1.5, y0 + 1, 3, 0.5, M[0]);
        for (let i = 0; i <= 14; i++) p.rect(R.snap(CX + x + (d * i) / 4 - 0.75), R.snap(y0 - 5 * Math.sin((i / 14) * 2.2) - 2), 1.5, 1.5, i > 11 ? M[3] : i % 7 === 3 ? O[0] : O[1]);
      }
    },
    drones(p, t) {
      const by = BY - 2, M = tones(METAL, t), O = tones([0xc86830, 0xff8a4c, 0xffb488], t), pad = tones([0x5c6c84, 0xffd24d], t), glow = key(t, '#b87c54', '#6cc8d0', '#74f0ff');
      base(p, t, 12.5, false);
      hull(p, t, by, 11, 7, 'cielo', 'trabajo', [(u, v) => (u > 2 && u < 9 && v < 4.4 ? (u < 2.6 || u > 8.4 || v > 3.9 ? M[3] : v % 1.2 < 0.4 ? M[0] : M[2]) : -1)], [(u, v) => glass(u, v, 1.6, 1.2, 3, 2.6, M[3], 3, t, true), (u, v) => glass(u, v, 6.4, 1.2, 3, 2.6, M[3], 8, t, true)]);
      // la pista del tejado
      { const y = by - 7 - 5.5; p.ball(CX, y, 6.6, 3.3, pad[0], 0); p.ball(CX, y, 5.4, 2.7, pad[1], 0); p.ball(CX, y, 4.4, 2.1, pad[0], 0); }
      // dos drones, uno en el aire y otro posado
      const drone = (x, y, k) => { for (const e of [-1, 1]) { p.rect(R.snap(x + (e < 0 ? -5.5 : 0) * k), y - 1.5, 5.5 * k, 0.75, M[1]); p.rect(R.snap(x + e * 5.5 * k - 2.5 * k), y - 2.5, 5 * k, 0.5, M[3]); p.rect(R.snap(x + e * 5.5 * k - 0.25), y - 2, 0.75, 1, M[0]); } p.ball(x, y, 3.2 * k, 2.2 * k, O, 0); p.rect(x - 1, y - 0.5, 2, 1, glow); };
      drone(CX, by - 13, 0.75); if (t > 0.2) { drone(CX + 1, by - 22, 1); p.rect(CX - 0.5, by - 19.8, 3, 1.75, dust(0xe4b478, t)); }
    },
    estacion(p, t) {
      const by = BY - 2, Q = tones(SKIN.crema, t), F = tones([0xc86830, 0xff8a4c, 0xffb488], t), M = tones(METAL, t), frame = dust(0xffffff, t), T = tones([0x3c78b8, 0x5ca0dc, 0x94ccf4], t), wood = dust(0x9c6438, t), L = plain(Q[0], t), D = plain(Q[1], t, 3);
      base(p, t, 12.5, false);
      const x = CX + 2, y = by - 5.5;
      prism(p, x, y, 10, 5, 9, over(L, (u, v) => (v < 6.2 && v > 1.4 && u > 0.6 && u < 9.6 ? glass((u - 0.6) % 3, v, 0.4, 1.8, 2, 3.6, frame, Math.floor(u / 3) * 4 + 2, t) : -1), (u, v) => (v > 6.4 && v < 8 ? F[1] : v > 8 ? Q[2] : -1)), over(D, (u, v) => (v > 6.4 && v < 8 ? F[0] : v > 8 ? Q[0] : -1)), Q[2]);
      // tejado a dos aguas bajo y torre con reloj
      for (let i = 0; i < 2.5; i += 0.5) plane(p, x, y - 9 - i * 1.4, 10.6, 5.6 - i * 2, F[i % 1 ? 1 : 2]);
      prism(p, x + 1, y - 9.6, 3, 3, 6, over(L, (u, v) => { const q = Math.hypot(u - 1.5, v - 3.6); return q < 1.5 ? (q > 1.1 ? dust(0x3c4458, t) : frame) : -1; }), D, F[2]);
      // vía y tren
      for (let i = 0; i < 6; i++) p.rect(CX - 11 + i * 1.8, by - 4.5 + i * 0.9, 1.5, 0.75, wood);
      prism(p, CX - 1, by - 1.5, 7.5, 3, 4.4, (u, v) => (v < 0.7 ? dust(0x3c4458, t) : v > 1.8 && v < 3.6 ? (u % 2.4 > 0.7 && u > 0.5 ? tint(GL[2], t) : frame) : v < 1.4 ? F[1] : T[1]), (u, v) => (v < 0.7 ? dust(0x3c4458, t) : v > 1.8 && v < 3.6 && u > 0.5 && u < 2.5 ? tint(GL[1], t) : T[0]), T[2]);
    },
    reloj(p, t) {
      const by = BY - 2, W = tones(SKIN.crema, t), K = tones([0x7448b4, 0x9468d4, 0xb890f0, 0xd8c4ff], t), gold = dust(0xffd24d, t), white = dust(0xfffcf0, t), L = plain(W[0], t), D = plain(W[1], t, 3), frame = dust(0xffffff, t);
      base(p, t, 12.5);
      prism(p, CX, by - 1, 10, 10, 3, (u, v) => (v > 2.2 ? W[2] : L(u, v)), (u, v) => (v > 2.2 ? W[0] : D(u, v)), W[2]);
      const face = (u, v) => { const a = u - 3, b = v - 10.4, q = Math.hypot(a, b); return q < 2.3 ? ((Math.abs(a) < 0.4 && b > -0.3 && b < 1.9) || (Math.abs(b) < 0.4 && a > -0.3 && a < 1.5) ? INK : white) : q < 2.95 ? gold : -1; };
      const ring = (k) => (u, v) => (v > 13.2 ? W[2] : (v > 6.4 && v < 7.2) || v < 0.8 ? k : -1);
      const door = (u, v) => (u > 1.7 && u < 4.3 && v < 5 ? (u < 2.2 || u > 3.8 || v > 4.4 ? frame : dust(v > 2.4 ? 0x7cc4d4 : 0x3c6c84, t)) : -1);
      prism(p, CX, by - 6, 6, 6, 14, over(L, ring(K[2]), face, (u, v) => glass(u, v, 1.8, 2, 2.4, 3.2, frame, 3, t)), over(D, ring(K[1]), (u, v) => glass(u, v, 1.8, 8.4, 2.4, 3.8, frame, 8, t, true), door), W[2]);
      for (let i = 0; i < 7; i += 0.5) p.rect(CX - 6.5 + i, by - 21 - i, 6.5 - i, 0.5, K[i % 1.5 ? 2 : 1]);
      for (let i = 0; i < 7; i += 0.5) p.rect(CX, by - 21 - i, 6.5 - i, 0.5, K[i % 1.5 ? 1 : 0]);
      p.rect(CX - 0.5, by - 29, 1, 2, gold);
      bush(p, CX - 9.6, by - 4, 1.5, t, 0xff8cb0); bush(p, CX + 9.6, by - 4, 1.5, t, 0xffd24d);
    },
    acueducto(p, t) {
      const by = BY - 2, C = tones(SKIN.arena, t), K = tones([0x2f9c64, 0x44cc84], t), A = tones([0x44a4d0, 0x74cce8, 0xd4f6fc], t), wet = t > 0.2;
      base(p, t, 12.5);
      const arch = (dark) => { const w = plain(dark ? C[1] : C[0], t, dark ? 3 : 0); return (u, v) => { const a = (u % 6) - 3; return v < 8 && Math.abs(a) < 2 && (v < 6 || Math.hypot(a, v - 6) < 2) ? -1 : v > 11.2 ? C[2] : v > 9.6 && v < 10.7 ? K[dark ? 0 : 1] : v < 8.4 && Math.hypot(a, Math.max(0, v - 6)) < 2.6 ? C[2] : w(u, v); }; };
      prism(p, CX + 6, by - 3, 18, 3, 12, arch(false), arch(true), (a, b) => (b > 0.7 && b < 2.4 ? (wet ? A[Math.floor(a) % 4 ? 1 : 2] : dust(0x8c9098, t)) : C[2]));
      // el agua cae a una pila
      tube(p, CX + 7.4, by - 3.6, 3.6, 1.5, tones(METAL, t), 0, () => 1, dust(0x5cb8dc, t));
      if (wet) for (let i = 0; i < 12; i++) p.rect(CX + 5.5 + (i % 2) * 0.5, by - 14 + i * 0.85, 2, 1, i % 3 ? A[1] : A[2]);
    },
    observatorio(p, t) {
      const by = BY - 2, W = tones(SKIN.gris, t), M = tones(METAL, t), K = tones([0x7448b4, 0xa87cf0, 0xc8a8fc, 0xe4d4ff], t), gold = tones([0xd89c30, 0xffd24d], t), frame = dust(0xffffff, t), glow = key(t, '#a89080', '#78d4e0', '#8cf0ff');
      base(p, t, 12.5);
      tube(p, CX, by - 6.6, 7.6, 9, [W[1], W[0], W[2]], 0, () => 1, W[2]); hoop(p, CX, by - 6.6, 7.6, 0.6, 0.6, M[0]); hoop(p, CX, by - 6.6, 7.6, 8.4, 0.75, gold[1]);
      // cúpula abierta por el lado del telescopio
      const y = by - 15.4;
      p.draw(CX - 9, y - 9, CX + 9, y + 4, (x, q) => { const e = (x - CX) / 7.9; return Math.abs(e) < 1 && q > y - 8 * Math.sqrt(1 - e * e) && q < y + 3.2 * Math.sqrt(1 - e * e); }, (x, q) => (t < 0.45 && noise(x + 4, q + 50, 2.6, 9) > 0.7 ? 0x5c4c54 : step(0.72 - (x - CX) * 0.05 - (q - y) * 0.03, K, 0, 0.5)));
      p.draw(CX - 2, y - 9, CX + 6, y + 2, (x, q) => Math.abs(x - CX - 1.6 - (y - q) * 0.1) < 1.9 && q > y - 7.6 && q < y + 1.6, dust(0x2c3450, t));
      for (let i = 0; i < 9; i += 0.5) p.rect(R.snap(CX + 0.8 + i * 0.7), y - 2.5 - i, 2.75, 2.5, i > 7.4 ? glow : i > 6 ? gold[1] : i > 2.6 && i < 4 ? gold[0] : M[3]);
      [[-5.4, 3], [-1, 8], [3.4, 2]].forEach(([x, id]) => { p.rect(CX + x - 0.5, by - 11 + (Math.abs(x) < 2 ? 1.5 : 0), 2.5, 3.75, frame); p.draw(CX + x, by - 10.5 + (Math.abs(x) < 2 ? 1.5 : 0), CX + x + 1.5, by - 7.75 + (Math.abs(x) < 2 ? 1.5 : 0), null, (a, b) => pane(a - CX - x, by - 7.75 - b + 1.5, 1.5, 2.75, id, t)); });
      if (t > 0.6) for (const [x, q] of [[-8, -27], [-4, -31], [11, -23]]) { p.rect(CX + x - 0.5, by + q, 1.5, 0.5, 0xfff4b8); p.rect(CX + x, by + q - 0.5, 0.5, 1.5, 0xfff4b8); }
    },
    puerto(p, t) {
      const by = BY - 2, M = tones(METAL, t), W = tones([0x9c6438, 0xc48850, 0xe4b478], t), K = tones([0x7448b4, 0xa87cf0, 0xd0b4ff], t);
      base(p, t, 12.5, false); prism(p, CX, by, 11.4, 11.4, 2, (u, v) => (u % 3 < 0.5 ? W[0] : W[1]), (u, v) => (u % 3 < 0.5 ? mix(W[0], INK, 0.2) : W[0]), (a) => (a % 2.3 < 0.4 ? W[1] : W[2]));
      // contenedores, con sus nervios
      const box = (x, y, A, B, h, c) => { c = dust(c, t); prism(p, x, y, A, B, h, (u) => (u % 1.3 < 0.4 ? mix(c, INK, 0.18) : c), mix(c, INK, 0.3), mix(c, 0xffffff, 0.35)); };
      // la grúa, detrás
      p.rect(CX + 5, by - 26, 1.75, 18, K[1]); p.rect(CX + 6.25, by - 26, 0.5, 18, K[0]);
      for (const [x, y, c] of [[4, -9, 0x5cc48c], [-5, -6, 0xe87068], [-5, -9.6, 0x5ca0dc], [1, -4, 0xffc850]]) box(CX + x, by + y, 4, 2.6, 3.5, c);
      p.rect(CX - 9.5, by - 26.5, 20, 1.75, K[1]); p.rect(CX - 9.5, by - 26.5, 20, 0.5, K[2]); p.rect(CX + 5, by - 29.5, 1.75, 3, K[2]); p.rect(CX + 8, by - 25, 2.5, 2, M[1]);
      for (let i = 0; i <= 16; i++) p.rect(R.snap(CX - 8.5 + i * 0.85), R.snap(by - 26.5 - i * 0.18), 0.75, 0.5, M[1]);
      p.rect(CX + 3.5, by - 24.75, 3, 2.75, M[3]); p.rect(CX + 3.75, by - 24.25, 2, 1.5, tint(GL[2], t));
      p.rect(CX - 5.75, by - 25, 0.5, 6, M[0]); box(CX - 5, by - 16, 3.4, 2.2, 3, 0xffa468);
    },
  });
  const W0 = (t) => key(t, '#8c603a', '#c08c58', '#f0b464');

  // ---------- lo que se hace con las vetas ----------
  Object.assign(DRAW, {
    // el pequeño: un motor con su correa y una sola bobina
    dinamo(p, t) {
      const by = BY - 2, M = tones(METAL, t), O = tones([0xc06c3c, 0xe08c54, 0xf8b888], t), R0 = tones([0xa84430, 0xd8603c, 0xf08c60], t), blue = tones([0x3c98d8, 0x74d4f4, 0xffffff], t), bolt = dust(0xffd84c, t);
      base(p, t, 11);
      const sign = (u, v) => (u > 2 && u < 6 && v > 1 && v < 4.6 ? (Math.abs(u - 4 - (v - 2.8) * 0.5) < 0.5 + (Math.abs(v - 2.8) < 0.4 ? 0.7 : 0) ? bolt : dust(0x3c4458, t)) : -1);
      prism(p, CX, by - 1, 8, 8, 5.5, over((u, v) => (u > 1 && u < 7 && v > 1.2 && v < 4 ? (v % 1 < 0.4 ? R0[0] : R0[1]) : R0[1]), sign), over(() => R0[0], sign), R0[2]);
      tube(p, CX - 0.5, by - 10.5, 3.2, 6.5, O, 0, () => 1, M[3]);
      for (let v = 1.2; v < 6; v += 1.4) hoop(p, CX - 0.5, by - 10.5, 3.1, v, 0.3, O[0]);
      p.ball(CX - 0.5, by - 18, 1.8, 0.9, M[3], 0); p.ball(CX - 0.5, by - 19.6, 1.6, 1.6, blue, 0);
      p.rect(CX + 4, by - 13, 1.5, 6, M[0]); p.rect(CX + 3.75, by - 13.5, 2, 0.75, M[2]); // el escape
    },
    generador(p, t) {
      const by = BY - 2, M = tones(METAL, t), O = tones([0xc06c3c, 0xe08c54, 0xf8b888], t), blue = tones([0x3c98d8, 0x74d4f4, 0xffffff], t), live = t > 0.12, bolt = dust(0xffd84c, t);
      base(p, t, 12.5, false);
      const sign = (u, v) => (u > 6 && u < 10 && v < 4 && v > 0.8 ? (Math.abs(u - 8 - (v - 2.4) * 0.5) < 0.5 + (Math.abs(v - 2.4) < 0.4 ? 0.7 : 0) ? bolt : dust(0x3c4458, t)) : -1);
      hull(p, t, by, 11, 6, 'gris', 'trabajo', [(u, v) => (u > 1.4 && u < 9.6 && v > 1 && v < 3 ? (v % 1 < 0.4 ? M[0] : M[1]) : -1)], [sign, (u, v) => glass(u, v, 1.2, 1.2, 3.4, 2, M[3], 3, t, true)]);
      // tres bobinas de cobre con su aislador
      for (const [x, y, h] of [[0, -14, 9.5], [-6, -10.6, 7.5], [6, -10.6, 7.5]]) {
        tube(p, CX + x, by + y, 2.8, h, O, 0, () => 1, M[3]);
        for (let v = 1.5; v < h - 1; v += 1.5) hoop(p, CX + x, by + y, 2.7, v, 0.3, O[0]);
        for (let i = 0; i < 3; i++) p.ball(CX + x, by + y - h - 1 - i * 1.4, 1.8 - i * 0.3, 0.8, i % 2 ? M[1] : M[3], 0);
        p.ball(CX + x, by + y - h - 5, 1.5, 1.5, blue, 0);
      }
      // corriente entre las bobinas
      if (live) for (const s of [-1, 1]) for (let i = 1; i < 5.5; i += 0.5) p.rect(R.snap(CX + s * i), R.snap(by - 28.6 + i * 0.9 + (Math.floor(i * 2) % 3) - 1), 1, 0.75, i % 1 ? 0xffffff : blue[1]);
    },
    // una caldera tumbada con su fuego, dos chimeneas y un volante
    central(p, t) {
      const by = BY - 2, M = tones(METAL, t), Q = tones([0x3c5c74, 0x54809c, 0x80b0c8, 0xc8e4f0], t), hot = tones([0xf0682c, 0xffb040, 0xfff0a8], t), K = dust(HUE.trabajo, t), bolt = dust(0xffd84c, t);
      base(p, t, 12.5, false);
      const sign = (u, v) => (u > 6.4 && u < 10.2 && v < 4.6 && v > 1.2 ? (Math.abs(u - 8.3 - (v - 2.9) * 0.5) < 0.5 + (Math.abs(v - 2.9) < 0.4 ? 0.7 : 0) ? bolt : dust(0x3c4458, t)) : -1);
      const fire = (u, v) => (u > 1.2 && u < 5.2 && v > 0.8 && v < 4.2 ? (u < 1.7 || u > 4.7 || v > 3.7 ? M[1] : v < 1.8 + Math.sin(u * 3) * 0.5 ? hot[2] : v < 2.8 ? hot[1] : hot[0]) : -1);
      hull(p, t, by, 11.5, 7, 'teja', 'trabajo', [fire, (u, v) => (u > 7 && u < 10 && v > 1.4 && v < 4 ? (v % 1 < 0.4 ? M[0] : M[1]) : -1)], [sign, (u, v) => glass(u, v, 1.4, 1.4, 3.4, 2.4, M[3], 5, t, true)]);
      for (const x of [-5.5, 0.5]) stack(p, CX + x, by - 16 - (x < 0 ? 0 : 2.4), 2, 13, t, 'trabajo');
      tube(p, CX - 1.5, by - 11.5, 4.6, 7.5, Q, 0, (v) => 1 - 0.18 * v * v, M[2]); hoop(p, CX - 1.5, by - 11.5, 4.6, 1.2, 0.6, M[2]); hoop(p, CX - 1.5, by - 11.5, 4.3, 5.6, 0.6, K);
      // volante
      { const x = CX + 6.6, y = by - 14; p.draw(x - 4, y - 4, x + 4, y + 4, (a, b) => { const q = Math.hypot((a - x) * 1.25, b - y); return q < 4 && (q > 2.9 || q < 0.9 || Math.abs(a - x) < 0.4 || Math.abs(b - y) < 0.4); }, (a, b) => (b < y ? M[3] : M[1])); }
    },
    mercado(p, t) {
      const by = BY - 2, W = tones([0x9c6438, 0xc48850, 0xe4b478], t), P = tones([0xb0b6bc, 0xc6cacc, 0xe6e8e6], t), white = dust(0xfff8ec, t);
      prism(p, CX, BY, 12.5, 12.5, 1.5, (u, v) => (v > 1 ? P[2] : P[1]), (u, v) => (v > 1 ? P[1] : P[0]), (a, b) => ((Math.floor(a / 2.5) + Math.floor(b / 2.5)) % 2 ? P[2] : mix(P[2], dust(HUE.barrio, t), 0.22)));
      // un puesto: mostrador con género y toldo a rayas
      const stall = (cx, y, n, col, goods) => {
        const c = dust(col, t), torn = (a, b) => t < 0.4 && noise(a + cx, b, 1.6, 9) > 0.66;
        prism(p, cx, y, n, 4, 4, (u, v) => (v > 3.2 ? W[2] : u % 2.4 < 0.4 ? W[0] : W[1]), W[0], W[2]);
        for (let i = 0; i < n * (0.6 + t * 0.9); i++) p.ball(cx - n + 1.5 + ((i * 1.7) % (n + 1.5)), y - 5.4 - (n - ((i * 1.7) % n)) / 2 + (i % 2) * 1.2, 1.2, 1, dust(goods[i % goods.length], clamp(t + 0.3)), 0);
        for (const [x, q] of [[-n + 0.5, -n / 2], [0, 0], [3.5, -1.8]]) p.rect(R.snap(cx + x - 0.25), y + q - 11.5, 0.75, 8, W[0]);
        const stripe = (u) => Math.floor(u / 1.5) % 2;
        prism(p, cx, y - 9.5, n + 0.8, 4.8, 1.4, (u, v) => (v < 0.5 && Math.floor(u * 2) % 3 === 2 ? -1 : stripe(u) ? white : mix(c, INK, 0.12)), (u, v) => (v < 0.5 && Math.floor(u * 2) % 3 === 2 ? -1 : stripe(u) ? mix(white, INK, 0.16) : mix(c, INK, 0.28)), (a, b) => (torn(a, b) ? 0x5c4434 : stripe(a) ? white : c));
      };
      stall(CX + 3.5, by - 9.5, 7, 0x5cb8e8, [0xffd24d, 0x78cc68, 0xffa03c]);
      stall(CX - 1, by - 1, 7.5, 0xa87cf0, [0xff6a5c, 0xffd24d, 0xffa03c, 0x78cc68]);
      // cajas con fruta
      prism(p, CX + 9.5, by - 5.5, 2.4, 2.4, 2.5, W[1], W[0], dust(0x78cc68, t)); prism(p, CX + 7, by - 2.6, 2, 2, 2, W[1], W[0], dust(0xffa03c, t));
      if (t > 0.4) for (let i = 0; i < 7; i++) p.rect(R.snap(CX - 8.5 + i * 2.6), R.snap(by - 22 + Math.sin((i / 6) * 3.14) * 1.8 + i * 0.35), 1.5, 1.5, [0xffd24d, 0xff78ac, 0x74dcf0][i % 3]);
    },
    pisos(p, t, skin) {
      const by = BY - 2, s = 11, h = 23, W = tones([SKIN.naranja, SKIN.gris, SKIN.teja, SKIN.lila][(skin || 0) % 4], t), K = dust(HUE.casa, t), L = plain(W[0], t), D = plain(W[1], t, 5), fl = 5.6;
      const face = (dark) => (u, v) => {
        const body = dark ? W[1] : W[0];
        if (v < 6.2) { // bajo: portal, escaparate y toldo
          const a = awning(u, v, 0.8, s - 0.8, 3.7, K, dark); if (a >= 0) return a;
          if (v < 0.6 || u < 0.9 || u > s - 0.9) return v < 0.6 ? mix(body, INK, 0.2) : body;
          return v > 5.9 ? body : u > 4.4 && u < 6.8 ? (u < 4.8 || u > 6.4 ? dust(0xffffff, t) : dust(0x4c6078, t)) : pane(u, v, s, 4, 40 + (u > 5 ? 1 : 0) + skin, t, dark);
        }
        if (v > h - 1) return dark ? W[0] : W[2];
        const q = (v - 6.2) % fl, f = Math.floor((v - 6.2) / fl); if (q < 0.5) return mix(body, INK, 0.18);
        if (q < 1.5 || q > fl - 0.5) return (dark ? D : L)(u, v);
        const a = (u - 1) % 3.2, c = Math.floor((u - 1) / 3.2); return u < 1 || c > 2 || a > 2.6 ? (dark ? D : L)(u, v) : pane(a, q - 1.5, 2.6, fl - 2, 3 + c * 5 + f * 17 + (dark ? 50 : 0) + skin * 3, t, dark);
      };
      base(p, t, 12.5);
      prism(p, CX, by, s, s, h, face(false), face(true), (a, b) => (a < 0.8 || b < 0.8 || a > s - 0.8 || b > s - 0.8 ? W[2] : a < 1.6 || b < 1.6 ? mix(W[1], INK, 0.2) : mix(W[0], 0x9aa4ac, 0.35)));
      // balcones con plantas
      if (t > 0.4) for (const [u, f, c] of [[2.3, 1, 0xff8cb0], [8.7, 2, 0xffd24d], [5.5, 0, 0xff8cb0]]) { const x = R.snap(CX - u), y = R.snap(by - u / 2 - 7.2 - f * fl); p.rect(x - 1.5, y, 3, 1, 0xffffff); p.rect(x - 1.5, y - 1, 3, 1, 0x4ca854); p.rect(x - 0.5, y - 1.25, 1, 1, c); }
      if (t > 0.5) solar(p, by, h, 5.6, 1.9, 3.8, 7.4, t);
      for (const [a, b, r] of [[2.6, 8.6, 1.3], [2.8, 5.4, 1.2]]) bush(p, ...on(by, h, a, b), r, t, 0);
      const [x, y] = on(by, h, 2, 2); prism(p, x, y, 2.2, 2.2, 2, ...tones([0xd4dadf, 0x9ca8b4, 0xf4f8f8], t));
    },
    // las aspas dependen del fotograma
    molino(p, t, turn) {
      const by = BY - 2, W = tones(SKIN.crema, t), D = tones([0x9c6438, 0xc48850, 0xe4b478], t), F = tones([0x2f9c64, 0x44cc84, 0x8cecb8], t), B = tones([0xdce4ea, 0xffffff], t), P = tones(METAL, t);
      base(p, t, 12);
      // pozo al pie
      tube(p, CX + 7.6, by - 4.4, 3, 2.5, P, 0, () => 1, dust(0x44a4d0, t)); p.rect(CX + 6.2, by - 7.4, 2.5, 0.5, dust(0xc4f0fa, t));
      tube(p, CX - 1.5, by - 5.4, 6, 15, [W[1], W[0], W[2]], 0, (v) => 1 - 0.34 * v, W[1]);
      if (t < 0.55) p.draw(CX - 8, by - 20, CX + 5, by, (x, y) => { const v = clamp((by - 5.4 - y) / 15); return Math.abs(x - CX + 1.5) < 6 * (1 - 0.34 * v) - 0.4 && y > by - 19 && y < by - 4 && noise(x + 9, y + 40, 2.4, 41) > 0.7 + t * 0.4; }, mix(W[1], 0x4c3428, 0.4));
      p.rect(CX - 3.5, by - 7.6, 4, 5.6, W[2]); p.rect(CX - 3, by - 7, 3, 5, D[0]); p.rect(CX - 1, by - 4.5, 0.5, 0.5, 0xffe08a);
      p.rect(CX - 4, by - 14, 3, 3, W[2]); p.draw(CX - 3.5, by - 13.5, CX - 1.5, by - 11.5, null, (x, y) => pane(x - CX + 3.5, by - 11.5 - y, 2, 2, 3, t));
      // caperuza verde: es de los de vida
      for (let i = 0; i < 5.5; i += 0.5) p.rect(CX - 1.5 - (5.4 - i * 0.95), by - 20 - i, 2 * (5.4 - i * 0.95), 0.5, F[i < 1 ? 0 : i % 1.5 ? 1 : 2]);
      // aspas
      const hx = CX - 1.5, hy = by - 18.5, a0 = ((+turn || 0) * Math.PI) / 8 + 0.3;
      for (let q = 0; q < 4; q++) {
        const a = a0 + (q * Math.PI) / 2, ca = Math.cos(a), sa = Math.sin(a), uv = (x, y) => [(x - hx) * ca + (y - hy) * sa, (y - hy) * ca - (x - hx) * sa];
        p.draw(hx - 12, hy - 12, hx + 12, hy + 12, (x, y) => { const [u, v] = uv(x, y); return u > 0.5 && u < 11.4 && v > -0.4 && v < (u > 3 ? 3 : 0.4); },
          (x, y) => { const [u, v] = uv(x, y); return v < 0.4 ? D[0] : t < 0.4 && noise(u + q * 5, v, 1.6, 9) > 0.66 ? -1 : u % 2.7 < 0.5 ? D[1] : v > 2.4 ? B[0] : B[1]; });
      }
      p.ball(hx, hy, 1.5, 1.5, dust(0xffd24d, t), 0, dust(INK, t));
    },
    laser(p, t) {
      const by = BY - 2, M = tones(METAL, t), K = tones([0x7448b4, 0xa87cf0, 0xd0b4ff], t), Z = tones([0xc83c68, 0xff6c94, 0xffb8cc, 0xffffff], t);
      base(p, t, 12.5, false);
      const lights = (c) => (u, v) => (v > 0.9 && v < 2 && u > 0.8 && u < 10 && u % 2.2 < 1.2 ? c : -1);
      hull(p, t, by, 11, 5, 'gris', 'barrio', [lights(Z[1])], [lights(Z[0])]);
      // torre de tres tramos, cada uno más estrecho, con anillos
      for (const [s, z, h] of [[4.4, 0, 6], [3.5, 6, 6], [2.7, 12, 5]]) { const y = by - 5 - (11 - s) / 2 - z; prism(p, CX, y, s, s, h, (u, v) => (v < 0.9 ? K[1] : Math.abs(u - s / 2) < 0.6 && v < h - 1 ? Z[1] : M[2]), (u, v) => (v < 0.9 ? K[0] : Math.abs(u - s / 2) < 0.6 && v < h - 1 ? Z[0] : M[0]), M[3]); }
      // lente que apunta al cielo
      const y = by - 29; p.rect(CX + 3.75, y - 0.5, 1.75, 4, M[1]); p.rect(CX - 5.5, y - 0.5, 1.75, 4, M[2]); p.rect(CX - 5.5, y + 3, 11, 1.25, M[0]);
      p.ball(CX, y, 4.4, 4.4, M, 0); p.ball(CX - 0.6, y - 1.3, 3.2, 2.8, K[1], 0); p.ball(CX - 0.6, y - 1.4, 2.5, 2.1, Z, 0); p.rect(CX - 2, y - 2.5, 1, 1, 0xffffff);
    },
    invernadero(p, t) {
      const by = BY - 2, s = 11.5, h = 8, F = dust(0xffffff, t), K = dust(HUE.vida, t), P = tones([0xb0b6bc, 0xd8dcdc], t), G = tones([0x8cd4bc, 0xb4ecd8, 0xdcfcf0], t), V = tones([0x2f7c44, 0x4ca854, 0x78cc68], clamp(t * 1.3 + 0.15)), kk = 0.95;
      base(p, t, 12.5, false);
      // plantas que se ven a través del cristal
      const inside = (u, v, dim) => { const q = noise(u * 1.6 + 3, v * 1.6 + 9, 1.7, 14), full = 3 + t * 3.4, c = v < full && q > 0.4 ? (q > 0.76 ? dust(Math.floor(u) % 2 ? 0xffd24d : 0xff7a6c, t) : V[q > 0.58 ? 2 : 1]) : v < 2.4 ? V[0] : G[v > 5 ? 1 : 0]; return dim ? mix(c, INK, 0.18) : c; };
      const wall = (dim) => (u, v) => (v < 1.4 ? P[dim ? 0 : 1] : Math.abs(v - h) < 0.6 ? (dim ? mix(K, INK, 0.2) : K) : (u + 0.2) % 2.9 < 0.5 || Math.abs(v - 1.6) < 0.3 ? F : t < 0.45 && noise(u + 7, v, 2, 9) > 0.7 ? 0x5c4c40 : Math.abs(((u - v * 0.7 + 20) % 5.8) - 2) < 0.35 ? G[2] : inside(u, v, dim));
      p.draw(CX, by - h - s, CX + s, by, (x, y) => { const u = x - CX, v = by - u / 2 - y; return u >= 0 && u < s && v >= 0 && v < h + kk * Math.min(u, s - u); }, (x, y) => { const u = x - CX, v = by - u / 2 - y; return u > 3.9 && u < 7.6 && v < 6 ? (u < 4.5 || u > 7 || v > 5.4 || Math.abs(u - 5.75) < 0.25 ? F : tint(GL[2], t)) : v > h + 0.4 ? (v - h - kk * Math.min(u, s - u) > -0.9 || Math.abs(u - s / 2) < 0.3 ? F : G[0]) : wall(true)(u, v); });
      prism(p, CX, by, s, 0, h, wall(false), 0);
      // techo de cristal a dos aguas
      const at = (x, y) => { const d = x - CX, b = (by - h - y + d / 2) / 1.95; return [b - d, b]; };
      p.draw(CX - s - 1, by - h - s * 1.7, CX + s, by - h + 1, (x, y) => { const [a, b] = at(x, y); return b >= -0.3 && b < s / 2 && a >= -0.4 && a < s + 0.4; }, (x, y) => { const [a, b] = at(x, y); return (a + 0.2) % 2.9 < 0.5 || b > s / 2 - 0.5 || b < 0.2 || Math.abs(b - 2.9) < 0.2 ? F : t < 0.45 && noise(a + 3, b * 2, 2, 9) > 0.68 ? 0x5c4c40 : Math.abs(((a + b * 1.4) % 5.8) - 2) < 0.6 ? 0xffffff : G[b > 3 ? 2 : 1]; });
      bush(p, CX + 9.6, by - 3, 1.6, t, 0xff8cb0);
    },
    hospital(p, t) {
      const by = BY - 2, s = 11.5, h = 11, W = tones(SKIN.gris, t), K = tones([0x8458cc, 0xa87cf0, 0xd0b4ff], t), M = tones(METAL, t), frame = dust(0xffffff, t), L = plain(W[0], t), D = plain(W[1], t, 3), pink = dust(0xff6a8c, t);
      base(p, t, 12.5);
      const wins = (dark) => (u, v) => { const f = v > 5.4 ? 1 : 0, q = v - (f ? 6 : 1.6), a = (u - 0.9) % 3.4, c = Math.floor((u - 0.9) / 3.4); return u < 0.9 || c > 2 || a > 2.7 || q < 0 || q > 2.8 ? -1 : pane(a, q, 2.7, 2.8, c * 5 + f * 11 + (dark ? 31 : 2), t, dark); };
      const band = (c) => (u, v) => (v < 0.7 ? mix(c, INK, 0.2) : v > h - 0.7 ? frame : v > 4.7 && v < 5.5 ? (c === W[1] ? K[0] : K[1]) : -1);
      const door = (u, v) => { const a = awning(u, v, 3, 8.6, 4, K[1], true); return a >= 0 ? a : u > 3.6 && u < 8 && v < 4.4 ? (u < 4.1 || u > 7.5 || Math.abs(u - 5.8) < 0.3 ? frame : tint(GL[2], t)) : -1; };
      prism(p, CX, by, s, s, h, over(L, band(W[0]), wins(false)), over(D, door, band(W[1]), wins(true)), (a, b) => (a < 0.8 || b < 0.8 || a > s - 0.8 || b > s - 0.8 ? frame : a < 1.6 || b < 1.6 ? mix(W[1], INK, 0.15) : mix(W[0], 0x9aa4ac, 0.3)));
      // torre con la cruz
      const cross = (u, v) => { const a = Math.abs(u - 2.5), b = Math.abs(v - 4); return Math.max(a, b) < 2 && Math.min(a, b) < 0.76 ? pink : -1; }, rim = (k) => (u, v) => (v > 7.2 ? k : -1);
      prism(p, CX - 3.5, by - h - 3, 5, 5, 8, over(plain(frame, t, 5), cross, rim(K[1])), over(D, rim(K[0]), (u, v) => glass(u, v, 1.2, 2.4, 2.6, 3.2, frame, 8, t, true)), W[2]);
      // helipuerto
      const x = CX + 5, y = by - h - 6; p.ball(x, y, 4.6, 2.3, M[0], 0); p.ball(x, y - 0.4, 4.6, 2.3, dust(0x5c6c84, t), 0); p.ball(x, y - 0.4, 3.7, 1.8, dust(0xffd24d, t), 0); p.ball(x, y - 0.4, 3, 1.4, dust(0x5c6c84, t), 0);
      p.rect(x - 1.25, y - 1.4, 0.75, 2, frame); p.rect(x + 0.75, y - 1.4, 0.75, 2, frame); p.rect(x - 1.25, y - 0.6, 2.5, 0.5, frame);
      bush(p, CX + 9.8, by - 3, 1.5, t); bush(p, CX - 10, by - 3, 1.5, t, 0xffd24d);
    },
    // flota sobre su casilla de mar: sin losa
    barco(p, t) {
      const by = BY - 5, W = tones(SKIN.crema, t), H = tones([0x2c6c9c, 0x4490c4, 0x74b8e0], t), D = tones([0x9c6438, 0xc48850, 0xe4b478], t), K = tones([0xc86830, 0xff8a4c, 0xffb488], t), M = tones(METAL, t), foam = dust(0xf4fdff, t), copper = tones([0xb06c44, 0xd08c5c], t);
      // agua alrededor
      p.draw(CX - 13, by - 9, CX + 13, by + 4.5, (x, y) => { const q = ((x - CX) / 13) ** 2 + ((y - by + 2) / 6.2) ** 2; return q < 1 && Math.sin(x * 1.1 + y * 2.6) > 0.35; }, foam, 0.8);
      // casco: proa a la derecha, con cobre por debajo y franja naranja
      p.draw(CX - 12, by - 9, CX + 13, by + 2, (x, y) => { const u = x - CX, top = -6 - Math.max(0, u - 3) * 0.32 - (u < -8 ? 0.8 : 0), q = 1 - Math.max(0, u) / 13, v = y - by; return u > -10.5 + Math.max(0, v + 3) * 0.6 && u < 12 - (v + 6) * 0.75 && v > top && v < 1.5 * Math.min(1, q * 2.2); }, (x, y) => { const v = y - by, u = x - CX, rim = -6 - Math.max(0, u - 3) * 0.32; return v > -0.9 ? copper[Math.floor(u / 2.4) % 2 ? 1 : 0] : v > -1.6 ? foam : v < rim + 0.9 ? foam : v < rim + 2.1 ? K[1] : v > -2.8 ? H[0] : H[1]; });
      p.rect(CX - 9, by - 6.2, 15, 0.8, D[2]);
      for (const x of [-5, -1.5, 2]) { p.ball(CX + x, by - 2.7, 0.8, 0.8, foam, 0); }
      // cabina y chimenea
      stack(p, CX - 5.2, by - 12.6, 1.4, 5.4, t, 'trabajo');
      p.rect(CX - 8, by - 13, 8.5, 7, W[0]); p.rect(CX - 1.5, by - 13, 2, 7, W[1]); p.rect(CX - 8.5, by - 14, 9.5, 1.3, K[1]); p.rect(CX - 8.5, by - 14, 9.5, 0.5, K[2]);
      [-7, -4.2, -1.6].forEach((x, i) => p.draw(CX + x, by - 11.6, CX + x + 1.9, by - 9.1, null, (a, b) => pane(a - CX - x, by - 9.1 - b, 1.9, 2.5, i * 3 + 2, t)));
      // palo, red y banderín
      p.rect(CX + 3, by - 21, 0.75, 15, D[0]); for (let i = 0; i < 8; i += 0.5) { p.rect(CX + 3.5 + i, by - 20 + i * 1.35, 0.5, 0.5, D[1]); if (i % 1.5 === 0) p.rect(CX + 3.5, by - 20 + i * 1.35, i, 0.5, M[2], 0.7); }
      p.rect(CX + 3.75, by - 21, 3.5, 2, dust(0xffd24d, t)); p.ball(CX + 8, by - 8.8, 1.2, 1.1, dust(0xff8088, t), 0); p.ball(CX + 6, by - 8, 1.1, 1, dust(0xffa86c, t), 0);
    },
    reactor(p, t) {
      const by = BY - 2, M = tones(METAL, t), W = tones(SKIN.gris, t), K = tones([0xc86830, 0xff8a4c, 0xffb488], t), G = tones([0x5ca83c, 0x94dc54, 0xccf890, 0xf8ffdc], t), C3 = [W[1], W[0], W[2]];
      base(p, t, 12.5, false);
      const stripe = (c) => (u, v) => (v > 1 && v < 2.2 ? c : -1);
      prism(p, CX, by, 11.5, 11.5, 3, over(plain(W[0], t), stripe(K[1])), over(plain(W[1], t, 3), stripe(K[0])), W[2]);
      // torre de enfriar, detrás, con sus aros
      const wide = (v) => 1 - 0.8 * v + 0.62 * v * v, x = CX - 5, y = by - 10.5;
      tube(p, x, y, 5, 14, C3, 0, wide, W[1]); p.ball(x, y - 14, 3.5, 1.5, dust(0x3c4c60, t), 0); p.ball(x, y - 14, 2.5, 0.9, G[2], 0);
      for (const v of [2.4, 11.6]) hoop(p, x, y, 5 * wide(v / 14), v, 0.7, K[1]);
      // la cúpula, con la ventana encendida
      const cx = CX + 4, cy = by - 6.5;
      tube(p, cx, cy, 6.4, 5, C3, 0, () => 1, W[2]);
      p.draw(cx - 7, cy - 13, cx + 7, cy - 1, (a, b) => { const e = (a - cx) / 6.4, q = Math.sqrt(Math.max(0, 1 - e * e)); return Math.abs(e) < 1 && b > cy - 5 - 7 * q && b < cy - 5 + 3.2 * q; }, (a, b) => { const e = (a - cx) / 6.4, m = e / Math.sqrt(Math.max(0.05, 1 - (clamp((cy - 5 - b) / 7.4)) ** 2)); return Math.abs(Math.abs(m) - 0.55) < 0.05 ? W[1] : step(0.72 - (a - cx) * 0.06 - (b - cy + 5) * 0.02, C3, 0, 0.5); });
      hoop(p, cx, cy, 6.4, 4.6, 0.6, K[1]);
      p.ball(cx - 1, cy - 1, 2.8, 2.8, M[1], 0); p.ball(cx - 1, cy - 1, 2.2, 2.2, G, 0); p.rect(cx - 2.25, cy - 2.25, 1, 1, 0xffffff);
      p.rect(CX - 3, by - 5.5, 4, 1.5, G[1]); p.rect(CX - 3, by - 5.5, 4, 0.5, G[2]);
    },
    // mitad para humanos y mitad para máquinas, con una pasarela de cristal entre las dos
    mixta(p, t) {
      const by = BY - 2, H = tones(SKIN.naranja, t), M = tones(SKIN.gris, t), K = dust(HUE.casa, t), neon = key(t, '#b87c54', '#6cd0b8', '#5cf0e0'), slot = dust(0x2c3c5c, t), white = dust(0xffffff, t);
      base(p, t, 12.5);
      // la torre de las máquinas, detrás y más alta: bandas oscuras con luces
      const cold = (dark) => (u, v) => { const c = dark ? M[1] : M[0], q = v % 3.6; return v > 21.2 ? (dark ? M[0] : M[2]) : u < 0.7 || u > 5.9 || q < 1.5 || v < 2 ? plain(c, t, 6)(u, v) : (Math.floor(u / 1.1) * 3 + Math.floor(v / 3.6) * 5) % 4 < 2 && q > 2 && q < 3.1 && u % 1.1 < 0.8 ? neon : slot; };
      prism(p, CX + 4.8, by - 6.6, 6.6, 6.6, 22, cold(false), cold(true), (a, b) => (a < 0.7 || b < 0.7 ? M[2] : M[1]));
      { const x = CX + 4.8, y = by - 32.2; p.ball(x, y, 3, 1.5, M[2], 0); p.ball(x, y - 0.3, 2.1, 1, neon, 0); p.rect(x - 0.25, y - 3.5, 0.75, 3.2, M[1]); p.ball(x, y - 3.4, 0.9, 0.9, neon, 0); }
      // la casa de los humanos, delante: ventanas y jardín arriba
      const warm = (dark) => (u, v) => { const c = dark ? H[1] : H[0], a = awning(u, v, 0.6, 6.4, 3.4, K, dark); if (a >= 0) return a; if (v < 3.4) return u > 2.4 && u < 4.8 ? dust(0x4c6078, t) : v < 0.6 || u < 0.8 || u > 6.2 ? c : pane(u, v, 7, 4, 60, t, dark); if (v > 15) return dark ? H[0] : H[2]; const q = (v - 6) % 4.6, k = (u - 0.8) % 2.9; return v < 6 || q < 0.8 || q > 3.7 || u < 0.8 || k > 2.3 || u > 6.2 ? plain(c, t, 8)(u, v) : pane(k, q - 0.8, 2.3, 2.9, 70 + Math.floor((u - 0.8) / 2.9) * 3 + Math.floor((v - 6) / 4.6) * 7 + (dark ? 20 : 0), t, dark); };
      prism(p, CX - 3.6, by - 2, 7, 7, 16, warm(false), warm(true), (a, b) => (a < 0.7 || b < 0.7 || a > 6.3 || b > 6.3 ? H[2] : t > 0.45 ? 0x74c464 : H[1]));
      for (const [x, y, r, c] of [[-6.3, -22.2, 1.5, 0xff8cb0], [-3.6, -20.6, 1.4, 0], [-1.4, -22.4, 1.4, 0xffd24d]]) bush(p, CX + x, by + y, r, t, c);
      // pasarela
      p.draw(CX - 1, by - 16, CX + 6, by - 9, (x, y) => { const v = y - (by - 12.6) + (x - CX) * 0.1; return x > CX + 1.6 && x < CX + 5.4 && v > -1.8 && v < 1.4; }, (x, y) => { const v = y - (by - 12.6) + (x - CX) * 0.1; return v < -1.2 || v > 0.8 ? white : tint(GL[3], t); });
      // el corazón, sobre la acera
      for (const [x, y, w] of [[0, 0, 1.5], [2, 0, 1.5], [0, 1, 3.5], [0.5, 2, 2.5], [1.25, 3, 1]]) p.rect(CX + 3.6 + x, by - 8.6 + y, w, 1, dust(0xff5a84, t));
    },
  });

  // ---------- lo que se descubre con vapor, barro, neón y demás ----------
  Object.assign(DRAW, {
    farolas(p, t) {
      const by = BY - 2, P = tones([0xb0b6bc, 0xc6cacc, 0xe6e8e6], t), G = tones([0x5cb058, 0x74c464], t), M = tones(METAL, t), K = dust(HUE.barrio, t), W = tones([0x9c6438, 0xc48850, 0xe4b478], t);
      prism(p, CX, BY, 12.5, 12.5, 1.5, (u, v) => (v > 1 ? P[2] : P[1]), (u, v) => (v > 1 ? P[1] : P[0]), (a, b) => (Math.abs(a - b) < 2.6 ? (Math.abs(a - b) > 2.1 ? K : (a + b) % 2.4 < 0.4 ? P[1] : P[2]) : Math.min(a, b) < 0.8 || t < 0.45 ? P[2] : G[noise(a, b, 1.5, 5) > 0.5 ? 1 : 0]));
      // cada una con su aro de luz de un color; al principio, casi todas fundidas
      [[0, -11, 15, 0xff6cc4, 0xffd8f4], [-8, -6.5, 17, 0x4cc8f4, 0xe0ffff], [8, -6.5, 17, 0xffc84c, 0xfff8c8], [0, -1.6, 14, 0x5ce08c, 0xe4ffe0]].forEach(([x, y, h, c, l], i) => {
        const lit = t > 0.3 || i === 2, C = lit ? dust(c, clamp(t + 0.35)) : dust(0x8c94a4, t), T = lit ? l : dust(0xb0b8c4, t), q = by + y - h - 2.4;
        if (lit) p.ball(CX + x, by + y, 3.6, 1.7, mix(C, P[2], 0.5), 0);
        p.rect(CX + x - 1, by + y - 1.5, 2, 1.5, M[1]); p.rect(CX + x - 0.5, by + y - h, 1, h, M[1]); p.rect(CX + x - 0.5, by + y - h, 0.5, h, M[3]);
        p.draw(CX + x - 4, q - 4, CX + x + 4, q + 4, (a, b) => { const d = Math.hypot(a - CX - x, b - q); return d < 3.4 && d > 1.4; }, (a, b) => (Math.abs(Math.hypot(a - CX - x, b - q) - 2.4) < 0.45 ? T : C));
      });
      prism(p, CX + 1, by - 5, 1.8, 5, 1.5, W[1], W[0], W[2]); // un banco
    },
    jardin(p, t) {
      const by = BY - 0.5, P = tones([0xb0b6bc, 0xd0d4d4, 0xf0f2ee], t), g = clamp(t * 1.3 + 0.1), G = tones([0x4ca054, 0x5cb058, 0x74c464], g), V = tones([0x2f7c44, 0x4ca854, 0x78cc68, 0xa8e48c], g), k = 0.7 + t * 0.3, bloom = [0xff8cb0, 0xffd24d, 0xb890f0, 0xffffff];
      prism(p, CX, by, 13, 13, 2, P[2], P[0], (a, b) => (Math.abs(a - 6.5) < 1 || Math.abs(b - 6.5) < 1 ? P[2] : a < 0.7 || b < 0.7 || a > 12.3 || b > 12.3 ? P[1] : G[Math.floor(noise(a, b, 1.6, 8) * 2.99)]));
      const at = (a, b) => [CX - a + b, by - 2 - (a + b) / 2];
      const tree = (a, b, r, h, c) => { const [x, y] = at(a, b); if (t < 0.3) return dry(p, x, y, h + 3); p.rect(x - 0.75, y - h, 1.5, h, dust(0x7c5434, t)); p.ball(x - r * 0.5, y - h - r * 0.3, r * 0.75, r * 0.7, c, 0); p.ball(x + r * 0.5, y - h - r * 0.3, r * 0.75, r * 0.7, c, 0); p.ball(x, y - h - r * 0.9, r * 0.9, r * 0.85, c, 0); };
      tree(10.5, 10.5, 4.6 * k, 7, V); tree(10.5, 3, 3.4 * k, 5, tones([0x8c5cb8, 0xb088dc, 0xd4b4f4], t)); tree(3, 10.5, 3.4 * k, 5, V);
      for (let i = 0; i < 16; i++) { if (t < 0.4 && i % 3) continue; const [x, y] = at(1.4 + (i % 4) * 1.25, 1.4 + Math.floor(i / 4) * 1.25).map(R.snap), c = dust(bloom[(i * 3 + Math.floor(i / 4)) % 4], t); p.rect(x, y - 1.5, 0.5, 1.5, V[0]); p.rect(x - 0.5, y - 2.5, 1.5, 1, c); }
      // arco de flores en el cruce
      const [cx, cy] = at(6.5, 6.5);
      p.draw(cx - 5, cy - 11, cx + 5, cy, (x, y) => { const q = y < cy - 6 ? Math.hypot(x - cx, y - cy + 6) : Math.abs(x - cx); return q > 2.8 && q < 4.2; }, (x, y) => (t > 0.3 && noise(x * 2, y * 2, 1.1, 5) > 0.62 ? bloom[Math.floor(x + y) % 3] : V[noise(x, y, 1.2, 3) > 0.5 ? 2 : 1]));
    },
    termas(p, t) {
      const by = BY - 2, W = tones(SKIN.crema, t), K = tones([0x7448b4, 0xa87cf0, 0xd0b4ff], t), T = tones([0x48b0cc, 0x74d4e4, 0xd4f8fa], t), A = tones([0x5c98bc, 0x44749c], t), skin = [0xf2b48c, 0xc88058];
      base(p, t, 12.5, false);
      const arches = (dark) => { const c = dark ? W[1] : W[0], w = plain(c, t, dark ? 3 : 0); return (u, v) => { const a = (u % 3.8) - 1.9; return v < 5 && (v < 3.4 ? Math.abs(a) < 1.2 : Math.hypot(a, v - 3.4) < 1.2) ? A[dark ? 1 : 0] : v > 7.3 ? W[2] : v > 6 && v < 6.9 ? K[dark ? 0 : 1] : w(u, v); }; };
      prism(p, CX, by - 5.5, 11.5, 6, 8, arches(false), arches(true), W[2]);
      // la cúpula de cerámica
      p.ball(CX - 3, by - 17, 6.4, 5, K, 0); p.ball(CX - 5, by - 19, 1.6, 1.1, dust(0xf0e4ff, t), 0); p.rect(CX - 3.5, by - 24, 1, 2.5, dust(0xffd24d, t));
      // la piscina de delante
      const out = (x, y) => Math.abs(x - CX - 2.4) / 2 + Math.abs(y - by + 4.6);
      p.draw(CX - 7, by - 10, CX + 12, by + 0.5, (x, y) => out(x, y) < 4.4, (x, y) => { const q = out(x, y); return q > 3.7 ? W[2] : q > 3.2 ? T[0] : Math.sin(x * 1.1 + y * 2.6) > 0.75 ? T[2] : T[1]; });
      if (t > 0.2) { p.ball(CX + 0.6, by - 4.6, 1, 1, skin[0], 0, 0x6c3c2c); p.ball(CX + 5, by - 5.2, 1, 1, skin[1], 0, 0x3c2c2c); }
      if (t > 0.2) for (const [x, y, s] of [[-4.5, -8.5, 0], [-1, -8, 2], [2.4, -9, 4]]) for (let i = 0; i < 4.5; i += 0.5) p.rect(R.snap(CX + x + Math.sin(i * 1.1 + s) * 0.9), R.snap(by + y - i), 1.5, 0.5, 0xffffff, 0.8 - i * 0.1);
    },
    solar(p, t) {
      const by = BY - 2, M = tones(METAL, t), K = tones([0xc86830, 0xff8a4c, 0xffb488], t), G = tones([0x34589c, 0x5c8cd0, 0xa8c8ec], t), sun = tones([0xffb040, 0xffd860, 0xfff4b8], t), white = dust(0xffffff, t);
      base(p, t, 12.5);
      // espejos inclinados hacia la torre
      const panel = (x, y, id) => { p.rect(CX + x - 0.5, by + y - 3, 1, 3, M[0]); p.draw(CX + x - 5, by + y - 9, CX + x + 5, by + y - 1, (a, b) => { const u = a - CX - x, v = b - by - y + 5 - u * 0.28; return Math.abs(u) < 4.6 && Math.abs(v) < 2.8; }, (a, b) => { const u = a - CX - x, v = b - by - y + 5 - u * 0.28; return Math.abs(u) > 4 || Math.abs(v) > 2.2 ? white : t < 0.4 && noise(u + 9 + id * 5, v + 9, 1.8, 9) > 0.62 ? 0x4c4448 : (u + 20) % 2.2 < 0.4 || Math.abs(v) < 0.25 ? G[2] : (u + v * 1.4 + 20) % 6 < 1.4 ? G[1] : G[0]; }); };
      tube(p, CX, by - 9.5, 2.6, 16, [M[1], M[2], M[3]], 0, (v) => 1 - v * 0.35, M[3]); hoop(p, CX, by - 9.5, 2.5, 3, 0.6, K[1]); hoop(p, CX, by - 9.5, 1.9, 13, 0.6, K[1]);
      // el sol recogido en lo alto
      p.draw(CX - 9, by - 36, CX + 9, by - 19, (x, y) => { const d = Math.hypot(x - CX, y - by + 28), a = Math.atan2(y - by + 28, x - CX); return t > 0.3 && d > 4.8 && d < 6.8 && Math.abs(Math.sin(a * 4)) < 0.26; }, sun[0]);
      p.ball(CX, by - 28, 4, 3.8, sun[0], 0); p.ball(CX, by - 28, 2.9, 2.7, sun[1], 0); p.ball(CX - 0.4, by - 28.4, 1.5, 1.4, sun[2], 0);
      panel(-7.5, -5, 0); panel(7.5, -5, 1); panel(0, 0, 2);
    },
    depuradora(p, t) {
      const by = BY - 2, M = tones(METAL, t), W = tones(SKIN.menta, t), K = tones([0x2f9c64, 0x44cc84, 0x8cecb8], t), frame = dust(0xffffff, t), y = by - 7, L = plain(W[0], t), D = plain(W[1], t, 3), trim = (k) => (u, v) => (v > 9 && v < 10.2 ? k : v > 10.2 ? W[2] : -1);
      base(p, t, 12.5, false);
      prism(p, CX, y, 5.5, 5.5, 11, over(L, trim(K[1]), (u, v) => glass(u, v, 1.4, 4.6, 2.8, 3, frame, 3, t)), over(D, trim(K[0]), (u, v) => glass(u, v, 1.4, 4.6, 2.8, 3, frame, 8, t, true)), (a, b) => (a < 0.8 || b < 0.8 || a > 4.7 || b > 4.7 ? W[2] : W[1]));
      stack(p, CX, by - 20.4, 1.5, 5, t, 'vida');
      // dos balsas: entra sucia y sale limpia
      for (const [x, a] of [[-7, [0x8c7444, 0xac9460, 0xd4c08c]], [7, [0x2c88c0, 0x5cbce4, 0xc4f0fa]]]) {
        const A = tones(a, t); tube(p, CX + x, by - 5, 5, 4, M, 0, undefined, M[3]); p.ball(CX + x, by - 9, 4.2, 2, A[0], 0); p.ball(CX + x, by - 8.8, 3.8, 1.7, A[1], 0); p.rect(CX + x - 2, by - 9.5, 2.5, 0.5, A[2]); p.rect(CX + x + 0.5, by - 8, 2, 0.5, A[2]);
        p.rect(CX + x - 4.5, by - 10.5, 9, 0.75, M[2]); p.rect(CX + x - 0.5, by - 11.5, 1, 2, K[1]);
      }
      p.rect(CX - 3, by - 4, 6, 1.5, M[2]); p.rect(CX - 3, by - 4, 6, 0.5, M[3]); p.ball(CX, by - 4.5, 1.6, 1.6, K[1], 0); p.ball(CX, by - 4.5, 0.7, 0.7, M[3], 0);
    },
    acuario(p, t) {
      const by = BY - 2, s = 11, h = 13, F = dust(0xffffff, t), M = tones(METAL, t), K = tones([0x8458cc, 0xa87cf0, 0xd0b4ff], t), G = tones([0x2c88b8, 0x48a8d4, 0x7cd0ec, 0xc8f2fa], t), sand = dust(0xf0d49c, t), weed = tones([0x2f9c64, 0x54c08c], t);
      base(p, t, 12.5, false);
      const fish = [[2.6, 8.4, 0xff9c4c], [7, 5.4, 0xffd24d], [5.2, 10, 0xff78a0], [8.8, 8.6, 0xffffff]].slice(0, t < 0.3 ? 1 : 4);
      const tank = (seed, dim) => (u, v) => {
        if (v < 1.6) return dim ? K[0] : K[1]; if (v > h - 0.7) return F; if (u < 0.6 || u > s - 0.6) return dim ? M[1] : F;
        for (const [x, y, c] of fish) { const a = u - ((x + seed) % (s - 2)) - 0.6, b = v - y; if ((a / 1.5) ** 2 + (b / 0.95) ** 2 < 1) return a > 0.6 && Math.abs(b) < 0.3 ? INK : dust(c, t); if (a < -1 && a > -2.2 && Math.abs(b) < (-a - 0.9) * 0.8) return dust(c, t); }
        const w = u * 0.9 + seed, q = w % 3.2; if (v < 4 + ((Math.floor(w / 3.2) * 7 + seed) % 4) && Math.abs(q - 1.4 - Math.sin(v * 1.2) * 0.5) < 0.5) return weed[v % 1.5 < 0.7 ? 1 : 0];
        if (v < 2.6) return sand; if (Math.abs(((u - v * 0.6 + 20) % 7) - 2) < 0.4) return G[3];
        return G[(v > 9 ? 2 : v > 5 ? 1 : 0) + (dim ? 0 : v > 9 ? 0 : 1)];
      };
      prism(p, CX, by, s, s, h, tank(0, 0), tank(4, 1), (a, b) => (a < 0.9 || b < 0.9 || a > s - 0.9 || b > s - 0.9 ? F : Math.sin(a * 1.7 + b * 2.3) > 0.7 ? G[3] : G[2]));
      // un pez de letrero
      const y = by - h - 11, O = tones([0xd87840, 0xff9c4c, 0xffc48c], t); p.rect(CX - 0.5, y, 1, 6, M[1]); p.draw(CX - 8, y - 4, CX - 3, y + 2, (x, q) => Math.abs(q - y + 1) < (CX - 3.6 - x) * 0.75, O[1]); p.ball(CX, y - 1, 4.6, 3, O, 0); p.rect(CX - 1, y - 3, 1, 4, F); p.ball(CX + 2.2, y - 1.8, 1, 1, 0xffffff, 0); p.rect(CX + 2.25, y - 2.25, 0.75, 0.75, INK);
    },
    teatro(p, t) {
      const by = BY - 2, h = 10, s = 11.5, W = tones(SKIN.lila, t), K = tones([0x8458cc, 0xa87cf0, 0xd0b4ff], t), M = tones(METAL, t), gold = dust(0xffd24d, t), red = tones([0xb03c5c, 0xdc5c78], t), N1 = key(t, '#a89080', '#78d4e0', '#74ecff'), L = plain(W[0], t), D = plain(W[1], t, 3), live = t > 0.25;
      base(p, t, 12.5, false);
      const bulbs = (c) => (u, v) => (v > 7.4 && v < 9 ? (v > 7.8 && v < 8.6 && u % 1.6 < 0.8 ? (live || Math.floor(u / 1.6) % 3 === 0 ? 0xfff4b8 : M[0]) : c) : v < 0.7 ? mix(c, INK, 0.2) : v > h - 0.6 ? W[2] : -1);
      const door = (u, v) => (u > 3.2 && u < 8.6 && v < 5.6 ? (u < 3.8 || u > 8 || v > 5 ? gold : Math.abs(u - 5.9) < 0.25 ? INK : red[Math.floor(u * 1.4) % 2]) : -1);
      prism(p, CX, by, s, s, h, over(L, bulbs(K[1]), (u, v) => glass(u, v, 1.8, 1.8, 3, 4, gold, 3, t), (u, v) => glass(u, v, 6.6, 1.8, 3, 4, gold, 9, t)), over(D, bulbs(K[0]), door), (a, b) => (a < 0.8 || b < 0.8 || a > s - 0.8 || b > s - 0.8 ? W[2] : a < 1.6 || b < 1.6 ? mix(W[1], INK, 0.2) : W[0]));
      // el holograma del robot sobre el tejado: flota con sus tres propulsores
      const y = by - 14.5; p.ball(CX, y - 1, 4.6, 2.2, M[1], 0); p.ball(CX, y - 1.4, 3.4, 1.5, live ? N1 : M[0], 0);
      if (live) p.draw(CX - 6, y - 17, CX + 6, y - 2, (x, q) => { const a = Math.abs(x - CX); return (a < 4 && q > y - 14 && q < y - 8.6) || (a < 2.8 && q > y - 8 && q < y - 4.6) || (Math.abs(a - 4.2) < 0.8 && q > y - 8 && q < y - 5) || ((a < 0.4 || Math.abs(a - 2) < 0.4) && q > y - 4 && q < y - 2.6) || (a < 0.4 && q > y - 15.5 && q < y - 14) || Math.hypot(x - CX, q - y + 15.8) < 0.9; },
        (x, q) => (q > y - 12.6 && q < y - 10.4 && Math.abs(Math.abs(x - CX) - 1.7) < 0.8 ? 0xffffff : (q * 2 | 0) % 3 ? mix(N1, 0x3c9cc8, 0.3) : mix(N1, 0xffffff, 0.5)));
      for (const [x, c] of [[-10.5, 0xff78c4], [10.5, N1]]) { p.rect(CX + x - 0.5, by - 17, 1, 2.5, M[1]); p.ball(CX + x, by - 17.5, 1.3, 1.3, dust(c, t), 0); }
    },
  });

  // ---------- fábricas grandes: tres máquinas iguales fundidas en una (js/net.js) ----------
  // ocupan tres solares. La nave va al fondo y deja delante un patio con lo que fabrica. n: el nivel de la más baja de las tres
  const BIG_S = 19, NAVE = 15, YARD = 4; // peana, nave y patio
  const big = (p, t, h, skin, kind, parts, partsR) => { base(p, t, BIG_S, false); hull(p, t, BY - 2 - YARD, NAVE, h, skin, kind, parts, partsR); return [BY - 2, BY - 2 - YARD - h]; };
  const inYard = (a, b) => on(BY - 2, 0, a, b), panes = (M, t, h, l, dark) => l.map(([u, id]) => (x, y) => glass(x, y, u, 1.4, 2.8, h - 4.4, M[3], id, t, dark));
  const BIG = {
    prensa(p, t, n) {
      const M = tones(METAL, t), K = tones([0xc86830, 0xff8a4c, 0xffb488], t), stone = tones([0x988c80, 0xb8aca0, 0xdcd4c8], t), h = 7, [, y] = big(p, t, h, 'arena', 'trabajo', panes(M, t, h, [[1.6, 3], [5.6, 8]]).concat((u, v) => (v < h - 2.6 && u > 9.6 && u < 13.6 ? (u < 10.1 || u > 13.1 ? M[3] : Math.floor(v * 2) % 2 ? stone[0] : stone[1]) : -1)), panes(M, t, h, [[2, 4], [6.2, 11], [10.4, 6]], true));
      // tres mazas en fila bajo un solo puente
      for (const [x, d] of [[-13, 7.5], [13, 7.5], [0, 14]]) prism(p, CX + x, y - d + 1, 1.2, 1.2, 15, M[2], M[0], M[3]);
      for (const x of [-6, 6, 0]) { const q = y - 6 + (x ? -1 : 2.6); prism(p, CX + x, q, 4, 4, 2.6, stone[1], stone[0], stone[2]); prism(p, CX + x, q - 4.6 - (x ? 1.4 : 0), 3, 3, 4, M[2], M[0], M[3]); }
      prism(p, CX, y - 14, 14, 14, 4, (u, v) => (v < 1 ? K[0] : Math.floor((u + v) / 2) % 4 ? K[1] : M[3]), (u, v) => (v < 1 ? mix(K[0], INK, 0.2) : Math.floor((u + v) / 2) % 4 ? K[0] : M[2]), (a, b) => (a < 0.9 || b < 0.9 || a > 13.1 || b > 13.1 ? K[2] : K[1]));
      for (const [a, b] of [[8.5, 8.5], [3.5, 9.5], [9.5, 3.5]].slice(0, n)) { const [x, q] = on(y - 14, 4, a, b); prism(p, x, q, 3, 3, 4, M[2], M[0], M[3]); }
      // bloques acabados en el patio
      for (const [a, b, k] of [[13, 0.8, 1], [9.4, 0.8, 2], [0.8, 12, 2], [0.8, 8.4, 1]]) for (let i = 0; i < k; i++) { const [x, q] = inYard(a, b); prism(p, x, q - i * 2, 2.6, 2.6, 2, stone[1], stone[0], stone[2]); }
    },
    horno(p, t, n) {
      const M = tones(METAL, t), hot = tones([0xf0682c, 0xffa83c, 0xffe48c], t), h = 12, W = tones(SKIN.teja, t);
      const mouth = (c) => (u, v) => { const q = Math.hypot((u - c) / 2.9, Math.max(0, v - 3.2) / 3); return q > 1.25 || v < 0.7 ? -1 : q > 1 ? M[3] : v > 4.6 ? hot[0] : v > 2.4 ? hot[1] : hot[2]; };
      big(p, t, h, 'teja', 'trabajo', [mouth(4), mouth(11)], panes(M, t, 8, [[1.8, 3], [6, 8], [10.2, 4]], true));
      const [x0, q0] = on(BY - 2 - YARD, h, 2, 6); prism(p, x0, q0, 8, 8, 4, W[0], W[1], W[2]);
      for (const [a, b, r, k] of [[12.5, 5, 2.6, 15 + n], [5, 12.5, 2.6, 15 + n], [9, 9, 3.2, 17 + n]]) { const [x, q] = on(BY - 2 - YARD, h, a, b); stack(p, x, q, r, k, t, 'trabajo'); }
      const [x, q] = on(BY - 2 - YARD, h, 2, 2); prism(p, x, q, 3, 3, 3, M[2], M[0], M[3]);
      // lingotes en el patio y un canal de metal fundido
      for (const [a, b] of [[14, 1], [11, 1], [12.5, 1]]) { const [u, v] = inYard(a, b); prism(p, u, v - (a === 12.5 ? 1.4 : 0), 2, 1.4, 1.4, M[2], M[1], M[3]); }
      for (const [a, b] of [[1, 13], [1, 9.5], [1, 6]]) { const [u, v] = inYard(a, b); prism(p, u, v, 1.4, 2.4, 1.4, M[2], M[1], M[3]); }
    },
    fusor(p, t, n) {
      const M = tones(METAL, t), K = dust(HUE.vida, t), ice = tones([0x8cd0ec, 0xc4ecf8, 0xf4fdff], t), [, y] = big(p, t, 5, 'cielo', 'vida', panes(M, t, 6.4, [[2, 3], [6.2, 8], [10.4, 5]]), panes(M, t, 6.4, [[2, 4], [6.2, 7], [10.4, 9]], true));
      const melt = (x, q, r, H) => { tank(p, CX + x, q, r, H, WATER, t); hoop(p, CX + x, q, r, H * 0.5, 0.6, K); for (const [a, b, c] of [[-0.45, -0.2, 0.34], [0.2, -0.2, 0.32], [-0.1, 0.1, 0.34]]) prism(p, CX + x + a * r, q - H + b * r + 1, c * r, c * r, c * r, ice[1], ice[0], ice[2]); };
      melt(0, y - 9.6, 5.6, 17 + n); melt(-8, y - 5.2, 4.4, 11 + n); melt(8, y - 5.2, 4.4, 11 + n);
      // tuberías entre los tres, y cubos de hielo por fundir
      for (const s of [-1, 1]) { p.rect(CX + s * 4 - 1.5, y - 4.4, 3, 1.2, M[3]); p.rect(CX + s * 4 - 1.5, y - 3.2, 3, 0.5, M[0]); }
      tank(p, CX, y - 2, 2, 5, [0x3c9c7c, 0x5cc49c, 0x94e4c0, 0xd4f8e8], t);
      for (const [a, b, k] of [[13, 0.8, 1], [9.6, 0.8, 1], [11.3, 0.8, 2], [0.8, 12, 1], [0.8, 9, 1]]) { const [x, q] = inYard(a, b); prism(p, x, q - (k > 1 ? 2.4 : 0), 2.4, 2.4, 2.4, ice[1], ice[0], ice[2]); }
    },
    hormigonera(p, t, n) {
      const M = tones(METAL, t), O = tones([0xc86830, 0xf08444, 0xffa468, 0xffcca4], t), white = dust(0xfff8ec, t), [, y] = big(p, t, 5, 'arena', 'trabajo', panes(M, t, 6.4, [[2, 3], [6.2, 8], [10.4, 5]]), panes(M, t, 6.4, [[2, 4], [6.2, 7], [10.4, 9]], true));
      // silos al fondo y dos bombos
      for (const x of [-4, 4]) { tube(p, CX + x, y - 11, 3, 17 + n, M, 0, () => 1, M[3]); hoop(p, CX + x, y - 11, 3, 13 + n, 0.8, O[2]); }
      const drum = (x, q, r) => {
        for (const s of [-r * 0.8, r * 0.8]) prism(p, CX + x + s, q + 5, 1.2, 1.2, 6, M[2], M[0], M[3]);
        p.ball(CX + x, q, r, r * 0.86, O, 0);
        p.draw(CX + x - r, q - r, CX + x + r, q + r, (a, b) => { const e = (a - CX - x) / r, f = (b - q) / (r * 0.86); return e * e + f * f < 0.92 && Math.abs((((a - CX - x) + (b - q) * 0.7 + 40) % 5) - 1) < 0.8; }, white);
        p.ball(CX + x + r * 0.45, q - r * 0.5, 2.6, 2.1, M[3], 0); p.ball(CX + x + r * 0.45, q - r * 0.5, 1.8, 1.4, dust(0x3c4458, t), 0);
      };
      drum(-7.4, y - 9.5, 6); drum(7.4, y - 9.5, 6); drum(0, y - 5.4, 6.2);
      for (const [a, b] of [[13, 1], [10, 1], [1, 12], [1, 9]]) { const [x, q] = inYard(a, b); prism(p, x, q, 2, 2, 1.6, white, M[1], white); }
    },
    electro(p, t, n) {
      const M = tones(METAL, t), K = dust(HUE.vida, t), E = [0x2c98a0, 0x48c0c0, 0x84e4dc, 0xd4faf4], bolt = key(t, '#c8904c', '#f0c458', '#ffd84c'), strip = (g) => (u, v) => (v > 1 && v < 2.6 && u > 1 && u < 14 ? (u % 2.2 < 1.4 ? tint(GL[g], t) : M[g + 1]) : -1);
      const [, y] = big(p, t, 6, 'menta', 'vida', [strip(2)], [strip(1)]);
      for (const [x, d] of [[0, 13], [-6, 9.6], [6, 9.6], [-10.6, 6.6], [10.6, 6.6], [0, 6.6], [-5, 3.8], [5, 3.8]]) {
        const H = 9 + n; tank(p, CX + x, y - d, 2.7, H, E, t); hoop(p, CX + x, y - d, 2.7, H * 0.55, 0.4, K);
        p.rect(R.snap(CX + x - 0.5), y - d - H - 3, 1, 3, M[1]); p.ball(CX + x, y - d - H - 3.4, 1.4, 1.4, bolt, 0);
      }
      for (const [a, b] of [[13, 1], [9.5, 1], [1, 12], [1, 8.5]]) { const [x, q] = inYard(a, b); tube(p, x, q - 1, 1.3, 4, tones([0x3c9c7c, 0x5cc49c, 0x94e4c0], t), 0, () => 1, M[3]); }
    },
    vidrio(p, t, n) {
      const M = tones(METAL, t), Q = tones(G4, t), hot = tones([0xf0682c, 0xffa83c, 0xffe48c], t), sand = tones([0xd8a85c, 0xf0cc80], t), h = 9;
      const hole = (c) => (u, v) => { const q = Math.hypot((u - c) / 2.6, (v - 3.8) / 2.5); return q > 1.25 ? -1 : q > 1 ? M[3] : v > 4.4 ? hot[1] : hot[2]; };
      const [, y] = big(p, t, h, 'arena', 'trabajo', [hole(4), hole(11)], panes(M, t, 8, [[1.8, 3], [6, 8], [10.2, 4]], true));
      stack(p, CX, y - 12.4, 2.4, 13 + n, t, 'trabajo');
      for (const [x, d, r] of [[-7, 7, 4.6], [7, 7, 4.6], [0, 4.6, 5.4]]) { tube(p, CX + x, y - d + 1, 2.8, 1.6, M, 0, () => 1, M[3]); p.ball(CX + x, y - d - r * 0.75, r, r * 0.9, Q, 0); p.rect(R.snap(CX + x - r * 0.5), R.snap(y - d - r * 1.2), 1.5, 1.5, 0xffffff); }
      for (let i = 0; i < 3; i++) { const [x, q] = inYard(12.6 - i * 2, 0.8); prism(p, x, q, 0.6, 2.6, 5, Q[2], Q[1], Q[3]); }
      { const [x, q] = inYard(2, 11); p.ball(x, q - 1, 3.2, 2, sand, 0); }
    },
    caldera(p, t, n) {
      const M = tones(METAL, t), Q = tones([0xb04c3c, 0xd8684c, 0xf08c6c, 0xffb89c], t), K = dust(HUE.trabajo, t), hot = tones([0xf0682c, 0xffb040, 0xfff0a8], t), coal = tones([0x343c4c, 0x4c5668], t), [, y] = big(p, t, 5, 'gris', 'trabajo', panes(M, t, 6.4, [[2, 3], [6.2, 8], [10.4, 5]]), panes(M, t, 6.4, [[2, 4], [6.2, 7], [10.4, 9]], true));
      for (const [a, b, k] of [[12.6, 7, 19], [7, 12.6, 19], [10.6, 10.6, 20]]) { const [x, q] = on(y, 0, a, b); stack(p, x, q, 2.2, k + n, t, 'trabajo'); }
      for (const [x, d, r, H] of [[-7, 6.6, 5, 11], [7, 6.6, 5, 11], [0, 4.4, 6, 12]]) {
        tube(p, CX + x, y - d, r, H, Q, 0, (v) => 1 - 0.1 * v, M[2]); hoop(p, CX + x, y - d, r, 1, 0.6, M[2]); hoop(p, CX + x, y - d, r * 0.9, H - 1, 0.6, K);
        p.ball(CX + x, y - d - 1, r * 0.5, r * 0.5, M[3], 0); p.ball(CX + x, y - d - 1, r * 0.37, r * 0.37, hot[1], 0);
      }
      for (const [a, b] of [[13, 1.6], [11, 1.8], [12, 1.2], [1.6, 12], [1.8, 10]]) { const [x, q] = inYard(a, b); p.ball(x, q - 1, 1.8, 1.4, coal, 0); }
    },
    vivero(p, t, n) {
      const by = BY - 2, h = 11 + n, s = 16.5, M = tones(METAL, t), K = dust(HUE.vida, t), A = tones([0x2c88b0, 0x48a8cc, 0x74cce8, 0xc4f0fa], t), C = tones([0xd85c6c, 0xff8088, 0xffc4bc], t), O = dust(0xffa86c, t), sand = dust(0xf0d49c, t);
      const wall = (d) => (u, v) => (v > h - 0.7 ? M[3] : v > h - 2 ? (d ? K : mix(K, INK, 0.2)) : u < 0.7 || u > s - 0.7 || Math.abs(u - s / 2) < 0.4 || v < 0.6 ? M[d ? 3 : 1] : v < 2 + Math.sin(u) * 0.5 ? sand : (u + v) % 8 > 7 ? A[3] : v > h * 0.55 ? A[d ? 2 : 1] : A[d ? 1 : 0]);
      base(p, t, BIG_S, false);
      prism(p, CX, by - 2, s, s, h, wall(1), wall(0), (a, b) => (a < 1 || b < 1 || a > s - 1 || b > s - 1 ? M[3] : noise(a, b * 1.6, 2, 8) > 0.66 ? A[3] : A[2]));
      [[-13, 1], [-9.5, 1.5], [-5, 1.1], [5, 1.4], [9.5, 1.1], [13, 1]].forEach(([x, k], i) => { for (const [a, b, c, d] of [[-0.5, -5, 1, 5], [-2, -3.5, 1, 2], [-2, -2, 2, 1], [1, -4.5, 1, 2.5], [0, -2.5, 2, 1]]) p.rect(CX + x + a * k, by - 2 - Math.abs(x) / 2 + b * k - 1, c * k, d * k, i % 2 ? O : C[1]); });
      for (const [x, d, r] of [[-7, 8, 2.6], [7, 8.4, 2.6], [0, 4.4, 2.8], [0, 12, 2.4]]) p.ball(CX + x, by - 2 - h - d, r, r * 0.8, C, 0);
      if (t > 0.4) for (const [x, y] of [[-6, 7], [-7, 9], [7, 8], [8, 5.5]]) p.rect(R.snap(CX + x), R.snap(by - 2 - Math.abs(x) / 2 - y), 0.5, 0.5, 0xffffff);
    },
    ensambla(p, t) {
      const M = tones(METAL, t), O = tones([0xc86830, 0xff8a4c, 0xffb488], t), neon = key(t, '#a87854', '#60ccb0', '#5cf0c8'), slot = dust(0x2c3c5c, t), C = tones([0x2c9484, 0x48c8a8, 0x8cf4d4, 0xe4fff4], t), lights = (c) => (u, v) => (v > 1 && v < 3.4 && u > 1 && u < 14 ? (u % 2.4 < 1.4 && v > 1.5 && v < 2.9 ? c : slot) : -1), [, y] = big(p, t, 6.4, 'gris', 'trabajo', [lights(neon)], [lights(mix(neon, INK, 0.2))]);
      // tres núcleos en sus cunas, bajo un pórtico
      for (const x of [-13, 13]) prism(p, CX + x, y - 6.4, 1.2, 1.2, 17, M[2], M[0], M[3]);
      for (const [x, d, r] of [[-6.6, 7, 3.6], [6.6, 7, 3.6], [0, 4.2, 4.2]]) { tube(p, CX + x, y - d + 1.6, r + 0.8, 1.4, M, 0, () => 1, slot); p.ball(CX + x, y - d - r * 0.7, r, r, C, 0); p.rect(R.snap(CX + x - 1.5), R.snap(y - d - r * 1.2), 1, 1, 0xffffff); }
      p.rect(CX - 14, y - 25, 28, 2, O[2]); p.rect(CX - 14, y - 23, 28, 0.75, O[0]);
      for (const [x, d] of [[-6.6, 14], [6.6, 14], [0, 13]]) { p.rect(CX + x - 0.75, y - 23, 1.5, 23 - d - 2, O[1]); p.rect(CX + x - 2, y - d - 2, 4, 1.5, M[3]); }
      for (const [a, b] of [[13, 1], [9.5, 1], [1, 12], [1, 8.5]]) { const [x, q] = inYard(a, b); prism(p, x, q, 2.2, 2.2, 2, M[2], M[0], neon); }
    },
  };

  // lo que queda de un edificio destruido: muros a medias del color que tuvo, cascotes y, cuando vuelve el verde, hierba
  const WAS = { vivienda: 'crema', pisos: 'naranja', nave: 'cielo', mixta: 'naranja', planta: 'gris', mural: 'lila', escuela: 'crema', bomberos: 'teja', horno: 'teja', estufa: 'teja', caldera: 'teja', prensa: 'arena', hormigonera: 'arena', vidrio: 'arena', acueducto: 'arena', fusor: 'cielo', barco: 'cielo', acuario: 'cielo', drones: 'cielo', electro: 'menta', vivero: 'menta', huerto: 'menta', invernadero: 'menta', depuradora: 'menta', cupula: 'menta', jardin: 'menta', farolas: 'lila', teatro: 'lila', molino: 'crema', termas: 'crema', reloj: 'crema', estacion: 'crema', mercado: 'arena' };
  function ruin(p, t, type) {
    const q = t * 0.55, W = tones(SKIN[WAS[type] || 'gris'], q), inner = W.map((c) => mix(c, 0x4c3c38, 0.42)), S3 = tones([0x8c8c94, 0xacacb0, 0xccccc8], q), K = dust(HUE[(R.BUILDINGS[type] || {}).kind] || HUE.barrio, q), by = BY - 2, s = 10, floor = tones([0x7c7068, 0x948880], q);
    const jag = (u, seed) => 3.5 + noise(u, seed, 1.7, 23) * 11, edge = (v, top, a, b) => (v > top - 0.9 ? b : a);
    base(p, q, 12, false);
    // paredes de atrás por dentro, con algún hueco de ventana
    p.draw(CX - s, by - 24, CX, by - 4, (x, y) => { const b = x - CX + s, v = by - (s + b) / 2 - y; return b >= 0 && b < s && v >= 0 && v < jag(b, 3) && !(b > 3 && b < 5.2 && v > 3 && v < 6); }, (x, y) => { const b = x - CX + s, v = by - (s + b) / 2 - y; return edge(v, jag(b, 3), inner[0], W[2]); });
    p.draw(CX, by - 24, CX + s, by - 4, (x, y) => { const a = s - (x - CX), v = by - (a + s) / 2 - y; return a >= 0 && a < s && v >= 0 && v < jag(a, 9) * 0.7; }, (x, y) => { const a = s - (x - CX), v = by - (a + s) / 2 - y; return edge(v, jag(a, 9) * 0.7, inner[1], W[0]); });
    plane(p, CX, by, s, s, (a, b) => floor[noise(a, b, 1.6, 6) > 0.5 ? 1 : 0]);
    // cascotes, y una viga del color de su función
    const rnd = R.rng(type.length * 31 + 5);
    for (let i = 0; i < 12; i++) { const a = 1 + rnd() * 8, b = 1 + rnd() * 8, r = 0.8 + rnd() * 1.5; p.ball(CX - a + b, by - (a + b) / 2 - r * 0.5, r * 1.2, r, i % 3 ? S3 : W[i % 2], 0); }
    for (const [x, y, k, c] of [[-4, -8.5, 0.5, K], [3.5, -7.5, -0.6, dust(0x7c5434, q)]]) for (let i = 0; i < 9; i += 0.5) p.rect(R.snap(CX + x + i * k), by + y - i, 1, 0.75, c);
    prism(p, CX, by, s, 0, 5, (u, v) => { const h = jag(u, 31) * 0.42; return v < h ? edge(v, h, W[0], W[2]) : -1; }, 0);
    prism(p, CX, by, 0, s, 5, 0, (u, v) => { const h = jag(u, 37) * 0.42; return v < h ? edge(v, h, W[1], W[0]) : -1; });
    if (t > 0.4) for (const [x, y, c] of [[-6.5, -6, 0xffd24d], [4, -8.5, 0], [9.6, -4, 0xff8cb0], [-1, -4, 0]]) bush(p, CX + x, by + y, 1.4, t, c);
  }

  // sin energía: a media luz, tirando a azul
  function shade(p) { const d = p.d; for (let k = 0; k < d.length; k += 4) if (d[k + 3]) { d[k] *= 0.6; d[k + 1] *= 0.64; d[k + 2] *= 0.76; } }

  // averías: hollín, grietas y agujeros
  function damage(p) {
    const d = p.d, rnd = R.rng(17), spots = [[-4, -12, 3], [4, -15, 3.4], [1, -7, 2.4]].concat(p.ox ? [[-12, -14, 3], [11, -18, 3.4], [-3, -26, 3]] : []);
    for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) {
      const k = (j * p.w + i) * 4; if (!d[k + 3]) continue;
      const x = (i + 0.5) / R.PX - p.ox - CX, y = (j + 0.5) / R.PX - p.oy - BY;
      let f = 0.66;
      for (const [a, b, r] of spots) { const q = Math.hypot(x - a, y - b) / r + (noise(x + 20, y + 50, 1, 3) - 0.5) * 0.6; if (q < 0.5) f = Math.min(f, 0.14); else if (q < 1) f = Math.min(f, 0.38); }
      d[k] = d[k] * f + 8; d[k + 1] *= f; d[k + 2] *= f;
    }
    for (const [a, b, r] of spots) for (let n = 0; n < 3; n++) {
      let x = CX + a, y = BY + b; const an = rnd() * 6.3;
      for (let i = 0; i < r * 5; i++) {
        x += Math.cos(an) * 0.5 + (rnd() - 0.5) * 0.7; y += Math.sin(an) * 0.5 + (rnd() - 0.5) * 0.7;
        const k = Math.floor((y + p.oy) * R.PX) * p.w + Math.floor((x + p.ox) * R.PX);
        if (d[k * 4 + 3] === 255) p.put(k, i < 4 ? 0xff9a3c : 0x1c1018, 1);
      }
    }
  }

  // helado: azulado, con nieve en todo lo que mira al cielo y carámbanos
  function freeze(p) {
    const { d, w, h } = p, full = (i, j) => j >= 0 && j < h && d[(j * w + i) * 4 + 3] > 0;
    for (let i = 0; i < w; i++) {
      let top = -1;
      for (let j = 0; j < h; j++) if (full(i, j)) { if (top < 0) top = j; p.put(j * w + i, 0x8cc4f0, 0.42); }
      if (top < 0) continue;
      const q = 3 + Math.floor(noise(i, 3, 4, 81) * 5), ici = noise(i, 9, 1.4, 82) > 0.62 ? 4 : 0;
      for (let j = top; j < top + q; j++) if (full(i, j)) p.put(j * w + i, j < top + q - 1 ? 0xffffff : 0xc0e0fc, 1);
      for (let j = top + q; j < top + q + ici; j++) if (full(i, j)) p.put(j * w + i, 0xe0f6ff, 0.9);
    }
  }

  const cache = new Map();
  R.BUILDING_W = SW; R.BUILDING_H = SH;
  const BIG_W = 44, BIG_H = 64; R.BIG_W = BIG_W; R.BIG_H = BIG_H; // una grande: la esquina de delante cae en el mismo sitio de su lienzo
  R.buildingSprite = function (type, state, painted, look, frozen, huge, lit = 0) {
    const t = Math.round(clamp(look) * 10) / 10, id = [type, state, painted || 0, t, frozen ? 1 : 0, huge ? 1 : 0, lit].join('|');
    let c = cache.get(id);
    if (c) return c;
    if (cache.size > 160) cache.clear();
    const p = huge ? new Px(BIG_W, BIG_H, (BIG_W - SW) / 2, BIG_H - SH) : new Px(SW, SH), { RUIN, BROKEN } = R.CITY_RULES;
    light = lit;
    if (state === RUIN) ruin(p, t, type);
    else { (huge ? BIG : DRAW)[type](p, t, painted); if (lit === 2) shade(p); if (state === BROKEN) damage(p); }
    light = 0;
    if (frozen) freeze(p);
    cache.set(id, (c = p.outline(key(t, '#3c2a24', '#30303c', '#2a3142')).canvas()));
    return c;
  };

  // ---------- cúpula sobre una manzana entera ----------
  // dos lienzos: el cristal, que se pinta casi transparente, y las varillas
  R.domeSprites = (TW, TH) => {
    const w = TW + 5, base = TH + 2, top = 30, glass = new Px(2 * w + 4, top + 2 * base, w + 2, top), bars = new Px(2 * w + 4, top + 2 * base, w + 2, top);
    const up = (x) => -top * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) + 1, low = (x) => base * 0.8 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2));
    const box = [-w - 1, -top, w + 1, base + 1];
    glass.draw(...box, (x, y) => Math.abs(x) < w && y >= up(x) && y <= low(x), (x, y) => (x < 0 && y < up(x * 1.35) + 9 ? 0xffffff : 0x9ce8ff));
    bars.draw(...box, null, (x, y) => {
      if (Math.abs(x) >= w) return -1;
      const u = up(x), l = low(x), near = (a, e = 0.36) => Math.abs(y - a) < e;
      if (near(u, 0.75) || near(l, 0.5)) return 0xf0fcff;
      if (y < u || y > l) return -1;
      const k = (y - 1) / -top, side = Math.sqrt(Math.max(0, 1 - k * k)) * w; // meridianos
      if (k >= 0) for (const m of [-0.5, 0, 0.5]) if (Math.abs(x - m * side) < 0.3) return 0xc8f0ff;
      for (const m of [0.36, 0.72]) { const r = Math.sqrt(1 - m * m); if (Math.abs(x) < w * r && near(-top * m + base * 0.8 * r * Math.sqrt(1 - (x / (w * r)) ** 2) * 0.55)) return 0xc8f0ff; }
      return -1;
    });
    return { glass: glass.canvas(), bars: bars.canvas(), dx: w + 2, dy: top };
  };

  // ---------- habitantes ----------
  const people = {};
  // look: el de un vecino (js/gente.js), para que cada cual lleve su pelo y su piel
  R.personSprite = function (kind, frame, look) {
    const id = kind + frame + (look ? '.' + look.s + look.h + (look.hat ? 1 : 0) : '');
    if (people[id]) return people[id];
    if (kind === 'maquina') {
      // vecino de la capital: un robot pequeño
      const p = new Px(8, 11, 4, 10), M = [0x7488a8, 0xb4c8e0, 0xf0f8ff];
      p.rect(-2.5, -1.5, 5, 1.5, 0x34405c); p.rect(-2.5 + (frame ? 0.5 : 0), -1, 1, 0.5, M[1]); p.rect(0.5 + (frame ? 0.5 : 0), -1, 1, 0.5, M[1]);
      p.rect(-2, -4, 4, 2.5, 0xf4783c); p.rect(-2, -4, 4, 0.5, 0xffb070); p.rect(-2.5, -8, 5, 4, M[1]); p.rect(-2.5, -8, 5, 0.5, M[2]); p.rect(2, -8, 0.5, 4, M[0]);
      p.rect(-2, -7, 4, 2, 0x16284c); p.rect(-1.5, -6.5, 1, 1, 0x5ff4ff); p.rect(0.5, -6.5, 1, 1, 0x5ff4ff); p.rect(0, -9.5, 0.5, 1.5, M[0]); p.rect(-0.25, -10, 1, 1, 0xff5a4d);
      return (people[id] = p.outline(0x1a1220).canvas());
    }
    const p = new Px(8, 11, 4, 10), shirt = hex(R.HUMANS[kind].color), skin = look ? R.LOOKS.SKIN[look.s] : { ingeniero: 0xe8b48f, agricultor: 0x9c6444, artista: 0xf4c8a4 }[kind], hair = look ? R.LOOKS.HAIR[look.h] : { ingeniero: 0x4a2c20, agricultor: 0x241820, artista: 0xc8642c }[kind], bare = look && !look.hat;
    const legs = 0x34487c, a = frame ? 0.5 : 0;
    p.rect(-1.5, -2, 1, 2 - a, legs); p.rect(0.5, -2, 1, 2 - (frame ? 0 : 0.5), legs);
    p.rect(-1.5, -5, 3, 3, shirt); p.rect(0.5, -5, 1, 3, mix(shirt, 0x301830, 0.25)); p.rect(-2, -4.5 + a, 0.5, 2, skin); p.rect(1.5, -4.5 + (0.5 - a), 0.5, 2, skin);
    p.ball(0, -6.5, 1.7, 1.6, skin, 0); p.rect(-1.5, -8.5, 3, 1.2, hair); p.rect(-0.5, -6.5, 0.5, 0.5, 0x241820); p.rect(1, -6.5, 0.5, 0.5, 0x241820);
    if (!bare && kind === 'ingeniero') { p.rect(-1.5, -9, 3, 1.5, 0xffd03c); p.rect(-2, -7.5, 4, 0.5, 0xe0a020); }
    if (kind === 'agricultor') { if (!bare) { p.rect(-1, -9, 2, 1, 0xf0d080); p.rect(-2.5, -8, 5, 0.5, 0xd8a850); } p.rect(-1, -4, 2, 2, 0x4c6cb0); }
    if (kind === 'artista') { if (!bare) { p.rect(-1.5, -9, 3, 1, 0x8c3cc8); p.rect(-2, -8.5, 1, 0.5, 0x8c3cc8); } p.rect(2, -4, 0.5, 2, 0x7a4a28); p.rect(2, -4.5, 0.5, 0.5, 0x5ff4ff); }
    return (people[id] = p.outline(0x1a1220).canvas());
  };
})();
