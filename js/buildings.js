// Dibujo de la CIUDAD: edificios isométricos, su suelo y sus habitantes.
// Los materiales cambian con el aspecto: chapa oxidada → ladrillo → revoque y colores vivos.
(function () {
  const R = (window.R = window.R || {});
  const { Px, key, pal, step, noise, mix, hex, clamp, smooth } = R.art;

  const SW = 28, SH = 40, CX = SW / 2, BY = SH - 2;
  const ramp = (t, a, b, c) => key(t, pal(a), pal(b), pal(c));
  const darker = (r, f) => r.map((c) => mix(c, 0x140c1c, f));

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

  // pared según el momento: chapa ondulada, ladrillo o revoque
  function wall(t, C, k) {
    const rust = [0x6e2c18, 0xa04c24];
    return (u, v, b) => {
      const n = noise(u + 9, v + 30, 1.8, 41);
      if (t < 0.35) {
        if (n > 0.6 + t) return rust[n > 0.72 + t ? 0 : 1];
        return step(0.55 + (Math.floor(u * 2) % 2 ? 0.16 : -0.12) + (Math.abs(v - 6) < 0.3 ? -0.35 : 0), C, 0.3, b);
      }
      if (t < 0.72) {
        const row = Math.floor(v / 1.5), joint = v % 1.5 < 0.5 || (u + (row % 2) * 1.5) % 3 < 0.5;
        return joint ? C[1] : step(0.6 + (noise(Math.floor((u + (row % 2) * 1.5) / 3) * 5, row * 5, 1, 12) - 0.5) * 0.5, C, 0, b);
      }
      return step(0.52 + v * 0.03 + (n - 0.5) * 0.16, C, k, b);
    };
  }
  // ventana dentro de una cara: devuelve el color del punto, o -1 si cae fuera
  function windowAt(u, v, u0, v0, w, h, frame, lit) {
    const a = u - u0, b = v - v0;
    if (a < -0.5 || b < -0.5 || a >= w + 0.5 || b >= h + 0.5) return -1;
    if (a < 0 || b < 0 || a >= w || b >= h || Math.abs(a - w / 2) < 0.26) return frame;
    return b > h * 0.5 ? lit[1] : lit[0];
  }
  const LIT = [0xffb84c, 0xffeca0];
  const over = (base, ...parts) => (u, v, b) => { for (const f of parts) { const c = f(u, v, b); if (c >= 0) return c; } return base(u, v, b); };

  const concrete = (t) => ramp(t, '3a2c28 54423a 705a4c 8c7660', '4c4848 6a6664 8c8880 aca89c', '5c6480 8890a8 b4bccc dce4ec');
  const slab = (p, t, s, h = 1.5) => {
    const C = concrete(t);
    prism(p, CX, BY, s, s, h, (u, v) => (v > h - 0.5 ? C[3] : C[2]), (u, v) => (v > h - 0.5 ? C[2] : C[1]), (a, b, d) => step(0.72 + (noise(a, b, 2, 5) - 0.5) * 0.4, C, smooth(t), d));
  };

  const STEEL = (t) => ramp(t, '2c2826 4c4640 746a5c 9c907c c4b494', '343c50 566478 8090a0 acbcc4 dce8e4', '3c5490 6c8cc8 a4c4ec d4e8fc ffffff');

  // ---------- edificios ----------
  const DRAW = {
    vivienda(p, t, painted) {
      const S = smooth(t), s = 10.5, h = 12, by = BY - 1.5 - 1, k = 0.3 + S * 0.5;
      const W = painted ? pal('8c2460 c43c80 ec5c9c ff84b8 ffb0d0').map(hex) : ramp(t, '4c3c34 68564a 887460 a89078 c4ac90', '6c3c30 94543c b87050 d08c64 e4a87c', 'b08c6c d4b088 f0d4a4 fce8c0 fff8e0');
      const F = painted ? pal('a8641c e09c24 ffc83c ffe47c').map(hex) : ramp(t, '3c2420 5c3428 844830 a86440', '542820 803c2c ac543c cc7450', '8c1c34 c43044 ec5054 ff8478');
      slab(p, t, 12);
      const frame = painted ? 0xfff4e0 : key(t, '#2c201c', '#e0c8a0', '#ffffff'), dark = darker(W, 0.28);
      const L = wall(t, W, k), Rr = wall(t, dark, k), art = painted && ((u, v) => {
        // dibujos de los artistas: flores y olas
        for (const [a, b, c] of [[1.2, 1.8, 0x5ff4ff], [9.2, 1.8, 0xffd24d], [5.2, 2, 0xfff4e0]]) { const q = Math.hypot(u - a, v - b); if (q < 0.5) return 0xffd24d; if (q < 1.3) return c; }
        return Math.abs(v - 7.4 - 0.5 * Math.sin(u * 1.6)) < 0.4 ? 0x5ff4ff : -1;
      });
      const kk = 1.05, roofTop = (b) => h + kk * Math.min(b, s - b);
      // la cara derecha acaba en el triángulo del tejado
      p.draw(CX, by - h - s, CX + s, by, (x, y) => { const u = x - CX, v = by - u / 2 - y; return u >= 0 && u < s && v >= 0 && v < roofTop(u); }, (x, y, d) => {
        const u = x - CX, v = by - u / 2 - y;
        if (u > 1.4 && u < 5.2 && v < 6.4) return u < 2 || u > 4.6 || v > 5.8 ? frame : u > 4 && Math.abs(v - 3) < 0.4 ? 0xffe08a : key(t, '#54402c', '#3c6464', painted ? '#38a0c8' : '#2f8fa8');
        const q = Math.hypot(u - s / 2, v - h - 1.4); if (q < 1.5) return q > 1 ? frame : LIT[1];
        const c = windowAt(u, v, 6.6, 2.4, 2.5, 3, frame, LIT); if (c >= 0) return c;
        const e = windowAt(u, v, 2.2, 8.2, 2.5, 2.6, frame, LIT); if (e >= 0) return e;
        const g = windowAt(u, v, 6.6, 8.2, 2.5, 2.6, frame, LIT); return g >= 0 ? g : Rr(u, v, d);
      });
      const wins = [[1.4, 2.6], [6.4, 2.6], [1.4, 8], [6.4, 8]].map(([a, b]) => (u, v) => windowAt(u, v, a, b, 2.5, 2.8, frame, LIT));
      const boxes = (u, v) => (t > 0.5 && v > 1.6 && v < 2.2 && ((u > 1 && u < 4.4) || (u > 6 && u < 9.4)) ? [0x3fc84a, 0xff6a8c, 0x3fc84a, 0xffd03c][Math.floor(u * 2) % 4] : -1);
      prism(p, CX, by, s, 0, h, over(L, ...wins, boxes, ...(art ? [art] : [])), 0);
      // tejado: la vertiente que mira a la izquierda, con alero
      const eave = 1, ry = by - h + 0.6;
      p.draw(CX - s - eave, ry - s * 1.7, CX + s, ry + 2, (x, y) => {
        const d = x - CX, b = (ry - y + d / 2) / (1 + kk), a = b - d; return b >= -0.6 && b < s / 2 && a >= -eave && a < s + eave;
      }, (x, y, q) => {
        const d = x - CX, b = (ry - y + d / 2) / (1 + kk), a = b - d + 2, row = Math.floor((b + 0.6) / 1);
        if (b > s / 2 - 0.45) return F[3];
        if (t < 0.35) return noise(a, b * 2, 2.4, 9) > 0.6 ? F[0] : a % 3 < 0.5 ? F[1] : F[2];
        return (b + 0.6) % 1 < 0.3 ? F[0] : (a + (row % 2)) % 2 < 0.5 ? F[1] : step(0.6 + b * 0.06, F, k, q);
      });
      // borde del tejado sobre la fachada derecha
      p.draw(CX - 1, by - h - s * 1.3, CX + s + 1.5, by, (x, y) => { const u = x - CX, v = by - u / 2 - y; return u >= -0.6 && u < s + 0.8 && Math.abs(v - roofTop(clamp(u, -1, s + 1)) - 0.3) < 0.75; }, F[1]);
      prism(p, CX - 2, by - h - 5, 2, 2, 4.5, F[2], F[0], F[3]);
      p.rect(CX - 3.5, by - h - 11.2, 3, 1, 0x2a1a24);
    },

    planta(p, t) {
      const S = smooth(t), k = 0.4 + S * 0.4;
      const M = ramp(t, '34302e 54504a 7c7466 a4987e ccbc98', '343c50 566478 8090a0 acbcc4 dce8e4', '3c5490 6c8cc8 a4c4ec d4e8fc ffffff');
      const G = ramp(t, '4c1c54 7c3078 b04c94 d880ac', '541c74 8c34a4 c454cc f090e4', '6420a4 a040e0 d874ff f8b8ff'), Y = key(t, '#c8902c', '#f0b838', '#ffd03c');
      slab(p, t, 12.5);
      const by = BY - 1.5;
      const hazard = (u, v) => (v > 1 && v < 2 ? (Math.floor((u + v) / 1.2) % 2 ? 0x201820 : Y) : -1);
      prism(p, CX, by - 0.5, 11.5, 11.5, 3, over((u, v, b) => step(0.6, M, k, b), hazard), over((u, v, b) => step(0.35, M, k, b), hazard), (a, b, d) => (a % 3 < 0.5 || b % 3 < 0.5 ? M[1] : step(0.6 + (noise(a, b, 2, 8) - 0.5) * 0.3 * S, M, k, d)));
      // torre de refrigeración
      tube(p, CX - 3.5, by - 10.5, 5.4, 14.5, M, k, (v) => 1 - 0.75 * v + 0.62 * v * v, 0x2a2030);
      p.ball(CX - 3.5, by - 25.2, 3.7, 1.5, G[1], 0); p.ball(CX - 3.2, by - 24.9, 2.8, 1, G[2], 0);
      for (const v of [4, 9]) p.draw(CX - 9, by - 24, CX + 2, by - 8, (x, y) => { const r = 5.4 * (1 - 0.75 * v / 14.5 + 0.62 * (v / 14.5) ** 2), e = (x - CX + 3.5) / r; return Math.abs(e) <= 1 && Math.abs(y - (by - 10.5 - v + (r / 2) * Math.sqrt(1 - e * e))) < 0.4; }, v === 4 ? Y : M[1]);
      // depósito de gas con su nivel
      tube(p, CX + 5.5, by - 6.5, 3, 7, G, k);
      p.ball(CX + 5.5, by - 13.5, 3, 2.4, G, k);
      p.rect(CX + 3.6, by - 13, 0.5, 5, 0xffffff, 0.7);
      p.rect(CX + 3, by - 8.4, 5, 0.5, M[1]);
      // tubería y luces
      p.rect(CX - 0.5, by - 8.5, 4, 1.5, M[3]); p.rect(CX - 0.5, by - 7.5, 4, 0.5, M[1]);
      for (const [x, y] of [[-6, -3.6], [-4, -2.6], [4, -2.6]]) p.rect(CX + x, by + y - 1.4, 1, 1, 0x5ff4ff);
    },

    // máquinas de la fábrica: el nivel (1 a 3) les suma cuerpo y chimeneas
    prensa(p, t, lv) {
      const k = 0.4, by = BY - 1.5, n = lv || 1, M = STEEL(t), Y = ramp(t, '6c3414 a0541c c87428 e09a48', 'a87418 d89c28 f4c040 ffe07c', 'c88c10 f0b01c ffd03c fff090');
      slab(p, t, 12.5);
      prism(p, CX, by, 11, 11, 3 + n, (u, v, b) => (v > 1 && v < 2 ? (Math.floor((u + v) / 1.2) % 2 ? 0x201820 : Y[2]) : step(0.6, M, k, b)), (u, v, b) => (v > 1 && v < 2 ? (Math.floor((u + v) / 1.2) % 2 ? 0x201820 : Y[1]) : step(0.35, M, k, b)), M[3]);
      const y = by - 3 - n;
      for (const [x, d] of [[-8, 5.5], [0, 9.5], [8, 5.5], [0, 1.5]]) prism(p, CX + x, y - d + 1, 1, 1, 12, M[3], M[1], M[4]);
      // bloques hechos y pistón
      prism(p, CX, y - 3, 3.5, 3.5, 2.5, 0xa89880, 0x74685c, 0xc8b8a0);
      prism(p, CX, y - 8, 3, 3, 3.5, M[4], M[2], M[4]);
      prism(p, CX, y - 11.5 + 2, 9.5, 9.5, 3, Y[2], Y[1], (a, b, d) => (a % 4 < 0.6 ? Y[1] : step(0.75, Y, k, d)));
      if (n > 1) prism(p, CX - 4, y - 16, 3, 3, 3, M[3], M[1], M[4]);
      if (n > 2) { prism(p, CX + 5, y - 15.5, 3, 3, 5, 0xc43044, 0x8c1c34, 0xff8478); p.rect(CX + 3.5, y - 18, 3, 0.5, 0xffffff); }
    },
    horno(p, t, lv) {
      const n = lv || 1, by = BY - 1.5, h = 8 + n, B = ramp(t, '4c241c 743828 9c5034 b86c48', '6c2c20 9c4430 c8644c e08c6c', '8c3428 c85040 ec7860 ffa48c'), dark = darker(B, 0.28), M = STEEL(t);
      const brick = (C) => (u, v) => { const q = Math.floor(v / 1.5); return v % 1.5 < 0.5 || (u + (q % 2) * 1.5) % 3 < 0.5 ? C[0] : C[1 + ((Math.floor((u + (q % 2) * 1.5) / 3) * 7 + q * 3) % 3)]; };
      const mouth = (u, v) => { const q = Math.hypot((u - 5.5) / 3.4, Math.max(0, v - 3) / 3); return q > 1.25 || v < 0.5 ? -1 : q > 1 ? M[1] : v > 4.5 ? 0xff7c2c : v > 2.5 ? 0xffb84c : 0xfff0a0; };
      slab(p, t, 12.5);
      prism(p, CX, by, 11, 11, h, over(brick(B), mouth), over(brick(dark), (u, v) => (Math.abs(v - h + 1.5) < 0.5 ? M[1] : -1)), (a, b) => (a < 1 || b < 1 ? B[3] : B[1]));
      for (let i = n - 1; i >= 0; i--) {
        const x = CX - 4 + i * 4, y = by - h - 6 + (i === 1 ? -2.5 : 0);
        tube(p, x, y, 1.9, 9, M, 0.4, () => 1, 0x1c1418);
        p.rect(x - 1.5, y - 8, 3, 1, 0xc43044);
      }
    },
    fusor(p, t, lv) {
      const n = lv || 1, by = BY - 1.5, M = STEEL(t), A = pal('104878 1c78b4 38a8dc 80dcf8 e0fcff').map(hex);
      slab(p, t, 12.5);
      prism(p, CX, by - 0.5, 11, 11, 2.5, M[2], M[1], M[3]);
      const big = 5 + n * 0.5, H = 11 + n * 1.5;
      if (n > 2) tube(p, CX - 6.5, by - 12, 3, 12, A, 0.4, () => 1, M[4]);
      tube(p, CX - 1, by - 9, big, H, A, 0.5, () => 1, M[4]);
      p.ball(CX - 1, by - 9 - H, big * 0.6, big * 0.3, A[4], 0);
      for (const v of [0, H * 0.5, H]) p.draw(CX - 9, by - 24, CX + 7, by - 4, (x, y) => { const e = (x - CX + 1) / (big + 0.4); return Math.abs(e) <= 1 && Math.abs(y - (by - 9 - v + (big / 2) * Math.sqrt(1 - e * e))) < 0.6; }, M[3]);
      for (const [x, y] of [[-3, -14], [0, -12], [1.5, -16]]) p.rect(CX + x, by + y, 1, 1, 0xffffff, 0.8);
      if (n > 1) { tube(p, CX + 7, by - 6.5, 2, 9, ramp(t, '54504a 7c7466 ccbc98 ece0c4', '566478 90a4b4 dce8e4 ffffff', '6c8cc8 a4c4ec e8f4ff ffffff'), 0.4, () => 1, 0x5ff4ff); }
      p.rect(CX + 2, by - 4.5, 4, 1, M[4]); p.rect(CX + 5, by - 5.5, 1, 2, 0x5ff4ff);
    },
    hormigonera(p, t, lv) {
      const n = lv || 1, by = BY - 1.5, M = STEEL(t), O = ramp(t, '6c3414 a0541c c87428 e09a48', 'a85818 d87c28 f4a040 ffc87c', 'c86010 f08420 ffa83c ffd890');
      slab(p, t, 12.5);
      prism(p, CX, by, 11, 11, 3, M[3], M[1], M[2]);
      for (const x of [-6, 5]) prism(p, CX + x, by - 5, 1.5, 1.5, 8, M[4], M[2], M[4]);
      const r = 6 + n * 0.7, y = by - 13;
      p.ball(CX, y, r, r * 0.85, O, 0.5, O[0]);
      p.draw(CX - r, y - r, CX + r, y + r, (x, q) => { const e = (x - CX) / r, f = (q - y) / (r * 0.85); return e * e + f * f < 0.9 && Math.abs(((x - CX) + (q - y) * 0.7 + 40) % 5 - 1) < 0.9; }, 0xf0ece0, 0.85);
      p.ball(CX + r * 0.55, y - r * 0.55, 2.6, 2.2, 0x2a2030, 0);
      if (n > 1) prism(p, CX - 6, by - 17, 2.5, 2.5, 6, M[3], M[1], 0x8c7660);
      if (n > 2) tube(p, CX + 8, by - 12, 1.6, 12, M, 0.4, () => 1, 0x1c1418);
    },
    electro(p, t, lv) {
      const n = lv || 1, by = BY - 1.5, M = STEEL(t), E = pal('083c54 0c7c94 28c4d4 8cfcf4 ffffff').map(hex);
      slab(p, t, 12.5);
      prism(p, CX, by, 11, 11, 4, (u, v) => (v > 2 && v < 3 && u % 3 < 1.5 ? 0x5ff4ff : M[2]), M[1], M[3]);
      const spots = [[-5, -9], [5, -9], [0, -13], [0, -6]].slice(0, n + 1);
      spots.sort((a, b) => a[1] - b[1]);
      for (const [x, y] of spots) {
        tube(p, CX + x, by + y, 2.8, 11, E, 0.5, () => 1, M[4]);
        for (const v of [1, 5, 9]) p.rect(CX + x - 3, by + y - v, 6, 0.5, 0xc87428);
        p.rect(CX + x - 0.5, by + y - 15, 1, 4, M[4]); p.ball(CX + x, by + y - 15, 1.2, 1.2, 0xffd03c, 0);
      }
    },

    huerto(p, t) {
      const W = ramp(t, '3a2418 54341f 70482a 8c603a', '54341f 7c5030 a06c40 c08c58', '7c4420 a8642c d08c40 f0b464'), E = ramp(t, '2a1a12 3c261a 503423', '34201a 4c3020 68442c', '44281c 643c24 845430');
      const V = ramp(t, '26401c 3c5c28 5c7c34 88a048', '1f5a30 338040 58a84c 94cc60', '148038 28b044 5ce050 b4ff74');
      const by = BY - 0.5, s = 12.5;
      const plank = (C) => (u, v) => (v % 1.5 < 0.5 ? C[0] : u % 6 < 0.5 ? C[0] : v > 2.4 ? C[3] : C[2]);
      prism(p, CX, by, s, s, 3, plank(W), plank(darker(W, 0.25)), W[3]);
      plane(p, CX, by - 3.4, s - 1, s - 1, (a, b, d) => step(0.5 + (a % 3.8 < 1.4 ? -0.35 : 0.2) + (noise(a, b, 1, 7) - 0.5) * 0.5, E, 0.8, d));
      // hileras: cuanto más limpio el mundo, más frondosas
      const kinds = [0xff5a4d, 0xffd03c, 0xff5a4d];
      for (let i = 2; i >= 0; i--) for (let j = 3; j >= 0; j--) {
        const a = 2.4 + i * 3.8, b = 1.6 + j * 2.8, x = CX - a + b, y = by - 4 - (a + b) / 2, g = 1.35 + t * 0.75;
        if (i === 1) { // maíz: alto y fino
          p.rect(x - 0.5, y - 3 - g, 1, 3 + g, V[1]); p.rect(x - 1.5, y - 2 - g, 1, 1.5, V[2]); p.rect(x + 0.5, y - 3 - g, 1, 1.5, V[3]); p.rect(x - 0.5, y - 4 - g, 1, 1.5, kinds[1]);
        } else {
          p.ball(x, y - g * 0.7, g * 1.15, g, V, 0.4, V[0]);
          p.rect(x + (j % 2 ? 0.5 : -1), y - g * 0.7, 1, 1, kinds[i]); p.rect(x + (j % 2 ? 0.5 : -1), y - g * 0.7, 0.5, 0.5, 0xffe0d0);
        }
      }
    },

    mural(p, t) {
      const C = concrete(t), A = 14, B = 3, h = 17.5, cx = CX + 5.5, by = BY - 3.6;
      slab(p, t, 12, 1.5);
      const scene = (a, v) => {
        const u = A - a, w = h - v; // u: de izquierda a derecha; w: desde arriba
        if (u < 0.5 || u > A - 0.5 || v < 1 || w < 0.5) return 0xfff8e8;
        const face = (x, y, r) => Math.hypot(u - x, v - y) < r;
        if (u > 2.6 && u < 5.6 && v > 2.5 && v < 7.5) { // el robot
          if (v > 5) return v > 5.6 && v < 6.8 && u > 3 && u < 5.2 ? ((u > 3.4 && u < 3.9) || (u > 4.4 && u < 4.9) ? 0x5ff4ff : 0x1c2c58) : 0xe8f0ff;
          return v > 3.2 ? 0xff8c3c : 0x4c5c90;
        }
        if (u > 5.6 && u < 7 && Math.abs(v - 4.6) < 0.4) return 0xf2b48c; // de la mano
        if (u > 6.8 && u < 8.6 && v > 2.5) { if (v < 3.6) return 0x3c4c9c; if (v < 5.2) return 0xff3c6c; if (v < 6.6) return 0xf2b48c; if (v < 7.3) return 0x5c2c24; }
        if (face(10.4, 12.6, 2.1)) return 0xffe03c; if (face(10.4, 12.6, 2.9)) return 0xffa83c;
        const hill = 4 + 1.4 * Math.sin(u * 0.7 + 1), far = 7 + 1.6 * Math.sin(u * 0.5 + 3.4);
        if (v < hill) return (u * 2 | 0) % 5 === 0 && v > hill - 1 ? 0xff8cc0 : 0x2fb04c; if (v < far) return 0x7cdc5c;
        const arc = Math.hypot(u - 3, v - 7); // arcoíris
        if (arc > 4 && arc < 7) return [0xff5a6c, 0xffc83c, 0x4ce08c][Math.floor(arc) - 4];
        return w < 4 ? 0x8c5cf0 : w < 7 ? 0xc870f0 : 0xff9cc8;
      };
      prism(p, cx, by, A, B, h, scene, (u, v) => (v % 3 < 0.5 ? C[0] : C[1]), C[3]);
      // escalera y botes de pintura
      p.draw(CX + 5, by - 14, CX + 12, by + 2, (x, y) => { const d = x - CX - 8.6 + (y - by) * 0.12; return y > by - 13 && y < by && (Math.abs(d + 1.3) < 0.35 || Math.abs(d - 1.3) < 0.35 || (Math.abs(d) < 1.3 && ((y - by) % 2 + 2) % 2 < 0.5)); }, W0(t));
      for (const [x, y, c] of [[-4.5, 1.2, 0xff5a8c], [-2, 2.2, 0xffd03c], [0.6, 3, 0x4cc8f0]]) { p.rect(CX + x, by + y - 2, 2, 2, C[3]); p.rect(CX + x + 1.5, by + y - 2, 0.5, 2, C[1]); p.rect(CX + x, by + y - 2.5, 2, 0.5, c); p.rect(CX + x + 0.5, by + y - 1.5, 0.5, 1, c); }
    },

    cupula(p, t) {
      const M = ramp(t, '4c443c 746858 a09078 ccbc9c', '4c5870 7488a0 a8bcc8 dcecec', '4468b0 80a8e4 bcdcfc ffffff'), S = smooth(t), y = BY - 7, r = 12.4;
      const V = ramp(t, '26501c 3c7028 6c9c3c a0c454', '1f6030 38904c 68b858 a4dc6c', '148038 30bc4c 6cec5c c0ff84');
      tube(p, CX, y, 13, 2.5, M, 0.4 + S * 0.4, undefined, M[3]);
      p.ball(CX, y - 2.5, 11.6, 5.8, V[1], 0); p.draw(CX - 12, y - 9, CX + 12, y + 4, (a, b) => ((a - CX) / 11.6) ** 2 + ((b - y + 2.5) / 5.8) ** 2 <= 1, (a, b, d) => step(noise(a, b, 2, 4), V, 0.6, d));
      p.rect(CX + 2.5, y - 8, 1, 5, 0x7a4a38); p.ball(CX + 3, y - 9.5, 3.6, 3.2, V, 0.4, V[0]);
      p.ball(CX - 5, y - 3.5, 2, 1.5, V, 0.4, V[0]); p.rect(CX - 5.5, y - 4, 1, 1, 0xff6a8c); p.rect(CX - 2, y - 1.5, 1, 1, 0xffd03c); p.rect(CX + 7, y - 2.5, 1, 1, 0xffffff);
      // cristal: teselas triangulares y brillo
      const g = key(t, '#a8c0a0', '#90e0d0', '#8cf0ff'), top = y - 2.5, H = 14, on = (a, b) => { const e = (a - CX) / r; return Math.abs(e) <= 1 && b >= top - H * Math.sqrt(1 - e * e) && b <= top + (r / 2) * Math.sqrt(1 - e * e); };
      p.draw(CX - r, top - H, CX + r, top + 7, on, g, 0.3);
      p.draw(CX - r, top - H, CX + r, top + 7, on, (a, b) => {
        const e = (a - CX) / r, v = (top + 6 * Math.sqrt(1 - e * e) - b) / (H + 6 * Math.sqrt(1 - e * e)), q = e / Math.max(0.15, Math.sqrt(1 - clamp(v) ** 2));
        return Math.abs(((v * 4) % 1) - 0.5) > 0.46 || Math.abs((((q * 2.5 + v * 2) % 1) + 1) % 1 - 0.5) > 0.46 ? 0xffffff : -1;
      }, 0.45);
      p.draw(CX - r, top - H, CX + r, top + 7, (a, b) => on(a, b) && Math.hypot(a - CX - 1.5, (b - top) * 0.92 - 0.5) > 11.2 && a < CX - 3 && b < top - 2, 0xffffff, 0.75);
      p.ball(CX, top - H, 1.4, 1, M, 0.3);
    },

    estufa(p, t) {
      const M = ramp(t, '2c2420 4c4038 706050 988470', '343448 54586c 8088a0 b0b8c8', '34488c 5878c0 88b0ec c8e4ff'), k = 0.4, by = BY - 1.5, Y = key(t, '#c8902c', '#f0b838', '#ffd03c');
      slab(p, t, 12);
      for (const [x, y] of [[-8, -4], [8, -4], [0, -9]]) { p.rect(CX + x - 0.5, by + y - 5, 1, 5, M[1]); p.ball(CX + x, by + y - 5.5, 1.2, 1.2, [0xc84c1c, 0xff9c38, 0xfff0a0], 0); }
      tube(p, CX, by - 6, 7, 3, M, k);
      tube(p, CX, by - 9, 5.6, 11, M, k, (v) => 1 - 0.25 * v, M[1]);
      // rejilla al rojo
      p.draw(CX - 4, by - 18, CX + 4, by - 6, (x, y) => ((x - CX) / 3.6) ** 2 + ((y - by + 11.5) / 4.4) ** 2 < 1, 0x3c1410);
      p.draw(CX - 4, by - 18, CX + 4, by - 6, (x, y) => ((x - CX) / 3) ** 2 + ((y - by + 11.5) / 3.8) ** 2 < 1, (x, y) => { const f = (y - by + 15.3) / 7.6 + (noise(x, y, 1.1, 6) - 0.5) * 0.7; return f > 0.7 ? 0xfff0a0 : f > 0.4 ? 0xffb030 : 0xf0601c; });
      for (const x of [-1.5, 0.5]) p.rect(CX + x, by - 15, 0.5, 7, 0x3c1410);
      p.rect(CX - 5.5, by - 18, 11, 1, Y); p.rect(CX - 2, by - 25, 4, 5, M[2]); p.rect(CX - 2, by - 25, 1, 5, M[3]); p.rect(CX - 3, by - 26, 6, 1.5, M[1]);
    },

    escuela(p, t) {
      const S = smooth(t), k = 0.3 + S * 0.5, by = BY - 1.5, s = 11, h = 8.5, frame = key(t, '#2c201c', '#e0c8a0', '#ffffff');
      const W = ramp(t, '4c3c30 6c5644 8c7458 ac9474', '80502c b07c40 d8a458 f0c47c', 'd08c34 f4b848 ffd86c fff0ac'), F = ramp(t, '28302c 3c4840 546458 748474', '1c4454 2c6474 408898 60b0b8', '1c44a0 2c6cd8 4c98f8 90ccff');
      slab(p, t, 12.5);
      const win = (u0) => (u, v) => windowAt(u, v, u0, 2.4, 2.2, 3.4, frame, LIT);
      prism(p, CX, by, s, s, h, over(wall(t, W, k), win(1), win(4.4), win(7.8)), over(wall(t, darker(W, 0.25), k), (u, v) => (u > 1 && u < 5 && v < 5.6 ? (u < 1.5 || u > 4.5 || v > 5 || Math.abs(u - 3) < 0.26 ? frame : key(t, '#5c3420', '#a04830', '#d83c4c')) : -1), win(6.2)), F[1]);
      // tejado a cuatro aguas
      for (let i = 0; i < 5; i += 0.5) plane(p, CX, by - h - i - i * 0.5, s + 0.8 - i * 1.6, s + 0.8 - i * 1.6, (a, b) => (b < a ? F[i % 1 ? 1 : 2] : F[i % 1 ? 2 : 3]));
      // torre con reloj y campana
      prism(p, CX, by - h - 5, 3, 3, 8, over(step.bind(0, 0.7, W, 0), (u, v) => { const q = Math.hypot(u - 1.5, v - 4); return q < 1.4 ? (q > 1 ? 0x2c2030 : 0xffffff) : -1; }), over(step.bind(0, 0.45, W, 0), (u, v) => (u > 0.8 && u < 2.3 && v > 2.4 && v < 5.6 ? (v < 4.2 ? 0xffd03c : 0x3c2830) : -1)), F[2]);
      for (let i = 0; i < 3.5; i += 0.5) plane(p, CX, by - h - 13 - i * 1.4, 3.6 - i, 3.6 - i, i % 1 ? F[2] : F[3]);
      p.rect(CX - 0.25, by - h - 22, 0.5, 4, 0x3c3444); p.rect(CX + 0.25, by - h - 22, 3, 2, 0xf04c5c);
    },

    bomberos(p, t) {
      const S = smooth(t), k = 0.3 + S * 0.5, by = BY - 1.5, s = 11.5, h = 9.5, frame = key(t, '#a89078', '#f0e0c8', '#ffffff');
      const W = ramp(t, '481c14 6c2c1c 8c4028 a85c3c', '6c1c20 a03030 cc4840 e87058', 'a01838 dc2c40 ff5050 ff9080'), C = concrete(t);
      slab(p, t, 12.5);
      const door = (u, v) => (u > 1.6 && u < 9.8 && v < 6.8 ? (u < 2.1 || u > 9.3 || v > 6.3 ? frame : v > 4.6 ? (Math.floor(u) % 2 ? LIT[1] : LIT[0]) : v % 1 < 0.5 ? C[2] : C[3]) : v > 7.4 && v < 8.6 ? 0xffd03c : -1);
      prism(p, CX, by, s, s, h, over(wall(Math.max(t, 0.36), W, k), door), over(wall(Math.max(t, 0.36), darker(W, 0.28), k), (u, v) => windowAt(u, v, 1.6, 4.6, 2.4, 3, frame, LIT), (u, v) => windowAt(u, v, 5.4, 4.6, 2.4, 3, frame, LIT), (u, v) => (v < 0.8 ? C[1] : -1)), C[2]);
      plane(p, CX, by - h - 0.5, s - 1, s - 1, (a, b, d) => step(0.45 + (noise(a, b, 2, 5) - 0.5) * 0.3, C, k, d));
      // torre de mangueras y sirena
      prism(p, CX + 3.5, by - h - 6, 3.4, 3.4, 10, over(wall(Math.max(t, 0.36), W, k), (u, v) => windowAt(u, v, 0.8, 6, 1.8, 2.4, frame, LIT)), over(wall(Math.max(t, 0.36), darker(W, 0.28), k), (u, v) => (u > 1.2 && u < 2.2 && v > 1 && v < 8 ? 0xe8d49c : -1)), frame);
      p.ball(CX + 3.5, by - h - 19.6, 1.6, 1.6, [0xb81c2c, 0xff4c4c, 0xffd0c0], 0); p.rect(CX - 6, by - h - 8, 3, 2, C[3]); p.rect(CX - 6, by - h - 6, 3, 0.5, C[0]);
    },

    plaza(p, t) {
      const C = concrete(t), S = smooth(t), y = BY - 8.5, V = ramp(t, '26401c 3c5c28 5c7c34 88a048', '1f5a30 338040 58a84c 94cc60', '148038 28b044 5ce050 b4ff74'), A = [0x1c70d0, 0x38a8f4, 0x88e0ff];
      prism(p, CX, BY, 13, 13, 1.5, C[2], C[1], (a, b, d) => ((Math.floor(a / 2.2) + Math.floor(b / 2.2)) % 2 ? step(0.85, C, S, d) : step(0.6, C, S, d)));
      for (const [a, b] of [[11, 11], [11, 2], [2, 11]]) { const x = CX - a + b, q = BY - 2 - (a + b) / 2; p.rect(x - 0.5, q - 4, 1, 4, 0x7a4a34); p.ball(x, q - 5.5, 2.5, 2.4, V, 0.3, V[0]); }
      tube(p, CX, y + 0.5, 7.2, 2, C, 0.4, undefined, C[3]); p.ball(CX, y - 1.5, 6.2, 3, A[0], 0); p.ball(CX, y - 1.2, 5.6, 2.5, A[1], 0);
      p.rect(CX - 1, y - 6, 2, 5, C[2]); p.ball(CX, y - 6, 3.4, 1.4, C[3], 0); p.ball(CX, y - 6.3, 2.8, 0.9, A[2], 0);
      // chorro
      p.rect(CX - 0.5, y - 12, 1, 5.5, 0xe8fcff);
      p.draw(CX - 5, y - 13, CX + 5, y, (x, b) => { const u = Math.abs(x - CX), v = y - 12.4 + u * u * 0.62; return u < 4.6 && Math.abs(b - v) < 0.7; }, (x, b) => (Math.floor((x + b) * 2) % 3 ? A[2] : 0xffffff));
    },
  };
  DRAW.nave = function (p, t) {
    const M = ramp(t, '2c2830 48424c 6c6468 988c88', '3c4860 5c6c8c 8c9cb8 ccd8e4', '3c64a8 6c98e0 a8ccfc f0f8ff'), k = 0.3 + smooth(t) * 0.4, by = BY - 1.5, s = 11.5, N0 = key(t, '#ffa040', '#8cf0b0', '#5cf0c8'), D = darker(M, 0.25);
    slab(p, t, 12.5);
    const base = (C) => (u, v, b) => (v > 6.4 ? N0 : u % 3.8 < 0.4 ? C[0] : step(0.6, C, k, b));
    // puerta con un robot asomado
    const door = (u, v) => (u < 2.5 || u > 9 || v > 5.6 ? -1 : u < 3 || u > 8.5 || v > 5.1 ? M[3] : v > 1 && v < 4 && u > 4.3 && u < 7.3 ? (v > 2 && v < 3.3 && ((u > 4.7 && u < 5.5) || (u > 6.1 && u < 6.9)) ? 0x5ff4ff : 0x26304c) : 0x141020);
    prism(p, CX, by, s, s, 7, over(base(M), door), over(base(D), (u, v) => windowAt(u, v, 2, 2.4, 2.6, 2.4, M[3], [0x2c98a8, 0x8cf4ec]), (u, v) => windowAt(u, v, 6.6, 2.4, 2.6, 2.4, M[3], [0x2c98a8, 0x8cf4ec])), M[2]);
    // techo abovedado
    for (let i = 0; i < 8; i += 0.5) { const q = Math.sqrt(1 - (i / 8) ** 2), g = s * q; plane(p, CX + (s - g) * 0.5, by - 7 - i - (s - g) * 0.25, s, g, (a, b2, d) => (a % 3.8 < 0.4 ? M[1] : step(0.5 + i * 0.05 - (b2 < 1 ? 0.2 : 0), M, k, d))); }
    p.rect(CX - 4, by - 27, 0.5, 7, M[1]); p.ball(CX - 3.75, by - 27, 1.2, 1.2, N0, 0);
  };
  DRAW.monumento = function (p, t) {
    const C = concrete(Math.max(t, 0.5)), by = BY - 0.5, G = pal('8c5410 d89820 ffd040 fff4a8').map(hex), S = pal('44608c 7ca0cc b8d8f0 ffffff').map(hex);
    prism(p, CX, by, 13, 13, 1.5, C[2], C[1], (a, b, d) => ((Math.floor(a / 2.6) + Math.floor(b / 2.6)) % 2 ? C[3] : C[2]));
    prism(p, CX, by - 4, 8, 8, 3, C[3], C[1], C[3]);
    // un trozo de cada ciudad en las esquinas
    for (const [x, y, c, l] of [[-10, -7.5, 0x5cd4bc, 0xe8fff8], [0, -2.6, 0xff6a70, 0xffc8bc], [10, -7.5, 0xff8c38, 0xffee80]]) { p.rect(CX + x - 1.5, by + y - 4, 3, 4, c); p.rect(CX + x - 1.5, by + y - 4, 3, 1, l); p.rect(CX + x - 1.5, by + y - 4, 0.5, 4, l); }
    const y = by - 10.5;
    // el robot y el humano, de la mano
    p.plate(CX - 7.5, y - 6, 6, 6, S, 0, 0x1a1830, 1); p.plate(CX - 8, y - 12, 7, 6, S, 0, 0x1a1830, 1); p.rect(CX - 7, y - 10.5, 5, 3, 0x1c2c58); p.rect(CX - 6.5, y - 10, 1.5, 1.5, 0x5ff4ff); p.rect(CX - 4, y - 10, 1.5, 1.5, 0x5ff4ff);
    p.rect(CX + 2, y - 4, 1.5, 4, G[0]); p.rect(CX + 4.5, y - 4, 1.5, 4, G[1]); p.plate(CX + 1.5, y - 8.5, 5, 5, G, 0, 0x3c2010, 0.5); p.ball(CX + 4, y - 10.5, 2.2, 2.2, G, 0, 0x3c2010);
    p.rect(CX - 2, y - 5.5, 4.5, 1.2, G[2]); p.rect(CX - 2, y - 5.5, 2, 1.2, S[2]);
    // núcleo encendido encima
    p.draw(CX - 9, y - 24, CX + 9, y - 8, (x, q) => { const d = Math.hypot(x - CX, q - y + 16), a = Math.atan2(q - y + 16, x - CX); return d > 4 && d < 7 && Math.abs(Math.sin(a * 4)) < 0.25; }, 0xfff0a0);
    p.ball(CX, y - 16, 3, 3, 0x5cf0c8, 0, 0x14504c); p.ball(CX - 0.6, y - 16.6, 1.4, 1.4, 0xffffff, 0);
  };
  DRAW.muelle = function (p, t) {
    const W = ramp(t, '3a2418 54341f 70482a 8c603a', '54341f 7c5030 a06c40 c08c58', '7c4420 a8642c d08c40 f0b464'), A = [0x1c70a8, 0x2c98c8, 0x8ce0f0], by = BY - 5;
    p.draw(CX - 14, BY - 14, CX + 14, BY, (x, y) => Math.abs(x - CX) / 2 + Math.abs(y - BY + 7) < 7, (x, y) => (Math.sin(x * 0.9 + y * 2.3) > 0.8 ? A[2] : A[Math.floor(y) % 2]));
    for (const [x, y] of [[-9, -5], [9, -5], [0, -0.5]]) { p.rect(CX + x - 1, by + y, 2, 5, W[0]); p.rect(CX + x - 1, by + y, 0.5, 5, W[2]); }
    prism(p, CX, by, 11, 11, 1.5, W[1], W[0], (a, b) => (a % 2.2 < 0.4 ? W[0] : (Math.floor(a / 2.2) + (b > 5.5 ? 1 : 0)) % 2 ? W[2] : W[3]));
  };
  DRAW.faro = function (p, t) {
    const C = concrete(t), S = smooth(t), k = 0.3 + S * 0.4, by = BY - 1.5, W = ramp(t, '605048 8c7868 b8a48c d8c8ac', '8c8480 bcb4a8 e4dccc fff8ec', '9cb0d0 d0dcf0 f8fcff ffffff'), Q = ramp(t, '481c14 6c2c1c 8c4028 a85c3c', '7c2424 b43c38 dc5448 f48068', 'a01838 dc2c40 ff5050 ff9080');
    slab(p, t, 12);
    for (const [x, y, r] of [[-8, -4, 2.4], [7.5, -4, 2.8], [-3, -1.5, 1.8], [4, -1.8, 1.5]]) p.ball(CX + x, by + y, r * 1.2, r, C, 0.4, C[0]);
    const h = 23, sh = (v) => 1 - 0.38 * v, y0 = by - 6;
    tube(p, CX, y0, 5.6, h, W, k, sh);
    // franjas rojas
    p.draw(CX - 7, y0 - h - 3, CX + 7, y0 + 4, (x, y) => { const v = clamp((y0 - y) / h), q = 5.6 * sh(v), e = (x - CX) / q; if (Math.abs(e) > 1) return false; const u = y0 - y + (q / 2) * Math.sqrt(1 - e * e); return u >= 0 && u < h && Math.floor(u / 4.6) % 2 === 1; }, (x, y, d) => step(0.68 - ((x - CX) / 5) * 0.42, Q, k, d));
    p.rect(CX - 1.5, y0 - 2, 3, 4.5, Q[0]); p.rect(CX - 1, y0 - 1.5, 2, 4, 0x3c2830);
    for (const v of [9, 16]) p.rect(CX - 0.5, y0 - v, 1.5, 2, LIT[1]);
    // linterna
    const ly = y0 - h;
    p.ball(CX, ly, 5, 2.2, C[2], 0); p.ball(CX, ly - 0.7, 4.4, 1.8, C[0], 0);
    p.rect(CX - 2.5, ly - 5.5, 5, 5, LIT[1]); p.rect(CX - 1, ly - 4.5, 2, 3, 0xffffff); for (const x of [-2.5, 2]) p.rect(CX + x, ly - 5.5, 0.5, 5, C[0]);
    for (let i = 0; i < 3; i += 0.5) p.rect(CX - 3.5 + i, ly - 6 - i, 7 - i * 2, 0.5, Q[i < 1 ? 1 : 2]);
  };
  // ---------- máquinas de otras ciudades y edificios de la región ----------
  const G4 = [0x2c8c9c, 0x5cd4dc, 0xb0f8f4, 0xffffff];
  Object.assign(DRAW, {
    vidrio(p, t, lv) {
      const n = lv || 1, by = BY - 1.5, M = STEEL(t), Y = ramp(t, '7c5430 a87c44 d0a864 ecd098', 'a87840 d0a058 f0c880 ffe8b8', 'c8842c f0b048 ffd478 fff0c0');
      slab(p, t, 12.5);
      const hole = (u, v) => { const q = Math.hypot((u - 5.5) / 3, (v - 4) / 2.6); return q > 1.2 ? -1 : q > 1 ? M[1] : v > 4.5 ? 0xffa040 : 0xfff0a0; };
      prism(p, CX, by, 11, 11, 7 + n, over((u, v, b) => step(0.65, Y, 0.4, b), hole), (u, v, b) => step(0.3, Y, 0.4, b), Y[3]);
      const y = by - 13 - n;
      p.ball(CX, y - 2, 4.5 + n * 0.6, 4 + n * 0.5, G4, 0.4, G4[0]); p.rect(CX - 2, y - 4, 1.5, 1.5, 0xffffff);
      for (let i = 0; i < n; i++) prism(p, CX - 6 + i * 6, by - 1 + (i === 1 ? 1.5 : 0), 2, 0.8, 4, G4[2], G4[1], G4[3]);
      if (n > 2) tube(p, CX + 7, by - 14, 1.6, 8, M, 0.4, () => 1, 0x1c1418);
    },
    caldera(p, t, lv) {
      const n = lv || 1, by = BY - 1.5, M = STEEL(t), Q = ramp(t, '3c1c18 6c3024 98482c bc6c40', '541c24 943038 cc4c44 f07c64', '7c1c30 c43040 f45850 ff9880');
      slab(p, t, 12.5); prism(p, CX, by, 11, 11, 2.5, M[2], M[1], M[3]);
      tube(p, CX, by - 7, 6.5, 9 + n, Q, 0.5, (v) => 1 - 0.1 * v, M[2]);
      p.draw(CX - 5, by - 15, CX + 5, by - 4, (x, y) => Math.hypot(x - CX, y - by + 8.5) < 3.2, (x, y) => (Math.hypot(x - CX, y - by + 8.5) > 2.5 ? M[0] : y > by - 8 ? 0xfff0a0 : 0xff8c30));
      for (let i = 0; i < n; i++) { const x = CX + [-4, 4, 0][i], y = by - 15 - n + (i === 2 ? 1 : 0); tube(p, x, y, 1.6, 6, M, 0.4, () => 1, 0x1c1418); }
      for (const [x, y] of [[-8, -4], [-6.5, -3], [-8, -5.5]]) p.ball(CX + x, by + y, 1.4, 1.2, 0x2a2638, 0);
    },
    vivero(p, t, lv) {
      const n = lv || 1, by = BY - 1.5, M = STEEL(t), A = [0x14648c, 0x2c9cc0, 0x64d0e0];
      slab(p, t, 12.5);
      const h = 7 + n * 1.5, glass = (d) => (u, v, b) => (v > h - 0.8 || u < 0.5 || u > 10.5 ? M[3] : step(0.3 + v * 0.05 + d, A, 0.5, b));
      prism(p, CX, by, 11, 11, h, glass(0.2), glass(0), (a, b, d) => (a < 0.8 || b < 0.8 || a > 10.2 || b > 10.2 ? M[4] : step(0.6 + (noise(a, b, 2, 8) - 0.5) * 0.5, A, 0.6, d)));
      for (const [x, y, k] of [[-7, -1, 1], [-3, 0, 1.4], [3, 0, 1.2], [7, -2, 1]].slice(0, n + 1)) for (const [a, b, c, d] of [[-0.5, -5, 1, 5], [-2, -3.5, 1, 2], [-2, -2, 2, 1], [1, -4.5, 1, 2.5], [0, -2.5, 2, 1]]) p.rect(CX + x + a * k, by + y - Math.abs(x) / 2 + b * k - 0.5, c * k, d * k, 0xff6a70);
      if (n > 1) for (const [x, y] of [[-4, 0], [3, -2], [0, 2]]) { p.ball(CX + x, by - h - 5.5 + y, 1.8, 1.4, [0xc83c54, 0xff6a70, 0xffc8bc], 0.4); }
    },
    ensambla(p, t, lv) {
      const n = lv || 1, by = BY - 1.5, M = STEEL(t);
      slab(p, t, 12.5);
      prism(p, CX, by, 11, 11, 5, (u, v) => (v > 1.5 && v < 3.5 ? (u % 2.5 < 1.2 ? 0x5cf0c8 : 0x14302c) : M[2]), (u, v) => (v > 1.5 && v < 3.5 ? (u % 2.5 < 1.2 ? 0x2c9c84 : 0x14302c) : M[1]), M[3]);
      p.ball(CX, by - 11, 3 + n * 0.5, 3 + n * 0.5, [0x14504c, 0x2c9c84, 0x5cf0c8, 0xd0fff0], 0.4);
      for (const [x, d] of [[-8, 1], [8, -1], [0, 0]].slice(0, Math.min(3, n + 1))) {
        const y0 = by - 10 - (d ? 0 : 6);
        for (let i = 0; i <= 14; i++) p.rect(R.snap(CX + x + (d * i) / 4), R.snap(y0 - 5 * Math.sin((i / 14) * 2.2) - (d ? 2 : 0)), 1.5, 1.5, i > 11 ? 0xffffff : 0xffc83c);
        p.rect(CX + x - 1, y0 - 1, 2.5, 2, M[1]);
      }
    },
    drones(p, t) {
      const by = BY - 1.5, M = STEEL(t);
      slab(p, t, 12.5);
      prism(p, CX, by, 11, 11, 6, (u, v) => (u > 2.5 && u < 8.5 && v < 4.5 ? (v % 1.5 < 0.5 ? M[0] : M[1]) : M[3]), M[1], (a, b) => { const q = Math.hypot(a - 5.5, b - 5.5); return q < 4 && q > 3 ? 0xffd24d : (Math.abs(a - 5.5) < 0.5 && q < 2) || (Math.abs(b - 5.5) < 0.5 && q < 2) ? 0xffd24d : 0x3c4c5c; });
      const y = by - 17;
      p.ball(CX, y, 3, 2, [0x8090a0, 0xdce8f4, 0xffffff], 0); p.rect(CX - 1, y - 0.5, 2, 1, 0x5ff4ff);
      for (const x of [-5.5, 5.5]) { p.rect(CX + Math.min(0, x), y - 1.5, 5.5, 0.5, M[1]); p.rect(CX + x - 2.5, y - 2.5, 5, 0.5, 0xffffff); }
    },
    estacion(p, t) {
      const by = BY - 1.5, Q = ramp(t, '4c2420 7c3828 a8543c c87c5c', '6c2c2c a44440 d86c58 f8a088', '8c2c3c d04850 ff7c70 ffb8a0'), M = STEEL(t);
      slab(p, t, 12.5);
      prism(p, CX + 2, by - 5.5, 10, 5, 9, (u, v) => { const c = windowAt(u % 3.3, v, 0.8, 2, 1.8, 3.5, 0xffe8c0, LIT); return c >= 0 ? c : Q[2]; }, Q[1], Q[3]);
      prism(p, CX + 2, by - 14.5, 3, 3, 5, Q[3], Q[1], 0x4c5c78); p.ball(CX + 0.5, by - 18, 1.4, 1.4, 0xffffff, 0);
      // vía y tren
      for (let i = 0; i < 11; i++) p.rect(CX - 11 + i * 1.8, by - 5.5 + i * 0.9, 1, 1, 0x3c2820);
      prism(p, CX - 1, by - 1.5, 7, 3, 4, (u, v) => (v > 1.8 && v < 3.2 && u % 2.2 > 0.8 ? 0x8cecff : 0x3c78d8), 0x2850a0, 0x7cb0ff);
    },
    reloj(p, t) {
      const by = BY - 1.5, C = concrete(t), Q = ramp(t, '3c2420 5c3428 844830', '1c4468 2c6c94 4ca0c0', '1c4c9c 2c78d8 5cb0ff');
      slab(p, t, 12.5); prism(p, CX, by, 10, 10, 3, C[3], C[1], C[2]);
      const face = (u, v) => { const q = Math.hypot(u - 3, v - 10.5); return q < 2.4 ? ((Math.abs(u - 3) < 0.4 && v > 10.5) || (Math.abs(v - 10.5) < 0.4 && u > 3) ? 0x201820 : 0xfffce8) : q < 3 ? 0xffc83c : -1; };
      const win = (u, v) => windowAt(u, v, 2, 3, 2, 3.5, C[0], LIT);
      prism(p, CX, by - 5, 6, 6, 14, over((u, v) => (v % 5 < 0.5 ? C[1] : C[3]), face, win), over((u, v) => (v % 5 < 0.5 ? C[0] : C[1]), face, win), C[2]);
      for (let i = 0; i < 7; i += 0.5) p.rect(CX - 6.5 + i, by - 20 - i, 13 - 2 * i, 0.5, Q[i % 2 < 1 ? 1 : 2]);
      p.rect(CX - 0.5, by - 28, 1, 2, 0xffc83c);
    },
    acueducto(p, t) {
      const by = BY - 1.5, C = ramp(t, '5c4430 8c6c4c b89468 dcc090', '8c6c48 b89464 dcbc88 f8e4b8', 'a87c4c d8ac70 f8d49c fff4d0');
      slab(p, t, 12.5);
      const arch = (dark) => (u, v) => { const a = u % 6.5 - 3.25; return v < 8 && Math.abs(a) < 2 && (v < 6 || Math.hypot(a, v - 6) < 2) ? -1 : v % 2 < 0.5 ? C[0] : dark ? C[1] : C[2 + ((u * 0.7 | 0) % 2)]; };
      prism(p, CX + 6, by - 3, 18, 3, 12, arch(false), arch(true), (a, b) => (b > 0.8 && b < 2.4 ? 0x4cc8f8 : C[3]));
      for (let i = 0; i < 12; i++) p.rect(CX + 5.5 + (i % 2) * 0.5, by - 13 + i * 0.85, 2, 1, i % 3 ? 0x5cd0ff : 0xe0fcff);
      p.ball(CX + 7, by - 3.5, 3, 1.5, 0x4cc8f8, 0);
    },
    observatorio(p, t) {
      const by = BY - 1.5, C = concrete(t), M = STEEL(t);
      slab(p, t, 12.5);
      tube(p, CX, by - 7, 7.5, 9, C, 0.5, () => 1, C[2]);
      p.draw(CX - 9, by - 26, CX + 9, by - 14, (x, y) => Math.hypot(x - CX, (y - by + 15) * 1.05) < 8 && y < by - 14, (x, y, b) => step(0.75 - (x - CX) * 0.06, M, 0.5, b));
      p.draw(CX - 2, by - 25, CX + 5, by - 15, (x, y) => Math.abs((x - CX - 1.5) - (by - 15 - y) * 0.1) < 1.6 && y > by - 22.5, 0x14182c);
      for (let i = 0; i < 9; i += 0.5) p.rect(CX + 1 + i * 0.7, by - 19 - i, 2.5, 2.5, i > 7 ? 0x8cf0ff : 0xffc83c);
      for (const x of [-5, -1, 3]) p.rect(CX + x, by - 10, 1.5, 2.5, LIT[1]);
    },
    puerto(p, t) {
      const by = BY - 1.5, M = STEEL(t);
      slab(p, t, 12.5); prism(p, CX, by, 11, 11, 2, 0xa06c40, 0x70482a, 0xc08c58);
      [[-5, -3, 0xe84c50], [-5, -7, 0x3c8ce8], [1, -5, 0xffc03c], [4, -8, 0x3cc878]].forEach(([x, y, c]) => prism(p, CX + x, by + y, 4, 2.5, 3.5, c, mix(c, 0x140c1c, 0.35), mix(c, 0xffffff, 0.3)));
      p.rect(CX + 5, by - 26, 1.5, 16, 0xf0a020); p.rect(CX - 9, by - 26, 19, 1.5, 0xf0a020); p.rect(CX + 5, by - 28.5, 1.5, 3, 0xffd060);
      for (let i = 0; i < 9; i++) { p.rect(CX - 8 + i * 1.5, by - 26 - i / 4, 1, 0.5, 0xffd060); }
      p.rect(CX - 6, by - 24.5, 0.5, 6, M[1]); prism(p, CX - 5, by - 15, 3, 2, 3, 0xe84c50, 0x9c2c34, 0xff9088);
    },
  });
  const W0 = (t) => key(t, '#8c603a', '#c08c58', '#f0b464');

  // ---------- lo que se hace con las vetas ----------
  const COPPER = (t) => ramp(t, '4c2414 7c3c1c b0602c d89058', '7c3010 b85420 f08040 ffc090', '9c3c10 e06420 ff9040 ffd0a0');
  Object.assign(DRAW, {
    generador(p, t) {
      const by = BY - 1.5, M = STEEL(t), Q = COPPER(t), Y = key(t, '#c8902c', '#f0b838', '#ffd03c');
      slab(p, t, 12.5);
      const rays = (u, v) => (v > 1 && v < 2 ? (Math.floor((u + v) / 1.2) % 2 ? 0x201820 : Y) : -1);
      prism(p, CX, by, 11, 11, 4, over((u, v, b) => step(0.6, M, 0.4, b), rays), over((u, v, b) => step(0.32, M, 0.4, b), rays), M[3]);
      // tres bobinas de cobre con su aislador
      for (const [x, y, h] of [[0, -11, 13], [-6, -7.5, 10], [6, -7.5, 10]]) {
        tube(p, CX + x, by + y, 2.7, h, Q, 0.3, () => 1, M[4]);
        for (let v = 1.5; v < h - 1; v += 1.5) p.rect(CX + x - 2.5, by + y - v + 0.5, 5, 0.5, Q[0]);
        for (let i = 0; i < 3; i++) p.ball(CX + x, by + y - h - 1 - i * 1.4, 1.7 - i * 0.3, 0.8, [0x8090a8, 0xe0ecfc, 0xffffff], 0);
        p.ball(CX + x, by + y - h - 5, 1.3, 1.3, [0x38a0ff, 0x8cf0ff, 0xffffff], 0);
      }
      // corriente entre las bobinas
      for (const s of [-1, 1]) for (let i = 0; i < 6; i += 0.5) p.rect(CX + s * i, by - 29 + i * 1.1 + (Math.floor(i * 2) % 3) - 1, 0.75, 0.75, i % 1 ? 0xffffff : 0x5ff4ff);
      // cuadro de mandos con el rayo
      p.draw(CX + 2, by - 7, CX + 9, by, (x, y) => { const u = x - CX, v = by - u / 2 - y; return u > 5 && u < 8.6 && v > 0.4 && v < 3.8 && Math.abs(u - 6.8 + (v - 2.1) * -0.5) < 0.6 + (Math.abs(v - 2.1) < 0.4 ? 0.6 : 0); }, 0xffe860);
    },
    mercado(p, t) {
      const by = BY - 1.5, W = ramp(t, '3a2418 54341f 70482a 8c603a', '54341f 7c5030 a06c40 c08c58', '7c4420 a8642c d08c40 f0b464'), C = concrete(t), A = key(t, '#a04c34', '#e06040', '#ff5044'), B = key(t, '#b8a48c', '#f4e4c8', '#ffffff'), S2 = key(t, '#3c6c64', '#38a0a0', '#28b8e0');
      prism(p, CX, BY, 12.5, 12.5, 1.5, C[2], C[1], (a, b, d) => ((Math.floor(a / 2.4) + Math.floor(b / 2.4)) % 2 ? C[3] : C[2]));
      // un puesto: mostrador con género y toldo a rayas
      const stall = (cx, y, n, col, goods) => {
        prism(p, cx, y, n, 4, 4, (u, v) => (v > 3.4 ? W[3] : u % 2 < 0.4 ? W[0] : W[2]), W[1], W[1]);
        for (let i = 0; i < n * 1.4; i++) p.ball(cx - n + 1.5 + ((i * 1.7) % (n + 1.5)), y - 5.5 - (n - ((i * 1.7) % n)) / 2 + (i % 2) * 1.2, 1.1, 1, goods[i % goods.length], 0, 0x2a1a14);
        for (const [x, q] of [[-n + 0.5, -n / 2], [0, 0], [3.5, -1.8]]) p.rect(cx + x - 0.25, y + q - 11.5, 0.75, 8, W[1]);
        prism(p, cx, y - 9.5, n + 0.8, 4.8, 1.2, (u) => (Math.floor(u / 1.5) % 2 ? B : mix(col, 0x201018, 0.18)), (u) => (Math.floor(u / 1.5) % 2 ? mix(B, 0x301830, 0.25) : mix(col, 0x201018, 0.4)), (a) => (Math.floor(a / 1.5) % 2 ? B : col));
      };
      stall(CX + 3.5, by - 9.5, 7, S2, [0xffd03c, 0x5ce050, 0xff8c3c]);
      stall(CX - 1, by - 1, 7.5, A, [0xff5a4d, 0xffd03c, 0xff8c3c, 0x5ce050]);
      // cajas y banderines
      prism(p, CX + 9.5, by - 5.5, 2.4, 2.4, 2.5, W[3], W[1], 0x5ce050); prism(p, CX + 7, by - 2.6, 2, 2, 2, W[2], W[0], 0xffa03c);
      for (let i = 0; i < 7; i++) p.rect(CX - 8.5 + i * 2.6, by - 22 + Math.sin((i / 6) * 3.14) * 1.8 + i * 0.35, 1.5, 1.5, [0xffd03c, 0xff5a8c, 0x5ff4ff][i % 3]);
    },
    pisos(p, t) {
      const by = BY - 1.5, k = 0.3 + smooth(t) * 0.4, s = 10.5, h = 21, frame = key(t, '#2c201c', '#e8d8b8', '#ffffff');
      const Q = ramp(t, '4c241c 743828 984c34 b46848', '7c2c20 ac4830 d46c4c f0a078', '9c3424 dc5438 ff7c58 ffb490'), dark = darker(Q, 0.3), C = concrete(t);
      const brick = (R0) => (u, v) => { const q = Math.floor(v / 1.5); return v % 1.5 < 0.5 || (u + (q % 2) * 1.5) % 3 < 0.5 ? R0[1] : R0[2 + (Math.floor((u + (q % 2) * 1.5) / 3) * 5 + q * 3) % 2]; };
      const wins = (u, v) => { if (v < 5.4) return -1; const f = (v - 5.4) % 5.2; if (f > 4.7) return C[3]; const q = windowAt(u % 3.5, f, 1, 1.1, 1.5, 2.1, frame, (Math.floor(u / 3.5) * 5 + Math.floor(v / 5.2) * 3) % 4 === 1 ? [0x345078, 0x5078a0] : LIT); return q; };
      const door = (u, v) => (u > 3.6 && u < 7 && v < 4.4 ? (u < 4.1 || u > 6.5 || v > 3.9 ? frame : 0x3c6c84) : -1);
      slab(p, t, 12.5);
      prism(p, CX, by, s, s, h, over(brick(Q), wins, door), over(brick(dark), wins), (a, b, d) => (a < 0.8 || b < 0.8 || a > s - 0.8 || b > s - 0.8 ? C[3] : step(0.45, C, k, d)));
      // balcones con ropa y plantas, y depósito en la azotea
      for (const [x, y, c] of [[-7.5, -11, 0x3fc84a], [-3.5, -14.5, 0xff6a8c], [-7.5, -16.6, 0xffd03c]]) { p.rect(CX + x - 1.5, by + y, 3, 1.2, C[1]); p.rect(CX + x - 1, by + y - 1, 2, 1, c); }
      tube(p, CX - 3, by - h - 6.5, 2.6, 4, ramp(t, '4c3420 7c5434 a87848', '5c3c24 8c5c34 c88c50', '7c4c28 b87438 f0b064'), 0.3, () => 1, 0x4c3420);
      prism(p, CX + 4, by - h - 4, 2.4, 2.4, 3.2, Q[2], Q[1], C[2]); p.rect(CX + 5.5, by - h - 11, 0.5, 5, 0x3c3444); p.rect(CX + 4.5, by - h - 10, 2.5, 0.5, 0x3c3444);
    },
    // las aspas dependen del fotograma
    molino(p, t, turn) {
      const by = BY - 1.5, Q = ramp(t, '4c342c 7c5444 a87860 ccA084', '8c5c48 c08c6c e8bc98 fce4c8', 'b88c78 e4c0a4 fff0dc ffffff'), W = ramp(t, '3a2418 54341f 70482a', '54341f 7c5030 a06c40', '7c4420 a8642c d08c40'), F = ramp(t, '3c2420 5c3428 844830', '542820 803c2c ac543c', '8c1c34 c43044 ec5054'), B = key(t, '#a08c74', '#e8dcc0', '#ffffff');
      slab(p, t, 12);
      // pozo al pie
      tube(p, CX + 7.5, by - 3.5, 3, 2.5, concrete(t), 0.3, () => 1, 0x2c98e0); p.rect(CX + 6, by - 6.8, 3, 0.5, 0xa0f0ff);
      tube(p, CX - 1.5, by - 5.5, 6, 15, Q, 0.4, (v) => 1 - 0.34 * v, Q[1]);
      p.rect(CX - 3, by - 7, 3, 5, W[0]); p.rect(CX - 2.5, by - 6.5, 2, 4.5, W[2]); p.rect(CX - 3.5, by - 13.5, 2, 2.2, LIT[1]);
      for (let i = 0; i < 5.5; i += 0.5) p.rect(CX - 1.5 - (5.2 - i * 0.95), by - 20 - i, 2 * (5.2 - i * 0.95), 0.5, F[i < 1 ? 0 : i % 1 ? 1 : 2]);
      // aspas
      const hx = CX - 1.5, hy = by - 19, a0 = ((+turn || 0) * Math.PI) / 8 + 0.3;
      for (let q = 0; q < 4; q++) {
        const a = a0 + (q * Math.PI) / 2, ca = Math.cos(a), sa = Math.sin(a);
        p.draw(hx - 12, hy - 12, hx + 12, hy + 12, (x, y) => { const u = (x - hx) * ca + (y - hy) * sa, v = (y - hy) * ca - (x - hx) * sa; return u > 0.5 && u < 11.4 && v > -0.4 && v < (u > 3 ? 2.9 : 0.4); },
          (x, y) => { const u = (x - hx) * ca + (y - hy) * sa, v = (y - hy) * ca - (x - hx) * sa; return v < 0.4 ? W[0] : u % 2.2 < 0.45 || v > 2.4 ? W[1] : B; });
      }
      p.ball(hx, hy, 1.4, 1.4, 0xffc83c, 0, 0x3c2010);
    },
    laser(p, t) {
      const by = BY - 1.5, M = STEEL(t), k = 0.4, Rr = [0x8c1430, 0xf03c5c, 0xffb0c0, 0xffffff];
      slab(p, t, 12.5);
      prism(p, CX, by, 10.5, 10.5, 3.5, (u, v) => (v > 1.2 && v < 2.4 && u % 2.4 < 1.3 ? Rr[1] : M[2]), (u, v) => (v > 1.2 && v < 2.4 && u % 2.4 < 1.3 ? Rr[0] : M[1]), M[3]);
      // torre de celosía
      for (const s of [-1, 1]) for (let i = 0; i < 17; i += 0.5) { const w = 5.5 - i * 0.2; p.rect(CX + s * w - 0.5, by - 8 - i, 1.2, 0.5, s < 0 ? M[4] : M[1]); p.rect(CX - 0.5, by - 5 - i, 1.2, 0.5, M[2]); const z = ((i * 1.25) % 10) / 10; p.rect(CX - w * s + 2 * w * s * z, by - 8 - i, 0.9, 0.5, M[3]); }
      prism(p, CX, by - 21.5, 4, 4, 2, M[3], M[1], M[4]);
      // lente que apunta al cielo
      p.ball(CX, by - 28.5, 4.4, 4.4, M, k); p.ball(CX - 0.6, by - 29.8, 3.1, 2.7, Rr, 0.2, M[0]); p.rect(CX - 2, by - 31.4, 1.5, 1, 0xffffff);
      p.rect(CX + 4, by - 29, 1.5, 3, M[1]); p.rect(CX - 5.5, by - 29, 1.5, 3, M[3]);
    },
    invernadero(p, t) {
      const by = BY - 1.5, C = concrete(t), S = smooth(t), F = key(t, '#6c7c74', '#c8e4dc', '#ffffff'), G = [0x2c7c70, 0x5cc8a8, 0xa8f4d8], V = ramp(t, '26501c 3c7028 6c9c3c a0c454', '1f6030 38904c 68b858 a4dc6c', '148038 30bc4c 6cec5c c0ff84'), s = 11.5, h = 8;
      slab(p, t, 12.5);
      // plantas que se ven a través del cristal
      const plants = (u, v, d) => { const q = noise(u * 1.6 + 3, v * 1.6 + 9, 1.7, 14); return v < 1.6 ? C[1] : v < 6.4 && q > 0.36 ? (q > 0.74 ? [0xff5a4d, 0xffd03c][Math.floor(u) % 2] : step(q, V, S, d)) : v > 5 ? G[1] : G[0]; };
      const glass = (dim) => (u, v, d) => (u % 2.9 < 0.45 || Math.abs(v - h) < 0.5 || Math.abs(v - 1.6) < 0.3 ? F : Math.abs((u - v * 0.7 + 20) % 5.8 - 2) < 0.4 ? 0xffffff : mix(plants(u, v, d), 0x10303c, dim));
      p.draw(CX, by - h - s, CX + s, by, (x, y) => { const u = x - CX, v = by - u / 2 - y; return u >= 0 && u < s && v >= 0 && v < h + 0.95 * Math.min(u, s - u); }, (x, y, d) => { const u = x - CX, v = by - u / 2 - y; return u > 4 && u < 7.4 && v < 6 ? (u < 4.5 || u > 6.9 || v > 5.5 ? F : 0x3c6c70) : v > h ? (Math.abs(v - h - 0.95 * Math.min(u, s - u)) < 0.8 ? F : G[1]) : glass(0.22)(u, v, d); });
      prism(p, CX, by, s, 0, h, glass(0), 0);
      // techo de cristal a dos aguas
      p.draw(CX - s - 1, by - h - s * 1.7, CX + s, by - h + 1, (x, y) => { const d = x - CX, b = (by - h - y + d / 2) / 1.95, a = b - d; return b >= -0.3 && b < s / 2 && a >= -0.4 && a < s + 0.4; }, (x, y) => { const d = x - CX, b = (by - h - y + d / 2) / 1.95, a = b - d; return a % 2.9 < 0.45 || b > s / 2 - 0.4 || b < 0.1 ? F : Math.abs((a + b * 1.4) % 5.8 - 2) < 0.6 ? 0xffffff : b > 3 ? G[2] : mix(G[2], G[1], 0.5); });
      p.rect(CX - 7, by - h - 14.4, 2, 4.5, 0xe8743c); p.rect(CX - 7.5, by - h - 15, 3, 1, 0x8c3420);
    },
    hospital(p, t) {
      const by = BY - 1.5, k = 0.3 + smooth(t) * 0.4, s = 11.5, h = 11, frame = key(t, '#5c6470', '#a8c0d0', '#8cc8f0'), W = ramp(t, '54504c 7c7870 a8a498 ccc8bc', '8c98a4 b8c4cc e4ecf0 ffffff', '9cb0d8 d0dcf4 f8fcff ffffff'), dark = darker(W, 0.2), V = key(t, '#6c4c8c', '#8c54d8', '#9c50ff');
      const cross = (u0, v0, r) => (u, v) => { const a = Math.abs(u - u0), b = Math.abs(v - v0); return Math.min(a, b) < r * 0.36 && Math.max(a, b) < r ? V : Math.max(a, b) < r + 0.8 ? 0xffffff : -1; };
      const wins = (u, v) => windowAt(u % 3.7, v, 0.9, 1.6, 2, 2.6, frame, LIT), up = (u, v) => windowAt(u % 3.7, v, 0.9, 6.4, 2, 2.6, frame, [0x5cb8e0, 0xc0f0ff]), band = (u, v) => (Math.abs(v - 5.2) < 0.4 ? V : -1);
      const door = (u, v) => (u > 3.6 && u < 8 && v < 4.4 ? (u < 4 || u > 7.6 || v > 4 || Math.abs(u - 5.8) < 0.3 ? frame : 0x3c90b8) : -1);
      slab(p, t, 12.5);
      prism(p, CX, by, s, s, h, over(wall(Math.max(t, 0.73), W, k), band, wins, up), over(wall(Math.max(t, 0.73), dark, k), band, up, wins, door), (a, b, d) => (a < 0.8 || b < 0.8 ? W[3] : step(0.5, W, k, d)));
      // torre con la cruz y helipuerto
      prism(p, CX - 3.5, by - h - 3, 5, 5, 8, over(wall(Math.max(t, 0.73), W, k), cross(2.5, 4.4, 1.9)), over(wall(Math.max(t, 0.73), dark, k), cross(2.5, 4.4, 1.9)), W[3]);
      p.ball(CX + 5, by - h - 7, 4.4, 2.2, 0x5c6c84, 0); p.ball(CX + 5, by - h - 7, 3.6, 1.7, 0xffd24d, 0); p.ball(CX + 5, by - h - 7, 3, 1.35, 0x5c6c84, 0);
      p.rect(CX + 3.8, by - h - 8, 0.6, 2, 0xffffff); p.rect(CX + 5.8, by - h - 8, 0.6, 2, 0xffffff); p.rect(CX + 3.8, by - h - 7.2, 2.5, 0.5, 0xffffff);
      for (let i = 0; i < 6; i++) p.rect(CX + 1 + i * 1.8, by - 1.4 - (1 + i * 1.8) / 2, 1.2, 1, i % 2 ? 0x3fc84a : 0x28a048);
    },
    // flota sobre su casilla de mar: sin losa
    barco(p, t) {
      const Q = COPPER(t), W = ramp(t, '4c3c30 7c6450 b09878 d8c8a8', '5c7088 98acc0 dce8f0 ffffff', '4c78c0 98c0f0 f0f8ff ffffff'), D = ramp(t, '54341f 7c5030 a06c40', '7c5030 a87444 d0a060', 'a06030 d08c48 f8c078'), by = BY - 5;
      // agua alrededor
      p.draw(CX - 13, by - 9, CX + 13, by + 4.5, (x, y) => { const q = ((x - CX) / 13) ** 2 + ((y - by + 2) / 6.2) ** 2; return q < 1 && Math.sin(x * 1.1 + y * 2.6) > 0.35; }, 0xd8fcff, 0.8);
      // casco: proa a la derecha, forrado de cobre por debajo
      p.draw(CX - 12, by - 9, CX + 13, by + 2, (x, y) => { const u = x - CX, top = -6 - Math.max(0, u - 3) * 0.32 - (u < -8 ? 0.8 : 0), q = 1 - Math.max(0, u) / 13, v = y - by; return u > -10.5 + Math.max(0, v + 3) * 0.6 && u < 12 - (v + 6) * 0.75 && v > top && v < 1.5 * Math.min(1, q * 2.2); }, (x, y) => { const v = y - by, u = x - CX; return v > -1.2 ? Q[(Math.floor(u / 2) + Math.floor(v)) % 2 ? 2 : 1] : v > -2 ? 0xffffff : v < -5.6 - Math.max(0, u - 3) * 0.32 + 0.8 ? W[3] : key(t, '#3c5c68', '#2c7ca0', '#2070d8'); });
      p.rect(CX - 9, by - 6.2, 15, 0.8, D[2]);
      // cabina
      p.plate(CX - 8, by - 13, 8.5, 7, W, 0.3, undefined, 0.5); p.rect(CX - 8.5, by - 14, 9.5, 1.2, Q[2]); for (const x of [-7, -4.2, -1.6]) p.rect(CX + x, by - 11.6, 1.8, 2.2, LIT[1]);
      p.rect(CX - 6.5, by - 18, 2.6, 4, key(t, '#8c3428', '#d84838', '#ff4c4c')); p.rect(CX - 6.5, by - 17, 2.6, 0.8, 0xffffff);
      // palo, red y banderín
      p.rect(CX + 3, by - 21, 0.8, 15, D[0]); for (let i = 0; i < 8; i += 0.5) { p.rect(CX + 3.5 + i, by - 20 + i * 1.35, 0.5, 0.5, D[1]); if (i % 1.5 === 0) p.rect(CX + 3.5, by - 20 + i * 1.35, i, 0.5, 0xc8d8d0, 0.6); }
      p.rect(CX + 3.8, by - 21, 3.5, 2, 0xffd03c); p.ball(CX + 8, by - 8.6, 1, 1, 0xff6a70, 0); p.ball(CX + 6, by - 8, 1, 1, 0xff8c50, 0);
    },
    reactor(p, t) {
      const by = BY - 1.5, C = concrete(t), M = STEEL(t), S = smooth(t), G = [0x2c6c14, 0x6cc828, 0xb8f850, 0xf8ffd0];
      slab(p, t, 12.5);
      prism(p, CX, by, 11.5, 11.5, 3, (u, v) => (v > 1 && v < 2 ? (Math.floor((u + v) / 1.2) % 2 ? 0x201820 : 0xffd03c) : M[2]), (u, v) => (v > 1 && v < 2 ? (Math.floor((u + v) / 1.2) % 2 ? 0x201820 : 0xf0b020) : M[1]), M[3]);
      // torre de enfriar, detrás, y cúpula con la ventana encendida
      tube(p, CX - 5, by - 11, 5, 14, C, 0.3 + S * 0.4, (v) => 1 - 0.8 * v + 0.62 * v * v, 0x2a2030);
      for (const v of [11.5, 13]) p.draw(CX - 11, by - 27, CX + 1, by - 18, (x, y) => { const e = (x - CX + 5) / 4.3; return Math.abs(e) <= 1 && Math.abs(y - (by - 11 - v + 2.1 * Math.sqrt(1 - e * e))) < 0.45; }, 0xf04c4c);
      const cx = CX + 4, cy = by - 7;
      tube(p, cx, cy, 6.4, 5, C, 0.4, () => 1, C[2]);
      p.draw(cx - 7, cy - 13, cx + 7, cy - 4, (x, y) => ((x - cx) / 6.4) ** 2 + ((y - cy + 5) / 7) ** 2 < 1 && y < cy - 4 + 1.6 * Math.sqrt(1 - ((x - cx) / 6.4) ** 2), (x, y, b) => (Math.abs(((x - cx) / Math.sqrt(Math.max(0.05, 1 - ((y - cy + 5) / 7.4) ** 2)) + 20) % 4 - 2) < 0.22 ? C[1] : step(0.72 - (x - cx) * 0.06 - (y - cy + 5) * 0.02, C, 0.4, b)));
      p.ball(cx - 1, cy - 1.6, 2.4, 2.4, G, 0.3, M[0]); p.rect(cx - 2.2, cy - 2.8, 1, 1, 0xffffff);
      for (let a = 0; a < 3; a++) p.rect(cx - 1 + Math.cos(a * 2.1 + 0.5) * 1.3 - 0.4, cy - 1.6 + Math.sin(a * 2.1 + 0.5) * 1.3 - 0.4, 0.9, 0.9, 0x1c3c10);
      p.rect(CX - 3, by - 5.5, 4, 1.5, G[1]); p.rect(CX - 3, by - 5.5, 4, 0.5, G[2]);
    },
    // mitad para humanos (cálida) y mitad para máquinas (metal), con un puente entre las dos
    mixta(p, t) {
      const by = BY - 1.5, k = 0.3 + smooth(t) * 0.4, frame = key(t, '#2c201c', '#e8d8b8', '#ffffff'), W = ramp(t, '4c3c34 7c6050 a8886c c4ac90', '8c5c40 c88c58 f0c080 ffe8b8', 'c07c40 f0b060 ffd890 fff4d0'), M = STEEL(t), C = concrete(t);
      const N = [0x1c5c54, 0x5cf0c8], warm = (u, v) => (v < 1.5 ? -1 : windowAt((u + 2.9) % 3.1, (v - 1.5) % 4.4, 1, 1.1, 1.1, 1.8, frame, LIT)), cold = (u, v) => ((v - 1.5) % 3.2 > 2.2 && v > 2 && u > 0.7 && u < 5.8 ? (u % 1.7 < 1.1 ? N[1] : N[0]) : -1);
      slab(p, t, 12.5);
      prism(p, CX, by, 11.5, 11.5, 2.5, C[3], C[1], C[2]);
      // la torre de las máquinas, detrás y más alta
      prism(p, CX + 5, by - 6.5, 6.2, 6.2, 20, over((u, v, b) => step(0.6, M, k, b), cold), over((u, v, b) => step(0.35, M, k, b), cold), M[3]);
      p.rect(CX + 4.7, by - 37, 0.6, 5, M[1]); p.ball(CX + 5, by - 37, 1, 1, 0x5cf0c8, 0);
      prism(p, CX - 4.5, by - 3.5, 6.2, 6.2, 15.5, over(wall(Math.max(t, 0.73), W, k), warm), over(wall(Math.max(t, 0.73), darker(W, 0.25), k), warm), ramp(t, '26401c 3c5c28', '338040 58a84c', '28b044 5ce050')[1]);
      p.ball(CX - 6, by - 26, 1.8, 1.7, 0x3fc84a, 0, 0x1c5c2c); p.ball(CX - 2.5, by - 25.2, 1.5, 1.4, 0x5ce050, 0, 0x1c5c2c); p.rect(CX - 6.5, by - 26.5, 1, 1, 0xff6a8c);
      // corazón en la puerta
      for (const [x, y, w] of [[-3.5, -8.5, 1.5], [-1.5, -8.5, 1.5], [-3.5, -7.5, 3.5], [-3, -6.5, 2.5], [-2.25, -5.5, 1]]) p.rect(CX + x + 4, by + y + 1.5, w, 1, 0xff4c7c);
    },
  });

  // ---------- lo que se descubre con vapor, barro, neón y demás ----------
  Object.assign(DRAW, {
    farolas(p, t) {
      const C = concrete(t), M = STEEL(t), by = BY - 1.5, S = smooth(t);
      prism(p, CX, BY, 12.5, 12.5, 1.5, C[2], C[1], (a, b, d) => (Math.abs(a - b) < 2.6 ? ((a + b) % 2.4 < 0.4 ? C[1] : C[3]) : step(0.5 + (noise(a, b, 2, 5) - 0.5) * 0.4, C, S, d)));
      // cada una con su aro de luz de un color
      for (const [x, y, h, c, l] of [[0, -11, 15, 0xff50c0, 0xffd8f4], [-8, -6.5, 17, 0x38d8ff, 0xe0ffff], [8, -6.5, 17, 0xffc02c, 0xfff8c8], [0, -1.6, 14, 0x60f080, 0xe4ffe0]]) {
        p.ball(CX + x, by + y, 3.6, 1.7, mix(c, C[2], 0.45), 0);
        p.rect(CX + x - 1, by + y - 1.5, 2, 1.5, M[1]); p.rect(CX + x - 0.5, by + y - h, 1, h, M[2]); p.rect(CX + x - 0.5, by + y - h, 0.5, h, M[4]);
        const q = by + y - h - 2.4;
        p.draw(CX + x - 4, q - 4, CX + x + 4, q + 4, (a, b) => { const d = Math.hypot(a - CX - x, b - q); return d < 3.4 && d > 1.4; }, (a, b) => (Math.abs(Math.hypot(a - CX - x, b - q) - 2.4) < 0.45 ? l : c));
      }
      prism(p, CX + 1, by - 5, 1.8, 5, 1.5, 0xa06c40, 0x7c5030, 0xe0a060); // un banco
    },
    jardin(p, t) {
      const C = concrete(t), S = smooth(t), by = BY - 0.5, V = ramp(t, '26401c 3c5c28 5c7c34 88a048', '1f5a30 338040 58a84c 94cc60', '148038 28b044 5ce050 b4ff74'), k = 0.7 + t * 0.3;
      prism(p, CX, by, 13, 13, 2, C[3], C[1], (a, b, d) => (Math.abs(a - 6.5) < 1 || Math.abs(b - 6.5) < 1 ? C[3] : a < 0.7 || b < 0.7 ? C[2] : step(noise(a, b, 1.3, 8), V, S, d)));
      const at = (a, b) => [CX - a + b, by - 2 - (a + b) / 2], bloom = [0xff5a8c, 0xffd03c, 0xb870ff, 0xffffff];
      const tree = (a, b, r, h) => { const [x, y] = at(a, b); p.rect(x - 0.75, y - h, 1.5, h, 0x7a4a34); p.rect(x - 0.75, y - h, 0.5, h, 0xb07850); p.ball(x, y - h - r * 0.6, r * 1.1, r, V, 0.4, V[0]); p.ball(x - r * 0.3, y - h - r, r * 0.6, r * 0.5, V[3], 0); };
      tree(10.5, 10.5, 4.6 * k, 7); tree(10.5, 3, 3.4 * k, 5); tree(3, 10.5, 3.4 * k, 5);
      for (let i = 0; i < 16; i++) { const [x, y] = at(1.4 + (i % 4) * 1.25, 1.4 + Math.floor(i / 4) * 1.25), c = bloom[(i * 3 + Math.floor(i / 4)) % 4]; p.rect(x, y - 1.5, 0.5, 1.5, V[1]); p.rect(x - 0.5, y - 2.5, 1.5, 1.25, c); p.rect(x, y - 2.25, 0.5, 0.5, 0xfff4a0); }
      // arco de flores en el cruce
      const [cx, cy] = at(6.5, 6.5);
      p.draw(cx - 5, cy - 11, cx + 5, cy, (x, y) => { const q = y < cy - 6 ? Math.hypot(x - cx, y - cy + 6) : Math.abs(x - cx); return q > 2.8 && q < 4.2; }, (x, y) => (noise(x * 2, y * 2, 1.1, 5) > 0.62 ? bloom[Math.floor(x + y) % 3] : V[2]));
    },
    termas(p, t) {
      const by = BY - 1.5, k = 0.3 + smooth(t) * 0.4, W = ramp(t, '4c3a30 7c6450 a88c70 ccb494', '8c7058 c0a080 e8d0b0 fff0d8', 'b08868 e4c8a0 fff0d8 ffffff'), D = darker(W, 0.22), T = [0x1c78a8, 0x38c0d8, 0xb0fcf8], Q = ramp(t, '481c14 6c2c1c 8c4028', '7c3024 b44c34 dc7050', 'a83828 e85c3c ff9068');
      slab(p, t, 12.5);
      const arches = (dim) => (u, v, b) => { const a = u % 3.8 - 1.9; return v < 5 && (v < 3.4 ? Math.abs(a) < 1.2 : Math.hypot(a, v - 3.4) < 1.2) ? mix(0x3c5c78, 0x101828, dim) : v > 6.4 && v < 7.2 ? 0x3878d8 : step(0.6, dim ? D : W, k, b); };
      prism(p, CX, by - 5.5, 11.5, 6, 8, arches(0), arches(0.4), Q[1]);
      // la cúpula de cerámica
      p.ball(CX - 3, by - 17, 6.4, 5, Q, 0.3, Q[0]); p.ball(CX - 4.6, by - 19, 2, 1.4, Q[2], 0); p.rect(CX - 3.5, by - 24, 1, 2.5, 0xffd24d);
      // la piscina de delante
      p.draw(CX - 7, by - 10, CX + 12, by, (x, y) => (Math.abs(x - CX - 2.4) / 2 + Math.abs(y - by + 4.6)) < 4.4, (x, y) => { const q = Math.abs(x - CX - 2.4) / 2 + Math.abs(y - by + 4.6); return q > 3.7 ? W[3] : q > 3.2 ? 0x3878d8 : Math.sin(x * 1.1 + y * 2.6) > 0.75 ? T[2] : T[1]; });
      p.ball(CX + 0.6, by - 4.6, 0.9, 0.9, 0xf2b48c, 0, 0x5c2c24); p.ball(CX + 5, by - 5.2, 0.9, 0.9, 0xc88058, 0, 0x2c1c1c);
      for (const [x, y, s] of [[-1, -9, 0], [3.4, -10, 2], [7, -8.5, 4]]) for (let i = 0; i < 6; i += 0.5) p.rect(CX + x + Math.sin(i * 1.1 + s) * 0.9, by + y - i, 1.2, 0.5, i > 4 ? 0xffffff : 0xdcecf8);
    },
    solar(p, t) {
      const by = BY - 1.5, M = STEEL(t), G = [0x143c94, 0x2c74dc, 0x70c4ff];
      slab(p, t, 12.5);
      // espejos inclinados hacia la torre
      const panel = (x, y) => { p.rect(CX + x - 0.5, by + y - 3, 1, 3, M[1]); p.draw(CX + x - 5, by + y - 9, CX + x + 5, by + y - 1, (a, b) => { const u = a - CX - x, v = b - by - y + 5 - u * 0.28; return Math.abs(u) < 4.4 && Math.abs(v) < 2.6; }, (a, b) => { const u = a - CX - x, v = b - by - y + 5 - u * 0.28; return Math.abs(u) > 3.9 || Math.abs(v) > 2.1 ? M[4] : (u + 20) % 2 < 0.4 || Math.abs(v) < 0.2 ? G[0] : Math.abs(u + v * 1.4 + 0.6) < 0.8 ? 0xffffff : u + v < 0 ? G[2] : G[1]; }); };
      tube(p, CX, by - 9.5, 2.4, 17, M, 0.3, (v) => 1 - v * 0.35);
      p.ball(CX, by - 28, 5, 4, 0xffb028, 0); p.ball(CX, by - 28, 3.4, 3, 0xffe870, 0); p.ball(CX, by - 28, 1.7, 1.6, 0xffffff, 0);
      panel(-7.5, -5); panel(7.5, -5); panel(0, 0);
    },
    depuradora(p, t) {
      const by = BY - 1.5, M = STEEL(t), C = concrete(t), B = ramp(t, '2c1610 4c2418 6c3622 8c4c30', '481c1c 7c3028 a44838 cc6c4c', '701c34 a83040 dc5048 ff8468');
      slab(p, t, 12.5);
      const bricks = (R2) => (u, v) => (v % 1.5 < 0.4 || (u + (Math.floor(v / 1.5) % 2) * 1.5) % 3 < 0.4 ? R2[0] : R2[2]);
      prism(p, CX, by - 7, 5.5, 5.5, 11, over(bricks(B), (u, v) => windowAt(u, v, 1.6, 5.4, 2.4, 3, M[4], LIT)), bricks(darker(B, 0.25)), C[3]);
      p.rect(CX - 1.5, by - 27.5, 3, 5, M[2]); p.rect(CX - 2, by - 28, 4, 1, M[4]);
      // dos balsas: entra sucia y sale limpia
      for (const [x, a] of [[-7, [0x6c5830, 0x94804c, 0xc0b080]], [7, [0x1c78c8, 0x38b8f4, 0xc0f8ff]]]) {
        tube(p, CX + x, by - 5, 5, 4, C, 0.3, undefined, C[3]); p.ball(CX + x, by - 9, 4.2, 2, a[0], 0); p.ball(CX + x, by - 8.8, 3.8, 1.7, a[1], 0); p.rect(CX + x - 2, by - 9.4, 2.5, 0.5, a[2]); p.rect(CX + x + 0.4, by - 8.3, 1.8, 0.5, a[2]);
        p.rect(CX + x - 4.5, by - 10.4, 9, 0.7, M[3]); p.rect(CX + x - 0.4, by - 11.4, 0.9, 2, 0xf0b838);
      }
      p.rect(CX - 3, by - 4, 6, 1.6, M[3]); p.rect(CX - 3, by - 4, 6, 0.5, M[4]); p.ball(CX, by - 4.6, 1.5, 1.5, 0xe84838, 0);
    },
    acuario(p, t) {
      const by = BY - 1.5, C = concrete(t), F = key(t, '#6c7c84', '#b8d8e4', '#ffffff'), s = 11, h = 13, G = [0x0c4c84, 0x1c84c4, 0x48c4ec];
      slab(p, t, 12.5);
      const fish = [[2.6, 8.5, 0xff8c3c], [7, 5.4, 0xffd84c], [5.2, 10.6, 0xff5a8c], [8.8, 9.4, 0xf4f8ff]];
      const tank = (seed, dim) => (u, v) => {
        if (v < 1.6) return dim ? C[1] : C[2]; if (v > h - 0.8 || u < 0.5 || u > s - 0.5) return F;
        for (const [x, y, c] of fish) { const a = u - ((x + seed) % (s - 2)) - 0.6, b = v - y; if ((a / 1.4) ** 2 + (b / 0.8) ** 2 < 1) return a > 0.6 && Math.abs(b) < 0.3 ? 0x181828 : c; if (a < -1 && a > -2.1 && Math.abs(b) < (-a - 0.9) * 0.8) return c; }
        const q = (u * 0.9 + seed) % 3.2; if (v < 4 + ((Math.floor((u * 0.9 + seed) / 3.2) * 7 + seed) % 4) && Math.abs(q - 1.4 - Math.sin(v * 1.2) * 0.5) < 0.5) return v % 1.5 < 0.7 ? 0x30c088 : 0x209068;
        if (v < 2.4) return 0xf0d090; if (Math.abs((u - v * 0.6 + 20) % 7 - 2) < 0.4) return 0xd8ffff;
        return mix(G[v > 9 ? 2 : v > 5 ? 1 : 0], 0x081c3c, dim);
      };
      prism(p, CX, by, s, s, h, tank(0, 0), tank(4, 0.25), (a, b) => (a < 0.8 || b < 0.8 || a > s - 0.8 || b > s - 0.8 ? F : Math.sin(a * 1.7 + b * 2.3) > 0.7 ? 0xe0ffff : G[2]));
      // un pez de letrero
      const y = by - h - 11; p.rect(CX - 0.5, y, 1, 6, C[1]); p.ball(CX, y - 1, 4.6, 3, [0xd85820, 0xff8c3c, 0xffc070], 0); p.draw(CX - 8, y - 4, CX - 3, y + 2, (x, q) => Math.abs(q - y + 1) < (CX - 3.6 - x) * 0.75, 0xff8c3c); p.ball(CX + 2.2, y - 1.8, 1, 1, 0xffffff, 0); p.rect(CX + 2.2, y - 2.2, 0.75, 0.75, 0x181828);
    },
    teatro(p, t) {
      const by = BY - 1.5, C = concrete(t), W = ramp(t, '34202c 54344c 78506c', '4c2c5c 74488c a070b8', '5c2c8c 8c4cc8 b880f4'), D = darker(W, 0.3), N0 = 0xff60cc, N1 = 0x60f0ff;
      slab(p, t, 12.5);
      const bulbs = (u, v) => (v > 7.6 && v < 8.8 ? (Math.floor(u / 0.9) % 2 ? 0xfff0a0 : N0) : -1);
      const door = (u, v) => (u > 3.4 && u < 8.4 && v < 5.4 ? (u < 3.9 || u > 7.9 || v > 4.9 ? 0xffd24d : Math.abs(u - 5.9) < 0.25 ? 0x3c1028 : Math.floor(u * 2) % 2 ? 0xc02850 : 0x901c3c) : -1);
      prism(p, CX, by, 11.5, 11.5, 10, over((u, v, b) => step(0.55, W, 0.4, b), bulbs, (u, v) => windowAt(u, v, 2, 2, 2.6, 3.6, 0xffd24d, [0x38a8d0, 0xa0f8ff]), (u, v) => windowAt(u, v, 6.8, 2, 2.6, 3.6, 0xffd24d, [0xd048a0, 0xffb0e8])), over((u, v, b) => step(0.55, D, 0.4, b), bulbs, door), (a, b) => (a < 0.8 || b < 0.8 ? W[2] : W[0]));
      // el holograma de un robot sobre el tejado
      const y = by - 14.5; p.ball(CX, y - 1, 4.4, 2.1, 0x2c3c5c, 0); p.ball(CX, y - 1.4, 3.4, 1.5, N1, 0);
      p.draw(CX - 6, y - 16, CX + 6, y - 2, (x, q) => (Math.abs(x - CX) < 3.8 && q > y - 14 && q < y - 8.6) || (Math.abs(x - CX) < 2.6 && q > y - 8 && q < y - 3.6) || (Math.abs(Math.abs(x - CX) - 4) < 0.8 && q > y - 8 && q < y - 5) || (Math.abs(x - CX) < 0.4 && q > y - 16),
        (x, q) => (q > y - 12.6 && q < y - 10.4 && Math.abs(Math.abs(x - CX) - 1.7) < 0.8 ? 0xffffff : ((q * 2) | 0) % 3 ? 0x50d8f0 : 0xb8fcff));
      p.rect(CX - 11, by - 17, 1, 4, C[2]); p.rect(CX + 10, by - 17, 1, 4, C[2]); p.ball(CX - 10.5, by - 17.5, 1.2, 1.2, N0, 0); p.ball(CX + 10.5, by - 17.5, 1.2, 1.2, N1, 0);
    },
  });

  // lo que queda de un edificio destruido
  function ruin(p, t, type) {
    const C = concrete(t * 0.5), col = { planta: 0x8c34a4, vivienda: 0xb05c48, huerto: 0x4c7c34, cupula: 0x80c8d0, mural: 0xd06ca0, escuela: 0xd8a458, bomberos: 0xcc4840, plaza: 0x88a0b0, estufa: 0x80788c, faro: 0xd85048, nave: 0x6c84a8, monumento: 0xd8a040, mercado: 0xd86048, pisos: 0xb85038, molino: 0xd8b090, invernadero: 0x5cb890, hospital: 0xa8b8c8, barco: 0x3c7ca0, mixta: 0xc89c70, farolas: 0xd070b0, jardin: 0x4c9c44, termas: 0xd8b088, depuradora: 0xb05040, acuario: 0x3c8cc0, teatro: 0x8c50b8 }[type] || C[2], W = [mix(col, 0x140c10, 0.72), mix(col, 0x2c2020, 0.55), mix(col, 0x705c50, 0.5), mix(col, 0xa89880, 0.4)];
    slab(p, t * 0.5, 12);
    const by = BY - 2, s = 10, jag = (u, seed) => 3.5 + noise(u, seed, 1.7, 23) * 11;
    // paredes de atrás por dentro
    p.draw(CX - s, by - 24, CX, by - 4, (x, y) => { const b = x - CX + s, v = by - (s + b) / 2 - y; return b >= 0 && b < s && v >= 0 && v < jag(b, 3); }, (x, y) => ((x * 2 | 0) % 4 ? W[1] : W[0]));
    p.draw(CX, by - 24, CX + s, by - 4, (x, y) => { const a = s - (x - CX), v = by - (a + s) / 2 - y; return a >= 0 && a < s && v >= 0 && v < jag(a, 9) * 0.7; }, (x, y) => ((y * 2 | 0) % 4 ? W[0] : 0x1c1418));
    plane(p, CX, by, s, s, (a, b, d) => step(noise(a, b, 1.4, 6), [0x241a1a, C[0], C[1]], 0.8, d));
    const rnd = R.rng(type.length * 31 + 5);
    for (let i = 0; i < 13; i++) {
      const a = 1 + rnd() * 8, b = 1 + rnd() * 8, r = 0.8 + rnd() * 1.6;
      p.ball(CX - a + b, by - (a + b) / 2 - r * 0.5, r * 1.2, r, i % 3 ? [C[0], C[1], C[2], C[3]] : W, 0.4, 0x1c1418);
    }
    prism(p, CX, by, s, 0, 4, (u, v) => (v < jag(u, 31) * 0.38 ? (v % 1.5 < 0.5 ? W[1] : W[2]) : -1), 0);
    prism(p, CX, by, 0, s, 4, 0, (u, v) => (v < jag(u, 37) * 0.38 ? (v % 1.5 < 0.5 ? W[0] : W[1]) : -1));
    for (const [x, y, q] of [[-4, -9, 0.5], [3, -8, -0.6]]) for (let i = 0; i < 9; i += 0.5) p.rect(R.snap(CX + x + i * q), by + y - i, 0.5, 1, 0x5c4c44);
  }

  // averías: hollín, grietas y agujeros
  function damage(p) {
    const d = p.d, rnd = R.rng(17), spots = [[-4, -12, 3], [4, -15, 3.4], [1, -7, 2.4]];
    for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) {
      const k = (j * p.w + i) * 4; if (!d[k + 3]) continue;
      const x = (i + 0.5) / R.PX - CX, y = (j + 0.5) / R.PX - BY;
      let f = 0.66;
      for (const [a, b, r] of spots) { const q = Math.hypot(x - a, y - b) / r + (noise(x + 20, y + 50, 1, 3) - 0.5) * 0.6; if (q < 0.5) f = Math.min(f, 0.14); else if (q < 1) f = Math.min(f, 0.38); }
      d[k] = d[k] * f + 8; d[k + 1] *= f; d[k + 2] *= f;
    }
    for (const [a, b, r] of spots) for (let n = 0; n < 3; n++) {
      let x = CX + a, y = BY + b; const an = rnd() * 6.3;
      for (let i = 0; i < r * 5; i++) {
        x += Math.cos(an) * 0.5 + (rnd() - 0.5) * 0.7; y += Math.sin(an) * 0.5 + (rnd() - 0.5) * 0.7;
        const k = Math.floor(y * R.PX) * p.w + Math.floor(x * R.PX);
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
  R.buildingSprite = function (type, state, painted, look, frozen) {
    const t = Math.round(clamp(look) * 10) / 10, id = [type, state, +painted || 0, t, frozen ? 1 : 0].join('|');
    let c = cache.get(id);
    if (c) return c;
    if (cache.size > 160) cache.clear();
    const p = new Px(SW, SH), { RUIN, BROKEN } = R.CITY_RULES;
    if (state === RUIN) ruin(p, t, type);
    else { DRAW[type](p, t, painted); if (state === BROKEN) damage(p); }
    if (frozen) freeze(p);
    cache.set(id, (c = p.outline(key(t, '#160e0e', '#1a1220', '#141830')).canvas()));
    return c;
  };

  // ---------- suelo de la ciudad ----------
  // map: medidas del plano (R.STREETS). green(c, r): 0 piedra, 1 hierba. tile(c, r): 'mar', 'muelle', 'monte' (sin comprar) o ''.
  // rim(c, r): color del edificio que hay en la casilla; kerb(a, b): color del bordillo de una manzana. Se dibuja una vez y se guarda.
  R.makePlatform = function (map, TW, TH, look, theme, green, tile, rim, kerb) {
    const memo = (f, m = map.n) => { const l = []; for (let i = 0; i < m * m; i++) l.push(f(Math.floor(i / m), i % m)); return (c, r) => l[c * m + r]; };
    tile = memo(tile); green = memo(green); rim = memo(rim); kerb = memo(kerb, map.n / 2);
    const hc = {}, hr = {}; // dónde cae cada punto a lo largo y a lo ancho
    const N = map.size, n = map.n, t = clamp(look), S = smooth(t), w = N * TW, h = N * TH + 12, p = new Px(w + 4, h + 4, w / 2 + 2, 2), desert = theme === 'desierto', ice = theme === 'helada', coast = theme === 'costa';
    const T = theme === 'capital' ? ramp(t, '1c1a22 2c2a36 403c4a 585464', '3c4860 5c6884 7c88a4 a4b0c4', '6c84b4 94acd8 bcd0f0 ecf4ff') : desert || coast ? ramp(t, '5c3c24 7c5430 9c7040 b88c54', '8c6438 b08448 d0a460 e4c07c', 'b87c3c dca050 f8c46c ffe09c') : ramp(t, '38302e 4c423e 60544c 74665a', '585450 747068 908a7e a8a294', '7c84a0 a0a8c0 c4ccdc e4ecf4');
    const G = ramp(t, '34401c 485828 606c34 7c8444', '2c6034 448040 68a04c 98c060', '1c8c3c 38b848 70e054 b0ff70');
    const A = ramp(t, '1c2c2c 2c4440 446054 64806c', '1c4c74 2c7898 4ca4b8 a4dcd4', '0c60b8 1890dc 30c0ec b0f8ff'), P = ramp(t, '3a2418 54341f 70482a 8c603a', '54341f 7c5030 a06c40 c08c58', '7c4420 a8642c d08c40 f0b464');
    const D = desert ? ramp(t, '34200f 543418 744c26 946838', '54341c 7c5028 a07038 c09050', '7c4418 a86428 d08c40 f0b860') : ramp(t, '1c1412 2e211c 443028 5c4438', '342820 503c2e 70543e 907054', '4a2418 74401f a4602c d08840');
    const SN = ramp(t, '6c6264 8c8280 aca09a c8beb4', '8c9ccc acb8dc d0d8ec f0f0fa', '90c4f8 b8dcff e0f4ff ffffff');
    const ROAD = theme === 'capital' ? ramp(t, '18161e 24222c 302e3a', '1c2438 283450 34446c', '20305c 2c4478 3c5c98') : ice ? ramp(t, '3c3a40 4c4a50 5c5a60', '5c6c94 7488b0 8ca4c8', '6c8cc0 88acdc a4c8f0') : ramp(t, '241c1a 322826 403430', '34323c 44424e 545260', '3c4460 4a5474 5a668a');
    // en la costa el canto es agua, más oscura hacia el fondo
    const water = (f) => (u, v, b) => (v > 9.3 ? A[3] : step(0.12 + v * 0.07 * f + (noise(u + f * 50, v * 2, 5, 5) - 0.5) * 0.35, A.slice(0, 3), 0.6, b));
    if (coast) prism(p, 0, N * TH + 10, w / 2, w / 2, 10, water(1), water(0.7));
    // canto de tierra
    else prism(p, 0, N * TH + 10, w / 2, w / 2, 10, (u, v, b) => (v > 9.5 ? T[3] : v > 8 ? T[1] : step(0.35 + v * 0.05 + (noise(u, v * 1.6, 3, 5) - 0.5) * 0.7, D, 0.7, b)), (u, v, b) => (v > 9.5 ? T[2] : v > 8 ? T[0] : step(0.12 + v * 0.04 + (noise(u + 90, v * 1.6, 3, 5) - 0.5) * 0.6, D, 0.7, b)));
    p.draw(-w / 2, 0, w / 2, N * TH, null, (x, y, b) => {
      const u = x / (TW / 2), v = y / (TH / 2), c = (v + u) / 2, r = (v - u) / 2;
      if (c < 0 || r < 0 || c >= N || r >= N) return -1;
      map.find(c, hc); map.find(r, hr);
      const ci = hc.i, ri = hr.i, fc = hc.f, fr = hr.f, edge = Math.min(fc, fr, 1 - fc, 1 - fr);
      const out = Math.max(hc.out, hr.out); // cuánto se sale de la manzana: 0 dentro, luego el bordillo y la calle
      let kind = tile(ci, ri);
      if (out > 0) {
        // lo que toca este trozo de calle, a los dos lados
        const near = [tile(hc.i, hr.i), tile(hc.j, hr.i), tile(hc.i, hr.j), tile(hc.j, hr.j)];
        const own = near.filter((k) => k === '' || k === 'muelle');
        if (!own.length) kind = near.includes('mar') ? 'mar' : 'monte';
        else if (kind === '' && out < map.kerb) { const k = kerb(ci >> 1, ri >> 1); return k ? step(0.62 + (x < 0 ? 0.2 : 0) - out * 2, [mix(k, 0, 0.35), k, mix(k, 0xffffff, 0.45)], 0, b) : T[3]; }
        else {
          const mid = Math.abs(hc.out - map.half), mir = Math.abs(hr.out - map.half);
          const line = (hc.out > 0) !== (hr.out > 0) && (hc.out > 0 ? mid : mir) < 0.035 && ((hc.out > 0 ? r : c) * 2.6) % 1 < 0.5;
          if (own.every((k) => k === 'muelle')) { const q = ((c + r) * 5) % 1; return q < 0.14 ? P[0] : step(0.55 + (noise(c * 14, r * 14, 1.2, 47) - 0.5) * 0.4, P, 0.3, b); }
          if (line && (t > 0.3 || noise(c * 9, r * 9, 3, 71) > 0.5)) return ice ? SN[3] : theme === 'capital' ? 0x5cf0ff : mix(ROAD[2], 0xfff4c8, 0.4 + 0.6 * t);
          if (t < 0.55 && Math.abs(noise(c * 14, r * 14, 5, 72) - 0.5) < 0.02 * (1 - t)) return ROAD[0];
          if ((desert || coast) && noise(c * 14, r * 14, 3.4, 73) > 0.66) return T[1]; // arena que trae el viento
          if (ice && noise(c * 14, r * 14, 3, 74) > 0.42) return step(0.4 + (noise(c * 14, r * 14, 4, 19) - 0.5) * 0.7, SN, S, b);
          return step(0.45 + (noise(c * 14, r * 14, 2, 7) - 0.5) * 0.6, ROAD, 0.4, b);
        }
      } else if (kind === '' || kind === 'muelle') {
        const col = rim(ci, ri); // el solar de cada edificio lleva el color de su función
        if (col && edge < 0.1) return edge < 0.075 ? col : mix(col, 0, 0.45);
      }
      if (kind === 'mar') {
        // espuma donde toca la orilla o un muelle
        const foam = [[fc, -1, 0], [1 - fc, 1, 0], [fr, 0, -1], [1 - fr, 0, 1]].some(([d, a, e]) => d < 0.1 + noise(c * 14, r * 14, 1.5, 44) * 0.13 && out === 0 && ci + a >= 0 && ri + e >= 0 && ci + a < n && ri + e < n && tile(ci + a, ri + e) !== 'mar' && (ci + a) >> 1 === ci >> 1 && (ri + e) >> 1 === ri >> 1);
        if (foam) return 0xf0fffc;
        if (Math.sin(y * 2.2 + noise(x, y, 7, 45) * 9) > 0.965) return A[3];
        return step(0.4 + ((ci + ri) % 2) * 0.06 + (3 - (c + r) * 0.35) * 0.05 + (noise(x, y * 2, 5, 46) - 0.5) * 0.5, A.slice(0, 3), 0.5, b);
      }
      if (kind === 'monte') { // sin limpiar: tierra, cascotes y el borde de cada parcela
        if (Math.abs(out - map.half) < 0.045 && (Math.floor((c + r) * 6) % 2)) return T[2];
        const q = noise(c * 14, r * 14, 2.6, 61);
        return q > 0.74 ? T[1] : q > 0.7 ? 0x1c1418 : step(0.25 + (noise(c * 14, r * 14, 6, 62) - 0.5) * 0.7, D, 0.6, b);
      }
      if (kind === 'muelle') {
        if (edge < 0.05) return P[0];
        const q = (fc * 6) % 1, row = Math.floor(fc * 6);
        return q < 0.14 ? P[0] : Math.abs(fr - (row % 2 ? 0.35 : 0.7)) < 0.03 ? P[0] : step(0.55 + ((row * 3) % 4) * 0.12 + (noise(c * 14, r * 14, 1.2, 47) - 0.5) * 0.3, P, 0.3, b);
      }
      const g = green(ci, ri), grass = noise(c * 14, r * 14, 4, 15) * 0.6 + noise(c * 14, r * 14, 1.3, 16) * 0.4 < g * 1.15 - 0.08 + (0.12 - Math.min(0.12, edge)) * g * 2;
      if (grass) { const n = noise(c * 14, r * 14, 1.1, 21); return n > 0.93 && t > 0.4 ? [0xffffff, 0xffd03c, 0xff8cb0][(ci + ri * 2) % 3] : step(0.55 + ((ci + ri) % 2) * 0.1 + (n - 0.5) * 0.7, G, 0.5, b); }
      if (ice) return edge < 0.03 ? SN[0] : step(0.62 + ((ci + ri) % 2) * 0.12 + (noise(c * 14, r * 14, 4, 19) - 0.5) * 0.7, SN, S, b);
      if (edge < 0.035) return T[0];
      if (Math.min(fc, fr) > 0.9) return T[3];
      const crack = t < 0.6 && Math.abs(noise(c * 14, r * 14, 5, ci * 7 + ri + 40) - 0.5) < 0.018 * (1 - t);
      if (crack) return T[0];
      if (t < 0.45 && noise(c * 14 + 60, r * 14, 5, 33) > 0.68 + t * 0.4) return desert ? T[1] : 0x74442c; // manchas de óxido
      return step(0.5 + ((ci * 3 + ri * 5) % 4) * 0.07 + (noise(c * 14, r * 14, 2, 19) - 0.5) * (0.35 * S + 0.08), T, 0.8 * S, b);
    });
    return p.canvas();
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
  R.personSprite = function (kind, frame) {
    const id = kind + frame;
    if (people[id]) return people[id];
    if (kind === 'maquina') {
      // vecino de la capital: un robot pequeño
      const p = new Px(8, 11, 4, 10), M = [0x7488a8, 0xb4c8e0, 0xf0f8ff];
      p.rect(-2.5, -1.5, 5, 1.5, 0x34405c); p.rect(-2.5 + (frame ? 0.5 : 0), -1, 1, 0.5, M[1]); p.rect(0.5 + (frame ? 0.5 : 0), -1, 1, 0.5, M[1]);
      p.rect(-2, -4, 4, 2.5, 0xf4783c); p.rect(-2, -4, 4, 0.5, 0xffb070); p.rect(-2.5, -8, 5, 4, M[1]); p.rect(-2.5, -8, 5, 0.5, M[2]); p.rect(2, -8, 0.5, 4, M[0]);
      p.rect(-2, -7, 4, 2, 0x16284c); p.rect(-1.5, -6.5, 1, 1, 0x5ff4ff); p.rect(0.5, -6.5, 1, 1, 0x5ff4ff); p.rect(0, -9.5, 0.5, 1.5, M[0]); p.rect(-0.25, -10, 1, 1, 0xff5a4d);
      return (people[id] = p.outline(0x1a1220).canvas());
    }
    const p = new Px(8, 11, 4, 10), shirt = hex(R.HUMANS[kind].color), skin = { ingeniero: 0xe8b48f, agricultor: 0x9c6444, artista: 0xf4c8a4 }[kind], hair = { ingeniero: 0x4a2c20, agricultor: 0x241820, artista: 0xc8642c }[kind];
    const legs = 0x34487c, a = frame ? 0.5 : 0;
    p.rect(-1.5, -2, 1, 2 - a, legs); p.rect(0.5, -2, 1, 2 - (frame ? 0 : 0.5), legs);
    p.rect(-1.5, -5, 3, 3, shirt); p.rect(0.5, -5, 1, 3, mix(shirt, 0x301830, 0.25)); p.rect(-2, -4.5 + a, 0.5, 2, skin); p.rect(1.5, -4.5 + (0.5 - a), 0.5, 2, skin);
    p.ball(0, -6.5, 1.7, 1.6, skin, 0); p.rect(-1.5, -8.5, 3, 1.2, hair); p.rect(-0.5, -6.5, 0.5, 0.5, 0x241820); p.rect(1, -6.5, 0.5, 0.5, 0x241820);
    if (kind === 'ingeniero') { p.rect(-1.5, -9, 3, 1.5, 0xffd03c); p.rect(-2, -7.5, 4, 0.5, 0xe0a020); }
    if (kind === 'agricultor') { p.rect(-1, -9, 2, 1, 0xf0d080); p.rect(-2.5, -8, 5, 0.5, 0xd8a850); p.rect(-1, -4, 2, 2, 0x4c6cb0); }
    if (kind === 'artista') { p.rect(-1.5, -9, 3, 1, 0x8c3cc8); p.rect(-2, -8.5, 1, 0.5, 0x8c3cc8); p.rect(2, -4, 0.5, 2, 0x7a4a28); p.rect(2, -4.5, 0.5, 0.5, 0x5ff4ff); }
    return (people[id] = p.outline(0x1a1220).canvas());
  };
})();
