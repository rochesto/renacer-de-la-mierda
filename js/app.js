// Instalación en el dispositivo, uso sin conexión y avisos de versión nueva.
(function () {
  const $ = (id) => document.getElementById(id), show = (id, on) => $(id).classList.toggle('hidden', !on);
  const web = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  let framed = true; try { framed = window.self !== window.top; } catch (e) { /* otro origen: está incrustado */ }
  const native = !!window.Capacitor || /RenacerApp/.test(navigator.userAgent); // la app de móvil ya lleva el juego dentro
  if (!web || framed || native) return; // abierto como archivo o dentro de otra página: no se puede instalar

  const installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
  // que el navegador no borre la partida para hacer sitio
  if (installed && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // Android y ordenador: el navegador avisa de que se puede instalar. iPhone: se hace a mano
  let ask = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; show('install', true); show('btn-install', true); show('install-ios', false); });
  window.addEventListener('appinstalled', () => show('install', false));
  $('btn-install').addEventListener('click', () => { if (!ask) return; ask.prompt(); ask = null; show('install', false); });
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !installed) { show('install', true); show('btn-install', false); }

  if (!('serviceWorker' in navigator)) return;
  let wait = null, asked = false;
  const ready = (w) => { wait = w; show('btn-update', true); };
  $('btn-update').addEventListener('click', () => { if (wait) { asked = true; wait.postMessage('actualizar'); } });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
  navigator.serviceWorker.register('sw.js').then((reg) => {
    if (reg.waiting && navigator.serviceWorker.controller) ready(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ready(w); });
    });
    // una app instalada puede pasar días abierta: mira si hay versión nueva al volver a ella
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => { /* sin modo sin conexión, pero se juega igual */ });
})();
