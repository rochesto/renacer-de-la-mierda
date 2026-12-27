// EL PLANO de cada ciudad: dónde cae cada solar, por dónde van las calles y cómo es el suelo.
// Las reglas no saben nada de esto: siguen contando casillas (c, r) y manzanas (a, b) de 2 × 2. Todo medido en casillas.
(function () {
  const R = (window.R = window.R || {});
  const { Px, key, pal, step, noise, mix, clamp } = R.art;
  const SIDE = 10, U = 14; // casillas por lado; píxeles lógicos por casilla

  // ---------- plano recto: manzanas de 2 × 2 con su bordillo y, entre ellas, calles ----------
  const GAP = 0.56, KERB = 0.11, EDGE = 0.4, STREET = GAP + 2 * KERB, PITCH = 2 + STREET;
  const at = (i) => EDGE + KERB + i + Math.floor(i / 2) * STREET;  // donde empieza la casilla i
  const lane = (t) => EDGE - GAP / 2 + t * (1 + STREET / 2);       // por donde pasa la gente; con t par, el centro de una calle
  R.STREETS = {
    n: SIDE, kerb: KERB, half: KERB + GAP / 2, size: 2 * (EDGE + KERB) + SIDE + (SIDE / 2 - 1) * STREET,
    lot: (c, r) => [at(c), at(r)],
    mid: (a, b) => [at(2 * a) + 1, at(2 * b) + 1],
    front: (a, b) => [at(2 * a) + 2 + KERB, at(2 * b) + 2 + KERB],
    way: (c, r) => [lane(c), lane(r)],
    // casilla (i) que cae en esta medida, o la más cercana si es calle; f: por dónde de ella; out: cuánto se sale; j: la del otro lado de la calle
    find(q, o = {}) {
      q -= EDGE + KERB;
      const a = Math.max(0, Math.min(SIDE / 2 - 1, Math.floor((q + STREET / 2) / PITCH))), x = q - a * PITCH;
      o.i = o.j = 2 * a + (x < 1 ? 0 : 1); o.f = Math.max(0, Math.min(0.999, x - (x < 1 ? 0 : 1))); o.out = x < 0 ? -x : x >= 2 ? x - 2 + 1e-6 : 0;
      if (x < 0 && o.i > 0) o.j = o.i - 1; else if (x >= 2 && o.i < SIDE - 1) o.j = o.i + 1;
      return o;
    },
    // [c, r, si está dentro de la casilla] o null fuera del mapa
    hit(u, v) {
      if (u < 0 || v < 0 || u >= this.size || v >= this.size) return null;
      const C = this.find(u), O = this.find(v);
      return [C.i, O.i, !C.out && !O.out];
    },
  };

  // ---------- plano libre: barrios con calles curvas y una plaza ----------
  // Cada barrio es lo que queda más cerca de su centro que del de los demás; la calle va por la frontera, y `bend` la curva.
  // cells: centros de 7 × 7 barrios (los del borde no existen: solo cierran las calles). lots: la esquina de atrás de los
  // 4 solares de cada barrio, en el orden (0,0) (1,0) (0,1) (1,1). Los datos salen de una búsqueda que comprueba que
  // ningún solar pisa la acera ni a otro.
  const HALF = 0.42, WALK = 0.36, RIM = 0.065; // media calle, acera y bordillo
  const nums = (s) => s.trim().split(/\s+/).map((p) => p.split(',').map(Number));
  const bend = (u, v) => [u + 0.34 * Math.sin(v * 0.62 + 0.8) + 0.16 * Math.sin(v * 1.31 + u * 0.4), v + 0.34 * Math.sin(u * 0.57 + 2.1) + 0.16 * Math.sin(u * 1.23 - v * 0.35 + 1)];
  const unbend = (u, v) => { let x = u, y = v; for (let i = 0; i < 8; i++) { const [p, q] = bend(x, y); x -= p - u; y -= q - v; } return [x, y]; };

  class FreePlan {
    constructor(o) {
      this.free = true; this.size = o.size; this.plaza = o.plaza; this.ringR = o.ring;
      this.cells = nums(o.cells).map(([u, v], i) => { const a = Math.floor(i / 7) - 1, b = (i % 7) - 1; return { i, u, v, a, b, real: a >= 0 && b >= 0 && a < 5 && b < 5 }; });
      this.gap = this.cells.map((p) => this.cells.map((q) => Math.hypot(p.u - q.u, p.v - q.v))); // de centro a centro
      this.lots = nums(o.lots);
      // cruces y mitades de calle, en el espacio ya curvado
      const C = (a, b) => this.cells[(a + 1) * 7 + b + 1], avg = (l) => [l.reduce((s, c) => s + c.u, 0) / l.length, l.reduce((s, c) => s + c.v, 0) / l.length];
      this.nodes = Array.from({ length: 11 }, (_, c) => Array.from({ length: 11 }, (_, r) => {
        const as = c % 2 ? [(c - 1) / 2] : [c / 2 - 1, c / 2], bs = r % 2 ? [(r - 1) / 2] : [r / 2 - 1, r / 2];
        return avg(as.flatMap((a) => bs.map((b) => C(a, b))));
      }));
      this.trees = this.plant();
    }
    lot(c, r) { return this.lots[((c >> 1) * 5 + (r >> 1)) * 4 + (r % 2) * 2 + (c % 2)]; }
    mid(a, b) { const l = [0, 1, 2, 3].map((i) => this.lots[(a * 5 + b) * 4 + i]); return [l.reduce((s, q) => s + q[0], 0) / 4 + 0.5, l.reduce((s, q) => s + q[1], 0) / 4 + 0.5]; }
    front(a, b) { const l = this.lots[(a * 5 + b) * 4 + 3]; return [l[0] + 1.15, l[1] + 1.15]; }
    // qué hay en un punto: barrio c y el de enfrente n, d: distancia al bordillo (negativa en la calle), w: a la línea central, w2: a la calle siguiente, s: a lo largo
    look(u0, v0, list = this.cells, o = {}) {
      const [u, v] = bend(u0, v0); let A = 1e9, c = null;
      for (const q of list) { const x = q.u - u, y = q.v - v, e = x * x + y * y; if (e < A) { A = e; c = q; } }
      const G = this.gap[c.i]; let w = 1e9, w2 = 1e9, n = null, L = 1;
      for (const q of list) { if (q === c) continue; const l = G[q.i], x = q.u - u, y = q.v - v, e = (x * x + y * y - A) / (2 * l); if (e < w) { w2 = w; w = e; n = q; L = l; } else if (e < w2) w2 = e; }
      const q = Math.max(0, 0.6 - (w2 - w)) / 0.6; // esquinas redondas
      o.d = w - q * q * 0.15 - HALF; o.c = c; o.n = n; o.w = w; o.w2 = w2; o.s = ((u - c.u) * -(n.v - c.v) + (v - c.v) * (n.u - c.u)) / L; o.ring = false;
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
      let p = unbend(u, v); const dx = p[0] - this.plaza[0], dy = p[1] - this.plaza[1], h = Math.hypot(dx, dy); // la plaza se rodea
      if (h < this.ringR) p = [this.plaza[0] + (dx / (h || 1)) * this.ringR, this.plaza[1] + (dy / (h || 1)) * this.ringR];
      return p;
    }
    hit(u, v) {
      const o = this.look(u, v); if (!o.c.real || (o.ring && o.r < this.ringR)) return null;
      let best = null; for (let i = 0; i < 4; i++) { const [x, y] = this.lots[(o.c.a * 5 + o.c.b) * 4 + i], du = u - x, dv = v - y, e = Math.max(-du, du - 1, -dv, dv - 1); if (!best || e < best[0]) best = [e, o.c.a * 2 + (i % 2), o.c.b * 2 + (i >> 1)]; }
      return [best[1], best[2], best[0] <= 0];
    }
    // árboles: donde no hay solar ni calle, siempre los mismos
    plant() {
      const rnd = R.rng(77), out = [];
      for (let i = 0; i < 2600; i++) {
        const u = 1 + rnd() * (this.size - 2), v = 1 + rnd() * (this.size - 2), o = this.look(u, v);
        if (o.ring || !o.c.real || o.d < 0.2) continue;
        const k = (o.c.a * 5 + o.c.b) * 4; if ([0, 1, 2, 3].some((q) => { const [x, y] = this.lots[k + q]; return [0, 0.3, 0.55].some((k) => u - k > x - 0.16 && u - k < x + 1.16 && v - k > y - 0.16 && v - k < y + 1.16); })) continue; // ni lo pisa ni lo tapa
        if (out.some((t) => Math.hypot(t.u - u, t.v - v) < 1.02)) continue;
        out.push({ u, v, a: o.c.a, b: o.c.b, kind: ['verde', 'verde', 'azul', 'lila', 'turq'][out.length % 5], r: 3.6 + (out.length % 3) * 0.4 });
      }
      for (let i = 0; i < 3; i++) { const a = 2.1 + i * 1.05; out.push({ u: this.plaza[0] + Math.cos(a) * 1.02, v: this.plaza[1] + Math.sin(a) * 1.02, a: -1, b: -1, kind: ['lila', 'azul', 'turq', 'lila'][i], r: 3.8 }); }
      return out;
    }

    // ---------- suelo ----------
    // lo que no cambia nunca se mide una vez: qué hay en cada píxel
    get geo() {
      if (this._geo) return this._geo;
      const K = R.PX, w = this.size * 2 * U, h = this.size * U, W = Math.ceil(w * K), H = Math.ceil(h * K), n = W * H, g = { w, h, W, H, d: new Float32Array(n).fill(99), s: new Float32Array(n), w1: new Float32Array(n), w2: new Float32Array(n), r: new Float32Array(n), c: new Uint8Array(n), n: new Uint8Array(n), ring: new Uint8Array(n) }, o = {}, B = 16;
      for (let y0 = 0; y0 < H; y0 += B) for (let x0 = 0; x0 < W; x0 += B) {
        const X = (i) => ((i + 0.5) / K - w / 2) / U, Y = (j) => (((j + 0.5) / K) * 2) / U, mx = X(x0 + B / 2), my = Y(y0 + B / 2), cu = (my + mx) / 2, cv = (my - mx) / 2;
        if (cu < 0 || cv < 0 || cu > this.size || cv > this.size) continue;
        const [bu, bv] = bend(cu, cv), near = this.cells.map((c) => [(c.u - bu) ** 2 + (c.v - bv) ** 2, c]).sort((p, q) => p[0] - q[0]).slice(0, 7).map((q) => q[1]);
        if (!near.some((c) => c.real)) continue;
        for (let j = y0; j < Math.min(H, y0 + B); j++) for (let i = x0; i < Math.min(W, x0 + B); i++) {
          const x = X(i), y = Y(j), k = j * W + i; this.look((y + x) / 2, (y - x) / 2, near, o);
          if (!o.c.real && !(o.d < 0.12 && o.n.real)) continue;
          g.d[k] = o.d; g.s[k] = o.s; g.w1[k] = o.w; g.w2[k] = o.w2; g.r[k] = o.r; g.c[k] = o.c.i; g.n[k] = o.n.i; g.ring[k] = o.ring ? 1 : 0;
        }
      }
      return (this._geo = g);
    }
    // owns(a, b): si el barrio es tuyo. green(a, b): 0 tierra, 1 hierba. rim(c, r): color del edificio de un solar. kerb(a, b): color del bordillo
    floor(look, owns, green, rim, kerb) {
      const g = this.geo, t = clamp(look), p = new Px(g.w, g.h), K = R.PX, m = (a, b) => mix(a, b, t), C = this.cells;
      const DIRT = land(t), GR = [m(0x8c7c50, 0x4c9c50), m(0x988858, 0x5cb058), m(0xa49462, 0x74c464), m(0xb4a470, 0x94d878)];
      const ASF = [m(0x8a7a6c, 0x6d7583), m(0x94836f, 0x757d8b), m(0x9c8b76, 0x7c8492)], PAV = [m(0xa8937a, 0xb0b6bc), m(0xb8a288, 0xc6cacc), m(0xc4b096, 0xd4d8d8), m(0xd4c2a8, 0xe6e8e6)];
      const old = (l) => l.map((c) => mix(c, DIRT[1], 0.5)), OA = old(ASF), OP = old(PAV);
      const info = C.map((c) => (c.real ? { own: owns(c.a, c.b), g: green(c.a, c.b), k: kerb(c.a, c.b), lots: [0, 1, 2, 3].map((i) => [...this.lots[(c.a * 5 + c.b) * 4 + i], rim(c.a * 2 + (i % 2), c.b * 2 + (i >> 1))]) } : null));
      const D = p.d;
      for (let j = 0, k = 0; j < g.H; j++) for (let i = 0; i < g.W; i++, k++) {
        const d = g.d[k]; if (d > 90) continue;
        const x = ((i + 0.5) / K - g.w / 2) / U, y = ((j + 0.5) / K) * 2 / U, u = (y + x) / 2, v = (y - x) / 2, X = u * U + 30, Y = v * U + 30, A = info[g.c[k]], N = info[g.n[k]], n = noise(X, Y, 3, 7), ring = g.ring[k], b = 0.5;
        let c = -1;
        if (d < 0) {
          const own = ring || (A && A.own) || (N && N.own), F = own ? ASF : OA;
          if (!ring && g.r[k] > this.ringR + HALF + 0.12 && g.r[k] < this.ringR + HALF + 0.44 && own && g.w2[k] > HALF && d < -0.05) c = (g.w1[k] * U + (g.n[k] > g.c[k] ? 1.5 : 0)) % 3 < 1.6 && (t > 0.4 || n > 0.45) ? m(0xc4b498, 0xeef0ee) : F[1];
          else if (!ring && own && g.w1[k] < 0.034 && g.w2[k] > HALF + 0.3 && (g.s[k] * U + 800) % 8 < 4.5 && (t > 0.4 || n > 0.6)) c = m(0xc8b080, 0xf0dc90);
          else if (d > -0.065) c = F[0];
          else if (t < 0.5 && Math.abs(noise(X, Y, 7, 3) - 0.5) < 0.016) c = own ? 0x6c5c50 : 0x8c7860;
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
            else if (lot && e < 0.06) c = (X + Y) % 4 < 2.4 ? (A.own ? m(0xfff0cc, 0xffffff) : mix(DIRT[3], 0xffffff, 0.18)) : A.own ? PAV[0] : -1;
            else if (lot && A.own) c = noise(X, Y, 3, 60) > 0.7 ? m(0xc4a884, 0xc6cacc) : m(0xb89c78, 0xb4bcc0);
            else if (A.own && d < WALK) c = X % 3 < 0.4 || Y % 3 < 0.4 ? PAV[1] : t < 0.5 && noise(X, Y, 5, 13) > 0.68 ? DIRT[0] : PAV[2];
            else if (A.own) c = noise(X, Y, 4, 15) * 0.6 + noise(X, Y, 1.3, 16) * 0.4 < A.g * 1.15 - 0.08 ? step(0.5 + (noise(X, Y, 6, 32) - 0.5) * 0.6 + (n > 0.8 ? 0.3 : 0), GR, 0.2, b) : step(0.5 + (noise(X, Y, 7, 32) - 0.5) * 0.8, DIRT, 0.3, b);
          }
        }
        if (c >= 0) { const q = k * 4; D[q] = c >> 16; D[q + 1] = (c >> 8) & 255; D[q + 2] = c & 255; D[q + 3] = 255; }
      }
      return p.canvas();
    }
    // el borde de un barrio entero: { img, x, y } en píxeles lógicos desde la esquina del suelo
    edge(a, b, col) {
      const id = (a + 1) * 7 + b + 1; this._edge = this._edge || {}; if (this._edge[id]) return this._edge[id];
      const g = this.geo, on = (k) => g.c[k] === id && !(g.ring[k] && g.r[k] < this.ringR) && g.d[k] > -0.05 && g.d[k] < 0.1; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
      for (let j = 0, k = 0; j < g.H; j++) for (let i = 0; i < g.W; i++, k++) if (on(k)) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1; x.fillStyle = col;
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (on(j * g.W + i)) x.fillRect(i - x0, j - y0, 1, 1);
      return (this._edge[id] = { img: c, x: x0 / R.PX, y: y0 / R.PX });
    }
  }

  // el campo que rodea la ciudad: un mosaico de 256 × 256 que casa consigo mismo
  const land = (t) => [mix(0x9c7c5c, 0x6cb05c, t), mix(0xa88866, 0x7cbc66, t), mix(0xb49472, 0x8cc872, t), mix(0xc0a07c, 0x9cd480, t)];
  const fields = {};
  R.FIELD = 256;
  R.fieldTile = (look) => {
    const t = Math.round(clamp(look) * 10) / 10; if (fields[t]) return fields[t];
    const p = new Px(R.FIELD, R.FIELD), D = land(t), st = [mix(0x7c6450, 0x5ca04c, t), mix(0xc8b498, 0xb0e090, t)];
    p.draw(0, 0, R.FIELD, R.FIELD, null, (x, y, b) => { const q = noise(x, y * 2, 4, 31); return q > 0.84 ? st[1] : q > 0.81 ? st[0] : step(0.5 + (noise(x, y, 4, 32) - 0.5) * 0.8, D, 0.3, b); });
    return (fields[t] = p.canvas());
  };

  // ---------- lo que adorna las calles ----------
  const TREE = { verde: [0x2a7440, 0x46a452, 0x74cc68, 0xa8ec90], azul: [0x2460a0, 0x3c8cd0, 0x64b8ec, 0xa8e4ff], lila: [0x6c3ca0, 0x9860cc, 0xc08ce8, 0xe8c4ff], turq: [0x1c7078, 0x34a0a0, 0x64ccc0, 0xb0f4e0] };
  const INK = 0x2a3142, DUST = 0x54443c, art = {}, keep = (id, f) => art[id] || (art[id] = f());
  // se pintan con R.blit restando (ox, oy), que es donde tocan el suelo
  R.treeSprite = (kind, r, alive) => keep('arbol' + (alive ? kind + r : ''), () => {
    const p = new Px(18, 22, 9, 19);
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
  // la calle es media casilla más ancha que en el plano recto y el centro del mapa es la plaza, delante del barrio (2, 2)
  const DRAWN = {
    piedra: () => new FreePlan({ size: 23.5, plaza: [13.7, 13.7], ring: 1.75, cells: `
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
  };
  const made = {};
  R.planOf = (city) => (DRAWN[city] ? made[city] || (made[city] = DRAWN[city]()) : R.STREETS);
})();
