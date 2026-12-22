# PROMPT: rediseño del portafolio con estética GTA VI (Rockstar Games)

Actúa como un **Senior Creative Frontend Engineer / Motion Designer** especializado en landing pages cinematográficas con React, CSS moderno y animación por scroll. Vas a rediseñar por completo la apariencia de mi portafolio personal para que **se sienta como la web de GTA VI de Rockstar Games** (https://www.rockstargames.com/VI), pero con **mi contenido, mis imágenes y mi marca**.

Trabaja de forma autónoma, por fases, verificando cada una. No me hagas preguntas salvo que algo bloquee de verdad: si dudas, elige la opción más cercana a la referencia y déjalo anotado en `docs/decisiones.md`.

---

## 1. Contexto del proyecto (léelo antes de tocar nada)

- Ruta: `C:\Users\msi\Desktop\Proyectos\Personales\portfolio-react`
- Stack actual: **React 19 + Vite 8 + TypeScript**, **CSS plano** (sin MUI, sin Tailwind). Scripts: `npm run dev`, `npm run build` (`tsc -b && vite build`), `npm run lint` (oxlint). Hay `patch-package` en `postinstall` y una carpeta `patches/`: no la rompas.
- Dependencias actuales: `typed.js`, `vanilla-tilt`, `particles.js`, `@fortawesome/fontawesome-free`.
- Estructura:
  - `src/App.tsx` monta: `SplashIntro`, `Header`, `Hero`, `About`, `Skills`, `Projects`, `Contact`, `Footer`.
  - `src/components/*.tsx` (componentes), `src/data/*.ts` (contenido: `projects`, `skills`, `certificates`, `experience`, `contact`, `socials`, `navLinks`, `typedStrings`, tipos en `types.ts`), `src/hooks/*` (`useTyped`, `useTilt`, `useParticles`, `useSmoothScroll`), `src/config/*`, `src/styles/{styles,reset,responsive,splash}.css`.
- Contenido real que debe seguir existiendo: hero con "Hola!, Me llamo Mario Mateos" + texto tipeado (Desarrollador Frontend, Diseñador Web, …), foto `yo.jpg`, redes (LinkedIn, GitHub, Instagram), sección Sobre mí (certificados + experiencia), Habilidades (iconos de tecnologías), 6 proyectos con enlace a demo y repositorio, Contacto y Footer.
- **El contenido vive en `src/data/`. No lo reescribas ni lo inventes: cámbiale solo la presentación.** Si necesitas campos nuevos (p. ej. `year`, `tags`), añádelos a `types.ts` y rellénalos con datos que ya existan o con valores neutros marcados `// TODO`.

## 2. Qué debes conservar sí o sí

1. **La intro de entrada con mi logo** (`SplashIntro.tsx` + `splash.css`): logo que aparece con brillo, zoom y destello, y luego da paso a la web. Se mantiene el efecto y el concepto; solo adapta el fondo y los colores al nuevo sistema visual. El logo actual es `src/assets/img/logo.png` (cubo con M, cuadrado redondeado, verde). **Todo el color de la intro y del logo debe salir de variables CSS** para poder cambiarlo después sin tocar el componente.
2. **La distribución del `layout__home`**: texto a la izquierda (saludo, nombre, texto tipeado, botón "Sobre mí", redes) y foto a la derecha, a dos columnas en escritorio (≈50 % / 50 %) y apilado en móvil. Puedes cambiar proporciones, tamaños, tipografía, fondo y efectos, pero **no la disposición**. Mantén `typed.js` y el efecto tilt de la foto.
3. Los datos, enlaces y textos en español.

## 2.1 Libertad para reestructurar (todas las secciones excepto `layout__home`)

**Solo el hero (`layout__home`) tiene la estructura fijada.** En el resto (Sobre mí, Habilidades, Proyectos, Contacto, Footer) tienes **libertad total para cambiar cómo están organizadas**, con el objetivo de que la web completa se parezca en composición y ritmo a la página de GTA VI, no solo en colores.

Esto significa que puedes, y se espera que lo hagas donde mejore el parecido:

- **Reordenar, fusionar, dividir o renombrar secciones** (p. ej. unir Sobre mí + certificados + experiencia en un único bloque tipo "sinopsis" y lista fechada, o separar Proyectos en "destacados" y "resto").
- **Cambiar la maquetación**: pasar de bloques centrados a secciones a pantalla completa, rejillas asimétricas, bloques que alternan imagen/texto, tarjetas de distintos tamaños (una grande + varias pequeñas), tiras horizontales, secciones fijadas (*pin*), etc.
- **Cambiar el orden de lectura** y el ritmo vertical: alternar secciones oscuras con secciones de degradado a sangre, y separar con transiciones (máscaras, curvas, degradados) en vez de cortes rectos.
- **Crear, renombrar o eliminar componentes** en `src/components/` y reorganizar los CSS por sección. Actualiza `navLinks`, los `id` de sección y `useSmoothScroll` si cambian.
- **Añadir elementos de apoyo propios de esa web** que no existen en mi portafolio pero que encajan con mi contenido: titulares gigantes de transición entre secciones, cifras destacadas (años de experiencia, nº de proyectos, tecnologías) calculadas a partir de `src/data/`, una banda de "Disponible para proyectos", un bloque final de llamada a la acción, etc.

Límites de esa libertad:

1. **No se pierde contenido**: toda la información de `src/data/` (proyectos, enlaces de demo y repo, certificados, experiencia, habilidades, contacto, redes) debe seguir visible en algún sitio y accesible desde la navegación.
2. **No se inventan datos**: cifras, fechas o textos nuevos deben derivarse de lo que ya existe o ir marcados con `// TODO` para que yo los revise.
3. **La navegación sigue funcionando** (enlaces de la cabecera, scroll suave y sección activa) con la nueva estructura.
4. Documenta en `docs/decisiones.md` qué estructura nueva elegiste para cada sección, con una frase de justificación ("equivale a la sección X de GTA VI").

Criterio de decisión cuando dudes: **¿se parecería más a cómo la web de GTA VI organiza y presenta esa información?** Si sí, hazlo.

## 3. Referencia: qué es la web de GTA VI y qué hay que imitar

Esto es lo que se sabe de la página. **No te fíes de mi descripción para los valores exactos**: ver Fase 0.

**Estructura observada (de arriba abajo):** barra de anuncio superior con enlace → cabecera con botón de compra destacado y menú expandible → hero a pantalla completa con póster, logo y titular ("Welcome to Leonida"), botones y etiquetas de plataforma → tira de imágenes/escenas con la indicación "Scroll for more content" → tarjetas de vídeo (miniatura + "Watch/Play") → promos de producto con "Learn more" → bloque de sinopsis con titular y texto corto → tarjetas de enlace a secciones (Música, Capturas, Descargas, Personas y lugares…) con título, frase y acción → tienda con tarjetas → noticias en lista fechada → bloque de newsletter → footer con redes sociales y legal.

**Lenguaje visual:** degradado icónico de **azul cobalto arriba → magenta → rosa intenso → naranja quemado abajo** (la paleta atardecer de Vice City), mezclado con mucho fondo oscuro/imagen a sangre y tipografía grande y contundente. La web destaca por un **uso extremo de animaciones ligadas al scroll, con degradados y máscaras (masking)**: elementos que se revelan, se recortan y se transforman mientras haces scroll.

## 4. Fase 0 — Auditoría de la referencia (obligatoria, antes de escribir código)

1. Abre https://www.rockstargames.com/VI con el navegador disponible (Chrome/browser tools) y **extrae valores reales** con DevTools/`getComputedStyle`: colores (hex/gradientes), `font-family`, tamaños y pesos de títulos y párrafos, `letter-spacing`, radios, sombras, alturas de cabecera y botones, duraciones y `easing` de transiciones, y cómo se comporta cada sección al hacer scroll (qué se fija, qué se enmascara, qué hace parallax).
2. Graba o captura el comportamiento en escritorio (1440) y móvil (390). Si la web bloquea el acceso, trabaja con capturas que te dé yo; si no hay ninguna, usa los valores de §5 y §6 como aproximación y márcalos como "no verificados".
3. Guarda el resultado en `docs/referencia-gta-vi.md` (tokens, tabla de animaciones, capturas, enlaces). Este documento manda sobre los valores aproximados de este prompt.

## 5. Sistema de diseño (valores de partida; sustitúyelos por los reales de la Fase 0)

Crea `src/styles/tokens.css` con variables CSS y haz que **todo** el CSS las use (cero colores sueltos en componentes).

**Color**
```css
:root {
  /* base oscura cinematográfica */
  --ink-950: #07070d;
  --ink-900: #0b0b14;
  --ink-800: #12121e;
  --ink-700: #1b1b2b;
  --text: #f6f3ff;
  --text-muted: rgba(246, 243, 255, .68);
  --line: rgba(255, 255, 255, .12);

  /* atardecer Vice City (de arriba abajo) */
  --cobalt:  #2146c7;
  --violet:  #7a3fd1;
  --magenta: #d6279b;
  --hot-pink:#ff4f8b;
  --orange:  #ff7a3a;

  --grad-sunset: linear-gradient(180deg, var(--cobalt) 0%, var(--magenta) 45%, var(--hot-pink) 70%, var(--orange) 100%);
  --grad-sunset-x: linear-gradient(90deg, var(--cobalt), var(--magenta), var(--hot-pink), var(--orange));

  /* el verde de mi marca actual, solo como acento puntual (opcional) */
  --brand-teal: #01A58F;
}
```
Reglas: fondo general oscuro; el degradado se usa en **titulares clave, bordes, botón principal, fondos de sección protagonista, brillos y la intro**; nunca más de un degradado "gritón" a la vez en pantalla. Cuida el contraste AA del texto sobre fondos con degradado (añade capa oscura o `text-shadow` suave si hace falta).

**Tipografía**: titulares en mayúsculas, muy pesados, anchos o condensados según el titular, interlineado ajustado (≈0.95) y `letter-spacing` ligeramente negativo en tamaños grandes. Cuerpo limpio y legible. Las fuentes de Rockstar son propietarias: **no las uses ni las imites con archivos copiados**; elige alternativas libres con carácter similar (p. ej. *Archivo* variable con ejes de anchura y peso, *Anton* o *Bebas Neue* para condensada, *Inter* para cuerpo), autoalojadas con `@fontsource` o en `src/assets/fonts` (ya existe Montserrat local). Escala fluida con `clamp()`.

**Forma y profundidad**: botones tipo píldora; tarjetas con radio grande (≈20–28 px), borde de 1 px `--line`, fondo `--ink-800`, y brillo de degradado al pasar el cursor; sombras largas y difusas de color (no grises); `backdrop-filter: blur` en cabecera al hacer scroll; ruido/grano muy sutil opcional sobre fondos oscuros.

## 5.1 Componentes (equivalencias con la web de referencia)

- **Botón primario**: píldora con degradado `--grad-sunset-x`, texto claro, sin borde; hover: el degradado se desplaza (`background-position`), sube 2 px, la flecha se desliza a la derecha. Solo **un** primario por vista.
- **Botón secundario**: píldora transparente con borde `--line`; hover: borde y texto en degradado.
- **Cabecera**: transparente sobre el hero; al bajar pasa a fondo oscuro translúcido con blur y se **oculta al bajar y reaparece al subir**. Logo a la izquierda (mi logo), enlaces en el centro/derecha y CTA "Contacto" como botón primario. En móvil, menú a **pantalla completa** con enlaces enormes que entran escalonados.
- **Barra de anuncio superior** (equivale a "GTA VI Out Now"): una línea fina, p. ej. "Disponible para nuevos proyectos →" enlazada a Contacto. Puede cerrarse.
- **Tarjetas de proyecto** (equivalen a las "video cards"): imagen grande 16:10 con zoom suave al hover, etiqueta/año, título, descripción corta y dos acciones "Ver demo" y "Código". Entrada con revelado por máscara.
- **Tarjetas de enlace** (equivalen a Música/Capturas/Descargas…): accesos grandes a Sobre mí, Habilidades, Proyectos y Contacto con título, frase y flecha.
- **Lista fechada** (equivale a "Featured News"): la experiencia y los certificados en una lista cronológica limpia con fecha a la izquierda, línea vertical y entrada escalonada.
- **Tira de tecnologías** (equivale a la tira de logos): los iconos de `skills` en un **carrusel infinito** horizontal cuya velocidad reacciona al scroll, en escala de grises que recuperan color al hover.
- **Footer**: redes en botones circulares con borde en degradado al hover, enlaces y copyright.

## 6. Animaciones (lo más importante: cópialas en espíritu y en técnica)

Usa **GSAP + ScrollTrigger** (`npm i gsap`; opcional `@gsap/react` y `lenis` para scroll suave). Alternativa si lo prefieres: Motion (`motion`) o CSS `animation-timeline: scroll()/view()` con *fallback*. Elige una y úsala de forma consistente. Anima solo `transform`, `opacity`, `clip-path` y `filter` (rendimiento).

1. **Intro (se mantiene)**: logo con brillo → zoom → desaparece. Al terminar, el hero **no aparece de golpe**: sus elementos entran en secuencia.
2. **Hero**: titular en **líneas enmascaradas** (cada línea sube desde una máscara `overflow:hidden`), el nombre con **texto en degradado** animado, el texto tipeado se mantiene, la foto entra con **revelado `clip-path`** y conserva el tilt. Fondo: sustituye `particles.js` por un **degradado atardecer** de fondo con capas que se mueven en parallax muy lento y un velo oscuro inferior. Indicador "Desliza para ver más" con línea/flecha animada abajo.
3. **Transición hero → siguiente sección ligada al scroll** (lo más parecido a la referencia): al bajar, el hero se **reduce ligeramente y se oscurece** mientras la siguiente sección sube por encima; la foto se desplaza más lento que el texto (parallax).
4. **Revelados por máscara**: imágenes y tarjetas pasan de `clip-path: inset(100% 0 0 0)` a `inset(0)` con `scale` 1.15 → 1 al entrar en viewport, con `ease` suave (`power3.out`), escalonado entre elementos.
5. **Titulares de sección**: entran palabra a palabra o por línea; opcionalmente un **titular gigante fijado (pin)** que cambia de color/degradado mientras se recorre la sección.
6. **Sobre mí**: bloque tipo "sinopsis" con titular grande y párrafo que se **ilumina palabra a palabra** según el scroll; la lista fechada de experiencia con la línea vertical que se va dibujando (`scaleY`).
7. **Proyectos**: rejilla de tarjetas con hover de degradado; en escritorio, opcionalmente una **sección fijada con scroll horizontal** de tarjetas (solo si no empeora la accesibilidad ni el móvil).
8. **Tira de tecnologías**: marquesina infinita que acelera/frena y cambia de sentido con la velocidad del scroll.
9. **Cabecera**: ocultar/mostrar al hacer scroll y subrayado animado en el enlace activo (según la sección visible).
10. **Micro-interacciones**: hover de botones y tarjetas, cursor `pointer` coherente, `focus-visible` con anillo en degradado.

**Obligatorio**: respeta `prefers-reduced-motion: reduce` (sin parallax, sin pines, entradas con simple fundido o sin animación); limpia los `ScrollTrigger`/listeners al desmontar (compatible con `StrictMode`); `ScrollTrigger.refresh()` tras cargar fuentes e imágenes; sin saltos de layout (reserva `aspect-ratio`).

## 7. Mapa de secciones (referencia → mi portafolio)

Este mapa es una **propuesta de partida, no una obligación**: salvo el hero, puedes reorganizar las demás secciones como indica §2.1 si así se acercan más a la estructura real de la web de GTA VI que hayas visto en la Fase 0.

| Referencia GTA VI | En mi web |
|---|---|
| Barra de anuncio | "Disponible para proyectos" → Contacto |
| Hero con póster y titular | `layout__home` (mismo reparto texto izquierda / foto derecha) |
| Tira "Scroll for more" + logos | Indicador de scroll + marquesina de tecnologías (`skills`) |
| Sinopsis | Sobre mí: bio corta en grande + certificados |
| Tarjetas de vídeo / promos | Proyectos (`projects`) con "Ver demo" y "Código" |
| Tarjetas de enlace a secciones | Accesos a Sobre mí / Habilidades / Proyectos / Contacto |
| Noticias (lista fechada) | Experiencia laboral (`experience`) |
| Newsletter | Bloque grande de contacto con CTA y datos (`contact`) |
| Footer con redes | Footer con `socials` |

## 8. Reglas y restricciones

- **Propiedad intelectual**: recrea el *estilo* (degradado, ritmo, composición, tipos de animación). **No uses ni copies** logos, marcas, nombres, arte, capturas, vídeos, textos ni fuentes de Rockstar/GTA, ni el código fuente de su web. Todo el material visual debe ser mío (`yo.jpg`, capturas de mis proyectos, mi logo) o libre de derechos.
- Mantén el **idioma español** en toda la interfaz.
- Mantén `src/data/` como fuente de contenido y tipado estricto (sin `any`).
- Dependencias nuevas permitidas: `gsap` (+ `@gsap/react`), opcionalmente `lenis` y una fuente `@fontsource`. Elimina lo que deje de usarse (`particles.js` y su hook/config si ya no se usan). No añadas librerías de UI.
- CSS: variables en `tokens.css`; organiza en archivos por sección (`hero.css`, `header.css`, `cards.css`, …) en vez de seguir engordando `styles.css`; sin `!important`.
- Accesibilidad: HTML semántico, un solo `h1`, contraste AA, navegación por teclado y `focus-visible`, `alt` en imágenes relevantes, `aria-label` en botones de icono, menú móvil operable con teclado (Esc para cerrar).
- Rendimiento: objetivo Lighthouse ≥ 90 en Rendimiento, Accesibilidad y Buenas prácticas; imágenes con `loading="lazy"`, `decoding="async"`, dimensiones explícitas y formatos modernos si es viable; evita animar propiedades que provoquen *layout*.
- Responsive: 360, 390, 768, 1024, 1440 y 1920 px sin desbordes. El layout del hero se apila en móvil con la foto debajo del texto.

## 9. Plan de trabajo (haz commit lógico al final de cada fase)

0. **Auditoría** de la referencia → `docs/referencia-gta-vi.md`.
1. **Fundaciones**: `tokens.css`, fuentes, reset, fondo global oscuro, tipografía base, utilidades (`.container`, `.btn`, `.card`, `.eyebrow`, `.title-xl`).
2. **Cabecera + barra de anuncio + menú móvil** a pantalla completa.
3. **Hero** (mismo reparto) + adaptación de `SplashIntro` + entrada secuenciada tras la intro.
4. **Motor de scroll**: Lenis (si se usa), registro de GSAP, hook reutilizable `useReveal`/`useParallax`/`useMarquee` con limpieza correcta.
4b. **Plan de estructura**: antes de maquetar las demás secciones, escribe en `docs/decisiones.md` la nueva estructura propuesta (orden, composición y animación de cada sección excepto el hero) apoyada en lo que viste en la Fase 0, y después impleméntala.
5. **Sobre mí** (sinopsis + lista fechada de experiencia + certificados), con la estructura decidida en 4b.
6. **Habilidades** (marquesina) y **Proyectos** (tarjetas con revelado y hover).
7. **Contacto + Footer** y tarjetas de enlace a secciones.
8. **Pulido**: tiempos y `easing` coherentes, `prefers-reduced-motion`, accesibilidad, rendimiento, pruebas por breakpoint.
9. **Documentación**: `docs/decisiones.md` (qué se imitó, qué se cambió y por qué) y actualiza `README.md` con cómo ajustar colores y animaciones.

## 10. Verificación (no des nada por terminado sin esto)

- `npm run lint` y `npm run build` sin errores ni *warnings* nuevos.
- Arranca `npm run dev`, recorre la página completa en 390 y 1440 px y toma capturas de: intro, hero, cada sección, menú móvil y estados hover/focus. Revisa la consola: sin errores.
- Comprueba con `prefers-reduced-motion` activado.
- Comprueba que **todas** las secciones, enlaces (demos, repos, redes, contacto) y textos originales siguen presentes.
- Comprueba que la nueva estructura de las secciones (§2.1) no ha dejado contenido huérfano ni enlaces rotos y que la navegación y la sección activa funcionan.
- Lista de comprobación final contra §2 (se conserva intro con logo y reparto del hero), §2.1 (sin pérdida ni invención de contenido) y §8 (nada de Rockstar/GTA copiado).

## 11. Entrega

Al terminar, responde con: (1) resumen de lo hecho en 8–10 líneas, (2) lista de archivos creados/modificados/eliminados, (3) valores de la Fase 0 que no pudiste verificar, (4) decisiones donde tuviste que elegir, y (5) 3 mejoras opcionales siguientes. No pegues el código completo en la respuesta: está en el repositorio.
