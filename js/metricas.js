// MÉTRICAS: cuentan cómo se juega, solo en la app de Android y solo si el jugador ha dicho que sí.
// La parte que habla con Firebase está en movil/android/.../MetricasPlugin.java. En la web no hay métricas.
(function () {
  const R = (window.R = window.R || {}), KEY = 'renacer.metricas'; // aparte de la partida: el permiso no viaja con ella
  const native = ((window.Capacitor || {}).Plugins || {}).Metricas;
  let said = ''; // '' (sin contestar), 'si' o 'no'
  try { said = localStorage.getItem(KEY) || ''; } catch (e) { /* sin almacenamiento */ }
  const quiet = (p) => { if (p && p.catch) p.catch(() => {}); }; // un fallo de las métricas nunca para el juego
  const apply = () => quiet(native.set({ on: said === 'si' }));

  R.metrics = {
    ready: false, // la app lleva Firebase configurado: si no, ni se pregunta
    get on() { return !!native && said === 'si'; },
    get pending() { return this.ready && !said; },
    start(then) {
      if (!native) return;
      native.ready().then((r) => { if (!r.ready) return; this.ready = true; apply(); then(); }).catch(() => {});
    },
    choose(yes) {
      said = yes ? 'si' : 'no';
      try { localStorage.setItem(KEY, said); } catch (e) { /* sin almacenamiento: se vuelve a preguntar */ }
      if (this.ready) apply();
    },
    log(name, params) { if (this.on) quiet(native.log({ name, params: params || {} })); },
  };
})();
