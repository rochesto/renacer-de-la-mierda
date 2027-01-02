# Renacer: lluvia de meteoritos

Juego para móvil en vertical y con un solo dedo. Los robots echaron a los humanos
hace siglos y han descubierto que solo saben copiar. Envían a uno al continente donde quedan humanos
escondidos: convierte lluvias de meteoritos en ciudades para que vuelvan, y hace las paces con ellos.

Diseño completo: [docs/GDD.md](docs/GDD.md).

## Estado

Prototipo jugable de las fases de **Lluvia**, **Taller** y **Ciudad**, sin motor gráfico (HTML5 Canvas + JS puro):

- **Tirachinas**: mueves el robot con el dedo abajo y su imán atrapa un meteorito; arrastras hacia atrás para apuntar y al soltar lo lanzas contra los demás. Los trozos rompen en cadena.
- **Municiones**: cada material hace algo distinto (atraviesa, explota, congela, prende o sale en perdigones), y el tamaño importa según la dificultad.
- **Tres dificultades**: Fácil (todo lo que choca se rompe), Normal (tus tiros rompen cualquier tamaño) y Difícil (uno pequeño desvía a uno grande, no lo rompe).
- **Puntos y combos**: cuantos más rompe un solo tiro, más vale cada uno. Hay un récord de puntos y otro de combo por ciudad y dificultad.
- El material roto se queda en el suelo; entre oleadas, el robot lo recoge solo.
- Si un meteorito grande llega al suelo, aplasta el material que hay debajo.
- Materiales: grava, hierro, níquel, hielo y gas. Algunos meteoritos llevan **vetas** de color que sueltan otro más: cobre, arcilla, diamantes, yodo o uranio, según la ciudad.
- **Taller**: una mesa de fusiones en la que juntas dos elementos y sale otro, que también reacciona.
  Se empieza con los materiales de la lluvia y hay 83 descubrimientos, sin pistas: piezas para el robot (en dorado) y
  edificios (en azul).
- **Ciudad**: barrios isométricos con calles curvas, máquinas, planta de atmósfera, vivienda, huerto y mural.
  Las manzanas están conectadas por sus calles: las máquinas iguales hacen cadenas, los generadores dan energía a casas, máquinas y parques, el humo
  espanta a la gente y lo verde lo limpia. Tres iguales se pueden fundir en una fábrica grande.
  Avanza un turno al acabar cada lluvia: produce, sube la atmósfera y llegan humanos.
  Lo que cae al suelo durante la lluvia avería o destruye edificios, que se reparan aquí.
- **Ciudad de piedra**: 24 misiones que enseñan el juego, con una primera lluvia guiada, un tutorial que señala paso a paso
  cómo hacer la primera casa y darle luz, y un final.
- **Ciudad del desierto**: arena, horno de vidrio, cúpulas que protegen, bloques de pisos, molinos y viento que arrastra el material.
- **Ciudad helada**: carbón, caldera, estufas que deshielan su manzana, invernaderos, una torre láser que ayuda en la lluvia y ventiscas en las que el viento arrastra al robot.
- **Ciudad de la costa**: sal, vivero de coral, muelles que ganan terreno al mar, barcos de pesca, un hospital, un faro y mareas que frenan al robot pero también los golpes.
- **Capital de las máquinas**: satélites que atraen a los demás, centinelas a los que convencer, casas para máquinas y humanos, un reactor y el monumento a la paz con el final del juego.
- **Volver atrás**: estaciones que mandan material a las demás ciudades, grandes obras que ayudan en todas y drones.
- **Servicios** (mercado, escuela, bomberos, plaza y hospital) y máquinas nuevas que se abren al crecer la población.
- **Regalos**: al terminar cada ciudad, los humanos pintan algo en el robot, y se queda.
- **Mejoras del robot**: cinco, que se abren al crecer la población y se pagan en el Taller.
- **Aspecto que cambia**: el mundo pasa de ruinas oxidadas a una ciudad limpia y verde según avanzas.
- **Logros**: 24, con hasta tres estrellas cada uno, en la portada. Las partidas de antes reciben los que ya se habían ganado.
- **El robot aprende en cada ciudad** (`js/robot.js`): la Pala, el Impulso, la Honda y el Cargador al terminarlas, y dos mejoras que se pagan con el producto de cada una. El Laboratorio deja probarlos antes, en una lluvia que no toca la partida.
- **Cada partida, su ciudad**: calles, río, lago o bosque y color de los árboles distintos en cada partida y en cada ciudad (`js/mapa.js`). Las partidas de antes conservan su mapa.
- **Diario y murales**: la ciudad recuerda lo que pasa (el mejor combo, quién llegó, qué se cayó) y los murales lo pintan.
- **Nombre, bandera y lema**: el juego propone tres según el paisaje y cómo juegas, y tú eliges. No se escribe nada.
- **Vecinos con nombre**, que viven en una casa y opinan de cómo está la ciudad.
- **Crea tu humano**: la primera persona que llega, y quien tú quieras después, con la cara, el pelo, el gorro, la ropa y el nombre que elijas. Sale así en la ciudad, en los murales y en la historia.
- **Postal y vídeo** para compartir: una imagen de 1080 × 1350 y unos diez segundos de las ruinas a hoy.
- **Enlace para visitar tu ciudad** (`js/enlace.js`): quien lo abre pasea por ella en el navegador, sin instalar nada.
- **La portada se llena de gente**: al principio solo está el robot, y según se pueblan tus ciudades salen tus propios vecinos, empezando por quien tú creaste.
- **Ajustes** (la rueda de la portada): música, efectos y vibración por separado, dificultad, cómo se juega, pasar la partida a otro sitio, datos de uso, empezar de cero y la versión.
- **Laboratorio** en los ajustes: deslizadores de atmósfera extra y de aspecto, mejoras del robot y el escudo original, para probar el
  riesgo principal del diseño. Cada partida guarda sus unidades por minuto.

## Cómo jugarlo

Abre `index.html` en el navegador (no necesita compilación). Para probarlo en el móvil,
sírvelo en tu red local:

```sh
npx serve .
# o
python3 -m http.server 8000
```

y abre la dirección desde el móvil. En el ordenador se juega con el ratón.

## Versión web instalable

El juego se puede instalar desde el navegador y funciona sin conexión. Hace falta servirlo por HTTPS.

```sh
node tools/empaquetar.js   # pone al día sw.js y crea dist/renacer-web.zip, la web que se sube al alojamiento
node tools/iconos.js       # solo si cambia el dibujo del icono (necesita Playwright)
node tools/dibujar.js      # solo si cambia un dibujo de la historia (necesita Playwright). Con nombres de escena, solo esas;
                           # con --hoja salida.png delante, las junta en una imagen para verlas
```

Hay que ejecutar `empaquetar.js` antes de cada versión: si no, quien ya lo tenga instalado seguirá con la anterior.

### Ponerlo en un alojamiento

Son archivos sueltos: no hacen falta base de datos, PHP ni Node. Sí hacen falta tres cosas: poder subir una carpeta, `https://` y una dirección
que no vaya a cambiar, porque los enlaces de las ciudades la llevan dentro.

1. Descomprime `dist/renacer-web.zip` en la carpeta pública (suele llamarse `public_html`): queda en `https://tudominio/renacer/`.
2. Pon esa dirección, acabada en `/`, en `R.SITE` (`js/enlace.js`) y ejecuta `node tools/empaquetar.js` otra vez. Así la app también ofrece el enlace y los
   chats enseñan la imagen del juego (`icons/vista.jpg`, que dibuja `tools/vista.js`).
3. Para actualizar, sube la carpeta nueva encima de la anterior.

La web no es igual que la app: se visitan todas las ciudades, pero solo se juega a la Ciudad de piedra, y no está el Laboratorio.

## App de Android

En `movil/` está la app, hecha con [Capacitor](https://capacitorjs.com): lleva dentro el mismo juego que la web.
Hace falta Node 22, Java 21 y el SDK de Android (plataforma 36).

```sh
cd movil && npm install
npm run preparar                              # empaqueta el juego y lo copia en la app
cd android && ./gradlew assembleRelease       # app/build/outputs/apk/release/app-release.apk
```

Compartir y guardar la postal y el vídeo lo hace `CompartirPlugin.java`, sin pedir permisos. Guardar en la galería funciona desde Android 10; en los anteriores se abre el menú de compartir.

Para cada versión nueva hay que subir `versionCode` en `movil/android/app/build.gradle`.

**La firma** no está en el repositorio. `movil/android/firma.properties` indica dónde está la clave:

```
archivo=/ruta/renacer.jks
alias=renacer
clave=...
```

Android solo acepta actualizar la app si va firmada con la misma clave, así que hay que guardarla y no compartirla.

### Métricas

La app puede contar cómo se juega con Firebase Analytics, solo si el jugador dice que sí. Sin configurar, ni pregunta ni envía nada. Para activarlas:

1. Crea un proyecto en [Firebase](https://console.firebase.google.com) con Google Analytics y añade una app de Android con el nombre `com.rochesto.renacer`.
2. Descarga `google-services.json`, ponlo en `movil/android/app/` y vuelve a compilar. Git lo ignora: guárdalo tú.
3. En Google Analytics, registra como dimensiones o métricas personalizadas los datos que quieras ver en los informes.

| Evento | Cuándo | Datos, además de `ciudad` |
|---|---|---|
| `tutorial_inicio` | Empieza la primera lluvia | |
| `tutorial_fin` | La primera casa tiene luz | `lluvias` |
| `lluvia_fin` | Acaba una lluvia | `dificultad`, `segundos`, `puntos`, `combo`, `lluvias`, `ayudas` (1 si se usa el Laboratorio) |
| `mision_hecha` | Se cumple una misión | `mision`, `numero`, `lluvias` |
| `ciudad_fin` | Se ve el final de una ciudad | `lluvias`, `humanos` |

Las partidas de prueba no cuentan. Si se añade un evento o un dato, hay que ponerlo también en la pantalla del permiso (`#datos` en `index.html`).

## Estructura

```
index.html      pantallas y carga de scripts
css/style.css   estilos de menús
js/pixel.js     azar con semilla y fuente 3x5
js/style.js     el aspecto: meteoritos, robot e imán, del óxido al mundo limpio
js/paisaje.js   el fondo de la lluvia: cielo, ciudad lejana y suelo
js/buildings.js dibujo de edificios, suelo de la ciudad y habitantes
js/machines.js  dibujo de las máquinas y del Taller, iconos de materiales, gestos y colores de los menús
js/ending.js    la escena del final de cada ciudad
js/fusion.js    la mesa de fusiones: el árbol de elementos, qué se ha descubierto y las piezas del robot
js/audio.js     efectos sintetizados con WebAudio
js/music.js     la música: un tema por ciudad, por capas
js/fx.js        efectos de romper y recoger (solo dibujo y sonido)
js/score.js     puntos, combos y récords de la lluvia
js/logros.js    los logros: qué piden, cuánto se lleva y las estrellas
js/rain.js      la fase de Lluvia (reglas, física, dibujo)
js/workshop.js  las recetas de las máquinas y las reglas de los gestos
js/plant.js     las máquinas de la ciudad: trabajo, niveles y mover edificios
js/blocks.js    las manzanas: qué color tiene cada edificio y cuánta gente atraen
js/net.js       las manzanas conectadas: cadenas, energía, manos, humo y fábricas grandes
js/mapa.js      el mapa de cada partida, a partir de un número. Cambiarlo cambia las ciudades ya empezadas
js/diario.js    lo que ha pasado en la ciudad y qué recuerdo pinta cada mural
js/cuento.js    la historia: textos, qué capítulo toca, y qué se mueve en cada dibujo
js/figura.js    cómo se dibuja a una persona en la historia; el primer humano lleva la cara de cada partida
js/vecinos.js   los vecinos dentro del juego, con el estilo del robot: paseando, en retratos, murales e iconos
historia/       los dibujos de la historia (los genera tools/dibujar.js)
tools/historia/ las escenas de la historia, en código: escenas.js, y piezas.js con lo que se repite
js/murales.js   los dibujos: murales y banderas
js/gente.js     los vecinos, su aspecto (el suyo o el elegido) y lo que opinan; el nombre, el lema y el carácter de la ciudad
js/postal.js    la postal, el vídeo y cómo se comparten
js/enlace.js    el enlace para visitar una ciudad y la dirección pública del juego
js/region.js    lo que une las ciudades: terreno, aleaciones, trenes, grandes obras y drones
js/migrate.js   convierte las partidas de versiones anteriores
js/guide.js     el tutorial guiado: oscurece la pantalla y señala lo que hay que tocar
js/city.js      la Ciudad: edificios, turnos, daño y vista isométrica
js/story.js     las misiones de cada ciudad
js/metricas.js  qué se cuenta de cómo se juega, y el permiso (solo en la app)
js/portada.js   título de la portada, iconos de sus botones y la gente que pasea por ella
js/main.js      pantallas, guardado, entrada y bucle
js/app.js       instalación, uso sin conexión y avisos de versión nueva
sw.js           guarda el juego en el dispositivo (lo genera tools/empaquetar.js)
manifest.webmanifest, icons/   nombre e iconos de la app
docs/GDD.md     documento de diseño
```
