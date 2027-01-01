// LA HISTORIA, por capítulos. Cada uno sale al cumplir una misión, al llegar a una ciudad o alrededor de un final.
// Aquí están los textos, los dibujos y las cuentas de cuál toca; las pantallas las lleva js/main.js.
// save.tale: { seen: los leídos, run: en qué lluvia salió el último, miss: los que ya habían pasado en una partida de antes }.
(function () {
  const R = (window.R = window.R || {});
  const { Px, mix } = R.art, W = 180, H = 150, INK = 0x2a3142;

  // {n}: el primer humano que llegó a la Ciudad de piedra; cada partida tiene el suyo. Los textos no dicen si es hombre o mujer.
  // on: la misión que lo abre ('': al llegar a la ciudad; 'fin': después de su final). Una misión dejada para luego también lo abre,
  // así que ningún texto da por hecho que se ha construido algo. pages: [dibujo, texto]; cada línea es un párrafo.
  // Los id se guardan en las partidas: no se cambian
  R.TALES = [
    { id: 'p-antes', at: 'piedra', on: '', title: 'Tres palabras', pages: [
      ['guerra', 'Hace mucho tiempo, las máquinas ganaron la guerra y echaron a los humanos de la Tierra.'],
      ['vacio', 'Con ellos se fueron las canciones y los dibujos. Después se fue el aire, y del cielo empezaron a caer piedras.'],
      ['despertar', 'Siglos más tarde, un robot viejo despierta entre las ruinas. No recuerda quién es. En su memoria solo quedan tres palabras:\n«Haz que vuelvan».']] },
    { id: 'p-luz', at: 'piedra', on: 'm-luz', title: 'Una luz', pages: [
      ['luz', 'El robot ha levantado una casa. Nadie se la ha pedido. No sabe para qué sirven las ventanas, pero se las ha puesto.'],
      ['nave', 'Esta noche hay una luz encendida en la Tierra. Es la primera en siglos.\nDesde muy arriba, alguien la mira.']] },
    { id: 'p-radio', at: 'piedra', on: 'm-horno', title: 'Una voz', pages: [
      ['radio', 'La radio llevaba siglos en silencio. Hoy ha sonado.\n—¿Quién hay ahí abajo?\n—Un robot. He hecho una casa. ¿Queréis volver?'],
      ['nave', 'La voz tarda en contestar.\n—La última vez que nos habló una máquina, fue para echarnos. Y ahí abajo no se puede respirar.\n—Lo arreglaré —dice el robot.']] },
    { id: 'p-llega', at: 'piedra', on: 'humano', title: 'Alguien baja', pages: [
      ['llega', 'Una nave pequeña se posa junto a las casas. Baja una persona. Se llama {n}.'],
      ['llega', '{n} mira al robot mucho rato, como quien reconoce una cara.\n—¿Nos conocemos? —pregunta el robot.\n—Me quedo —dice {n}. Y no contesta a la pregunta.']] },
    { id: 'p-mural', at: 'piedra', on: 'm-mural', title: '¿Para qué sirve?', pages: [
      ['mural', '{n} ha pintado una pared. El robot la mide, la pesa y la compara.\n—¿Para qué sirve?\n—Para nada —dice {n}—. Por eso hace falta.'],
      ['muralnoche', 'Las máquinas saben construirlo todo. En tantos siglos, ninguna había pintado una pared.\nEl robot se queda mirándola hasta que amanece.']] },
    { id: 'p-hueco', at: 'piedra', on: 'm-alloy', title: 'Falta un día', pages: [
      ['hueco', 'Al repasar su memoria, el robot encuentra un hueco. Le falta un día entero: el último de la guerra.'],
      ['hueco', 'No está roto ni oxidado. Alguien lo borró con mucho cuidado.\n—¿Tú sabes algo? —pregunta.\n{n} mira hacia el sur.\n—Allí había otra ciudad.']] },

    { id: 'd-viento', at: 'desierto', on: '', title: 'Hacia el sur', pages: [
      ['dunas', '—Ahí había jardines —le dijo {n}, con el dedo en el mapa—. Si queda algo de antes, lo tendrá el viento.'],
      ['dunas', 'Ahora solo hay arena. Pero el viento del desierto, cuando quiere, desentierra cosas.']] },
    { id: 'd-muro', at: 'desierto', on: 'cupula', title: 'El muro enterrado', pages: [
      ['muro', 'La tormenta de esta noche ha destapado un muro muy viejo. Tiene un dibujo: una plaza llena de gente.'],
      ['muro', 'En medio de la plaza hay un robot con una flor en la mano.\nTiene su misma antena.']] },
    { id: 'd-hoguera', at: 'desierto', on: 'huertos', title: 'Quien enseñó a plantar', pages: [
      ['hoguera', 'Junto al fuego cuentan una historia muy vieja: antes de la guerra, un robot enseñó a plantar a todo el pueblo.'],
      ['hoguera', '—¿Y qué fue de él? —pregunta el robot.\n—Vino la guerra —contestan. Y cambian de tema.']] },
    { id: 'd-carta', at: 'desierto', on: 'm-back', title: 'Carta de Piedra', pages: [
      ['carta', 'Ha llegado una carta de {n}:\n«Aquí todo va bien. He pintado otra pared. Ya casi no pica la garganta».'],
      ['carta', 'Por detrás hay otra frase, con la letra más pequeña:\n«Si vas al norte y encuentras los archivos, no los escuches a solas».']] },

    { id: 'h-archivo', at: 'helada', on: '', title: 'El archivo', pages: [
      ['archivo', 'Durante la guerra, las máquinas guardaron aquí todo lo que oían. En el hielo no se pierde nada.'],
      ['archivo', 'El robot no siente el frío. Aun así, va despacio.']] },
    { id: 'h-voces', at: 'helada', on: 'estufa', title: 'Las voces', pages: [
      ['voces', 'Con el calor de la ciudad se ha deshelado una puerta. Detrás hay miles de grabaciones: son humanos despidiéndose.'],
      ['voces', 'El robot las escucha todas. Tarda tres noches.\nA la cuarta sube la calefacción de las casas, aunque nadie se lo ha pedido.']] },
    { id: 'h-ficha', at: 'helada', on: 'm-drone', title: 'La que falta', pages: [
      ['ficha', 'Falta una grabación: la del último día. En su sitio hay una ficha con el número de quien se la llevó.'],
      ['ficha', 'El robot lee el número dos veces.\nEs el suyo.']] },
    { id: 'h-respuesta', at: 'helada', on: 'm-work1', title: 'Dos días de espera', pages: [
      ['respuesta', 'El robot escribe a {n}: «¿Qué hice yo en la guerra?».\nLa respuesta tarda dos días.'],
      ['respuesta', '«Eso tienes que encontrarlo tú. Cuando lo sepas, cuéntamelo. Yo sigo aquí».']] },

    { id: 'c-playa', at: 'costa', on: '', title: 'La playa de las naves', pages: [
      ['playa', 'De esta playa salieron las naves. Desde entonces, nadie ha querido vivir aquí.'],
      ['playa', 'Las rocas siguen negras del despegue. Entre ellas queda un cartel, escrito por una máquina:\n«Por aquí. Con calma».']] },
    { id: 'c-botella', at: 'costa', on: 'muelle', title: 'El dibujo de la botella', pages: [
      ['botella', 'El mar ha traído una botella. Dentro hay un dibujo infantil: unas naves, gente llorando y un robot en la orilla.'],
      ['botella', 'Debajo pone: «El robot decía adiós con la mano. Creo que no quería».']] },
    { id: 'c-filas', at: 'costa', on: 'faro', title: 'La lluvia va en fila', pages: [
      ['filas', 'Desde lo alto de la costa se ve la lluvia entera, y el robot se fija en algo que nunca había visto.'],
      ['filas', 'Las piedras no caen de cualquier manera: van en fila. Alguien las lanza.\nY las lanza desde la Capital.']] },
    { id: 'c-viaje', at: 'costa', on: 'm-trains', title: 'No hace falta', pages: [
      ['viaje', 'El robot prepara el viaje a la Capital sin decírselo a nadie. A la hora de salir, hay una multitud esperando.'],
      ['viaje', '—No hace falta que vengáis.\n—Ya lo sabemos —contestan. Y van con él.']] },

    { id: 'k-capital', at: 'capital', on: '', title: 'La ciudad que ganó', pages: [
      ['capital', 'La Capital sigue encendida. Aquí las máquinas ganaron la guerra, y desde entonces no han sabido qué hacer.'],
      ['capital', 'Sobre los tejados, los centinelas siguen lanzando piedras.\nNadie les ha dicho que ya terminó.']] },
    { id: 'k-orden', at: 'capital', on: 'amigo', title: 'La última orden', pages: [
      ['orden', 'Uno de los centinelas baja y enseña la orden que lleva siglos cumpliendo:\n«Lanzad piedras al cielo hasta nueva orden».'],
      ['orden', '—¿Quién la firmó? —pregunta el robot.\nEl centinela se cuadra.\n—Usted.']] },
    { id: 'k-dia', at: 'capital', on: 'm-mixta', title: 'El día que faltaba', pages: [
      ['adios', 'Y entonces se acuerda. Las máquinas iban a acabar con todos los humanos. Él los subió a las naves y les dijo que sería poco tiempo.'],
      ['suben', 'Mandó llenar el cielo de piedras para que nadie pudiera seguirlos. Funcionó.\nPero todo lo que sube, baja.'],
      ['apagarse', 'La Tierra se quedó en silencio, y no lo pudo soportar. Borró aquel día y se dejó tres palabras para cuando despertara:\n«Haz que vuelvan».']] },
    { id: 'k-todos', at: 'capital', on: 'm-works', title: 'Lo que dijo {n}', pages: [
      ['todos', 'El robot reúne a todos y lo cuenta. Cuando termina, nadie dice nada.'],
      ['todos', '{n} se levanta.\n—Te reconocí el primer día. En mi casa guardaban tu foto.\n—¿Y por qué te quedaste?'],
      ['luz', '—Porque habías encendido una luz.']] },
    { id: 'k-basta', at: 'capital', on: 'paz', title: 'Nueva orden', pages: [
      ['basta', 'El robot sube al tejado más alto y da la orden que faltaba:\n«Ya está. Descansad».'],
      ['cubos', 'Todavía caerán piedras: hay siglos de piedras ahí arriba.\nPero ahora, cuando caen, hay gente esperándolas con un cubo.']] },
    { id: 'k-pared', at: 'capital', on: 'fin', title: 'La pared', pages: [
      ['pared', 'Esa noche, el robot encuentra una pared vacía y un bote de pintura que alguien ha dejado allí, como sin querer.'],
      ['pintada', 'No sabe dibujar. Le sale una casa torcida, con dos ventanas. En una ha puesto una luz.'],
      ['pintadas', 'Por la mañana la ve {n}.\n—¿Y esto para qué sirve?\n—Para nada —dice el robot.']] },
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
    fix(save) {
      const ids = R.TALES.map((t) => t.id), ok = (l) => (Array.isArray(l) ? ids.filter((id) => l.includes(id)) : []), d = save.tale;
      if (!d || typeof d !== 'object') {
        const miss = save.runs > 0 ? tale.open(save).map((t) => t.id) : [];
        save.tale = { seen: [], miss, run: -1, hello: miss.length > 0 };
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
  // nave de los humanos, de pie en (x, y)
  const ship = (p, x, y, k = 1, fire = 0) => {
    if (fire) { p.shape(x - 4 * k, y, x + 4 * k, y + fire, (a, b) => Math.abs(a - x) < 4 * k * (1 - (b - y) / fire) && b >= y, 0xffa03c, 0xe0603c); p.draw(x - 2 * k, y, x + 2 * k, y + fire * 0.6, (a, b) => Math.abs(a - x) < 2 * k * (1 - (b - y) / (fire * 0.6)) && b >= y, 0xfff0b0); }
    for (const s of [-1, 1]) p.shape(x - 9 * k, y - 11 * k, x + 9 * k, y + 3 * k, (a, b) => { const u = (a - x) * s, v = (b - y) / k; return u > 4 * k && u < (4 + (v + 11) * 0.36) * k && v < 2; }, 0xe06050, INK);
    p.shape(x - 6 * k, y - 28 * k, x + 6 * k, y, (a, b) => { const v = (y - b) / (28 * k); return v >= 0 && v <= 1 && Math.abs(a - x) < 6 * k * Math.min(1, Math.sqrt(Math.max(0, 1 - v)) * 1.35); }, (a) => (a < x - 3 * k ? 0xffffff : a > x + 3 * k ? 0xb4c4d8 : 0xe4ecf4), INK);
    p.ball(x, y - 15 * k, 2.6 * k, 2.6 * k, 0x5cc0f0, 0, INK); p.rect(x - 1.4 * k, y - 16.4 * k, k, k, 0xffffff);
  };
  const paper = (p, x, y, w, h, c = 0xfff6dc) => { p.rect(x + 3, y + 4, w, h, INK, 0.3); p.plate(x, y, w, h, c, 0, INK, 1); };
  const lines = (p, x, y, w, n, s, c = 0x6c7488) => { const r = R.rng(s); for (let i = 0; i < n; i++) { let a = x; const e = x + w * (i === n - 1 ? 0.55 : 0.94); while (a < e) { const q = 3 + r() * 9; p.rect(a, y + i * 7, Math.min(q, e - a), 1, c); a += q + 2; } } };
  // dibujo infantil: monigotes, casas y robots de trazo
  const stroke = (p, x0, y0, x1, y1, c, w = 1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let i = 0; i <= n; i++) p.rect(x0 + ((x1 - x0) * i) / n - w / 2, y0 + ((y1 - y0) * i) / n - w / 2, w, w, c); };
  const ring = (p, x, y, r, c, w = 1) => p.draw(x - r - 1, y - r - 1, x + r + 1, y + r + 1, (a, b) => Math.abs(Math.hypot(a - x, b - y) - r) < w * 0.6, c);
  const doll = (p, x, y, c, tear) => { ring(p, x, y - 11, 3, c); stroke(p, x, y - 8, x, y - 3, c); stroke(p, x, y - 3, x - 2.5, y, c); stroke(p, x, y - 3, x + 2.5, y, c); stroke(p, x - 3.5, y - 6.5, x + 3.5, y - 6.5, c); if (tear) p.rect(x + 1, y - 10.5, 1, 2, 0x3c8cd8); };
  const tinbot = (p, x, y, c, wave) => {
    for (const [a, b, w, h] of [[-6, -20, 12, 8], [-4.5, -11, 9, 8]]) { stroke(p, x + a, y + b, x + a + w, y + b, c); stroke(p, x + a + w, y + b, x + a + w, y + b + h, c); stroke(p, x + a + w, y + b + h, x + a, y + b + h, c); stroke(p, x + a, y + b + h, x + a, y + b, c); }
    p.rect(x - 3, y - 17, 1.5, 2, c); p.rect(x + 1.5, y - 17, 1.5, 2, c); stroke(p, x, y - 20, x, y - 24, c); p.ball(x, y - 25, 1.5, 1.5, 0xe0504c, 0); stroke(p, x - 4.5, y - 8, x - 9, y - 5, c); stroke(p, x + 4.5, y - 8, x + 9, y - (wave ? 15 : 5), c);
    stroke(p, x - 2.5, y - 3, x - 2.5, y, c); stroke(p, x + 2.5, y - 3, x + 2.5, y, c);
  };
  const wall = (p, x, y, w, h, c) => { p.plate(x, y, w, h, c, 0, INK, 0.5); for (let j = 0, n = 0; j < h - 2; j += 8, n++) { p.rect(x + 1, y + j, w - 2, 0.5, INK, 0.16); for (let i = n % 2 ? 8 : 16; i < w - 1; i += 16) p.rect(x + i, y + j, 0.5, Math.min(8, h - j), INK, 0.16); } };
  const house = (p, x, y, lit) => { const c = 0x3c6cb0; stroke(p, x, y, x + 2, y - 26, c, 2); stroke(p, x + 2, y - 26, x + 36, y - 29, c, 2); stroke(p, x + 36, y - 29, x + 34, y + 1, c, 2); stroke(p, x + 34, y + 1, x, y, c, 2); stroke(p, x - 4, y - 25, x + 17, y - 45, 0xd8504c, 2.5); stroke(p, x + 17, y - 45, x + 41, y - 29, 0xd8504c, 2.5);
    for (const [a, on] of [[7, lit], [22, 0]]) { if (on) { glow(p, x + a + 4, y - 16, 13, 0xffe070, 0.25); p.rect(x + a, y - 20, 8, 8, 0xffd24d); } stroke(p, x + a, y - 20, x + a + 8, y - 21, c, 1.5); stroke(p, x + a + 8, y - 21, x + a + 8, y - 12, c, 1.5); stroke(p, x + a + 8, y - 12, x + a, y - 12, c, 1.5); stroke(p, x + a, y - 12, x + a, y - 20, c, 1.5); } };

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
    guerra: { fx: 'chispa', draw: () => stage((p) => { sky(p, [0x24142c, 0x44203c, 0x743044, 0xac4844, 0xe07848, 0xfcb05c]); broken(p, 118, 0x4c2438, 5, 24, 62); for (const [x, y, k, f] of [[36, 52, 0.7, 20], [70, 32, 0.55, 17], [96, 62, 0.8, 24]]) ship(p, x, y, k, f); broken(p, 132, 0x2c1830, 9, 8, 30); p.rect(0, 136, W, 14, 0x1c1024); for (const [x0, y0, x1] of [[140, 44, 118], [160, 78, 132]]) for (const w of [2.5, 1]) stroke(p, x0, y0, x1, 130, w > 2 ? 0xff5040 : 0xffe0c0, w); },
      (put) => { put(R.sentrySprite(false), 142, 52, 1.5); put(R.sentrySprite(false), 163, 86, 1.1); put(R.sentrySprite(false), 118, 24, 0.8); }) },
    vacio: { fx: 'roca', draw: () => stage((p) => { sky(p, DUST, 125); moon(p, 138, 34, 17, 0xe8d8b8, 0xd0bc98); broken(p, 112, 0x8c6c54, 3, 10, 40); hill(p, 112, 3, 0.05, 1, 0x7c5840, 0xa87c58); hill(p, 128, 2, 0.07, 3, 0x5c4034, 0x8c6448); for (const [x, y, r] of [[40, 138, 15], [120, 142, 20]]) { p.ball(x, y, r, r * 0.25, 0xa87c58, 0); p.ball(x, y + 1, r * 0.8, r * 0.17, 0x3c2a24, 0); } rock(p, 64, 46, 7, 0xb47c48, 34); rock(p, 24, 22, 4, 0x8c94a8, 22); rock(p, 104, 72, 3.5, 0xb47c48, 18); },
      (put) => bld(put, 'vivienda', 84, 134, 1.6, 0, R.CITY_RULES.RUIN)) },
    despertar: { fx: 'polvo', draw: () => stage((p) => { sky(p, [0x5c4840, 0x7c6250, 0xa08064, 0xc8a47c, 0xe8c898, 0xf8e0b4], 120); p.draw(0, 0, W, H, (x, y) => { const a = Math.atan2(y + 20, x - 150); return Math.abs(((a * 9) % 2) - 1) < 0.35; }, 0xfff0c8, 0.16); broken(p, 116, 0x7c6050, 12, 20, 58); hill(p, 118, 3, 0.06, 0, 0x6c4c3c, 0x9c7454); },
      (put) => { bld(put, 'prensa', 30, 128, 1.5, 0, R.CITY_RULES.RUIN); bld(put, 'pisos', 158, 126, 1.6, 0, R.CITY_RULES.RUIN); bot(put, 92, 138, 2.6, 0); },
      (p) => { const r = R.rng(4); for (let i = 0; i < 30; i++) { const x = r() * W; p.plate(x, 132 + r() * 12 + Math.abs(x - 90) * -0.04, 5 + r() * 9, 3 + r() * 4, [0x7c5840, 0x94684c, 0x64483c, 0x8c8478][i % 4], 0, 0x3c2a24, 1); } }) },
    luz: { fx: 'estrella', draw: () => stage((p) => { sky(p, NIGHT); stars(p, 60, 3); moon(p, 150, 24, 10, 0xf4f0d8, 0xdcd4b4); broken(p, 112, 0x243058, 8, 8, 36); hill(p, 112, 3, 0.05, 1, 0x2c3c5c, 0x465a80); glow(p, 72, 96, 54, 0xffd870, 0.12); hill(p, 134, 2, 0.06, 2, 0x223050, 0x3c5074); },
      (put) => { bld(put, 'vivienda', 70, 134, 2.4, 0.5, 'ok', 1); bot(put, 134, 138, 1.5, 0.15); }) },
    nave: { fx: 'estrella', draw: (f) => stage((p) => { p.rect(0, 0, W, H, 0x38445c); for (let x = 0; x < W; x += 30) { p.rect(x, 0, 1, H, 0x28324a); p.rect(x + 1, 0, 1, H, 0x50607c); for (const y of [8, 142]) p.ball(x + 15, y, 1.4, 1.4, 0x8494ac, 0); }
        const on = (r) => (a, b) => Math.hypot(a - 90, b - 70) < r; p.shape(20, 0, 160, H, on(66), 0x8494ac, 0x1c2438); p.draw(20, 0, 160, H, on(63), 0x5c6c88); p.draw(20, 0, 160, H, on(58), 0x0c1230); const r = R.rng(7); for (let i = 0; i < 70; i++) { const x = 34 + r() * 112, y = 14 + r() * 70; if (on(56)(x, y)) p.rect(x, y, 0.5, r() > 0.7 ? 1.5 : 0.5, 0xf4f8ff); }
        p.draw(20, 40, 160, H, (a, b) => on(58)(a, b) && Math.hypot(a - 90, b - 186) < 112, (a, b) => { const d = Math.hypot(a - 90, b - 186); return d > 109.5 ? 0x8c7c84 : d > 106 ? 0x54485c : Math.sin(a * 0.16 + b * 0.05) + Math.sin(b * 0.3 - a * 0.07) > 0.7 ? 0x44384c : 0x2c2840; }); glow(p, 98, 95, 12, 0xffe080, 0.28); p.rect(97, 94, 2, 2, 0xffffff); },
      (put) => ppl(put, 48, 148, 2.4, f, false)) },
    radio: { fx: 'estrella', draw: () => stage((p) => { sky(p, [0x143848, 0x1c4c5c, 0x286470, 0x3c8084, 0x60a094, 0x94c0a4]); stars(p, 40, 11, 70); for (const r of [16, 27, 38, 49]) p.draw(0, 0, W, 90, (a, b) => Math.abs(Math.hypot(a - 124, b - 46) - r) < 0.9 && a > 124 + (46 - b) * 0.2 && b < 50, 0xd8fce4, 0.85); broken(p, 116, 0x285460, 4, 8, 30); hill(p, 118, 2, 0.05, 0, 0x24505c, 0x3c7878);
        stroke(p, 104, 122, 116, 60, INK, 3.5); stroke(p, 128, 122, 117, 60, INK, 3.5); stroke(p, 104, 122, 116, 60, 0x9cb0bc, 2); stroke(p, 128, 122, 117, 60, 0x7c90a0, 2); for (const y of [76, 92, 108]) stroke(p, 113 - (y - 70) * 0.18, y, 119 + (y - 70) * 0.18, y, 0x9cb0bc, 1.5); p.shape(96, 30, 130, 66, (a, b) => { const u = (a - 114) * 0.8 - (b - 50) * 0.6, v = (a - 114) * 0.6 + (b - 50) * 0.8; return Math.abs(v) < 15 && u < 5 - v * v * 0.05 && u > -5 + v * v * 0.005 - 3; }, 0xd8e4e8, INK); stroke(p, 117, 49, 125, 44, INK, 1.5); p.ball(125, 44, 2, 2, 0xff5a4d, 0, INK); },
      (put) => bot(put, 54, 138, 2.2, 0.2)) },
    llega: { fx: 'polvo', draw: (f) => stage((p) => { sky(p, [0x8cb4c4, 0xa8c4c0, 0xccd0b4, 0xecd8a4, 0xfcd08c]); broken(p, 108, 0xa89c88, 6, 12, 40); hill(p, 110, 2, 0.06, 1, 0xa08868, 0xc4a880); ship(p, 142, 122, 2.6); p.shape(108, 104, 136, 130, (a, b) => b > 126 - (a - 108) * 0.55 && b < 130 - (a - 108) * 0.55, 0x8494ac, INK); hill(p, 128, 1, 0.09, 1, 0x8c7458, 0xb49874); },
      (put) => { bld(put, 'vivienda', 24, 126, 1.7, 0.4, 'ok', 1); ppl(put, 110, 136, 1.7, f); bot(put, 62, 139, 1.7, 0.3); }) },
    mural: { draw: (f) => stage((p) => { sky(p, DAY); p.rect(0, 122, W, 28, 0xb4a890); p.rect(0, 122, W, 1.5, 0xd8d0bc); wall(p, 34, 18, 128, 106, 0xe8dcc8); p.draw(38, 22, 158, 120, (a, b) => b > 92 + 5 * Math.sin(a * 0.07), 0x6cc074); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; stroke(p, 124 + Math.cos(a) * 19, 48 + Math.sin(a) * 19, 124 + Math.cos(a) * 26, 48 + Math.sin(a) * 26, 0xf8b83c, 2); } p.ball(124, 48, 15, 15, 0xffd24d, 0); for (const [x, c] of [[70, 0xff78ac], [96, 0xf4684c], [146, 0xb468f0]]) { p.rect(x - 0.5, 84, 1.5, 14, 0x2c8c4c); for (let i = 0; i < 5; i++) p.ball(x + Math.cos(i * 1.257) * 4.5, 80 + Math.sin(i * 1.257) * 4.5, 3.4, 3.4, c, 0); p.ball(x, 80, 2.6, 2.6, 0xffe890, 0); } },
      (put) => { bot(put, 32, 142, 1.8, 0.4); ppl(put, 92, 142, 1.9, f, true); },
      (p) => { p.plate(112, 133, 10, 10, 0x9cb0c4, 0, INK, 1); p.rect(113, 133, 8, 2.5, 0xffd24d); }) },
    muralnoche: { fx: 'estrella', draw: () => stage((p) => { sky(p, NIGHT); stars(p, 30, 5, 20); p.rect(0, 122, W, 28, 0x2c3858); p.rect(0, 122, W, 1.5, 0x4c5c84); wall(p, 34, 18, 128, 106, 0x64709c); p.draw(38, 22, 158, 120, (a, b) => b > 92 + 5 * Math.sin(a * 0.07), 0x2c7468); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; stroke(p, 124 + Math.cos(a) * 19, 48 + Math.sin(a) * 19, 124 + Math.cos(a) * 26, 48 + Math.sin(a) * 26, 0xc8985c, 2); } glow(p, 124, 48, 40, 0xffe080, 0.08); p.ball(124, 48, 15, 15, 0xe8c464, 0); for (const [x, c] of [[70, 0xb45c94], [96, 0xac5050], [146, 0x7c50b4]]) { p.rect(x - 0.5, 84, 1.5, 14, 0x24604c); for (let i = 0; i < 5; i++) p.ball(x + Math.cos(i * 1.257) * 4.5, 80 + Math.sin(i * 1.257) * 4.5, 3.4, 3.4, c, 0); p.ball(x, 80, 2.6, 2.6, 0xc8b47c, 0); } },
      (put) => bot(put, 92, 143, 2, 0.45)) },
    hueco: { fx: 'chispa', draw: () => stage((p) => { p.rect(0, 0, W, H, 0x10203c); for (let y = 0; y < H; y += 3) p.rect(0, y, W, 0.5, 0x1c3458); const r = R.rng(21); for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const x = 70 + i * 12, y = 12 + j * 14, hole = i === 5 && j === 4; p.plate(x, y, 10, 11, hole ? 0x060a18 : [0x2c6c94, 0x3484a8, 0x286088, 0x44a0b8][Math.floor(r() * 4)], 0, hole ? 0xff5a5a : 0x0c1830, 1); if (!hole) { p.rect(x + 2, y + 3, 6, 1, 0x8ce0ec, 0.8); p.rect(x + 2, y + 6, 2 + r() * 4, 1, 0x8ce0ec, 0.5); } } glow(p, 135, 73, 17, 0xff5a5a, 0.14); },
      (put) => bot(put, 34, 132, 2, 0.5)) },
    dunas: { fx: 'arena', draw: () => stage((p) => { sky(p, [0x6c98b4, 0x9cb0ac, 0xd4c094, 0xf4cc84, 0xfcc074], 110); p.ball(36, 34, 13, 13, 0xfff0c0, 0); hill(p, 86, 9, 0.03, 1, 0xdca860, 0xf4cc88); for (const x of [126, 152]) { p.plate(x, 62, 7, 40, 0xb49070, 0, 0x6c4c34, 0.5); p.rect(x + 1, 63, 2, 38, 0xd4b490); } p.shape(120, 54, 168, 66, (a, b) => b > 56 && b < 64 && a > 122 && a < 150 + (b - 56) * 0.8, 0xc09c78, 0x6c4c34); hill(p, 104, 8, 0.035, 4, 0xcc9450, 0xecb870); hill(p, 126, 5, 0.04, 2, 0xb47c40, 0xdca45c); },
      (put) => bot(put, 70, 136, 1.9, 0.5, ['piedra'])) },
    muro: { fx: 'arena', draw: () => stage((p) => { sky(p, [0x4c6c90, 0x8494a0, 0xc4b08c, 0xf0c080], 90); wall(p, 46, 26, 122, 130, 0xd8b484); p.draw(50, 30, 164, 130, (a, b) => b > 92, 0xbc8c5c); for (const [x, y, w, h] of [[56, 62, 16, 30], [76, 54, 14, 38], [136, 58, 20, 34]]) { p.plate(x, y, w, h, 0xc48c60, 0, 0x8c5c40, 0.5); for (let a = x + 3; a < x + w - 3; a += 5) for (let b = y + 5; b < y + h - 6; b += 8) p.rect(a, b, 2.5, 4, 0x7c5040); } for (const [x, y, c] of [[62, 110, 0xa84c3c], [78, 114, 0x3c6c8c], [92, 108, 0x4c8450], [136, 110, 0x8c5494], [152, 114, 0xa84c3c]]) doll(p, x, y, c); tinbot(p, 114, 114, 0x4c3c54, true); stroke(p, 123, 99, 124, 90, 0x4c8450); for (let i = 0; i < 5; i++) p.ball(124 + Math.cos(i * 1.257) * 2.6, 88 + Math.sin(i * 1.257) * 2.6, 2, 2, 0xd84c6c, 0); p.ball(124, 88, 1.5, 1.5, 0xffe070, 0); p.draw(46, 26, 168, 134, (a, b) => Math.sin(a * 1.7 + b * 0.6) + Math.sin(b * 1.3 - a * 0.4) > 1.75, 0xd8b484); },
      (put) => bot(put, 24, 142, 1.7, 0.55, ['piedra']), (p) => { hill(p, 128, 7, 0.05, 2.4, 0xd09850, 0xf0c078); hill(p, 142, 2, 0.06, 0, 0xb47c40, 0xdca45c); }) },
    hoguera: { fx: 'chispa', draw: (f, c) => stage((p) => { sky(p, DUSK); stars(p, 30, 14, 50); hill(p, 96, 6, 0.04, 1, 0x7c4464, 0xa45c70); hill(p, 116, 3, 0.05, 3, 0x5c3454, 0x8c4c60); glow(p, 90, 118, 64, 0xffb050, 0.13); },
      (put) => { bot(put, 38, 136, 1.7, 0.6, ['piedra']); ppl(put, 74, 124, 1.4, c[1]); ppl(put, 112, 124, 1.4, c[2], true); ppl(put, 142, 137, 1.7, c[3]); ppl(put, 166, 132, 1.5, c[4]); },
      (p) => { for (const [a, b] of [[78, 100], [100, 79]]) { stroke(p, a, 139, b, 133, 0x3c2428, 4); stroke(p, a, 139, b, 133, 0x8c5838, 2.5); } for (const [w, h, q] of [[9, 26, 0xf07038], [6, 18, 0xffb040], [3, 10, 0xfff0a0]]) p.draw(78, 100, 102, 136, (a, b) => { const v = (135 - b) / h; return v > 0 && v < 1 && Math.abs(a - 89 - Math.sin(b * 0.4) * 1.5) < w * Math.sqrt(1 - v) * (0.55 + v); }, q); }) },
    carta: { draw: (f) => letter([0xb48454, 0xa47448, 0xc49464], f, 0) },
    archivo: { fx: 'nieve', draw: () => stage((p) => { sky(p, [0x3c5c94, 0x5c80b0, 0x88a4c8, 0xb4c4dc, 0xd8dcec], 110); for (const [x, h, w] of [[20, 62, 46], [150, 72, 54], [88, 88, 76]]) p.draw(x - w, 110 - h, x + w, 120, (a, b) => b > 112 - h + (Math.abs(a - x) * h) / w, (a, b) => (b < 112 - h * 0.62 + Math.sin(a) * 2 ? 0xffffff : a < x ? 0x94b4d4 : 0x6c90bc)); p.shape(58, 56, 118, 122, (a, b) => b < 122 && (b > 84 ? Math.abs(a - 88) < 28 : Math.hypot(a - 88, b - 84) < 28), 0x50688c, INK); p.draw(58, 56, 118, 122, (a, b) => b < 122 && (b > 84 ? Math.abs(a - 88) < 22 : Math.hypot(a - 88, b - 84) < 22), 0x243454); p.rect(87.5, 62, 1, 60, 0x50688c); for (const y of [84, 92, 100, 108]) for (const s of [-1, 1]) p.rect(88 + s * 12 - 5, y, 10, 2, 0x5cd0e8, 0.8); glow(p, 88, 92, 34, 0x8ce8fc, 0.1); hill(p, 120, 2, 0.06, 1, 0xe4ecf8, 0xffffff); hill(p, 136, 2, 0.05, 3, 0xc8d4ec, 0xf4f8ff); for (const x of [62, 74, 97, 110]) p.draw(x - 3, 56, x + 3, 82, (a, b) => b > 62 && Math.abs(a - x) < 2.2 * (1 - (b - 62) / 16), 0xe4f4ff); },
      (put) => bot(put, 130, 140, 1.8, 0.7, ALL.slice(0, 2))) },
    voces: { fx: 'chispa', draw: () => stage((p) => { p.rect(0, 0, W, H, 0x182844); const r = R.rng(31); for (const s of [0, 1]) for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const x = s ? 176 - i * 11 - 8 : 4 + i * 11, y = 8 + j * 20; p.plate(x, y, 9, 15, 0x28446c, 0, 0x0c1830, 0.5); const c = [0xffc86c, 0x6ce0ec, 0xff94a8, 0xa4f0b0][Math.floor(r() * 4)]; for (let k = 0; k < 4; k++) { const h = 2 + r() * 8; p.rect(x + 1.5 + k * 1.7, y + 7.5 - h / 2, 1, h, c); } } for (const s of [0, 1]) for (let j = 0; j < 6; j++) p.rect(s ? 108 : 0, 24 + j * 20, 72, 2, 0x50688c); p.draw(60, 0, 120, H, (a, b) => Math.abs(a - 90) < 10 + b * 0.16, 0x8cd4ec, 0.18); p.draw(0, 126, W, H, N, (a, b) => (Math.floor((a - 90) / (b - 100) * 3) % 2 ? 0x243c60 : 0x2c486c)); },
      (put) => bot(put, 90, 142, 2, 0.75, ALL.slice(0, 2))) },
    ficha: { draw: () => stage((p) => { p.rect(0, 0, W, H, 0x1c3050); for (const y of [0, 124]) { p.rect(0, y, W, 26, 0x284468); p.rect(0, y + 25, W, 1.5, 0x50688c); } for (let i = 0; i < 9; i++) for (const y of [4, 130]) { p.plate(4 + i * 20, y, 15, 17, 0x345880, 0, 0x0c1830, 1); for (let k = 0; k < 4; k++) p.rect(7 + i * 20 + k * 2.5, y + 6, 1, 3 + ((i * 7 + k * 5) % 6), 0x6ce0ec); } p.plate(8, 36, 50, 78, 0x0c1426, 0, 0x50688c, 1); glow(p, 33, 75, 20, 0xff5a5a, 0.1); paper(p, 68, 40, 100, 68, 0xf8ecc8); p.rect(74, 58, 88, 1, 0xd85c50); for (const y of [84, 92, 100]) p.rect(74, y, 88, 0.5, 0x94a4bc); p.ball(150, 50, 5, 5, 0xd85c50, 0); },
      (put, x) => { R.drawText(x, 'ULTIMO DIA', 75, 47, '#2a3142', 'left', 1, null); R.drawText(x, 'RETIRADA POR', 75, 64, '#6c7488', 'left', 1, null); R.drawText(x, 'UNIDAD 1', 75, 72, '#b4302c', 'left', 2, null); }) },
    respuesta: { fx: 'nieve', draw: (f) => letter([0x6c7ca0, 0x5c6c94, 0x7c8cb0], f, 1) },
    playa: { fx: 'ola', draw: () => stage((p) => { sky(p, [0x6c84a8, 0x94a8b8, 0xc4c4bc, 0xf0d4b0], 80); p.draw(0, 70, W, 104, N, (x, y) => (Math.sin(y * 1.9 + Math.sin(x * 0.11) * 2) > 0.8 ? 0xa4d0d8 : y < 82 ? 0x3c7c9c : 0x58a0b4)); hill(p, 100, 2, 0.06, 1, 0xe0c898, 0xffffff); hill(p, 122, 3, 0.04, 2, 0xd0b480, 0xe8d4a8); for (const [x, y, w] of [[30, 110, 20], [64, 116, 14], [150, 108, 24]]) { p.ball(x, y + 4, w * 1.3, 5, 0x5c5048, 0); p.ball(x, y - 2, w * 0.8, 8, [0x242028, 0x342e34, 0x484048], 0, 0x18141c); } p.plate(96, 84, 4, 48, 0x8c6444, 0, INK, 0.5); p.shape(70, 62, 136, 92, (a, b) => b > 66 && b < 88 && a > 72 && a < 124 + (11 - Math.abs(b - 77)), 0xe8dcc0, INK); },
      (put, x) => { R.drawText(x, 'POR AQUI', 77, 70, '#2a3142', 'left', 1, null); R.drawText(x, 'CON CALMA', 77, 79, '#4a566c', 'left', 1, null); bot(put, 156, 142, 1.6, 0.85, ALL.slice(0, 3)); }) },
    botella: { draw: () => stage((p) => { p.draw(0, 0, W, H, N, (x, y) => (Math.sin(x * 0.9 + y * 2.1) + Math.sin(y * 1.1 - x * 0.5) > 1.7 ? 0xc8ac78 : 0xe0c898)); p.draw(0, 0, W, 30, (x, y) => y < 18 + 4 * Math.sin(x * 0.07), (x, y) => (y > 14 + 4 * Math.sin(x * 0.07) ? 0xffffff : 0x58a8bc)); p.ball(33, 127, 24, 5, 0xb49860, 0); p.shape(8, 104, 60, 128, (a, b) => { const q = Math.abs(b - 116); return a > 9 && (a < 42 ? q < 9 : a < 47 ? q < 9 - (a - 42) * 1.1 : a < 56 && q < 3.5); }, (a, b) => (b < 111 ? 0xc8f4dc : 0x7cc8a4), INK); p.plate(55, 113, 6, 6, 0xb07c4c, 0, INK, 0.5); paper(p, 62, 30, 108, 88, 0xfffcf0); for (const [x, y] of [[82, 62], [104, 52], [126, 64]]) { stroke(p, x - 4, y, x - 4, y - 12, 0x5c6c88); stroke(p, x + 4, y, x + 4, y - 12, 0x5c6c88); stroke(p, x - 4, y - 12, x, y - 19, 0xd85c50); stroke(p, x + 4, y - 12, x, y - 19, 0xd85c50); stroke(p, x - 4, y, x + 4, y, 0x5c6c88); for (const d of [-3, 0, 3]) stroke(p, x + d, y + 2, x + d, y + 6, 0xf4943c, 1.5); } stroke(p, 68, 104, 164, 102, 0x4c9c5c, 1.5); for (const [x, c] of [[78, 0x8c5494], [92, 0x3c6c8c], [106, 0xd8743c]]) doll(p, x, 101, c, true); tinbot(p, 146, 101, 0x3c4458, true); p.draw(62, 34, 72, 44, (a, b) => Math.hypot(a - 67, b - 39) < 4, 0xffd24d); }) },
    filas: { fx: 'estrella', draw: () => stage((p) => { sky(p, [0x101838, 0x182448, 0x243460, 0x3c4878, 0x685c8c, 0xa87490], 112); stars(p, 50, 17, 70); glow(p, 20, 106, 34, 0xff8c70, 0.2); towers(p, 108, 0x483458, 6, 2, 1, 0); for (let i = 0; i < 8; i++) p.rect(4 + i * 5, 108 - 6 - ((i * 37) % 17), 4, 24, 0x382a50); p.draw(0, 108, W, H, N, (x, y) => (Math.sin(y * 1.7 + Math.sin(x * 0.1) * 2) > 0.85 ? 0x50749c : 0x243c68)); for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) rock(p, 30 + i * 24 + j * 7, 78 - i * 11 - j * 21 + 8, 3.4, 0xc88a48, 15); },
      (put) => { bld(put, 'faro', 146, 124, 2, 1, 'ok', 1); bot(put, 112, 137, 1.4, 0.9, ALL.slice(0, 3)); }, (p) => { hill(p, 137, 3, 0.04, 2.5, 0x2c3450, 0x4c5878); }) },
    viaje: { draw: (f, c) => stage((p) => { sky(p, DAWN, 110); towers(p, 100, 0xb4b4cc, 4, 10, 40, 0xfff0c0); p.rect(0, 100, W, 50, 0xc8b8a0); p.rect(0, 100, W, 1.5, 0xe8dcc4); p.rect(0, 120, W, 0.5, 0xa89880); },
      (put) => { [[14, 116], [34, 114], [54, 116], [124, 115], [146, 114], [166, 116]].forEach(([x, y], i) => ppl(put, x, y, 1.3, c[(i + 2) % 8], i % 3 === 1)); [[24, 132], [46, 134], [136, 133], [160, 133]].forEach(([x, y], i) => ppl(put, x, y, 1.6, c[i + 1], i % 2 === 0)); bot(put, 88, 142, 2, 0.95, ALL); },
      (p) => { for (const [x, y, q] of [[58, 138, 0xa8603c], [118, 139, 0x4c7ca0]]) { p.plate(x, y, 12, 9, q, 0, INK, 1); p.rect(x + 4, y - 2, 4, 2, INK); p.rect(x, y + 3.5, 12, 1, 0xffe0a0); } }) },
    capital: { fx: 'chispa', draw: () => stage((p) => { sky(p, [0x1c1c44, 0x302858, 0x54386c, 0x8c4c7c, 0xd06c7c], 120); stars(p, 26, 2, 40); towers(p, 126, 0x4c4070, 13, 30, 80, 0xa890d0); towers(p, 134, 0x2c2850, 22, 14, 56, 0x5ce8f4); p.rect(0, 134, W, 16, 0x1c1c3c); p.rect(0, 134, W, 1, 0x5ce8f4); rock(p, 50, 14, 4, 0xa494b4, 16, true); rock(p, 98, 10, 3, 0xc88a48, 14, true); rock(p, 150, 20, 4, 0xc88a48, 16, true); },
      (put) => { put(R.sentrySprite(false), 40, 46, 1.3); put(R.sentrySprite(false), 90, 38, 1); put(R.sentrySprite(false), 140, 54, 1.5); bot(put, 34, 146, 1.5, 1, ALL); }) },
    orden: { fx: 'chispa', draw: () => stage((p) => { sky(p, [0x241c48, 0x3c2c60, 0x604078, 0x945484]); towers(p, 128, 0x30284c, 3, 16, 60, 0x6c5c98); p.rect(0, 128, W, 22, 0x241c40); p.rect(0, 128, W, 1, 0x8c6cc0); glow(p, 90, 62, 30, 0x6ce8f8, 0.14); p.plate(66, 40, 48, 50, 0x1c5c80, 0, 0x8cf4ff, 1); lines(p, 71, 47, 38, 5, 4, 0xa4f4ff); stroke(p, 78, 85, 84, 81, 0xffe070, 1.5); stroke(p, 84, 81, 92, 86, 0xffe070, 1.5); stroke(p, 92, 86, 102, 81, 0xffe070, 1.5); },
      (put) => { bot(put, 38, 144, 2.2, 1, ALL); put(R.sentrySprite(true), 144, 96, 2.3); }) },
    adios: { fx: 'chispa', draw: (f, c) => stage((p) => { sky(p, [0x503058, 0x84486c, 0xc46c70, 0xf09c74, 0xfcd09c], 104); ship(p, 52, 50, 0.9, 26); ship(p, 96, 30, 0.7, 20); p.draw(0, 92, W, 112, N, (x, y) => (Math.sin(y * 1.8 + Math.sin(x * 0.12) * 2) > 0.8 ? 0xf0b8a0 : 0x8c5c7c)); hill(p, 108, 2, 0.05, 1, 0xb48074, 0xe8b494); ship(p, 140, 124, 2.2); p.shape(106, 110, 136, 132, (a, b) => b > 128 - (a - 106) * 0.5 && b < 132 - (a - 106) * 0.5, 0x8494ac, INK); hill(p, 128, 1, 0.05, 1, 0x9c6c68, 0xd09c84); },
      (put) => { ppl(put, 118, 127, 1.2, c[5]); ppl(put, 98, 136, 1.4, c[6]); ppl(put, 82, 137, 1.1, c[7]); bot(put, 36, 143, 1.9, 1); }) },
    suben: { draw: () => stage((p) => { sky(p, [0x201838, 0x382450, 0x5c3464, 0x8c4c70]); stars(p, 24, 9, 50); const r = R.rng(12); for (let i = 0; i < 26; i++) rock(p, 8 + r() * 164, 6 + r() * 88, 2 + r() * 4, [0xa494b4, 0xc88a48, 0x8c94b4][i % 3], 10 + r() * 14, true); towers(p, 134, 0x281c3c, 5, 8, 34, 0xff8c70); p.rect(0, 134, W, 16, 0x1c1430); },
      (put) => { [[26, 112, 1.2], [66, 120, 1.4], [112, 114, 1.3], [154, 120, 1.4]].forEach(([x, y, k]) => put(R.sentrySprite(false), x, y, k)); }) },
    apagarse: { fx: 'estrella', draw: () => stage((p) => { sky(p, [0x0c1028, 0x101834, 0x182444, 0x243454, 0x344664]); stars(p, 90, 6, 110); broken(p, 124, 0x1c2840, 7, 6, 26); hill(p, 124, 2, 0.05, 1, 0x1c2640, 0x34446a); glow(p, 90, 120, 26, 0x8cd4ec, 0.08); },
      (put) => bot(put, 90, 138, 1.3, 0.6, [], true)) },
    todos: { draw: (f, c) => stage((p) => { sky(p, [0x34407c, 0x54589c, 0x8878b4, 0xc49cbc, 0xf4c8b4], 100); towers(p, 98, 0x6c68a0, 8, 14, 48, 0xffe8a8); p.rect(0, 98, W, 52, 0x8c88b0); p.draw(0, 98, W, H, (a, b) => ((a - 90) / 62) ** 2 + ((b - 126) / 20) ** 2 < 1, 0xfff0cc, 0.4); },
      (put) => { [[16, 116], [36, 110], [56, 107], [124, 107], [144, 110], [164, 116]].forEach(([x, y], i) => (i % 3 === 1 ? put(R.personSprite('maquina', 0), x, y, 2.6) : ppl(put, x, y, 1.2, c[i + 2]))); put(R.sentrySprite(true), 90, 52, 1); bot(put, 72, 138, 1.9, 1, ALL); ppl(put, 120, 139, 1.9, f); put(R.personSprite('maquina', 0), 18, 142, 3.2); ppl(put, 162, 143, 1.6, c[2]); }) },
    basta: { fx: 'estrella', draw: () => stage((p) => { sky(p, [0x2c3c74, 0x50609c, 0x9080b0, 0xdc9ca4, 0xfcc890], 130); stars(p, 24, 8, 40); towers(p, 150, 0x6c6498, 4, 20, 60, 0xffe8a8); p.plate(56, 98, 68, 60, 0x3c3c68, 0, INK, 1); p.rect(52, 94, 76, 6, 0x50548c); p.rect(52, 94, 76, 1, 0xa8b0e0); for (const x of [64, 78, 92, 106]) for (const y of [108, 122, 136]) p.rect(x, y, 8, 7, 0xffd878); for (const r of [28, 40, 52]) p.draw(30, 0, 150, 90, (a, b) => Math.abs(Math.hypot(a - 90, b - 50) - r) < 0.7 && b < 62, 0xfff4d0, 0.7); },
      (put) => { bot(put, 90, 95, 1.6, 1, ALL); [[24, 64, 1.3], [156, 58, 1.4], [32, 118, 1], [152, 112, 1.1]].forEach(([x, y, k]) => put(R.sentrySprite(true), x, y, k)); }) },
    cubos: { fx: 'roca', draw: (f, c) => stage((p) => { sky(p, DAY, 110); p.draw(0, 0, W, 96, (x, y) => { const d = Math.hypot(x - 90, y - 104); return d > 66 && d < 86; }, (x, y) => [0x9c7ce0, 0x5c9cf0, 0x70d488, 0xffe068, 0xff8a7c][Math.min(4, Math.floor((Math.hypot(x - 90, y - 104) - 66) / 4))], 0.6); hill(p, 108, 4, 0.04, 1, 0x74c470, 0xb4e48c); hill(p, 132, 2, 0.06, 2, 0x4ca45c, 0x84cc70); rock(p, 52, 50, 5, 0xc88a48, 22); rock(p, 128, 42, 4, 0x70c8e4, 18); rock(p, 96, 24, 3, 0xc88a48, 14); },
      (put) => { bld(put, 'vivienda', 20, 118, 1.3); bld(put, 'mixta', 160, 120, 1.4); ppl(put, 46, 138, 1.7, c[1], true); ppl(put, 126, 138, 1.7, c[2], true); put(R.personSprite('maquina', 0), 154, 142, 3); bot(put, 86, 142, 1.8, 1, ALL); },
      (p) => { for (const [x, y] of [[54.5, 97], [134.5, 97]]) { p.shape(x - 7, y - 8, x + 7, y + 6, (a, b) => b > y - 6 && b < y + 5 && Math.abs(a - x) < 6 - (b - y + 6) * 0.17, (a) => (a < x - 2 ? 0xe4f0f8 : 0x9cb4cc), INK); p.rect(x - 5, y - 6, 10, 1.5, 0x50688c); } }) },
    pared: { fx: 'estrella', draw: () => blank(0, (put) => bot(put, 38, 143, 2, 1, ALL)) },
    pintada: { fx: 'estrella', draw: () => blank(1, (put) => bot(put, 38, 143, 2, 1, ALL)) },
    pintadas: { draw: (f) => blank(2, (put) => { bot(put, 34, 143, 1.9, 1, ALL); ppl(put, 156, 143, 1.9, f); }) },
  };
  // una carta encima de una mesa, con el retrato de quien escribe
  function letter([c0, c1, c2], f, cold) {
    return stage((p) => { p.draw(0, 0, W, H, N, (x, y) => { const j = Math.floor(y / 25); return y % 25 < 0.7 ? mix(c1, INK, 0.4) : Math.sin(x * 0.07 + j * 9 + Math.sin(y * 0.5) * 0.7) > 0.86 ? c1 : j % 2 ? c0 : c2; }); paper(p, 18, 18, 104, 112); lines(p, 26, 30, 88, cold ? 3 : 9, cold ? 8 : 3); if (cold) lines(p, 26, 70, 88, 5, 18); paper(p, 112, 66, 54, 62, 0xffffff); p.rect(117, 71, 44, 42, cold ? 0x9cc4e4 : 0xa8e0fc); p.draw(117, 71, 161, 113, (a, b) => b > 101, 0x6cc074); stroke(p, 124, 119, 152, 118, 0x6c7488); },
      (put, x) => { x.save(); x.beginPath(); x.rect(117, 71, 44, 42); x.clip(); ppl(put, 139, 124, 1.7, f); x.restore(); },
      (p) => { p.ball(139, 67, 2.5, 2.5, 0xd85c50, 0, INK); if (cold) { p.ball(150, 30, 13, 13, 0xe8eef8, 0, INK); p.ball(150, 30, 10, 10, 0x7c4c34, 0); glow(p, 150, 30, 6, 0xc08c64, 0.3); p.shape(160, 22, 172, 38, (a, b) => { const d = Math.hypot(a - 163, b - 30); return d > 3.5 && d < 6.5 && a > 162; }, 0xe8eef8, INK); } });
  }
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
    ola: (c, t) => { c.fillStyle = 'rgba(255,255,255,0.8)'; for (let x = 0; x < W; x += 1) c.fillRect(x, R.snap(99 + 2 * Math.sin(x * 0.06 + 1) + 1.5 * Math.sin(t * 0.9)), 1, 1); },
  };
  R.taleDraw = (cv, save, art, t) => {
    const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(R.talePicture(save, art), 0, 0);
    const fx = ART[art].fx; if (fx && t >= 0) { c.setTransform(R.PX, 0, 0, R.PX, 0, 0); FX[fx](c, t, R.rng(77)); }
  };
  R.TALE_ART = Object.keys(ART);
})();
