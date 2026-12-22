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

## Rendimiento medido (Lighthouse 12, build de producción)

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

## Mejoras opcionales

1. Pre-renderizado estático de `/rapido` y del `<head>` de cada misión (SEO y LCP móvil).
2. Ambiente sonoro corto y opcional en el mapa (desactivado por defecto), sintetizado o CC0.
3. Pistas en el mapa para el coleccionable que falte (p. ej. un destello tras completar
   las 4 principales).
