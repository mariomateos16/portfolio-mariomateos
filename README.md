# Portafolio | Mario Mateos WEB (React)

Portafolio personal en **Vite + React + TypeScript**, con CSS propio y animaciones de **GSAP +
ScrollTrigger**. La estética se inspira en la web de presentación de un videojuego: atardecer
pastel sobre índigo, titulares condensados y escenas que se fijan con el scroll. Todo el contenido,
las imágenes y la marca son propios.

- Decisiones de diseño y estructura: [docs/decisiones.md](docs/decisiones.md)
- Auditoría de la referencia (Fase 0): [docs/referencia-gta-vi.md](docs/referencia-gta-vi.md)
- Pendientes: [MEJORAS.md](MEJORAS.md)

## Ejecutar

```bash
npm install      # postinstall ejecuta patch-package (hoy no hay parches en patches/)
npm run dev
npm run build    # tsc -b && vite build → dist/
npm run preview
npm run lint     # oxlint
```

## Estructura

```
src/
├─ main.tsx         fuentes → tokens → base → estilos por sección → <App/>
├─ App.tsx          intro, barra de anuncio, cabecera y hero; el resto llega con React.lazy
├─ components/      BelowFold (secciones bajo el hero, chunk aparte), Hero, Skills,
│                   Projects (+ ProjectCard), About (escena fijada + trayectoria),
│                   Contact, Footer, Header + MobileMenu, SplashIntro,
│                   BrandLogo (logo SVG), Icon + icons.ts, AmbientBackground…
├─ data/            contenido tipado; derived.ts ordena la trayectoria a partir de los datos
├─ hooks/           useReveal, useMarquee, useCardFocus, useSmoothScroll, useActiveSection,
│                   useHeaderScrolled, useTyped, useTilt, useInView, useReducedMotion
├─ lib/             gsap.ts (registro de plugins y constantes), intro.ts
├─ config/          opciones de Typed y VanillaTilt
└─ styles/          tokens.css, base.css y un archivo por sección
```

## Cómo ajustar los colores

Todo color está en **`src/styles/tokens.css`**; no hay colores sueltos en el resto del CSS.

- **Fondo y tarjetas**: `--ink-*`, `--grad-page`, `--grad-card`.
- **Acentos pastel**: `--pink`, `--peach`, `--cream`, `--lilac`, `--lime`, `--mint`.
- **Degradados de texto y botones**: `--grad-text`, `--grad-pastel-x`, `--grad-sunset`.
- **Logo e intro**: `--logo-frame`, `--logo-tile-from`, `--logo-tile-to`, `--logo-glyph`,
  `--logo-glow`, `--splash-bg`, `--splash-aura`, `--splash-shine`.
  Para volver al logo verde original: `--logo-tile-from: #2bdcc2; --logo-tile-to: #067865;`.
- **Tipografías**: `--font-display` y `--font-body`.
- **Radios**: `--radius-pill` y `--radius-card`.

## Cómo ajustar las animaciones

- **Curvas y duraciones globales**: `EASE` en `src/lib/gsap.ts` (GSAP) y `--ease-*` / `--dur-*` en
  `tokens.css` (CSS).
- **Revelados declarativos** (`src/hooks/useReveal.ts`), que se activan con atributos en el JSX:
  - `data-reveal="mask"`: máscara `clip-path` con la imagen de 1.15 a 1.
  - `data-reveal="up"`: sube con fundido.
  - `data-reveal="line"`: titular por líneas.
  - `data-parallax="6"`: parallax interior del ±6 %.

  Los puntos de disparo (`start`) están en ese mismo archivo.
- **Hero** (`components/Hero.tsx`): la línea de tiempo de entrada (tras la intro) y la de salida
  (fijado, escala 0.9 y oscurecido; `end: '+=100%'`).
- **Escena de "Sobre mí"** (`components/About.tsx`): zoom del fondo 1.14 → 1, encendido de
  palabras y salida (escala 0.9 + esquinas con `clip-path`). La duración del fijado es `+=160%` en
  escritorio y `+=110%` en móvil.
- **Tarjetas grandes de proyectos**: `WIDE_COUNT` en `components/Projects.tsx`.
- **Marquesina** (`hooks/useMarquee.ts`): velocidad base y reacción a la velocidad del scroll.
- **Intro** (`components/SplashIntro.tsx` + `styles/splash.css`): `DURATION` y `HANDOFF` deben
  coincidir con `--splash-duration`.
- **Movimiento reducido**: todo se registra con `gsap.matchMedia(MOTION_OK)`, así que con
  `prefers-reduced-motion: reduce` no se crea ninguna animación de scroll.
