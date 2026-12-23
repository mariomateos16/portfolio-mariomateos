# Mapa 3D frente a las referencias

Capturas del mapa a 1152×648, el tamaño de las referencias, con encuadres equivalentes. Se tomaron
con `npm run dev`, Chrome y la GPU del equipo; el jugador se colocó junto a la misión de cada
encuadre. Las referencias (`docs/referencias/05–07`) son solo material de consulta.

## Vista general

| Referencia 05 | Este mapa |
|---|---|
| ![Referencia: vista general](referencias/05-mapa-vista-general.png) | ![Mapa: vista general](comparativa/05-vista-general.jpg) |

Toda la ciudad a la vez: autovía curva con enlaces, cuadrículas con siete orientaciones, centro
de torres, polígono industrial, puerto con buques y grúas, estadio, parques y costa con bahía.

## Zoom medio con tooltip

| Referencia 06 | Este mapa |
|---|---|
| ![Referencia: zoom medio](referencias/06-mapa-zoom-medio.png) | ![Mapa: zoom medio](comparativa/06-zoom-medio.jpg) |

Chincheta principal seleccionada (anillo discontinuo y distancia), tarjeta con título en
mayúsculas, descripción y filas, y la autovía con mediana pasando por el encuadre.

## Zoom cercano con destino y ruta

| Referencia 07 | Este mapa |
|---|---|
| ![Referencia: zoom cercano](referencias/07-mapa-zoom-cercano.png) | ![Mapa: zoom cercano](comparativa/07-zoom-cercano.jpg) |

Círculo azul de destino con núcleo, ruta cian por las calles desde el jugador y edificios con
techo y lateral distintos.

## Extra: vista 3D (tecla V)

![Mapa: vista 3D](comparativa/08-vista-3d.jpg)

## Requisitos de `docs/referencia-mapa.md`

| # | Requisito | ¿Se cumple? | Notas |
|---|---|---|---|
| 1 | Edificios con volumen, techo y lateral distintos | Sí | `fill-extrusion` con luz del noroeste; el lateral sale más oscuro. |
| 2 | ≥ 7 tipos de edificio | Sí | Casa, esquina en L, bloque, comercio, torre, podio, nave (3 variantes) y emblemático, más contenedores, barcos y grúas. |
| 3 | Autovía con dos calzadas, mediana y marcas | Sí | Mediana con pretil y marcas viales (bordes y carriles discontinuos) como polígonos sobre el asfalto, desde zoom medio. |
| 4 | Paso elevado visiblemente por encima | Sí (ronda 2) | Tablero extruido a 9 m con laterales oscuros y asfalto más claro, pretiles, pilares cada 68 m, rampas que bajan a la avenida y sombra en el suelo. |
| 5 | Jerarquía de vías por ancho | Sí | Autovía 16 u, avenida 9,2 u, calle 6 u y servicio más estrecha, con ancho real según el zoom. |
| 6 | Calles más claras que las manzanas | Sí | `--map-street` `#d0d3dc` frente a `--map-ground` `#aab3bd`. |
| 7 | Costa irregular con península, bahía e isla | Sí | Bahía Píxel al este, península al sureste e isla al sur. |
| 8 | Agua de turquesa a azul profundo | Sí | Tres bandas con brillo en la orilla; escalonado, no un degradado continuo. |
| 9 | Muelles o pantalanes con barcos | Sí | Marina norte, pantalanes de la bahía y muelles del puerto con buques. |
| 10 | Parques con senderos y árboles, helipuerto, estadio, centro comercial con aparcamiento, playa | Sí | Helipuerto en Parque Caché, playa en el sur (Playa Localhost). |
| 11 | ≥ 3 orientaciones de cuadrícula | Sí | Siete barrios con ángulos de −28° a 35°. |
| 12 | Pines blancos con icono; principal rosa y mayor | Sí | Completadas, en gris con marca. |
| 13 | Pin seleccionado con anillo y distancia en metros | Sí | Anillo discontinuo girando (parado con movimiento reducido). |
| 14 | Círculo azul translúcido de destino con círculo interior | Sí | Con pulso de opacidad. |
| 15 | Ruta cian que sigue las calles | Sí | Dijkstra sobre el grafo de calles, dibujada en 0,6 s; si no hay ruta, recta discontinua. |
| 16 | Tooltip oscuro translúcido, título en mayúsculas y filas | Sí | Filas ESTADO, LUGAR, TECNOLOGÍAS (si existen), RECOMPENSA y RUTA. |
| 17 | HUD: pestañas, raíl, contadores, indicaciones | Sí | MAPA · INFORME · PROGRESO; los contadores son de progreso, no de dinero. |
| 18 | Jugador: círculo oscuro con flecha y anillo discontinuo | Sí | La flecha apunta al destino o a la misión seleccionada. |

**Resultado:** 18 de 18 (el paso elevado era parcial hasta la ronda 2).

## Diferencias que se han dejado a propósito

- **Sin puntos de interés inventados.** La referencia llena el mapa de iconos (tiendas,
  restaurantes…). Aquí solo hay misiones, que salen de `src/data`: no se inventa contenido.
- **Cámara con 20° de inclinación** en la vista normal (la referencia es casi cenital). Así se
  ven los laterales a cualquier zoom. La vista 3D llega a 60° con giro.
- **Tono de los edificios:** más azul y saturado que en la referencia, para que la ciudad se
  distinga del fondo rosa y lila del resto del juego.
- **Nombres, iconos y paleta propios.** No se ha copiado ningún texto, icono ni logotipo de la
  referencia.

## Ronda 2: resultado

Build de producción servido con `vite preview`, 3 pasadas por medida y la mediana. Para comparar
en igualdad de condiciones, el «antes» se volvió a medir la misma tarde que el «después»
(build de la etiqueta `pre-ronda2-mapa` en un worktree aparte). La calidad se fuerza con
`?calidad=alta` o `?calidad=ligera`; en «Automática» un móvil recibe la ligera y un escritorio,
la alta.

### Lighthouse de `/mapa`

| | Móvil | FCP | LCP | TBT | CLS | Escritorio | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|---|
| Antes | 55 / 55 / 55 → **55** | 3,1 s | 4,9 s | 0,91 s | 0,011 | 95 / 94 / 93 → **94** | 0,98 s | 0,17 s | 0,035 |
| Después, alta | 66 / 67 / 67 → **67** | 1,9 s | 3,6 s | 0,98 s | 0,004 | 96 / 96 / 95 → **96** | 0,73 s | 0,15 s | 0,001 |
| Después, ligera | 73 / 74 / 74 → **74** | 1,9 s | 3,6 s | 0,60 s | 0,004 | 96 / 97 / 99 → **97** | 0,73 s | 0,15 s | 0,001 |

Accesibilidad 100 en todas. Objetivos del brief: móvil ≥ 70 (lo que ve un móvil, la ligera: 74)
y escritorio ≥ 90 (lo que ve un escritorio, la alta: 96). En móvil con calidad alta forzada
se queda en 67: ahí casi todo el TBT es MapLibre dibujando más geometría.

### fps mientras se desplaza y se hace zoom (mediana de 3)

Escritorio 1440 px; móvil emulado 390 px a ×3 con CPU ×4. GPU Intel UHD del equipo.

| | Escritorio | Móvil | Escritorio, vista 3D | Móvil, vista 3D |
|---|---|---|---|---|
| Antes | 89 | 61 | 93 | 59 |
| Después, alta | 97 | 72 | 92 | 60 |
| Después, ligera | 122 | 78 | 99 | 66 |

### Qué funcionó y qué no

Cada cambio se midió por separado (móvil / escritorio):

| Cambio | Resultado |
|---|---|
| Punto de partida tras las fases 2–4 (chinchetas sobre la miniatura, ciudad ligera, paso elevado) | 52 / 87 |
| Precargas solo en `/mapa`: miniatura, pantalla del mapa, fuentes y, después, MapLibre y su worker | 57 / 88 ✔ |
| Menos programas de WebGL al arrancar (13 → 10 en alta, 8 en ligera) | 66 / 94 ✔ |
| Pantalla inicial sin fallback de Suspense (React 19 retenía ~300 ms el contenido) | 75 / 98 ✔ |
| MapLibre tras rAF + `requestIdleCallback` (sin esperar a `load`) | sin cambio |
| `pixelRatio` 1 en la ligera | 57 → 57; se ve borroso: descartado |
| Miniatura más ligera (960 px, 62 KB en vez de 122 KB) | LCP 4,97 → 4,82 s; descartado |
| Precarga del chunk 3D desde el principio | 57 frente a 53 entonces; luego se movió detrás de `load` |

### Autovía antes y después

| | Vista normal (2.5D) | Vista 3D (tecla V) |
|---|---|---|
| Antes | ![Autovía antes, vista normal](comparativa/autovia-antes-2d.jpg) | ![Autovía antes, vista 3D](comparativa/autovia-antes-3d.jpg) |
| Después | ![Autovía después, vista normal](comparativa/autovia-despues-2d.jpg) | ![Autovía después, vista 3D](comparativa/autovia-despues-3d.jpg) |
| Después, de cerca (enlace con la avenida) | ![Rampa y tablero, vista normal](comparativa/autovia-despues-detalle-2d.jpg) | ![Pilares, tablero y rampa, vista 3D](comparativa/autovia-despues-detalle-3d.jpg) |

## Ronda 2: línea base (etiqueta `pre-ronda2-mapa`, medida al empezar)

Primera medida de la ronda, con el equipo más cargado: sirve de referencia, pero la tabla de
arriba compara cifras del mismo momento.

| `/mapa` | Lighthouse (pasadas) | Mediana | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|
| Móvil | 48 / 47 / 47 | **47** | 3,1 s | 5,0 s | 2,1 s | 0,011 |
| Escritorio | 74 / 73 / 74 | **74** | 0,76 s | 1,1 s | 0,52 s | 0,035 |

fps mientras se desplaza y se hace zoom: escritorio 1440 px 36 / 44 / 86 (mediana 44); móvil
emulado 390 px con CPU ×4: 61 / 62 / 63 (mediana 62).