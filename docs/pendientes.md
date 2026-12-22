# Pendientes

Lo que falta para dar el portafolio-juego por terminado. Nada de esto bloquea su uso: donde falta
un texto, la versión publicada muestra un texto neutro y la de desarrollo (`npm run dev`) muestra
una etiqueta rosa **TODO**.

## Contenido que tiene que escribir Mario

- **Recuerdos de los 6 coleccionables** (`src/game/collectibles.ts`, campo `memory`, hoy `null`).
  Se leen en Pausa → Coleccionables al encontrar cada cubo. Mientras falten, se muestra
  "Un recuerdo por escribir.". Cubos: menú, mapa, Sobre mí, Habilidades, Proyectos, Contacto.
- **Fechas de los certificados** de Udemy y OpenWebinars (`src/data/derived.ts`, línea del TODO):
  sin fecha, la trayectoria muestra "Certificado".

## Erratas heredadas (sin corregir a propósito)

El contenido de `src/data` no se reescribe sin permiso. Siguen como estaban en el original:
"Apliaciones", "Fubtolistas", "Un aplicación", "Aplicacion". Corregirlas es cambiar el texto en
`src/data/projects.ts`: el juego y el Modo rápido lo leen de ahí.

## Publicación

- **Dominio propio:** cuando exista, añadir en `index.html` `<link rel="canonical">` y `og:url`
  (hay un comentario TODO en el `<head>`). `og:image` sigue apuntando a la imagen publicada en
  `mariomateosweb.netlify.app`; conviene cambiarla a la URL nueva.
- **SEO:** al ser una SPA, los buscadores ven sobre todo el `<noscript>` y las metaetiquetas.
  El pre-renderizado de `/rapido` sería la mejora más útil (ver "Mejoras opcionales").

## Rendimiento medido (Lighthouse 12, build de producción, `main` con el mapa plano)

| Ruta | Móvil (rend./acc./BP/SEO) | Escritorio |
|---|---|---|
| `/` | 92 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `/mapa` | 91 / 100 / 100 / 100 | 99 / 100 / 100 / 100 |
| `/mision/proyectos` | 90 / 100 / 100 / 100 | 99 / 100 / 100 / 100 |
| `/rapido` | **70–75** / 99 / 100 / 100 | 99 / 99 / 100 / 100 |

- **`/rapido` en móvil no llega a 90.** El LCP (la foto del Hero, unos 3,6 s con CPU limitada ×4)
  espera a la cadena de JavaScript: chunk principal → chunk del Modo rápido → GSAP → Hero. Se probó
  a quitar la animación de entrada del Hero y no cambió nada, así que se deshizo para que el Modo
  rápido siga igual que el original. Soluciones posibles: pre-renderizar `/rapido` o precargar
  (`modulepreload`) sus chunks cuando se entra por esa URL.
- **Accesibilidad 99 en `/rapido`:** aviso `image-redundant-alt` en la marquesina de Habilidades,
  heredado del original (el logo repite el nombre que tiene al lado).

## Mapa 3D (rama `feat/mapa-3d`)

La tabla de arriba es del mapa plano (`main`). Con el mapa 3D, `/mapa` mide (Lighthouse 12,
build de producción servido con `vite preview`, tres pasadas seguidas sobre el build final):

| `/mapa` | Rendimiento | Acc. / BP / SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|
| Móvil | **48 / 48 / 55** (objetivo 85) | 100 / 100 / 100 | 3,0–3,3 s | 5,0 s | 0,85–2,0 s | 0,01 |
| Escritorio | **83 / 85 / 86** (objetivo 90) | 100 / 100 / 100 | 0,7 s | 1,0 s | 0,28–0,33 s | 0,035 |

Pasadas anteriores sobre un build casi idéntico dieron 56 en móvil y 95–97 en escritorio: los
resultados dependen mucho de la carga del equipo mientras se mide.

- **No se cumple el objetivo en móvil, y en escritorio solo a veces.** Casi todo el tiempo
  bloqueado (TBT) es el arranque de MapLibre: evaluar su código (~1 MB), compilar shaders y
  preparar la ciudad (3.076 edificios). Lighthouse lo multiplica por 4 en móvil. Ya se ha probado:
  carga diferida tras la miniatura, datos comprimibles (−85 % por la red) y sin MSAA. Opciones,
  a decidir por Mario:
  1. En móvil, empezar con el mapa plano y un botón "Ver en 3D" (el plano medía 91).
  2. Ciudad más ligera en móvil (sin árboles ni detalles de cubierta, menos edificios extruidos).
  3. Aceptar la cifra: el mapa se ve al instante (miniatura) y se mueve a más de 45 fps.
- **fps medidos** (Chrome del equipo, GPU Intel UHD, mientras se desplaza y se hace zoom):
  escritorio 1440 px > 60 fps en 2D y en 3D; móvil emulado 390 px con CPU ×4: 67–71 fps.
- **Pesos:** chunk de MapLibre 261 KB gzip (presupuesto 300), worker 141 KB gzip (archivo aparte),
  CSS 10 KB gzip; datos de la ciudad 147 KB gzip en total (presupuesto 400); miniaturas 120 + 97 KB.
- **Servidor:** si se publica en un sitio que no comprima `application/json`, los datos pesarían
  ~1 MB. Netlify y Vercel sí lo comprimen.
- **Rótulos bajo el HUD:** en pantallas estrechas algún rótulo o chincheta puede quedar debajo
  de los contadores o del raíl. Se ven al mover el mapa.

## Mejoras opcionales

1. Pre-renderizado estático de `/rapido` y del `<head>` de cada misión (SEO y LCP móvil).
2. Ambiente sonoro corto y opcional en el mapa (desactivado por defecto), sintetizado o CC0.
3. Pistas en el mapa para el coleccionable que falte (p. ej. un destello tras completar
   las 4 principales).
