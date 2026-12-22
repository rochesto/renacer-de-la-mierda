// Fase 1: LLUVIA.
// Dedo abajo = escudo (te mueves, rompes). Dedo fuera = cesta (quieto, recoges).
(function () {
  const R = (window.R = window.R || {});

  const GRAV = 150;          // gravedad de trozos y granos (px/s²)
  const DURATION = 120;      // la lluvia dura 2 minutos como máximo
  const ARMED_TIME = 2.0;    // segundos en los que un trozo rompe lo que toca
  const TYPES = [['rock', 50], ['metal', 25], ['ice', 15], ['gas', 10]];

  R.MATS = ['grava', 'hierro', 'niquel', 'agua', 'gas'];
  R.MAT_INFO = {
    grava: { name: 'Grava', color: '#a8957f' },
    hierro: { name: 'Hierro', color: '#c3d1e2' },
    niquel: { name: 'Níquel', color: '#d9c27a' },
    agua: { name: 'Hielo', color: '#8fd3e8' },
    gas: { name: 'Gas', color: '#c79bf0' },
  };

  // pop: humanos que hacen falta para que sepan construirla; cost: lo que se paga una vez
  R.UPGRADES = {
    motor: { name: 'Motor', desc: 'Te mueves más rápido', pop: 2, cost: { acero: 2 } },
    cesta: { name: 'Cesta grande', desc: 'Recoge en más anchura', pop: 4, cost: { acero: 3, bloque: 2 } },
    bodega: { name: 'Bodega +50%', desc: 'Más capacidad', pop: 6, cost: { bloque: 8 } },
    iman: { name: 'Imán', desc: 'La cesta atrae los granos', pop: 8, cost: { acero: 4, niquel: 4 } },
    escudo: { name: 'Escudo ancho', desc: 'Más radio de escudo', pop: 12, cost: { acero: 6, oxigeno: 6 } },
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
      this.groundY = H - 58;
      this.demo = !!cfg.demo;
      this.atm = cfg.atm || 0;
      const up = (this.up = cfg.upgrades || {});
      this.capacity = up.bodega ? 180 : 120;
      this.shieldR = up.escudo ? 17 : 12;
      this.basketW = up.cesta ? 24 : 15;
      this.speed = up.motor ? 240 : 150;
      this.city = cfg.city || null;
      // primera lluvia: más corta, sin ráfagas y con instrucciones paso a paso
      this.lesson = cfg.lesson ? { step: 0, t: 0 } : null;
      this.duration = this.lesson ? 75 : DURATION;
      this.town = null; this.townVersion = -1; this.townRun = R.newTownRun(cfg.townMax);
      this.onEnd = cfg.onEnd || (() => {});

      this.robot = { x: W / 2, targetX: W / 2, shield: false, stun: 0, walk: 0 };
      this.bodies = []; this.parts = []; this.popups = [];
      this.cargo = emptyCargo(); this.load = 0;
      this.time = 0; this.spawnT = 0.8; this.burstT = rand(16, 22); this.burstLeft = 0; this.burstTick = 0;
      this.gen = 0; this.bestChain = 0;
      this.stats = { meteors: 0, broken: 0, lostGround: 0, lostGas: 0, evaporated: 0, burned: 0, spawnedMass: 0 };
      this.shake = 0; this.ended = false; this.endT = 0; this.endReason = '';
      this.pointerActive = false; this.hintT = 0; this.everTouched = false;
      this.bg = R.makeBackground(W, H, this.groundY, this.atm);
    }

    get shieldCY() { return this.groundY - 8; }
    get basketTop() { return this.groundY - 21; }
    get stripTop() { return this.groundY - 22; }

    // ---------- entrada ----------
    pointerDown(x, y) {
      if (this.ended) return false;
      if (y < this.stripTop) { this.hintT = 1.2; return false; }
      this.pointerActive = true; this.everTouched = true;
      this.robot.shield = true; this.robot.targetX = x;
      R.audio.play('shield');
      return true;
    }
    pointerMove(x) { if (this.pointerActive) this.robot.targetX = x; }
    pointerUp() {
      if (!this.pointerActive) return;
      this.pointerActive = false; this.robot.shield = false;
      R.audio.play('basket');
    }

    // ---------- creación ----------
    spawnMeteor() {
      const a = this.atm;
      const easy = this.lesson && this.lesson.step < 2; // al aprender, solo roca y cerca del robot
      const type = easy ? 'rock' : pick(TYPES);
      // RIESGO: con más atmósfera llegan trozos más pequeños
      let size = pick([[3, 0.38 * (1 - a) + 0.03], [2, 0.42 - 0.12 * a], [1, 0.2 + 0.6 * a]]);
      if (type === 'gas') size = Math.max(2, size);
      const r = R.RADIUS[size];
      const b = {
        kind: 'chunk', type, size, r,
        x: easy ? Math.max(r + 4, Math.min(this.W - r - 4, this.robot.x + rand(-45, 45))) : rand(r + 4, this.W - r - 4), y: -r - 4,
        vx: rand(-12, 12),
        vy: type === 'gas' ? rand(20, 30) : rand(36, 58) + this.time * 0.12,
        g: type === 'gas' ? 0 : 8,
        chain: 0, gen: 0, armed: 0,
        spr: Math.floor(Math.random() * 3),
        // con atmósfera algunos meteoritos pequeños se queman antes de llegar
        burnY: size === 1 && Math.random() < a * 0.35 ? rand(0.3, 0.75) * this.groundY : 0,
      };
      if (this.demo) b.vy *= 0.8;
      this.stats.meteors++;
      this.stats.spawnedMass += size === 3 ? 18 : size === 2 ? 6 : 3;
      this.bodies.push(b);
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

    // ---------- reglas ----------
    breakBody(b, chain, nx, ny, power) {
      if (b.dead) return;
      b.dead = true;
      this.stats.broken++;
      const g = ++this.gen;
      const col = R.METEOR_COLORS[b.type];

      if (b.type === 'gas') {
        // el gas solo sirve entero
        this.stats.lostGas++;
        this.particles(b.x, b.y, 14, [col.light, col.base], 40, 0.8, -10);
        this.popup(b.x, b.y - 6, 'GAS PERDIDO', '#c79bf0');
        R.audio.play('poof');
        return;
      }
      if (b.size === 1 && b.type === 'ice') {
        // el trozo pequeño de hielo se evapora si lo rompes
        this.stats.evaporated++;
        this.particles(b.x, b.y, 10, ['#e8f9ff', '#bfe7f5'], 30, 0.7, -30);
        R.audio.play('steam');
        return;
      }

      if (b.size === 1) {
        const n = 2 + (Math.random() < 0.5 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const mat = b.type === 'rock' ? 'grava' : Math.random() < 0.7 ? 'hierro' : 'niquel';
          this.grain(mat, b.x + rand(-1, 1), b.y, nx * power * 0.5 + rand(-45, 45), ny * power * 0.5 + rand(-70, -20));
        }
        R.audio.play('break');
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
            chain, gen: g, armed: ARMED_TIME, spr: Math.floor(Math.random() * 3),
          });
        }
        R.audio.play(b.size === 3 ? 'big' : 'break');
        this.shake = Math.max(this.shake, b.size === 3 ? 2.5 : 1.2);
      }
      this.particles(b.x, b.y, 6 + b.size * 3, [col.light, col.base, col.dark], 60, 0.45);

      if (chain >= 2) {
        this.bestChain = Math.max(this.bestChain, chain);
        this.popup(b.x, b.y - 8, 'CADENA X' + chain, chain >= 4 ? '#ffd24d' : '#ffffff', chain >= 4 ? 2 : 1);
        R.audio.play('chain', chain);
      }
    }

    add(mat, n) {
      const room = this.capacity - this.load;
      n = Math.min(n, room);
      if (n <= 0) return 0;
      this.cargo[mat] += n; this.load += n;
      return n;
    }

    catchBody(b) {
      const rb = this.robot;
      if (b.kind === 'grain') {
        b.dead = true;
        if (this.add(b.mat, 1)) R.audio.play('collect');
        this.particles(b.x, this.basketTop, 2, [R.MAT_INFO[b.mat].color], 15, 0.25, 0);
        return;
      }
      if (b.type === 'gas') {
        b.dead = true;
        const got = this.add('gas', b.size * 3);
        this.popup(b.x, this.basketTop - 8, '+' + got + ' GAS', '#c79bf0');
        R.audio.play('gas');
        return;
      }
      if (b.size === 1) {
        b.dead = true;
        let got = 0;
        if (b.type === 'rock') got = this.add('grava', 3);
        if (b.type === 'ice') got = this.add('agua', 3);
        if (b.type === 'metal') got = this.add('hierro', 2) + this.add('niquel', 1);
        this.popup(b.x, this.basketTop - 8, '+' + got, '#ffffff');
        R.audio.play('catch');
        return;
      }
      // demasiado grande para la cesta: golpe, aturdimiento y se cae parte de la carga
      rb.stun = 0.8;
      this.breakBody(b, 0, 0, -1, 70);
      const spill = Math.min(this.load, 4);
      for (let i = 0; i < spill; i++) {
        const opts = R.MATS.filter((m) => this.cargo[m] > 0 && m !== 'gas');
        if (!opts.length) break;
        const m = opts[Math.floor(Math.random() * opts.length)];
        this.cargo[m]--; this.load--;
        this.grain(m, rb.x, this.basketTop - 2, rand(-70, 70), rand(-110, -60));
      }
      this.popup(rb.x, this.basketTop - 14, 'GOLPE!', '#ff6b6b', 2);
      this.shake = 3;
      R.audio.play('stun');
      if (navigator.vibrate) navigator.vibrate(60);
    }

    hitShield(b, dx, dy, dist) {
      const nx = dx / (dist || 1), ny = Math.min(dy / (dist || 1), -0.55);
      this.breakBody(b, 1, nx, ny, b.size >= 2 ? 190 : 140);
      this.particles(b.x, b.y + b.r, 4, ['#5ff4ff', '#ffffff'], 40, 0.3, 0);
    }

    hitGround(b) {
      b.dead = true;
      if (b.kind === 'grain') {
        this.particles(b.x, this.groundY - 1, 2, ['#4a3f37'], 15, 0.3);
        return;
      }
      const col = R.METEOR_COLORS[b.type];
      if (b.type === 'gas') { this.particles(b.x, this.groundY - 2, 10, [col.light, col.base], 30, 0.7, -10); this.stats.lostGas++; return; }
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
      const h = this.city.hit(b.x, b.size, this.townRun);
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
      this.robot.shield = false; this.pointerActive = false;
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
      this.updateFx(dt);
      if (this.ended) {
        this.endT += dt;
        if (this.endT > 1.6 && !this.reported) { this.reported = true; this.onEnd(this.result()); }
        return;
      }
      this.time += dt;
      if (this.hintT > 0) this.hintT -= dt;
      if (this.lesson) this.updateLesson(dt);

      // aparición de meteoritos
      const rate = 0.9 + 1.3 * Math.min(1, this.time / this.duration);
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawnMeteor(); this.spawnT = rand(0.6, 1.4) / rate; }
      this.burstT -= dt;
      if (this.burstT <= 0 && !this.demo && !this.lesson) {
        this.burstLeft = 6; this.burstT = rand(18, 26);
        this.popup(this.W / 2, 60, 'LLUVIA FUERTE', '#ffb347', 2);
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
        rb.shield = !!low; if (low) rb.targetX = low.x;
      }

      // robot: solo se mueve con el escudo
      if (rb.stun > 0) {
        rb.stun -= dt;
        if (Math.random() < 0.3) this.particles(rb.x + rand(-5, 5), this.groundY - 12, 1, ['#ffd24d', '#ffffff'], 30, 0.3);
      }
      if (rb.shield && rb.stun <= 0) {
        const d = rb.targetX - rb.x, step = this.speed * dt;
        rb.x += Math.abs(d) <= step ? d : Math.sign(d) * step;
        rb.x = Math.max(8, Math.min(this.W - 8, rb.x));
        if (Math.abs(d) > 1) rb.walk += dt;
      }

      const shieldOn = rb.shield && rb.stun <= 0;
      const scy = this.shieldCY, bt = this.basketTop;

      const n = this.bodies.length;
      for (let i = 0; i < n; i++) {
        const b = this.bodies[i];
        if (b.dead) continue;
        b.vy += (b.kind === 'grain' ? GRAV : b.g) * dt;
        if (b.kind === 'grain' && this.up.iman && !rb.shield && b.y > this.groundY - 110 && Math.abs(b.x - rb.x) < 40) {
          b.vx += (rb.x - b.x) * 5 * dt; b.vx *= 1 - 1.5 * dt;
        }
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.armed > 0) b.armed -= dt;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.9; }
        if (b.x > this.W - b.r) { b.x = this.W - b.r; b.vx = -Math.abs(b.vx) * 0.9; }

        if (b.kind === 'chunk' && b.chain === 0 && b.type !== 'gas' && Math.random() < 0.6) {
          const hot = this.atm > 0.15;
          this.parts.push({ x: b.x + rand(-1, 1), y: b.y - b.r, vx: 0, vy: -5, life: 0.35, max: 0.35, g: 0, c: hot ? (Math.random() < 0.5 ? '#ffb347' : '#ff6b3d') : '#6b6f80' });
        }
        if (b.burnY && b.y > b.burnY) {
          b.dead = true; this.stats.burned++;
          this.particles(b.x, b.y, 8, ['#ffb347', '#ff6b3d', '#ffe08a'], 25, 0.5, -20);
          continue;
        }

        if (b.vy > 0) {
          // los granos atraviesan el escudo: así puedes ponerte debajo antes de soltar
          if (shieldOn && b.kind === 'chunk') {
            const dx = b.x - rb.x, dy = b.y - scy, dist = Math.hypot(dx, dy);
            if (dy < 3 && dist < this.shieldR + b.r) { this.hitShield(b, dx, dy, dist); continue; }
          } else if (rb.stun <= 0) {
            const reach = this.basketW / 2 + (b.kind === 'grain' ? 1 : b.r * 0.5);
            if (Math.abs(b.x - rb.x) <= reach && b.y + b.r >= bt && b.y - b.r <= bt + 6) { this.catchBody(b); continue; }
          }
        }
        if (b.y + b.r >= this.groundY) this.hitGround(b);
      }

      // roturas en cadena: un trozo "armado" rompe lo que toca
      for (let i = 0; i < this.bodies.length; i++) {
        const a = this.bodies[i];
        if (a.dead || a.kind !== 'chunk' || !(a.armed > 0)) continue;
        for (let j = 0; j < this.bodies.length; j++) {
          const o = this.bodies[j];
          if (o === a || o.dead || o.kind !== 'chunk' || o.gen === a.gen) continue;
          const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy);
          if (d < a.r + o.r) {
            const nx = dx / (d || 1), ny = dy / (d || 1);
            const c = a.chain + 1;
            this.breakBody(o, c, nx, Math.min(ny, 0.2) - 0.5, 140);
            this.breakBody(a, c, -nx, -0.7, 110);
            break;
          }
        }
      }
      this.bodies = this.bodies.filter((b) => !b.dead && b.y < this.H + 20);

      if (!this.demo) {
        if (this.load >= this.capacity) this.end('BODEGA LLENA');
        else if (this.time >= this.duration) this.end('FIN DE LA LLUVIA');
      } else if (this.time > 60) {
        this.time = 0;
      }
    }

    // cada paso de la lección se supera haciéndolo
    updateLesson(dt) {
      const l = this.lesson;
      l.t += dt;
      const ok = [this.stats.broken >= 3, this.load >= 6, this.load >= 25, l.t > 4][l.step];
      if (ok) { l.step++; l.t = 0; if (l.step < 4) R.audio.play('chain', l.step); }
    }
    drawLesson(ctx) {
      const text = [
        ['PON EL DEDO ABAJO Y MUEVETE', 'EL ESCUDO ROMPE LOS METEORITOS'],
        ['AHORA SUELTA EL DEDO', 'LA CESTA GUARDA LO QUE CAE ENCIMA'],
        ['ROMPE, PONTE DEBAJO Y SUELTA', 'RECOGE ' + Math.min(25, this.load) + '/25'],
        ['ASI SE HACE!', 'SIGUE LLENANDO LA BODEGA'],
      ][this.lesson.step];
      if (!text) return;
      ctx.fillStyle = 'rgba(5,6,12,0.7)';
      ctx.fillRect(0, 34, this.W, 25);
      R.drawText(ctx, text[0], this.W / 2, 39, this.lesson.step === 1 ? '#f2c14e' : '#5ff4ff', 'center');
      R.drawText(ctx, text[1], this.W / 2, 49, '#ffffff', 'center');
    }

    updateFx(dt) {
      for (const p of this.parts) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
      this.parts = this.parts.filter((p) => p.life > 0);
      for (const p of this.popups) { p.y -= 14 * dt; p.life -= dt * 0.8; }
      this.popups = this.popups.filter((p) => p.life > 0);
      this.shake = Math.max(0, this.shake - dt * 10);
    }

    // ---------- dibujo ----------
    draw(ctx) {
      const W = this.W, gy = this.groundY, rb = this.robot;
      ctx.save();
      if (this.shake > 0.2) ctx.translate(Math.round(rand(-1, 1) * this.shake), Math.round(rand(-1, 1) * this.shake));
      ctx.drawImage(this.bg, 0, 0);
      if (this.city) {
        if (this.townVersion !== this.city.version) { this.town = R.drawTownLayer(this.city, W); this.townVersion = this.city.version; }
        ctx.drawImage(this.town, 0, gy - R.TOWN_H);
      }

      // franja táctil
      if (!this.demo) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
        if (!this.everTouched || this.hintT > 0) {
          R.drawText(ctx, 'MANTEN EL DEDO AQUI', W / 2, gy + 22, this.hintT > 0 ? '#ffd24d' : `rgba(255,255,255,${0.35 + 0.5 * pulse})`, 'center');
          R.drawText(ctx, 'SUELTA PARA RECOGER', W / 2, gy + 32, 'rgba(255,255,255,0.45)', 'center');
        }
        ctx.fillStyle = rb.shield ? 'rgba(95,244,255,0.10)' : 'rgba(242,193,78,0.06)';
        ctx.fillRect(0, gy + 2, W, this.H - gy - 2);
      }

      // cuerpos
      for (const b of this.bodies) {
        if (b.kind === 'grain') {
          ctx.fillStyle = R.MAT_INFO[b.mat].color;
          ctx.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 2, 2);
        } else {
          const s = R.meteorSprites[b.type][b.size][b.spr];
          ctx.drawImage(s, Math.round(b.x - b.r), Math.round(b.y - b.r));
          if (b.armed > 0 && b.chain >= 1) {
            ctx.fillStyle = 'rgba(255,230,150,0.9)';
            ctx.fillRect(Math.round(b.x), Math.round(b.y - b.r - 1), 1, 1);
          }
        }
      }

      // robot
      const rx = Math.round(rb.x);
      const stunned = rb.stun > 0;
      const bob = rb.shield && Math.floor(rb.walk * 10) % 2 ? 1 : 0;
      const jit = stunned ? Math.round(rand(-1, 1)) : 0;
      ctx.drawImage(stunned ? R.robotStunSprite : R.robotSprite, rx - 7 + jit, gy - 14 + bob);

      if (rb.shield && !stunned) {
        const cy = this.shieldCY, Rr = this.shieldR;
        ctx.fillStyle = 'rgba(95,244,255,0.13)';
        for (let dx = -Rr; dx <= Rr; dx++) {
          const h = Math.floor(Math.sqrt(Rr * Rr - dx * dx));
          ctx.fillRect(rx + dx, cy - h, 1, h);
        }
        const flick = Math.random() < 0.1 ? '#ffffff' : '#5ff4ff';
        ctx.fillStyle = flick;
        let py = null;
        for (let dx = -Rr; dx <= Rr; dx++) {
          const y = Math.round(cy - Math.sqrt(Math.max(0, Rr * Rr - dx * dx)));
          // une los saltos verticales para que el arco no tenga huecos
          const y0 = py === null ? y : Math.min(y, py + (py < y ? 1 : 0));
          const y1 = py === null ? y : Math.max(y, py - (py > y ? 1 : 0));
          ctx.fillRect(rx + dx, y0, 1, y1 - y0 + 1);
          py = y;
        }
      } else {
        // cesta (tolva) abierta
        const bw = Math.floor(this.basketW / 2);
        ctx.fillStyle = '#14161f';
        for (let i = 0; i <= 7; i++) {
          const t = i / 7, hx = Math.round(4 + (bw - 4) * t);
          ctx.fillRect(rx - hx - 1, gy - 14 - i, 2, 1);
          ctx.fillRect(rx + hx, gy - 14 - i, 2, 1);
        }
        ctx.fillStyle = '#f2c14e';
        for (let i = 0; i <= 7; i++) {
          const t = i / 7, hx = Math.round(4 + (bw - 4) * t);
          ctx.fillRect(rx - hx, gy - 14 - i, 1, 1);
          ctx.fillRect(rx + hx, gy - 14 - i, 1, 1);
        }
        ctx.fillRect(rx - 4, gy - 14, 9, 1);
        // contenido de la cesta
        const fill = Math.min(5, Math.ceil((this.load / this.capacity) * 5));
        const present = R.MATS.filter((mt) => this.cargo[mt] > 0);
        for (let row = 0; row < fill && present.length; row++) {
          const hx = Math.round(4 + (bw - 4) * ((row + 1) / 7)) - 1;
          for (let xx = -hx; xx <= hx; xx++) {
            ctx.fillStyle = R.MAT_INFO[present[Math.abs(xx * 7 + row * 3) % present.length]].color;
            ctx.fillRect(rx + xx, gy - 15 - row, 1, 1);
          }
        }
      }

      // partículas
      for (const p of this.parts) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
        ctx.fillStyle = p.c;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      }
      ctx.globalAlpha = 1;

      for (const p of this.popups) {
        ctx.globalAlpha = Math.min(1, p.life * 2);
        R.drawText(ctx, p.text, p.x, p.y, p.color, 'center', p.s);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      if (!this.demo) this.drawHud(ctx);
    }

    drawHud(ctx) {
      const W = this.W;
      const left = Math.max(0, this.duration - this.time);
      const m = Math.floor(left / 60), s = Math.floor(left % 60);
      R.drawText(ctx, m + ':' + String(s).padStart(2, '0'), 5, 5, left < 15 ? '#ff6b6b' : '#ffffff', 'left', 2);

      // bodega segmentada por material
      const bw = 70, bx = W - bw - 5, by = 5;
      ctx.fillStyle = '#0a0b10'; ctx.fillRect(bx - 1, by - 1, bw + 2, 8);
      ctx.fillStyle = '#262a38'; ctx.fillRect(bx, by, bw, 6);
      let x = bx;
      for (const mt of R.MATS) {
        const w = Math.round((this.cargo[mt] / this.capacity) * bw);
        if (w > 0) { ctx.fillStyle = R.MAT_INFO[mt].color; ctx.fillRect(x, by, w, 6); x += w; }
      }
      R.drawText(ctx, 'BODEGA ' + this.load + '/' + this.capacity, W - 5, by + 10, '#ffffff', 'right');
      R.drawText(ctx, 'ATM ' + Math.round(this.atm * 100) + '%', 5, 19, 'rgba(160,200,255,0.9)');

      if (this.lesson && !this.ended) this.drawLesson(ctx);
      if (this.ended && !this.reported) {
        ctx.fillStyle = 'rgba(5,6,12,0.75)';
        ctx.fillRect(0, this.H / 2 - 20, W, 34);
        R.drawText(ctx, this.endReason, W / 2, this.H / 2 - 12, '#ffd24d', 'center', 2);
        R.drawText(ctx, 'CARGANDO LA BODEGA...', W / 2, this.H / 2 + 4, '#ffffff', 'center');
      }
    }
  }

  R.Rain = Rain;
  R.RAIN_DURATION = DURATION;
})();
