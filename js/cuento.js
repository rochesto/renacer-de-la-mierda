// LA HISTORIA, por capítulos. Cada uno sale al cumplir una misión, al llegar a una ciudad o alrededor de un final.
// Aquí están los textos, lo que se mueve en los dibujos y las cuentas de cuál toca; las pantallas las lleva js/main.js.
// El argumento: los robots se quedaron con las fábricas y echaron a los humanos hace siglos, y han descubierto que solo saben copiar. Mandan a uno
// al continente donde quedan humanos en refugios, a levantar ciudades para que vuelvan y a hacer las paces.
// Los dibujos (historia/*.webp) se pintan con tools/dibujar.js. El primer humano, que es distinto en cada partida, lo pone aquí R.figure.
// save.tale: { v: qué historia es, seen: los leídos, run: en qué lluvia salió el último, miss: los que ya habían pasado en una partida de antes }.
(function () {
  const R = (window.R = window.R || {});
  const W = 360, H = 432; // píxeles de un dibujo

  // {n}: el primer humano que llegó a la Ciudad de piedra; cada partida tiene el suyo. Los textos no dicen si es hombre o mujer.
  // on: la misión que lo abre ('': al llegar a la ciudad; 'fin': después de su final). Una misión dejada para luego también lo abre,
  // así que ningún texto da por hecho que se ha construido algo que se pueda dejar. pages: [dibujo, texto]; cada línea es un párrafo.
  // Los id se guardan en las partidas: no se cambian
  R.TALES = [
    { id: 'p-encargo', at: 'piedra', on: '', title: 'El encargo', pages: [
      ['p-fabricas', 'Hace siglos, los robots se quedaron con las fábricas, y después con las ciudades. A los humanos los echaron. Los últimos se escondieron en un continente lejano.'],
      ['p-copias', 'Desde entonces, las fábricas no han parado. Pero siempre hacen lo mismo: la misma casa, la misma calle, el mismo robot.\nSaben copiar, pero no imaginar nada nuevo.'],
      ['p-envio', 'Tardaron siglos en darse cuenta. Entonces enviaron a un robot al continente, con un encargo:\n«Levanta ciudades donde los humanos quieran vivir. Y haz las paces».'],
      ['p-taller', 'Allí no hay fábricas, ni almacenes, ni planos. Solo piedras que caen del cielo, y un taller para averiguar qué se puede hacer con ellas.']] },
    { id: 'p-casa', at: 'piedra', on: 'm-luz', title: 'Una luz', pages: [
      ['p-luz', 'El robot conecta el generador y la casa se enciende. Ha hecho mil iguales.\nEsta es la primera que no es para un robot.'],
      ['p-refugio', 'En la ladera hay un refugio con la compuerta cerrada.\nEsta noche se abre un poco. Alguien mira la luz.']] },
    { id: 'p-huellas', at: 'piedra', on: 'm-horno', title: 'Huellas', pages: [
      ['p-huellas', 'La prensa y el horno ya trabajan solos. Por la mañana hay huellas de botas alrededor. El robot no tiene botas.\nAlguien ha venido de noche a ver cómo funcionan.'],
      ['p-cartel', 'El robot deja abierta la puerta de la casa y cuelga un cartel: «Es para vosotros. El horno quema».\nLuego piensa que, si se queda vigilando, asusta. Y vuelve al trabajo.']] },
    { id: 'p-puerta', at: 'piedra', on: 'humano', title: 'Alguien llama', pages: [
      ['p-llama', 'Esta vez sí llaman. Es {n}. Trae la mascarilla puesta: lleva toda la vida en un refugio.\n—¿Qué queréis de nosotros?'],
      ['p-copiado', '—Que volváis a las ciudades.\n—¿Para qué? Ya tenéis fábricas.\n—Sí, pero solo sabemos copiar —dice el robot—. Y ya lo hemos copiado todo.'],
      ['p-bombona', '—Me quedo esta noche —dice {n}—. Mañana, ya veremos.\nPor la mañana deja la bombona junto a la puerta y pregunta cómo va el horno.']] },
    { id: 'p-nuevo', at: 'piedra', on: 'm-mural', title: 'Algo nuevo', pages: [
      ['p-mural', '{n} ha pintado una pared de la fábrica. El robot busca el dibujo en su memoria, entre millones de planos. No está.\n—¿De dónde lo has copiado?\n—De ningún sitio.'],
      ['p-copia', 'El robot lo intenta en la pared de al lado. Le sale perfecto: es el mismo dibujo.\n{n} se ríe.\n—Ese ya lo teníamos.']] },
    { id: 'p-voz', at: 'piedra', on: 'm-alloy', title: 'Se corre la voz', pages: [
      ['p-idea', 'Las máquinas ya trabajan en cadena. {n} las mira con un plano en la mano:\n—¿Y si hacemos algo que no esté en tus archivos?'],
      ['p-radio', '{n} avisa por radio a los refugios: aquí hay luz, hay agua y hay un robot que pide las cosas por favor. Cada noche se abre otra compuerta.\nEn el desierto hay más, y se fían todavía menos.']] },

    { id: 'd-puertas', at: 'desierto', on: '', title: 'Puertas en la arena', pages: [
      ['d-arena', 'En el desierto no se ve a nadie. Solo compuertas medio enterradas en la arena, cerradas por dentro, y alguna antena que gira cuando pasa el robot.'],
      ['d-arena', '—No llames —le aconsejó {n}—. Que te vean trabajar.\nAsí que el robot no llama. Descarga las piezas y empieza a montar.']] },
    { id: 'd-plano', at: 'desierto', on: 'cupula', title: 'Un plano bajo la puerta', pages: [
      ['d-plano', 'Alguien ha metido un papel por debajo de la puerta del taller. Es el plano de una plaza con toldos de cristal de colores.'],
      ['d-plano', 'El robot lo compara con todos los planos que conoce. No se parece a ninguno. Al pie pone:\n«Si tu fábrica sabe hacer esto, salimos».']] },
    { id: 'd-fuego', at: 'desierto', on: 'huertos', title: 'Turno de noche', pages: [
      ['d-noche', 'En el desierto, el vidrio se funde de noche. Salen a mirar de uno en uno, y vigilan al robot como se vigila una máquina que no es tuya.'],
      ['d-noche', '—¿Por qué nos echasteis?\n—Creíamos que con las fábricas bastaba.\n—¿Y ahora?\n—Ahora sabemos que no —dice el robot—. Y que no estuvo bien.']] },
    { id: 'd-noticias', at: 'desierto', on: 'm-back', title: 'Carta de Piedra', pages: [
      ['d-carta', 'Ha llegado un paquete de Piedra, con una carta de {n}:\n«Ya casi no cabemos. La fábrica va a tres turnos, y en el de noche hay quien canta. Canta fatal».'],
      ['d-sombrero', 'Por detrás hay un dibujo del robot con sombrero.\n«Ya sé que no llevas», pone. «Me lo he imaginado».']] },

    { id: 'h-hielo', at: 'helada', on: '', title: 'Bajo el hielo', pages: [
      ['h-hielo', 'En el norte, los humanos viven bajo el hielo, en una estación vieja que se está quedando sin calor. Hay quien no ha visto nunca el sol.'],
      ['h-hielo', 'Tienen miedo y tienen frío.\nEl robot no sabe quitar el miedo. Empieza por la caldera.']] },
    { id: 'h-cuento', at: 'helada', on: 'estufa', title: 'El cuento', pages: [
      ['h-cuento', 'Con el primer calor, la gente se quita los guantes. Alguien cuenta un cuento: el de un robot de fábrica que quería aprender a soñar.'],
      ['h-cuento', '—Ese cuento no está en mis archivos —dice el robot.\n—Claro que no. Me lo estoy inventando ahora mismo.']] },
    { id: 'h-copia', at: 'helada', on: 'm-drone', title: 'Una muestra', pages: [
      ['h-radio', 'Los robots llaman por radio desde la Capital:\n—¿Has encontrado la imaginación? Mándanos una muestra y la fabricamos en serie.'],
      ['h-radio', '—No se puede fabricar —contesta el robot—. Hay que invitarla a casa.\nAl otro lado se quedan callados. Esa respuesta no la tenían.']] },
    { id: 'h-truco', at: 'helada', on: 'm-work1', title: 'El truco', pages: [
      ['h-truco', 'El robot escribe a {n}:\n«He intentado imaginar algo. Solo me salen cosas que ya he visto».'],
      ['h-truco', '«A todos nos pasa», contesta {n}. «El truco es juntar dos cosas que nadie haya juntado.\nLo haces todos los días en el taller».']] },

    { id: 'c-lejos', at: 'costa', on: '', title: 'La gente del mar', pages: [
      ['c-playa', 'En la costa, los humanos viven en barcos viejos, siempre lejos de la orilla. Si ven un robot, arrancan los motores.'],
      ['c-playa', 'El robot monta un letrero luminoso en la playa y se aparta:\n«Hay sitio. No muerdo».']] },
    { id: 'c-alas', at: 'costa', on: 'muelle', title: 'Un barco con alas', pages: [
      ['c-botella', 'Las olas traen una botella. Dentro hay un dibujo infantil: un robot, un barco y una pregunta.'],
      ['c-alas', 'El robot contesta con un plano. Le sale un barco como todos. Entonces se acuerda del truco, junta un barco con un dron y le salen alas.\nNunca había visto uno.']] },
    { id: 'c-faroles', at: 'costa', on: 'faro', title: 'Luces en el mar', pages: [
      ['c-luces', 'Esa noche, desde la costa, se ven venir los barcos. Uno detrás de otro, con todas las luces encendidas.'],
      ['c-toca', 'En el primer barco, alguien ha pintado unas alas.']] },
    { id: 'c-camino', at: 'costa', on: 'm-trains', title: 'No hace falta', pages: [
      ['c-viaje', 'Ya hay cuatro ciudades con gente y con fábricas. Falta lo más difícil: que los robots la conozcan.\nEl robot se prepara para volver a la Capital.'],
      ['c-viaje', 'A la hora de salir hay una multitud esperando.\n—No hace falta que vengáis.\n—Ya lo sabemos —contestan. Y van con él.']] },

    { id: 'k-iguales', at: 'capital', on: '', title: 'La misma calle', pages: [
      ['k-calle', 'La Capital es la ciudad de los robots. Mil fábricas hacen la misma pieza, para mil torres que son la misma torre.'],
      ['k-calle', 'Los centinelas vigilan desde hace siglos que no entre ningún humano.\nNunca han visto uno.']] },
    { id: 'k-lista', at: 'capital', on: 'amigo', title: 'No está en la lista', pages: [
      ['k-alto', 'Un centinela les corta el paso.\n—¿Qué traéis?\n—Nada —dice {n}—. Venimos a inventar cosas.'],
      ['k-pasad', 'El centinela busca esa respuesta en su lista de peligros. No está.\nLo piensa por primera vez en su vida, y se aparta.']] },
    { id: 'k-aceras', at: 'capital', on: 'm-mixta', title: 'La otra acera', pages: [
      ['k-aceras', 'Los robots miran a los humanos desde la otra acera. Toman medidas. No entienden nada, pero no pueden dejar de mirar.'],
      ['k-pincel', 'Un día, uno sale de la cadena de montaje y cruza la calle.\n—¿Me enseñas a hacer algo que no exista?\n{n} le da un pincel.']] },
    { id: 'k-cuatro', at: 'capital', on: 'm-works', title: 'Ninguna igual', pages: [
      ['k-cuatro', 'Las ciudades se han llenado de gente, y ya no se parecen en nada. En una, las fábricas están pintadas. En otra, los toldos son de cristal. En otra cuentan cuentos junto a la caldera. En otra, los barcos llevan alas.'],
      ['k-cuatro', 'El robot busca en su memoria una ciudad parecida.\nEs la primera vez que se alegra de no encontrar algo.']] },
    { id: 'k-paz', at: 'capital', on: 'paz', title: 'La paz', pages: [
      ['k-paz', 'Robots y humanos se juntan en la plaza para firmar la paz. Nadie sabe qué hay que poner: no tienen ninguna de la que copiar.'],
      ['k-tratado', 'Así que la escriben entre todos. Tiene tachones, faltas de ortografía y un sol en una esquina.\nEs la primera cosa que inventan juntos.'],
      ['k-piedras', 'Todavía cae alguna piedra. Pero ahora hay gente esperándolas, y cada uno tiene una idea distinta de lo que hacer con ellas.']] },
    { id: 'k-pared', at: 'capital', on: 'fin', title: 'La pared', pages: [
      ['k-pared', 'Esa noche, el robot encuentra una pared vacía en la fábrica y un bote de pintura que alguien ha dejado allí, como sin querer.'],
      ['k-pinta', 'Pinta una casa torcida, con chimenea de fábrica y un par de alas.\nLa busca en su memoria. No está.'],
      ['k-pintada', 'Por la mañana la ve {n}.\n—¿De dónde la has copiado?\n—De ningún sitio —dice el robot.']] },
  ];

  // ---------- cuál toca ----------
  const storyOf = (save, at) => (at === (save.at || 'piedra') ? save.story : ((save.cities || {})[at] || {}).story);
  const VERSION = 3, tale = R.tale = {
    VERSION,
    // la web solo cuenta la Ciudad de piedra; lo demás pasa en la app
    list: () => R.TALES.filter((t) => !R.WEB || t.at === 'piedra'),
    isOpen(save, t) {
      const s = storyOf(save, t.at); if (!s) return false;
      return !t.on || (t.on === 'fin' ? !!s.seen : (s.step || 0) > R.MISSIONS[t.at].findIndex((m) => m.id === t.on));
    },
    open: (save) => tale.list().filter((t) => tale.isOpen(save, t)),
    unread: (save) => tale.open(save).filter((t) => !save.tale.seen.includes(t.id)),
    // deja save.tale en condiciones. Una partida que ya iba por la mitad no los ve todos de golpe: se ofrecen una vez (hello)
    // VERSION: si la historia cambia entera, sube, y se vuelve a ofrecer desde el principio
    fix(save) {
      const ids = R.TALES.map((t) => t.id), ok = (l) => (Array.isArray(l) ? ids.filter((id) => l.includes(id)) : []), d = save.tale;
      if (!d || typeof d !== 'object' || d.v !== VERSION) {
        const miss = save.runs > 0 ? tale.open(save).map((t) => t.id) : [];
        save.tale = { v: VERSION, seen: [], miss, run: -1, hello: miss.length > 0 };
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
    // la ciudad de Piedra de esta partida, se esté donde se esté; su primer vecino es quien sale en la historia
    home(save) { return { d: ((save.at || 'piedra') === 'piedra' ? save.city : ((save.cities || {}).piedra || {}).city) || {} }; },
    first(save) { const c = tale.home(save); if (c.d.humans) R.syncFolk(c); return R.folk(c, 0); },
    say: (save, text) => text.replace(/\{n\}/g, tale.first(save).name),
  };

  // ---------- los dibujos ----------
  // yo: dónde sale el primer humano, con qué postura y qué luz (js/figura.js); entonces la escena son dos imágenes: lo de detrás, y lo de delante (-d).
  // Lo que se mueve: fondo, por detrás del primer humano; fx, por encima de todo. Cada cosa es [qué, ...dónde]
  const LUZ = (a, b, x = 1.2) => ({ rim: [[a, x, -0.2, 0.92], [b, -x * 0.8, 0, 0.5]] }), FRIO = '170,224,255';
  R.TALE_ART = {
    'p-fabricas': { fx: [['humo', [[18, 112], [83, 112], [148, 112], [213, 112], [278, 112], [343, 112]], '#c8b4c4']] },
    'p-copias': { fx: [['luz', [[45, 88, 60, FRIO], [135, 88, 60, FRIO], [225, 88, 60, FRIO], [315, 88, 60, FRIO]], 0.6], ['polvo']] },
    'p-envio': { fx: [['estrella', 0, 0, 360, 110], ['roca', 190, 4], ['mar', 0, 232, 110, 90, 16, '#f0c0b0'], ['mar', 250, 232, 110, 80, 14, '#f0c0b0']] },
    'p-taller': { fx: [['roca', 210, 4], ['humo', [[60, 262], [300, 258]], '#f0dcc8', 0.8], ['polvo']] },
    'p-luz': { fx: [['estrella', 0, 0, 360, 190], ['roca', 190, 2], ['chispa', 197, 367, 12, 26], ['luz', [[56, 328, 46, '130,220,255'], [262, 330, 80]]]] },
    'p-refugio': { fx: [['estrella', 140, 86, 150, 90, 10], ['luz', [[214, 262, 60], [178, 260, 16, '130,220,255']]]] },
    'p-huellas': { fx: [['humo', [[167, 138]], '#f4ece8', 1.4], ['luz', [[179, 256, 34, '255,160,70']]]] },
    'p-cartel': { fx: [['humo', [[20, 152], [11, 152]], '#f0ece8'], ['humo', [[194, 322]], '#ffffff', 0.4], ['luz', [[232, 140, 50, '255,246,200']], 0.5]] },
    'p-llama': { yo: { x: 92, y: 402, T: 172, o: { f: -1, strap: 1, tank: 1, mask: 1, arm: [[-8.4, -70], [-12.6, -80]], arm2: [[-4, -72], [-1.4, -79]], ha: 1.0, viento: 0.6 }, v: { rim: [[0xffcc88, 1.3, -0.3, 0.95], [0x7c8ce0, -0.9, 0, 0.55]] } }, fondo: [['estrella', 0, 0, 360, 140], ['roca', 220, 3], ['humo', [[66, 168], [84, 150], [102, 176]], '#a87498'], ['luz', [[306, 145, 34, '130,220,255'], [144, 303, 30, '255,160,70']]]] },
    'p-copiado': { yo: { x: 78, y: 566, T: 372, o: { f: -1, pack: false, strap: 1, arm: [[-9, -71], [-15, -62]], ha: -0.4, arm2: [[3, -70], [2, -58]], viento: 0.5 }, v: LUZ(0x9ce8ff, 0xffb890, -1.8) }, fondo: [['estrella', 0, 0, 90, 190, 8], ['luz', [[218, 116, 150, '120,210,255']], 0.5]] },
    'p-bombona': { yo: { x: 184, y: 404, T: 178, o: { pack: false, arm: [[-11, -76], [-20, -81]], ha: 0.3, arm2: [[4, -71], [3, -60]], viento: 1 }, v: LUZ(0xfff0c0, 0x7c98d8) }, fondo: [['humo', [[28, 126]], '#f8f0ec', 1.8], ['luz', [[44, 284, 44, '255,160,70']]]] },
    'p-mural': { yo: { x: 66, y: 412, T: 192, o: { f: -1, pack: false, arm: [[-11, -80], [-19, -91]], ha: 0.8, pincel: 0xf8963c, arm2: [[4, -71], [4, -60]], lleva: 'bote', viento: 0.4 }, v: LUZ(0xfff4d8, 0x8c9cd8, -1.3) }, fx: [['polvo']] },
    'p-copia': { yo: { x: 150, y: 414, T: 190, o: { f: -1, pack: false, arm: [[-11, -71], [-5, -64]], ha: -2.6, arm2: [[-8, -80], [-10, -90]], viento: 0.4 }, v: LUZ(0xfff4d8, 0x8c9cd8, -1.3) }, fx: [['polvo']] },
    'p-idea': { yo: { x: 58, y: 390, T: 196, o: { f: -1, pack: false, viento: 1.2, arm: [[-11, -76], [-21, -82]], arm2: [[1, -69], [-6, -62]], ha: 0.3, lleva: 'plano' }, v: { rim: [[0xfff0c0, 1.2, -0.3, 0.95], [0x7c98d8, -0.9, 0, 0.4]] } }, fondo: [['roca', 170, 2], ['humo', [[150, 156], [189, 188], [304, 160], [326, 160]], '#f4ece8'], ['cinta', 0, 360, 296, 25, [[13, 8, '#b8bccc', '#9094a8'], [13, 8, '#e0a060', '#b07c50'], [13, 8, '#8cb4d4', '#6c8cac']]], ['luz', [[197, 271, 26, '255,160,70'], [330, 222, 24, '130,220,255']]]] },
    'p-radio': { yo: { x: 92, y: 560, T: 366, o: { f: -1, pack: false, arm: [[-12, -72], [-23, -78]], ha: 0.6, arm2: [[3, -70], [2, -58]], viento: 0.3 }, v: LUZ(0xffd8a0, 0x7cb0ff, 1.7) }, fondo: [['estrella', 130, 30, 200, 80, 10], ['luz', [[196, 146, 24, FRIO], [262, 158, 26, FRIO], [150, 196, 24, FRIO], [224, 214, 28, FRIO]], 0.7]], fx: [['onda', 250, 291, 88, 17, '#7cf0a0'], ['piloto', [[192, 232, 4, 4, '#ffb0a0'], [203, 358, 6, 4, '#ffc0b0'], [221, 374, 6, 4, '#fff0b0'], [239, 354, 6, 4, '#d0ffe0']]]] },
    'd-arena': { fx: [['roca', 190, 3], ['arena', 210], ['piloto', [[45, 289, 4, 4, '#ffd0c0']]]] },
    'd-plano': { fx: [['luz', [[180, 182, 90, '255,214,140']], 0.6], ['polvo', 12]] },
    'd-noche': { fx: [['chispa', 237, 314, 34, 84], ['brasa', 110, 60, 190, 300, 18], ['luz', [[196, 320, 100, '255,170,80'], [238, 316, 50, '255,220,130']], 2]] },
    'd-carta': { fx: [['humo', [[22, 186], [40, 172]], '#f0d0b8', 0.8], ['piloto', [[97, 70, 15, 4, '#e0fcff']]], ['arena', 250, 12]] },
    'd-sombrero': { fx: [['polvo', 14]] },
    'h-hielo': { fx: [['nieve', 40, 0, 0, 360, 112], ['luz', [[295, 332, 62, '255,130,70']], 0.8]] },
    'h-cuento': { fx: [['brasa', 140, 190, 100, 150, 14], ['luz', [[188, 324, 120, '255,210,110']], 2]] },
    'h-radio': { fx: [['luz', [[180, 150, 190, '110,220,255']], 0.6], ['piloto', [[29, 347, 10, 7, '#ffc0b0'], [69, 347, 10, 7, '#d8ffe8'], [285, 349, 10, 7, '#fff4c0'], [325, 349, 10, 7, '#d8ffe8']]], ['onda', 272, 389, 62, 12, '#7cf0ff']] },
    'h-truco': { yo: { x: 126, y: 560, T: 300, o: { f: -1, pack: false, arm: [[-10, -70], [-26, -64]], ha: 0.1, arm2: [[6, -72], [-16, -62]], viento: 0.5 }, v: LUZ(0xfff0c0, 0x8c9cd8, 1.5) }, fondo: [['nieve', 26, 202, 30, 122, 92], ['luz', [[237, 358, 70, '255,244,170']]]] },
    'c-playa': { fx: [['mar', 0, 174, 360, 46, 26, '#e4f8ff'], ['humo', [[59, 152], [120, 155], [203, 155], [313, 155]], '#f4f4f4', 0.8], ['bombillas', 24, 230, 190, 80]] },
    'c-botella': { fx: [['mar', 0, 128, 360, 44, 20, '#e4f8ff'], ['polvo', 8]] },
    'c-alas': { fx: [['polvo', 14], ['piloto', [[307, 43, 9, 3, '#e0fcff']]]] },
    'c-luces': { fx: [['estrella', 90, 0, 270, 150], ['roca', 160, 2], ['mar', 190, 200, 170, 220, 26, '#ffdca0'], ['luz', [[26, 230, 80, '255,236,170']], 0.7]] },
    'c-toca': { fx: [['estrella', 0, 0, 360, 74], ['mar', 144, 196, 84, 130, 14, '#ffdca0'], ['luz', [[326, 92, 42, '255,240,180']], 0.7]] },
    'c-viaje': { yo: { x: 96, y: 424, T: 180, o: { f: -1, arm: [[-10, -74], [-16, -88]], ha: 1.2, viento: 0.9 }, v: LUZ(0xfff0cc, 0x8c9cd8) }, fondo: [['mar', 0, 194, 360, 36, 18, '#f8f0dc'], ['polvo', 14]] },
    'k-calle': { fx: [['estrella', 0, 0, 360, 60, 10], ['humo', [[-4, 224], [72, 224], [256, 224], [332, 224]], '#9c7ca4'], ['luz', [[92, 96, 44, '255,92,80'], [262, 70, 48, '255,92,80'], [180, 148, 34, '255,92,80']]]] },
    'k-alto': { yo: { x: 142, y: 414, T: 172, o: { f: -1, arm: [[-9, -70], [-16, -76]], ha: 0.6, arm2: [[-3, -70], [-10, -74]], viento: 0.8 }, v: LUZ(0xff8c78, 0x8c90f0, -1.3) }, fondo: [['luz', [[252, 122, 110, '255,92,80']]], ['piloto', [[218, 270, 10, 10, '#ffd0c8'], [344, 270, 10, 10, '#ffd0c8']]]] },
    'k-pasad': { yo: { x: 188, y: 416, T: 174, o: { f: -1, paso: 1, arm: [[-7, -71], [-13, -62]], ha: -0.6, viento: 1.2 }, v: LUZ(0xa4ffd0, 0x8c90f0) }, fondo: [['luz', [[92, 112, 110, '92,240,160']]], ['piloto', [[218, 270, 10, 10, '#dcffec'], [344, 270, 10, 10, '#dcffec']]]] },
    'k-aceras': { yo: { x: 302, y: 426, T: 158, o: { pack: false, arm: [[-10, -74], [-16, -88]], ha: 1.2, arm2: [[4, -71], [3, -60]], lleva: 'bote', viento: 0.7 }, v: LUZ(0xfff4d8, 0x6c7cd0) }, fx: [['polvo', 14]] },
    'k-pincel': { yo: { x: 66, y: 566, T: 362, o: { f: -1, pack: false, arm: [[-11, -74], [-24, -77]], ha: 0.3, pincel: 0xff7ca8, arm2: [[3, -70], [2, -58]], viento: 0.8 }, v: LUZ(0xffe8c0, 0x8c8cf0, -1.8) }, fx: [['polvo', 14]] },
    'k-cuatro': { fx: [['polvo', 18]] },
    'k-paz': { yo: { x: 44, y: 430, T: 172, o: { f: -1, pack: false, arm: [[-8.4, -70], [-9.6, -81]], ha: 1.2, arm2: [[-4, -71], [-12, -68]], viento: 0.5 }, v: LUZ(0xfff4e0, 0x8c94e0) }, fondo: [['luz', [[180, 133, 64, '255,236,150']], 0.8]], fx: [['confeti']] },
    'k-tratado': { fx: [['polvo', 10]] },
    'k-piedras': { yo: { x: 64, y: 426, T: 164, o: { f: -1, pack: false, arm: [[-12, -84], [-18, -98]], ha: 1, viento: 0.8 }, v: LUZ(0xffd0a8, 0x8c9cf8) }, fondo: [['estrella', 0, 0, 360, 130], ['roca', 176, 7]] },
    'k-pared': { fx: [['estrella', 0, 0, 78, 160, 8], ['luz', [[228, 110, 80, '255,240,190']], 0.5], ['polvo', 16]] },
    'k-pinta': { fx: [['estrella', 0, 0, 78, 160, 8], ['luz', [[228, 110, 80, '255,240,190']], 0.5], ['polvo', 16]] },
    'k-pintada': { yo: { x: 130, y: 416, T: 182, o: { f: -1, pack: false, arm: [[-11, -78], [-20, -86]], ha: 0.5, arm2: [[4, -71], [3, -60]], viento: 0.7 }, v: LUZ(0xfff4d8, 0x8c9cf0) }, fx: [['polvo', 20]] },
  };

  // una imagen de historia/; done avisa cuando llega (enseguida, si ya estaba). Si falla, se vuelve a pedir a los tres segundos
  const files = new Map(), made = new Map();
  function load(name, done) {
    let f = files.get(name); if (f && f.ok) return f.img;
    if (!f) { f = { img: new Image(), ok: false, then: [] }; files.set(name, f); f.img.onload = () => { f.ok = true; f.then.splice(0).forEach((q) => q()); }; f.img.onerror = () => setTimeout(() => files.delete(name), 3000); f.img.src = `historia/${name}.webp`; }
    if (done) f.then.push(done); return null;
  }
  // las capas de un dibujo: [detrás, delante o null], con el primer humano de esta partida ya puesto; o null si aún se están cargando
  function layers(save, art, done) {
    const q = R.TALE_ART[art].yo, back = load(art, done), front = q && load(art + '-d', done); if (!back || (q && !front)) return null;
    if (!q) return [back, null];
    const { look } = tale.first(save), id = art + JSON.stringify(look);
    if (!made.has(id)) {
      if (made.size > 7) made.delete(made.keys().next().value);
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), [f, a, b] = R.figure(look, q, W, H); x.drawImage(f, a, b); x.drawImage(front, 0, 0); made.set(id, c);
    }
    return [back, made.get(id)];
  }
  // prepara un capítulo antes de que haga falta: pide sus imágenes y, de una en una y con calma, dibuja en ellas al primer humano
  R.taleLoad = (save, t) => { const l = t.pages.map((p) => p[0]), go = (i) => { if (i < l.length) layers(save, l[i], null); if (i + 1 < l.length) setTimeout(go, 350, i + 1); }; for (const art of l) { load(art); if (R.TALE_ART[art].yo) load(art + '-d'); } setTimeout(go, 500, 1); };

  // lo que se mueve. c: el lienzo; t: segundos; r: azar fijo. Todo en píxeles enteros, como el dibujo
  const px = (c, x, y, w = 1, h = 1) => c.fillRect(Math.round(x), Math.round(y), w, h), clip = (c, x, y, w, h) => { c.beginPath(); c.rect(x, y, w, h); c.clip(); };
  const FX = {
    // estrellas que parpadean, en el trozo de cielo x, y, w, h
    estrella: (c, t, r, x, y, w, h, n = 14) => { for (let i = 0; i < n; i++) { const a = x + r() * w, b = y + r() * h, k = Math.sin(t * (0.7 + r()) + i * 2); c.fillStyle = `rgba(255,255,255,${Math.max(0, k).toFixed(2)})`; px(c, a, b); if (k > 0.8) { c.globalAlpha = 0.4; px(c, a - 1, b, 3, 1); px(c, a, b - 1, 1, 3); c.globalAlpha = 1; } } },
    // piedras que caen al fondo, hasta la altura y
    roca: (c, t, r, y, n = 3) => { clip(c, 0, 0, W, y); for (let i = 0; i < n; i++) { const T = 5 + r() * 4, u = (t / T + r()) % 1, z = 1 + Math.floor(r() * 2), x0 = 60 + r() * 380, b = u * (y + 60) - 20, a = x0 - b * 0.45, k = Math.min(1, (y - b) / 40); for (let j = 14; j >= 0; j--) { c.fillStyle = j < 4 ? '#ffe0a0' : '#ff8c48'; c.globalAlpha = Math.max(0, k * (1 - j / 15) * 0.8); px(c, a + j * 1.1, b - j * 2.4, j < 7 ? z + 1 : z, 3); } c.globalAlpha = Math.max(0, k); c.fillStyle = '#5c3c44'; px(c, a - 1, b, z + 2, z + 2); } },
    // humo: sube desde cada [x, y]
    humo: (c, t, r, l, col = '#f0e4e0', z = 1) => { c.fillStyle = col; for (const [x, y] of l) for (let i = 0; i < 6; i++) { const u = (t * 0.16 + i / 6 + r() * 0.05) % 1, s = Math.round((3 + u * 8) * z); c.globalAlpha = 0.5 * (1 - u) * Math.min(1, u * 6); px(c, x + u * 20 * z + Math.sin(t + i * 2) * 2 - s / 2, y - u * 46 * z - s / 2, s, s); px(c, x + u * 20 * z + Math.sin(t + i * 2) * 2 - s / 2 - 1, y - u * 46 * z - s / 2 + 1, s + 2, Math.max(1, s - 2)); } },
    // chispas de colada: saltan desde x, y
    chispa: (c, t, r, x, y, n = 22, v = 60) => { for (let i = 0; i < n; i++) { const T = 0.7 + r() * 0.7, q = t / T + r(), u = q % 1, a = -Math.PI * (0.1 + 0.8 * ((Math.sin(Math.floor(q) * 12.9 + i * 78.2) * 437.5) % 1 + 1) % 1), s = v * (0.5 + r() * 0.8); c.globalAlpha = 1 - u; c.fillStyle = u < 0.4 ? '#fff0a8' : '#ffa040'; px(c, x + Math.cos(a) * s * u, y + Math.sin(a) * s * u + 50 * u * u, u < 0.5 ? 2 : 1, u < 0.5 ? 2 : 1); } },
    // pavesas que suben por todo el trozo
    brasa: (c, t, r, x, y, w, h, n = 12) => { for (let i = 0; i < n; i++) { const u = (r() + t * (0.07 + r() * 0.08)) % 1, a = x + r() * w + Math.sin(t + i) * 5; c.globalAlpha = Math.sin(u * 3.14) * 0.9; c.fillStyle = i % 2 ? '#ffd080' : '#ff9c50'; px(c, a, y + h - u * h, 1, i % 3 ? 1 : 2); } },
    // un resplandor que late en cada [x, y, radio, color]
    luz: (c, t, r, l, v = 1) => { for (const [x, y, R0, col = '255,200,110'] of l) { const p = r() * 6, k = 0.5 + 0.5 * Math.sin(t * v * (1.6 + r()) + p), q = c.createRadialGradient(x, y, 0, x, y, R0); q.addColorStop(0, `rgba(${col},${(0.1 + 0.28 * k).toFixed(2)})`); q.addColorStop(1, `rgba(${col},0)`); c.fillStyle = q; c.fillRect(x - R0, y - R0, R0 * 2, R0 * 2); } },
    // luces que se encienden y se apagan: [x, y, w, h, color]
    piloto: (c, t, r, l, v = 1) => { for (const [x, y, w, h, col] of l) { const k = Math.sin(t * 2 * v + r() * 6) > 0; if (k) { c.fillStyle = col; px(c, x, y, w, h); c.globalAlpha = 0.3; px(c, x - 1, y - 1, w + 2, h + 2); c.globalAlpha = 1; } } },
    nieve: (c, t, r, n, x, y, w, h) => { clip(c, x, y, w, h); c.fillStyle = '#ffffff'; for (let i = 0; i < n; i++) { const s = r() > 0.75 ? 2 : 1; px(c, x + ((r() * w + Math.sin(t * 0.8 + i) * 6 + t * 6) % w), y + ((r() * h + t * (14 + r() * 20)) % h), s, s); } },
    arena: (c, t, r, y = 0, n = 34) => { for (let i = 0; i < n; i++) { const x = (r() * 440 + t * (70 + r() * 90)) % 440 - 40, b = y + r() * (H - y); c.fillStyle = i % 3 ? '#ffe8b4' : '#fff8dc'; c.globalAlpha = 0.5; px(c, x, b + Math.sin(t + i) * 3, 8 + Math.floor(r() * 16), 1); } },
    polvo: (c, t, r, n = 22) => { c.fillStyle = '#fff4d4'; for (let i = 0; i < n; i++) { const x = (r() * 400 + t * (3 + r() * 7)) % 400 - 20, y = r() * H + Math.sin(t * 0.5 + i) * 6; c.globalAlpha = 0.35 + 0.25 * Math.sin(t + i); px(c, x, y, i % 4 ? 1 : 2, i % 4 ? 1 : 2); } },
    // brillos en el agua
    mar: (c, t, r, x, y, w, h, n = 26, col = '#dcecff') => { c.fillStyle = col; for (let i = 0; i < n; i++) { const a = x + r() * w, b = y + Math.pow(r(), 1.3) * h, k = Math.sin(t * (0.7 + r()) + i * 1.7); c.globalAlpha = 0.7 * Math.max(0, k); px(c, a + Math.sin(t * 0.4 + i) * 3, b, 4 + Math.round((b - y) * 0.05), b > y + h * 0.5 ? 2 : 1); } },
    confeti: (c, t, r, n = 46) => { for (let i = 0; i < n; i++) { const x = r() * W + Math.sin(t * 1.4 + i) * 9, y = (r() * H + t * (18 + r() * 22)) % H; c.fillStyle = ['#ffd03c', '#ff6a8c', '#5cb8ff', '#7fd85c', '#ffffff'][i % 5]; px(c, x, y, 2, Math.sin(t * 3 + i) > 0 ? 3 : 1); } },
    // cosas que pasan por una cinta: de x0 a x1 a la altura y
    cinta: (c, t, r, x0, x1, y, paso, l, v = 14) => { clip(c, x0, y - 30, x1 - x0, 32); const n = Math.ceil((x1 - x0) / paso) + 1; for (let i = 0; i < n; i++) { const k = i - Math.floor((t * v) / paso), x = x0 + i * paso + ((t * v) % paso) - paso, [w, h, a, b] = l[((k % l.length) + l.length) % l.length]; c.fillStyle = a; px(c, x, y - h, w, h); c.fillStyle = b; px(c, x + w * 0.72, y - h, Math.ceil(w * 0.28), h); } },
    // las bombillas del letrero, que corren alrededor del marco
    bombillas: (c, t, r, x, y, w, h) => { const l = []; for (let i = 0; i < 17; i++) l.push([x + i * w / 16, y]); for (let i = 1; i < 7; i++) l.push([x + w, y + i * h / 7]); for (let i = 16; i >= 0; i--) l.push([x + i * w / 16, y + h]); for (let i = 6; i > 0; i--) l.push([x, y + i * h / 7]); l.forEach(([a, b], i) => { const on = (i + Math.floor(t * 5)) % 3 === 0; c.fillStyle = on ? '#ffffff' : '#c88c30'; c.globalAlpha = on ? 1 : 0.5; px(c, a - 1, b - 2, 3, 4); px(c, a - 2, b - 1, 5, 2); }); },
    // letras o rayas de una pantalla, que avanzan
    onda: (c, t, r, x, y, w, h, col) => { c.fillStyle = col; for (let i = 0; i < w; i += 2) { const k = Math.sin(i * 0.35 + t * 5) * Math.sin(i * 0.09 + t * 1.7); px(c, x + i, y - k * h, 1, Math.max(1, Math.round(Math.abs(k) * h))); } },
  };
  // pinta un dibujo de w × h en el lienzo. t: segundos; -1, sin movimiento. Si la imagen no ha llegado, se pinta en cuanto llegue
  R.taleDraw = (cv, save, art, t) => {
    const c = cv.getContext('2d'), put = (i) => c.drawImage(i, 0, 0, cv.width, cv.height); cv.dataset.art = art;
    const l = layers(save, art, t > 0 ? null : () => { if (cv.dataset.art === art) R.taleDraw(cv, save, art, t); });
    c.imageSmoothingEnabled = cv.width < W; c.fillStyle = '#1c1838'; c.fillRect(0, 0, cv.width, cv.height); if (!l) return;
    const move = (k0) => { if (cv.width === W) (R.TALE_ART[art][k0] || []).forEach(([k, ...a], i) => { if (t < 0 && k !== 'cinta') return; c.save(); FX[k](c, Math.max(0, t), R.rng(77 + i * 31), ...a); c.restore(); }); };
    put(l[0]); move('fondo'); if (l[1]) put(l[1]); move('fx');
  };
})();
