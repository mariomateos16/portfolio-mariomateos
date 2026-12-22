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
| 3 | Autovía con dos calzadas, mediana y marcas | Sí | Mediana y 6 líneas de carril desde zoom medio. |
| 4 | Paso elevado visiblemente por encima | Parcial | La autovía va por encima de las calles con sombra y cruza el agua por un puente, pero es plana (sin volumen). |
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

**Resultado:** 17 de 18 sí y 1 parcial (el paso elevado).

## Diferencias que se han dejado a propósito

- **Sin puntos de interés inventados.** La referencia llena el mapa de iconos (tiendas,
  restaurantes…). Aquí solo hay misiones, que salen de `src/data`: no se inventa contenido.
- **Cámara con 20° de inclinación** en la vista normal (la referencia es casi cenital). Así se
  ven los laterales a cualquier zoom. La vista 3D llega a 60° con giro.
- **Tono de los edificios:** más azul y saturado que en la referencia, para que la ciudad se
  distinga del fondo rosa y lila del resto del juego.
- **Nombres, iconos y paleta propios.** No se ha copiado ningún texto, icono ni logotipo de la
  referencia.

## Ronda 2: línea base (etiqueta `pre-ronda2-mapa`)

Build de producción servido con `vite preview`, 3 pasadas por medida y la mediana. La carga del
equipo varía mucho de un día a otro: comparar solo cifras del mismo día.

| `/mapa` | Lighthouse (pasadas) | Mediana | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|
| Móvil | 48 / 47 / 47 | **47** | 3,1 s | 5,0 s | 2,1 s | 0,011 |
| Escritorio | 74 / 73 / 74 | **74** | 0,76 s | 1,1 s | 0,52 s | 0,035 |

fps mientras se desplaza y se hace zoom: escritorio 1440 px 36 / 44 / 86 (mediana 44); móvil
emulado 390 px con CPU ×4: 61 / 62 / 63 (mediana 62).

| Autovía antes (vista normal) | Autovía antes (vista 3D) |
|---|---|
| ![Autovía antes, vista normal](comparativa/autovia-antes-2d.jpg) | ![Autovía antes, vista 3D](comparativa/autovia-antes-3d.jpg) |