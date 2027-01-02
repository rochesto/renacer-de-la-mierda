// Pinta las escenas de la historia (tools/historia/) y las deja en historia/*.webp, que es lo que lleva el juego.
// Uso: node tools/dibujar.js            todas
//      node tools/dibujar.js p-llama    solo esa
//      node tools/dibujar.js --hoja ver.png [escenas]    no guarda nada en historia/: hace una hoja para mirarlas
const fs = require('fs'), os = require('os'), path = require('path'), { chromium } = require('playwright');
const LOOK = { s: 4, h: 0, kind: 'agricultor', bun: true, scarf: 1, hat: '' }; // el primer humano de las hojas
const root = path.join(__dirname, '..'), at = (...p) => path.join(root, ...p), read = (f) => fs.readFileSync(at(f), 'utf8');
const args = process.argv.slice(2), sheet = args[0] === '--hoja' ? args.splice(0, 2)[1] : '';
const [, core] = read('js/figura.js').split(/ *\/\/ <\/?dibujo>\n/);
const kit = "const R = window.R, mix = R.art.mix;\n" + core + read('tools/historia/piezas.js') + read('tools/historia/escenas.js');
// un navegador con el juego y las piezas cargados
async function open() {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.goto('file://' + at('index.html')); await p.waitForFunction(() => window.R && window.R.TALE_ART);
  const ids = await p.evaluate((src) => { window.PINTA = new Function(src + '\nreturn { pintar, ids: Object.keys(ESC), cv };')(); return window.PINTA.ids; }, kit);
  return { b, p, ids };
}
(async () => {
  const one = await open(), list = args.length ? args : one.ids, bad = list.filter((a) => !one.ids.includes(a)); if (bad.length) throw new Error('No hay escena ' + bad.join(', '));
  // se reparten entre varios navegadores
  const n = Math.max(1, Math.min(list.length, os.cpus().length)), all = [one, ...(await Promise.all(Array.from({ length: n - 1 }, open)))], todo = list.slice(), done = {};
  await Promise.all(all.map(async ({ p }) => { while (todo.length) { const a = todo.shift(); done[a] = await p.evaluate(([a, look]) => window.PINTA.pintar(a, look).map((c) => c.toDataURL('image/webp', 1)), [a, sheet ? LOOK : null]); } }));
  if (sheet) {
    const url = await one.p.evaluate(async ([l]) => { const n = Math.min(l.length, 4), [c, x] = window.PINTA.cv(n * 370 - 10, Math.ceil(l.length / n) * 442 - 10); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); for (let i = 0; i < l.length; i++) { const m = new Image(); m.src = l[i]; await m.decode(); x.drawImage(m, (i % n) * 370, Math.floor(i / n) * 442); } return c.toDataURL(); }, [list.map((a) => done[a][0])]);
    fs.writeFileSync(sheet, Buffer.from(url.split(',')[1], 'base64'));
  } else {
    let sum = 0; fs.mkdirSync(at('historia'), { recursive: true });
    for (const a of list) done[a].forEach((u, i) => { const d = Buffer.from(u.split(',')[1], 'base64'); sum += d.length; fs.writeFileSync(at('historia', a + (i ? '-d' : '') + '.webp'), d); });
    console.log(list.length, 'escenas ·', Math.round(sum / 1024), 'KB');
  }
  await Promise.all(all.map(({ b }) => b.close()));
})().catch((e) => { console.error(e.message); process.exit(1); });
