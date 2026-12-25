// FÁBRICA: brazos robóticos que se reparten entre las máquinas del taller.
// 1 brazo: la máquina se carga sola. 2: además va más rápida. 3: es una fábrica y saca producto extra.
(function () {
  const R = (window.R = window.R || {});

  R.ARMS_MAX = 3;            // brazos por máquina
  R.FACTORY_EVERY = 3;       // una fábrica saca 1 de más cada tantos trabajos
  const FAST = 1.5;          // velocidad con 2 brazos o más
  const LIMITS = [5, 10, 20, 40, 0]; // cuánto producto se quiere tener; 0: sin límite
  const SPARE = 12;          // lo recogido que no se toca, para mezclas (dos veces)
  const SPARE_WATER = 4;     // agua que no se toca, para los humanos

  class Factory {
    constructor(save, workshop) {
      this.save = save; this.workshop = workshop;
      const f = save.factory && typeof save.factory === 'object' ? save.factory : (save.factory = {});
      if (!(f.total >= 1)) f.total = 1; // el primer brazo es de regalo
      for (const k of ['on', 'limit', 'count']) if (!f[k] || typeof f[k] !== 'object') f[k] = {};
      let left = f.total;
      for (const m of R.MACHINES) {
        const n = Math.max(0, Math.min(R.ARMS_MAX, left, Math.floor(f.on[m.id]) || 0));
        f.on[m.id] = n; left -= n;
        if (!LIMITS.includes(f.limit[m.id])) f.limit[m.id] = 10;
        if (!(f.count[m.id] >= 0)) f.count[m.id] = 0;
      }
      workshop.factory = this;
    }
    get d() { return this.save.factory; }
    arms(id) { return this.d.on[id]; }
    get free() { return this.d.total - R.MACHINES.reduce((n, m) => n + this.d.on[m.id], 0); }
    get max() { return R.MACHINES.filter((m) => !R.machineLocked(m, this.save)).length * R.ARMS_MAX; }
    // se pagan con bloques, que es lo que sobra: con acero y níquel el juego se hacía un 40% más largo
    get cost() { return { bloque: 3 + Math.floor(this.d.total / 2) }; }
    canBuy() { return this.d.total < this.max && Object.entries(this.cost).every(([k, v]) => this.save.stock[k] >= v); }
    buy() {
      if (!this.canBuy()) return false;
      for (const [k, v] of Object.entries(this.cost)) this.save.stock[k] -= v;
      this.d.total++;
      return true;
    }
    add(m) { if (this.free < 1 || this.arms(m.id) >= R.ARMS_MAX || R.machineLocked(m, this.save)) return false; this.d.on[m.id]++; return true; }
    take(m) { if (!this.arms(m.id)) return false; this.d.on[m.id]--; return true; }
    nextLimit(m) { this.d.limit[m.id] = LIMITS[(LIMITS.indexOf(this.d.limit[m.id]) + 1) % LIMITS.length]; }
    rate(id) { return this.arms(id) >= 2 ? FAST : 1; }
    // al acabar un trabajo: ¿sale uno de más?
    extra(id) {
      if (this.arms(id) < R.ARMS_MAX) return 0;
      this.d.count[id] = (this.d.count[id] + 1) % R.FACTORY_EVERY;
      return this.d.count[id] === 0 ? 1 : 0;
    }
    // por qué no se carga sola: '' si puede, 'tope' si ya hay bastante, o el material que falta.
    // `keep` y `lack`: lo que necesita el encargo, que va antes
    block(m, keep = {}, lack = {}) {
      const out = Object.keys(m.out)[0], lim = this.d.limit[m.id], stock = this.save.stock;
      if (lim && stock[out] - (keep[out] || 0) >= lim) return 'tope';
      for (const [k, v] of Object.entries(m.in)) {
        const spare = R.MATS.includes(k) ? SPARE : SPARE_WATER;
        if (lack[k] || stock[k] - v < spare + (keep[k] || 0)) return k;
      }
      return '';
    }
    work(order) {
      let n = 0, keep = {}, lack = {};
      if (order && order.d) { keep = order.cost(); if (order.d.run) lack = order.plan().raw; }
      for (const m of R.MACHINES) {
        if (this.arms(m.id) && !this.workshop.q(m.id).length && !this.block(m, keep, lack)) n += this.workshop.enqueue(m);
      }
      return n;
    }
    why(m, order) { return this.block(m, order && order.d ? order.cost() : {}, order && order.d && order.d.run ? order.plan().raw : {}); }
  }
  R.Factory = Factory;
})();
