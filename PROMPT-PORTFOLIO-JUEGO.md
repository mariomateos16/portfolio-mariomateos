# PROMPT: portafolio-juego — mi portafolio convertido en un "videojuego" (menú, mapa y misiones)

Actúa como un **Senior Creative Frontend Engineer / Game-UI Designer** con experiencia en React, máquinas de estado, animación y audio web. Vas a crear una **nueva versión de mi portafolio que se recorre como un juego**: pantalla de menú, cargar/nueva partida, un mapa con misiones, progreso guardado y un final de "juego completado". La estética de la interfaz se inspira en los menús y el mapa de GTA VI.

Trabaja de forma autónoma, por fases, verificando cada una. No me hagas preguntas salvo que algo bloquee de verdad: si dudas, elige la opción más razonable y anótala en `docs/decisiones.md`.

---

## 0. REGLA Nº 1: proyecto aparte, el actual NO se toca

Tengo un portafolio terminado y funcionando en `C:\Users\msi\Desktop\Proyectos\Personales\portfolio-react`. **Es mi plan B: si esta idea no me convence, tiene que quedar intacto y listo para volver a él.**

**Fase −1 (lo primero de todo, antes de cualquier otra cosa):**

1. Crea el proyecto nuevo como **carpeta hermana**: `C:\Users\msi\Desktop\Proyectos\Personales\portfolio-juego`.
2. Cópialo desde el actual **excluyendo** `node_modules`, `dist` y `.git`. En PowerShell, desde la carpeta del proyecto actual:
   ```powershell
   robocopy . ..\portfolio-juego /E /XD node_modules dist .git
   ```
3. Entra en `..\portfolio-juego`, cambia el `name` de `package.json` a `portfolio-juego`, ejecuta `npm install` (respetando `patch-package`/`patches/`) y comprueba que `npm run build` pasa **antes** de cambiar nada.
4. Inicia un repositorio Git nuevo e independiente en `portfolio-juego` (`git init`) y haz un primer commit "Base copiada de portfolio-react". No compartas remoto con el original.
5. **A partir de aquí trabaja SOLO dentro de `portfolio-juego`.** No edites, muevas ni borres nada en `portfolio-react` (ni en `dist`, ni en `node_modules`, ni en Git).
6. Al terminar, verifica que `portfolio-react` sigue igual (mismo contenido, `npm run build` sigue pasando) y dilo explícitamente en el informe final.

Los archivos de referencia (capturas) están en `docs/referencias/` (si no existe, créala; ver §3).

## 1. Contexto del proyecto base

- Stack: **React 19 + Vite 8 + TypeScript**, CSS plano (sin MUI ni Tailwind). Scripts: `npm run dev`, `npm run build` (`tsc -b && vite build`), `npm run lint` (oxlint). Despliegue en Netlify.
- Dependencias actuales: `typed.js`, `vanilla-tilt`, `particles.js`, `@fortawesome/fontawesome-free`.
- Contenido en `src/data/*.ts` (`projects`, `skills`, `certificates`, `experience`, `contact`, `socials`, `navLinks`, `typedStrings`, tipos en `types.ts`). **Ese contenido es la única fuente de verdad: no lo reescribas ni inventes datos.** Si necesitas campos nuevos (p. ej. `slug`, `year`, `summary`), añádelos al tipo y rellénalos con lo que ya existe o con un `// TODO` visible.
- Ya existen: `SplashIntro` (intro del logo con brillo, zoom y destello), `Hero` (`layout__home`), `About`, `Skills`, `Projects`, `Contact`, `Footer`, hooks `useTyped`, `useTilt`, etc.
- El logo actual (`src/assets/img/logo.png`) es mi cubo con una M en cada cara (por las tres M de Mario Mateos Menacho), en un cuadrado redondeado verde. Toda su paleta debe salir de variables CSS para poder cambiarla sin tocar componentes.

## 2. Concepto

Un portafolio-juego en el que **cada apartado es una misión del mapa**:

| Misión principal | Contenido que se muestra (ya existente) |
|---|---|
| Sobre mí | Presentación, certificados y experiencia (`About`) |
| Mis habilidades | Tecnologías (`Skills`) |
| Mis proyectos | Los proyectos (`Projects`) |
| Contacto | Datos de contacto y redes (`Contact`, `socials`) |

Flujo general:

1. **Intro con mi logo** (se mantiene el efecto actual) →
2. **Menú principal "JUEGO"**: Continuar, Cargar partida, Nueva partida, Ajustes, Modo rápido →
3. **Prólogo** (solo en partida nueva): la pantalla de bienvenida con mi saludo, el texto tipeado y mi foto →
4. **Mapa** con las misiones como tarjetas y chinchetas →
5. Al elegir una misión: transición, se abre el contenido; al volver al mapa la misión aparece **completada** y el **porcentaje de progreso sube** →
6. Con las misiones principales hechas: pantalla/mensaje de **"Juego completado"** (y un 100 % real si además completas lo opcional).

**Decisión por defecto sobre el `layout__home`**: se conserva íntegro (texto a la izquierda: saludo, nombre, texto tipeado, botón y redes; foto con tilt a la derecha; mismo reparto 50/50 en escritorio y apilado en móvil) y se convierte en el **Prólogo** que se ve tras "Nueva partida", con un botón "Comenzar" que lleva al mapa. Hazlo fácil de cambiar (un solo componente `Prologue` que reutiliza `Hero`).

## 3. Referencias visuales (obligatorio mirarlas)

En `docs/referencias/` están cuatro capturas que debes estudiar antes de diseñar:

1. `01-menu-principal.png` — menú lateral oscuro con logo arriba y opciones con icono; la opción seleccionada es una **barra blanca con degradado que se desvanece hacia la derecha**; fondo con una imagen desenfocada; indicaciones de botones abajo a la derecha.
2. `02-menu-juego-es.png` — submenú "JUEGO" en español (Guardar partida / Cargar partida / Nueva partida): lista con líneas finas separadoras, título en mayúsculas condensadas, misma barra de selección.
3. `03-pantalla-guardar.png` — pantalla de **ranuras de partida**: fondo degradado magenta-violeta con siluetas, lista de ranuras con fecha/hora a la derecha ("Empty Slot" en las vacías), paginación "1 / 15", y a la derecha un **panel de vista previa** con título, imagen y descripción. Indicaciones de botones abajo.
4. `04-misiones-mapa.png` — **mapa plano de colores pastel** (calles, parques, agua) con **tarjetas de misión**: panel azul marino con borde superior rosa, cuadrado con inicial, título en mayúsculas condensadas, línea de recompensa, descripción corta, etiqueta "NUEVA MISIÓN", chincheta oscura con icono y anillo, y distancia.

Si las capturas no están en esa carpeta, pídeme que las ponga; no continúes sin ellas el diseño de pantallas.

**Cómo usarlas (propiedad intelectual):** recrea la *interacción y el estilo* (paneles oscuros, barra de selección en degradado, ranuras, tarjetas de misión, mapa plano), **no copies** logos, nombres, textos, iconos ni arte. Nada de "VI", "GTA", "Rockstar" ni de los textos y personajes de la captura 4 (es obra de otra persona). Las siluetas de fondo, el mapa, los iconos y los sonidos serán **propios o libres de derechos**. El título del juego es mi marca: el cubo de las tres M y "Mario Mateos".

## 4. Sistema de diseño de la interfaz

Crea `src/styles/tokens.css` y haz que todo use variables (cero colores sueltos). Valores de partida, a ajustar mirando las capturas:

```css
:root {
  /* paneles de menú */
  --ui-panel:   #1b1a2e;
  --ui-panel-2: #232238;
  --ui-line:    rgba(255,255,255,.14);
  --ui-text:    #f4f2ff;
  --ui-muted:   #9b9bb0;
  --ui-select:  linear-gradient(90deg, #fff 0%, #f1f0f8 50%, rgba(255,255,255,0) 100%); /* texto oscuro encima */
  --ui-select-text: #14131f;

  /* pantalla de partidas */
  --save-bg: linear-gradient(160deg, #b0449f 0%, #7d2d96 100%);

  /* mapa y misiones */
  --map-land:  #e6e8f0;
  --map-road:  #ffffff;
  --map-park:  #a9d6a0;
  --map-water: #8fc7ea;
  --mission-card: #2a2d4a;
  --mission-accent: #e987b8;   /* borde superior, etiqueta, insignia */

  /* paleta de marca (atardecer) para titulares y logro */
  --cobalt:#2146c7; --magenta:#d6279b; --hot-pink:#ff4f8b; --orange:#ff7a3a;
  --grad-sunset: linear-gradient(180deg, var(--cobalt), var(--magenta) 45%, var(--hot-pink) 70%, var(--orange));
  --brand-teal: #01A58F; /* color actual del logo; recolorable */
}
```

- **Tipografía**: titulares en mayúsculas condensadas y pesadas (p. ej. *Barlow Condensed*, *Oswald* o *Bebas Neue*), cuerpo geométrico limpio (p. ej. *Outfit*, *Sora* o *Inter*). Autoalojadas (`@fontsource` o `src/assets/fonts`). Escala fluida con `clamp()`. No uses fuentes propietarias de Rockstar.
- **Componentes de juego** reutilizables (`src/components/game/`): `MenuList` + `MenuItem` (barra de selección en degradado, icono, foco con teclado), `Panel`, `HintBar` (indicaciones tipo "Enter Seleccionar · Esc Atrás", y para táctil, botones visibles), `Slot` (ranura de partida), `MissionCard`, `MapPin`, `ProgressBar`, `Toast` (misión completada, coleccionable), `Dialog` (confirmaciones), `Trophy`.
- **Fondos de pantalla de menú**: imagen desenfocada y oscurecida (usa mi foto o capturas de mis proyectos con `filter: blur` + velo), con parallax mínimo al mover el ratón; sin material de Rockstar.

## 5. Pantallas y comportamiento

### 5.1 Arranque / intro
Mantén `SplashIntro` (logo con brillo, zoom, destello). **Primer clic para desbloquear el audio** (política de autoplay de los navegadores): si hace falta, la intro empieza con un "Pulsa para empezar" discreto. Al terminar, transición al menú principal. Saltable con clic/tecla.

### 5.2 Menú principal ("JUEGO")
Opciones: **Continuar** (solo si hay partida guardada; carga la última), **Cargar partida**, **Nueva partida**, **Ajustes**, **Modo rápido**. Navegación con flechas ↑/↓, Enter, Esc y también ratón/táctil. Sonido de "mover" y de "seleccionar". La opción activa usa la barra de degradado.

### 5.3 Cargar / Nueva partida (pantalla de ranuras)
- Lista de **5 ranuras** (como la captura 3). Las ocupadas muestran nombre ("Partida 1"), **% de progreso**, fecha y hora de guardado; las vacías, "Ranura vacía".
- Panel derecho de **vista previa** de la ranura seleccionada: imagen/ilustración, porcentaje, misiones completadas y una frase (p. ej. "Última visita: Mis proyectos").
- **Nueva partida** en una ranura ocupada pide confirmación (`Dialog`). Permite **borrar** una ranura (con confirmación).

### 5.4 Ajustes
Sonido (activar/silenciar, volumen), **reducir movimiento** (sin parallax ni transiciones largas; respeta además `prefers-reduced-motion`), y borrar todos los datos. Todo persistente.

### 5.5 Prólogo
Reutiliza el `Hero` con su reparto actual (texto izquierda / foto derecha, tilt, typed.js) como primera pantalla de una partida nueva, con botón primario "Comenzar" → mapa. Se puede saltar.

### 5.6 Mapa
- **Mapa plano estilizado en SVG propio** (ciudad ficticia: calles, parques, agua; sin Google Maps, Mapbox ni datos de mapas reales), con **zoom y arrastre** (ratón, rueda, táctil, y botones +/−).
- **Chinchetas** para las 4 misiones principales (y las secundarias, ver §6). Las no completadas, resaltadas con anillo animado; las completadas, con marca de verificación.
- **Tarjeta de misión** al seleccionar/hover/foco de una chincheta: insignia con inicial, título, descripción corta (de los datos o `// TODO`), etiqueta "NUEVA MISIÓN" si no se ha hecho, y un botón "Iniciar".
- **HUD**: barra de progreso con el %, contador de misiones, contador de coleccionables, botón de silencio, botón de pausa/menú.
- **Menú de pausa** (Esc): Progreso, Coleccionables, Ajustes, Guardar y salir al menú.

### 5.7 Misión (pantalla de contenido)
- Transición de entrada (zoom desde la chincheta o fundido con máscara).
- Cabecera con migas tipo "MISIÓN / SOBRE MÍ", botón "Volver al mapa (Esc)" siempre visible.
- El contenido de la sección reutiliza y **rediseña** los componentes existentes dentro de una "pantalla de juego" (paneles oscuros, tarjetas, tipografía condensada). Puede reorganizarse libremente la composición de cada sección con tal de que **no se pierda contenido**.
- La misión se marca **completada al visitarla** (regla simple, ver §6): al volver al mapa se muestra un **toast "Misión completada"** con sonido y la barra de progreso se anima hasta el nuevo valor.

### 5.8 Final
Al completar las 4 misiones principales: pantalla **"JUEGO COMPLETADO"** (animación tipo "misión cumplida"), resumen (misiones, secundarias, coleccionables, %) y una llamada a la acción grande para **contactar conmigo**. Después se puede seguir explorando el mapa para el 100 %. Al llegar al 100 %: trofeo final y créditos sencillos.

### 5.9 Modo rápido (imprescindible)
Botón visible en el menú y en el mapa: **"Saltar al portafolio completo"**. Muestra todo el contenido en **una sola página con scroll**, sin progreso ni juego, reutilizando los mismos componentes con estilo limpio (equivale al portafolio actual). Pensado para reclutadores y clientes con poco tiempo. No debe contar ni borrar progreso.

## 6. Reglas de juego y progreso

**Estado y guardado**: store global (Zustand con middleware `persist`, o Context + reducer) con `localStorage`, clave versionada `mm-saves-v1`, con **migraciones**. Envuelve el acceso a `localStorage` en `try/catch` (puede fallar). Esquema orientativo:

```ts
interface Save {
  id: number                 // 1..5
  createdAt: string; updatedAt: string
  completedMissions: string[]   // ids de misiones principales
  completedSide: string[]       // ids de proyectos/misiones secundarias
  collectibles: string[]        // ids de coleccionables encontrados
  lastLocation: string          // ruta/misión
}
```

**Misiones**
- **Principales (4)**: Sobre mí, Habilidades, Proyectos, Contacto. Se completan **al abrir su pantalla** (con una pequeña regla anti-trampa opcional: haber estado ≥ 3 s o haber hecho scroll).
- **Secundarias (una por proyecto)**: se generan **automáticamente desde `src/data/projects.ts`** (título y descripción de los datos). Dentro de "Mis proyectos", cada proyecto es una mini-misión que se completa al **abrir su detalle o pulsar "Ver demo"/"Código"**. Pueden aparecer como chinchetas pequeñas agrupadas alrededor de la principal de Proyectos.
- **Coleccionables escondidos (huevos de pascua), 6 en total**: iconos pequeños y discretos (p. ej. mini cubo con M) escondidos en el mapa y en cada misión (y uno en el menú principal activable con un truco como el código Konami). Al encontrarlos: sonido, toast y contador. Cada uno debe poder encontrarse con ratón, táctil **y** teclado (accesible, con `aria-label`). No dan nada material: son logros. Los textos del "recuerdo" de cada uno van como `// TODO` para que los escriba yo.

**Cálculo del porcentaje**: `% = (principales + secundarias + coleccionables completados) / (total de objetivos) × 100`, donde el total se calcula **dinámicamente** (4 + nº de proyectos + 6). "Juego completado" se dispara con las 4 principales; el 100 % exige además secundarias y coleccionables. Redondea siempre el valor mostrado.

## 7. Routing y arquitectura

- `react-router-dom` con `BrowserRouter`. Añade `public/_redirects` con `/* /index.html 200` para Netlify.
- Rutas: `/` (arranque/menú), `/cargar`, `/ajustes`, `/prologo`, `/mapa`, `/mision/sobre-mi`, `/mision/habilidades`, `/mision/proyectos`, `/mision/proyectos/:slug`, `/mision/contacto`, `/completado`, `/rapido`.
- **Enlaces directos compartibles**: si alguien abre `/mision/proyectos` sin partida, se crea una **sesión de invitado** (no ocupa ranura) y se muestra el contenido igualmente. Nadie debe quedarse bloqueado por no haber "empezado" el juego.
- Una **máquina de estados simple** (o rutas + store) para el flujo boot → menú → prólogo → mapa → misión → final.
- `document.title` y meta descripción por ruta; incluye texto real en un `<noscript>` de `index.html` con mi nombre, rol y enlaces para buscadores/lectores sin JS. (Pre-renderizado estático: déjalo anotado como mejora futura.)
- Estructura sugerida: `src/game/` (store, misiones, progreso, coleccionables), `src/audio/`, `src/components/game/`, `src/screens/` (una por pantalla), `src/map/` (SVG, datos de pins, zoom/pan), `src/styles/` por pantalla.
- Mantén tipado estricto (sin `any`) y elimina dependencias que dejen de usarse.

## 8. Animación y audio

**Animación**: GSAP (o Motion) para transiciones entre pantallas (zoom a la chincheta, fundidos con máscara, entradas escalonadas del menú), el contador de progreso y los toasts. Anima solo `transform`, `opacity`, `clip-path` y `filter`. Respeta `prefers-reduced-motion` y el ajuste "reducir movimiento". Limpia timelines/listeners al desmontar (compatible con `StrictMode`).

**Audio**: nada de música/sonidos de Rockstar ni de terceros con copyright. Genera los efectos con **Web Audio API** (osciladores y envolventes en `src/audio/synth.ts`) o usa archivos CC0 con licencia anotada en `docs/licencias.md`. Sonidos: mover menú, seleccionar, atrás, abrir/cerrar mapa, **misión cumplida** (jingle corto ascendente), coleccionable (chime), juego completado. Reglas: **botón de silencio siempre visible** (HUD y menús), ajuste de volumen, preferencia persistente, el audio solo arranca tras la primera interacción, y no hay música de fondo larga (como mucho un ambiente muy suave opcional, desactivado por defecto).

## 9. Accesibilidad, rendimiento y responsive

- Todo jugable con **teclado** (flechas, Enter, Esc, Tab) y con **táctil/ratón**; `focus-visible` claro; roles ARIA para menús, diálogos y toasts (`aria-live`); el mapa tiene alternativa en lista navegable de misiones.
- Contraste AA en todo texto; respeta `prefers-reduced-motion`; el sonido nunca es imprescindible para entender nada.
- Responsive de 360 a 1920 px. En móvil: menús a pantalla completa, mapa con arrastre y pellizco, botones táctiles ≥ 44 px, indicaciones de botones adaptadas (sin "Enter/Esc" en táctil).
- Rendimiento: carga diferida (`React.lazy`) por pantalla, imágenes con dimensiones y `loading="lazy"`, objetivo Lighthouse ≥ 90 en Rendimiento, Accesibilidad y Buenas prácticas.
- El mapa SVG debe ser ligero (formas simples, sin cientos de nodos innecesarios).

## 10. Restricciones

- **No tocar `portfolio-react`** (ver §0).
- Idioma de toda la interfaz: **español**.
- **Sin material de Rockstar/GTA ni de la captura 4**: ni logos, nombres, textos, iconos, arte, sonidos ni código. Solo se imita la *mecánica visual y de interacción*.
- No se pierde contenido: toda la información de `src/data/` debe poder verse tanto en el juego como en el Modo rápido.
- No se inventan datos: lo que falte, `// TODO` visible en la UI de desarrollo y listado en `docs/pendientes.md`.
- Dependencias nuevas permitidas: `react-router-dom`, `zustand`, `gsap` (+ `@gsap/react`), fuentes `@fontsource/*`. Nada de librerías de UI ni de mapas.

## 11. Plan de trabajo (un commit lógico por fase)

- **−1.** Duplicar el proyecto (§0) y comprobar build.
- **0.** Estudio de referencias y `docs/decisiones.md` con el diseño de pantallas (wireframes en texto/Markdown), flujo, modelo de progreso y estructura de carpetas.
- **1.** Fundaciones: `tokens.css`, fuentes, reset, router, layout de "pantalla de juego", store con persistencia y migraciones, módulo de audio.
- **2.** Intro (con desbloqueo de audio) + Menú principal + Ajustes.
- **3.** Pantalla de ranuras (Cargar/Nueva partida) con vista previa y confirmaciones.
- **4.** Prólogo (reutiliza el `Hero`) y transición al mapa.
- **5.** Mapa SVG con zoom/pan, chinchetas, tarjetas de misión, HUD y pausa.
- **6.** Misiones principales: contenido rediseñado de Sobre mí, Habilidades, Proyectos y Contacto + lógica de completado, toasts y barra de progreso.
- **7.** Misiones secundarias (proyectos) y coleccionables.
- **8.** Final: "Juego completado", 100 % y créditos.
- **9.** Modo rápido (página única con scroll).
- **10.** Pulido: audio, `prefers-reduced-motion`, accesibilidad, rendimiento, SEO básico (`title`, meta, `noscript`), `_redirects`.
- **11.** Documentación: `README.md` (cómo ejecutar, cómo editar misiones/coleccionables/colores, cómo volver al portafolio original), `docs/decisiones.md`, `docs/pendientes.md`, `docs/licencias.md`.

## 12. Verificación (no des nada por terminado sin esto)

- `npm run lint` y `npm run build` sin errores ni *warnings* nuevos.
- Recorre con `npm run dev`, en 390 y 1440 px: intro, menú, cargar/nueva partida, ajustes, prólogo, mapa, las 4 misiones, un proyecto, los 6 coleccionables, final, modo rápido, y toma capturas. Consola sin errores.
- Prueba **solo con teclado** y con **táctil** (emulación). Prueba con `prefers-reduced-motion` y con el sonido silenciado.
- Prueba el **guardado**: progreso persistente al recargar, varias ranuras, borrar, nueva partida sobre ocupada, y que un `localStorage` corrupto o desactivado no rompe la app.
- Comprueba que un enlace directo a `/mision/proyectos` funciona sin partida.
- Comprueba que **todo** el contenido original (proyectos, enlaces de demo/repo, certificados, experiencia, habilidades, contacto, redes) aparece en el juego y en el Modo rápido.
- Confirma que `portfolio-react` está **intacto** y su build sigue funcionando.

## 13. Entrega

Responde con: (1) resumen en 8–10 líneas, (2) árbol de carpetas nuevo y lista de archivos clave, (3) cómo ejecutar y cómo volver al portafolio original, (4) decisiones donde elegiste por defecto (especialmente el `layout__home` como Prólogo), (5) `// TODO` y datos pendientes para mí, (6) tres mejoras opcionales siguientes. No pegues el código completo en la respuesta.
