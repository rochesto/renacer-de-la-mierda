// PUNTOS, COMBOS Y RÉCORDS de la lluvia.
// Combo: los meteoritos que rompe un solo tiro, con todo lo que arrastra. Solo eso da puntos: lo que choca
// solo en el cielo, la torre láser y los centinelas amigos no cuentan. Tampoco dan material: son para jugar mejor.
(function () {
  const R = (window.R = window.R || {});

  const SIZE = [0, 10, 20, 50]; // puntos de cada tamaño, que se multiplican por su puesto en el combo
  const TOP = 10;               // hasta este puesto
  const FULL = 1.4;             // bodega llena: cada oleada sin jugar vale esto, respecto a la media de las jugadas
  const SAFE = 0.1;             // acabar sin recibir ningún golpe
  const KEPT = 0.2;             // que no te aplasten nada de material; si te aplastan una parte, lo que quede

  // con más atmósfera caen menos trozos y más pequeños, así que cada uno vale más
  R.airScore = (atm) => 1 + 4.5 * atm * atm;

  class Score {
    // record: lo que hay que batir, { pts, combo }; null si esta lluvia no cuenta para el récord
    constructor(atm, record) {
      this.air = R.airScore(atm); this.record = record || null;
      this.pts = 0; this.shown = 0; // shown: lo que enseña el marcador, que sube poco a poco
      this.beat = this.beatCombo = false;
    }
    // suma una rotura; el combo ya la ha contado
    hit(combo, size) {
      const p = Math.round(SIZE[size] * this.air * Math.min(TOP, combo.n));
      combo.pts += p; this.pts += p;
    }
    // ¿se acaba de batir? Solo avisa una vez, y solo si había algo que batir
    justBeat() {
      if (this.beat || !this.record || !this.record.pts || this.pts <= this.record.pts) return false;
      return (this.beat = true);
    }
    justBeatCombo(n) {
      if (this.beatCombo || !this.record || !this.record.combo || n <= this.record.combo) return false;
      return (this.beatCombo = true);
    }
    // el final: played y left son oleadas, hits los golpes y kept la parte del material que no te han aplastado (0-1)
    finish({ played, left, hits, kept }) {
      const shots = this.pts, full = Math.round((shots / played) * left * FULL), base = shots + full;
      const safe = hits ? 0 : Math.round(base * SAFE), saved = Math.round(base * KEPT * kept);
      this.pts = base + safe + saved;
      this.end = { shots, full, safe, saved, kept, air: this.air, total: this.pts };
    }
    tick(dt) {
      const d = this.pts - this.shown;
      this.shown = d < 1 ? this.pts : this.shown + d * Math.min(1, dt * 9);
    }
  }
  R.Score = Score;

  // ---------- récords: uno por ciudad y dificultad ----------
  // save.records[ciudad][dificultad] = { pts, combo }. La partida puede venir pegada de otro sitio: solo valen números
  const num = (v) => (typeof v === 'number' && v > 0 ? Math.floor(v) : 0);
  R.record = function (save, at, mode) {
    const r = ((save.records || {})[at] || {})[mode] || {};
    return { pts: num(r.pts), combo: num(r.combo) };
  };
  // apunta lo conseguido y dice qué se ha batido; was es lo que había
  R.setRecord = function (save, at, mode, pts, combo) {
    const was = R.record(save, at, mode);
    if (!save.records || typeof save.records !== 'object') save.records = {};
    const city = save.records[at] && typeof save.records[at] === 'object' ? save.records[at] : (save.records[at] = {});
    city[mode] = { pts: Math.max(was.pts, pts), combo: Math.max(was.combo, combo) };
    return { was, pts: pts > was.pts, combo: combo > was.combo };
  };
})();
