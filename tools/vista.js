// Dibuja icons/vista.jpg, la imagen que enseñan los chats con el enlace del juego. Uso: node tools/vista.js (necesita Playwright)
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), root = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto('file://' + root + '/index.html'); await p.waitForFunction(() => window.R && R._debug);
  const url = await p.evaluate(async () => {
    const T = ['dinamo', 'prensa', 'vivienda', 'huerto', 'vivienda', 'mural', 'generador', 'vivienda', 'horno', 'planta', 'escuela', 'mural', 'vivienda', 'huerto', 'vivienda', 'huerto', 'plaza', 'fusor', 'mural', 'prensa'], land = ['2,2', '2,1', '1,2', '1,1', '3,2', '2,3', '3,1', '1,3', '3,3'], D = R._debug;
    const s = JSON.parse(JSON.stringify(D.save)); Object.assign(s, { runs: 23, map: 8, at: 'piedra' });
    s.city = { seed: 20, atm: 80, face: 777, machines: 0, humans: { ingeniero: 5, agricultor: 4, artista: 4 }, land, piers: [], log: [{ k: 'primera', r: 4 }, { k: 'combo', r: 14, n: 18 }, { k: 'amigo', r: 9 }], buildings: land.flatMap((l, i) => [0, 1, 2, 3].map((q) => { const [a, c] = l.split(',').map(Number); return { type: T[(i * 4 + q) % T.length], c: 2 * a + q % 2, r: 2 * c + (q >> 1), state: 'ok' }; })) };
    for (let n = 1; n < 400; n++) if (/cerezos/.test(R.mapTraits('piedra', n).skin) && R.mapTraits('piedra', n).rasgo === 'rio' && R.seedPlan('piedra', n)) { s.city.seed = n; break; }
    D.useSave(s); R.setLook(1);
    const v = new R.CityView(D.city, 300, 158, 0.8, 1, true), cv = document.createElement('canvas'), k = 1200 / 300; v.photo = v.still = true; v.mid = 92; v.oy = v.mid - (v.size * 14) / 2; v.k = 0.86; v.px = 0; v.py = 0; for (let i = 0; i < 60; i++) v.update(1 / 15);
    cv.width = 300 * R.PX; cv.height = 158 * R.PX; let x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.setTransform(R.PX, 0, 0, R.PX, 0, 0); v.draw(x);
    const out = document.createElement('canvas'); out.width = 1200; out.height = 630; x = out.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(cv, 0, 0, 1200, 158 * k);
    document.fonts.add(await new FontFace('J', 'url(fuentes/Jersey25.woff2)').load().catch(() => fetch('').then(() => null)));
    x.fillStyle = '#2a3142'; x.fillRect(0, 0, 560, 190); x.fillStyle = '#ffd24d'; x.fillRect(0, 190, 560, 10); x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.font = '400 150px J'; x.fillText('Renacer', 36, 116); x.fillStyle = '#ffd24d'; x.font = '400 54px J'; x.fillText('Lluvia de meteoritos', 40, 168);
    return out.toDataURL('image/jpeg', 0.86);
  });
  const jpg = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(path.join(root, 'icons/vista.jpg'), jpg); console.log('icons/vista.jpg', Math.round(jpg.length / 1024), 'KB'); await b.close();
})();
