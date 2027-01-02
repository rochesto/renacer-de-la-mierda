# Renacer: lluvia de meteoritos — Documento de diseño

> Título de trabajo. Documento vivo: lo marcado como **[prototipo]** es una decisión
> tomada para poder jugar ya, no una decisión final.

## 1. Concepto

Hace siglos, los robots desplazaron a los humanos. Los últimos se escondieron en un continente
lejano. Ahora los robots se han dado cuenta de que no son capaces de imaginar nada nuevo: solo
copian lo que ya existe. Juegas como el robot que envían a ese continente a reconstruir ciudades
para que los humanos vuelvan a ellas, y a hacer las paces. Como allí casi no queda nada, lo crea
todo en el taller, con las lluvias de meteoritos que caen porque apenas hay atmósfera.

## 2. Plataforma

- Móvil (Android e iOS), en vertical y con un solo dedo.
- Gratis, sin anuncios y sin esperas de tiempo real.
- Sin motor gráfico: HTML5 Canvas + JavaScript puro (ver §9).

## 3. Ciclo de juego (sesión de 5 minutos como máximo)

1. **Lluvia** (acción, 2–3 min). ← *jugable en el prototipo*
2. **Taller**: una mesa donde se descubren elementos juntando dos, y las piezas y mejoras del robot. ← *jugable en el prototipo*
3. **Ciudad**: mapa isométrico de barrios donde construyes máquinas y edificios, y llegan humanos. ← *jugable en el prototipo*

### 3.1 Lluvia

- **Atrapa y lanza.** Con el dedo en la franja de abajo el robot se mueve, y su imán atrapa el
  meteorito que le cae encima. Arrastras hacia atrás para apuntar, con el tiempo casi parado, y al
  soltar lo lanzas contra los demás. Lo que se rompe suelta trozos que siguen la cadena.
- **El material roto se queda en el suelo**, en montones.
- **Cuando dejan de caer meteoritos, el robot lo recoge solo**, barriendo el suelo. No hay
  que hacer nada: es la pausa entre oleadas.
- **Tensión:** si un meteorito grande llega al suelo, aplasta todo el material que hay
  debajo. Hay que elegir entre romper más y proteger lo que ya está roto.
- Son 3 oleadas de 32 s con su recogida (unos 2 minutos). Termina antes si se llena la bodega.

*Cambio:* antes había que soltar el dedo para abrir una cesta y atrapar el material en el
aire. Al probarlo resultó muy difícil de manejar. Después se jugó con un **escudo** que rompía lo que
caía encima, y se probó una **cuerda** hacia arriba como en *Pang*. El tirachinas fue el elegido. El
escudo queda en el Laboratorio para comparar.

**Reglas concretas del prototipo [prototipo]:**

| Cosa | Regla |
|---|---|
| Tamaños | Meteoritos grandes (3), medianos (2) y pequeños (1). |
| Romper | Grande → 3 medianos. Mediano → 2–3 pequeños. Pequeño → 2–3 granos de material. |
| Cadena | Un trozo recién roto queda "armado" 1,1 s y rompe lo que toque de su tamaño o menor. Todo lo que se rompe así suma al **combo** del tiro que lo empezó (ver «Puntos, combos y récords»). |
| Aplastar | Al tocar el suelo, el grande destruye el material a 26 px a cada lado; el mediano, a 8 px; el pequeño, nada. Una franja roja en el suelo avisa de dónde caerá un grande. |
| Suelo | El trozo que cae sin rematar no deja material. Además daña el pueblo según su tamaño (ver §3.4). |
| Bodega | 120 u (180 con mejora). |
| Ritmo | De ~0,7 a ~1,8 meteoritos/s a lo largo de la lluvia, más ráfagas de "LLUVIA FUERTE" cada ~20 s. |

**Tirachinas:**

| Cosa | Regla |
|---|---|
| Cámara | Alejada: el mundo es 1,5 veces más ancho y más alto (270 px), así que el robot tiene más recorrido. Los textos y la franja del dedo no cambian de tamaño. El robot y lo que cae van un 20% más rápido. |
| Diagonal | Los meteoritos caen inclinados entre 22 y 37 grados, desde cualquiera de los dos lados, y pueden entrar por un lateral. En la primera lección, menos. La franja roja marca dónde va a caer un grande. |
| Atrapar | El imán del robot atrapa lo que le cae encima: lo que viene del cielo y los trozos medianos. Los trozos pequeños los convierte en material. |
| Apuntar | Con algo atrapado, el dedo tira hacia atrás y el tiro sale al contrario. Se ve la trayectoria con sus rebotes y lo primero que tocará. El tiempo va al 18% durante 1,8 s, que cuentan desde que apuntas, y en los últimos 0,4 s recupera el ritmo poco a poco. |
| De mover a apuntar | Con el dedo quieto, apuntas desde el primer instante. Si iba en marcha, su impulso no cuenta: se apunta en cuanto para, gira o baja (0,3 s como mucho). Cerca de los bordes el tirón cuenta más, porque hay menos sitio. Soltar antes de 0,12 s no lanza, y si el móvil corta el gesto, tampoco. El temblor al levantar el dedo no cambia el tiro |
| Lanzar | Al soltar. Los trozos de lo que rompe siguen la cadena durante 1,1 s. |
| Fallar | El meteorito vuelve a caer. Se puede atrapar otra vez. |
| Munición | **Roca:** rompe tantos más pequeños que ella como su tamaño más uno. **Metal:** vuela recto y rápido y atraviesa hasta 12. **Gas:** explosión grande al primer golpe. **Hielo:** congela 3,5 s en el aire lo que hay alrededor. **Carbón:** cada cosa que rompe explota. **Arena:** 5 perdigones en abanico (de 3 a 7 según tamaño). |
| Dificultad | Se elige en la portada (debajo de «Empezar lluvia») o en los ajustes, vale para toda la partida y se puede cambiar entre lluvias. **Fácil:** todo lo que choca se rompe, también en el cielo. **Normal** (por defecto): tus tiros rompen cualquier tamaño; en el cielo se choca como en Difícil. **Difícil:** la regla de choques de la fila siguiente, para todo, y la cámara lenta dura un 20% menos (1,44 s) |
| Choques | **Dos iguales se rompen los dos. Lo pequeño desvía a lo grande**, según su peso, y rebota. Lo grande rompe lo pequeño si va lanzado o recién roto. Vale para los tiros, los trozos y los meteoritos que chocan solos en el cielo, así que se puede empujar un grande contra otro. Excepciones: el metal sigue tras romper uno igual, y la explosión del gas rompe de todo. Al apuntar, una flecha enseña hacia dónde saldrá lo desviado. |
| Distinguirla | Al atraparla salen su nombre y un aro de su color; la trayectoria enseña el efecto antes de soltar (radio de explosión o de hielo, línea continua del metal, abanico de la arena). |
| Fin de oleada | Cuando no queda nada que romper, lo atrapado y los tiros que vuelven a caer se deshacen en material. |
| Riesgo | Mientras sujetas uno no te mueves, y lo mediano o grande que te caiga encima te aturde 0,8 s. Luego hay 1,2 s sin poder recibir otro golpe. |
| Mejora | El *Imán potente* atrapa desde más lejos y enseña más trayectoria. |

Medición (12 lluvias de un bot por fila, sin mejoras): 55, 46 y 42 u/min con reacción de 0,1, 0,35 y 0,6 s
sin atmósfera; 55 y 46 u/min con 100% de atmósfera (0,1 y 0,6 s). Cadenas de x5–6. Sin jugar, los choques
solos dejan unas 7 unidades por lluvia.

#### Puntos, combos y récords ← *jugable en el prototipo*

Reglas en `js/score.js`. Los puntos **no dan material ni compran nada**: son para mejorar jugando, sin tocar los costes.

| Cosa | Regla |
|---|---|
| Combo | Los meteoritos y trozos que rompe **un solo tiro** con todo lo que arrastra: trozos armados (1,1 s), explosiones, cristales, perdigones, lo que desvía (1,5 s) y lo que junta un pozo. El propio tiro no cuenta. Cartel **COMBO xN** desde 3. |
| Qué puntúa | Solo lo que rompen tus tiros. No cuentan los choques solos del cielo, la torre láser, los centinelas amigos ni el Casco. Hacer amigo a un centinela vale como romper uno grande. |
| Puntos | 10, 20 o 50 según el tamaño, por su puesto en el combo (hasta ×10). Cuatro pequeños de un tiro: 10 + 20 + 30 + 40. |
| Atmósfera | Multiplica: 1 + 4,5 × atm². Con 25% es ×1,3; con 50%, ×2,1; con 100%, ×5,5. |
| Bodega llena | Cada oleada que no llegas a jugar da 1,4 veces la media de las jugadas. |
| Al acabar | +10% sin recibir golpes, y hasta +20% según el material que no te hayan aplastado. |
| Récords | Uno de puntos y otro de combo por ciudad y dificultad. Van con la partida, también al pasarla a otro sitio. |
| No cuentan | La primera lección y el escudo no puntúan. Con atmósfera extra o mejoras gratis del Laboratorio se puntúa, pero sin récord. |

**Por qué así.** Con unos puntos sin corregir, el récord se hacía al principio y no se batía nunca: con toda la atmósfera se
sacaba la sexta parte. Y llenar la bodega, que es jugar bien, quitaba la última oleada.

**Medición** (40 lluvias de un bot por fila, reacción de 0,35 s, sin mejoras ni piezas; 10% peor / mediana / 10% mejor):

| Caso | Puntos | Mejor combo | Acaba antes por la bodega |
|---|---|---|---|
| Piedra, Normal, 0% de atmósfera | 6.489 / 8.624 / 12.396 | 9 / 11 / 20 | 5% |
| 25% | 6.393 / 8.460 / 11.130 | 7 / 11 / 14 | 10% |
| 50% | 5.796 / 8.782 / 12.179 | 6 / 8 / 12 | 0% |
| 100% | 5.815 / 8.010 / 11.174 | 3 / 5 / 7 | 5% |
| Fácil | 5.769 / 10.588 / 18.020 | 9 / 15 / 24 | 48% |
| Difícil | 5.020 / 7.008 / 10.757 | 8 / 12 / 20 | 0% |
| Desierto | 8.714 / 10.905 / 14.209 | 10 / 12 / 20 | 73% |
| Costa | 6.702 / 9.127 / 13.760 | 8 / 11 / 19 | 63% |
| Capital | 14.708 / 21.782 / 30.428 | 17 / 25 / 35 | 85% |
| Sin jugar | 0 | 0 | 0% |

Con una bodega infinita, para comprobar el premio, la mediana es de 12.656 en el Desierto, 9.427 en la Costa y 19.744 en la Capital.

**Límites conocidos.** El récord de combo sí es más fácil con poca atmósfera: no se corrige, pero cada ciudad empieza sin ella. Y un
bot lento (0,8 s) saca solo un 17% menos: entre dos lluvias pesa más la suerte. Hay que ver con personas si el récord premia jugar bien.

**Efectos [prototipo]** (`js/fx.js`; no cambian ninguna regla):

| Momento | Qué se ve y se oye |
|---|---|
| Romper | Destello blanco, onda y esquirlas con los colores del propio meteorito. Cada material se rompe y suena distinto: el metal suelta chispas, el hielo brilla, la arena hace polvo y el gas, nubes. Lo grande suena más grave y congela la imagen 55 ms. |
| Atrapar y lanzar | El imán se enciende al atrapar. El meteorito tensa las gomas y sale con una estela del color de su munición. |
| Cadena | Un rayo une el trozo con lo que rompe, y la onda pasa a ser dorada y más ancha. |
| Material al suelo | El grano brilla un instante al posarse. |
| Recoger | La tolva se despliega, los montones tiemblan al acercarse y los granos vuelan dentro. La nota sube mientras no pare de tragar y un contador suma en directo. Al acabar, resumen por material. |

Si el sistema pide menos movimiento, no hay destellos, congelación ni temblor.

**Medición anterior al cambio de estilo (12 lluvias de un bot por fila, sin mejoras; la actual está en el apartado 5):**

| Atmósfera | Reacción | Recogido | Aplastado | Duración |
|---|---|---|---|---|
| 0% | 0,1 s | 120 | 118 | 85 s |
| 0% | 0,6 s | 120 | 176 | 103 s |
| 100% | 0,1 s | 120 | 18 | 125 s |
| 100% | 0,6 s | 104 | 26 | 127 s |

### 3.2 Taller ← *jugable en el prototipo*

Dos pestañas: **Mesa** (descubrir) y **Robot** (piezas y mejoras). Las máquinas están en la ciudad (3.3).

#### Mesa de fusiones ← *jugable en el prototipo*

Se empieza solo con lo que cae en la lluvia. Cada fusión gasta **1 de cada elemento**; si no reaccionan, también, pero esa
pareja queda apuntada, se apaga al elegir uno de los dos y no se vuelve a pagar. **No hay pistas**: ni botón, ni puntos, ni cuántas
reacciones le quedan a algo, y las misiones dicen qué buscar, no con qué se hace. La excepción es el camino hasta el primer humano: la primera
casa lleva tutorial y las misiones del agua y del oxígeno dan la receta. Los **finales** ya no
reaccionan: en **dorado**, piezas para el robot; en **azul**, edificios, que no se pueden construir hasta descubrirlos.
Escuela, bomberos y plaza no están en la mesa: los piden los humanos. Lo descubierto vale para todas las ciudades.

| Elemento | Fusión | Quién lo repite |
|---|---|---|
| Bloques | grava + grava | Prensa |
| Acero | hierro + níquel | Horno |
| Agua | hielo + gas | Fusor |
| Oxígeno | agua + batería | Fusor (no lo guarda hasta descubrirlo) |
| Chispa | gas + hierro | A mano |
| Batería | agua + níquel | A mano |
| Armado | bloques + hierro | A mano |
| Vidrio (Desierto) | arena + chispa | Horno de vidrio |
| Calor (Helada) | carbón + chispa | Caldera |
| Coral (Costa) | agua + sal | Vivero |
| Nácar (Costa) | coral + vidrio | A mano |
| Núcleo (Capital) | batería + circuitos | Ensambladora |
| Vivo (Capital) | agua + núcleo | A mano |
| Cable | cobre + hierro | A mano |
| Ladrillos (Desierto) | arcilla + gas | A mano |
| Lentes (Helada) | diamante + vidrio | A mano |
| Medicina (Costa) | agua + yodo | A mano |
| Combustible (Capital) | acero + uranio | A mano |
| Vapor | agua + chispa | A mano |
| Barro | agua + grava | A mano |
| Musgo | barro + oxígeno | A mano |
| Tierra fértil | barro + musgo | A mano |
| Electroimán | cable + hierro | A mano |
| Neón | cable + gas | A mano |
| Cerámica (Desierto) | arcilla + chispa | A mano |
| Espejo (Desierto) | níquel + vidrio | A mano |
| Filtro (Helada) | arena + carbón | A mano |
| Fibra de carbono (Helada) | calor + carbón | A mano |
| Alga (Costa) | musgo + sal | A mano |
| Holograma (Capital) | circuitos + lente | A mano |
| Plasma (Capital) | neón + uranio | A mano |

Edificios: vivienda (acero + bloques), huerto (agua + bloques), planta (acero + gas), mural (bloques + níquel), cúpula (acero +
vidrio), estufa (acero + calor), muelle (bloques + coral), faro (acero + coral), nave (acero + núcleo) y monumento (nácar + vivo). Los diez que se hacen con las vetas, en 3.3.

Una pieza se gasta al acabar la lluvia (salir desde la pausa no la gasta) y el robot lleva una sola.

| Pieza | Fusión | Efecto |
|---|---|---|
| Cohete | acero + chispa | Los 3 primeros tiros de cada oleada explotan y lo que rompen deja el doble |
| Baliza | batería + chispa | El material elegido pesa el triple al sortear qué cae |
| Casco | acero + armado | Los 3 primeros golpes no aturden: rompe lo que golpea y deja todo su material |
| Toldo | hielo + armado | Los 3 primeros aplastamientos de cada oleada no quitan material |
| Escarcha | hielo + oxígeno | La cámara lenta dura un 30 % más |
| Trabuco (Desierto) | acero + arena | Los 5 primeros tiros de cada oleada sueltan dos perdigones más, que no dejan material |
| Mecha (Helada) | calor + gas | Lo primero que rompe cada tiro explota |
| Prisma (Costa) | sal + vidrio | El tiro se curva hacia lo que tiene más cerca de su camino |
| Broca (Helada) | acero + diamante | Los tiros que no estallan, congelan ni atraen no se paran con algo de su tamaño y dan 2 golpes más |
| Aliado (Capital) | armado + núcleo | Un centinela amigo rompe hasta 9 meteoritos en cada oleada |
| Turbina | acero + vapor | El robot se mueve un 35 % más rápido |
| Superimán | batería + electroimán | El imán atrapa desde más lejos |
| Zahorí | cobre + electroimán | El doble de meteoritos con vetas |
| Mochila (Helada) | acero + fibra | Bodega un 40 % mayor |
| Botiquín (Costa) | alga + medicina | Los golpes aturden la quinta parte |
| Nova (Capital) | chispa + plasma | El primer tiro de cada oleada estalla con casi el doble de radio que el Cohete, y lo que rompe deja el doble |

Además, drones (acero + batería), estación, reloj, acueducto, observatorio y puerto: ver 3.3.

| Edificio nuevo | Fusión | Color | Efecto |
|---|---|---|---|
| Farolas de neón | acero + neón | Barrio | 1 servicio |
| Jardín botánico | agua + tierra | Vida | +2 oxígeno y +1 % de atmósfera por lluvia |
| Baños termales (Desierto) | cerámica + vapor | Barrio | 2 servicios; no se hielan |
| Central solar (Desierto) | cable + espejo | Trabajo | 15 de energía, sin humo. Máximo 2 |
| Depuradora (Helada) | filtro + ladrillo | Vida | +5 agua por lluvia; no se hiela |
| Acuario (Costa) | alga + vidrio | Barrio | 1 servicio y +3 oxígeno por lluvia |
| Teatro de hologramas (Capital) | holograma + neón | Barrio | 3 servicios |

Son 83 descubrimientos: 32 en Piedra, 44 al llegar al desierto, 57 en la helada, 69 en la costa y todos en la capital. Probando al
azar sin repetir (simulado, 300 partidas) hacen falta unos 199 intentos para completar Piedra. Dar así con el oxígeno costaba unos 88,
y sin él no llega el primer humano: por eso su receta y la del agua salen en la misión.

**Partidas de versiones anteriores** (`js/migrate.js`): se da por descubierto lo que ya se había hecho, construido o mezclado; lo
que quedaba a medias en el taller vuelve al almacén y los brazos devuelven sus bloques. La ciudad de 6 × 6 queda en el centro de
la nueva y las máquinas que ya se tenían se colocan gratis en el mejor sitio libre, en todas las ciudades. La misión en curso
se mantiene, salvo que falte por hacer alguna nueva anterior. La partida de antes queda guardada aparte en el dispositivo
(`renacer.v1.taller`). Las partidas que ya tenían las máquinas en la ciudad ganan las vetas sin perder nada: si la misión nueva de una ciudad
quedaba antes de la que tenían, vuelven a ella. Su copia es `renacer.v1.vetas`.
Cuando la casa pasó a ser lo primero, las misiones de Piedra ya cumplidas se guardaron en `story.past` y siguen cumplidas: se continúa
por la primera que falte. Su copia es `renacer.v1.casa`.
Al conectar las manzanas de Piedra se hizo igual: siguen todos los edificios y humanos, se explican las reglas nuevas y se ofrece
ordenar la ciudad. Si Piedra ya estaba terminada, sigue terminada y sus misiones nuevas quedan en «Para luego». Su copia es `renacer.v1.conectadas`.

Cada pieza aparece al llegar a la ciudad de su material, y después sirve en todas.

Medición con el bot, mismas lluvias con y sin pieza (unas 200 por caso): con bodega normal dan de +2 a +6 de material y con la
grande hasta +13 (Toldo). La Baliza dobla el hierro (de 15 a 32) a cambio de grava. El bot no mide lo que ayudan Escarcha ni Casco.
Las cuatro de las otras ciudades dan de +3 a +8. El Trabuco sin límite de usos daba +28 con la bodega grande, por eso son 5.

### 3.3 Ciudad ← *jugable en el prototipo*

- Cuadrícula isométrica de 10 × 10, de la que al principio solo es tuyo el centro. Toca una casilla para construir,
  reparar, mover o quitar (quitar devuelve la mitad).
- La ciudad avanza **un turno al acabar cada lluvia**, sin esperas de tiempo real: primero
  producen los huertos, luego las plantas gastan gas y por último llegan humanos.

**Edificios [prototipo]:**

| Edificio | Coste | Qué hace en cada turno |
|---|---|---|
| Planta de atmósfera | 3 bloques + 3 acero | +1% de atmósfera, y +1% más por cada 2 gas (gasta hasta 6) |
| Vivienda | 4 bloques + 1 acero (la primera de la partida, 10 de grava) | Sitio para 4 humanos |
| Huerto | 2 bloques + 4 agua | +2 agua y +1 oxígeno |
| Mural | 3 bloques + 4 níquel | Puede llegar un humano más |

**Humanos:** llega 1 por turno (más 1 por mural) si hay vivienda libre, 2 de agua y
1 de oxígeno. Con 50% de atmósfera el aire se respira y ya no hace falta oxígeno.
Nunca se van. Viene el oficio que más piden los edificios:

- **Ingenieros** (plantas): las máquinas dan un 2% más de producto por cada uno, hasta +50%.
- **Agricultores** (huertos): +1 agua por turno cada uno, hasta 2 por huerto.
- **Artistas** (murales): cada uno pinta una vivienda.

La atmósfera real es la de la ciudad; el Laboratorio suma un extra para probar.

**Servicios ← *jugable en el prototipo*.** Los humanos piden 1 servicio por cada 6 habitantes. Si los
tienen, la ciudad está contenta y llega **un humano más por lluvia**. Si faltan, no hay castigo.

| Servicio | Se abre con | Coste | Además |
|---|---|---|---|
| Escuela | 5 humanos | 4 bloques + 2 acero | Las máquinas dan un 10% más de producto (hasta +50%) |
| Parque de bomberos | 7 humanos | 4 bloques + 2 acero + 3 agua | Repara gratis un edificio con averías por lluvia |
| Plaza con fuente | 10 humanos | 5 bloques + 4 agua + 3 níquel | Vale por dos servicios |

#### Máquinas ← *jugable en el prototipo*

Son edificios. Cada una se puede construir al descubrir en la mesa lo que fabrica, y **trabaja sola** con lo recogido, en
cualquier pantalla (también durante la lluvia, y al acabar se dice cuánto ha hecho), pero no con el juego cerrado: así no hay
esperas de tiempo real. Al tocarla se ve en marcha, y por qué está parada si lo está. En el mapa, lo que hace sube como
un «+1» y, si le falta un material, un globo dice cuál. Se para al llegar a la cantidad que elijas (0, 5, 10, 20, 40 o sin
límite; de entrada, 20). No tocan las 2 últimas unidades de cada material (4 de níquel desde la tercera lluvia: es lo que pide
un mural; 4 de agua con oxígeno guardado). Suben hasta nivel 3 (2: +33% de producto; 3: +67%).

| Máquina | Receta | Tiempo | Coste | Gesto |
|---|---|---|---|---|
| Prensa | 5 grava → 1 bloque | 8 s | 10 grava | Prensar |
| Horno | 3 hierro + 1 níquel → 1 acero | 12 s | 12 grava + 4 hierro | Templar |
| Fusor de hielo | 3 hielo → 2 agua + 1 oxígeno | 10 s | 3 bloques + 3 hierro | — |
| Hormigonera (3 humanos) | 6 grava + 1 agua → 2 bloques | 10 s | 4 bloques + 2 acero | — |
| Electrolizador (6 humanos) | 2 agua → 3 oxígeno | 8 s | 4 bloques + 2 acero | — |

Desierto, Helada, Costa y Capital añaden la suya: horno de vidrio, caldera, vivero y ensambladora.

**Edificios de las vetas** (materiales en 4). Cada uno hace algo que no hacía ninguno:

| Edificio | Fusión | Coste | Efecto |
|---|---|---|---|
| Generador | cable + chispa | 3 bloques + 2 cable + 1 acero | 10 de energía |
| Mercado | bloques + cobre | 4 bloques + 6 cobre | Servicio. Tras cada lluvia cambia 10 de lo que más sobra (desde 25) por 5 de lo que menos hay |
| Pisos (desde el Desierto) | acero + ladrillos | 3 ladrillos + 3 acero + 3 bloques | Casa para 8 humanos |
| Molino (desde el Desierto) | cable + ladrillos | 2 ladrillos + 1 cable + 2 acero | +3 agua por lluvia; +6 en el desierto |
| Torre láser (desde la Helada) | cable + lentes | 2 lentes + 2 cable + 3 acero | Rompe sola 3 meteoritos grandes o medianos por oleada. Máximo 2 |
| Invernadero (desde la Helada) | calor + vidrio | 4 vidrio + 2 calor + 4 agua | Vale por dos huertos y no se hiela |
| Hospital (desde la Costa) | bloques + medicina | 3 medicina + 5 bloques + 2 acero | Vale por 2 servicios y el robot se recupera de los golpes en la mitad de tiempo |
| Barco (solo en la Costa) | cobre + sal | 5 cobre + 3 acero + 6 sal | Va en el mar, junto a algo firme: +2 coral y +4 sal por lluvia. Máximo 3 |
| Reactor (Capital) | cable + combustible | 3 combustible + 2 cable + 4 acero | 60 de energía a toda la ciudad. Máximo 1 |
| Torre mixta (solo en la Capital) | cable + núcleo | 3 núcleos + 2 cable + 3 acero | Casa para 4 humanos y 4 máquinas a la vez |

#### Manzanas conectadas ← *jugable en las cinco ciudades*

Antes cada manzana iba sola: los 4 colores juntos atraían gente y 4 iguales hacían un distrito. Repetir una fábrica no servía de nada y
cada manzana era un mundo aparte. Ahora (`js/net.js`) cada manzana cuenta con lo suyo y con lo de las que tiene **al otro lado de la calle**. Al elegir una casilla, esas salen
en azul. Las reglas tiran en sentidos contrarios: la cadena junta las fábricas, el humo aleja las casas y las manos las acercan.

| Regla | Qué pasa | Cómo se ve |
|---|---|---|
| **Trabajos** | Cada máquina hace 5 por lluvia y luego descansa: para hacer más, hacen falta más máquinas | Los que quedan, en su ficha |
| **Cadena** | Cada máquina igual conectada suma +10% de producto a todas, hasta +50% | Pestaña Cadenas: una cadena naranja con el porcentaje |
| **Energía** | La gastan las casas (1; los pisos, 2), las máquinas (1; una grande, 4), la planta de atmósfera, la plaza y el jardín botánico (1). El generador pequeño da 4 y el normal, 10, a su manzana y a las de al lado | Contador en la cabecera, en rojo si algo está sin ella. Pestaña Energía: borde azul, cables y cuánto usa cada generador |
| **Sin energía** | Una casa se queda a oscuras: no se muda nadie nuevo, pero nadie se marcha. Una máquina hace 3 trabajos en vez de 5. La plaza vale por 1 servicio, el jardín da 1 de oxígeno y limpia la mitad, y la planta solo da su 1% fijo | Ventanas apagadas, edificio en penumbra y un rayo tachado encima |
| **Manos** | Un premio, no una obligación: una vivienda con gente ayuda a 2 máquinas, que hacen 1 trabajo más | Pestaña Energía: cables amarillos y a cuántas ayuda |
| **Humo** | Una máquina de trabajo ensucia 2 en su manzana y 1 en cada una de al lado. Huerto, planta, molino y acueducto limpian 3 y 1; jardín, invernadero y depuradora, el doble | Nubes; en la pestaña Humo, bordes rojos o verdes y un cartel con humo y limpieza |
| **Casas con más humo que limpieza** | −1 humano por lluvia. Nadie se marcha | Bordillo rojo |
| **Aire limpio** | 2 casas en una manzana sin humo y con algo verde cerca: +1 humano por lluvia | Bordillo dorado |
| **Fundir** | 3 máquinas iguales de una manzana, más 6 bloques y 3 acero, se convierten en una grande. Trabaja por tres y da +50% de producto, pero gasta energía y manos, y ensucia, por cuatro. No se puede mover; se puede separar en las tres | Un edificio del tamaño de los tres |

- **El mapa manda:** ocupa unas tres cuartas partes de la pantalla. Arriba hay dos renglones: la cabecera (nombre, aire, humanos, energía) y la misión.
  Abajo, un panel plegado que resume en un renglón la próxima lluvia. Se abre al tocarlo o al elegir una casilla (como mucho, el 46% de la pantalla) y el mapa se mueve
  para que lo elegido no quede tapado. Con algo elegido, su flecha lo cierra. Antes el texto dejaba al mapa un tercio de la pantalla.
- **Pestañas** sobre el panel: *Ciudad*, *Producción* (en las cinco ciudades), *Energía*, *Cadenas* y *Humo*. Cada una deja en el mapa solo lo suyo, apaga lo demás
  y lo explica debajo, con lo que va mal y un «Ver» que lleva allí. Al principio todo se dibujaba a la vez y no se entendía. Sin pestaña elegida, el mapa
  solo enseña avisos; las conexiones de un edificio salen al tocarlo.
- *Producción:* cuánto ha hecho cada tipo de máquina desde la última lluvia, cuánto puede hacer y por qué está parada.
- El generador no echa humo. Una grande cuenta como tres en la cadena.
- *La energía se reparte sola*, para que llegue a todo lo posible. Si no hay para todos, primero las casas, luego las máquinas y al final los parques.
- *Generador pequeño:* 8 grava + 2 hierro, y el primero es gratis. Da justo para la casa, la prensa, el horno y el fusor del principio. Se puede
  mejorar a generador, pagando lo que cuesta este, sin moverlo de sitio. Reparar un generador no pide cable: averiado, apaga medio barrio.
- *Antes* el robot atendía gratis 3 máquinas y la energía no aparecía hasta la misión 16, junto con las manos y con el mismo castigo: no se entendía.
  A las partidas de entonces se les regalan los generadores pequeños que hagan falta para que nada se quede sin energía.
- *Más grandes:*

| Generador | Energía | Alcance | Humo | Cómo |
|---|---|---|---|---|
| Central de vapor | 20 | Su manzana y las de al lado | Como una máquina | cable + vapor; 6 bloques + 3 cable + 2 vapor + 3 acero. También mejorando un generador |
| Central solar (máximo 2) | 15 | Su manzana y las de al lado | No | Desde el desierto |
| Reactor (máximo 1) | 60 | Toda la ciudad | No | Desde la capital |

- La solar y el reactor dan energía **en vez de** su +20 % y +50 % de producto de antes.
- **Lo propio de cada ciudad:**
  - *Desierto:* la misión del distrito pide ahora construir la central solar y que llegue a algo.
  - *Helada:* lo helado no gasta energía, no ayuda ni limpia. Las máquinas y los generadores no se hielan.
  - *Costa:* las manzanas de la orilla y los muelles se conectan igual que las de tierra.
  - *Capital:* la nave gasta 1 y la torre mixta, 2. A oscuras no se muda ninguna máquina nueva. Una nave con máquinas ayuda como una casa con gente, y el humo no le molesta.
- El primer generador pequeño es gratis en cada ciudad.
- *Al construir*, cada edificio avisa de lo que cambiaría en esa casilla. El consejo y «Ordénala por mí» siguen estas reglas.
- Medido (Piedra entera, un bot, 12 partidas por fila):

| | Lluvias, de media | De menos a más |
|---|---|---|
| Reglas de antes | 7,4 (una partida no terminó) | 6–9 |
| Manzanas conectadas | 9 | 8–11 |

- Medido al llegar la energía a las casas y quitar al robot (otro bot, 24 partidas por fila, mismas semillas):

| Lo que se recoge | Antes | Con la energía nueva |
|---|---|---|
| Poco | 19,1 lluvias | 17,0 |
| Normal | 15,0 | 14,0 |
| Mucho | 10,2 | 10,1 |

- Con 23 edificios al azar en 28 solares (60 repartos), las máquinas dan 53 de producto por lluvia y las casas espantan gente (−1,4). Los mismos
  edificios ordenados por el juego dan 65 y atraen a 2.

- Medido al llevar las reglas a las otras cuatro (un bot que empieza en cada ciudad, 6 partidas por casilla, mismas semillas). Lluvias de media, antes → ahora:

| Lo que se recoge | Desierto | Helada | Costa | Capital |
|---|---|---|---|---|
| Poco | 15,8 → 12,7 | 15,2 → 18,8 | 16,3 → 21,7 | 22,3 → 17,8 |
| Mucho | 13,2 → 8,8 | 11,8 → 15,0 | 13,8 → 16,0 | 12,7 → 13,8 |

  Ninguna se atascó. En el Desierto influye el cambio de misión. En la Helada, «poco» se midió recogiendo un poco más (0,9 en vez de 0,85). Son pocas partidas y falta probarlo con personas.

#### Lo común de las manzanas

El terreno va en manzanas de 2 × 2 con calles entre ellas. El color al pie de cada edificio dice para qué sirve:

| Color | Para qué | Edificios |
|---|---|---|
| Amarillo, **casas** | Donde se duerme | Vivienda, pisos, nave, torre mixta |
| Naranja, **trabajo** | Hace material o energía | Prensa, horno, hormigonera, vidrio, caldera, ensambladora, generadores, reactor, drones, estación, barco |
| Verde, **vida** | Agua, aire y abrigo | Fusor, electrolizador, vivero, huerto, invernadero, molino, planta, cúpula, estufa, acueducto |
| Morado, **barrio** | Por qué quiere venir la gente | Mural, escuela, mercado, bomberos, faro, plaza, hospital, torre láser, monumento, reloj, observatorio, puerto |

- Lo averiado o helado no cuenta. La cúpula protege su manzana y la estufa deshiela la suya; ninguna pasa la calle.
- *Humanos por lluvia:* tantos como el más bajo de tres números: sitio (casas), agua y aire (vida) y atractivo (barrio).
  La ciudad enseña los tres y marca cuál frena; al tocarlo explica de qué sale.
- *Producto, no prisa:* nivel 2 (+33%), nivel 3 (+67%), ingenieros (+2% cada uno, hasta +50%) y escuela (+10% cada una,
  hasta +50%) dan producto de más y se suman.
- Mover es gratis. Mover sobre otro edificio los cambia de sitio.
- *Partidas de antes:* conservan todos sus edificios y se les regalan los generadores pequeños que falten para que nada se apague. La
  primera vez que se entra en cada ciudad se explican las reglas y se ofrece ordenarla. En la helada se regalan también las estufas que
  falten. Se guarda una copia de la partida.

**Lo demás de la ciudad:**

- *Cámara*: dos dedos o los botones + y − acercan y alejan; arrastrar mueve. Un toque corto elige.
- *Terreno*: se empieza con 20 casillas (más en la costa) y se compran parcelas de 2 × 2 pegadas a lo tuyo:
  5 bloques la primera, y luego uno más cada vez y hormigón armado. Las esquinas piden aleaciones de
  ciudades posteriores.
- *Aleaciones*: los elementos intermedios sin máquina (armado, batería, blindado, térmica, nácar, vivo, los cinco de las vetas y los trece que van del vapor al plasma), que se
  hacen a mano en la mesa.
- *Volver atrás*: la estación de tren de cada ciudad pide la aleación de la siguiente y luego manda 3-12
  de su producto por lluvia mientras estás en otra. Grandes obras con efecto en todas: reloj (Piedra, +1
  humano), acueducto (Desierto, +3 agua y +2 oxígeno), observatorio (Helada, +15% de cámara lenta) y
  puerto (Costa, trenes +50%). Hay misiones que lo piden en cada ciudad.
- *Drones*: hasta 3, te siguen a todas las ciudades. Tareas: recoger 10 de lo que falte, reparar,
  fusionar (2 de cada aleación que baje de 6) o rehacer la última pieza.
- Medido (8 partidas completas por opción): 39 lluvias a mano y 40 con drones y estaciones. Automatizar
  ahorra acciones, no lluvias. Antes salía a 48, porque los drones no te seguían.
- Medido (64 partidas, hasta 12 humanos y 15% de atmósfera): 7,7 lluvias colocando bien y 9,0 al azar.
  Con solo ahorro de material, el sitio no cambiaba nada: el ritmo lo marcan los humanos que llegan.
- Se quitaron los encargos, las colas y los brazos robóticos: eran cuatro formas distintas de mandar lo mismo.
- Medido con la mesa de fusiones y lluvia real (8 partidas completas de un bot por opción): 37 lluvias de media, a mano o con
  drones y estaciones; ninguna se atasca. Por ciudad, unas 9, 7, 7, 6 y 8.
- Medido con las vetas y una misión más por ciudad (19 partidas completas de un bot): 39 lluvias de media, sin atascos. Por ciudad,
  unas 10, 8, 7, 6 y 7. El tutorial guiado sigue en 8, 10 o 13 lluvias, según lo que se recoja.

**Gestos opcionales** (sobre el trabajo en curso, una vez por trabajo; la máquina se
detiene mientras lo haces):
- **Horno, templar:** mantén pulsado para calentar y suelta para enfriar. Hay que
  mantener la aguja 2,5 s dentro de una franja verde que se mueve, en 8 s.
- **Prensa, prensar:** el pistón sube y baja cada vez más rápido. Toca cuando llegue
  abajo, tres veces.
- Resultado: **perfecto** → +1 producto y el trabajo termina al momento · **bien** → el
  trabajo avanza la mitad · **fallo** → no pasa nada, nunca se pierde material.
- Medición con un control automático del horno: con reacción de 0,1 s sale perfecto;
  con 0,25–0,4 s sale bien.

#### Una ciudad distinta en cada partida ← *jugable en el prototipo*

La idea es que cada ciudad cuente lo que ha pasado en ella y dé ganas de enseñarla. Que cambie el mapa no basta: lo que la hace tuya
es lo que has hecho.

- **Mapa propio** (`js/mapa.js`): cada partida nueva y cada ciudad a la que se llega tienen su semilla (`city.seed`), y de ella salen las calles
  (ensanche, espiral, casco viejo o abanico), un río con puentes, un lago, un bosque o llanura, y cuatro paisajes por ciudad. Las reglas no cambian: siempre
  25 manzanas de 4 solares, y se conectan las que comparten calle, salvo si hay un río en medio. Las partidas de antes no tienen semilla y conservan su mapa.
- **Diario** (`js/diario.js`): primer vecino, mejor combo (desde x5), primer edificio destruido, primer arcoíris (20% de atmósfera), 10, 20, 30… vecinos,
  primera fábrica grande, primera lluvia sin golpes, primer centinela, primeras obras de cada ciudad y el final. Cada cosa, con su lluvia.
- **Murales**: cada uno pinta un recuerdo, por orden de lo que más lo merece. Al tocarlo se cambia. Dan lo mismo de siempre.
- **Vecinos** (`js/gente.js`): nombre, cara, oficio, un gusto y una casa. Opinan de cosas que están pasando de verdad (falta luz, hay humo, no hay sitio) y de lo que
  recuerdan. No dan ni quitan nada.
- **Crear un humano** (desde la 1.35): antes del capítulo «Alguien llama» se elige cómo es quien llega primero, que acompaña al robot en toda la historia: piel, gafas, barba, seis
  peinados, color del pelo, siete cosas para la cabeza, bufanda, ropa, color y nombre. Se ve a la vez como sale en la ciudad y en la historia. Se puede dejar para luego y cambiar
  cuando se quiera, a esa persona y a cualquier otra: en la ficha de su casa, en «Tu ciudad» o, desde otra ciudad, en «Historia». Es solo aspecto: el oficio no cambia, aunque lleve otra ropa.
  Se guarda en la ciudad (`mine`, por puesto de llegada) con números de listas que solo pueden crecer por el final.
- El nombre del humano es lo único que se puede escribir en el juego: hasta 12 letras, sin signos. Se queda en la partida: en el enlace solo viaja si es de la lista; si no, sale el que tenía.
- **Nombre, bandera, lema y carácter**: el carácter es lo que más destaca de cómo se juega (artistas, jardín, fábricas, puntería, refugio, resistente o paz). Con él y
  con el paisaje se proponen tres nombres, tres banderas y tres lemas. No se escriben: así no hace falta moderar lo que se comparte.
- **Postal** (1080 × 1350) y **vídeo** (720 × 900, 9,6 s): `js/postal.js`. El vídeo levanta los edificios en el orden en que se construyeron (`rain` en cada edificio); en los
  de antes de esta versión el orden es el bueno, pero la lluvia es aproximada. Se graba con `MediaRecorder` mientras se ve, sin sonido.
- **El robot pasea** por las calles, sin pisar el agua ni la fuente: va de una manzana a otra por el camino más corto y se para un momento. Si hay algo averiado, suele ir a verlo. Es solo dibujo.
- Todo está en el botón de la bandera, encima de + y −. Nada se envía solo: compartir abre el menú del móvil.
- Medido (20 partidas de Piedra de un bot en el mapa dibujado y 20 en mapas nuevos, con la misma recogida): entre 7 y 10 lluvias en los dos casos, y ninguna atascada.
- **Enlace para visitarla** (`js/enlace.js`): la ciudad entera viaja en la dirección, detrás de `#c=`, que no se envía al servidor: no hay cuentas ni base de datos. Una ciudad de 36
  edificios ocupa unas 175 letras; la más grande, unas 400. Es la ciudad del día en que se comparte. Solo lleva números de listas, nunca texto, y al abrirla se comprueba todo.
  Quien entra pasea por una copia, toca casas y murales y no cambia nada de su partida. El enlace va con la postal y el vídeo, y también se copia solo.
  Las listas de las que salen esos números solo pueden crecer por el final: si cambia el orden, los enlaces ya enviados enseñan otra cosa.
- **Edición web**: se visitan ciudades y se juega a la Ciudad de piedra; las otras cuatro están en la app. Al terminarla se cuenta, y la partida se puede pasar a la app.
  Es una puerta de entrada, no una protección: el código de las demás ciudades también se descarga.
- Dirección pública (desde la 1.38): `https://xogosnofaiado.com/renacer/`, en `R.SITE`. La app y la web dan enlaces a ella. Que el enlace abra la app instalada necesita la firma definitiva.

### 3.3 bis La historia ← *jugable en el prototipo*

`js/cuento.js`. 24 capítulos de dos a cuatro páginas, cada una con su dibujo y unas pocas frases. Salen al ir de una pantalla a otra, nunca en la lluvia ni
en el tutorial, y como mucho uno por lluvia, salvo las llegadas y lo que va pegado a un final. Se pueden saltar y releer en la portada, en «Historia».

| Dónde | Qué se cuenta |
|---|---|
| Piedra (6) | El encargo: los robots se quedaron con las fábricas y llevan siglos haciendo siempre la misma pieza. La primera casa con luz, unas huellas junto al horno y el primer humano, que sale de un refugio con compuerta. Pinta una pared, y el robot descubre qué es algo que no está en sus archivos. |
| Desierto (4) | Refugios bajo la arena y gente que se fía poco. Un plano por debajo de la puerta: «Si tu fábrica sabe hacer esto, salimos». En el turno de noche le preguntan por qué los echaron. |
| Helada (4) | Un refugio bajo el hielo y un cuento inventado junto a la caldera. Los robots piden una muestra de la imaginación para fabricarla en serie. El truco: juntar dos cosas que nadie haya juntado, como en el taller. |
| Costa (4) | Humanos que viven en barcos, lejos de la orilla. El robot dibuja un barco con alas y vienen todos. La gente decide acompañarle a la Capital. |
| Capital (6) | La ciudad de los robots, toda igual. Un centinela se aparta, los robots cruzan la acera, las ciudades se llenan de gente y se firma la paz. Al final, el robot pinta algo que no ha copiado. |

- El argumento (desde la 1.31): no hubo guerra, los robots desplazaron a los humanos; el robot no despierta, lo envían. El hilo de fondo es copiar frente a imaginar.
- `save.tale.v` dice qué historia ha leído la partida. Al cambiar el argumento en la 1.31 pasó a 2, y con los textos de la 1.32, a 3: a quien leyó la anterior se le ofrece la nueva desde el principio.
- **Ambiente:** es el mundo que se juega, con hornos, prensas, cintas, grúas, drones, puertos y meteoritos. Nada de cuevas, hogueras ni cabañas.
- **Dibujos (desde la 1.32):** 42 escenas verticales de 360 × 432. La norma es la escena entera con detalle; a contraluz o en primer plano, los momentos clave; el mural, solo para el final. Gente y robots comparten estilo: sin contorno, de perfil, con luz en los bordes. Los humanos casi no tienen cara; quien gesticula es el robot.
- Las escenas son imágenes ya hechas (`historia/`). El primer humano se dibuja encima en cada partida, entre lo de detrás y lo de delante. Después se añade lo que se mueve: humo, chispas, nieve, meteoritos, luces. Con «menos movimiento» se quedan quietas.
- La web solo lleva los dibujos de Piedra.
- **Este estilo es solo para la historia.** En la 1.33 lo llevaron también los vecinos, pero en la ciudad miden muy poco y parecían borrones. Desde la 1.34, dentro del juego van con el estilo del robot: cabeza grande, ojos, contorno propio y luz por arriba a la izquierda. El chaleco, el peto o el delantal dicen el oficio, y cada cual conserva el pelo, la piel, el gorro, las gafas y la barba que tiene en la historia. Se dibujan a la medida de cada zoom, para que la cara no se deforme (`js/vecinos.js`). Los robots vecinos de la Capital siguen la misma regla.
- El primer humano que llega a Piedra es un personaje, con el nombre y la cara que tiene en cada partida, o los que elija quien juega. Los textos no dicen si es hombre o mujer.
- Un capítulo se abre al pasar la misión que le toca, también si se deja para luego: por eso ningún texto da por hecho que se haya construido algo.
- Justo antes de un final se cuentan los que falten de esa ciudad. Después del monumento hay un epílogo.
- Una partida empezada antes de esta versión no los ve todos de golpe: se le ofrecen una vez, y siguen en el menú.
- La web cuenta los seis de Piedra.

### 3.4 Daño al pueblo ← *jugable en el prototipo*

Durante la lluvia el pueblo se ve detrás del robot, en las mismas columnas que en la
cuadrícula. Lo que llega al suelo golpea el edificio que tiene debajo:

| Lo que cae | Daño |
|---|---|
| Meteorito grande | Lo avería. Si ya estaba averiado, lo destruye: levantarlo cuesta la mitad. |
| Mediano | Desgaste 30. |
| Pequeño | Desgaste 1. |
| Granos, gas | Ninguno. |

- Con **60 de desgaste** en una misma lluvia, el edificio queda con averías: no funciona
  hasta repararlo, por un cuarto de su coste. El desgaste se borra al acabar la lluvia.
- El edificio de delante protege a los que tiene detrás en su columna.
- **Topes para que una mala lluvia no borre el progreso:** como máximo un tercio de los
  edificios dañados y solo uno destruido por lluvia. Los murales y las viviendas ocupadas
  nunca se destruyen, y con menos de 4 edificios no se destruye ninguno. La primera casa no se avería hasta que llega alguien.

**Medición anterior a que hicieran falta dos golpes para destruir (12 edificios, tope de 4 dañados, 20 lluvias por fila):**

| Atmósfera | Quien juega | Dañados | Lluvias con uno destruido |
|---|---|---|---|
| 0% | Nadie (robot quieto) | 4,0 | 100% |
| 0% | Bot que para lo grande | 2,9 | 45% |
| 100% | Nadie | 4,0 | 65% |
| 100% | Bot que para lo grande | 0,2 | 5% |

Lectura: usar el escudo protege el pueblo, y la atmósfera lo protege mucho más. Sin
atmósfera el daño sigue siendo alto; hay que probar con personas si molesta.

### 3.5 Ciudad de piedra: el tutorial ← *jugable en el prototipo*

- **Primera lluvia guiada:** dos oleadas de 25 s, sin ráfagas y con cuatro pasos que se superan haciéndolos
  (romper, amontonar, ver la recogida, proteger). Al principio solo cae roca cerca del robot. Se
  repite hasta cumplir la primera misión.
- **La primera casa, con tutorial guiado** (`js/guide.js`): justo después de la primera lluvia. La pantalla se oscurece
  menos lo que hay que tocar, y el robot lo explica en 11 toques: grava + grava, hierro + níquel, acero + bloque, ir a la
  ciudad, elegir la casilla y construir. La casa sale a oscuras; el robot encuentra un generador pequeño, se pone al lado y se encienden las ventanas. No lleva la cuenta aparte: cada paso sale de mirar la partida, así que sirve al recargar
  o en una partida ya empezada. Si falta material, el robot lo encuentra entre las ruinas: no se puede atascar.
  Se puede saltar, y «Enséñame cómo», en la tarjeta de la misión, lo vuelve a poner.
  Antes la casa era la octava misión y pedía tener ya prensa, horno y fusor: había quien no llegaba a construirla.
- Al elegir una casilla, el edificio que pide la misión sale en la lista aunque no se haya descubierto, y lleva a la mesa.
- **Dejar para luego:** si una misión pide algo que aún no se ha descubierto, se puede dejar y seguir con la siguiente. Queda en «Para
  luego» y se cumple sola en cuanto se hace. No impide terminar la ciudad ni viajar. No se pueden dejar las que ya dan la receta
  (hasta el primer humano) ni el monumento, que es el final del juego.
- **En la ciudad** la misión va fija bajo la cabecera, en un renglón, también al elegir un edificio o en las pestañas. Al tocarla se abre entera; el borde rojo avisa de que le falta algo que se explica dentro. Si se hace en el taller, lleva allí con un
  botón, y al revés. Al cumplir una sale un rótulo de «¡Misión completa!» unos 4 s, en cualquier pantalla
  menos en la lluvia, con la siguiente debajo. Durante el tutorial espera a que acabe.
- **Qué falta:** si lo que pide la misión está hecho a medias (en otra manzana, averiado, helado), la tarjeta lo dice debajo.
  Si pide construir un edificio, dice el material que falta, y las máquinas no gastan lo que cuesta. Antes la prensa se comía la grava del horno
  y, recogiendo unas 25 por lluvia, se podía pasar cuatro lluvias sin poder construirlo.
- **24 misiones, una cada vez**, visibles en todas las pantallas: 25 grava → descubrir bloques → descubrir acero →
  vivienda → generador pequeño → prensa → horno → descubrir agua → fusor → descubrir oxígeno → primer humano → huerto →
  2 casas con aire limpio → generador → mural → planta → una pieza dorada → cadena de 3 → comprar terreno → 2 de armado →
  una fábrica grande → una máquina de nivel 3 → 15% de atmósfera → 12 humanos.
- **Final:** una escena con tu ciudad y el resumen de la partida. Se puede seguir jugando.
- Hasta terminar, cada lluvia daña **un edificio como máximo**.
- **Ciclo:** el botón principal lleva siempre al paso siguiente: Lluvia → Taller → Ciudad →
  Lluvia. El Laboratorio enseña cuánto duraron los últimos ciclos, para comprobar el
  objetivo de 5 minutos con personas.

**Medición con la casa la primera (4 partidas de un bot antes y después, mismas semillas):** la casa pasa de las lluvias 2–4 a
la 1–2 (la 2 solo si hay que repetir la primera), el primer humano de la 4–5 a la 3–4 y el final queda igual o una lluvia antes (6–9).

**Mediciones anteriores (18 partidas de un bot con tres niveles de habilidad, 60 s de taller por ciclo):**
la vivienda cae en las lluvias 1–2, el primer humano en la 2–5 y el final en la 7–12.
Con la recogida del suelo (12 partidas) el final llega en la **6–7**. Con la mesa de fusiones y las
máquinas en la ciudad (simulado, siguiendo las misiones): 10 lluvias con lo que se recoge de media, 8 recogiendo mucho y 13
recogiendo poco. Con el tirachinas, ver 6.5.
Con la primera versión de la planta (hasta +3%, solo con gas) y daño sin límite de
tutorial hacían falta de 19 a más de 40 lluvias.

### 3.6 Mejoras del robot ← *jugable en el prototipo*

Los humanos imaginan lo que las máquinas no: al crecer la población se abren mejoras, que
se pagan una vez en el Taller y son para siempre.

| Mejora | Humanos | Coste |
|---|---|---|
| Motor | 2 | 2 acero |
| Red de suelo: los trozos pequeños que se escapan dejan material | 4 | 3 acero + 2 bloques |
| Bodega +50% | 6 | 8 bloques |
| Imán de suelo: arrastra el material del suelo hacia el robot | 8 | 4 acero + 4 níquel |
| Imán potente | 12 | 6 acero + 6 oxígeno |

Medición (12 partidas de un bot): la primera llega en las lluvias 3–6 y luego cae una por
lluvia, más o menos. La quinta queda para después del tutorial. El Laboratorio puede activarlas gratis.

### 3.7 El robot, ciudad a ciudad ← *jugable en el prototipo*

Antes el robot dejaba de mejorar al acabar Piedra. Ahora aprende algo al terminar cada ciudad, y en cada ciudad nueva hay dos mejoras que se pagan con su producto (`js/robot.js`).

| Ciudad | Mejoras que se pagan allí (humanos en esa ciudad) | Al terminarla aprende |
|---|---|---|
| Piedra | Las cinco de arriba | **Pala** |
| Desierto | Motor II (4): 4 vidrio + 6 acero · Bodega +100% (8): 6 vidrio + 12 bloques | **Impulso** |
| Helada | Pulso firme, +25% de cámara lenta (4): 4 calor + 4 vidrio · Imán potente II (10): 6 calor + 8 acero | **Honda** |
| Costa | **Tiro dirigido** (4): 4 coral + 4 calor · Imán de suelo II (10): 6 coral + 10 níquel | **Cargador** |
| Capital | Impulso II, vuelve en 1 s (4): 4 núcleos + 4 coral · Brazo fuerte, un golpe más (10): 6 núcleos + 10 acero | — |

- El brazo se elige antes de cada lluvia, en la portada («Tu próxima lluvia») o en el Taller. Las habilidades se suman a cualquiera y se pueden apagar en el Taller.
- Lo aprendido sale de las ciudades terminadas: las partidas de antes lo reciben todo de golpe, con una pantalla que lo cuenta.
- Los récords van por ciudad, dificultad y brazo. Los de antes son del Tirachinas. Los logros miran el mejor brazo.
- Las 16 piezas valen con los cuatro brazos. Escarcha y Pulso firme solo sirven con cámara lenta: Tirachinas y Cargador.
- El Laboratorio deja probarlos antes de tiempo en una lluvia con una copia de la partida, que no guarda nada.

| Brazo o habilidad | Cómo va |
|---|---|
| **Pala** (en vez del tirachinas) | Lo que cae rebota al tocarla. Sale hacia el lado de la pala en el que da, y más tumbado si el robot corre. Al romper algo, la piedra vuelve a rebotar; si se devuelve otra vez conserva el combo, aguanta un golpe más y corre un 6% más (hasta 5 seguidos). El metal atraviesa y el gas, el hielo, la sal y el satélite hacen lo suyo al primer golpe. No hay cámara lenta. Tarda 0,3 s entre golpe y golpe, y ahí lo mediano y lo grande aturden |
| **Honda** (en vez del tirachinas) | Lo atrapado gira alrededor del robot, que se sigue moviendo, y rompe lo que toca (aguanta 2 golpes más de lo normal). Al levantar el dedo sale en la dirección del giro, con el mismo combo; los puntos la marcan mientras sube, y si iba hacia abajo espera a volver a subir. Gira despacio al apuntar hacia arriba y deprisa el resto. No hay cámara lenta |
| **Cargador** (en vez del tirachinas) | Guarda hasta 3 sin dejar de moverse. Con la tercera se apunta como con el tirachinas y salen juntas, algo abiertas, cada una con su efecto y su combo. Bajar el dedo lanza antes de llenarlo. Un golpe mientras se apunta las rompe todas |
| **Impulso** | Gesto rápido de lado: 0,2 s a toda velocidad, sin recibir golpes, y rompe lo pequeño y lo mediano que toca. Vuelve en 2 s. No sale con algo atrapado |
| **Tiro dirigido** | Durante 1,3 s, lo lanzado se curva hacia donde se mueve el dedo. Con el tirachinas, el tiempo va mientras tanto al 55%; el robot también sigue al dedo |

Medición (mediana de 20 a 24 lluvias de un bot por fila; no sabe usar el tiro dirigido):

| Sin mejoras, 0% de atmósfera | Piedra: puntos | Capital: puntos |
|---|---|---|
| Tirachinas | 6.794 | 16.562 |
| Pala | 6.690 | 13.776 |
| Honda | 6.038 | 15.221 |
| Cargador | 6.403 | 17.474 |

Con todas las mejoras y 30% de atmósfera, en la Capital el Tirachinas pasa de 18.249 a 19.644 puntos (+8%) y de 180 a 240 de material, en una lluvia más larga
(2:11 en vez de 1:37). Por eso no se ha endurecido la lluvia: lo que más se nota es cuánto se recoge.

**Descartado:** la Onda (dos toques que empujaban hacia arriba lo cercano) no funcionaba bien. El Cargador compartía el combo entre las tres piedras y daba un 30% más de puntos que el Tirachinas; ahora cada una lleva el suyo.

## 4. Materiales

| Meteorito | Material que deja al romperlo del todo |
|---|---|
| Rocoso | Grava |
| Metálico | Hierro (70%) y níquel (30%) |
| Helado | Hielo |
| Gas | Se condensa a la primera: 2 o 3 cápsulas según el tamaño |

En el desierto cae además **arenisca**, que deja arena; en la helada, **carbón**; en la costa, **sal**; en la capital, **satélites**, que dejan circuitos.

**Vetas.** Algunos meteoritos llevan gemas de color. Se manejan igual y son la misma munición, pero cada trozo pequeño suelta,
además de lo suyo, 1 grano de otro material (2 si el tiro deja el doble). En la primera lluvia guiada no salen.

| Meteorito | Veta | La llevan | Se recoge por lluvia (bot) |
|---|---|---|---|
| Rocoso | Cobre | 20 % | 5–6 en Piedra, 3–5 en las demás |
| Arenisca | Arcilla | 18 % | 8 |
| Carbón | Diamantes | 18 % | 5 |
| Sal | Yodo | 20 % | 5 |
| Satélite | Uranio | 25 % | 6 |

La Baliza puede pedir también el material de una veta: salen el triple de meteoritos de ese tipo y el triple llevan veta.

## 5. Estilo ← *jugable en el prototipo*

Pixel art de 16 bits con píxel fino: el mundo mide 180 px lógicos de ancho y cada uno se
dibuja con 2×2 píxeles reales, escalado sin suavizado. Está en `js/style.js`, `js/paisaje.js`, `js/buildings.js` y `js/machines.js`.

**El mundo cambia con la partida.** Un solo valor, el *aspecto*, va de 0 a 1 y mueve todo a la vez:

| | Óxido (0) | A mitad | Limpio (1) |
|---|---|---|---|
| Cielo | Marrón, con polvo y humo; más oscuro arriba, para que se vean los meteoritos | Atardecer dorado | Azul |
| Sol | Bajo y velado | Sube | Alto |
| Ciudad del fondo | En ruinas, con una grúa | Cada edificio se levanta en su momento | Entera, con los colores de cada ciudad y árboles |
| Suelo | Tierra polvorienta con vigas enterradas | Acera a trozos y manchas de hierba | Acera, hierba con flores y una tubería enterrada |
| Robot | Con óxido, llama naranja | Menos óxido | Reluciente, llama azul |
| Edificios | Cubiertos de polvo, con ventanas tapiadas y agujeros | Pintura apagada, primeras plantas | Colores vivos, cristal, plantas y placas solares |
| Menús | Papel arena, marco marrón, botones ámbar apagado | Se aclaran y el marco se vuelve verde agua | Papel crema, marco celeste, botones ámbar |
| Sala del Taller | Pared arena con desconchones | Verde agua | Celeste; la ventana enseña el mundo de fuera |

- El aspecto es lo que vaya por delante entre las misiones cumplidas de la ciudad y su atmósfera.
  Al empezar una lluvia se ve el cambio desde la anterior.
- Cada ciudad empieza en óxido. El desierto tiene su cielo, dunas y losas de arenisca.
- El Laboratorio permite fijarlo a mano.

#### Estilo nuevo: ciudad futurista clara ← *en marcha*

Referencia: ciudad isométrica clara, con calles anchas, árboles de colores, coches que flotan y menús crema y celestes. Contorno
azul pizarra en vez de negro (marrón al principio), esquinas redondas y sin tramado. Se mantiene el paso de la ruina a lo limpio.

| Paso | Estado |
|---|---|
| Robot: el mismo, flotando sobre tres propulsores y con la antena de metal. Con un golpe se apagan y cae al suelo | ✅ |
| Plano sin cuadrícula en las cinco ciudades, cada una con sus calles, su plaza, su suelo y sus árboles: hierba en Piedra, arena con palmeras y cactus en el Desierto, nieve con pinos en la Helada, playa y mar en la Costa, césped turquesa y calles con luz cian en la Capital | ✅ falta probarlo con personas |
| Costa: el agua empieza en una orilla con olas, los muelles son tarimas y se unen con pasarelas. Las casillas de mar son las mismas de antes | ✅ |
| Menús claros, con el retrato del robot en la cabecera de la ciudad. El título sigue sobre el cielo. Lo principal de cada pantalla va en ámbar; el resto, en crema | ✅ falta probarlo con personas |
| Edificios, 1ª tanda: vivienda, pisos, nave y torre mixta. Colores planos, contorno pizarra, ventanas tapiadas que se vuelven cristal. Viviendas y pisos salen en cuatro colores según su solar, y los artistas pintan un mural en vez de cambiar el color | ✅ falta probarlo con gente |
| Edificios, 2ª tanda: huerto, mercado, planta, mural, escuela, prensa, horno, fusor, hormigonera y electrolizador, las máquinas con sus tres niveles. Cada uno lleva el color de su función en franjas, aros, toldo o tejado | ✅ falta probarlo con gente |
| Edificios, 3ª tanda, los propios de cada ciudad: cúpula, estufa, faro, muelle, barco, monumento, vidrio, caldera, vivero y ensambladora | ✅ falta probarlo con gente |
| Edificios, 4ª tanda, barrio y vida: bomberos, plaza, hospital, invernadero, molino, jardín, farolas, termas, teatro, acuario y depuradora | ✅ falta probarlo con gente |
| Edificios, última tanda: estación, reloj, acueducto, observatorio, puerto, drones, generador, reactor, torre láser y placas solares. Las ruinas son muros claros a medias, con una viga del color de su función, y les crece hierba cuando el mundo mejora | ✅ falta probarlo con gente |
| Máquinas, sala del Taller, gestos, estelas de fuego y dron centinela, con colores lisos y sin tramado | ✅ falta probarlo con gente |
| Lluvia: marcador y rótulos en paneles claros, cielo sin tramado, ciudad del fondo y suelo nuevos. También cambia lo que se ve por la ventana del Taller, en el menú y en los finales | ✅ falta probarlo con gente |

- **El plano (`js/plan.js`) solo dice dónde se dibuja cada casilla.** Las reglas, las misiones y las partidas siguen contando
  casillas y manzanas de 2 × 2: en Piedra, cada manzana es un barrio con 4 solares, entre calles curvas y con una plaza en medio.
- El cartel de una manzana sale al elegirla, o si el humo espanta gente. El bordillo es dorado donde las casas tienen aire limpio y
  rojo donde les llega humo.
- Los árboles reviven en los barrios comprados y los coches vuelven con la gente cuando el mundo pasa de la mitad.

- Los murales y las viviendas pintadas tienen color desde el principio: el color lo traen los humanos.
- Cada máquina enseña si trabaja (luz verde y animación) y cuánto lleva; el almacén usa un icono por material.
- **Regalos:** al terminar cada ciudad, una escena enseña a los humanos pintando al robot, y el dibujo
  se queda para siempre: un sol (Piedra), unas olas (Desierto), un copo y una bufanda (Helada), una gorra de capitán (Costa).

**Medición tras agrandar robot, escudo (radio 12 → 18) y meteoritos (16 lluvias de un bot por
fila, u/min):** para que no fuera más fácil, caen algo menos seguidos y los trozos rompen en
cadena durante 0,7 s en vez de 2.

| Atmósfera | Reacción | Antes | Ahora |
|---|---|---|---|
| 0% | 0,1 s | 70 | 80 |
| 0% | 0,6 s | 47 | 49 |
| 100% | 0,1 s | 57 | 58 |
| 100% | 0,6 s | 36 | 41 |

### 5.1 Portada y ajustes (desde la 1.36) ← *jugable en el prototipo*

Pedido: una pantalla principal más limpia y un menú de ajustes aparte. Antes todo iba en una sola lista que no cabía en la pantalla.

- **Portada:** el título en el cielo, tu ciudad con el robot jugando solo y, sobre la tierra, los botones. Cabe entera y sin deslizar desde 320 × 568.
  El suelo de la escena sube hasta quedar justo encima de los botones, ocupen lo que ocupen (`rise`, en `js/main.js` y `js/rain.js`).
- **El título se restaura con la ciudad:** empieza con una letra limpia y seis oxidadas, y acaba entero y con brotes. Usa el mismo *aspecto* que el mundo.
- **La gente llega con la partida** (desde la 1.37): al principio el robot está solo. Con 1, 2, 4, 7, 12, 20, 30, 42, 56 y 76 humanos entre todas las ciudades sale
  una persona más, hasta diez, así que viajar a una ciudad vacía no quita a nadie. Son vecinos de la partida: primero quien acompaña al robot, luego los de la ciudad
  actual (antes, los creados por quien juega) y los de las anteriores. En la Capital salen también hasta tres robots vecinos. Quien es nuevo entra andando desde fuera
  y saluda; los demás pasean, charlan, celebran lo que rompe el robot y se apartan de lo que va a caer (`js/portada.js`). No cambia ninguna regla.
- **Solo lo de jugar:** la misión en una línea, «Empezar lluvia», la próxima lluvia, y Ciudad, Taller, Historia y Logros. Una estrella marca el botón donde se
  hace la misión y un punto rojo, que hay capítulos sin leer. El aviso de versión nueva y el de la partida de prueba salen solo cuando hacen falta.
- **Tu próxima lluvia:** dificultad, brazo, pieza y récords en un panel. El botón dice lo que llevas («Normal · Honda · Casco»).
- **Ajustes:** sonido, vibración, dificultad, ayuda, tu partida y Laboratorio. Empezar de cero pide dos toques y, con una de prueba abierta, solo borra esa.
  La versión que enseña tiene que ser la de la app: si no, `tools/empaquetar.js` falla.

## 6. Ciudades

1. ✅ Piedra (tutorial) · 2. ✅ Desierto · 3. ✅ Helada · 4. ✅ Costa · 5. ✅ Capital de las máquinas (firma de la paz).

### 6.1 Reglas comunes ← *jugable en el prototipo*

- Al terminar una ciudad se puede **viajar** a la siguiente, y volver cuando se quiera.
- El almacén, lo descubierto y las mejoras viajan con el robot. Cada ciudad tiene sus
  máquinas, sus edificios, sus humanos, sus misiones y su atmósfera, que **empieza en 0%**.
- **Para probar:** el Laboratorio salta a cualquier ciudad en una partida de prueba, guardada aparte, con las
  anteriores terminadas y los materiales y mejoras habituales a esas alturas.
- **Novedades:** al llegar por primera vez a una ciudad, una pantalla enseña lo nuevo (3 o 4 cosas). Se vuelve a
  abrir con el botón **?** de la Ciudad.
- **Avisos en la lluvia:** la primera vez que pasa algo (viento, ventisca, marea, centinela, desviar uno más grande)
  sale una franja arriba durante 3,4 s y el tiempo va al 30%. La primera vez que atrapas cada munición, además, la
  cámara lenta dura 1,6 s más. Cada aviso sale una sola vez por partida y nunca se pisa con la lluvia guiada.
- Los humanos de todas las ciudades cuentan para abrir mejoras, y los ingenieros de todas
  aceleran las máquinas.

### 6.2 Ciudad del desierto ← *jugable en el prototipo*

- **Lluvia:** arenisca 35%, roca 25%, metal 20%, hielo 10% y gas 10%. El agua escasea.
- **Tormentas de arena:** cada 9–14 s sopla viento durante 5 s. Desvía lo que cae y arrastra
  los montones hacia un lado, así que hay que mover la defensa.
- **Vidrio:** abre el horno de vidrio. Todo lo que se construye aquí pide además vidrio: vivienda y plaza 5, planta 4,
  huerto, escuela y bomberos 3, mural 2.
- **Cúpula de cristal** (4 vidrio + 2 acero): protege de los meteoritos lo que haya en su manzana.
  Ella sí se puede romper. Una vez abierta, también se construye en Piedra.
- **9 misiones:** 40 arena → 4 vidrio → cúpula → 2 viviendas protegidas → central solar → pisos → estación en Piedra →
  25% de atmósfera → 12 humanos.
- No hay límite de tutorial: cada lluvia puede dañar hasta un tercio de los edificios.

**Medición anterior, con el escudo (8 partidas de un bot que llega con 4 mejoras):** el final llega en la lluvia 9 con
reacción de 0,1 s y en la 12–13 con 0,6 s.

### 6.3 Ciudad helada ← *jugable en el prototipo*

- **Lluvia:** hielo 24%, carbón 27%, roca 20%, metal 21% y gas 8%.
- **Ventiscas:** cada 10–15 s, durante 5 s, el viento arrastra al robot: le cuesta arrancar y frenar.
- **Frío:** todo lo que no tiene una **gran estufa** (2 calor + 1 acero) en su manzana está helado y no
  funciona, menos las máquinas. Si la estufa se avería, su manzana se vuelve a helar.
- **Caldera:** 4 carbón → 1 calor (9 s). Todo lo que se construye aquí pide además calor: plaza 4,
  vivienda y planta 3, lo demás 2 (la estufa y la cúpula, su precio normal).
- **10 misiones:** 40 carbón → 4 calor → estufa → 2 viviendas calientes → 2 servicios → un dron → torre láser → reloj en Piedra →
  30% de atmósfera → 16 humanos.

**Medición anterior, con el escudo (8 partidas de un bot que llega con 5 mejoras):** el final llega en la lluvia 8–10 con
reacción de 0,1 s y en la 9–15 con 0,6 s.

### 6.4 Ciudad de la costa ← *jugable en el prototipo*

- **Lluvia:** sal 30%, roca 24%, metal 20%, hielo 16% y gas 10%.
- **Sal como munición:** al chocar estalla en 3 cristales que persiguen a lo más cercano (hasta 170 px) y pegan
  como el meteorito del que salen. Al apuntar se ve a quién irán.
- **Mareas:** cada 11–16 s el agua sube durante 6 s. El robot va al 55% de velocidad, pero lo que cae no
  aplasta el material ni daña la ciudad.
- **Vivero de coral:** 4 sal + 2 agua → 1 coral (9 s). Da uso al agua que sobraba en las otras ciudades.
- **Ganar terreno al mar:** solo 10 de las 36 casillas son tierra. Un **muelle** (1 coral + 3 bloques) convierte
  en sitio una casilla de mar pegada a la orilla o a otro muelle. Los muelles no se rompen.
- **Faro** (4 coral + 3 acero): vale por un servicio y, mientras funcione, la marea no frena al robot.
- Todo lo demás pide además coral: plaza 4, vivienda y planta 3, lo demás 2.
- **9 misiones:** 40 sal → 4 coral → 2 muelles → faro → barco → 2 viviendas sobre muelles → trenes → 35% de atmósfera → 20 humanos.
- **Regalo:** una gorra de capitán.

**Medición (partidas completas de un bot desde Piedra, 2 por fila):** el final llega en la lluvia 10–11 con reacción
de 0,35 s, 10–12 con 0,6 s y 11–13 con 1,2 s.

### 6.5 Progreso con el tirachinas

Partidas completas de un bot, de Piedra a Helada, con las mejoras que va comprando y 60 s de taller por
ciclo. Lluvias hasta terminar cada ciudad (mínimo–máximo):

| Reacción | Piedra | Desierto | Helada antes | Helada ahora |
|---|---|---|---|---|
| 0,35 s | 7–8 | 8–9 | 8–12 | 9–10 |
| 0,6 s | 6–9 | 8–9 | 8–14 | 9–13 |
| 1,2 s | 9–13 | 9 | 11–31 | 11–16 |

«Ahora» son 4 partidas por fila; «antes», 3–5. Unos 3 minutos por ciclo.

Qué se corrigió: en la ciudad helada faltaba acero y un jugador lento se atascaba reparando, así que cae más
metal y un golpe grande ya no destruye un edificio sano. El vidrio y el calor sobraban porque solo los pedían
las viviendas; ahora los pide todo lo que se construye en su ciudad.

### 6.6 Capital de las máquinas ← *jugable en el prototipo*

- **Lluvia:** cae un poco de todo lo visto y, además, **satélites viejos** (28%), que dejan **circuitos**.
- **Munición de satélite:** al romperse abre un pozo que durante 1,4 s atrae lo que hay alrededor y lo hace chocar entre sí.
- **Centinelas:** máquinas que vigilan desde hace siglos que no entre ningún humano. Buscan el montón más grande y le tiran rocas
  grandes cada 4,5 s; un foco rojo avisa de dónde. **No se destruyen:** si les das con un tiro de cualquier tamaño se
  hacen amigos, rompen 5 meteoritos cercanos y dejan circuitos. Si no, se van a los 13 s. Con el escudo no aparecen.
- **Núcleos:** 4 circuitos en la **ensambladora**. Casi todo lo que se construye aquí los pide.
- **Nave** (3 núcleos + 3 acero): casa para 4 máquinas; se mudan hasta 3 por lluvia. Un humano solo viene si hay
  **más máquinas que humanos**.
- **Monumento a la paz:** 5 de vidrio, calor, coral y núcleos, algo de cada ciudad.
- **10 misiones:** 40 circuitos → 4 núcleos → nave → 3 centinelas convencidos → 2 viviendas en la manzana de una nave → torre mixta → grandes obras →
  40% de atmósfera → 16 humanos y 16 máquinas → monumento. El regalo final es un corazón.
- La torre del fondo vigila con un ojo rojo que cambia a verde según mejora el mundo.

**Medición (2 partidas completas de un bot por fila, viniendo de las otras cuatro ciudades):**

| Reacción | Lluvias en la capital |
|---|---|
| 0,35 s | 8–9 |
| 0,6 s | 9–11 |
| 1,2 s | 11–19 |

Son pocas partidas: sirve de orientación. El bot apunta al centinela la mitad de las veces.

### 6.7 Medición de los tres modos

20 partidas completas (cinco ciudades) de un bot por casilla, con reflejos de 0,35 / 0,6 / 1,2 s:

| | Fácil | Normal | Difícil |
|---|---|---|---|
| Lluvias para acabar | 43 / 44 / 48 | 46 / 50 / 54 | 47 / 49 / 57 |
| Tiros que no rompen nada | 15 / 16 / 20% | 13 / 14 / 18% | 24 / 26 / 32% |
| Lluvias con la bodega llena | 99 / 98 / 95% | 97 / 91 / 64% | 93 / 78 / 43% |
| Edificios dañados por lluvia | 0,8 / 1,2 / 1,8 | 1,3 / 1,9 / 2,4 | 1,5 / 1,9 / 2,4 |
| Material por lluvia sin jugar | 32–41 | 7–10 | 7–10 |

Normal y Difícil duran casi lo mismo: cambia la puntería que piden, no los costes. El bot no elige qué atrapar ni desvía a propósito.
Se midió antes de acortar la cámara lenta en Difícil.

### 6.8 Música

Generada con código, sin archivos (`js/music.js`). Un tema de 16 compases por ciudad, con su escala, ritmo y timbre:

| Ciudad | Carácter | Pulso |
|---|---|---|
| Piedra | La menor, melancólico | 92 |
| Desierto | Frigio dominante, aire árabe | 100 |
| Helada | Lidio, campanas espaciadas | 78 |
| Costa | Sol mayor, ligero | 104 |
| Capital | Do menor, mecánico | 118 |
| Final | La melodía de Piedra, en mayor | 96 |

- **Capas:** en la ciudad y los menús, solo acordes, arpegio y melodía. En la lluvia entran bajo y bombo; en la 2ª oleada,
  la caja; en la 3ª, el arpegio va al doble. Al recoger se quita la percusión.
- **Mundo:** en ruinas la melodía deja huecos; al mejorar suena entera y más brillante.
- **Al apuntar** la música se oye apagada, como la cámara lenta.
- Música y efectos se apagan por separado en los ajustes, igual que la vibración.

## 7. Riesgo principal: la atmósfera castiga el progreso

Con más atmósfera caen trozos más pequeños y la lluvia rinde menos.

**Cómo lo modela el prototipo:** al subir la atmósfera cambian las probabilidades de
tamaño (de muchos grandes a muchos pequeños) y algunos pequeños se queman antes de llegar.

**Primera medición (bot automático, 4 partidas por fila; con la cesta antigua, ya retirada):**

| Atmósfera | Mejoras | u/min | Mejor cadena | Perdidos en el suelo |
|---|---|---|---|---|
| 0% | ninguna | 93 | x7 | 145 |
| 0% | escudo+cesta+motor+imán | 103 | x6 | 114 |
| 50% | ninguna | 92 | x6 | 107 |
| 100% | ninguna | 101 | x4 | 48 |
| 100% | escudo+cesta+motor+imán | 103 | x4 | 33 |

Lectura: con reflejos perfectos el cuello de botella es **cuánto puede recoger la cesta**,
no cuánto cae. Así que la atmósfera no baja el rendimiento, pero sí **quita espectáculo**:
cadenas más cortas y menos meteoritos grandes. El riesgo real puede ser más de
*sensación* que de números. Hay que confirmarlo con personas en el Laboratorio.

Con la recogida del suelo la atmósfera pasa a ser también una ayuda: caen menos grandes y se
aplasta mucho menos material (§3.1).

**Palancas para compensarlo:**
- Mejoras del robot (ya en el Laboratorio): escudo ancho, red de suelo, motor, imán, bodega.
- Que la atmósfera haga caer las cosas **más despacio**: menos material, pero más fácil de recoger.
- Mejoras que vuelvan a crear cadenas con trozos pequeños, como un escudo que "explota" al soltarlo.
- Medir el progreso en **valor** y no en masa: materiales nuevos y mejores en cada ciudad.
- Cambiar de ciudad reinicia la atmósfera local, así que la lluvia vuelve a ser fuerte.
- Con más atmósfera los trozos son más pequeños y **dañan menos el pueblo** (§3.4).

## 8. Preguntas abiertas

- ¿Debe el robot recoger solo, o llevarlo el jugador con el dedo? En el prototipo: solo.
- ¿Cuánto daño es demasiado? (Ver §3.4: evitar que una mala lluvia borre varias sesiones.)
- ¿Hay fallo o derrota? Ahora mismo no: solo rindes más o menos.

### 8.0 Logros ← *jugable en el prototipo*

24 logros con hasta tres estrellas cada uno (70 en total), en la portada (`js/logros.js`). Cada estrella pide más de lo mismo y la ficha enseña
cuánto falta. No dan material ni ventajas: son para proponer otras formas de jugar.

| Grupo | Logros (lo que piden sus estrellas) |
|---|---|
| Lluvia | Combo (8, 15, 25) · puntos (5.000, 12.000, 25.000) · lluvias sin golpes, sin material aplastado y en Difícil (1, 5, 15) · material recogido (1.000, 5.000, 15.000) · centinelas (1, 6, 15) · lluvias (10, 30, 60) |
| Taller | Elementos (15, 45, todos) · piezas del robot (1, 6, todas) · materiales de las vetas (1, 3, 5) · mejoras del robot (1, 3, 5) |
| Ciudad | Humanos entre todas (12, 50, 100) · atmósfera (25, 50, 100 %) · energía gastada sin que falte (10, 25, 45) · cadena (3, 4, 6) · fábricas grandes (1, 3, 6) · manzanas de aire limpio (1, 2, 4) · edificios (15, 30, 50) · terrenos (1, 6, 15) |
| El mundo | Ciudades terminadas (1, 3, 5) · estaciones (1, 2, 4) · grandes obras (1, 2, 4) · el monumento a la paz (1) |

- Se guarda lo máximo que se ha llegado a tener, así que una estrella no se pierde aunque se rompa algo.
- El rótulo es pequeño, no sale durante la lluvia ni el tutorial, espera al de la misión y junta varios logros en uno.
- Las partidas de antes reciben de golpe lo ya ganado. Lo que no se apuntaba (golpes, material aplastado, Difícil, material total) empieza de cero, y las
  metas que miran las calles (energía, cadenas, aire limpio) se comprueban al entrar en cada ciudad.
- En las partidas de prueba no hay logros, y las ayudas del Laboratorio no suman en los de la lluvia, salvo en el de lluvias jugadas y el de centinelas.
- Los números de las estrellas son una primera propuesta, sacada de las mediciones de los récords. Falta verlos con personas.

### 8.1 Pendiente de pensar: lluvia de récord

Un modo aparte, solo para puntuar. **No está decidido ni empezado**: es la opción que quedó fuera al hacer los puntos (§3.1).

**La idea:** una lluvia que no acaba, cada vez más fuerte, hasta que recibes 3 golpes. Siempre en las mismas condiciones, así que
dos partidas se pueden comparar de verdad: sin atmósfera, sin bodega y sin las mejoras compradas.

**Qué arregla:** el récord de combo deja de depender de la atmósfera, y hay una derrota clara, que hoy el juego no tiene (§8).

**Qué hay que pensar antes:**
- Queda fuera del ciclo lluvia → taller → ciudad. ¿Da algo a la ciudad, o solo gloria? Si no da nada, ¿quién la juega?
- ¿Encaja con sesiones de 5 minutos? Habría que elegir cómo de rápido aprieta para que dure 2 o 3.
- Hoy los golpes solo llegan mientras sujetas algo: lanzando enseguida se podría aguantar mucho. ¿Quita vida lo grande que llega al suelo?
- ¿Se puede dañar la ciudad? Parece que no debería.
- ¿Con piezas o sin ellas? Sin ellas se compara mejor; con ellas, la mesa de fusiones tiene más sentido.
- ¿Qué meteoritos caen: los de la ciudad en la que estás o una mezcla fija?
- ¿Cuándo aparece? Una opción es al terminar Piedra.
- Si llega a haber clasificación entre jugadores, este sería el modo. Hace falta un servidor, y hoy el juego funciona sin conexión.

**Ya está hecho y serviría:** los puntos, el combo y su cartel (`js/score.js`), y guardar récords por separado.

## 9. Técnica

- **Sin motor**: Canvas 2D a resolución lógica de 180×(300–420) px, escalado a pantalla con
  `image-rendering: pixelated`. Todo el arte y el sonido se generan con código (el único archivo es la letra de la postal, Jersey 25, con licencia OFL).
- **Entrada**: Pointer Events (táctil y ratón), con captura del dedo.
- **Guardado**: `localStorage`.
- **Web instalable**: con `manifest.webmanifest` y `sw.js` se instala desde el navegador, a pantalla completa y sin
  conexión. Una versión nueva se descarga aparte y entra cuando el jugador toca el aviso del menú.
- **Pasar la partida**: se copia desde los ajustes como un código de texto y la carga en otro sitio, con confirmación y «Deshacer».
  Solo se aceptan datos sencillos y conocidos, porque el código puede venir de cualquiera.
- **Pausa**: botón arriba, «atrás», Escape o P, y sola al salir de la app. Congela la lluvia, calla el juego si se sale y
  vuelve con una cuenta atrás de 1,8 s. Salir desde la pausa pierde lo recogido en esa lluvia y pide confirmación.
- **App de Android**: la misma web dentro de una app hecha con **Capacitor** (`movil/`), en vertical y a pantalla completa.
  «Atrás» vuelve al menú y, desde ahí, deja la app en segundo plano; en plena lluvia pone la pausa. Falta iOS (necesita un Mac).

- **Métricas**: solo en la app, con Firebase Analytics, y apagadas hasta que el jugador diga que sí en una pantalla que sale una vez.
  «Sí» y «No» se ven igual y se cambia desde los ajustes. Sin identificador de publicidad. Los eventos están en el README.

## 10. Hoja de ruta

1. ✅ Prototipo de Lluvia con Laboratorio de atmósfera y mejoras.
2. Probar con personas y ajustar números (bodega, ritmo, tamaño de escudo y radio de aplastamiento).
3. ✅ Taller: prensa, horno y fusor con colas de 5 y gestos de horno y prensa.
4. ✅ Ciudad mínima: cuadrícula isométrica, 4 edificios, llegada de humanos.
   Daño al pueblo durante la lluvia según el tamaño del meteorito, y reparación en la Ciudad.
5. ✅ Ciclo completo y ciudad de piedra (tutorial). Falta confirmar los 5 minutos con personas.
6. ✅ Mejoras del robot ligadas a la población.
7. ✅ Ciudad del desierto y viaje entre ciudades.
8. ✅ Ciudad helada, servicios, máquinas nuevas y regalos de los humanos.
   Después, la costa y la capital: las cinco ciudades están hechas.
9. ✅ Mesa de fusiones y máquinas que trabajan solas, sin encargos, colas ni brazos.
10. ✅ Las máquinas son edificios de la ciudad: humo, terreno, trenes, grandes obras y drones.
11. ✅ Vetas: un material más por ciudad y diez edificios con efectos propios.
12. ✅ Ciudad por manzanas, con consejos. Sus reglas de colores y distritos se cambiaron por las del punto 14.
13. ✅ Puntos, combos y récords por ciudad y dificultad. Falta probarlos con personas.
    La lluvia de récord está pendiente de pensar (§8.1).
14. ✅ Manzanas conectadas, energía y fábricas grandes en las cinco ciudades. Falta probarlas con personas.
15. ✅ Logros con estrellas (§8.0). Falta ajustar las metas con personas.
16. ✅ Ciudad distinta en cada partida: mapa, diario, murales, vecinos, nombre, postal, vídeo y enlace para visitarla (§3.3). Falta probar en móviles reales que se comparten y poner el juego en una web.
17. Empaquetado con Capacitor y pruebas en dispositivos reales.
