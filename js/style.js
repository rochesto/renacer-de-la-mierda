// El aspecto del juego: pixel art fino (2 píxeles reales por cada píxel lógico) que va
// del ÓXIDO (look = 0: polvo, humo, ruinas, colores apagados y tramado) al mundo LIMPIO
// (look = 1: cielo azul, hierba, colores planos y vivos). Todo se genera con código.
(function () {
  const R = (window.R = window.R || {});
  const K = (R.PX = 2); // píxeles reales por píxel lógico

  // ---------- utilidades ----------
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const hex = (s) => parseInt(s.slice(1), 16);
  function mix(a, b, t) {
    const f = (s) => { const p = (a >> s) & 255; return Math.round(p + (((b >> s) & 255) - p) * t) << s; };
    return f(16) | f(8) | f(0);
  }
  const css = (n) => '#' + n.toString(16).padStart(6, '0');
  // color o rampa a lo largo de la partida: óxido → atardecer dorado → limpio
  function key(t, a, b, c) {
    if (Array.isArray(a)) return a.map((v, i) => key(t, v, b[i], c[i]));
    return t < 0.5 ? mix(hex(a), hex(b), t * 2) : mix(hex(b), hex(c), t * 2 - 1);
  }
  const pal = (list) => list.split(' ').map((s) => '#' + s);
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 + 1 / 32);

  // ruido suave de 0 a 1
  const tables = {};
  function noise(x, y, sc, seed) {
    let tb = tables[seed];
    if (!tb) { const r = R.rng(seed * 7919 + 11); tb = tables[seed] = Float32Array.from({ length: 4096 }, r); }
    x /= sc; y /= sc;
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const g = (a, b) => tb[((b & 63) << 6) | (a & 63)];
    const p = g(xi, yi), q = g(xi, yi + 1);
    return (p + (g(xi + 1, yi) - p) * fx) * (1 - fy) + (q + (g(xi + 1, yi + 1) - q) * fx) * fy;
  }

  // Lienzo en coordenadas lógicas. `on` dice si un punto pertenece a la forma y `col` da su
  // color (número 0xRRGGBB, o -1 para no pintar). `b` es el umbral de tramado del píxel.
  class Px {
    constructor(w, h, ox = 0, oy = 0) {
      this.w = Math.ceil(w * K); this.h = Math.ceil(h * K); this.ox = ox; this.oy = oy;
      this.d = new Uint8ClampedArray(this.w * this.h * 4);
    }
    put(i, c, al) {
      const d = this.d; i *= 4;
      if (al >= 1 || !d[i + 3]) { d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = Math.max(d[i + 3], Math.min(255, al * 255)); return; }
      d[i] += ((c >> 16) - d[i]) * al; d[i + 1] += (((c >> 8) & 255) - d[i + 1]) * al; d[i + 2] += ((c & 255) - d[i + 2]) * al;
    }
    // caja [x0, y0, x1, y1] en píxeles lógicos
    draw(x0, y0, x1, y1, on, col, al = 1) {
      const i0 = Math.max(0, Math.floor((x0 + this.ox) * K)), i1 = Math.min(this.w - 1, Math.ceil((x1 + this.ox) * K));
      const j0 = Math.max(0, Math.floor((y0 + this.oy) * K)), j1 = Math.min(this.h - 1, Math.ceil((y1 + this.oy) * K));
      const fn = typeof col === 'function';
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const x = (i + 0.5) / K - this.ox, y = (j + 0.5) / K - this.oy;
          if (on && !on(x, y)) continue;
          const c = fn ? col(x, y, BAYER[((j & 3) << 2) | (i & 3)]) : col;
          if (c >= 0) this.put(j * this.w + i, c, al);
        }
    }
    rect(x, y, w, h, col, al) { this.draw(x, y, x + w, y + h, (a, b) => a >= x && a < x + w && b >= y && b < y + h, col, al); }
    // forma con contorno de un píxel real
    shape(x0, y0, x1, y1, on, col, out) {
      const e = 1 / K;
      if (out !== undefined) this.draw(x0 - 1, y0 - 1, x1 + 1, y1 + 1, (x, y) => on(x, y) || on(x - e, y) || on(x + e, y) || on(x, y - e) || on(x, y + e), out);
      this.draw(x0, y0, x1, y1, on, col);
    }
    ball(x, y, rx, ry, ramp, k, out) {
      this.shape(x - rx, y - ry, x + rx, y + ry, (a, b) => ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2 <= 1,
        typeof ramp === 'number' ? ramp : (a, b, d) => step(0.62 - ((a - x) / rx) * 0.32 - ((b - y) / ry) * 0.36, ramp, k, d), out);
    }
    // rectángulo con las esquinas quitadas
    plate(x, y, w, h, ramp, k, out, c = 1) {
      this.shape(x, y, x + w, y + h, (a, b) => a >= x && a < x + w && b >= y && b < y + h && Math.min(a - x, x + w - a) + Math.min(b - y, y + h - b) >= c,
        typeof ramp === 'number' ? ramp : (a, b, d) => step(0.95 - ((a - x) / w) * 0.45 - ((b - y) / h) * 0.45, ramp, k, d), out);
    }
    // contorno de un píxel real alrededor de todo lo dibujado
    outline(c) {
      const { w, h, d } = this, solid = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] ? 1 : 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const k = j * w + i;
        if (!solid[k] && ((i && solid[k - 1]) || (i < w - 1 && solid[k + 1]) || (j && solid[k - w]) || (j < h - 1 && solid[k + w]))) this.put(k, c, 1);
      }
      return this;
    }
    canvas() {
      const c = document.createElement('canvas');
      c.width = this.w; c.height = this.h;
      c.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0);
      return c;
    }
  }
  // valor 0..1 → color de la rampa; k: cantidad de tramado
  function step(v, ramp, k, b) {
    const n = ramp.length;
    return ramp[clamp(Math.floor(v * n + (b - 0.5) * k), 0, n - 1)];
  }

  // dibuja un lienzo fino en un contexto que trabaja en píxeles lógicos
  R.blit = (ctx, img, x, y) => ctx.drawImage(img, x, y, img.width / K, img.height / K);
  R.snap = (v) => Math.round(v * K) / K;

  // ---------- paletas ----------
  const RAMPS = {
    rock: ['1a0f0e 432419 754224 a86c38 d8a05c ffe0a0', '1a1018 58301c 94582c c88a48 eeb86c ffecb4', '0e0f1f 7a341c b8602c e8984a ffc87a fff0c0'],
    metal: ['14181c 34424a 5c7278 90a8a4 ccd8c4 ffffff', '12162c 344668 5c7ca4 94b8d0 d4e8e4 ffffff', '0e0f1f 34489a 5c80d8 98c0f8 d8f0ff ffffff'],
    ice: ['0f2c34 1c5c68 34949c 70c8c4 b8f0e0 ffffff', '0f2440 18629c 30a0c8 70d4e4 c0f8f0 ffffff', '0e0f1f 1468c8 28a8f0 70e0ff c8fbff ffffff'],
    sand: ['24140c 6e4420 a87034 d8a454 f4d088 fff0c4', '24161c 8c5828 c88c3c f0bc5c ffe098 fff6d0', '0e0f1f a8642c e09c40 ffcc64 ffe8a0 fffbe0'],
    gas: ['2c1030 5c2050 983c70 d06c88 f4a8a0 ffe0c8', '28103c 74207c b43ca4 e874c0 ffb4cc fff0e0', '0e0f1f 8a1ca0 d03cd0 ff78e8 ffb8f4 ffffff'],
    salt: ['2c1a1c 70484c a87c7c d8b0a4 f4dccc ffffff', '3c1c2c 9c5460 d88c88 f8bcac ffe4d4 ffffff', '0e0f1f c0506c f48484 ffb4a4 ffdccc ffffff'],
    coal: ['0c080c 1c161c 2e2830 463e48 6c6470 a49ca4', '0c0a16 1e1c2c 322f46 4c4864 746f92 b4b0cc', '0a0a1c 1e2040 34386a 505894 7c88c4 c4d0f4'],
    sat: ['1c140c 503c20 84642c b89040 e0c070 fff0c0', '241808 6c4c1c a87c28 dcac3c f8d870 fff8d0', '0e0f1f 94600c d8981c ffcc38 ffec80 fffce0'],
  };
  const rampAt = (t, list) => key(t, ...list.map(pal));

  // ---------- meteoritos ----------
  R.RADIUS = [1, 3, 6, 11];
  const smooth = (t) => clamp(1.1 - 1.1 * t); // el tramado desaparece al limpiarse el mundo

  // vetas: gemas incrustadas en el meteorito [oscuro, color, claro]
  const ORES = { cobre: [0x8c2c0c, 0xff7a30, 0xffd0a0], arcilla: [0x5c1410, 0xd84828, 0xffa888], diamante: [0x2c6c9c, 0xa0f0ff, 0xffffff], yodo: [0x3c1480, 0x9c50f8, 0xe0c4ff], uranio: [0x2c6c10, 0x98f030, 0xf4ffc0] };
  function gems(p, r, seed, C) {
    const rnd = R.rng(seed * 31 + 5), n = r > 8 ? 5 : r > 4 ? 3 : 2, a0 = rnd() * 6.3, inside = (x, y) => { const i = Math.floor((x + p.ox) * K), j = Math.floor((y + p.oy) * K); return p.d[(j * p.w + i) * 4 + 3] > 0; };
    for (let i = 0; i < n; i++) {
      const an = a0 + (i / n) * 6.3 + rnd() * 0.5, d = r * (i ? 0.46 + rnd() * 0.16 : 0.12), x0 = Math.cos(an) * d, y0 = Math.sin(an) * d, q = Math.max(1.1, r * (0.2 + rnd() * 0.09)), sk = rnd() * 0.8 - 0.4;
      const f = (x, y) => Math.abs(x - x0 + (y - y0) * sk) / 0.8 + Math.abs(y - y0);
      p.draw(x0 - q * 2, y0 - q * 2, x0 + q * 2, y0 + q * 2, (x, y) => f(x, y) < q + 0.6 && inside(x, y), (x, y) => (f(x, y) >= q ? C[0] : x - x0 + (y - y0) < -q * 0.25 ? C[2] : C[1]));
    }
  }
  R.meteorSprite = (b) => (b.ore ? R.oreSprites[b.ore] : R.meteorSprites[b.type])[b.size][b.spr];

  function makeMeteor(type, r, seed, t, ramps = RAMPS[type], ore) {
    const rnd = R.rng(seed), p = new Px(2 * r + 4, 2 * r + 4, r + 2, r + 2);
    const C = rampAt(t, ramps), out = C[0], ramp = C.slice(1), k = 0.6 * smooth(t);
    const all = (on, light) => p.shape(-r - 1, -r - 1, r + 1, r + 1, on, (x, y, b) => step(light(x, y), ramp, k, b), out);
    if (type === 'rock' || type === 'sand' || type === 'coal') {
      const a = rnd() * 6.3, c = rnd() * 6.3, holes = [];
      if (type === 'rock') for (let i = 0; i < Math.max(1, r / 2.4); i++) {
        const an = rnd() * 6.3, q = rnd() * 0.6 * r;
        holes.push([Math.cos(an) * q, Math.sin(an) * q, Math.max(0.8, r * (0.12 + 0.15 * rnd()))]);
      }
      const R0 = (x, y) => { const h = Math.atan2(y, x); return r * (0.93 + 0.07 * Math.sin(3 * h + a) + 0.05 * Math.sin(5 * h + c)); };
      all((x, y) => Math.hypot(x, y) <= R0(x, y), (x, y) => {
        const d = Math.hypot(x, y) / (r + 0.4);
        let L = (-0.55 * x - 0.6 * y) / r * 0.62 + Math.sqrt(Math.max(0, 1 - d * d)) * 0.5 + 0.07 + (noise(x + 40, y + 40, Math.max(1.5, r / 4), seed) - 0.5) * 0.26;
        if (type === 'sand') L += Math.sin((y + x * 0.25 + noise(x + 40, y + 40, r / 2, seed) * 2) * (r > 4 ? 1.7 : 2.4)) * 0.11;
        for (const [hx, hy, hr] of holes) {
          const e = Math.hypot(x - hx, y - hy), s = x - hx + y - hy;
          if (e < hr) L += -0.24 + (s / hr) * 0.13; else if (e < hr + 0.6 && s > 0) L += 0.16;
        }
        return L;
      });
      // brasas en las grietas del carbón
      if (type === 'coal') p.draw(-r, -r, r, r, (x, y) => Math.hypot(x, y) < R0(x, y) - 0.8, (x, y) => { const q = Math.abs(noise(x + 40, y + 40, Math.max(1.6, r / 2.6), seed + 3) - 0.5); return q < 0.035 ? 0xffd860 : q < 0.075 ? 0xff7a28 : -1; });
    } else if (type === 'sat') {
      // satélite: cuerpo dorado con dos paneles solares
      const an = rnd() * 3.1, ca = Math.cos(an), sa = Math.sin(an), U = (x, y) => [x * ca + y * sa, y * ca - x * sa];
      const box = (u, v) => Math.abs(u) < r * 0.42 && Math.abs(v) < r * 0.62, wing = (u, v) => Math.abs(u) < r && Math.abs(v) < r * 0.4;
      all((x, y) => { const [u, v] = U(x, y); return box(u, v) || wing(u, v); }, (x, y) => 0.55 - ((x + y) / r) * 0.28);
      const P = rampAt(t, ['1c3c48 2c6470 58a098', '183c84 2c6cc4 6cb8f4', '1440b8 2c7cf8 8cd4ff']);
      p.draw(-r, -r, r, r, (x, y) => { const [u, v] = U(x, y); return wing(u, v) && !box(u, v) && Math.abs(u) < r - 0.5; }, (x, y) => { const [u, v] = U(x, y), q = Math.max(1.2, r / 4); return ((u + 40) % q) < 0.5 || Math.abs(v) < 0.26 ? P[0] : u + v < 0 ? P[2] : P[1]; });
      p.ball(0, 0, r * 0.2, r * 0.2, 0x5cf0c8, 0);
    } else if (type === 'gas') {
      const blobs = [];
      for (let i = 0; i < 7; i++) {
        const an = (i * 6.283) / 6 + rnd() * 0.4, q = i < 6 ? r * 0.52 : 0;
        blobs.push([Math.cos(an) * q, Math.sin(an) * q * 0.85, r * (0.38 + 0.1 * rnd()) + (i === 6 ? r * 0.15 : 0)]);
      }
      all((x, y) => blobs.some(([a, b, c]) => Math.hypot(x - a, y - b) <= c), (x, y) => {
        let L = -9;
        for (const [a, b, c] of blobs) if (Math.hypot(x - a, y - b) <= c) L = Math.max(L, 0.64 - ((x - a + y - b) / c) * 0.26 - (b / r) * 0.2);
        return L;
      });
    } else {
      // metal y hielo: gema de caras planas alrededor de una mesa central
      // la sal, casi un cubo
      const n = type === 'ice' ? 6 : type === 'salt' ? 4 : 8, a0 = rnd() * 6.3, long = type === 'ice' ? 0.72 : 0.94, tilt = rnd() * 3.1;
      const pts = [], wob = [];
      for (let i = 0; i < n; i++) {
        const an = a0 + (i / n) * 6.283 + (rnd() - 0.5) * 0.35, q = r * (0.9 + 0.14 * rnd());
        const u = Math.cos(an) * q, v = Math.sin(an) * q * long;
        pts.push([u * Math.cos(tilt) - v * Math.sin(tilt), u * Math.sin(tilt) + v * Math.cos(tilt)]);
        wob.push((rnd() - 0.5) * 0.16);
      }
      // en qué cara cae el punto y a qué fracción del borde
      const at = (x, y) => {
        for (let i = 0; i < n; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % n], D = ax * by - ay * bx;
          const u = (x * by - y * bx) / D, v = (ax * y - ay * x) / D;
          if (u >= 0 && v >= 0) return [i, u + v];
        }
        return [0, 0];
      };
      const table = type === 'ice' ? 0.45 : type === 'salt' ? 0.55 : 0.34;
      all((x, y) => at(x, y)[1] <= 1, (x, y) => {
        const [i, f] = at(x, y), [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % n];
        if (f < table && r > 3) return type === 'ice' ? 0.82 - ((x + y) / r) * 0.25 : 0.7;
        return 0.5 - ((ax + bx + (ay + by) * 1.2) / (4.4 * r)) * 0.95 + wob[i];
      });
    }
    if (ore) gems(p, r, seed, ORES[ore]);
    return p.canvas();
  }

  // estela: fuego con humo en el óxido, llama limpia de color plano al final
  function makeTrail(type, r, frame, t) {
    const len = r * 3.4 + 5, w = r * 1.2 + 2, p = new Px(w * 2, len, w, len);
    const F = type === 'ice' ? ['ffffff b8f0e0 50b8c0 1c5c68', 'ffffff a8f8ff 40c0e8 1c6cb0', 'ffffff a0f4ff 38b8ff 2464e0'] : ['fff8c0 ffc040 f07020 a83418', 'fffbd0 ffd048 fc8024 c43c28', 'fff890 ffe03c ff8c1c e8303c'];
    const cols = rampAt(t, F), smoke = key(t, '#6e4a3c', '#a08870', '#ffffff'), S = smooth(t), seed = 60 + r;
    p.draw(-w, -len, w, 0, null, (x, y, b) => {
      const v = -y / len, n = noise(x + 50, y + 50 + frame * 7, 1.6 + r * 0.14, seed), tongue = noise(x + 50, frame * 5, 0.8 + r * 0.12, seed + 1);
      const half = r * 0.95 * (1 - v) * (0.6 + 0.65 * n), reach = 0.55 + 0.6 * tongue;
      if (Math.abs(x) > half) return S > 0.15 && Math.abs(x) < half * 1.35 + 0.4 && b < S * (0.7 - v * 0.5) ? smoke : -1;
      const q = v / reach + (Math.abs(x) / r) * 0.45 + (n - 0.5) * 0.35;
      if (q >= 1) return S > 0.15 && b < S * (1 - v) * 0.8 ? smoke : -1;
      return b < v * 1.3 * S - 0.1 ? -1 : cols[Math.floor(q * cols.length)];
    });
    return p.canvas();
  }

  // ---------- robot ----------
  R.ROBOT_H = 24; // altura lógica sin antena
  const ROBOT_OX = 15, ROBOT_OY = 31;
  R.drawRobot = (ctx, img, x, y) => R.blit(ctx, img, x - ROBOT_OX, y - ROBOT_OY);

  let paint = []; // ciudades cuyos humanos ya han pintado al robot
  // Flota sobre tres propulsores. o: { stun, blink, antenna, look: -1|0|1 (hacia dónde va), tread: 0|1 (fotograma de la llama) }
  // Esquinas redondas, luz por arriba a la izquierda y contorno pizarra (marrón al principio). S: escala del dibujo
  function makeRobot(t, o, S = 1) {
    const p = new Px(30 * S, 32 * S, ROBOT_OX * S, ROBOT_OY * S);
    const ramp = (a, b, c) => key(t, pal(a), pal(b), pal(c));
    const INK = key(t, '#54443c', '#3c3c48', '#2a3142');
    const M = ramp('7c7468 9c9484 bcb4a0 d4ccb8 e8e2d0', '7c8c9c 9cb0bc bcccd4 d8e4e4 f2f6f0', '7c98bc a4bed8 c8dcec e4f0f8 ffffff'); // chapa de la cabeza
    const O = ramp('8c5838 ac7048 c88858 dca070 ecbc90', 'a85c3c cc7448 e89058 f4ac74 fcc89c', 'c05c3c e07848 f49458 fcb070 ffd0a0'); // cuerpo
    const T = ramp('4c443c 645a50 7c7064 988c7c', '404858 566074 707c90 94a0b0', '3c4860 54647e 7488a4 a0b4cc'); // base y toberas
    const Y = ramp('a88448 c8a458 dcbc74 ecd498', 'c09038 e4b04c f4c868 fce09c', 'c88c2c f0b440 fcd060 ffeca4'); // pinzas y placa
    const SCR = ramp('34423c 40524c 546860', '24485c 306078 447c94', '1c4468 285c84 3c7ca4');
    const draw = (x0, y0, x1, y1, on, col, al) => p.draw(x0 * S, y0 * S, x1 * S, y1 * S, on && ((x, y) => on(x / S, y / S)), typeof col === 'function' ? (x, y, b) => col(x / S, y / S, b) : col, al);
    const rr = (x, y, w, h, r) => (a, b) => { const dx = Math.max(x + r - a, a - x - w + r, 0), dy = Math.max(y + r - b, b - y - h + r, 0); return a >= x && a < x + w && b >= y && b < y + h && Math.hypot(dx, dy) <= r; };
    const el = (x, y, rx, ry) => (a, b) => ((a - x) / rx) ** 2 + ((b - y) / ry) ** 2 <= 1;
    // pieza con volumen: borde propio más oscuro, canto de luz arriba y a la izquierda, sombra abajo y a la derecha
    const part = (x, y, w, h, on, C, edge = 1) => {
      const n = C.length, line = mix(C[0], INK, 0.55), g = edge ? 0.5 : 0;
      if (g) draw(x - 1, y - 1, x + w + 1, y + h + 1, (a, b) => on(a, b) || on(a - g, b) || on(a + g, b) || on(a, b - g) || on(a, b + g), line);
      draw(x, y, x + w, y + h, on, (a, b) => {
        if (!on(a, b - 0.6) || !on(a - 0.6, b)) return C[n - 1];
        if (!on(a, b + 0.6) || !on(a + 0.6, b)) return C[0];
        const v = 0.86 - ((a - x) / w) * 0.3 - ((b - y) / h) * 0.42; return C[clamp(Math.floor(v * n), 0, n - 1)];
      });
    };
    const box = (x, y, w, h, r, C, g) => part(x, y, w, h, rr(x, y, w, h, r), C, g), ball = (x, y, rx, ry, C, g) => part(x - rx, y - ry, 2 * rx, 2 * ry, el(x, y, rx, ry), C, g);
    const rect = (x, y, w, h, c, al) => draw(x, y, x + w, y + h, (a, b) => a >= x && a < x + w && b >= y && b < y + h, c, al);
    const wear = (x0, y0, x1, y1, on) => { const w = 0.6 + t * 0.55; if (w < 1) draw(x0, y0, x1, y1, on, (x, y) => { const n = noise(x + 30, y + 60, 2.1, 77); return n > w ? (n > w + 0.1 ? 0x94583c : 0xb0744c) : -1; }); };
    // ---------- propulsores: base redonda, dos toberas y su llama (o.tread: fotograma; o.look: hacia dónde va) ----------
    const lean = -(o.look || 0), long = (o.tread ? 0.7 : 0) + t * 0.5;
    const F = ramp('c87838 f0b058 ffe8b0', '50a8c0 90dce4 ecfcf8', '38b4ec 88e8ff f4ffff');
    const flames = () => { if (o.stun) return; for (const q of [-5, 0, 5]) for (const [w, h, c] of [[1.5, 2.6 + long, F[0]], [1, 1.9 + long, F[1]], [0.6, 1.2 + long * 0.6, F[2]]])
      draw(q - 4, -2.6, q + 4, 1, (x, y) => { const k = (y + 2.5) / h; return k >= 0 && k < 1 && Math.abs(x - q - lean * k * 1.4) < w * Math.sqrt(1 - k * k); }, c); };
    box(-7, -6.5, 14, 2.75, 1.3, T);
    for (const q of [-5, 0, 5]) { box(q - 1.25, -4.75, 2.5, 1.5, 0.5, M.slice(0, 4)); box(q - 1.75, -3.5, 3.5, 1, 0.3, T.slice(0, 3)); }
    // ---------- brazos ----------
    for (const s of [-1, 1]) {
      const x = s * 10.75; box(x - 1.5, -12, 3, 5, 1, M.slice(0, 4)); rect(x - 1.5, -9.5, 3, 0.5, M[0]);
      ball(x, -12, 2.25, 2.1, M);
      box(x - 1.75, -7.75, 3.5, 1.9, 0.7, Y); box(x - 1.75, -5.9, 1.2, 1.7, 0.4, Y.slice(0, 3)); box(x + 0.55, -5.9, 1.2, 1.7, 0.4, Y.slice(0, 3));
    }
    // ---------- cuerpo ----------
    box(-7.5, -12.75, 15, 7.25, 2, O); wear(-7, -12, 7, -6, (x) => Math.abs(x) > 3.8);
    box(-3.5, -11.25, 7, 4.25, 1, Y); rect(-1.5, -9.5, 3, 1, O[1]); rect(-1.5, -9.5, 3, 0.5, O[2]);
    for (const y of [-10.75, -9.75, -8.75]) rect(-6.25, y, 1.5, 0.5, O[0]);
    rect(4.75, -10.25, 1.5, 1.5, o.stun ? 0xe0504c : 0x44c4e4); rect(4.75, -10.25, 1, 1, o.stun ? 0xffa090 : 0xa8f4ff);
    // ---------- cabeza ----------
    box(-9.5, -24, 19, 11.5, 3, M); wear(-9, -23.5, 9, -13, (x, y) => (Math.abs(x) > 7.6 || y < -22.4 || y > -13.8) && Math.abs(x) < 9);
    rect(-6, -23.5, 5, 0.5, 0xffffff, 0.7);
    for (const x of [-8.6, 7.9]) { rect(x, -18.5, 0.7, 0.7, M[0]); rect(x, -16.5, 0.7, 0.7, M[0]); }
    box(-7.5, -21.75, 15, 8, 2.2, SCR); const scr = rr(-7, -21.25, 14, 7, 1.8);
    draw(-7, -21.25, 7, -14.25, scr, (x, y) => (y < -20.2 ? SCR[0] : y > -15.6 ? SCR[2] : SCR[1]));
    const eye = o.stun ? 0xff7c6c : key(t, '#8cd8d0', '#7ce4f0', '#7cf0ff'), dim = mix(SCR[1], eye, 0.4), dx = (o.look || 0) * 0.5;
    for (const x of [-3.5 + dx, 3.5 + dx]) {
      if (o.stun) for (let i = 0; i < 3; i += 0.5) { rect(x - 1.5 + i, -19.5 + i, 0.75, 0.5, eye); rect(x - 1.5 + i, -17 - i, 0.75, 0.5, eye); }
      else if (o.blink) rect(x - 1.5, -17.5, 3, 0.5, eye);
      else { draw(x - 3, -21, x + 3, -14, (a, b) => rr(x - 2, -20.25, 4, 4.75, 1.5)(a, b) && scr(a, b), dim); draw(x - 2, -20, x + 2, -15, rr(x - 1.5, -19.75, 3, 3.75, 1.1), eye); rect(x - 1, -19.25, 1, 1, 0xffffff); }
    }
    if (o.stun || t < 0.4) rect(-1 + dx, -15.25, 2, 0.5, eye); else { rect(-1 + dx, -15, 2, 0.5, eye); rect(-1.5 + dx, -15.5, 0.5, 0.5, eye); rect(1 + dx, -15.5, 0.5, 0.5, eye); }
    draw(-7, -21.25, 7, -14.25, (x, y) => scr(x, y) && (Math.abs(x + (y + 18) * 0.7 - 4.6) < 0.8 || Math.abs(x + (y + 18) * 0.7 - 6.4) < 0.3), 0xffffff, 0.2);
    // ---------- lo que han pintado los humanos ----------
    const has = (id) => (o.paint || paint).includes(id);
    if (has('capital')) { ball(10.75, -12, 2.25, 2.1, [0xe0a8bc, 0xf8d8e4, 0xffffff]); draw(8, -14.5, 13.5, -9.5, (x, y) => { const u = Math.abs(x - 10.75), v = y + 12.1; return v < 0 ? Math.hypot(u - 0.75, v) < 0.9 : u < 1.6 - v; }, 0xf0506c); }
    if (has('costa')) { box(-7.5, -27.5, 15, 4, 1.8, [0xb4c0d0, 0xdce4ec, 0xf8fafc]); rect(-7, -25.25, 14, 1.5, 0x34508c); rect(-7, -25.25, 14, 0.5, 0xf8d068); box(-8.5, -23.75, 17, 1.5, 0.7, [0x24345c, 0x34508c]); ball(0, -25.4, 1.3, 1.3, Y); }
    if (has('piedra')) { box(-4.5, -11.75, 9, 5.25, 1.2, [0x4c94cc, 0x64b4e8, 0x90d0f8]); draw(-4.5, -11.75, 4.5, -6.5, (x, y) => { const d = Math.hypot(x, y + 9.1); return d < 1.45 || (d < 3.4 && d > 1.95 && Math.abs(Math.sin(Math.atan2(y + 9.1, x) * 4)) < 0.36 && Math.abs(y + 9.1) < 2.5); }, 0xfcdc60); }
    if (has('desierto')) draw(-7, -9, 7, -5.8, (x, y) => rr(-7, -12.5, 14, 6.75, 1.7)(x, y) && y > -7.3 + 0.55 * Math.sin(x * 1.7), (x, y) => (y < -6.8 + 0.55 * Math.sin(x * 1.7) ? 0xe8fcff : 0x4c94dc));
    if (has('helada')) {
      ball(-10.75, -12, 2.25, 2.1, [0x3c64a4, 0x5484c8, 0x7ca8e4]); draw(-13, -14, -8.5, -10, (x, y) => { const u = Math.floor((x + 10.75) * 2), v = Math.floor((y + 12) * 2); return Math.max(Math.abs(u), Math.abs(v)) < 4 && (!u || !v || (Math.abs(u) === Math.abs(v) && Math.abs(u) < 3)); }, 0xffffff);
      const W = [0xb43c50, 0xe05868, 0xf88c94]; box(3.75, -12, 3.25, 6, 0.8, W); rect(4, -9, 3, 0.75, 0xfff0dc); rect(4, -7.25, 3, 0.75, 0xfff0dc); box(-8.5, -13.75, 17, 2.75, 1.2, W); for (const x of [-6, -2.5, 1, 4.5]) rect(x, -13.5, 0.75, 2.25, 0xfff0dc);
    }
    if (o.antenna) { rect(-0.5, -27.5, 1, 3.5, M[1]); rect(-0.5, -27.5, 0.5, 3.5, M[3]); ball(0, -28.6, 1.6, 1.6, M.slice(0, 4)); rect(-0.75, -29.5, 0.5, 0.5, 0xffffff); }
    p.outline(INK); flames(); return p.canvas();
  }

  // ---------- centinela ----------
  const sentries = {};
  R.sentrySprite = function (friend) {
    const id = friend ? 1 : 0;
    if (sentries[id]) return sentries[id];
    const p = new Px(32, 26, 16, 12), out = 0x14101c, C = pal(friend ? '44607c 7c9cb8 b4d0e0 ecfcff' : '2c2430 4c4050 78687c a898a4').map(hex), E = friend ? 0x4cf08c : 0xff3c30;
    for (const s of [-1, 1]) { p.plate(s > 0 ? 6 : -13, -5, 7, 2.5, C, 0, out, 0.5); p.rect(s * 11 - 0.5, -9, 1, 4, C[1]); p.plate(s * 7 - 1, 5, 2, 5, C, 0, out, 0.5); }
    p.ball(0, 0, 8.5, 7.5, C, 0.3, out);
    p.ball(0, 0.5, 4.8, 4.8, out, 0); p.ball(0, 0.5, 3.8, 3.8, E, 0); p.rect(-2, -1.5, 1.5, 1.5, 0xffffff);
    if (friend) { p.draw(-4, -4, 4, 1, (x, y) => y < -0.5 && Math.hypot(x, y - 0.5) < 4.6, C[2]); p.draw(-4, -2, 4, 4, (x, y) => Math.abs(Math.hypot(x, y - 2.4) - 2.6) < 0.5 && y < 1, 0x14101c); }
    else p.draw(-6, -6, 6, 0, (x, y) => y < -2.6 + Math.abs(x) * -0.35 + 1.2 && y > -4.2 - Math.abs(x) * 0.35 + 1.2 && Math.abs(x) < 5, out); // ceño
    return (sentries[id] = p.canvas());
  };

  // ---------- escudo ----------
  function makeShield(r, t) {
    const p = new Px(r * 2 + 4, r + 3, r + 2, r + 2), col = key(t, '#ffd860', '#9cf0c0', '#3cf0ff'), fill = key(t, '#ffb040', '#70d8b0', '#3cc8ff');
    const inside = (x, y) => y <= 0 && Math.hypot(x, y) <= r;
    p.draw(-r, -r, r, 0, inside, fill, 0.16);
    p.draw(-r, -r, r, 0, inside, (x, y, b) => {
      const d = Math.hypot(x, y), f = (v) => Math.abs((((v % 6) + 6) % 6) - 3);
      const net = Math.min(f(x + y * 0.58), f(x - y * 0.58), f(y * 1.16)) < 0.3;
      return net && b < (d / r - 0.45) * 1.5 ? col : -1;
    }, 0.6);
    p.draw(-r - 1, -r - 1, r + 1, 0, (x, y) => y <= 0 && Math.abs(Math.hypot(x, y) - r) < 0.55, (x) => (x > -r * 0.75 && x < r * 0.15 ? 0xffffff : col));
    return p.canvas();
  }

  // ---------- fondo ----------
  const SKY = {
    piedra: ['1c0f12 38181a 5e2a20 8c4526 bb6a30 e09a48 f3c87c', '2f6a86 4f8c94 86ac94 c4c88a f0d98a ffd27a ffb765', '1d49c8 2f78ea 4298f8 62b8ff 8cd4ff b8eaff e4faff'],
    desierto: ['1a1014 38201c 684024 98642c c88c3c e8b458 f8d88c', '3c5c94 6c84a0 a49ca0 dcb48c fcc878 ffb860 ff9c58', '1c62c4 2c8ce4 50b4f0 88d4f4 c4eee8 fcecb8 ffdc88'],
    costa: ['141418 2c2a2c 4a403a 78604c a8845c d0ac78 ecd4a0', '2c4c84 4c74a0 7c9cb0 b4bcb0 f0cc98 ffb488 ff9c84', '1454c4 2478e4 3ca0f4 64c4fc 98e0ff ccf4ff f4fff8'],
    capital: ['0c0a12 1c1420 38202c 5c2c30 8c4034 c06840 eca860', '1c2848 34406c 5c5c8c 9c7c94 e0a48c ffc484 ffdca0', '1044b8 1c6ce4 389cf8 68c4ff a0e4ff d4f8ff f8fffc'],
    helada: ['12121a 242430 3c3840 5c4c50 84685c b08c74 d8b898', '1c2c64 34509c 5c78bc 8c9ccc c0b4d4 e8c4cc ffd8c0', '143cac 2464dc 3c90f0 68b8fc 9cd8ff ccf0ff f4fdff'],
  };
  function cloud(p, x, y, s, ramp, k) {
    const B = [[-20, 3, 6], [-12, -2, 9], [-2, -8, 12], [9, -3, 10], [19, 2, 7], [4, 2, 8]];
    const inB = (a, b, [dx, dy, r]) => Math.hypot(a - x - dx * s, b - y - dy * s) <= r * s;
    p.draw(x - 27 * s, y - 21 * s, x + 27 * s, y + 6 * s, (a, b) => b < y + 5 * s && B.some((q) => inB(a, b, q)), (a, b, d) => {
      let L = -9;
      for (const q of B) if (inB(a, b, q)) L = Math.max(L, 0.68 - ((a - x - q[0] * s) * 0.3 + (b - y - q[1] * s) * 0.42) / (q[2] * s) - (b - y) / (60 * s));
      return step(L, ramp, k, d);
    });
  }

  R.makeBackground = function (W, H, gy, t, theme) {
    t = clamp(t);
    const p = new Px(W, H), desert = theme === 'desierto', ice = theme === 'helada', coast = theme === 'costa', S = smooth(t), rnd = R.rng(4);
    // el decorado está pensado para 180 px de ancho; en un mundo más ancho se reparte
    const wide = W / 180, at = (x) => Math.round(x * wide), ox = Math.round((W - 180) / 2);
    const all = (y0, y1, on, col, al) => p.draw(0, y0, W, y1, on, col, al);

    // cielo
    const sky = rampAt(t, SKY[theme] || SKY.piedra);
    all(0, gy, null, (x, y, b) => step(y / gy + (noise(x, y, 26, 3) - 0.5) * 0.12 * S + (0.02 * Math.sin(x / 16) + 0.01 * Math.sin(x / 5)) * t, sky, S, b));
    if (t < 0.45) for (let i = 0; i < 60; i++) p.rect(R.snap(rnd() * W), R.snap(rnd() * gy * 0.45), 0.5, 0.5, i % 3 ? 0xb88870 : 0xffe8c8, (0.45 - t) * 2);

    // aurora: aparece cuando el cielo de la ciudad helada se abre
    if (ice && t > 0.2) for (const [y0, col, ph] of [[58, 0x5cffb0, 0], [82, 0x8c9cff, 2]]) {
      const mid = (x) => y0 + 13 * Math.sin(x / 27 + ph) + 5 * Math.sin(x / 11 + ph * 2);
      p.draw(0, y0 - 45, W, y0 + 20, (x, y) => { const d = mid(x) - y; return d > 0 && d < 16 + 16 * noise(x, 3, 3, 40 + ph) && noise(x, 7, 2, 44 + ph) > d / 40; }, col, 0.34 * clamp((t - 0.2) * 2.5));
      p.draw(0, y0 - 20, W, y0 + 20, (x, y) => Math.abs(y - mid(x)) < 0.6, mix(col, 0xffffff, 0.5), 0.5 * clamp((t - 0.2) * 2.5));
    }

    // sol: bajo y velado entre el polvo, alto y limpio al final
    const sx = at(128) + 18 * t, sy = gy - 66 - (gy - 66 - 58) * t * t, sr = 21 - 7 * t, sun = key(t, '#f8d890', '#fff0b8', '#ffe03c');
    p.ball(sx, sy, sr + 3, sr + 3, mix(sun, 0xffffff, 0.35), 0);
    p.ball(sx, sy, sr, sr, sun, 0);
    p.draw(sx - sr, sy, sx + sr, sy + sr, (x, y) => Math.hypot(x - sx, y - sy) < sr, (x, y, b) => (b < (S * (y - sy)) / sr * 0.7 ? sky[5] : -1));

    const CL = key(t, pal('4a221e 6e3422 9a502a'), pal('d98a5c f3bb7c ffe6b0'), pal('8cc4f4 c8e8ff ffffff'));
    if (!desert || t < 0.4) for (const [x, y, s] of [[26, 0.42, 1.3], [150, 0.33, 1.1], [80, 0.6, 0.8], [8, 0.2, 0.8]]) cloud(p, at(x), gy * y, s, CL, S);
    else cloud(p, 30, gy * 0.3, 0.7, CL, S);

    // columnas de humo que se apagan
    if (t < 0.5 && !desert) for (const [x0, h] of [[30, 44], [156, 50]]) for (let i = 0; i < 26; i++) {
      const q = i / 26, x = at(x0) + q * 34 + Math.sin(i) * 3, y = gy - h - i * 4, r = 4 + q * 9, a = (0.75 - q * 0.7) * (1 - 2 * t);
      p.draw(x - r, y - r, x + r, y + r, (u, v) => Math.hypot(u - x, v - y) < r, (u, v, b) => (b < a ? (Math.hypot(u - x + 2, v - y + 2) < 2 + q * 6 ? 0x6e3422 : 0x2c1614) : -1));
    }

    const dune = (base, amp, k, ph, col, hi) => {
      const top = (x) => gy - base - amp * Math.sin(x * k + ph) - amp * 0.35 * Math.sin(x * k * 2.3 + ph * 2);
      all(gy - base - amp * 1.4, gy, (x, y) => y > top(x), (x, y, b) => { const d = y - top(x); return d < 1.5 || b < S * (0.6 - d / 14) ? hi : col; });
    };
    if (ice) for (const [x0, h, w] of [[at(20), 74, 52 * wide], [at(96), 58, 44 * wide], [at(160), 84, 58 * wide]]) p.draw(x0 - w, gy - h, x0 + w, gy, (x, y) => y > gy - h + (Math.abs(x - x0) * h) / w + (noise(x, y, 5, 71) - 0.5) * 7, (x, y, b) => { const d = y - (gy - h), snow = d < h * (0.35 + 0.3 * t) + (noise(x, y, 4, 72) - 0.5) * 22; const lit = x < x0 + (noise(x, y, 6, 73) - 0.5) * 10; return snow ? key(t, lit ? '#a89c98' : '#746c70', lit ? '#e8e4f0' : '#a8b4d8', lit ? '#ffffff' : '#b0d4fc') : key(t, lit ? '#544848' : '#3c3438', lit ? '#7484b0' : '#5c6898', lit ? '#74a4e4' : '#5484cc'); });
    if (desert) dune(30, 8, 0.035, 1, key(t, '#7c4028', '#d09860', '#f0b860'), key(t, '#a05a34', '#e8b878', '#ffdc90'));

    // La torre central de las máquinas. Su ojo vigila en rojo hasta que se fía de los humanos.
    if (theme === 'capital') {
      const cx = at(64), h = Math.min(118, gy - 34), C = rampAt(t, ['140e14 241820 382630 54383c', '3c4460 5c6484 8088a4 b0b4c4', '4c74b8 78a4e4 acd0fc e4f4ff']), top = gy - h;
      const half = (y) => { const v = (gy - y) / h; return v > 0.72 ? 13 + (v - 0.72) * 22 : 11 + (0.72 - v) * 16; };
      p.draw(cx - 26, top, cx + 26, gy, (x, y) => Math.abs(x - cx) < half(y), (x, y, b) => { const e = (x - cx) / half(y); return (y - top) % 11 < 0.6 || Math.abs(Math.abs(e) - 0.55) < 0.03 ? C[0] : step(0.6 - e * 0.45 + (noise(x, y, 5, 61) - 0.5) * 0.3 * S, C, S * 0.6, b); });
      p.rect(cx - 0.5, top - 20, 1, 20, C[1]); p.rect(cx - 8, top - 9, 0.5, 9, C[1]); p.rect(cx + 7, top - 12, 0.5, 12, C[1]);
      const eye = key(t, '#ff3c28', '#ffb84c', '#4cf0d0'), ey = top + 19;
      p.draw(cx - 34, ey - 34, cx + 34, ey + 34, (x, y) => Math.hypot(x - cx, y - ey) < 34, (x, y, b) => (b < 0.55 * (1 - Math.hypot(x - cx, y - ey) / 34) ** 1.6 ? eye : -1), 0.6);
      p.ball(cx, ey, 11, 11, C[0], 0); p.ball(cx, ey, 9, 9, eye, 0); p.ball(cx, ey, 5.5, 5.5, mix(eye, 0xffffff, 0.45), 0); p.ball(cx, ey, 2.6, 2.6, 0x14101c, 0); p.rect(cx - 4, ey - 5, 2, 2, 0xffffff);
      for (let y = top + 44; y < gy - 4; y += 11) for (const d of [-7, -2, 3]) p.rect(cx + d, y, 3, 3, (y + d) % 3 < 1.4 ? eye : C[0]);
      // cables hacia los lados
      for (const d of [-1, 1]) p.draw(0, top + 30, W, gy, (x, y) => (x - cx) * d > 12 && Math.abs(y - (top + 34 + Math.abs(x - cx) * 0.25 + 9 * Math.sin((Math.abs(x - cx) / 46) * Math.PI % Math.PI))) < 0.4, C[0]);
    }

    // Edificios: cada uno está en ruinas hasta que la partida llega a su momento.
    const city = (seed, C, mn, mx, near) => {
      const r = R.rng(seed), [col, hi, lo, win] = C;
      for (let x = -6; x < W;) {
        const w = 13 + Math.floor(r() * 13), tall = r(), h = Math.round((mn + tall * (mx - mn)) * (x + w / 2 > ox + 62 && x + w / 2 < ox + 118 ? 0.7 : 1));
        const when = 0.12 + r() * 0.7, ok = t >= when, top = gy - h, x0 = x, gone = (desert && r() < 0.5) || (near && ok), sd = Math.floor(x + 40), lit = R.rng(sd * 31 + seed);
        x += w + Math.floor(r() * 8) - 2;
        if (gone) continue; // lo ruinoso de delante se retira
        const on = (a, b) => a >= x0 && a < x0 + w && (ok ? b >= top || (b >= top - 3 && a > x0 + 3 && a < x0 + w - 3) || (b >= top - 9 && a >= x0 + (w >> 1) - 0.5 && a < x0 + (w >> 1) + 0.5) : b > top + noise(a, b, 4, sd) * 18);
        p.draw(x0, top - 9, x0 + w, gy, on, (a, b) => (a < x0 + 1.5 || !on(a, b - 0.5) ? hi : a > x0 + w * 0.7 ? lo : col));
        if (ice) p.draw(x0, top - 3, x0 + w, gy, (a, b) => on(a, b) && !on(a, b - 1.5 - noise(a, 2, 2, 8) * 2.5), key(t, '#988c8c', '#e4e4f4', '#ffffff')); // nieve en los tejados
        // hierros retorcidos en lo roto
        if (!ok && h > 24) for (let i = 0; i < 3; i++) { const a = x0 + 3 + i * (w / 3), s = lit() - 0.5; for (let q = 0; q < 9; q += 0.5) p.rect(R.snap(a + s * q * 0.7), top + 3 + q, 0.5, 0.5, hi); }
        for (let yy = top + 7; yy < gy - 4; yy += 6)
          for (let xx = x0 + 3; xx < x0 + w - 3; xx += 4) {
            const l = lit() < (ok ? 0.5 : 0.07);
            p.draw(xx, yy, xx + 2, yy + 3, (a, b) => a >= xx && a < xx + 2 && b >= yy && b < yy + 3 && on(a, b), l ? win : hi);
          }
      }
    };
    city(5, [key(t, '#7c4028', '#a8988c', '#5c9fe0'), key(t, '#a05a34', '#d0bc9c', '#8cc8f4'), key(t, '#663020', '#8c8080', '#4684c8'), key(t, '#f3b45c', '#fff0b8', '#fff6b0')], 40, 92);

    // la grúa trabaja mientras queda ciudad por levantar
    if (t < 0.85 && !desert) {
      const c = key(t, '#40201a', '#6a5a50', '#4870b0'), l = key(t, '#5e2a20', '#8a7a68', '#80b0e0');
      p.rect(ox + 118, gy - 96, 4, 96, c); p.rect(ox + 84, gy - 96, 58, 3, c); p.rect(ox + 136, gy - 93, 6, 6, c); p.rect(ox + 119, gy - 106, 2, 10, c);
      p.draw(ox + 84, gy - 107, ox + 142, gy - 95, (x, y) => Math.abs(y - (gy - 106 + Math.abs(x - ox - 120) * (x < ox + 120 ? 0.29 : 0.5))) < 0.5 && y < gy - 95, c);
      p.draw(ox + 118, gy - 93, ox + 122, gy, (x, y) => Math.abs(((y - x * 1.7) % 7 + 7) % 7) < 0.6, l);
      p.rect(ox + 90, gy - 93, 0.5, 18, c); p.rect(ox + 87, gy - 75, 7, 4, c); p.rect(ox + 87, gy - 75, 7, 0.5, l);
    }
    if (t < 0.85) city(9, [key(t, '#34191a', '#6e6a58', '#5c9fe0'), key(t, '#54281f', '#98906e', '#8cc8f4'), key(t, '#281214', '#565648', '#4684c8'), key(t, '#ff8c3c', '#ffd27a', '#fff6b0')], 14, 40, true);

    // colinas que reverdecen
    if (coast) {
      // el mar llega hasta los edificios; agua turbia al principio y turquesa al final
      const sh = gy - 27, SEA = rampAt(t, ['1c2424 2c3834 445044 5c6c58 8c8c6c', '1c4468 2c6888 4490a4 78b8b8 f4d8a8', '0c58b0 1484d4 24b4e4 68e0ec f0ffff']);
      all(sh, gy, null, (x, y, b) => { const d = (y - sh) / 27; return Math.sin(x / (3 + d * 7) + y * 1.9 + noise(x, y * 3, 9, 51) * 7) > 0.93 - d * 0.1 ? SEA[4] : step(0.2 + d * 0.55 + (noise(x, y * 2.5, 6, 52) - 0.5) * 0.3, SEA.slice(0, 4), 0.5, b); });
      p.rect(0, sh, W, 0.5, SEA[4], 0.7);
      if (t < 0.5) { // barco hundido
        const bx = at(38), by = gy - 10, rust = key(t, '#6e3422', '#9c5c40', '#9c5c40');
        p.draw(bx - 16, by - 16, bx + 18, by, (x, y) => y < by - Math.sin(x) * 0.4 && y > by - 5 - (x - bx + 16) * 0.32 && x > bx - 14 && x < bx + 14 - (by - y) * 0.4, (x, y) => (y < by - 4 - (x - bx + 16) * 0.32 ? key(t, '#a05a34', '#d08c64', '#d08c64') : noise(x, y, 2.4, 53) > 0.6 ? 0x3c2018 : rust));
        p.rect(bx + 1, by - 19, 5, 8, rust); p.rect(bx + 1, by - 19, 5, 1, 0xa87858);
      } else for (const [x0, q, sc] of [[34, 15, 1], [150, 19, 0.7], [96, 21, 0.5]]) { // veleros
        const x = at(x0), y = gy - q;
        p.draw(x - 8 * sc, y - 2 * sc, x + 8 * sc, y + 2 * sc, (a, b) => Math.abs(a - x) < (7 - (b - y) / sc) * sc && b >= y - 1 * sc && b < y + 1.5 * sc, 0xd84848);
        p.draw(x - 8 * sc, y - 16 * sc, x + 8 * sc, y, (a, b) => b < y - 1.5 * sc && (a > x + 0.5 ? (a - x) / sc < (b - y + 15 * sc) / sc * 0.45 : a < x - 0.5 && (x - a) / sc < (b - y + 12 * sc) / sc * 0.4), (a) => (a > x ? 0xffffff : 0xffe4b8));
      }
      dune(4, 2.5, 0.05, 2, key(t, '#5c4a38', '#d0b080', '#ffe4a8'), key(t, '#7c6448', '#f0d4a0', '#fff4d0'));
      if (t > 0.4) for (const x0 of [12, 170]) { // palmeras
        const x = at(x0), y = gy, h = 26 * clamp((t - 0.4) * 3);
        p.draw(x - 5, y - h, x + 5, y, (a, b) => Math.abs(a - x - Math.sin((y - b) / 16) * 3) < 0.9, (a, b) => (Math.floor(b) % 3 ? 0xa8703c : 0x7c4c28));
        const cx = x + Math.sin(h / 16) * 3, cy = y - h;
        for (let i = 0; i < 7; i++) { const an = -2.9 + i * 0.44; for (let q = 0; q < 10; q += 0.4) p.rect(R.snap(cx + Math.cos(an) * q), R.snap(cy + Math.sin(an) * q * 0.7 + q * q * 0.06), 1, 1, i % 2 ? 0x2c9c4c : 0x58d058); }
      }
    } else if (desert) dune(13, 6, 0.05, 4, key(t, '#5e3020', '#c08848', '#f0a848'), key(t, '#8c5030', '#e0b068', '#ffd078'));
    else if (ice) {
      dune(14, 7, 0.06, 1, key(t, '#544a4c', '#b4bcdc', '#c4e4ff'), key(t, '#847678', '#e8e8f8', '#ffffff'));
      dune(5, 5, 0.1, 3, key(t, '#40383c', '#94a4cc', '#98ccfc'), key(t, '#6c6064', '#d4dcf0', '#f0faff'));
      for (let i = 0; i < Math.floor(11 * wide); i++) { // abetos
        const x = 4 + i * 17 + rnd() * 9, h = 11 + rnd() * 9, y = gy - 3;
        if (x > ox + 60 && x < ox + 122) continue;
        p.draw(x - 6, y - h, x + 6, y + 3, (a, b) => { const v = (b - y + h) / h; return v >= 0 && v < 1 && Math.abs(a - x) < (((v * 3) % 1) * 0.55 + 0.25 + v * 0.7) * 3; }, (a, b) => { const v = ((b - y + h) / h * 3) % 1; return v < 0.32 && a < x + 1 ? key(t, '#a49894', '#e8ecf8', '#ffffff') : key(t, '#2c2826', '#2c5c5c', '#1c8c74'); });
        p.rect(x - 0.5, y, 1, 3, key(t, '#241c1a', '#4c3430', '#7c4c34'));
      }
    } else if (t > 0.25) {
      const g = clamp((t - 0.25) / 0.5);
      dune(20 * g - 6, 7, 0.07, 1, key(t, '#54281f', '#8c9850', '#3aa85a'), key(t, '#54281f', '#b4b860', '#7fdc5a'));
      dune(10 * g - 5, 5, 0.11, 3, key(t, '#34191a', '#6c7c40', '#1f7f58'), key(t, '#34191a', '#98a450', '#3fb868'));
    }

    // Suelo: escombro que se va cubriendo de bloques nuevos (aquí va el dedo)
    const D = ice ? key(t, pal('141216 262228 3c343a 584a4c 80706c'), pal('1c2444 34406c 54649c 7c90c4 b4c4e4'), pal('143478 2454a8 3c80d4 68b0f4 b0e0ff')) : key(t, pal('1f1210 3c211a 613825 8c5730 b88246'), pal('2a1c14 4c3420 76552c a07c3c c8a656'), pal('4a2418 6e3820 96562c c07c3c e0a050'));
    all(gy, H, null, (x, y, b) => step(0.9 - ((y - gy) / Math.max(58, (H - gy) * 0.8)) * 0.9 + (noise(x, y, 7, 2) - 0.5) * 0.35 + (noise(x, y, 2, 6) - 0.5) * 0.28, D, 0.8, b));
    for (let i = 0; i < 34 * wide * wide; i++) {
      const x = Math.floor(rnd() * W), y = gy + 5 + Math.floor(rnd() * (H - gy - 8)), w = 2 + rnd() * 5, c = D[3 + (i % 2)];
      p.plate(x, y, w, Math.max(1.5, w * 0.45), [mix(c, 0, 0.35), c, mix(c, 0xffffff, 0.3)], 0.3, D[0], 0.5);
    }
    if (t < 0.6) for (const [x, w] of [[at(20), 30], [at(120), 36]]) {
      p.plate(x, gy + 35, w, 8, 0x7a5a48, 0, D[0], 0.5);
      p.draw(x, gy + 35, x + w, gy + 43, (a, b) => a > x + 0.5 && a < x + w - 0.5 && noise(a, b, 2.5, 31) > 0.6, 0xb0522a);
      p.rect(x + 1, gy + 35, w - 2, 0.5, 0xb89070);
      for (let q = x + 3; q < x + w - 2; q += 6) p.rect(q, gy + 38.5, 1, 1, 0x2a1814);
    }
    const T = ice ? pal('3468b8 68a8ec a4d8ff f0fcff').map(hex) : theme === 'capital' ? pal('3c4c78 6c80b4 a4bce4 f0f8ff').map(hex) : coast ? pal('1c6c94 38a4bc 8cdcd8 f0fff4').map(hex) : desert ? pal('8a5424 d89848 f4c070 ffe4a0').map(hex) : pal('5a2c1c a0582c d98a3c ffc46a').map(hex);
    const B = T.map((c, i) => key(t, css(mix(D[Math.min(4, i + 1)], c, 0.4)), css(mix(D[Math.min(4, i + 1)], c, 0.7)), css(c)));
    for (let j = 0; gy + j * 13 < H; j++)
      for (let i = -1; i < Math.ceil(W / 16) + 1; i++) {
        if (rnd() > (t - 0.3) * 1.55) continue; // cada losa se coloca en su momento
        const x = i * 16 + (j % 2) * 8, y = gy + j * 13;
        p.rect(x, y, 16, 13, B[0]); p.rect(x, y, 15.5, 12, B[1]); p.rect(x + 0.5, y, 14.5, 11, j < 3 ? B[2] : mix(B[1], B[2], 0.4));
        p.rect(x + 0.5, y, 14.5, 1, j < 3 ? B[3] : B[2]); p.rect(x + 0.5, y, 0.5, 11, j < 3 ? B[3] : B[2]);
        p.rect(x + 10, y + 6, 2, 1.5, B[1]); p.rect(x + 3, y + 4, 2.5, 0.5, j < 3 ? B[3] : B[2]); p.rect(x + 6, y + 8.5, 1, 1, B[1]);
      }
    p.rect(0, gy, W, 0.5, key(t, '#e8b468', '#dcd070', '#ffe4a0'));

    // la hierba (o los brotes, en el desierto) avanza a manchas
    const cover = ice ? 0.55 + t * 0.6 : clamp((t - 0.12) * 1.5), G = ice ? pal('88bcf0 b8dcfc e8f6ff ffffff') : desert ? pal('a07838 d8b058 f0d880') : pal('1f6a38 2fa83c 7fe83c d0ff7a');
    const gc = ice ? G.map((c, i) => key(t, ['#5c5254', '#80746f', '#a49890', '#c8bcb0'][i], ['#7c90c0', '#a8b8dc', '#d4dcf0', '#f4f4fc'][i], c)) : G.map((c, i) => key(t, ['#4c5c28', '#6c7c30', '#94a83c', '#c8c860'][i], ['#4c6c30', '#6c9038', '#9cc048', '#dcdc70'][i], c));
    if (!desert && !coast && cover > 0) {
      const has = (x) => noise(x, 9, 9, 14) < cover * 1.05;
      all(gy, gy + 9, (x, y) => has(x) && y < gy + 5 + noise(x, 1, 1.4, 3) * 3.4, (x, y) => { const d = y - gy; return d < 0.5 ? gc[3] : d < 2.5 ? gc[2] : d < 4 + noise(x, 4, 1.2, 5) * 2 ? gc[1] : gc[0]; });
      for (let x = 0; x < W; x += 0.5) if (!ice && has(x) && rnd() < 0.7) { const h = R.snap(rnd() * 2.4); p.rect(x, gy - h, 0.5, h, gc[1 + Math.floor(rnd() * 3)]); }
      if (t > 0.55 && !ice) for (let i = 0; i < 26 * (t - 0.4); i++) {
        const x = Math.floor(rnd() * W), y = gy + 1.5 + Math.floor(rnd() * 3), c = [0xffffff, 0xffd03c, 0xff6a8c][i % 3];
        p.rect(x - 0.5, y, 1.5, 0.5, c); p.rect(x, y - 0.5, 0.5, 1.5, c); p.rect(x, y, 0.5, 0.5, 0xfff0a0);
      }
    } else if (desert || coast) for (let i = 0; i < 9 * cover; i++) {
      const x = 6 + Math.floor(rnd() * (W - 12)), h = 3 + rnd() * 3;
      for (const [d, q] of [[-1.5, 0.6], [0, 1], [1.5, 0.7]]) for (let v = 0; v < h * q; v += 0.5) p.rect(R.snap(x + (d * v) / h), R.snap(gy - v), 0.5, 0.5, v > h * q - 1 ? 0xb8e05c : 0x4c9848);
    }
    return p.canvas();
  };

  // cráter que se queda marcado en el suelo
  R.stampCrater = function (bg, x, gy, r) {
    const c = bg.getContext('2d');
    c.setTransform(K, 0, 0, K, 0, 0);
    x = Math.round(x);
    for (let d = 0; d < 3; d += 0.5) {
      const w = R.snap((r * 2 + 1) * Math.sqrt(1 - (d / 3) ** 2));
      c.fillStyle = d < 1 ? '#1a100e' : '#3a2218';
      c.fillRect(x - w, gy + d, w * 2, 0.5);
    }
    c.fillStyle = '#c89058';
    c.fillRect(x - r * 2 - 2, gy - 0.5, 1.5, 0.5); c.fillRect(x + r * 2 + 1, gy - 0.5, 1.5, 0.5);
  };

  // herramientas para los demás dibujos (edificios, máquinas, iconos)
  R.art = { Px, key, pal, step, noise, mix, hex, css, clamp, smooth, rampAt, makeMeteor };

  // ---------- aplicar un aspecto ----------
  const TYPES = Object.keys(RAMPS);
  let current = -1;
  R.setPaint = function (list) {
    if (list.join() === paint.join()) return;
    paint = list; current = -1; // hay que volver a dibujar el robot
    if (R.look !== undefined) R.setLook(R.look);
  };
  R.robotWith = (look, list, blink) => makeRobot(clamp(look), { antenna: true, tread: 0, paint: list, blink });
  R.TRAIL_FRAMES = 4;
  R.setLook = function (t) {
    t = Math.round(clamp(t) * 50) / 50; // no se rehacen los sprites por cambios que no se ven
    if (t === current) return;
    current = R.look = t;
    R.meteorSprites = {}; R.oreSprites = {}; R.trailSprites = {}; R.METEOR_COLORS = {};
    TYPES.forEach((type, n) => {
      const c = rampAt(t, RAMPS[type]).map(css);
      R.METEOR_COLORS[type] = { out: c[0], dark: c[1], base: c[3], light: c[4] };
      R.meteorSprites[type] = []; R.trailSprites[type] = [];
      for (let s = 1; s <= 3; s++) {
        R.meteorSprites[type][s] = [0, 1, 2].map((v) => makeMeteor(type, R.RADIUS[s], s * 97 + v * 13 + n * 7 + 1, t));
        if (R.VEINS && R.VEINS[type]) { const o = R.VEINS[type][0]; (R.oreSprites[o] = R.oreSprites[o] || [])[s] = [0, 1, 2].map((v) => makeMeteor(type, R.RADIUS[s], s * 97 + v * 13 + n * 7 + 1, t, RAMPS[type], o)); }
        R.trailSprites[type][s] = type === 'gas' ? null : [0, 1, 2, 3].map((f) => makeTrail(type, R.RADIUS[s], f, t));
      }
    });
    const rb = (o) => [0, 1].map((tread) => makeRobot(t, Object.assign({ tread }, o)));
    R.robot = {
      idle: rb({ antenna: true }), blink: rb({ antenna: true, blink: true }), stun: rb({ antenna: true, stun: true }),
      left: rb({ antenna: true, look: -1 }), right: rb({ antenna: true, look: 1 }), hopper: rb({}),
    };
    R.shieldSprites = {};
    // lo que está lejos se funde con el aire de cada momento
    R.haze = css(key(t, '#5e2a20', '#d8b078', '#9cd0f4'));
    R.soil = { piedra: css(key(t, '#3c211a', '#76702c', '#2f9a4c')), desierto: css(key(t, '#54301c', '#c08848', '#f0a848')), helada: css(key(t, '#80746f', '#d4dcf0', '#f0faff')), costa: css(key(t, '#5c4a38', '#d0b080', '#ffe4a8')), capital: css(key(t, '#38303c', '#7c8068', '#4cac64')) };
    R.shieldColor = css(key(t, '#ffd860', '#9cf0c0', '#3cf0ff'));
  };
  R.shieldSprite = (r) => R.shieldSprites[r] || (R.shieldSprites[r] = makeShield(r, current));
})();
