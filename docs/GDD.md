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
3. **Ciudad**: cuadrícula isométrica donde construyes y llegan humanos.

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
| Suelo | Lo que toca el suelo se pierde y deja cráter. **Plan:** además daña el pueblo según su tamaño (ver §3.4). |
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

### 3.3 Ciudad (pendiente)

- Cuadrícula isométrica: atmósfera, viviendas, naturaleza, servicios y arte.
- Los humanos llegan si hay aire, agua y vivienda libre.
- Tipos: ingenieros, artistas, agricultores. Más población → máquinas nuevas y mejoras del robot.

### 3.4 Daño al pueblo (plan)

Durante la lluvia el pueblo está debajo, detrás del robot. Lo que llega al suelo lo
golpea, y **el daño depende del tamaño**:

| Lo que cae | Daño |
|---|---|
| Meteorito grande | Destruye el edificio donde cae. |
| Mediano | Daña el edificio (deja de funcionar hasta repararlo). |
| Pequeño | Rasguño: daño leve que se acumula si caen muchos. |
| Granos, gas | Ninguno. |

- Los edificios dañados o destruidos se reparan en la **Ciudad** con materiales, así que
  dejar caer algo grande cuesta material además de no ganarlo.
- Da una razón para usar el escudo aunque no quieras recoger: proteger lo construido.
- Ayuda con el riesgo principal (§7): con más atmósfera caen trozos más pequeños, así
  que **el pueblo sufre menos**. La atmósfera trae una ventaja que se nota, no solo una pérdida.
- Hay que equilibrarlo para que una mala lluvia no borre el progreso de varias sesiones:
  por ejemplo, que los edificios de "arte" y las viviendas ocupadas nunca se destruyan
  del todo y solo queden dañados.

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
4. Ciudad mínima: cuadrícula isométrica, 4 edificios, llegada de humanos.
   Daño al pueblo durante la lluvia según el tamaño del meteorito, y reparación en la Ciudad.
5. Ciclo completo de 5 minutos y ciudad de piedra (tutorial).
6. Empaquetado con Capacitor y pruebas en dispositivos reales.
