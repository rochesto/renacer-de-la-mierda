// LA POSTAL Y EL VÍDEO: la ciudad en una imagen de 1080 × 1350 y, en siete segundos, de las ruinas a hoy.
// Compartir: en la app de Android lo hace CompartirPlugin.java; en la web, el menú de compartir del móvil o la descarga.
(function () {
  const R = (window.R = window.R || {});
  const FONT = 'Jersey25', INK = '#2a3142';
  let ready = null;
  // la letra de los rótulos. Si no carga, se usa la del sistema
  const letters = () => ready || (ready = document.fonts && window.FontFace ? new FontFace(FONT, 'url(fuentes/Jersey25.woff2)').load().then((f) => document.fonts.add(f)).catch(() => {}) : Promise.resolve());
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const pen = (c) => { const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return x; };
  const face = (px) => `400 ${px}px ${FONT}, sans-serif`, body = (px) => `600 ${px}px -apple-system, Roboto, "Segoe UI", sans-serif`;
  // colores del cartel, según el paisaje: fondo y rótulo
  const TONES = { rosa: ['#17305c', '#ffb4d2'], oro: ['#5a2320', '#ffd27a'], azul: ['#0f3f5c', '#8ce4ff'], verde: ['#0f3f42', '#9cf0b8'], violeta: ['#33205e', '#ffd94d'] };
  const tones = (city) => TONES[/cerezos|flor|rosa|coral/.test(city.plan.skin) ? 'rosa' : /otono|desierto$|rojo|dorada/.test(city.plan.skin) ? 'oro' : /violeta|volcan/.test(city.plan.skin) ? 'violeta' : /pinar|oasis|abetal|huerta|jardin|piedra/.test(city.plan.skin) ? 'verde' : 'azul'];
  // parte un texto en renglones que quepan
  const split = (x, text, w) => { const out = ['']; for (const word of text.split(' ')) { const t = out[out.length - 1] ? out[out.length - 1] + ' ' + word : word; if (x.measureText(t).width > w && out[out.length - 1]) out.push(word); else out[out.length - 1] = t; } return out; };
  // letra lo más grande posible, sin pasar de tantos renglones
  const fitText = (x, text, w, lines, max, min, font) => { let px = max, l; for (; px > min; px -= 4) { x.font = font(px); l = split(x, text, w); if (l.length <= lines && l.every((t) => x.measureText(t).width <= w)) break; } x.font = font(px); return [px, split(x, text, w)]; };

  // una foto de la ciudad sin nada encima. w y h, en píxeles lógicos; at: a qué altura queda el centro
  function look(city, w, h, atm, see, at, least) {
    const v = new R.CityView(city, w, h, atm, see, true), l = city.d.buildings.length ? city.d.buildings : [];
    v.mid = Math.round(h * at); v.oy = v.mid - (v.size * 14) / 2;
    const P = v.plan.plaza, pts = l.map((b) => v.pos(b.c, b.r)).concat([v.iso(P[0], P[1])]), xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), mid = (q) => (Math.min(...q) + Math.max(...q)) / 2;
    v.k = Math.max(least, Math.min(1.5, (w * 0.98) / (Math.max(...xs) - Math.min(...xs) + 40), (h * 0.86) / (Math.max(...ys) - Math.min(...ys) + 50)));
    v.photo = true; v.px = -(mid(xs) - w / 2) * v.k; v.py = -(mid(ys) - v.mid) * v.k; v.clamp();
    return v;
  }
  const shoot = (v, c) => { const x = pen(c); x.setTransform(R.PX, 0, 0, R.PX, 0, 0); x.clearRect(0, 0, c.width, c.height); v.draw(x); return c; };
  const flagOf = (city) => (city.d.id ? R.flagImage(city.d.id.flag) : null);
  const badge = (x, W, k = 1) => { x.font = face(54 * k); const w = x.measureText('Renacer').width; x.fillStyle = INK; x.fillRect(W - w - 66 * k, 28 * k, w + 36 * k, 66 * k); x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText('Renacer', W - w - 48 * k, 78 * k); };

  // ---------- la postal ----------
  R.postcard = async (city, atm, see) => {
    await letters();
    const out = mk(1080, 1350), x = pen(out), [bg, hi] = tones(city), name = R.cityName(city), st = R.styleOf(city), flag = flagOf(city);
    x.fillStyle = bg; x.fillRect(0, 0, 1080, 1350);
    const v = look(copyOf(city), 270, 216, atm, see, 0.4, 0.8); v.still = true; for (let i = 0; i < 90; i++) v.update(1 / 15); // que la gente y los coches se repartan
    x.drawImage(shoot(v, mk(270 * R.PX, 216 * R.PX)), 0, 0, 1080, 864);
    x.fillStyle = hi; x.fillRect(0, 864, 1080, 12); badge(x, 1080);
    if (flag) x.drawImage(flag, 52, 594, flag.width * 3, flag.height * 3);
    // el mural, en grande
    const id = R.diary.pick(city), e = id !== 'abrazo' && R.diary.find(city, id), mural = R.muralImage(city, id);
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(624, 700, 408, 506); x.fillStyle = INK; x.fillRect(624, 682, 408, 506); x.drawImage(mural, 632, 690, 392, 490);
    x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.fillStyle = hi; x.font = face(56); x.fillText(e ? R.diary.when(e) : 'Volver a empezar', 828, 1252);
    x.fillStyle = '#fff'; { const [px, l] = fitText(x, e ? R.diary.say(e, city) : 'De la mano', 420, 2, 30, 20, body); l.forEach((t, i) => x.fillText(t, 828, 1290 + i * px * 1.2)); }
    x.textAlign = 'left';
    const [px, l] = fitText(x, name, 530, 2, 120, 64, face); let y = 892 + px * 0.72; l.forEach((t, i) => x.fillText(t, 56, y + i * px * 0.82)); y += (l.length - 1) * px * 0.82;
    x.fillStyle = hi; { const [q, m] = fitText(x, st.title, 530, 1, 38, 24, body); y += 30 + q; x.fillText(m[0], 58, y); }
    if (city.d.id) { x.fillStyle = 'rgba(255,255,255,0.9)'; const [q, m] = fitText(x, `«${city.d.id.motto}»`, 530, 1, 32, 22, (n) => body(n).replace('600', '500')); y += 14 + q; x.fillText(m[0], 58, y); }
    [[city.save.runs, city.save.runs === 1 ? 'lluvia' : 'lluvias'], [city.pop, city.pop === 1 ? 'vecino' : 'vecinos'], [city.atm + ' %', 'de aire']].reduce((at, [n, t]) => { x.fillStyle = '#fff'; x.font = face(76); const w = x.measureText(String(n)).width; x.fillText(String(n), at, 1284); x.font = body(28); x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillText(t, at, 1318); return at + Math.max(w, x.measureText(t).width) + 34; }, 58);
    return out;
  };

  // ---------- el vídeo ----------
  const VW = 720, VH = 900, LW = 180, LH = 225, STEPS = 32, RUN = 7, HOLD = 2.6;
  // copia de la ciudad que se puede cambiar sin tocar la partida
  function copyOf(city) {
    const save = JSON.parse(JSON.stringify(city.save)), c = new R.City(save); new R.Plant(save, c); new R.Story(save, c); return c;
  }
  // en qué lluvia se levantó cada edificio (b.rain). Los de antes de que se apuntara se reparten por orden
  function history(city) {
    const l = city.d.buildings, runs = Math.max(1, city.save.runs), known = l.filter((b) => typeof b.rain === 'number'), first = known.length ? Math.min(...known.map((b) => b.rain)) : runs, old = l.length - known.length; let i = 0;
    return l.map((b) => ({ b, r: typeof b.rain === 'number' ? b.rain : Math.floor((first * i++) / Math.max(1, old)) })).sort((p, q) => p.r - q.r);
  }
  // prepara los pasos y devuelve la película. on(k): cuánto falta, de 0 a 1. stop(): si se ha dejado
  R.film = async (city, atm, see, on = () => {}, stop = () => false) => {
    await letters();
    const c = copyOf(city), all = history(c), land = c.d.land.slice(), runs = Math.max(1, c.save.runs), full = c.d.atm, bots = c.d.machines, piers = c.d.piers || [], shots = [], end = look(c, LW, LH, atm, see, 0.46, 0.62);
    const log = R.diary.list(city).slice().sort((a, b) => a.r - b.r), dated = log.filter((e) => e.r), who = c.d.who.slice(), first = Math.min(runs, ...all.map((o) => o.r), ...dated.map((e) => e.r)), name = R.cityName(city), events = [[0, 'Solo ruinas y un robot']].concat(dated.map((e) => [Math.max(0.06, (e.r - first) / Math.max(1, runs - first)) * 0.94, R.diary.say(e, city)]));
    for (let s = 0; s < STEPS; s++) {
      if (stop()) return null;
      const k = s / (STEPS - 1), r = first + (runs - first) * k, n = Math.max(Math.round(all.length * k * 0.25), all.filter((o) => (o.r - first) / Math.max(1, runs - first) <= k * 1.0001).length), now = s === STEPS - 1 ? all : all.slice(0, n);
      c.d.buildings = now.map((o) => o.b);
      const used = Math.max(5, ...now.map(({ b }) => land.indexOf((b.c >> 1) + ',' + (b.r >> 1)) + 1)); c.d.land = land.slice(0, s === STEPS - 1 ? land.length : Math.max(Math.round(land.length * k), used));
      c.d.who = who.slice(0, Math.round(who.length * k)); Object.keys(R.HUMANS).forEach((h, i) => { c.d.humans[h] = c.d.who.filter((q) => q === i).length; }); c.d.atm = Math.round(full * k); c.d.machines = Math.round(bots * k); c.version++; c.walkers = [];
      const v = look(c, LW, LH, atm * k, see * k, 0.46, 0.62); Object.assign(v, { k: end.k, px: end.px, py: end.py }); v.t = s * 0.17; v.update(1 / 30); for (let i = 0; s && i < 10; i++) v.rove(0.05); // el robot va de un lado a otro
     
      const e = events.filter((o) => o[0] <= k).pop(); // si hace mucho que no pasa nada, cuánto se ha construido
      shots.push({ say: k - e[0] < 0.25 || !now.length ? e[1] : `${now.length} edificio${now.length > 1 ? 's' : ''} en pie`, img: shoot(v, mk(LW * R.PX, LH * R.PX)), n: Math.max(1, Math.round(r)) });
      on((s + 1) / STEPS); await new Promise((ok) => setTimeout(ok, 0));
    }
    const live = mk(LW * R.PX, LH * R.PX), last = Object.assign(copyOf(city), { bot: c.bot }), v = look(last, LW, LH, atm, see, 0.46, 0.62), flag = flagOf(city), [bg, hi] = tones(city);
    const tag = (x, t, y, px, back, col) => { const [q] = fitText(x, t, VW - 90, 1, px, 24, face), w = x.measureText(t).width; x.fillStyle = back; x.fillRect(28, y - q * 0.84, w + q * 0.8, q * 1.18); x.fillStyle = col; x.fillText(t, 28 + q * 0.4, y); };
    let was = 0;
    // t: el segundo de la película que toca pintar
    const draw = (cv, t) => {
      const x = pen(cv), run = Math.min(1, t / RUN), i = Math.min(STEPS - 1, Math.floor(run * STEPS)), over = t - RUN; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      if (over > 0) { v.update(Math.min(0.1, Math.max(0, t - was))); x.drawImage(shoot(v, live), 0, 0, VW, VH); } else x.drawImage(shots[i].img, 0, 0, VW, VH);
      was = t; badge(x, VW, 0.8);
      if (over <= 0) { tag(x, 'Lluvia ' + shots[i].n, 74, 58, INK, '#fff'); x.fillStyle = 'rgba(28,36,56,0.6)'; x.fillRect(0, VH - 12, VW, 12); x.fillStyle = hi; x.fillRect(0, VH - 12, VW * run, 12); tag(x, shots[i].say, VH - 48, 56, bg, hi); return; }
      const up = Math.min(1, over / 0.35), y = VH - 264 * up; x.fillStyle = bg; x.fillRect(0, y, VW, 264); x.fillStyle = hi; x.fillRect(0, y - 10, VW, 10);
      const left = flag ? 220 : 40; if (flag) x.drawImage(flag, 26, y + 22, 190, (190 * flag.height) / flag.width);
      x.fillStyle = '#fff'; const [px, l] = fitText(x, name, VW - left - 30, 2, 88, 40, face); l.forEach((q, j) => x.fillText(q, left, y + 30 + px * 0.7 + j * px * 0.84)); x.fillStyle = hi; fitText(x, R.styleOf(city).title, VW - left - 30, 1, 28, 18, body); x.fillText(R.styleOf(city).title, left, y + 70 + px * (0.7 + (l.length - 1) * 0.84));
      x.fillStyle = 'rgba(255,255,255,0.9)'; x.font = body(24); x.fillText(`${city.save.runs} lluvias · ${city.pop} vecinos · ${city.atm} % de aire`, left, y + 110 + px * (0.7 + (l.length - 1) * 0.84));
    };
    return { w: VW, h: VH, secs: RUN + HOLD, draw };
  };
  // MP4 si se puede: es el que aceptan todas las redes
  const TYPES = ['video/mp4;codecs=avc1.42E01F', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  R.filmType = () => (window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || '' : '');
  // graba un lienzo mientras se pinta. Devuelve { stop } y la promesa del vídeo, o null si no se puede
  R.recordCanvas = (cv) => {
    const type = R.filmType(); if (!type) return null;
    try {
      const stream = cv.captureStream(30), rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 6e6 }), parts = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
      const done = new Promise((ok) => { rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); ok(parts.length ? new Blob(parts, { type: type.split(';')[0] }) : null); }; rec.onerror = () => ok(null); });
      rec.start(500); return { stop: () => { if (rec.state !== 'inactive') rec.stop(); }, done };
    } catch (e) { return null; }
  };

  // ---------- compartir y guardar ----------
  const app = () => { const c = window.Capacitor; return c && c.isNativePlatform && c.isNativePlatform() && c.Plugins && c.Plugins.Compartir; };
  const base64 = (blob) => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(String(f.result).split(',')[1]); f.onerror = no; f.readAsDataURL(blob); });
  R.toBlob = (cv) => new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const fileOf = (blob, name) => { try { return new File([blob], name, { type: blob.type }); } catch (e) { return null; } };
  R.canShare = (blob, name) => { if (app()) return true; const f = fileOf(blob, name); try { return !!(f && navigator.canShare && navigator.canShare({ files: [f] })); } catch (e) { return false; } };
  // devuelve 'ok', 'no' si se ha cancelado, o 'mal'
  R.shareFile = async (blob, name, text) => {
    try {
      if (app()) { await app().compartir({ nombre: name, tipo: blob.type, datos: await base64(blob), texto: text }); return 'ok'; }
      await navigator.share({ files: [fileOf(blob, name)], text }); return 'ok';
    } catch (e) { return e && e.name === 'AbortError' ? 'no' : 'mal'; }
  };
  R.saveFile = async (blob, name) => {
    try {
      if (app()) { const r = await app().guardar({ nombre: name, tipo: blob.type, datos: await base64(blob) }); return r && r.galeria ? 'galeria' : 'ok'; }
      const a = document.createElement('a'), url = URL.createObjectURL(blob); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000); return 'descarga';
    } catch (e) { return 'mal'; }
  };
})();
