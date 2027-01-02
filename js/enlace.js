// EL ENLACE PARA VISITAR UNA CIUDAD. La ciudad entera viaja en la dirección, detrás de la almohadilla: …/renacer/#c=letras.
// Esa parte no se envía al servidor: no hacen falta cuentas ni base de datos. Es la ciudad del día en que se comparte.
// Solo lleva números de listas, nunca texto: nadie puede meter palabras ni código en la ciudad de otro.
(function () {
  const R = (window.R = window.R || {});
  // la dirección pública del juego, acabada en «/». Vacía: la app no ofrece el enlace, y la web usa la suya
  R.SITE = 'https://xogosnofaiado.com/renacer/';
  // la ficha del juego en la tienda, para cuando exista
  R.STORE = '';
  // la web que se sube al alojamiento (la prepara tools/empaquetar.js): se visitan ciudades y se juega a la de piedra
  R.WEB = document.documentElement.dataset.edicion === 'web';

  // OJO: estas listas solo pueden crecer por el final. Si cambia el orden, los enlaces ya enviados enseñan otra cosa
  const CITY = 'piedra desierto helada costa capital'.split(' '), STATE = ['ok', 'averiado', 'destruido'];
  const TYPE = ('planta vivienda huerto cupula estufa muelle nave monumento faro escuela bomberos plaza mural mercado pisos molino invernadero hospital barco farolas jardin termas depuradora acuario teatro mixta ' +
    'prensa horno fusor hormigonera electro vidrio caldera vivero ensambla dinamo central generador laser reactor solar drones estacion reloj acueducto observatorio puerto').split(' ');
  const KIND = 'primera combo golpe lluvia gente grande limpia amigo obra fin'.split(' ');
  const V = 2, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', SIDE = 10;
  R.LINK = { CITY, TYPE, KIND };

  const writer = () => {
    const l = [];
    return {
      put(v, k) { v = Math.max(0, Math.min(2 ** k - 1, Math.floor(v) || 0)); for (let i = k - 1; i >= 0; i--) l.push(Math.floor(v / 2 ** i) % 2); },
      end() { let s = ''; for (let i = 0; i < l.length; i += 6) { let n = 0; for (let j = 0; j < 6; j++) n = n * 2 + (l[i + j] || 0); s += ABC[n]; } return s; },
    };
  };
  const reader = (s) => { let i = 0; return (k) => { let v = 0; for (; k--; i++) { const q = s[Math.floor(i / 6)]; if (q === undefined) throw new Error('corto'); v = v * 2 + ((ABC.indexOf(q) >> (5 - (i % 6))) & 1); } return v; }; };
  // tres letras al final que dicen si el enlace llegó entero. Nunca son un guion: hay chats que se comen el último
  const seal = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) >>> 0; return (h % 46656).toString(36).padStart(3, '0'); };

  // look: el aspecto, de 0 a 1. gifts: lo que lleva pintado el robot
  R.packCity = (city, look, gifts = []) => {
    R.syncFolk(city);
    const d = city.d, o = writer(), put = o.put, log = R.diary.list(city).filter((e) => KIND.includes(e.k) && (!e.t || TYPE.includes(e.t))).slice(0, 63), ids = log.map(R.diary.idOf), id = d.id && R.idCode(d.id);
    const spot = (q) => { put(q.c, 4); put(q.r, 4); }, all = d.buildings.filter((b) => TYPE.includes(b.type)).slice(0, 127);
    const own = R.ownCode(d).slice(0, 63); // la versión 2 añade al final a quién ha cambiado el aspecto
    put(own.length ? V : 1, 4); put(CITY.indexOf(city.id), 3); put(d.seed, 31); put(d.face, 31); put(look * 100, 7); for (const k of CITY) put(gifts.includes(k) ? 1 : 0, 1);
    put(city.save.runs, 12); put(city.atm, 7); put(d.machines, 7); put(d.hits, 8);
    put(id ? 1 : 0, 1); if (id) id.forEach(([v, k]) => put(v, k));
    const who = d.who.slice(0, 255); put(who.length, 8); who.forEach((k) => put(k, 2));
    put(log.length, 6); for (const e of log) { put(KIND.indexOf(e.k), 4); put(e.r, 12); put(e.n ? 1 : 0, 1); if (e.n) put(e.n, 8); put(e.t ? 1 : 0, 1); if (e.t) put(TYPE.indexOf(e.t), 6); }
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) put(d.land.includes(a + ',' + b) ? 1 : 0, 1);
    put(d.piers.length, 6); d.piers.slice(0, 63).forEach(spot);
    put(all.length, 7); // en su orden: es el que dice quién vive en cada casa
    for (const b of all) {
      put(TYPE.indexOf(b.type), 6); spot(b); put(STATE.indexOf(b.state), 2);
      if (R.BUILDINGS[b.type].machine) { put((b.lvl || 1) - 1, 2); put(b.big ? 1 : 0, 1); if (b.big) b.big.forEach((q) => { spot(q); put((q.lvl || 1) - 1, 2); }); }
      if (b.type === 'mural') put(ids.indexOf(b.art) + 1, 6); // 0: el dibujo de siempre
    }
    if (own.length) { put(own.length, 6); own.forEach((l) => l.forEach(([v, k]) => put(v, k))); }
    const s = o.end(); return s + seal(s);
  };

  // de las letras a una partida que solo sirve para mirarla, o null si el enlace no vale
  R.unpackCity = (code) => {
    try {
      const s = String(code).slice(0, -3); if (!/^[\w-]{20,1500}$/.test(s) || seal(s) !== String(code).slice(-3)) return null;
      const get = reader(s), v = get(4); if (v < 1 || v > V) return null;
      const at = CITY[get(3)], d = { seed: get(31), face: get(31) }, look = Math.min(1, get(7) / 100), gifts = CITY.filter(() => get(1)); if (!at) return null;
      const spot = () => { const q = { c: get(4), r: get(4) }; if (q.c >= SIDE || q.r >= SIDE) throw new Error('fuera'); return q; }, list = (k, f) => Array.from({ length: get(k) }, f), kind = (l, k) => { const v = l[get(k)]; if (!v) throw new Error('raro'); return v; };
      const runs = get(12); d.atm = Math.min(100, get(7)); d.machines = get(7); d.hits = get(8);
      if (get(1)) d.id = R.idFrom(get);
      d.who = list(8, () => get(2)).filter((k) => k < 3); d.humans = {}; Object.keys(R.HUMANS).forEach((h, i) => { d.humans[h] = d.who.filter((k) => k === i).length; });
      d.log = list(6, () => { const e = { k: kind(KIND, 4), r: get(12) }; if (get(1)) e.n = get(8); if (get(1)) e.t = kind(TYPE, 6); if (!R.diary.valid(e)) throw new Error('raro'); return e; }); const ids = d.log.map(R.diary.idOf);
      d.land = []; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) if (get(1)) d.land.push(a + ',' + b);
      d.piers = list(6, spot);
      const taken = new Set();
      d.buildings = list(7, () => {
        const b = Object.assign({ type: kind(TYPE, 6) }, spot(), { state: kind(STATE, 2) }), key = b.c + ',' + b.r; if (!(R.BUILDINGS[b.type] || {}).kind || taken.has(key)) throw new Error('raro'); taken.add(key);
        if (R.BUILDINGS[b.type].machine) { b.lvl = get(2) + 1; if (get(1)) b.big = [0, 1].map(() => Object.assign(spot(), { lvl: get(2) + 1 })); b.on = b.state === 'ok'; }
        if (b.type === 'mural') b.art = ids[get(6) - 1] || 'abrazo';
        return b;
      });
      if (v > 1) d.mine = R.ownFrom(get, get(6));
      if (d.seed && !R.seedPlan(at, d.seed)) return null; // de esa semilla no sale ningún mapa
      return { at, runs, look, gifts, city: d };
    } catch (e) { return null; }
  };

  // la dirección de la visita, o '' si aquí no se sabe
  R.linkTo = (code) => {
    let framed = true; try { framed = window.self !== window.top; } catch (e) { /* incrustado en otra página */ }
    const here = /^https?:$/.test(location.protocol) && !framed && !window.Capacitor && !/RenacerApp/.test(navigator.userAgent), base = R.SITE || (here ? location.origin + location.pathname.replace(/index\.html$/, '') : '');
    return base && code ? base + '#c=' + code : '';
  };
  R.linkHere = () => { const m = /^#c=([\w-]*)/.exec(location.hash); return m ? m[1] : null; };
  R.linkGone = () => { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; } };
  R.copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* sin permiso: a la antigua */ }
    const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0;font-size:16px'; document.body.appendChild(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* no se puede */ } t.remove(); return ok;
  };
})();
