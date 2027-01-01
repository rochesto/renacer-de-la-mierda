// LA HISTORIA, por capítulos. Cada uno sale al cumplir una misión, al llegar a una ciudad o alrededor de un final.
// Aquí están los textos, los dibujos y las cuentas de cuál toca; las pantallas las lleva js/main.js.
// El argumento: los robots echaron a los humanos hace siglos y han descubierto que solo saben copiar. Mandan a uno al continente donde
// quedan humanos escondidos, a levantar ciudades para que vuelvan y a hacer las paces.
// save.tale: { v: qué historia es, seen: los leídos, run: en qué lluvia salió el último, miss: los que ya habían pasado en una partida de antes }.
(function () {
  const R = (window.R = window.R || {});
  const { Px, mix } = R.art, W = 180, H = 150, INK = 0x2a3142;

  // {n}: el primer humano que llegó a la Ciudad de piedra; cada partida tiene el suyo. Los textos no dicen si es hombre o mujer.
  // on: la misión que lo abre ('': al llegar a la ciudad; 'fin': después de su final). Una misión dejada para luego también lo abre,
  // así que ningún texto da por hecho que se ha construido algo. pages: [dibujo, texto]; cada línea es un párrafo.
  // Los id se guardan en las partidas: no se cambian
  R.TALES = [
    { id: 'p-encargo', at: 'piedra', on: '', title: 'El encargo', pages: [
      ['desplazar', 'Hace siglos, los robots desplazaron a los humanos. Los últimos se escondieron en un continente lejano, y nadie volvió a saber de ellos.'],
      ['copias', 'Los robots se quedaron con el mundo. Levantaron mil ciudades, y todas eran la misma: sabían copiar, pero no imaginar nada nuevo.'],
      ['envio', 'Tardaron siglos en darse cuenta. Entonces enviaron a un robot al continente, con un encargo:\n«Levanta ciudades donde los humanos quieran vivir. Y haz las paces».'],
      ['llegada', 'Allí casi no queda nada, y el aire es tan fino que las piedras del cielo llegan hasta el suelo.\nLo que haga falta habrá que crearlo en el taller, con lo que caiga.']] },
    { id: 'p-casa', at: 'piedra', on: 'm-luz', title: 'Una luz', pages: [
      ['luz', 'El robot ha levantado una casa. Es igual que otras mil que ya había hecho, con una diferencia: esta no es para un robot.'],
      ['cueva', 'Esta noche hay una luz encendida en el valle.\nDesde una cueva, alguien la mira.']] },
    { id: 'p-huellas', at: 'piedra', on: 'm-horno', title: 'Huellas', pages: [
      ['huellas', 'Por la mañana hay huellas de pies alrededor de la casa. El robot no tiene pies.\nAlguien ha venido de noche y no ha querido llamar.'],
      ['cartel', 'El robot deja la puerta abierta y pone un cartel:\n«Es para vosotros».\nEspera un rato al lado. Luego piensa que así asusta, y se va a trabajar.']] },
    { id: 'p-puerta', at: 'piedra', on: 'humano', title: 'Alguien llama', pages: [
      ['llega', 'Esta vez sí llaman. Es {n}, que lleva toda la vida escondiéndose de los robots.\n—¿Qué queréis de nosotros?'],
      ['llega', '—Que volváis a las ciudades.\n—¿Para qué?\n—Para imaginar. Nosotros solo copiamos —dice el robot—. Y ya lo hemos copiado todo.'],
      ['llega', '—Me quedo esta noche —dice {n}—. Mañana, ya veremos.\nPor la mañana deshace la mochila.']] },
    { id: 'p-nuevo', at: 'piedra', on: 'm-mural', title: 'Algo nuevo', pages: [
      ['mural', '{n} ha pintado una pared. El robot busca el dibujo en su memoria, entre millones. No está.\n—¿De dónde lo has copiado?\n—De ningún sitio.'],
      ['copia', 'El robot lo intenta en la pared de al lado. Le sale perfecto: es el mismo dibujo.\n{n} se ríe.\n—Ese ya lo teníamos.']] },
    { id: 'p-voz', at: 'piedra', on: 'm-alloy', title: 'Se corre la voz', pages: [
      ['voz', '{n} sube a las cuevas a contarlo: abajo hay casas con luz, hay agua y hay un robot que pide las cosas por favor.'],
      ['voz', 'No todos se fían, pero cada noche baja alguien más.\n—Hay más gente escondida en el desierto —dice {n}—. Esos se fían todavía menos.']] },

    { id: 'd-puertas', at: 'desierto', on: '', title: 'Puertas en la arena', pages: [
      ['dunas', 'En el desierto no se ve a nadie. Hay puertas medio enterradas en la arena, y están cerradas por dentro.'],
      ['dunas', '—No llames —le aconsejó {n}—. Que te vean trabajar.\nAsí que el robot no llama. Empieza a construir, y procura hacer ruido, para que nadie se asuste.']] },
    { id: 'd-plano', at: 'desierto', on: 'cupula', title: 'Un plano bajo la puerta', pages: [
      ['plano', 'Alguien ha metido un papel por debajo de la puerta del taller. Es el plano de una plaza con toldos de colores.'],
      ['plano', 'El robot lo compara con todos los planos que conoce. No se parece a ninguno. Al pie pone:\n«Si sabes hacerla, salimos».']] },
    { id: 'd-fuego', at: 'desierto', on: 'huertos', title: 'Junto al fuego', pages: [
      ['hoguera', 'Salen de noche, de uno en uno. Se sientan junto al fuego y miran al robot como se mira a un perro que no es tuyo.'],
      ['hoguera', '—¿Por qué nos echasteis?\n—Creíamos que no os necesitábamos.\n—¿Y ahora?\n—Ahora sabemos que sí —dice el robot—. Y que no estuvo bien.']] },
    { id: 'd-noticias', at: 'desierto', on: 'm-back', title: 'Carta de Piedra', pages: [
      ['carta', 'Ha llegado una carta de {n}:\n«Ya casi no cabemos. Ha aparecido gente que yo creía perdida. Hay quien canta por las mañanas, y canta fatal».'],
      ['cartadibujo', 'Por detrás hay un dibujo del robot con sombrero.\n«Ya sé que no llevas», pone. «Me lo he imaginado».']] },

    { id: 'h-hielo', at: 'helada', on: '', title: 'Bajo el hielo', pages: [
      ['refugio', 'En el norte, los humanos se escondieron bajo el hielo. Llevan allí tanto tiempo que hay quien no ha visto nunca el sol.'],
      ['refugio', 'Tienen miedo y tienen frío.\nEl robot no sabe quitar el miedo. Empieza por el frío.']] },
    { id: 'h-cuento', at: 'helada', on: 'estufa', title: 'El cuento', pages: [
      ['cuento', 'Con el primer calor, la gente se quita los guantes. Alguien cuenta un cuento: el de un robot que quería aprender a soñar.'],
      ['cuento', '—Ese cuento no está en mis archivos —dice el robot.\n—Claro que no. Me lo estoy inventando ahora mismo.']] },
    { id: 'h-copia', at: 'helada', on: 'm-drone', title: 'Una copia', pages: [
      ['radio', 'Los robots llaman por radio desde la Capital:\n—¿Has encontrado la imaginación? Mándanos una copia.'],
      ['radio', '—No se puede copiar —contesta el robot—. Hay que invitarla a casa.\nAl otro lado se quedan callados. Esa respuesta tampoco la tenían.']] },
    { id: 'h-truco', at: 'helada', on: 'm-work1', title: 'El truco', pages: [
      ['respuesta', 'El robot escribe a {n}:\n«He intentado imaginar algo. Solo me salen cosas que ya he visto».'],
      ['respuesta', '«A todos nos pasa», contesta {n}. «El truco es juntar dos cosas que nadie haya juntado.\nLo haces todos los días en el taller».']] },

    { id: 'c-lejos', at: 'costa', on: '', title: 'La gente del mar', pages: [
      ['playa', 'En la costa, los humanos viven en barcas, siempre lejos de la orilla. Si ven un robot, reman.'],
      ['playa', 'El robot clava un cartel en la playa y se aparta:\n«Hay sitio. No muerdo».']] },
    { id: 'c-alas', at: 'costa', on: 'muelle', title: 'Una barca con alas', pages: [
      ['botella', 'Las olas traen una botella. Dentro hay un dibujo infantil: un robot, una barca y una pregunta.'],
      ['barcaalas', 'El robot contesta con otro dibujo. Le sale una barca como todas. Entonces se acuerda del truco y le pone alas.\nNunca había visto una.']] },
    { id: 'c-faroles', at: 'costa', on: 'faro', title: 'Los faroles', pages: [
      ['barcas', 'Esa noche, desde lo alto de la costa, se ven venir las barcas. Una detrás de otra, con los faroles encendidos.'],
      ['alas', 'En la primera, alguien ha pintado unas alas.']] },
    { id: 'c-camino', at: 'costa', on: 'm-trains', title: 'No hace falta', pages: [
      ['viaje', 'Ya hay gente en cuatro ciudades. Falta lo más difícil: que los robots la conozcan.\nEl robot se prepara para volver a la Capital.'],
      ['viaje', 'A la hora de salir hay una multitud esperando.\n—No hace falta que vengáis.\n—Ya lo sabemos —contestan. Y van con él.']] },

    { id: 'k-iguales', at: 'capital', on: '', title: 'La misma calle', pages: [
      ['capital', 'La Capital es la ciudad de los robots. Todas las calles son la misma calle, y todas las torres, la misma torre.'],
      ['capital', 'Los centinelas vigilan desde hace siglos que no entre ningún humano.\nNunca han visto uno.']] },
    { id: 'k-lista', at: 'capital', on: 'amigo', title: 'No está en la lista', pages: [
      ['paso', 'Un centinela les corta el paso.\n—¿Qué traéis?\n—Nada —dice {n}—. Venimos a inventar cosas.'],
      ['pasad', 'El centinela busca esa respuesta en su lista de peligros. No está.\nLo piensa por primera vez en su vida, y se aparta.']] },
    { id: 'k-aceras', at: 'capital', on: 'm-mixta', title: 'La otra acera', pages: [
      ['aceras', 'Los robots miran a los humanos desde la otra acera. Toman apuntes. No entienden nada, pero no pueden dejar de mirar.'],
      ['pincel', 'Un día, uno cruza la calle.\n—¿Me enseñas a hacer algo que no exista?\n{n} le da un pincel.']] },
    { id: 'k-cuatro', at: 'capital', on: 'm-works', title: 'Ninguna igual', pages: [
      ['cuatro', 'Las ciudades se han llenado de gente, y ya no se parecen en nada. En una cantan. En otra cuelgan toldos. En otra cuentan cuentos. En otra, las barcas llevan alas.'],
      ['cuatro', 'El robot busca en su memoria una ciudad parecida.\nEs la primera vez que se alegra de no encontrar algo.']] },
    { id: 'k-paz', at: 'capital', on: 'paz', title: 'La paz', pages: [
      ['paz', 'Robots y humanos se juntan en la plaza para firmar la paz. Nadie sabe qué hay que poner: no tienen ninguna de la que copiar.'],
      ['tratado', 'Así que la escriben entre todos. Tiene tachones, faltas de ortografía y un sol en una esquina.\nEs la primera cosa que inventan juntos.'],
      ['cubos', 'Todavía cae alguna piedra. Pero ahora, cuando caen, hay gente esperándolas con un cubo.']] },
    { id: 'k-pared', at: 'capital', on: 'fin', title: 'La pared', pages: [
      ['pared', 'Esa noche, el robot encuentra una pared vacía y un bote de pintura que alguien ha dejado allí, como sin querer.'],
      ['pintada', 'Pinta una casa torcida, con una luz en la ventana y un par de alas.\nLa busca en su memoria. No está.'],
      ['pintadas', 'Por la mañana la ve {n}.\n—¿De dónde la has copiado?\n—De ningún sitio —dice el robot.']] },
  ];

  // ---------- cuál toca ----------
  const storyOf = (save, at) => (at === (save.at || 'piedra') ? save.story : ((save.cities || {})[at] || {}).story);
  const tale = R.tale = {
    // la web solo cuenta la Ciudad de piedra; lo demás pasa en la app
    list: () => R.TALES.filter((t) => !R.WEB || t.at === 'piedra'),
    isOpen(save, t) {
      const s = storyOf(save, t.at); if (!s) return false;
      return !t.on || (t.on === 'fin' ? !!s.seen : (s.step || 0) > R.MISSIONS[t.at].findIndex((m) => m.id === t.on));
    },
    open: (save) => tale.list().filter((t) => tale.isOpen(save, t)),
    unread: (save) => tale.open(save).filter((t) => !save.tale.seen.includes(t.id)),
    // deja save.tale en condiciones. Una partida que ya iba por la mitad no los ve todos de golpe: se ofrecen una vez (hello)
    // v: si la historia cambia entera, sube, y se vuelve a ofrecer desde el principio
    fix(save) {
      const ids = R.TALES.map((t) => t.id), ok = (l) => (Array.isArray(l) ? ids.filter((id) => l.includes(id)) : []), d = save.tale;
      if (!d || typeof d !== 'object' || d.v !== 2) {
        const miss = save.runs > 0 ? tale.open(save).map((t) => t.id) : [];
        save.tale = { v: 2, seen: [], miss, run: -1, hello: miss.length > 0 };
      } else { d.seen = ok(d.seen); d.miss = ok(d.miss); if (typeof d.run !== 'number') d.run = -1; d.hello = d.hello === true; }
    },
    // el que hay que contar ahora, o null. Como mucho uno por lluvia, salvo las llegadas y lo que va pegado a un final
    next(save) {
      const d = save.tale, t = tale.unread(save).find((q) => !d.miss.includes(q.id)); if (!t) return null;
      const s = storyOf(save, t.at), end = s.step >= R.MISSIONS[t.at].length;
      return !t.on || t.on === 'fin' || end || d.run !== save.runs ? t : null;
    },
    read(save, t) { const d = save.tale; if (!d.seen.includes(t.id)) d.seen.push(t.id); },
    // el primer humano de Piedra: { name, look }
    first(save) { const d = (save.at || 'piedra') === 'piedra' ? save.city : ((save.cities || {}).piedra || {}).city; if (d && d.humans) R.syncFolk({ d }); return R.folk({ d: d || {} }, 0); },
    say: (save, text) => text.replace(/\{n\}/g, tale.first(save).name),
  };

  // ---------- dibujos: 180 × 150 píxeles lógicos ----------
  const N = null, wob = (x) => 2.5 * Math.sin(x / 23) + 1.5 * Math.sin(x / 9 + 2);
  const sky = (p, l, h = H) => p.draw(0, 0, W, H, N, (x, y) => l[Math.max(0, Math.min(l.length - 1, Math.floor(((y + wob(x)) / h) * l.length)))]);
  const hill = (p, y, a, f, k, c, top) => p.draw(0, 0, W, H, N, (x, v) => { const h = y + a * Math.sin(x * f + k); return v > h ? (v < h + 2 ? top : c) : -1; });
  const stars = (p, n, s, h = 90) => { const r = R.rng(s); for (let i = 0; i < n; i++) { const x = r() * W, y = r() * h, b = r() > 0.8; p.rect(x, y, 0.5, b ? 2.5 : 1, 0xf4f8ff, b ? 1 : 0.7); if (b) p.rect(x - 1, y + 1, 2.5, 0.5, 0xf4f8ff); } };
  const towers = (p, y, c, s, lo, hi, win) => { const r = R.rng(s); for (let x = -4; x < W;) { const w = 9 + Math.floor(r() * 13), h = lo + r() * (hi - lo); p.rect(x, y - h, w, h + 40, c); if (win) for (let a = x + 2; a < x + w - 2; a += 3.5) for (let b = y - h + 3; b < y - 2; b += 5) if (r() > 0.45) p.rect(a, b, 1.5, 2, win); x += w + 1 + Math.floor(r() * 5); } };
  const broken = (p, y, c, s, lo, hi) => { const r = R.rng(s); for (let x = -4; x < W;) { const w = 10 + Math.floor(r() * 14), h = lo + r() * (hi - lo), k = r() * 9, q = x; p.draw(q, y - h - 12, q + w, H, (a, b) => a >= q && a < q + w && b > y - h + 7 * Math.sin(a * 0.9 + k) * Math.cos(a * 0.37 + k), c); x += w + 2 + Math.floor(r() * 12); } };
  const rock = (p, x, y, r, c = 0xc88a48, t = 0, up) => {
    if (t) p.draw(x - t, y - t - r, x + t + r, y + t + r, (a, b) => { const u = ((a - x) * 0.45 - (b - y) * 0.9) * (up ? -1 : 1), v = (a - x) * 0.9 + (b - y) * 0.45; return u > 0 && u < t && Math.abs(v) < r * 0.8 * (1 - u / t); }, up ? 0xe8d8ff : 0xffc060);
    p.ball(x, y, r, r * 0.95, [mix(c, INK, 0.45), mix(c, INK, 0.15), c, mix(c, 0xffffff, 0.4)], 0, INK); p.rect(x - r * 0.5, y - r * 0.35, r * 0.4, r * 0.4, mix(c, INK, 0.4)); p.rect(x + r * 0.15, y + r * 0.2, r * 0.35, r * 0.3, mix(c, INK, 0.4));
  };
  const moon = (p, x, y, r, c, sh) => { p.ball(x, y, r, r, c, 0); for (const [a, b, q] of [[-0.35, -0.2, 0.2], [0.3, 0.3, 0.26], [0.2, -0.45, 0.13]]) p.ball(x + a * r, y + b * r, q * r, q * r, sh, 0); };
  const glow = (p, x, y, r, c, al) => { for (const k of [1, 0.72, 0.45]) p.draw(x - r, y - r, x + r, y + r, (a, b) => Math.hypot(a - x, b - y) < r * k, c, al); };
  const paper = (p, x, y, w, h, c = 0xfff6dc) => { p.rect(x + 3, y + 4, w, h, INK, 0.3); p.plate(x, y, w, h, c, 0, INK, 1); };
  const lines = (p, x, y, w, n, s, c = 0x6c7488) => { const r = R.rng(s); for (let i = 0; i < n; i++) { let a = x; const e = x + w * (i === n - 1 ? 0.55 : 0.94); while (a < e) { const q = 3 + r() * 9; p.rect(a, y + i * 7, Math.min(q, e - a), 1, c); a += q + 2; } } };
  // dibujo infantil: monigotes, casas y robots de trazo
  const stroke = (p, x0, y0, x1, y1, c, w = 1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let i = 0; i <= n; i++) p.rect(x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n - w / 2, w, w, c); };
  const ring = (p, x, y, r, c, w = 1) => p.draw(x - r - 1, y - r - 1, x + r + 1, y + r + 1, (a, b) => Math.abs(Math.hypot(a - x, b - y) - r) < w * 0.6, c);
  const doll = (p, x, y, c, tear) => { ring(p, x, y - 11, 3, c); stroke(p, x, y - 8, x, y - 3, c); stroke(p, x, y - 3, x - 2.5, y, c); stroke(p, x, y - 3, x + 2.5, y, c); stroke(p, x - 3.5, y - 6.5, x + 3.5, y - 6.5, c); if (tear) p.rect(x + 1, y - 10.5, 1, 2, 0x3c8cd8); };
  const tinbot = (p, x, y, c, wave, k = 1) => {
    const S = (a, b, d, e) => stroke(p, x + a * k, y + b * k, x + d * k, y + e * k, c, Math.max(1, k * 0.8));
    for (const [a, b, w, h] of [[-6, -20, 12, 8], [-4.5, -11, 9, 8]]) { S(a, b, a + w, b); S(a + w, b, a + w, b + h); S(a + w, b + h, a, b + h); S(a, b + h, a, b); }
    for (const a of [-3, 1.5]) p.rect(x + a * k, y - 17 * k, 1.5 * k, 2 * k, c); S(0, -20, 0, -24); p.ball(x, y - 25 * k, 1.5 * k, 1.5 * k, 0xe0504c, 0); S(-4.5, -8, -9, -5); S(4.5, -8, 9, wave ? -15 : -5); S(-2.5, -3, -2.5, 0); S(2.5, -3, 2.5, 0);
  };
  const wall = (p, x, y, w, h, c) => { p.plate(x, y, w, h, c, 0, INK, 0.5); for (let j = 0, n = 0; j < h - 2; j += 8, n++) { p.rect(x + 1, y + j, w - 2, 0.5, INK, 0.16); for (let i = n % 2 ? 8 : 16; i < w - 1; i += 16) p.rect(x + i, y + j, 0.5, Math.min(8, h - j), INK, 0.16); } };
  const house = (p, x, y, lit) => { const c = 0x3c6cb0; for (const q of [-1, 1]) for (const [a, b] of [[24, -8], [21, 1], [16, 8]]) { const x0 = x + 18 + q * 20, y0 = y - 15; stroke(p, x0, y0, x0 + q * a, y0 + b, 0xf09030, 2); stroke(p, x0 + q * a, y0 + b, x0 + q * 4, y0 + b + 6, 0xf09030, 1.5); } stroke(p, x, y, x + 2, y - 26, c, 2); stroke(p, x + 2, y - 26, x + 36, y - 29, c, 2); stroke(p, x + 36, y - 29, x + 34, y + 1, c, 2); stroke(p, x + 34, y + 1, x, y, c, 2); stroke(p, x - 4, y - 25, x + 17, y - 45, 0xd8504c, 2.5); stroke(p, x + 17, y - 45, x + 41, y - 29, 0xd8504c, 2.5);
    for (const [a, on] of [[7, lit], [22, 0]]) { if (on) { glow(p, x + a + 4, y - 16, 13, 0xffe070, 0.25); p.rect(x + a, y - 20, 8, 8, 0xffd24d); } stroke(p, x + a, y - 20, x + a + 8, y - 21, c, 1.5); stroke(p, x + a + 8, y - 21, x + a + 8, y - 12, c, 1.5); stroke(p, x + a + 8, y - 12, x + a, y - 12, c, 1.5); stroke(p, x + a, y - 12, x + a, y - 20, c, 1.5); } };

  // torres todas iguales
  const clones = (p, y, c, x0, w, gap, h, win) => { for (let x = x0; x < W; x += w + gap) { p.rect(x, y - h, w, h + 40, c); p.rect(x + w / 2 - 0.5, y - h - 5, 1, 5, c); for (let a = x + 2.5; a < x + w - 2; a += 4) for (let b = y - h + 4; b < y - 2; b += 6) p.rect(a, b, 2, 2.5, win); } };
  // barca; sail: vela. wings: con alas pintadas
  const boat = (p, x, y, k, c, lamp, wings) => {
    p.shape(x - 15 * k, y - 7 * k, x + 15 * k, y, (a, b) => b > y - 6 * k && b < y && Math.abs(a - x) < 14 * k - (b - y + 6 * k) * 0.8, c, INK); p.rect(x - 13 * k, y - 4.5 * k, 26 * k, k, 0xffffff, 0.5);
    if (wings) for (const q of [-1, 1]) for (const a of [0, 1, 2]) stroke(p, x + q * 2 * k, y - 2 * k, x + q * (9 - a * 2) * k, y - (4.6 - a * 1.3) * k, 0xfff0a0, k);
    p.rect(x - 0.5 * k, y - 24 * k, k, 18 * k, INK); p.shape(x, y - 23 * k, x + 11 * k, y - 8 * k, (a, b) => a > x + k && b < y - 9 * k && a - x < (b - y + 23 * k) * 0.75, 0xf8ecd4, INK); if (lamp) { glow(p, x - 8 * k, y - 11 * k, 13 * k, 0xffd870, 0.2); p.ball(x - 8 * k, y - 11 * k, 1.7 * k, 2 * k, 0xfff0a8, 0, INK); }
  };
  // barca de trazo; alas: la que dibuja el robot
  const boatLine = (p, x, y, k, c, wings) => { const S = (a, b, d, e, q = c) => stroke(p, x + a * k, y + b * k, x + d * k, y + e * k, q, 1.2); S(-14, -6, 14, -6); S(14, -6, 9, 0); S(9, 0, -9, 0); S(-9, 0, -14, -6); S(0, -6, 0, -24); S(1, -23, 11, -9); S(11, -9, 1, -9); if (wings) for (const q of [-1, 1]) for (const [a, b] of [[26, -19], [24, -13], [20, -8]]) { S(q * 13, -5, q * a, b, 0xf09030); S(q * a, b, q * 14, b * 0.3 - 1, 0xf09030); } };
  // el mural de quien llegó antes que nadie, en (x, y) y a escala k
  const painted = (p, x, y, k, night) => {
    const X = (a) => x + (a - 34) * k, Y = (b) => y + (b - 18) * k, C = (d, n) => (night ? n : d);
    wall(p, x, y, 128 * k, 106 * k, C(0xe8dcc8, 0x64709c)); p.draw(X(38), Y(22), X(158), Y(120), (a, b) => a > X(38) && a < X(158) && b < Y(120) && (b - y) / k + 18 > 92 + 5 * Math.sin(((a - x) / k + 34) * 0.07), C(0x6cc074, 0x2c7468));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; stroke(p, X(124 + Math.cos(a) * 19), Y(48 + Math.sin(a) * 19), X(124 + Math.cos(a) * 26), Y(48 + Math.sin(a) * 26), C(0xf8b83c, 0xc8985c), 2 * k); } p.ball(X(124), Y(48), 15 * k, 15 * k, C(0xffd24d, 0xe8c464), 0);
    for (const [q, d, n] of [[70, 0xff78ac, 0xb45c94], [96, 0xf4684c, 0xac5050], [146, 0xb468f0, 0x7c50b4]]) { p.rect(X(q - 0.5), Y(84), 1.5 * k, 14 * k, C(0x2c8c4c, 0x24604c)); for (let i = 0; i < 5; i++) p.ball(X(q + Math.cos(i * 1.257) * 4.5), Y(80 + Math.sin(i * 1.257) * 4.5), 3.4 * k, 3.4 * k, C(d, n), 0); p.ball(X(q), Y(80), 2.6 * k, 2.6 * k, C(0xffe890, 0xc8b47c), 0); }
  };
  const mount = (p, x, y, w, h, c, d) => p.draw(x - w, y - h, x + w, y, (a, b) => b > y - h + (Math.abs(a - x) * h) / w + 3 * Math.sin(a * 0.5) * Math.sin(a * 0.17), (a) => (a < x + 4 * Math.sin(a) ? c : d));
  const cave = (p, x, y, k, c = 0x141a30) => p.shape(x - 7 * k, y - 11 * k, x + 7 * k, y, (a, b) => b < y && (b > y - 5 * k ? Math.abs(a - x) < 6 * k : Math.hypot(a - x, b - y + 5 * k) < 6 * k), c, INK);
  const sign = (p, x, y, w, h) => { p.plate(x - 2, y, 4, 40, 0x8c6444, 0, INK, 0.5); p.plate(x - w / 2, y - h, w, h, 0xe8dcc0, 0, INK, 1); };
  const say = (x, l, cx, y, c = '#2a3142') => l.forEach((t, i) => R.drawText(x, t, cx, y + i * 8, c, 'center', 1, null));
  const neighbour = (put, x, y, k, flip) => put(R.personSprite('maquina', 0), x, y, k, flip);

  // personas y robots, ya en el lienzo: (x, y) es donde pisan; flip: miran al otro lado
  const figure = (look, up) => { const p = new Px(20, 34, 10, 31); R.art.person(p, 0, 0, look, up); return p.canvas(); };
  function stage(back, acts, front) {
    const p = new Px(W, H); back(p); const c = p.canvas(), x = c.getContext('2d'); x.scale(R.PX, R.PX); x.imageSmoothingEnabled = false;
    const put = (img, cx, by, k = 1, flip) => { const w = (img.width / R.PX) * k, h = (img.height / R.PX) * k; x.save(); x.translate(R.snap(cx), R.snap(by - h)); if (flip) x.scale(-1, 1); x.drawImage(img, -w / 2, 0, w, h); x.restore(); };
    if (acts) acts(put, x);
    if (front) { const q = new Px(W, H); front(q); x.drawImage(q.canvas(), 0, 0, W, H); }
    return c;
  }
  const bot = (put, x, y, k, look, gifts = [], blink, flip) => put(R.robotWith(look, gifts, blink), x, y + 1 * k, k, flip);
  const ppl = (put, x, y, k, look, up, flip) => put(figure(look, up), x, y + 3 * k, k, flip);
  const bld = (put, type, x, y, k, look = 1, state = 'ok', lit = 0) => put(R.buildingSprite(type, state, 0, look, false, false, lit), x, y, k);
  const ALL = ['piedra', 'desierto', 'helada', 'costa'];
  const NIGHT = [0x141c44, 0x1a2654, 0x223464, 0x2c4474, 0x3a5684, 0x4c6c94], DUSK = [0x3c3470, 0x5c4080, 0x8c5088, 0xc46484, 0xec8874, 0xfcb878], DAWN = [0x7ca4dc, 0xa4c0e4, 0xd4d0dc, 0xf8d4b8, 0xfcc488, 0xffe0a0], DAY = [0x4ca0ec, 0x6cb4f4, 0x90ccf8, 0xb4e0fc, 0xd8f0fc], DUST = [0x40302c, 0x5c4438, 0x7c5c48, 0xa07c5c, 0xc49c74, 0xdcbc8c];

  // f: el primer humano; c: gente de la ciudad. fx: lo que se mueve por encima
  const ART = {
    desplazar: { fx: 'polvo', draw: (f, c) => stage((p) => { sky(p, DUSK, 120); clones(p, 112, 0x54406c, 96, 15, 5, 62, 0xffd088); hill(p, 104, 7, 0.03, 2.6, 0x7c4868, 0xa8607c); p.draw(92, 60, W, H, (a, b) => b > 112, 0x4c3c64); p.rect(92, 112, 88, 1.5, 0x8c7ca4); hill(p, 132, 3, 0.04, 0, 0x5c3858, 0x84506c); },
      (put) => { for (const [x, k] of [[112, 1.1], [138, 1.1], [164, 1.1]]) bot(put, x, 128, k, 1); [[20, 108, 0.8], [36, 112, 0.9], [14, 136, 1.4], [40, 139, 1.5], [66, 136, 1.4]].forEach(([x, y, k], i) => ppl(put, x, y, k, c[i + 1], false, i % 2 === 0)); },
      (p) => { for (const [x, y, q] of [[21, 127, 0xa8603c], [47, 129, 0x4c7ca0], [72, 127, 0x8c5494]]) { p.ball(x, y, 4, 4.6, q, 0, INK); p.rect(x - 1, y - 6, 2, 2.5, INK); } }) },
    copias: { draw: () => stage((p) => { sky(p, [0x6c84a4, 0x8498b4, 0x9cacc4, 0xb4c0d0, 0xccd4dc], 110); clones(p, 104, 0xa0acc0, 2, 15, 7, 78, 0xc4ccd8); clones(p, 116, 0x748298, -9, 19, 9, 58, 0xe4ecf4); p.rect(0, 112, W, 38, 0x56627a); p.rect(0, 112, W, 1.5, 0x98a4b8); for (let x = 6; x < W; x += 28) p.rect(x, 141, 14, 1.5, 0x98a4b8); },
      (put) => { for (let i = 0; i < 6; i++) bot(put, 15 + i * 30, 124, 0.8, 1); for (let i = 0; i < 5; i++) bot(put, 18 + i * 36, 144, 1.15, 1); }) },
    envio: { fx: 'mar', draw: () => stage((p) => { sky(p, [0x4c70a8, 0x7c94bc, 0xb8b4c0, 0xf0c8a8, 0xfcdca8], 96); p.ball(120, 82, 15, 15, 0xfff0c0, 0); mount(p, 128, 96, 46, 30, 0x7c7088, 0x645a78); mount(p, 164, 96, 40, 42, 0x8c7c90, 0x6c6080); mount(p, 96, 96, 26, 14, 0x8c8098, 0x74688c); p.draw(0, 94, W, H, N, (x, y) => (Math.sin(y * 1.7 + Math.sin(x * 0.1) * 2) > 0.82 ? 0x9cc8d8 : y < 110 ? 0x4c84a8 : 0x386c98)); },
      (put) => bot(put, 62, 129, 1.9, 0.1),
      (p) => { p.shape(22, 114, 102, 138, (a, b) => b > 117 && b < 135 && Math.abs(a - 62) < 38 - (b - 117) * 0.75, (a, b) => (b < 120 ? 0xc89060 : Math.floor(b / 5) % 2 ? 0x94603c : 0xa46c44), INK); p.draw(0, 132, W, H, (a, b) => b > 133 + 1.5 * Math.sin(a * 0.2), (x, y) => (y < 135.5 + 1.5 * Math.sin(x * 0.2) && Math.abs(x - 62) < 44 ? 0xe4f4fc : Math.sin(y * 1.7 + Math.sin(x * 0.1) * 2) > 0.82 ? 0x9cc8d8 : 0x386c98)); }) },
    llegada: { fx: 'roca', draw: () => stage((p) => { sky(p, DUST, 125); moon(p, 142, 30, 14, 0xe8d8b8, 0xd0bc98); broken(p, 112, 0x8c6c54, 3, 6, 26); hill(p, 112, 3, 0.05, 1, 0x7c5840, 0xa87c58); hill(p, 128, 2, 0.07, 3, 0x5c4034, 0x8c6448); for (const [x, y, r] of [[36, 138, 15], [150, 143, 18]]) { p.ball(x, y, r, r * 0.25, 0xa87c58, 0); p.ball(x, y + 1, r * 0.8, r * 0.17, 0x3c2a24, 0); } rock(p, 64, 46, 7, 0xb47c48, 34); rock(p, 24, 22, 4, 0x8c94a8, 22); rock(p, 112, 66, 3.5, 0xb47c48, 18); },
      (put) => { bld(put, 'vivienda', 150, 128, 1.4, 0, R.CITY_RULES.RUIN); bot(put, 84, 141, 2, 0); }) },
    luz: { fx: 'estrella', draw: () => stage((p) => { sky(p, NIGHT); stars(p, 60, 3); moon(p, 150, 24, 10, 0xf4f0d8, 0xdcd4b4); broken(p, 112, 0x243058, 8, 8, 36); hill(p, 112, 3, 0.05, 1, 0x2c3c5c, 0x465a80); glow(p, 72, 96, 54, 0xffd870, 0.12); hill(p, 134, 2, 0.06, 2, 0x223050, 0x3c5074); },
      (put) => { bld(put, 'vivienda', 70, 134, 2.4, 0.5, 'ok', 1); bot(put, 134, 138, 1.5, 0.15); }) },
    cueva: { draw: (f) => stage((p) => { sky(p, NIGHT, 110); stars(p, 70, 3, 70); mount(p, 130, 104, 60, 34, 0x24345c, 0x1c2a50); hill(p, 100, 4, 0.04, 1, 0x1c2848, 0x30406c); glow(p, 104, 101, 24, 0xffd870, 0.2); p.plate(98, 97, 12, 9, 0x8c7c6c, 0, INK, 0.5); p.draw(96, 90, 112, 98, (a, b) => b > 91 + Math.abs(a - 104) * 0.8 && b < 97.5, 0xb45c48); p.rect(100.5, 100, 2.5, 2.5, 0xffe890); p.rect(105, 100, 2.5, 2.5, 0xffe890); for (const [x, y, q] of [[92, 124, 60], [118, 128, 50]]) p.ball(x, y, q * 0.3, 2, 0x28365c, 0);
        const r = (a, b) => 1 + 0.07 * Math.sin(Math.atan2(b - 70, a - 94) * 9) + 0.05 * Math.sin(Math.atan2(b - 70, a - 94) * 17 + 1), d = (a, b) => Math.hypot((a - 94) / 70, (b - 70) / 62) / r(a, b); p.draw(0, 0, W, H, (a, b) => d(a, b) > 1, (a, b) => (d(a, b) < 1.035 ? 0x5c6488 : d(a, b) < 1.22 ? 0x30344c : Math.sin(a * 0.4 + b * 0.7) * Math.sin(b * 0.3) > 0.8 ? 0x2c3048 : 0x20243a)); },
      (put) => ppl(put, 42, 146, 2.2, f)) },
    huellas: { draw: () => prints(0) }, cartel: { draw: () => prints(1) },
    llega: { fx: 'polvo', draw: (f) => stage((p) => { sky(p, [0x8cb4c4, 0xa8c4c0, 0xccd0b4, 0xecd8a4, 0xfcd08c]); mount(p, 146, 116, 62, 84, 0xa8947c, 0x8c7864); cave(p, 142, 74, 0.8, 0x3c3438); cave(p, 158, 94, 1, 0x3c3438); hill(p, 112, 2, 0.06, 1, 0xa08868, 0xc4a880); hill(p, 128, 1, 0.09, 1, 0x8c7458, 0xb49874); },
      (put) => { bld(put, 'vivienda', 36, 130, 2.1, 0.4, 'ok', 1); bot(put, 84, 140, 1.7, 0.3); ppl(put, 128, 140, 1.9, f, false, true); },
      (p) => { p.plate(141, 122, 11, 13, 0xa8603c, 0, INK, 2); p.rect(143, 126, 7, 1, 0xffe0a0); p.rect(145.5, 120.5, 2, 2, INK); }) },
    mural: { draw: (f) => stage((p) => { sky(p, DAY); p.rect(0, 122, W, 28, 0xb4a890); p.rect(0, 122, W, 1.5, 0xd8d0bc); painted(p, 34, 18, 1); },
      (put) => { bot(put, 32, 142, 1.8, 0.4); ppl(put, 92, 142, 1.9, f, true); },
      (p) => { p.plate(112, 133, 10, 10, 0x9cb0c4, 0, INK, 1); p.rect(113, 133, 8, 2.5, 0xffd24d); }) },
    copia: { draw: (f) => stage((p) => { sky(p, DAY); p.rect(0, 112, W, 38, 0xb4a890); p.rect(0, 112, W, 1.5, 0xd8d0bc); painted(p, 5, 44, 0.65); painted(p, 92, 44, 0.65); },
      (put) => { ppl(put, 46, 142, 1.9, f, true); bot(put, 132, 143, 1.9, 0.45); },
      (p) => { p.plate(98, 134, 10, 10, 0x9cb0c4, 0, INK, 1); p.rect(99, 134, 8, 2.5, 0xffd24d); }) },
    voz: { fx: 'estrella', draw: (f, c) => stage((p) => { sky(p, [0x24285c, 0x3c3870, 0x64508c, 0x9c6c98, 0xd8909c]); stars(p, 36, 8, 60); mount(p, 40, 124, 90, 112, 0x4c4470, 0x3c3660); for (const [x, y, k] of [[36, 42, 0.8], [60, 62, 0.9], [22, 74, 1]]) { glow(p, x, y - 5, 12, 0xffc860, 0.14); cave(p, x, y, k, 0xffc870); } hill(p, 120, 3, 0.05, 1, 0x342c54, 0x5c4c7c); for (const [x0, y0, x1, y1] of [[36, 44, 62, 66], [62, 66, 30, 88], [30, 88, 84, 112], [84, 112, 110, 136]]) stroke(p, x0, y0, x1, y1, 0x8c7c9c, 3); hill(p, 138, 1, 0.05, 1, 0x2c2448, 0x54446c); },
      (put) => { bld(put, 'vivienda', 148, 132, 2, 0.7, 'ok', 1); ppl(put, 46, 78, 0.6, c[1]); ppl(put, 34, 92, 0.75, c[2]); ppl(put, 60, 106, 0.95, c[3]); ppl(put, 80, 118, 1.15, c[4], false, true); ppl(put, 100, 138, 1.5, f, true); bot(put, 124, 146, 1.2, 0.6); },
      (p) => { for (const [x, y, k] of [[49, 72, 0.5], [38, 84, 0.6], [66, 95, 0.8], [87, 105, 1]]) { glow(p, x, y, 11 * k, 0xffd870, 0.2); p.ball(x, y, 1.8 * k, 2.2 * k, 0xfff0a8, 0, INK); } }) },
    dunas: { fx: 'arena', draw: () => stage((p) => { sky(p, [0x6c98b4, 0x9cb0ac, 0xd4c094, 0xf4cc84, 0xfcc074], 110); p.ball(36, 34, 13, 13, 0xfff0c0, 0); hill(p, 86, 9, 0.03, 1, 0xdca860, 0xf4cc88); const door = (x, y, k) => { p.shape(x - 12 * k, y - 22 * k, x + 12 * k, y + 8, (a, b) => (b > y - 11 * k ? Math.abs(a - x) < 11 * k : Math.hypot(a - x, b - y + 11 * k) < 11 * k), 0xa08468, INK); p.shape(x - 9 * k, y - 19 * k, x + 9 * k, y + 8, (a, b) => (b > y - 11 * k ? Math.abs(a - x) < 8 * k : Math.hypot(a - x, b - y + 11 * k) < 8 * k), (a) => (Math.floor((a - x + 40) / (4 * k)) % 2 ? 0x7c5840 : 0x8c6648), INK); for (const q of [-13, -6]) { stroke(p, x - 10 * k, y + q * k - 1, x + 10 * k, y + q * k + 1, INK, 3.5 * k); stroke(p, x - 10 * k, y + q * k - 1, x + 10 * k, y + q * k + 1, 0xb48c64, 2.4 * k); } }; door(104, 92, 0.8); hill(p, 104, 8, 0.035, 4, 0xcc9450, 0xecb870); door(150, 118, 1.5); hill(p, 126, 5, 0.04, 2, 0xb47c40, 0xdca45c); },
      (put) => bot(put, 58, 138, 2, 0.5, ['piedra'])) },
    plano: { draw: () => stage((p) => { table(p, 0xb48454, 0xa47448, 0xc49464); paper(p, 16, 14, 148, 118, 0x2c68a4); for (let x = 22; x < 162; x += 8) p.rect(x, 16, 0.5, 114, 0x4c88c0, 0.6); for (let y = 20; y < 130; y += 8) p.rect(18, y, 144, 0.5, 0x4c88c0, 0.6); const w = 0xe8f4ff; for (const x of [30, 66, 102, 138]) { stroke(p, x, 44, x, 96, w); ring(p, x, 42, 1.6, w); }
        for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { const x0 = 30 + i * 36, y0 = 46 + k * 18, q = [0xff8a7c, 0xffd24d, 0x74d8a0, 0xff94c0, 0x8cc8ff, 0xffb060][i + k * 3]; p.draw(x0, y0, x0 + 36, y0 + 16, (a, b) => { const u = (a - x0) / 36, h = y0 + 7 * Math.sin(u * 3.14159); return u > 0.02 && u < 0.98 && b > h && b < h + 7 + 2 * Math.cos(u * 25); }, q); stroke(p, x0, y0, x0 + 18, y0 + 7, w, 0.7); stroke(p, x0 + 18, y0 + 7, x0 + 36, y0, w, 0.7); } p.rect(22, 96, 136, 1, w); for (const [x, q] of [[48, 0xffffff], [74, 0xffe8a0], [96, 0xffffff], [122, 0xffe8a0]]) doll(p, x, 95, q); lines(p, 30, 110, 96, 2, 8, 0xe8f4ff); }) },
    hoguera: { fx: 'chispa', draw: (f, c) => stage((p) => { sky(p, DUSK); stars(p, 30, 14, 50); hill(p, 96, 6, 0.04, 1, 0x7c4464, 0xa45c70); hill(p, 116, 3, 0.05, 3, 0x5c3454, 0x8c4c60); glow(p, 90, 118, 64, 0xffb050, 0.13); },
      (put) => { bot(put, 38, 136, 1.7, 0.6, ['piedra']); ppl(put, 74, 124, 1.4, c[1]); ppl(put, 112, 124, 1.4, c[2], true); ppl(put, 142, 137, 1.7, c[3]); ppl(put, 166, 132, 1.5, c[4]); },
      (p) => { for (const [a, b] of [[78, 100], [100, 79]]) { stroke(p, a, 139, b, 133, 0x3c2428, 4); stroke(p, a, 139, b, 133, 0x8c5838, 2.5); } for (const [w, h, q] of [[9, 26, 0xf07038], [6, 18, 0xffb040], [3, 10, 0xfff0a0]]) p.draw(78, 100, 102, 136, (a, b) => { const v = (135 - b) / h; return v > 0 && v < 1 && Math.abs(a - 89 - Math.sin(b * 0.4) * 1.5) < w * Math.sqrt(1 - v) * (0.55 + v); }, q); }) },
    carta: { draw: (f) => letter([0xb48454, 0xa47448, 0xc49464], f, 0) },
    cartadibujo: { draw: (f) => letter([0xb48454, 0xa47448, 0xc49464], f, 0, true) },
    refugio: { fx: 'nieve', draw: () => stage((p) => { sky(p, [0x3c5c94, 0x5c80b0, 0x88a4c8, 0xb4c4dc, 0xd8dcec], 110); for (const [x, h, w] of [[20, 62, 46], [150, 72, 54], [88, 88, 76]]) p.draw(x - w, 110 - h, x + w, 120, (a, b) => b > 112 - h + (Math.abs(a - x) * h) / w, (a, b) => (b < 112 - h * 0.62 + Math.sin(a) * 2 ? 0xffffff : a < x ? 0x94b4d4 : 0x6c90bc)); p.shape(58, 56, 118, 122, (a, b) => b < 122 && (b > 84 ? Math.abs(a - 88) < 28 : Math.hypot(a - 88, b - 84) < 28), 0x50688c, INK); p.draw(58, 56, 118, 122, (a, b) => b < 122 && (b > 84 ? Math.abs(a - 88) < 22 : Math.hypot(a - 88, b - 84) < 22), 0x243454); p.rect(87.5, 62, 1, 60, 0x50688c); for (const y of [84, 92, 100, 108]) for (const s of [-1, 1]) p.rect(88 + s * 12 - 5, y, 10, 3, 0xffc870, 0.9); glow(p, 88, 92, 34, 0xffc870, 0.13); hill(p, 120, 2, 0.06, 1, 0xe4ecf8, 0xffffff); hill(p, 136, 2, 0.05, 3, 0xc8d4ec, 0xf4f8ff); for (const x of [62, 74, 97, 110]) p.draw(x - 3, 56, x + 3, 82, (a, b) => b > 62 && Math.abs(a - x) < 2.2 * (1 - (b - 62) / 16), 0xe4f4ff); },
      (put) => bot(put, 130, 140, 1.8, 0.7, ALL.slice(0, 2))) },
    cuento: { fx: 'chispa', draw: (f, c) => stage((p) => { p.draw(0, 0, W, H, N, (x, y) => { const v = Math.sin(x * 0.09 + Math.sin(y * 0.07) * 2) + Math.sin(y * 0.11 - x * 0.05); return v > 1 ? 0x3c6494 : v > -0.3 ? 0x30547f : 0x28466e; }); for (const [x, h, w] of [[10, 34, 7], [30, 22, 5], [52, 40, 7], [128, 30, 6], [150, 44, 8], [170, 26, 6]]) p.draw(x - w, 0, x + w, h, (a, b) => Math.abs(a - x) < w * (1 - b / h), (a) => (a < x ? 0xc8ecfc : 0x8cc0e0)); glow(p, 92, 116, 66, 0xffb050, 0.13); hill(p, 120, 2, 0.06, 1, 0x7ca4cc, 0xc4e0f4);
        for (const [x, y, rx, ry] of [[92, 30, 36, 21], [70, 36, 20, 14], [114, 36, 20, 14]]) p.ball(x, y, rx, ry, 0xf4f8ff, 0); for (const [x, y, q] of [[62, 58, 4], [56, 68, 2.5]]) p.ball(x, y, q, q, 0xf4f8ff, 0); tinbot(p, 86, 48, 0x4c5878, true, 1.25); p.ball(116, 24, 6, 6, 0xffd24d, 0); p.ball(119, 22, 5, 5, 0xf4f8ff, 0); for (const [x, y] of [[104, 16], [108, 38], [66, 28]]) { p.rect(x, y - 1.5, 1, 4, 0xf0a83c); p.rect(x - 1.5, y, 4, 1, 0xf0a83c); } },
      (put) => { ppl(put, 48, 130, 1.7, c[3], true); ppl(put, 20, 138, 1.4, c[1]); ppl(put, 76, 142, 1.1, c[2]); ppl(put, 112, 143, 1, c[5], false, true); ppl(put, 164, 136, 1.4, c[4], false, true); bot(put, 138, 138, 1.5, 0.75, ALL.slice(0, 2)); },
      (p) => { p.plate(88, 122, 14, 14, 0x50586c, 0, INK, 2); p.plate(90.5, 126, 9, 7, 0xffa040, 0, INK, 1); p.rect(93, 128, 3, 4, 0xfff0a0); }) },
    radio: { fx: 'nieve', draw: () => stage((p) => { sky(p, [0x143848, 0x1c4c5c, 0x286470, 0x3c8084, 0x60a094, 0x94c0a4]); stars(p, 40, 11, 70); for (const r of [16, 27, 38, 49]) p.draw(0, 0, W, 90, (a, b) => Math.abs(Math.hypot(a - 124, b - 46) - r) < 0.9 && a > 124 + (46 - b) * 0.2 && b < 50, 0xd8fce4, 0.85); broken(p, 116, 0x285460, 4, 8, 30); hill(p, 118, 2, 0.05, 0, 0xb4ccdc, 0xf0f8ff); hill(p, 136, 2, 0.06, 2, 0x94b4cc, 0xdcecf8);
        stroke(p, 104, 122, 116, 60, INK, 3.5); stroke(p, 128, 122, 117, 60, INK, 3.5); stroke(p, 104, 122, 116, 60, 0x9cb0bc, 2); stroke(p, 128, 122, 117, 60, 0x7c90a0, 2); for (const y of [76, 92, 108]) stroke(p, 113 - (y - 70) * 0.18, y, 119 + (y - 70) * 0.18, y, 0x9cb0bc, 1.5); p.shape(96, 30, 130, 66, (a, b) => { const u = (a - 114) * 0.8 - (b - 50) * 0.6, v = (a - 114) * 0.6 + (b - 50) * 0.8; return Math.abs(v) < 15 && u < 5 - v * v * 0.05 && u > -5 + v * v * 0.005 - 3; }, 0xd8e4e8, INK); stroke(p, 117, 49, 125, 44, INK, 1.5); p.ball(125, 44, 2, 2, 0xff5a4d, 0, INK); },
      (put) => bot(put, 54, 138, 2.2, 0.7, ALL.slice(0, 2))) },
    respuesta: { fx: 'nieve', draw: (f) => letter([0x6c7ca0, 0x5c6c94, 0x7c8cb0], f, 1) },
    playa: { fx: 'ola', draw: (f, c) => stage((p) => { sky(p, [0x5c9cd0, 0x84b8dc, 0xb0d4e4, 0xdcecec], 80); p.draw(0, 66, W, 104, N, (x, y) => (Math.sin(y * 1.9 + Math.sin(x * 0.11) * 2) > 0.8 ? 0xb4e0e8 : y < 80 ? 0x3c84b0 : 0x58a8c4)); boat(p, 34, 76, 0.9, 0xc8604c); boat(p, 76, 72, 0.6, 0x4c8c6c); boat(p, 152, 74, 0.8, 0x5c6cb0); hill(p, 100, 2, 0.06, 1, 0xe0c898, 0xffffff); hill(p, 122, 3, 0.04, 2, 0xd0b480, 0xe8d4a8); sign(p, 70, 96, 50, 24); },
      (put, x) => { say(x, ['HAY SITIO', 'NO MUERDO'], 70, 77); bot(put, 146, 141, 1.7, 0.85, ALL.slice(0, 3)); }) },
    botella: { draw: () => stage((p) => { sand(p); bottle(p); paper(p, 62, 30, 108, 88, 0xfffcf0); stroke(p, 68, 104, 164, 102, 0x3c8cd8, 1.5); tinbot(p, 86, 102, 0x3c4458, false, 1.5); boatLine(p, 138, 101, 1.1, 0xa8603c); p.draw(150, 34, 166, 46, (a, b) => Math.hypot(a - 161, b - 39) < 4.5, 0xffd24d); },
      (put, x) => R.drawText(x, '?', 114, 48, '#d8504c', 'center', 5, null)) },
    barcaalas: { draw: () => stage((p) => { sand(p); paper(p, 74, 14, 98, 82, 0xfffcf0); boatLine(p, 123, 76, 1.5, 0x3c6cb0, true); stroke(p, 82, 84, 164, 84, 0x3c8cd8, 1); },
      (put) => bot(put, 40, 138, 2, 0.9, ALL.slice(0, 3)), (p) => { stroke(p, 64, 112, 88, 96, INK, 3); stroke(p, 64, 112, 88, 96, 0xf0b440, 2); p.rect(87, 94, 3, 3, INK); }) },
    barcas: { fx: 'estrella', draw: () => stage((p) => { sky(p, [0x101838, 0x182448, 0x243460, 0x3c4878, 0x685c8c, 0xa87490], 112); stars(p, 60, 17, 84); p.draw(0, 100, W, H, N, (x, y) => (Math.sin(y * 1.7 + Math.sin(x * 0.1) * 2) > 0.85 ? 0x50749c : 0x243c68)); boat(p, 14, 104, 0.35, 0x8c5494, true); boat(p, 32, 107, 0.45, 0x4c8c6c, true); boat(p, 54, 112, 0.6, 0x5c6cb0, true); boat(p, 82, 120, 0.85, 0xc89048, true); },
      (put) => { bld(put, 'faro', 156, 122, 2, 1, 'ok', 1); bot(put, 128, 134, 1.3, 0.9, ALL.slice(0, 3)); }, (p) => { hill(p, 132, 3, 0.04, 2.5, 0x2c3450, 0x4c5878); p.draw(0, 126, 104, H, (a, b) => b > 128 + 0.16 * a * (a > 60 ? 1 : 0.2), (x, y) => (Math.sin(y * 1.7 + Math.sin(x * 0.1) * 2) > 0.85 ? 0x50749c : 0x243c68)); boat(p, 48, 141, 1.5, 0xc8604c, true, true); }) },
    alas: { fx: 'estrella', draw: (f, c) => stage((p) => { sky(p, [0x101838, 0x182448, 0x243460, 0x3c4878, 0x685c8c, 0xa87490], 100); stars(p, 60, 11, 76); p.draw(0, 90, W, H, N, (x, y) => (Math.sin(y * 1.7 + Math.sin(x * 0.1) * 2) > 0.85 ? 0x50749c : 0x243c68)); boat(p, 20, 97, 0.5, 0x8c5494, true); boat(p, 156, 100, 0.6, 0x4c8c6c, true); },
      (put) => { ppl(put, 62, 110, 1.5, c[1], true); ppl(put, 122, 110, 1.3, c[2], false, true); },
      (p) => { p.rect(89, 22, 3, 80, 0x8c6444); p.shape(92, 24, 140, 82, (a, b) => a > 93 && b < 80 && a - 92 < (b - 25) * 0.8, 0xf8ecd4, INK); p.shape(24, 98, 158, 138, (a, b) => b > 101 && b < 136 && Math.abs(a - 91) < 64 - (b - 101) * 0.75, (a, b) => (b < 105 ? 0xf0a080 : Math.floor(b / 7) % 2 ? 0xb85440 : 0xc8604c), INK);
        for (const q of [-1, 1]) for (const [a, b, w] of [[46, -11, 3.5], [40, -4, 3.5], [32, 2.5, 3]]) { stroke(p, 91 + q * 8, 124, 91 + q * a, 119 + b, INK, w + 1.5); stroke(p, 91 + q * 8, 124, 91 + q * a, 119 + b, 0xfff0a0, w); } p.ball(91, 124, 5, 5, 0xffd24d, 0, INK);
        glow(p, 40, 88, 24, 0xffd870, 0.2); p.rect(39, 84, 1.5, 18, INK); p.ball(40, 88, 4, 5, 0xfff0a8, 0, INK); p.draw(0, 128, W, H, (a, b) => b > 131 + 2 * Math.sin(a * 0.12), (x, y) => (y < 133 + 2 * Math.sin(x * 0.12) && Math.abs(x - 91) < 62 ? 0xd4e8f8 : Math.sin(y * 1.7 + Math.sin(x * 0.1) * 2) > 0.85 ? 0x50749c : 0x243c68)); }) },
    viaje: { draw: (f, c) => stage((p) => { sky(p, DAWN, 110); towers(p, 100, 0xb4b4cc, 4, 10, 40, 0xfff0c0); p.rect(0, 100, W, 50, 0xc8b8a0); p.rect(0, 100, W, 1.5, 0xe8dcc4); p.rect(0, 120, W, 0.5, 0xa89880); },
      (put) => { [[14, 116], [34, 114], [54, 116], [124, 115], [146, 114], [166, 116]].forEach(([x, y], i) => ppl(put, x, y, 1.3, c[(i + 2) % 8], i % 3 === 1)); [[24, 132], [46, 134], [136, 133], [160, 133]].forEach(([x, y], i) => ppl(put, x, y, 1.6, c[i + 1], i % 2 === 0)); bot(put, 88, 142, 2, 0.95, ALL); },
      (p) => { for (const [x, y, q] of [[58, 138, 0xa8603c], [118, 139, 0x4c7ca0]]) { p.plate(x, y, 12, 9, q, 0, INK, 1); p.rect(x + 4, y - 2, 4, 2, INK); p.rect(x, y + 3.5, 12, 1, 0xffe0a0); } }) },
    capital: { fx: 'chispa', draw: () => stage((p) => { sky(p, [0x1c1c44, 0x302858, 0x54386c, 0x8c4c7c, 0xd06c7c], 120); stars(p, 26, 2, 40); clones(p, 128, 0x4c4070, 4, 15, 7, 74, 0xa890d0); clones(p, 136, 0x2c2850, -7, 19, 9, 50, 0x5ce8f4); p.rect(0, 134, W, 16, 0x1c1c3c); p.rect(0, 134, W, 1, 0x5ce8f4); },
      (put) => { [[32, 42], [90, 42], [148, 42]].forEach(([x, y]) => put(R.sentrySprite(false), x, y, 1.4)); bot(put, 90, 146, 1.5, 1, ALL); }) },
    paso: { fx: 'chispa', draw: (f) => gate(f, false) }, pasad: { fx: 'chispa', draw: (f) => gate(f, true) },
    aceras: { draw: (f, c) => stage((p) => { sky(p, [0x8c9ccc, 0xa8b0d4, 0xc8c8dc, 0xe8dce0], 90); clones(p, 84, 0x8c94b8, -4, 16, 8, 56, 0xd8e0f4); p.rect(0, 84, W, 66, 0x586078); for (const [y, h] of [[84, 16], [126, 24]]) { p.rect(0, y, W, h, 0xc4bcc8); p.rect(0, y + (y < 100 ? h - 2 : 0), W, 2, 0x8c8498); } for (let x = 8; x < W; x += 30) p.rect(x, 112, 16, 2, 0xe8ecf4); },
      (put) => { [18, 46, 74, 102, 130, 158].forEach((x) => neighbour(put, x, 97, 2.5)); ppl(put, 28, 142, 1.6, c[1], true); ppl(put, 62, 144, 1.6, c[4]); ppl(put, 112, 142, 1.6, f); ppl(put, 146, 144, 1.6, c[2], true); },
      (p) => { for (const x of [26, 54, 82, 110, 138, 166]) { p.plate(x, 84, 5, 6, 0xfffcf0, 0, INK, 0.5); p.rect(x + 1, 86, 3, 0.5, 0x6c7488); p.rect(x + 1, 87.5, 2, 0.5, 0x6c7488); } for (const [x, y, q] of [[78, 131, 0xff8a7c], [86, 127, 0xffd24d], [94, 131, 0x74d8a0]]) p.ball(x, y, 3.4, 3.4, q, 0, INK); }) },
    pincel: { draw: (f) => stage((p) => { sky(p, [0x8c9ccc, 0xa8b0d4, 0xc8c8dc, 0xe8dce0], 110); p.rect(0, 122, W, 28, 0xc4bcc8); p.rect(0, 122, W, 1.5, 0xe8e4ec); wall(p, 12, 12, 156, 112, 0xece8f0); p.draw(20, 18, 160, 70, (a, b) => { const d = Math.hypot(a - 60, b - 74); return a < 104 && d > 30 && d < 52 && b < 70; }, (a, b) => [0x9c7ce0, 0x5c9cf0, 0x70d488, 0xffe068, 0xff8a7c][Math.min(4, Math.floor((Math.hypot(a - 60, b - 74) - 30) / 4.5))]); },
      (put) => { ppl(put, 62, 143, 2.4, f); neighbour(put, 122, 143, 5.2, true); },
      (p) => { stroke(p, 80, 106, 102, 98, INK, 4); stroke(p, 80, 106, 102, 98, 0xb07c4c, 2.5); p.plate(101, 94.5, 8, 5, 0xff8a7c, 0, INK, 1); p.plate(20, 133, 11, 11, 0x9cb0c4, 0, INK, 1); p.rect(21, 133, 9, 3, 0xff8a7c); }) },
    cuatro: { draw: (f, c) => stage((p) => {
        const Q = (x0, y0, on, col) => p.draw(x0, y0, x0 + 88, y0 + 73, (a, b) => a >= x0 && a < x0 + 88 && b >= y0 && b < y0 + 73 && on(a - x0, b - y0), (a, b) => (typeof col === 'function' ? col(a - x0, b - y0) : col)), all = () => true, band = (l, h) => (a, b) => l[Math.max(0, Math.min(l.length - 1, Math.floor(((b + 1.5 * Math.sin(a / 9)) / h) * l.length)))];
        p.rect(0, 0, W, H, 0xfff6dc); Q(1, 1, all, band(DAY, 60)); Q(1, 1, (a, b) => b > 54 + 2 * Math.sin(a * 0.1), 0x6cc074); Q(91, 1, all, band([0x6c98b4, 0xd4c094, 0xfcc888], 60)); Q(91, 1, (a, b) => b > 54 + 3 * Math.sin(a * 0.08), 0xdca45c); Q(1, 76, all, band([0x3c5c94, 0x5c80b0, 0x94b0d4], 60)); Q(1, 76, (a, b) => b > 54 + 2 * Math.sin(a * 0.09), 0xf0f6ff); Q(91, 76, all, band([0x7cb8e4, 0xb4dcf0, 0xe4f0f0], 50)); Q(91, 76, (a, b) => b > 44, (a, b) => (Math.sin(b * 1.9 + Math.sin(a * 0.15) * 2) > 0.8 ? 0xb4e0e8 : 0x4c98c0));
        for (const [x, y, q] of [[56, 20, 0], [68, 12, 1], [78, 22, 0]]) { p.ball(x, y, 2.4, 2, INK, 0); stroke(p, x + 2, y, x + 2, y - 9, INK); if (q) { p.ball(x + 7, y - 1, 2.4, 2, INK, 0); stroke(p, x + 9, y - 1, x + 9, y - 10, INK); } stroke(p, x + 2, y - 9, x + (q ? 9 : 5), y - (q ? 10 : 6), INK, 1.5); }
        for (let i = 0; i < 4; i++) { const x0 = 94 + i * 21; p.draw(x0, 6, x0 + 21, 24, (a, b) => { const h = 8 + 6 * Math.sin(((a - x0) / 21) * 3.1416); return b > h && b < h + 7; }, [0xff8a7c, 0xffd24d, 0x74d8a0, 0xff94c0][i]); }
        for (let i = 0; i < 26; i++) p.rect((i * 37) % 86 + 2, 78 + ((i * 23) % 50), 1, 1, 0xffffff); },
      (put) => { bld(put, 'vivienda', 26, 66, 1.35); ppl(put, 60, 68, 1.2, c[1], true); ppl(put, 76, 70, 1.1, c[2]); bld(put, 'cupula', 118, 68, 1.3); ppl(put, 152, 69, 1.2, c[3]); ppl(put, 168, 70, 1.1, c[4], true); bld(put, 'estufa', 60, 142, 1.3); ppl(put, 20, 144, 1.2, c[5], true); ppl(put, 36, 145, 1, c[6], false, true); bld(put, 'faro', 166, 138, 1.3); },
      (p) => { boat(p, 122, 140, 1.15, 0xc8604c); for (const q of [-1, 1]) for (const [a, b] of [[22, -15], [20, -9], [17, -4]]) { stroke(p, 122 + q * 13, 136, 122 + q * a, 136 + b, INK, 3); stroke(p, 122 + q * 13, 136, 122 + q * a, 136 + b, 0xfff0a0, 1.8); } p.rect(89, 0, 2, H, 0xfff6dc); p.rect(0, 74, W, 2, 0xfff6dc); }) },
    paz: { fx: 'confeti', draw: (f, c) => stage((p) => { sky(p, [0x5c8cd4, 0x84ace0, 0xb4cce8, 0xe4e4e4, 0xfce4bc], 100); clones(p, 96, 0xa4acd0, -4, 16, 8, 50, 0xe8ecf8); for (let i = 0; i < 6; i++) { const x0 = i * 30; p.draw(x0, 4, x0 + 30, 26, (a, b) => { const h = 6 + 9 * Math.sin(((a - x0) / 30) * 3.1416); return b > h && b < h + 6; }, [0xff8a7c, 0xffd24d, 0x74d8a0, 0xff94c0, 0x8cc8ff, 0xffb060][i]); } p.rect(0, 96, W, 54, 0xc8bcb4); p.rect(0, 96, W, 1.5, 0xe8dcd0); },
      (put) => { [[12, 112], [34, 109], [56, 108]].forEach(([x, y], i) => ppl(put, x, y, 1.25, c[i + 2], i === 1)); [[122, 108], [144, 109], [166, 112]].forEach(([x, y]) => neighbour(put, x, y, 3)); put(R.sentrySprite(true), 90, 54, 1); ppl(put, 54, 138, 2, f); ppl(put, 20, 142, 1.7, c[1], true); bot(put, 128, 140, 2, 1, ALL); neighbour(put, 166, 142, 3.6); },
      (p) => { p.plate(66, 120, 38, 5, 0xa87850, 0, INK, 1); for (const x of [70, 97]) p.plate(x, 125, 3.5, 20, 0x8c6040, 0, INK, 0.5); p.plate(74, 112, 20, 10, 0xfffcf0, 0, INK, 0.5); p.rect(77, 115, 13, 0.5, 0x6c7488); p.rect(77, 117.5, 9, 0.5, 0x6c7488); stroke(p, 90, 118, 97, 109, 0x3c6cb0, 1.5); }) },
    tratado: { fx: 'confeti', draw: () => stage((p) => { table(p, 0xb48454, 0xa47448, 0xc49464); paper(p, 30, 8, 120, 132, 0xfffcf0); lines(p, 42, 36, 90, 7, 5, 0x4c5878); for (const [x, y, w] of [[62, 50, 22], [92, 64, 26], [46, 71, 18]]) { stroke(p, x, y - 2, x + w, y + 2, 0xd8504c, 1.5); stroke(p, x, y + 2, x + w, y - 2, 0xd8504c, 1.5); } p.ball(138, 20, 6, 6, 0xffd24d, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; stroke(p, 138 + Math.cos(a) * 8, 20 + Math.sin(a) * 8, 138 + Math.cos(a) * 11, 20 + Math.sin(a) * 11, 0xf8b83c, 1.2); }
        const h = 0xff78ac; p.ball(64, 118, 7, 7, h, 0); for (const [a, b] of [[-7, -7], [-3, -11], [2, -11.5], [6.5, -8]]) stroke(p, 64 + a * 0.6, 118 + b * 0.5, 64 + a, 118 + b, h, 3); stroke(p, 69, 120, 74, 115, h, 3); const g = 0x3c8cd8; p.plate(104, 113, 13, 12, g, 0, undefined, 2); for (const q of [-1, 1]) { stroke(p, 110.5 + q * 5, 114, 110.5 + q * 8, 106, g, 3.5); stroke(p, 110.5 + q * 8, 106, 110.5 + q * 3, 102, g, 3); } },
      (put, x) => R.drawText(x, 'PAZ', 84, 17, '#2a3142', 'center', 3, null)) },
    cubos: { fx: 'roca', draw: (f, c) => stage((p) => { sky(p, DAY, 110); p.draw(0, 0, W, 96, (x, y) => { const d = Math.hypot(x - 90, y - 104); return d > 66 && d < 86; }, (x, y) => [0x9c7ce0, 0x5c9cf0, 0x70d488, 0xffe068, 0xff8a7c][Math.min(4, Math.floor((Math.hypot(x - 90, y - 104) - 66) / 4))], 0.6); hill(p, 108, 4, 0.04, 1, 0x74c470, 0xb4e48c); hill(p, 132, 2, 0.06, 2, 0x4ca45c, 0x84cc70); rock(p, 52, 50, 5, 0xc88a48, 22); rock(p, 128, 42, 4, 0x70c8e4, 18); rock(p, 96, 24, 3, 0xc88a48, 14); },
      (put) => { bld(put, 'vivienda', 20, 118, 1.3); bld(put, 'mixta', 160, 120, 1.4); ppl(put, 46, 138, 1.7, c[1], true); ppl(put, 126, 138, 1.7, c[2], true); put(R.personSprite('maquina', 0), 154, 142, 3); bot(put, 86, 142, 1.8, 1, ALL); },
      (p) => { for (const [x, y] of [[54.5, 97], [134.5, 97]]) { p.shape(x - 7, y - 8, x + 7, y + 6, (a, b) => b > y - 6 && b < y + 5 && Math.abs(a - x) < 6 - (b - y + 6) * 0.17, (a) => (a < x - 2 ? 0xe4f0f8 : 0x9cb4cc), INK); p.rect(x - 5, y - 6, 10, 1.5, 0x50688c); } }) },
    pared: { fx: 'estrella', draw: () => blank(0, (put) => bot(put, 38, 143, 2, 1, ALL)) },
    pintada: { fx: 'estrella', draw: () => blank(1, (put) => bot(put, 38, 143, 2, 1, ALL)) },
    pintadas: { draw: (f) => blank(2, (put) => { bot(put, 34, 143, 1.9, 1, ALL); ppl(put, 156, 143, 1.9, f); }) },
  };
  const table = (p, c0, c1, c2) => p.draw(0, 0, W, H, N, (x, y) => { const j = Math.floor(y / 25); return y % 25 < 0.7 ? mix(c1, INK, 0.4) : Math.sin(x * 0.07 + j * 9 + Math.sin(y * 0.5) * 0.7) > 0.86 ? c1 : j % 2 ? c0 : c2; });
  const sand = (p) => { p.draw(0, 0, W, H, N, (x, y) => (Math.sin(x * 0.9 + y * 2.1) + Math.sin(y * 1.1 - x * 0.5) > 1.7 ? 0xc8ac78 : 0xe0c898)); p.draw(0, 0, W, 30, (x, y) => y < 18 + 4 * Math.sin(x * 0.07), (x, y) => (y > 14 + 4 * Math.sin(x * 0.07) ? 0xffffff : 0x58a8bc)); };
  const bottle = (p) => { p.ball(33, 127, 24, 5, 0xb49860, 0); p.shape(8, 104, 60, 128, (a, b) => { const q = Math.abs(b - 116); return a > 9 && (a < 42 ? q < 9 : a < 47 ? q < 9 - (a - 42) * 1.1 : a < 56 && q < 3.5); }, (a, b) => (b < 111 ? 0xc8f4dc : 0x7cc8a4), INK); p.plate(55, 113, 6, 6, 0xb07c4c, 0, INK, 0.5); };
  // una carta encima de una mesa, con el retrato de quien escribe. back: por detrás, con el dibujo del robot
  function letter([c0, c1, c2], f, cold, back) {
    return stage((p) => { table(p, c0, c1, c2); paper(p, 18, 18, 104, 112); if (back) { tinbot(p, 62, 104, 0x3c6cb0, true, 2.5); p.rect(48, 50, 28, 3, 0x8c5494); p.rect(53, 34, 18, 17, 0x8c5494); p.rect(53, 46, 18, 3, 0xffd24d); lines(p, 30, 116, 74, 2, 6); } else lines(p, 26, 30, 88, cold ? 3 : 9, cold ? 8 : 3); if (cold) lines(p, 26, 70, 88, 5, 18); paper(p, 112, 66, 54, 62, 0xffffff); p.rect(117, 71, 44, 42, cold ? 0x9cc4e4 : 0xa8e0fc); p.draw(117, 71, 161, 113, (a, b) => b > 101, 0x6cc074); stroke(p, 124, 119, 152, 118, 0x6c7488); },
      (put, x) => { x.save(); x.beginPath(); x.rect(117, 71, 44, 42); x.clip(); ppl(put, 139, 124, 1.7, f); x.restore(); },
      (p) => { p.ball(139, 67, 2.5, 2.5, 0xd85c50, 0, INK); if (cold) { p.ball(150, 30, 13, 13, 0xe8eef8, 0, INK); p.ball(150, 30, 10, 10, 0x7c4c34, 0); glow(p, 150, 30, 6, 0xc08c64, 0.3); p.shape(160, 22, 172, 38, (a, b) => { const d = Math.hypot(a - 163, b - 30); return d > 3.5 && d < 6.5 && a > 162; }, 0xe8eef8, INK); } });
  }
  // la casa por la mañana, con huellas; n: y el cartel
  const prints = (n) => stage((p) => { sky(p, DAWN, 110); mount(p, 148, 104, 54, 62, 0xa89484, 0x8c7a70); cave(p, 146, 74, 0.8, 0x4c4048); hill(p, 104, 3, 0.05, 1, 0xa88c68, 0xd0b48c); hill(p, 120, 2, 0.04, 2, 0x94785c, 0xbc9c74); for (let i = 0; i < 13; i++) { const u = i / 12, x = 150 - u * 78 + 10 * Math.sin(u * 5), y = 106 + u * 32 - 10 * Math.sin(u * 3.1), k = 0.55 + u * 0.6, q = i % 2 ? 2.4 : -2.4; p.ball(x, y + q * k, 3 * k, 1.5 * k, 0x5c4638, 0); p.ball(x + 3.6 * k, y + q * k, 1.2 * k, 1 * k, 0x5c4638, 0); } if (n) sign(p, 104, 98, 46, 24); },
    (put, x) => { bld(put, 'vivienda', 42, 128, 2.3, 0.4, 'ok', 1); if (n) { say(x, ['ES PARA', 'VOSOTROS'], 104, 79); bot(put, 148, 144, 1.6, 0.25); } else bot(put, 112, 146, 1.7, 0.25); });
  // a la entrada de la Capital: cierra el paso (rojo) o lo abre (verde)
  const gate = (f, open) => stage((p) => { sky(p, [0x241c48, 0x3c2c60, 0x604078, 0x945484]); clones(p, 128, 0x30284c, 2, 15, 7, 66, 0x6c5c98); p.rect(0, 128, W, 22, 0x241c40); p.rect(0, 128, W, 1, 0x8c6cc0); glow(p, open ? 136 : 128, 66, 40, open ? 0x5cf0a0 : 0xff5040, 0.12); if (!open) p.draw(0, 60, 120, H, (a, b) => b > 66 + (118 - a) * 0.25 && b < 74 + (118 - a) * 0.62, 0xff8070, 0.14); },
    (put) => { bot(put, 28, 144, 1.8, 1, ALL); ppl(put, 72, 143, 2, f, open); put(R.sentrySprite(open), open ? 140 : 128, open ? 88 : 98, 2.4); });
  // la pared del epílogo: 0 vacía, 1 pintada de noche, 2 de día
  function blank(n, acts) {
    const day = n === 2;
    return stage((p) => { sky(p, day ? DAWN : NIGHT); if (!day) stars(p, 24, 5, 18); p.rect(0, 122, W, 28, day ? 0xb4b0c0 : 0x2c3858); p.rect(0, 122, W, 1.5, day ? 0xdcdce4 : 0x4c5c84); wall(p, 52, 18, 112, 106, day ? 0xf0e8dc : 0x9ca4c0); if (!day) glow(p, 108, 70, 50, 0xffffff, 0.07); if (n) house(p, 88, 100, true); },
      acts, (p) => { const x = day ? 74 : 76; p.plate(x, 134, 11, 11, 0x9cb0c4, 0, INK, 1); p.rect(x + 1, 134, 9, 3, 0x3c6cb0); if (n) { p.rect(x + 2, 137, 2, 4, 0x3c6cb0); stroke(p, x + 15, 143, x + 26, 141, 0x8c5838, 1.5); p.rect(x + 25, 139.5, 4, 2.5, 0x3c6cb0); } });
  }

  // ---------- en pantalla ----------
  const made = new Map();
  R.talePicture = (save, art) => {
    const city = { d: ((save.at || 'piedra') === 'piedra' ? save.city : ((save.cities || {}).piedra || {}).city) || {} }, f = tale.first(save), id = art + (city.d.face || 0);
    if (!made.has(id)) { if (made.size > 40) made.clear(); made.set(id, ART[art].draw(f.look, Array.from({ length: 8 }, (_, i) => R.folk(city, i + 1).look))); }
    return made.get(id);
  };
  // lo que se mueve encima del dibujo; t en segundos
  const FX = {
    estrella: (c, t, r) => { for (let i = 0; i < 16; i++) { const x = r() * W, y = r() * 56, k = Math.sin(t * (0.8 + r()) + i * 2); c.fillStyle = `rgba(255,255,255,${Math.max(0, k).toFixed(2)})`; c.fillRect(R.snap(x), R.snap(y), 1, 1); } },
    roca: (c, t, r) => { for (let i = 0; i < 7; i++) { const v = 30 + r() * 30, q = (r() * 220 + t * v) % 220, x = r() * 240 - 20 - q * 0.45, y = q - 20; if (y > 112) continue; for (let k = 0; k < 7; k++) { c.fillStyle = k < 2 ? '#8c5c3c' : `rgba(255,192,96,${(0.7 - k * 0.09).toFixed(2)})`; c.fillRect(R.snap(x + k * 1.1), R.snap(y - k * 2.2), k < 2 ? 2 : 1, 2); } } },
    arena: (c, t, r) => { for (let i = 0; i < 26; i++) { const x = (r() * 220 + t * (50 + r() * 50)) % 220 - 20, y = 30 + r() * 116; c.fillStyle = i % 3 ? 'rgba(255,232,180,0.55)' : 'rgba(255,248,220,0.8)'; c.fillRect(R.snap(x), R.snap(y + Math.sin(t + i) * 2), 5 + r() * 9, 0.5); } },
    nieve: (c, t, r) => { c.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { const s = r() > 0.7 ? 1.5 : 1, x = r() * W + Math.sin(t * 0.8 + i) * 5, y = (r() * H + t * (8 + r() * 12)) % H; c.fillRect(R.snap(x), R.snap(y), s, s); } },
    chispa: (c, t, r) => { for (let i = 0; i < 16; i++) { const q = (r() + t * (0.12 + r() * 0.12)) % 1, x = r() * W + Math.sin(t + i) * 4; c.fillStyle = `rgba(255,${190 + (i % 3) * 25},130,${(0.9 * Math.sin(q * 3.14)).toFixed(2)})`; c.fillRect(R.snap(x), R.snap(H - q * 120), 1, 1); } },
    polvo: (c, t, r) => { for (let i = 0; i < 18; i++) { const x = (r() * 200 + t * (3 + r() * 5)) % 200 - 10, y = 20 + r() * 110 + Math.sin(t * 0.5 + i) * 4; c.fillStyle = 'rgba(255,244,212,0.5)'; c.fillRect(R.snap(x), R.snap(y), 1, 1); } },
    mar: (c, t, r) => { for (let i = 0; i < 26; i++) { const x = r() * W, y = 98 + r() * 48, k = Math.sin(t * (0.7 + r()) + i * 1.7); if (y > 110 && y < 136 && x > 20 && x < 104) continue; c.fillStyle = `rgba(255,255,255,${(0.8 * Math.max(0, k)).toFixed(2)})`; c.fillRect(R.snap(x), R.snap(y), 4, 0.5); } },
    confeti: (c, t, r) => { for (let i = 0; i < 30; i++) { const x = r() * W + Math.sin(t * 1.4 + i) * 5, y = (r() * H + t * (10 + r() * 12)) % H; c.fillStyle = ['#ffd03c', '#ff6a8c', '#5cb8ff', '#7fd85c', '#ffffff'][i % 5]; c.fillRect(R.snap(x), R.snap(y), 1.5, 1.5); } },
    ola: (c, t) => { c.fillStyle = 'rgba(255,255,255,0.8)'; for (let x = 0; x < W; x += 1) c.fillRect(x, R.snap(99 + 2 * Math.sin(x * 0.06 + 1) + 1.5 * Math.sin(t * 0.9)), 1, 1); },
  };
  R.taleDraw = (cv, save, art, t) => {
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(R.talePicture(save, art), 0, 0);
    const fx = ART[art].fx; if (fx && t >= 0) { c.setTransform(R.PX, 0, 0, R.PX, 0, 0); FX[fx](c, t, R.rng(77)); }
  };
  R.TALE_ART = Object.keys(ART);
})();
