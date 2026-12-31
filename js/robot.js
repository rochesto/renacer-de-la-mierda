// EL ROBOT, CIUDAD A CIUDAD: lo que aprende al terminar cada una y las mejoras que se pagan con su producto.
// Los brazos y las habilidades (cómo funcionan) están en js/rain.js. Lo aprendido no se guarda: sale de las ciudades terminadas.
(function () {
  const R = (window.R = window.R || {});

  R.THE_CITY = { piedra: 'Piedra', desierto: 'el Desierto', helada: 'la Ciudad helada', costa: 'la Costa', capital: 'la Capital' };
  // lo que aprende al terminar cada ciudad: un brazo (R.ARMS) o una habilidad (R.SKILLS)
  R.PRIZES = { piedra: 'pala', desierto: 'impulso', helada: 'honda', costa: 'cargador' };

  // las cinco primeras, en js/rain.js, van con los humanos de todas las ciudades. Estas, con los de una (in), y algunas mejoran otra (from)
  Object.assign(R.UPGRADES, {
    motor2: { in: 'desierto', from: 'motor', name: 'Motor II', desc: 'Te mueves todavía más rápido', pop: 4, cost: { vidrio: 4, acero: 6 } },
    bodega2: { in: 'desierto', from: 'bodega', name: 'Bodega +100%', desc: 'Cabe el doble que al principio', pop: 8, cost: { vidrio: 6, bloque: 12 } },
    pulso: { in: 'helada', name: 'Pulso firme', desc: 'La cámara lenta dura un 25% más. Sirve con el Tirachinas y el Cargador', pop: 4, cost: { calor: 4, vidrio: 4 } },
    escudo2: { in: 'helada', from: 'escudo', name: 'Imán potente II', desc: 'Atrapas desde más lejos, y la Pala es más ancha', pop: 10, cost: { calor: 6, acero: 8 } },
    guiado: { in: 'costa', name: 'Tiro dirigido', desc: 'Mientras vuela lo que has lanzado, mueve el dedo de lado y se curva hacia ahí', pop: 4, cost: { coral: 4, calor: 4 } },
    iman2: { in: 'costa', from: 'iman', name: 'Imán de suelo II', desc: 'Arrastra el material más deprisa y desde más lejos', pop: 10, cost: { coral: 6, niquel: 10 } },
    impulso2: { in: 'capital', name: 'Impulso II', desc: 'El impulso vuelve en la mitad de tiempo', pop: 4, cost: { nucleo: 4, coral: 4 } },
    golpe: { in: 'capital', name: 'Brazo fuerte', desc: 'La roca, el carbón y la arena que lanzas aguantan un golpe más', pop: 10, cost: { nucleo: 6, acero: 10 } },
  });

  const story = (save, id) => (id === (save.at || 'piedra') ? save.story : ((save.cities || {})[id] || {}).story) || {};
  const done = (save, id) => !!story(save, id).seen || story(save, id).step >= R.MISSIONS[id].length;
  R.learned = (save) => Object.keys(R.PRIZES).filter((id) => done(save, id)).map((id) => R.PRIZES[id]);
  R.armsOf = (save) => ['tiro'].concat(R.learned(save).filter((k) => R.ARMS[k]));
  R.armOf = (save) => (R.armsOf(save).includes(save.arm) ? save.arm : 'tiro');
  // las habilidades se pueden apagar en el Taller: save.off
  const off = (save) => (save.off && typeof save.off === 'object' ? save.off : {});
  R.hasSkill = (save, k, ups = save.robot) => R.learned(save).includes(k) || !!(ups || {})[k];
  R.skillsOf = (save, ups) => Object.fromEntries(Object.keys(R.SKILLS).map((k) => [k, R.hasSkill(save, k, ups) && !off(save)[k]]));
  R.flipSkill = (save, k) => { save.off = Object.assign({}, off(save), { [k]: !off(save)[k] }); };

  // humanos que cuentan para una mejora, y si ya la saben construir
  const popFor = (city, u) => {
    if (!u.in) return city.totalPop;
    if (u.in === city.id) return city.pop;
    const c = ((city.save.cities || {})[u.in] || {}).city;
    return Object.values((c && c.humans) || {}).reduce((n, v) => n + (+v || 0), 0);
  };
  R.upgradeSeen = (save, u) => !u.in || R.cityVisited(save, u.in);
  R.upgradeOpen = (save, city, u) => R.upgradeSeen(save, u) && popFor(city, u) >= u.pop && (!u.from || !!save.robot[u.from]);
  // por qué no se puede todavía
  R.upgradeWait = (save, city, u) => (u.from && !save.robot[u.from] ? `Antes: ${R.UPGRADES[u.from].name}` : `Con ${u.pop} humanos${u.in ? ' en ' + R.THE_CITY[u.in] : ''}`);
})();
