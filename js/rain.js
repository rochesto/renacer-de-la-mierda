// Fase 1: LLUVIA.
// El imán del robot atrapa lo que le cae encima; arrastras hacia atrás para apuntar (el tiempo va
// despacio) y al soltar lo lanza contra los demás. El Laboratorio guarda el control original, un
// escudo que rompe lo que cae encima, para comparar.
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

  // control de tirachinas
  R.SLING_ZOOM = 1.5;        // la cámara se aleja: el mundo es 1,5 veces más ancho y más alto
  const SLING_MOVE = 1.2;    // el robot corre algo más que con el escudo, porque tiene más recorrido
  const SLING_FALL = 1.2;    // y lo que cae también, porque viene de más alto
  const SLANT = [0.4, 0.75]; // inclinación al caer: px de lado por cada px que baja (22-37 grados)
  const SAFE_TIME = 1.2;     // tras un golpe, segundos sin poder recibir otro
  const SLING_RATE = 0.8;    // meteoritos respecto al escudo
  const SHOT_SPEED = 430;    // velocidad de salida (px/s)
  const SHOT_G = 130;        // si no da a nada, vuelve a caer y se puede atrapar otra vez
  const SLOW = 0.18, SLOW_MAX = 1.8; // al apuntar, el tiempo va a este ritmo durante estos segundos
  const MASS = [0, 1, 2.6, 6]; // lo que pesa cada tamaño al chocar: lo pequeño desvía a lo grande
  const KNOCK_G = 70;        // gravedad de lo que se ha desviado, para que vuelva a caer
  const HIT_PAD = 3;         // margen del proyectil al dar
  const SLING_ARMED = 1.1;   // los trozos rompen en cadena más rato que con los otros controles
  const SLOW_OUT = 0.4;      // el tiempo vuelve a su ritmo poco a poco en este rato final
  // si atrapas con el dedo en marcha, no apunta hasta que se para, gira o baja (GRACE_MAX como mucho).
  // Soltar antes de GRACE no lanza: aún no te ha dado tiempo a ver qué tienes
  const GRACE = 0.12, GRACE_MAX = 0.3, STILL = 60;
  const PULL_X = 40, PULL_Y = 34; // recorrido que hace falta para apuntar; si el borde no lo deja, el tirón cuenta más
  const DEAD = 2;            // tirón de lado que se ignora, para poder tirar recto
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
    salt: { text: 'SAL: CRISTALES QUE PERSIGUEN', c: '#ffb4a8', hits: () => 1, seek: 3 },
    sat: { text: 'SATELITE: ATRAE A LOS DEMAS', c: '#5cf0c8', hits: () => 1, pull: 95 },
  };
  const ROCKET = { text: 'COHETE: EXPLOTA', c: '#ff8a3c', hits: () => 1, blast: 70 }; // pieza Cohete: el tiro explota, sea lo que sea
  const NOVA = { text: 'NOVA: LO ROMPE CASI TODO', c: '#d08cff', hits: () => 1, blast: 130 }; // pieza Nova: como el cohete, pero mucho más grande
  const TURBINE = 1.35, REACH = 10, DOWSE = 2, PACK = 1.4, FIRST_AID = 0.2; // Turbina, Superimán, Zahorí, Mochila y Botiquín
  const PELLET = { c: '#ffe08a', hits: () => 1 }; // perdigones del Trabuco
  const PELLET_A = 0.22;     // cuánto se abren (radianes)
  const MECHA = 40;          // radio de la explosión de la Mecha
  const STEER = 6, STEER_R = 120; // Prisma: cuánto gira el tiro (rad/s) y desde dónde nota un meteorito
  const ALLY = { left: 9, gap: 1.6 }; // Aliado: cuántos rompe por oleada y cada cuánto
  // piezas con usos contados: en cada oleada, salvo el Casco, que es para toda la lluvia
  // Broca: los tiros que no estallan, congelan ni atraen siguen adelante después de romper algo de su tamaño
  const DRILL = 2, drills = (m) => !m.blast && !m.freeze && !m.seek && !m.pull;
  const USES = { cohete: 3, toldo: 3, trabuco: 5, casco: 3, nova: 1 };
  // BRAZOS Y HABILIDADES EN PRUEBA (Laboratorio): cfg.arm y cfg.skills
  // Pala: lo que cae rebota al tocarla. Sale según dónde da y hacia dónde corre el robot, y al romper algo vuelve a rebotar
  const BAT = { tilt: 0.95, run: 0.4, max: 1.2, wait: 0.3, up: 5, wide: 4, hits: 1, rally: 5, fast: 0.06, ahead: 0.75 }; // wait: segundos entre golpe y golpe; fast: lo que corre de más por cada golpe seguido
  // Impulso: un gesto rápido de lado. flick: velocidad del dedo (px/s)
  const DASH = { flick: 620, time: 0.2, speed: 760, wait: 2, safe: 0.4 };
  // Tiro dirigido: turn: cuánto gira (rad/s); full: velocidad del dedo con la que gira del todo; slow: ritmo del tiempo mientras se guía con el tirachinas
  const GUIDE = { time: 1.3, turn: 3.4, full: 260, slow: 0.55 };
  // Honda: lo atrapado gira. rad: distancia al robot; aim y back: vueltas (rad/s) cuando apunta hacia arriba y el resto del giro; hits: golpes de más que aguanta girando
  const SPIN = { rad: 21, aim: 3.4, back: 9, max: 1.2, hits: 2 };
  // Cargador: cuántas guarda, cuánto se abren al salir (radianes) y cuánto hay que bajar el dedo para lanzar antes de llenarlo
  const MAG = { max: 3, open: 0.1, pull: 9 };
  // Onda: roturas para cargarla, alcance, velocidad con la que sube cada tamaño y segundos entre los dos toques
  const WAVE = { need: 14, rad: 125, up: [0, 270, 230, 190], tap: 0.35 };
  R.ARMS = { tiro: { name: 'Tirachinas', text: 'El de siempre: atrapas, apuntas y sueltas.' }, pala: { name: 'Pala', text: 'Lo que cae rebota al tocarla. Sale hacia el lado de la pala en el que da, y más tumbado si vas corriendo. Al romper algo vuelve a rebotar: si la devuelves otra vez, aguanta más golpes. Mientras la pala baja, lo grande te puede dar.' },
    honda: { name: 'Honda', text: 'Lo que atrapas gira a tu alrededor y rompe lo que toca, y tú te sigues moviendo. Al levantar el dedo sale disparado hacia donde marcan los puntos; si en ese momento iba hacia abajo, espera a volver a subir.' },
    cargador: { name: 'Cargador', text: 'Guardas hasta 3 piedras sin dejar de moverte. Con la tercera apuntas como con el tirachinas y salen las tres juntas, cada una con su efecto. Para lanzar antes, baja el dedo. Si te golpean apuntando, las pierdes.' } };
  R.SKILLS = { impulso: { name: 'Impulso', text: 'Un gesto rápido de lado: aceleras sin recibir golpes y rompes lo pequeño y lo mediano que toques. Tarda 2 segundos en volver.' }, guiado: { name: 'Tiro dirigido', text: 'Mientras vuela lo que has lanzado, mueve el dedo de lado y se curva hacia ahí.' },
    onda: { name: 'Onda', text: 'Se carga rompiendo cosas. Con dos toques rápidos abajo, empuja hacia arriba todo lo que tengas cerca.' } };
  const shotAmmo = (s) => (s.rocket ? s.rocket : s.pellet ? PELLET : AMMO[s.type]);
  const BAIT = 3;            // pieza Baliza: cuántas veces más cae lo que da el material elegido
  const BAIT_TYPE = { grava: 'rock', hierro: 'metal', niquel: 'metal', agua: 'ice', gas: 'gas', arena: 'sand', carbon: 'coal', sal: 'salt', chip: 'sat', cobre: 'rock', arcilla: 'sand', diamante: 'coal', yodo: 'salt', uranio: 'sat' };
  // VETAS: algunos meteoritos llevan gemas de otro material, que cae además del suyo. [material, cuántos la llevan]
  R.VEINS = { rock: ['cobre', 0.2], sand: ['arcilla', 0.18], coal: ['diamante', 0.18], salt: ['yodo', 0.2], sat: ['uranio', 0.25] };
  const veinRate = (type, bait) => { const v = R.VEINS[type]; return !v ? 0 : v[1] * (bait === v[0] ? BAIT : 1); };
  R.baitMats = (def) => R.MATS.filter((m) => def.meteors.some(([t]) => t === BAIT_TYPE[m]));
  // la primera vez que pasa algo se explica arriba y el tiempo va más despacio; cada aviso sale una sola vez
  const TIP_TIME = 3.4, TIP_SLOW = 0.3, TIP_AIM = 1.6; // TIP_AIM: cámara lenta de más con una munición nueva
  // dificultad: qué rompe a qué. shots: tus tiros rompen cualquier tamaño; sky: también los que chocan solos;
  // slow: cuánto dura la cámara lenta
  R.MODES = {
    facil: { name: 'Fácil', shots: true, sky: true, tip: 'TODO LO QUE CHOCA SE ROMPE', text: 'Todo lo que choca se rompe, sea del tamaño que sea.' },
    normal: { name: 'Normal', shots: true, sky: false, tip: 'ROMPE LOS DE CUALQUIER TAMANO', text: 'Tus tiros rompen cualquier tamaño.' },
    dificil: { name: 'Difícil', slow: 0.8, shots: false, sky: false, tip: 'DOS IGUALES SE ROMPEN LAS DOS', text: 'Uno pequeño no rompe a uno más grande: lo desvía. Menos cámara lenta.' },
  };
  const PUSHED = 1.5, IN_WELL = 0.5; // segundos en los que lo desviado, o lo que ha atraído un pozo, sigue siendo parte del combo
  const TIPS = R.TIPS = {
    rock: ['ROCA', 'DOS IGUALES SE ROMPEN LAS DOS'],
    metal: ['METAL', 'LO ATRAVIESA TODO: BUSCA UNA FILA'],
    gas: ['GAS', 'EXPLOTA Y ROMPE HASTA LOS GRANDES'],
    ice: ['HIELO', 'DEJA QUIETO LO QUE HAY ALREDEDOR'],
    sand: ['ARENISCA', 'SALE EN ABANICO: TIRA A UN GRUPO'],
    coal: ['CARBON', 'LO QUE ROMPE EXPLOTA TAMBIEN'],
    salt: ['SAL', 'SUELTA CRISTALES QUE PERSIGUEN'],
    sat: ['SATELITE', 'ATRAE LO QUE HAY CERCA: TIRA AL MEDIO'],
    veta: ['VETA DE COLOR', 'ROMPELO: SUELTA ADEMAS SUS GEMAS'],
    combo: ['COMBO', 'CADA ROTURA DEL MISMO TIRO VALE MAS'],
    small: ['ES MAS GRANDE QUE EL TUYO', 'NO SE ROMPE: CAMBIA DE RUMBO'],
    wind: ['VIENTO', 'ARRASTRA TUS MONTONES Y LO QUE CAE'],
    snow: ['VENTISCA', 'EL VIENTO TE LLEVA: FRENA ANTES'],
    tide: ['MAREA ALTA', 'VAS MAS LENTO Y NADA APLASTA'],
    sentry: ['CENTINELA', 'NO ES MALO: DALE CON UN TIRO'],
    pala: ['PALA', 'REBOTA HACIA EL LADO EN QUE DA'],
    impulso: ['IMPULSO', 'DESLIZA MUY RAPIDO EL DEDO DE LADO'],
    honda: ['HONDA', 'GIRA Y ROMPE. LEVANTA EL DEDO Y SALE'],
    cargador: ['CARGADOR', 'GUARDA 3. BAJA EL DEDO Y APUNTA YA'],
    onda: ['ONDA LISTA', 'DOS TOQUES RAPIDOS: LO EMPUJA TODO'],
    guiado: ['TIRO DIRIGIDO', 'TRAS LANZAR, MUEVE EL DEDO DE LADO'],
  };
  const PULL_TIME = 1.4, PULL_ACC = 420; // pozo del satélite: junta lo que hay alrededor y choca entre sí
  // centinelas de la capital: radio, segundos que se quedan, cada cuánto tiran y a cuántos rompen si los convences
  // torre láser de la ciudad: cuántos rompe por oleada, cada cuánto y desde qué altura (parte del cielo)
  const LASER = { left: 3, gap: 2.4, from: 0.4 };
  const SENTRY_R = 9, SENTRY_TIME = 13, SENTRY_THROW = 4.5, SENTRY_HELP = 5;
  const SEEK_R = 170;        // hasta dónde buscan los cristales de sal
  const TIDE = 13, TIDE_TIME = 6, WADE = 0.55; // marea: altura del agua, segundos que dura y velocidad del robot dentro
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

  R.MATS = ['grava', 'hierro', 'niquel', 'agua', 'gas', 'cobre', 'arena', 'arcilla', 'carbon', 'diamante', 'sal', 'yodo', 'chip', 'uranio'];
  R.MAT_INFO = {
    grava: { name: 'Grava', color: '#c98a4c' },
    hierro: { name: 'Hierro', color: '#b8d0ea' },
    niquel: { name: 'Níquel', color: '#f0c83c' },
    agua: { name: 'Hielo', color: '#5cd6f0' },
    gas: { name: 'Gas', color: '#e08cf0' },
    arena: { name: 'Arena', color: '#ffe0a0' },
    carbon: { name: 'Carbón', color: '#5c5468' },
    sal: { name: 'Sal', color: '#ffc8bc' },
    chip: { name: 'Circuitos', color: '#3cc89c' },
    // de las vetas
    cobre: { name: 'Cobre', color: '#ff7a30' },
    arcilla: { name: 'Arcilla', color: '#c84830' },
    diamante: { name: 'Diamante', one: 'diamante', short: 'Diamantes', el: 'Diamante', color: '#ffffff' },
    yodo: { name: 'Yodo', color: '#9c5cf0' },
    uranio: { name: 'Uranio', color: '#a8f83c' },
  };

  // pop: humanos que hacen falta para que sepan construirla; cost: lo que se paga una vez
  R.UPGRADES = {
    motor: { name: 'Motor', desc: 'Te mueves más rápido', pop: 2, cost: { acero: 2 } },
    cesta: { name: 'Red de suelo', desc: 'Los trozos pequeños que se te escapan dejan material', pop: 4, cost: { acero: 3, bloque: 2 } },
    bodega: { name: 'Bodega +50%', desc: 'Más capacidad', pop: 6, cost: { bloque: 8 } },
    iman: { name: 'Imán de suelo', desc: 'Arrastra el material del suelo hacia ti', pop: 8, cost: { acero: 4, niquel: 4 } },
    escudo: { name: 'Imán potente', desc: 'Atrapas desde más lejos y ves más trayectoria al apuntar', pop: 12, cost: { acero: 6, oxigeno: 6 } },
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
      this.shieldR = (up.escudo ? 24 : 18) + (this.sling ? 4 : 0);
      this.sling = cfg.control !== 'escudo';
      this.pala = this.sling && cfg.arm === 'pala'; this.skills = (this.sling && cfg.skills) || {};
      this.honda = this.sling && cfg.arm === 'honda'; this.cargador = this.sling && cfg.arm === 'cargador';
      this.mag = []; this.baseY = 0; this.loose = false; this.clock = 0; this.tapT = -9; this.tapX = 0; this.downT = 0; this.charged = 0;
      this.batT = 0; this.rally = 0; this.vx = 0; this.dashT = 0; this.dashWait = 0; this.dashDir = 0; this.guide = null;
      this.held = null; this.anchor = null; this.finger = { x: 0, y: 0 }; this.aimT = 0; this.slowT = 0; this.settled = false; this.shotHits = 0; this.aimA = 0; this.drift = 0; this.fingerV = 0; this.lastX = 0;
      this.speed = (up.motor ? 240 : 150) * (this.sling ? SLING_MOVE : 1);
      this.city = cfg.city || null;
      this.def = this.city ? this.city.def : R.CITIES.piedra;
      this.wind = 0; this.windDir = 1; this.windT = rand(7, 11); // tormentas de arena
      this.ice = 0; this.iceT = rand(8, 12); this.slip = 0; // ventiscas: el viento arrastra al robot
      this.tide = 0; this.tideT = rand(8, 12); this.tideH = 0; this.wells = []; this.sentry = null; this.sentryT = rand(6, 9); // mareas: el agua frena al robot y a lo que cae
      // primera lluvia: más corta, sin ráfagas y con instrucciones paso a paso
      this.mode = R.MODES[cfg.mode] || R.MODES.dificil;
      // pieza de la mesa de fusiones: charge es lo que le queda (las de oleada se recargan en cada una)
      this.piece = cfg.piece ? cfg.piece.id : null; this.bait = cfg.piece ? cfg.piece.bait : null;
      this.charge = USES[this.piece] || 0;
      if (this.piece === 'turbina') this.speed *= TURBINE;
      if (this.piece === 'superiman') this.shieldR += REACH;
      if (this.piece === 'mochila') this.capacity = Math.round(this.capacity * PACK);
      this.slowMax = SLOW_MAX * (this.mode.slow || 1) * (this.piece === 'escarcha' ? 1.3 : 1) * (this.city && this.city.save && R.countAll(this.city.save, 'observatorio') ? 1.15 : 1);
      // edificios que ayudan en la lluvia
      this.towers = this.city && !cfg.demo ? this.city.list('laser').filter((b) => this.city.works(b)) : [];
      this.laserLeft = this.towers.length * LASER.left; this.laserT = LASER.gap; this.beams = [];
      this.heal = this.city && !cfg.demo && this.city.working('hospital') ? 0.5 : 1;
      if (this.piece === 'botiquin') this.heal = Math.min(this.heal, FIRST_AID);
      this.tips = cfg.tips || null; this.tipNow = null; this.tipT = 0; // avisos ya vistos (se guardan con la partida)
      this.lesson = cfg.lesson ? { step: 0, t: 0 } : null;
      this.waves = this.lesson ? 2 : WAVES;
      this.waveLen = this.lesson ? 25 : WAVE_TIME;
      this.score = this.sling && !this.demo && !this.lesson ? new R.Score(this.atm, cfg.record) : null; // js/score.js
      this.wave = 0; this.waveT = 0;
      this.phase = 'cae'; // 'cae' → 'recoge' → siguiente oleada
      this.ground = [];   // material en el suelo: { mat, c: columna de CW px }
      this.piles = new Array(Math.ceil(W / CW)).fill(0);
      this.town = null; this.townVersion = -1; this.townRun = R.newTownRun(cfg.townMax);
      this.onEnd = cfg.onEnd || (() => {});

      this.robot = { x: W / 2, targetX: W / 2, shield: false, safe: 0, stun: 0, walk: 0 };
      this.bodies = []; this.parts = []; this.popups = [];
      this.cargo = emptyCargo(); this.load = 0;
      this.time = 0; this.spawnT = 0.8; this.burstT = rand(16, 22); this.burstLeft = 0; this.burstTick = 0;
      this.gen = 0; this.bestCombo = 0;
      this.stats = { meteors: 0, broken: 0, lostGround: 0, grains: 0, crushed: 0, hits: 0, burned: 0, spawnedMass: 0, friends: 0, bats: 0, rally: 0, dashes: 0, waves: 0, volleys: 0, spun: 0 };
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
      this.finger = { x, y }; this.baseY = y;
      if (this.skills.onda) this.tap(x);
      if (this.held && !this.honda) { this.anchor = { x, y }; this.settled = true; this.slowT = Math.min(0, this.slowT); this.aimT = 1; this.aimA = 0; return true; }
      this.aim(x); this.lastX = x; this.fingerV = 0;
      if (this.sling) return true;
      if (this.phase === 'cae') this.robot.shield = true;
      R.audio.play('shield');
      return true;
    }
    pointerMove(x, y = this.finger.y) {
      if (!this.pointerActive) return;
      this.finger = { x, y };
      if (!this.held || this.honda) this.aim(x);
    }
    aim(x) { this.robot.targetX = Math.max(11, Math.min(this.W - 11, x)); }
    // cancel: el móvil ha cortado el gesto (una llamada, un aviso): no se lanza
    pointerUp(cancel) {
      if (!this.pointerActive) return;
      this.pointerActive = false; this.robot.shield = false;
      this.upT = this.clock;
      if (this.honda) { if (this.held && !cancel) this.loose = true; return; }
      if (this.sling) {
        if (this.held && this.anchor && this.settled && this.aimT > GRACE && !cancel) {
          // al levantar el dedo siempre se mueve un poco: sale por donde se veía, salvo que sea un gesto rápido
          const a = this.aimAngle();
          this.fire(Math.abs(a - this.aimA) < 0.2 ? this.aimA : a);
        }
        this.anchor = null;
        return;
      }
    }
    // el robot atiende al dedo: con el tirachinas, mientras no tenga nada atrapado
    get driving() { return this.sling ? this.pointerActive && (!this.held || this.honda) : this.robot.shield; }

    // ---------- pieza de la mesa de fusiones ----------
    ammo(h) { return this.charge > 0 && this.piece === 'nova' ? NOVA : this.charge > 0 && this.piece === 'cohete' && h.type !== 'gas' ? ROCKET : AMMO[h.type]; }
    usePiece(x, y, text) {
      this.charge--;
      this.popup(x, y, text, '#ffd24d', 2);
      this.particles(x, y + 8, 12, ['#ffd24d', '#ffffff'], 70, 0.4, 0);
      R.audio.play('shield');
    }

    // ---------- creación ----------
    spawnMeteor() {
      const a = this.atm;
      const easy = this.lesson && this.lesson.step < 2; // al aprender, solo roca y cerca del robot
      const type = easy ? 'rock' : pick(this.piece === 'baliza' ? this.def.meteors.map(([t, w]) => [t, t === BAIT_TYPE[this.bait] ? w * BAIT : w]) : this.def.meteors);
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
      if (!this.lesson && Math.random() < veinRate(type, this.piece === 'baliza' && this.bait) * (this.piece === 'zahori' ? DOWSE : 1)) b.ore = R.VEINS[type][0];
      if (this.sling) b.vy *= SLING_FALL;
      if (this.demo) b.vy *= 0.8;
      if (this.sling) this.slant(b, easy);
      if (b.ore && size > 1) this.tip('veta');
      this.stats.meteors++;
      this.stats.spawnedMass += size === 3 ? 18 : size === 2 ? 6 : 3;
      this.bodies.push(b);
    }

    // los meteoritos caen en diagonal: se elige dónde van a dar y de qué lado vienen.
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
    // segundos que le quedan para tocar el suelo
    fallTime(b) {
      const h = Math.max(0, this.groundY - b.r - b.y), g = b.g || 0;
      return g > 0.01 ? (-b.vy + Math.sqrt(b.vy * b.vy + 2 * g * h)) / g : h / Math.max(1, b.vy);
    }
    // dónde va a tocar el suelo, contando los rebotes en los bordes
    landing(b) {
      const t = this.fallTime(b), lo = b.r, w = this.W - 2 * b.r;
      let x = (b.x + b.vx * t + 0.5 * (b.gx || 0) * t * t - lo) % (2 * w);
      if (x < 0) x += 2 * w;
      return lo + (x > w ? 2 * w - x : x);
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

    // el escudo del Laboratorio: las cadenas cercanas comparten cartel, para que no se amontonen y tapen la rotura
    chainPopup(x, y, chain) {
      let p = this.popups.find((q) => q.chain && Math.hypot(q.x - x, q.y - y) < 45 * this.zoom);
      if (!p) { this.popup(x, y, ''); p = this.popups[this.popups.length - 1]; p.chain = 0; }
      p.chain = Math.max(p.chain, chain); p.life = 1;
      p.text = 'CADENA X' + p.chain;
      p.s = p.chain >= 4 ? 2 : 1; p.color = p.chain >= 4 ? '#ffd24d' : '#ffffff';
    }

    // ---------- combos ----------
    // cada tiro lleva su combo, { n, pts }, y lo heredan sus trozos mientras están armados, lo que desvía y lo que atrae
    comboOf(b) { return b.combo && this.time < b.comboEnd ? b.combo : null; }
    join(b, combo, secs) { b.combo = combo; b.comboEnd = this.time + secs; }
    // una rotura más de ese combo. Cada combo tiene un solo cartel, por debajo del marcador
    comboHit(combo, b) {
      const n = ++combo.n, sc = this.score;
      if (this.skills.onda && this.charged < WAVE.need && ++this.charged === WAVE.need) { this.tip('onda'); R.audio.play('shield'); }
      this.bestCombo = Math.max(this.bestCombo, n);
      if (sc) sc.hit(combo, b.size);
      if (n >= 3) R.audio.play('chain', Math.min(16, n));
      if (n < 3 && !sc) return;
      if (n >= 3 && sc) this.tip('combo');
      let p = combo.pop;
      if (!p || p.life <= 0) { this.popup(b.x, Math.max(56 * this.zoom, b.y - 8), ''); p = combo.pop = this.popups[this.popups.length - 1]; }
      p.life = 1;
      p.text = n < 3 ? '+' + combo.pts : 'COMBO X' + n;
      p.s = n >= 5 ? 2 : 1; p.color = n >= 10 ? '#ff8a3c' : n >= 5 ? '#ffd24d' : '#ffffff';
      if (!sc) return;
      if (sc.justBeatCombo(n)) R.audio.play('record');
      p.sub = n < 3 ? '' : (sc.beatCombo && n === this.bestCombo ? 'RECORD! +' : '+') + combo.pts;
      if (!sc.justBeat()) return;
      this.popup(this.W / 2, 74 * this.zoom, 'NUEVO RECORD!', '#ffd24d', 2);
      R.audio.play('record');
    }

    // ---------- reglas ----------
    // combo: el del tiro que lo ha roto, si ha sido un tiro
    breakBody(b, chain, nx, ny, power, combo = null) {
      if (b.dead) return;
      b.dead = true;
      if (b.pellet) { this.particles(b.x, b.y, 5, [PELLET.c, '#ffffff'], 60, 0.25, 0); return; } // no deja material
      this.stats.broken++;
      const g = ++this.gen, rich = b.rich || this.rich; // lo que rompe un cohete deja el doble
      this.fx.shatter(b, chain, nx, ny);
      if (combo && !b.shot) this.comboHit(combo, b); // el propio tiro no cuenta, pero sus trozos siguen el combo

      if (b.type === 'gas') {
        // el gas se condensa en cápsulas
        for (let i = 0; i < b.size; i++) this.grain('gas', b.x + rand(-2, 2), b.y, rand(-40, 40), rand(-50, -10));
        return;
      }

      if (b.size === 1) {
        const n = ((this.sling ? 2 : 1) + (Math.random() < (this.sling ? 0.4 : 0.35) ? 1 : 0)) * (rich ? 2 : 1);
        for (let i = 0; i < n; i++) {
          this.grain(this.matOf(b.type), b.x + rand(-1, 1), b.y, nx * power * 0.5 + rand(-45, 45), ny * power * 0.5 + rand(-70, -20));
        }
        if (b.ore) for (let i = 0; i < (rich ? 2 : 1); i++) this.grain(b.ore, b.x, b.y, nx * power * 0.5 + rand(-45, 45), ny * power * 0.5 + rand(-80, -30));
      } else {
        const count = b.size === 3 ? 3 : 2 + (Math.random() < 0.5 ? 1 : 0);
        const base = Math.atan2(ny, nx);
        for (let i = 0; i < count; i++) {
          const ang = base + (i - (count - 1) / 2) * 0.75 + rand(-0.2, 0.2);
          const sp = power * rand(0.8, 1.1);
          const ns = b.size - 1;
          this.bodies.push({
            kind: 'chunk', type: b.type, ore: b.ore, size: ns, r: R.RADIUS[ns],
            x: b.x + Math.cos(ang) * 2, y: b.y + Math.sin(ang) * 2,
            vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: GRAV,
            chain, gen: g, rich, armed: this.sling ? SLING_ARMED : ARMED_TIME, spr: Math.floor(Math.random() * 3),
            combo, comboEnd: this.time + SLING_ARMED,
          });
        }
        this.shake = Math.max(this.shake, b.size === 3 ? 2.5 : 1.2);
      }

      if (chain >= 2 && !this.sling) {
        this.bestCombo = Math.max(this.bestCombo, chain);
        this.chainPopup(b.x, b.y - 8, chain);
        R.audio.play('chain', chain);
      }
    }

    matOf(type) {
      if (type === 'rock') return 'grava';
      if (type === 'ice') return 'agua';
      if (type === 'sand') return 'arena';
      if (type === 'coal') return 'carbon';
      if (type === 'salt') return 'sal';
      if (type === 'sat') return 'chip';
      return Math.random() < (this.piece === 'baliza' && this.bait === 'niquel' ? 0.3 : 0.7) ? 'hierro' : 'niquel';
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
      p[c]++; this.stats.grains++;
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
      if (this.piece === 'toldo' && this.charge > 0 && this.ground.filter((g) => Math.abs(g.c * CW + 1 - x) <= CRUSH[size]).length >= 3) {
        this.usePiece(Math.max(24, Math.min(this.W - 24, x)), this.groundY - 26, 'TOLDO!');
        return;
      }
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
      // polvo que levantan los propulsores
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
    get heldY() { return this.held.y !== undefined ? this.held.y : this.groundY - R.ROBOT_H - this.held.r - 1; }
    grab(b) {
      b.dead = true;
      if (this.honda) return this.spin(b);
      if (this.cargador) return this.store(b);
      this.held = { type: b.type, size: b.size, r: b.r, spr: b.spr, ore: b.ore };
      this.slowT = 0; this.aimT = 0; this.stillT = 0; this.aimA = 0;
      this.anchor = this.pointerActive ? Object.assign({}, this.finger) : null;
      this.drift = Math.abs(this.fingerV) > STILL ? Math.sign(this.fingerV) : 0; // hacia dónde iba el dedo
      this.settled = !this.drift;
      if (this.tip(b.type)) this.slowT = -TIP_AIM;
      this.robot.targetX = this.robot.x; this.slip = 0;
      this.fx.shieldHit((b.x - this.robot.x) / 20, -1);
      R.audio.play('grab', b.size);
      if (!this.demo && navigator.vibrate) navigator.vibrate(15);
    }
    // el tiro sale al contrario que el tirón; devuelve el ángulo desde la vertical
    aimAngle() {
      if (!this.anchor) return 0;
      const p = this.anchor, z = this.zoom, gain = (need, room) => Math.min(4, Math.max(1, (need * z) / Math.max(1, room)));
      let dx = this.finger.x - p.x;
      dx = Math.sign(dx) * Math.max(0, Math.abs(dx) - DEAD * z) * gain(PULL_X, dx < 0 ? p.x : this.W - p.x);
      const dy = Math.max(0, this.finger.y - p.y) * gain(PULL_Y, this.H - p.y);
      return Math.max(-MAX_TILT, Math.min(MAX_TILT, Math.atan2(-dx, dy + MIN_PULL * this.zoom)));
    }
    // de moverse a apuntar: el dedo sigue con el impulso que llevaba, y eso no debe torcer el tiro
    settleAim(dt) {
      const p = this.anchor, f = this.finger, z = this.zoom;
      this.stillT = Math.abs(this.fingerV) < STILL ? this.stillT + dt : 0;
      const back = (p.x - f.x) * this.drift, down = f.y - p.y;
      // gira o baja: ya está tirando, y el tirón cuenta desde donde empezó
      if (back > 2 * z || down > 4 * z) { this.settled = true; return; }
      if (back < 0) p.x = f.x;
      p.y = Math.min(p.y, f.y);
      if (this.stillT > 0.05 || this.aimT > GRACE_MAX) { this.anchor = { x: f.x, y: f.y }; this.settled = true; }
    }
    shotFrom(a) {
      const h = this.held, m = this.ammo(h), v = SHOT_SPEED * (m.speed || 1);
      return { x: h.x !== undefined ? h.x : this.robot.x, y: this.heldY, size: m.fan ? 1 : h.size, r: m.fan ? R.RADIUS[1] : h.r, vx: Math.sin(a) * v, vy: -Math.cos(a) * v, g: m.g || SHOT_G };
    }
    // ángulos en los que sale: uno, o un abanico con la arena
    angles(a) {
      const m = this.ammo(this.held), n = m.fan ? m.fan + (this.held.size - 2) * 2 : 1;
      return Array.from({ length: n }, (_, i) => a + (i - (n - 1) / 2) * 0.13);
    }
    pelletAngles(a) { const l = this.angles(a); return [l[0] - PELLET_A, l[l.length - 1] + PELLET_A]; }
    // Prisma: el tiro gira hacia lo que tenga más cerca de su camino, sin darse la vuelta
    steer(s, dt, power, skip) {
      let best = null, bd = Infinity;
      const v = Math.hypot(s.vx, s.vy) || 1;
      for (const o of this.bodies) {
        if (o.dead || o.shot || o.kind !== 'chunk' || o.armed > 0 || o.y < 0 || (skip && skip.has(o)) || (!this.mode.shots && o.size > power)) continue;
        const dx = o.x - s.x, dy = o.y - s.y, d = Math.hypot(dx, dy);
        const off = Math.acos(Math.max(-1, Math.min(1, (dx * s.vx + dy * s.vy) / (v * (d || 1))))), k = d * (1 + 4 * off);
        if (d < STEER_R && off < 0.9 && k < bd) { bd = k; best = o; }
      }
      if (!best) return;
      const a = Math.atan2(s.vy, s.vx);
      let d = Math.atan2(best.y - s.y, best.x - s.x) - a;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      const q = a + Math.max(-STEER * dt, Math.min(STEER * dt, d));
      s.vx = Math.cos(q) * v; s.vy = Math.sin(q) * v;
    }
    // rally: golpes seguidos de la Pala a la misma piedra, que conserva su combo
    launch(a, rally = 0, keep = null) {
      const h = this.held, m = this.ammo(h), rocket = m === ROCKET || m === NOVA ? m : null, drill = this.piece === 'broca' && drills(m), combo = keep || { n: 0, pts: 0 }, from = this.bodies.length;
      for (const q of this.angles(a)) this.bodies.push(Object.assign(this.shotFrom(q), {
        kind: 'chunk', shot: true, combo, rocket, type: h.type, ore: h.ore, size: m.fan ? 1 : h.size, spr: h.spr, chain: 0, gen: ++this.gen, armed: 0,
        rally, bat: this.pala && drills(m) && h.type !== 'metal' && !m.fan && !drill,
        drill, hits: m.hits(h.size) + (drill ? DRILL : 0) + rally + (this.pala && drills(m) && h.type !== 'metal' && !m.fan ? BAT.hits : 0), power: h.size, // los perdigones pegan como el meteorito del que salen
      }));
      this.particles(this.robot.x, this.heldY + h.r, 8, [R.shieldColor, '#ffffff'], 70, 0.3, 0);
      const pellets = this.piece === 'trabuco' && this.charge > 0;
      if (pellets) for (const q of this.pelletAngles(a)) this.bodies.push(Object.assign(this.shotFrom(q), {
        kind: 'chunk', shot: true, combo, pellet: true, type: 'sand', size: 1, r: R.RADIUS[1], spr: 0, chain: 0, gen: ++this.gen, armed: 0, hits: 1, power: h.size,
      }));
      if (rocket || pellets) this.charge--;
      this.guide = this.skills.guiado ? { list: this.bodies.slice(from), t: GUIDE.time } : null;
      this.held = this.anchor = null;
      this.shake = Math.max(this.shake, 1);
      R.audio.play('sling', h.size);
    }
    // ---------- pala ----------
    get batY() { return this.groundY - R.ROBOT_H - BAT.up; }
    get batW() { return this.shieldR + BAT.wide; }
    batAngle(x) {
      const off = Math.max(-1, Math.min(1, (x - this.robot.x) / this.batW)), run = Math.max(-1, Math.min(1, this.vx / 180));
      return Math.max(-BAT.max, Math.min(BAT.max, off * BAT.tilt + run * BAT.run));
    }
    // lo que golpearía la pala, como si estuviera atrapado: así vale todo lo del tirachinas (munición, piezas y trayectoria)
    ball(b, x = b.x) { return { type: b.type, size: b.size, r: b.r, spr: b.spr, ore: b.ore, x, y: this.batY - b.r - 1 }; }
    hitBat(b) {
      const n = b.shot && b.bat ? Math.min(BAT.rally, (b.rally || 0) + 1) : 0, a = this.batAngle(b.x), from = this.bodies.length;
      b.dead = true;
      this.held = this.ball(b); this.launch(a, n, b.shot ? b.combo : null);
      for (const s of this.bodies.slice(from)) { s.vx *= 1 + n * BAT.fast; s.vy *= 1 + n * BAT.fast; }
      this.batT = BAT.wait; this.stats.bats++; this.stats.rally = Math.max(this.stats.rally, n);
      this.tip(b.type);
      if (n) this.popup(this.robot.x, this.batY - 14, 'X' + (n + 1), '#7fff9c', n > 2 ? 2 : 1);
      if (navigator.vibrate) navigator.vibrate(15);
    }
    // al romper algo rebota en ello; vuelve hacia abajo y se puede devolver otra vez
    rebound(s, o) {
      const dx = s.x - o.x, dy = s.y - o.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d, v = s.vx * nx + s.vy * ny;
      if (v < 0) { s.vx -= 2 * v * nx; s.vy -= 2 * v * ny; }
    }
    drawBat(ctx) {
      const rb = this.robot;
      if (rb.stun > 0 || this.phase !== 'cae') return;
      // hacia dónde irá lo próximo que llegue, si no te mueves
      const next = this.batT <= 0 && this.dashT <= 0 && this.bodies.filter((b) => this.batable(b) && b.vy > 0 && b.y < this.batY).map((b) => [this.batTime(b), b]).filter(([t]) => t < BAT.ahead).sort((p, q) => p[0] - q[0]).map(([t, b]) => [this.batX(b, t), b]).find(([x, b]) => Math.abs(x - rb.x) < this.batW + b.r * 0.6);
      if (next) { this.held = this.ball(next[1], next[0]); this.drawPath(ctx, this.batAngle(next[0]), true, false, next[1]); this.held = null; }
      const low = this.batT > 0 ? 5 * Math.sin((this.batT / BAT.wait) * Math.PI) : 0, y = this.batY + low, w = this.batW, tilt = Math.max(-0.18, Math.min(0.18, this.vx / 1100));
      const x0 = R.snap(rb.x), row = (x, k, h, c) => { ctx.fillStyle = c; ctx.fillRect(R.snap(x), R.snap(y + (x - x0) * tilt + k), 1, h); };
      for (const s of [-1, 1]) { ctx.fillStyle = '#2a3142'; ctx.fillRect(x0 + s * 10 - 1.5, R.snap(y + 2), 3, R.ROBOT_H - 10); ctx.fillStyle = '#c8d0dc'; ctx.fillRect(x0 + s * 10 - 0.5, R.snap(y + 3), 1, R.ROBOT_H - 12); }
      for (let x = x0 - w - 1; x <= x0 + w; x++) row(x, -1, 5, '#2a3142');
      for (let x = x0 - w; x < x0 + w; x++) { row(x, 0, 3, Math.abs(x + 0.5 - x0) > w - 4 ? '#f2c14e' : R.shieldColor); row(x, 0, 1, '#ffffff'); }
    }
    // segundos que le quedan para llegar a la pala, y por dónde
    batTime(b) { const h = Math.max(0, this.batY - b.r - b.y), g = b.g || 0; return g > 0.01 ? (-b.vy + Math.sqrt(b.vy * b.vy + 2 * g * h)) / g : h / Math.max(1, b.vy); }
    batX(b, t) { const x = b.x + b.vx * t + 0.5 * (b.gx || 0) * t * t; return x < b.r ? 2 * b.r - x : x > this.W - b.r ? 2 * (this.W - b.r) - x : x; }
    // los trozos pequeños y los perdigones no rebotan: se deshacen en material
    batable(b) { return b.kind === 'chunk' && !b.dead && !b.pellet && !(b.frozen > 0) && (b.size > 1 || !b.gen || (b.shot && b.bat)); }

    // ---------- honda ----------
    spin(b) {
      const dir = b.x < this.robot.x ? 1 : -1; // empieza subiendo, por el lado por el que llega
      this.held = { type: b.type, size: b.size, r: b.r, spr: b.spr, ore: b.ore, dir, at: dir > 0 ? Math.PI : 0, left: AMMO[b.type].hits(b.size) + SPIN.hits, combo: { n: 0, pts: 0 }, x: b.x, y: b.y };
      this.loose = false; this.placeSpin();
      this.tip(b.type);
      R.audio.play('grab', b.size);
      if (navigator.vibrate) navigator.vibrate(15);
    }
    placeSpin() { const h = this.held, d = SPIN.rad + h.r; h.x = this.robot.x + Math.cos(h.at) * d; h.y = this.groundY - 3 - d - h.r + Math.sin(h.at) * d; }
    // hacia dónde saldría si se suelta ahora, desde la vertical; null si va hacia abajo
    get spinAngle() {
      const h = this.held, vx = -Math.sin(h.at) * h.dir, vy = Math.cos(h.at) * h.dir, a = Math.atan2(vx, -vy);
      return Math.abs(a) <= SPIN.max ? a : null;
    }
    updateSpin(dt) {
      const h = this.held; if (!h) return;
      h.at += h.dir * (this.spinAngle === null ? SPIN.back : SPIN.aim) * dt;
      this.placeSpin();
      for (const o of this.bodies) {
        if (o.dead || o.shot || o.kind !== 'chunk' || o.armed > 0 || h.hit === o || Math.hypot(o.x - h.x, o.y - h.y) >= h.r + o.r + HIT_PAD) continue;
        const d = Math.hypot(o.x - h.x, o.y - h.y) || 1, nx = (o.x - h.x) / d, ny = (o.y - h.y) / d;
        if (!this.mode.shots && o.size > h.size) { // en Difícil, a lo mayor solo lo aparta
          h.hit = o; o.vx = nx * 90; o.vy = -110; o.gx = 0; o.g = Math.max(o.g, KNOCK_G); this.join(o, h.combo, PUSHED); R.audio.play('clank', o.size);
        } else { this.fx.link(h, o); this.breakBody(o, 1, nx, Math.min(ny, 0) - 0.5, 150, h.combo); this.stats.spun++; }
        if (--h.left <= 0) { this.dropHeld(); return; }
      }
      const a = this.spinAngle;
      if (this.loose && a !== null) { this.loose = false; this.launch(a, 0, h.combo); }
    }
    drawSpin(ctx) {
      const h = this.held, rx = R.snap(this.robot.x), y0 = this.groundY - R.ROBOT_H + 2, a = this.spinAngle, m = AMMO[h.type];
      if (a !== null) this.drawPath(ctx, a);
      const n = Math.ceil(Math.hypot(h.x - rx, h.y - y0) / 2.5);
      for (let i = 1; i < n; i++) { const x = R.snap(rx + ((h.x - rx) * i) / n), y = R.snap(y0 + ((h.y - y0) * i) / n); ctx.fillStyle = '#2a3142'; ctx.fillRect(x - 1, y - 1, 2, 2); ctx.fillStyle = R.shieldColor; ctx.fillRect(x - 0.5, y - 0.5, 1, 1); }
      const spr = R.meteorSprite(h); R.blit(ctx, spr, R.snap(h.x) - spr.width / R.PX / 2, R.snap(h.y) - spr.height / R.PX / 2);
      // un punto por cada golpe que le queda
      const k = Math.min(8, h.left); ctx.fillStyle = m.c;
      for (let i = 0; i < k; i++) { const q = (i / k) * Math.PI * 2 + this.time * 4; ctx.fillRect(R.snap(h.x + Math.cos(q) * (h.r + 4)), R.snap(h.y + Math.sin(q) * (h.r + 4)), 2, 2); }
      this.tag(ctx, this.loose ? 'SALE AL SUBIR' : m.text, rx, this.groundY + 12 * this.zoom, m.c);
    }

    // ---------- cargador ----------
    store(b) {
      this.mag.push({ type: b.type, size: b.size, r: b.r, spr: b.spr, ore: b.ore });
      R.audio.play('grab', b.size);
      this.fx.shieldHit((b.x - this.robot.x) / 20, -1);
      if (navigator.vibrate) navigator.vibrate(15);
      if (this.mag.length < MAG.max) { this.popup(this.robot.x, this.groundY - 46, this.mag.length + '/' + MAG.max, R.shieldColor); return; }
      this.load3(false);
    }
    // a apuntar, como con el tirachinas. now: ha bajado el dedo, así que ya está tirando
    load3(now) {
      this.held = this.mag[0]; this.slowT = 0; this.aimT = now ? GRACE : 0; this.stillT = 0; this.aimA = 0;
      this.anchor = this.pointerActive ? { x: this.finger.x, y: now ? this.baseY : this.finger.y } : null;
      this.drift = !now && Math.abs(this.fingerV) > STILL ? Math.sign(this.fingerV) : 0;
      this.settled = !this.drift;
      this.robot.targetX = this.robot.x; this.slip = 0;
    }
    magAngle(a, i) { return a + (i - (this.mag.length - 1) / 2) * MAG.open; }
    fire(a) {
      if (!this.cargador) return this.launch(a);
      const l = this.mag, combo = { n: 0, pts: 0 }, from = this.bodies.length, qs = l.map((_, i) => this.magAngle(a, i));
      l.forEach((h, i) => { this.held = h; this.launch(qs[i], 0, combo); });
      this.mag = []; this.stats.volleys++;
      if (this.guide) this.guide.list = this.bodies.slice(from);
    }
    updateMag(dt) {
      if (this.held || !this.mag.length || !this.pointerActive || this.robot.stun > 0) return;
      // la altura del dedo cambia un poco al moverse: solo cuenta bajar deprisa y sin correr de lado
      if (this.finger.y - this.baseY > MAG.pull * this.zoom && Math.abs(this.fingerV) < 200) return this.load3(true);
      this.baseY += (this.finger.y - this.baseY) * Math.min(1, dt * 3);
    }
    drawMag(ctx) {
      const y = this.groundY - R.ROBOT_H - 8 - (this.robot.up || 0), x = R.snap(this.robot.x), l = this.mag, w = l.reduce((n, h) => n + h.r * 1.5, 0);
      let at = x - w / 2;
      for (const h of l) { const s = R.meteorSprite(h), cx = at + h.r * 0.75; at += h.r * 1.5; R.blit(ctx, s, R.snap(cx) - s.width / R.PX / 2, R.snap(y - h.r * 0.5) - s.height / R.PX / 2); }
      for (let i = 0; i < MAG.max; i++) { ctx.fillStyle = '#2a3142'; ctx.fillRect(x - 11 + i * 8, this.groundY + 9, 6, 4); ctx.fillStyle = i < l.length ? AMMO[l[i].type].c : '#5c6880'; ctx.fillRect(x - 10.5 + i * 8, this.groundY + 9.5, 5, 3); }
    }

    // ---------- onda ----------
    // dos toques cortos en el mismo sitio
    tap(x) {
      const quick = this.clock - this.tapT < WAVE.tap && Math.abs(x - this.tapX) < 34 * this.zoom && (this.upT || 0) >= this.tapT && this.upT - this.tapT < 0.2;
      this.tapT = this.clock; this.tapX = x;
      if (!quick || this.charged < WAVE.need || this.phase !== 'cae') return;
      this.charged = 0; this.tapT = -9; this.stats.waves++;
      const cx = this.robot.x, cy = this.groundY - 14, combo = { n: 0, pts: 0 };
      for (const b of this.bodies) {
        const dx = b.x - cx, d = Math.hypot(dx, b.y - cy);
        if (b.dead || b.kind !== 'chunk' || d > WAVE.rad + b.r) continue;
        b.vy = -WAVE.up[b.size]; b.vx = b.vx * 0.3 + (dx / WAVE.rad) * 110; b.gx = 0; b.frozen = 0; b.entering = false;
        b.g = Math.max(b.g, KNOCK_G);
        if (!b.shot) this.join(b, combo, PUSHED);
      }
      this.robot.safe = Math.max(this.robot.safe, 0.5);
      this.fx.blast(cx, cy, WAVE.rad, '#7fd8ff', true);
      this.popup(cx, this.groundY - 50, 'ONDA!', '#7fd8ff', 2);
      this.shake = Math.max(this.shake, 3);
      R.audio.play('wave'); R.audio.play('big');
      if (navigator.vibrate) navigator.vibrate(40);
    }
    drawCharge(ctx) {
      if (!this.skills.onda || this.phase !== 'cae' || (this.held && !this.honda)) return;
      const x = R.snap(this.robot.x), k = this.charged / WAVE.need, y = this.groundY + (this.skills.impulso ? 0.5 : 4);
      ctx.fillStyle = '#2a3142'; ctx.fillRect(x - 11, y, 22, 3);
      ctx.fillStyle = k < 1 ? '#4c8cb4' : Math.floor(this.time * 6) % 2 ? '#ffffff' : '#7fd8ff'; ctx.fillRect(x - 10, y + 0.5, 20 * k, 2);
    }

    // ---------- impulso y tiro dirigido ----------
    updateSkills(dt, real) {
      const rb = this.robot;
      if (this.dashWait > 0) this.dashWait -= dt;
      if (this.skills.impulso && this.pointerActive && (!this.held || this.honda) && rb.stun <= 0 && this.dashWait <= 0 && this.phase === 'cae' && Math.abs(this.fingerV) > DASH.flick && (rb.targetX - rb.x) * this.fingerV > 0) {
        this.dashT = DASH.time; this.dashWait = DASH.wait; this.dashDir = Math.sign(this.fingerV); this.stats.dashes++; this.slip = 0;
        rb.safe = Math.max(rb.safe, DASH.time + DASH.safe);
        R.audio.play('dash');
        if (navigator.vibrate) navigator.vibrate(20);
      }
      if (this.dashT > 0) {
        this.dashT -= dt;
        rb.x = Math.max(11, Math.min(this.W - 11, rb.x + this.dashDir * DASH.speed * dt));
        for (let i = 0; i < 3; i++) this.parts.push({ x: rb.x - this.dashDir * rand(6, 14), y: this.groundY - rand(3, 24), vx: -this.dashDir * 40, vy: 0, life: 0.3, max: 0.3, g: 0, c: i % 2 ? R.shieldColor : '#ffffff' });
        for (const b of [...this.bodies]) if (b.kind === 'chunk' && !b.dead && !b.shot && b.size < 3 && Math.abs(b.x - rb.x) < 14 + b.r && b.y + b.r > this.groundY - R.ROBOT_H - 8) this.breakBody(b, 1, this.dashDir * 0.6, -0.8, 160, this.dashCombo || (this.dashCombo = { n: 0, pts: 0 }));
      } else this.dashCombo = null;
      const g = this.guide;
      if (!g) return;
      g.t -= dt; g.list = g.list.filter((s) => !s.dead);
      if (g.t <= 0 || !g.list.length) { this.guide = null; return; }
      if (!this.pointerActive) return;
      const k = Math.max(-1, Math.min(1, this.fingerV / GUIDE.full));
      if (Math.abs(k) < 0.08) return;
      for (const s of g.list) {
        const v = Math.hypot(s.vx, s.vy) || 1; s.vx += k * GUIDE.turn * v * real;
        const q = v / (Math.hypot(s.vx, s.vy) || 1); s.vx *= q; s.vy *= q;
        this.parts.push({ x: s.x, y: s.y, vx: 0, vy: 0, life: 0.35, max: 0.35, g: 0, c: '#7fff9c' });
      }
    }
    // cuánto falta para otro impulso, a los pies del robot
    drawDash(ctx) {
      if (!this.skills.impulso || this.phase !== 'cae' || (this.held && !this.honda)) return;
      const x = R.snap(this.robot.x), k = 1 - Math.max(0, this.dashWait) / DASH.wait;
      ctx.fillStyle = '#2a3142'; ctx.fillRect(x - 11, this.groundY + 4, 22, 3);
      ctx.fillStyle = k < 1 ? '#8c98ac' : '#7fff9c'; ctx.fillRect(x - 10, this.groundY + 4.5, 20 * k, 2);
    }

    // si hay que soltarlo sin lanzarlo (golpe, o ya no queda nada en el cielo), se rompe ahí mismo
    dropHeld() {
      if (this.cargador) {
        const l = this.mag; this.mag = []; this.held = this.anchor = null;
        for (const q of l) this.breakBody(Object.assign(q, { kind: 'chunk', x: this.robot.x + rand(-6, 6), y: this.groundY - R.ROBOT_H - 8 }), 1, rand(-0.5, 0.5), -1, 120);
        return;
      }
      const h = this.held; if (!h) return;
      const y = this.heldY, x = h.x !== undefined ? h.x : this.robot.x;
      this.held = this.anchor = null; this.loose = false;
      this.breakBody(Object.assign(h, { kind: 'chunk', x, y }), 1, 0, -1, 120);
    }
    // lo más cercano que se puede romper desde un punto: ahí van los cristales de sal
    seekTargets(x, y, power, skip) {
      return this.bodies.filter((o) => o !== skip && !o.dead && !o.shot && o.kind === 'chunk' && !(o.armed > 0) && (this.mode.shots || o.size <= power) && o.y > 0 && o.y < this.groundY - 25)
        .map((o) => [Math.hypot(o.x - x, o.y - y), o]).filter(([d]) => d < SEEK_R).sort((a, b) => a[0] - b[0]).slice(0, AMMO.salt.seek).map(([, o]) => o);
    }
    // techo: el proyectil rebota y vuelve
    ceiling(b) { if (b.y < b.r && b.vy < 0) { b.y = b.r; b.vy = -b.vy * 0.6; } }
    // choque sin rotura: rebotan los dos según su peso, así que lo pequeño le cambia el rumbo a lo grande
    bounce(s, o, pad = 0) {
      const dx = s.x - o.x, dy = s.y - o.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
      const ms = MASS[s.size], mo = MASS[o.size], v = (s.vx - o.vx) * nx + (s.vy - o.vy) * ny;
      if (v < 0) {
        const j = (-1.8 * v) / (1 / ms + 1 / mo);
        s.vx += (j / ms) * nx; s.vy += (j / ms) * ny;
        o.vx -= (j / mo) * nx; o.vy -= (j / mo) * ny;
      }
      const gap = s.r + o.r + pad + 0.5;
      s.x = o.x + nx * gap; s.y = o.y + ny * gap;
    }
    clank(s, o, pad) {
      this.bounce(s, o, pad);
      for (const b of [s, o]) if (!b.shot) { b.gx = 0; b.frozen = 0; b.g = Math.max(b.g, KNOCK_G); }
      this.particles((s.x + o.x) / 2, (s.y + o.y) / 2, 6, ['#ffffff', '#ffe08a'], 70, 0.25, 0);
      R.audio.play('clank', o.size);
    }
    // dos iguales se rompen los dos; si no, lo pequeño desvía a lo grande. Lo recién roto de tamaño
    // mayor rompe lo menor. Lo que aún no se ve no choca.
    collide() {
      const seen = (b) => b.kind === 'chunk' && !b.dead && !b.shot && !b.entering && b.y > b.r;
      for (let i = 0; i < this.bodies.length; i++) {
        for (let j = i + 1; j < this.bodies.length; j++) {
          const a = this.bodies[i], o = this.bodies[j];
          if (!seen(a)) break;
          if (!seen(o) || (a.gen && a.gen === o.gen)) continue;
          const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy) || 1;
          if (d >= a.r + o.r) continue;
          const nx = dx / d, ny = dy / d, c = Math.max(a.chain, o.chain) + 1;
          const [big, small] = a.size >= o.size ? [a, o] : [o, a];
          if (a.size === o.size || (this.mode.sky && !(big.armed > 0))) {
            this.fx.link(a, o);
            const combo = this.comboOf(a) || this.comboOf(o);
            this.breakBody(o, c, nx, Math.min(ny, 0.2) - 0.5, 140, combo);
            this.breakBody(a, c, -nx, Math.min(-ny, 0.2) - 0.5, 140, combo);
          } else if (big.armed > 0) {
            this.fx.link(big, small);
            const q = big === a ? 1 : -1;
            this.breakBody(small, big.chain + 1, nx * q, Math.min(ny * q, 0.2) - 0.5, 140, this.comboOf(big));
          } else this.clank(small, big);
        }
      }
    }
    updateShots(dt) {
      for (const s of this.bodies) {
        if (!s.shot || s.dead) continue;
        this.rich = !!s.rocket;
        if (this.piece === 'prisma' && !s.seeker) this.steer(s, dt, s.power);
        this.ceiling(s);
        if (!this.fx.calm) this.parts.push({ x: s.x + rand(-s.r, s.r) * 0.6, y: s.y + rand(-s.r, s.r) * 0.6, vx: 0, vy: 0, life: 0.25, max: 0.25, g: 0, c: shotAmmo(s).c });
        const e = this.sentry;
        if (e && !e.friend && Math.hypot(e.x - s.x, e.y - s.y) < SENTRY_R + s.r + HIT_PAD) {
          this.befriend(s.combo);
          const v = Math.hypot(s.vx, s.vy) || 1; this.spend(s, s.vx / v, s.vy / v);
          continue;
        }
        for (const o of this.bodies) {
          // los trozos recién rotos van armados: son aliados, no gastan el tiro
          if (o === s || o.dead || o.shot || o.kind !== 'chunk' || o.armed > 0) continue;
          if (Math.hypot(o.x - s.x, o.y - s.y) >= s.r + o.r + HIT_PAD) continue;
          const v = Math.hypot(s.vx, s.vy) || 1, nx = s.vx / v, ny = s.vy / v;
          const m = shotAmmo(s);
          if (!this.mode.shots && o.size > s.power && !m.blast) {
            this.shotHits++;
            this.clank(s, o, HIT_PAD); this.join(o, s.combo, PUSHED);
            if (!this.demo) { this.popup(o.x, o.y - o.r - 8, 'DESVIADO!', '#c8d0dc'); this.tip('small'); }
            if (m.freeze || --s.hits <= 0) { this.spend(s, nx, ny); break; }
            continue;
          }
          this.fx.link(s, o);
          this.breakBody(o, ++s.chain, nx, ny - 0.3, 170, s.combo);
          if (m.fire) this.boom(o.x, o.y, m.fire + o.size * 4, s.chain, m.c, s.power, s.combo);
          if (this.piece === 'mecha' && !s.lit && !s.seeker) { s.lit = true; this.boom(o.x, o.y, MECHA + o.size * 4, s.chain, AMMO.coal.c, s.power, s.combo); }
          this.shotHits++;
          // contra uno igual (o mayor, si el modo deja romperlo) se rompen los dos; solo el metal sigue
          if (o.size >= s.power && s.type !== 'metal' && !s.drill && !s.bat) s.hits = 0;
          if (--s.hits <= 0) { this.spend(s, nx, ny); break; }
          if (s.bat) { this.rebound(s, o); break; }
        }
      }
      this.rich = false;
    }
    // rompe todo lo que hay en un radio
    boom(x, y, rad, chain, color, power, combo) {
      const max = power === 1 && !this.mode.shots ? 1 : 3; // una explosión rompe de todo, salvo la de algo pequeño
      this.fx.blast(x, y, rad, color);
      this.shake = Math.max(this.shake, rad > 60 ? 4 : 2);
      R.audio.play('big');
      for (const o of [...this.bodies]) {
        const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1;
        if (!o.dead && !o.shot && o.kind === 'chunk' && !(o.armed > 0) && o.size <= max && d < rad + o.r) this.breakBody(o, chain + 1, dx / d, dy / d - 0.4, 150, combo);
      }
    }
    // la munición se gasta: explota, congela o se rompe sin más
    spend(s, nx, ny) {
      const m = shotAmmo(s), c = s.chain;
      this.breakBody(s, c, -nx * 0.4, -0.8, 120, s.combo);
      if (m.blast) this.boom(s.x, s.y, m.blast + s.size * 7, c, m.c, s.power, s.combo);
      // los cristales pegan como el meteorito del que salen; ellos ya no se dividen más
      if (m.seek && !s.seeker) for (const o of this.seekTargets(s.x, s.y, s.power)) {
        const T = Math.hypot(o.x - s.x, o.y - s.y) / 330, q = Math.atan2(o.y + o.vy * T - s.y, o.x + o.vx * T - s.x);
        this.bodies.push({ kind: 'chunk', shot: true, combo: s.combo, seeker: true, type: 'salt', size: 1, r: R.RADIUS[1], spr: s.spr, x: s.x, y: s.y, vx: Math.cos(q) * 330, vy: Math.sin(q) * 330, g: 20, chain: c, gen: ++this.gen, armed: 0, hits: 1, power: s.power });
      }
      if (m.pull) {
        this.wells.push({ x: s.x, y: s.y, r: m.pull + s.size * 9, t: PULL_TIME, combo: s.combo });
        R.audio.play('pull');
      }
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
    drawPath(ctx, a, thin, pellet, self) { // self: con la pala, el que va a rebotar, que aún está en el cielo
      const m = pellet ? PELLET : this.ammo(this.held), s = this.shotFrom(a), dt = 1 / 120, T = (this.up.escudo ? 1.5 : 1) * (thin ? 0.6 : 1);
      const seen = new Set(self ? [self] : []), ring = (x, y, r) => {
        const n = Math.ceil(r * 1.6);
        for (let i = 0; i < n; i++) { const q = (i / n) * Math.PI * 2 + this.time * 2; ctx.fillRect(R.snap(x + Math.cos(q) * r), R.snap(y + Math.sin(q) * r), 1.5, 1.5); }
      };
      const drill = !pellet && this.piece === 'broca' && drills(m);
      let hits = m.hits(this.held.size) + (drill ? DRILL : 0);
      for (let i = 1; i < T * 120; i++) {
        s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        if (this.piece === 'prisma') this.steer(s, dt, this.held.size, seen);
        if (s.x < s.r) { s.x = s.r; s.vx = Math.abs(s.vx) * 0.9; }
        if (s.x > this.W - s.r) { s.x = this.W - s.r; s.vx = -Math.abs(s.vx) * 0.9; }
        this.ceiling(s);
        const e = this.sentry;
        if (e && !e.friend && Math.hypot(e.x - s.x, e.y - s.y) < SENTRY_R + s.r + HIT_PAD) { ctx.globalAlpha = 1; ctx.fillStyle = '#7fff9c'; ring(e.x, e.y, SENTRY_R + 6); break; }
        const o = this.bodies.find((b) => b.kind === 'chunk' && !b.shot && !(b.armed > 0) && !seen.has(b) && Math.hypot(b.x - s.x, b.y - s.y) < b.r + s.r + HIT_PAD);
        if (o) {
          const big = !this.mode.shots && o.size > this.held.size && !m.blast;
          if (!big) seen.add(o);
          ctx.globalAlpha = 1; ctx.fillStyle = m.c;
          if (big) {
            // flecha: no lo rompe, lo empuja hacia ahí
            const d = Math.hypot(o.x - s.x, o.y - s.y) || 1, ux = (o.x - s.x) / d, uy = (o.y - s.y) / d;
            for (let q = o.r + 3; q < o.r + 17; q += 0.5) ctx.fillRect(R.snap(o.x + ux * q), R.snap(o.y + uy * q), 1.5, 1.5);
            for (let q = 0; q < 6; q += 0.5) for (const k of [-1, 1]) ctx.fillRect(R.snap(o.x + ux * (o.r + 17 - q) - uy * q * 0.8 * k), R.snap(o.y + uy * (o.r + 17 - q) + ux * q * 0.8 * k), 1.5, 1.5);
            if (m.freeze) ring(s.x, s.y, m.freeze + this.held.size * 7);
            seen.add(o);
            this.bounce(s, { x: o.x, y: o.y, vx: o.vx, vy: o.vy, r: o.r, size: o.size }, HIT_PAD);
            if (m.freeze || --hits <= 0) break;
            continue;
          }
          for (const [ux, uy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
            const q = o.r + 4, x = R.snap(o.x + ux * q), y = R.snap(o.y + uy * q);
            ctx.fillRect(ux < 0 ? x : x - 3, y, 4, 1); ctx.fillRect(x, uy < 0 ? y : y - 3, 1, 4);
          }
          if (m.fire) ring(o.x, o.y, m.fire + o.size * 4);
          if (this.piece === 'mecha' && seen.size === 1) ring(o.x, o.y, MECHA + o.size * 4);
          if (m.seek) for (const q of this.seekTargets(s.x, s.y, this.held.size, o)) {
            const n = Math.hypot(q.x - o.x, q.y - o.y) / 4;
            for (let j = 1; j < n; j++) ctx.fillRect(R.snap(o.x + ((q.x - o.x) * j) / n), R.snap(o.y + ((q.y - o.y) * j) / n), 1, 1);
            ring(q.x, q.y, q.r + 3);
          }
          if (m.blast || m.freeze) ring(s.x, s.y, (m.blast || m.freeze) + this.held.size * 7);
          if (m.pull) ring(s.x, s.y, m.pull + this.held.size * 9);
          if (this.pala && this.held.type !== 'metal' && !drill) break; // con la pala rebota: hasta el primer golpe
          if (o.size >= this.held.size && this.held.type !== 'metal' && !drill) break;
          if (--hits <= 0) break;
        }
        if (i % (m.speed ? 1 : thin ? 7 : 5)) continue; // el metal, una línea continua
        ctx.globalAlpha = 1 - (i / (T * 120)) * 0.7;
        const z = thin ? 1 : 2;
        ctx.fillStyle = '#2a3142'; ctx.fillRect(R.snap(s.x) - 1, R.snap(s.y) - 1, z + 1, z + 1);
        ctx.fillStyle = m.c; ctx.fillRect(R.snap(s.x) - 0.5, R.snap(s.y) - 0.5, z, z);
      }
      ctx.globalAlpha = 1;
    }
    drawSling(ctx) {
      const rb = this.robot, gy = this.groundY, h = this.held, rx = R.snap(rb.x);
      this.drawDash(ctx); this.drawCharge(ctx);
      if (this.pala) return this.drawBat(ctx);
      if (this.cargador && this.phase === 'cae') this.drawMag(ctx);
      if (h && this.honda) return this.drawSpin(ctx);
      if (!h) {
        // imán abierto
        if (rb.stun > 0 || this.phase !== 'cae') return;
        ctx.globalAlpha = 0.45 + 0.15 * Math.sin(this.time * 6);
        R.blit(ctx, R.shieldSprite(this.shieldR), rx - this.shieldR - 2, this.shieldCY - this.shieldR - 2);
        ctx.globalAlpha = 1;
        this.fx.drawShield(ctx, rx, this.shieldCY, this.shieldR);
        return;
      }
      const aiming = !!this.anchor && this.settled, a = aiming ? this.aimA : 0;
      if (aiming) {
        if (this.cargador) this.mag.forEach((q, i) => { this.held = q; this.drawPath(ctx, this.magAngle(a, i), true); this.held = h; });
        else this.angles(a).forEach((q, i, all) => this.drawPath(ctx, q, all.length > 1));
        if (this.piece === 'trabuco' && this.charge > 0) for (const q of this.pelletAngles(a)) this.drawPath(ctx, q, true, true);
        ctx.globalAlpha = 1;
      }
      // en la franja del dedo: desde dónde tiras y hasta dónde
      if (aiming && !this.demo) {
        const p = this.anchor, f = this.finger, n = Math.ceil(Math.hypot(f.x - p.x, f.y - p.y) / 3);
        ctx.fillStyle = this.ammo(h).c;
        ctx.globalAlpha = 0.7;
        for (let i = 0; i < 12; i++) { const q = (i / 12) * Math.PI * 2; ctx.fillRect(R.snap(p.x + Math.cos(q) * 5), R.snap(p.y + Math.sin(q) * 5), 1, 1); }
        for (let i = 0; i <= n; i++) ctx.fillRect(R.snap(p.x + ((f.x - p.x) * i) / (n || 1)), R.snap(p.y + ((f.y - p.y) * i) / (n || 1)), 1.5, 1.5);
        ctx.globalAlpha = 1;
      }
      // el meteorito tira de las gomas hacia atrás
      const pull = aiming ? Math.min(7, 2 + Math.hypot(this.finger.x - this.anchor.x, this.finger.y - this.anchor.y) / 6) : 0;
      const hx = rx - Math.sin(a) * pull, hy = this.heldY + Math.cos(a) * pull * 0.7;
      const spr = R.meteorSprite(h), top = gy - R.ROBOT_H + 3 - (this.robot.up || 0);
      for (const side of [-1, 1]) {
        const x0 = rx + side * 11, y0 = top - 9, x1 = hx + side * h.r * 0.8, y1 = hy + h.r * 0.5, n = 24;
        ctx.fillStyle = '#2a3142'; ctx.fillRect(x0 - 1.5, y0 - 1, 3, 13);
        ctx.fillStyle = '#c8d0dc'; ctx.fillRect(x0 - 0.5, y0, 1, 11);
        ctx.fillStyle = R.shieldColor;
        for (let i = 0; i <= n; i++) ctx.fillRect(R.snap(x0 + ((x1 - x0) * i) / n) - 0.5, R.snap(y0 + ((y1 - y0) * i) / n), 1, 1);
      }
      if (!this.cargador) R.blit(ctx, spr, R.snap(hx) - spr.width / R.PX / 2, R.snap(hy) - spr.height / R.PX / 2); // las del cargador ya están dibujadas
      // qué munición es: aro de su color y nombre
      const m = this.ammo(h);
      ctx.fillStyle = m.c;
      if (!this.cargador) for (let i = 0; i < 10; i++) { const q = (i / 10) * Math.PI * 2 + this.time * 4; ctx.fillRect(R.snap(hx + Math.cos(q) * (h.r + 3)), R.snap(hy + Math.sin(q) * (h.r + 3)), 1.5, 1.5); }
      if (!this.demo) {
        this.tag(ctx, this.cargador ? 'CARGA DE ' + this.mag.length : m.text, rx, gy + 9 * this.zoom, m.c);
      }
      // lo que queda de cámara lenta
      if (aiming && this.slowT < this.slowMax && !this.demo) {
        const w = 24 * Math.min(1, 1 - this.slowT / this.slowMax);
        ctx.fillStyle = '#2a3142'; ctx.fillRect(rx - 13, gy + 4, 26, 3);
        ctx.fillStyle = R.shieldColor; ctx.fillRect(rx - 12, gy + 4.5, w, 2);
      }
    }

    // algo grande te cae encima sin escudo: golpe y aturdimiento
    bump(b) {
      if (this.piece === 'casco' && this.charge > 0) {
        this.robot.safe = SAFE_TIME;
        // lo rompe entero de un cabezazo y todo su material cae al lado
        b.dead = true; this.stats.broken++; this.fx.shatter(b, 1, 0, -1);
        for (let i = 0; i < b.size * b.size * 2; i++) { this.settle(this.matOf(b.type), b.x + rand(-14, 14)); if (b.ore && i % 2) this.settle(b.ore, b.x + rand(-14, 14)); }
        this.usePiece(this.robot.x, this.groundY - 44, 'CASCO!');
        this.shake = 2;
        return;
      }
      this.robot.stun = 0.8 * this.heal; this.stats.hits++;
      this.dropHeld();
      if (this.sling) { this.robot.safe = 0.8 * this.heal + SAFE_TIME; }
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
      if (b.pellet) return;
      if (b.kind === 'grain') {
        this.settle(b.mat, b.x);
        return;
      }
      const col = R.METEOR_COLORS[b.type];
      if (b.type === 'gas') { this.particles(b.x, this.groundY - 2, 10, [col.light, col.base], 30, 0.7, -10); return; }
      const deep = this.deep; // con la marea alta el agua para el golpe
      if (!deep) this.crush(b.x, b.size);
      if (b.size === 1 && b.gen > 0 && this.up.cesta) {
        // red de suelo: los trozos que has roto dejan material aunque no los remates
        this.settle(this.matOf(b.type), b.x + rand(-2, 2)); if (b.ore) this.settle(b.ore, b.x + rand(-2, 2));
        this.particles(b.x, this.groundY - 1, 4, [col.light, col.base], 25, 0.3);
        return;
      }
      this.stats.lostGround++;
      if (deep) {
        for (let i = 0; i < 6 + b.size * 6; i++) this.parts.push({ x: b.x + rand(-b.r, b.r), y: this.groundY - this.tideH, vx: rand(-45, 45), vy: rand(-60, -20) * (0.6 + b.size * 0.4), life: 0.7, max: 0.7, g: 220, c: i % 2 ? '#ffffff' : '#8ce8f4' });
        if (b.size >= 2) R.audio.play('wave');
        return;
      }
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
      this.robot.shield = false; this.pointerActive = false; this.held = this.anchor = null;
      const s = this.stats, played = Math.min(this.waves, this.wave + 1); // con la bodega llena, wave es la que se acaba de jugar
      if (this.score) this.score.finish({ played, left: this.waves - played, hits: s.hits, kept: s.grains ? 1 - s.crushed / s.grains : 0 });
      R.audio.play('end');
    }

    result() {
      return {
        cargo: Object.assign({}, this.cargo), load: this.load, capacity: this.capacity,
        time: this.time, reason: this.endReason, combo: this.bestCombo, score: this.score && this.score.end,
        stats: Object.assign({}, this.stats), atm: this.atm, town: this.townRun,
      };
    }

    // ---------- bucle ----------
    update(dt) {
      const rb = this.robot;
      if (this.pointerActive && dt > 0) { // velocidad del dedo, suavizada: no avisa en cada fotograma
        this.fingerV += ((this.finger.x - this.lastX) / dt - this.fingerV) * (1 - Math.exp(-30 * dt));
        this.lastX = this.finger.x;
      }
      // al romper algo grande todo se congela un instante
      if (this.fx.stop > 0 && !this.ended) { this.fx.stop -= dt; return; }
      this.clock += dt;
      const aimSlow = this.held && this.anchor && !this.ended;
      if (this.tipT > 0) { this.tipT -= dt; if (!aimSlow && !this.held) dt *= TIP_SLOW; }
      // cámara lenta mientras se apunta, con un límite para que no se pueda abusar
      if (aimSlow) {
        this.aimT += dt;
        if (!this.settled) this.settleAim(dt);
        else {
          this.slowT += dt;
          this.aimA += (this.aimAngle() - this.aimA) * (1 - Math.exp(-25 * dt));
        }
        const k = Math.min(1, Math.max(0, (this.slowT - this.slowMax + SLOW_OUT) / SLOW_OUT));
        dt *= SLOW + (1 - SLOW) * k * k;
      }
      const real = dt; // el dedo no va a cámara lenta: lo guiado gira igual
      if (this.guide && !this.pala && !this.held && this.pointerActive && !this.ended) dt *= GUIDE.slow;
      this.updateFx(dt);
      if (this.score) this.score.tick(dt);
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
      // acabada la oleada, sin nada que romper, lo atrapado y los tiros que vuelven a caer se deshacen:
      // si no, se podría seguir lanzando y atrapando sin que la oleada terminara nunca
      if (!falling && this.sling && !this.bodies.some((b) => b.kind === 'chunk' && !b.shot)) {
        this.dropHeld();
        for (const b of [...this.bodies]) if (b.shot && b.vy > 0) this.breakBody(b, 1, 0, -1, 120);
      }
      if (!falling && !this.bodies.length) {
        this.phase = 'recoge'; this.phaseT = 0; this.sweep = 0; this.got = emptyCargo();
        this.fx.startCollect();
        rb.shield = false; rb.stun = rb.safe = 0;
        return;
      }

      // aparición de meteoritos
      const rate = (0.9 + 1.3 * Math.min(1, (this.wave + this.waveT / this.waveLen) / this.waves)) * (this.sling ? SLING_RATE : 1);
      if (falling) this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawnMeteor(); this.spawnT = rand(0.75, 1.75) / rate; }
      if (falling) this.burstT -= dt;
      if (this.burstT <= 0 && !this.demo && !this.lesson) {
        this.burstLeft = this.sling ? 4 : 6; this.burstT = rand(18, 26);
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
        else rb.shield = !!low;
        if (low) this.aim(this.sling ? this.landing(low) : low.x);
      }

      // robot: solo se mueve mientras atiende al dedo
      if (rb.stun > 0) {
        rb.stun -= dt;
        if (Math.random() < 0.3) this.particles(rb.x + rand(-5, 5), this.groundY - 22, 1, ['#ffd24d', '#ffffff'], 30, 0.3);
      }
      if (rb.safe > 0) rb.safe -= dt;
      if (this.driving && rb.stun <= 0) {
        const d = rb.targetX - rb.x, step = this.speed * dt * (this.wading ? WADE : 1);
        if (this.ice > 0) {
          // sobre el hielo cuesta arrancar y cuesta frenar
          this.slip += (Math.max(-1, Math.min(1, d / 14)) * this.speed - this.slip) * Math.min(1, dt * 3.2);
          rb.x += this.slip * dt;
        } else rb.x += Math.abs(d) <= step ? d : Math.sign(d) * step;
        rb.x = Math.max(11, Math.min(this.W - 11, rb.x));
        if (Math.abs(d) > 1) rb.walk += dt;
      }

      if (this.batT > 0) this.batT -= dt;
      this.updateSkills(dt, real);
      if (this.honda) this.updateSpin(dt);
      if (this.cargador) this.updateMag(dt);
      if (dt > 0) { this.vx += ((rb.x - this.wasX) / dt - this.vx) * Math.min(1, dt * 14) || 0; }
      this.wasX = rb.x;
      if (!this.demo) { const arm = this.pala ? 'pala' : this.honda ? 'honda' : this.cargador ? 'cargador' : ''; if (arm && this.time > 0.6) this.tip(arm); if (this.skills.guiado && this.time > (arm ? 7 : 0.6)) this.tip('guiado'); if (this.skills.impulso && this.time > 13) this.tip('impulso'); }
      const shieldOn = rb.shield && rb.stun <= 0;
      const scy = this.shieldCY;
      if (this.up.iman) this.pullGround(dt);
      if (this.def.wind && !this.demo) this.updateWind(dt, falling);
      if (this.def.cold && !this.demo) this.updateIce(dt, falling);
      if (this.def.sea && !this.demo) this.updateTide(dt, falling);
      if (this.def.peace && !this.demo && this.sling && !this.sentry && falling && (this.sentryT -= dt) <= 0) this.callSentry();
      if (this.piece === 'aliado' && this.allyWave !== this.wave && falling && !this.sentry) { this.allyWave = this.wave; this.callAlly(); }
      if (this.laserLeft > 0 && !this.lesson && (this.laserT -= dt) <= 0) this.fireLaser();
      for (const q of this.wells) q.t -= dt;
      this.wells = this.wells.filter((q) => q.t > 0);

      const n = this.bodies.length;
      for (let i = 0; i < n; i++) {
        const b = this.bodies[i];
        if (b.dead) continue;
        if (b.frozen > 0) { b.frozen -= dt; continue; }
        b.vy += (b.kind === 'grain' ? GRAV : b.g) * dt;
        if (this.wind > 0) b.vx += this.windDir * (b.kind === 'grain' ? 90 : 60 / b.size) * dt;
        if (b.kind === 'chunk' && !b.shot) for (const q of this.wells) {
          const dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy);
          if (d > q.r || d < 1 || b.entering) continue;
          const f = 1 - 2.2 * dt; // frena un poco, para que no dé vueltas sin chocar
          b.gx = 0; b.vx = b.vx * f + (dx / d) * PULL_ACC * dt; b.vy = b.vy * f + (dy / d) * PULL_ACC * dt;
          b.g = Math.max(b.g, KNOCK_G);
          this.join(b, q.combo, IN_WELL);
        }
        if (b.gx) b.vx += b.gx * dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
        // lo que viene de fuera no choca con el borde al entrar
        if (b.entering && ((b.x >= b.r && b.x <= this.W - b.r) || b.vx * (this.W / 2 - b.x) <= 0)) b.entering = false;
        if (b.armed > 0) b.armed -= dt;
        if (!b.entering && b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.9; b.gx = 0; }
        if (!b.entering && b.x > this.W - b.r) { b.x = this.W - b.r; b.vx = -Math.abs(b.vx) * 0.9; b.gx = 0; }

        // chispas que suelta la estela
        if (b.kind === 'chunk' && b.gen === 0 && b.type !== 'gas' && b.vy > 20 && !(b.frozen > 0) && Math.random() < 0.15) {
          const back = b.r * rand(1, 2.5);
          this.parts.push({ x: b.x + rand(-b.r, b.r) * 0.6 - (this.sling ? (back * b.vx) / b.vy : 0), y: b.y - back, vx: rand(-8, 8), vy: -5, life: 0.4, max: 0.4, g: 0, c: Math.random() < 0.5 ? '#ffd048' : '#fc8024' });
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
            (!this.sling || this.held || (this.pala && this.batT > 0 && !b.shot)) && Math.abs(b.x - rb.x) < 7 + b.r && b.y + b.r >= this.groundY - R.ROBOT_H + 2) { this.bump(b); continue; }
        }
        // la pala: es una barra recta sobre la cabeza
        if (this.pala && b.vy > 0 && this.batable(b) && rb.stun <= 0 && this.batT <= 0 && b.y + b.r >= this.batY && b.y < this.groundY - 10 && Math.abs(b.x - rb.x) < this.batW + b.r * 0.6) { this.hitBat(b); continue; }
        // el imán: atrapa lo que viene del cielo y los trozos medianos, y deshace los pequeños; con las manos llenas, lo grande golpea
        if (this.sling && b.vy > 0 && b.kind === 'chunk' && rb.stun <= 0 && (b.size === 1 || !this.held)) {
          const crumb = b.size === 1 && (b.gen > 0 || this.held);
          if (this.pala && !crumb) { if (b.y + b.r >= this.groundY) this.hitGround(b); continue; }
          const dx = b.x - rb.x, dy = b.y - scy, dist = Math.hypot(dx, dy);
          if (dy < 3 && dist < this.shieldR + b.r) {
            if (crumb) this.hitShield(b, dx, dy, dist); else this.grab(b);
            continue;
          }
        }
        if (b.y + b.r >= this.groundY) this.hitGround(b);
      }

      if (this.sling) this.updateShots(dt);

      if (this.sling) this.collide();
      // con el escudo, roturas en cadena: un trozo "armado" rompe lo que toca
      else for (let i = 0; i < this.bodies.length; i++) {
        const a = this.bodies[i];
        if (a.dead || a.kind !== 'chunk' || !(a.armed > 0)) continue;
        for (let j = 0; j < this.bodies.length; j++) {
          const o = this.bodies[j];
          if (o === a || o.dead || o.shot || o.kind !== 'chunk' || o.gen === a.gen) continue;
          const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy);
          if (d < a.r + o.r) {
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

    // torre láser: rompe sola lo más grande que esté ya bajando sobre la ciudad
    fireLaser() {
      const o = this.bodies.filter((b) => b.kind === 'chunk' && b.size >= 2 && b.type !== 'gas' && !b.dead && !b.shot && !(b.armed > 0) && !b.entering && b.vy > 0 && b.y > this.groundY * LASER.from && b.y < this.groundY - 45)
        .sort((a, b) => b.size - a.size || b.y - a.y)[0];
      if (!o) return;
      const t = this.towers[this.laserLeft % this.towers.length], x = this.W / 2 + (t.c - t.r) * (R.TILE_W / 2), y = this.groundY - R.BUILDING_H - this.city.n + 8 + Math.ceil((t.c + t.r) / 2); // donde la dibuja drawTownLayer
      this.laserLeft--; this.laserT = LASER.gap / this.towers.length;
      this.beams.push({ x0: x, y0: y, x1: o.x, y1: o.y, life: 0.32 });
      this.breakBody(o, 1, 0, -0.5, 150);
      R.audio.play('zap');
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
        if (!this.tip('wind')) this.popup(this.W / 2, 74 * this.zoom, this.windDir > 0 ? 'VIENTO >>>' : '<<< VIENTO', '#f5dc9a', 2);
        R.audio.play('steam');
        return;
      }
      this.wind -= dt;
      this.blowT += dt;
      if (this.blowT > 0.3) { this.blowT = 0; this.slide(() => this.windDir); }
      for (let i = 0; i < 2; i++) this.parts.push({ x: this.windDir > 0 ? -2 : this.W + 2, y: rand(20, this.groundY), vx: this.windDir * rand(140, 240), vy: rand(-4, 8), life: 1.2 * this.zoom, max: 1.2 * this.zoom, g: 0, c: Math.random() < 0.5 ? '#f5dc9a' : '#c79a5b' });
    }

    // ventisca: durante 5 s nieva fuerte, y el viento arrastra al robot: le cuesta arrancar y frenar
    updateIce(dt, falling) {
      if (this.ice <= 0) {
        if (falling) this.iceT -= dt;
        if (this.iceT > 0) return;
        this.ice = 5; this.iceT = rand(10, 15); this.slip = 0; this.windDir = Math.random() < 0.5 ? -1 : 1;
        if (!this.tip('snow')) this.popup(this.W / 2, 74 * this.zoom, 'VENTISCA: TE LLEVA!', '#c8f4ff', 1);
        R.audio.play('steam');
        return;
      }
      this.ice -= dt;
      for (let i = 0; i < 5; i++) this.parts.push({ x: rand(-30, this.W + 30), y: -2, vx: this.windDir * rand(40, 90), vy: rand(110, 190), life: 2 * this.zoom, max: 2 * this.zoom, g: 0, c: Math.random() < 0.6 ? '#ffffff' : '#b8e4ff' });
    }

    // marea alta: durante 6 s el agua frena al robot, pero también lo que cae: nada aplasta ni daña la ciudad
    get deep() { return this.tideH > TIDE * 0.5; }
    get wading() { return this.deep && !(this.city && this.city.working('faro')); }
    updateTide(dt, falling) {
      if (this.tide > 0) { this.tide -= dt; return; }
      if (falling) this.tideT -= dt;
      if (this.tideT > 0) return;
      this.tide = TIDE_TIME; this.tideT = rand(11, 16);
      if (!this.tip('tide')) this.popup(this.W / 2, 74 * this.zoom, 'MAREA ALTA', '#8ce8f4', 2);
      R.audio.play('wave');
    }

    // Centinela: una máquina de la guerra que aún no sabe que ha terminado. Busca tus montones y les
    // tira rocas. Si le das con un tiro se hace amiga, rompe lo que tiene cerca y te deja circuitos.
    callSentry() {
      const dir = Math.random() < 0.5 ? 1 : -1;
      this.sentry = { x: dir > 0 ? -16 : this.W + 16, y: this.groundY * rand(0.24, 0.34), t: 0, throwT: 3.2, friend: false, zapT: 0.35, left: SENTRY_HELP, away: false };
      if (!this.tip('sentry')) this.popup(this.W / 2, 74 * this.zoom, 'CENTINELA!', '#ff6b6b', 2);
      R.audio.play('sentry');
    }
    // el montón más grande, o el robot si el suelo está vacío
    sentryAim() {
      const p = this.piles; let best = 5, x = this.robot.x;
      for (let i = 0; i < p.length; i++) {
        let n = 0; for (let k = -4; k <= 4; k++) n += p[i + k] || 0;
        if (n > best) { best = n; x = i * CW + 1; }
      }
      return Math.max(16, Math.min(this.W - 16, x));
    }
    // pieza Aliado: un centinela amigo que se queda toda la oleada
    callAlly() {
      this.sentry = { x: this.W * (Math.random() < 0.5 ? 0.25 : 0.75), y: -18, home: this.groundY * 0.3, t: 0, friend: true, ally: true, zapT: 1.5, left: ALLY.left, away: false };
      R.audio.play('friend');
    }
    befriend(combo) {
      const e = this.sentry;
      this.comboHit(combo, { x: e.x, y: e.y + 30, size: 3 }); // puntúa como romper uno grande
      e.friend = true; e.t = 0; this.stats.friends++;
      this.popup(e.x, e.y - 16, 'AMIGO!', '#7fff9c', 2);
      this.fx.blast(e.x, e.y, 26, '#7fff9c');
      for (let i = 0; i < 4; i++) this.grain('chip', e.x + rand(-4, 4), e.y + 6, rand(-30, 30), rand(-40, 0));
      R.audio.play('friend');
    }
    updateSentry(dt) {
      const e = this.sentry; if (!e) return;
      e.t += dt;
      if (this.phase !== 'cae' || this.ended || (!e.friend && (e.t > SENTRY_TIME || this.waveT > this.waveLen))) e.away = true;
      if (e.away) {
        e.y -= 90 * dt;
        if (e.y < -20) { this.sentry = null; this.sentryT = rand(9, 13); }
        return;
      }
      if (e.friend) {
        if (e.ally && e.y < e.home) e.y = Math.min(e.home, e.y + 90 * dt);
        e.zapT -= dt;
        if (e.zapT > 0) return;
        const o = e.left > 0 && this.bodies.filter((b) => b.kind === 'chunk' && !b.dead && !b.shot && !(b.armed > 0) && b.y > 0 && b.y < this.groundY - 20)
          .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0];
        if (!o) { if (e.left <= 0 || (e.t > 2.5 && !e.ally)) e.away = true; return; }
        e.left--; e.zapT = e.ally ? ALLY.gap : 0.28;
        this.fx.link(e, o); this.fx.link(e, o);
        this.breakBody(o, 1, 0, -0.5, 140);
        R.audio.play('zap');
        return;
      }
      const d = this.sentryAim() - e.x;
      e.x += Math.sign(d) * Math.min(Math.abs(d), 62 * dt);
      e.throwT -= dt;
      if (e.throwT > 0 || e.x < 12 || e.x > this.W - 12) return;
      e.throwT = SENTRY_THROW;
      this.stats.meteors++;
      this.bodies.push({ kind: 'chunk', type: 'rock', size: 3, r: R.RADIUS[3], x: e.x, y: e.y + 18, vx: 0, vy: 45, g: 30, chain: 0, gen: 0, armed: 0, spr: Math.floor(Math.random() * 3) });
      R.audio.play('sling', 3);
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
      if (this.piece !== 'casco') this.charge = USES[this.piece] || 0;
      this.laserLeft = this.towers.length * LASER.left; this.laserT = LASER.gap;
      this.robot.shield = this.pointerActive && !this.sling; // si no has soltado el dedo, sigues con el escudo
      if (this.robot.shield) R.audio.play('shield');
    }

    // aviso de algo nuevo; devuelve si lo ha enseñado. Si no puede ahora, queda para la próxima vez
    tip(id) {
      if (!this.tips || this.demo || this.tips[id] || this.tipT > 0 || (this.lesson && this.lesson.step < 4)) return false;
      this.tips[id] = true; this.tipNow = id; this.tipT = TIP_TIME;
      return true;
    }
    drawTip(ctx, W) {
      const [a, b] = this.tipNow === 'rock' ? [TIPS.rock[0], this.mode.tip] : TIPS[this.tipNow], k = Math.min(1, (TIP_TIME - this.tipT) * 6, this.tipT * 4);
      ctx.globalAlpha = Math.max(0, k);
      this.say(ctx, W, a, b);
      ctx.globalAlpha = 1;
    }

    // cada paso de la lección se supera haciéndolo
    updateLesson(dt) {
      const l = this.lesson;
      l.t += dt;
      const ok = [this.sling ? this.shotHits >= 2 : this.stats.broken >= 3, this.ground.length >= 12, this.wave >= 1, l.t > 5][l.step];
      if (ok) { l.step++; l.t = 0; if (l.step < 4) R.audio.play('chain', l.step); }
    }
    drawLesson(ctx, W) {
      const text = [
        this.sling ? (this.held ? ['ARRASTRA HACIA ATRAS PARA APUNTAR', 'AL SOLTAR LO LANZAS A LOS DEMAS'] : ['PONTE DEBAJO DE UN METEORITO', 'TU IMAN LO ATRAPA']) :
        ['PON EL DEDO ABAJO Y MUEVETE', 'EL ESCUDO ROMPE LOS METEORITOS'],
        ['EL MATERIAL SE QUEDA EN EL SUELO', 'ROMPE MAS Y HAZ MONTONES'],
        this.phase === 'recoge' ? ['YA NO CAE NADA', 'EL ROBOT RECOGE LO DEL SUELO'] : ['QUE NO CAIGAN LOS GRANDES!', 'APLASTAN EL MATERIAL QUE HAY DEBAJO'],
        ['OTRA OLEADA!', 'PROTEGE TUS MONTONES'],
      ][this.lesson.step];
      if (!text) return;
      this.say(ctx, W, text[0], text[1]);
    }

    updateFx(dt) {
      this.fx.update(dt, this.robot.x);
      this.updateSentry(dt);
      for (const b of this.beams) b.life -= dt;
      this.beams = this.beams.filter((b) => b.life > 0);
      this.tideH += ((this.tide > 0 && this.phase === 'cae' ? TIDE : 0) - this.tideH) * Math.min(1, dt * 3);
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
          ctx.globalAlpha = this.hintT > 0 ? 1 : 0.55 + 0.45 * pulse;
          this.tag(ctx, this.sling ? 'MUEVETE CON EL DEDO AQUI' : 'MANTEN EL DEDO AQUI', W / 2, gy + 24 * this.zoom, this.hintT > 0 ? '#ffb02c' : '');
          ctx.globalAlpha = 1;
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
        ctx.fillStyle = '#2a3142';
        ctx.fillRect(gx, y, CW, CW);
        ctx.fillStyle = this.time - g.t < 0.08 ? '#ffffff' : R.MAT_INFO[g.mat].color;
        ctx.fillRect(gx, y, CW - 0.5, CW - 0.5);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(gx + 1.5, y + 1.5, 1, 1);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(gx, y, CW - 0.5, 0.5); ctx.fillRect(gx, y, 0.5, 1.5);
      }
      // aviso: dónde va a aplastar algo grande
      if (!this.demo) for (const b of this.bodies) {
        if (b.kind !== 'chunk' || b.size < 3 || b.type === 'gas' || b.vy <= 0 || (this.deep && this.fallTime(b) < this.tide)) continue;
        ctx.fillStyle = Math.floor(this.time * 8) % 2 ? '#ff6b6b' : '#8f2f35';
        const lx = Math.round(this.landing(b)), x0 = Math.max(0, lx - CRUSH[b.size]);
        ctx.fillRect(x0, gy, Math.min(W, lx + CRUSH[b.size]) - x0, 2);
      }

      // cuerpos
      for (const b of this.bodies) {
        if (b.kind === 'grain') {
          const x = R.snap(b.x) - 1, y = R.snap(b.y) - 1;
          ctx.fillStyle = '#2a3142'; ctx.fillRect(x - 0.5, y - 0.5, 3, 3);
          ctx.fillStyle = R.MAT_INFO[b.mat].color; ctx.fillRect(x, y, 2, 2);
          ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x, y, 1, 0.5);
        } else {
          const base = R.meteorSprite(b), s = b.frozen > 0 && (b.frozen > 0.7 || Math.floor(b.frozen * 12) % 2) ? icedSprite(base) : base, tr = R.trailSprites[b.type][b.size];
          // la estela, solo en lo que cae del cielo
          if (tr && b.gen === 0 && !(b.frozen > 0)) {
            const f = tr[Math.floor(this.time * 11 + b.spr) % R.TRAIL_FRAMES];
            if (this.sling) {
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

      // rayo de la torre láser: grueso al salir y cada vez más fino
      for (const b of this.beams) {
        const n = Math.ceil(Math.hypot(b.x1 - b.x0, b.y1 - b.y0)), k = b.life / 0.32;
        for (const [c, w] of [['#ff4c6c', 3], ['#ffffff', 1.5]]) {
          const q = Math.max(0.5, R.snap(w * k)); ctx.fillStyle = c;
          for (let i = 0; i <= n; i++) ctx.fillRect(R.snap(b.x0 + ((b.x1 - b.x0) * i) / n - q / 2), R.snap(b.y0 + ((b.y1 - b.y0) * i) / n - q / 2), q, q);
        }
      }
      // pozos: aros que se cierran hacia el centro
      for (const q of this.wells) for (let k = 0; k < 3; k++) {
        const rad = q.r * (((q.t * 1.4 + k / 3) % 1 + 1) % 1), n = Math.ceil(rad * 1.3);
        ctx.fillStyle = k ? '#5cf0c8' : '#ffffff'; ctx.globalAlpha = 0.3 + 0.5 * (1 - rad / q.r);
        for (let i = 0; i < n; i++) { const an = (i / n) * Math.PI * 2 + q.t * 3; ctx.fillRect(R.snap(q.x + Math.cos(an) * rad), R.snap(q.y + Math.sin(an) * rad), 1, 1); }
        ctx.globalAlpha = 1;
      }
      if (this.sentry) {
        const e = this.sentry, img = R.sentrySprite(e.friend), y = e.y + Math.sin(this.time * 3) * 1.5;
        R.blit(ctx, img, R.snap(e.x) - 16, R.snap(y) - 12);
        // hélices
        ctx.fillStyle = '#e8f4ff'; ctx.globalAlpha = 0.7;
        for (const s of [-1, 1]) { const w = 3 + 4 * Math.abs(Math.sin(this.time * 40 + s)); ctx.fillRect(R.snap(e.x + s * 11 - w), R.snap(y - 9), w * 2, 0.5); }
        ctx.globalAlpha = 1;
        // el foco avisa de dónde va a tirar
        if (!e.friend && !e.away && e.throwT < 1.5) {
          ctx.fillStyle = Math.floor(this.time * 10) % 2 ? 'rgba(255,90,80,0.55)' : 'rgba(255,90,80,0.25)';
          for (let q = y + 10; q < gy; q += 6) ctx.fillRect(R.snap(e.x) - 0.5, R.snap(q), 1, 3);
        }
      }

      // robot
      const rx = R.snap(rb.x), top = gy - R.ROBOT_H;
      const stunned = rb.stun > 0;
      const tread = Math.floor(this.time * 12) & 1; // la llama parpadea
      // flota; con un golpe se apagan los propulsores y cae al suelo
      const up = (rb.up = stunned ? 0 : R.snap(2 + 0.75 * Math.sin(this.time * 3.2)));
      ctx.fillStyle = 'rgba(20,24,40,0.3)'; ctx.fillRect(rx - 8 + up / 2, gy - 0.5, 16 - up, 1);
      const jit = stunned ? Math.round(rand(-1, 1)) : 0;
      const going = this.driving ? rb.targetX - rb.x : 0;
      const pose = stunned ? 'stun' : this.phase === 'recoge' ? 'hopper' : going > 2 ? 'right' : going < -2 ? 'left' : this.time % 3.4 < 0.12 ? 'blink' : 'idle';
      // parpadea mientras se recupera de un golpe
      if (!(rb.safe > 0 && !stunned && Math.floor(this.time * 12) % 2)) R.drawRobot(ctx, R.robot[pose][tread], rx + jit, gy - up);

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
        wall('#2a3142', 2);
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

      if (this.tideH > 0.5) {
        // agua por delante del robot, con oleaje
        for (let x = 0; x < W; x++) {
          const top = R.snap(gy - this.tideH + Math.sin(x / 9 + this.time * 2.4) * 1.2 + Math.sin(x / 4 - this.time * 3) * 0.5);
          ctx.fillStyle = 'rgba(36,140,190,0.5)'; ctx.fillRect(x, top, 1, gy + 1 - top);
          ctx.fillStyle = Math.sin(x / 7 - this.time * 1.7) > 0.2 ? '#ffffff' : '#8ce8f4'; ctx.fillRect(x, top, 1, 1);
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
        if (p.sub) this.text(ctx, p.sub, Math.max(half, Math.min(W - half, p.x)), p.y + (6 * p.s + 2) * this.zoom, '#ffffff', 'center');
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

    // MARCADOR: paneles claros, con los mismos colores que los menús
    panel(ctx, x, y, w, h) {
      const U = R.uiColors(R.look);
      ctx.fillStyle = 'rgba(20,24,40,0.22)'; ctx.fillRect(x + 1, y + h, w - 2, 1);
      ctx.fillStyle = U.edge; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
      ctx.fillStyle = U.hi; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = U.card; ctx.fillRect(x + 1.5, y + 1.5, w - 3, h - 3);
      return U;
    }
    // cartel sobre el suelo: con una muestra de color si dice qué munición es
    tag(ctx, str, x, y, color) {
      const z = this.zoom, w = R.textWidth(str) + 9 + (color ? 6 : 0), W = this.W / z, x0 = Math.round(Math.max(3, Math.min(W - w - 3, x / z - w / 2))), y0 = Math.round(y / z);
      ctx.save(); ctx.scale(z, z);
      const U = this.panel(ctx, x0, y0, w, 13);
      if (color) { ctx.fillStyle = U.ink; ctx.fillRect(x0 + 4, y0 + 4, 5, 5); ctx.fillStyle = color; ctx.fillRect(x0 + 4.5, y0 + 4.5, 4, 4); }
      R.drawText(ctx, str, x0 + (color ? 11 : 5), y0 + 4, U.ink, 'left', 1, null);
      ctx.restore();
    }
    // rótulo de dos líneas, debajo del marcador
    say(ctx, W, a, b) {
      const w = Math.min(W - 6, Math.max(R.textWidth(a), R.textWidth(b)) + 14), U = this.panel(ctx, Math.round((W - w) / 2), 42, w, 24);
      R.drawText(ctx, a, W / 2, 47, U.title, 'center', 1, null);
      R.drawText(ctx, b, W / 2, 56, U.ink, 'center', 1, null);
    }
    drawHud(ctx, W, H) {
      const left = Math.max(0, this.waveLen - this.waveT), m = Math.floor(left / 60), s = Math.floor(left % 60);
      const LW = 52, RW = 76, U = this.panel(ctx, 3, 3, LW, this.lesson && this.phase !== 'recoge' ? 26 : 35), put = (t, x, y, c, al, z) => R.drawText(ctx, t, x, y, c, al, z, null);
      put(m + ':' + String(s).padStart(2, '0'), 7, 7, left < 6 ? U.no : U.ink, 'left', 2);
      put('ATM ' + Math.round(this.atm * 100) + '%', 7, 20, U.azul);
      // oleadas: un cuadro por cada una
      if (this.phase === 'recoge') put('RECOGIENDO', 7, 29, U.title);
      else if (!this.lesson) {
        put('OLA', 7, 29, U.soft);
        for (let i = 0; i < this.waves; i++) {
          ctx.fillStyle = U.edge; ctx.fillRect(21 + i * 8, 28.5, 6, 6);
          ctx.fillStyle = i < this.wave ? U.gold : i === this.wave ? (Math.floor(this.time * 2) % 2 ? U.accentl : U.accent) : U.well; ctx.fillRect(21.5 + i * 8, 29, 5, 5);
        }
      }

      // bodega segmentada por material, y debajo los puntos
      const px = W - RW - 3, bx = px + 4, bw = RW - 8, by = 7;
      this.panel(ctx, px, 3, RW, this.score ? 35 : 20);
      ctx.fillStyle = this.fx.gulp > 0 ? U.accent : U.edge; ctx.fillRect(bx - 0.5, by - 0.5, bw + 1, 6);
      ctx.fillStyle = U.well; ctx.fillRect(bx, by, bw, 5);
      let x = bx;
      for (const mt of R.MATS) {
        const w = Math.round(((this.cargo[mt] - this.fx.inAir(mt)) / this.capacity) * bw);
        if (w > 0) { ctx.fillStyle = R.MAT_INFO[mt].color; ctx.fillRect(x, by, w, 5); x += w; }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(bx, by, x - bx, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(bx, by + 4, x - bx, 1);
      const has = this.load - this.fx.inAir(), full = has >= this.capacity;
      put('BODEGA', bx, by + 8, full ? U.no : U.soft); put(has + '/' + this.capacity, bx + bw, by + 8, full ? U.no : U.ink, 'right');
      if (this.score) {
        const sc = this.score, rec = sc.record && sc.record.pts, blink = sc.beat && Math.floor(this.time * 3) % 2;
        put(String(Math.round(sc.shown)), bx + bw, 24, blink ? U.title : U.ink, 'right', 2);
        if (sc.beat) { put('NUEVO', bx, 22, blink ? U.ink : U.title); put('RECORD', bx, 29, blink ? U.ink : U.title); }
        else if (rec) { put('RECORD', bx, 22, U.soft); put(String(rec), bx, 29, U.soft); }
        else put('PUNTOS', bx, 26, U.soft);
      }

      if (this.piece && !this.ended) {
        const p = R.PIECES[this.piece], fixed = !USES[this.piece], on = fixed || this.charge > 0;
        const t = p.hud + (!fixed ? ' ' + this.charge : this.piece === 'baliza' ? ': ' + R.MAT_INFO[this.bait].name.toUpperCase().normalize('NFD').replace(/[^A-Z ]/g, '') : '');
        const y = this.lesson || this.tipT > 0 ? 69 : 42; // debajo del rótulo, si lo hay
        this.panel(ctx, 3, y, R.textWidth(t) + 9, 13); put(t, 8, y + 4, on ? U.title : U.soft);
      }

      if (this.lesson && !this.ended) this.drawLesson(ctx, W);
      if (this.tipT > 0 && !this.ended) this.drawTip(ctx, W);
      if (this.ended && !this.reported) {
        const w = Math.min(W - 6, Math.max(R.textWidth(this.endReason, 2), 90) + 20);
        this.panel(ctx, Math.round((W - w) / 2), Math.round(H / 2) - 20, w, 34);
        put(this.endReason, W / 2, H / 2 - 12, U.title, 'center', 2);
        put('CARGANDO LA BODEGA...', W / 2, H / 2 + 4, U.ink, 'center');
      }
    }
  }

  R.Rain = Rain;
})();
