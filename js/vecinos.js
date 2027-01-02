// LOS VECINOS, tal como se ven en el juego: paseando, en su retrato, en los murales y en los iconos.
// Van con el estilo del robot: cabeza grande, ojos que se ven de lejos, contorno propio y luz por arriba a la izquierda.
// El estilo alto y sin cara es solo para la historia (js/figura.js). Los dos usan el mismo aspecto, el de js/gente.js.
(function () {
  const R = (window.R = window.R || {});
  const { Px, mix } = R.art, K = R.PX, INK = 0x2a3142;
  const SKIN = [0xfcdcc0, 0xf8ccac, 0xecb890, 0xcc9064, 0xa06c48, 0x7c5038], HAIR = [0x3c2c3c, 0x6c4430, 0xa45c34, 0xd87434, 0xf0c058, 0xc8d0dc, 0xec80b4, 0x5c9cdc], COAT = { ingeniero: 0x4c98e4, agricultor: 0x58b468, artista: 0xb474e4 }, SCARF = [0, 0xffc848, 0xf46874, 0x54ccbc, 0xa47cec, 0xf4f0e4];
  const COATS = [0x4c98e4, 0x58b468, 0xb474e4, 0xf06c6c, 0xf49c44, 0x44c0c4, 0xf088b8, 0x6c7890]; // los que se pueden elegir (js/gente.js); los tres primeros son los de cada oficio
  R.TINTS = { s: SKIN, h: HAIR, scarf: SCARF, coat: COATS };
  const dark = (c, k) => mix(c, 0x281c48, k), pale = (c, k) => mix(c, 0xffffff, k), ramp = (c) => [dark(c, 0.34), dark(c, 0.14), c, pale(c, 0.22), pale(c, 0.46)];
  const SIZE = 0.73; // lo que miden paseando, junto a los edificios y el robot
  const W = 24, H = 25, OX = 12, OY = 23.5; // lo que mide el dibujo y dónde caen los pies, en píxeles lógicos
  const BASE = { ingeniero: { s: 1, h: 1, hat: 'casco', kind: 'ingeniero' }, agricultor: { s: 3, h: 0, hat: 'paja', scarf: 2, kind: 'agricultor' }, artista: { s: 0, h: 3, hat: 'boina', long: true, kind: 'artista' } };

  // lo que hace falta para dibujar piezas redondeadas en p, a escala S
  function kit(p, S) {
    const e = 1 / K / S;
    const at = (x0, y0, x1, y1, on, col, al) => p.draw(x0 * S, y0 * S, x1 * S, y1 * S, on && ((x, y) => on(x / S, y / S)), typeof col === 'function' ? (x, y) => col(x / S, y / S) : col, al);
    const rr = (x, y, w, h, r) => (a, b) => { const dx = Math.max(x + r - a, a - x - w + r, 0), dy = Math.max(y + r - b, b - y - h + r, 0); return a >= x && a < x + w && b >= y && b < y + h && Math.hypot(dx, dy) <= r; };
    const el = (x, y, a, b) => (u, v) => ((u - x) / a) ** 2 + ((v - y) / b) ** 2 <= 1;
    // una pieza con volumen, como las del robot: borde, canto de luz y sombra
    const part = (x, y, w, h, on, C, edge = true) => {
      const n = C.length, line = mix(C[0], INK, 0.62);
      if (edge) at(x - 1, y - 1, x + w + 1, y + h + 1, (a, b) => on(a, b) || on(a - e, b) || on(a + e, b) || on(a, b - e) || on(a, b + e), line);
      at(x, y, x + w, y + h, on, (a, b) => (!on(a, b - e) || !on(a - e, b) ? C[n - 1] : !on(a, b + e) || !on(a + e, b) ? C[0] : C[Math.max(1, Math.min(n - 2, Math.floor((0.92 - ((a - x) / w) * 0.34 - ((b - y) / h) * 0.4) * n)))]));
    };
    const box = (x, y, w, h, r, C, g) => part(x, y, w, h, rr(x, y, w, h, r), C, g), ball = (x, y, a, b, C, g) => part(x - a, y - b, 2 * a, 2 * b, el(x, y, a, b), C, g);
    const rect = (x, y, w, h, c, al) => p.rect(x * S, y * S, Math.max(w * S, 1 / K), Math.max(h * S, 1 / K), c, al);
    return { at, rr, el, part, box, ball, rect };
  }
  // pose: 0 a 3, los pasos; 'quieto', 'brocha' (pintando), 'arriba' (un brazo en alto) y 'mano' (dándosela a alguien).
  // f: hacia dónde mira, -1, 0 o 1. S: escala del dibujo; el contorno mide siempre un píxel
  function draw(L, pose, f, S) {
    const p = new Px(W * S, H * S, OX * S, OY * S), e = 1 / K / S, walk = typeof pose === 'number', bob = walk && pose % 2 ? -0.5 : 0, side = f || 1;
    const { at, rr, el, part, box, ball, rect } = kit(p, S);
    const skin = ramp(SKIN[L.s]), hair = ramp(HAIR[L.h]), coat = ramp(L.coat === undefined ? COAT[L.kind] : COATS[L.coat]), wear = L.wear || L.kind, veil = L.hat === 'panuelo', bald = L.cut === 'calvo', curly = L.cut === 'rizo' && !veil, VEIL = ramp(0x5cb8c8), pant = ramp(0x4c5c94), shoe = ramp(0x8c5840);
    const face = f * 0.9, y0 = bob;

    // ---------- lo que queda detrás ----------
    if (veil) { box(-5.1 - f * 0.2, -18.5 + y0, 10.2, 11.6, 4.4, VEIL.slice(0, 4)); }
    if (curly) for (const [a, b, r] of L.hat ? [[-4.6, -12.6, 2.6], [4.6, -12.6, 2.6], [-4.2, -10.4, 2], [4.2, -10.4, 2]] : [[-4.6, -12, 2.5], [4.6, -12, 2.5], [-5, -14.8, 2.7], [5, -14.8, 2.7], [-3.4, -17.6, 2.7], [3.4, -17.6, 2.7], [0, -18.5, 2.7]]) ball(a - f * 0.5, b + y0, r, r * 0.95, hair.slice(0, 4));
    if (L.long && !veil) box(-5.2 - f * 0.5, -15.6 + y0, 10.4, 9.4, 3, hair.slice(0, 4));
    if (L.bun && !veil) ball(L.hat ? -f * 4.6 || 4.4 : -f * 1.6, (L.hat ? -10.4 : -19) + y0, 2, 1.9, hair);
    // ---------- piernas ----------
    const legs = { 0: [[-2.9, 0], [2.9, 0]], 1: [[-1.5, 1], [1.5, 0]], 2: [[2.9, 0], [-2.9, 0]], 3: [[-1.5, 0], [1.5, 1]] }[walk ? pose : 'x'] || [[-1.7, 0], [1.7, 0]];
    for (const [x, up] of legs) { const s = walk ? x * 0.62 : x; part(Math.min(s, x) - 1.2, -4.6 - up + y0, Math.abs(x - s) + 2.4, 4 - y0, (a, b) => { const k = Math.max(0, Math.min(1, (b + 4.6 + up - y0) / 4)); return Math.abs(a - (s + (x - s) * k)) < 1.1 && b >= -4.6 - up + y0 && b < -0.8 - up; }, pant); box(x - 1.3 + f * 0.35, -1.5 - up, 2.8, 1.5, 0.6, shoe); }
    // ---------- brazos ----------
    const arm = (x, y, w, h, hx, hy) => { box(x, y + y0, w, h, 0.9, coat); ball(hx, hy + y0, 1.05, 1.05, skin); };
    const load = !L.own && (walk || pose === 'quieto') ? (L.s * 7 + L.h * 3 + (L.long ? 1 : 0)) % 3 === 0 : false, box1 = load && L.kind === 'agricultor', sw = walk ? [1, 0, -1, 0][pose] : 0;
    let UP = null; // el brazo en alto va por delante de la cabeza
    for (const s of [-1, 1]) {
      if (box1) continue; const mine = s === side;
      if (mine && pose === 'arriba') { UP = () => { part(Math.min(s * 3, s * 7.6), -14.4 + y0, 4.6, 7.2, (a, b) => { const k = (b + 14.2 - y0) / 6.6; return k >= 0 && k <= 1 && Math.abs(a - s * (6.9 - 3.3 * k)) < 1; }, coat); ball(s * 7.1, -14.6 + y0, 1.15, 1.15, skin); }; continue; }
      if (mine && (pose === 'brocha' || pose === 'mano')) { arm(Math.min(s * 3, s * 6.6), -8.6, 3.6, 1.8, s * 7.2, -7.7); continue; }
      const q = s * sw * 0.9; arm(s * 4.2 - 0.9 + q * 0.5, -8.9, 1.8, 4.1 - Math.abs(q) * 0.4, s * 4.3 + q, -4.5 - Math.abs(q) * 0.5);
    }
    // ---------- cuerpo ----------
    const body = rr(-3.7, -9.6 + y0, 7.4, 6, 1.7); part(-3.7, -9.6 + y0, 7.4, 6, body, coat); const on = (x, y, w, h, c) => at(x, y + y0, x + w, y + h + y0, (a, b) => body(a, b) && a >= x && a < x + w && b >= y + y0 && b < y + h + y0, c);
    if (wear === 'ingeniero') { on(-2.9, -9.6, 1.4, 6, 0xffa83c); on(1.5, -9.6, 1.4, 6, 0xffa83c); on(-3.7, -6.6, 7.4, 1, 0xfff4c0); } // chaleco de obra
    if (wear === 'agricultor') { on(-2.4, -7.6, 4.8, 4, 0x5474b8); on(-2.4, -7.6, 4.8, 0.5, 0x84a0dc); on(-2.4, -9.6, 1, 2, 0x5474b8); on(1.4, -9.6, 1, 2, 0x5474b8); on(-0.9, -6.3, 1.8, 1.3, 0x40588c); } // peto
    if (wear === 'artista') { on(-2.4, -7.9, 4.8, 4.3, 0xfcf0dc); on(-1.7, -6.9, 1, 1, 0xf46874); on(0.4, -6.1, 1, 1, 0x48b8e8); on(-0.8, -5.2, 1, 1, 0xffc848); } // delantal con manchas
    if (wear === 'liso') { on(-0.25, -9.6, 0.5, 6, coat[0]); for (const b of [-8.2, -6.6, -5]) on(0.6, b, 0.6, 0.6, 0xfff4d8); on(-3.7, -4.4, 7.4, 0.8, coat[1]); } // abrigo con botones
    if (L.scarf) { box(-3.5, -10.3 + y0, 7, 1.9, 0.9, ramp(SCARF[L.scarf])); box(-side * 2.6 - 0.8, -8.9 + y0, 1.6, 2.8, 0.5, ramp(SCARF[L.scarf])); }
    // ---------- cabeza ----------
    if (!L.long && !veil && !curly) for (const s of [-1, 1]) if (s !== f) ball(s * 4.6, -12.7 + y0, 0.9, 1.1, skin);
    const hx = -4.6, hy = -18 + y0, head = rr(hx, hy, 9.2, 8.8, 3.9); part(hx, hy, 9.2, 8.8, head, skin);
    if (curly && !L.hat) at(hx - 1, hy - 1, hx + 10.2, hy + 6, (a, b) => !head(a, b) && (head(a - e, b) || head(a + e, b) || head(a, b + e)), hair[1]); // el rizo sigue sin corte hasta la frente
    if (!L.hat && !L.bun && !L.long && !L.cut) { const q = L.h % 2 ? 1 : -1; for (const [a, r] of [[0.3, 1.3], [1.9, 1]]) ball(q * a - f * 0.8, hy + 0.5, r, r * 0.9, hair.slice(0, 4)); } // mechones
    // pelo: el flequillo cae hacia un lado, y por detrás baja más
    const fringe = (a) => hy + 2.7 + (L.h % 2 ? 0.5 * Math.cos(a * 1.1) : a * f * -0.12 + 0.35 * Math.abs(a)) + (Math.abs(a - face) > 3.5 ? (L.beard ? 1 : L.long ? 6 : 2.7) : 0) + (f && a * f < -2.6 && !L.beard ? 1.6 : 0);
    if (bald && !L.hat) at(hx, hy, hx + 9.2, hy + 4, (a, b) => head(a, b) && ((a + 1.6) / 1.7) ** 2 + ((b - hy - 1.5) / 0.7) ** 2 < 1, skin[4]);
    else if (veil) { const open = el(face, hy + 5.5, 3.7, 3.6); at(hx, hy, hx + 9.2, hy + 9, (a, b) => head(a, b) && !open(a, b), (a, b) => (open(a, b - 1.01 * e) || open(a - 1.01 * e, b) || open(a + 1.01 * e, b) ? VEIL[1] : b < hy + 1.5 ? VEIL[3] : !head(a + e, b) ? VEIL[0] : VEIL[2])); }
    else if (!bald) { at(hx, hy, hx + 9.2, hy + 9, (a, b) => head(a, b) && b < fringe(a) + e * 1.01, mix(skin[0], hair[0], 0.45)); at(hx, hy, hx + 9.2, hy + 9, (a, b) => head(a, b) && b < fringe(a), (a, b) => (curly && !L.hat ? hair[b < hy + 1.6 && Math.abs(a) < 2 ? 3 : 2] : !head(a, b - e) || !head(a - e, b) ? hair[3] : b < hy + 1.9 && b > hy + 1.1 && a < face + 1 && a > face - 2.6 ? hair[4] : !head(a + e, b) ? hair[0] : hair[2])); }
    // ---------- cara ----------
    if (L.beard) { const B = ramp(dark(HAIR[L.h], 0.22)), cut = (a) => hy + 6.5 - (Math.abs(a - face) < 1.2 ? 0 : 0.3); // solo la barbilla: con las mejillas tapadas parecía una capucha
      at(hx, hy + 4, hx + 9.2, hy + 9, (a, b) => head(a, b) && b > cut(a) && Math.abs(a - face) < 3.4, (a, b) => (!head(a, b + e) || !head(a + e, b) ? B[0] : b < cut(a) + 0.6 ? B[3] : B[2])); }
    for (const s of [-1, 1]) {
      const x = face + s * (L.specs ? 2.1 : 2); if (L.specs) at(x - 2, hy + 3, x + 2, hy + 7, (a, b) => Math.hypot(a - x, b - hy - 5) < 1.85, (a, b) => (Math.hypot(a - x, b - hy - 5) > 1.85 - 1.3 * e ? 0x3c4c78 : 0xf4fbff));
      rect(x - 0.5, hy + 4.3, 1, 1.5, 0x2c2440); if (!L.specs) rect(x - 0.5, hy + 4.3, 0.5, 0.5, 0xffffff);
      rect(x + s * 0.9 - 0.5, hy + 6 - (L.beard ? 0.1 : 0), 1, 0.5, mix(SKIN[L.s], 0xf0584c, 0.38));
      
    }
    if (L.specs) rect(face - 0.4, hy + 4.7, 0.8, 0.5, 0x3c4c78);
    rect(face - 0.75, hy + 6.9, 1.5, 0.5, L.beard ? 0xf8d0c0 : 0x9c4448); if (!L.beard) { rect(face - 1.1, hy + 6.4, 0.5, 0.5, 0x9c4448); rect(face + 0.6, hy + 6.4, 0.5, 0.5, 0x9c4448); }
    // ---------- gorro ----------
    if (L.hat === 'casco') { const C = ramp(0xffc83c); part(-5, hy - 1.4, 10, 4.4, (a, b) => el(0, hy + 3, 5, 4.4)(a, b) && b < hy + 2.6, C); box(-0.8 + f * 0.6, hy - 1.7, 1.6, 4, 0.7, C, false); box(-5.7 + f * 0.7, hy + 2.1, 11.4, 1.3, 0.6, C); }
    if (L.hat === 'paja') { const C = ramp(0xf0cc78); box(-3.5, hy - 1.7, 7, 4, 1.7, C); rect(-3.5, hy + 0.8, 7, 1, 0xd8584c); box(-6.9, hy + 1.7, 13.8, 1.5, 0.75, C); }
    if (L.hat === 'boina') { const C = ramp(0xe0505c); rect(-0.4 - f, hy - 1.9, 0.8, 1, 0x7c2c3c); ball(-f * 0.9 - (f ? 0 : 0.5), hy + 0.9, 5.3, 2.3, C); }
    if (L.hat === 'lana') { const C = ramp(0xf07c5c); ball(0, hy - 1.6, 1.5, 1.4, ramp(0xfff0d8)); part(-4.9, hy - 1, 9.8, 4.4, (a, b) => el(0, hy + 3.2, 4.9, 4.2)(a, b) && b < hy + 2.4, C); box(-5.2, hy + 1.4, 10.4, 2, 0.8, ramp(0xfff0d8)); for (let a = -4; a <= 4; a += 2) rect(a - 0.25, hy + 1.8, 0.5, 1.2, 0xe0c8a8); }
    if (L.hat === 'gorra') { const C = ramp(0x4c74d8), q = f || 1; part(-4.9, hy - 0.8, 9.8, 4.4, (a, b) => el(0, hy + 3.2, 4.9, 4)(a, b) && b < hy + 2.6, C); ball(0, hy - 0.7, 0.6, 0.5, ramp(0xfff0d8), false); rect(-0.9 + q * 0.6, hy + 0.4, 1.8, 1.4, 0xfff0d8); box(q > 0 ? -1.4 : -6.6, hy + 2, 8, 1.3, 0.6, C.slice(0, 4)); }
    if (UP) UP();
    // ---------- lo que lleva ----------
    if (box1) { const C = ramp(0xc88c50); for (const [x, c] of [[-2.2, 0x58b85c], [-0.2, 0xf48c44], [1.9, 0x58b85c]]) ball(x, -7.9 + y0, 1.3, 1.3, ramp(c)); box(-4, -7.3 + y0, 8, 3, 0.5, C); rect(-3.4, -5.9 + y0, 6.8, 0.5, C[0]); for (const s of [-1, 1]) ball(s * 4, -6 + y0, 1.05, 1.05, skin); }
    if (load && L.kind === 'ingeniero') { const x = side * 4.3 + side * sw * 0.9; box(x - 0.9, -7.6 + y0, 1.8, 5.6, 0.5, ramp(0x4c8cdc)); rect(x - 0.9, -7.4 + y0, 1.8, 0.5, 0xffffff); ball(x, -4.5 + y0, 1.05, 1.05, skin); }
    if (load && L.kind === 'artista') { const x = side * 4.6 + side * sw * 0.9; box(x - 1.5, -3.9 + y0, 3, 2.8, 0.5, ramp(0xc0c8d8)); rect(x - 1.5, -3.9 + y0, 3, 0.8, 0xffc848); ball(x, -4.6 + y0, 1, 1, skin); }
    return p;
  }
  // los robots vecinos de la Capital: más pequeños que el robot, con una sola antena y patas
  function machine(pose, f, S) {
    const p = new Px(W * S, H * S, OX * S, OY * S), { at, rr, box, ball, rect } = kit(p, S), walk = typeof pose === 'number', y0 = walk && pose % 2 ? -0.5 : 0, step = walk ? [1, 0, -1, 0][pose] : 0;
    const M = [0x7c98bc, 0xa4bed8, 0xc8dcec, 0xe4f0f8, 0xffffff], O = [0xc05c3c, 0xe07848, 0xf49458, 0xfcb070, 0xffd0a0], T = [0x3c4860, 0x54647e, 0x7488a4, 0xa0b4cc], SCR = [0x1c4468, 0x285c84, 0x3c7ca4, 0x3c7ca4];
    for (const s of [-1, 1]) { const up = walk && pose % 2 && (pose === 1) === (s > 0) ? 1 : 0; box(s * 2.3 - 1 + step * s * 0.7, -4 - up, 2, 2.8, 0.5, T); box(s * 2.3 - 1.6 + step * s * 0.7 + f * 0.3, -1.8 - up, 3.2, 1.8, 0.7, T); }
    for (const s of [-1, 1]) { if (pose === 'arriba' && s === (f || 1)) { box(s * 5.6 - 0.9, -12.6, 1.8, 5, 0.9, M); ball(s * 5.6, -13, 1.2, 1.2, [0xc88c2c, 0xf0b440, 0xfcd060, 0xffeca4]); } else { box(s * 4.6 - 0.9, -8.4 + y0, 1.8, 3.4, 0.9, M); ball(s * 4.7 + s * step * 0.5, -4.6 + y0, 1.1, 1.1, [0xc88c2c, 0xf0b440, 0xfcd060, 0xffeca4]); } }
    box(-3.8, -9 + y0, 7.6, 5.6, 1.4, O); box(-1.6, -7.6 + y0, 3.2, 2.2, 0.6, [0xc88c2c, 0xf0b440, 0xfcd060, 0xffeca4]);
    box(-0.5, -18.4 + y0, 1, 2.6, 0.3, T, false); ball(0, -18.6 + y0, 1.2, 1.2, [0xb83430, 0xe84c40, 0xff6a58, 0xffb0a0]);
    box(-5, -16.4 + y0, 10, 7.6, 2.2, M); box(-3.9, -15 + y0, 7.8, 4.9, 1.5, SCR);
    for (const s of [-1, 1]) { const x = s * 1.9 + f * 0.7; at(x - 1, -14.3 + y0, x + 1, -11.5 + y0, rr(x - 0.9, -14.2 + y0, 1.8, 2.6, 0.6), 0x7cf0ff); rect(x - 0.5, -13.8 + y0, 0.5, 0.5, 0xffffff); }
    rect(f * 0.7 - 0.75, -11.1 + y0, 1.5, 0.5, 0x7cf0ff);
    return p;
  }
  const look0 = (kind, look) => (kind === 'maquina' ? { kind } : look || BASE[kind]), key = (L) => [L.kind, L.s, L.h, L.hat, L.long ? 1 : 0, L.bun ? 1 : 0, L.specs ? 1 : 0, L.beard ? 1 : 0, L.scarf || 0, L.own ? [L.cut || '', L.wear, L.coat] : ''].join('.');
  const made = new Map();
  R.neighbour = (kind, pose, look, f = 1, S = 1) => { const L = look0(kind, look), id = [key(L), pose, f, S].join(); if (!made.has(id)) { if (made.size > 1200) made.clear(); made.set(id, (kind === 'maquina' ? machine(pose, f, S) : draw(L, pose, f, S)).canvas()); } return made.get(id); };
  R.NEIGHBOUR = { W, H, OX, OY };
  // de pie en (x, y), con los píxeles enteros: a cada zoom se dibuja a su medida, para que la cara no se deforme
  R.stand = (ctx, x, y, kind, pose, look, f = 1, size = SIZE) => {
    const m = ctx.getTransform(), z = (m.a / K) * size, n = Math.max(1, Math.round(z)), S = Math.max(0.5, Math.round((z / n) * 10) / 10), q = S * K * n, X = Math.round(m.a * x + m.e - OX * q), Y = Math.round(m.d * y + m.f - OY * q);
    if (X > ctx.canvas.width || Y > ctx.canvas.height || X + W * q < 0 || Y + H * q < 0) return; // fuera de la pantalla
    const img = R.neighbour(kind, pose, look, f, S);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(img, X, Y, img.width * n, img.height * n); ctx.restore();
  };

  // ---------- retratos, iconos y murales ----------
  const faces = new Map(), BACK = { ingeniero: [0x94c8ec, 0xbce0f4, 0xe0f2fa], agricultor: [0x98d09c, 0xbce4b4, 0xe0f4d0], artista: [0xccaeec, 0xe2c8f4, 0xf6e2f4] };
  // 36 × 40, con el color de su oficio detrás
  R.portrait = (look) => {
    const id = key(look); if (faces.has(id)) return faces.get(id); if (faces.size > 150) faces.clear();
    const c = document.createElement('canvas'), x = c.getContext('2d'), l = BACK[look.kind].map((q) => '#' + q.toString(16).padStart(6, '0')), S = 1.45; c.width = 36; c.height = 40;
    for (let b = 0; b < 40; b++) for (let a = 0; a < 36; a++) { const q = Math.hypot(a - 18, b - 44); x.fillStyle = l[q > 36 ? 0 : q > 25 ? 1 : 2]; x.fillRect(a, b, 1, 1); }
    x.drawImage(R.neighbour(look.kind, 'retrato', look, 0, S), Math.round(18 - OX * S * K), Math.round(64 - OY * S * K)); x.fillStyle = '#2a3142'; for (const q of [[0, 0, 36, 1], [0, 39, 36, 1], [0, 0, 1, 40], [35, 0, 1, 40]]) x.fillRect(...q);
    faces.set(id, c); return c;
  };
  // la cabeza, para los iconos
  R.headSprite = (kind) => { if (kind === 'maquina') { const c = document.createElement('canvas'); c.width = 24; c.height = 24; c.getContext('2d').drawImage(R.neighbour(kind, 'quieto', null, 0), 12 - OX * K, 3 - (OY - 20) * K); return c; } const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 24; c.height = 24; x.drawImage(R.neighbour(kind, 'retrato', Object.assign({}, BASE[kind], { s: 1, h: 1, long: false }), 0), 12 - OX * K, 24 - (OY - 8.5) * K); return c; };
  // en un mural (p: un dibujo de js/style.js), de pie en (x, y)
  R.art.person = (p, x, y, look, pose = 'quieto', f = -1, S = 1.12) => { const q = draw(look, pose, f, S), a0 = Math.round((x - OX * S) * K), b0 = Math.round((y - OY * S) * K); for (let b = 0; b < q.h; b++) for (let a = 0; a < q.w; a++) { const i = (b * q.w + a) * 4, X = a + a0, Y = b + b0; if (q.d[i + 3] && X >= 0 && X < p.w && Y >= 0 && Y < p.h) p.put(Y * p.w + X, (q.d[i] << 16) | (q.d[i + 1] << 8) | q.d[i + 2], 1); } };
})();
