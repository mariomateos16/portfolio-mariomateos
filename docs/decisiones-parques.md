# Parques que se integran en la ciudad: decisiones

Rama `feat/parques-naturales` (desde `feat/mapa-3d`, etiqueta `pre-parques`). Solo cambia el
generador de la ciudad (`scripts/city/`), sus datos (`src/map/data/`) y el estilo del mapa
(`src/map/style.ts`, `tokens.css`). Unidades de mundo: 1 u = 2 m.

## 1. Diagnóstico (fase 0)

Las referencias 08, 09 y 10 del encargo no están en `docs/referencias/` (allí solo hay de la 01 a
la 07). El diagnóstico sale del código y de las capturas «antes» de `docs/capturas-parques/antes/`,
que muestran los tres fallos descritos.

**Causa raíz** (`scripts/city/generate.ts`, versión `pre-parques`):

1. Los parques son rectángulos fijos (`SPECIALS`, `rect(...)`) que no saben nada de la cuadrícula de
   su barrio. Se calculan como `rectángulo ∩ tierra − avenidas` y se **restan** de todo lo demás.
2. Las manzanas de la cuadrícula se recortan con ese rectángulo (`tiles` incluye `specialsArea`).
   Lo que queda junto al parque son trozos de manzana con un borde que no es calle, y `place()`
   acepta edificios recortados hasta el 45 % de su huella. De ahí los edificios cortados en seco y
   pegados al verde.
3. Las calles de la cuadrícula y las de borde entre barrios se cortan contra el parque
   (`streetArea` y `boundaryArea` excluyen `specialsArea`). Mueren contra el césped en vez de
   rodearlo, y el parque no tiene calle ni acera alrededor.
4. Las avenidas **no** se cortan: se restan del parque. La diagonal del oeste parte el parque del
   suroeste en dos trozos, con una calle de la cuadrícula metida dentro.
5. Los senderos son curvas entre dos puntos al azar del rectángulo que lo contiene, recortadas
   contra el parque. Empiezan y acaban en el borde, donde no hay ninguna calle.
6. Los árboles se siembran en todo el polígono, sin margen, y algunos asoman por el borde. La
   densidad es uniforme y el césped es de un solo tono.

## 2. Línea base (fase 0)

`npm run city:check` sobre la ciudad `pre-parques` (margen de edificios 4 u, árboles a 2,5 u del
borde):

| Parque | Área | Trozos | Edificios dentro o pegados (alta / ligera) | Calles que lo cruzan | Árboles fuera del borde | Extremos de sendero sueltos |
|---|---|---|---|---|---|---|
| Parque Caché | 80 538 m² | 1 | 19 / 19 | — | 18 de 236 | 4 de 4 |
| Parque central (estanque) | 48 241 m² | 1 | 6 / 4 | — | 12 de 141 | 2 de 4 |
| Parque del suroeste (cubo) | 88 071 m² | 2 | 16 / 13 | avenida diagonal y una calle | 25 de 259 | 4 de 8 |

- Build y lint correctos. El proyecto no tiene tests automáticos: la verificación es
  `city:check`, `city -- --check` y las capturas.
- Ciudad ligera: 78,9 KB gzip. Árboles (calidad alta): 863.
- Lighthouse `/mapa` (build de producción servido en local, mediana de 3): **móvil 65 y escritorio
  95**. En este equipo ya no llegaban a los 74 y 96 del encargo antes del cambio, así que el
  criterio es no empeorar respecto a esta medida (±3 de ruido).

## 3. Herramientas añadidas

- `npm run city:check` (`scripts/city-check.mjs` + `scripts/city/check.ts`) comprueba:
  - determinismo (dos ejecuciones dan el mismo sha256), en la completa y en la ligera;
  - que los archivos versionados son los de la semilla;
  - las reglas de los parques, en las dos calidades;
  - el presupuesto: ligera ≤ 79 KB × 1,1 gzip y árboles ≤ 863 × 1,1.

  Sale con código 1 si algo falla.
- `node scripts/park-shots.mjs <carpeta>` fotografía los tres parques en tres zooms (general, medio y
  cercano inclinado) y en las dos calidades. La página de vistas previas acepta `?q=lite`.

## 4. Fases

| Fase | Commit | Qué cambia |
|---|---|---|
| 0 | `1ba10f0` | Diagnóstico, `city:check`, `park-shots.mjs`, capturas «antes». |
| 1 | `5edde70` | El parque pasa a ser una o varias **celdas de la cuadrícula** de su barrio (`selectPark`): las calles lo rodean, no lo cruzan, y no quedan restos de manzana pegados. Esquinas redondeadas (`roundCorners`). |
| 2 | `20fb184` | Bordillo claro (`park-curb`) y seto (`park-hedge`, desde zoom 15). Los edificios que dan al parque bajan de altura (×0,72, torres ≤ 46). |
| 3 | `5b9bf3e` | Interior natural: plaza central, 3–5 entradas desde las calles, senderos curvos, claros de césped de otro tono, arboledas con dos tonos y margen de 3,6 u, estanque orgánico. |
| 4 | `fb7332e` | Etiqueta «Parque Caché» recentrada en el parque; `city:check` comprueba que cada etiqueta cae dentro de su parque. |
| 5 | este | Vista previa regenerada, capturas «después», Lighthouse y documentación. |

Nota: la bajada de altura de los edificios «frente al parque» se implementó en el commit de la
fase 1 (es parte de `buildBlock`), aunque el mensaje de la fase 2 la menciona.

## 5. Decisiones por defecto

- **El resto de la ciudad no cambia.** La secuencia del RNG principal se consume exactamente igual
  que antes: las manzanas y los árboles de los parques antiguos se «reproducen» contra una salida
  de descarte (`scratchOut`). Todo lo nuevo de los parques y de sus manzanas vecinas usa un RNG
  aparte (`parkRng`, semilla `seed ^ 0x5eed9a4c`). Por eso el diff con `pre-parques` se queda en
  los alrededores de los tres parques.
- **Parque central = una manzana.** Su vecino oeste solo está dentro del barrio al 33 % y el paso
  entre ambos no llega al 60 % de suelo, así que unirlos dejaba una forma rota. Queda una manzana
  entera (17 894 m², antes 48 241 m² de rectángulo recortado), con estanque.
- **Parque del suroeste: solo el lado norte de la diagonal.** La avenida diagonal ya no lo parte;
  el parque es el bloque que contiene el coleccionable (cubo), que sigue en las mismas coordenadas
  y es alcanzable.
- **Parque Caché** conserva el helipuerto en su sitio (cabe con 13 u de margen).
- **Calidad ligera sin árboles**, como ya era antes (decisión existente del modo ligero). Bordillo,
  seto (desde `LITE_FULL_ZOOM`), claros, senderos y plaza sí se dibujan. Las reglas geométricas se
  comprueban igual en las dos calidades. La calidad se lee al abrir el mapa, así que cambiarla no
  provoca parpadeos.
- **Extremos de sendero**: un sendero cuenta como conectado si acaba a ≤ 2,5 u del borde del parque
  (cruza el bordillo de 1,5 u) y a ≤ 8 u de una calle.
- **Etiquetas**: deben caer dentro del parque, a ≤ 25 u de su centroide y a ≥ 20 u del borde. Solo
  hubo que mover «Parque Caché» (de 1470,205 a 1467,180).
- **Colores nuevos** solo en `tokens.css`: `--map-park-curb`, `--map-hedge`, `--map-lawn`,
  `--map-tree-2`. Capas de color fijo para no añadir programas de MapLibre.

## 6. Comprobaciones de no regresión

- **Rutas**: misma `findRoute` del juego desde el punto de inicio a cada misión, antes y después.
  Todas siguen yendo por calle. Longitudes idénticas salvo contacto (1316 → 1309 m) y cubo
  (1904 → 1903 m), por el cambio de calles junto a los parques.
- **Pines, coordenadas del mundo, HUD, guardado, modo rápido, sonidos y coleccionables**: sin
  cambios en el código. El cubo y el helipuerto siguen en sus coordenadas.
- **Peso**: ciudad ligera 80,0 KB gzip (+1,4 %; máximo 86,9). Árboles 703 (antes 863).
- **Lighthouse**: ver `docs/comparativa-parques.md`. Sin regresión medible.

## 7. Bancos y farolas en la plazoleta (ronda posterior)

- La plazoleta pasa de 4,5 a 6,5 u de radio (13 m) para que quepan; los árboles se apartan
  10 u de su centro (antes 8).
- **Bancos** (2,2 × 0,7 u, 0,9 m): en el borde interior de la plazoleta, mirando al centro, uno o
  dos por cada hueco entre senderos. Nunca a menos de 1,8 u de un sendero.
- **Farolas** (poste de 4,5 m y luz cálida encima): una en el césped junto a la boca de cada
  sendero; si dos senderos llegan juntos, comparten farola (nunca dos a menos de 4 u).
- Sin azar: salen de la forma de los senderos, así que no cambian ningún sorteo. Lo que sí cambia
  es el número de tiradas de árboles del primer parque (por la nueva distancia a la plazoleta), y
  eso curva un poco distinto los senderos de los otros dos. El grafo de calles y las rutas no
  cambian.
- Van en `buildings` con tipo propio (`bench`, `lamp`, `lamp-head`) y se dibujan en una capa
  `park-furniture` desde zoom 16, a altura real ×1,5 (sin el muro mínimo de los edificios). Reusan
  el programa de extrusión de los edificios (color por dato), así que no añaden programas de WebGL.
  Colores nuevos en `tokens.css`: `--map-bench`, `--map-lamp`, `--map-lamp-light`.
- La calidad ligera no los lleva (como los tejados y los árboles): su peso no cambia.
- `city:check` no los cuenta como edificios, pero comprueba que estén dentro del parque y que
  ninguna pieza pise un sendero. Resultado: Caché 4 bancos y 5 farolas; central 6 y 3;
  suroeste 4 y 3.
- `node scripts/park-shots.mjs <carpeta> --plazoleta` saca un primer plano (zoom 19,2, inclinado)
  de cada plazoleta: `docs/capturas-parques/despues/*-plazoleta.jpg`.

## 8. Pendiente

- Las referencias visuales 08–10 del encargo no estaban en el repositorio; si existen, conviene
  revisar las capturas «después» contra ellas.
- La rama no está fusionada: decide el usuario. `feat/habilidades` no incluye este trabajo.
