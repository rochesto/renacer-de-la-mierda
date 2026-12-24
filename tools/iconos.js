// Dibuja los iconos de la app con el propio arte del juego. Uso: node tools/iconos.js (necesita Playwright)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto('file://' + path.join(root, 'index.html'));
  const out = await p.evaluate(() => {
    // `n`: píxeles del dibujo por lado; cuanto menor, más grande se ve el robot
    const draw = (n, size, { round = false, ground = 0.8, sun = 0.36 } = {}) => {
      const c = document.createElement('canvas'); c.width = c.height = n;
      const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
      const bands = ['#241a4c', '#3a2468', '#5c2c78', '#8c3878', '#c04c68', '#e8704c', '#f89c48', '#ffc860'];
      const gy = Math.round(n * ground);
      bands.forEach((k, i) => { x.fillStyle = k; x.fillRect(0, Math.floor((gy * i) / bands.length), n, n); });
      x.fillStyle = '#ffe89c'; x.beginPath();
      for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) if (Math.hypot(xx - n / 2 + 0.5, yy - gy * 0.62) < n * sun) x.fillRect(xx, yy, 1, 1);
      x.fillStyle = '#2c8c4c'; x.fillRect(0, gy, n, n); x.fillStyle = '#6cd860'; x.fillRect(0, gy, n, 2); x.fillStyle = '#1c5c3c'; x.fillRect(0, gy + 5, n, n);
      const r = R.robotWith(1, ['piedra']);
      // recorta el dibujo del robot para centrarlo de verdad
      const d = r.getContext('2d').getImageData(0, 0, r.width, r.height).data; let x0 = 999, x1 = 0, y1 = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const q = (i - 3) / 4, a = q % r.width, e = Math.floor(q / r.width); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y1 = Math.max(y1, e); }
      x.drawImage(r, Math.round(n / 2 - (x0 + x1 + 1) / 2), gy + 2 - y1);
      // primero se amplía sin suavizar y luego se reduce, para que los píxeles queden nítidos a cualquier tamaño
      const big = document.createElement('canvas'); big.width = big.height = n * 16;
      const g = big.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, n * 16, n * 16);
      const o = document.createElement('canvas'); o.width = o.height = size;
      const y = o.getContext('2d'); y.imageSmoothingQuality = 'high';
      if (round) { y.beginPath(); y.arc(size / 2, size / 2, size / 2, 0, 7); y.clip(); }
      y.drawImage(big, 0, 0, size, size);
      return o.toDataURL('image/png').split(',')[1];
    };
    return { 'icono-192': draw(74, 192), 'icono-512': draw(74, 512), 'icono-recorte-512': draw(85, 512), 'icono-180': draw(74, 180),
      // Android: el recorte puede comerse un tercio, así que el robot va más pequeño
      ...Object.fromEntries([['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]].flatMap(([d, k]) => [
        [`android:mipmap-${d}/ic_launcher_foreground`, draw(120, 108 * k, { ground: 0.74, sun: 0.25 })],
        [`android:mipmap-${d}/ic_launcher`, draw(74, 48 * k)], [`android:mipmap-${d}/ic_launcher_round`, draw(85, 48 * k, { round: true })]])) };
  });
  for (const [k, v] of Object.entries(out)) fs.writeFileSync(path.join(root, k.startsWith('android:') ? 'movil/android/app/src/main/res/' + k.slice(8) + '.png' : 'icons/' + k + '.png'), Buffer.from(v, 'base64'));
  await b.close();
})();
