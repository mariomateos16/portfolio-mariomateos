# Decisiones de la auditoría de SEO, rendimiento y estabilidad

Rama `feat/auditoria-seo-rendimiento` (etiqueta de partida `pre-auditoria`). Regla de la auditoría:
**nada cambia a la vista**; lo que exigiría un cambio visual se queda como propuesta en
`docs/pendientes.md`. Informe completo: `docs/auditoria/INFORME.md`.

## Punto de partida

- **Se parte de `feat/parques-naturales`** (ef1d159): es la rama más reciente y contiene el mapa 3D
  (rondas 1 y 2) y los parques. `feat/habilidades` es una rama aparte y no se toca; si se fusiona
  después, los cambios de esta auditoría no pisan sus archivos salvo `src/data/projects.ts`
  (una errata) y `src/styles/game.css` (solo se añaden clases al final).
- **portfolio-react no se modifica.** Se compiló a una carpeta temporal fuera del repositorio
  para medirlo y capturarlo; sus hallazgos van al informe como propuestas.

## SEO

- **El `<noscript>` se genera en el build desde `src/data`** (plugin `vite/seo.ts`), en lugar de
  pre-renderizar. Contiene en HTML real lo importante: nombre, puesto, resumen, proyectos con sus
  enlaces, habilidades, experiencia y contacto, y un enlace a `/rapido`. Motivos:
  - es gratis, no añade dependencias ni un navegador al build y no puede cambiar lo que se ve con
    JavaScript (el `<noscript>` no se pinta si JS está activo);
  - `src/data` sigue siendo la única fuente: si cambia un proyecto, cambia el `<noscript>`;
  - Google ejecuta JavaScript y ya ve cada pantalla con su título y descripción propios
    (`useDocumentMeta`); el `<noscript>` es para los rastreadores que no lo ejecutan y para las
    vistas previas.
  - El pre-renderizado (HTML estático por ruta) queda como propuesta: mejoraría el LCP móvil y el
    SEO de cada misión, pero exige hidratar sin parpadeos y es el cambio con más riesgo de
    alterar la entrada animada.
- **El Modo rápido (`/rapido`) es la versión rastreable**: es la ruta que se enlaza desde el
  `<noscript>`. El `sitemap.xml` lista `/`, `/rapido`, las 4 misiones y los 6 proyectos (las
  pantallas con contenido propio); no lista menús, ajustes, ranuras, prólogo, mapa ni el final.
- **Dominio por variable:** `SITE_URL` (en `.env.production.local` o en el panel del hosting).
  Con ella, el build añade `canonical`, `og:url`, `sitemap.xml`, la línea `Sitemap:` de
  `robots.txt` y pasa la imagen social al dominio. Sin ella, no se inventa nada: se avisa en el
  build y queda en `docs/pendientes.md`.
- **JSON-LD solo con datos reales** de `src/data`: `Person` (puesto, empresa actual, resumen,
  habilidades y redes), `WebSite` e `ItemList` de `CreativeWork` (los proyectos). **Sin teléfono**,
  aunque esté en `contact.ts`: en datos estructurados se indexa y se raspa con facilidad.
- **`useDocumentMeta`** ahora mantiene también `og:*`/`twitter:*` y, si existen, `canonical` y
  `og:url` al cambiar de pantalla. La 404 añade `noindex`.
- **Manifiesto** con `display: "browser"`: es una web, no una app instalable; `standalone`
  cambiaría cómo se ve al añadirla a la pantalla de inicio. Iconos 192/512 generados del mismo
  `favicon.svg` (comprobados a ojo: idénticos al logo).
- **`robots.txt` se genera en el build** (antes estaba en `public/`), para poder añadir el sitemap
  solo cuando haya dominio.
- **Erratas:** «Apliaciones» y «Aplicacion» se corrigen en el juego (el enunciado lo permite);
  «Fubtolistas» y «Un aplicación» ya no estaban en los textos. El slug
  `app-movil-fubtolistas` se deja: es URL y clave del progreso guardado; cambiarlo rompería
  enlaces y partidas (propuesta con redirección en `docs/pendientes.md`).
- **`_redirects` (Netlify):** las rutas reales responden 200 y el resto `index.html` con **404**
  (antes, todo 200): los buscadores no indexan URLs inventadas, y la SPA sigue mostrando su 404.

## Rendimiento

- **Precarga por ruta.** El script en línea que ya precargaba `/mapa` ahora, en cualquier otra
  ruta, precarga el chunk de su pantalla, su CSS y las fuentes latinas en cuanto llega el HTML
  (antes esperaban a que se ejecutara `index.js`). Las rutas se leen de `src/screens/screens.ts`
  al compilar; si no encuentra al menos 10, el build falla en vez de precargar mal.
- **En `/cargar` se precarga también su imagen LCP** (`preview-backdrop.webp`): con el chunk y
  las fuentes adelantados, en un 4G lento la imagen llegaba algo más tarde que antes (LCP 2,94 →
  3,1 s). Con la precarga queda igual que antes (medido alternando builds). Solo esa pantalla: en
  el resto, la imagen LCP ya llega a tiempo o no hay imagen.
- **El script va justo después de `<meta charset>`**: al ir al principio de `<head>` empujaba el
  charset más allá de los primeros 1024 bytes (Lighthouse, buenas prácticas 96 → 100).
- **Precargas de CSS con `crossorigin`**: el cargador de Vite pide las hojas con CORS y las
  precargas sin él se descartaban (aviso en consola y descarga doble). Afectaba ya a `/mapa`.
- **Se quita la precarga `modulepreload as=worker` del worker de MapLibre**: Chrome no la admite
  (aviso en consola) y no adelantaba nada.
- **No se aplica** (cambiaría lo que se ve o el ritmo de las transiciones): partir GSAP del camino
  crítico, imágenes de fondo más pequeñas en el menú/ajustes, pre-renderizado del HUD.

## Estabilidad

- **ErrorBoundary por pantalla** (se reinicia al cambiar de ruta) con «Reintentar» y «Menú
  principal»; si lo que falla es la carga de un chunk, Reintentar recarga la página. Estilos
  nuevos `.app-error*`, copiados de la 404 (mismo aspecto que una pantalla ya existente).
- **Errores globales** (`error`, `unhandledrejection`): aviso amable como máximo cada 30 s, sin
  ruido conocido (AbortError, ResizeObserver, `play()` interrumpido).
- **`vite:preloadError`** (web publicada de nuevo con chunks antiguos en caché): recarga una vez
  por minuto como mucho.
- **Guardado:** si el JSON no se puede leer, se guarda una copia en `mm-saves-v1-ilegible`, se
  empieza limpio y se avisa; si no se puede escribir (cuota llena, navegación privada estricta),
  se juega en memoria y se avisa una vez. No se toca la clave ni la migración v1/v2 → v3.
- **Sin service worker**: no lo había y no se añade (cachés viejas, más superficie de fallo).

## Seguridad

- **CSP solo en Netlify** (`dist/_headers`, generado en el build con el hash SHA-256 de cada
  script en línea). En Vercel van el resto de cabeceras pero no la CSP: `vercel.json` es estático
  y los hashes cambian en cada build. `style-src` necesita `'unsafe-inline'` (estilos en línea de
  React y de MapLibre); `worker-src blob:` y `connect-src data: blob:` para MapLibre.
- **Sin `Cross-Origin-Opener-Policy`.** Se probó `same-origin` y empeoraba `/mapa` en móvil:
  LCP de 2,49 s a 2,64–3,09 s y rendimiento de 83–87 a 77–79 (medido alternando builds, y
  quitando una cabecera cada vez: la CSP no influye, COOP sí). La web no abre ventanas que
  necesiten ese aislamiento (los enlaces externos ya llevan `noopener`), así que no compensa.
- **Contacto:** solo enlaces `mailto:`/`tel:`; no hay formularios, así que ninguna prueba envía nada.
- **Sin secretos** en el código ni en los 60 commits del historial (búsqueda de claves de API,
  tokens, claves privadas y archivos `.env`).

## Pruebas

- **Playwright con el Chrome instalado** (`channel: 'chrome'`, sin descargar navegadores) contra
  el build de producción (`vite preview`, con las mismas cabeceras que Netlify).
- **La prueba de fugas va sin traza de Playwright**: sus instantáneas del DOM retienen nodos y
  escuchas (con traza: +12 000 nodos y +95 000 escuchas que no eran del juego).
- **axe se inyecta con `bypassCSP`**: la CSP de producción bloquea, como debe, el script en línea
  de axe.
- **Regresión visual**: referencias capturadas del build anterior a la auditoría, con la hora
  fija y movimiento reducido para que el reloj y las animaciones no den diferencias falsas.
