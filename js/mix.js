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

  Object.assign(R.PIECES, {
    trabuco: { name: 'Trabuco', from: 'desierto', mix: ['arena', 'hierro'], desc: 'Los 5 primeros tiros de cada oleada sueltan además dos perdigones.', hud: 'TRABUCO',
      hint: { arena: 'La arena saldría disparada en granos: falta un cañón resistente.', hierro: 'Un cañón de hierro necesita algo menudo que disparar.' } },
    mecha: { name: 'Mecha', from: 'helada', mix: ['carbon', 'gas'], desc: 'Lo primero que rompe cada tiro explota.', hud: 'MECHA',
      hint: { carbon: 'El carbón arde despacio: algo inflamable lo avivaría.', gas: 'El gas prendería de golpe con algo que ya arda.' } },
    prisma: { name: 'Prisma', from: 'costa', mix: ['niquel', 'sal'], desc: 'Tus tiros se curvan solos hacia el meteorito que tengan más a mano.', hud: 'PRISMA',
      hint: { sal: 'Los cristales de sal señalan a algún sitio: falta un metal que los guíe.', niquel: 'El níquel atrae: con algo transparente sabría adónde ir.' } },
    aliado: { name: 'Aliado', from: 'capital', mix: ['chip', 'hierro'], desc: 'En cada oleada te ayuda un centinela amigo.', hud: 'ALIADO',
      hint: { chip: 'Los circuitos piensan, pero no tienen cuerpo: falta una carcasa dura.', hierro: 'Una carcasa de hierro necesita algo que piense.' } },
  });

  const key = (a, b) => [a, b].sort().join('+');
  const RECIPES = {};
  for (const [id, p] of Object.entries(R.PIECES)) RECIPES[key(...p.mix)] = id;

  // con la fábrica en la ciudad, un producto y otra cosa dan una aleación (js/region.js)
  const alloyOf = (a, b) => Object.keys(R.ALLOYS).find((k) => key(...R.ALLOYS[k].mix) === key(a, b));
  const isRaw = (a, b) => R.MATS.includes(a) && R.MATS.includes(b);

  class Mix {
    constructor(save) {
      this.save = save;
      const d = (this.d = save.mix && typeof save.mix === 'object' ? save.mix : (save.mix = {}));
      if (!d.have || typeof d.have !== 'object') d.have = {};
      for (const k of ['known', 'tried', 'alloys']) d[k] = Array.isArray(d[k]) ? d[k] : [];
      d.known = d.known.filter((id) => R.PIECES[id]);
      d.alloys = d.alloys.filter((id) => R.ALLOYS[id]);
      if (!R.PIECES[d.on] || !(d.have[d.on] > 0)) d.on = null;
      if (!R.MATS.includes(d.bait)) d.bait = 'hierro';
    }
    // piezas que se pueden hacer con lo que cae en las ciudades visitadas
    get open() { return Object.keys(R.PIECES).filter((id) => !R.PIECES[id].from || R.cityVisited(this.save, R.PIECES[id].from)); }
    get openAlloys() { return this.save.map ? Object.keys(R.ALLOYS).filter((id) => !R.ALLOYS[id].from || R.cityVisited(this.save, R.ALLOYS[id].from)) : []; }
    get left() { return this.open.filter((id) => !this.d.known.includes(id)).length; }
    get leftAlloys() { return this.openAlloys.filter((id) => !this.d.alloys.includes(id)).length; }
    cost(a, b) { return isRaw(a, b) ? R.MIX_COST : R.FUSE_COST; }
    count(id) { return this.d.have[id] || 0; }
    canMix(a, b) { return !!a && !!b && a !== b && this.save.stock[a] >= this.cost(a, b) && this.save.stock[b] >= this.cost(a, b); }
    tried(a, b) { return this.d.tried.includes(key(a, b)); }
    // qué falta para acertar con alguno de los dos; cada vez una pista distinta si hay varias
    hint(a, b) {
      const out = [];
      if (!isRaw(a, b)) for (const id of this.openAlloys) if (!this.d.alloys.includes(id)) for (const m of [a, b]) if (R.ALLOYS[id].hint[m]) out.push(R.ALLOYS[id].hint[m]);
      if (isRaw(a, b)) for (const id of this.open) if (!this.d.known.includes(id)) for (const m of [a, b]) if (R.PIECES[id].hint[m]) out.push(R.PIECES[id].hint[m]);
      return out.length ? out[this.d.tried.length % out.length] : 'Con esto no sale nada útil.';
    }
    mix(a, b) {
      if (!this.canMix(a, b)) return null;
      const alloy = this.save.map ? alloyOf(a, b) : null, id = alloy || RECIPES[key(a, b)], st = this.save.stock, d = this.d, n = id ? this.cost(a, b) : R.MIX_LOSS;
      st[a] -= n; st[b] -= n;
      if (!id) {
        const text = this.hint(a, b);
        if (!this.tried(a, b)) d.tried.push(key(a, b));
        return { ok: false, text };
      }
      if (alloy) {
        const first = !d.alloys.includes(id);
        if (first) d.alloys.push(id);
        st[id] = (st[id] || 0) + R.FUSE_GIVES;
        return { ok: true, alloy: true, id, fresh: first };
      }
      d.last = id;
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
