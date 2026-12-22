// Fase 3: CIUDAD.
// Cuadrícula isométrica donde se construye. La ciudad avanza un turno al acabar cada
// lluvia (sin esperas de tiempo real): los huertos producen, las plantas convierten gas
// en atmósfera y llegan humanos si hay casa, agua y aire.
(function () {
  const R = (window.R = window.R || {});

  const N = 6;               // casillas por lado
  const TW = 28, TH = 14;    // tamaño de una casilla en píxeles lógicos
  const SW = 28, SH = 40;    // tamaño de los sprites de edificio
  const HOUSE = 4;           // humanos por vivienda
  const WATER = 2;           // agua que gasta cada humano al llegar
  const BREATHABLE = 50;     // con esta atmósfera ya no hace falta oxígeno
  const PLANT_BASE = 1, GAS_PER = 2, PLANT_GAS = 6; // +1% siempre y +1% más por cada 2 gas
  // desgaste que avería un edificio en una misma lluvia: 2 medianos, o 1 mediano y 30 pequeños
  const WEAR_MAX = 60, WEAR = { 1: 1, 2: 30 };
  const RUIN_MIN = 4;        // con menos edificios nada se destruye del todo

  const OK = 'ok', BROKEN = 'averiado', RUIN = 'destruido';

  // cada ciudad tiene su atmósfera, sus edificios y su lluvia; el almacén viaja con el robot
  R.CITIES = {
    piedra: {
      name: 'Ciudad de piedra', short: 'Piedra', next: 'desierto', meteors: [['rock', 50], ['metal', 25], ['ice', 15], ['gas', 10]],
      tile: [70, 68, 76], side: ['#1f1a18', '#2b2522'],
      ending: 'Los humanos han vuelto a encender las ventanas. Uno de ellos ha pintado un sol en la chapa del robot.',
    },
    desierto: {
      name: 'Ciudad del desierto', short: 'Desierto', after: 'piedra', wind: true, extra: { vivienda: { vidrio: 3 } }, meteors: [['sand', 35], ['rock', 25], ['metal', 20], ['ice', 10], ['gas', 10]],
      tile: [150, 116, 72], side: ['#5e4226', '#7a5833'],
      ending: 'Bajo las cúpulas hay sombra, agua y música. Los humanos han dibujado olas en la arena: dicen que echan de menos el mar.',
    },
  };
  R.cityVisited = (save, id) => save.at === id || !!(save.cities && save.cities[id]);
  R.BUILDINGS = {
    planta: { name: 'Planta de atmósfera', short: 'Planta', cost: { bloque: 3, acero: 3 }, desc: `Cada lluvia da +${PLANT_BASE}% de atmósfera, y +1% más por cada ${GAS_PER} gas (gasta hasta ${PLANT_GAS}).` },
    vivienda: { name: 'Vivienda', short: 'Vivienda', cost: { bloque: 4, acero: 1 }, desc: `Casa para ${HOUSE} humanos.` },
    huerto: { name: 'Huerto', short: 'Huerto', cost: { bloque: 2, aguaL: 4 }, desc: 'Cada lluvia da 2 agua y 1 oxígeno. Los agricultores lo mejoran.' },
    cupula: { name: 'Cúpula de cristal', short: 'Cúpula', needs: 'desierto', cost: { vidrio: 6, acero: 2 }, desc: 'Protege de los meteoritos las 8 casillas de alrededor. Ella sí se puede romper.' },
    mural: { name: 'Mural', short: 'Mural', cost: { bloque: 3, niquel: 4 }, desc: 'Atrae a un humano más por lluvia.' },
  };
  R.HUMANS = {
    ingeniero: { name: 'Ingenieros', one: 'ingeniero', color: '#f2c14e', desc: 'las máquinas del taller van un 5% más rápido por cada uno' },
    agricultor: { name: 'Agricultores', one: 'agricultor', color: '#3ddc84', desc: '+1 agua por lluvia cada uno (hasta 2 por huerto)' },
    artista: { name: 'Artistas', one: 'artista', color: '#ff7ab8', desc: 'cada uno pinta una vivienda' },
  };

  // ---------- modelo ----------
  class City {
    constructor(save) {
      this.save = save;
      if (!R.CITIES[save.at]) save.at = 'piedra';
      if (!save.cities || typeof save.cities !== 'object') save.cities = {};
      const d = save.city && typeof save.city === 'object' ? save.city : (save.city = {});
      if (!Array.isArray(d.buildings)) d.buildings = [];
      d.buildings = d.buildings.filter((b) => b && R.BUILDINGS[b.type] && b.c >= 0 && b.c < N && b.r >= 0 && b.r < N);
      if (typeof d.atm !== 'number') d.atm = 0;
      if (!d.humans) d.humans = {};
      for (const k in R.HUMANS) if (typeof d.humans[k] !== 'number') d.humans[k] = 0;
      this.walkers = [];
      this.version = 0; // cambia cada vez que hay que volver a dibujar
    }
    get d() { return this.save.city; }
    get id() { return this.save.at; }
    get def() { return R.CITIES[this.id]; }
    get atm() { return this.d.atm; }
    // humanos de las otras ciudades: también inventan y trabajan
    others(kind) {
      let n = 0;
      for (const c of Object.values(this.save.cities)) for (const k in R.HUMANS) if (!kind || k === kind) n += (c.city && c.city.humans && c.city.humans[k]) || 0;
      return n;
    }
    get totalPop() { return this.pop + this.others(); }
    get pop() { return Object.values(this.d.humans).reduce((a, b) => a + b, 0); }
    at(c, r) { return this.d.buildings.find((b) => b.c === c && b.r === r) || null; }
    list(type) { return this.d.buildings.filter((b) => b.type === type); }
    working(type) { return this.list(type).filter((b) => b.state === OK).length; }
    get free() { return Math.max(0, this.working('vivienda') * HOUSE - this.pop); }
    get machineSpeed() { return Math.min(2, 1 + 0.05 * (this.d.humans.ingeniero + this.others('ingeniero'))); }
    // los humanos ocupan las viviendas en el orden en que se construyeron
    occupied(b) { return b.type === 'vivienda' && this.list('vivienda').indexOf(b) * HOUSE < this.pop; }
    painted(b) { return b.type === 'vivienda' && this.list('vivienda').indexOf(b) < this.d.humans.artista; }

    // coste en esta ciudad: algunas piden un material de más
    cost(type) { return Object.assign({}, R.BUILDINGS[type].cost, (this.def.extra || {})[type]); }
    canPay(cost) { return Object.entries(cost).every(([k, v]) => (this.save.stock[k] || 0) >= v); }
    pay(cost) { for (const [k, v] of Object.entries(cost)) this.save.stock[k] -= v; }

    build(type, c, r) {
      const cost = this.cost(type);
      if (this.at(c, r) || !this.canPay(cost)) return false;
      this.pay(cost);
      this.d.buildings.push({ type, c, r, state: OK });
      this.version++;
      return true;
    }
    // reparar una avería cuesta un cuarto del edificio; levantarlo de las ruinas, la mitad
    repairCost(b) {
      const f = b.state === RUIN ? 0.5 : 0.25, out = {};
      for (const [k, v] of Object.entries(this.cost(b.type))) out[k] = Math.ceil(v * f);
      return out;
    }
    repair(b) {
      const cost = this.repairCost(b);
      if (b.state === OK || !this.canPay(cost)) return false;
      this.pay(cost);
      b.state = OK;
      this.version++;
      return true;
    }
    canRemove(b) { return b.type !== 'vivienda' || (this.list('vivienda').length - 1) * HOUSE >= this.pop; }
    refund(b) {
      const out = {};
      if (b.state !== RUIN) for (const [k, v] of Object.entries(this.cost(b.type))) out[k] = Math.floor(v / 2);
      return out;
    }
    remove(b) {
      if (!this.canRemove(b)) return false;
      for (const [k, v] of Object.entries(this.refund(b))) this.save.stock[k] += v;
      this.d.buildings.splice(this.d.buildings.indexOf(b), 1);
      this.version++;
      return true;
    }

    covered(b) {
      return b.type !== 'cupula' && this.list('cupula').some((d) => d.state === OK && Math.abs(d.c - b.c) <= 1 && Math.abs(d.r - b.r) <= 1);
    }

    // Un meteorito toca el suelo en x. `run` lleva la cuenta de los daños de esta lluvia,
    // que tienen un tope para que una mala lluvia no borre el progreso.
    hit(x, size, run) {
      const col = Math.round((x - 90) / (TW / 2));
      const b = this.d.buildings
        .filter((o) => o.c - o.r === col && o.state !== RUIN)
        .sort((p, q) => q.c + q.r - p.c - p.r)[0]; // el de delante protege a los de detrás
      if (!b || this.covered(b)) return null;
      if (size < 3) {
        const n = (run.wear.get(b) || 0) + WEAR[size];
        run.wear.set(b, n);
        if (n < WEAR_MAX) return null;
      }
      const isNew = !run.hit.has(b);
      if (isNew && run.hit.size >= (run.max || Math.max(1, Math.ceil(this.d.buildings.length / 3)))) return null;
      const safe = this.d.buildings.length < RUIN_MIN || b.type === 'mural' || this.occupied(b);
      if (size === 3 && !safe && !run.ruined) { b.state = RUIN; run.ruined = b; }
      else if (b.state === OK) b.state = BROKEN;
      else return null;
      run.hit.add(b);
      this.version++;
      return b;
    }

    arrivalNeeds() {
      const s = this.save.stock;
      return {
        casa: this.free > 0,
        agua: s.aguaL >= WATER,
        aire: this.atm >= BREATHABLE || s.oxigeno >= 1,
      };
    }

    // un turno: se llama al acabar cada lluvia
    turn() {
      const s = this.save.stock, h = this.d.humans;
      const rep = { agua: 0, oxigeno: 0, atm: 0, gas: 0, arrivals: [] };
      const orch = this.working('huerto');
      rep.agua = orch * 2 + Math.min(orch * 2, h.agricultor);
      rep.oxigeno = orch;
      s.aguaL += rep.agua; s.oxigeno += rep.oxigeno;

      for (let i = this.working('planta'); i > 0 && this.d.atm < 100; i--) {
        const room = 100 - this.d.atm - PLANT_BASE;
        const extra = Math.min(room, Math.floor(Math.min(PLANT_GAS, s.gas) / GAS_PER));
        const up = PLANT_BASE + extra, used = extra * GAS_PER;
        s.gas -= used; rep.gas += used;
        this.d.atm += up; rep.atm += up;
      }

      let coming = 1 + this.working('mural');
      while (coming-- > 0) {
        const n = this.arrivalNeeds();
        if (!n.casa || !n.agua || !n.aire) break;
        s.aguaL -= WATER;
        if (this.atm < BREATHABLE) s.oxigeno--;
        const kind = this.nextHuman();
        h[kind]++; rep.arrivals.push(kind);
      }
      this.version++;
      return rep;
    }
    // cada edificio llama a un oficio: viene el que más falta hace
    nextHuman() {
      const h = this.d.humans;
      const want = { ingeniero: 1 + this.working('planta'), agricultor: this.working('huerto'), artista: this.working('mural') };
      return Object.keys(want).sort((a, b) => want[b] / (h[b] + 1) - want[a] / (h[a] + 1))[0];
    }

    // ---------- paseantes ----------
    updateWalkers(dt) {
      const kinds = [];
      for (const k in R.HUMANS) for (let i = 0; i < this.d.humans[k]; i++) kinds.push(k);
      const n = Math.min(18, kinds.length);
      while (this.walkers.length > n) this.walkers.pop();
      while (this.walkers.length < n) {
        const c = Math.floor(Math.random() * (N + 1)), r = Math.floor(Math.random() * (N + 1));
        this.walkers.push({ c, r, tc: c, tr: r, wait: Math.random() * 2 });
      }
      this.walkers.forEach((w, i) => {
        // reparte los que se ven entre todos los oficios
        w.kind = kinds[Math.floor((i * kinds.length) / n)];
        if (w.wait > 0) { w.wait -= dt; return; }
        const step = 0.5 * dt, dc = w.tc - w.c, dr = w.tr - w.r;
        if (Math.abs(dc) + Math.abs(dr) <= step) {
          w.c = w.tc; w.r = w.tr;
          const [mc, mr] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)];
          w.tc = Math.max(0, Math.min(N, w.c + mc)); w.tr = Math.max(0, Math.min(N, w.r + mr));
          if (Math.random() < 0.25) w.wait = 1 + Math.random() * 2;
        } else { w.c += Math.sign(dc) * Math.min(step, Math.abs(dc)); w.r += Math.sign(dr) * Math.min(step, Math.abs(dr)); }
      });
    }
  }
  R.City = City;
  // max: tope propio de edificios dañados (el tutorial lo baja a 1); 0 = un tercio
  R.newTownRun = (max = 0) => ({ max, hit: new Set(), wear: new Map(), ruined: null });

  // ---------- sprites ----------
  // caja isométrica: (cx, by) es la esquina de abajo, hw la media anchura y h la altura
  function box(x, cx, by, hw, h, top, left, right) {
    for (let dx = -hw; dx < hw; dx += 0.5) {
      const e = Math.floor(dx < 0 ? -dx - 0.5 : dx) / 2;
      x.fillStyle = dx < 0 ? left : right;
      x.fillRect(cx + dx, by - e - h, 0.5, h);
      x.fillStyle = top;
      x.fillRect(cx + dx, by - hw + e - h, 0.5, hw - 2 * e);
    }
  }
  function dot(x, col, a, b, w = 1, h = 1) { x.fillStyle = col; x.fillRect(a, b, w, h); }

  // lienzo con el doble de píxeles que se dibuja en unidades lógicas
  function fine(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w * R.PX; cv.height = h * R.PX;
    const x = cv.getContext('2d');
    x.scale(R.PX, R.PX); x.imageSmoothingEnabled = false;
    return cv;
  }
  // el mismo dibujo con un contorno oscuro de un píxel
  function outlined(cv) {
    const dark = fine(SW, SH), d = dark.getContext('2d'), out = fine(SW, SH), o = out.getContext('2d');
    R.blit(d, cv, 0, 0);
    d.globalCompositeOperation = 'source-in';
    dot(d, '#1a1420', 0, 0, SW, SH);
    for (const [a, b] of [[-0.5, 0], [0.5, 0], [0, -0.5], [0, 0.5]]) R.blit(o, dark, a, b);
    R.blit(o, cv, 0, 0);
    return out;
  }

  const cache = {};
  function sprite(type, state, painted) {
    const key = type + state + (painted ? 1 : 0);
    if (cache[key]) return cache[key];
    const cv = fine(SW, SH), x = cv.getContext('2d');
    const cx = SW / 2, by = SH - 2;
    if (state === RUIN) {
      box(x, cx, by, 10, 1, '#4a4038', '#2f2824', '#3a312c');
      box(x, cx - 4, by - 4, 4, 5, '#7a6a5c', '#4a3f37', '#5a4d44');
      box(x, cx + 4, by - 3, 3, 3, '#8a7a6a', '#4a3f37', '#5a4d44');
      dot(x, '#a8957f', cx - 1, by - 3, 2, 1); dot(x, '#14161f', cx + 1, by - 8, 1, 4);
    } else if (type === 'planta') {
      box(x, cx, by, 11, 5, '#6f7890', '#3c4255', '#525a70');
      box(x, cx - 3, by - 8, 5, 14, '#c3d1e2', '#6f7890', '#8f9ab0');
      dot(x, '#c79bf0', cx - 7, by - 19, 9, 2);
      box(x, cx + 6, by - 7, 3, 7, '#c79bf0', '#6e3caa', '#9a63cf');
      dot(x, '#5ff4ff', cx + 3, by - 4); dot(x, '#5ff4ff', cx + 6, by - 5);
    } else if (type === 'vivienda') {
      const wl = painted ? '#d9548f' : '#7a7f8c', wr = painted ? '#ff7ab8' : '#a3a8b5';
      box(x, cx, by, 10, 13, painted ? '#ffd24d' : '#c4c8d2', wl, wr);
      box(x, cx + 1, by - 17, 4, 3, '#8f94a0', '#565b68', '#6f7482');
      for (let f = 0; f < 2; f++) {
        dot(x, '#ffe9a0', cx - 7, by - 9 - f * 5 + 1, 2, 2); dot(x, '#ffe9a0', cx - 3, by - 7 - f * 5 + 1, 2, 2);
        dot(x, '#ffe9a0', cx + 5, by - 9 - f * 5 + 1, 2, 2);
      }
      dot(x, '#2b2e3a', cx + 1, by - 6, 2, 5);
      if (painted) { dot(x, '#5ff4ff', cx - 9, by - 7, 2, 3); dot(x, '#3ddc84', cx + 7, by - 7, 2, 2); }
    } else if (type === 'huerto') {
      box(x, cx, by, 12, 2, '#5b4330', '#3a2a1e', '#49362a');
      for (const [a, b] of [[-7, -7], [-2, -10], [3, -12], [-2, -4], [3, -7], [8, -8]]) {
        dot(x, '#2f8f4a', cx + a - 1, by + b - 2, 3, 3); dot(x, '#5fd97a', cx + a - 1, by + b - 3, 2, 2);
        dot(x, b % 2 ? '#ff6b6b' : '#ffd24d', cx + a + 1, by + b - 2);
      }
    } else if (type === 'cupula') {
      box(x, cx, by, 12, 2, '#c3d1e2', '#6f7890', '#8f9ab0');
      const cy = by - 7;
      for (let dy = -11; dy <= 0; dy++) {
        const w = Math.round(Math.sqrt(121 - dy * dy));
        dot(x, 'rgba(127,224,200,0.38)', cx - w, cy + dy, w * 2, 1);
        dot(x, '#7fe0c8', cx - w, cy + dy); dot(x, '#7fe0c8', cx + w - 1, cy + dy);
      }
      dot(x, '#7fe0c8', cx - 4, cy - 11, 8, 1); dot(x, '#5fbfa8', cx, cy - 10, 1, 11); dot(x, '#5fbfa8', cx - 10, cy - 4, 20, 1);
      dot(x, '#e8fff8', cx - 6, cy - 8, 2, 3); dot(x, '#3ddc84', cx + 3, cy - 2, 3, 2); dot(x, '#2f8f4a', cx - 5, cy - 1, 4, 2);
    } else {
      box(x, cx, by, 11, 1, '#8f94a0', '#565b68', '#6f7482');
      box(x, cx, by - 4, 8, 16, '#e8ecf5', '#8f94a0', '#c4c8d2');
      const cols = ['#ff7ab8', '#ffd24d', '#5ff4ff', '#3ddc84', '#c79bf0', '#ff8a4d'];
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 7; j++) {
          const col = cols[(Math.floor(i / 2) + Math.floor((j + i) / 3) * 2) % cols.length];
          dot(x, col, cx - 8 + i, by - 7 - Math.floor((7 - i) / 2) - 12 + j * 2 + 1, 1, 2);
        }
      dot(x, '#ff7ab8', cx + 3, by - 13, 1, 2); dot(x, '#ff7ab8', cx + 5, by - 14, 1, 2); dot(x, '#ff7ab8', cx + 4, by - 11);
    }
    if (state === BROKEN) {
      x.globalCompositeOperation = 'source-atop';
      dot(x, 'rgba(12,10,14,0.5)', 0, 0, SW, SH);
      for (const [a, b] of [[-3, -12], [-2, -11], [-2, -10], [-3, -9], [-4, -8], [4, -9], [5, -8], [4, -7]]) dot(x, '#ff8a4d', cx + a, by + b);
      x.globalCompositeOperation = 'source-over';
    }
    return (cache[key] = outlined(cv));
  }

  R.drawBuildingIcon = function (c, type) {
    c.setTransform(R.PX, 0, 0, R.PX, 0, 0);
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, SW, 32);
    R.blit(c, sprite(type, OK, false), 0, 32 - SH);
  };

  const byDepth = (a, b) => a.c + a.r - b.c - b.r;

  // El pueblo visto durante la lluvia: las mismas columnas que en la cuadrícula, a ras de suelo.
  R.TOWN_H = SH + 8;
  R.drawTownLayer = function (city, W) {
    const cv = fine(W, R.TOWN_H), x = cv.getContext('2d');
    if (!city.d.buildings.length) return cv;
    dot(x, R.soil[city.id], 0, R.TOWN_H - 5, W, 5);
    for (const b of [...city.d.buildings].sort(byDepth)) {
      const rise = Math.floor((2 * N - 2 - b.c - b.r) / 2);
      R.blit(x, sprite(b.type, b.state, city.painted(b)), 90 + (b.c - b.r) * (TW / 2) - SW / 2, R.TOWN_H - SH - rise + 1);
    }
    // algo fundido con el aire, para que los meteoritos y el robot se lean bien
    x.globalCompositeOperation = 'source-atop';
    x.globalAlpha = 0.35;
    dot(x, R.haze, 0, 0, W, R.TOWN_H);
    return cv;
  };

  // ---------- vista ----------
  class CityView {
    constructor(city, W, H, atm, look) {
      this.city = city; this.W = W; this.H = H;
      this.oy = Math.round(H * 0.53) - N * TH - 8;
      this.sel = null; this.t = 0;
      this.bg = R.makeBackground(W, H, this.oy + 24, look, city.id);
      this.atm = atm; this.look = look || 0;
    }
    pos(c, r) { return { x: 90 + (c - r) * (TW / 2), y: this.oy + (c + r) * (TH / 2) }; }
    tileAt(x, y) {
      const u = (x - 90) / (TW / 2), v = (y - this.oy) / (TH / 2);
      const c = Math.floor((v + u) / 2), r = Math.floor((v - u) / 2);
      const inside = c >= 0 && c < N && r >= 0 && r < N;
      if (inside && this.city.at(c, r)) return { c, r };
      // tocar la fachada o el tejado también elige el edificio
      for (const b of [...this.city.d.buildings].sort(byDepth).reverse()) {
        const p = this.pos(b.c, b.r);
        if (b.state !== RUIN && b.type !== 'huerto' && Math.abs(x - p.x) <= 6 && y <= p.y + TH && y >= p.y - 9) return { c: b.c, r: b.r };
      }
      return inside ? { c, r } : null;
    }
    tap(x, y) {
      const t = this.tileAt(x, y);
      this.sel = t && this.sel && t.c === this.sel.c && t.r === this.sel.r ? null : t;
    }
    update(dt) { this.t += dt; this.city.updateWalkers(dt); }

    diamond(ctx, c, r, col) {
      const p = this.pos(c, r);
      ctx.fillStyle = col;
      for (let dx = -TW / 2; dx < TW / 2; dx += 0.5) {
        const e = Math.floor(dx < 0 ? -dx - 0.5 : dx) / 2;
        ctx.fillRect(p.x + dx, p.y + e, 0.5, TH - 2 * e);
      }
    }

    draw(ctx) {
      const city = this.city;
      R.blit(ctx, this.bg, 0, 0);
      // borde de la plataforma
      const s = this.pos(N, N);
      box(ctx, 90, s.y + 6, (N * TW) / 2, 6, '#1a1614', ...city.def.side);
      // el suelo se aclara y el verde se aviva según se limpia el mundo
      const L = this.look, base = city.def.tile.map((v, i) => v + ([168, 164, 160][i] - v) * L * 0.6), green = [62 + 40 * L, 124 + 66 * L, 66 + 14 * L];
      const orch = city.list('huerto').filter((b) => b.state === OK);
      for (let r = 0; r < N; r++)
        for (let c = 0; c < N; c++) {
          // el verde sale de los huertos y crece con la atmósfera
          let g = this.atm * 0.5;
          for (const o of orch) g += Math.max(0, 0.7 - 0.22 * Math.hypot(o.c - c, o.r - r));
          g = Math.min(1, g);
          const l = (c + r) % 2 ? 0 : 7;
          const m = (a, b) => Math.round(a + (b - a) * g) + l;
          this.diamond(ctx, c, r, `rgb(${m(base[0], green[0])},${m(base[1], green[1])},${m(base[2], green[2])})`);
        }
      if (this.sel) this.diamond(ctx, this.sel.c, this.sel.r, Math.sin(this.t * 6) > 0 ? '#ffd24d' : '#c79a2e');

      const items = city.d.buildings.map((b) => ({ z: b.c + b.r + 1, b }))
        .concat(city.walkers.map((w) => ({ z: w.c + w.r, w })))
        .sort((a, b) => a.z - b.z);
      for (const it of items) {
        if (it.w) {
          const p = this.pos(it.w.c, it.w.r), x = Math.round(p.x), y = Math.round(p.y);
          const bob = it.w.wait > 0 ? 0 : Math.floor(this.t * 6) % 2;
          dot(ctx, '#14161f', x - 1, y - 1, 3, 1);
          dot(ctx, R.HUMANS[it.w.kind].color, x - 1, y - 4 - bob, 2, 3);
          dot(ctx, '#e8b48f', x - 1, y - 6 - bob, 2, 2);
          continue;
        }
        const b = it.b, p = this.pos(b.c, b.r);
        R.blit(ctx, sprite(b.type, b.state, city.painted(b)), p.x - SW / 2, p.y + TH - SH + 1);
        const puff = (col, px, py, sp) => {
          for (let i = 0; i < 3; i++) {
            const k = (this.t * sp + i / 3) % 1;
            ctx.globalAlpha = 0.8 * (1 - k);
            dot(ctx, col, Math.round(px + Math.sin(k * 5 + i) * 2), Math.round(py - k * 12), 2, 2);
          }
          ctx.globalAlpha = 1;
        };
        if (b.state === BROKEN) puff('#5a5560', p.x, p.y - 6, 0.6);
        else if (b.state === OK && b.type === 'planta' && city.save.stock.gas > 0) puff('#bfe7f5', p.x - 4, p.y - 14, 0.5);
      }
    }
  }
  R.CityView = CityView;
  R.CITY_RULES = { OK, BROKEN, RUIN, HOUSE, WATER, BREATHABLE };
})();
