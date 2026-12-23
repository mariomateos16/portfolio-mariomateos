# Portafolio-juego | Mario Mateos

El portafolio de Mario Mateos convertido en un pequeño videojuego web. Tiene menú principal,
partidas guardadas, un mapa de ciudad con misiones, progreso en % y final de "Juego completado".
Quien tenga prisa puede ver el portafolio clásico de una página en el **Modo rápido** (`/rapido`).

Hecho con **Vite + React 19 + TypeScript**, CSS propio, **GSAP**, **React Router** y **Zustand**.
Todo el contenido sale de `src/data/` y todo el material es propio (ver [docs/licencias.md](docs/licencias.md)).

- Diseño, rutas y decisiones: [docs/decisiones.md](docs/decisiones.md)
- Mapa 3D frente a las referencias: [docs/comparativa-mapa.md](docs/comparativa-mapa.md) · paleta: [docs/paleta-mapa.md](docs/paleta-mapa.md)
- Lo que falta: [docs/pendientes.md](docs/pendientes.md)
- Rediseño anterior (heredado): [docs/decisiones-rediseno.md](docs/decisiones-rediseno.md) y [MEJORAS.md](MEJORAS.md)

## Ejecutar

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # tsc -b && vite build → dist/
npm run preview   # sirve dist/
npm run lint      # oxlint
npm run city      # regenera la ciudad del mapa (src/map/data/*.geojson)
npm run city -- --lite  # regenera la ciudad ligera (src/map/data/lite/*.json)
npm run city:preview  # miniaturas de la ciudad (public/map/preview-*.webp; necesita Chrome)
```

Se publica tal cual en Netlify (`netlify.toml` + `public/_redirects`) o Vercel (`vercel.json`).
Las dos configuraciones sirven `index.html` en cualquier ruta, así que los enlaces directos a una
misión funcionan.

## Volver al portafolio original

Este proyecto es una copia aparte. El original sigue intacto en
`C:\Users\msi\Desktop\Proyectos\Personales\portfolio-react`, con su propio Git. Para volver a él,
basta con publicar esa carpeta como antes (`npm run build` allí). Este proyecto no comparte
remoto ni archivos con aquel.

## Rutas

| Ruta | Pantalla |
|---|---|
| `/` | Intro y menú principal |
| `/cargar` (`?modo=nueva` para elegir ranura) | 5 ranuras de partida |
| `/ajustes` | Sonido, volumen, reducir movimiento, calidad del mapa, borrar datos |
| `/prologo` | El Hero del portafolio, como prólogo |
| `/mapa` | Mapa con misiones, HUD y pausa |
| `/mision/sobre-mi`, `/mision/habilidades`, `/mision/proyectos`, `/mision/contacto` | Misiones principales |
| `/mision/proyectos/:slug` | Detalle de un proyecto (misión secundaria) |
| `/completado` | Final, estadísticas y trofeo al 100 % |
| `/rapido` | Portafolio de una página (no cuenta para el progreso) |

Si alguien entra directamente en una ruta de juego sin partida, juega como **invitado** (en memoria).

## Estructura

```
src/
├─ App.tsx          router; cada pantalla llega con React.lazy (screens/screens.ts: precargable,
│                   la de la ruta inicial se carga antes del primer render)
├─ data/            contenido (única fuente de verdad), compartido por juego y Modo rápido
├─ game/            store.ts (Zustand + persist, clave mm-saves-v1), storage.ts, missions.ts,
│                   collectibles.ts, progress.ts, actions.ts, ui.ts, types.ts
├─ audio/           synth.ts (Web Audio) y sfx.ts (efectos, volumen y silencio)
├─ map/             mapa 3D: MapView3D (MapLibre GL, carga diferida), style.ts (capas desde
│                   tokens), createCityMap.ts, projection.ts, routing.ts (Dijkstra), places.ts,
│                   camera.ts, quality.ts (Alta/Ligera), MapViewPreview (miniatura con chinchetas),
│                   data/*.geojson y data/lite/*.json (generados) · respaldo sin WebGL: MapViewFlat +
│                   CityMapFlat (SVG) + usePanZoom
├─ screens/         Boot, MainMenu, Slots, Settings, Prologue, Map (+ PauseMenu y
│                   MissionListDialog), missions/*, Completed, NotFound, QuickMode
├─ components/      los del portafolio (Hero, Projects, About…) y game/ (MenuList, Dialog,
│                   HintBar, MapPin, MissionCard, ProgressBar, ToastHost, Trophy…)
├─ hooks/  lib/  config/
└─ styles/          tokens.css + game.css + un CSS por pantalla
scripts/
├─ city.mjs         npm run city: genera la ciudad dos veces y comprueba que sale idéntica
├─ city/            generate.ts (trazado, manzanas, parcelas, edificios), highway.ts (paso
│                   elevado), lite.ts (ciudad ligera) y geometry.ts
├─ city-preview.mjs npm run city:preview: fotos de la ciudad con map-preview.html
└─ audit-palette.py medición de colores de las referencias (docs/paleta-mapa.md)
```

## Cómo editar el juego

- **Textos de misiones, proyectos, habilidades y contacto:** en `src/data/`. El juego y el Modo
  rápido los leen de ahí; no hay textos duplicados.
- **Habilidades** (`src/data/skills.ts`): cada una lleva `category` (las pestañas salen de
  `skillCategories`), y opcionalmente `color` (resplandor en el inventario) y `description` (texto
  de la ficha; sin él, la ficha no lo muestra). «Usada en» se calcula sola: son los proyectos cuyas
  `tags` incluyen el nombre de la habilidad, así que deben escribirse igual (sin distinguir mayúsculas).
- **Misiones principales** (`src/game/missions.ts`, `mainMissions`): posición de la chincheta en el
  mapa (`pin`, en coordenadas de mundo de 1600×1000; 1 unidad = 2 m), nombre del lugar, icono y ruta.
- **Misiones secundarias:** se generan solas, una por proyecto de `src/data/projects.ts`. Su slug
  sale del título. Al añadir un proyecto, el total de objetivos y el % se recalculan.
- **Coleccionables** (`src/game/collectibles.ts`): nombre, pista y `memory` (el recuerdo que se lee
  al encontrarlo; hoy pendiente). El cubo del mapa se coloca con `MAP_CUBE` en `src/map/places.ts`.
- **Progreso:** `src/game/progress.ts`. Total = 4 principales + proyectos + 6 coleccionables.
- **Sonidos:** `src/audio/sfx.ts`. Cada efecto es una lista de notas (frecuencia, duración, forma de onda).
- **Guardado:** si cambia la forma de los datos guardados, sube `STORE_VERSION` en
  `src/game/store.ts` y añade el paso en `migrate`.

## La ciudad del mapa

La ciudad es **generada y propia**: `scripts/city/generate.ts` la construye con un generador
pseudoaleatorio con semilla (mulberry32) y escribe `src/map/data/` (`base`, `roads`, `buildings`,
`trees`, `highway` .geojson y `roads-graph.json`), que van en Git. No hay datos del mundo real ni red: el
mapa no pide teselas, fuentes ni sprites.

- **Regenerar:** `npm run city`. Genera dos veces y compara el SHA-256: la misma semilla da los
  mismos bytes. `npm run city -- --check` solo comprueba que los archivos versionados coinciden.
- **Otra ciudad:** `npm run city -- --seed=12345` (la semilla por defecto es `DEFAULT_SEED` en
  `scripts/city/generate.ts`). Los barrios, la costa y las reservas de terreno junto a las
  misiones son fijos; la semilla cambia parcelas, alturas, tipos de edificio, árboles y barcos.
- **Ciudad ligera:** `npm run city -- --lite` la deriva de la completa y escribe
  `src/map/data/lite/` (`base`, `roads`, `buildings` y `highway` .json; el grafo se comparte).
  Misma ciudad sin árboles, detalles de tejado ni marcas viales, casas fusionadas y geometría
  simplificada; presupuesto 80 KB gzip (hoy 79). Admite también `--check`. Hay que regenerarla
  cada vez que cambie la completa.
- **Después de regenerar o de cambiar colores del mapa:** `npm run city:preview` para rehacer las
  miniaturas (vista previa de las ranuras, fondo de la pantalla de partidas y la imagen que se ve
  mientras carga el mapa 3D).
- **Probar a mano:** `/map-preview.html?x=800&y=500&zoom=15&pitch=30&bearing=0` en `npm run dev`
  (solo desarrollo; no entra en el build). En `/mapa`, `?mapa=plano` fuerza el mapa de respaldo.

### Calidades del mapa 3D

- **Alta:** la ciudad completa, con árboles, detalles de tejado y marcas viales.
- **Ligera:** la misma ciudad en 3D con los datos de `data/lite/`. De lejos solo se extruyen los
  edificios altos (los bajos se pintan planos con su color) y no hay contornos de relleno.
- **Automática** (por defecto): ligera si la pantalla mide ≤ 768 px, el puntero es táctil, hay
  ≤ 4 GB de memoria o ≤ 4 núcleos, o está activado el ahorro de datos (`src/map/quality.ts`).

Se elige en Ajustes → Mapa → Calidad del mapa y se guarda con la partida. Se aplica la próxima vez
que se abre el mapa. Para medir o comparar, `?calidad=alta` o `?calidad=ligera` la fuerza.
Sin WebGL se usa el mapa plano, sea cual sea la calidad.

## Cómo ajustar los colores

Todo color está en **`src/styles/tokens.css`**; no hay colores sueltos en el resto del CSS.

- **Portafolio:** `--ink-*`, acentos pastel (`--pink`, `--peach`, `--lilac`…), degradados (`--grad-*`)
  y logo (`--logo-*`).
- **Interfaz del juego:** `--ui-*` (paneles, texto, selección, foco, éxito y peligro).
- **Pantalla de ranuras:** `--save-*`.
- **Mapa 3D:** el bloque "Mapa 3D (MapLibre)" de `--map-*` (agua, calles, autovía, parques, un
  color por tipo de edificio, ruta y destino). `src/map/style.ts` los lee con `getComputedStyle`:
  basta con cambiar el token. Las medidas de las referencias están en `docs/paleta-mapa.md`.
- **HUD del mapa:** `--hud-*` (tooltip, barras, rombo de pendientes) y `--map-pin-*`.
- **Mapa plano de respaldo:** los `--map-*` del bloque "Mapa y misiones" (tierra, manzanas, calles…).
- **Misiones y chinchetas:** `--mission-*`, `--pin*` y `--trophy-*`.

## Animaciones y accesibilidad

- Curvas y duraciones: `EASE` en `src/lib/gsap.ts` y `--ease-*` / `--dur-*` en `tokens.css`.
- Transiciones entre pantallas: `components/game/Screen.tsx` (fundido, iris o barrido).
- **Reducir movimiento:** se respeta `prefers-reduced-motion` y el ajuste del juego (que añade
  `data-reduce-motion` a `<html>`). Con él no hay intro, transiciones, zoom animado ni parallax.
- Todo se puede usar con teclado y con el dedo. En el mapa: flechas o WASD para moverse, + / −
  para el zoom, Tab recorre las misiones, Enter inicia, F fija el destino, R restablece, V cambia
  a la vista 3D, Q / E cambian de pestaña y Esc abre la pausa. Hay alternativa en lista (botón
  "Lista de misiones" y pestaña INFORME).
- Sin WebGL (o con movimiento reducido en un equipo modesto) se usa el mapa plano, con las mismas
  misiones, ruta y controles.
- El audio solo arranca tras la primera interacción, y el botón de silencio está siempre visible.
