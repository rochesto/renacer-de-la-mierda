// MESA DE MEZCLAS: dos materiales dan una pieza que el robot gasta en una lluvia.
// Las recetas no se enseñan: cada intento fallido da una pista y devuelve casi todo.
(function () {
  const R = (window.R = window.R || {});

  R.MIX_COST = 6;   // unidades de cada material
  R.MIX_LOSS = 1;   // lo que se pierde de cada uno si no sale nada

  // hint: lo que se cuenta al probar uno de sus dos materiales con otra cosa
  R.PIECES = {
    cohete: { name: 'Cohete', mix: ['gas', 'hierro'], desc: 'Los 3 primeros tiros de cada oleada explotan, y lo que rompen deja el doble.', hud: 'COHETE',
      hint: { gas: 'El gas quiere explotar: necesita un tubo de metal duro.', hierro: 'El hierro serviría de tubo: falta algo que explote dentro.' } },
    escarcha: { name: 'Escarcha', mix: ['agua', 'gas'], desc: 'La cámara lenta dura un 30 % más.', hud: 'ESCARCHA',
      hint: { agua: 'El hielo casi echa a volar: pide algo más ligero que el aire.', gas: 'El gas se podría enfriar mucho.' } },
    casco: { name: 'Casco', mix: ['grava', 'hierro'], desc: 'Las 3 primeras veces que algo te golpee, lo rompes de un cabezazo y deja todo su material.', hud: 'CASCO',
      hint: { grava: 'Con piedras y una chapa gris saldría algo muy duro.', hierro: 'El hierro podría proteger: falta relleno, algo muy corriente.' } },
    toldo: { name: 'Toldo', mix: ['agua', 'grava'], desc: 'En cada oleada, los 3 primeros aplastamientos no te quitan material.', hud: 'TOLDO',
      hint: { agua: 'El hielo solo se parte: con piedras dentro aguantaría.', grava: 'Si las piedras se congelaran juntas, pararían un golpe.' } },
    baliza: { name: 'Baliza', mix: ['gas', 'niquel'], desc: 'Cae más del material que elijas.', hud: 'BALIZA', bait: true,
      hint: { niquel: 'El níquel brilla y llama la atención: falta algo que lo encienda.', gas: 'El gas podría encender una luz: falta un metal dorado.' } },
  };

  const key = (a, b) => [a, b].sort().join('+');
  const RECIPES = {};
  for (const [id, p] of Object.entries(R.PIECES)) RECIPES[key(...p.mix)] = id;

  class Mix {
    constructor(save) {
      this.save = save;
      const d = (this.d = save.mix && typeof save.mix === 'object' ? save.mix : (save.mix = {}));
      if (!d.have || typeof d.have !== 'object') d.have = {};
      for (const k of ['known', 'tried']) d[k] = Array.isArray(d[k]) ? d[k] : [];
      d.known = d.known.filter((id) => R.PIECES[id]);
      if (!R.PIECES[d.on] || !(d.have[d.on] > 0)) d.on = null;
      if (!R.MATS.includes(d.bait)) d.bait = 'hierro';
    }
    count(id) { return this.d.have[id] || 0; }
    canMix(a, b) { return !!a && !!b && a !== b && this.save.stock[a] >= R.MIX_COST && this.save.stock[b] >= R.MIX_COST; }
    tried(a, b) { return this.d.tried.includes(key(a, b)); }
    // qué falta para acertar con alguno de los dos; cada vez una pista distinta si hay varias
    hint(a, b) {
      const out = [];
      for (const [id, p] of Object.entries(R.PIECES)) if (!this.d.known.includes(id)) for (const m of [a, b]) if (p.hint[m]) out.push(p.hint[m]);
      return out.length ? out[this.d.tried.length % out.length] : 'Con esto no sale nada útil.';
    }
    mix(a, b) {
      if (!this.canMix(a, b)) return null;
      const id = RECIPES[key(a, b)], st = this.save.stock, d = this.d, n = id ? R.MIX_COST : R.MIX_LOSS;
      st[a] -= n; st[b] -= n;
      if (!id) {
        const text = this.hint(a, b);
        if (!this.tried(a, b)) d.tried.push(key(a, b));
        return { ok: false, text };
      }
      const fresh = !d.known.includes(id);
      if (fresh) d.known.push(id);
      d.have[id] = this.count(id) + 1;
      if (!d.on) d.on = id;
      return { ok: true, id, fresh };
    }
    mount(id) { if (this.count(id) > 0) this.d.on = this.d.on === id ? null : id; }
    // lo que lleva el robot a la lluvia; se gasta al terminarla
    get piece() { return this.d.on ? { id: this.d.on, bait: this.d.bait } : null; }
    spend(id) {
      if (!id || !this.count(id)) return;
      this.d.have[id]--;
      if (!this.d.have[id] && this.d.on === id) this.d.on = null;
    }
  }
  R.Mix = Mix;
})();
