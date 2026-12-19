# Decisiones del rediseño

Referencia: [`referencia-gta-vi.md`](referencia-gta-vi.md) (auditoría de la Fase 0). Criterio general:
**¿se parece más a cómo la web de referencia organiza y presenta la información?** Siempre con mi
contenido, mis imágenes y mi marca, sin material de Rockstar.

---

## 1. Estructura de la página (plan 4b)

Orden final, de arriba abajo, y la equivalencia de cada bloque con la referencia:

| # | Sección (`id`) | Composición | Animación | Equivale en la referencia a… |
|---|---|---|---|---|
| 0 | Intro (`SplashIntro`) | Se mantiene: logo con brillo, zoom y destello | La entrada del hero empieza cuando la intro se desvanece | la capa de carga inicial |
| 1 | ~~Barra de anuncio~~ | **Eliminada** a petición del usuario (era la franja "Disponible para nuevos proyectos →") | — | la franja "ya a la venta" |
| 2 | Cabecera | Logo a la izquierda, enlaces centrados y CTA "Contacto" a la derecha; en móvil, menú a pantalla completa | Se queda fija durante todo el scroll (a petición del usuario) y gana fondo al bajar; el CTA solo aparece cuando el primario del hero sale de pantalla | la cabecera con "Cómpralo ya" y el panel de menú |
| 3 | **Hero** (`home`) | **Mismo reparto**: texto a la izquierda y foto a la derecha; apilado en móvil | Líneas enmascaradas, nombre con degradado animado, foto con revelado `clip-path` y tilt. Al bajar se **fija**, escala a 0.9 y se oscurece mientras la siguiente sección sube por encima | el póster fijado que se aleja |
| 4 | Sobre mí (`about`) | **Sube sobre el hero** (`.section--over`: esquinas curvas, sombra y filo de luz). **Escena a pantalla completa** con la presentación: titular ancho + párrafo grande. Debajo, **trayectoria**: lista fechada de experiencia y formación, e idiomas | La escena se **fija**: el fondo hace zoom inverso 1.14 → 1, las palabras se encienden una a una y al final se reduce a 0.9 con esquinas redondeadas (`clip-path`). La línea de la trayectoria se dibuja (`scaleY`) | la escena "Tráiler" + sinopsis + "Featured News" |
| 5 | Habilidades (`skills`) | Titular + **marquesina infinita** de tecnologías | La marquesina acelera, frena y cambia de sentido con el scroll | la tira "Scroll for more content" |
| 6 | Proyectos (`projects`) | Titular + **2 tarjetas grandes horizontales** (Web SEO y Web GAMER, con la imagen a lados alternos) + **rejilla 2×2** | Revelado por máscara, parallax interior, zoom al pasar el cursor y foco con brillo | las tarjetas de vídeo/promo |
| 7 | Contacto (`contact`) | Bloque final de llamada a la acción con teléfono y email, en píldoras con borde | Titular por líneas; resplandor de ambiente | el bloque de newsletter |
| 8 | Footer | Logo grande centrado, redes en botones circulares, enlaces y copyright | — | el footer con logo, redes y enlaces legales |

**Orden de secciones** (decidido por el usuario): Inicio → Sobre mí → Habilidades → Proyectos →
Contacto, el mismo del portfolio original. El primer rediseño ponía Habilidades y Proyectos antes de
Sobre mí, siguiendo a la referencia. `navLinks` sigue el orden de la página, y el indicador
"Desliza para ver más" del hero lleva a Sobre mí.

**Cambios posteriores, a petición del usuario:**

- Web SEO dejó de ser una escena a pantalla completa y pasó a ser una tarjeta como las demás. El
  efecto de escena fijada se trasladó a "Sobre mí". El fondo de esa escena es el atardecer en CSS y
  no la foto, porque la foto mide 400×400 y se vería pixelada a pantalla completa.
- Se eliminó la sección **Explora** (4 tarjetas de enlace a las demás secciones, que ya enlazan la
  cabecera y el footer).

**Capa de ambiente**: un resplandor fijo detrás del contenido que se enciende y apaga entre
secciones, como el `div` fijo que la referencia anima por opacidad.

## 2. Contenido: qué se conserva y qué se deriva

- **Nada se pierde**: los 6 proyectos (demo y repositorio), los 3 certificados, idiomas, las 2
  experiencias, las tecnologías, teléfono, email y las redes siguen visibles y enlazados. Después, a petición del usuario, se quitó PHP y se añadieron Git, TortoiseGit, Figma, Claude y ChatGPT a Habilidades (Git, Claude y ChatGPT con iconos de Simple Icons, CC0; Figma redibujado a color; TortoiseGit con una tortuga propia, no su logo oficial) y se quitó Instagram.
- **Derivado, no inventado** (`src/data/derived.ts`):
  - Trayectoria: experiencia y certificados ordenados por fecha de inicio. Los certificados sin
    fecha en los datos (Udemy, OpenWebinars) muestran "Certificado" (`// TODO` para fecharlos).
  - Etiquetas de proyecto: las tecnologías que cita su descripción. Web SEO y Web GAMER no citan
    ninguna, así que llevan los lenguajes de sus repositorios públicos en GitHub (HTML, CSS,
    JavaScript). Se excluyen SCSS y Less: tienen tamaños idénticos en ambos repos, señal de una
    librería incluida y no de código propio.
- **Presentación de "Sobre mí"** (`src/data/site.ts`): texto breve en primera persona, pedido por
  el usuario, centrado en su trabajo actual (React y APIs en Calímaco). Sustituye a la frase
  anterior, que encadenaba puestos y fechas.
- **Cifras de Habilidades eliminadas** a petición del usuario (proyectos, tecnologías, años de
  experiencia y formaciones). La sección queda en titular + marquesina.
- **Textos de interfaz nuevos** (no son datos): "Desliza para ver más",
  "Ver demo", "Código" y similares.
- **Erratas del original** ("Apliaciones", "Fubtolistas"…): **no se corrigen**,
  porque el brief pide no reescribir el contenido. Siguen anotadas en `MEJORAS.md`.

## 3. Sistema de diseño

- **Paleta medida, no la aproximada del brief.** La auditoría mostró que la referencia es un
  atardecer **pastel** (rosa `#ffb2c6`, melocotón `#ffd4a8`, crema `#fff9cb`, lila `#ccc2f5`) sobre
  índigo profundo (`#1f1f38 → #0c0d1b`), no cobalto → naranja saturado. Manda la medición. Los tonos
  saturados del brief se mantienen solo como acentos de los degradados grandes (`--cobalt`,
  `--violet`, `--magenta`, `--orange`).
- **Todo color sale de `src/styles/tokens.css`.** Las únicas excepciones son los `rgba()` de velos y
  sombras, que derivan de los mismos tonos (`--ink-*`, `--sunset-*`), y los colores de las palabras
  de la sinopsis, que se interpolan en JS entre `--sunset-pink` y `--sunset-peach` (mismos hex).
- **Tipografías libres** (`@fontsource-variable`, autoalojadas):
  - **Big Shoulders Display**: condensada en mayúsculas, sustituye a la condensada propietaria de
    los titulares.
  - **Figtree**: geométrica, sustituye a la sans del cuerpo.

  No se usa ninguna fuente de Rockstar.
- **Tamaños y radios medidos**:
  - Píldoras con `1000px` de radio; tarjetas con `25.2px`.
  - Titulares condensados con `line-height` 1.0.
  - Sinopsis a 36px; padding de tarjeta grande de 46.8px; altura de tarjeta grande de 420px.
  - Todos los tamaños de letra son fluidos con `clamp()`.
- **Curvas medidas**: `cubic-bezier(.32,.72,0,1)` y `(.42,0,.58,1)`, con 0.3 s y 0.5 s y fundidos de 1 s.
- **Iconos**: subconjunto SVG generado desde Font Awesome Free (CC BY 4.0) en
  `src/components/icons.ts`. Se elimina la dependencia completa de Font Awesome (CSS y fuentes).

## 4. Desviaciones respecto a la referencia o al brief

| Tema | Decisión | Motivo |
|---|---|---|
| Blur de la cabecera | Con **blur y fondo** al hacer scroll | La referencia no tiene blur; el brief lo pide y mejora la legibilidad sobre las imágenes |
| Lenis | **No se usa** (era opcional) | ScrollTrigger con el scroll nativo basta; Lenis añade peso y complica el foco, las anclas y el movimiento reducido |
| Botón primario | Un único estilo pastel con degradado que se desplaza | La referencia usa rosa liso; el degradado da algo de vida sin inventar colores |
| CTA de la cabecera | Solo visible cuando el primario del hero está fuera de pantalla y Contacto no está a la vista | Como la referencia, nunca hay dos primarios visibles a la vez |
| Logo | Redibujado en **SVG**; marco, losa, glifo y brillo salen de variables (`--logo-*`) | El brief exige que el color de la intro y del logo venga de variables. Por defecto, losa atardecer; los verdes originales (`#2bdcc2 → #067865`) están anotados en `tokens.css` |
| Favicon | El logo actual (atardecer): `public/favicon.svg`, con `favicon-32.png` y `apple-touch-icon.png` de respaldo | A petición del usuario. Un favicon no puede leer `var()`, así que el SVG es una copia estática de `BrandLogo.tsx` con los valores de `tokens.css`; si cambian esos tokens hay que actualizarlo y regenerar los PNG |
| Redes | Solo LinkedIn y GitHub | Instagram se quitó a petición del usuario |
| Orden de secciones | Sobre mí justo después del hero, como en el original | Lo pidió el usuario; véase §1 |
| Scroll al recargar | **Siempre empieza en Inicio** (a petición del usuario): `history.scrollRestoration = 'manual'` en línea en el `<head>`, `scrollTo(0, 0)` en `main.tsx` y `overflow-anchor: none` | La restauración del navegador llegaba antes que las secciones diferidas y los pin de GSAP, y la página saltaba (por ejemplo, de Contacto a Inicio y luego a Sobre mí) |
| Escena de "Sobre mí" | Sin elementos enfocables dentro; el titular se ve desde el principio y las palabras arrancan atenuadas, no ocultas | Al llegar desde el menú, la sección ya se lee aunque no se haga scroll |
| Carga diferida | Todo lo que va bajo el hero (secciones, footer, ambiente) se carga con `React.lazy` en otro chunk (`BelowFold.tsx`); al montarse, App vuelve a enganchar los observadores y llama a `ScrollTrigger.refresh()` | El primer render solo necesita cabecera y hero. El chunk es pequeño (≈4.5 kB comprimido): el grueso del bundle es React DOM + GSAP, que el hero necesita desde el inicio |
| Open Graph | `og:*` + `twitter:card` con `public/og-image.jpg` (1200×630, captura del hero) | `og:url`, `og:image` (absoluta) y `canonical` apuntan a `https://mariomateosweb.netlify.app/`; si cambia el dominio hay que actualizarlos |
| Movimiento reducido | Sin intro, sin pins, sin marquesina (rejilla estática), texto escrito fijo, transiciones a 0 s | `prefers-reduced-motion` |
| Repositorio git | Repo propio en `portfolio-react/` (rama `main`) | El repo superior es la carpeta de usuario y no debe usarse |

## 5. Animación: reglas que se siguieron

- Solo se anima `transform`, `opacity`, `clip-path` y `filter`.
- Todo va dentro de `useGSAP` + `gsap.matchMedia()`, así que se revierte al desmontar (StrictMode)
  y respeta el movimiento reducido.
- **Siempre `fromTo` con valores finales explícitos y `clearProps`.** Con StrictMode el efecto se
  monta dos veces, y un `.from()` puede leer como destino un valor que aún está en transición CSS.
  Pasó con el CTA del hero, que se quedaba 30 px desplazado.
- El zoom del hover usa la propiedad CSS `scale`, no `transform`, para sumarse al parallax de GSAP
  sin pisarlo.
- `ScrollTrigger.refresh()` tras `document.fonts.ready` y `load`. Las imágenes reservan su caja con
  `width`/`height` o `aspect-ratio`.

## 6. Imágenes

- Capturas de proyectos y foto convertidas a **WebP** (1600 y 800 px; foto a 400 px) con `srcset`/`sizes`, `loading="lazy"` y `decoding="async"`.
- La foto del hero usa `fetchpriority="high"`.
- Se borraron los PNG/JPG sustituidos; los originales se pueden recuperar del historial de git
  (commit `d6910ef`).
- Se conservan los archivos de logo del usuario (`logo*.jpg/png/svg`).

## 7. Valores de la Fase 0 sin verificar

- **Titular ancho de escena** (≈56 px, tracking ≈0.2em) y **texto de la franja de anuncio**
  (≈15 px, tracking ≈0.25em): estimados a partir de capturas, porque esos textos de la referencia
  son imágenes o SVG y no se pueden medir en el DOM.

## 8. Verificación (Fase 10)

- `npm run lint` sin avisos; `npm run build` sin errores.
- Recorrido con Playwright (Chrome) en dev, a 360, 390, 768, 1024, 1440 y 1920 px, normal y con
  movimiento reducido:
  - 0 errores de consola y 0 desbordamiento horizontal.
  - Un único `h1` y todas las imágenes con `alt`.
  - Los 22 enlaces del original presentes.
  - La navegación lleva a cada sección y la marca como activa.
  - El menú móvil enfoca el primer enlace, Esc lo cierra y devuelve el foco, y Tab queda atrapado
    dentro.
- Lighthouse sobre la build de producción:

  | Categoría | Móvil | Escritorio |
  |---|---|---|
  | Rendimiento | 96–99 (varía entre pasadas por el TBT) | 100 |
  | Accesibilidad | 100 | 100 |
  | Buenas prácticas | 100 | 100 |
  | SEO | 100 | 100 |
