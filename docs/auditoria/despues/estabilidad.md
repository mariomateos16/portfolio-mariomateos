# Estabilidad: resultados de las pruebas (Playwright)

`npm run test:e2e` contra el build de producción servido con `vite preview` y las mismas cabeceras
que Netlify (`dist/_headers`). Chrome del equipo, Windows 10, GPU Intel UHD (WebGL por D3D11).
Tres proyectos: escritorio (1440 × 900, todas las pruebas), móvil (Pixel 7, las marcadas `@movil`)
y CPU lenta (×4, las marcadas `@cpu-lenta`).

| Build | Resultado |
|---|---|
| Antes (`pre-auditoria`) | **85 correctas · 17 fallos** |
| Después (esta rama) | **102 correctas · 0 fallos** (7,8 min) |

## Qué fallaba antes y qué se ha hecho

| Prueba | Antes | Después |
|---|---|---|
| Rutas en frío sin errores de consola (`/mapa` en los 3 proyectos) | Avisos de Chrome: precargas de CSS sin `crossorigin` (se descargaban dos veces) y `modulepreload as=worker` no válido | Precargas corregidas; consola limpia en las 13 rutas |
| Navegador sin WebGL · recorrido completo (escritorio y móvil) | Fallaban por los mismos avisos de consola en `/mapa` | Correctas |
| Título y descripción únicos con `og:title` al día | `og:title`/`og:description` no cambiaban al cambiar de pantalla | `useDocumentMeta` los mantiene |
| Sin conexión al cambiar de pantalla (escritorio y móvil) | Sin ErrorBoundary fuera del mapa: pantalla en blanco | Aviso «Algo ha fallado» con Reintentar (recarga) y Menú principal |
| Una pantalla que falla al pintarse | Pantalla en blanco | Aviso con vuelta al menú; «Tu partida guardada sigue intacta» |
| Error suelto o promesa rechazada | Nada visible | Un aviso amable, sin repetirse, y la pantalla sigue viva |
| Guardado con JSON corrupto (escritorio y móvil) / con otro formato | Empezaba limpio sin avisar y perdía el texto ilegible | Aviso, copia en `mm-saves-v1-ilegible` y partida limpia |
| Cuota de almacenamiento llena | Se jugaba, pero sin avisar de que no se guardaba | Aviso «No se puede guardar» una vez |
| Assets con caché larga | `vite preview` y Netlify sin `immutable` | `/assets/*` con `max-age=31536000, immutable` |

## Lo que ya iba bien (y sigue igual)

- Pérdida del contexto WebGL: pasa al mapa plano con aviso, sin pantalla en blanco.
- Ahorro de datos: «Automática» elige la calidad ligera.
- Girar, redimensionar y zoom del navegador al 200 %: el lienzo sigue al contenedor y el HUD queda
  a mano.
- Pestaña en segundo plano y vuelta: el mapa responde.
- Movimiento reducido: todo se ve y se usa.
- Partidas v1 y v2: se migran a v3 conservando el progreso.
- Almacenamiento bloqueado (navegación privada estricta): se juega en memoria.
- Atrás/adelante, recargar en cualquier ruta, enlaces directos con barra final, mayúsculas o
  parámetros, doble clic y teclas repetidas.
- Konami ×2 y 10 toques al logo: un solo coleccionable de cada.
- Sin service worker.

## Fugas (30 aperturas del mapa + 50 navegaciones)

Medido tras forzar la recogida de basura (CDP), sin la traza de Playwright (retiene nodos).

| Build | Memoria JS | Nodos DOM | Escuchas | Contextos WebGL vivos | AudioContext |
|---|---|---|---|---|---|
| Antes | 14,0 → 17,2 MB | 344 → 616 | 3 348 → 344 | 1 | 1 |
| Después | 14,1 → 16,4 MB | 355 → 666 | 3 351 → 1 572 | 1 | 1 |

Sin crecimiento sostenido: la segunda mitad de la serie no sigue subiendo. Las escuchas bajan o
suben según en qué pantalla cae la medida (el mapa 3D registra unas 3 000). Abrir y cerrar el
mapa añade unos 8 nodos por vuelta que el recolector no libera de inmediato; en 80 vueltas son
~300 nodos, sin efecto apreciable (propuesta de seguimiento en el informe).

## Respuesta a las pulsaciones (recorrido completo)

Partida nueva → 4 misiones → completado → 100 % (6 proyectos, coleccionables, Konami) → cargar
partida → Modo rápido → silenciar y activar sonido. Event Timing de Chrome:

| Proyecto | Interacciones > 16 ms | Peor respuesta | Peor procesado |
|---|---|---|---|
| Escritorio | 6 | **56 ms** | 19 ms |
| Móvil (Pixel 7) | 6 | **24 ms** | 13 ms |

Ninguna espera de más de 100 ms (objetivo del enunciado; INP «bueno» es ≤ 200 ms).

## Accesibilidad (axe-core, WCAG 2.1 A y AA)

Las 13 rutas, en escritorio y en móvil: **0 infracciones**. Uso solo con teclado (inicio →
ranuras → prólogo → mapa → misión) con el foco visible: correcto.
