// ENCARGOS: eliges un edificio o una mejora del robot y el taller calcula qué falta y lo fabrica.
(function () {
  const R = (window.R = window.R || {});

  class Order {
    constructor(save, city, workshop) {
      this.save = save; this.city = city; this.workshop = workshop;
      const o = save.order;
      if (!o || typeof o !== 'object' || !this.valid(o.kind, o.id)) save.order = null;
    }
    get d() { return this.save.order; }
    def(kind, id) { return kind === 'robot' ? R.UPGRADES[id] : R.BUILDINGS[id]; }
    valid(kind, id) {
      if (kind === 'robot') return !!R.UPGRADES[id] && !this.save.robot[id] && this.city.totalPop >= R.UPGRADES[id].pop;
      return kind === 'casa' && !!R.BUILDINGS[id] && this.city.unlocked(id);
    }
    // todo lo que se puede encargar ahora
    options() {
      const out = Object.keys(R.BUILDINGS).filter((id) => this.valid('casa', id)).map((id) => ({ kind: 'casa', id }));
      return out.concat(Object.keys(R.UPGRADES).filter((id) => this.valid('robot', id)).map((id) => ({ kind: 'robot', id })));
    }
    is(kind, id) { return !!this.d && this.d.kind === kind && this.d.id === id; }
    set(kind, id) { if (this.valid(kind, id)) this.save.order = { kind, id, run: true }; }
    clear() { this.save.order = null; }
    cost(o = this.d) { return o.kind === 'robot' ? R.UPGRADES[o.id].cost : this.city.cost(o.id); }
    get name() { return this.def(this.d.kind, this.d.id).name; }

    // lo que saldrá de los trabajos que ya están en las colas
    queued() {
      const out = {};
      for (const m of R.MACHINES) for (const [k, v] of Object.entries(m.out)) out[k] = (out[k] || 0) + v * this.workshop.q(m.id).length;
      return out;
    }
    // qué máquina hace un material: la hormigonera gasta menos grava, pero solo si sobra agua
    maker(mat, lack, net) {
      const open = R.MACHINES.filter((m) => m.out[mat] && !R.machineLocked(m, this.save));
      if (mat === 'bloque') {
        const h = open.find((m) => m.id === 'hormigonera');
        if (h && (net.aguaL || 0) >= Math.ceil(lack / 2)) return h;
        return open.find((m) => m.id === 'prensa');
      }
      if (mat === 'oxigeno') return open.find((m) => m.id === 'electro') || open.find((m) => m.id === 'fusor');
      return open[0];
    }
    // rows: cada material del coste; jobs: trabajos que faltan por poner; raw: lo que hay que recoger en la lluvia
    plan() {
      const cost = this.cost(), stock = this.save.stock, q = this.queued(), net = {}, jobs = {}, raw = {};
      for (const k of R.MATS.concat(R.PRODUCTS)) net[k] = (stock[k] || 0) + (q[k] || 0) - (cost[k] || 0);
      for (let i = 0; i < 40; i++) {
        const mat = R.PRODUCTS.find((k) => net[k] < 0);
        if (!mat) break;
        const m = this.maker(mat, -net[mat], net);
        if (!m) { raw[mat] = -net[mat]; net[mat] = 0; continue; }
        const n = Math.ceil(-net[mat] / m.out[mat]);
        jobs[m.id] = (jobs[m.id] || 0) + n;
        for (const [k, v] of Object.entries(m.out)) net[k] += v * n;
        for (const [k, v] of Object.entries(m.in)) net[k] -= v * n;
      }
      for (const k of R.MATS) if (net[k] < 0) raw[k] = -net[k];
      const rows = Object.entries(cost).filter(([, v]) => v > 0).map(([mat, need]) => ({ mat, need, have: Math.min(need, stock[mat] || 0), coming: Math.min(q[mat] || 0, Math.max(0, need - (stock[mat] || 0))) }));
      let time = 0;
      for (const m of R.MACHINES) {
        const l = this.workshop.q(m.id), n = l.length + (jobs[m.id] || 0);
        if (n && rows.some((r) => m.out[r.mat] && r.have < r.need)) time = Math.max(time, n * m.time - (l[0] ? l[0].t : 0));
      }
      return { rows, jobs, raw, ready: rows.every((r) => r.have >= r.need), lacks: Object.keys(raw).length > 0, time: time / (this.workshop.speed || 1) };
    }
    // pone en las colas lo que haga falta y se pueda pagar; el resto, cuando quepa o llegue el material
    work() {
      if (!this.d || !this.d.run) return 0;
      const { jobs } = this.plan();
      let n = 0;
      for (const m of R.MACHINES) if (jobs[m.id]) n += this.workshop.enqueue(m, jobs[m.id]);
      return n;
    }
  }
  R.Order = Order;
})();
