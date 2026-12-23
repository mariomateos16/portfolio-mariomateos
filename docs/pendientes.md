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

- **Revisar los textos de UbriGest** (`src/data/projects.ts`: descripción, etiquetas, nota de
  "aplicación privada", descripción del vídeo y pies de las capturas). Los redactó Claude a
  partir del README de UbriGest; el vídeo y las capturas salen de su modo demostración
  ("Gimnasio Ejemplo", datos ficticios). Sin enlace al código: añadir `repoUrl` solo si el
  repositorio es público. Lo mismo en `portfolio-react`, que comparte el archivo.

- **Descripciones de las 12 habilidades (opcional)** (`src/data/skills.ts`, campo `description`).
  Una o dos frases por tecnología: aparecen en la ficha de la misión «Mis habilidades». Sin
  descripción, la ficha muestra solo icono, nombre, categoría y «Usada en». Las categorías y los
  colores de marca también están en ese archivo y se pueden cambiar.

## Erratas

«Apliaciones» y «Aplicacion» se corrigieron en el juego durante la auditoría
(`docs/decisiones-auditoria.md`). En `portfolio-react` siguen: no se ha tocado
(propuesta en `docs/auditoria/INFORME.md`).

## Publicación (auditoría de SEO: `docs/auditoria/INFORME.md`)

- **Dominio propio (`SITE_URL`):** cuando exista, definirlo en el panel del hosting o en
  `.env.production.local` (`SITE_URL=https://tudominio.es`, sin barra final). El build añade
  entonces `canonical`, `og:url`, `sitemap.xml` y la línea `Sitemap:` de `robots.txt`, y pasa
  la imagen social al dominio. Sin él, no hay canonical ni sitemap (el build lo avisa).
- **Imagen social (`og-image.jpg`):** es la del portafolio original y apunta a
  `mariomateosweb.netlify.app`. Si quieres una propia del juego (1200 × 630), hay que hacerla:
  no se ha inventado.
- **Vercel sin CSP:** si se publica en Vercel en vez de Netlify, van todas las cabeceras de
  seguridad menos la CSP (sus hashes cambian en cada build y `vercel.json` es fijo).
- **Slug `app-movil-fubtolistas`:** el proyecto se llama ya «Álbum de LaLiga», pero su URL y su
  clave en el progreso guardado conservan la errata. Cambiarlo exige una redirección
  (`/mision/proyectos/app-movil-fubtolistas` → nuevo slug) y migrar la clave en las partidas.
  Propuesta; no aplicada (cambiaría rutas y guardado, prohibido en la auditoría).

## Propuestas de la auditoría que cambiarían algo visible (no aplicadas)

- **Sacar GSAP del camino crítico** (46 KB gzip que piden casi todas las pantallas antes de
  pintar). Cargarlo después cambiaría el ritmo de las entradas animadas.
- **Fondos difuminados más ligeros** en menú y ajustes (hoy imágenes de 1600 px de unos 110 KB;
  con 800 px bastaría, pero el desenfoque podría verse algo distinto) y en `/cargar`
  (`preview-backdrop.webp` 100 KB + `preview-city.webp` 124 KB).
- **Pre-renderizar** `/rapido` y el `<head>` de cada misión: mejor LCP en móvil y SEO por ruta,
  a cambio de hidratar sin parpadeos (riesgo de alterar la entrada animada).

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

La tabla de arriba es del mapa plano (`main`). Con el mapa 3D tras la ronda 2, `/mapa` mide
(Lighthouse 12, build de producción con `vite preview`, mediana de 3; detalle y «antes» en
`docs/comparativa-mapa.md`):

| `/mapa` | Móvil | Escritorio | Acc. | CLS |
|---|---|---|---|---|
| Automática (móvil → ligera, escritorio → alta) | **74–75** (objetivo 70) | **96–98** (objetivo 90) | 100 | 0,004 / 0,001 |
| Alta forzada | 67 | 96 | 100 | 0,004 / 0,001 |

- **Móvil con calidad alta forzada se queda en 67.** El TBT (~1 s simulado) es MapLibre
  dibujando la ciudad completa. Solo pasa si se elige «Alta» a mano en un móvil.
- **El LCP de móvil (3,6 s simulado)** es la miniatura: se pinta enseguida, pero Lighthouse
  suma los ~350 KB que se piden antes (JS de la pantalla, fuentes, imagen) a la velocidad de un
  4G lento. Bajarlo más pasaría por pre-renderizar el HUD o por partir el chunk de GSAP.
- **fps medidos** (Chrome del equipo, GPU Intel UHD, desplazando y con zoom, mediana de 3):
  - escritorio: 97 en alta y 122 en ligera;
  - móvil emulado (390 px, CPU ×4): 72 en alta y 78 en ligera;
  - vista 3D en móvil: 60 en alta y 66 en ligera.
- **Pesos:** chunk de MapLibre 261 KB gzip (presupuesto 300), worker 141 KB gzip (archivo aparte),
  CSS 10 KB gzip; datos de la ciudad: 167 KB gzip en alta (con el paso elevado; presupuesto 400) y 79 KB en ligera (presupuesto 80); miniaturas 121 + 98 KB.
- **Servidor:** si se publica en un sitio que no comprima `application/json`, los datos pesarían
  ~1 MB. Netlify y Vercel sí lo comprimen.
- **Rótulos bajo el HUD:** en pantallas estrechas algún rótulo o chincheta puede quedar debajo
  de los contadores o del raíl. Se ven al mover el mapa.

## Mejoras opcionales

1. Pre-renderizado estático de `/rapido` y del `<head>` de cada misión (SEO y LCP móvil).
2. Ambiente sonoro corto y opcional en el mapa (desactivado por defecto), sintetizado o CC0.
3. Pistas en el mapa para el coleccionable que falte (p. ej. un destello tras completar
   las 4 principales).
4. Cambiar la calidad del mapa en caliente (ahora se aplica al volver a abrir el mapa):
   recrear el mapa conservando cámara, selección y ruta.
5. Pre-renderizar el HUD de `/mapa` en el HTML para bajar el LCP de móvil por debajo de 3 s.
6. Miniatura propia para la calidad ligera (sin árboles), para que el relevo no cambie nada.
