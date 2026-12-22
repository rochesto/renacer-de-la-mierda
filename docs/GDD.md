# Renacer — Documento de diseño

> Título de trabajo. Documento vivo: lo marcado como **[prototipo]** es una decisión
> tomada para poder jugar ya, no una decisión final.

## 1. Concepto

Las máquinas ganaron la guerra y echaron a los humanos de la Tierra. Siglos después se
arrepienten, porque no saben imaginar ni crear arte. El planeta no tiene atmósfera y le
caen lluvias de meteoritos. Juegas como un robot que convierte esos meteoritos en
material para volver a hacer habitable el mundo y convencer a los humanos de que regresen.

## 2. Plataforma

- Móvil (Android e iOS), en vertical y con un solo dedo.
- Gratis, sin anuncios y sin esperas de tiempo real.
- Sin motor gráfico: HTML5 Canvas + JavaScript puro (ver §9).

## 3. Ciclo de juego (sesión de 5 minutos como máximo)

1. **Lluvia** (acción, 2–3 min). ← *jugable en el prototipo*
2. **Taller**: las máquinas transforman lo recogido. ← *jugable en el prototipo*
3. **Ciudad**: cuadrícula isométrica donde construyes y llegan humanos. ← *jugable en el prototipo*

### 3.1 Lluvia

- **Dedo en la franja de abajo → escudo.** El robot se mueve hacia el dedo. Lo que cae
  sobre el escudo se rompe en trozos, y esos trozos rompen en cadena lo que tocan.
- **Dedo fuera → cesta.** El robot se queda quieto y guarda lo que le cae encima.
- Tensión: solo te mueves con el escudo y solo recoges con la cesta.
- Termina al llenar la bodega o a los 2 minutos.

**Reglas concretas del prototipo [prototipo]:**

| Cosa | Regla |
|---|---|
| Tamaños | Meteoritos grandes (3), medianos (2) y pequeños (1). |
| Romper | Grande → 3 medianos. Mediano → 2–3 pequeños. Pequeño → 2–3 granos de material. |
| Cadena | Un trozo recién roto queda "armado" 2 s y rompe cualquier meteorito que toque. Cada eslabón suma uno al contador **CADENA xN**. |
| Escudo | Rompe trozos y los lanza con fuerza hacia arriba, en la dirección del impacto (sirve para apuntar cadenas). Los trozos rebotan en los bordes de la pantalla casi sin perder velocidad. **Los granos lo atraviesan**, para que puedas ponerte debajo antes de soltar. |
| Cesta | Recoge granos (1 u), trozos pequeños enteros (3 u) y gas entero (3 u por tamaño). |
| Algo grande en la cesta | **Golpe**: aturdido 0,8 s, el trozo se rompe y saltan 4 u de la bodega (se pueden volver a coger). |
| Suelo | Lo que toca el suelo se pierde y deja cráter. Además daña el pueblo según su tamaño (ver §3.4). |
| Bodega | 120 u (180 con mejora). |
| Ritmo | De ~0,9 a ~2,2 meteoritos/s a lo largo de la lluvia, más ráfagas de "LLUVIA FUERTE" cada ~20 s. |

### 3.2 Taller ← *jugable en el prototipo*

- Las máquinas transforman lo recogido. Cada una tiene una **cola de 5 trabajos**.
- La cola **avanza mientras juegas, en cualquier pantalla** (también durante la lluvia),
  pero no con el juego cerrado: así no hay esperas de tiempo real. El bucle natural es
  llenar las colas antes de salir a la lluvia y recoger los productos al volver.
- Al encolar se paga el material. Tocar un trabajo que aún no ha empezado lo cancela y
  devuelve el material.
- Al volver al taller, un aviso dice qué se hizo mientras no mirabas.

**Máquinas [prototipo]:**

| Máquina | Receta | Tiempo | Gesto |
|---|---|---|---|
| Prensa | 5 grava → 1 bloque de piedra | 8 s | Prensar |
| Horno | 3 hierro + 1 níquel → 1 acero | 12 s | Templar |
| Fusor de hielo | 3 hielo → 2 agua + 1 oxígeno | 10 s | — |
| Horno de vidrio | arena → vidrio | — | Bloqueado: se abre en el desierto |

El gas no pasa por el taller: se guarda para las plantas de atmósfera de la Ciudad.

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

### 3.3 Ciudad ← *jugable en el prototipo*

- Cuadrícula isométrica de 6×6. Toca una casilla para construir, reparar o quitar
  (quitar devuelve la mitad).
- La ciudad avanza **un turno al acabar cada lluvia**, sin esperas de tiempo real: primero
  producen los huertos, luego las plantas gastan gas y por último llegan humanos.

**Edificios [prototipo]:**

| Edificio | Coste | Qué hace en cada turno |
|---|---|---|
| Planta de atmósfera | 3 bloques + 3 acero | +1% de atmósfera, y +1% más por cada 2 gas (gasta hasta 6) |
| Vivienda | 4 bloques + 1 acero | Sitio para 4 humanos |
| Huerto | 2 bloques + 4 agua | +2 agua y +1 oxígeno |
| Mural | 3 bloques + 4 níquel | Puede llegar un humano más |

**Humanos:** llega 1 por turno (más 1 por mural) si hay vivienda libre, 2 de agua y
1 de oxígeno. Con 50% de atmósfera el aire se respira y ya no hace falta oxígeno.
Nunca se van. Viene el oficio que más piden los edificios:

- **Ingenieros** (plantas): las máquinas del taller van un 5% más rápido por cada uno, hasta el doble.
- **Agricultores** (huertos): +1 agua por turno cada uno, hasta 2 por huerto.
- **Artistas** (murales): cada uno pinta una vivienda.

La atmósfera real es la de la ciudad; el Laboratorio suma un extra para probar.
**Pendiente:** servicios, y que más población traiga máquinas nuevas.

### 3.4 Daño al pueblo ← *jugable en el prototipo*

Durante la lluvia el pueblo se ve detrás del robot, en las mismas columnas que en la
cuadrícula. Lo que llega al suelo golpea el edificio que tiene debajo:

| Lo que cae | Daño |
|---|---|
| Meteorito grande | Destruye el edificio. Repararlo cuesta la mitad. |
| Mediano | Desgaste 30. |
| Pequeño | Desgaste 1. |
| Granos, gas | Ninguno. |

- Con **60 de desgaste** en una misma lluvia, el edificio queda con averías: no funciona
  hasta repararlo, por un cuarto de su coste. El desgaste se borra al acabar la lluvia.
- El edificio de delante protege a los que tiene detrás en su columna.
- **Topes para que una mala lluvia no borre el progreso:** como máximo un tercio de los
  edificios dañados y solo uno destruido por lluvia. Los murales y las viviendas ocupadas
  nunca se destruyen, y con menos de 4 edificios no se destruye ninguno.

**Medición (12 edificios, tope de 4 dañados, 20 lluvias por fila):**

| Atmósfera | Quien juega | Dañados | Lluvias con uno destruido |
|---|---|---|---|
| 0% | Nadie (robot quieto) | 4,0 | 100% |
| 0% | Bot que para lo grande | 2,9 | 45% |
| 100% | Nadie | 4,0 | 65% |
| 100% | Bot que para lo grande | 0,2 | 5% |

Lectura: usar el escudo protege el pueblo, y la atmósfera lo protege mucho más. Sin
atmósfera el daño sigue siendo alto; hay que probar con personas si molesta.

### 3.5 Ciudad de piedra: el tutorial ← *jugable en el prototipo*

- **Primera lluvia guiada:** 75 s, sin ráfagas y con cuatro pasos que se superan haciéndolos
  (romper, soltar, recoger 25, seguir). Al principio solo cae roca cerca del robot. Se
  repite hasta cumplir la primera misión.
- **11 misiones, una cada vez**, visibles en todas las pantallas: 25 grava → 4 bloques →
  1 acero → vivienda → 2 agua → primer humano → huerto → planta → mural →
  15% de atmósfera → 8 humanos.
- **Final:** una escena con tu ciudad y el resumen de la partida. Se puede seguir jugando.
- Hasta terminar, cada lluvia daña **un edificio como máximo**.
- **Ciclo:** el botón principal lleva siempre al paso siguiente: Lluvia → Taller → Ciudad →
  Lluvia. El Laboratorio enseña cuánto duraron los últimos ciclos, para comprobar el
  objetivo de 5 minutos con personas.

**Medición (18 partidas de un bot con tres niveles de habilidad, 60 s de taller por ciclo):**
la vivienda cae en las lluvias 1–2, el primer humano en la 2–5 y el final en la **7–12**.
Con la primera versión de la planta (hasta +3%, solo con gas) y daño sin límite de
tutorial hacían falta de 19 a más de 40 lluvias.

### 3.6 Mejoras del robot ← *jugable en el prototipo*

Los humanos imaginan lo que las máquinas no: al crecer la población se abren mejoras, que
se pagan una vez en el Taller y son para siempre.

| Mejora | Humanos | Coste |
|---|---|---|
| Motor | 2 | 2 acero |
| Cesta grande | 4 | 3 acero + 2 bloques |
| Bodega +50% | 6 | 8 bloques |
| Imán | 8 | 4 acero + 4 níquel |
| Escudo ancho | 12 | 6 acero + 6 oxígeno |

Medición (12 partidas de un bot): la primera llega en las lluvias 3–6 y luego cae una por
lluvia, más o menos. La quinta queda para después del tutorial. El Laboratorio puede activarlas gratis.

## 4. Materiales

| Meteorito | Al romperlo | Entero en la cesta (tamaño pequeño) |
|---|---|---|
| Rocoso | Grava | 3 grava |
| Metálico | Hierro (70%) y níquel (30%) | 2 hierro + 1 níquel |
| Helado | Mediano/grande → trozos de hielo. **El pequeño se evapora.** | 3 agua |
| Gas | **Se pierde.** | 3 gas por tamaño (sin golpe aunque sea grande) |

La arena no sale todavía: encaja como meteorito propio de la ciudad del desierto.

## 5. Estilo

Pixel art 2D a 180 px de ancho lógico, escalado sin suavizado. El color cuenta la
historia: el cielo pasa de negro a azul con la atmósfera (ya funciona en el prototipo con
el deslizador del Laboratorio) y la ciudad pasa de gris y cúbica a llena de murales y
plantas. Al final los humanos pintan dibujos en la chapa de los robots.

## 6. Ciudades

1. Piedra (tutorial) · 2. Desierto · 3. Helada · 4. Costa · 5. Capital de las máquinas (firma de la paz).

## 7. Riesgo principal: la atmósfera castiga el progreso

Con más atmósfera caen trozos más pequeños y la lluvia rinde menos.

**Cómo lo modela el prototipo:** al subir la atmósfera cambian las probabilidades de
tamaño (de muchos grandes a muchos pequeños) y algunos pequeños se queman antes de llegar.

**Primera medición (bot automático, 4 partidas por fila):**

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

**Palancas para compensarlo:**
- Mejoras del robot (ya en el Laboratorio): escudo ancho, cesta grande, motor, imán, bodega.
- Que la atmósfera haga caer las cosas **más despacio**: menos material, pero más fácil de recoger.
- Mejoras que vuelvan a crear cadenas con trozos pequeños, como un escudo que "explota" al soltarlo.
- Medir el progreso en **valor** y no en masa: materiales nuevos y mejores en cada ciudad.
- Cambiar de ciudad reinicia la atmósfera local, así que la lluvia vuelve a ser fuerte.
- Con más atmósfera los trozos son más pequeños y **dañan menos el pueblo** (§3.4).

## 8. Preguntas abiertas

- ¿Qué pasa si algo grande cae en la cesta? En el prototipo: golpe y pérdida parcial.
- ¿Cuánto daño es demasiado? (Ver §3.4: evitar que una mala lluvia borre varias sesiones.)
- ¿Hay fallo o derrota? Ahora mismo no: solo rindes más o menos.

## 9. Técnica

- **Sin motor**: Canvas 2D a resolución lógica de 180×(300–420) px, escalado a pantalla con
  `image-rendering: pixelated`. Todo el arte y el sonido se generan con código (sin archivos).
- **Entrada**: Pointer Events (táctil y ratón), con captura del dedo.
- **Guardado**: `localStorage`.
- **Publicación en tiendas**: empaquetar la misma web con **Capacitor** para Android e iOS.

## 10. Hoja de ruta

1. ✅ Prototipo de Lluvia con Laboratorio de atmósfera y mejoras.
2. Probar con personas y ajustar números (bodega, ritmo, tamaño de escudo y cesta).
3. ✅ Taller: prensa, horno y fusor con colas de 5 y gestos de horno y prensa.
4. ✅ Ciudad mínima: cuadrícula isométrica, 4 edificios, llegada de humanos.
   Daño al pueblo durante la lluvia según el tamaño del meteorito, y reparación en la Ciudad.
5. ✅ Ciclo completo y ciudad de piedra (tutorial). Falta confirmar los 5 minutos con personas.
6. ✅ Mejoras del robot ligadas a la población.
7. Empaquetado con Capacitor y pruebas en dispositivos reales.
