# Auditoría de SEO, rendimiento y estabilidad — informe

Rama `feat/auditoria-seo-rendimiento` (desde `feat/parques-naturales`, etiqueta `pre-auditoria`).
23-12-2026. Decisiones: `docs/decisiones-auditoria.md`. Presupuesto: `docs/auditoria/presupuesto.md`.

## Resumen

- **Nada cambia a la vista.** 60 de 72 capturas son idénticas píxel a píxel; las otras 12 solo
  difieren en las dos erratas corregidas. El portafolio original no se ha tocado (5/5 idénticas).
- **Estabilidad:** de 17 pruebas fallidas a 0 (102/102). Ya no hay pantallas en blanco: cada
  pantalla tiene su ErrorBoundary con Reintentar y Menú principal, y hay avisos para guardados
  rotos y fallos sin capturar. Sin fugas de memoria, WebGL ni audio.
- **Lighthouse:** buenas prácticas 96 → 100 en todas las rutas; accesibilidad y SEO, 100;
  rendimiento igual o mejor en todas las rutas (`/mapa` sin empeorar: 82 móvil, 97 escritorio).
- **SEO:** `<noscript>` generado desde `src/data`, JSON-LD, Twitter Cards, manifiesto, 404 real,
  `robots.txt` y `sitemap.xml`. Lo que falta depende de tu dominio (`SITE_URL`).
- **Automatización:** `npm run audit:seo`, `audit:perf`, `test:e2e` y `test:visual`, más un flujo
  de GitHub Actions que falla en los pull requests si algo se sale del presupuesto.

## Hallazgos

Gravedad: alta, media o baja. Estado: corregido, propuesto (no aplicado; cambiaría algo visible o
de riesgo) o pendiente de ti (necesita un dato tuyo).

| # | Hallazgo | Gravedad | Estado |
|---|---|---|---|
| 1 | Fuera del mapa no había ErrorBoundary: un chunk que no carga (sin conexión, web publicada de nuevo) o un error al pintar dejaba la **pantalla en blanco** | alta | corregido |
| 2 | No había pruebas automáticas ni integración continua | alta | corregido |
| 3 | Errores y promesas rechazadas sin capturar: nada visible para el usuario | media | corregido |
| 4 | Guardado ilegible: se descartaba sin avisar ni guardar copia; cuota llena sin aviso | media | corregido |
| 5 | Precargas de CSS sin `crossorigin` en `/mapa`: Chrome las descartaba, descarga doble y avisos en consola | media | corregido |
| 6 | `<meta charset>` fuera de los primeros 1024 bytes por el script de precarga (BP 96) | media | corregido |
| 7 | El chunk de cada pantalla y las fuentes esperaban a que se ejecutara `index.js` | media | corregido (precarga por ruta) |
| 8 | Todas las URL respondían 200 (falsos 200 para buscadores); la 404 sin `noindex` | media | corregido |
| 9 | `og:title`/`og:description` fijos en todas las pantallas; Twitter Cards incompletas | media | corregido |
| 10 | Sin datos estructurados; el `<noscript>` no tenía el contenido importante | media | corregido |
| 11 | Sin cabeceras de seguridad (CSP, `nosniff`, `Referrer-Policy`…) | media | corregido (CSP solo en Netlify) |
| 12 | Archivos con hash sin caché larga (`immutable`) | media | corregido |
| 13 | Sin `canonical`, `og:url` ni `sitemap.xml` (falta el dominio propio) | media | pendiente de ti |
| 14 | GSAP (46 KB gzip) en el camino crítico de casi todas las pantallas | media | propuesto |
| 15 | `/mapa` en móvil: TBT de ~590 ms al montar el mapa 3D (tareas de 100–400 ms con CPU ×4) | media | propuesto |
| 16 | Pre-renderizado de `/rapido` y del `<head>` de cada misión | media | propuesto |
| 17 | Sin manifiesto ni iconos 192/512 | baja | corregido |
| 18 | Erratas «Apliaciones» y «Aplicacion» | baja | corregido |
| 19 | `modulepreload as=worker` no válido en Chrome (aviso, no hacía nada) | baja | corregido |
| 20 | CLS de 0,070 en el prólogo (móvil), por las fuentes tardías | baja | corregido (0,001) |
| 21 | Fondos difuminados de 1600 px (~110 KB) en menú y ajustes; 224 KB de imágenes en `/cargar` | baja | propuesto |
| 22 | Slug `app-movil-fubtolistas` con la errata (es URL y clave de guardado) | baja | propuesto |
| 23 | Imagen social propia del juego (hoy la del portafolio) | baja | pendiente de ti |
| 24 | Cada vuelta mapa ↔ misión deja ~8 nodos sin liberar al momento (~300 en 80 vueltas) | baja | propuesto (seguimiento) |

Probado y descartado: `Cross-Origin-Opener-Policy: same-origin` empeoraba el LCP móvil de `/mapa`
(2,49 → 2,64–3,09 s). No se usa (detalle en las decisiones).

## Lighthouse antes y después

Build de producción con `vite preview` y cabeceras de Netlify, Lighthouse 13.9.1, mediana de 3
pasadas. Móvil: 4G lento simulado y CPU ×4. Detalle: `antes/` y `despues/lighthouse-juego.md`.

| Ruta | Móvil antes → después | LCP móvil | Escritorio antes → después | BP |
|---|---|---|---|---|
| `/` | 99 → **100** | 1,74 → **0,77 s** | 100 → 100 | 96 → 100 |
| `/cargar` | 95 → 95 | 3,00 → 2,96 s | 100 → 100 | 96 → 100 |
| `/ajustes` | 93 → **97** | 3,11 → **2,66 s** | 100 → 100 | 96 → 100 |
| `/prologo` | 95 → **97** | 2,47 → 2,39 s | 100 → 100 | 96 → 100 |
| `/mapa` | 85 → 82 * | 2,49 → 2,50 s | 98 → 97 * | 96 → 100 |
| `/mision/sobre-mi` | 100 → 100 | 0,76 → 0,77 s | 100 → 100 | 96 → 100 |
| `/mision/habilidades` | 100 → 100 | 0,76 → 0,77 s | 100 → 100 | 96 → 100 |
| `/mision/proyectos` | 98 → 98 | 2,48 → 2,39 s | 100 → 100 | 96 → 100 |
| `/mision/proyectos/ubrigest` | 94 → **97** | 3,00 → **2,49 s** | 100 → 100 | 96 → 100 |
| `/mision/contacto` | 99 → **100** | 1,77 → **0,77 s** | 100 → 100 | 96 → 100 |
| `/completado` | 100 → 100 | 0,76 → 0,77 s | 100 → 100 | 96 → 100 |
| `/rapido` | 94 → **96** | 2,64 → 2,50 s | 99 → **100** | 96 → 100 |

\* `/mapa` es la ruta más ruidosa (±3 puntos entre pasadas del mismo build). Medido alternando
los dos builds 4 veces en la misma sesión: móvil 82 (antes) frente a 81,5 (después) de mediana,
y escritorio 96 frente a 96. Sin cambio real; dentro del presupuesto (≥ 74 y ≥ 96).

Accesibilidad y SEO: 100 en todas las rutas, antes y después. CLS ≤ 0,004 en todas.
La 404 no se mide con Lighthouse: ahora responde un HTTP 404 real y Lighthouse no audita páginas
de error (la cubren axe y las pruebas e2e).

**Core Web Vitals (objetivo):** LCP ≤ 2,5 s en todas las rutas de escritorio y en las móviles
salvo `/cargar` (2,96 s) y `/ajustes` (2,66 s), que dependen de imágenes de fondo grandes
(hallazgo 21, propuesto). INP: peor respuesta medida 56 ms (escritorio) y 24 ms (móvil).
CLS ≤ 0,004.

**Perfilado (CPU ×4, 4G lento):** en `/mapa`, el trabajo del hilo principal es el arranque de
MapLibre (~2,9 s de CPU simulada) y tareas de 100–400 ms al montar el mapa 3D, ya con la
miniatura pintada (no afecta al LCP). En `/rapido`, TBT de ~160 ms al preparar las animaciones.
Bajar cualquiera de los dos cambiaría el ritmo de las animaciones o del mapa: propuesto.

## Estabilidad

Detalle: `despues/estabilidad.md`.

- **Pruebas e2e:** antes 85 correctas y 17 fallos; después **102/102**.
- **Fugas** (30 aperturas del mapa + 50 navegaciones, tras recoger la basura): memoria
  14,1 → 16,4 MB, nodos +311, 1 contexto WebGL vivo, 1 AudioContext. Sin crecimiento sostenido.
- **WebGL perdido o ausente:** mapa plano con aviso. Ahorro de datos: calidad ligera.
- **Guardado:** JSON corrupto, formato desconocido, v1/v2, cuota llena y almacenamiento bloqueado.
  Nunca pantalla en blanco; se migra o se empieza limpio con aviso.
- **Navegación:** atrás/adelante, recarga en cada ruta, enlaces directos (también con `/` final,
  mayúsculas o parámetros), doble clic y teclas repetidas. Konami y 5 toques al logo dan un solo
  coleccionable.
- **Entorno:** pestaña en segundo plano, giro, redimensionado, zoom al 200 % y movimiento reducido.
  Sin conexión: aviso con Reintentar. Caché larga para assets. Sin service worker.
- **Accesibilidad:** axe-core (WCAG 2.1 AA) sin infracciones en las 13 rutas (escritorio y
  móvil); uso completo solo con teclado y con el foco visible.
- **Seguridad:** sin secretos en el código ni en los 60 commits del historial.

## Regresión visual

Detalle: `regresion-visual/resultado.md`. 72 capturas del juego (todas las rutas y estados, a
1440, 768 y 390 px) y 5 del original. Con tolerancia mínima, 72/72. Ni un píxel de tolerancia:
60 idénticas y 12 con diferencias. Todas caen sobre «Aplicaciones» (certificado de DAW) y la
tilde de «Aplicación» (proyecto Pokémon) en Sobre mí, Mis proyectos, el detalle del proyecto y el
Modo rápido. Original: 5/5 idénticas.

## Propuestas para portfolio-react (no modificado)

Medido: móvil 93 (LCP 2,81 s, TBT 152 ms), escritorio 100; accesibilidad, BP y SEO 100.

| Hallazgo | Gravedad | Arreglo propuesto |
|---|---|---|
| Sin JavaScript la página sale vacía (`<div id="root">` sin contenido): el texto importante no está en el HTML | media | Un `<noscript>` generado desde `src/data` como en el juego (o pre-renderizar la página) |
| Sin cabeceras de seguridad ni caché larga para `/assets` (Netlify sirve todo con `max-age=0`) | media | `public/_headers` con `nosniff`, `Referrer-Policy`, `X-Frame-Options`, CSP con el hash de su script en línea y `immutable` en `/assets/*`; `headers` equivalentes en `vercel.json` |
| Sin datos estructurados | media | JSON-LD `Person` + `WebSite` + proyectos, desde `src/data` |
| Sin `sitemap.xml` ni línea `Sitemap:` en `robots.txt` | baja | Generarlo en el build con la URL canónica |
| El `<title>` empieza con un espacio (« Portafolio \| Mario Mateos WEB») | baja | Quitar el espacio en `index.html` |
| Erratas «Apliaciones» (`certificates.ts`) y «Aplicacion» (`projects.ts`) | baja | Corregirlas (2 palabras); se verían cambiadas |
| Sin manifiesto ni iconos 192/512 | baja | `site.webmanifest` con los iconos del favicon |
| LCP móvil 2,81 s | baja | Precargar la imagen del Hero y las fuentes latinas en el `<head>` |
| Sin pruebas ni CI | baja | Reutilizar `scripts/audit/` y el flujo de Actions del juego |

## Pendiente de ti

1. **Dominio propio:** define `SITE_URL` en Netlify (Site settings → Environment variables) o en
   `.env.production.local`. Con eso salen `canonical`, `og:url`, `sitemap.xml` y la línea
   `Sitemap:` en `robots.txt`. Comprobado con un dominio de prueba.
2. **Imagen social del juego** (1200 × 630), si quieres una propia: hoy se usa la del portafolio,
   publicada en `mariomateosweb.netlify.app`.
3. **Dónde publicar:** en Netlify van todas las cabeceras, CSP incluida; en Vercel, todas menos
   la CSP.
4. **Fusionar en `main`:** sigue siendo decisión tuya. `feat/habilidades` ya está fusionada en
   esta rama (a petición tuya, después de la auditoría; detalle en
   `regresion-visual/resultado.md`).
5. Lo que ya estaba pendiente (recuerdos de los coleccionables, fechas de los certificados,
   revisar los textos de UbriGest): `docs/pendientes.md`.

## Tres mejoras opcionales

1. **Pre-renderizar `/rapido` y el `<head>` de cada misión** en el build: HTML completo para los
   buscadores y LCP móvil por debajo de 2 s, con una prueba visual que vigile la hidratación.
2. **Sacar GSAP del camino crítico** de las pantallas que no lo usan al primer pintado, comprobando
   con la regresión visual que el ritmo de las entradas no cambia.
3. **Regresión visual en CI** con referencias propias de Linux (las actuales son de Windows y su
   suavizado de texto no coincide), para que cada pull request compruebe también el aspecto.

## Cómo repetirlo

```
npm run build
npm run test:e2e        # estabilidad, fugas, accesibilidad (arranca vite preview en el 4173)
npm run test:visual     # regresión visual (VISUAL_ESTRICTO=1: ni un píxel)
npm run audit:seo       # SEO técnico → docs/auditoria/seo.md  (--externos: enlaces externos)
npm run audit:perf      # Lighthouse con presupuesto
```
