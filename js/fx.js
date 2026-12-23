// Efectos de ROMPER y RECOGER. Solo dibujan y suenan: no cambian ninguna regla de la Lluvia.
(function () {
  const R = (window.R = window.R || {});

  const MAX_SHARDS = 260;
  const STOP_GAP = 0.3;      // segundos mínimos entre dos congelaciones, para que no vaya a tirones
  const FLY_TIME = 0.26;     // lo que tarda un grano del suelo a la tolva

  // cómo se deshace cada material: velocidad, gravedad, vida y bote de las esquirlas
  const SHATTER = {
    rock: { spd: 75, g: 210, life: 0.7, bounce: 0.35, ring: '#e8d6bd' },
    metal: { spd: 105, g: 170, life: 0.5, bounce: 0.5, ring: '#ffffff', sparks: true },
    ice: { spd: 85, g: 130, life: 0.85, bounce: 0.55, ring: '#e8f9ff', twinkle: true },
    sand: { spd: 55, g: 110, life: 0.8, bounce: 0, ring: '#f5dc9a' },
    coal: { spd: 70, g: 190, life: 0.75, bounce: 0.3, ring: '#ff9a40', sparks: true },
    salt: { spd: 95, g: 150, life: 0.7, bounce: 0.5, ring: '#ffe4dc', twinkle: true },
    sat: { spd: 100, g: 170, life: 0.6, bounce: 0.5, ring: '#8cffe0', sparks: true },
    gas: { spd: 30, g: -15, life: 0.8, bounce: 0, ring: '#ebc8ff', puffs: true },
  };

  function rand(a, b) { return a + Math.random() * (b - a); }

  // silueta blanca y lista de píxeles de cada sprite, calculadas una sola vez
  const cache = new WeakMap();
  function pieces(spr) {
    let p = cache.get(spr);
    if (p) return p;
    const w = spr.width, h = spr.height;
    const white = document.createElement('canvas');
    white.width = w; white.height = h;
    const x = white.getContext('2d');
    x.drawImage(spr, 0, 0);
    const d = x.getImageData(0, 0, w, h).data, px = [];
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 4;
        // el borde casi negro no se vería contra el cielo
        if (d[k + 3] && d[k] + d[k + 1] + d[k + 2] > 170) px.push({ dx: (i - (w >> 1)) / R.PX, dy: (j - (h >> 1)) / R.PX, c: `rgb(${d[k]},${d[k + 1]},${d[k + 2]})` });
      }
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, w, h);
    p = { white, px };
    cache.set(spr, p);
    return p;
  }

  function circle(ctx, cx, cy, r) {
    const n = Math.max(8, Math.ceil(r * 12.6));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      ctx.fillRect(R.snap(cx + Math.cos(a) * r), R.snap(cy + Math.sin(a) * r), 0.5, 0.5);
    }
  }
  function disc(ctx, cx, cy, r) {
    cx = R.snap(cx); cy = R.snap(cy);
    for (let dy = -r; dy < r; dy += 0.5) {
      const w = R.snap(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(cx - w, cy + dy, w * 2, 0.5);
    }
  }

  R.Fx = class {
    constructor(groundY, demo) {
      this.groundY = groundY;
      this.demo = demo;
      // quien pide menos movimiento en su sistema no ve destellos, congelación ni temblor
      this.calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      this.shards = []; this.rings = []; this.flashes = []; this.puffs = []; this.links = [];
      this.fly = [];
      this.stop = 0; this.stopGap = 0;
      this.shieldT = 0; this.shieldA = 0;
      this.gulp = 0; this.streak = 0;
      this.tally = null;
    }

    // ---------- romper ----------
    shatter(b, chain, nx, ny) {
      const k = SHATTER[b.type];
      const p = pieces(R.meteorSprites[b.type][b.size][b.spr]);
      const col = R.METEOR_COLORS[b.type];
      const hot = chain >= 2;
      if (!this.calm) this.flashes.push({ img: p.white, x: b.x, y: b.y, life: 0.06 });
      this.rings.push({ x: b.x, y: b.y, r0: b.r, r1: b.r + 5 + b.size * 4 + Math.min(chain, 5) * 2, life: 0.28, max: 0.28, c: hot ? '#ffd24d' : k.ring });

      // el meteorito se deshace en sus propios píxeles
      const n = [0, 9, 20, 40][b.size];
      for (let i = 0; i < n && this.shards.length < MAX_SHARDS; i++) {
        const q = p.px[Math.floor(Math.random() * p.px.length)];
        const a = Math.atan2(q.dy, q.dx) + rand(-0.4, 0.4), s = k.spd * rand(0.35, 1.1);
        const life = k.life * rand(0.6, 1.1);
        this.shards.push({
          x: b.x + q.dx, y: b.y + q.dy, c: q.c, k, life, max: life,
          vx: Math.cos(a) * s + nx * 30, vy: Math.sin(a) * s + ny * 30,
          s: b.type === 'sand' ? 1 : [0.5, 1, 1, 1.5, 2][Math.floor(Math.random() * (b.size + 2))],
        });
      }
      if (k.sparks) for (let i = 0; i < 3 + b.size * 2; i++) {
        const a = Math.random() * Math.PI * 2, s = rand(110, 190);
        this.shards.push({ x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: i % 2 ? '#ffe08a' : '#ff9d3d', k, life: 0.25, max: 0.25, s: 1, streak: true });
      }
      if (k.puffs || b.size >= 2) for (let i = 0; i < 2 + b.size; i++) {
        this.puffs.push({ x: b.x + rand(-b.r, b.r), y: b.y + rand(-b.r, b.r), vx: rand(-14, 14), vy: rand(-16, 2), r: rand(1.5, 2.5) + b.size * 0.6, life: 0.5, max: 0.5, c: k.puffs ? '#c79bf0' : col.base });
      }

      if (b.size >= 2) this.freeze(b.size === 3 ? 0.055 : hot ? 0.035 : 0);
      if (!this.demo && b.size === 3 && navigator.vibrate) navigator.vibrate(12);
      R.audio.play('break_' + b.type, b.size);
    }

    freeze(t) {
      if (this.demo || this.calm || this.stopGap > 0 || t <= 0) return;
      this.stop = t; this.stopGap = STOP_GAP;
    }

    // explosión: varias ondas y humo hasta el radio r
    blast(x, y, r, color = '#ffd24d', cold) {
      for (const k of [1, 0.75, 0.5]) this.rings.push({ x, y, r0: 4, r1: r * k, life: 0.4, max: 0.4, c: k === 1 ? '#ffffff' : color });
      for (let i = 0; i < 14; i++) { const a = rand(0, 6.28), d = rand(0, r * 0.7); this.puffs.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * 20, vy: Math.sin(a) * 20, r: rand(3, 7), life: 0.5, max: 0.5, c: cold ? (i % 2 ? '#ffffff' : color) : i % 2 ? color : '#ffb347' }); }
      this.freeze(0.05);
    }

    // rayo entre el trozo que rompe y lo que ha roto
    link(a, b) { this.links.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, life: 0.14 }); }

    shieldHit(nx, ny) { this.shieldT = 0.2; this.shieldA = Math.atan2(ny, nx); }

    // ---------- recoger ----------
    startCollect() { this.streak = 0; this.tally = null; }

    // un grano sale del montón hacia la tolva; k: su altura en la columna
    suck(mat, x, k, size) {
      this.fly.push({ mat, x, y: this.groundY - k * size + 1, t: -k * 0.018 - Math.random() * 0.05, side: rand(-5, 5) });
    }
    // con la bodega llena, lo que no cabe salta fuera
    spill(mat, x, y) {
      if (this.shards.length >= MAX_SHARDS) return;
      this.shards.push({ x, y, vx: rand(-60, 60), vy: rand(-90, -40), c: R.MAT_INFO[mat].color, k: SHATTER.rock, life: 0.8, max: 0.8, s: 2 });
    }
    // resumen por material al acabar de recoger
    showTally(got, x) {
      const list = R.MATS.filter((m) => got[m] > 0).map((m) => ({ text: '+' + got[m], c: R.MAT_INFO[m].color }));
      if (list.length > 1) this.tally = { list, x, life: 1.6 };
    }
    // lo que aún va por el aire todavía no cuenta en el marcador
    inAir(mat) { let n = 0; for (const f of this.fly) if (!mat || f.mat === mat) n++; return n; }

    // ---------- bucle ----------
    update(dt, robotX) {
      const gy = this.groundY;
      this.stopGap -= dt;
      this.shieldT = Math.max(0, this.shieldT - dt);
      this.gulp = Math.max(0, this.gulp - dt);
      for (const s of this.shards) {
        s.life -= dt;
        s.vy += s.k.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.y >= gy - s.s && s.vy > 0) {
          s.y = gy - s.s; s.vx *= 0.6;
          s.vy = s.vy > 25 ? -s.vy * s.k.bounce : 0;
        }
      }
      for (const p of this.puffs) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (const l of [this.rings, this.flashes, this.links]) for (const e of l) e.life -= dt;
      for (const key of ['shards', 'puffs', 'rings', 'flashes', 'links']) this[key] = this[key].filter((e) => e.life > 0);
      if (this.tally && (this.tally.life -= dt) <= 0) this.tally = null;

      if (!this.fly.length) return;
      for (const f of this.fly) {
        f.t += dt / FLY_TIME;
        if (f.t < 1) continue;
        this.gulp = 0.09;
        R.audio.play('collect', this.streak++);
        const c = R.MAT_INFO[f.mat].color;
        if (this.shards.length < MAX_SHARDS && Math.random() < 0.5) {
          this.shards.push({ x: robotX + rand(-5, 5), y: gy - R.ROBOT_H - 8, vx: rand(-25, 25), vy: rand(-55, -25), c: Math.random() < 0.4 ? '#ffffff' : c, k: SHATTER.rock, life: 0.3, max: 0.3, s: 1 });
        }
      }
      this.fly = this.fly.filter((f) => f.t < 1);
    }

    // ---------- dibujo ----------
    draw(ctx, robotX) {
      for (const p of this.puffs) {
        const t = p.life / p.max;
        ctx.globalAlpha = 0.35 * t;
        ctx.fillStyle = p.c;
        disc(ctx, p.x, p.y, R.snap(p.r * (1.6 - 0.6 * t)));
      }
      for (const r of this.rings) {
        const t = 1 - r.life / r.max, rr = r.r0 + (r.r1 - r.r0) * (1 - (1 - t) * (1 - t));
        ctx.globalAlpha = 0.85 * (1 - t);
        ctx.fillStyle = r.c;
        circle(ctx, r.x, r.y, rr);
        if (t < 0.6) circle(ctx, r.x, r.y, rr - 0.5);
        if (t < 0.3) circle(ctx, r.x, r.y, rr - 1);
      }
      ctx.globalAlpha = 1;
      for (const l of this.links) {
        const n = Math.ceil(Math.hypot(l.x1 - l.x0, l.y1 - l.y0));
        for (let i = 0; i <= n; i++) {
          const t = n ? i / n : 0;
          ctx.fillStyle = i % 3 ? '#ffd24d' : '#ffffff';
          ctx.fillRect(Math.round(l.x0 + (l.x1 - l.x0) * t + rand(-1, 1)), Math.round(l.y0 + (l.y1 - l.y0) * t + rand(-1, 1)), 1, 1);
        }
      }
      for (const s of this.shards) {
        ctx.globalAlpha = Math.min(1, (s.life / s.max) * 2);
        ctx.fillStyle = s.k.twinkle && Math.random() < 0.2 ? '#ffffff' : s.c;
        const x = R.snap(s.x), y = R.snap(s.y);
        ctx.fillRect(x, y, s.s, s.s);
        if (s.streak) for (let i = 1; i <= 3; i++) ctx.fillRect(Math.round(s.x - s.vx * i * 0.007), Math.round(s.y - s.vy * i * 0.007), 1, 1);
      }
      ctx.globalAlpha = 1;
      for (const f of this.flashes) R.blit(ctx, f.img, R.snap(f.x) - f.img.width / R.PX / 2, R.snap(f.y) - f.img.height / R.PX / 2);

      // granos camino de la tolva: arrancan despacio y aceleran, como aspirados
      const at = (f, t) => {
        const e = t * t, arc = Math.sin(t * Math.PI);
        return [f.x + (robotX - f.x) * e + f.side * arc, f.y + (this.groundY - R.ROBOT_H - 7 - f.y) * e - 9 * arc];
      };
      for (const f of this.fly) {
        const t = Math.max(0, f.t);
        ctx.fillStyle = R.MAT_INFO[f.mat].color;
        if (t > 0.1) {
          const [tx, ty] = at(f, t - 0.1);
          ctx.globalAlpha = 0.4;
          ctx.fillRect(R.snap(tx), R.snap(ty), 1, 1);
          ctx.globalAlpha = 1;
        }
        const [x, y] = at(f, t);
        ctx.fillRect(R.snap(x) - 1, R.snap(y) - 1, 2, 2);
      }
    }

    // el arco se enciende donde ha recibido el golpe y la onda lo recorre
    drawShield(ctx, rx, cy, r) {
      if (this.shieldT <= 0) return;
      const t = 1 - this.shieldT / 0.2;
      ctx.fillStyle = '#ffffff';
      for (let i = -24; i <= 24; i++) {
        const a = this.shieldA + (i / 24) * (0.35 + t * 1.6);
        if (Math.sin(a) > 0) continue;
        ctx.globalAlpha = (1 - t) * (1 - Math.abs(i) / 30);
        for (const o of [0, 1 + Math.round(t * 3)]) ctx.fillRect(R.snap(rx + Math.cos(a) * (r + o)) - 0.5, R.snap(cy + Math.sin(a) * (r + o)) - 0.5, 1, 1);
      }
      ctx.globalAlpha = 1;
    }

    // z: escala del texto cuando la cámara está alejada
    drawTally(ctx, W, z = 1) {
      const y = this.tally;
      if (!y) return;
      const w = y.list.reduce((n, e) => n + R.textWidth(e.text) + 9, -4);
      let x = Math.max(4, Math.min(W / z - w - 4, y.x / z - w / 2));
      const top = Math.round(this.groundY / z) - 38;
      ctx.save(); ctx.scale(z, z);
      ctx.globalAlpha = Math.min(1, y.life * 2);
      for (const e of y.list) {
        ctx.fillStyle = '#14161f'; ctx.fillRect(Math.round(x), top + 1, 3, 4);
        ctx.fillStyle = e.c; ctx.fillRect(Math.round(x), top + 1, 3, 3);
        R.drawText(ctx, e.text, x + 5, top, e.c);
        x += R.textWidth(e.text) + 9;
      }
      ctx.restore();
    }
  };
})();
