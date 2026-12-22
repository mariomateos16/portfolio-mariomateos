# Referencia del mapa: lo que se observa

Capturas en `docs/referencias/05`, `06` y `07`. Solo se estudian para imitar el estilo y la
interacción. No se copia ningún nombre, texto, icono, trazado ni imagen. Las capturas no se
incrustan en la web.

## Cámara y luz

- **Cámara casi cenital** con una inclinación muy leve. Los techos ocupan casi toda la huella y
  los laterales son franjas finas.
- **Caras visibles:** el borde **norte** del techo es más claro (`#93aed1`) y las caras **sur y
  este** más oscuras (`#768eaa`). Es el aspecto de un edificio iluminado desde el norte o
  noroeste, visto desde el sur con algo de inclinación.
- **Tejados a dos aguas** en las casas (07): mitad clara y mitad oscura según la luz del noroeste.
- **Sombras:** muy sutiles o inexistentes. El volumen lo dan el contraste techo/lateral y el borde
  claro.
- **Conclusión para la implementación:** inclinación por defecto de unos 25–30°, luz `anchor:
  'map'` desde el noroeste (azimut unos 315°, altura polar unos 40°), lateral oscurecido con
  `fill-extrusion-vertical-gradient` y alturas algo exageradas para que se lean.

## Escalas (vista media, 06)

- Calle normal: unos 30–40 px a pantalla completa (~10–14 m). La manzana es 5–8 veces el ancho
  de la calle.
- Autovía: unas 3 veces una calle, con 2 calzadas, mediana central gris azulada, carriles marcados
  con líneas crema y borde claro.
- Las manzanas tienen un tono más oscuro que las calles: **la calle es lo más claro del mapa**
  junto con la autovía.
- **Edificios:** huellas variadas (rectángulos, L, bloques con patio). Las casas son pequeñas y
  giradas siguiendo la calle; los centros comerciales son huellas enormes con aparcamiento.

## Composición (vista general, 05)

- Costa irregular con península, canales y muelles con barcos.
- Agua en degradado: turquesa junto a la orilla y azul profundo mar adentro.
- Parque verde con helipuerto (círculo con "H").
- Autovía curva con mediana; avenidas diagonales; cuadrículas con orientaciones distintas.
- Densidad: mucho edificio pequeño y mediano, pocas huellas grandes.

## Pines y rótulos

- **Pines de servicio:** rectángulo redondeado o gota blanca (o de color pastel) con icono oscuro
  y contorno fino oscuro; unos 22–28 px.
- **Pin de misión:** rosa, mayor, con contorno oscuro y punta hacia abajo.
- **Seleccionado:** anillo de 4 arcos (blanco o turquesa) alrededor y **distancia en metros**
  debajo en blanco condensado con contorno oscuro ("5 m").
- **Jugador:** círculo oscuro con flecha blanca y anillo discontinuo blanco.
- **Destino:** círculo azul translúcido grande, con círculo interior más intenso y flecha.
- **Ruta:** línea cian sobre las calles, de unos 5 px, con extremos redondeados.
- **Tooltip:** panel oscuro translúcido sin borde, título en mayúsculas condensadas, descripción
  en 3 líneas y filas de datos "CLAVE ··· VALOR" separadas por una línea fina.
- **Rótulos de lugares:** no hay en estas vistas. Mis barrios irán como rótulos HTML discretos.

## HUD

- **Barra superior oscura:** reloj a la izquierda; pestañas en mayúsculas condensadas con la
  activa en rosa; indicaciones de botón a los lados.
- **Raíl izquierdo vertical oscuro** con iconos de categoría, una franja de color a la izquierda
  del icono activo y rombos amarillos de "novedad".
- **Contadores arriba a la derecha** con icono circular.
- **Indicaciones abajo a la derecha:** texto en mayúsculas alineado a la derecha y el botón
  dibujado a su derecha.

## Animaciones deducidas (las capturas son estáticas)

- Anillo de selección: pulso o giro suave de unos 1,2 s.
- Círculo de destino: pulso lento de 1,5–2 s.
- Ruta: dibujo progresivo de unos 0,6 s.
- Cambio de zoom: suave, con inercia (≈ 0,3–0,6 s).

## Requisitos visuales medibles (lista de aceptación)

1. Los edificios tienen volumen: techo y lateral con colores distintos (lateral más oscuro).
2. Hay al menos 7 tipos de edificio distinguibles por huella, altura y color.
3. La autovía tiene dos calzadas, mediana central y marcas de carril.
4. Hay al menos un paso elevado (autovía sobre calle) visiblemente por encima.
5. Hay jerarquía de vías: autovía > avenida > calle > servicio, distinguibles por ancho.
6. Las calles son más claras que las manzanas.
7. La costa es irregular, con península, bahía e isla.
8. El agua forma un degradado de turquesa (orilla) a azul profundo.
9. Hay muelles o pantalanes con barcos.
10. Hay parques con senderos y árboles, un helipuerto, un estadio, un centro comercial con
    aparcamiento y una playa.
11. Las cuadrículas de calles tienen al menos 3 orientaciones distintas.
12. Los pines son blancos con icono; el de misión principal es rosa y mayor.
13. El pin seleccionado tiene anillo y la distancia en metros debajo.
14. Hay un círculo azul translúcido de destino con círculo interior.
15. Hay una ruta cian que sigue las calles.
16. El tooltip es oscuro translúcido, con título en mayúsculas y filas de datos.
17. El HUD tiene pestañas arriba, raíl de filtros a la izquierda, contadores a la derecha e
    indicaciones abajo a la derecha.
18. El marcador del jugador es un círculo oscuro con flecha y anillo discontinuo.
