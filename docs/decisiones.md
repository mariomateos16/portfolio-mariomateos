# portafolio-juego — decisiones de diseño

Proyecto hermano de `portfolio-react` (que queda intacto como plan B). Aquí el portafolio se
recorre como un juego: menú, ranuras de partida, prólogo, mapa con misiones y final.
Las decisiones del rediseño anterior (que siguen aplicando al **Modo rápido**) están en
[decisiones-rediseno.md](decisiones-rediseno.md).

## 1. Estudio de las referencias (`docs/referencias/`)

| Captura | Qué se toma (mecánica / estilo) | Qué NO se toma |
|---|---|---|
| 01 menú principal | Columna oscura a la izquierda (~28 % del ancho) con logo arriba; opciones con icono de línea; la activa es una barra blanca que se desvanece hacia la derecha con texto oscuro; resto de pantalla con imagen muy desenfocada; indicaciones de botones abajo a la derecha en mayúsculas condensadas | Logo "VI", textos, iconos, imagen de fondo |
| 02 submenú JUEGO | Título en mayúsculas condensadas arriba a la izquierda; lista con líneas finas separadoras; misma barra de selección | Textos ajenos ("Guardar partida" se sustituye: el guardado es automático) |
| 03 ranuras | Fondo degradado magenta → violeta con siluetas; migas "JUEGO / GUARDAR" condensadas; lista de ranuras con fecha y hora a la derecha y "Ranura vacía"; paginación; panel derecho de vista previa (título con %, imagen, texto); indicaciones abajo | Fotos, palmeras y textos de la captura (las siluetas son un skyline y cubos propios) |
| 04 misiones | Mapa plano pastel (manzanas lavanda, calles blancas, parques verdes, agua azul); tarjeta azul marino con borde superior rosa, cuadrado rosa con inicial, título condensado en mayúsculas, línea de recompensa con icono rosa, descripción, etiqueta "NUEVA MISIÓN", lugar con icono; chincheta oscura con icono y anillo, distancia debajo | Textos, nombres, personajes e iconos de la captura (obra de otra persona) |

## 2. Flujo y rutas

```
/ (arranque)
 ├─ [primera vez en la sesión] "Pulsa para empezar" → intro del logo (SplashIntro) ─┐
 └─ [ya vista o movimiento reducido] ──────────────────────────────────────────────┤
    MANUAL DEL JUEGO (una vez por sesión; textos en site.manual) ←─────────────────┘
    "Un juego para conocerme": qué cuenta cada misión principal y cómo se juega
     ├─ Jugar ─────────────→ MENÚ "JUEGO"
     └─ ¿Con prisa? ───────→ /rapido
MENÚ: Continuar* · Cargar partida · Nueva partida · Ajustes · Modo rápido     (*solo si hay partida)
 ├─ Continuar ─────────────→ /mapa (última partida usada)
 ├─ Cargar partida ────────→ /cargar               ranura ocupada → /mapa · vacía → nueva → /prologo
 ├─ Nueva partida ─────────→ /cargar?modo=nueva    ocupada → confirmar → /prologo
 ├─ Ajustes ───────────────→ /ajustes
 └─ Modo rápido ───────────→ /rapido (portafolio completo, sin juego)
/prologo → "Entrar a la ciudad" → /mapa
/mapa → chincheta → /mision/sobre-mi | habilidades | proyectos | contacto
        /mision/proyectos/:slug (misión secundaria = detalle de un proyecto)
/mapa (4 principales hechas) → /completado → seguir explorando → … 100 % → /completado (trofeo + créditos)
```

Rutas + store en lugar de una máquina de estados formal: cada pantalla es una ruta y el store
sabe qué partida está activa. Un enlace directo (`/mision/proyectos`, `/mapa`…) sin partida
crea una **sesión de invitado** (en memoria, no ocupa ranura) y muestra el contenido.

## 3. Wireframes (texto)

**Menú principal** (escritorio)
```
┌──────────────┬───────────────────────────────────────────┐
│ [cubo] MARIO │                                           │
│      MATEOS  │      foto + capturas desenfocadas         │
│ JUEGO        │      (parallax mínimo con el ratón)       │
│ ▸ Continuar  │                                           │
│ ███Cargar▓▒░ │                                           │
│   Nueva      │                                           │
│   Ajustes    │                                           │
│   Modo rápido│               ↑↓ MOVER  ENTER SELECCIONAR │
└──────────────┴───────────────────────────────────────────┘
```
Móvil: el panel ocupa toda la pantalla; las indicaciones pasan a botones táctiles.

**Ranuras** (`/cargar`)
```
JUEGO /
CARGAR PARTIDA
┌──────────────────────────────┐  PARTIDA 1 (38 %)
│ Partida 1 (38 %)  22/12 20:51│  ┌──────────────────┐
│ Ranura vacía                 │  │  imagen          │
│ Ranura vacía                 │  └──────────────────┘
│ …                            │  Misiones 2/4 · Secundarias 1/6 …
└──────────────────────────────┘  Última visita: Mis proyectos
5 ranuras            SUPR BORRAR  ENTER CARGAR  ESC ATRÁS
```

**Mapa**
```
[███████░░░ 38 %] Misiones 2/4 · Secundarias 1/6 · Coleccionables 1/6   [🔊][Lista][⏸][Modo rápido]
                 ┌ ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀ ┐
     (●)─────────│ [S] SOBRE MÍ     │
    0,6 km       │ ♥ +6 % progreso  │
                 │ descripción…     │
                 │ ⌖ Barrio …  [Iniciar]
                 └──────────────────┘
                                         [+][−][⟲]
                                ENTER INICIAR · ESC PAUSA · arrastra para moverte
```

**Misión**
```
MISIÓN / SOBRE MÍ                     [Objetivo ✓] [🔊] [← Volver al mapa (Esc)]
───────────────────────────────────────────────────────
paneles oscuros con el contenido de la sección
```

## 4. Modelo de progreso

- Objetivos: 4 principales + 1 secundaria por proyecto (`src/data/projects.ts`, hoy 6) + 6 coleccionables = **16**, calculado en tiempo de ejecución.
- `% = round(completados / total × 100)`.
- Principal: se completa al estar ≥ 3 s en su pantalla **o** al hacer scroll en ella.
- Secundaria: al abrir el detalle del proyecto o pulsar "Ver demo"/"Código".
- Coleccionable: al activarlo (clic, toque, Enter/Espacio). Seis: menú (código Konami **o** pulsar 5 veces el logo), mapa y una en cada misión.
- "Juego completado": las 4 principales (se muestra una vez por partida, `endingSeen`). 100 %: trofeo y créditos (`trophySeen`).
- Las misiones completadas en una pantalla se anuncian al **volver al mapa** (toast + sonido + barra animada desde el valor anterior). Los coleccionables se anuncian al momento.

Guardado: Zustand + `persist`, clave `mm-saves-v1`, `version` + `migrate`. El almacenamiento va
envuelto en `try/catch` y con validación: un JSON corrupto o un `localStorage` bloqueado deja
la app funcionando con estado limpio (en memoria). Se persisten `saves` (5 ranuras), `activeSlot`,
`settings` y `pocket` (coleccionables encontrados sin partida, ver decisión 14); el invitado no se persiste.

## 5. Estructura de carpetas

```
src/
  game/        store.ts (partidas, ajustes, persistencia), storage.ts (localStorage seguro),
               missions.ts, collectibles.ts, progress.ts, actions.ts, ui.ts (avisos), types.ts
  audio/       synth.ts (Web Audio), sfx.ts (efectos con volumen/silencio)
  components/  (los del portafolio, reutilizados)  game/ (MenuList, HintBar, Slot, MissionCard,
               MapPin, ProgressBar, ToastHost, Dialog, Trophy, Screen, RequireSession, …)
  screens/     BootScreen, MainMenu, SlotsScreen, SettingsScreen, PrologueScreen, MapScreen
               (+ map/PauseMenu, map/MissionListDialog), missions/*, CompletedScreen,
               NotFoundScreen, QuickMode
  map/         CityMap.tsx (SVG), usePanZoom.ts
  styles/      tokens.css (+ tokens del juego), un CSS por pantalla
```

## 6. Decisiones tomadas por defecto

1. **`layout__home` → Prólogo.** `Prologue` reutiliza `Hero` tal cual (mismo reparto 50/50, typed.js, tilt). A `Hero` se le añadieron props opcionales (`primaryAction`) para cambiar el CTA por "Entrar a la ciudad" (antes "Comenzar"; se quitó "Saltar prólogo" porque hacía lo mismo) y quitar la salida fijada por scroll; sin ellas se comporta como antes. Cambiarlo = editar solo `screens/PrologueScreen.tsx`.
2. **Tipografía:** se mantienen las fuentes ya autoalojadas del proyecto: *Big Shoulders Display* (condensada pesada, titulares) y *Figtree* (geométrica, cuerpo). Cumplen lo pedido y evitan otra descarga.
3. **"Guardar partida" no existe como opción:** el guardado es automático en cada cambio (más seguro en web). En pausa, "Guardar y salir" solo vuelve al menú.
4. **5 ranuras** en una sola página: la paginación muestra "1 / 1".
5. **Modo rápido = el portafolio actual** (cabecera, hero, secciones, pie) montado tal cual en `/rapido`, con un botón "Volver al juego". Así no se pierde nada y no se duplica código. No toca el progreso.
6. **Misiones rediseñadas** con componentes nuevos de "pantalla de juego" que leen los mismos datos (`src/data`, `derived.ts`); se reutilizan `Icon`, `SocialIcons`, `LineBreaks`, `ExternalLinkText`, `BrandLogo`.
7. **Slug de proyecto** derivado del título (`slugify`) en `src/game/missions.ts`, sin tocar `src/data/projects.ts`.
8. **Descripciones de misión** salen de textos existentes (`site.sections.*.subtitle`; Sobre mí usa los nombres de sus apartados). Recompensa = el % de progreso que suma (cálculo, no dato inventado).
9. **Nombres de lugares del mapa** (barrios ficticios) son decorado de interfaz, no datos personales.
10. **Audio:** todo sintetizado con Web Audio (sin archivos). Sin música ni ambiente (el ambiente opcional queda como mejora futura).
11. **Invitado en memoria:** al recargar un enlace directo sin partida se empieza de cero.
12. **Intro:** "Pulsa para empezar" solo cuando la intro se va a mostrar (primera visita de la sesión y sin movimiento reducido); sirve para desbloquear el audio.
13. Pre-renderizado estático para SEO: mejora futura (hay `<noscript>` con nombre, rol y enlaces).
14. **Coleccionables sin partida ("bolsillo"):** el del menú se puede encontrar antes de empezar. Se guarda en `pocket` y se suma a la siguiente partida (nueva, cargada o de invitado), con aviso "se sumará a tu próxima partida". Así no se pierde.
15. **Sin transición en la carga directa:** si la página se abre directamente en una ruta (primera entrada del historial), la pantalla aparece sin fundido ni iris, para que el contenido se pinte cuanto antes (LCP). Las transiciones solo se ven al navegar dentro del juego.
16. **Avisos y GSAP fuera del chunk principal:** `ToastHost` se carga con `React.lazy`, así el menú inicial no descarga GSAP antes de tiempo.
17. **Despliegue SPA:** `public/_redirects` (Netlify) y `rewrites` en `vercel.json` sirven `index.html` en cualquier ruta, para que los enlaces directos y las recargas funcionen.

## 7. Mapa 3D (rama `feat/mapa-3d`)

El juego anterior al mapa 3D está en `main` y en la etiqueta `pre-mapa-3d`.

18. **Se levanta la restricción "sin librerías de mapas"** para usar **MapLibre GL JS** (`maplibre-gl` 6, BSD-3). Lo pide el brief del mapa 3D. Sin red: el estilo es un objeto JS, no hay teselas, `glyphs` ni `sprite`, y los rótulos y pines son HTML.
19. **Motor A (MapLibre), elegido tras el spike de la fase 1.** Prueba: unos 5.800 edificios extruidos (hasta 146 m), una cuadrícula de calles con borde, inclinación de 30° y animación de cámara a 45°, en el Chrome del equipo (Intel UHD integrada, ANGLE D3D11):
    - escritorio 1440×900: 38–58 fps (sin capas: 76);
    - móvil emulado 390×844 a ×3 con CPU ×4: 22–27 fps a resolución completa, **57–58 fps con `pixelRatio` limitado a 1,5**;
    - peticiones externas: 0.
    Cumple el mínimo de 45 fps si se limita la densidad de píxeles, así que la alternativa B (Three.js) no hace falta. Se limita `pixelRatio` a 1,5 en pantallas táctiles y a 2 en el resto.
20. **Worker de MapLibre:** la versión 6 es ESM y carga su worker al lado de su propio archivo. Al empaquetarla se indica su URL con `setWorkerUrl` y `?url`, así que sale como archivo propio en `dist/assets`.

21. **Escala y proyección.** 1 unidad del sistema de 1600×1000 de `missions.ts` = 2 m: la ciudad
    mide 3,2 × 2 km. `src/map/projection.ts` la convierte en coordenadas geográficas alrededor de
    (0°, 0°) con una transformación lineal: a esa escala la deformación de Mercator es
    despreciable y las coordenadas de las misiones no cambian.
22. **Generador ejecutado con Vite (SSR)** en vez de `tsx`/`ts-node`: no añade dependencias y usa la
    misma resolución de módulos que el proyecto. Los GeoJSON se versionan; `npm run city -- --check`
    comprueba que coinciden con la semilla.
23. **Tipos de estilo de MapLibre** importados de `@maplibre/maplibre-gl-style-spec` (dependencia de
    `maplibre-gl`; la v6 no los reexporta). Solo tipos: no añade código al bundle.
24. **Tiempo jugado** (`playTimeMs`): cuenta mientras hay una pantalla de juego abierta y visible
    (no en el menú ni con la pestaña oculta), se vuelca cada 15 s y al salir. El reloj del HUD
    muestra `mm:ss` (y `h:mm:ss` a partir de una hora).
25. **El jugador reaparece junto a la última misión** (`playerAt`, 16 unidades al sur de la
    chincheta). Sin partida previa, empieza en la rotonda del centro (`homePoint`). Guardado v2:
    los dos campos son opcionales y una partida v1 se migra con valores por defecto.
26. **Enter inicia y F fija el destino.** El brief pide Enter para "Fijar destino", pero en el juego
    actual Enter ya inicia la misión de la chincheta enfocada (y lo esperan teclado y lectores de
    pantalla). Se mantiene Enter = Iniciar y "Fijar destino" pasa a F. El botón de la tarjeta hace
    lo mismo con ratón o dedo.
27. **Motor por URL y respaldo:** `?mapa=plano` / `?mapa=3d` lo fuerzan. Sin WebGL, o si el chunk o
    el contexto WebGL fallan, se pasa al mapa plano con un aviso. Con movimiento reducido solo se
    usa el plano en equipos modestos (≤ 2 núcleos o ≤ 2 GB); si no, el 3D sin vuelos de cámara.
28. **Rendimiento:** sin MSAA (`antialias: false`): en la Intel UHD del equipo la vista general a
    1440 px pasa de ~37 a más de 60 fps y, con formas rectas y colores planos, apenas se nota.
    `pixelRatio` máximo de 1,5 en táctil y 2 en el resto.
29. **Carga diferida con miniatura.** `/mapa` pinta al instante el HUD y `preview-city.webp`
    colocada con el mismo encuadre que la cámara inicial (`src/map/camera.ts`). MapLibre se pide
    cuando esa imagen ha cargado (o a los 2,5 s) y la retira al terminar de dibujar. Desde la
    ronda 2 las chinchetas ya están sobre la miniatura (decisión 35).
30. **Datos de la ciudad como `.json` en el build:** casi ningún servidor comprime
    `application/geo+json`. Con la extensión `.json` pasan de ~1 MB a ~147 KB por la red. En el
    código y en Git siguen siendo `.geojson`.
31. **`map-preview.html`** es una herramienta de desarrollo (la ciudad sin interfaz, con cámara por
    URL). La usan `npm run city:preview` y las capturas de la comparativa. No entra en el build.
32. **Miniaturas** en lugar de los SVG: vista previa de las ranuras (cenital, con las misiones en %)
    y fondo de la pantalla de partidas (vista inclinada teñida por el degradado con
    `mix-blend-mode: luminosity`). El skyline SVG y su token `--save-silhouette` desaparecen.
    `CityMapFlat` queda solo como respaldo sin WebGL.
33. **Rótulos de lugar:** los cuatro del brief (Barrio Origen, Distrito Stack, Puerto Deploy, Plaza
    del Mensaje) y otros propios: Centro, Ladera y, más pequeños, Bahía Píxel, Parque Caché y
    Playa Localhost. Son HTML (sin `glyphs`) y no se pueden pulsar.
34. **`chunkSizeWarningLimit: 1100`** en `vite.config.ts`: el único chunk de más de 500 KB es
    MapLibre (~990 KB, ~261 KB con gzip). Se carga en diferido y cumple el presupuesto de 300 KB
    gzip. Subir el límite evita un aviso que no tiene arreglo.
## 8. Mapa 3D, ronda 2 (carga en móvil y paso elevado)

Estado anterior en la etiqueta `pre-ronda2-mapa`. Cifras en `docs/comparativa-mapa.md`.

35. **Chinchetas sobre la miniatura.** `MapViewPreview` dibuja chinchetas, rótulos, jugador, ruta
    y destino (SVG) encima de `preview-city.webp`. La imagen se coloca con el encuadre de la cámara
    inicial: centro en el jugador, mismo zoom que el 3D y límites compartidos (`VIEW_LIMITS` y
    `clampCenter` en `camera.ts`, que imitan el `maxBounds` de MapLibre). `object-fit: cover`
    solo no bastaba: en móvil el relevo saltaba 140 px. Ahora salta 0–2 px.
    `worldToPreviewPixel` (`src/map/preview.ts`) usa `preview-meta.json`, que escribe
    `npm run city:preview`.
36. **Relevo al 3D.** El 3D arranca oculto en planta con la cámara de la miniatura, se muestra con
    un fundido de 0,4 s y luego se inclina a 20°. La selección y la tarjeta se conservan, y el foco
    pasa a la misma chincheta del 3D. «Fijar destino» ya funciona en la miniatura (ruta en SVG): no
    hizo falta aplazarlo.
37. **Antialias solo en las capturas.** `antialias: capture`: las miniaturas se hacen una vez y,
    sin MSAA, pesaban más y salían con dientes. El mapa en vivo sigue sin MSAA (decisión 28).
38. **Ciudad ligera derivada de la completa** (`scripts/city/lite.ts`, `npm run city -- --lite`).
    Así es la misma ciudad por construcción y conserva el determinismo. Quita árboles, detalles de
    tejado, plazas de aparcamiento pintadas y marcas viales de la autovía. Une las casas que se
    tocan, descarta las sueltas de menos de 30 u² (120 m²), simplifica con Douglas-Peucker (0,6 u)
    y redondea a 5 decimales (~1 m). Pesa 78,9 KB gzip (presupuesto 80). El grafo de calles se
    comparte.
39. **Estilo ligero.** Por debajo de z 15 solo se extruye lo de 12 m o más. Lo bajo y el puerto se
    pintan planos con su color de tipo, así que los tipos se siguen distinguiendo. Desde z 15 se
    extruye todo. Tampoco tiene contornos ni antialias de relleno (decisión 44).
40. **Umbrales de «Automática»** (`src/map/quality.ts`). La ligera se elige si se cumple
    cualquiera de estas condiciones:
    - ancho ≤ 768 px;
    - `pointer: coarse`;
    - `deviceMemory` ≤ 4;
    - `hardwareConcurrency` ≤ 4;
    - `saveData`.
    Es conservador a propósito: es peor ver la alta a tirones que la ligera en un equipo que podría
    con más. `?calidad=alta|ligera` la fuerza, para medir y comparar.
41. **Ajuste «Calidad del mapa»** (Ajustes → Mapa: Automática / Alta / Ligera). Es un grupo de
    radios nativos, así que funciona con flechas y con lectores. Se aplica la próxima vez que se
    abre el mapa: cambiarla en caliente obligaría a recrear el mapa y a perder la cámara y la ruta.
    El guardado pasa a la versión 3 con el campo `mapQuality`. Los guardados v2 quedan en «auto»;
    la clave sigue siendo `mm-saves-v1`.
42. **La miniatura es la de calidad alta también en la ligera.** Una segunda imagen por calidad
    añadiría otra descarga. Al pasar al 3D ligero solo desaparecen los árboles, durante el
    fundido.
43. **Paso elevado como geometría** (`scripts/city/highway.ts` → `highway.geojson`). Un `line`
    de MapLibre no puede tener altura, así que el tablero, el asfalto, los pretiles, las marcas y
    los pilares son polígonos con `b`/`h` en metros reales, sin exagerar: el tablero queda a 9 m,
    por encima de las calles. Las piezas se agrupan por tipo y altura, y se usan cintas en vez de
    `bufferLine` (sin uniones redondas en cada vértice): 21 KB gzip en lugar de 67. Las rampas van
    en tramos de 3 u con altura suavizada (smoothstep), y así no se notan los escalones. Las marcas
    interiores se quitaron porque las cubre el pretil de la mediana. En el suelo quedan las sombras
    y una franja oscura bajo el tablero. Los pilares se quedan también en la ligera: no costaron
    fps (66 fps en móvil, vista 3D).
44. **Menos programas de WebGL.** MapLibre compila un programa por cada combinación de tipo de
    capa y propiedades por dato o fijas. La primera consulta de cada uno espera a la GPU: ~26 ms
    por programa, y Lighthouse los multiplica por 4 en móvil. Por eso:
    - la autovía es una sola capa con el color según la pieza (comparte programa con los
      edificios);
    - el uso del suelo son tres capas de color fijo en vez de un `match`;
    - en la ligera no hay contornos ni antialias de relleno, y los caminos discontinuos salen
      desde z 15.
    Resultado: de 13 programas a 10 en alta y 8 en ligera (de 339 a ~100 ms bloqueado). A la
    vista no se nota: las calles son líneas y conservan su antialias.
45. **Precargas solo en `/mapa`.** `index.html` es el mismo para todas las rutas, así que un plugin
    de Vite (`vite.config.ts`) inyecta un script en línea que solo actúa en `/mapa`:
    - de entrada, precarga la miniatura (`fetchpriority="high"`), el chunk de la pantalla con sus
      dependencias y su CSS, y las dos fuentes latinas;
    - cuando ya hay evento `load` y primer pintado con contenido, añade el chunk de MapLibre y su
      worker (`modulepreload`, prioridad baja).
    Pedido antes, MapLibre (263 KB) entraba en el cálculo del LCP de Lighthouse.
46. **Primera pantalla sin fallback de Suspense** (`src/screens/screens.ts`). Desde la v19, cuando
    React muestra un fallback retiene ~300 ms la revelación del contenido. En `/mapa` la pantalla
    llegaba a los 411 ms con todo descargado a los 60. `main.tsx` carga la pantalla de la ruta
    antes del primer render y `lazy()` recibe un thenable ya resuelto, así que no suspende. Vale
    para todas las rutas: FCP de 130–280 ms en local al entrar directamente.
47. **MapLibre arranca tras el primer pintado** (`src/lib/afterPaint.ts`): primer pintado con
    contenido, evento `load` (como mucho 4 s), rAF, `setTimeout 0` y `requestIdleCallback` (en
    Safari, un `setTimeout` corto). Por sí solo no cambió la cifra (MapLibre seguía pidiéndose
    antes del LCP observado), pero junto con la decisión 46 es lo que lo saca del LCP.
48. **Descartado tras medirlo** (Lighthouse móvil, 3 pasadas):
    - `pixelRatio` 1 en la ligera: 56 → 57, dentro del ruido, y borroso en móviles;
    - miniatura más ligera (62 KB en vez de 122): el LCP casi no cambió (4,97 → 4,82 s);
    - separar la interfaz del mapa en otro chunk: el chunk de MapScreen ya solo pesa 22 KB gzip y
      el coste estaba en MapLibre.
    Con calidad alta forzada en móvil se queda en 67: ahí el TBT es MapLibre dibujando la ciudad
    completa, y el móvil recibe la ligera en «Automática».

## 9. Misión «Mis habilidades»: inventario interactivo (rama `feat/habilidades`)

Etiqueta `pre-habilidades` = estado anterior (`2ece356`, en `feat/mapa-3d`).

**Línea base** de `/mision/habilidades` (build de producción, Lighthouse 12, 3 pasadas, mediana):

| | Rendimiento | Accesibilidad | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| Móvil | 91 (90/91/91) | 100 | 2,60 s | 3,00 s | 6 ms | 0,007 |
| Escritorio | 100 (99/100/100) | 100 | 0,56 s | 0,73 s | 0 ms | 0 |

**Resultado** (misma máquina, base y rama una tras otra, 5 pasadas, mediana):

| | Rendimiento | Accesibilidad | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| Móvil, base | 90 (90 ×5) | 100 | 2,59 s | 3,06 s | 30 ms | 0,007 |
| Móvil, rama | 90 (90 ×5) | 100 | 2,67 s | 3,06 s | 56 ms | 0,012 |
| Escritorio, base | 100 | 100 | 0,57 s | 0,73 s | 0 ms | 0 |
| Escritorio, rama | 100 | 100 | 0,61 s | 0,72 s | 0 ms | 0,015 |

(La primera línea base salió en 91; repetida el mismo día que la rama dio 90 y 91: es el ruido
de la máquina en el límite entre ambas cifras.)

49. **Datos.** Skill gana category (obligatoria), color y description (opcionales). Los
    colores son los de marca de cada tecnología; las descripciones quedan vacías hasta que el
    usuario las escriba (docs/pendientes.md), y la ficha no muestra el bloque si no hay texto.
    «Usada en» se calcula con las etiquetas de los proyectos (project.tags), sin lista aparte:
    si una etiqueta cambia, la ficha cambia sola. Sin niveles, años ni porcentajes.
50. **Rejilla como listbox** con foco itinerante (un solo 	abIndex=0): Tab entra y sale de
    la rejilla de una vez; flechas en 2D con las columnas reales (getComputedStyle), Inicio y
    Fin. Las pestañas siguen el patrón 	ablist (flechas entre pestañas) y Q/E igual que en el
    mapa (escucha global que ignora campos, diálogos y modificadores). Esc no se toca.
51. **Seleccionar al pasar el ratón**, con pointermove y no pointerenter: si se filtra con
    el ratón quieto encima, no se selecciona lo que quede debajo. En táctil se selecciona al
    tocar. Si la seleccionada no está en la pestaña nueva, pasa a la primera visible.
52. **«Inspeccionadas X/12»**: estado local de la visita (no va al guardado). Empieza en 1
    porque la primera ya se ve en la ficha.
53. **Entrada en CSS, no en GSAP.** La primera versión (GSAP romTo + clearProps) dejaba
    Lighthouse móvil en 89: sus fotogramas ocupaban el hilo principal durante la carga (FCP
    +200 ms). Retrasarla un fotograma, dos o hasta document.fonts.ready no lo arregló. Con
    animaciones CSS de opacity, scale, 	ranslate y ilter (van en el compositor),
    activas solo mientras el panel lleva data-entering, volvió a 90. Se usan scale y
    	ranslate (propiedades sueltas de transformación) para sumarse al 	ransform del hueco
    seleccionado sin pisarlo. El retardo de cada hueco sale de --i.
54. **FLIP con gsap/Flip, descargado aparte** cuando el navegador queda libre tras montar
    (equestIdleCallback, 2 s como mucho). Dentro del trozo de la misión lo subía de 1,2 a
    32 KB. Si se filtra antes de que llegue, el cambio es instantáneo, como con movimiento
    reducido. En escritorio la rejilla guarda el alto de tres filas para que la ficha no salte.
55. **Movimiento reducido** (sistema o ajuste del juego): sin entrada, sin FLIP, sin fundido de
    ficha, sin flotación y sin inclinación. Las reglas CSS van dentro de
    prefers-reduced-motion: no-preference y :root:not([data-reduce-motion]).
56. **Sonido**: «mover» al cambiar de selección (como mucho uno cada 90 ms al recorrer) y al
    cambiar de pestaña; «elegir» al hacer clic o pulsar Intro. El silencio lo respeta play().
57. **El coleccionable** va en una esquina fija de la ficha (arriba a la derecha), visible con
    cualquier pestaña y sin tapar «Usada en». El modo rápido (/rapido) usa su propio
    componente y no cambia.
