// Fase 1: LLUVIA.
// Tres controles para comparar:
//  - tirachinas: el imán del robot atrapa lo que le cae encima; arrastras hacia atrás para apuntar
//    (el tiempo va despacio) y al soltar lo lanza contra los demás.
//  - cuerda (como en Pang): arrastras para moverte y, al soltar, el robot lanza una cuerda hacia arriba.
//    Lo que rompe se parte en dos trozos que rebotan, y el robot no tiene protección.
//  - escudo: con el dedo abajo te mueves y rompes lo que cae encima.
// El material roto se queda en el suelo y, cuando
// dejan de caer meteoritos, el robot lo recoge solo. Lo grande que cae aplasta lo que hay debajo.
(function () {
  const R = (window.R = window.R || {});

  const GRAV = 150;          // gravedad de trozos y granos (px/s²)
  const WAVES = 3;           // oleadas por lluvia; tras cada una el robot recoge el suelo
  const WAVE_TIME = 32;      // segundos que caen meteoritos en cada oleada
  const CRUSH = [0, 0, 8, 26]; // radio en el que cada tamaño aplasta el material del suelo
  const CW = 3;              // tamaño de un grano en el suelo (y ancho de su columna)
  const COLLECT_SPEED = 85;  // velocidad del robot al recoger
  const ARMED_TIME = 0.7;    // segundos en los que un trozo rompe lo que toca

  // control de cuerda
  R.ROPE_ZOOM = 1.5;         // la cámara se aleja: el mundo es 1,5 veces más ancho y más alto
  const ROPE_SPEED = 440;    // lo que sube por segundo (px)
  const ROPE_MOVE = 1.2;     // el robot corre algo más, porque tiene más recorrido
  const ROPE_FALL = 1.2;     // y lo que cae también, porque viene de más alto
  const SLANT = [0.4, 0.75]; // inclinación al caer: px de lado por cada px que baja (22-37 grados)
  const ROPE_PAD = 2.5;      // margen a cada lado de la cuerda, para que acertar a lo pequeño sea justo
  const ROPE_RATE = 0.72;    // caen menos meteoritos que con el escudo: cada uno pide varios tiros
  const HOPS = [0, 2, 3];    // botes de cada tamaño antes de deshacerse en el suelo
  const HOP_V = [0, 125, 160]; // velocidad con la que bota (px/s)
  const SAFE_TIME = 1.2;     // tras un golpe, segundos sin poder recibir otro

  // control de tirachinas
  const SLING_RATE = 0.8;    // meteoritos respecto al escudo
  const SHOT_SPEED = 430;    // velocidad de salida (px/s)
  const SHOT_G = 130;        // si no da a nada, vuelve a caer y se puede atrapar otra vez
  const SLOW = 0.18, SLOW_MAX = 1.8; // al apuntar, el tiempo va a este ritmo durante estos segundos
  const HIT_PAD = 3;         // margen del proyectil al dar
  const SLING_ARMED = 1.1;   // los trozos rompen en cadena más rato que con los otros controles
  const GRACE = 0.15;        // tras atrapar, segundos en los que el dedo aún no apunta
  const MIN_PULL = 16;       // tirón mínimo hacia atrás: basta con mover el dedo a un lado para inclinar el tiro
  const MAX_TILT = 1.3;      // inclinación máxima desde la vertical (radianes)
  // cada munición hace algo distinto; hits: cuántos rompe antes de gastarse; c: su color al apuntar y volar
  const AMMO = {
    rock: { text: 'ROCA: GOLPEA', c: '#ffffff', hits: (n) => n + 1 },
    metal: { text: 'METAL: ATRAVIESA TODO', c: '#8cc8ff', hits: () => 12, g: 30, speed: 1.35 },
    gas: { text: 'GAS: EXPLOTA', c: '#f08cff', hits: () => 1, blast: 70 },
    coal: { text: 'CARBON: PRENDE LO QUE ROMPE', c: '#ff7a2c', hits: (n) => n + 1, fire: 32 },
    ice: { text: 'HIELO: CONGELA', c: '#6ce8ff', hits: () => 1, freeze: 95 },
    sand: { text: 'ARENA: PERDIGONES', c: '#ffe08a', hits: () => 2, fan: 5 },
  };
  const FREEZE_TIME = 3.5;   // segundos que lo congelado se queda quieto en el aire

  // versión helada de un sprite, calculada una sola vez
  const iced = new WeakMap();
  function icedSprite(spr) {
    let c = iced.get(spr);
    if (c) return c;
    c = document.createElement('canvas'); c.width = spr.width; c.height = spr.height;
    const x = c.getContext('2d');
    x.drawImage(spr, 0, 0);
    x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.6; x.fillStyle = '#7ce0ff';
    x.fillRect(0, 0, c.width, c.height);
    iced.set(spr, c);
    return c;
  }

  R.MATS = ['grava', 'hierro', 'niquel', 'agua', 'gas', 'arena', 'carbon'];
  R.MAT_INFO = {
    grava: { name: 'Grava', color: '#c98a4c' },
    hierro: { name: 'Hierro', color: '#b8d0ea' },
    niquel: { name: 'Níquel', color: '#f0c83c' },
    agua: { name: 'Hielo', color: '#5cd6f0' },
    gas: { name: 'Gas', color: '#e08cf0' },
    arena: { name: 'Arena', color: '#ffe0a0' },
    carbon: { name: 'Carbón', color: '#5c5468' },
  };

  // pop: humanos que hacen falta para que sepan construirla; cost: lo que se paga una vez
  R.UPGRADES = {
    motor: { name: 'Motor', desc: 'Te mueves más rápido', pop: 2, cost: { acero: 2 } },
    cesta: { name: 'Red de suelo', desc: 'Los trozos pequeños que se te escapan dejan material', pop: 4, cost: { acero: 3, bloque: 2 } },
    bodega: { name: 'Bodega +50%', desc: 'Más capacidad', pop: 6, cost: { bloque: 8 } },
    iman: { name: 'Imán', desc: 'Arrastra el material del suelo hacia ti', pop: 8, cost: { acero: 4, niquel: 4 } },
    escudo: { name: 'Equipo reforzado', desc: 'Más imán en el tirachinas, dos cuerdas a la vez o más escudo', pop: 12, cost: { acero: 6, oxigeno: 6 } },
  };

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(list) {
    let tot = 0; for (const [, w] of list) tot += w;
    let r = Math.random() * tot;
    for (const [v, w] of list) { r -= w; if (r <= 0) return v; }
    return list[list.length - 1][0];
  }
  function emptyCargo() { const c = {}; for (const m of R.MATS) c[m] = 0; return c; }

  class Rain {
    constructor(W, H, cfg) {
      this.W = W; this.H = H;
      const z = (this.zoom = cfg.zoom || 1); // los textos y la franja del dedo mantienen su tamaño en pantalla
      this.groundY = H - 58 * z;
      this.demo = !!cfg.demo;
      this.atm = cfg.atm || 0;
      const up = (this.up = cfg.upgrades || {});
      this.capacity = up.bodega ? 180 : 120;
      this.shieldR = (up.escudo ? 24 : 18) + (cfg.control === 'tiro' ? 4 : 0);
      this.rope = cfg.control === 'cuerda';
      this.sling = cfg.control === 'tiro';
      this.wide = this.rope || this.sling; // cámara alejada y caída en diagonal
      this.held = null; this.anchor = null; this.finger = { x: 0, y: 0 }; this.aimT = 0; this.slowT = 0;
      this.ropes = []; this.maxRopes = up.escudo ? 2 : 1;
      this.speed = (up.motor ? 240 : 150) * (this.wide ? ROPE_MOVE : 1);
      this.city = cfg.city || null;
      this.def = this.city ? this.city.def : R.CITIES.piedra;
      this.wind = 0; this.windDir = 1; this.windT = rand(7, 11); // tormentas de arena
      this.ice = 0; this.iceT = rand(8, 12); this.slip = 0; // ventiscas: el robot patina
      // primera lluvia: más corta, sin ráfagas y con instrucciones paso a paso
      this.lesson = cfg.lesson ? { step: 0, t: 0 } : null;
      this.waves = this.lesson ? 2 : WAVES;
      this.waveLen = this.lesson ? 25 : WAVE_TIME;
      this.wave = 0; this.waveT = 0;
      this.phase = 'cae'; // 'cae' → 'recoge' → siguiente oleada
      this.ground = [];   // material en el suelo: { mat, c: columna de CW px }
      this.piles = new Array(Math.ceil(W / CW)).fill(0);
      this.town = null; this.townVersion = -1; this.townRun = R.newTownRun(cfg.townMax);
      this.onEnd = cfg.onEnd || (() => {});

      this.robot = { x: W / 2, targetX: W / 2, shield: false, fire: false, safe: 0, stun: 0, walk: 0 };
      this.bodies = []; this.parts = []; this.popups = [];
      this.cargo = emptyCargo(); this.load = 0;
      this.time = 0; this.spawnT = 0.8; this.burstT = rand(16, 22); this.burstLeft = 0; this.burstTick = 0;
      this.gen = 0; this.bestChain = 0;
      this.stats = { meteors: 0, broken: 0, lostGround: 0, crushed: 0, burned: 0, spawnedMass: 0 };
      this.fx = new R.Fx(this.groundY, this.demo);
      this.shake = 0; this.ended = false; this.endT = 0; this.endReason = '';
      this.pointerActive = false; this.hintT = 0; this.everTouched = false;
      // el aspecto del mundo: si ha cambiado desde la última lluvia, se ve cómo cambia
      this.look = cfg.look || 0;
      const draw = (look) => R.makeBackground(W, H, this.groundY, look, this.city && this.city.id);
      R.setLook(this.look);
      this.bg = draw(this.look);
      this.oldBg = cfg.lookFrom !== undefined && Math.abs(cfg.lookFrom - this.look) > 0.01 ? draw(cfg.lookFrom) : null;
    }

    get shieldCY() { return this.groundY - 8; }
    get stripTop() { return this.groundY - 22 * this.zoom; }

    // ---------- entrada ----------
    pointerDown(x, y) {
      if (this.ended) return false;
      if (y < this.stripTop && !this.held) { this.hintT = 1.2; return false; }
      this.pointerActive = true; this.everTouched = true;
      this.finger = { x, y };
      if (this.held) { this.anchor = { x, y }; this.aimT = 1; this.slowT = 0; return true; }
      this.aim(x);
      if (this.sling) return true;
      if (this.rope) { this.robot.fire = false; return true; }
      if (this.phase === 'cae') this.robot.shield = true;
      R.audio.play('shield');
      return true;
    }
    pointerMove(x, y = this.finger.y) {
      if (!this.pointerActive) return;
      this.finger = { x, y };
      if (!this.held) this.aim(x);
    }
    aim(x) { this.robot.targetX = Math.max(11, Math.min(this.W - 11, x)); }
    pointerUp() {
      if (!this.pointerActive) return;
      this.pointerActive = false; this.robot.shield = false;
      if (this.sling) {
        if (this.held && this.anchor && this.aimT > GRACE) this.launch(this.aimAngle());
        this.anchor = null;
        return;
      }
      // al soltar, el robot termina de llegar y lanza la cuerda
      if (this.rope && this.phase === 'cae' && !this.ended) this.robot.fire = true;
    }
    // el robot atiende al dedo: con escudo, mientras lo usa; con cuerda, también hasta llegar y lanzar
    get driving() { return this.sling ? this.pointerActive && !this.held : this.rope ? this.pointerActive || this.robot.fire : this.robot.shield; }

    // ---------- creación ----------
    spawnMeteor() {
      const a = this.atm;
      const easy = this.lesson && this.lesson.step < 2; // al aprender, solo roca y cerca del robot
      const type = easy ? 'rock' : pick(this.def.meteors);
      // RIESGO: con más atmósfera llegan trozos más pequeños
      let size = pick([[3, 0.38 * (1 - a) + 0.03], [2, 0.42 - 0.12 * a], [1, 0.2 + 0.6 * a]]);
      if (easy && this.sling) size = Math.max(2, size);
      if (type === 'gas') size = Math.max(2, size);
      const r = R.RADIUS[size];
      const b = {
        kind: 'chunk', type, size, r,
        x: easy ? Math.max(r + 4, Math.min(this.W - r - 4, this.robot.x + rand(-45, 45) * this.zoom)) : rand(r + 4, this.W - r - 4), y: -r - 4,
        vx: rand(-12, 12),
        vy: type === 'gas' ? rand(20, 30) : rand(36, 58) + this.time * 0.12,
        g: type === 'gas' ? 0 : 8,
        chain: 0, gen: 0, armed: 0,
        spr: Math.floor(Math.random() * 3),
        // con atmósfera algunos meteoritos pequeños se queman antes de llegar
        burnY: size === 1 && Math.random() < a * 0.35 ? rand(0.3, 0.75) * this.groundY : 0,
      };
      if (this.wide) b.vy *= ROPE_FALL;
      if (this.demo) b.vy *= 0.8;
      if (this.wide) this.slant(b, easy);
      this.stats.meteors++;
      this.stats.spawnedMass += size === 3 ? 18 : size === 2 ? 6 : 3;
      this.bodies.push(b);
    }

    // con la cuerda los meteoritos caen en diagonal: se elige dónde van a dar y de qué lado vienen.
    // Pueden entrar por un lateral, pero no tan bajos que no dé tiempo a verlos.
    slant(b, easy) {
      const land = b.x, fall = this.groundY - b.r - b.y, out = 40 * this.zoom;
      let k = rand(SLANT[0], SLANT[1]) * (easy ? 0.6 : 1), dir = Math.random() < 0.5 ? -1 : 1;
      const room = (d) => (d > 0 ? land + out : this.W + out - land); // sitio del lado del que viene
      if (room(dir) < k * fall && room(-dir) > room(dir)) dir = -dir;
      k = Math.min(k, room(dir) / fall) * dir;
      b.x = land - k * fall;
      b.vx = b.vy * k; b.gx = b.g * k; // acelera también de lado, para que la trayectoria sea recta
      b.entering = true;
    }
    // dónde va a tocar el suelo algo que cae del cielo
    landing(b) {
      if (!b.gx && !b.entering) return b.x;
      return Math.max(b.r, Math.min(this.W - b.r, b.x + (b.vx / b.vy) * Math.max(0, this.groundY - b.r - b.y)));
    }

    grain(mat, x, y, vx, vy) {
      this.bodies.push({ kind: 'grain', mat, x, y, vx, vy, r: 1 });
    }

    particles(x, y, n, colors, spd = 50, life = 0.5, g = 80) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = Math.random() * spd;
        this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * rand(0.5, 1), max: life, g, c: colors[i % colors.length] });
      }
    }

    popup(x, y, text, color = '#ffffff', s = 1) {
      this.popups.push({ x, y, text, color, life: 1, s });
    }

    // las cadenas cercanas comparten cartel, para que no se amontonen y tapen la rotura
    chainPopup(x, y, chain) {
      let p = this.popups.find((q) => q.chain && Math.hypot(q.x - x, q.y - y) < 45 * this.zoom);
      if (!p) { this.popup(x, y, ''); p = this.popups[this.popups.length - 1]; p.chain = 0; }
      p.chain = Math.max(p.chain, chain); p.life = 1;
      p.text = 'CADENA X' + p.chain;
      p.s = p.chain >= 4 ? 2 : 1; p.color = p.chain >= 4 ? '#ffd24d' : '#ffffff';
    }

    // ---------- reglas ----------
    breakBody(b, chain, nx, ny, power) {
      if (b.dead) return;
      b.dead = true;
      this.stats.broken++;
      const g = ++this.gen;
      this.fx.shatter(b, chain, nx, ny);

      if (b.type === 'gas') {
        // el gas se condensa en cápsulas
        for (let i = 0; i < b.size; i++) this.grain('gas', b.x + rand(-2, 2), b.y, rand(-40, 40), rand(-50, -10));
        return;
      }

      if (b.size === 1) {
        const n = (this.sling ? 2 : 1) + (Math.random() < (this.sling ? 0.4 : this.rope ? 0.5 : 0.35) ? 1 : 0);
        for (let i = 0; i < n; i++) {
          this.grain(this.matOf(b.type), b.x + rand(-1, 1), b.y, nx * power * 0.5 + rand(-45, 45), ny * power * 0.5 + rand(-70, -20));
        }
      } else if (this.rope) {
        // como en Pang: dos trozos, uno a cada lado, que luego rebotan
        const ns = b.size - 1;
        for (const s of [-1, 1]) {
          this.bodies.push({
            kind: 'chunk', type: b.type, size: ns, r: R.RADIUS[ns],
            x: b.x + s * R.RADIUS[ns], y: b.y, vx: s * rand(38, 58), vy: -rand(70, 95), g: GRAV,
            chain, gen: g, armed: ARMED_TIME, hops: HOPS[ns], spr: Math.floor(Math.random() * 3),
          });
        }
        this.shake = Math.max(this.shake, b.size === 3 ? 2.5 : 1.2);
      } else {
        const count = b.size === 3 ? 3 : 2 + (Math.random() < 0.5 ? 1 : 0);
        const base = Math.atan2(ny, nx);
        for (let i = 0; i < count; i++) {
          const ang = base + (i - (count - 1) / 2) * 0.75 + rand(-0.2, 0.2);
          const sp = power * rand(0.8, 1.1);
          const ns = b.size - 1;
          this.bodies.push({
            kind: 'chunk', type: b.type, size: ns, r: R.RADIUS[ns],
            x: b.x + Math.cos(ang) * 2, y: b.y + Math.sin(ang) * 2,
            vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: GRAV,
            chain, gen: g, armed: this.sling ? SLING_ARMED : ARMED_TIME, spr: Math.floor(Math.random() * 3),
          });
        }
        this.shake = Math.max(this.shake, b.size === 3 ? 2.5 : 1.2);
      }

      if (chain >= 2) {
        this.bestChain = Math.max(this.bestChain, chain);
        this.chainPopup(b.x, b.y - 8, chain);
        R.audio.play('chain', chain);
      }
    }

    matOf(type) {
      if (type === 'rock') return 'grava';
      if (type === 'ice') return 'agua';
      if (type === 'sand') return 'arena';
      if (type === 'coal') return 'carbon';
      return Math.random() < 0.7 ? 'hierro' : 'niquel';
    }

    // ---------- material en el suelo ----------
    // cae en su columna y resbala hacia la más baja, para formar montones
    settle(mat, x) {
      const p = this.piles, last = p.length - 1;
      let c = Math.max(0, Math.min(last, Math.floor(x / CW)));
      for (;;) {
        const l = c > 0 ? p[c - 1] : Infinity, r = c < last ? p[c + 1] : Infinity;
        if (Math.min(l, r) >= p[c] - 1) break;
        c += l < r ? -1 : 1;
      }
      p[c]++;
      this.ground.push({ mat, c, t: this.time });
      R.audio.play('settle');
    }
    takeGround(test) {
      const out = [];
      this.ground = this.ground.filter((g) => {
        if (!test(g.c * CW + 1)) return true;
        this.piles[g.c]--; out.push(g);
        return false;
      });
      return out;
    }
    crush(x, size) {
      const lost = this.takeGround((gx) => Math.abs(gx - x) <= CRUSH[size]);
      if (!lost.length) return;
      this.stats.crushed += lost.length;
      this.particles(x, this.groundY - 3, Math.min(30, lost.length * 2), lost.slice(0, 8).map((g) => R.MAT_INFO[g.mat].color), 90, 0.6);
      this.popup(Math.max(16, Math.min(this.W - 16, x)), this.groundY - 26, '-' + lost.length, '#ff6b6b', 2);
      R.audio.play('stun');
      if (navigator.vibrate) navigator.vibrate(50);
    }

    // el robot va al extremo más cercano y barre hasta el otro
    collect(dt) {
      const rb = this.robot;
      if (!this.ground.length || this.load >= this.capacity) return true;
      let lo = Infinity, hi = -Infinity;
      for (const g of this.ground) { lo = Math.min(lo, g.c * CW + 1); hi = Math.max(hi, g.c * CW + 1); }
      if (!this.sweep) this.sweep = Math.abs(lo - rb.x) <= Math.abs(hi - rb.x) ? 1 : -1;
      const start = this.sweep > 0 ? lo : hi;
      const behind = (start - rb.x) * this.sweep < -6;
      const d = (behind ? start : this.sweep > 0 ? hi : lo) - rb.x;
      const step = (behind ? this.speed : COLLECT_SPEED) * dt;
      rb.x += Math.abs(d) <= step ? d : Math.sign(d) * step;
      rb.x = Math.max(11, Math.min(this.W - 11, rb.x));
      rb.walk += dt;
      const h = {}; // altura de cada grano en su columna
      for (const g of this.takeGround((gx) => Math.abs(gx - rb.x) <= 11)) {
        const k = (h[g.c] = (h[g.c] || 0) + 1), x = g.c * CW + 1;
        if (this.add(g.mat, 1)) { this.got[g.mat]++; this.fx.suck(g.mat, x, k, CW); }
        else this.fx.spill(g.mat, x, this.groundY - k * CW);
      }
      // polvo que levantan las orugas
      if (Math.random() < 0.5) this.particles(rb.x - Math.sign(d) * 6, this.groundY - 1, 1, ['#8a7a6c', '#5a4d44'], 22, 0.4, -10);
      return false;
    }

    add(mat, n) {
      const room = this.capacity - this.load;
      n = Math.min(n, room);
      if (n <= 0) return 0;
      this.cargo[mat] += n; this.load += n;
      return n;
    }

    // ---------- tirachinas ----------
    get heldY() { return this.groundY - R.ROBOT_H - this.held.r - 1; }
    grab(b) {
      b.dead = true;
      this.held = { type: b.type, size: b.size, r: b.r, spr: b.spr };
      this.slowT = 0; this.aimT = 0;
      this.anchor = this.pointerActive ? Object.assign({}, this.finger) : null;
      this.robot.targetX = this.robot.x; this.slip = 0;
      this.fx.shieldHit((b.x - this.robot.x) / 20, -1);
      R.audio.play('grab', b.size);
      if (!this.demo && navigator.vibrate) navigator.vibrate(15);
    }
    // el tiro sale al contrario que el tirón; devuelve el ángulo desde la vertical
    aimAngle() {
      if (!this.anchor) return 0;
      const dx = this.finger.x - this.anchor.x, dy = Math.max(0, this.finger.y - this.anchor.y);
      return Math.max(-MAX_TILT, Math.min(MAX_TILT, Math.atan2(-dx, dy + MIN_PULL * this.zoom)));
    }
    shotFrom(a) {
      const h = this.held, m = AMMO[h.type], v = SHOT_SPEED * (m.speed || 1);
      return { x: this.robot.x, y: this.heldY, r: m.fan ? R.RADIUS[1] : h.r, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, g: m.g || SHOT_G };
    }
    // ángulos en los que sale: uno, o un abanico con la arena
    angles(a) {
      const n = AMMO[this.held.type].fan ? AMMO[this.held.type].fan + (this.held.size - 2) * 2 : 1;
      return Array.from({ length: n }, (_, i) => a + (i - (n - 1) / 2) * 0.13);
    }
    launch(a) {
      const h = this.held, m = AMMO[h.type];
      for (const q of this.angles(a)) this.bodies.push(Object.assign(this.shotFrom(q), {
        kind: 'chunk', shot: true, type: h.type, size: m.fan ? 1 : h.size, spr: h.spr, chain: 0, gen: ++this.gen, armed: 0,
        hits: m.hits(h.size), power: h.size, // los perdigones pegan como el meteorito del que salen
      }));
      this.particles(this.robot.x, this.heldY + h.r, 8, [R.shieldColor, '#ffffff'], 70, 0.3, 0);
      this.held = this.anchor = null;
      this.shake = Math.max(this.shake, 1);
      R.audio.play('sling', h.size);
    }
    // si hay que soltarlo sin lanzarlo (golpe, o ya no queda nada en el cielo), se rompe ahí mismo
    dropHeld() {
      const h = this.held; if (!h) return;
      const y = this.heldY;
      this.held = this.anchor = null;
      this.breakBody(Object.assign(h, { kind: 'chunk', x: this.robot.x, y }), 1, 0, -1, 120);
    }
    // techo: el proyectil rebota y vuelve
    ceiling(b) { if (b.y < b.r && b.vy < 0) { b.y = b.r; b.vy = -b.vy * 0.6; } }
    // algo choca con otra cosa más grande que él: no la rompe, rebota
    deflect(s, o) {
      const dx = s.x - o.x, dy = s.y - o.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
      const v = s.vx * nx + s.vy * ny;
      if (v < 0) { s.vx -= 1.7 * v * nx; s.vy -= 1.7 * v * ny; }
      const gap = s.r + o.r + HIT_PAD + 0.5;
      s.x = o.x + nx * gap; s.y = o.y + ny * gap;
    }
    clank(s, o) {
      this.deflect(s, o);
      this.particles((s.x + o.x) / 2, (s.y + o.y) / 2, 6, ['#ffffff', '#ffe08a'], 70, 0.25, 0);
      R.audio.play('clank', o.size);
    }
    updateShots() {
      for (const s of this.bodies) {
        if (!s.shot || s.dead) continue;
        this.ceiling(s);
        if (!this.fx.calm) this.parts.push({ x: s.x + rand(-s.r, s.r) * 0.6, y: s.y + rand(-s.r, s.r) * 0.6, vx: 0, vy: 0, life: 0.25, max: 0.25, g: 0, c: AMMO[s.type].c });
        for (const o of this.bodies) {
          // los trozos recién rotos van armados: son aliados, no gastan el tiro
          if (o === s || o.dead || o.shot || o.kind !== 'chunk' || o.armed > 0) continue;
          if (Math.hypot(o.x - s.x, o.y - s.y) >= s.r + o.r + HIT_PAD) continue;
          const v = Math.hypot(s.vx, s.vy) || 1, nx = s.vx / v, ny = s.vy / v;
          const m = AMMO[s.type];
          if (o.size > s.power && !m.blast) {
            this.clank(s, o);
            if (!this.demo) this.popup(o.x, o.y - o.r - 8, 'MUY GRANDE!', '#c8d0dc');
            if (m.freeze || --s.hits <= 0) { this.spend(s, nx, ny); break; }
            continue;
          }
          this.fx.link(s, o);
          this.breakBody(o, ++s.chain, nx, ny - 0.3, 170);
          if (m.fire) this.boom(o.x, o.y, m.fire + o.size * 4, s.chain, m.c, s.power);
          if (--s.hits <= 0) { this.spend(s, nx, ny); break; }
        }
      }
    }
    // rompe todo lo que hay en un radio
    boom(x, y, rad, chain, color, power) {
      const max = power === 1 ? 1 : 3; // una explosión rompe de todo, salvo la de algo pequeño
      this.fx.blast(x, y, rad, color);
      this.shake = Math.max(this.shake, rad > 60 ? 4 : 2);
      R.audio.play('big');
      for (const o of [...this.bodies]) {
        const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1;
        if (!o.dead && !o.shot && o.kind === 'chunk' && !(o.armed > 0) && o.size <= max && d < rad + o.r) this.breakBody(o, chain + 1, dx / d, dy / d - 0.4, 150);
      }
    }
    // la munición se gasta: explota, congela o se rompe sin más
    spend(s, nx, ny) {
      const m = AMMO[s.type], c = s.chain;
      this.breakBody(s, c, -nx * 0.4, -0.8, 120);
      if (m.blast) this.boom(s.x, s.y, m.blast + s.size * 7, c, m.c, s.power);
      if (!m.freeze) return;
      const rad = m.freeze + s.size * 7;
      this.fx.blast(s.x, s.y, rad, m.c, true);
      R.audio.play('freeze');
      for (const o of this.bodies) if (!o.dead && !o.shot && o.kind === 'chunk' && !(o.armed > 0) && Math.hypot(o.x - s.x, o.y - s.y) < rad + o.r) o.frozen = FREEZE_TIME;
    }
    // la máquina apunta sola en la pantalla de título
    demoSling(dt) {
      if (!this.held) return;
      this.aimT += dt;
      if (this.aimT < 0.5) return;
      const t = this.bodies.filter((b) => b.kind === 'chunk' && b.y > 10 && b.y < this.heldY - 20 && b.x > 0 && b.x < this.W)[0];
      const T = t ? Math.hypot(t.x - this.robot.x, t.y - this.heldY) / SHOT_SPEED : 0;
      this.launch(t ? Math.max(-MAX_TILT, Math.min(MAX_TILT, Math.atan2(t.x + t.vx * T - this.robot.x, this.heldY - t.y - t.vy * T))) : 0);
    }
    // trayectoria con sus rebotes y lo que hará al dar: cada munición se ve distinta antes de soltar
    drawPath(ctx, a, thin) {
      const m = AMMO[this.held.type], s = this.shotFrom(a), dt = 1 / 120, T = (this.up.escudo ? 1.5 : 1) * (thin ? 0.6 : 1);
      const seen = new Set(), ring = (x, y, r) => {
        const n = Math.ceil(r * 1.6);
        for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2 + this.time * 2; ctx.fillRect(R.snap(x + Math.cos(q) * r), R.snap(y + Math.sin(q) * r), 1.5, 1.5); }
      };
      let hits = m.hits(this.held.size);
      for (let i = 1; i < T * 120; i++) {
        s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.x < s.r) { s.x = s.r; s.vx = Math.abs(s.vx) * 0.9; }
        if (s.x > this.W - s.r) { s.x = this.W - s.r; s.vx = -Math.abs(s.vx) * 0.9; }
        this.ceiling(s);
        const o = this.bodies.find((b) => b.kind === 'chunk' && !b.shot && !(b.armed > 0) && !seen.has(b) && Math.hypot(b.x - s.x, b.y - s.y) < b.r + s.r + HIT_PAD);
        if (o) {
          const big = o.size > this.held.size && !m.blast;
          if (!big) seen.add(o);
          ctx.globalAlpha = 1; ctx.fillStyle = big ? '#ff6b6b' : m.c;
          if (big) {
            // aspa: no lo va a romper, solo rebota
            for (let q = -4; q <= 4; q += 0.5) { ctx.fillRect(R.snap(o.x + q), R.snap(o.y + q), 1.5, 1.5); ctx.fillRect(R.snap(o.x + q), R.snap(o.y - q), 1.5, 1.5); }
            if (m.freeze) ring(s.x, s.y, m.freeze + this.held.size * 7);
            this.deflect(s, o);
            if (m.freeze || --hits <= 0) break;
            continue;
          }
          for (const [ux, uy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            const q = o.r + 4, x = R.snap(o.x + ux * q), y = R.snap(o.y + uy * q);
            ctx.fillRect(ux < 0 ? x : x - 3, y, 4, 1); ctx.fillRect(x, uy < 0 ? y : y - 3, 1, 4);
          }
          if (m.fire) ring(o.x, o.y, m.fire + o.size * 4);
          if (m.blast || m.freeze) ring(s.x, s.y, (m.blast || m.freeze) + this.held.size * 7);
          if (--hits <= 0) break;
        }
        if (i % (m.speed ? 1 : thin ? 7 : 5)) continue; // el metal, una línea continua
        ctx.globalAlpha = 1 - (i / (T * 120)) * 0.7;
        const z = thin ? 1 : 2;
        ctx.fillStyle = '#14161f'; ctx.fillRect(R.snap(s.x) - 1, R.snap(s.y) - 1, z + 1, z + 1);
        ctx.fillStyle = m.c; ctx.fillRect(R.snap(s.x) - 0.5, R.snap(s.y) - 0.5, z, z);
      }
      ctx.globalAlpha = 1;
    }
    drawSling(ctx) {
      const rb = this.robot, gy = this.groundY, h = this.held, rx = R.snap(rb.x);
      if (!h) {
        // imán abierto
        if (rb.stun > 0 || this.phase !== 'cae') return;
        ctx.globalAlpha = 0.45 + 0.15 * Math.sin(this.time * 6);
        R.blit(ctx, R.shieldSprite(this.shieldR), rx - this.shieldR - 2, this.shieldCY - this.shieldR - 2);
        ctx.globalAlpha = 1;
        this.fx.drawShield(ctx, rx, this.shieldCY, this.shieldR);
        return;
      }
      const aiming = !!this.anchor && this.aimT > GRACE, a = aiming ? this.aimAngle() : 0;
      if (aiming) {
        this.angles(a).forEach((q, i, all) => this.drawPath(ctx, q, all.length > 1));
        ctx.globalAlpha = 1;
      }
      // el meteorito tira de las gomas hacia atrás
      const pull = aiming ? Math.min(7, 2 + Math.hypot(this.finger.x - this.anchor.x, this.finger.y - this.anchor.y) / 6) : 0;
      const hx = rx - Math.sin(a) * pull, hy = this.heldY + Math.cos(a) * pull * 0.7;
      const spr = R.meteorSprites[h.type][h.size][h.spr], top = gy - R.ROBOT_H + 3;
      for (const side of [-1, 1]) {
        const x0 = rx + side * 11, y0 = top - 9, x1 = hx + side * h.r * 0.8, y1 = hy + h.r * 0.5, n = 24;
        ctx.fillStyle = '#14161f'; ctx.fillRect(x0 - 1.5, y0 - 1, 3, 13);
        ctx.fillStyle = '#c8d0dc'; ctx.fillRect(x0 - 0.5, y0, 1, 11);
        ctx.fillStyle = R.shieldColor;
        for (let i = 0; i <= n; i++) ctx.fillRect(R.snap(x0 + ((x1 - x0) * i) / n) - 0.5, R.snap(y0 + ((y1 - y0) * i) / n), 1, 1);
      }
      R.blit(ctx, spr, R.snap(hx) - spr.width / R.PX / 2, R.snap(hy) - spr.height / R.PX / 2);
      // qué munición es: aro de su color y nombre
      const m = AMMO[h.type];
      ctx.fillStyle = m.c;
      for (let i = 0; i < 10; i++) { const q = (i / 10) * Math.PI * 2 + this.time * 4; ctx.fillRect(R.snap(hx + Math.cos(q) * (h.r + 3)), R.snap(hy + Math.sin(q) * (h.r + 3)), 1.5, 1.5); }
      if (!this.demo) {
        const half = (R.textWidth(m.text) / 2 + 3) * this.zoom;
        this.text(ctx, m.text, Math.max(half, Math.min(this.W - half, rx)), gy + 11 * this.zoom, m.c, 'center');
      }
      // lo que queda de cámara lenta
      if (aiming && this.slowT < SLOW_MAX && !this.demo) {
        const w = 24 * (1 - this.slowT / SLOW_MAX);
        ctx.fillStyle = '#14161f'; ctx.fillRect(rx - 13, gy + 4, 26, 3);
        ctx.fillStyle = R.shieldColor; ctx.fillRect(rx - 12, gy + 4.5, w, 2);
      }
    }

    // ---------- cuerda ----------
    throwRope() {
      if (this.ropes.length >= this.maxRopes) return; // hasta que no acaba la anterior no hay otra
      this.ropes.push({ x: this.robot.x, y: this.groundY - R.ROBOT_H });
      this.robot.fire = false;
      R.audio.play('rope');
    }
    // toda la cuerda rompe, no solo la punta; se gasta con lo primero que toca o al llegar arriba
    updateRopes(dt) {
      const foot = this.groundY - 4;
      for (const p of this.ropes) {
        p.y -= ROPE_SPEED * dt;
        let hit = null;
        for (const b of this.bodies) {
          if (b.dead || b.kind !== 'chunk' || Math.abs(b.x - p.x) > b.r + ROPE_PAD || b.y + b.r < p.y || b.y - b.r > foot) continue;
          if (!hit || b.y > hit.y) hit = b;
        }
        if (hit) {
          this.breakBody(hit, 1, 0, -1, 100);
          this.particles(p.x, hit.y, 6, [R.shieldColor, '#ffffff'], 60, 0.3, 0);
        }
        if (hit || p.y <= 0) {
          p.dead = true;
          for (let y = Math.max(0, p.y); y < foot; y += 7) this.particles(p.x, y, 1, [R.shieldColor], 14, 0.25, 0);
        }
      }
      this.ropes = this.ropes.filter((p) => !p.dead);
    }
    // el trozo bota; devuelve false cuando ya no le quedan botes
    hop(b) {
      if (!(b.hops > 0)) return false;
      b.hops--;
      b.y = this.groundY - b.r; b.vy = -HOP_V[b.size];
      this.particles(b.x, this.groundY - 1, 3, ['#8a7a6c', '#5a4d44'], 25, 0.3);
      R.audio.play('hop', b.size);
      return true;
    }
    drawRopes(ctx) {
      const gy = this.groundY, rb = this.robot;
      // guía de puntería
      if (!this.demo && this.driving && this.phase === 'cae' && rb.stun <= 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        for (let y = gy - R.ROBOT_H - 6; y > 45 * this.zoom; y -= 8) ctx.fillRect(R.snap(rb.targetX), y, 0.5, 2);
      }
      for (const p of this.ropes) {
        const x = R.snap(p.x), top = R.snap(p.y);
        for (let y = top + 4; y < gy - 4; y += 1) {
          const w = R.snap(Math.sin(y * 0.45 + this.time * 30) * 1.2);
          ctx.fillStyle = '#14161f'; ctx.fillRect(x + w - 1, y, 2.5, 1);
          ctx.fillStyle = y % 4 < 2 ? '#ffffff' : R.shieldColor; ctx.fillRect(x + w - 0.5, y, 1.5, 1);
        }
        // garfio
        ctx.fillStyle = '#14161f'; ctx.fillRect(x - 3.5, top + 1, 7.5, 4); ctx.fillRect(x - 1.5, top - 1.5, 3.5, 6);
        ctx.fillStyle = '#e8eef8'; ctx.fillRect(x - 0.5, top - 1, 1.5, 6);
        ctx.fillRect(x - 3, top + 1.5, 1, 2.5); ctx.fillRect(x + 2.5, top + 1.5, 1, 2.5); ctx.fillRect(x - 2.5, top + 3.5, 5.5, 1);
      }
    }

    // algo grande te cae encima sin escudo: golpe y aturdimiento
    bump(b) {
      this.robot.stun = 0.8;
      this.dropHeld();
      if (this.wide) { this.robot.safe = 0.8 + SAFE_TIME; this.robot.fire = false; }
      this.breakBody(b, 0, 0, -1, 70);
      this.popup(this.robot.x, this.groundY - 44, 'GOLPE!', '#ff6b6b', 2);
      this.shake = 3;
      R.audio.play('stun');
      if (navigator.vibrate) navigator.vibrate(60);
    }

    hitShield(b, dx, dy, dist) {
      const nx = dx / (dist || 1), ny = Math.min(dy / (dist || 1), -0.55);
      this.breakBody(b, 1, nx, ny, b.size >= 2 ? 190 : 140);
      this.fx.shieldHit(nx, ny);
      this.particles(b.x, b.y + b.r, 6, ['#5ff4ff', '#ffffff'], 60, 0.3, 0);
    }

    hitGround(b) {
      b.dead = true;
      if (b.kind === 'grain') {
        this.settle(b.mat, b.x);
        return;
      }
      const col = R.METEOR_COLORS[b.type];
      if (b.type === 'gas') { this.particles(b.x, this.groundY - 2, 10, [col.light, col.base], 30, 0.7, -10); return; }
      this.crush(b.x, b.size);
      if (b.size === 1 && b.gen > 0 && this.up.cesta) {
        // red de suelo: los trozos que has roto dejan material aunque no los remates
        this.settle(this.matOf(b.type), b.x + rand(-2, 2));
        this.particles(b.x, this.groundY - 1, 4, [col.light, col.base], 25, 0.3);
        return;
      }
      this.stats.lostGround++;
      if (this.city && !this.demo) this.hitTown(b);
      this.particles(b.x, this.groundY - 1, 4 + b.size * 4, ['#5a4d44', '#4a3f37', col.base], 50, 0.5);
      if (b.size >= 2) {
        R.stampCrater(this.bg, b.x, this.groundY, b.size);
        R.audio.play('thud');
        this.shake = Math.max(this.shake, b.size);
      }
    }

    // lo que llega al suelo golpea el pueblo según su tamaño
    hitTown(b) {
      const h = this.city.hit(b.x - this.W / 2 + 90, b.size, this.townRun);
      if (!h) return;
      const ruin = h.state === R.CITY_RULES.RUIN;
      const text = ruin ? 'DESTRUIDO!' : 'AVERIA!';
      const half = R.textWidth(text, 2) / 2 + 3;
      this.popup(Math.max(half, Math.min(this.W - half, b.x)), this.groundY - 40, text, ruin ? '#ff6b6b' : '#ffb347', 2);
      this.particles(b.x, this.groundY - 10, 16, ['#ffb347', '#ff6b3d', '#5a5560'], 60, 0.7);
      this.shake = Math.max(this.shake, ruin ? 4 : 2.5);
      R.audio.play('big');
      if (navigator.vibrate) navigator.vibrate(ruin ? 90 : 40);
    }

    end(reason) {
      if (this.ended) return;
      this.ended = true; this.endReason = reason; this.endT = 0;
      this.robot.shield = this.robot.fire = false; this.pointerActive = false; this.ropes = []; this.held = this.anchor = null;
      R.audio.play('end');
    }

    result() {
      return {
        cargo: Object.assign({}, this.cargo), load: this.load, capacity: this.capacity,
        time: this.time, reason: this.endReason, bestChain: this.bestChain,
        stats: Object.assign({}, this.stats), atm: this.atm, town: this.townRun,
      };
    }

    // ---------- bucle ----------
    update(dt) {
      const rb = this.robot;
      // al romper algo grande todo se congela un instante
      if (this.fx.stop > 0 && !this.ended) { this.fx.stop -= dt; return; }
      // cámara lenta mientras se apunta, con un límite para que no se pueda abusar
      if (this.held && this.anchor && !this.ended) {
        this.aimT += dt;
        if (this.aimT <= GRACE) this.anchor = Object.assign({}, this.finger);
        this.slowT += dt;
        if (this.slowT < SLOW_MAX) dt *= SLOW;
      }
      this.updateFx(dt);
      if (this.ended) {
        this.endT += dt;
        if (this.endT > 1.6 && !this.reported) { this.reported = true; this.onEnd(this.result()); }
        return;
      }
      this.time += dt;
      if (this.hintT > 0) this.hintT -= dt;
      if (this.lesson) this.updateLesson(dt);

      if (this.phase === 'recoge') {
        this.phaseT += dt;
        if (this.phaseT > 0.6 && this.collect(dt) && !this.fx.fly.length) this.endWave();
        return;
      }
      this.waveT += dt;
      const falling = this.waveT < this.waveLen;
      if (!falling && !this.bodies.length && this.held) this.dropHeld();
      if (!falling && !this.bodies.length) {
        this.phase = 'recoge'; this.phaseT = 0; this.sweep = 0; this.got = emptyCargo();
        this.fx.startCollect();
        rb.shield = rb.fire = false; rb.stun = rb.safe = 0; this.ropes = [];
        return;
      }

      // aparición de meteoritos
      const rate = (0.9 + 1.3 * Math.min(1, (this.wave + this.waveT / this.waveLen) / this.waves)) * (this.rope ? ROPE_RATE : this.sling ? SLING_RATE : 1);
      if (falling) this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawnMeteor(); this.spawnT = rand(0.75, 1.75) / rate; }
      if (falling) this.burstT -= dt;
      if (this.burstT <= 0 && !this.demo && !this.lesson) {
        this.burstLeft = this.wide ? 4 : 6; this.burstT = rand(18, 26);
        this.popup(this.W / 2, 60 * this.zoom, 'LLUVIA FUERTE', '#ffb347', 2);
        R.audio.play('burst');
      }
      if (this.burstLeft > 0) {
        this.burstTick -= dt;
        if (this.burstTick <= 0) { this.spawnMeteor(); this.burstLeft--; this.burstTick = 0.22; }
      }

      // demo de la pantalla de título: el robot juega solo
      if (this.demo) {
        let low = null;
        for (const b of this.bodies) if (b.kind === 'chunk' && b.vy > 0 && (!low || b.y > low.y)) low = b;
        if (this.sling) { this.pointerActive = true; this.demoSling(dt); }
        else if (!this.rope) rb.shield = !!low;
        else if (low && !this.ropes.length) rb.fire = true;
        if (low) this.aim(this.sling ? this.landing(low) : low.x + low.vx * 0.4);
      }

      // robot: solo se mueve mientras atiende al dedo
      if (rb.stun > 0) {
        rb.stun -= dt;
        if (Math.random() < 0.3) this.particles(rb.x + rand(-5, 5), this.groundY - 22, 1, ['#ffd24d', '#ffffff'], 30, 0.3);
      }
      if (rb.safe > 0) rb.safe -= dt;
      if (this.driving && rb.stun <= 0) {
        const d = rb.targetX - rb.x, step = this.speed * dt;
        if (this.ice > 0) {
          // sobre el hielo cuesta arrancar y cuesta frenar
          this.slip += (Math.max(-1, Math.min(1, d / 14)) * this.speed - this.slip) * Math.min(1, dt * 3.2);
          rb.x += this.slip * dt;
        } else rb.x += Math.abs(d) <= step ? d : Math.sign(d) * step;
        rb.x = Math.max(11, Math.min(this.W - 11, rb.x));
        if (Math.abs(d) > 1) rb.walk += dt;
        // llega (o pasa por encima, si patina) y lanza
        const left = rb.targetX - rb.x;
        if (rb.fire && (Math.abs(left) < 1.5 || left * d < 0)) this.throwRope();
      }
      if (this.rope) this.updateRopes(dt);

      const shieldOn = rb.shield && rb.stun <= 0;
      const scy = this.shieldCY;
      if (this.up.iman) this.pullGround(dt);
      if (this.def.wind && !this.demo) this.updateWind(dt, falling);
      if (this.def.cold && !this.demo) this.updateIce(dt, falling);

      const n = this.bodies.length;
      for (let i = 0; i < n; i++) {
        const b = this.bodies[i];
        if (b.dead) continue;
        if (b.frozen > 0) { b.frozen -= dt; continue; }
        b.vy += (b.kind === 'grain' ? GRAV : b.g) * dt;
        if (this.wind > 0) b.vx += this.windDir * (b.kind === 'grain' ? 90 : 60 / b.size) * dt;
        if (b.gx) b.vx += b.gx * dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
        // lo que viene de fuera no choca con el borde al entrar
        if (b.entering && ((b.x >= b.r && b.x <= this.W - b.r) || b.vx * (this.W / 2 - b.x) <= 0)) b.entering = false;
        if (b.armed > 0) b.armed -= dt;
        if (!b.entering && b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.9; b.gx = 0; }
        if (!b.entering && b.x > this.W - b.r) { b.x = this.W - b.r; b.vx = -Math.abs(b.vx) * 0.9; b.gx = 0; }

        // chispas que suelta la estela
        if (b.kind === 'chunk' && b.gen === 0 && b.type !== 'gas' && Math.random() < 0.15) {
          const back = b.r * rand(1, 2.5);
          this.parts.push({ x: b.x + rand(-b.r, b.r) * 0.6 - (this.wide ? (back * b.vx) / b.vy : 0), y: b.y - back, vx: rand(-8, 8), vy: -5, life: 0.4, max: 0.4, g: 0, c: Math.random() < 0.5 ? '#ffd048' : '#fc8024' });
        }
        if (b.burnY && b.y > b.burnY) {
          b.dead = true; this.stats.burned++;
          this.particles(b.x, b.y, 8, ['#ffb347', '#ff6b3d', '#ffe08a'], 25, 0.5, -20);
          continue;
        }

        if (b.vy > 0) {
          // los granos atraviesan el escudo y se quedan en el suelo
          if (b.kind === 'chunk' && shieldOn) {
            const dx = b.x - rb.x, dy = b.y - scy, dist = Math.hypot(dx, dy);
            if (dy < 3 && dist < this.shieldR + b.r) { this.hitShield(b, dx, dy, dist); continue; }
          } else if (b.kind === 'chunk' && b.size >= 2 && b.type !== 'gas' && !this.demo && rb.stun <= 0 && rb.safe <= 0 &&
            (!this.sling || this.held) && Math.abs(b.x - rb.x) < 7 + b.r && b.y + b.r >= this.groundY - R.ROBOT_H + 2) { this.bump(b); continue; }
        }
        // el imán: atrapa lo que viene del cielo y los trozos medianos, y deshace los pequeños; con las manos llenas, lo grande golpea
        if (this.sling && b.vy > 0 && b.kind === 'chunk' && rb.stun <= 0 && (b.size === 1 || !this.held)) {
          const crumb = b.size === 1 && (b.gen > 0 || this.held);
          const dx = b.x - rb.x, dy = b.y - scy, dist = Math.hypot(dx, dy);
          if (dy < 3 && dist < this.shieldR + b.r) {
            if (crumb) this.hitShield(b, dx, dy, dist); else this.grab(b);
            continue;
          }
        }
        if (b.y + b.r >= this.groundY && !this.hop(b)) this.hitGround(b);
      }

      if (this.sling) this.updateShots();

      // roturas en cadena: un trozo "armado" rompe lo que toca
      for (let i = 0; i < this.bodies.length; i++) {
        const a = this.bodies[i];
        if (a.dead || a.kind !== 'chunk' || !(a.armed > 0)) continue;
        for (let j = 0; j < this.bodies.length; j++) {
          const o = this.bodies[j];
          if (o === a || o.dead || o.shot || o.kind !== 'chunk' || o.gen === a.gen) continue;
          const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy);
          if (d < a.r + o.r) {
            if (this.sling && a.size < o.size) { this.clank(a, o); continue; }
            const nx = dx / (d || 1), ny = dy / (d || 1);
            const c = a.chain + 1;
            this.fx.link(a, o);
            this.breakBody(o, c, nx, Math.min(ny, 0.2) - 0.5, 140);
            this.breakBody(a, c, -nx, -0.7, 110);
            break;
          }
        }
      }
      this.bodies = this.bodies.filter((b) => !b.dead && b.y < this.H + 20);

    }

    // imán: el material cercano resbala poco a poco hacia el robot
    pullGround(dt) {
      this.pullT = (this.pullT || 0) + dt;
      if (this.pullT < 0.12) return;
      this.pullT = 0;
      const rc = Math.floor(this.robot.x / CW);
      this.slide((c) => (Math.abs(rc - c) < 3 || Math.abs(rc - c) > 15 ? 0 : Math.sign(rc - c)));
    }
    // mueve el material una columna; dir(c) dice hacia dónde
    slide(dir) {
      const p = this.piles;
      for (const g of this.ground) {
        const d = dir(g.c), to = g.c + d;
        if (!d || to < 0 || to >= p.length || p[to] > p[g.c]) continue; // no trepa por montones más altos
        p[g.c]--; p[to]++; g.c = to;
      }
    }

    // tormenta de arena: durante 5 s el viento empuja lo que cae y arrastra los montones
    updateWind(dt, falling) {
      if (this.wind <= 0) {
        if (falling) this.windT -= dt;
        if (this.windT > 0) return;
        this.wind = 5; this.windT = rand(9, 14); this.windDir = Math.random() < 0.5 ? -1 : 1; this.blowT = 0;
        this.popup(this.W / 2, 74 * this.zoom, this.windDir > 0 ? 'VIENTO >>>' : '<<< VIENTO', '#f5dc9a', 2);
        R.audio.play('steam');
        return;
      }
      this.wind -= dt;
      this.blowT += dt;
      if (this.blowT > 0.3) { this.blowT = 0; this.slide(() => this.windDir); }
      for (let i = 0; i < 2; i++) this.parts.push({ x: this.windDir > 0 ? -2 : this.W + 2, y: rand(20, this.groundY), vx: this.windDir * rand(140, 240), vy: rand(-4, 8), life: 1.2 * this.zoom, max: 1.2 * this.zoom, g: 0, c: Math.random() < 0.5 ? '#f5dc9a' : '#c79a5b' });
    }

    // ventisca: durante 5 s nieva fuerte, el suelo se hiela y el robot patina
    updateIce(dt, falling) {
      if (this.ice <= 0) {
        if (falling) this.iceT -= dt;
        if (this.iceT > 0) return;
        this.ice = 5; this.iceT = rand(10, 15); this.slip = 0; this.windDir = Math.random() < 0.5 ? -1 : 1;
        this.popup(this.W / 2, 74 * this.zoom, 'VENTISCA: PATINAS!', '#c8f4ff', 1);
        R.audio.play('steam');
        return;
      }
      this.ice -= dt;
      for (let i = 0; i < 5; i++) this.parts.push({ x: rand(-30, this.W + 30), y: -2, vx: this.windDir * rand(40, 90), vy: rand(110, 190), life: 2 * this.zoom, max: 2 * this.zoom, g: 0, c: Math.random() < 0.6 ? '#ffffff' : '#b8e4ff' });
    }

    gotTotal() { let n = 0; for (const m of R.MATS) n += this.got[m]; return n; }
    gotX() { return Math.max(24, Math.min(this.W - 24, this.robot.x)); }

    endWave() {
      if (this.demo) { this.cargo = emptyCargo(); this.load = 0; }
      const got = this.gotTotal();
      if (got) {
        this.popup(this.gotX(), this.groundY - 51, '+' + got, '#3ddc84', 2);
        this.fx.showTally(this.got, this.robot.x);
        R.audio.play('catch');
      }
      if (this.load >= this.capacity) return this.end('BODEGA LLENA');
      if (++this.wave >= this.waves) {
        if (!this.demo) return this.end('FIN DE LA LLUVIA');
        this.wave = 0;
      }
      this.phase = 'cae'; this.waveT = 0; this.spawnT = 0.5;
      this.robot.shield = this.pointerActive && !this.wide; // si no has soltado el dedo, sigues con el escudo
      if (this.robot.shield) R.audio.play('shield');
    }

    // cada paso de la lección se supera haciéndolo
    updateLesson(dt) {
      const l = this.lesson;
      l.t += dt;
      const ok = [this.stats.broken >= 3, this.ground.length >= 12, this.wave >= 1, l.t > 5][l.step];
      if (ok) { l.step++; l.t = 0; if (l.step < 4) R.audio.play('chain', l.step); }
    }
    drawLesson(ctx, W) {
      const text = [
        this.sling ? (this.held ? ['ARRASTRA HACIA ATRAS PARA APUNTAR', 'AL SOLTAR LO LANZAS A LOS DEMAS'] : ['PONTE DEBAJO DE UN METEORITO', 'TU IMAN LO ATRAPA']) :
        this.rope ? ['ARRASTRA ABAJO PARA MOVERTE', 'AL SOLTAR LANZAS LA CUERDA'] : ['PON EL DEDO ABAJO Y MUEVETE', 'EL ESCUDO ROMPE LOS METEORITOS'],
        ['EL MATERIAL SE QUEDA EN EL SUELO', this.rope ? 'LOS TROZOS REBOTAN: REMATALOS' : 'ROMPE MAS Y HAZ MONTONES'],
        this.phase === 'recoge' ? ['YA NO CAE NADA', 'EL ROBOT RECOGE LO DEL SUELO'] : ['QUE NO CAIGAN LOS GRANDES!', 'APLASTAN EL MATERIAL QUE HAY DEBAJO'],
        ['OTRA OLEADA!', 'PROTEGE TUS MONTONES'],
      ][this.lesson.step];
      if (!text) return;
      ctx.fillStyle = 'rgba(5,6,12,0.7)';
      ctx.fillRect(0, 34, W, 25);
      R.drawText(ctx, text[0], W / 2, 39, this.lesson.step === 2 ? '#f2c14e' : '#5ff4ff', 'center');
      R.drawText(ctx, text[1], W / 2, 49, '#ffffff', 'center');
    }

    updateFx(dt) {
      this.fx.update(dt, this.robot.x);
      for (const p of this.parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
      this.parts = this.parts.filter((p) => p.life > 0);
      for (const p of this.popups) { p.y -= 14 * dt; p.life -= dt * 0.8; }
      this.popups = this.popups.filter((p) => p.life > 0);
      this.shake = this.fx.calm ? 0 : Math.max(0, this.shake - dt * 10);
    }

    // ---------- dibujo ----------
    // texto dentro del mundo, al mismo tamaño en pantalla con cualquier cámara
    text(ctx, str, x, y, color, align, s) {
      const z = this.zoom;
      ctx.save(); ctx.scale(z, z);
      R.drawText(ctx, str, x / z, y / z, color, align, s);
      ctx.restore();
    }
    draw(ctx) {
      const W = this.W, gy = this.groundY, rb = this.robot;
      ctx.save();
      if (this.shake > 0.2) ctx.translate(Math.round(rand(-1, 1) * this.shake), Math.round(rand(-1, 1) * this.shake));
      R.blit(ctx, this.bg, 0, 0);
      if (this.oldBg) {
        const a = 1 - Math.max(0, this.time - 0.6) / 2;
        if (a > 0) { ctx.globalAlpha = a; R.blit(ctx, this.oldBg, 0, 0); ctx.globalAlpha = 1; } else this.oldBg = null;
      }
      if (this.city) {
        if (this.townVersion !== this.city.version) { this.town = R.drawTownLayer(this.city, W); this.townVersion = this.city.version; }
        R.blit(ctx, this.town, 0, gy - R.TOWN_H);
      }

      // franja táctil
      if (!this.demo) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
        if (!this.everTouched || this.hintT > 0) {
          this.text(ctx, this.sling ? 'MUEVETE CON EL DEDO AQUI' : this.rope ? 'ARRASTRA AQUI Y SUELTA' : 'MANTEN EL DEDO AQUI', W / 2, gy + 22 * this.zoom, this.hintT > 0 ? '#ffd24d' : `rgba(255,255,255,${0.35 + 0.5 * pulse})`, 'center');
        }
        ctx.fillStyle = this.driving ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(0, gy + 2, W, this.H - gy - 2);
      }

      // material en el suelo
      const h = {};
      for (const g of this.ground) {
        const k = (h[g.c] = (h[g.c] || 0) + 1);
        // los montones tiemblan cuando la tolva se acerca; el grano recién caído brilla
        const near = this.phase === 'recoge' && this.phaseT > 0.6 && Math.abs(g.c * CW + 1 - rb.x) < 20;
        const gx = g.c * CW + (near && !this.fx.calm ? Math.round(rand(-0.8, 0.8)) : 0);
        const y = gy - k * CW;
        ctx.fillStyle = '#1a1018';
        ctx.fillRect(gx, y, CW, CW);
        ctx.fillStyle = this.time - g.t < 0.08 ? '#ffffff' : R.MAT_INFO[g.mat].color;
        ctx.fillRect(gx, y, CW - 0.5, CW - 0.5);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(gx + 1.5, y + 1.5, 1, 1);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(gx, y, CW - 0.5, 0.5); ctx.fillRect(gx, y, 0.5, 1.5);
      }
      // aviso: dónde va a aplastar algo grande, o un mediano sin más botes
      if (!this.demo) for (const b of this.bodies) {
        if (b.kind !== 'chunk' || !(b.size === 3 || (b.size === 2 && b.hops === 0)) || b.type === 'gas' || b.vy <= 0) continue;
        ctx.fillStyle = Math.floor(this.time * 8) % 2 ? '#ff6b6b' : '#8f2f35';
        const lx = Math.round(this.landing(b)), x0 = Math.max(0, lx - CRUSH[b.size]);
        ctx.fillRect(x0, gy, Math.min(W, lx + CRUSH[b.size]) - x0, 2);
      }

      // cuerpos
      for (const b of this.bodies) {
        if (b.kind === 'grain') {
          const x = R.snap(b.x) - 1, y = R.snap(b.y) - 1;
          ctx.fillStyle = '#1a1018'; ctx.fillRect(x - 0.5, y - 0.5, 3, 3);
          ctx.fillStyle = R.MAT_INFO[b.mat].color; ctx.fillRect(x, y, 2, 2);
          ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x, y, 1, 0.5);
        } else {
          const base = R.meteorSprites[b.type][b.size][b.spr], s = b.frozen > 0 && (b.frozen > 0.7 || Math.floor(b.frozen * 12) % 2) ? icedSprite(base) : base, tr = R.trailSprites[b.type][b.size];
          // la estela, solo en lo que cae del cielo
          if (tr && b.gen === 0 && !(b.frozen > 0)) {
            const f = tr[Math.floor(this.time * 11 + b.spr) % R.TRAIL_FRAMES];
            if (this.wide) {
              // la estela apunta hacia el sitio del que viene
              ctx.save();
              ctx.translate(R.snap(b.x), R.snap(b.y)); ctx.rotate(Math.atan2(-b.vx, b.vy));
              R.blit(ctx, f, -f.width / R.PX / 2, -b.r * 0.2 - f.height / R.PX);
              ctx.restore();
            } else R.blit(ctx, f, R.snap(b.x) - f.width / R.PX / 2, R.snap(b.y - b.r * 0.2) - f.height / R.PX);
          }
          R.blit(ctx, s, R.snap(b.x) - s.width / R.PX / 2, R.snap(b.y) - s.height / R.PX / 2);
          if (b.armed > 0 && b.chain >= 1) {
            ctx.fillStyle = 'rgba(255,230,150,0.9)';
            ctx.fillRect(Math.round(b.x), Math.round(b.y - b.r - 1), 1, 1);
          }
        }
      }

      if (this.rope) this.drawRopes(ctx);

      // robot
      const rx = R.snap(rb.x), top = gy - R.ROBOT_H;
      const stunned = rb.stun > 0;
      const tread = Math.floor(rb.walk * 14) % 2;
      const bob = (this.driving || this.phase === 'recoge') && tread ? 0.5 : 0;
      const jit = stunned ? Math.round(rand(-1, 1)) : 0;
      const going = this.driving ? rb.targetX - rb.x : 0;
      const pose = stunned ? 'stun' : this.phase === 'recoge' ? 'hopper' : going > 2 ? 'right' : going < -2 ? 'left' : this.time % 3.4 < 0.12 ? 'blink' : 'idle';
      // parpadea mientras se recupera de un golpe
      if (!(rb.safe > 0 && !stunned && Math.floor(this.time * 12) % 2)) R.drawRobot(ctx, R.robot[pose][tread], rx + jit, gy - bob);

      if (this.sling) this.drawSling(ctx);
      if (rb.shield && !stunned) {
        const cy = this.shieldCY, Rr = this.shieldR;
        const sh = R.shieldSprite(Rr);
        ctx.globalAlpha = Math.random() < 0.1 ? 0.8 : 1;
        R.blit(ctx, sh, rx - Rr - 2, cy - Rr - 2);
        ctx.globalAlpha = 1;
        this.fx.drawShield(ctx, rx, cy, Rr);
      } else if (this.phase === 'recoge') {
        // la tolva se despliega al empezar y se ensancha con cada grano que traga
        const bw = this.fx.gulp > 0 ? 11 : 10;
        const rows = Math.min(7, Math.floor(this.phaseT / 0.05));
        const wall = (color, w) => {
          ctx.fillStyle = color;
          for (let i = 0; i <= rows; i++) {
            const hx = Math.round(5 + (bw - 5) * (i / 7));
            ctx.fillRect(rx - hx - (w - 1), top - i, w, 1);
            ctx.fillRect(rx + hx, top - i, w, 1);
          }
        };
        wall('#14161f', 2);
        wall(this.fx.gulp > 0 ? '#ffe9a8' : '#f2c14e', 1);
        ctx.fillRect(rx - 5, top, 11, 1);
        // contenido de la cesta
        const fill = Math.min(5, rows, Math.ceil(((this.load - this.fx.inAir()) / this.capacity) * 5));
        const present = R.MATS.filter((mt) => this.cargo[mt] > 0);
        for (let row = 0; row < fill && present.length; row++) {
          const hx = Math.round(5 + (bw - 5) * ((row + 1) / 7)) - 1;
          for (let xx = -hx; xx <= hx; xx++) {
            ctx.fillStyle = R.MAT_INFO[present[Math.abs(xx * 7 + row * 3) % present.length]].color;
            ctx.fillRect(rx + xx, top - 1 - row, 1, 1);
          }
        }
      }

      if (this.wind > 0) {
        ctx.fillStyle = `rgba(217,168,92,${(0.16 * Math.min(1, this.wind, 5.5 - this.wind)).toFixed(3)})`;
        ctx.fillRect(0, 0, W, gy);
      }

      if (this.ice > 0) {
        const a = Math.min(1, this.ice, 5.5 - this.ice);
        ctx.fillStyle = `rgba(190,230,255,${(0.16 * a).toFixed(3)})`; ctx.fillRect(0, 0, W, gy);
        ctx.fillStyle = `rgba(214,246,255,${(0.85 * a).toFixed(3)})`; ctx.fillRect(0, gy, W, 1.5);
        ctx.fillStyle = `rgba(255,255,255,${(0.9 * a).toFixed(3)})`; for (let x = 4; x < W; x += 23) ctx.fillRect(x, gy, 9, 0.5);
      }

      this.fx.draw(ctx, rb.x);

      // partículas
      for (const p of this.parts) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
        ctx.fillStyle = p.c;
        ctx.fillRect(R.snap(p.x), R.snap(p.y), 1, 1);
      }
      ctx.globalAlpha = 1;

      for (const p of this.popups) {
        ctx.globalAlpha = Math.min(1, p.life * 4);
        const half = (R.textWidth(p.text, p.s) / 2 + 3) * this.zoom; // que no se corte en los bordes
        this.text(ctx, p.text, Math.max(half, Math.min(W - half, p.x)), p.y, p.color, 'center', p.s);
      }
      ctx.globalAlpha = 1;
      // cuenta en directo de lo recogido
      if (this.phase === 'recoge' && !this.ended) {
        const n = this.gotTotal() - this.fx.inAir();
        if (n > 0) this.text(ctx, '+' + n, this.gotX(), gy - 51 - (this.fx.gulp > 0.04 ? 1 : 0), '#3ddc84', 'center', 2);
      }
      this.fx.drawTally(ctx, W, this.zoom);
      ctx.restore();

      if (this.demo) return;
      ctx.save(); ctx.scale(this.zoom, this.zoom);
      this.drawHud(ctx, this.W / this.zoom, this.H / this.zoom);
      ctx.restore();
    }

    drawHud(ctx, W, H) {
      const left = Math.max(0, this.waveLen - this.waveT);
      const m = Math.floor(left / 60), s = Math.floor(left % 60);
      R.drawText(ctx, m + ':' + String(s).padStart(2, '0'), 5, 5, left < 6 ? '#ff6b6b' : '#ffffff', 'left', 2);

      if (!this.lesson && !this.ended) {
        const t = this.phase === 'recoge' ? 'RECOGIENDO...' : `OLEADA ${this.wave + 1}/${this.waves}`;
        R.drawText(ctx, t, 5, 28, this.phase === 'recoge' ? '#f2c14e' : '#ffffff');
      }

      // bodega segmentada por material
      const bw = 70, bx = W - bw - 5, by = 5;
      ctx.fillStyle = this.fx.gulp > 0 ? '#ffffff' : '#14101c'; ctx.fillRect(bx - 1, by - 1, bw + 2, 8);
      ctx.fillStyle = '#3a3444'; ctx.fillRect(bx, by, bw, 6);
      let x = bx;
      for (const mt of R.MATS) {
        const w = Math.round(((this.cargo[mt] - this.fx.inAir(mt)) / this.capacity) * bw);
        if (w > 0) { ctx.fillStyle = R.MAT_INFO[mt].color; ctx.fillRect(x, by, w, 6); x += w; }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(bx, by, x - bx, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(bx, by + 5, x - bx, 1);
      R.drawText(ctx, 'BODEGA ' + (this.load - this.fx.inAir()) + '/' + this.capacity, W - 5, by + 10, '#ffffff', 'right');
      R.drawText(ctx, 'ATM ' + Math.round(this.atm * 100) + '%', 5, 19, '#d8ecff');

      if (this.lesson && !this.ended) this.drawLesson(ctx, W);
      if (this.ended && !this.reported) {
        ctx.fillStyle = 'rgba(5,6,12,0.75)';
        ctx.fillRect(0, H / 2 - 20, W, 34);
        R.drawText(ctx, this.endReason, W / 2, H / 2 - 12, '#ffd24d', 'center', 2);
        R.drawText(ctx, 'CARGANDO LA BODEGA...', W / 2, H / 2 + 4, '#ffffff', 'center');
      }
    }
  }

  R.Rain = Rain;
})();
