# Portafolio-juego | Mario Mateos

El portafolio de Mario Mateos convertido en un pequeño videojuego web. Tiene menú principal,
partidas guardadas, un mapa de ciudad con misiones, progreso en % y final de "Juego completado".
Quien tenga prisa puede ver el portafolio clásico de una página en el **Modo rápido** (`/rapido`).

Hecho con **Vite + React 19 + TypeScript**, CSS propio, **GSAP**, **React Router** y **Zustand**.
Todo el contenido sale de `src/data/` y todo el material es propio (ver [docs/licencias.md](docs/licencias.md)).

- Diseño, rutas y decisiones: [docs/decisiones.md](docs/decisiones.md)
- Lo que falta: [docs/pendientes.md](docs/pendientes.md)
- Rediseño anterior (heredado): [docs/decisiones-rediseno.md](docs/decisiones-rediseno.md) y [MEJORAS.md](MEJORAS.md)

## Ejecutar

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # tsc -b && vite build → dist/
npm run preview   # sirve dist/
npm run lint      # oxlint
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
| `/ajustes` | Sonido, volumen, reducir movimiento, borrar datos |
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
├─ App.tsx          router; cada pantalla llega con React.lazy
├─ data/            contenido (única fuente de verdad), compartido por juego y Modo rápido
├─ game/            store.ts (Zustand + persist, clave mm-saves-v1), storage.ts, missions.ts,
│                   collectibles.ts, progress.ts, actions.ts, ui.ts, types.ts
├─ audio/           synth.ts (Web Audio) y sfx.ts (efectos, volumen y silencio)
├─ map/             CityMap.tsx (SVG de la ciudad) y usePanZoom.ts (zoom y arrastre)
├─ screens/         Boot, MainMenu, Slots, Settings, Prologue, Map (+ PauseMenu y
│                   MissionListDialog), missions/*, Completed, NotFound, QuickMode
├─ components/      los del portafolio (Hero, Projects, About…) y game/ (MenuList, Dialog,
│                   HintBar, MapPin, MissionCard, ProgressBar, ToastHost, Trophy…)
├─ hooks/  lib/  config/
└─ styles/          tokens.css + game.css + un CSS por pantalla
```

## Cómo editar el juego

- **Textos de misiones, proyectos, habilidades y contacto:** en `src/data/`. El juego y el Modo
  rápido los leen de ahí; no hay textos duplicados.
- **Misiones principales** (`src/game/missions.ts`, `mainMissions`): posición de la chincheta en el
  mapa (`pin`, en coordenadas del SVG de 1600×1000), nombre del lugar, icono y ruta.
- **Misiones secundarias:** se generan solas, una por proyecto de `src/data/projects.ts`. Su slug
  sale del título. Al añadir un proyecto, el total de objetivos y el % se recalculan.
- **Coleccionables** (`src/game/collectibles.ts`): nombre, pista y `memory` (el recuerdo que se lee
  al encontrarlo; hoy pendiente). El cubo del mapa se coloca con `MAP_CUBE` en `screens/MapScreen.tsx`.
- **Progreso:** `src/game/progress.ts`. Total = 4 principales + proyectos + 6 coleccionables.
- **Sonidos:** `src/audio/sfx.ts`. Cada efecto es una lista de notas (frecuencia, duración, forma de onda).
- **Guardado:** si cambia la forma de los datos guardados, sube `STORE_VERSION` en
  `src/game/store.ts` y añade el paso en `migrate`.

## Cómo ajustar los colores

Todo color está en **`src/styles/tokens.css`**; no hay colores sueltos en el resto del CSS.

- **Portafolio:** `--ink-*`, acentos pastel (`--pink`, `--peach`, `--lilac`…), degradados (`--grad-*`)
  y logo (`--logo-*`).
- **Interfaz del juego:** `--ui-*` (paneles, texto, selección, foco, éxito y peligro).
- **Pantalla de ranuras:** `--save-*`.
- **Mapa:** `--map-*` (tierra, manzanas, calles, parques, agua, mar).
- **Misiones y chinchetas:** `--mission-*`, `--pin*` y `--trophy-*`.

## Animaciones y accesibilidad

- Curvas y duraciones: `EASE` en `src/lib/gsap.ts` y `--ease-*` / `--dur-*` en `tokens.css`.
- Transiciones entre pantallas: `components/game/Screen.tsx` (fundido, iris o barrido).
- **Reducir movimiento:** se respeta `prefers-reduced-motion` y el ajuste del juego (que añade
  `data-reduce-motion` a `<html>`). Con él no hay intro, transiciones, zoom animado ni parallax.
- Todo se puede usar con teclado (flechas, Enter, Esc; en el mapa + / − / 0) y con el dedo. El mapa
  tiene una alternativa en lista (botón "Lista de misiones").
- El audio solo arranca tras la primera interacción, y el botón de silencio está siempre visible.
