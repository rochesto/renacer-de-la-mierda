// Generado por tools/empaquetar.js: no lo edites a mano.
// Guarda el juego entero en el dispositivo. Una versión nueva se descarga aparte y entra cuando el jugador lo pide.
const CACHE = 'renacer-229bfc0cdb';
const FILES = [
  "./",
  "manifest.webmanifest",
  "css/style.css",
  "js/app.js",
  "js/audio.js",
  "js/blocks.js",
  "js/buildings.js",
  "js/city.js",
  "js/cuento.js",
  "js/diario.js",
  "js/ending.js",
  "js/enlace.js",
  "js/fusion.js",
  "js/fx.js",
  "js/gente.js",
  "js/guide.js",
  "js/logros.js",
  "js/machines.js",
  "js/main.js",
  "js/mapa.js",
  "js/metricas.js",
  "js/migrate.js",
  "js/murales.js",
  "js/music.js",
  "js/net.js",
  "js/paisaje.js",
  "js/pixel.js",
  "js/plan.js",
  "js/plant.js",
  "js/postal.js",
  "js/rain.js",
  "js/region.js",
  "js/robot.js",
  "js/score.js",
  "js/story.js",
  "js/style.js",
  "js/workshop.js",
  "fuentes/Jersey25.woff2",
  "fuentes/OFL.txt",
  "icons/icono-180.png",
  "icons/icono-192.png",
  "icons/icono-512.png",
  "icons/icono-recorte-512.png"
];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith('renacer-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'actualizar') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const home = new URL('./', location).pathname, page = e.request.mode === 'navigate' && (url.pathname === home || url.pathname === home + 'index.html'); // otras páginas de la carpeta, como la de privacidad, van aparte
  e.respondWith(caches.open(CACHE).then((c) => c.match(page ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
