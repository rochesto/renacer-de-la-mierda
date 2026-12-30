// LOGROS: metas para toda la partida, con hasta tres estrellas cada una. No dan material ni ventajas.
// save.feats[id] guarda lo máximo que se ha llegado a tener, así que una estrella ganada no se pierde. Las estrellas se
// cuentan a partir de ahí. save.tally lleva las cuentas de la lluvia que no están en otro sitio.
(function () {
  const R = (window.R = window.R || {});

  const TREE = () => Object.keys(R.TREE).filter((id) => R.TREE[id].mix);
  const VEINS = ['cobre', 'arcilla', 'diamante', 'yodo', 'uranio'];
  const num = (v) => (typeof v === 'number' && v > 0 && isFinite(v) ? v : 0);
  const places = (save) => [[save.at || 'piedra', { city: save.city, story: save.story }]].concat(Object.entries(save.cities || {})).filter(([id, o]) => R.CITIES[id] && o && o.city);
  const best = (save, k, modes) => Math.max(0, ...Object.keys(R.CITIES).flatMap((id) => modes.map((m) => R.record(save, id, m)[k])));
  const tally = (k) => ({ save }) => num((save.tally || {})[k]);
  const made = (save, m) => places(save).reduce((n, [, o]) => n + num(((o.story || {}).made || {})[m]), 0);
  const people = (o) => Object.values(o.city.humans || {}).reduce((n, v) => n + num(v), 0);
  const s = (n) => n.toLocaleString('es');

  // steps: lo que pide cada estrella. val: cuánto se tiene. text: la meta, con lo que pide la estrella siguiente
  // city y plant son los de la ciudad en la que se está; lo demás mira la partida entera
  const LIST = R.FEATS = [
    ['Lluvia', [
      { id: 'combo', name: 'De un solo tiro', steps: [8, 15, 25], text: (n) => `Haz un combo x${n}`, val: ({ save }) => best(save, 'combo', Object.keys(R.MODES)) },
      { id: 'puntos', name: 'Puntería', steps: [5000, 12000, 25000], text: (n) => `Consigue ${s(n)} puntos en una lluvia`, val: ({ save }) => best(save, 'pts', Object.keys(R.MODES)) },
      { id: 'intacto', name: 'Ni un rasguño', steps: [1, 5, 15], text: (n) => (n > 1 ? `Acaba ${n} lluvias sin recibir un golpe` : 'Acaba una lluvia sin recibir un golpe'), val: tally('safe') },
      { id: 'salvo', name: 'Todo a salvo', steps: [1, 5, 15], text: (n) => (n > 1 ? `Acaba ${n} lluvias sin que te aplasten material` : 'Acaba una lluvia sin que te aplasten material'), val: tally('kept') },
      { id: 'dificil', name: 'A lo difícil', steps: [1, 5, 15], text: (n) => (n > 1 ? `Acaba ${n} lluvias en Difícil` : 'Acaba una lluvia en Difícil'), val: tally('hard') },
      { id: 'recogido', name: 'Chatarrero', steps: [1000, 5000, 15000], text: (n) => `Recoge ${s(n)} de material en la lluvia`, val: tally('load') },
      { id: 'centinelas', name: 'La guerra ha terminado', steps: [1, 6, 15], text: (n) => (n > 1 ? `Convence a ${n} centinelas` : 'Convence a un centinela de la guerra'), val: ({ save }) => made(save, 'amigo') },
      { id: 'lluvias', name: 'Cielo conocido', steps: [10, 30, 60], text: (n) => `Juega ${n} lluvias`, val: ({ save }) => num(save.runs) },
    ]],
    ['Taller', [
      { id: 'mesa', name: 'Prueba y error', steps: [15, 45, () => TREE().length], text: (n) => (n === TREE().length ? `Descubre los ${n} elementos de la mesa` : `Descubre ${n} elementos en la mesa`), val: ({ save }) => TREE().filter((id) => R.knows(save, id)).length },
      { id: 'piezas', name: 'Finales dorados', steps: [1, 6, () => Object.keys(R.PIECES).length], text: (n) => (n > 1 ? `Descubre ${n === Object.keys(R.PIECES).length ? `las ${n}` : n} piezas para el robot` : 'Descubre una pieza para el robot'), val: ({ save }) => Object.keys(R.PIECES).filter((id) => R.TREE[id] && R.knows(save, id)).length },
      { id: 'vetas', name: 'Buscavetas', steps: [1, 3, VEINS.length], text: (n) => (n > 1 ? `Recoge ${n} materiales distintos de las vetas` : 'Recoge un material de las vetas'), val: ({ save }) => VEINS.filter((m) => made(save, m) > 0 || num(save.stock[m]) > 0).length },
      { id: 'robot', name: 'Como nuevo', steps: [1, 3, () => Object.keys(R.UPGRADES).length], text: (n) => (n > 1 ? `Ponle ${n} mejoras al robot` : 'Ponle una mejora al robot'), val: ({ save }) => Object.keys(R.UPGRADES).filter((k) => (save.robot || {})[k]).length },
    ]],
    ['Ciudad', [
      { id: 'gente', name: 'Han vuelto', steps: [12, 50, 100], text: (n) => `Que vivan ${n} humanos entre todas las ciudades`, val: ({ save }) => places(save).reduce((n, [, o]) => n + people(o), 0) },
      { id: 'aire', name: 'Aire puro', steps: [25, 50, 100], text: (n) => `Sube la atmósfera de una ciudad al ${n}%`, val: ({ save }) => Math.floor(Math.max(0, ...places(save).map(([, o]) => num(o.city.atm)))) },
      { id: 'luz', name: 'Ni una luz apagada', steps: [10, 25, 45], text: (n) => `Que una ciudad gaste ${n} de energía sin que falte en ningún sitio`, val: ({ plant }) => (plant.dark.length ? 0 : plant.watts.use) },
      { id: 'cadena', name: 'En cadena', steps: [3, 4, 6], text: (n) => `Haz una cadena de ${n} máquinas iguales`, val: ({ plant }) => plant.longest },
      { id: 'grandes', name: 'Tres en una', steps: [1, 3, 6], text: (n) => (n > 1 ? `Ten ${n} fábricas grandes entre todas las ciudades` : 'Funde 3 máquinas iguales en una fábrica grande'), val: ({ save }) => places(save).reduce((n, [, o]) => n + (o.city.buildings || []).filter((b) => b.big).length, 0) },
      { id: 'limpias', name: 'Sin humos', steps: [1, 2, 4], text: (n) => (n > 1 ? `Ten ${n} manzanas de casas con aire limpio en una ciudad` : 'Ten una manzana de casas con aire limpio'), val: ({ plant }) => plant.fullCount },
      { id: 'edificios', name: 'Una ciudad de verdad', steps: [15, 30, 50], text: (n) => `Ten ${n} edificios en una ciudad`, val: ({ save }) => Math.max(0, ...places(save).map(([, o]) => (o.city.buildings || []).filter((b) => b.state === 'ok').reduce((n, b) => n + (b.big ? 3 : 1), 0))) },
      { id: 'terreno', name: 'Más sitio', steps: [1, 6, 15], text: (n) => (n > 1 ? `Compra ${n} terrenos entre todas las ciudades` : 'Compra un terreno'), val: ({ save }) => places(save).reduce((n, [id, o]) => n + (Array.isArray(o.city.land) ? Math.max(0, o.city.land.length - R.landStart(id).length) : 0), 0) },
    ]],
    ['El mundo', [
      { id: 'ciudades', name: 'Renacer', steps: [1, 3, () => Object.keys(R.CITIES).length], text: (n) => (n > 1 ? `Termina las misiones de ${n} ciudades` : 'Termina las misiones de una ciudad'), val: ({ save }) => places(save).filter(([id, o]) => o.story && o.story.step >= R.MISSIONS[id].length && !(o.story.later || []).length).length },
      { id: 'trenes', name: 'Viajeros al tren', steps: [1, 2, 4], text: (n) => (n > 1 ? `Ten estación en ${n} ciudades` : 'Construye una estación de tren'), val: ({ save }) => places(save).filter(([, o]) => (o.city.buildings || []).some((b) => b.type === 'estacion' && b.state === 'ok')).length },
      { id: 'obras', name: 'Grandes obras', steps: [1, 2, () => R.WORKS.length], text: (n) => (n > 1 ? `Levanta ${n} grandes obras` : 'Levanta una gran obra'), val: ({ save }) => R.WORKS.filter((w) => R.countAll(save, w)).length },
      { id: 'paz', name: 'Paz', steps: [1], text: () => 'Construye el monumento a la paz en la capital', val: ({ save }) => R.countAll(save, 'monumento') },
    ]],
  ];
  const ALL = LIST.flatMap(([, l]) => l);
  for (const f of ALL) { const l = f.steps; Object.defineProperty(f, 'goals', { get: () => l.map((n) => (typeof n === 'function' ? n() : n)) }); }

  R.featValue = (save, f) => num((save.feats || {})[f.id]);
  R.featStars = (save, f) => f.goals.filter((n) => R.featValue(save, f) >= n).length;
  R.featTotal = (save) => ALL.reduce((o, f) => ({ got: o.got + R.featStars(save, f), all: o.all + f.steps.length }), { got: 0, all: 0 });

  // apunta lo que se tiene ahora y devuelve los logros que han ganado alguna estrella
  R.checkFeats = function (save, city, plant) {
    if (!save.feats || typeof save.feats !== 'object' || Array.isArray(save.feats)) save.feats = {};
    const out = [], at = { save, city, plant };
    for (const f of ALL) {
      const was = R.featStars(save, f), v = f.val(at);
      if (v > R.featValue(save, f)) save.feats[f.id] = v;
      if (R.featStars(save, f) > was) out.push(f);
    }
    return out;
  };

  // las cuentas de una lluvia con el tirachinas y sin ayudas del Laboratorio
  R.tallyRain = function (save, res, mode) {
    const t = save.tally && typeof save.tally === 'object' ? save.tally : (save.tally = {}), add = (k, n) => { t[k] = num(t[k]) + n; }, q = res.stats;
    add('load', res.load);
    if (!res.score || !res.score.shots) return; // hay que haber jugado: esperar sin romper nada no cuenta
    if (!q.hits) add('safe', 1);
    if (q.grains && !q.crushed) add('kept', 1);
    if (mode === 'dificil') add('hard', 1);
  };
})();
