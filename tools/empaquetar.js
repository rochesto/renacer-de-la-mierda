// Pone al día sw.js, prepara dist/web (para la app) y dist/renacer-web.zip (para el alojamiento). Uso: node tools/empaquetar.js
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), at = (...p) => path.join(root, ...p);
const dir = (d) => fs.readdirSync(at(d)).filter((f) => !f.startsWith('.')).sort().map((f) => d + '/' + f);
const files = ['index.html', 'manifest.webmanifest', ...dir('css'), ...dir('js'), ...dir('fuentes'), ...dir('historia'), ...dir('icons')];
const inWeb = (f) => !f.startsWith('historia/') || f.startsWith('historia/p-'); // la web solo cuenta la Ciudad de piedra

// la web no lleva el mismo index.html que la app: dice que es la edición web y cómo se ve el enlace en los chats
const site = (fs.readFileSync(at('js/enlace.js'), 'utf8').match(/R\.SITE = '([^']*)'/) || [])[1];
if (site && !/^https:\/\/[^\s"<>]+\/$/.test(site)) throw new Error('R.SITE (js/enlace.js) tiene que empezar por https:// y acabar en /');
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('index.html ha cambiado: falta ' + a); return s.replace(a, () => b); };
const card = [['og:type', 'website'], ['og:title', 'Renacer: lluvia de meteoritos'], ['og:description', 'Los robots echaron a los humanos, y ahora los necesitan: ellos solos no saben imaginar. Construye tu ciudad y visita las de los demás.'], ['og:locale', 'es_ES'],
  ...(site ? [['og:url', site], ['og:image', site + 'icons/vista.jpg'], ['og:image:width', '1200'], ['og:image:height', '630']] : [])].map(([k, v]) => `  <meta property="${k}" content="${v}">\n`).join('') + (site ? '  <meta name="twitter:card" content="summary_large_image">\n' : '');
const page = fs.readFileSync(at('index.html'), 'utf8');
// la versión que se ve en los ajustes tiene que ser la de la app
const name = (fs.readFileSync(at('movil/android/app/build.gradle'), 'utf8').match(/versionName "([^"]+)"/) || [])[1];
if (!page.includes(`>Renacer ${name}<`)) throw new Error(`index.html no dice la versión ${name} en los ajustes (id="version")`);
const webPage = swap(swap(page.replace(/ *<meta name="claude:search"[^>]*>\n/, ''), '<html lang="es">', '<html lang="es" data-edicion="web">'), '  <link rel="stylesheet"', card + '  <link rel="stylesheet"');

// html: el index.html de esa edición. Devuelve la versión y el sw.js que le toca
function worker(html, files) {
  const hash = crypto.createHash('sha256');
  for (const f of files) hash.update(f).update(f === 'index.html' ? html : fs.readFileSync(at(f)));
  const version = hash.digest('hex').slice(0, 10), kept = files.filter((f) => f !== 'icons/vista.jpg').map((f) => (f === 'index.html' ? './' : f)); // './' y no index.html: hay alojamientos, como Cloudflare, que lo redirigen, y una página redirigida no se puede guardar
  return [version, `// Generado por tools/empaquetar.js: no lo edites a mano.
// Guarda el juego entero en el dispositivo. Una versión nueva se descarga aparte y entra cuando el jugador lo pide.
const CACHE = 'renacer-${version}';
const FILES = ${JSON.stringify(kept, null, 2)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith('renacer-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'actualizar') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const home = new URL('./', location).pathname, page = e.request.mode === 'navigate' && (url.pathname === home || url.pathname === home + 'index.html'); // otras páginas de la carpeta, como la de privacidad, van aparte
  e.respondWith(caches.open(CACHE).then((c) => c.match(page ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
`];
}
const [version, sw] = worker(page, files), [webVersion, webSw] = worker(webPage, files.filter(inWeb));
fs.writeFileSync(at('sw.js'), sw);

// dist/web: lo que lleva la app. dist/sitio/renacer: la carpeta que se sube al alojamiento
fs.rmSync(at('dist'), { recursive: true, force: true });
const put = (to, f, data) => { fs.mkdirSync(path.dirname(at(to, f)), { recursive: true }); if (data) fs.writeFileSync(at(to, f), data); else fs.copyFileSync(at(f), at(to, f)); };
for (const f of files) { if (f !== 'icons/vista.jpg') put('dist/web', f); if (inWeb(f)) put('dist/sitio/renacer', f, f === 'index.html' ? webPage : null); }
put('dist/web', 'sw.js', sw); put('dist/sitio/renacer', 'sw.js', webSw);
execFileSync('zip', ['-qr', '../renacer-web.zip', 'renacer'], { cwd: at('dist/sitio') });
console.log('app', version, '· web', webVersion, '·', files.filter(inWeb).length + 1, 'archivos ·', Math.round(fs.statSync(at('dist/renacer-web.zip')).size / 1024), 'KB ·', site || 'sin dirección pública todavía (R.SITE en js/enlace.js)');
