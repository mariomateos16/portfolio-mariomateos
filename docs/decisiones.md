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
 └─ [ya vista o movimiento reducido] ──────────────────────────────────────────────┴→ MENÚ "JUEGO"
MENÚ: Continuar* · Cargar partida · Nueva partida · Ajustes · Modo rápido     (*solo si hay partida)
 ├─ Continuar ─────────────→ /mapa (última partida usada)
 ├─ Cargar partida ────────→ /cargar               ranura ocupada → /mapa · vacía → nueva → /prologo
 ├─ Nueva partida ─────────→ /cargar?modo=nueva    ocupada → confirmar → /prologo
 ├─ Ajustes ───────────────→ /ajustes
 └─ Modo rápido ───────────→ /rapido (portafolio completo, sin juego)
/prologo → "Comenzar" → /mapa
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

1. **`layout__home` → Prólogo.** `Prologue` reutiliza `Hero` tal cual (mismo reparto 50/50, typed.js, tilt). A `Hero` se le añadieron props opcionales (`primaryAction`, `skipAction`) para cambiar el CTA por "Comenzar" y quitar la salida fijada por scroll; sin ellas se comporta como antes. Cambiarlo = editar solo `screens/PrologueScreen.tsx`.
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
