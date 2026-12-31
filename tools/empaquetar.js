// Pone al día sw.js y prepara dist/web y dist/renacer-web.zip. Uso: node tools/empaquetar.js
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const root = path.join(__dirname, '..'), at = (...p) => path.join(root, ...p);
const dir = (d) => fs.readdirSync(at(d)).filter((f) => !f.startsWith('.')).sort().map((f) => d + '/' + f);
const files = ['index.html', 'manifest.webmanifest', ...dir('css'), ...dir('js'), ...dir('fuentes'), ...dir('icons')];

const hash = crypto.createHash('sha256');
for (const f of files) hash.update(f).update(fs.readFileSync(at(f)));
const version = hash.digest('hex').slice(0, 10);

fs.writeFileSync(at('sw.js'), `// Generado por tools/empaquetar.js: no lo edites a mano.
// Guarda el juego entero en el dispositivo. Una versión nueva se descarga aparte y entra cuando el jugador lo pide.
const CACHE = 'renacer-${version}';
const FILES = ${JSON.stringify(files, null, 2)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith('renacer-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'actualizar') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const page = e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then((c) => c.match(page ? 'index.html' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
`);

fs.rmSync(at('dist'), { recursive: true, force: true });
for (const f of [...files, 'sw.js']) { fs.mkdirSync(path.dirname(at('dist/web', f)), { recursive: true }); fs.copyFileSync(at(f), at('dist/web', f)); }
execFileSync('zip', ['-qr', '../renacer-web.zip', '.'], { cwd: at('dist/web') });
console.log('versión', version, '·', files.length + 1, 'archivos ·', Math.round(fs.statSync(at('dist/renacer-web.zip')).size / 1024), 'KB');
