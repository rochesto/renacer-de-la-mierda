// LAS PERSONAS. Altas, de perfil y sin cara; se dibujan en grande, con curvas, y luego se pasan a píxeles.
// En la historia, el juego solo dibuja así al primer humano, que es distinto en cada partida. El resto de cada escena ya viene
// pintado (historia/*.webp): lo pinta tools/dibujar.js, que usa también el trozo de aquí entre las dos marcas.
// Los vecinos siguen el mismo estilo: en los retratos y los murales, con el mismo dibujo; paseando por la ciudad, punto a punto.
(function () {
  const R = (window.R = window.R || {});
  const mix = R.art.mix;
  // <dibujo>
  // g: dónde se pinta. S0: cuántos píxeles de ese lienzo ocupa un píxel del dibujo. st: cómo se da la sombra. V: la luz de la escena
  let g, S0 = 6, st = { dark: 0x241840 }, V = {};
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const hx = (c) => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c), mx = (a, b, t) => mix(a, b, t);
  const smooth = (pts, closed = true, t = 1) => { const P = new Path2D(), n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]); P.moveTo(pts[0][0], pts[0][1]); for (let i = 0; i < (closed ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), s = t / 6; const kb = b[2] ? 0 : 1, kc = c[2] ? 0 : 1; P.bezierCurveTo(b[0] + (c[0] - a[0]) * s * kb, b[1] + (c[1] - a[1]) * s * kb, c[0] - (d[0] - b[0]) * s * kc, c[1] - (d[1] - b[1]) * s * kc, c[0], c[1]); } if (closed) P.closePath(); return P; };
  const poly = (pts) => { const P = new Path2D(); pts.forEach((q, i) => (i ? P.lineTo(q[0], q[1]) : P.moveTo(q[0], q[1]))); P.closePath(); return P; };
  const shp = (pts) => smooth(pts, true, 1);
  const oval = (x, y, a, b, r = 0) => { const P = new Path2D(); P.ellipse(x, y, a, b, r, 0, 7); return P; };
  const rrect = (x, y, w, h, r) => { const P = new Path2D(); P.roundRect(x, y, w, h, r); return P; };
  // tira con grosor: brazos, piernas, bufandas
  const limb = (pts, ws) => { const L = [], R2 = [], n = pts.length; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = ws[i] / 2; L.push([pts[i][0] - (dy / d) * w, pts[i][1] + (dx / d) * w]); R2.unshift([pts[i][0] + (dy / d) * w, pts[i][1] - (dx / d) * w]); } return shp(L.concat(R2)); };
  // una pieza: su color y, a un lado, su sombra. k: cuánto ocupa una unidad del dibujo
  const part = (P, col, o = {}) => {
    const k = o.k || 1, d = (st.shade || 0) * k * (o.sh === undefined ? 1 : o.sh); g.fillStyle = hx(col); g.fill(P); if (!d) return;
    g.save(); g.clip(P); g.fillStyle = hx(mx(col, st.dark, st.sk || 0.32)); g.fill(P); g.translate(-d, -d * 0.35); g.fillStyle = hx(col); g.fill(P); g.restore();
  };
  const ink = (pts, w, col, k = 1) => { g.lineCap = g.lineJoin = 'round'; g.lineWidth = w * k; g.strokeStyle = hx(col); g.stroke(smooth(pts, false, 1)); };
  const dot = (x, y, a, b, c, r) => { g.fillStyle = hx(c); g.fill(oval(x, y, a, b, r)); };
  const at2 = (x, y, k, f = 1) => (l) => l.map(([a, b, s]) => [x + a * k * f, y + b * k, s]);
  // V: pliegues, plano (la mejilla en sombra), dark, tono (n, c): cómo cambia cada color con la luz, y rim: filos de luz [[color, dx, dy, fuerza]]
  const DET = { v: { pliegues: 1, plano: 0.3 }, st: { dark: 0x241840, shade: 1.3, sk: 0.34 } };
  // la cara, de perfil y mirando a la izquierda. u: lo que mide la cabeza
  const perfil = (cx, cy, u, skin, k, o = {}) => {
    const M = at2(cx, cy, u), j = o.kid ? 0.9 : 1; part(smooth(M([[-0.3, -0.34], [-0.35, -0.1], [-0.325, 0.0], [-0.45 * j, 0.13], [-0.35, 0.18], [-0.365, 0.25], [-0.34, 0.3], [-0.31 * j, 0.42 * j], [-0.1, 0.42 * j], [0.14, 0.24], [0.34, 0.0], [0.34, -0.3], [0.1, -0.5], [-0.14, -0.48]])), skin, { k });
    // la mejilla en sombra: dos planos de color bastan para entender una cara
    if (V.plano) { g.fillStyle = hx(mx(skin, V.dark || 0x3c1c48, V.plano)); g.fill(smooth(M([[-0.16, -0.5], [-0.1, -0.12], [-0.2, 0.06], [-0.1, 0.2], [-0.24, 0.3], [-0.2, 0.42 * j], [-0.1, 0.43 * j], [0.14, 0.24], [0.34, 0], [0.34, -0.4]]))); }
  };
  const mano = (x, y, r, c, a = 0, k = 1) => { g.save(); g.translate(x, y); g.rotate(a); if (r > 4) { for (const [b, l] of [[-0.55, 1.9], [-0.18, 2.25], [0.2, 2.2], [0.55, 1.8]]) part(limb([[-r * 0.4, b * r * 1.05], [-r * l, b * r * 1.35]], [r * 0.48, r * 0.36]), c, { k, sh: 0 }); part(limb([[r * 0.2, r * 0.5], [-r * 0.9, r * 1.35]], [r * 0.56, r * 0.4]), c, { k, sh: 0 }); part(oval(0, 0, r, r * 0.9), c, { k, sh: 0 }); } else part(smooth([[r, -r * 0.7], [-r * 0.8, -r * 0.9], [-r * 2.4, -r * 0.3], [-r * 2.3, r * 0.3], [-r * 0.8, r * 0.9], [r, r * 0.7]]), c, { k, sh: 0 }); g.restore(); };
  // una figura en su capa: luego se le pone el filo de luz
  function capa(fn) { const G = g, [c, x] = cv(G.canvas.width, G.canvas.height); g = x; g.setTransform(G.getTransform()); fn(); g = G; const put = (im) => { G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.drawImage(im, 0, 0); G.restore(); }; put(c); for (const [col, dx, dy, al = 1] of V.rim || []) { const [r, y] = cv(c.width, c.height); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = hx(col); y.fillRect(0, 0, r.width, r.height); y.globalCompositeOperation = 'destination-out'; y.drawImage(c, -dx * S0, -dy * S0); G.globalAlpha = al; put(r); G.globalAlpha = 1; } }
  // de un dibujo grande a píxeles limpios: en cada cuadro de f × f manda el color que más ocupa; lo transparente se queda transparente
  function pixelar(src, f) {
    const w = Math.floor(src.width / f), h = Math.floor(src.height / f), W0 = src.width, d = new Uint32Array(src.getContext('2d').getImageData(0, 0, W0, src.height).data.buffer), [o, x] = cv(w, h), im = x.createImageData(w, h), out = new Uint32Array(im.data.buffer), keys = new Int32Array(f * f), ns = new Int32Array(f * f);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const at = j * f * W0 + i * f, one = d[at]; let same = true;
      for (let b = 0; same && b < f; b++) for (let a = 0, q = at + b * W0; a < f; a++) if (d[q + a] !== one) { same = false; break; }
      if (same) { if (one >>> 24 > 127) out[j * w + i] = (one | 0xff000000) >>> 0; continue; } // casi todos los cuadros son de un solo color, o están vacíos
      let n = 0, n0 = 0, best = 0, bk = 0;
      for (let b = 0; b < f; b++) for (let a = 0; a < f; a++) { const v = d[at + b * W0 + a]; if (v >>> 24 < 128) { n0++; continue; } const key = v & 0xfcfcfc; let k = 0; while (k < n && keys[k] !== key) k++; if (k === n) { keys[n] = key; ns[n++] = 0; } if (++ns[k] > best) { best = ns[k]; bk = v; } }
      if (best && n0 <= f * f / 2) out[j * w + i] = (bk | 0xff000000) >>> 0;
    }
    x.putImageData(im, 0, 0); return o;
  }

  // el aspecto es el de js/gente.js: { s, h, hat, long, bun, specs, beard, scarf, kind }
  const SKIN3 = [0xf8d4b4, 0xf4c8a4, 0xe8b48f, 0xc88c60, 0x9c6444, 0x6c4430], HAIR3 = [0x2c1c24, 0x4a2c20, 0x8c4c28, 0xc8642c, 0xe0ac50, 0xc4c8d0, 0xd8689c, 0x4c84bc], COAT3 = { ingeniero: 0x3c74ac, agricultor: 0x4c8c5c, artista: 0x8c58b0 }, SCARF3 = [0xf0b040, 0xf0b040, 0xe85c68, 0x54bcac];
  const tint = (c, n) => (V.tono ? V.tono(n, c) : c), dk3 = (c, d) => mx(c, V.dark || 0x1c1838, d);
  const raya = (P, w, c, k) => { if (V.pliegues) ink(P, w * k, c); };
  function cabeza(cx, cy, u, L, k) {
    const M = at2(cx, cy, u), O = { k }, skin = tint(SKIN3[L.s], 'piel'), hair = tint(HAIR3[L.h], 'pelo');
    if (L.bun) part(oval(cx + 0.42 * u, cy - 0.42 * u, 0.23 * u, 0.21 * u), hair, O);
    perfil(cx, cy, u, skin, k, { hair });
    const top = [[-0.34, -0.24], [-0.33, -0.44], [-0.12, -0.6], [0.16, -0.58], [0.4, -0.34]], low = [[0.1, -0.06], [-0.04, -0.2], [-0.18, -0.24]];
    part(shp(M(L.long ? [...top, [0.47, 0.06], [0.52, 0.5], [0.5, 0.92], [0.3, 1.02], [0.14, 0.8], [0.14, 0.3], ...low] : [...top, [0.4, 0.0], [0.24, 0.22], [0.14, 0.14], ...low])), hair, O);
    if (V.pliegues && u > 14) for (const l of [[[-0.2, -0.42], [0.04, -0.46], [0.22, -0.34]], L.long ? [[0.2, -0.2], [0.3, 0.3], [0.32, 0.8]] : [[0.0, -0.28], [0.16, -0.22], [0.26, -0.02]]]) ink(M(l), Math.max(u * 0.024, 0.6), mx(hair, 0xe8b0a8, 0.28));
    if (L.beard) { part(shp(M([[0.08, -0.08], [0.15, 0.1], [0.06, 0.34], [-0.1, 0.58], [-0.3, 0.64], [-0.41, 0.46], [-0.37, 0.31], [-0.25, 0.3], [-0.24, 0.22], [-0.12, 0.14], [-0.04, -0.02]])), hair, O); raya(M([[-0.2, 0.34], [-0.24, 0.54]]), u * 0.03 / k, dk3(hair, 0.3), k); }
    if (L.specs) { ink(M([[-0.22, -0.05], [0.08, -0.08]]), Math.max(u * 0.035, 0.8), 0x2c2438); part(oval(cx - 0.255 * u, cy - 0.03 * u, 0.085 * u, 0.095 * u), tint(0x9cdcf0, 'lente'), { k, sh: 0 }); g.lineWidth = Math.max(u * 0.03, 0.8); g.strokeStyle = hx(0x2c2438); g.stroke(oval(cx - 0.255 * u, cy - 0.03 * u, 0.085 * u, 0.095 * u)); }
    if (L.hat === 'casco') { const c = tint(0xf4c03c, 'gorro'); part(shp(M([[-0.37, -0.24], [-0.38, -0.48], [-0.16, -0.7], [0.14, -0.7], [0.4, -0.48], [0.43, -0.16]])), c, O); part(shp(M([[-0.64, -0.2], [-0.4, -0.3], [0.1, -0.26], [0.46, -0.2], [0.46, -0.11], [0.1, -0.16], [-0.3, -0.18]])), dk3(c, 0.14), { k, sh: 0 }); raya(M([[-0.14, -0.68], [-0.06, -0.48], [-0.04, -0.28]]), u * 0.05 / k, mx(c, 0xffffff, 0.45), k); }
    if (L.hat === 'boina') { const c = tint(0xb84454, 'gorro'); part(shp(M([[-0.4, -0.3], [-0.44, -0.46], [-0.2, -0.64], [0.16, -0.7], [0.52, -0.56], [0.58, -0.36], [0.3, -0.26], [-0.1, -0.3]])), c, O); part(oval(cx + 0.08 * u, cy - 0.72 * u, 0.05 * u, 0.06 * u), dk3(c, 0.2), { k, sh: 0 }); }
    if (L.hat === 'paja') { const c = tint(0xd8a858, 'gorro'); part(shp(M([[-0.3, -0.26], [-0.3, -0.56], [-0.08, -0.7], [0.18, -0.66], [0.34, -0.46], [0.36, -0.2]])), c, O); part(shp(M([[-0.32, -0.24], [-0.31, -0.37], [0.35, -0.3], [0.37, -0.17]])), tint(0xb84c4c, 'cinta'), { k, sh: 0 }); part(shp(M([[-0.92, -0.12], [-0.72, -0.24], [-0.1, -0.28], [0.44, -0.22], [0.84, -0.1], [0.5, -0.1], [-0.1, -0.15], [-0.6, -0.08]])), c, O); }
  }
  const bufanda = (P, k, c, w, O) => { part(limb(P([[2, -86.5], [9, -88 - w], [17, -84.5 + w * 0.5], [25 + 5 * w, -88 - w * 2.5]]), [3.4 * k, 3.6 * k, 3.4 * k, 1.8 * k]), dk3(c, 0.16), O); part(shp(P([[-5, -87.5], [-1, -89], [3.6, -88.6], [4.6, -86], [3.6, -83.6], [-1, -83], [-5, -84.4]])), c, O); raya(P([[-3.6, -86.4], [0, -85.6], [3.8, -86.6]]), 0.6, dk3(c, 0.36), k); };
  const mochila = (P, k, O) => { const c = tint(0xb4583c, 'mochila'), l = tint(0xd8c49c, 'lona'); part(shp(P([[3, -87], [11, -87], [15, -76], [14.5, -58], [9, -53], [3, -55]])), c, O); part(limb(P([[3, -90], [13, -89.4]]), [5 * k, 5 * k]), l, O); raya(P([[6, -84], [9, -76], [9, -60]]), 0.7, dk3(c, 0.4), k); part(shp(P([[7.5, -72, 1], [14.2, -72, 1], [14, -62, 1], [7.8, -62, 1]])), dk3(c, 0.2), { k, sh: 0 }); part(oval(P([[10, -51.5]])[0][0], P([[10, -51.5]])[0][1], 2.2 * k, 2.8 * k), l, { k, sh: 0.5 }); };
  const bombona = (P, k, O) => { const c = tint(0xe8743c, 'mochila'), m = tint(0xc4c8d4, 'lona'), h = tint(0x444c70, 'cinto'); part(shp(P([[3, -86], [8, -87], [9, -72], [8.6, -58], [3, -57]])), h, O); for (const [a, d] of [[12.6, 0.2], [9, 0]]) { part(limb(P([[a, -85], [a, -60]]), [6 * k, 6 * k]), dk3(c, d), O); part(shp(P([[a - 2, -89], [a + 2, -89], [a + 2.4, -86], [a - 2.4, -86]])), dk3(m, d), { k, sh: 0.5 }); for (const b of [-80, -66]) part(shp(P([[a - 3.1, b, 1], [a + 3.1, b, 1], [a + 3.1, b + 2, 1], [a - 3.1, b + 2, 1]])), dk3(m, d), { k, sh: 0 }); } };
  const mascara = (cx, cy, u, k) => { const M = at2(cx, cy, u), c = tint(0x3c4460, 'mascara'), q = tint(0xf08444, 'mochila'); ink(M([[-0.2, 0.2], [0.1, 0.06], [0.3, -0.02]]), Math.max(0.9, u * 0.05), c); part(shp(M([[-0.3, 0.02], [-0.5, 0.14], [-0.5, 0.3], [-0.36, 0.44], [-0.16, 0.36], [-0.14, 0.14]])), c, { k, sh: 0.5 }); part(oval(cx - 0.42 * u, cy + 0.34 * u, 0.13 * u, 0.12 * u), q, { k, sh: 0 }); };
  // lo que lleva en la mano de detrás (q: la muñeca)
  const LLEVA = {
    plano: (P, k, O, q, skin) => { const M = (l) => P(l.map(([a, b, c]) => [q[0] + a, q[1] + b, c])); part(shp(M([[0, -8, 1], [-17.4, -4, 1], [-14.8, 11.4, 1], [2.6, 7.4, 1]])), tint(0x3c78c0, 'papel'), { k, sh: 0.2 }); for (const l of [[[-2, 5.2], [-4, -2], [-8.2, -1], [-7.7, 3.1], [-12.2, 4.1]], [[-12.8, 0], [-14, -4.4]]]) ink(M(l), 0.5 * k, 0xd8ecff); const [m] = M([[0.5, -3]]); mano(m[0], m[1], 1.5 * k, dk3(skin, 0.2), 0.4, k); },
    plano2: (P, k, O, q, skin) => { const M = (l) => P(l.map(([a, b, c]) => [q[0] + a, q[1] + b, c])); part(limb(M([[-1, -5], [-1.4, 11]]), [3.4 * k, 3.4 * k]), tint(0x3c78c0, 'papel'), O); const [m] = M([[-1, 0.6]]); mano(m[0], m[1], 1.5 * k, dk3(skin, 0.2), -0.6, k); },
    bote: (P, k, O, q, skin) => { const M = (l) => P(l.map(([a, b, c]) => [q[0] + a, q[1] + b, c])), c = tint(0xc4c8d4, 'lona'); ink(M([[-4.4, 7], [-1, 1], [2.4, 7]]), 0.6 * k, dk3(c, 0.3)); part(shp(M([[-4.8, 7, 1], [2.8, 7, 1], [2.4, 16, 1], [-4.4, 16, 1]])), c, O); part(shp(M([[-4.9, 6.4, 1], [2.9, 6.4, 1], [2.8, 9, 1], [-4.8, 9, 1]])), tint(0xffc838, 'pintura'), { k, sh: 0 }); },
    maleta: (P, k, O, q) => { const M = (l) => P(l.map(([a, b, c]) => [q[0] + a, q[1] + b, c])), c = tint(0xa8683c, 'mochila'); ink(M([[-4, 4], [-3.6, 1.4], [2, 1.4], [2.4, 4]]), 0.9 * k, dk3(c, 0.4)); part(shp(M([[-9, 4, 1], [7.4, 4, 1], [7.4, 16, 1], [-9, 16, 1]])), c, O); for (const a of [-6, 3.4]) part(shp(M([[a, 4, 1], [a + 1.6, 4, 1], [a + 1.6, 16, 1], [a, 16, 1]])), dk3(c, 0.35), { k, sh: 0 }); },
  };
  // de pie. o.f: -1 mira a la derecha; o.arm / o.arm2: codo y muñeca de cada brazo; o.paso: andando
  function humano(x, y, T, L, o = {}) {
    g.save(); g.translate(x, y); if (o.f || o.ancho) g.scale((o.f || 1) * (o.ancho || 1), 1); // ancho: más robusto, para que aguante en pequeño
    const k = T / 100, P = at2(0, 0, k), h = o.head || 10.8, w = o.viento === undefined ? 1 : o.viento, O = { k }, coat = tint(COAT3[L.kind] || COAT3.ingeniero, 'abrigo'), pant = tint(0x3c4468, 'pant'), boot = tint(0x6c4434, 'bota'), skin = tint(SKIN3[L.s], 'piel'), a2 = o.arm2 || [[3.6, -70], [2, -58]], a1 = o.arm || [[-9, -69], [-17.5, -70.5]], q = o.paso ? 1 : 0;
    part(limb(P([[2, -82], ...a2]), [4.6 * k, 3.6 * k, 2.9 * k]), dk3(coat, 0.3), O); if (!o.strap) mano(P([a2[1]])[0][0] - 1 * k, P([a2[1]])[0][1] + 0.6 * k, 1.35 * k, dk3(skin, 0.25), -0.9, k);
    if (o.tank) bombona(P, k, O); else if (o.pack !== false) mochila(P, k, O);
    part(limb(P([[2.4, -54], [4.2 + q * 4, -30], [5.2 + q * 9, -4 - q * 2]]), [6.2 * k, 4 * k, 3 * k]), dk3(pant, 0.28), O); { const b = 3.4 + q * 9, c = q * -3; part(shp(P([[b - 0.2, -17 + c * 0.3], [b + 4, -17 + c * 0.3], [b + 4.1, c, 1], [b - 2.6, 0, 1], [b - 2.2, -2.2], [b + 0.2, -4]])), dk3(boot, 0.28), O); }
    part(limb(P([[-2, -54], [-3.4 - q * 5, -30], [-3 - q * 6, -2]]), [6.4 * k, 4.2 * k, 3.1 * k]), pant, O); { const b = -q * 6; part(shp(P([[-5.2 + b, -17], [-0.9 + b, -17], [-0.8 + b, 0, 1], [-8 + b, 0, 1], [-7.6 + b, -2.3], [-5 + b, -4.2]])), boot, O); raya(P([[-5.2 + b, -14.6], [-1 + b, -14.6]]), 0.7, dk3(boot, 0.4), k); }
    part(shp(P([[-3.4, -86], [3, -87], [6, -84], [5.6, -66], [8 + w * 1.5, -47 + w, 1], [0, -44], [-6.6, -47, 1], [-5, -66], [-5.6, -82]])), coat, O);
    raya(P([[-2.6, -82], [-3, -66]]), 0.7, dk3(coat, 0.36), k); raya(P([[2, -62], [3.6, -54], [4.4, -47]]), 0.8, dk3(coat, 0.36), k); raya(P([[-2.4, -62], [-3, -54], [-3.4, -46.6]]), 0.7, dk3(coat, 0.36), k);
    { const c = tint(0xf4f0d0, 'reflejo'); for (const [b, a0, a1] of [[-51.6, -6, 6.6], [-76, -5.2, 5.6]]) part(shp(P([[a0, b, 1], [a1, b, 1], [a1, b + 1.9, 1], [a0, b + 1.9, 1]])), c, { k, sh: 0 }); }
    const belt = tint(0x5c3c34, 'cinto'); part(shp(P([[-5.3, -66.6, 1], [5.8, -66.6, 1], [5.9, -64.4, 1], [-5.3, -64.4, 1]])), belt, { k, sh: 0 });
    if (L.kind === 'ingeniero') { part(shp(P([[1.4, -65.6, 1], [5.4, -65.6, 1], [5.6, -58.6, 1], [1.4, -59.4, 1]])), tint(0xa8683c, 'cinto'), { k, sh: 0.6 }); raya(P([[3, -66], [3.2, -69.6]]), 0.9, tint(0xc8ccd8, 'lente'), k); }
    if (L.kind === 'agricultor') { part(shp(P([[-5.4, -80, 1], [-1, -80, 1], [-0.6, -48, 1], [-6.2, -48, 1]])), tint(0xc4a06c, 'lona'), { k, sh: 0.6 }); raya(P([[-5.8, -58], [-1, -58]]), 0.7, dk3(tint(0xc4a06c, 'lona'), 0.35), k); }
    if (L.kind === 'artista' && V.pliegues) for (const [a, b, c] of [[-4, -56, 0xffc838], [-1.6, -52, 0x58c8d8], [1.4, -58, 0xff7c6c], [-3.6, -72, 0x74d08c], [3.6, -52, 0xffc838]]) dot(a * k, b * k, 0.9 * k, 0.9 * k, tint(c, 'pintura'));
    if (o.pack !== false || o.tank) part(limb(P([[2.2, -86], [1.4, -78], [3.8, -68]]), [1.9 * k, 1.9 * k, 1.9 * k]), dk3(tint(0xb4583c, 'mochila'), 0.15), { k, sh: 0 });
    part(limb(P([[-0.6, -84], [-0.9, -90]]), [3.6 * k, 3.4 * k]), dk3(skin, 0.3), { k, sh: 0 });
    const cy = -(88.5 + h * 0.42) * k, u = h * k, sc = tint(SCARF3[L.scarf], 'bufanda'); if (!L.long) cabeza(-1 * k, cy, u, L, k); bufanda(P, k, sc, w, O); if (L.long) cabeza(-1 * k, cy, u, L, k); if (o.mask) { mascara(-1 * k, cy, u, k); ink(P([[-4.6, -90.4], [-3, -86], [2, -84.6], [6, -87]]), 1.1 * k, tint(0x3c4460, 'mascara')); }
    if (o.lleva) LLEVA[o.lleva](P, k, O, a2[1], skin);
    part(limb(P([[-2.6, -82], ...a1]), [4.8 * k, 3.7 * k, 2.9 * k]), coat, O); raya(P([[-2.6 + (a1[0][0] + 2.6) * 0.8, -82 + (a1[0][1] + 82) * 0.72], [a1[0][0] + 0.6, a1[0][1] + 0.4]]), 0.6, dk3(coat, 0.36), k); mano(a1[1][0] * k - 1.2 * k, a1[1][1] * k - 0.2 * k, 1.4 * k, skin, o.ha === undefined ? 0.12 : o.ha, k);
    if (o.pincel) { const [x0, y0] = a1[1], M = (l) => P(l.map(([a, b, c]) => [x0 + a, y0 + b, c])); ink(M([[2, 3.4], [-6.4, -4]]), 0.9 * k, tint(0x8c5c3c, 'palo')); part(shp(M([[-5.4, -4.6], [-7, -3.2], [-10, -7.4]])), tint(typeof o.pincel === 'number' ? o.pincel : 0xffc838, 'pintura'), { k, sh: 0 }); mano((x0 - 1.2) * k, (y0 - 0.2) * k, 1.4 * k, skin, o.ha === undefined ? 0.12 : o.ha, k); }
    g.restore();
  }
  // </dibujo>

  // el primer humano, con el aspecto de la partida. q: { x, y, T, o: la postura, v: la luz }. Devuelve [lienzo, x, y] para ponerlo en la escena
  R.figure = (look, q, w, h) => {
    const x0 = Math.max(0, Math.floor(q.x - q.T * 0.38)), y0 = Math.max(0, Math.floor(q.y - q.T * 1.08)), x1 = Math.min(w, Math.ceil(q.x + q.T * 0.38)), y1 = Math.min(h, Math.ceil(q.y + q.T * 0.04));
    S0 = q.T > 300 ? 4 : 6; const [c, x] = cv((x1 - x0) * S0, (y1 - y0) * S0); g = x; g.setTransform(S0, 0, 0, S0, -x0 * S0, -y0 * S0);
    st = DET.st; V = Object.assign({}, DET.v, q.v); capa(() => humano(q.x, q.y, q.T, look, q.o || {})); return [pixelar(c, S0), x0, y0];
  };

  const DIA = { rim: [[0xfff0cc, -1, -0.3, 0.8], [0x6c74c8, 1, 0, 0.35]] };
  // el retrato de un vecino, 36 × 40, con el color de su oficio detrás
  const faces = new Map(), FONDO = { ingeniero: [0x7cb4dc, 0xa4d0ec, 0xd0e8f4], agricultor: [0x84c494, 0xacdcac, 0xd8f0c8], artista: [0xb898dc, 0xd4b4e8, 0xf0d4ec] };
  R.portrait = (look) => {
    const id = JSON.stringify(look); if (faces.has(id)) return faces.get(id); if (faces.size > 150) faces.clear();
    const [c, x] = cv(36, 40), l = FONDO[look.kind]; for (let b = 0; b < 40; b++) for (let a = 0; a < 36; a++) { const q = Math.hypot(a - 18, b - 46); x.fillStyle = hx(q > 38 ? l[0] : q > 27 ? l[1] : l[2]); x.fillRect(a, b, 1, 1); }
    const [f, a, b] = R.figure(look, { x: 18, y: 150, T: 140, v: DIA, o: { pack: false, viento: 0.6, arm: [[-6, -70], [-4, -58]] } }, 36, 40); x.drawImage(f, a, b);
    x.fillStyle = '#2a3142'; for (const q of [[0, 0, 36, 1], [0, 39, 36, 1], [0, 0, 1, 40], [35, 0, 1, 40]]) x.fillRect(...q); faces.set(id, c); return c;
  };
  // en un mural (p: un dibujo de js/style.js), de pie en (x, y), en píxeles lógicos. pose: 'mano', 'arriba' o nada; f: -1, mira a la derecha
  const POSE = { mano: { arm: [[-8, -69], [-16, -62]], ha: 0.3 }, arriba: { arm: [[-11, -84], [-17, -98]], ha: 1 } };
  R.art.person = (p, x, y, look, pose, f = 1) => {
    const [c, a, b] = R.figure(look, { x: x * R.PX, y: y * R.PX, T: 49, v: { rim: [[0xfff0cc, -1, 0, 0.3], [0x1c1440, 1, 0, 0.3]], pliegues: 0 }, o: Object.assign({ f, pack: false, viento: 0.5, head: 13.4, ancho: 1.36, arm: [[-5.6, -70], [-5, -58]] }, POSE[pose]) }, p.w, p.h), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const k = (j * c.width + i) * 4; if (d[k + 3]) p.put((b + j) * p.w + a + i, (d[k] << 16) | (d[k + 1] << 8) | d[k + 2], 1); }
  };

  // ---------- en pequeño: quien pasea por la ciudad ----------
  // La misma gente, punto a punto, porque ahí mide 23 píxeles: de perfil, sin contorno y casi sin cara, con abrigo, bufanda y botas.
  // Un dibujo mide 20 × 28 y los pies caen en (10, 28). Se pinta mirando a la derecha; la luz viene siempre de la izquierda
  const PW = 20, PH = 28, small = new Map(), COAT_S = { ingeniero: 0x4488cc, agricultor: 0x50a464, artista: 0x9c64cc }; // los abrigos, algo más vivos que en la historia
  const BASE = { ingeniero: { s: 2, h: 1, hat: 'casco', scarf: 0, kind: 'ingeniero' }, agricultor: { s: 4, h: 0, hat: 'paja', scarf: 2, kind: 'agricultor' }, artista: { s: 1, h: 3, hat: 'boina', long: true, scarf: 3, kind: 'artista' } };
  // pose: 0 a 3, los pasos; 'quieto', 'brocha' (pintando) y 'arriba' (con un brazo en alto)
  function citizen(L, pose, f) {
    const d = new Int32Array(PW * PH).fill(-1), put = (x, y, c) => { x += 10; y += PH; if (x >= 0 && x < PW && y >= 0 && y < PH) d[y * PW + x] = c; }, row = (x0, x1, y, c) => { for (let x = x0; x <= x1; x++) put(x, y, c); };
    const DK = 0x241840, sh = (c, k) => mix(c, DK, k), coat = COAT_S[L.kind], skin = SKIN3[L.s], hair = HAIR3[L.h], scarf = SCARF3[L.scarf || 0], pant = 0x505c8c, boot = 0x84523c, pale = 0xf8f4dc;
    const walk = typeof pose === 'number', up = walk && pose % 2 ? 1 : 0, Y = (y) => y - up, load = pose === 'brocha' || pose === 'arriba' ? 0 : (L.s * 7 + L.h * 3 + (L.long ? 1 : 0)) % 3 === 0;
    // una pierna: dónde está la rodilla y el pie; lift: el pie en el aire
    const leg = (hip, knee, foot, lift, k) => { const P = sh(pant, k), B = sh(boot, k); for (let y = -8 - up; y <= -4 - lift; y++) { const u = (y + 8 + up) / (4 + up - lift), x = Math.round(u < 0.5 ? hip + (knee - hip) * u * 2 : knee + (foot - knee) * (u - 0.5) * 2); row(x, x + 1, y, P); } row(foot, foot + 1, -3 - lift, B); row(foot, foot + 1, -2 - lift, B); row(foot, foot + 2, -1 - lift, sh(B, 0.2)); };
    const arm = (x0, y0, x1, y1, c, hand) => { for (let y = y0; y <= y1; y++) { const x = Math.round(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)); row(x, x + 1, Y(y), c); } row(x1, x1 + 1, Y(y1 + 1), hand); };
    const far = sh(coat, 0.34), farHand = sh(skin, 0.28);
    if (pose === 0) { arm(0, -15, 3, -12, far, farHand); leg(-1, -2, -4, 0, 0.3); leg(-1, 1, 2, 0, 0); }
    else if (pose === 1) { leg(-1, 0, -3, 1, 0.3); leg(-1, -1, -1, 0, 0); }
    else if (pose === 2) { arm(-1, -15, -4, -12, far, farHand); leg(-1, 1, 2, 0, 0.3); leg(-1, -2, -4, 0, 0); }
    else if (pose === 3) { leg(-1, -1, -1, 0, 0.3); leg(-1, 0, -3, 1, 0); }
    else { leg(0, 0, 0, 0, 0.3); leg(-2, -2, -2, 0, 0); }
    // el abrigo, con vuelo abajo
    for (let y = -16; y <= -9; y++) { const a = y > -11 ? -3 : -2, b = y > -12 ? 2 : 1; row(a, b, Y(y), coat); put(b, Y(y), sh(coat, 0.16)); }
    row(-2, 1, Y(-12), 0x5c3c34); row(-3, 2, Y(-10), pale);
    if (L.kind === 'agricultor') { for (let y = -15; y <= -9; y++) row(0, 1, Y(y), 0xc4a06c); row(0, 1, Y(-12), 0x8c6c4c); }
    if (L.kind === 'ingeniero') { row(0, 1, Y(-11), 0xa8683c); put(0, Y(-13), 0xc8ccd8); }
    if (L.kind === 'artista') { put(1, Y(-14), 0xffc838); put(-3, Y(-9), 0x58c8d8); put(1, Y(-9), 0xff7c6c); }
    // la cabeza
    const hy = -18; for (let y = -22; y <= hy; y++) row(-1, 1, Y(y), skin); put(2, Y(-20), skin); put(2, Y(-19), sh(skin, 0.12)); row(-1, 0, Y(-18), sh(skin, 0.26)); put(0, Y(-19), sh(skin, 0.14)); put(1, Y(-22), skin);
    row(-1, 1, Y(-23), hair); row(-2, 0, Y(-22), hair); row(-2, -1, Y(-21), hair); put(-2, Y(-20), hair); put(-1, Y(-20), hair); put(-2, Y(-19), hair); if (!L.hat) put(1, Y(-22), sh(hair, 0.1));
    if (L.beard) { row(0, 1, Y(-18), hair); put(1, Y(-19), hair); put(-1, Y(-19), hair); put(1, Y(-17), hair); }
    if (L.specs) { put(1, Y(-20), 0xbcecff); put(0, Y(-20), 0x2c2438); }
    if (L.hat === 'casco') { row(-1, 1, Y(-25), 0xffd860); row(-2, 2, Y(-24), 0xf4c03c); row(-2, 2, Y(-23), 0xf4c03c); row(-2, 4, Y(-22), 0xc88c28); }
    if (L.hat === 'boina') { row(-3, 0, Y(-25), 0xc85060); row(-4, 2, Y(-24), 0xb84454); row(-3, 2, Y(-23), 0x983448); }
    if (L.hat === 'paja') { row(-1, 1, Y(-26), 0xecc478); row(-2, 2, Y(-25), 0xd8a858); row(-2, 2, Y(-24), 0xb84c4c); row(-5, 5, Y(-23), 0xe4b868); }
    if (L.bun) { const y = L.hat ? -20 : -24; row(-4, -3, Y(y), hair); row(-4, -3, Y(y + 1), sh(hair, 0.16)); }
    // la bufanda, con el cabo al viento
    const t = walk ? pose : 1, k = [[-4, -17], [-5, -17], [-6, -16]].map(([x, y], i) => [x, y + ((t + i) % 4 < 2 ? 0 : -1)]);
    row(-2, 1, Y(-17), scarf); put(2, Y(-17), sh(scarf, 0.14)); row(-3, -2, Y(-16), sh(scarf, 0.18)); if (!L.long || walk) for (const [x, y] of k) put(x, Y(y), sh(scarf, 0.1)); put(-3, Y(-17), scarf);
    if (L.long) { for (let y = -20; y <= -14; y++) { row(y > -18 ? -3 : -2, y > -18 ? -2 : -1, Y(y), hair); } put(-3, Y(-13), sh(hair, 0.14)); }
    // el brazo de delante, y lo que lleva
    const sl = sh(coat, 0.2);
    if (pose === 'arriba') { row(1, 2, Y(-16), sl); row(2, 3, Y(-17), sl); row(3, 4, Y(-18), sl); row(4, 5, Y(-19), sl); row(4, 5, Y(-20), sl); row(5, 5, Y(-21), skin); row(5, 6, Y(-22), skin); }
    else if (pose === 'brocha') { row(-1, 2, Y(-15), sl); row(1, 4, Y(-14), sl); row(5, 6, Y(-14), skin); }
    else if (load && L.kind === 'agricultor') { for (const [a, b, c] of [[3, -16, 0x58b06c], [5, -17, 0x58b06c], [6, -16, 0xf08444], [4, -16, 0x3c8c54], [7, -16, 0x58b06c]]) put(a, Y(b), c); row(2, 8, Y(-15), 0xc88c50); row(2, 8, Y(-14), 0x9c6438); row(2, 8, Y(-13), 0xc88c50); row(-1, 1, Y(-15), sl); row(0, 3, Y(-14), sl); row(4, 5, Y(-13), skin); }
    else if (load && L.kind === 'ingeniero') { for (let y = -18; y <= -11; y++) row(3, 4, Y(y), y === -18 || y === -11 ? 0xd8ecff : 0x3c78c0); row(-1, 1, Y(-15), sl); row(0, 2, Y(-14), sl); row(3, 4, Y(-14), skin); }
    else if (load) { arm(-2, -15, -4, -11, sl, skin); put(-5, Y(-9), 0x6c7088); put(-3, Y(-9), 0x6c7088); row(-6, -3, Y(-8), 0xffc838); row(-6, -3, Y(-7), 0xd4d8e4); row(-6, -3, Y(-6), 0xb0b4c4); row(-5, -4, Y(-5), 0x9094a8); }
    else if (pose === 0) arm(-2, -15, -5, -12, sl, skin); else if (pose === 2) arm(-1, -15, 3, -12, sl, skin); else arm(-2, -15, -2, -11, sl, skin);
    // a dónde mira, y la luz: un filo claro a la izquierda y sombra a la derecha
    const e = new Int32Array(PW * PH).fill(-1); for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const c = d[y * PW + x], X = f < 0 ? PW - 1 - x : x; if (c >= 0) e[y * PW + X] = c; }
    const [c, x2] = cv(PW, PH), im = x2.createImageData(PW, PH), at = (x, y) => x >= 0 && x < PW && y >= 0 && y < PH && e[y * PW + x] >= 0;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { let q = e[y * PW + x]; if (q < 0) continue; if (!at(x - 1, y)) q = mix(q, 0xffecc8, 0.34); else if (!at(x + 1, y)) q = mix(q, 0x2c2058, 0.26); const i = (y * PW + x) * 4; im.data[i] = q >> 16; im.data[i + 1] = (q >> 8) & 255; im.data[i + 2] = q & 255; im.data[i + 3] = 255; }
    // un borde suave, para que se les distinga sobre la hierba y la acera
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { if (at(x, y)) continue; const l = at(x - 1, y), r = at(x + 1, y), a = at(x, y - 1), b = at(x, y + 1); if ((l || r || a || b) && !(l && r) && !(a && b)) im.data.set([0x1c, 0x14, 0x30, 150], (y * PW + x) * 4); }
    x2.putImageData(im, 0, 0); return c;
  }
  // solo de pecho para arriba, para los iconos
  R.bustSprite = (kind) => { const [c, x] = cv(12, 16); x.drawImage(R.citizenSprite(kind, 'quieto', Object.assign({}, BASE[kind], { s: 1, h: 1 })), -4, -2); return c; };
  // kind: su oficio; look: el de un vecino (js/gente.js), para que cada cual lleve su pelo y su ropa; f: -1, mira a la izquierda
  R.citizenSprite = (kind, pose, look, f = 1) => { const L = look || BASE[kind], id = [pose, f, kind, L.s, L.h, L.hat, L.long, L.bun, L.specs, L.beard ? 1 : 0, L.scarf].join(); if (!small.has(id)) { if (small.size > 900) small.clear(); small.set(id, citizen(L, pose, f)); } return small.get(id); };
})();
