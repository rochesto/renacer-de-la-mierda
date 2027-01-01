// EL DIARIO DE LA CIUDAD: lo que ha pasado en ella y en qué lluvia. De aquí salen los murales, la postal y el vídeo.
// Se guarda en save.city.log: [{ k, r, n?, t? }]. k: qué pasó; r: en qué lluvia (0: antes de que hubiera diario);
// n: un número; t: un edificio. Cada cosa se apunta una vez; el combo y la gente se quedan con su mejor marca.
(function () {
  const R = (window.R = window.R || {});
  const COMBO = 5, AIR = 20, CROWD = [10, 20, 30, 40, 60, 80, 100];

  const THE = { vivienda: 'la', planta: 'la', cupula: 'la', estufa: 'la', nave: 'la', escuela: 'la', plaza: 'la', prensa: 'la', hormigonera: 'la', caldera: 'la', ensambla: 'la', central: 'la', solar: 'la', laser: 'la',  estacion: 'la', depuradora: 'la', mixta: 'la', pisos: 'los', bomberos: 'los', farolas: 'las', termas: 'las', drones: 'los', vidrio: 'la' };
  R.withThe = (type) => { const n = R.BUILDINGS[type][/dinamo|solar|laser/.test(type) ? 'name' : 'short']; return `${THE[type] || 'el'} ${n[0].toLowerCase()}${n.slice(1)}`; };
  // lo primero que se levanta de cada uno de estos se recuerda
  const FIRSTS = { cupula: 'La primera cúpula', estufa: 'La primera noche sin frío', barco: 'Zarpa el primer barco', faro: 'El faro vuelve a brillar', estacion: 'Llega el primer tren', reloj: 'El reloj vuelve a andar', acueducto: 'El agua llega de lejos', observatorio: 'Volvemos a mirar el cielo', puerto: 'Abre el gran puerto', nave: 'Las máquinas tienen casa', monumento: 'Se firma la paz' };

  // say: lo que cuenta. top: cuánto merece un mural
  const KINDS = {
    primera: { top: 5, say: (e, c) => `Llega ${R.folk(c, 0).name}: vuelve la gente` },
    combo: { top: 6, say: (e) => `Combo x${e.n} de un tiro` },
    golpe: { top: 7, say: (e) => (R.BUILDINGS[e.t] ? `El día que ${THE[e.t] === 'los' || THE[e.t] === 'las' ? 'cayeron' : 'cayó'} ${R.withThe(e.t)}` : 'El día del gran golpe') },
    lluvia: { top: 8, say: () => 'El primer arcoíris' },
    gente: { top: 4, say: (e) => `Ya somos ${e.n}` },
    grande: { top: 3, say: () => 'La primera gran fábrica' },
    limpia: { top: 2, say: () => 'Una lluvia sin un rasguño' },
    amigo: { top: 10, say: () => 'Un centinela deja la guerra' },
    obra: { top: 6, say: (e) => FIRSTS[e.t] || 'Una gran obra' },
    fin: { top: 9, say: () => 'La ciudad ha renacido' },
  };
  const idOf = (e) => (e.t && e.k === 'obra' ? 'obra-' + e.t : e.k);

  const diary = R.diary = {
    KINDS, idOf,
    valid: (e) => !!e && !!KINDS[e.k] && typeof e.r === 'number' && (e.k !== 'obra' || !!FIRSTS[e.t]),
    list: (city) => (Array.isArray(city.d.log) ? city.d.log : []),
    find: (city, id) => diary.list(city).find((e) => idOf(e) === id) || null,
    say: (e, city) => (KINDS[e.k] ? KINDS[e.k].say(e, city) : ''),
    when: (e) => (e.r ? 'Lluvia ' + e.r : 'Hace tiempo'),
    note(city, k, r, more) {
      const e = Object.assign({ k, r }, more), was = diary.find(city, idOf(e));
      if (!was) return city.d.log.push(e), e;
      if (e.n > (was.n || 0) && (k === 'combo' || k === 'gente')) return Object.assign(was, e);
      return null;
    },
    // lo que se ve mirando la ciudad. r: la lluvia que se acaba de jugar, o 0 al abrir el diario de una ciudad que no lo tenía
    look(city, r) {
      const d = city.d, out = [], add = (...a) => { const e = diary.note(city, a[0], r, a[1]); if (e) out.push(e); };
      R.syncFolk(city);
      if (city.pop) add('primera');
      if (d.atm >= AIR) add('lluvia');
      const n = CROWD.filter((q) => city.pop >= q).pop(); if (n) add('gente', { n });
      if (d.buildings.some((b) => b.big)) add('grande');
      for (const t of Object.keys(FIRSTS)) if (d.buildings.some((b) => b.type === t && b.state === 'ok')) add('obra', { t });
      if (city.story && city.story.finished) add('fin');
      return out;
    },
    // al llegar a una ciudad: si es de antes de que hubiera diario, se apunta lo que se puede saber
    open(city) {
      const d = city.d;
      if (Array.isArray(d.log)) { d.log = d.log.filter(diary.valid).slice(0, 60); R.syncFolk(city); diary.hang(city); return; }
      d.log = [];
      const best = Math.max(0, ...Object.keys(R.MODES).map((m) => R.bestRecord(city.save, city.id, m).combo || 0));
      if (best >= COMBO) diary.note(city, 'combo', 0, { n: best });
      diary.look(city, 0); diary.hang(city);
    },
    // al acabar una lluvia. Devuelve lo que se ha apuntado
    rain(city, res, r) {
      const d = city.d, out = [], town = res.town, add = (k, more) => { const e = diary.note(city, k, r, more); if (e) out.push(e); };
      d.hits = (d.hits || 0) + town.hit.size;
      if (res.combo >= COMBO) add('combo', { n: res.combo });
      const down = town.ruined || (town.hit.size >= 2 && [...town.hit][0]); // con una sola avería no hay para tanto
      if (down) add('golpe', { t: down.type });
      if (res.score && res.score.safe && !city.def.peace) add('limpia');
      if (res.stats.friends) add('amigo');
      out.push(...diary.look(city, r));
      diary.hang(city);
      return out;
    },

    // ---------- los murales: cada uno pinta un recuerdo (b.art) ----------
    // los que se pueden pintar, del que más lo merece al que menos
    paintable: (city) => [...diary.list(city)].sort((a, b) => KINDS[b.k].top - KINDS[a.k].top || b.r - a.r).map(idOf),
    // a los murales en blanco les toca el mejor recuerdo que no esté ya pintado
    hang(city) {
      const l = city.list('mural'), used = l.map((b) => b.art), free = diary.paintable(city).filter((id) => !used.includes(id));
      for (const b of l) if (!b.art && free.length) { b.art = free.shift(); city.version++; }
    },
    // pasa al recuerdo siguiente, o al dibujo de siempre
    turn(city, b, step = 1) { const all = ['abrazo', ...diary.paintable(city)], i = Math.max(0, all.indexOf(b.art || 'abrazo')); b.art = all[(i + step + all.length) % all.length]; city.version++; return true; },
    // el que sale en la postal: el elegido o, si no, el que más lo merece
    pick: (city) => { const all = diary.paintable(city), id = city.d.pic; return id === 'abrazo' || all.includes(id) ? id : all[0] || 'abrazo'; },
  };
})();
