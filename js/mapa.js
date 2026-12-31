// EL MAPA DE CADA PARTIDA: una semilla da siempre la misma ciudad, con sus calles, su río o su lago y sus colores.
// La semilla se guarda con la ciudad (save.city.seed). Sin ella se usa el plano dibujado, como en las partidas de antes.
// OJO: lo que se cambie aquí les cambia el mapa a las partidas que ya tienen semilla.
(function () {
  const R = (window.R = window.R || {});
  const { FreePlan, THEMES, duo, unbend } = R.planKit;

  // ---------- paisajes: cada ciudad tiene el suyo y tres más ----------
  const DUST = 'a88c50 b49c5c c0aa6c ccb87c', GRASS = '8c7c50 988858 a49462 b4a470';
  const add = (id, name, o) => { THEMES[id + '-' + name] = Object.assign({}, THEMES[id], o); };
  add('piedra', 'cerezos', { trees: ['rosa', 'rosa', 'lila', 'rosa', 'verde'] });
  add('piedra', 'otono', { trees: ['naranja', 'rojo', 'oro', 'naranja', 'rojo'], dirt: duo('9c7c5c a88866 b49472 c0a07c', 'b8a050 c4ac5c d0b86c dcc880'), grass: duo(GRASS, 'a89840 b8a84c c8b85c dccc7c'), bits: [[0x7c6450, 0xa08838], [0xc8b498, 0xf0dc90]] });
  add('piedra', 'pinar', { trees: ['pino', 'azul', 'pino', 'turq', 'pino'], dirt: duo('9c7c5c a88866 b49472 c0a07c', '4c9c7c 5cac88 6cb894 80c8a4'), grass: duo(GRASS, '348c74 44a084 5cb494 80ccac'), bits: [[0x7c6450, 0x3c8468], [0xc8b498, 0xa0e0c0]] });
  add('desierto', 'rojo', { trees: ['cactus', 'cactus', 'oro', 'cactus', 'palma'], dirt: duo('a8704c b47c56 c08862 cc9872', 'dc8c5c e49c6c ecac7c f4c094'), bits: [[0x8c5c40, 0xb86840], [0xdcb090, 0xffd8b0]] });
  add('desierto', 'oasis', { trees: ['palma', 'palma', 'turq', 'palma', 'verde'], dirt: duo('a87c50 b48858 c09464 cca474', 'd8c070 e0cc80 e8d890 f4e8ac'), grass: duo('8c7c44 988850 a4945c b4a46c', '5cac58 70bc68 88cc7c b0e09c'), bits: [[0x8c6844, 0xa8a850], [0xdcbc8c, 0xfff8cc]], lush: 0.6 });
  add('desierto', 'flor', { trees: ['cactus', 'rosa', 'cactus', 'palma', 'rosa'], dirt: duo('a87c60 b4886c c09478 cca48a', 'ecbc9c f4c8ac f8d4bc fce4d0'), bits: [[0x8c6850, 0xe88ca0], [0xdcbca8, 0xffc8d4]] });
  add('helada', 'violeta', { trees: ['pino', 'lila', 'pino', 'azul', 'lila'], dirt: duo('8c8490 988e9c a498a8 b4a8b8', 'c8c4ec d4d0f4 e2defa f4f0ff'), bits: [[0x7c7480, 0xa89cdc], [0xc0b8c4, 0xffffff]] });
  add('helada', 'abetal', { trees: ['pino', 'pino', 'turq', 'pino', 'pino'], dirt: duo('84887c 909488 9ca094 acb0a4', 'b4dccc c4e8d8 d4f2e6 ecfcf6'), bits: [[0x747868, 0x74b89c], [0xb8bcac, 0xffffff]] });
  add('helada', 'rosa', { trees: ['rosa', 'pino', 'pino', 'rosa', 'pino'], dirt: duo('90848a 9c9096 a89ca2 b8acb0', 'e8ccdc f0d8e4 f8e6ee fff4f8'), bits: [[0x80747a, 0xd49cb8], [0xc4b8bc, 0xffffff]] });
  add('costa', 'volcan', { trees: ['palma', 'turq', 'palma', 'verde', 'turq'], dirt: duo('6c6460 786e6a 847a74 948a84', '6c7084 787c90 868a9e a0a4b8'), bits: [[0x504844, 0x4c5068], [0xa89c94, 0xc4c8dc]] });
  add('costa', 'coral', { trees: ['palma', 'rosa', 'palma', 'palma', 'rosa'], dirt: duo('a48470 b08e7a bc9a86 c8a894', 'f0bca8 f8c8b4 fcd6c4 ffe8dc'), bits: [[0x846858, 0xe08c84], [0xd0b8a4, 0xfffaf4]] });
  add('costa', 'huerta', { trees: ['naranja', 'verde', 'oro', 'verde', 'palma'], dirt: duo(DUST, 'a8c868 b4d274 c2dc84 d4e8a0'), grass: duo(GRASS, '58a848 68b854 7cc864 a0dc84'), bits: [[0x846850, 0x78a048], [0xd0b890, 0xe8f8b4]] });
  add('capital', 'jardin', { trees: ['turq', 'verde', 'turq', 'rosa', 'verde'], dirt: duo('64606c 6e6a78 787484 868294', '88ccb4 98d8c0 aae4ce c4f0e0'), grass: duo('5c6c6c 667876 708480 7e928e', '3c9c70 4cac7c 64c090 90dcb0'), bits: [[0x504c58, 0x54a48c], [0x9894a4, 0xe4fff4]] });
  add('capital', 'violeta', { trees: ['lila', 'rosa', 'lila', 'azul', 'rosa'], dirt: duo('68606c 726a78 7c7484 8a8294', 'b8a4e0 c4b2ea d2c2f4 e4d8ff'), bits: [[0x544c58, 0x9070c8], [0x9c94a4, 0xf8f0ff]] });
  add('capital', 'dorada', { trees: ['oro', 'naranja', 'turq', 'oro', 'rojo'], dirt: duo('6c645c 766e66 807870 8e867e', 'e0c890 e8d29e f0deb0 f8ecc8'), bits: [[0x58504a, 0xc09848], [0xa0988c, 0xfffbe4]] });
  const SKINS = {};
  for (const k of Object.keys(THEMES)) { const id = k.split('-')[0]; (SKINS[id] = SKINS[id] || []).push(k); }

  // ---------- un mapa ----------
  const cellOf = (cells, a, b) => cells[(a + 1) * 7 + b + 1];
  // cuánta calle comparten dos barrios. Las demás no tienen que estar más cerca
  function side(cs, A, B) {
    const mx = (A.u + B.u) / 2, my = (A.v + B.v) / 2, L = Math.hypot(A.u - B.u, A.v - B.v), dx = -(A.v - B.v) / L, dy = (A.u - B.u) / L; let n = 0;
    for (let k = -3; k <= 3; k += 0.1) { const x = mx + dx * k, y = my + dy * k, e = Math.hypot(x - A.u, y - A.v); if (!cs.some((c) => c !== A && c !== B && Math.hypot(x - c.u, y - c.v) < e)) n += 0.1; }
    return n;
  }
  const STREET = 0.9; // la calle que tienen que compartir dos manzanas para estar conectadas

  // lo que dice una semilla: la traza de las calles, el rasgo del terreno y los colores
  const traits = (id, seed) => {
    const rnd = R.rng(seed), pick = (l) => l[Math.floor(rnd() * l.length)], sea = !!R.CITIES[id].sea;
    return { rnd, pick, sea, traza: pick(sea ? ['ensanche', 'casco', 'abanico'] : ['ensanche', 'espiral', 'casco', 'abanico']), rasgo: pick(sea ? ['bosque', 'llano'] : id === 'desierto' ? ['rio', 'lago', 'llano', 'lago'] : ['rio', 'lago', 'bosque', 'llano']), skin: pick(SKINS[id]) };
  };
  // el plano de una semilla, o null si con ella no sale una ciudad que cumpla lo mismo que las dibujadas
  function draw(id, seed) {
    const { rnd, pick, sea, traza, rasgo, skin } = traits(id, seed), r = (a, b) => a + rnd() * (b - a);
    // en la costa el mar está siempre delante: las calles casi no giran
    const S = sea ? 4.5 : rasgo === 'rio' ? 5 : 4.75, size = sea ? 28 : 31, mid = size / 2;
    const turn = sea ? r(-0.14, 0.14) : traza === 'ensanche' ? pick([0, Math.PI / 4]) + r(-0.05, 0.05) : r(-0.6, 0.6), twist = traza === 'espiral' ? pick([-1, 1]) * r(0.32, 0.42) : 0;
    const J = { ensanche: 0.12, espiral: 0.35, casco: sea ? 0.7 : 0.95, abanico: 0.35 }[traza], fan = traza === 'abanico' ? (sea ? r(0.03, 0.06) : r(0.07, 0.1)) * pick([-1, 1]) : 0, at = [];
    for (let a = -1; a <= 5; a++) for (let b = -1; b <= 5; b++) {
      let x = (a - 2) * S; const y = (b - 2) * S, an = turn + (twist * Math.hypot(x, y) * 0.55) / S;
      x *= 1 + fan * (b - 2);
      at.push([mid + x * Math.cos(an) - y * Math.sin(an) + r(-J, J), mid + x * Math.sin(an) + y * Math.cos(an) + r(-J, J)]);
    }
    // la plaza, en un cruce del centro
    const pa = sea ? 1 : pick([1, 2]), pb = sea ? 1 : pick([1, 2]), mean = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => cellOf(at, pa + x, pb + y)).reduce((s, c) => [s[0] + c[0] / 4, s[1] + c[1] / 4], [0, 0]);
    // sus cuatro barrios se apartan un poco, que la plaza les quita una esquina
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const c = cellOf(at, pa + x, pb + y), l = Math.hypot(c[0] - mean[0], c[1] - mean[1]); c[0] += (0.3 * (c[0] - mean[0])) / l; c[1] += (0.3 * (c[1] - mean[1])) / l; }
    const shift = Math.floor(r(0, 90));
    const P = new FreePlan({
      id, skin, size, shift, seed, bare: true, ring: 1.75, plaza: unbend(mean[0], mean[1], shift), wood: rasgo === 'bosque' ? 0.8 : 0,
      river: rasgo === 'rio' ? (pa === 1 ? 2 : 1) : undefined, lake: rasgo === 'lago' ? pick([3, 21, 27, 45]) : undefined,
      cells: at.map((c) => c.map((n) => n.toFixed(2)).join()).join(' '), lots: Array(100).fill('0,0').join(' '),
    });
    const cs = P.cells;
    // las vecinas de la cuadrícula tienen que tocarse siempre: así ningún terreno se queda suelto
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) for (const [x, y] of [[1, 0], [0, 1]]) if (a + x < 5 && b + y < 5 && side(cs, cellOf(cs, a, b), cellOf(cs, a + x, b + y)) < STREET) return null;
    // los 4 solares de cada manzana, sin pisar la acera ni a otro
    const tmp = {}, good = (x, y, c) => {
      for (let i = 0; i <= 3; i++) for (const [u, v] of [[x + i / 3, y], [x + i / 3, y + 1], [x, y + i / 3], [x + 1, y + i / 3]]) { P.look(u, v, cs, tmp); if (tmp.c !== c || tmp.d < 0.17 || (tmp.ring && tmp.r < P.ringR)) return false; }
      return true;
    };
    for (const c of cs) {
      if (!c.real) continue;
      const [cu, cv] = unbend(c.u, c.v, shift), spots = []; let L = null;
      for (let du = -1.5; du <= 1.5; du += 0.25) for (let dv = -1.5; dv <= 1.5; dv += 0.25) spots.push([Math.hypot(du, dv) + rnd() * 0.3, cu + du, cv + dv]);
      spots.sort((p, q) => p[0] - q[0]);
      // primero en cuadro; si no caben, con una fila o una columna corrida
      for (const [h, w] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) {
        for (const [, x, y] of spots) { const l = [[x - 1.04 - h, y - 1.04 - w], [x + 0.04 - h, y - 1.04 + w], [x - 1.04 + h, y + 0.04 - w], [x + 0.04 + h, y + 0.04 + w]]; if (l.every(([u, v]) => good(u, v, c))) { L = l; break; } }
        if (L) break;
      }
      if (!L) return null;
      // y se separan un poco, cada uno a su aire
      for (let k = 0; k < 26; k++) {
        const i = Math.floor(rnd() * 4), n = [L[i][0] + (i % 2 ? 1 : -1) * r(-0.05, 0.4), L[i][1] + (i > 1 ? 1 : -1) * r(-0.05, 0.4)];
        const far = L.every((q, j) => j === i || Math.max(Math.abs(q[0] - n[0]), Math.abs(q[1] - n[1])) >= 1.06), row = (i % 2 ? n[0] - L[i - 1][0] : L[i + 1][0] - n[0]) > 0.3 && (i > 1 ? n[1] - L[i - 2][1] : L[i + 2][1] - n[1]) > 0.3;
        if (far && row && good(n[0], n[1], c)) L[i] = n;
      }
      L.forEach((q, i) => { P.lots[(c.a * 5 + c.b) * 4 + i] = q; });
    }
    P.traza = traza; P.rasgo = rasgo;
    return P;
  }

  // el mapa de una ciudad, para dibujarlo: con su costa y sus árboles
  R.seedPlan = (id, seed) => { const P = draw(id, seed); if (!P) return null; if (R.CITIES[id].sea) P.coast(); P.trees = P.plant(); return P; };
  // qué manzanas se tocan: las que comparten bastante calle. El río no separa, porque cada calle que llega a él lo cruza por un puente
  R.seedNear = (id, seed) => {
    const P = draw(id, seed); if (!P) return null;
    const cs = P.cells, l = Array.from({ length: 25 }, () => []), join = (a, b, x, y) => { l[a * 5 + b].push(x * 5 + y); l[x * 5 + y].push(a * 5 + b); };
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) {
      if (a < 4) join(a, b, a + 1, b); if (b < 4) join(a, b, a, b + 1);
      if (a < 4 && a !== P.river) for (const d of [-1, 1]) if (b + d >= 0 && b + d < 5 && side(cs, cellOf(cs, a, b), cellOf(cs, a + 1, b + d)) >= STREET) join(a, b, a + 1, b + d);
    }
    return l;
  };
  // una semilla que sirve, al azar. Si no saliera ninguna (casi imposible), 0: el plano dibujado
  // Primero se elige la traza: si no, saldrían casi siempre las que caben mejor
  R.newSeed = (id) => {
    const any = () => 1 + Math.floor(Math.random() * 2147483646), want = traits(id, any()).traza;
    for (let i = 0; i < 2000; i++) { const seed = any(); if ((i > 1200 || traits(id, seed).traza === want) && draw(id, seed)) return seed; }
    return 0;
  };
  // en palabras: { traza, rasgo, skin }
  R.mapTraits = (id, seed) => { if (!seed) return { traza: '', rasgo: R.CITIES[id].sea ? 'mar' : 'llano', skin: id }; const { traza, rasgo, skin } = traits(id, seed); return { traza, rasgo: R.CITIES[id].sea && rasgo === 'llano' ? 'mar' : rasgo, skin }; };
})();
