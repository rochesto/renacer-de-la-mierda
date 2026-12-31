// EL PLANO de cada ciudad: dónde cae cada solar, por dónde van las calles y cómo es el suelo.
// Las reglas cuentan casillas (c, r) y manzanas (a, b) de 2 × 2; de aquí solo sacan qué manzanas se tocan. Todo medido en casillas.
// Los planos de este archivo están dibujados uno a uno; los que tienen semilla salen de js/mapa.js.
(function () {
  const R = (window.R = window.R || {});
  const { Px, key, step, noise, mix, clamp } = R.art, pal = (s) => R.art.pal(s).map(R.art.hex);
  const U = 14; // píxeles lógicos por casilla

  // ---------- plano libre: barrios con calles curvas y una plaza ----------
  // Cada barrio es lo que queda más cerca de su centro que del de los demás; la calle va por la frontera, y `bend` la curva.
  // cells: centros de 7 × 7 barrios (los del borde no existen: solo cierran las calles). lots: la esquina de atrás de los
  // 4 solares de cada barrio, en el orden (0,0) (1,0) (0,1) (1,1). Los datos salen de una búsqueda que comprueba que
  // ningún solar pisa la acera ni a otro.
  const HALF = 0.42, WALK = 0.36, RIM = 0.065, RIVER = 1; // media calle, acera, bordillo y medio río
  const nums = (s) => s.trim().split(/\s+/).map((p) => p.split(',').map(Number));
  const wave = (u, v) => [u + 0.34 * Math.sin(v * 0.62 + 0.8) + 0.16 * Math.sin(v * 1.31 + u * 0.4), v + 0.34 * Math.sin(u * 0.57 + 2.1) + 0.16 * Math.sin(u * 1.23 - v * 0.35 + 1)];
  const bend = (u, v, s) => { const p = wave(u + s, v + 2 * s); return [p[0] - s, p[1] - 2 * s]; }; // s: otro trozo de la misma ola, para que cada ciudad tenga sus curvas
  const unbend = (u, v, s) => { let x = u, y = v; for (let i = 0; i < 8; i++) { const [p, q] = bend(x, y, s); x -= p - u; y -= q - v; } return [x, y]; };

  // ---------- los colores de cada ciudad: [en ruinas, limpia] de más oscuro a más claro ----------
  const duo = (a, b) => { const x = pal(a), y = pal(b); return x.map((c, i) => [c, y[i]]); };
  const RUST = { asf: '8a7a6c 94836f 9c8b76', pav: 'a8937a b8a288 c4b096 d4c2a8' }, LAWN = duo('8c7c50 988858 a49462 b4a470', '4c9c50 5cb058 74c464 94d878');
  const THEMES = {
    piedra: { dirt: duo('9c7c5c a88866 b49472 c0a07c', '6cb05c 7cbc66 8cc872 9cd480'), grass: LAWN, asf: duo(RUST.asf, '6d7583 757d8b 7c8492'), pav: duo(RUST.pav, 'b0b6bc c6cacc d4d8d8 e6e8e6'), line: [0xc8b080, 0xf0dc90], bits: [[0x7c6450, 0x5ca04c], [0xc8b498, 0xb0e090]], trees: ['verde', 'verde', 'azul', 'lila', 'turq'], lush: 0.7 },
    desierto: { dirt: duo('a87c50 b48858 c09464 cca474', 'e0b468 e8c078 f0cc8a f8dca4'), grass: duo('8c7c44 988850 a4945c b4a46c', '74a450 88b45c a0c46c c0dc8c'), asf: duo('8c705c 967a62 a0846a', 'a08474 aa8e7c b49886'), pav: duo('ac8c6c bc9c78 c8a884 d8bc98', 'd4b088 e8c8a0 f2d8b4 fcecd0'), line: [0xd0ac78, 0xfff0c0], bits: [[0x8c6844, 0xd0a058], [0xdcbc8c, 0xfff0c4]], trees: ['palma', 'cactus', 'palma', 'verde', 'cactus'], lush: 0.25 },
    helada: { dirt: duo('8c8484 989090 a49c9c b4acac', 'c0d8ec d0e4f4 e0f0fa f4fcff'), grass: duo('747c6c 80887c 8c9488 9ca498', '64ac7c 78bc88 90cc9c b0e0b8'), asf: duo('74707c 7e7a86 888490', '7c90b0 8498b8 8ca2c0'), pav: duo('989094 a89fa2 b4acae c8c0c0', 'a4b8d0 bccce0 ccdaea e4eef8'), line: [0xb8b4b8, 0xf4fcff], bits: [[0x7c7478, 0xb0ccE4], [0xc0b8b8, 0xffffff]], trees: ['pino', 'pino', 'pino', 'azul', 'pino'], lush: 0 },
    costa: { dirt: duo('a48460 b08e68 bc9a74 c8a880', 'e4cc90 ecd8a0 f4e4b4 fcf0cc'), grass: LAWN, asf: duo(RUST.asf, '7c8494 848c9c 8c94a4'), pav: duo(RUST.pav, 'b8bcb8 d0d0c8 e0e0d8 f0f0e8'), line: [0xc8b080, 0xfff4c0], bits: [[0x846850, 0xd8bc80], [0xd0b890, 0xfffce4]], trees: ['palma', 'verde', 'palma', 'turq', 'palma'], lush: 0.6 },
    capital: { dirt: duo('64606c 6e6a78 787484 868294', '94b0d8 a4c0e4 b4d0f0 c8e0fa'), grass: duo('5c6c6c 667876 708480 7e928e', '40a094 50b4a4 68c8b4 94e0c8'), asf: duo('545260 5c5a68 646270', '5c6c94 64749c 6c7ca6'), pav: duo('747080 827e8e 908c9c a4a0b0', 'a8b4d4 c4cee8 d6def2 ecf2fc'), line: [0x788098, 0x7cf0ff], bits: [[0x504c58, 0x84a0cc], [0x9894a4, 0xe4f4ff]], trees: ['lila', 'turq', 'azul', 'lila', 'turq'], lush: 0.45 },
  };
  const tones = (l, t) => l.map(([a, b]) => mix(a, b, t));
  const SEA = duo('4c6864 587870 64887c 8ca898', '2c9ccc 40b0d8 58c4e4 a4ecf4');
  const SHORE = 8; // en una ciudad con mar, las casillas con c + r mayor son agua, como en las reglas (js/city.js)

  class FreePlan {
    constructor(o) {
      this.id = o.id; this.skin = o.skin || o.id; this.theme = THEMES[this.skin]; this.shift = o.shift || 0; this.size = o.size; this.plaza = o.plaza; this.ringR = o.ring;
      // lo que solo tienen los mapas con semilla. river: el río pasa entre las columnas river y river + 1. lake: el barrio de fuera que es un lago. wood: cuánto bosque hay alrededor
      this.river = o.river; this.lake = o.lake; this.wood = o.wood || 0; this.seed = o.seed || 77;
      this.cells = nums(o.cells).map(([u, v], i) => { const a = Math.floor(i / 7) - 1, b = (i % 7) - 1; return { i, u, v, a, b, real: a >= 0 && b >= 0 && a < 5 && b < 5 }; });
      this.gap = this.cells.map((p) => this.cells.map((q) => Math.hypot(p.u - q.u, p.v - q.v))); // de centro a centro
      this.lots = nums(o.lots);
      // cruces y mitades de calle, en el espacio ya curvado
      const C = (a, b) => this.cells[(a + 1) * 7 + b + 1], avg = (l) => [l.reduce((s, c) => s + c.u, 0) / l.length, l.reduce((s, c) => s + c.v, 0) / l.length];
      this.nodes = Array.from({ length: 11 }, (_, c) => Array.from({ length: 11 }, (_, r) => {
        const as = c % 2 ? [(c - 1) / 2] : [c / 2 - 1, c / 2], bs = r % 2 ? [(r - 1) / 2] : [r / 2 - 1, r / 2];
        return avg(as.flatMap((a) => bs.map((b) => C(a, b))));
      }));
      if (o.sea) this.coast();
      if (!o.bare) this.trees = this.plant();
    }
    // ---------- la orilla ----------
    // shore[i]: a qué altura (en píxeles del plano) empieza el agua en la columna i. Deja en seco los solares de tierra y las calles por las que se anda
    coast() {
      const n = Math.round(this.size * 2 * U), land = [], dry = (c, r) => c + r <= SHORE;
      for (let c = 0; c < 10; c++) for (let r = 0; r < 10; r++) { const l = this.lot(c, r); if (dry(c, r)) land.push([l[0] + 1.12, l[1] + 1.12]); else { l[0] += 0.45; l[1] += 0.45; } }
      for (let c = 0; c <= 8; c++) for (let r = 0; c + r <= SHORE; r++) if (c % 2 === 0 || r % 2 === 0) { const p = this.way(c, r); land.push([p[0] + 0.62, p[1] + 0.62]); }
      const P = land.map(([u, v]) => [(u - v) * U + n / 2, ((u + v) * U) / 2]), raw = [];
      for (let i = 0; i < n; i++) { let y = 0; for (const [x, h] of P) y = Math.max(y, h - ((x - i) / 7) ** 2 * 0.6); raw.push(Math.max(y, this.size * 5.02 + 3 * Math.sin(i * 0.05) + 1.5 * Math.sin(i * 0.13))); }
      this.shore = raw.map((_, i) => { let s = 0, k = 0; for (let j = -14; j <= 14; j++) { const w = 15 - Math.abs(j); s += w * raw[Math.max(0, Math.min(n - 1, i + j))]; k += w; } return Math.max(raw[i] - 1.5, s / k) + 1; });
    }
    // cuánto se mete en el agua un punto, en píxeles (negativo: en tierra)
    wet(u, v) { if (!this.shore) return -99; const n = this.shore.length; return ((u + v) * U) / 2 - this.shore[Math.max(0, Math.min(n - 1, Math.round((u - v) * U + n / 2)))]; }
    lot(c, r) { return this.lots[((c >> 1) * 5 + (r >> 1)) * 4 + (r % 2) * 2 + (c % 2)]; }
    mid(a, b) { const l = [0, 1, 2, 3].map((i) => this.lots[(a * 5 + b) * 4 + i]); return [l.reduce((s, q) => s + q[0], 0) / 4 + 0.5, l.reduce((s, q) => s + q[1], 0) / 4 + 0.5]; }
    front(a, b) { const l = this.lots[(a * 5 + b) * 4 + 3]; return [l[0] + 1.15, l[1] + 1.15]; }
    // qué hay en un punto: barrio c y el de enfrente n, d: distancia al bordillo (negativa en la calle), w: a la línea central, w2: a la calle siguiente, s: a lo largo. Junto al río, wr: a su centro, y wet: 1 agua, 2 puente
    look(u0, v0, list = this.cells, o = {}) {
      const [u, v] = bend(u0, v0, this.shift); let A = 1e9, c = null;
      for (const q of list) { const x = q.u - u, y = q.v - v, e = x * x + y * y; if (e < A) { A = e; c = q; } }
      const G = this.gap[c.i], rv = this.river, up = rv !== undefined && c.a <= rv; let w = 1e9, w2 = 1e9, n = null, L = 1, wr = 1e9, nr = null;
      for (const q of list) { if (q === c) continue; const l = G[q.i], x = q.u - u, y = q.v - v, e = (x * x + y * y - A) / (2 * l); if (rv !== undefined && q.a <= rv !== up) { if (e < wr) { wr = e; nr = q; } } else if (e < w) { w2 = w; w = e; n = q; L = l; } else if (e < w2) w2 = e; }
      if (!n) n = nr;
      const q = Math.max(0, 0.6 - (w2 - w)) / 0.6; // esquinas redondas
      o.d = w - q * q * 0.15 - HALF; o.c = c; o.n = n; o.w = w; o.w2 = w2; o.s = ((u - c.u) * -(n.v - c.v) + (v - c.v) * (n.u - c.u)) / L; o.ring = false; o.wr = wr; o.wet = 0;
      if (wr - RIVER < o.d) { o.wet = wr >= RIVER ? 0 : w < HALF + 0.05 ? 2 : 1; if (o.wet !== 2) o.d = wr - RIVER; o.n = nr; }
      const pu = u0 - this.plaza[0], pv = v0 - this.plaza[1], rr = Math.sqrt(pu * pu + pv * pv), e = Math.abs(rr - this.ringR) - HALF; o.r = rr;
      if (rr < this.ringR + HALF + 0.35) { if (e < o.d || rr < this.ringR) { o.d = e; o.ring = true; } if (!o.ring) o.d -= 0.1 * Math.max(0, 0.35 - (e - o.d)) / 0.35; }
      return o;
    }
    // un punto de la calle, en las mismas medidas que usa la gente para andar (0 a 10, con cruces en los pares)
    way(c, r) {
      const i = Math.min(9, Math.floor(c)), j = Math.min(9, Math.floor(r)), x = c - i, y = r - j, N = this.nodes, f = (k) => (N[i][j][k] * (1 - x) + N[i + 1][j][k] * x) * (1 - y) + (N[i][j + 1][k] * (1 - x) + N[i + 1][j + 1][k] * x) * y;
      let u = f(0), v = f(1);
      for (let k = 0; k < 5; k++) { // hasta la frontera entre dos barrios
        let A = 1e9, a = null, w = 1e9, n = null; for (const q of this.cells) { const e = (q.u - u) ** 2 + (q.v - v) ** 2; if (e < A) { A = e; a = q; } }
        for (const q of this.cells) if (q !== a) { const e = ((q.u - u) ** 2 + (q.v - v) ** 2 - A) / (2 * Math.hypot(q.u - a.u, q.v - a.v)); if (e < w) { w = e; n = q; } }
        if (w < 0.01) break; const l = Math.hypot(n.u - a.u, n.v - a.v); u += ((n.u - a.u) / l) * w; v += ((n.v - a.v) / l) * w;
      }
      let p = unbend(u, v, this.shift); const dx = p[0] - this.plaza[0], dy = p[1] - this.plaza[1], h = Math.hypot(dx, dy); // la plaza se rodea
      if (h < this.ringR) p = [this.plaza[0] + (dx / (h || 1)) * this.ringR, this.plaza[1] + (dy / (h || 1)) * this.ringR];
      return p;
    }
    hit(u, v) {
      if (this.shore) { // en la costa el agua no tiene barrios: manda el solar más cercano
        let best = null; for (let c = 0; c < 10; c++) for (let r = 0; r < 10; r++) { const [x, y] = this.lot(c, r), e = Math.max(x - u, u - x - 1, y - v, v - y - 1); if (!best || e < best[2]) best = [c, r, e]; }
        return best[2] > 0.9 || Math.hypot(u - this.plaza[0], v - this.plaza[1]) < this.ringR ? null : [best[0], best[1], best[2] <= 0];
      }
      const o = this.look(u, v); if (!o.c.real || (o.ring && o.r < this.ringR)) return null;
      let best = null; for (let i = 0; i < 4; i++) { const [x, y] = this.lots[(o.c.a * 5 + o.c.b) * 4 + i], du = u - x, dv = v - y, e = Math.max(-du, du - 1, -dv, dv - 1); if (!best || e < best[0]) best = [e, o.c.a * 2 + (i % 2), o.c.b * 2 + (i >> 1)]; }
      return [best[1], best[2], best[0] <= 0];
    }
    // árboles: donde no hay solar ni calle, siempre los mismos
    plant() {
      const rnd = R.rng(this.seed), out = [], span = this.size + 7; // los barrios de los lados se salen del cuadro
      for (let i = 0; i < 2600 * (span / 21.5) ** 2; i++) {
        const u = rnd() * span - 6, v = rnd() * span - 6, o = this.look(u, v);
        if (this.wet(u, v) > -5) continue;
        if (o.ring || o.d < 0.2) continue;
        if (!o.c.real) { // el bosque de fuera, más tupido
          if (rnd() < this.wood && o.c.i !== this.lake && !out.some((t) => Math.hypot(t.u - u, t.v - v) < 0.72)) out.push({ u, v, a: -1, b: -1, kind: this.theme.trees[out.length % 5], r: 3.6 + (out.length % 3) * 0.4 });
          continue;
        }
        const k = (o.c.a * 5 + o.c.b) * 4; if ([0, 1, 2, 3].some((q) => { const [x, y] = this.lots[k + q]; return [0, 0.3, 0.55].some((k) => u - k > x - 0.16 && u - k < x + 1.16 && v - k > y - 0.16 && v - k < y + 1.16); })) continue; // ni lo pisa ni lo tapa
        if (out.some((t) => Math.hypot(t.u - u, t.v - v) < 1.02)) continue;
        out.push({ u, v, a: o.c.a, b: o.c.b, kind: this.theme.trees[out.length % 5], r: 3.6 + (out.length % 3) * 0.4 });
      }
      for (let i = 0; i < 3; i++) { const a = 2.1 + i * 1.05; out.push({ u: this.plaza[0] + Math.cos(a) * 1.02, v: this.plaza[1] + Math.sin(a) * 1.02, a: -1, b: -1, kind: ['lila', 'azul', 'turq', 'lila'][i], r: 3.8 }); }
      return out;
    }

    // ---------- suelo ----------
    // lo que no cambia nunca se mide una vez: qué hay en cada píxel
    get geo() {
      if (this._geo) return this._geo;
      const K = R.PX, w = this.size * 2 * U, h = this.size * U, W = Math.ceil(w * K), H = Math.ceil(h * K), n = W * H, g = { w, h, W, H, d: new Float32Array(n).fill(99), s: new Float32Array(n), w1: new Float32Array(n), w2: new Float32Array(n), r: new Float32Array(n), c: new Uint8Array(n), n: new Uint8Array(n), ring: new Uint8Array(n), wet: new Uint8Array(n), wr: new Float32Array(n).fill(99) }, o = {}, B = 16;
      for (let y0 = 0; y0 < H; y0 += B) for (let x0 = 0; x0 < W; x0 += B) {
        const X = (i) => ((i + 0.5) / K - w / 2) / U, Y = (j) => (((j + 0.5) / K) * 2) / U, mx = X(x0 + B / 2), my = Y(y0 + B / 2), cu = (my + mx) / 2, cv = (my - mx) / 2;
        const [bu, bv] = bend(cu, cv, this.shift), near = this.cells.map((c) => [(c.u - bu) ** 2 + (c.v - bv) ** 2, c]).sort((p, q) => p[0] - q[0]).slice(0, 10).map((q) => q[1]);
        if (!near.some((c) => c.real) && !near.slice(0, 3).some((c) => c.i === this.lake || c.a === this.river || c.a === this.river + 1)) continue;
        for (let j = y0; j < Math.min(H, y0 + B); j++) for (let i = x0; i < Math.min(W, x0 + B); i++) {
          const x = X(i), y = Y(j), k = j * W + i; this.look((y + x) / 2, (y - x) / 2, near, o);
          if (o.wr < RIVER + 0.14) o.wr += 1.3 * Math.max(0, 1 - Math.min(i, W - i, (H - j) * 2, j * 2) / (70 * K)) ** 2; // el río se afina al acabarse el plano
          if (o.c.i === this.lake) { const [p, q] = bend((y + x) / 2, (y - x) / 2, this.shift); o.d = Math.min(o.d, 2.7 - Math.hypot(p - o.c.u, q - o.c.v)); }
          if (this.wet((y + x) / 2, (y - x) / 2) > 0) continue;
          if (!o.c.real && !(o.d < 0.12 && o.n.real) && o.wr > RIVER + 0.14 && o.c.i !== this.lake) continue;
          g.d[k] = o.d; g.s[k] = o.s; g.w1[k] = o.w; g.w2[k] = o.w2; g.r[k] = o.r; g.c[k] = o.c.i; g.n[k] = o.n.i; g.ring[k] = o.ring ? 1 : 0; g.wet[k] = o.wet; g.wr[k] = o.wr;
        }
      }
      return (this._geo = g);
    }
    // piers: los muelles, [{ c, r }]. owns(a, b): si el barrio es tuyo. green(a, b): 0 tierra, 1 hierba. rim(c, r): color del edificio de un solar, o -1 si no hay que pintar el solar. kerb(a, b): color del bordillo
    floor(look, owns, green, rim, kerb, piers) {
      const g = this.geo, t = clamp(look), p = new Px(g.w, g.h), K = R.PX, m = (a, b) => mix(a, b, t), C = this.cells;
      const T = this.theme, DIRT = tones(T.dirt, t), GR = tones(T.grass, t), ASF = tones(T.asf, t), PAV = tones(T.pav, t), LINE = m(...T.line), SEA_T = tones(SEA, t);
      const old = (l) => l.map((c) => mix(c, DIRT[1], 0.5)), OA = old(ASF), OP = old(PAV);
      const info = C.map((c) => (c.real ? { own: owns(c.a, c.b), g: green(c.a, c.b), k: kerb(c.a, c.b), lots: [0, 1, 2, 3].map((i) => [...this.lots[(c.a * 5 + c.b) * 4 + i], rim(c.a * 2 + (i % 2), c.b * 2 + (i >> 1))]).filter((l) => l[2] >= 0) } : null));
      const D = p.d;
      for (let j = 0, k = 0; j < g.H; j++) for (let i = 0; i < g.W; i++, k++) {
        const d = g.d[k]; if (d > 90) continue;
        const x = ((i + 0.5) / K - g.w / 2) / U, y = ((j + 0.5) / K) * 2 / U, u = (y + x) / 2, v = (y - x) / 2, X = u * U + 30, Y = v * U + 30, A = info[g.c[k]], N = info[g.n[k]], n = noise(X, Y, 3, 7), ring = g.ring[k], b = 0.5;
        let c = -1;
        const river = g.wr[k] < RIVER + 0.13 && !ring;
        if ((river && g.wet[k] !== 2) || g.c[k] === this.lake) { // agua, con su espuma en la orilla. e: cuánto se mete en ella
          const e = river ? RIVER + 0.05 - g.wr[k] : d + 0.35; if (!river && e < -0.05) continue;
          c = e < 0 ? mix(DIRT[3], 0xffffff, 0.15) : e < 0.1 ? 0xf0ffff : e < 0.3 ? SEA_T[3] : e < 0.42 ? SEA_T[2] : noise(X, Y * 2, 4, 45) > 0.82 ? SEA_T[3] : step(0.45 + (noise(X, Y * 2, 8, 46) - 0.5) * 0.7, SEA_T.slice(0, 3), 0.3, b);
        } else if (river) { // puente
          const e = Math.min(1, g.w1[k] / HALF), F = (A && A.own) || (N && N.own) ? ASF : OA;
          c = e > 0.88 ? mix(PAV[3], 0xffffff, 0.45) : e > 0.78 ? PAV[1] : e > 0.7 ? F[0] : g.w1[k] < 0.034 && (g.s[k] * U + 800) % 8 < 4.5 ? LINE : step(0.5 + (n - 0.5) * 0.35, F, 0, b);
        } else if (d < 0) {
          const own = ring || (A && A.own) || (N && N.own); if (!own && !(A && N)) continue; // hacia el campo, solo si el barrio es tuyo
          const F = own ? ASF : OA;
          if (!ring && g.r[k] > this.ringR + HALF + 0.12 && g.r[k] < this.ringR + HALF + 0.44 && own && g.w2[k] > HALF && d < -0.05) c = (g.w1[k] * U + (g.n[k] > g.c[k] ? 1.5 : 0)) % 3 < 1.6 && (t > 0.4 || n > 0.45) ? PAV[3] : F[1];
          else if (!ring && own && g.w1[k] < 0.034 && g.w2[k] > HALF + 0.3 && (g.s[k] * U + 800) % 8 < 4.5 && (t > 0.4 || n > 0.6)) c = LINE;
          else if (d > -0.065) c = F[0];
          else if (t < 0.5 && Math.abs(noise(X, Y, 7, 3) - 0.5) < 0.016) c = mix(own ? F[0] : DIRT[0], 0x1c1418, 0.24);
          else if (!own || t < 0.5) { const q = noise(X, Y, 8, 21); c = q > (own ? 0.66 : 0.55) ? DIRT[q > 0.75 ? 1 : 0] : step(0.5 + (n - 0.5) * 0.35, F, 0, b); }
          else c = step(0.5 + (n - 0.5) * 0.35, F, 0, b);
        } else if (ring && g.r[k] < this.ringR) { // la plaza
          const r = g.r[k] * U, an = Math.atan2(v - this.plaza[1], u - this.plaza[0]);
          c = d < RIM ? PAV[3] : d < 0.11 ? PAV[0] : Math.abs(r - 9.5) < 0.4 ? PAV[0] : r > 11.5 && Math.abs(Math.sin(an * 2 + 1.57)) < 0.62 ? step(0.55 + (n - 0.5) * 0.7, GR, 0, b) : (Math.floor(X / 2.8) + Math.floor(Y / 2.8)) % 2 ? PAV[2] : PAV[3];
        } else if (A) {
          const P = A.own ? PAV : OP;
          if (d < RIM) c = A.k && A.own ? mix(A.k, 0xffffff, 0.12) : P[3];
          else if (d < 0.11) c = P[0];
          else {
            let lot = null, e = 0; for (const l of A.lots) { const du = u - l[0], dv = v - l[1]; if (du >= 0 && dv >= 0 && du < 1 && dv < 1) { lot = l; e = Math.min(du, dv, 1 - du, 1 - dv); break; } }
            if (lot && lot[2]) c = e < 0.075 ? lot[2] : step(0.5 + (n - 0.5) * 0.4, PAV, 0, b);
            else if (lot && e < 0.06) c = (X + Y) % 4 < 2.4 ? (A.own ? mix(PAV[3], 0xffffff, 0.75) : mix(DIRT[3], 0xffffff, 0.18)) : A.own ? PAV[0] : -1;
            else if (lot && A.own) c = noise(X, Y, 3, 60) > 0.7 ? mix(PAV[0], PAV[1], 0.4) : mix(PAV[0], 0x1c1418, 0.07);
            else if (A.own && d < WALK) c = X % 3 < 0.4 || Y % 3 < 0.4 ? PAV[1] : t < 0.5 && noise(X, Y, 5, 13) > 0.68 ? DIRT[0] : PAV[2];
            else if (A.own) c = noise(X, Y, 4, 15) * 0.6 + noise(X, Y, 1.3, 16) * 0.4 < A.g * 1.15 - 0.08 ? step(0.5 + (noise(X, Y, 6, 32) - 0.5) * 0.6 + (n > 0.8 ? 0.3 : 0), GR, 0.2, b) : step(0.5 + (noise(X, Y, 7, 32) - 0.5) * 0.8, DIRT, 0.3, b);
          }
        }
        if (c >= 0) { const q = k * 4; D[q] = c >> 16; D[q + 1] = (c >> 8) & 255; D[q + 2] = c & 255; D[q + 3] = 255; }
      }
      if (piers && piers.length) this.decks(p, piers, rim, t);
      return p.canvas();
    }
    // muelles: la tarima de cada uno y las pasarelas a lo que tiene al lado
    decks(p, piers, rim, t) {
      const W = pal('5c4434 7c5c44 94704f ac8864').map((c, i) => mix(c, pal('8c6440 b48450 cc9c64 e4bc84')[i], t)), g = this.geo, K = R.PX, D = p.d, is = (c, r) => piers.some((o) => o.c === c && o.r === r), solid = (c, r) => c >= 0 && r >= 0 && c < 10 && r < 10 && (c + r <= SHORE || is(c, r));
      const put = (inside, box, color) => {
        for (let j = Math.max(0, Math.floor(box[1] * K)); j < Math.min(g.H, box[3] * K); j++) for (let i = Math.max(0, Math.floor(box[0] * K)); i < Math.min(g.W, box[2] * K); i++) {
          const x = ((i + 0.5) / K - g.w / 2) / U, y = (((j + 0.5) / K) * 2) / U, e = inside((y + x) / 2, (y - x) / 2); if (e < 0) continue;
          const c = color((y + x) / 2, (y - x) / 2, e), q = (j * g.W + i) * 4; D[q] = c >> 16; D[q + 1] = (c >> 8) & 255; D[q + 2] = c & 255; D[q + 3] = 255;
        }
      };
      const X = (u, v) => (u - v) * U + g.w / 2, Y = (u, v) => ((u + v) * U) / 2, wood = (k, e) => (e < 0.06 ? W[0] : k % 1 < 0.16 ? W[0] : step(0.6 + ((Math.floor(k) * 3) % 4) * 0.1, W, 0, 0.5));
      const links = [], seen = new Set();
      for (const { c, r } of piers) for (const [a, b] of [[c - 1, r], [c, r - 1], [c + 1, r], [c, r + 1]]) if (solid(a, b)) { const id = [Math.min(a, c), Math.min(b, r), Math.max(a, c), Math.max(b, r)].join(); if (!seen.has(id)) { seen.add(id); links.push([this.lot(a, b), this.lot(c, r)]); } }
      // primero los pilotes, luego las pasarelas y encima las tarimas
      const each = (dy, color) => {
        for (const [a, b] of links) { const p0 = [a[0] + 0.5, a[1] + 0.5], du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv); put((u, v) => { const x = u - dy - p0[0], y = v - dy - p0[1], s = (x * du + y * dv) / L, w = Math.abs(x * dv - y * du) / L; return s < 0 || s > L || w > 0.26 ? -1 : 0.26 - w; }, [Math.min(X(...a), X(...b)) - 12, Math.min(Y(...a), Y(...b)) - 2, Math.max(X(...a), X(...b)) + 12, Math.max(Y(...a), Y(...b)) + 20], color || ((u, v, e) => wood((((u - p0[0]) * du + (v - p0[1]) * dv) / L) * 5 + 40, e))); }
        for (const { c, r } of piers) { const [a, b] = this.lot(c, r), col = rim(c, r); put((u, v) => { const x = u - dy - a, y = v - dy - b; return Math.min(x, y, 1 - x, 1 - y); }, [X(a, b) - 15, Y(a, b) - 1, X(a, b) + 15, Y(a, b) + 20], color || ((u, v, e) => (col && e < 0.075 ? col : wood((u - a) * 6, e)))); }
      };
      each(0.17, () => mix(W[0], 0x1c1418, 0.35)); each(0);
    }
    // el borde de un barrio entero: { img, x, y } en píxeles lógicos desde la esquina del suelo
    edge(a, b, col) {
      const id = (a + 1) * 7 + b + 1, key = id + col; this._edge = this._edge || {}; if (this._edge[key]) return this._edge[key];
      const g = this.geo, on = (k) => g.c[k] === id && !(g.ring[k] && g.r[k] < this.ringR) && g.d[k] > -0.05 && g.d[k] < 0.1; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
      for (let j = 0, k = 0; j < g.H; j++) for (let i = 0; i < g.W; i++, k++) if (on(k)) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
      if (x1 < x0) return null; // en el mar no hay acera
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1; x.fillStyle = col;
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (on(j * g.W + i)) x.fillRect(i - x0, j - y0, 1, 1);
      return (this._edge[key] = { img: c, x: x0 / R.PX, y: y0 / R.PX });
    }
  }

  // el campo que rodea la ciudad: un mosaico de 256 × 256 que casa consigo mismo
  const fields = {};
  R.FIELD = 256;
  R.fieldTile = (look, id) => {
    const t = Math.round(clamp(look) * 10) / 10, k = id + t; if (fields[k]) return fields[k];
    const p = new Px(R.FIELD, R.FIELD);
    if (id === 'mar') { const A = tones(SEA, t); p.draw(0, 0, R.FIELD, R.FIELD, null, (x, y, b) => { const q = noise(x, y * 2, 4, 45); return q > 0.86 ? A[3] : step(0.45 + (noise(x, y * 2, 8, 46) - 0.5) * 0.7, A.slice(0, 3), 0.4, b); }); return (fields[k] = p.canvas()); }
    const D = tones(THEMES[id].dirt, t), st = tones(THEMES[id].bits, t);
    p.draw(0, 0, R.FIELD, R.FIELD, null, (x, y, b) => { const q = noise(x, y * 2, 4, 31); return q > 0.84 ? st[1] : q > 0.81 ? st[0] : step(0.5 + (noise(x, y, 4, 32) - 0.5) * 0.8, D, 0.3, b); });
    return (fields[k] = p.canvas());
  };
  // el agua y su orilla, de lado a lado de la pantalla: x0, y0 es la esquina de atrás del plano; box, lo que se ve. Todo en píxeles lógicos
  R.drawSea = (ctx, plan, x0, y0, box, look, time) => {
    const F = R.FIELD, S = plan.shore, n = S.length, img = R.fieldTile(look, 'mar'), a = Math.floor(box[0]), b = Math.ceil(box[2]), at = (x) => y0 + S[Math.max(0, Math.min(n - 1, Math.round(x - x0)))];
    ctx.save(); ctx.beginPath(); ctx.moveTo(a, box[3]);
    for (let x = a; x <= b; x++) { ctx.lineTo(x, R.snap(at(x))); ctx.lineTo(x + 1, R.snap(at(x))); }
    ctx.lineTo(b + 1, box[3]); ctx.clip();
    for (let y = Math.floor(box[1] / F) * F; y < box[3]; y += F) for (let x = Math.floor(box[0] / F) * F; x < box[2]; x += F) ctx.drawImage(img, x, y, F + 0.5, F + 0.5);
    const t = clamp(look), foam = R.art.css(mix(0xc4ccbc, 0xffffff, t)), shoal = R.art.css(mix(0x7c9888, 0x8ce4ec, t));
    for (let x = a; x <= b; x++) {
      const y = at(x), w = Math.sin(time * 0.9 + x * 0.06) + Math.sin(time * 0.6 - x * 0.11);
      ctx.globalAlpha = 0.55; ctx.fillStyle = shoal; ctx.fillRect(x, R.snap(y), 1, R.snap(6 + w));
      ctx.globalAlpha = 0.95; ctx.fillStyle = foam; ctx.fillRect(x, R.snap(y), 1, R.snap(1.8 + w * 0.6));
      ctx.globalAlpha = 0.5; if (Math.sin(x * 0.19 + time * 0.3) > -0.3) ctx.fillRect(x, R.snap(y + 8 + w * 1.4), 1, 0.5);
    }
    ctx.restore();
  };

  // ---------- lo que adorna las calles ----------
  const TREE = { verde: [0x2a7440, 0x46a452, 0x74cc68, 0xa8ec90], azul: [0x2460a0, 0x3c8cd0, 0x64b8ec, 0xa8e4ff], lila: [0x6c3ca0, 0x9860cc, 0xc08ce8, 0xe8c4ff], turq: [0x1c7078, 0x34a0a0, 0x64ccc0, 0xb0f4e0],
    rosa: [0xa83c78, 0xe070a8, 0xf8a4cc, 0xffe0f0], naranja: [0x9c4418, 0xd86c24, 0xf4983c, 0xffd080], rojo: [0x7c2428, 0xb83c34, 0xe0644c, 0xffa884], oro: [0x94701c, 0xc89c2c, 0xecc84c, 0xfff09c] };
  const INK = 0x2a3142, DUST = 0x54443c, art = {}, keep = (id, f) => art[id] || (art[id] = f());
  // se pintan con R.blit restando (ox, oy), que es donde tocan el suelo
  R.treeSprite = (kind, r, alive) => keep('arbol' + (alive || kind === 'cactus' ? kind + r + alive : ''), () => {
    const p = new Px(18, 22, 9, 19);
    if (kind === 'cactus') {
      const G = alive ? pal('2c7c4c 48a45c 74c874') : pal('5c5c40 74704c 8c8860'), arm = (x, y, w, h) => { p.rect(x, y, w, h, G[1]); p.rect(x, y, 0.75, h, G[2]); p.rect(x + w - 0.75, y, 0.75, h, G[0]); };
      arm(-1.5, -11 - (r - 3.6), 3, 11 + (r - 3.6)); arm(-5, -8.5, 2, 4); p.rect(-4, -5.5, 3, 1.5, G[1]); arm(3, -10, 2, 4.5); p.rect(1, -6.5, 3, 1.5, G[1]);
      if (alive) p.rect(-1, -12.2 - (r - 3.6), 2, 1.5, 0xff8cb0);
      return p.outline(alive ? INK : DUST).canvas();
    }
    if (alive && kind === 'palma') {
      const G = pal('2c8450 48a858 7ccc68'); for (let i = 0; i < 20; i++) p.rect(-0.9 + Math.sin(i * 0.09) * 1.6, -i * 0.5 - 0.5, 1.6, 0.5, i % 4 < 1 ? 0x84603c : 0xac8454);
      for (const [a, l] of [[-2.9, 6.6], [-0.24, 6.6], [-2.3, 6], [-0.85, 6], [-1.57, 4.6], [2.75, 5.4], [0.4, 5.4]]) for (let i = 0; i <= 16; i++) { const k = i / 16; p.rect(1.3 + Math.cos(a) * l * k - 0.75, -10 + Math.sin(a) * l * 0.8 * k + 4 * k * k - 0.75, 1.75 - k, 1.75 - k, G[a > 0 || k > 0.8 ? 0 : k < 0.45 ? 2 : 1]); }
      p.rect(0.2, -9.4, 1, 1, 0xc87c3c); p.rect(1.6, -9, 1, 1, 0xc87c3c); return p.outline(INK).canvas();
    }
    if (alive && kind === 'pino') {
      const G = pal('2c6c6c 3c8c80 58a894'); p.rect(-0.9, -3, 1.8, 3, 0x7c5434);
      for (const [y, w, h] of [[-2.5, 5.4, 6], [-6.5, 4.3, 5.5], [-10.5, 3, 5.5]]) p.draw(-w, y - h, w, y, (a, b) => Math.abs(a) < (w * (b - y + h)) / h, (a, b) => (b - y + h < 1.2 + (1 - Math.abs(a) / w) * 1.6 + (a < 0 ? 0.6 : 0) ? 0xf4fcff : a < -w * 0.2 ? G[2] : a > w * 0.35 ? G[0] : G[1]));
      return p.outline(INK).canvas();
    }
    if (alive) { p.rect(-0.75, -5, 1.5, 5, 0x7c5434); p.ball(-r * 0.45, -7, r * 0.75, r * 0.7, TREE[kind], 0); p.ball(r * 0.45, -7, r * 0.75, r * 0.7, TREE[kind], 0); p.ball(0, -9.8, r * 0.95, r * 0.9, TREE[kind], 0.2); return p.outline(INK).canvas(); }
    const br = (x, y, a, b, w) => { for (let i = 0; i <= 14; i++) p.rect(x + ((a - x) * i) / 14 - w / 2, y + ((b - y) * i) / 14 - 0.5, w, 1, 0x6c5444); };
    br(0, 0, 0.3, -5.5, 1.6); br(0.3, -5, -3.6, -10, 1); br(0.2, -5, 3.4, -11.5, 1); br(-1.8, -7.6, -1, -12, 0.6); br(1.9, -8.4, 5.2, -9.4, 0.6); br(-2.6, -8.6, -5.4, -9, 0.6);
    return p.outline(0x3c2c28).canvas();
  });
  R.fountainSprite = (wet, f) => keep('fuente' + wet + f, () => {
    const p = new Px(28, 34, 14, 27);
    p.ball(0, 0, 9, 4.5, wet ? 0xd4dce0 : 0xa08c74, 0); p.ball(0, -1, 8.2, 3.9, wet ? 0xf4f8f8 : 0xb8a488, 0); p.ball(0, -0.8, 6.8, 3.1, wet ? 0x48c4e4 : 0x84705c, 0);
    if (wet) { p.ball(0, -1, 5, 2.1, 0x8ce8f8, 0); p.draw(-5, -20, 5, -1, (x, y) => { const k = (-1 - y) / 18; return k >= 0 && k <= 1 && Math.abs(x) < 0.8 + 3.4 * Math.sin(Math.min(1, k * 1.15) * 2.9) * (1 - k * 0.45); }, (x, y) => (Math.abs(x) < 0.9 ? 0xf4ffff : Math.floor(y * 2 + f * 2 + Math.abs(x) * 2 + 90) % 3 ? 0x7ce4fc : 0xc4f8ff), 0.88); }
    return p.outline(wet ? INK : DUST).canvas();
  });
  const CARS = [0xf08c4c, 0xf4d050, 0xf4f4f0, 0xe06074, 0x64b8e0, 0xa888e0];
  // coche que flota. ax: 'u' o 'v' si va por un eje del plano, 'x' si va de frente
  R.carSprite = (i, ax) => keep('coche' + (i % 6) + ax, () => {
    const c = CARS[i % 6], p = new Px(26, 24, 13, 17), [A, B] = ax === 'u' ? [3.4, 7.6] : ax === 'v' ? [7.6, 3.4] : [5.4, 5.4], up = mix(c, 0xffffff, 0.35), wide = (A2, B2, y, h, l, r, top) => {
      const cx = (A2 - B2) / 2, by = y + (A2 + B2) / 4;
      p.draw(cx - A2, by - 30, cx, by, (x, y) => { const v = by - (cx - x) / 2 - y; return x < cx && x >= cx - A2 && v >= 0 && v < h; }, l);
      p.draw(cx, by - 30, cx + B2, by, (x, y) => { const v = by - (x - cx) / 2 - y; return x >= cx && x < cx + B2 && v >= 0 && v < h; }, r);
      p.draw(cx - A2, by - h - 20, cx + B2, by - h, (x, y) => { const s = 2 * (by - h - y), d = x - cx, a = (s - d) / 2, b = (s + d) / 2; return a >= 0 && a < A2 && b >= 0 && b < B2; }, top);
    };
    p.ball(0, 1.4, 5.6, 2, 0x7ce8f8, 0); wide(A, B, 0, 2.2, c, mix(c, INK, 0.3), up);
    wide(ax === 'v' ? (A - 1.2) * 0.6 : A - 1.2, ax === 'u' ? (B - 1.2) * 0.6 : B - 1.2, -2.2, 1.8, 0xb8f0fc, 0x64b4cc, up);
    return p.outline(INK).canvas();
  });

  // ---------- los planos dibujados ----------
  // La plaza está en un cruce del centro, distinto en cada ciudad
  const DRAWN = {
    piedra: () => new FreePlan({ id: 'piedra', size: 31, plaza: [13.7, 13.7], ring: 1.75, cells: `
      -1.2,1.19 -1,3.64 -1.22,7.05 -0.54,9.96 -1.16,16.57 -1.46,19.64 0.39,23.41
      2.87,-1.16 3.28,4.17 2.09,7.8 2.61,12.87 2.48,16.32 3.2,19.96 4.65,23.88
      5.79,-0.87 9.49,0.79 8.03,5.27 9.99,10.03 8.52,17.8 7.61,21.79 12.01,29.19
      9,2.98 13.82,0.6 12.26,5.79 14.86,10.12 12.6,21.15 12.81,25.14 15.31,25.78
      19.17,-1.35 16.23,4.23 10.82,13.16 20.61,10.17 14.87,16.95 15.57,21.59 13.7,29.34
      20.37,-0.87 21.98,-1.94 19.9,2.11 20.67,7.09 21.35,13.93 20.19,19.41 19.58,25.39
      26.95,3.34 26.31,3.35 24.99,8.03 24.46,12.67 24.61,15.19 24.14,20.37 23.64,23.42`, lots: `
      1.99,2.47 4.12,3.27 3.07,4.51 4.12,4.5 1.65,6.57 3.01,7.42 2.14,8.53 3.76,8.67
      1.88,11.35 3.25,10.97 0.95,12.5 3.32,13.01 1.97,15.6 3.13,15.64 1.92,16.7 2.99,16.7
      1.5,19.29 3.82,18.99 2.36,20.43 3.45,20.12 8.7,-1.3 9.87,-1.95 8.12,-0.02 9.89,-0.89
      6.52,4.29 8.02,4.83 6.5,5.53 7.59,5.97 8.77,8.22 9.87,8.37 8.53,9.71 9.98,9.58
      6.4,17.45 9.28,15.83 7.76,18.11 9.24,17.56 6.32,20.33 8.07,20.79 6.94,22.11 8.02,22.34
      12.29,-0.71 13.99,-1.09 12.2,0.96 14.2,0.32 11.42,4.59 12.67,4.85 11.12,5.76 13.08,6.15
      13.96,8.68 15.68,9.17 12.93,10.14 15.6,11.02 10.76,20.08 11.86,19.39 10.65,21.16 11.92,21.12
      10.86,23.76 11.93,23.66 10.68,24.92 12.37,25.18 14.94,3.79 15.99,3.02 15.49,5.42 16.7,4.9
      9.24,11.99 10.48,11.83 9.24,13.05 10.33,13.02 18.45,9.33 20.11,9.11 18.08,10.38 19.91,10.17
      12.73,16.59 15.97,15.01 14.04,17.71 16.27,17 14.82,20.43 16.04,21.04 14.75,22.08 15.85,22.13
      21.61,-6.12 23.46,-5.65 22.86,-3.21 24.66,-2.59 18.91,1.29 21.08,1.43 18.9,2.38 19.95,2.36
      19.74,5.48 21.31,4.69 19.11,6.76 21.33,6.42 19.47,12.64 20.55,12.62 18.5,13.69 21.07,14.59
      18.4,18.35 20.03,16.81 18.67,20.2 19.78,19.83` }),
    desierto: () => new FreePlan({ id: 'desierto', size: 27.5, shift: 11, plaza: [13.7, 9.8], ring: 1.75, cells: `
      0.26,-0.22 -0.61,3.2 -1.13,9.58 -1.63,8.89 2.75,15.51 -0.01,22.5 1.24,24.74
      4.08,-0.52 1.35,3.42 4.42,8.36 0.59,11.45 0.73,18.76 3.98,20.05 2.53,26.4
      8.27,0.13 7.32,2.23 6.68,8.04 5.74,11.48 5.76,16.56 7.22,22.94 5.89,26.61
      11.51,-0.51 10.68,2.77 11.63,7.06 9.93,12.08 11.58,16.51 12,20.1 11.87,24.04
      15.66,0.91 22.54,2.35 15.24,4.83 13.85,13.66 16.42,15.96 15.52,20.28 15.24,23.49
      15.2,-0.47 18.44,-3.25 20.35,4.45 23.08,11.97 18.19,10.21 20.75,19.9 19.17,22.98
      23.22,4.48 25.52,6.84 23.23,4.37 22.02,15.52 22.68,15.27 23.48,19.87 24.2,22.64`, lots: `
      1.25,3.05 2.37,3.02 1.21,4.71 2.86,4.13 2.42,6.98 3.51,6.65 2.29,8.11 3.42,8.47
      -0.63,11.1 0.98,10.64 -0.6,12.15 1.07,11.76 -2.31,16.23 -0.23,16.8 -1.57,18.4 -0.12,18.68
      2.79,19.43 3.85,19.48 2.79,20.54 3.85,20.54 5.49,2.27 7.1,2.15 5.77,3.37 6.87,3.3
      6.2,6.12 7.34,6.23 5.97,7.28 7.31,7.56 4.73,10.96 5.88,11.03 4.7,12.09 5.9,12.57
      5.73,15.3 6.98,15.71 5.42,17.09 6.79,17.42 6.41,21.37 7.48,21.29 5.61,22.9 8.05,23.13
      9.83,1.69 10.9,1.76 9.91,2.97 11.01,2.83 9.94,5.72 11.58,5.42 9.94,7.12 11.97,6.51
      8.82,9.95 9.95,10.31 9,12.55 10.38,11.59 9.73,15.17 10.86,14.98 9.7,16.27 10.93,16.31
      10.19,18.76 11.64,18.83 9.95,19.95 11.64,19.94 21.01,-0.82 23.69,-1.2 21.21,0.28 23.86,0.58
      14.27,3.99 16.26,4.18 14.8,6.1 15.91,6 13.05,12.18 14.21,12.18 12.86,13.3 14.07,13.26
      16.7,14.83 17.8,14.58 15.2,16.39 17.43,16.1 14.25,19.16 15.55,19.15 14.33,20.28 15.69,20.27
      16.34,-6.73 20.11,-3.4 16.99,-3.28 18.19,-1.83 18.66,3.29 19.86,3.41 19.07,5.12 20.24,5.2
      21.72,9.25 23.42,10.25 21.14,11.09 23.55,11.88 16.43,8.62 19.01,8.31 16.89,11.23 18.88,9.63
      18.92,18.31 19.98,18.01 19.12,19.39 20.18,19.74` }),
    helada: () => new FreePlan({ id: 'helada', size: 31, shift: 23, plaza: [9.8, 13.7], ring: 1.75, cells: `
      0.73,-0.22 -0.4,3.28 -0.38,7.86 -2.86,9.89 -1.64,20.34 -2.47,9.77 -1.06,25.86
      4,0.44 4.17,3.7 3.17,8.81 3.43,13.97 0.57,16.58 2.45,22.2 2.57,24.25
      8.1,-0.58 7.16,2.45 7.6,7.58 7.22,10.35 6.1,17.03 7.41,23.3 7.22,25.48
      11.73,-0.53 12.06,1.83 12.62,7.33 13.63,12.09 10.15,17.05 13.17,20.56 16.93,22.97
      15.55,-1.41 15.73,6 24.06,9.15 17.33,13.01 14.7,15.4 18.55,21.89 15.98,22.08
      20.88,-0.51 22.9,-0.83 26.5,1.57 26.39,9.72 20.44,16.32 16.08,29.14 18.27,25.17
      19.14,-3 25.63,5.69 21.31,6.58 19.59,6.72 25.07,15.94 21.43,25.47 25.7,22.13`, lots: `
      2.65,3.57 3.74,3.32 2.83,4.68 3.97,4.75 2.4,7.2 3.49,7.99 1.83,9.93 3.06,9.85
      1.52,12.76 3.69,12.39 1.79,13.82 3.6,13.56 -2.07,14.28 -0.9,15 -2.22,15.45 1.16,16.86
      2.03,20.19 3.14,20.52 1.36,21.68 3.27,21.62 6.75,1.41 7.82,1.87 6.64,2.98 7.79,2.93
      6.99,5.57 8.13,5.5 5.79,6.99 8.13,6.91 6.41,9.74 8.9,10.31 6.25,10.85 7.31,10.81
      4.86,16.43 6.06,16.55 4.25,18.18 5.42,18.34 6.93,20.62 8.05,20.73 6.05,22.06 8.7,22.44
      10.72,1.65 12.69,1.72 10.94,2.83 12.41,2.79 10.42,5.77 11.49,5.41 10.84,7.35 11.96,8.05
      11.66,10.96 13.57,10.48 12.19,12.67 14.17,11.55 8.52,16.06 9.74,16.21 8.82,17.75 9.94,17.26
      11.11,20.17 13.71,19.27 11.97,22.26 12.87,21.16 14.37,4.7 15.76,4.27 14.43,5.8 15.6,5.86
      22.62,8.78 23.68,8.62 22.33,10.74 23.4,10.32 17.15,11.17 18.41,10.41 16.39,12.94 18.5,11.88
      12.74,15.18 14.94,15.74 13.3,16.41 15.4,16.79 18.24,19.53 20.32,19.9 18.77,20.62 20,20.98
      22.58,-3.29 24.11,-3.14 22.72,-2.23 24.03,-1.78 26.24,0.1 28.89,-0.15 25.39,2.22 27.73,2.01
      27.28,8.35 29.09,9.12 27.01,11.79 28.44,11.6 19.46,14.34 20.59,13.66 18.24,16.11 20.37,17.39
      15.31,27.9 17.1,28.4 14.76,30.9 17.84,31.45` }),
    costa: () => new FreePlan({ id: 'costa', size: 23.5, shift: 37, plaza: [9.8, 9.8], ring: 1.75, sea: true, cells: `
      0.29,-0.34 -0.12,3.87 -0.9,8.06 -1.16,11.88 -1.01,14.92 -0.56,19.09 0.31,23.42
      4.59,-0.65 4.26,3.24 3.71,7.02 3.67,11.36 2.96,14.58 4.44,19.48 4.14,24.03
      7.56,-0.36 8.35,3.42 6.83,7.55 6.21,12.53 8.31,17.05 7.88,20.46 7.95,23.55
      10.94,-0.91 11.92,2.97 12.43,6.82 13.19,12.4 12.53,17.29 11.95,19.43 11.98,23.69
      15.68,0.04 16.39,4.74 17.33,8.73 15.7,12.38 15.63,16.05 16.09,19.37 15.7,23.2
      19.51,0.11 19.92,4.02 20.59,8.19 20.46,12.38 19.86,15.98 19.02,19.45 19.14,23.68
      23.88,0.5 24.23,4.74 24.83,8.07 23.91,12.29 23.83,15.43 23.6,20.08 23.32,23.57`, lots: `
      3.47,2 4.77,1.7 3.22,3.16 4.94,2.78 2.05,6.02 3.39,5.91 2.04,7.23 3.11,7.31
      2.23,9.94 3.29,9.86 2.18,11.03 3.24,11.06 2.32,13.59 3.45,13.76 1.85,15.34 2.92,15.02
      2.73,18.35 4.06,17.32 2.49,19.67 3.71,19.83 7.51,2.44 8.61,2.47 7.59,3.56 8.71,3.83
      6,5.78 7.1,6.24 5.78,7.91 6.96,7.3 6.01,11.26 7.06,11.47 5.95,12.92 7.06,12.53
      7.1,15.52 8.77,14.76 6.77,16.58 8.3,16.51 6.75,18.45 7.95,18.45 6.75,19.65 7.95,19.65
      11.13,2.21 12.54,2.28 11.2,3.32 12.37,3.34 11.42,5.86 12.71,6.16 11.46,7.07 12.6,7.27
      11.55,11.45 12.84,10.56 10.83,12.97 12.24,13.02 10.65,14.55 11.85,14.55 10.65,15.75 11.85,15.75
      10.65,18.45 11.85,18.45 10.65,19.65 11.85,19.65 15.4,3.17 16.7,3.12 15.25,4.6 16.78,4.27
      15.68,7.42 16.85,7.3 15.85,8.49 17.09,8.73 14.55,10.65 15.75,10.65 14.55,11.85 15.75,11.85
      14.55,14.55 15.75,14.55 14.55,15.75 15.75,15.75 14.55,18.45 15.75,18.45 14.55,19.65 15.75,19.65
      19.21,2.95 20.38,2.72 19.24,4.46 20.34,3.96 18.45,6.75 19.65,6.75 18.45,7.95 19.65,7.95
      18.45,10.65 19.65,10.65 18.45,11.85 19.65,11.85 18.45,14.55 19.65,14.55 18.45,15.75 19.65,15.75
      18.45,18.45 19.65,18.45 18.45,19.65 19.65,19.65` }),
    capital: () => new FreePlan({ id: 'capital', size: 23.5, shift: 53, plaza: [9.8, 9.8], ring: 1.75, cells: `
      2.25,-2.91 -0.42,8.51 -1.56,9.26 -1.92,8.81 0.34,16.84 -0.09,17.91 -0.11,23.51
      3.91,-1.73 2.63,0.01 0.43,5.7 0.9,9.74 3.53,15.92 2.06,20.91 2.99,24.92
      -1.14,8.08 5.45,1.82 3.11,5.63 7.7,12.2 7.24,22.61 10.62,22.15 8.45,26.16
      13.87,-3.17 9.38,-1.82 11.12,2.08 10.22,7.28 11.66,14.2 8.25,18.34 12.05,26.48
      14.38,-3.36 16.54,3.65 15.56,1.36 15.85,9.82 16.45,14.47 10.77,18.97 16.99,23.21
      21.24,-1.56 19.23,3.37 19.04,9.17 18.82,14.11 22.85,11.41 19.49,20.7 20.15,24.02
      22.9,-0.63 24.98,3.5 24.92,7.36 26.27,12.1 23.69,17.13 23.01,19.68 23.64,23.21`, lots: `
      0.66,-0.69 1.89,-0.67 0.9,0.58 2.04,0.5 -2.69,1.97 -0.62,2.75 -1.62,3.88 -0.5,4.07
      1.08,8.99 2.25,9.25 1.19,10.76 2.62,10.48 2.31,13.74 3.7,14.11 2.96,16.55 4.02,15.79
      1.9,19.47 3.04,19.3 1.91,20.8 3.12,20.44 4.98,1.37 6.46,1.22 4.98,2.43 6.62,3.06
      2.37,4.39 3.5,4.5 2.88,6.62 4.42,5.74 5.1,11.53 6.91,11.5 6.54,13.06 7.63,13.1
      5.69,21.47 6.89,21.4 6.06,23.05 7.55,22.45 10.12,21.09 11.32,21.12 10.29,22.38 11.35,22.18
      8.11,-4.82 9.21,-3.26 7.98,-1.45 9.85,-2.14 9.34,1.54 11.44,0.22 10.21,2.7 11.54,2.61
      8.66,5.15 10.16,5.29 7.11,6.62 11.53,6.44 11.36,12.26 12.48,12.04 10.15,14.37 12.07,14.63
      6.38,17.46 6.88,16.35 6.22,18.82 7.36,18.82 14.64,3.62 16.02,4.05 14.7,4.71 15.95,5.13
      14.39,-0.02 16.07,-0.08 14.59,1.12 15.94,1 13.83,7.99 15.58,9.1 13.87,9.79 15.63,10.57
      14.66,13.81 15.9,13.56 14.57,14.89 15.88,15.41 10.85,17.14 11.99,17.2 10.97,18.58 12.52,18.37
      18.85,1.98 20.48,3.04 18.73,4.53 19.98,4.33 17.76,7.56 19.42,7.1 18.28,8.75 19.8,8.26
      18.41,12.95 19.47,13.11 18.71,15.27 19.65,14.2 21.86,9.95 23.03,10.13 22,11.51 23.1,11.34
      17.65,18.74 19.31,19.05 18.07,19.92 19.79,20.38` }),
  };
  // solo se guarda el plano de la ciudad en la que estás: lo medido de cada suelo ocupa bastante memoria
  let last = null, lastKey = '';
  // seed: la semilla del mapa de esta partida; sin ella, el plano dibujado
  R.planOf = (id, seed) => {
    const key = id + (seed || '');
    if (lastKey !== key) { last = (seed && R.seedPlan(id, seed)) || DRAWN[id](); lastKey = key; }
    return last;
  };
  R.planKit = { FreePlan, THEMES, duo, unbend }; // para js/mapa.js
})();
