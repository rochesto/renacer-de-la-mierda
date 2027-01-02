// LAS ESCENAS DE LA HISTORIA, una por dibujo. Las pinta tools/dibujar.js con las piezas de tools/historia/piezas.js; qué es cada capa se explica allí, en pintar().
// amb: el color que tiñe las fábricas y cuánto. Miden 360 × 432. Donde pone { yo: 1 } va el primer humano, con la postura que dice R.TALE_ART (js/cuento.js)
const ESC = {};

// ---------- Piedra ----------
// Los robots se quedan con las fábricas y los humanos se van, con lo que pueden llevar
ESC['p-fabricas'] = () => ({ amb: [0x54507c, 0.4], capas: [
  { fn: () => {
    bandas([0x2c3054, 0x40426c, 0x5c5884, 0x84749c, 0xb094a4, 0xdcb8a8], 236, 3); nube(70, 54, 46, 0x6c6890, 0.6); nube(290, 96, 50, 0x9c88a8, 0.5);
    AMB = [0x84749c, 0.5]; for (let i = 0; i < 6; i++) { chimenea(18 + i * 65, 250, 12, 132); humo(18 + i * 65, 112, 13, 1.1, 0xb8a4b8, 0.5); } for (let i = 0; i < 3; i++) nave(-20 + i * 130, 254, 122, 40, { sierra: 4, on: 1 });
    AMB = [0x54507c, 0.3]; nave(-12, 322, 384, 74, { win: 0 }); for (const a of [14, 92, 236, 314]) { rc(a, 264, 30, 22, N(0x3c4058)); rc(a + 2, 266, 26, 18, LUZ); rc(a + 14, 266, 2, 18, N(0x3c4058)); } rc(132, 252, 96, 70, N(0x3c4058)); rc(137, 257, 86, 65, 0xffe0a0); for (let i = 0; i < 4; i++) rc(137, 257 + i * 5, 86, 1, 0xe0a468); halo(180, 300, 90, '255,210,140', 0.5);
    fill(P2([[-5, 318], [365, 318], [365, 440], [-5, 440]]), 0x54507c); fill(P2([[137, 320], [223, 320], [300, 372], [70, 372]]), 0xc49c94, 0.6); fill(P2([[-5, 368], [365, 360], [365, 440], [-5, 440]]), 0x3c3a60); rc(-5, 430, 370, 1, 0x2c2a4c); for (let i = 0; i < 6; i++) fill(P2([[8 + i * 66, 384], [40 + i * 66, 383], [36 + i * 66, 387], [2 + i * 66, 388]]), 0x6c6890);
  } },
  ...[92, 164, 212, 288].map((x) => fig(() => clon(x, 330, 84, { f: 1, arm: [[-19, -43], [-30, -45]], ojos: 'baja' }), 0xffe0b0, 0x6c78b8, 1)),
  fig(() => { humano(330, 418, 148, quien(3), { paso: 1, lleva: 'maleta', arm: [[-5, -69], [-9, -58]], ha: -1.2, viento: 1.4 }); humano(250, 420, 156, Object.assign(quien(8), { hat: '', long: true }), { paso: 1, pack: false, lleva: 'maleta', arm: [[-7, -70], [-12, -60]], ha: -0.9, viento: 1.4 }); }, 0xffd0a0, 0x7c88d0),
  fig(() => { criatura(196, 420, 88, 0x6ca8c0, 1); humano(128, 420, 158, Object.assign(quien(5), { beard: 1 }), { paso: 1, arm: [[-5, -69], [-9, -58]], ha: -1.2, viento: 1.4 }); humano(50, 422, 150, quien(12), { paso: 1, lleva: 'maleta', arm: [[-6, -70], [-11, -60]], ha: -1, viento: 1.4 }); }, 0xffd0a0, 0x7c88d0),
] });
// La misma casa, la misma calle, el mismo robot: tres cintas
ESC['p-copias'] = () => ({ amb: [0x3c4478, 0.2], capas: [
  { fn: () => {
    chapas(0, 0, 360, 432, 0x3c4474, 72, 62); for (const a of [20, 200]) { rc(a, 12, 140, 44, 0x2c3058); rc(a + 3, 15, 134, 38, 0x7c9cd4); for (let i = 1; i < 6; i++) rc(a + i * 23, 15, 2, 38, 0x2c3058); rc(a + 3, 33, 134, 2, 0x2c3058); }
    for (const a of [-4, 344]) celosia(a + 10, 0, a + 10, 432, 16, 40, 0x242850); for (const y of [64, 188, 318]) { rc(0, y, 360, 5, 0x242850); rc(0, y, 360, 1, 0x6c78b0); } tubo([[-5, 78], [365, 78]], 7, 0xb8c0d4);
    for (const y of [72, 196, 326]) for (let i = 0; i < 4; i++) { const x = 45 + i * 90, q = g.createLinearGradient(0, y, 0, y + 90); q.addColorStop(0, 'rgba(200,224,255,.34)'); q.addColorStop(1, 'rgba(200,224,255,0)'); g.fillStyle = q; g.fill(P2([[x - 6, y], [x + 6, y], [x + 40, y + 96], [x - 40, y + 96]])); rc(x - 8, y - 2, 16, 4, 0xf0f6ff); }
  } },
  { fn: () => {
    for (let i = 0; i < 4; i++) casaJ(17 + i * 90, 164, 0.76); cinta(-6, 168, 366, 168, 1.2, { suelo: 186, cosas: [], paso: 999 });
    for (let i = 0; i < 4; i++) { const x = 45 + i * 90; caja(x - 36, 284, 72, 10, 0x8c94ac, 0.12); rc(x - 36, 284, 72, 2, N(0xc4ccdc)); for (let j = 0; j < 4; j++) rc(x - 30 + j * 17, 289, 9, 1.4, 0xf0f0e4); arbol(x - 20, 284, 1.2); farola(x + 8, 284, 50); } cinta(-6, 298, 366, 298, 1.2, { suelo: 316, cosas: [], paso: 999 });
  } },
  ...[0, 1, 2, 3].map((i) => fig(() => clon(45 + i * 90, 424, 102, {}), 0xe8f2ff, 0x6c78c8, 1)),
  { fn: () => { cinta(-6, 414, 366, 414, 1.3, { suelo: 440, cosas: [], paso: 999 }); rc(0, 422, 360, 12, 0x242850); } },
] });
// Un solo robot, en un barco con su taller, hacia el continente
ESC['p-envio'] = () => ({ amb: [0x34305c, 0.3], capas: [
  { fn: () => {
    bandas([0x1c2050, 0x2c306c, 0x484484, 0x70589c, 0xa474a4, 0xdc98a0, 0xfcc89c], 224, 3); estrellas(12, 90, 110); halo(180, 214, 170, '255,214,160', 0.6); nube(80, 70, 44, 0x54508c, 0.6); nube(270, 110, 50, 0x80689c, 0.5); for (const [a, b, l, z] of [[150, 128, 60, 1], [232, 92, 50, 0.8], [88, 102, 34, 0.6], [292, 150, 40, 0.7]]) meteoro(a, b, l, z);
    fill(shp([[-20, 232, 1], [-20, 190], [20, 172], [52, 186], [92, 160], [126, 180], [168, 192], [214, 168], [252, 184], [300, 158], [340, 180], [380, 172], [380, 232, 1]]), 0x5c4880); fill(shp([[-20, 234, 1], [-20, 206], [40, 196], [90, 210], [150, 202], [220, 212], [290, 198], [380, 208], [380, 234, 1]]), 0x402f68);
    for (const [a, b] of [[36, 206], [104, 216], [122, 198], [196, 212], [262, 202], [318, 210]]) { halo(a, b, 9, '255,210,130', 0.8); rc(a - 1, b - 1, 2, 2, 0xffe8b0); }
    rc(0, 228, 360, 210, 0x38386c); { const r = R.rng(4); for (let i = 0; i < 150; i++) { const y = 229 + Math.pow(r(), 1.4) * 130, x = r() * 360, w = 5 + r() * 14, d = Math.abs(x - 180) < 60 - (y - 228) * 0.1; rc(x, y, w, 1, d ? 0xf0b0a0 : [0x4c4c84, 0x2a2a58, 0x60589c][Math.floor(r() * 3)]); } }
  } },
  { fn: () => { // la cubierta, con el contenedor del taller
    fill(P2([[180, 262], [392, 440], [-32, 440]]), 0x2c2c54); fill(P2([[180, 270], [376, 440], [-16, 440]]), 0x6c6c98); for (let i = -6; i < 7; i++) { g.strokeStyle = hx(0x50507c); g.lineWidth = 1; g.beginPath(); g.moveTo(180, 262); g.lineTo(180 + i * 34, 440); g.stroke(); } for (const b of [300, 334, 380]) rc(180 - (b - 262) * 1.1, b, (b - 262) * 2.2, 1, 0x50507c);
    for (const s of [-1, 1]) { T0([[180, 240], [180 + s * 100, 322], [180 + s * 224, 428]], 0xdce2ee, 3); T0([[180, 256], [180 + s * 100, 338], [180 + s * 224, 444]], 0xa4a8c8, 2); for (const t of [0, 0.3, 0.62, 0.95]) { const x = 180 + s * 190 * t, y = 240 + 158 * t; rc(x - 1.5, y, 3, 34, 0xdce2ee); } } halo(180, 236, 22, '255,120,100', 0.6); fill(oval(180, 236, 3, 3), 0xff7c64);
    taller(232, 396, 1.9); rc(232, 396, 148, 5, 0x242448); piedra(226, 404, 8, 0x8c8ca8);
  } },
  fig(() => robotEsp(136, 418, 172, { arm: [[-18, -44], [-22, -56]] }), 0xffc8a0, 0x7c88e0, 1.6),
] });
// No hay nada: piedras que caen, piedras en el suelo y un taller
ESC['p-taller'] = () => ({ amb: [0xd89c74, 0.16], capas: [
  { fn: () => {
    bandas([0x6c7ca4, 0x8c94ac, 0xb4a8ac, 0xd8b8a0, 0xf0c894, 0xfcd89c], 250, 3); fill(oval(84, 150, 22, 22), 0xfff4d4); halo(84, 150, 90, '255,240,200', 0.6); nube(280, 60, 44, 0xb4b0bc, 0.6);
    for (const [a, b, l, z] of [[196, 120, 84, 1.4], [292, 150, 50, 0.9], [60, 74, 44, 0.8], [138, 50, 36, 0.6], [330, 64, 34, 0.6]]) meteoro(a, b, l, z);
    fill(shp([[-20, 270, 1], [-20, 214], [60, 200], [130, 222], [200, 204], [280, 218], [380, 196], [380, 270, 1]]), 0xc49c8c); fill(wavy(246, 6, 0.03, 2), 0xb4846c); for (const [x, y, w] of [[60, 268, 30], [300, 262, 24], [188, 256, 18]]) crater(x, y, w, 0xb4846c); piedra(60, 270, 6, 0x8c6c64, 1); humo(60, 262, 9, 0.9, 0xf0dcc8, 0.5); piedra(300, 264, 5, 0x8c6c64, 1); humo(300, 258, 8, 0.8, 0xf0dcc8, 0.5);
    fill(wavy(288, 4, 0.025, 1), 0x9c6c5c); taller(196, 356, 2.05); rc(190, 354, 176, 5, N(0x5c4848)); rc(344, 236, 3, 36, N(0x6c7898)); fill(oval(345, 234, 9, 5, -0.5), N(0xdce2ee)); placa(300, 276, 0.9);
    fill(wavy(354, 2, 0.03, 2), 0x84584f); halo(262, 364, 90, '255,210,130', 0.3); matas3(0x6c4440, 3, 372, 430, 14, (x) => x < 90 || x > 200);
    for (const [x, y, r, c] of [[196, 384, 13, 0xb8bccc], [222, 388, 11, 0xe0a060], [212, 372, 9, 0x8cb4d4], [330, 392, 16, 0xa87c6c], [300, 406, 9, 0xb8bccc], [26, 340, 11, 0xa87c6c]]) { fill(oval(x + 3, y, r * 1.2, r * 0.3), 0x5c3a3c, 0.6); piedra(x, y, r, c); }
    sombras(0x4c2c34, 0.45, [[112, 402, 26, 14]], 1.2);
  } },
  fig(() => { robotH(112, 404, 184, { f: -1, arm: [[-17, -35], [-20, -46]], g1: -0.6, ab: 0.7, arm2: [[18, -36], [12, -27]], cab: [-0.4, 0.6, -0.08] }); }, 0xfff0c8, 0x8c9cd0),
  { fn: () => { piedra(153, 318, 12, 0xe0a060); } },
] });
// El generador y la primera ventana encendida
ESC['p-luz'] = () => ({ amb: [0x242458, 0.44], capas: [
  { fn: () => {
    bandas([0x101438, 0x181c4c, 0x242860, 0x343878, 0x50508c, 0x7c6c9c], 270, 3); estrellas(5, 130, 200); luna(60, 56, 16, 0xf0ecff); halo(60, 56, 60, '220,214,255', 0.26); meteoro(300, 70, 52, 0.9); meteoro(214, 46, 32, 0.6);
    fill(shp([[-20, 300, 1], [-20, 224], [50, 196], [110, 226], [170, 232], [240, 208], [300, 190], [380, 216], [380, 300, 1]]), 0x343468); fill(wavy(276, 5, 0.03, 1), 0x2c2c58); compuerta(298, 234, 0.3, 0);
    AMB = [0x242458, 0.24]; halo(262, 300, 130, '255,200,120', 0.5); casaJ(180, 362, 2.3, { win: [[8, 8, 14], [48, 8, 14]] }); rc(262, 306, 30, 54, N(0x8c9cb8)); rc(265, 309, 24, 51, N(0xc4ccdc)); rc(268, 314, 18, 14, LUZ); rc(284, 334, 2, 5, N(0x3c4058)); for (const a of [200, 292]) fill(P2([[a, 306], [a + 30, 306], [a + 46, 380], [a - 22, 380]]), 0xffd084, 0.12);
    fill(wavy(360, 2, 0.03, 2), 0x24244c); g.save(); g.clip(wavy(360, 2, 0.03, 2)); fill(oval(262, 378, 130, 26), 0x9c7468, 0.55); fill(oval(262, 372, 90, 14), 0xdca870, 0.5); g.restore(); matas3(0x1a1a3c, 8, 384, 428, 20);
    AMB = [0x242458, 0.16]; dinamo(56, 402, 1.9); T0([[86, 396], [124, 410], [150, 398]], 0x12122c, 3); T0([[178, 400], [196, 410], [214, 366], [214, 352]], 0x12122c, 3); rc(208, 340, 12, 14, N(0x444c70)); rc(211, 343, 6, 5, 0x7cf0a0);
  } },
  fig(() => robotH(146, 410, 168, { f: -1, arm: [[-15, -34], [-20, -25]], g1: 0, ab: 0.1, arm2: [[16, -33], [13, -22]], ojos: 'feliz', cab: [0.4, 0.2, 0.05] }), 0xffd8a0, 0x84ccff),
  { fn: () => { for (const [x, y, a] of [[176, 372, 0.5]]) { g.save(); g.translate(x, y); g.rotate(a); rc(-4, -5, 15, 10, 0xf4b844); rc(11, -3.6, 6, 2, 0xdce2ee); rc(11, 1.6, 6, 2, 0xdce2ee); g.restore(); } chispa(188, 376, 206, 358, 3); T0([[172, 372], [166, 392], [178, 404]], 0x12122c, 3); } },
] });
// Desde dentro del refugio, a contraluz: la compuerta entreabierta y, abajo, la casa encendida
ESC['p-refugio'] = () => { const A = CONTRA({ dark: 0x14122c, d: 0.8, rim: [[0xffd8a0, -1.6, -0.1, 0.9], [0x6c9cf0, 1.3, 0, 0.5]] }), X = 190, Y = 196; return { v: A.v, st: A.st, amb: [0x242458, 0.4], capas: [
  { fn: () => {
    bandas([0x141840, 0x1c2254, 0x2c3068, 0x444480, 0x685c90, 0x94749c], 250, 2); estrellas(21, 150, 190); luna(250, 96, 13, 0xf0ecff); halo(250, 96, 50, '220,214,255', 0.3); meteoro(150, 110, 50, 0.9); meteoro(214, 82, 30, 0.5);
    fill(shp([[40, 320, 1], [40, 240], [110, 226], [170, 244], [240, 232], [300, 214], [340, 230], [340, 340, 1]]), 0x343468); fill(wavy(262, 4, 0.04, 1), 0x2a2a58); halo(214, 262, 80, '255,206,120', 0.75); AMB = [0x242458, 0.2]; casaJ(192, 276, 0.68); dinamo(178, 276, 0.42); fill(oval(214, 282, 60, 7), 0xe0a870, 0.6); fill(wavy(290, 4, 0.05, 3), 0x1e1e44);
  } },
  { fn: () => { // el túnel: todo lo que no es la boca
    const P = new Path2D(); P.rect(-5, -5, 370, 445); P.addPath(oval(X, Y, 128, 134)); g.save(); g.clip(P, 'evenodd'); rc(-5, -5, 370, 445, 0x12102a); for (let i = 5; i > 0; i--) fill(oval(X, Y, 128 + i * 15, 134 + i * 15), [0, 0x34305c, 0x282450, 0x201c42, 0x1a1738, 0x161430][i]); for (let i = 0; i < 16; i++) { const a = i * 0.393 + 0.2; fill(oval(X + 138 * Math.cos(a), Y + 144 * Math.sin(a), 3.2, 3.2), 0x6c64a0); } g.lineWidth = 2; g.strokeStyle = hx(0xa08cc0); g.stroke(oval(X, Y, 129, 135)); for (const a of [0.9, 1.5, 2.1]) { g.strokeStyle = hx(0x0c0a20); g.lineWidth = 1.5; g.beginPath(); g.moveTo(X + 196 * Math.cos(a), Y + 200 * Math.sin(a)); g.lineTo(X + 330 * Math.cos(a), Y + 330 * Math.sin(a)); g.stroke(); } g.restore();
    fill(P2([[40, 330], [330, 330], [365, 440], [-5, 440]]), 0x16132e); fill(P2([[120, 330], [270, 330], [300, 440], [60, 440]]), 0x4c3c5c, 0.7); for (const b of [342, 364, 396]) rc(0, b, 360, 2, 0x0e0c22);
    // la hoja de la compuerta, corrida a un lado
    fill(oval(340, Y, 86, 142), 0x1c1a3c); fill(oval(346, Y, 78, 132), 0x2c2a54); for (let i = 0; i < 9; i++) { const a = 2 + i * 0.28; fill(oval(340 + 80 * Math.cos(a), Y + 136 * Math.sin(a), 2.6, 3.2), 0x6c64a0); } g.lineWidth = 2; g.strokeStyle = hx(0xc89c90); g.beginPath(); g.ellipse(340, Y, 86, 142, 0, 1.9, 4.4); g.stroke(); g.lineWidth = 7; g.strokeStyle = hx(0xa87838); g.stroke(oval(346, Y, 24, 30)); T0([[322, Y], [365, Y]], 0xa87838, 6);
    tubo([[-5, 40], [70, 40], [70, -5]], 10, 0x8c7cac); rc(18, 60, 26, 34, 0x242048); rc(22, 65, 18, 10, 0x3c8c94); rc(24, 82, 5, 5, 0xff6c5c); rc(33, 82, 5, 5, 0x6c6490);
  } },
  { fn: () => { capa(() => humano(112, 424, 250, { s: 3, h: 0, kind: 'ingeniero', scarf: 1, hat: '', long: true }, { f: -1, tank: 1, mask: 1, arm: [[-11, -76], [-20, -84]], ha: 0.8, arm2: [[2, -70], [1, -58]], viento: 0.3 })); } },
] }; };
// Por la mañana: huellas de botas alrededor de las máquinas
ESC['p-huellas'] = () => ({ amb: [0xf0b48c, 0.12], capas: [
  { fn: () => {
    bandas([0x7c9cc8, 0xa0b4cc, 0xc8c4c8, 0xecd0b8, 0xffdcac], 210, 3); fill(oval(300, 132, 22, 22), 0xfff8dc); halo(300, 132, 100, '255,244,200', 0.7); nube(80, 60, 44, 0xdce0e4, 0.7); nube(210, 92, 40, 0xf0e0d8, 0.6); meteoro(190, 54, 40, 0.7);
    fill(shp([[-20, 260, 1], [-20, 176], [40, 150], [90, 180], [160, 196], [240, 186], [320, 196], [380, 184], [380, 260, 1]]), 0xa89cac); AMB = [0xc8a8b0, 0.4]; compuerta(44, 186, 0.42, 0); AMB = [0xf0b48c, 0.08];
    fill(wavy(232, 3, 0.03, 1), 0xa8a87c); prensa(28, 272, 1.75, 0.7); horno(140, 272, 1.95, { hc: 0xf4ece8 }); cinta(112, 262, 152, 262, 1, { suelo: 272, cosas: [0xb8bccc] }); casaJ(284, 272, 1.25);
    fill(wavy(270, 2, 0.03, 2), 0xb49878); fill(wavy(330, 4, 0.02, 1), 0xa4886c); for (const b of [[40, 300, 40], [260, 318, 60], [120, 400, 70]]) fill(oval(b[0], b[1], b[2], 5), 0xc4a888, 0.6);
    // vienen de la ladera, dan la vuelta a la prensa y se van hacia la cámara
    const F = (u) => [26 + 196 * Math.sin(u * 2.7) - 30 * u, 284 + 152 * Math.pow(u, 1.25)]; for (let i = 0; i < 19; i++) { const u = i / 18, [x, y] = F(u), [a, b] = F(u + 0.01), d = Math.atan2(b - y, a - x), z = 0.7 + u * 1.3, q = i % 2 ? 1 : -1; huella(x - Math.sin(d) * q * 5 * z, y + Math.cos(d) * q * 3.4 * z, z, d + 1.57, 0x5c4440); }
    sombras(0x5c4440, 0.4, [[262, 396, 26, 14]], -2);
  } },
  fig(() => robotH(262, 400, 170, { arm: [[-18, -36], [-13, -28]], g1: 0.4, arm2: [[17, -33], [12, -24]], cab: [-2.2, 2.4, -0.2], boca: 'o', mira: -1.2 }), 0xfff4d0, 0x7c98d8, -1.3),
] });
// La puerta abierta y el cartel; el robot, a lo suyo
ESC['p-cartel'] = () => ({ amb: [0xf0b48c, 0.1], capas: [
  { fn: () => {
    bandas([0x7ca4d4, 0xa0bcd8, 0xc8d0d4, 0xf0dcc0], 200, 3); nube(60, 50, 40, 0xe8ecf0, 0.7); AMB = [0xc8b0b8, 0.3]; fill(wavy(206, 6, 0.03, 1), 0xa4a080); chimenea(20, 250, 12, 92); humo(20, 152, 12, 1, 0xf0ece8, 0.6);
    AMB = [0xf0b48c, 0.08]; fill(wavy(246, 2, 0.03, 1), 0x9ca474); horno(-16, 282, 1.9, { hc: 0xf4ece8 }); fill(wavy(280, 2, 0.03, 2), 0xb49878);
  } },
  fig(() => robotEsp(82, 330, 104, { f: 1, arm: [[-16, -44], [-10, -54]] }), 0xfff0c8, 0x7c98d8, 1),
  { fn: () => { // la casa, muy de cerca
    rc(132, -5, 235, 445, N(0xf0e4cc)); rc(132, -5, 5, 445, N(0xfff8e8)); rc(132, 118, 235, 5, N(0xd8c4a4)); fill(P2([[112, -5], [365, -5], [365, 44], [112, 44]]), N(0x4c78c0)); rc(112, 42, 255, 7, N(0x34548c)); rc(132, 49, 235, 8, 0x8c7c84, 0.4); fill(P2([[132, 49], [365, 49], [365, 60], [132, 60]]), 0x6c5c74, 0.35);
    rc(168, 92, 128, 348, N(0xffffff)); rc(174, 98, 116, 342, 0xffe8b4); { const q = g.createLinearGradient(0, 98, 0, 400); q.addColorStop(0, '#ffe8b0'); q.addColorStop(1, '#f8c484'); g.fillStyle = q; g.fillRect(174, 98, 116, 300); } rc(174, 380, 116, 60, 0xd89c68); for (const b of [392, 410]) rc(174, b, 116, 1, 0xb87c54); rc(290, 98, 6, 342, N(0x8c9cb8));
    // dentro: una lámpara, un estante, una cama y una mesa puesta
    rc(231, 98, 1.6, 26, 0x6c5c64); fill(P2([[222, 124], [242, 124], [248, 134], [216, 134]]), 0xf08444); halo(232, 142, 60, '255,246,200', 0.8); rc(182, 190, 44, 4, 0xb87c54); for (const [a, h, c] of [[186, 14, 0x6cb89c], [193, 18, 0xe46c58], [200, 12, 0x4c9cd0], [210, 16, 0xf4b844]]) rc(a, 190 - h, 6, h, c); rc(252, 166, 32, 26, 0x4c6c9c); rc(255, 169, 26, 20, 0x9cecff); rc(267, 169, 2, 20, 0x4c6c9c);
    rc(226, 332, 62, 30, 0xe8ecf4); rc(226, 340, 62, 24, 0x6c9cd8); rc(268, 326, 20, 10, 0xffffff); rc(226, 362, 62, 5, 0x8c5c44); for (const a of [228, 282]) rc(a, 366, 4, 16, 0x8c5c44); rc(180, 334, 38, 4, 0x9c6448); rc(184, 338, 3, 46, 0x7c4c3c); rc(211, 338, 3, 46, 0x7c4c3c); rc(190, 325, 9, 9, 0xe46c58); rc(199, 327, 3, 5, 0xe46c58); fill(oval(208, 333, 6, 1.6), 0xffffff); humo(194, 322, 5, 0.6, 0xffffff, 0.6);
    // ventana, rejilla y escalón
    rc(312, 150, 60, 66, N(0xffffff)); rc(317, 155, 50, 56, 0x9cd0f0); fill(P2([[330, 155], [344, 155], [324, 211], [317, 211], [317, 196]]), 0xdcf4ff, 0.7); rc(312, 216, 60, 6, N(0xd8c4a4)); rc(154, 428, 158, 12, N(0xc4c8d4)); rc(154, 428, 158, 2, N(0xf0f4fc));
    // el cartel, colgado de una cadena
    for (const s of [-44, 44]) T0([[232 + s * 0.2, 92], [232 + s, 216]], 0x6c7898, 1.6); rc(173, 218, 122, 74, 'rgba(60,30,40,.35)'); rc(168, 212, 122, 74, 0xf4b844); rc(172, 216, 114, 66, 0xfff6dc); for (let i = 0; i < 8; i++) fill(P2([[172 + i * 15, 216], [180 + i * 15, 216], [175 + i * 15, 222], [167 + i * 15, 222]]), 0x3c4058); for (const [a, b] of [[176, 277], [281, 277]]) fill(oval(a, b, 1.6, 1.6), 0x8c94ac);
  } },
  { px: (s) => { letra(s, 'ES PARA', 229, 229, '#2a3142', 2); letra(s, 'VOSOTROS', 229, 246, '#2a3142', 2); letra(s, 'EL HORNO QUEMA', 229, 267, '#d84c34', 1); } },
] });
// «Ya lo hemos copiado todo»: el archivo del robot, lleno de la misma casa
ESC['p-copiado'] = () => ({ amb: [0x242458, 0.4], capas: [
  { fn: () => {
    bandas([0x141438, 0x1c1c4c, 0x2c2a60, 0x443c78, 0x6c5088, 0x9c6c90], 300, 3); estrellas(17, 110, 180); AMB = [0x443c78, 0.5]; for (const [a, h] of [[16, 150], [40, 176]]) { chimenea(a, 330, 16, h, { fuego: 1 }); humo(a, 326 - h, 14, 1.3, 0x8c74a4, 0.45); } nave(-10, 336, 110, 66, { sierra: 3, on: 1 }); fill(wavy(326, 4, 0.03, 1), 0x34305c); fill(wavy(360, 3, 0.03, 2), 0x28244c);
    // el archivo: la misma casa, una y otra vez
    fill(P2([[226, 268], [88, 212], [88, 22], [346, 22], [346, 212]]), 0x6cd8ff, 0.1); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const x = 92 + i * 52, y = 26 + j * 47; fill(rrect(x, y, 46, 41, 2), 0x2c6cb0, 0.55 - j * 0.03); g.globalAlpha = 0.9; g.lineWidth = 1; g.strokeStyle = '#8ce4ff'; g.strokeRect(x + 0.5, y + 0.5, 45, 40); casaTrazo(x + 23, y + 32, 1.15, 0xd8f6ff, 1.2); g.globalAlpha = 1; }
  } },
  fig(() => robotH(262, 520, 330, { arm: [[-19, -36], [-27, -42]], g1: 0.2, ab: 0.8, ojos: 'triste', boca: 'recta', cab: [0, 0.6, 0.04] }), 0x9ce8ff, 0xffb890, 1.8),
  { yo: 1 },
] });
// Por la mañana: la bombona se queda junto a la puerta
ESC['p-bombona'] = () => ({ amb: [0xf0b48c, 0.12], capas: [
  { fn: () => {
    bandas([0x6c94cc, 0x94b0d0, 0xc4c4cc, 0xf0ccb0, 0xffdca4], 232, 3); fill(oval(206, 168, 24, 24), 0xfff8dc); halo(206, 168, 120, '255,240,190', 0.8); nube(290, 60, 44, 0xdce4ec, 0.7); nube(120, 92, 36, 0xf4e0d4, 0.6); meteoro(300, 110, 40, 0.7);
    AMB = [0xd8b0a8, 0.4]; grua(206, 262, 122, 60, 1, N(0xe89c38), { cae: 34 }); fill(wavy(244, 4, 0.03, 1), 0xa8a880); AMB = [0xf0b48c, 0.1]; horno(-8, 306, 2.6, { hc: 0xf8f0ec }); bobinas(146, 300, 1.2); fill(wavy(302, 2, 0.03, 2), 0xb89c78); fill(wavy(352, 3, 0.02, 1), 0xa88c6c); for (const b of [[90, 330, 50], [200, 390, 60], [40, 404, 40]]) fill(oval(b[0], b[1], b[2], 5), 0xccb090, 0.6); sombras(0x5c4440, 0.35, [[180, 400, 12, 22], [84, 372, 20, 12]], 1.4);
  } },
  fig(() => robotH(84, 376, 142, { f: -1, arm: [[-16, -35], [-22, -39]], ab: 0.6, ojos: 'feliz' }), 0xfff0c0, 0x7c98d8),
  { yo: 1 },
  { fn: () => { // la esquina de la casa, con lo que ya no hace falta
    rc(264, -5, 100, 445, N(0xf0e4cc)); rc(264, -5, 4, 445, N(0xfffaf0)); fill(P2([[246, -5], [365, -5], [365, 60], [246, 60]]), N(0x4c78c0)); rc(246, 58, 120, 7, N(0x34548c)); rc(264, 65, 100, 8, 0x6c5c74, 0.35); rc(264, 190, 100, 4, N(0xd8c4a4)); rc(322, 110, 50, 330, N(0xffffff)); rc(328, 116, 40, 324, 0xffe4ac); rc(328, 390, 40, 50, 0xd89c68);
    rc(290, 268, 3, 8, 0x6c7898); { const M = at2(294, 300, 1); T0(M([[-3, -30], [-14, -12], [-8, 8]]), 0x3c4460, 2.4); T0(M([[-3, -30], [12, -12], [10, 8]]), 0x3c4460, 2.4); part(shp(M([[-14, -2], [-10, -10], [8, -10], [13, -2], [9, 14], [-9, 14]])), 0x3c4460, { k: 1.4 }); part(oval(294, 308, 7.6, 7.6), 0xf08444, { k: 1.4 }); fill(oval(294, 308, 3.4, 3.4), 0x3c4460); for (let i = -1; i < 2; i++) rc(291, 307 + i * 2.6, 6, 1, 0xffc088); }
    fill(oval(300, 424, 34, 6), 0x5c4440, 0.45); for (const [a, c] of [[308, 0xc85c30], [287, 0xe8743c]]) { part(rrect(a - 12, 346, 24, 76, 9), c, { k: 2 }); rc(a - 5, 336, 10, 10, 0xc4c8d4); rc(a - 9, 333, 18, 4, 0x8c94ac); for (const b of [360, 400]) rc(a - 12, b, 24, 5, 0xc4c8d4); rc(a - 7, 372, 3, 22, mx(c, 0xffffff, 0.5)); } T0([[286, 334], [270, 356], [274, 400], [262, 424]], 0x3c4460, 3);
    fill(P2([[-5, 424], [365, 424], [365, 440], [-5, 440]]), 0x8c7058, 0);
  } },
] });
// Un dibujo que no está en ningún archivo
const MURO = (w0) => { bandas([0x8cb8dc, 0xb0cce0, 0xd8dcdc], 70, 2); AMB = [0xf0c49c, 0.06]; for (let i = 0; i < 4; i++) { fill(P2([[i * 92 - 6, 62], [i * 92 - 6, 16], [i * 92 + 86, 62]]), N(0x8c9cb8)); fill(P2([[i * 92 - 6, 62], [i * 92 - 6, 16], [i * 92 + 2, 20], [i * 92 + 2, 62]]), N(0xbce4f4)); } chapas(0, 60, 360, 320, w0, 90, 64); rc(0, 58, 360, 8, N(NAR)); rc(0, 66, 360, 2, 0x3c4058); };
ESC['p-mural'] = () => ({ amb: [0xf0c49c, 0.06], capas: [
  { fn: () => {
    MURO(0xe4dccc); AMB = [0xf0c49c, 0.06]; rc(0, 366, 360, 12, N(0xc4c8d4)); rc(0, 376, 360, 2, N(0x6c7490)); suelo(378, 0xb8ac9c, 0x9c9084); tubo([[345, 58], [345, 370]], 8, 0xc4c8d4); solPasea(196, 158, 1.6); for (const [a, b] of [[70, 110], [310, 300], [132, 300]]) for (let i = 0; i < 3; i++) fill(oval(a + i * 5, b + i * 9, 1.6, 4 - i), [0xf8963c, 0x3c5cb0, 0xe0504c][i]); for (const [x, c] of [[166, 0xffc838], [186, 0xe0504c], [204, 0x3c5cb0]]) { fill(oval(x + 2, 408, 11, 3), 0x8c7c74, 0.6); bote(x, 408, 1.1, c); } for (const [a, b, c] of [[150, 414, 0xffc838], [222, 420, 0x3c5cb0], [136, 402, 0xe0504c]]) fill(oval(a, b, 5, 2), c); sombras(0x6c5c5c, 0.35, [[62, 408, 14, 22], [290, 404, 24, 14]], 1.5);
  } },
  fig(() => robotH(288, 408, 168, { arm: [[-17, -36], [-12, -28]], g1: 0.3, boca: 'o', cab: [-0.4, -0.6, 0.1], mira: -0.8 }), 0xfff4d8, 0x8c9cd8, 1.3),
  { yo: 1 },
] });
// Perfecto: es el mismo
ESC['p-copia'] = () => ({ amb: [0xf0c49c, 0.06], capas: [
  { fn: () => {
    MURO(0xe4dccc); AMB = [0xf0c49c, 0.06]; rc(0, 366, 360, 12, N(0xc4c8d4)); rc(0, 376, 360, 2, N(0x6c7490)); suelo(378, 0xb8ac9c, 0x9c9084); rc(176, 66, 8, 302, N(0xc4c8d4)); rc(182, 66, 2, 302, N(0x8c94ac)); for (let b = 84; b < 360; b += 32) fill(oval(180, b, 1.5, 1.5), N(0x6c7490)); solPasea(90, 168, 1.28); solPasea(270, 168, 1.28);
    // el robot lo ha medido todo antes
    g.globalAlpha = 0.7; g.setLineDash([3, 3]); g.lineWidth = 1; g.strokeStyle = '#3c8cd0'; g.strokeRect(202.5, 112.5, 134, 140); g.beginPath(); g.moveTo(270, 104); g.lineTo(270, 262); g.moveTo(194, 168); g.lineTo(346, 168); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; for (const [x, c] of [[50, 0xffc838], [68, 0xe0504c], [32, 0x3c5cb0]]) { fill(oval(x + 2, 412, 11, 3), 0x8c7c74, 0.6); bote(x, 412, 1.1, c); } sombras(0x6c5c5c, 0.35, [[146, 410, 14, 20], [276, 408, 24, 14]], 1.5);
  } },
  fig(() => { robotH(272, 412, 170, { arm: [[-18, -46], [-22, -58]], ab: 0.1, ojos: 'feliz', cab: [0, 0, 0.06] }); ink([[230, 322], [238, 300]], 3, 0x8c5c3c); part(shp([[235, 302, 1], [241, 304, 1], [243, 290]]), 0xffc838); }, 0xfff4d8, 0x8c9cd8, 1.3),
  { yo: 1 },
] });
// «Alguien llama»: sale del refugio y se planta delante de la primera casa. Al fondo, las fábricas trabajando
ESC['p-llama'] = () => ({ amb: [0x342860, 0.42], capas: [
  { fn: () => {
    bandas([0x181438, 0x241c4c, 0x342860, 0x503874, 0x784c84, 0xa8648c, 0xd88488, 0xf8ac84], 300, 3); estrellas(9, 90, 140); luna(318, 40, 13, 0xf0ecff); halo(318, 40, 54, '220,214,255', 0.28); nube(250, 92, 40, 0x6c4880, 0.6); nube(60, 170, 44, 0xb06c94, 0.45);
    for (const [a, b, l, z] of [[130, 74, 62, 1.15], [36, 110, 40, 0.8], [52, 34, 30, 0.6], [226, 46, 26, 0.5]]) meteoro(a, b, l, z);
    fill(wavy(262, 9, 0.035, 1.1), 0x94587c);
    // fábricas al fondo, más lejos y más teñidas
    AMB = [0x6c4478, 0.5]; grua(206, 300, 176, 84, -1, N(0xf4b844), { cae: 46, t: 0.8 }); for (const [a, h] of [[66, 128], [84, 146], [102, 120]]) { chimenea(a, 300, 12, h, { fuego: 1 }); humo(a, 296 - h, 15, 1.1, 0xa87498, 0.45); } nave(54, 300, 74, 52, { sierra: 4, on: 1 });
    AMB = [0x483464, 0.34]; horno(118, 314, 1.3, { hc: 0xa07498 }); bobinas(262, 232, 1.9); chispa(283, 153, 304, 138, 2); chispa(307, 138, 330, 153, 5); tubo([[118, 306], [100, 306], [100, 318]], 6, 0xc4c8d4);
    // el refugio: una compuerta de acero en la ladera
    fill(shp([[-20, 340, 1], [-20, 196], [6, 190], [30, 214], [58, 238], [78, 280], [104, 320, 1], [104, 340, 1]]), 0x483460); fill(shp([[-20, 340, 1], [-20, 240], [10, 236], [26, 262], [20, 340, 1]]), 0x3c2c54);
    { const X = 30, Y = 290; halo(X, Y, 48, '140,230,255', 0.28); fill(oval(X, Y, 27, 27), 0x6c6488); fill(oval(X, Y, 23.5, 23.5), 0x2c2444); fill(oval(X, Y, 20, 20), 0xa8ecf8); fill(P2([[X - 20, Y + 13], [X + 20, Y + 13], [X + 20, Y + 24], [X - 20, Y + 24]]), 0x483460); rc(X - 16, Y + 5, 32, 2, 0x6cb8d0); rc(X - 18, Y + 11, 36, 2, 0x2c2444); for (let i = 0; i < 8; i++) { const a = i * 0.785; fill(oval(X + 25.3 * Math.cos(a), Y + 25.3 * Math.sin(a), 1.4, 1.4), 0xc4c0dc); } fill(oval(X - 32, Y - 2, 8, 24), 0x8c84a8); fill(oval(X - 34, Y - 2, 6, 22), 0x5c5478); rc(X - 38, Y - 4, 8, 2, 0xf4b844); fill(shp([[X - 3, Y + 11, 1], [X - 2.6, Y], [X, Y - 4], [X + 3, Y], [X + 3.4, Y + 11, 1]]), 0x2c2444); fill(oval(X + 0.2, Y - 7, 2.6, 3), 0x2c2444); }
    fill(wavy(312, 4, 0.02, 1), 0x4c3458);
    // la casa
    AMB = [0x342860, 0.34]; halo(262, 300, 120, '255,190,110', 0.4); { const x = 190, y = 378, z = 2.5; casaJ(x, y, z, { win: [[54, 7, 15]] }); }
    rc(206, 262, 96, 118, N(0xffffff)); { const q = g.createLinearGradient(0, 266, 0, 380); q.addColorStop(0, '#fff0b8'); q.addColorStop(0.6, '#ffd484'); q.addColorStop(1, '#f8b468'); g.fillStyle = q; g.fillRect(210, 266, 88, 112); } rc(210, 346, 88, 1, 0xf0b468); rc(210, 347, 88, 31, 0xe8a868); rc(216, 284, 22, 2, 0xc8b0a0); rc(219, 274, 6, 10, 0x6cb89c); rc(227, 277, 8, 7, 0x6ca0d8); rc(276, 276, 18, 13, 0x4c6c9c); rc(278, 278, 14, 9, 0x9cecff); rc(298, 266, 4, 112, N(0x8c9cb8)); // puerta corredera, metida en la pared
    rc(304, 300, 8, 12, N(0x444c70)); rc(306, 302, 4, 4, 0x7cf0a0);
    fill(wavy(374, 2, 0.03, 2), 0x342848); g.save(); g.clip(wavy(374, 2, 0.03, 2)); fill(poly([[210, 372], [298, 372], [330, 440], [110, 440]]), 0x8c5458, 0.85); fill(poly([[218, 372], [290, 372], [304, 440], [150, 440]]), 0xd08c60, 0.8); halo(246, 384, 90, '255,200,120', 0.35); for (const [a, b] of [[392, 1], [412, 1.5]]) rc(0, a, AW, b, 0x281c40); g.restore();
    const fuera = (x, y) => x < 200 - (y - 372) * 1.4 || x > 306 + (y - 372) * 0.6; matas3(0x4c3858, 8, 380, 390, 10, fuera); matas3(0x1c1430, 4, 418, 434, 24, fuera); sombras(0x181030, 0.5, [[90, 400, 12, 28]], -1.6);
  } },
  { fn: () => { V = Object.assign({}, DET.v, { rim: [[0xffe0a0, 1.2, 0, 0.9], [0xffcc88, -1, 0, 0.7]] }); capa(() => robotH(254, 394, 146, { arm: [[-20, -37], [-28, -42]], g1: 0.1, ab: 0.7, cab: [-0.6, 0.4, -0.05] })); } },
  { yo: 1 },
] });
// «Se corre la voz»: de día, las máquinas en cadena. El primer humano y el robot miran lo que han levantado
ESC['p-idea'] = () => ({ amb: [0xe8a07c, 0.1], capas: [
  { fn: () => {
    bandas([0x5c7cb4, 0x7c98c4, 0xa4b4cc, 0xd0c4c0, 0xf4ccA0, 0xffdc9c], 236, 3); fill(oval(262, 168, 26, 26), 0xfff6d4); halo(262, 168, 110, '255,240,190', 0.6); nube(70, 120, 50, 0xe8dcdc, 0.7); nube(300, 92, 40, 0xe8dcdc, 0.6); nube(190, 60, 34, 0xc4cce0, 0.6);
    for (const [a, b, l, z] of [[108, 78, 60, 1], [212, 40, 34, 0.65], [36, 44, 30, 0.55]]) meteoro(a, b, l, z);
    fill(shp([[-20, 300, 1], [-20, 196], [30, 168], [70, 190], [110, 160], [160, 200], [230, 212], [300, 196], [380, 210], [380, 300, 1]]), 0xa8a0b4); fill(wavy(214, 6, 0.03, 2), 0x98b088);
    AMB = [0xd8b0a0, 0.42]; grua(40, 236, 108, 62, 1, N(0xe89c38), { cae: 30 }); chimenea(150, 232, 10, 72, { fuego: 0 }); humo(150, 156, 12, 1, 0xf0e4e0, 0.6); nave(120, 234, 56, 26, { sierra: 4 }); nave(286, 232, 60, 24, { sierra: 3, c: 0xd8dce8 }); for (const a of [304, 326]) { chimenea(a, 210, 9, 46); humo(a, 160, 10, 0.9, 0xf0e4e0, 0.55); }
    fill(wavy(236, 3, 0.03, 1), 0x8cac78);
    // la cadena: prensa, horno, prensa, unidas por cintas; bobinas y casas
    AMB = [0xe8a07c, 0.06]; prensa(104, 282, 1.2, 0.9); horno(170, 282, 1.35, { hc: 0xf4ece8 }); fusor(250, 282, 1.25); bobinas(300, 282, 1.3); chispa(315, 231, 328, 220, 2); chispa(332, 220, 345, 231, 5); poste(12, 282, 96, N(0x6c7898)); cable(22, 192, 110, 212, 10, 0x4c4c6c); cable(-8, 186, 2, 192, 4, 0x4c4c6c);
    fill(wavy(284, 2, 0.03, 1), 0x78a06c); cinta(-6, 298, 366, 298, 1.05, { suelo: 314, cosas: [], paso: 999 }); fill(wavy(313, 2, 0.04, 2), 0x6c9464); for (const [a, b] of [[24, 322], [66, 330], [300, 320], [338, 332]]) { fill(oval(a, b, 7, 6), 0x548454); fill(oval(a + 6, b + 1, 5, 4), 0x649860); }
    for (const [a, b, z, c] of [[196, 120, 1, 0xb8bccc], [236, 186, 0.8, 0xe0a060]]) dron(a, b, z, c);
    // el mirador: pasarela de chapa
    fill(P2([[-5, 386], [365, 386], [365, 440], [-5, 440]]), 0x5c6484); rc(-5, 384, 370, 5, 0xdce2ee); rc(-5, 389, 370, 2, 0x3c4468); for (let i = 0; i < 24; i++) { const a = i * 16 - 4; fill(P2([[a, 394], [a + 8, 394], [a + 2, 404], [a - 6, 404]]), 0xf4b844); } rc(-5, 404, 370, 1, 0x3c4468); for (const a of [12, 108, 204, 300]) fill(oval(a, 420, 1.8, 1.8), 0xa4acc8);
  } },
  { yo: 1 },
  { fn: () => { V = Object.assign({}, DET.v, { rim: [[0xfff0c0, 1.2, -0.3, 0.95], [0x7c98d8, -1, 0, 0.45]] }); capa(() => robotH(222, 396, 172, { f: -1, arm: [[-16, -33], [-12, -24]], arm2: [[17, -33], [14, -22]], ojos: 'feliz', cab: [0, 0, 0.05] })); } },
  { fn: () => { st = { dark: 0x241840, lw: 0 }; for (const a of [-2, 88, 178, 268, 356]) rc(a, 346, 3, 42, 0xdce2ee), rc(a + 2, 346, 1, 42, 0x8c98b8); rc(-5, 344, 370, 4, 0xf4b844); rc(-5, 347, 370, 1, 0xa87434); rc(-5, 364, 370, 2, 0xdce2ee); } },
] });
// La radio: cada noche se abre otra compuerta
ESC['p-radio'] = () => ({ amb: [0x242458, 0.4], capas: [
  { fn: () => {
    // por la ventana: la ladera con sus compuertas y, abajo, las fábricas
    bandas([0x141840, 0x1c2254, 0x2c3068, 0x443f7c, 0x6c5c90, 0x9c749c], 220, 2); estrellas(8, 130, 130); luna(300, 50, 13, 0xf0ecff); halo(300, 50, 50, '220,214,255', 0.3); meteoro(210, 66, 46, 0.8); AMB = [0x2c2c60, 0.3];
    fill(shp([[20, 300, 1], [20, 214], [80, 176], [140, 122], [190, 96], [240, 120], [290, 108], [380, 150], [380, 300, 1]]), 0x38346c); fill(shp([[120, 300, 1], [170, 230], [230, 200], [290, 216], [380, 190], [380, 300, 1]]), 0x2c2a5a); for (const [x, y, z, a] of [[196, 146, 0.42, 1], [262, 158, 0.46, 1], [150, 196, 0.44, 1], [316, 184, 0.5, 0], [224, 214, 0.52, 1], [298, 236, 0.56, 1]]) compuerta(x, y, z, a);
    fill(wavy(258, 3, 0.04, 2), 0x24224c); AMB = [0x342c60, 0.3]; horno(150, 274, 0.8, { hc: 0x8c74a4 }); nave(206, 274, 60, 22, { sierra: 3 }); casaJ(284, 274, 0.6);
  } },
  { fn: () => { // la sala de radio
    const P = new Path2D(); P.rect(-5, -5, 370, 445); P.addPath(rrect(122, 26, 220, 232, 12)); g.save(); g.clip(P, 'evenodd'); chapas(-5, -5, 370, 445, 0x3c3864, 74, 70); g.restore(); g.lineWidth = 8; g.strokeStyle = hx(0x6c6898); g.stroke(rrect(122, 26, 220, 232, 12)); g.lineWidth = 2; g.strokeStyle = hx(0xa4a0cc); g.stroke(rrect(118, 22, 228, 240, 15)); rc(229, 28, 6, 228, 0x6c6898); tubo([[-5, 30], [60, 30], [60, 140], [-5, 140]], 9, 0x9c94bc); halo(66, 200, 130, '255,200,130', 0.4);
    // la consola
    AMB = [0x242458, 0.18]; fill(P2([[176, 330], [365, 312], [365, 440], [158, 440]]), N(0x54588c)); fill(P2([[176, 330], [365, 312], [365, 324], [172, 344]]), N(0x8c94c4)); pantalla(246, 268, 96, 46, 0x1c4454); rc(240, 318, 112, 4, N(0x3c4058)); for (const [a, b, c] of [[206, 360, 0xff6c5c], [224, 358, 0xffc850], [242, 356, 0x7cf0a0], [206, 378, 0x7cd8ff], [224, 376, 0xffc850]]) { fill(oval(a, b, 6, 5), N(0x2c3050)); fill(oval(a, b, 4, 3.2), c); } for (const a of [272, 300, 328]) { fill(oval(a, 366, 11, 11), N(0x2c3050)); part(oval(a, 365, 8.6, 8.6), N(0xc4c8d4)); T0([[a, 365], [a + 4, 359]], 0xe46c58, 2); } for (let i = 0; i < 7; i++) rc(262 + i * 12, 398, 7, 12 + (i * 5) % 16, N(0xb8bccc)); rc(192, 236, 4, 92, N(0x8c94b0)); fill(oval(194, 234, 3, 3), 0xff6c5c);
  } },
  { yo: 1 },
  { fn: () => { // el micrófono
    part(limb([[196, 344], [206, 300], [196, 262], [178, 246]], [5, 4, 4, 4]), 0x8c94b0); part(shp([[160, 232, 1], [176, 226, 1], [188, 248, 1], [172, 256, 1]]), 0x3c4460, { k: 1.6 }); for (const a of [0, 1, 2]) T0([[163 + a * 4, 236 + a * 6], [177 + a * 4, 230 + a * 6]], 0x9ca4c8, 1.4); rc(176, 338, 42, 6, 0x3c4460); } },
] });


// ---------- Desierto ----------
// Compuertas medio enterradas, y una antena que gira
ESC['d-arena'] = () => ({ amb: [0xf0a860, 0.2], capas: [
  { fn: () => {
    bandas([0x5c94bc, 0x84a8bc, 0xb4bcb0, 0xe4cc9c, 0xfcd48c], 220, 3); fill(oval(86, 92, 24, 24), 0xfffae0); halo(86, 92, 110, '255,246,200', 0.7); for (const [a, b, l, z] of [[250, 66, 50, 0.9], [330, 110, 36, 0.6], [190, 40, 30, 0.5]]) meteoro(a, b, l, z);
    fill(wavy(206, 9, 0.022, 1), 0xe8b878); AMB = [0xe8b878, 0.5]; compuerta(250, 212, 0.5, 0); for (const [x, y] of [[306, 200], [200, 204]]) { rc(x, y - 26, 2, 30, N(0x6c7898)); fill(oval(x + 1, y - 27, 8, 4.6, -0.6), N(0xdce2ee)); } fill(wavy(222, 7, 0.03, 2.6), 0xdca460);
    AMB = [0xe0a860, 0.26]; tubo([[-5, 244], [60, 244], [60, 262]], 9, 0xc4b0a0); compuerta(62, 262, 1.15, 0, 0xa898a0); fill(shp([[-20, 330, 1], [-20, 262], [30, 268], [64, 276], [110, 262], [160, 268], [160, 330, 1]]), 0xd49850); fill(shp([[-20, 330, 1], [-20, 284], [40, 282], [100, 276], [170, 282], [250, 262], [300, 256], [380, 268], [380, 330, 1]]), 0xcc9048);
    // las piezas, recién descargadas
    AMB = [0xe0a860, 0.1]; grua(330, 334, 152, 82, 1, N(0xf4b844), { cae: 52, t: 0.9 }); caja(262, 300, 40, 30, 0x4c9cd0, 0.16); for (let i = 1; i < 5; i++) rc(262 + i * 7, 302, 1, 26, N(0x3c7cac)); caja(304, 296, 46, 34, 0xe46c58, 0.16); for (let i = 1; i < 6; i++) rc(304 + i * 7, 298, 1, 30, N(0xb85444)); caja(274, 274, 46, 26, 0xf4b844, 0.16); rc(292, 274, 8, 26, N(0xc88c30));
    fill(wavy(326, 4, 0.025, 0.4), 0xbc7c3c); fill(wavy(372, 5, 0.02, 2), 0xa86c34); for (let i = 0; i < 9; i++) ink([[20 + i * 40, 352 + (i * 17) % 50], [50 + i * 40, 348 + (i * 17) % 50], [84 + i * 40, 353 + (i * 17) % 50]], 1, 0xd89c54);
    // la antena grande, que le sigue con la mirada
    AMB = [0xe0a860, 0.14]; celosia(34, 420, 34, 322, 12, 8, N(0x6c7898)); fill(oval(34, 320, 8, 8), N(0x444c70)); g.save(); g.translate(34, 312); g.rotate(0.5); part(shp([[-30, 0, 1], [30, 0, 1], [22, 16], [0, 22], [-22, 16]]), N(0xdce2ee), { k: 2.4 }); fill(oval(0, 0, 30, 7), N(0xf4f6fc)); T0([[-16, 0], [0, -24], [16, 0]], N(0x6c7898), 1.6); fill(oval(0, -25, 3.4, 3.4), 0xff6c5c); g.restore(); fill(shp([[-20, 440, 1], [-20, 404], [30, 400], [80, 414], [120, 440, 1]]), 0x94582c); sombras(0x6c3c24, 0.45, [[200, 404, 26, 14]], 1.4);
  } },
  fig(() => { robotH(200, 408, 168, { arm: [[-20, -36], [-16, -27]], g1: -0.4, arm2: [[18, -36], [12, -27]], boca: 'recta', cab: [-0.4, 0, -0.03] }); }, 0xfff4cc, 0x8cb0d8),
  { fn: () => { caja(166, 348, 46, 30, 0x8cb4d4, 0.2); rc(166, 360, 46, 3, 0x4c6c9c); for (const a of [170, 204]) fill(oval(a, 353, 1.4, 1.4), 0x3c4468); for (const [a, b] of [[172, 352], [207, 352]]) part(oval(a, 378, 5, 3.6), 0xf4b844, { k: 1 }); } },
] });
// El plano de la plaza, recién sacado de debajo de la puerta
ESC['d-plano'] = () => ({ amb: [0x54304c, 0.3], capas: [
  { fn: () => {
    chapas(-5, -5, 370, 300, 0x74485c, 72, 66); rc(90, -5, 180, 189, 0x3c2440); chapas(98, -5, 164, 181, 0xb07c5c, 82, 52); g.save(); g.beginPath(); g.rect(98, 146, 164, 14); g.clip(); for (let i = 0; i < 13; i++) fill(P2([[98 + i * 15, 146], [106 + i * 15, 146], [98 + i * 15, 160], [90 + i * 15, 160]]), 0x3c2440); g.restore(); rc(246, 72, 6, 30, 0x54384c); rc(244, 70, 10, 4, 0x8c94ac); pantalla(20, 90, 48, 32, 0x24487c); casaTrazo(44, 115, 1.1, 0x6cc8f0); caja(300, 112, 60, 74, 0x8c6c94, 0.2); for (const b of [130, 150, 170]) rc(300, b, 60, 2, 0x4c3454); for (const [a, c] of [[308, 0x6cb89c], [322, 0xe46c58], [338, 0x4c9cd0]]) rc(a, 102, 9, 10, N(c));
    // la rendija: luz de fuera y la sombra de unos pies
    suelo(184, 0x5c3850, 0x482a44); rc(98, 177, 164, 7, 0xffe0a0); halo(180, 182, 120, '255,214,140', 0.6); fill(P2([[98, 184], [262, 184], [330, 290], [30, 290]]), 0xffdc98, 0.34); for (const a of [150, 180]) { rc(a, 177, 16, 7, 0x3c2440); fill(P2([[a, 184], [a + 16, 184], [a + 12, 270], [a - 18, 270]]), 0x2c1834, 0.55); }
  } },
  { fn: () => papel(182, 326, 300, 204, -0.05, 0x2c64b0, () => {
    for (let i = -7; i < 8; i++) rc(i * 21, -106, 1, 212, 0x4478c0); for (let i = -5; i < 6; i++) rc(-150, i * 21, 300, 1, 0x4478c0); const W2 = 0xe4f4ff; g.strokeStyle = hx(W2); g.lineWidth = 2; g.strokeRect(-143, -96, 286, 192);
    // la plaza: fuente, gente, palmeras y los toldos, lo único en color
    T0([[-128, 52], [0, 54], [128, 52]], W2, 2); for (const a of [-116, -58, 0, 58, 116]) { T0([[a, 52], [a, -42]], W2, 2); } const TO = [[-116, -58, 0xff6c5c], [-58, 0, 0xffc838], [0, 58, 0x58d0a0], [58, 116, 0xb884f0]]; for (const [a, b, c] of TO) { const m = (a + b) / 2, P = P2([[a, -42], [m - 8, -74], [m + 10, -72], [b, -42], [m + 12, -30], [m - 10, -31]]); fill(P, c); fill(P2([[m - 8, -74], [m + 10, -72], [m + 12, -30], [m - 10, -31]]), mx(c, 0xffffff, 0.45)); g.lineWidth = 1.6; g.strokeStyle = hx(W2); g.stroke(P); fill(P2([[m - 20, 52], [m + 20, 52], [m + 10, 42], [m - 10, 42]]), c, 0.55); }
    ro(0, 40, 15, W2, 2); T0([[-22, 52], [-15, 40], [15, 40], [22, 52]], W2, 2); T0([[0, 38], [-4, 18], [-12, 24]], W2, 1.6); T0([[0, 38], [4, 16], [12, 24]], W2, 1.6); for (const [a, z] of [[-92, 1], [-76, 0.72], [44, 1], [84, 1], [98, 0.7]]) { ro(a, 26 + (1 - z) * 20, 4 * z, W2, 1.6); T0([[a, 30 + (1 - z) * 18], [a, 42]], W2, 1.6); T0([[a - 5 * z, 51], [a, 42], [a + 5 * z, 51]], W2, 1.6); T0([[a - 6 * z, 36], [a, 34], [a + 6 * z, 33]], W2, 1.4); }
    T0([[-128, 62], [128, 62]], W2, 1); for (const a of [-128, 128]) T0([[a, 58], [a, 66]], W2, 1);
  }) },
  { px: (s) => { s.save(); s.translate(182, 326); s.rotate(-0.05); s.imageSmoothingEnabled = false; letra(s, 'SI TU FABRICA SABE HACER ESTO,', 0, 72, '#e4f4ff', 2); letra(s, 'SALIMOS', 0, 85, '#ffe070', 2); s.restore(); } },
  { fn: () => { V = Object.assign({}, DET.v, luzDe(0xffe0a8, 0x8c9cf0, 1.6)); capa(() => { for (const [x, y, a, f] of [[36, 384, 0.2, 1], [330, 368, -0.2, -1]]) { g.save(); g.translate(x, y); g.scale(f, 1); part(limb([[-60, 104], [-34, 62], [-8, 24]], [30, 34, 28]), BOT.chapa, { k: 3 }); T0([[-20, 16], [4, 34]], BOT.chapa2, 4); pinza(0, 10, 15, BOT.amarillo, 2.2 + a, 2.4, 0.3); g.restore(); } }); } },
] });
// «Turno de noche»: la fábrica de vidrio trabaja a oscuras y la gente se acerca a mirar
ESC['d-noche'] = () => { const rimL = [[0xffc468, 1.5, -0.2, 1], [0xff8c40, 2.6, 0, 0.35]], rimR = [[0xffc468, -1.5, -0.2, 1]], A = CONTRA({ dark: 0x1a0c26, d: 0.78, rim: rimL }), C1 = 0x3c1838, C2 = 0x2a102e, C3 = 0x1c0a24; return { v: A.v, st: A.st, capas: [
  { fn: () => {
    bandas([0x1c0e30, 0x2a1238, 0x42183c, 0x642440, 0x8c3440], 400, 2); AMB = [C2, 0.72];
    // los ventanales del techo, con el desierto y las piedras detrás
    for (const [a, w] of [[14, 74], [272, 74]]) { rc(a, 44, w, 92, 0x141034); g.save(); g.beginPath(); g.rect(a, 44, w, 92); g.clip(); const r = R.rng(a); for (let i = 0; i < 22; i++) rc(a + r() * w, 44 + r() * 70, 1, 1, 0xe8dcff); meteoro(a + 26, 86, 46, 0.7); fill(wavy(122, 6, 0.05, a), 0x3c2048); g.restore(); for (let i = 0; i <= 3; i++) rc(a + i * w / 3 - 1, 44, 2, 92, C1); rc(a, 88, w, 2, C1); rc(a - 2, 42, w + 4, 3, C1); rc(a - 2, 135, w + 4, 3, C1); }
    halo(196, 250, 230, '255,130,50', 0.6); halo(196, 300, 130, '255,200,110', 0.55);
    // la boca del horno, al fondo
    fill(rrect(118, 176, 156, 190, 10), 0x5c2434); fill(rrect(124, 182, 144, 190, 8), 0x3c1630); { const P = new Path2D(); P.moveTo(136, 372); P.lineTo(136, 262); P.arc(196, 262, 60, Math.PI, 0); P.lineTo(256, 372); P.closePath(); fill(P, 0xa03c30); g.save(); g.clip(P); fill(oval(196, 330, 56, 92), 0xd85c34); fill(oval(196, 346, 46, 70), 0xf48c40); fill(oval(196, 360, 36, 46), 0xffc060); g.restore(); } for (let i = 0; i < 9; i++) { const a = Math.PI + i * Math.PI / 8; fill(oval(196 + 66 * Math.cos(a), 262 + 66 * Math.sin(a), 2, 2), 0xa85444); }
    // vigas, tuberías y grúa puente
    for (const a of [100, 284]) { celosia(a, 20, a, 372, 9, 34, C2); } celosia(-10, 28, 370, 28, 12, 30, C3); rc(-10, 20, 380, 4, C3); rc(160, 18, 72, 20, C3); for (const a of [168, 180, 212, 224]) fill(oval(a, 38, 4, 4), C1); rc(172, 24, 48, 2, 0xd8843c); tubo([[-10, 156], [60, 156], [60, 176], [118, 176]], 9, 0xc4a0a8); tubo([[370, 170], [318, 170], [318, 196], [274, 196]], 9, 0xc4a0a8); for (const [a, b] of [[40, 156], [340, 170]]) rc(a, b - 7, 4, 14, 0x6c3c4c);
    for (const a of [152, 240]) rc(a, 38, 1.6, 62, C3); rc(148, 96, 96, 7, C3); // cadenas y balancín
  } },
  { fn: () => { // la cuchara vuelca el vidrio
    st = { dark: C3, lw: 0 }; const X = 196, Y = 142; halo(X + 6, Y + 2, 80, '255,190,90', 0.6);
    for (const s of [-1, 1]) rc(X + s * 46 - 2, 100, 4, 40, 0x2c1230); g.save(); g.translate(X, Y); g.rotate(0.3); fill(P2([[-44, -32], [44, -32], [36, 34], [-36, 34]]), 0x3c1a34); fill(P2([[18, -32], [44, -32], [36, 34], [14, 34]]), 0x6c2c38); for (const b of [-20, 14]) rc(-42 + (b > 0 ? 5 : 0), b, 84 - (b > 0 ? 10 : 0), 5, 0x7c3c3c); fill(oval(0, -32, 44, 7), 0xffb850); fill(oval(2, -32, 36, 4.6), 0xfff0a8); fill(P2([[36, -37], [54, -33], [44, -22]]), 0x6c2c38); g.restore();
    fill(shp([[228, 124, 1], [240, 122], [247, 132], [245, 200], [243, 318, 1], [231, 318, 1], [233, 200], [234, 138]]), 0xff9838); fill(shp([[232, 126, 1], [240, 128], [242, 140], [241, 200], [240, 318, 1], [234.4, 318, 1], [236, 200], [237, 140]]), 0xfff2b0); halo(238, 316, 70, '255,220,130', 0.8);
  } },
  { fn: () => { // el suelo de chapa y el molde
    fill(P2([[-5, 356], [365, 356], [365, 440], [-5, 440]]), 0x2c1030); fill(oval(214, 396, 150, 34), 0x6c2834); fill(oval(218, 392, 102, 23), 0xa84834); for (const b of [370, 388, 410]) rc(0, b, AW, 1, 0x1c0a24); for (let i = -4; i < 6; i++) { g.strokeStyle = hx(0x1c0a24); g.lineWidth = 1; g.beginPath(); g.moveTo(196 + i * 34, 356); g.lineTo(196 + i * 62, 440); g.stroke(); }
    fill(P2([[170, 316], [292, 316], [284, 366], [178, 366]]), 0x3c1630); fill(P2([[262, 316], [292, 316], [284, 366], [258, 366]]), 0x5c2434); rc(166, 312, 130, 7, 0x8c4438); rc(174, 314, 114, 4, 0xffd878); rc(200, 314, 70, 3, 0xfff6c8); for (const a of [184, 208, 232, 256]) rc(a, 326, 10, 32, 0x281030);
    { const r = R.rng(14); for (let i = 0; i < 120; i++) { const a = -Math.PI * (0.08 + r() * 0.84), t = r(), v = 20 + r() * 92, x = 237 + Math.cos(a) * v * t, y = 314 + Math.sin(a) * v * t + 46 * t * t; g.fillStyle = hx(t < 0.5 ? 0xfff0a8 : 0xffa040); const z = r() > 0.6 ? 2 : 1; g.fillRect(x, y, z, z); } }
  } },
  { fn: () => { // quienes miran: casco, gafas, ropa de trabajo; y una criatura agarrada a la barandilla
    V = Object.assign({}, A.v, { tono: (n, c) => (n === 'gorro' ? mx(c, 0x1a0c26, 0.35) : n === 'reflejo' ? 0xffd890 : A.v.tono(n, c)) });
    capa(() => humano(36, 396, 182, { s: 2, h: 5, hat: 'casco', beard: 1, kind: 'ingeniero', scarf: 2 }, { f: -1, pack: false, viento: -0.6, arm: [[-8, -69], [-14, -61]], arm2: [[3, -70], [2, -58]], ha: -0.6 }));
    capa(() => humano(74, 402, 170, { s: 1, h: 3, long: 1, kind: 'agricultor', scarf: 3 }, { f: -1, pack: false, viento: -0.8, arm: [[-9, -71], [-15, -62]], arm2: [[-4, -72], [-11, -63]], ha: -0.5 })); } },
  { fn: () => { V = Object.assign({}, A.v, { tono: (n, c) => (n === 'amarillo' ? 0xe08c24 : n === 'rojo' ? 0x8c2c38 : A.v.tono(n, c)) }); capa(() => { g.save(); g.translate(112, 0); g.scale(-1, 1); FIG.nina(0, 424, 120, { touch: false }); g.restore(); }); } },
  { fn: () => { st = { dark: C3, lw: 0 }; for (const a of [8, 72, 136]) { rc(a, 346, 4, 84, 0x140820); rc(a + 3, 346, 1.4, 84, 0xffb860); } rc(-4, 344, 144, 4, 0x140820); rc(-4, 343, 144, 1.4, 0xffc878); rc(-4, 380, 142, 3, 0x140820); rc(-4, 379, 142, 1, 0xd88448); } },
  { fn: () => { // el robot, a los mandos
    st = { dark: C3, lw: 0 }; rc(320, 372, 40, 60, 0x1c0a24); fill(P2([[304, 360], [366, 350], [366, 374], [308, 376]]), 0x34143a); rc(304, 360, 2, 16, 0xffc468); for (const [a, b, c] of [[316, 363, 0xff6c4c], [326, 362, 0xffc850], [336, 360, 0x6ce8a0]]) fill(oval(a, b, 2.2, 1.8), c); } },
  { fn: () => { st = A.st; V = Object.assign({}, A.v, { rim: rimR }); capa(() => robotH(320, 412, 160, { arm: [[-17, -34], [-9, -29]], arm2: [[15, -33], [12, -27]], cab: [-0.8, 1.2, -0.06], boca: 'recta', llama: 0.7 })); } },
] }; };
// Un paquete de Piedra, con una carta
ESC['d-carta'] = () => ({ amb: [0xd88460, 0.2], capas: [
  { fn: () => {
    bandas([0x48508c, 0x74689c, 0xa87ca0, 0xe09c94, 0xfcc488, 0xffdc98], 250, 3); fill(oval(92, 206, 26, 26), 0xfff0c0); halo(92, 206, 120, '255,230,160', 0.8); nube(260, 90, 50, 0xb48ca8, 0.6); meteoro(300, 130, 44, 0.8); meteoro(40, 70, 36, 0.6); fill(wavy(232, 9, 0.022, 1), 0xd08c64); AMB = [0xc07c60, 0.5]; for (const [a, h] of [[22, 60], [40, 74]]) { chimenea(a, 250, 10, h); humo(a, 246 - h, 9, 0.9, 0xf0d0b8, 0.5); } nave(4, 250, 64, 26, { sierra: 3 }); placa(104, 252, 1.1); placa(134, 254, 1.1); fill(wavy(250, 5, 0.03, 2), 0xb87450);
    AMB = [0xd88460, 0.1]; dron(104, 72, 2.6); T0([[92, 82], [84, 116]], 0x6c7898, 1.4); T0([[116, 82], [124, 116]], 0x6c7898, 1.4); fill(wavy(318, 3, 0.03, 1), 0x9c5c48);
  } },
  fig(() => robotH(234, 500, 356, { arm: [[-19, -33], [-25.5, -39]], g1: 0.5, ab: 0.2, arm2: [[18, -32], [6, -27]], ojos: 'feliz', cab: [-0.6, 1, -0.07] }), 0xffe0a0, 0x8c9cf0, -1.8),
  { fn: () => papel(112, 348, 112, 142, -0.1, 0xfff6dc, () => { const r = R.rng(8); for (let i = 0; i < 9; i++) { let a = -46; const e = i === 8 ? 4 : 44; while (a < e) { const w = 6 + r() * 16; ink([[a, -50 + i * 12], [a + w * 0.3, -52.4 + i * 12], [a + w * 0.6, -49 + i * 12], [Math.min(a + w, e), -51 + i * 12]], 1.6, 0x4c5878); a += w + 5; } } T0([[16, 54], [24, 48], [22, 58], [34, 50], [44, 55]], 0x3c5cb0, 1.8); }) },
  { fn: () => { V = Object.assign({}, DET.v, luzDe(0xffe0a8, 0x8c9cf0, -1.4)); capa(() => { pinza(163, 350, 8, BOT.amarillo, 0.2, 1.8, 0.1); });
    // la caja, con el sello de Piedra
    AMB = [0xd88460, 0.06]; fill(P2([[-5, 404], [365, 398], [365, 440], [-5, 440]]), N(0x7c8cb0)); rc(-5, 403, 370, 2, N(0xdce2ee)); caja(12, 352, 84, 56, 0xe8a860, 0.16); rc(12, 352, 84, 5, N(0xf4c484)); rc(48, 352, 12, 56, N(0xc8843c)); fill(P2([[12, 352], [-6, 336], [10, 332], [26, 352]]), N(0xd89850)); } },
  { px: (s) => { s.fillStyle = '#fff6dc'; s.fillRect(18, 372, 64, 22); letra(s, 'PIEDRA', 50, 378, '#d84c34', 2); } },
] });
// Por detrás, el robot con sombrero
ESC['d-sombrero'] = () => ({ amb: [0xd88460, 0.1], capas: [
  { fn: () => {
    chapas(-5, -5, 370, 445, 0x8494b4, 92, 84); halo(90, 60, 260, '255,214,150', 0.5); fill(P2([[250, -5], [365, -5], [365, 90]]), 0x4c5c88, 0.35); for (const [x, y, a, r] of [[326, 46, 0.4, 20], [34, 404, 1.2, 16]]) { piedra(x, y + r, r, a > 1 ? 0xe0a060 : 0xb8bccc); } T0([[24, 30], [66, 68]], 0xf4b844, 9); T0([[24, 30], [56, 59]], 0xffd878, 3); T0([[66, 68], [74, 75]], 0xf0d8b8, 6); T0([[74, 75], [77, 78]], 0x3c4460, 3);
  } },
  { fn: () => papel(182, 216, 264, 338, 0.04, 0xfff6dc, () => {
    // se transparenta la carta
    { const r = R.rng(8); for (let i = 0; i < 13; i++) for (let a = -116; a < 110;) { const w = 10 + r() * 30; rc(a, -142 + i * 23, Math.min(w, 112 - a), 1.6, 0xf0e4c8); a += w + 8; } }
    for (let i = 0; i < 26; i++) { const a = -118 + i * 9.4; T0([[a, 104 + (i * 7) % 5], [a + 5, 94 + (i * 5) % 7]], 0x6cb06c, 2.2); } robotTrazo(2, 98, 3.3, 0x3c5cb0, 5); for (const [a, b] of [[-12, 72], [4, 74], [16, 70]]) { T0([[a, b + 26], [a + 2, b + 38], [a + 5, b + 26]], 0xffa040, 3); }
    // el sombrero, con su flor
    fill(shp([[-52, -76, 1], [48, -84, 1], [30, -94], [26, -128], [6, -134], [-20, -130], [-28, -92]]), 0xe06c58); g.lineWidth = 4; g.strokeStyle = hx(0x8c3040); g.stroke(shp([[-52, -76, 1], [48, -84, 1], [30, -94], [26, -128], [6, -134], [-20, -130], [-28, -92]])); T0([[-28, -94], [0, -100], [30, -96]], 0xffd044, 7); flor(34, -84, 1.6, 0xb884f0);
    fill(oval(-86, -116, 17, 17), 0xffc838); for (let i = 0; i < 9; i++) { const a = i * 0.698; T0([[-86 + 22 * Math.cos(a), -116 + 22 * Math.sin(a)], [-86 + 32 * Math.cos(a), -116 + 32 * Math.sin(a)]], 0xffa040, 3.4); } T0([[84, -52], [92, -60], [100, -52], [108, -60], [116, -52]], 0x8c94ac, 2.6); flor(-92, 102, 1.5, 0xff78ac); flor(90, 104, 1.3, 0x58c8d8);
  }) },
  { px: (s) => { s.save(); s.translate(182, 216); s.rotate(0.04); s.imageSmoothingEnabled = false; letra(s, 'YA SE QUE NO LLEVAS', 0, 126, '#4c5878', 2); letra(s, 'ME LO HE IMAGINADO', 0, 142, '#d84c34', 2); s.restore(); } },
  { fn: () => { V = Object.assign({}, DET.v, luzDe(0xffe0a8, 0x8c9cf0, 1.6)); capa(() => { for (const [x, y, a, f] of [[44, 360, 0.1, 1], [322, 372, -0.1, -1]]) { g.save(); g.translate(x, y); g.scale(f, 1); part(limb([[-50, 110], [-30, 66], [-8, 24]], [30, 34, 28]), BOT.chapa, { k: 3 }); T0([[-20, 16], [4, 34]], BOT.chapa2, 4); pinza(0, 10, 15, BOT.amarillo, 2.2 + a, 2.4, 0.3); g.restore(); } }); } },
] });

// ---------- Helada ----------
// El corte del hielo: arriba la ventisca; abajo, la estación vieja, casi sin calor
ESC['h-hielo'] = () => ({ amb: [0x284468, 0.34], capas: [
  { fn: () => {
    bandas([0x1c3458, 0x2c4c74, 0x447094, 0x6c98b4, 0xa4c4d0], 120, 3); estrellas(3, 50, 60); for (const [a, c] of [[40, 0x6ce8b8], [110, 0x6cc8e8], [200, 0x8cf0b0]]) fill(shp([[a - 30, 50], [a + 10, 20], [a + 60, 34], [a + 110, 12], [a + 112, 24], [a + 60, 52], [a + 10, 40]]), c, 0.2); meteoro(300, 62, 40, 0.7); fill(shp([[-20, 130, 1], [-20, 84], [60, 64], [110, 92], [200, 82], [290, 58], [380, 86], [380, 130, 1]]), 0x7ca4c0); AMB = [0x6c98b4, 0.4]; rc(302, 74, 3, 38, N(0x6c7898)); fill(oval(303, 72, 12, 7, -0.5), N(0xdce2ee)); fill(oval(326, 108, 12, 5), 0xe4f0f8);
    fill(wavy(108, 4, 0.04, 1), 0xf0f8fc); fill(wavy(118, 3, 0.05, 2), 0xb8d8e8); fill(wavy(138, 5, 0.03, 0), 0x84b4d0); fill(wavy(172, 7, 0.025, 2), 0x5c90b8); fill(wavy(222, 7, 0.02, 1), 0x44749c); fill(wavy(300, 6, 0.02, 3), 0x345c84); { const r = R.rng(12); for (let i = 0; i < 46; i++) { const x = r() * 360, y = 130 + r() * 290, w = 5 + r() * 14; fill(P2([[x, y], [x + w, y - 4 - r() * 8], [x + w * 0.7, y + 3]]), 0xb4e0f0, 0.3); } }
    // el pozo por donde baja, con su escalera y su cable
    fill(P2([[36, 104], [92, 104], [96, 400], [32, 400]]), 0x1c3454); fill(P2([[36, 104], [42, 104], [40, 400], [32, 400]]), 0x6ca4c4); fill(P2([[36, 104], [92, 104], [110, 400], [20, 400]]), 0xdcf4ff, 0.16); for (let b = 116; b < 400; b += 11) rc(78, b, 12, 1.6, 0x8cacc4); rc(78, 108, 1.6, 290, 0x8cacc4); rc(89, 108, 1.6, 290, 0x8cacc4);
    // la estación
    fill(rrect(88, 208, 268, 200, 26), 0x8c9cb4); fill(rrect(94, 214, 256, 188, 21), 0x1c2440); { const q = g.createRadialGradient(286, 348, 0, 286, 348, 190); q.addColorStop(0, '#9c5448'); q.addColorStop(0.35, '#5c3c54'); q.addColorStop(1, '#242c4c'); g.fillStyle = q; g.fill(rrect(94, 214, 256, 188, 21)); } for (let i = 0; i < 12; i++) fill(oval(104 + i * 22, 211, 1.5, 1.5), 0x5c6c88); g.save(); g.clip(rrect(94, 214, 256, 188, 21)); for (const a of [150, 214, 278]) rc(a, 214, 2, 188, 0x242c4c); tubo([[94, 232], [350, 232]], 8, 0x8ca0b8); tubo([[246, 232], [246, 300], [262, 300]], 7, 0x8ca0b8); for (let i = 0; i < 20; i++) { const a = 100 + i * 12.6, h = 6 + (i * 7) % 13; fill(P2([[a, 236], [a + 5, 236], [a + 2.4, 236 + h]]), 0xc8ecf8); }
    for (const [a, b] of [[116, 256], [168, 256]]) { fill(oval(a + 12, b + 12, 14, 14), 0x8c9cb4); fill(oval(a + 12, b + 12, 11, 11), 0x5c90b8); fill(P2([[a + 4, b + 18], [a + 16, b + 4], [a + 20, b + 9], [a + 9, b + 21]]), 0xb4e0f0, 0.7); }
    rc(94, 384, 256, 20, 0x3c4468); rc(94, 384, 256, 2, 0x6c7ca0); g.restore();
    // la caldera, con cuatro brasas
    AMB = [0x3c2c48, 0.2]; part(rrect(262, 274, 66, 104, 18), N(0x7c5c5c), { k: 3 }); for (const b of [290, 356]) rc(261, b, 68, 5, N(0x4c3c4c)); fill(oval(295, 330, 18, 18), N(0x3c2c3c)); fill(oval(295, 330, 14, 14), 0x8c3c2c); fill(oval(295, 336, 9, 6), 0xe07038); halo(295, 332, 56, '255,130,70', 0.55); for (const [a, b] of [[278, 302], [310, 302]]) { fill(oval(a, b, 6, 6), N(0xdce2ee)); T0([[a, b], [a - 4, b + 2]], 0xe0504c, 1.4); } for (const a of [270, 314]) rc(a, 376, 6, 10, N(0x4c3c4c)); pantalla(212, 316, 26, 18, 0x4c2430); T0([[215, 321], [221, 322], [227, 327], [235, 330]], 0xff6c5c, 1.6);
  } },
  fig(() => { sentado(252, 390, 128, quien(4), { f: -1, piedra: false, manos: 1 }); sentado(214, 392, 120, Object.assign(quien(9), { hat: '', long: true }), { f: -1, piedra: false }); sentado(178, 394, 104, { s: 1, h: 3, hat: '', kind: 'artista', scarf: 2 }, { f: -1, piedra: false, kid: 1 }); humano(146, 392, 112, Object.assign(quien(11), { beard: 2, hat: '' }), { f: -1, pack: false, arm: [[-5, -72], [3, -70]], ha: 3, viento: 0 }); }, 0xff9c6c, 0x8cd0f0, 1.1),
  fig(() => robotH(64, 372, 128, { f: -1, arm: [[-16, -35], [-23, -40]], ab: 0.7, boca: 'recta', cab: [0, 0.6, 0.04] }), 0xb8f0ff, 0xffb890, 1),
] });
// A contraluz: la caldera encendida y, en la pared, las sombras del cuento
ESC['h-cuento'] = () => { const A = CONTRA({ dark: 0x200e2c, d: 0.8, rim: [[0xffc468, 1.5, -0.2, 1]] }), B = CONTRA({ dark: 0x200e2c, d: 0.8, rim: [[0xffc468, -1.5, -0.2, 1]] }), SO = 0x6c2c38; return { v: A.v, st: A.st, capas: [
  { fn: () => {
    bandas([0x8c3c40, 0xb05844, 0xd07848, 0xe89850, 0xf0ac5c], 330, 3); halo(180, 300, 300, '255,210,120', 0.5); for (const a of [62, 298]) rc(a, 0, 1.4, 340, 0xb05c44); for (const b of [70, 160, 250]) rc(0, b, 360, 1.4, 0xb05c44); tubo([[-5, 22], [365, 22]], 12, 0x8c4c48); for (const a of [60, 180, 300]) rc(a, 14, 6, 16, 0x5c2434);
    // la sombra: el robot de fábrica sentado en la luna, pescando estrellas
    fill((() => { const P = new Path2D(); P.addPath(oval(186, 146, 104, 98)); return P; })(), 0xffc870, 0.35); g.save(); { const P = new Path2D(); P.rect(0, 0, 360, 340); P.addPath(oval(168, 122, 74, 72)); g.clip(P, 'evenodd'); fill(oval(206, 150, 84, 80), SO); } g.restore();
    { const X = at2(176, 196, 1); fill(shp(X([[-25, -74, 1], [17, -78, 1], [21, -47, 1], [-21, -43, 1]])), SO); fill(shp(X([[-15, -39, 1], [15, -41, 1], [12, -4, 1], [-11, -4, 1]])), SO); rc(174, 150, 6, 8, SO); T0(X([[0, -76], [5, -92]]), SO, 3); fill(oval(181, 102, 5, 5), SO); T0(X([[-12, -30], [-28, -24], [-42, -38]]), SO, 5.5); T0(X([[12, -30], [24, -18], [14, -8]]), SO, 5.5); T0(X([[-5, -8], [-22, 2], [-24, 24]]), SO, 6); T0(X([[4, -4], [-6, 8], [-5, 30]]), SO, 6); for (const a of [-13, 5]) fill(oval(176 + a, 135, 4, 5.4), 0xffd488); T0([[142, 152], [96, 92], [58, 84]], SO, 3); T0([[58, 84], [56, 150]], SO, 1.4); }
    const estrella = (x, y, r0) => { const l = []; for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.57, q = i % 2 ? r0 * 0.45 : r0; l.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } fill(P2(l), SO); }; estrella(56, 162, 15); estrella(96, 206, 8); estrella(312, 64, 10); estrella(330, 176, 8); estrella(24, 112, 7); estrella(100, 50, 7); estrella(236, 54, 6);
  } },
  { fn: () => { // la caldera, arreglada
    fill(P2([[-5, 352], [365, 352], [365, 440], [-5, 440]]), 0x3c1830); fill(oval(190, 394, 170, 30), 0x84343c); fill(oval(190, 388, 110, 18), 0xc05c40); st = { dark: 0x200e2c, lw: 0 }; halo(188, 330, 150, '255,200,100', 0.7); fill(rrect(146, 268, 84, 106, 20), 0x2c1230); fill(rrect(150, 272, 20, 98, 12), 0x54243c); tubo([[188, 270], [188, 246], [-5, 246]], 13, 0x3c1a38); rc(60, 238, 6, 16, 0x54243c); rc(178, 262, 20, 8, 0x54243c); for (const b of [284, 352]) rc(144, b, 88, 6, 0x54243c); fill(oval(188, 322, 27, 27), 0x54243c); fill(oval(188, 322, 22, 22), 0xff9c3c); fill(oval(188, 328, 15, 14), 0xffe08c); for (let i = -1; i < 2; i++) rc(187 + i * 12, 302, 2, 40, 0x54243c); for (const a of [158, 210]) rc(a, 372, 8, 12, 0x2c1230);
  } },
  { fn: () => { // quien cuenta, de pie, y quien escucha
    V = B.v; capa(() => humano(282, 408, 168, { s: 3, h: 5, hat: '', long: true, kind: 'artista', scarf: 2 }, { pack: false, arm: [[-12, -84], [-19, -98]], ha: 1.2, arm2: [[-12, -74], [-22, -80]], viento: 0.3 })); capa(() => sentado(330, 424, 142, { s: 1, h: 2, hat: '', kind: 'ingeniero', scarf: 3, beard: 1 }, {}));
    V = A.v; capa(() => sentado(116, 414, 134, { s: 4, h: 0, hat: '', kind: 'agricultor', scarf: 1, bun: true }, { f: -1, manos: 1 })); } },
  { fn: () => { V = Object.assign({}, A.v, { tono: (n, c) => (n === 'amarillo' ? 0xe08c24 : n === 'rojo' ? 0x8c2c38 : A.v.tono(n, c)) }); capa(() => sentado(88, 426, 104, { s: 1, h: 3, hat: '', kind: 'artista', scarf: 2 }, { f: -1, kid: 1, piedra: false, sinbuf: 1 })); V = A.v; capa(() => robotH(38, 432, 152, { f: -1, arm: [[-15, -33], [-8, -27]], arm2: [[14, -33], [10, -27]], llama: 0.6, cab: [0, 0, 0.12], boca: 'o' })); } },
] }; };
// Los robots de la Capital, todos en la misma pantalla
ESC['h-radio'] = () => ({ amb: [0x1c3458, 0.3], capas: [
  { fn: () => {
    chapas(-5, -5, 370, 445, 0x34587c, 74, 72); for (const a of [-2, 334]) { rc(a, 60, 28, 190, 0x8ca8c0); rc(a + 3, 64, 22, 182, 0x6c9cc0); bandas; fill(wavy(0, 0, 0, 0), 0, 0); rc(a + 3, 200, 22, 46, 0xe8f4fc); rc(a + 13, 64, 2, 182, 0x8ca8c0); } tubo([[-5, 24], [365, 24]], 10, 0x9cb4c8); for (let i = 0; i < 16; i++) fill(P2([[10 + i * 23, 29], [16 + i * 23, 29], [13 + i * 23, 36 + (i * 7) % 12]]), 0xdcf4ff); halo(180, 150, 220, '110,220,255', 0.45);
    pantalla(44, 54, 272, 196, 0x143c64); for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const x = 48 + i * 89, y = 58 + j * 95; rc(x, y, 86, 91, (i + j) % 2 ? 0x1c5484 : 0x184c7c); } rc(40, 250, 280, 8, N(0x3c4460)); for (const a of [70, 290]) rc(a, 258, 8, 60, N(0x3c4460)); fill(P2([[44, 54], [150, 54], [90, 250], [44, 250]]), 0xffffff, 0.06);
  } },
  ...[0, 1].flatMap((j) => [0, 1, 2].map((i) => ({ fn: () => { g.save(); g.beginPath(); g.rect(48 + i * 89, 58 + j * 95, 86, 91); g.clip(); V = Object.assign({}, DET.v, { rim: [] }); clon(91 + i * 89, 206 + j * 95, 150, { arm: [[-16, -33], [-13, -24]] }); g.globalAlpha = 0.3; rc(48 + i * 89, 58 + j * 95, 86, 91, 0x3cb4f0); g.globalAlpha = 1; for (let b = 0; b < 31; b++) rc(48 + i * 89, 58 + j * 95 + b * 3, 86, 1, 0x143c64, 0.3); g.restore(); } }))),
  { fn: () => { // los mandos
    fill(P2([[10, 318], [350, 318], [372, 440], [-12, 440]]), N(0x6c7ca0)); fill(P2([[10, 318], [350, 318], [352, 332], [8, 332]]), N(0xc4d4e4)); for (const [a, b, c] of [[34, 350, 0xff6c5c], [54, 350, 0xffc850], [74, 350, 0x7cf0a0], [34, 370, 0x7cd8ff], [54, 370, 0x7cd8ff], [290, 352, 0xffc850], [310, 352, 0xff6c5c], [330, 352, 0x7cf0a0]]) { rc(a - 7, b - 5, 14, 11, N(0x2c3454)); rc(a - 5, b - 3, 10, 7, c); } pantalla(270, 372, 66, 34, 0x0c3444); for (const a of [40, 66, 92]) { fill(oval(a, 404, 10, 10), N(0x2c3454)); part(oval(a, 403, 8, 8), N(0xc4d4e4)); T0([[a, 403], [a + 3, 397]], 0xe46c58, 2); } } },
  fig(() => robotEsp(180, 470, 236, { arm: [[-19, -42], [-23, -56]], cab: [0, 0, -0.04] }), 0x9ce8ff, 0x7ce0ff, 2),
] });
// Dos mesas muy lejos una de otra: el robot con sus copias y el primer humano juntando dos cosas
ESC['h-truco'] = () => ({ amb: [0x284468, 0.2], capas: [
  { fn: () => {
    chapas(-5, -5, 370, 260, 0x3c6084, 74, 60); rc(196, 24, 134, 104, 0x9cb4c8); rc(202, 30, 122, 92, 0x24446c); g.save(); g.beginPath(); g.rect(202, 30, 122, 92); g.clip(); bandas([0x1c3458, 0x2c4c74, 0x4c7c9c], 110, 2); fill(shp([[200, 70], [240, 44], [290, 62], [330, 40], [332, 54], [290, 78], [240, 58]]), 0x6ce8b8, 0.4); fill(wavy(104, 4, 0.06, 1), 0xdcecf4); AMB = [0x2c4c74, 0.3]; casaJ(278, 110, 0.42); g.restore(); rc(261, 30, 3, 92, 0x9cb4c8); rc(192, 126, 142, 6, 0xdcecf4); rc(30, 40, 3, 60, 0x6c7898); halo(60, 70, 110, '255,220,150', 0.5); fill(P2([[20, 44], [44, 36], [56, 56], [28, 64]]), N(0xf08444)); rc(28, 60, 27, 2, 0xfff4c8);
    AMB = [0x284468, 0.12]; for (const [a, b, r0] of [[326, 196, 9], [306, 200, 8], [318, 184, 8]]) fill(shp([[a - r0, b - 4, 1], [a - 4, b - r0, 1], [a + r0 - 2, b - 5, 1], [a + r0, b + 5, 1], [a, b + r0, 1], [a - r0 + 2, b + 5, 1]]), 0xe4ecf4);
  } },
  fig(() => robotH(106, 300, 232, { f: -1, arm: [[-18, -36], [-24, -38]], g1: -0.9, ab: 0.1, boca: 'recta', cab: [-0.4, 1.4, 0.1], ojos: 'triste' }), 0xffe0a8, 0x9ce0f0, 1.4),
  { fn: () => { // la mesa del robot, con tres dibujos iguales
    AMB = [0x284468, 0.12]; rc(-5, 212, 370, 50, N(0x8ca0bc)); rc(-5, 212, 370, 3, N(0xe4ecf4)); for (const [a, r0] of [[176, -0.08], [232, 0.04], [288, -0.03]]) papel(a, 214, 46, 36, r0, 0xfff6dc, () => { casaTrazo(0, 12, 1.1, 0x3c5cb0, 1.6); }); T0([[152, 206], [164, 194]], 0x8c5c3c, 2.4); } },
  { fn: () => { // abajo, el taller de Piedra
    g.save(); g.clip(P2([[-5, 262], [365, 222], [365, 445], [-5, 445]])); bandas([0xf0c898, 0xf4d0a0, 0xf8d8ac], 400, 2); chapas(-5, 200, 370, 250, 0xe8c094, 82, 70); halo(290, 280, 130, '255,246,200', 0.8); rc(186, 268, 170, 5, 0xa8684c); for (const [a, c, k] of [[196, 0xb8bccc, 9], [222, 0xe0a060, 8], [246, 0x8cb4d4, 9], [272, 0xe46c58, 7], [300, 0x6cc89c, 9], [330, 0xb8bccc, 8]]) piedra(a, 268, k, c); rc(20, 290, 66, 52, 0x3c78c0); g.lineWidth = 2; g.strokeStyle = '#e4f4ff'; g.strokeRect(23, 293, 60, 46); casaTrazo(53, 332, 1.3, 0xe4f4ff, 1.6); g.restore(); halo(237, 360, 80, '255,255,210', 1); fill(P2([[-5, 258], [365, 218], [365, 226], [-5, 266]]), 0xffffff); } },
  { yo: 1 },
  { fn: () => { // juntar dos cosas
    AMB = [0xf0c898, 0.04]; rc(-5, 396, 370, 50, N(0x9c6448)); rc(-5, 396, 370, 4, N(0xd89c70)); piedra(216, 372, 16, 0x8cb4d4, 0); piedra(258, 372, 16, 0xe46c58, 0); for (const [a, b] of [[237, 326], [224, 334], [250, 332], [237, 346]]) { T0([[a - 4, b], [a + 4, b]], 0xfff0a0, 1.6); T0([[a, b - 5], [a, b + 5]], 0xfff0a0, 1.6); } caja(300, 372, 44, 24, 0xb8bccc, 0.2); fill(oval(322, 372, 12, 4), 0x444c70); T0([[40, 394], [84, 388]], 0x6c7898, 4); fill(oval(38, 394, 6, 4), 0x6c7898); } },
] });

// ---------- Costa ----------
// Un letrero en la playa, y los barcos que se van
ESC['c-playa'] = () => ({ amb: [0xa8d4e4, 0.16], capas: [
  { fn: () => {
    bandas([0x4c94d0, 0x74b0dc, 0xa4cce4, 0xd4e4e8, 0xf8ecd4], 176, 3); fill(oval(290, 60, 22, 22), 0xfffae4); halo(290, 60, 100, '255,250,220', 0.7); nube(80, 50, 44, 0xffffff, 0.7); nube(170, 96, 50, 0xffffff, 0.6); meteoro(200, 50, 40, 0.7); rc(0, 168, 360, 160, 0x4c9cc8); rc(0, 168, 360, 2, 0xb4e4f0); { const r = R.rng(4); for (let i = 0; i < 90; i++) { const y = 172 + Math.pow(r(), 1.3) * 110; rc(r() * 360, y, 6 + (y - 168) * 0.18, 1.4, [0x84c8e4, 0x3c84b4, 0xc8ecf4][i % 3]); } }
    AMB = [0xa8d4e4, 0.3]; for (const [x, y, z, c] of [[52, 178, 0.8, 0xc86c5c], [110, 190, 1.15, 0x4c7cac], [196, 182, 0.9, 0x8c94ac], [300, 200, 1.5, 0xd8a050]]) { humo(x + 9 * z, y - 30 * z, 8, z * 0.8, 0xf4f4f4, 0.65); barca3(x, y, z, N(c)); for (let i = 0; i < 4; i++) rc(x + (26 + i * 9) * z, y + 1 + i % 2, 6 * z, 1.4, 0xf0fcff); }
    fill(wavy(292, 5, 0.03, 1), 0xe4f8fc); fill(wavy(298, 5, 0.03, 1), 0xf4dca8); fill(wavy(330, 4, 0.03, 2.4), 0xecc88c); for (const [a, b] of [[40, 350], [210, 420], [330, 380], [150, 372]]) fill(oval(a, b, 30, 3), 0xdcb478);
  } },
  { fn: () => { // el letrero, con bombillas
    AMB = [0xa8d4e4, 0.04]; fill(oval(122, 410, 90, 8), 0xa88458, 0.5); for (const a of [50, 186]) { celosia(a, 410, a, 226, 9, 14, N(0x6c7898)); rc(a - 9, 404, 18, 8, N(0x444c70)); } rc(16, 222, 206, 96, N(0x444c70)); rc(20, 226, 198, 88, N(0xf08444)); rc(28, 234, 182, 72, 0x24305c); for (let i = 0; i < 17; i++) for (const b of [230, 310]) { fill(oval(24 + i * 11.9, b, 2.6, 2.6), i % 2 ? 0xfff4c0 : 0xffd058); } for (let i = 1; i < 7; i++) for (const a of [24, 214]) fill(oval(a, 230 + i * 11.4, 2.6, 2.6), i % 2 ? 0xffd058 : 0xfff4c0); halo(119, 270, 120, '255,230,150', 0.4); T0([[186, 408], [226, 418], [262, 404]], 0x3c4460, 2.4); } },
  { px: (s) => { letra(s, 'HAY SITIO', 119, 244, '#ffe070', 4); letra(s, 'NO MUERDO', 119, 276, '#8cf0ff', 4); } },
  { fn: () => { sombras(0xa88458, 0.5, [[296, 404, 22, 12]], 1.2); } },
  fig(() => robotH(296, 408, 138, { arm: [[-18, -44], [-20, -55]], ab: 0.7, g1: -0.2, arm2: [[15, -33], [9, -28]], cab: [0, 0, 0.05] }), 0xfffae0, 0x6cb4e4),
] });
// La botella y el dibujo que traía dentro
ESC['c-botella'] = () => ({ amb: [0xa8d4e4, 0.1], capas: [
  { fn: () => {
    bandas([0x5c9cd0, 0x84b8dc, 0xb0d4e4, 0xe0ecec], 130, 3); nube(290, 40, 44, 0xffffff, 0.7); nube(60, 74, 40, 0xffffff, 0.6); rc(0, 124, 360, 120, 0x4c9cc8); rc(0, 124, 360, 2, 0xb4e4f0); { const r = R.rng(9); for (let i = 0; i < 60; i++) { const y = 128 + Math.pow(r(), 1.3) * 90; rc(r() * 360, y, 6 + (y - 120) * 0.2, 1.4, [0x84c8e4, 0x3c84b4, 0xc8ecf4][i % 3]); } } AMB = [0xa8d4e4, 0.4]; barca3(44, 134, 0.7, N(0xc86c5c)); barca3(326, 132, 0.6, N(0x4c7cac)); fill(wavy(218, 5, 0.03, 1), 0xe4f8fc); fill(wavy(226, 5, 0.03, 1), 0xf4dca8); fill(wavy(290, 4, 0.03, 2.4), 0xecc88c);
  } },
  fig(() => robotH(176, 504, 420, { arm: [[-24, -36], [-30, -25]], g1: -0.4, arm2: [[26, -36], [33, -25]], boca: 'o', cab: [0, 1.2, -0.05], mira: -0.6 }), 0xfffae0, 0x6cb4e4, 1.8),
  { fn: () => papel(180, 340, 244, 166, 0.03, 0xfff6dc, () => {
    for (let i = 0; i < 9; i++) T0([[-118 + i * 28, 52], [-110 + i * 28, 46], [-102 + i * 28, 52], [-92 + i * 28, 47]], 0x4c9cd8, 3); robotTrazo(-64, 42, 1.32, 0xe0703c, 3.2); barcoTrazo(36, 42, 1.36, 0x3c5cb0, false, 0, 3.4); fill(oval(-98, -60, 11, 11), 0xffc838); for (let i = 0; i < 8; i++) { const a = i * 0.785; T0([[-98 + 14 * Math.cos(a), -60 + 14 * Math.sin(a)], [-98 + 21 * Math.cos(a), -60 + 21 * Math.sin(a)]], 0xffa040, 2.4); }
    T0([[82, -46], [86, -62], [102, -64], [108, -50], [96, -36], [95, -22]], 0xd84c64, 6); fill(oval(95, -9, 4.4, 4.4), 0xd84c64); rc(-122, -84, 3, 168, 0xf0e0b8); for (const a of [-60, 0, 60]) rc(a, -83, 1, 166, 0xf0e4c8);
  }) },
  { fn: () => { V = Object.assign({}, DET.v, luzDe(0xfffae0, 0x6cb4e4, 1.6)); capa(() => { pinza(58, 372, 13, BOT.amarillo, 3.0, 2.2, 0.1); pinza(304, 380, 13, BOT.amarillo, 0.1, 2.2, 0.1); });
    // la botella, en la arena
    fill(oval(74, 426, 54, 5), 0xa88458, 0.5); g.save(); g.translate(66, 414); g.rotate(-0.14); part(shp([[-46, -11, 1], [14, -12, 1], [30, -6], [50, -5, 1], [50, 5, 1], [30, 6], [14, 12, 1], [-46, 11, 1]]), 0x8cd8c4, { k: 2 }); fill(P2([[-40, -8], [10, -8], [10, -5], [-40, -5]]), 0xe4fcf4); rc(50, -4, 9, 8, 0xb88454); g.restore(); } },
] });
// Un barco + un dron = un barco con alas
ESC['c-alas'] = () => ({ amb: [0x242458, 0.1], capas: [
  { fn: () => { chapas(-5, -5, 370, 445, 0x7c8cb0, 92, 84); halo(70, 40, 260, '255,230,170', 0.45); AMB = [0x5c6c94, 0.12]; dron(316, 44, 1.5); for (const [x, y, c] of [[30, 34, 0xe0a060], [54, 26, 0xb8bccc]]) piedra(x, y, 9, c); } },
  { fn: () => papel(178, 226, 316, 348, 0, 0x2c64b0, () => {
    for (let i = -8; i < 9; i++) rc(i * 21, -174, 1, 348, 0x4478c0); for (let i = -9; i < 10; i++) rc(-158, i * 21, 316, 1, 0x4478c0); const W2 = 0xe4f4ff; g.lineWidth = 2; g.strokeStyle = hx(W2); g.strokeRect(-151, -167, 302, 334); rc(-151, -70, 302, 2, W2);
    barcoTrazo(-96, -104, 1.25, W2, false, 0, 2.6); T0([[-44, -118], [-26, -118]], 0xffe070, 4); T0([[-35, -127], [-35, -109]], 0xffe070, 4);
    { const X = at2(18, -118, 1.5); T0(X([[-16, -6], [-6, -6]]), W2, 2.4); T0(X([[6, -6], [16, -6]]), W2, 2.4); T0(X([[-11, -6], [-11, -1]]), W2, 2); T0(X([[11, -6], [11, -1]]), W2, 2); g.lineWidth = 2.6; g.strokeStyle = hx(W2); g.stroke(rrect(18 - 20, -119, 40, 15, 4)); ro(18, -112, 4, 0x7cf0ff, 2.6); }
    T0([[62, -123], [80, -123]], 0xffe070, 4); T0([[62, -112], [80, -112]], 0xffe070, 4); T0([[98, -128], [102, -140], [116, -141], [120, -130], [110, -120], [109, -110]], 0xffe070, 4); fill(oval(109, -100, 2.8, 2.8), 0xffe070);
    for (let i = 0; i < 11; i++) T0([[-146 + i * 27, 138], [-138 + i * 27, 131], [-130 + i * 27, 138], [-120 + i * 27, 132]], 0x8cc8f0, 2.4); barcoTrazo(0, 96, 2.9, W2, true, 0xffe070, 4.4); for (const s of [-1, 1]) { T0([[s * 70, -40], [s * 78, -52], [s * 74, -62]], 0x8cc8f0, 2.4); T0([[s * 92, -30], [s * 104, -40], [s * 102, -52]], 0x8cc8f0, 2.4); }
  }) },
  { fn: () => { V = Object.assign({}, DET.v, luzDe(0xffeec0, 0x8c9cf0, 1.6)); capa(() => { part(limb([[380, 470], [338, 420], [300, 372]], [34, 38, 30]), BOT.chapa, { k: 3 }); T0([[284, 372], [312, 350]], BOT.chapa2, 4); part(limb([[296, 394], [268, 318]], [8, 8]), 0xffc838, { k: 1.6 }); part(shp([[264, 320, 1], [272, 317, 1], [263, 304, 1]]), 0xf4dcb4, { k: 1 }); fill(P2([[264.6, 309], [267.6, 308], [263, 303]]), 0xffe070); pinza(290, 356, 15, BOT.amarillo, 0.85, 2.4, 0.12); }); } },
] });
// A contraluz: la fila de barcos, con todas las luces
ESC['c-luces'] = () => { const A = CONTRA({ dark: 0x12102c, d: 0.78, rim: [[0xffdc98, 1.5, -0.3, 1], [0x6c8cf0, -1.2, 0, 0.5]] }); return { v: A.v, st: A.st, amb: [0x20204c, 0.5], capas: [
  { fn: () => {
    bandas([0x0c1030, 0x14183f, 0x1c2250, 0x2c3068, 0x484684, 0x746094], 176, 3); estrellas(41, 190, 150); luna(64, 48, 15, 0xf0ecff); halo(64, 48, 64, '220,214,255', 0.3); meteoro(254, 62, 50, 0.9); meteoro(150, 96, 32, 0.5); rc(0, 168, 360, 270, 0x1c2450); { const r = R.rng(16); for (let i = 0; i < 210; i++) { const y = 169 + Math.pow(r(), 1.4) * 250; rc(r() * 360, y, 4 + (y - 168) * 0.14, y > 300 ? 2 : 1, [0x2c3870, 0x141a3c, 0x3c4c8c][i % 3]); } }
    halo(26, 230, 96, '255,236,170', 0.8); fill(P2([[26, 230], [380, 150], [380, 216]]), 0xfff0c0, 0.16); fill(P2([[26, 230], [380, 168], [380, 200]]), 0xfff0c0, 0.14); for (let i = 0; i < 24; i++) { const u = i / 23, x = 226 + 96 * Math.sin(u * 7) * (0.25 + u * 0.75), y = 170 + u * u * 150, z = 0.14 + u * u * 1.9; if (i % 2 === 0 || u < 0.5) barca3(x, y, z, 0x14142f); }
  } },
  { fn: () => { // el acantilado, con su baliza
    fill(shp([[-20, 445, 1], [-20, 350], [60, 344], [150, 352], [200, 372], [236, 410], [250, 445, 1]]), 0x0e0c22); ink([[-20, 350], [60, 344], [150, 352], [200, 372], [236, 410]], 1.6, 0x54508c); celosia(26, 350, 26, 246, 12, 9, 0x0e0c22); rc(14, 236, 24, 12, 0x0e0c22); rc(18, 222, 16, 15, 0xfff0b0); fill(P2([[14, 222], [26, 212], [38, 222]]), 0x0e0c22); matas3(0x0e0c22, 6, 348, 360, 12, (x) => x < 170); } },
  { fn: () => capa(() => robotEsp(104, 376, 172, { arm: [[-18, -46], [-21, -60]], cab: [0.4, 0, 0.05] })) },
] }; };
// La salida hacia la Capital: nadie ha querido quedarse
ESC['c-viaje'] = () => ({ amb: [0xf0b89c, 0.14], capas: [
  { fn: () => {
    bandas([0x5c84c0, 0x8ca4cc, 0xbcbcd0, 0xecc8bc, 0xffdca8], 200, 3); fill(oval(70, 140, 22, 22), 0xfff8dc); halo(70, 140, 110, '255,240,200', 0.8); nube(260, 50, 50, 0xe4e4ec, 0.7); nube(130, 84, 36, 0xf0e0d8, 0.6); meteoro(320, 100, 40, 0.7); rc(0, 190, 360, 60, 0x6ca8c8); rc(0, 190, 360, 1.6, 0xf0ecd8); { const r = R.rng(2); for (let i = 0; i < 40; i++) rc(r() * 360, 192 + r() * 40, 8 + r() * 12, 1.2, i % 2 ? 0xb0d8e4 : 0x5490b4); } AMB = [0xc8b0c0, 0.4]; fill(P2([[24, 200], [27, 140], [35, 140], [38, 200]]), N(0xf0ece8)); for (const b of [150, 172]) rc(25.5, b, 11, 9, N(0xe46c58)); rc(26, 130, 10, 10, 0xfff0b0); barca3(300, 204, 0.8, N(0x4c7cac));
    // la marquesina y el tren
    AMB = [0xf0b89c, 0.08]; rc(-5, 234, 370, 14, N(0x8c94ac)); tren(10, 300, 1.75, 2); rc(-5, 300, 370, 4, N(0x6c7490)); for (let i = 0; i < 24; i++) rc(i * 16, 304, 9, 4, N(0x8c6c5c)); fill(P2([[-5, 308], [365, 308], [365, 440], [-5, 440]]), 0xc4b4b4); rc(-5, 308, 370, 4, 0xf4e8dc); rc(-5, 316, 370, 5, 0xf4b844); for (const b of [342, 378, 416]) rc(-5, b, 370, 1, 0xa89ca4);
  } },
  fig(() => { for (const [x, i, T, o] of [[28, 6, 128, { f: -1 }], [66, 14, 122, { f: -1 }], [108, 2, 130, { f: -1, ...BRAZO.saluda }], [262, 7, 126, {}], [300, 15, 130, { ...BRAZO.saluda }], [338, 10, 124, {}]]) humano(x, 374, T, quien(i), Object.assign({ viento: 0.8 }, o)); }, 0xfff0cc, 0x8c9cd8, 1),
  fig(() => robotH(184, 404, 166, { arm: [[-18, -45], [-21, -57]], ab: 0.7, arm2: [[19, -40], [24, -48]], ojos: 'feliz' }), 0xfff0cc, 0x8c9cd8, 1.2),
  { yo: 1 },
  fig(() => { humano(318, 430, 170, Object.assign(quien(21), { hat: '', long: true }), { lleva: 'maleta', ...BRAZO.saluda, viento: 0.8 }); criatura(270, 430, 104, 0, 1); humano(28, 432, 168, Object.assign(quien(9), { beard: 1 }), { f: -1, lleva: 'maleta', arm: [[-6, -70], [-9, -58]], ha: -1, viento: 0.8 }); }, 0xfff0cc, 0x8c9cd8, 1.3),
] });
// «Luces en el mar», de cerca: el primer barco toca la orilla
ESC['c-toca'] = () => ({ amb: [0x2c2c64, 0.5], capas: [
  { fn: () => {
    bandas([0x141438, 0x1c1c4c, 0x282c64, 0x3c4480, 0x5c5c98, 0x8c78a8, 0xc8949c], 184, 3); estrellas(31, 110, 110); luna(92, 52, 15, 0xf0ecff); halo(92, 52, 60, '220,214,255', 0.28); nube(250, 92, 40, 0x6c68a8, 0.6); nube(290, 84, 24, 0x8480b8, 0.5); nube(176, 138, 46, 0xa888b4, 0.5);
    fill(wavy(170, 2, 0.05, 1), 0x6c5c90); g.fillStyle = hx(0x24305c); g.fillRect(0, 176, AW, 280); { const r = R.rng(6); for (let i = 0; i < 190; i++) { const y = 177 + Math.pow(r(), 1.5) * 255, w = 4 + (y - 175) * 0.12 + r() * 10; g.fillStyle = hx([0x34447c, 0x1c244c, 0x4c5c94][Math.floor(r() * 3)]); g.fillRect(r() * AW, y, w, y > 320 ? 2 : 1); } }
    // el puerto, al fondo: el faro, la grúa y los contenedores
    fill(P2([[326, 92], [-10, 66], [-10, 104]]), 0xfff0c0, 0.16); fill(P2([[326, 92], [-10, 76], [-10, 94]]), 0xfff0c0, 0.14); fill(P2([[318, 178], [321, 100], [331, 100], [334, 178]]), N(0xf0ece8)); for (const b of [112, 138, 164]) rc(319.6, b, 13, 11, N(0xe46c58)); rc(316, 97, 20, 3, N(0x8c6cc0)); rc(321, 86, 10, 11, 0xfff0b0); fill(P2([[318, 86], [326, 77], [334, 86]]), N(0x8c6cc0)); halo(326, 92, 40, '255,240,180', 0.7);
    rc(150, 174, 210, 5, N(0x6c7490)); grua(214, 176, 74, 46, -1, N(0xc4a4f8), { cae: 24, bc: 0xe08c50 }); for (const [a, b, c] of [[152, 164, 0x4c9cd0], [170, 164, 0xe46c58], [161, 154, 0x58b88c], [342, 164, 0xf4b844]]) caja(a, b, 17, 10, c, 0.2); for (const a of [262, 284, 306]) { rc(a, 158, 1.4, 14, N(0x8c98b8)); halo(a + 1, 157, 9, '255,236,180', 0.7); rc(a - 1, 156, 4, 2, 0xfff4c8); }
    for (const [x, y, z] of [[84, 180, 0.3], [101, 181, 0.36], [121, 183, 0.44], [144, 186, 0.55], [172, 191, 0.7], [204, 201, 0.92], [342, 222, 1.1]]) barca3(x, y, z, 0x1c1c40);
  } },
  { fn: () => { V = Object.assign({}, DET.v, { rim: [[0xffcc88, 2, -0.2, 0.9], [0x7c8ce0, -1.5, 0, 0.6]] }); capa(() => robotH(46, 506, 440, { f: -1, arm: [[-20, -30.5], [-29.5, -36]], g1: -0.3, ab: 0.2, cab: [0, 0, -0.07], ojos: 'feliz' })); } },
  { fn: () => { V = Object.assign({}, DET.v, { rim: [[0xffcc88, -1.8, -0.2, 0.9], [0x7c8ce0, 1.5, 0, 0.6]] }); capa(() => FIG.nina(262, 548, 436, { touch: true })); } },
  { fn: () => { // la proa, con las alas pintadas, y su farol
    V = Object.assign({}, DET.v, {}); const PR = [[170, 350, 1], [212, 360], [270, 365], [372, 361, 1], [372, 450, 1], [216, 450, 1], [192, 400]]; part(shp(PR), 0x3c78b4, { k: 2.2 }); g.save(); g.clip(shp(PR)); for (const y of [378]) { g.fillStyle = hx(0xe8eef8); g.fillRect(150, y, 230, 3); } for (const [a, b] of [[254, 0], [318, 0]]) rc(a, 366, 1, 80, 0x28588c); for (let i = 0; i < 24; i++) fill(oval(190 + i * 8, 373, 0.9, 0.9), 0x8cb8e0); g.restore();
    part(shp([[165, 343, 1], [212, 354], [270, 359], [372, 355, 1], [372, 365, 1], [270, 369], [210, 364], [170, 354, 1]]), 0xe4e8f0, { k: 1.4 });
    // el ala: plumas a brochazos, una a una, como las pintaría una criatura
    for (const [i, c] of [[4, 0xf0dcc0], [3, 0xfff0d4], [2, 0xf8e4c4], [1, 0xffffff], [0, 0xfff4dc]]) { const y = 384 + i * 9.6, l = 104 - i * 17; part(limb([[238 + i * 2.4, y + 5], [238 + l * 0.5, y + 2 - i * 0.4], [238 + l, y - 8 + i * 2.6]], [8, 9.6, 7]), c, { k: 1, sh: 0.9 }); } part(limb([[240, 384], [234, 402], [243, 428]], [8, 9, 6]), 0xffd060, { sh: 0.5 }); 
    // barandilla y foco de trabajo
    for (const a of [226, 340]) part(limb([[a, 362], [a, 322]], [3, 3]), 0xdce2ee, { sh: 0.5 }); part(limb([[190, 352], [204, 326], [226, 322], [372, 320]], [3, 3, 3, 3]), 0xdce2ee, { sh: 0.5 }); part(limb([[196, 340], [190, 316]], [3, 3]), 0x6c7898, { sh: 0.4 }); halo(188, 308, 84, '255,236,180', 0.55); part(shp([[180, 300, 1], [200, 297, 1], [202, 314, 1], [182, 318, 1]]), 0xf08444, {}); fill(shp([[176, 300, 1], [182, 299, 1], [184, 318, 1], [178, 319, 1]]), 0xfffae0); } },
] });

// ---------- Capital ----------
// El fondo de toda la Capital: torres que son la misma torre. v: las ventanas; al final ya no están todas encendidas igual
const TORRES = (sky, c1, c2, v1, v2, y = 300) => { bandas(sky, 260, 2); for (let i = 0; i < 9; i++) torre(-14 + i * 43, y - 20, 31, 176, c1, v1); for (let i = 0; i < 7; i++) torre(-30 + i * 62, y, 46, 132, c2, v2); };
ESC['k-calle'] = () => ({ amb: [0x2c2450, 0.4], capas: [
  { fn: () => {
    bandas([0x181438, 0x281e50, 0x40306c, 0x604480, 0x8c5c90, 0xc08098], 300, 2); estrellas(4, 50, 90); for (let i = 0; i < 9; i++) torre(-14 + i * 43, 300, 31, 226, 0x54447c, 0xa890c8); for (let i = 0; i < 6; i++) torre(-18 + i * 70, 318, 50, 172, 0x3c3064, 0xe0b8c0, 3);
    AMB = [0x2c2450, 0.34]; for (const s of [0, 1]) for (let i = 0; i < 2; i++) { const x = s ? 236 + i * 76 : -24 + i * 76; chimenea(x + 20, 330, 13, 104, { fuego: 1 }); humo(x + 20, 224, 9, 1, 0x9c7ca4, 0.4); nave(x, 336, 72, 44, { sierra: 3, c: 0xa4a0c0 }); }
    fill(P2([[-5, 334], [365, 334], [365, 440], [-5, 440]]), 0x2c2450); fill(P2([[160, 334], [200, 334], [330, 440], [30, 440]]), 0x4c4078); for (const [a, b, c] of [[338, 346, 2], [356, 370, 3], [386, 408, 5], [426, 440, 7]]) fill(P2([[180 - c, a], [180 + c, a], [180 + c * 1.5, b], [180 - c * 1.5, b]]), 0xc4b0d8);
    for (const [x0, h] of [[118, 52], [86, 78], [40, 118]]) { farola(x0, 340 + h * 0.62, h, 1); farola(360 - x0, 340 + h * 0.62, h, -1); } // todas iguales
    for (const [x, y, z, l] of [[92, 96, 0.9, [[90, 102], [30, 334], [150, 334]]], [262, 70, 1, [[258, 78], [196, 334], [330, 334]]], [180, 148, 0.7, 0]]) centinela(x, y, z, false, l);
  } },
  fig(() => robotEsp(180, 414, 118, { arm: [[-17, -34], [-15.4, -23]] }), 0xffc8b8, 0x8c90f0, 1.1),
] });
ESC['k-alto'] = () => ({ amb: [0x3c2050, 0.36], capas: [
  { fn: () => {
    TORRES([0x1c1438, 0x30204c, 0x4c2c60, 0x743c68, 0xa4546c], 0x4c3864, 0x342650, 0xa47ca0, 0xd89890, 316); fill(P2([[-5, 314], [365, 314], [365, 440], [-5, 440]]), 0x2c1e44); for (const b of [340, 372, 412]) rc(-5, b, 370, 1, 0x1c1434);
    // la barrera
    AMB = [0x3c2050, 0.2]; for (const a of [214, 340]) { caja(a, 262, 18, 86, 0x8c84a8, 0.24); rc(a + 4, 270, 10, 10, 0xff5c50); halo(a + 9, 275, 26, '255,92,80', 0.6); } rc(232, 290, 108, 11, 0xf0ecf4); for (let i = 0; i < 6; i++) fill(P2([[236 + i * 19, 290], [246 + i * 19, 290], [240 + i * 19, 301], [230 + i * 19, 301]]), 0xe04c48);
    centinela(252, 122, 2.1, false, [[232, 132], [-10, 350], [-10, 440], [250, 440]]); fill(oval(122, 404, 130, 22), 0xff5c50, 0.3); sombras(0x180c2c, 0.5, [[52, 410, 22, 16], [136, 410, 14, 20]], -1.6);
  } },
  fig(() => robotH(52, 412, 156, { f: -1, arm: [[-17, -34], [-12, -25]], boca: 'recta', cab: [0, -0.4, -0.08] }), 0xff8c78, 0x8c90f0, -1.3),
  { yo: 1 },
  { fn: () => pinta(() => criatura(94, 420, 92, 0, -1), luzDe(0xff8c78, 0x8c90f0, -1.1)) },
] });
ESC['k-pasad'] = () => ({ amb: [0x24305c, 0.34], capas: [
  { fn: () => {
    TORRES([0x141c40, 0x1c2c58, 0x2c4870, 0x447488, 0x78a898], 0x34486c, 0x243454, 0x8cc0b8, 0xb8e4c8, 316); fill(P2([[-5, 314], [365, 314], [365, 440], [-5, 440]]), 0x1c2444); for (const b of [340, 372, 412]) rc(-5, b, 370, 1, 0x141830);
    AMB = [0x24305c, 0.2]; for (const a of [214, 340]) { caja(a, 262, 18, 86, 0x8c9cb8, 0.24); rc(a + 4, 270, 10, 10, 0x5cf0a0); halo(a + 9, 275, 26, '92,240,160', 0.6); } g.save(); g.translate(226, 296); g.rotate(-1.2); rc(0, -5, 108, 11, 0xf0ecf4); for (let i = 0; i < 6; i++) fill(P2([[6 + i * 18, -5], [16 + i * 18, -5], [10 + i * 18, 6], [0 + i * 18, 6]]), 0x3cb878); g.restore();
    centinela(92, 112, 1.9, true, [[104, 126], [60, 440], [365, 440], [365, 330]]); fill(oval(206, 404, 150, 22), 0x5cf0a0, 0.28); sombras(0x0c1428, 0.5, [[300, 410, 22, 16], [190, 412, 14, 20], [250, 412, 14, 16]], 1.6);
  } },
  fig(() => robotH(308, 408, 150, { f: -1, arm: [[-19, -40], [-26, -46]], arm2: [[18, -36], [14, -26]], ab: 0.7, ojos: 'feliz' }), 0xa4ffd0, 0x8c90f0, 1.2),
  { yo: 1 },
  { fn: () => { pinta(() => criatura(246, 420, 92, 0, -1), luzDe(0xa4ffd0, 0x8c90f0, 1.1)); pinta(() => { humano(116, 418, 166, quien(15), { f: -1, paso: 1, viento: 1.2, arm: [[-6, -70], [-10, -58]], ha: -1 }); humano(44, 420, 170, Object.assign(quien(9), { beard: 1 }), { f: -1, paso: 1, viento: 1.2, lleva: 'maleta', arm: [[-6, -70], [-10, -58]], ha: -1 }); }, luzDe(0xa4ffd0, 0x8c90f0, 1.2)); } },
] });
// En una acera, los robots toman medidas; en la otra, la gente hace lo que le parece
ESC['k-aceras'] = () => ({ amb: [0x8c84c0, 0.2], capas: [
  { fn: () => {
    TORRES([0x5c74b8, 0x8494c8, 0xa8acd0, 0xd0bcd0, 0xf0ccc0], 0x8c88b8, 0x6c6ca0, 0xc4c8e8, 0xe0e4f8, 214); AMB = [0x8c84c0, 0.24]; for (let i = 0; i < 5; i++) nave(-14 + i * 78, 216, 74, 34, { c: 0xc4c4d8, sierra: 3 }); rc(-5, 214, 370, 36, 0xa4a4c4); rc(-5, 214, 370, 2, 0xd4d4e8); rc(-5, 250, 370, 5, 0x7c7ca4);
    rc(-5, 255, 370, 66, 0x5c5c88); for (let i = 0; i < 7; i++) rc(6 + i * 56, 286, 32, 4, 0xe4e0f0); rc(-5, 320, 370, 5, 0xf0dcc8); fill(P2([[-5, 325], [365, 325], [365, 440], [-5, 440]]), 0xd0b0a4); for (const b of [352, 392]) rc(-5, b, 370, 1, 0xb09090); for (let i = 0; i < 8; i++) rc(18 + i * 52, 325, 1, 110, 0xb09090);
    // lo que la criatura ha pintado con tiza
    for (const [a, c] of [[0, 0xffffff], [1, 0xffe070], [2, 0xff8ca8]]) { g.lineWidth = 3; g.strokeStyle = hx(c); g.beginPath(); g.ellipse(176, 414, 42 - a * 9, 22 - a * 5, 0, Math.PI, 0); g.stroke(); } flor(106, 424, 1, 0xff78ac); flor(236, 428, 0.9, 0x58c8d8);
  } },
  ...[30, 90, 150, 210, 270, 330].map((x, i) => fig(() => { clon(x, 250, 104, { arm: [[-16, -33], [-10, -31]], arm2: [[15, -34], [6, -32]], boca: i === 3 ? 'o' : 'recta', cab: i === 3 ? [0, 0, 0.12] : undefined }); rc(x - 15, 213, 15, 10, 0x3c4468); rc(x - 13, 215, 11, 6, 0x8cf0ff); }, 0xfff0e0, 0x6c7cd0, 1)),
  { fn: () => { g.setLineDash([4, 4]); g.lineWidth = 1.8; g.strokeStyle = '#8cf0ff'; for (const [a, b, c, d] of [[81, 222, 50, 290], [141, 222, 186, 340], [261, 222, 294, 290], [201, 222, 196, 340]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } g.setLineDash([]); } },
  fig(() => { humano(40, 424, 156, Object.assign(quien(14), { hat: 'paja', kind: 'agricultor' }), { f: -1, pack: false, arm: [[-10, -70], [-18, -68]], ha: 0, viento: 0.6 }); }, 0xfff4d8, 0x6c7cd0, 1.2),
  { fn: () => { AMB = [0xd0b0a4, 0.06]; fill(P2([[62, 404], [90, 404], [86, 426], [66, 426]]), N(0xe46c58)); rc(60, 401, 32, 5, N(0xf4887c)); for (const [a, b, l] of [[76, 376, 8], [68, 384, 6], [85, 382, 7]]) { T0([[76, 402], [a, b]], 0x3c8c54, 2); fill(oval(a, b, l, l * 0.7), 0x58b06c); } } },
  { yo: 1 },
  { fn: () => pinta(() => criatura(196, 420, 92, 0, 1), luzDe(0xfff4d8, 0x6c7cd0, 1.1)) },
] });
// Uno cruza la calle y pide un pincel
ESC['k-pincel'] = () => ({ amb: [0x8c84c0, 0.3], capas: [
  { fn: () => {
    TORRES([0x6c5ca0, 0x9c74ac, 0xd094a8, 0xf4b498, 0xffd4a0], 0xa87ca4, 0x80628c, 0xe4bcc0, 0xffdcb0, 292); fill(oval(188, 156, 26, 26), 0xfff4d0); halo(188, 156, 140, '255,236,180', 0.8); for (const a of [0, 1, 2, 3]) torre(-30 + a * 62 + (a > 1 ? 186 - 62 * 0 - 0 : 0), 292, 46, 132, 0x80628c, 0xffdcb0); rc(-5, 290, 370, 160, 0x8c6c90); rc(-5, 290, 370, 4, 0xe8c4b8); rc(-5, 330, 370, 120, 0x6c5480); for (let i = 0; i < 4; i++) rc(10 + i * 100, 352, 56, 7, 0xd8c0d0);
  } },
  { fn: () => { // la cadena, con un hueco: el que ha salido
    AMB = [0x8c6c90, 0.34]; cinta(-6, 246, 366, 246, 1.1, { suelo: 292, cosas: [], paso: 999 }); V = Object.assign({}, DET.v, { rim: [[0xffe0b0, 1, 0, 0.7]], tono: (n, c) => mx(c, 0x8c6c90, 0.36) }); capa(() => { for (const x of [20, 66, 112, 158, 250, 296, 342]) clon(x, 252, 66, { arm: [[-16, -33], [-13, -24]] }); }); } },
  fig(() => robotH(276, 510, 318, { pal: GRIS, arm: [[-20, -38], [-27, -45]], g1: 0.2, ab: 0.9, boca: 'o', cab: [-0.4, 0.4, -0.06] }), 0xffe8c0, 0x8c8cf0, -1.8),
  { yo: 1 },
] });
// EL MURAL: las cuatro ciudades, de abajo arriba, en una pared de la Capital
ESC['k-cuatro'] = () => ({ st: { dark: 0x241840, shade: 0 }, amb: [0, 0], capas: [
  { fn: () => {
    AMB = [0, 0]; ladrillos(-5, -5, 370, 445, 0x9c98b4, 0.16); g.save(); g.clip(shp([[20, 14], [110, 8], [200, 15], [300, 8], [342, 18], [347, 110], [341, 220], [348, 310], [338, 376], [240, 382], [130, 375], [24, 382], [13, 300], [19, 200], [12, 90]]));
    // arriba, la Costa: el sol que sale a pasear y los barcos con alas
    rc(0, 0, 360, 130, 0xffc46c); for (let i = 0; i < 9; i++) { const a = Math.PI + i * 0.3927; fill(P2([[180, 128], [180 + 260 * Math.cos(a - 0.08), 128 + 260 * Math.sin(a - 0.08)], [180 + 260 * Math.cos(a + 0.08), 128 + 260 * Math.sin(a + 0.08)]]), 0xffdc94); } solPasea(180, 52, 0.72); rc(0, 96, 360, 50, 0x3c9cc4); for (let i = 0; i < 12; i++) T0([[i * 32 - 8, 106], [i * 32 + 2, 100], [i * 32 + 12, 106], [i * 32 + 24, 101]], 0xa4e4f0, 2.4); for (const [x, y, z, c] of [[66, 92, 1, 0xe0504c], [296, 88, 1.05, 0x6c4cb0]]) { const X = at2(x, y, z); for (const s of [-1, 1]) for (const [a, k] of [[0, 1], [1, 0.76], [2, 0.5]]) part(limb(X([[s * 12, -8 + a * 2], [s * (30 * k + 6), -22 * k - 2], [s * (46 * k + 6), -26 * k - 2]]), [5 * z, 6 * z, 3 * z]), a % 2 ? 0xffffff : 0xffe8a0); fill(P2(X([[-24, -8], [24, -8], [17, 8], [-16, 8]])), c); fill(P2(X([[-8, -8], [-8, -20], [12, -20], [12, -8]])), 0xfff4dc); for (const a of [-3, 6]) fill(oval(x + a * z, y - 14 * z, 2.4 * z, 2.4 * z), c); rc(x + 4 * z, y - 30 * z, 5 * z, 10 * z, 0xffb040); }
    // la Helada: nieve, la caldera y quien cuenta
    fill(wavy(140, 6, 0.03, 1), 0xe4f4fc); fill(wavy(152, 5, 0.035, 2), 0xa8d4ec); { const r = R.rng(3); for (let i = 0; i < 40; i++) fill(oval(r() * 360, 150 + r() * 80, 1.8, 1.8), 0xffffff); } fill(oval(180, 222, 84, 62), 0xffb45c); fill(oval(180, 222, 62, 48), 0xffdc8c); part(rrect(158, 178, 44, 46, 10), 0xc8404c); fill(oval(180, 202, 12, 12), 0xffe070); for (let i = -1; i < 2; i++) rc(179 + i * 6, 191, 2, 22, 0xc8404c); rc(175, 150, 10, 30, 0x8c2c44); const M = (x, y, z, c, h, f = 1, up) => { const X = at2(x, y, z, f); fill(shp(X([[-5, 0, 1], [-5.4, -14], [0, -19], [5.4, -14], [6, 0, 1]])), c); fill(oval(x, y - 23 * z, 4.6 * z, 5 * z), h); T0(X(up ? [[-3, -14], [-10, -22], [-12, -30]] : [[-3, -14], [-10, -11]]), c, 3 * z); }; for (const [x, c, h, f, up] of [[116, 0x3c6cc0, 0xc88c60, -1], [138, 0x58a86c, 0xf4c8a4, -1], [226, 0xb468c8, 0x8c5c40, 1, 1], [248, 0xe88c3c, 0xe8b48f, 1]]) M(x, 232, 1, c, h, f, up); robotTrazo(282, 232, 0.66, 0x24448c, 3);
    // el Desierto: toldos de cristal
    fill(wavy(238, 6, 0.03, 2), 0xf4b85c); fill(wavy(252, 5, 0.025, 1), 0xe89c44); for (const [i, c] of [[0, 0xff6c5c], [1, 0xffe070], [2, 0x48c8a0], [3, 0x9c70e8], [4, 0x4cb0f0]]) { const x = 26 + i * 62; rc(x + 2, 264, 3, 44, 0x8c4c3c); rc(x + 58, 264, 3, 44, 0x8c4c3c); fill(P2([[x, 268], [x + 22, 244], [x + 42, 245], [x + 63, 268], [x + 46, 276], [x + 18, 276]]), c); fill(P2([[x + 22, 244], [x + 42, 245], [x + 46, 276], [x + 18, 276]]), mx(c, 0xffffff, 0.45)); fill(P2([[x + 10, 308], [x + 54, 308], [x + 48, 300], [x + 18, 300]]), c, 0.5); } for (const [x, c, h, f] of [[58, 0x3c6cc0, 0x8c5c40, 1], [126, 0xe0504c, 0xf4c8a4, -1], [196, 0x58a86c, 0xc88c60, 1], [300, 0xb468c8, 0xe8b48f, -1]]) M(x, 306, 0.9, c, h, f); 
    // abajo, Piedra: las fábricas pintadas
    fill(wavy(312, 6, 0.03, 0), 0x7cc46c); fill(wavy(340, 5, 0.03, 2), 0x58a45c); for (const [x, c, c2] of [[40, 0x6c8cf0, 0xffe070], [140, 0xff7ca8, 0xffffff], [240, 0xffc040, 0xe0504c]]) { for (let i = 0; i < 3; i++) fill(P2([[x + i * 25, 330], [x + i * 25, 314], [x + (i + 1) * 25, 330]]), mx(c, 0x241840, 0.3)); rc(x, 329, 76, 38, c); rc(x + 52, 290, 12, 40, c2); for (const b of [296, 308]) rc(x + 52, b, 12, 5, c); for (let i = 0; i < 3; i++) fill(oval(x + 58 + i * 7, 284 - i * 7, 5 + i * 1.6, 5 + i * 1.4), 0xffffff); for (let i = 0; i < 4; i++) { if (x === 40) fill(oval(x + 11 + i * 18, 346, 6, 6), c2); else if (x === 140) flor(x + 11 + i * 18, 364, 1, i % 2 ? 0xffe070 : 0xffffff); else T0([[x + 2 + i * 18, 360], [x + 9 + i * 18, 338], [x + 18 + i * 18, 360]], c2, 4); } } g.restore();
    ladrillosVelo(-5, -5, 370, 390); // los ladrillos se notan debajo de la pintura
    fill(P2([[-5, 392], [365, 392], [365, 440], [-5, 440]]), 0x6c6894); rc(-5, 392, 370, 3, 0xb0acd0); for (const [x, c] of [[40, 0xffc838], [58, 0xe0504c], [316, 0x3c9cc4], [334, 0x58a86c]]) bote(x, 408, 1, c);
  } },
  fig(() => { st = DET.st; robotEsp(180, 430, 104, { cab: [0, 0, -0.06], arm: [[-17, -34], [-15, -23]] }); humano(244, 430, 104, { s: 2, h: 3, hat: '', long: true, kind: 'artista', scarf: 2 }, { pack: false, pincel: 0xff7ca8, arm: [[-11, -78], [-19, -88]], ha: 0.8, viento: 0.3 }); criatura(118, 430, 62, 0, -1); }, 0xffecc8, 0x8c90e0, 1),
] });
// Todos en la plaza, y el papel en blanco
const MONUMENTO = (x, y, z) => { const X = at2(x, y, z); fill(oval(x, y, 62 * z, 9 * z), N(0x8c84b0)); caja(x - 46 * z, y - 12 * z, 92 * z, 12 * z, 0xe4e0ec, 0.16); caja(x - 32 * z, y - 24 * z, 64 * z, 12 * z, 0xf4f0f8, 0.16); part(limb(X([[-18, -24], [-26, -60], [-13, -92]]), [14 * z, 12 * z, 9 * z]), N(0xe0a47c), { k: 1.4 }); part(limb(X([[18, -24], [26, -60], [13, -92]]), [14 * z, 13 * z, 10 * z]), N(0xc4ccdc), { k: 1.4 }); for (const b of [-40, -58, -76]) T0(X([[16 - b * 0.06, b - 2], [29 - Math.abs(b + 58) * 0.14, b + 2]]), N(0x8c94b0), 1.6); for (const [a, b] of [[-15, -100], [-9, -103], [-20, -96]]) part(limb(X([[-13, -90], [a, b]]), [5 * z, 3.4 * z]), N(0xe0a47c), { sh: 0 }); pinza(x + 12 * z, y - 94 * z, 5 * z, N(0xf4b844), 1.9, z, 0.4); halo(x, y - 122 * z, 60 * z, '255,236,150', 0.9); for (let i = 0; i < 10; i++) { const a = i * 0.628; T0([[x + 22 * z * Math.cos(a), y - 122 * z + 22 * z * Math.sin(a)], [x + 29 * z * Math.cos(a), y - 122 * z + 29 * z * Math.sin(a)]], 0xffb040, 3.4 * z); } part(oval(x, y - 122 * z, 18 * z, 18 * z), 0xffd44c, { k: 1.6 }); };
ESC['k-paz'] = () => ({ amb: [0xb0a4d0, 0.16], capas: [
  { fn: () => {
    TORRES([0x5c8cd4, 0x84ace0, 0xb4cce8, 0xe4dce4, 0xfce4c4], 0x9ca4d0, 0x7c84b4, 0xdce4f8, 0xf0f4ff, 250); for (const [x, c] of [[20, 0xff8c78], [82, 0xffd060], [268, 0x6cd0a0], [330, 0xb88cf0]]) { rc(x - 14, 156, 30, 48, c); for (let i = 0; i < 3; i++) fill(oval(x - 6 + i * 7, 170 + (i * 11) % 24, 4, 4), 0xffffff); } for (let i = 0; i < 2; i++) { const y = 70 + i * 34; T0([[-5, y], [90, y + 26], [180, y + 8], [270, y + 26], [365, y]], 0xffffff, 1.2); for (let j = 0; j < 18; j++) { const u = j / 17, x = u * 360, yy = y + 24 * Math.pow(Math.sin(u * 6.283), 2) + 8 * Math.pow(Math.sin(u * 3.1416), 8); fill(P2([[x - 6, yy], [x + 6, yy], [x, yy + 12]]), [0xff6c8c, 0xffd03c, 0x5cb8ff, 0x7fd85c][j % 4]); } }
    fill(P2([[-5, 248], [365, 248], [365, 440], [-5, 440]]), 0xd8ccd8); rc(-5, 248, 370, 2, 0xf4ecf4); for (const b of [274, 312, 372]) rc(-5, b, 370, 1, 0xb8a8c0); AMB = [0xb0a4d0, 0.1]; MONUMENTO(180, 262, 1.06);
  } },
  fig(() => { for (const [x, i, T] of [[22, 4, 104], [54, 13, 100], [86, 17, 106]]) humano(x, 308, T, quien(i), { f: -1, pack: false, viento: 0.5, arm: [[-5, -70], [-7, -58]], ha: -1 }); for (const x of [272, 306, 340]) clon(x, 308, 96, { arm: [[-16, -33], [-13, -24]] }); }, 0xfff4e0, 0x8c94e0, 1),
  fig(() => robotH(190, 372, 150, { arm: [[-17, -35], [-10, -44]], g1: 0.6, ab: 0, arm2: [[17, -34], [11, -26]], boca: 'recta', mira: 0.8, cab: [0, 0, 0.1] }), 0xfff4e0, 0x8c94e0, 1.2),
  { fn: () => { // la mesa y el papel
    AMB = [0xb0a4d0, 0.08]; fill(P2([[88, 346], [272, 346], [300, 378], [60, 378]]), N(0xc88c60)); rc(60, 378, 240, 8, N(0x9c6448)); for (const a of [70, 284]) rc(a, 386, 7, 46, N(0x7c4c3c)); fill(P2([[132, 350], [230, 350], [242, 373], [120, 373]]), 0xfffdf4); rc(120, 373, 122, 1, 0xd8c8c0); T0([[250, 358], [264, 352]], 0x3c5cb0, 2.6); } },
  { yo: 1 },
  fig(() => { clon(322, 430, 150, { arm: [[-17, -36], [-14, -45]], ab: 0.1, boca: 'o' }); criatura(104, 430, 88, 0, -1); }, 0xfff4e0, 0x8c94e0, 1.2),
] });
// El tratado, con sus tachones
ESC['k-tratado'] = () => ({ amb: [0xb0a4d0, 0.06], capas: [
  { fn: () => { rc(-5, -5, 370, 445, 0xb47c54); for (let i = 0; i < 6; i++) { rc(-5, i * 76, 370, 2, 0x8c5c40); rc(-5, i * 76 + 2, 370, 1, 0xd8a070); for (let j = 0; j < 4; j++) ink([[j * 100 - 20, i * 76 + 30 + j * 7], [j * 100 + 30, i * 76 + 26 + j * 9], [j * 100 + 70, i * 76 + 32 + j * 6]], 1, 0xa06c48); } halo(180, 190, 260, '255,236,190', 0.4); for (const [a, b, c] of [[20, 404, 0xe0504c], [338, 30, 0x3c9cc4]]) bote(a, b, 1.5, c); } },
  { fn: () => papel(180, 206, 292, 364, -0.02, 0xfffcf0, () => {
    // el sol de la esquina
    fill(oval(112, -148, 24, 24), 0xffc838); fill(oval(106, -154, 9, 8), 0xffe48c); for (let i = 0; i < 11; i++) { const a = i * 0.571; T0([[112 + 30 * Math.cos(a), -148 + 30 * Math.sin(a)], [112 + 41 * Math.cos(a + 0.06), -148 + 41 * Math.sin(a + 0.06)]], 0xff9c38, 4); } for (const a of [-7, 8]) fill(oval(112 + a, -152, 2.2, 3), 0x3c2c4c); T0([[103, -142], [112, -136], [121, -142]], 0x3c2c4c, 2.2);
    // manos y pinzas, firmando
    const MA = (x, y, c, a) => { g.save(); g.translate(x, y); g.rotate(a); fill(oval(0, 4, 9, 9.6), c); for (const [b, l, q] of [[-9, 2, -0.9], [-5.6, -14, -0.16], [0, -17, 0], [5.6, -14, 0.16]]) part(limb([[b * 0.7, b === -9 ? 4 : -2], [b * 1.3, l]], [4.6, 4]), c, { sh: 0 }); g.restore(); }, PI = (x, y, c, a) => { g.save(); g.translate(x, y); g.rotate(a); for (const s of [-1, 1]) part(limb([[0, 9], [s * 9, 0], [s * 5, -13]], [6, 6.4, 4]), c, { sh: 0 }); fill(oval(0, 10, 5, 5), c); g.restore(); };
    MA(-112, 124, 0xe0504c, -0.2); PI(-76, 132, 0x3c9cc4, 0.1); MA(-38, 122, 0x58a86c, 0.15); PI(0, 134, 0xf08444, -0.1); MA(38, 124, 0x9c70e8, -0.1); PI(76, 130, 0xff78ac, 0.2); MA(112, 122, 0xffb030, 0.1); for (let i = 0; i < 7; i++) T0([[-126 + i * 38, 156], [-118 + i * 38, 150], [-112 + i * 38, 157], [-102 + i * 38, 152]], [0x3c5cb0, 0x4c5878][i % 2], 1.8);
    robotTrazo(-114, -124, 0.62, 0x3c5cb0, 2.2); flor(112, 92, 1, 0xff78ac);
  }) },
  { px: (s) => { s.save(); s.translate(180, 206); s.rotate(-0.02); s.imageSmoothingEnabled = false; const L = (q, x, y, c, z = 2) => R.drawText(s, q, x, y, c, 'left', z, null), T = (x, y, w) => { s.fillStyle = '#d84c34'; for (let i = 0; i < 3; i++) s.fillRect(x - 2, y + 1 + i * 4, w + 4, 2); for (let i = 0; i < w; i += 5) s.fillRect(x + i, y + (i * 7) % 9, 3, 2); };
    letra(s, 'LA PAZ', -22, -158, '#3c5cb0', 5); L('1. AQUI NO SE ECHA', -132, -98, '#2a3142'); L('A NADIE.', -108, -82, '#2a3142'); L('2. LAS FABRICAS SON', -132, -54, '#2a3142'); L('NUESTRAS', -108, -38, '#2a3142'); T(-108, -39, 62); L('DE TODOS.', -36, -38, '#3c8c54'); L('3. HAY QUE INBENTAR', -132, -10, '#2a3142'); L('ALGO CADA DIA.', -108, 6, '#2a3142'); L('4. EL ORNO QUEMA.', -132, 34, '#2a3142'); L('5. COPIAR', -132, 62, '#2a3142'); T(-108, 61, 46); L('CANTAR SE', -50, 62, '#b04cc0'); L('PUEDE. AUNQUE SEA MAL.', -108, 78, '#b04cc0'); s.restore(); } },
  { fn: () => { V = Object.assign({}, DET.v, luzDe(0xfff0cc, 0x8c94e0, 1.6)); capa(() => { part(limb([[388, 452], [350, 420], [318, 392]], [30, 32, 26]), BOT.chapa, { k: 3 }); T0([[306, 394], [328, 376]], BOT.chapa2, 4); part(limb([[318, 408], [286, 350]], [7, 7]), 0x3c5cb0, { k: 1.6 }); fill(P2([[283, 352], [289.6, 349], [282, 342]]), 0x2a3142); pinza(308, 380, 12, BOT.amarillo, 0.85, 2.2, 0.12); }); } },
] });
// Caen piedras, y cada cual ya piensa qué hacer con ellas
ESC['k-piedras'] = () => ({ amb: [0x4c4484, 0.26], capas: [
  { fn: () => {
    bandas([0x1c2050, 0x302c6c, 0x544488, 0x8c609c, 0xd08898, 0xffc094], 320, 3); estrellas(23, 90, 120); for (const [a, b, l, z] of [[170, 126, 96, 1.6], [60, 74, 50, 1], [286, 88, 60, 1.1], [226, 50, 36, 0.7], [112, 40, 34, 0.7], [338, 170, 48, 0.9], [22, 160, 44, 0.8]]) meteoro(a, b, l, z);
    for (let i = 0; i < 9; i++) torre(-14 + i * 43, 330, 31, 78 + (i * 37) % 44, 0x6c5490, 0xffd8a8); for (let i = 0; i < 7; i++) { const x = -30 + i * 62; torre(x, 336, 46, 62, 0x4c3c70, 0xffe0a0); rc(x, 288, 46, 8, [0xff7c70, 0xffc850, 0x58c8a0, 0x6ca8f0, 0xb888f0][i % 5]); }
    // una azotea, con barandilla
    fill(P2([[-5, 340], [365, 340], [365, 440], [-5, 440]]), 0x544880); rc(-5, 338, 370, 5, 0xe8d4d4); for (const b of [366, 400]) rc(-5, b, 370, 1, 0x3c3464); AMB = [0x4c4484, 0.1];
    const nubeIdea = (x, y, z, l) => { for (const [a, b, q] of [[-20, 2, 15], [0, -6, 19], [20, 1, 15], [0, 8, 17]]) fill(oval(x + a * z, y + b * z, q * z, q * 0.86 * z), 0xfff8ec); for (const [a, b, q] of l) fill(oval(a, b, q, q), 0xfff8ec); };
    nubeIdea(60, 222, 1.14, [[60, 250, 4], [62, 261, 2.6]]); barcoTrazo(60, 232, 0.72, 0x3c5cb0, true, 0xf09030, 2); nubeIdea(188, 196, 1.2, [[192, 226, 4], [194, 238, 2.6]]); robotTrazo(182, 214, 0.52, 0xe0703c, 2); flor(204, 212, 0.9, 0xff78ac); nubeIdea(304, 226, 1.14, [[302, 254, 4], [300, 265, 2.6]]); casaTrazo(304, 240, 1.3, 0x58a05c, 2); T0([[314, 216], [314, 206]], 0x58a05c, 2);
  } },
  fig(() => { clon(118, 378, 108, { arm: [[-17, -46], [-20, -57]], ab: 0.6, ojos: 'feliz', cab: [0, 0, 0.16] }); clon(250, 378, 108, { f: -1, arm: [[-17, -34], [-15, -24]], boca: 'o', cab: [0, 0, 0.16] }); }, 0xffd0a8, 0x8c9cf8, 1),
  fig(() => robotH(194, 418, 150, { arm: [[-18, -45], [-22, -57]], ab: 0.7, arm2: [[19, -42], [24, -52]], ojos: 'feliz', cab: [0, -0.4, 0.06] }), 0xffd0a8, 0x8c9cf8, 1.3),
  { yo: 1 },
  fig(() => { humano(306, 426, 158, Object.assign(quien(14), { hat: '' }), { pack: false, ...BRAZO.arriba, viento: 0.8 }); criatura(262, 430, 92, 0, 1); humano(20, 430, 154, Object.assign(quien(21), { hat: '' }), { f: -1, pack: false, viento: 0.8, arm: [[-8, -70], [-5, -62]], ha: -2 }); }, 0xffd0a8, 0x8c9cf8, 1.3),
] });
// La pared vacía, el bote y lo que acaba pintando
const ALERO = (noche) => { if (noche) { bandas([0x10123a, 0x1a1e50, 0x2a2c68, 0x443e80], 330, 2); estrellas(29, 90, 200); } else { bandas([0x6ca4dc, 0x98c0e4, 0xccd4dc, 0xffdcb0], 330, 2); } };
const casaAlas = (x, y, z) => { const X = at2(x, y, z); for (const s of [-1, 1]) for (const [a, k, c] of [[0, 1, 0xffc838], [1, 0.8, 0xffe070], [2, 0.58, 0xfff0a8]]) part(limb(X([[s * 24, -18 + a * 7], [s * (24 + 26 * k), -34 * k - 8 + a * 9], [s * (24 + 46 * k), -44 * k - 6 + a * 12]]), [9 * z, 12 * z, 5 * z]), c, { k: z, sh: 0 }); fill(P2(X([[12, -36], [10, -70], [22, -72], [25, -36]])), 0xf4f0ec); for (const b of [-62, -48]) fill(P2(X([[10.6, b], [23, b - 1.4], [23.6, b + 5], [11, b + 6]])), 0xe0504c); for (const [a, b, q] of [[20, -80, 6], [30, -90, 8], [44, -97, 9]]) ro(x + a * z, y + b * z, q * z, 0x8cb4e0, 3.4 * z); fill(P2(X([[-27, 4], [-31, -33], [25, -38], [29, 1]])), 0xff8c5c); fill(P2(X([[-40, -30], [-8, -62], [36, -37]])), 0x3c74d0); fill(P2(X([[-22, -24], [-7, -26], [-6, -11], [-21, -9]])), 0xffe884); T0(X([[-14.6, -25, 1], [-13.4, -10, 1]]), 0x8c3c3c, 1.8 * z); T0(X([[-22, -17, 1], [-6, -18.6, 1]]), 0x8c3c3c, 1.8 * z); fill(P2(X([[6, 3], [4, -20], [17, -22], [20, 2]])), 0x8c4cb0); fill(oval(x + 15 * z, y - 9 * z, 1.6 * z, 1.6 * z), 0xffe070); };
const PARED = (noche, hecho) => {
  const A0 = noche ? [0x1c1c4c, 0.5] : [0xffc89c, 0.08]; AMB = A0; ALERO(noche); for (let i = 0; i < 3; i++) torre(-24 + i * 34, 352, 26, 190 - i * 8, N(0x8c88b8), noche ? 0xe8c890 : 0xe4ecf8, 3); if (!noche) for (const [x, y, c] of [[-24, 190, 0xff8c78], [10, 236, 0xffd060], [44, 214, 0x6cd0a0]]) rc(x, y, 26, 26, c);
  ladrillos(84, 64, 290, 300, N(0xe0d4cc), 0.12); rc(80, 56, 290, 9, N(NAR)); rc(80, 65, 290, 2, N(0x3c4058)); for (let i = 0; i < 4; i++) { fill(P2([[86 + i * 74, 56], [86 + i * 74, 24], [160 + i * 74, 56]]), N(0x8c9cb8)); fill(P2([[86 + i * 74, 56], [86 + i * 74, 24], [93 + i * 74, 27], [93 + i * 74, 56]]), noche ? 0xffdc98 : N(0xbce4f4)); } rc(78, 352, 290, 12, N(0xa4a8c0)); tubo([[97, 64], [97, 352]], 7, 0xc4c8d4);
  fill(P2([[-5, 362], [365, 362], [365, 440], [-5, 440]]), noche ? 0x24244c : 0xc0a8a8); rc(-5, 362, 370, 2, noche ? 0x4c4c84 : 0xe8d4cc); for (const b of [384, 412]) rc(-5, b, 370, 1, noche ? 0x1a1a3c : 0xa08c94);
  if (noche) { halo(228, 196, 150, '255,232,180', 0.5); fill(P2([[216, 84], [240, 84], [330, 364], [126, 364]]), 0xfff0c0, 0.2); } T0([[228, 66], [228, 76]], N(0x3c4058), 3); fill(P2([[218, 76], [238, 76], [244, 86], [212, 86]]), N(0x3c4058)); rc(216, 86, 24, 3, noche ? 0xfff8d8 : 0xe4e8f0); if (hecho) casaAlas(228, 262, 1.5);
};
ESC['k-pared'] = () => ({ capas: [
  { fn: () => { PARED(true, false); fill(oval(296, 406, 26, 5), 0x12122c, 0.7); AMB = [0x1c1c4c, 0.16]; bote(290, 404, 1.9, 0xffc838); T0([[276, 377], [310, 372]], 0x8c5c3c, 3.4); part(limb([[310, 372], [320, 370]], [6, 4]), 0xf4dcb4, { sh: 0 }); rc(283, 390, 14, 6, 0xfff6dc); sombras(0x10102c, 0.6, [[136, 404, 24, 16]], -1.4); } },
  fig(() => robotH(136, 408, 176, { f: -1, arm: [[-17, -34], [-12, -25]], boca: 'o', mira: -1, cab: [0.6, 0.6, -0.1] }), 0xffecc0, 0x7c8cf8, 1.4),
] });
ESC['k-pinta'] = () => { const A = CONTRA({ dark: 0x14122e, d: 0.72, rim: [[0xffe4a8, 1.6, -0.3, 1], [0x6c8cf0, -1.2, 0, 0.5]] }); return { v: A.v, st: A.st, capas: [
  { fn: () => { st = { dark: 0x241840, shade: 0 }; PARED(true, true); AMB = [0x1c1c4c, 0.2]; bote(292, 406, 1.7, 0xffc838); for (const [a, b, c] of [[318, 412, 0xffc838], [262, 416, 0x3c74d0], [330, 398, 0xff8c5c]]) fill(oval(a, b, 6, 2.2), c); for (const [a, b, c] of [[146, 300, 0xffc838], [312, 312, 0x3c74d0]]) fill(oval(a, b, 1.8, 5), c); } },
  { fn: () => { capa(() => { robotEsp(134, 412, 184, { f: 1, arm: [[-17, -34], [-15, -23]], cab: [0, 0, 0.07] }); }); } },
  { fn: () => { V = Object.assign({}, A.v, { rim: [[0xffe4a8, 1.4, -0.3, 1]] }); capa(() => { part(limb([[154, 334], [176, 312], [170, 276]], [9, 11, 9]), tint(BOT.chapa, 'bot-chapa')); part(limb([[168, 274], [186, 246]], [4, 4]), 0x6c4434); pinza(170, 268, 5, tint(BOT.amarillo, 'bot-amarillo'), 1.9, 1.6, 0.1); }); fill(shp([[183, 250, 1], [189, 252, 1], [193, 238]]), 0xffc838); } },
] }; };
ESC['k-pintada'] = () => ({ capas: [
  { fn: () => { const s0 = st; st = { dark: 0x241840, shade: 0 }; PARED(false, true); st = s0; fill(oval(40, 92, 24, 24), 0xfffae0); halo(40, 92, 120, '255,244,200', 0.8); AMB = [0xffc89c, 0.06]; bote(334, 400, 1.6, 0xffc838); T0([[322, 378], [350, 374]], 0x8c5c3c, 3); for (const [a, b, c] of [[318, 414, 0xffc838], [350, 420, 0x3c74d0]]) fill(oval(a, b, 6, 2.2), c); sombras(0x6c5464, 0.35, [[262, 412, 24, 16], [130, 416, 14, 22]], 1.2); } },
  fig(() => robotH(262, 414, 168, { arm: [[-17, -35], [-20, -25]], g1: 0, arm2: [[17, -34], [13, -24]], ojos: 'feliz', cab: [0, 0, 0.06] }), 0xfff4d8, 0x8c9cf0, 1.3),
  { yo: 1 },
] });
