// VECINOS CON NOMBRE y la IDENTIDAD de la ciudad: su nombre, su bandera, su lema y su carácter.
// La ciudad guarda quién llegó y en qué orden (save.city.who: el oficio de cada cual) y una semilla (save.city.face);
// el nombre, la cara y los gustos salen de ella. Los textos no dicen si alguien es hombre o mujer.
(function () {
  const R = (window.R = window.R || {});
  const KIND = Object.keys(R.HUMANS); // 0 ingeniero, 1 agricultor, 2 artista

  const NAMES = ('Nora Leo Abril Iker Vera Hugo Lola Noa Teo Olivia Bruno Carla Dani Elsa Fede Gala Izan Julia Kai Lucas Mar Nico Oto Paula Quim Rosa Saúl Triana Unai Yago Zoe Adela Biel Cloe Dora Elio Flora Gael Inés Jon Lena Martín Nadia Omar Pilar Rita Samuel Tina Lucía Mateo ' +
    'Amira Blas Candela Dimas Emma Félix Greta Hana Isaac Jimena Laia Marco Nerea Oriol Petra Ramón Salma Tomás Aitana Bilal Celia Darío Eva Fran Gloria Héctor Irene Jaime Lara Manel Naia Óscar Pablo Rocío Sergio Telma Ariadna Bosco Clara Diego Ester Gonzalo Ivet Joel Leire Milo').split(' ');
  const MACHINES = 'Tuerca Bujía Relé Cobre Pistón Chispa Diodo Muelle Perno Turbina Bobina Remache Válvula Engrane Fusible Vatio Celda Rotor Sensor Zumbido'.split(' ');
  const WORK = ['los talleres', 'la huerta', 'el arte'];
  const LIKES = ['los árboles', 'los murales', 'las máquinas', 'el silencio', 'la plaza', 'mirar el cielo', 'la sopa caliente', 'charlar con el robot', 'las cosechas', 'coleccionar meteoritos', 'el olor a tierra mojada', 'dormir la siesta'];
  const HATS = ['casco', 'paja', 'boina'], num = (v) => (typeof v === 'number' && v > 0 && isFinite(v) ? Math.floor(v) : 0);

  // que la lista de quién vive aquí cuadre con los que dice la ciudad
  R.syncFolk = (city) => {
    const d = city.d;
    if (!num(d.face)) d.face = 1 + Math.floor(Math.random() * 2147483646);
    if (!Array.isArray(d.who)) d.who = [];
    d.who = d.who.filter((k) => KIND[k] !== undefined);
    const left = KIND.map((k, i) => num(d.humans[k]) - d.who.filter((q) => q === i).length);
    left.forEach((n, i) => { for (; n < 0; n++) d.who.splice(d.who.lastIndexOf(i), 1); });
    while (left.some((n) => n > 0)) left.forEach((n, i) => { if (n > 0) { d.who.push(i); left[i]--; } }); // si llegan varios a la vez, por turnos
  };
  let deck = null, deckOf = 0;
  const names = (face) => { if (deckOf === face) return deck; const rnd = R.rng(face), l = NAMES.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } deckOf = face; return (deck = l); };
  // el vecino que llegó en el puesto i: { i, kind, name, likes, look }. look es lo que se dibuja (js/vecinos.js y, en la historia, js/figura.js)
  R.folk = (city, i) => {
    const d = city.d, w = Array.isArray(d.who) && d.who[i] !== undefined ? d.who[i] : i % 3, face = num(d.face) || 1, l = names(face), rnd = R.rng(face + i * 7919), kind = KIND[w];
    const some = (n) => Math.floor(rnd() * n);
    return { i, kind, work: WORK[w], name: l[i % l.length], likes: LIKES[some(LIKES.length)], look: { s: some(6), h: some(8), hat: rnd() < 0.55 ? HATS[w] : '', long: rnd() < 0.4, bun: rnd() < 0.25, specs: rnd() < 0.3, beard: rnd() < 0.25 ? 1 + some(6) : 0, bib: kind === 'agricultor', scarf: rnd() < 0.25 ? 1 + some(3) : 0, kind } };
  };
  R.folks = (city) => { R.syncFolk(city); return city.d.who.map((_, i) => R.folk(city, i)); };
  R.machineName = (city, i) => `${MACHINES[(i + num(city.d.face)) % MACHINES.length]}-${1 + ((i * 7 + num(city.d.face)) % 89)}`;
  // quién vive en una casa: se reparten por orden, como en city.lives
  R.livingIn = (city, b) => {
    let n = 0; for (const o of city.d.buildings) { if (o === b) break; n += city.places(o, 'beds'); }
    return Array.from({ length: city.places(b, 'beds') }, (_, i) => n + i).filter((i) => i < city.pop).map((i) => R.folk(city, i));
  };
  R.homeOf = (city, i) => { for (const o of city.d.buildings) { const n = city.places(o, 'beds'); if (i < n) return o; i -= n; } return null; };

  // ---------- lo que opinan ----------
  // [qué tiene que pasar, lo que dicen, prisa]. Lo que tiene prisa sale antes. Con {n}, otro vecino
  const SAYS = [
    [(c) => c.plant.dark.some((b) => c.places(b, 'beds')), ['Llevo tres noches cenando a oscuras.', 'Sin luz no se queda nadie. ¿Y si pones un generador cerca?'], 3],
    [(c) => c.plant.quarters.some((q) => q.smoke), ['Tiendo la ropa blanca y la recojo gris.', 'Con tanto humo, hasta los meteoritos tosen.', 'Pondría algo verde entre las casas y las fábricas.'], 3],
    [(c) => c.d.buildings.some((b) => b.state !== 'ok'), ['Aún hay cosas rotas de la última lluvia.', '¿Quién arregla lo de ahí fuera? Yo sujeto la escalera.'], 3],
    [(c) => c.servicesNeeded > c.services, ['Nos falta un sitio donde juntarnos.', 'Somos muchos ya. Una escuela no vendría mal.'], 2],
    [(c) => c.free <= 0, ['No cabe ni un colchón más.', '{n} duerme en mi cocina. Hacen falta casas.'], 2],
    [(c) => c.save.stock.aguaL < 4, ['Queda poca agua. Me ducho cantando muy deprisa.'], 2],
    [(c) => c.atm < 15, ['Aquí fuera todavía pica la garganta.', 'Un día abriré la ventana. Hoy no.'], 1],
    [(c) => c.atm >= 15 && c.atm < 50, ['Hoy he olido la lluvia. La de verdad.', 'He guardado la mascarilla en un cajón. Por si acaso.'], 1],
    [(c) => c.atm >= 50, ['He dormido con la ventana abierta.', 'Ayer oí un pájaro. Dos, creo.'], 1],
    [(c) => c.d.log.some((e) => e.k === 'golpe'), ['Todavía me acuerdo del día del gran golpe.', 'Cuando cayó aquello, {n} sacó mantas para todos.'], 1],
    [(c) => c.d.log.some((e) => e.k === 'combo' && e.n >= 10), ['¿Viste aquel tiro? {n} lo cuenta cada noche, y cada noche es mejor.', 'Yo vi el combo. Bueno, yo lo oí.'], 1],
    [(c) => c.d.log.some((e) => e.k === 'amigo'), ['Aquel centinela nos saluda ya desde arriba.'], 1],
    [(c) => c.list('mural').length >= 1, ['En el mural salgo yo. Soy el punto de la izquierda.', 'Da gusto volver a casa y ver los colores.'], 1],
    [(c) => c.list('mural').length >= 3, ['Pronto pintaremos hasta el suelo.'], 1],
    [(c) => c.working('huerto') + c.working('invernadero') >= 2, ['Los tomates han salido con forma de robot.', '{n} les habla a las lechugas. Y crecen, ojo.'], 1],
    [(c) => c.plant.list.length >= 5, ['Me duermo con el ruido de las máquinas. Ya no sé dormir sin él.', '{n} les pone nombre a las máquinas.'], 1],
    [(c) => c.d.buildings.some((b) => b.big), ['La fábrica grande se ve desde mi ventana. Y se oye.'], 1],
    [(c) => c.plan.river !== undefined, ['Los domingos pesco en el puente. De momento, botas.', 'El río suena distinto desde que hay gente.'], 1],
    [(c) => c.plan.lake !== undefined, ['El lago está tan quieto que da pena tirar piedras.'], 1],
    [(c) => c.plan.wood > 0, ['Me he perdido en el bosque. Lo volvería a hacer.'], 1],
    [(c) => /cerezos|rosa|flor/.test(c.plan.skin), ['Cuando caen los pétalos, nadie barre.'], 1],
    [(c) => /otono|dorada/.test(c.plan.skin), ['Aquí siempre parece media tarde.'], 1],
    [(c) => !!c.def.sea, ['He cambiado la almohada: ahora suena a olas.'], 1],
    [(c) => !!c.def.cold, ['Llevo cuatro calcetines. En cada pie.'], 1],
    [(c) => !!c.def.wind, ['Barrí la arena esta mañana. Y esta tarde. Y ahora.'], 1],
    [(c) => c.machines > 0, ['La máquina de al lado ronca. Le he hecho un cojín.', 'Mi mejor amistad funciona con batería.'], 1],
    [(c) => !!c.d.id, ['¿Has visto la bandera? La cosimos entre todos.'], 1],
    [(c) => c.pop >= 10, ['Ya no me sé el nombre de todo el mundo. Qué alegría.'], 1],
    [(c) => c.pop < 4, ['Se oye el eco. Pero ya somos más que ayer.'], 1],
    [() => true, ['El robot me saludó. O tenía un tornillo suelto.', 'Hoy he plantado algo. No sé qué es.', 'Aquí me quedo.', '{n} hace una sopa que lo arregla todo.'], 0],
  ];
  // cuatro opiniones distintas, de cuatro vecinos. Cambian de una lluvia a otra
  R.gossip = (city, n = 4) => {
    const l = R.folks(city), rnd = R.rng(num(city.d.face) + num(city.save.runs) * 31 + city.d.buildings.length); if (!l.length) return [];
    const pool = SAYS.filter(([ok]) => { try { return ok(city); } catch (e) { return false; } }).map((q) => [q[2] + rnd() * 1.5, q[1]]).sort((a, b) => b[0] - a[0]), who = l.slice().sort((a, b) => a.look.s - b.look.s || a.i - b.i), out = [];
    for (const [, texts] of pool) {
      if (out.length >= Math.min(n, l.length)) break;
      const p = who.splice(Math.floor(rnd() * who.length), 1)[0], rest = l.filter((o) => o !== p), text = texts.filter((t) => rest.length || !t.includes('{n}')); if (!text.length) { who.push(p); continue; }
      out.push([p, text[Math.floor(rnd() * text.length)].replace('{n}', () => rest[Math.floor(rnd() * rest.length)].name)]);
    }
    return out;
  };

  // ---------- el carácter: sale de cómo se juega ----------
  // cada uno se compara con lo que es normal tener, y manda el que más destaca
  const STYLES = {
    artistas: { title: 'La ciudad de los artistas', of: ['los Colores', 'los Murales', 'los Pinceles'], sym: 'pincel', val: (c) => c.list('mural').length / 2.6, motto: ['Donde hay pared, hay color', 'Cada golpe, un mural más', 'Pintamos hasta las grietas'] },
    jardin: { title: 'La ciudad jardín', of: ['los Huertos', 'la Cosecha', 'las Semillas'], sym: 'espiga', val: (c) => c.d.buildings.filter((b) => R.BUILDINGS[b.type].kind === 'vida' && !R.BUILDINGS[b.type].machine).length / 5, motto: ['Aquí todo vuelve a brotar', 'Un huerto en cada esquina', 'Primero, el verde'] },
    fabricas: { title: 'La ciudad de las fábricas', of: ['el Acero', 'las Chimeneas', 'el Martillo'], sym: 'engranaje', val: (c) => c.plant.list.reduce((n, b) => n + (b.big ? 3 : 1), 0) / 8, motto: ['Con chatarra se hace todo', 'Aquí no para nada', 'Tres máquinas, mejor que una'] },
    punteria: { title: 'La mejor puntería', of: ['la Centella', 'los Cien Tiros', 'el Buen Pulso'], sym: 'meteoro', val: (c) => (((c.d.log || []).find((e) => e.k === 'combo') || {}).n || 0) / 16, motto: ['Que caigan: apuntamos', 'Ni una piedra entera', 'Un tiro, y cielo despejado'] },
    refugio: { title: 'La ciudad refugio', of: ['la Puerta Abierta', 'el Abrazo', 'las Mil Camas'], sym: 'corazon', val: (c) => c.pop / 16, motto: ['Siempre cabe alguien más', 'La puerta está abierta', 'Cuantos más, mejor'] },
    resistente: { title: 'La que siempre se levanta', of: ['los Mil Golpes', 'el Hierro', 'la Paciencia'], sym: 'robot', val: (c) => num(c.d.hits) / 14, motto: ['Se cae y se levanta', 'Más dura es la cabeza', 'Mañana, otra vez'] },
    paz: { title: 'La ciudad de la paz', of: ['la Paz', 'las Manos Juntas', 'los Amigos'], sym: 'corazon', val: (c) => c.peace / 9, motto: ['Aquí no sobra nadie', 'Humanos, máquinas y ganas', 'El miedo se quedó fuera'] },
  };
  R.styleOf = (city) => { let best = 'refugio', top = 0; for (const [k, s] of Object.entries(STYLES)) { const v = s.val(city); if (v > top) { top = v; best = k; } } return Object.assign({ id: best }, STYLES[best]); };

  const FIRST = { rio: ['Ribera', 'Puente', 'Dos Orillas', 'Orilla'], lago: ['Laguna', 'Remanso', 'Espejo'], bosque: ['Arboleda', 'Soto', 'Robledal', 'Claro'], llano: ['Campo', 'Cruce', 'Alto', 'Fuerte'], mar: ['Puerto', 'Cala', 'Bahía', 'Playa'] };
  const LAND = {
    piedra: ['la Piedra', 'el Robot'], 'piedra-cerezos': ['los Cerezos', 'los Pétalos'], 'piedra-otono': ['el Otoño', 'los Arces'], 'piedra-pinar': ['el Pinar', 'la Resina'],
    desierto: ['las Dunas', 'el Sol'], 'desierto-rojo': ['la Duna Roja', 'las Brasas'], 'desierto-oasis': ['las Palmeras', 'el Oasis'], 'desierto-flor': ['la Flor de Arena', 'los Cactus'],
    helada: ['el Hielo', 'la Escarcha'], 'helada-violeta': ['la Aurora', 'la Nieve Violeta'], 'helada-abetal': ['los Abetos', 'el Invierno'], 'helada-rosa': ['la Nieve Rosa', 'el Alba'],
    costa: ['la Sal', 'las Olas'], 'costa-volcan': ['la Arena Negra', 'el Volcán'], 'costa-coral': ['el Coral', 'las Conchas'], 'costa-huerta': ['los Limoneros', 'la Brisa'],
    capital: ['la Luz', 'los Satélites'], 'capital-jardin': ['los Jardines', 'la Hiedra'], 'capital-violeta': ['las Lilas', 'el Neón'], 'capital-dorada': ['el Oro Viejo', 'las Torres'],
  };
  const MOTTO = ['De la chatarra al cielo', 'Volver a empezar, y mejor', 'Aquí la lluvia no asusta', 'Primero la casa, luego el cielo', 'Un robot y mucha gente'];
  const SIGN = { rio: 'pez', lago: 'pez', bosque: 'pino', llano: 'arbol', mar: 'ola' };
  // colores de la bandera, según el paisaje: tres juegos por color de fondo
  const INKS = {
    verde: [[0xffffff, 0x3c9c5c, 0x9cdc7c], [0xffd24d, 0x2c7c54, 0xffffff], [0x3c8cd8, 0xffffff, 0x64c878]], rosa: [[0x8cd8f4, 0x3c8cd8, 0xffffff], [0xffffff, 0xf07cac, 0xffc4dc], [0x7c4c9c, 0xffc4dc, 0xf07cac]],
    oro: [[0xf4983c, 0xe0644c, 0xffd080], [0xffffff, 0xc84838, 0xf4b43c], [0x7c2c38, 0xffd080, 0xe0744c]], azul: [[0xffffff, 0x64ccc0, 0x1c7078], [0x2c5c9c, 0xffffff, 0x8cd4f0], [0xd4f0fc, 0x3c8cc8, 0xffffff]],
    violeta: [[0x3c2c70, 0x8c3c90, 0xf0587c], [0xffffff, 0x8c64c8, 0xdcc4ff], [0x5c44a0, 0xffd24d, 0xc4a4f0]],
  };
  const TINT = { piedra: 'verde', 'piedra-cerezos': 'rosa', 'piedra-otono': 'oro', 'piedra-pinar': 'azul', desierto: 'oro', 'desierto-rojo': 'oro', 'desierto-oasis': 'verde', 'desierto-flor': 'rosa', helada: 'azul', 'helada-violeta': 'violeta', 'helada-abetal': 'verde', 'helada-rosa': 'rosa', costa: 'azul', 'costa-volcan': 'violeta', 'costa-coral': 'rosa', 'costa-huerta': 'verde', capital: 'azul', 'capital-jardin': 'verde', 'capital-violeta': 'violeta', 'capital-dorada': 'oro' };
  const de = (x) => (x.startsWith('el ') ? 'del ' + x.slice(3) : 'de ' + x);
  // tres nombres, tres banderas y tres lemas para elegir. roll: cuántas veces se han pedido otros
  R.proposals = (city, roll = 0) => {
    const rnd = R.rng((num(city.d.face) || 1) + roll * 104729), st = R.styleOf(city), { rasgo } = R.mapTraits(city.id, city.d.seed), skin = city.plan.skin;
    const deal = (l, n) => { l = l.slice(); const out = []; while (out.length < n && l.length) out.push(l.splice(Math.floor(rnd() * l.length), 1)[0]); return out; };
    const first = deal(FIRST[rasgo] || FIRST.llano, 3), of = deal(LAND[skin] || LAND[city.id], 1).concat(deal(st.of, 2)), bg = deal(['franjas', 'palos', 'diagonal', 'pico', 'sol', 'onda'], 3), inks = deal(INKS[TINT[skin]] || INKS.verde, 3), syms = deal([st.sym, SIGN[rasgo] || 'arbol', st.sym === 'robot' ? 'corazon' : 'robot'], 3);
    return { names: first.map((f, i) => `${f} ${de(of[i])}`), flags: bg.map((b, i) => ({ b, s: syms[i], c: inks[i] })), mottos: deal(st.motto, 2).concat(deal(MOTTO, 1)) };
  };
  // nombre, bandera y lema en números, para el enlace (js/enlace.js): [valor, bits]. null si no salen de estas listas.
  // Por eso FIRST, LAND, STYLES, MOTTO, INKS y las banderas solo pueden crecer por el final
  const pairs = (o, f = (v) => v) => Object.keys(o).flatMap((k, i) => f(o[k]).map((v, j) => [i, j, v]));
  const LANDS = pairs(LAND), STYLED = pairs(STYLES, (s) => s.of), FIRSTS = pairs(FIRST), SAID = pairs(STYLES, (s) => s.motto), COLORS = pairs(INKS);
  R.idCode = (id) => {
    const find = (l, ok) => l.find((q) => ok(q[2])), f = FIRSTS.find((q) => id.name.startsWith(q[2] + ' de')), of = (l) => f && find(l, (v) => id.name === `${f[2]} ${de(v)}`), a = of(LANDS), b = a || of(STYLED);
    const c = find(COLORS, (v) => v.join() === id.flag.c.join()), m = MOTTO.indexOf(id.motto), n = find(SAID, (v) => v === id.motto), bg = R.FLAG.bg.indexOf(id.flag.b), sym = R.FLAG.sym.indexOf(id.flag.s);
    return b && c && (m >= 0 || n) && bg >= 0 && sym >= 0 ? [[f[0], 3], [f[1], 2], [a ? 0 : 1, 1], [b[0], 5], [b[1], 2], [bg, 3], [sym, 4], [c[0], 3], [c[1], 2], [n ? 1 : 0, 1], [n ? n[0] : m, 4], [n ? n[1] : 0, 2]] : null;
  };
  R.idFrom = (get) => {
    const pick = (l, i, j) => l.find((q) => q[0] === i && q[1] === j)[2], f = pick(FIRSTS, get(3), get(2)), of = pick(get(1) ? STYLED : LANDS, get(5), get(2)), flag = { b: R.FLAG.bg[get(3)], s: R.FLAG.sym[get(4)], c: pick(COLORS, get(3), get(2)) };
    const own = get(1), i = get(4), j = get(2), motto = own ? pick(SAID, i, j) : MOTTO[i]; if (!motto || !R.flagOk(flag)) throw new Error('raro');
    return { name: `${f} ${de(of)}`, flag, motto };
  };
  // cómo se llama: el nombre elegido o, si no, el de siempre
  R.cityName = (city) => (city.d.id && city.d.id.name) || city.def.name;
  R.fixId = (d) => { const q = d.id; if (q && !(typeof q.name === 'string' && q.name && typeof q.motto === 'string' && q.flag && R.flagOk(q.flag))) delete d.id; };
})();
