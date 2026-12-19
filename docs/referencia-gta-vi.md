# Auditoría de la referencia: rockstargames.com/VI

Fecha de la auditoría: 2026-12-18. Navegador: Chrome (Playwright, `locale es-ES`) a **1440×900** y **390×844**.
Método: `getComputedStyle` sobre todos los elementos, más muestreo de `transform`, `opacity`, `filter`,
`clip-path` y `mask` cada medio viewport de scroll.

> **Propiedad intelectual.** Este documento recoge solo *valores medidos* (colores, tamaños,
> tiempos) y *patrones* de composición y animación. No se ha copiado código, fuentes, imágenes ni
> textos de Rockstar. Las capturas están en `docs/_capturas-referencia/`, que **no se versiona**
> (está en `.gitignore`): son material de terceros y solo sirven de consulta local.

Todos los valores de esta página están **verificados** salvo los marcados *(no verificado)*.

---

## 1. Estructura observada (de arriba abajo, escritorio)

| # | Bloque | Composición | Comportamiento al hacer scroll |
|---|---|---|---|
| 0 | Intro de carga | Capa fija `data-loading` que tapa la página hasta que carga | Fundido de salida |
| 1 | Barra de anuncio | 60 px, degradado pastel lila→melocotón con siluetas, texto en mayúsculas con mucho espaciado (morado oscuro) | Se va con el scroll |
| 2 | Cabecera | Logo a la izquierda; botón píldora rosa "Cómpralo ya" + hamburguesa a la derecha. **Sin enlaces visibles, sin blur, fondo transparente** | Fija. El CTA aparece cuando el del hero sale de pantalla |
| 3 | Hero póster | Póster enmarcado centrado (~1066 px). Debajo: "YA DISPONIBLE" + subtítulo lila, CTA píldora rosa centrado y plataformas a la derecha. Chevron hacia abajo | **Fijado**: el póster escala a **0.9** y se desvanece; el logo queda atenuado (opacidad 0.2→0.5) mientras entra lo siguiente |
| 4 | Escena "Tráiler" | Imagen a sangre a pantalla completa. Antetítulo condensado y titular **ancho con mucho tracking** centrado arriba. Botón circular de reproducir (106 px, blanco translúcido) | **Fijada ~3 viewports**: la imagen hace zoom **1.138→1.0**, el bloque escala **1→0.9**, título y botón hacen fundido de entrada y salida |
| 5 | Tarjetas de vídeo | 1 tarjeta grande horizontal (1050×420) + 3 verticales (335×457) | Imagen interior con parallax **±23 px** y `scale 1.08–1.1`. La tarjeta centrada gana un **brillo `drop-shadow`** |
| 6 | Promos de producto | Tarjetas de 1050 px de ancho, texto a un lado, botón pastel | Igual que 5; el botón escala 0.985→1 al entrar |
| 7 | Escenas de vídeo/canvas | Medios a pantalla completa | `scale 1→1.1` progresivo y `brightness 0.2→1`; salen desplazándose |
| 8 | Sinopsis | Titular rosa grande en caja mixta + párrafo de 36 px con **texto en degradado** rosa→melocotón | Fundido de entrada y `brightness 0.8→1` |
| 9 | Tarjetas de enlace | Tarjetas a todo el ancho (1050×420): antetítulo, titular condensado amarillo pálido, frase y botón pastel | Parallax interior y brillo, como en 5 |
| 10 | Tienda | Titular melocotón "Comprar" + "Ver todo →", tarjetas a 2 columnas | — |
| 11 | Noticias | 3 tarjetas: imagen + título lavanda + fecha lila | — |
| 12 | Footer | Logo centrado, bloque newsletter en **píldora con borde**, iconos sociales pequeños, enlaces legales | — |

**Capa de ambiente fija**: un `div` `position: fixed` (100vw × 2160 px) cuya opacidad oscila
(0 → 0.5 → 1) al pasar de una sección a otra. Es el resplandor de color que se ve detrás de las
tarjetas.

**Menú** (`aria-haspopup="dialog"`): panel a pantalla completa. A la izquierda, el logo grande
sobre un resplandor radial morado; a la derecha (~576 px), los enlaces en **condensada en
mayúsculas a 54 px** (39 px en móvil). El activo va en amarillo pálido `#fff9cb` y el resto en
lila `#ccc2f5`. Cierre con botón circular "×".

## 2. Tokens de color (verificados)

| Uso | Valor |
|---|---|
| Fondo de página (degradado 189°) | `#1f1f38` 0.55% → `#18182d` 30% → `#111222` 65% → `#0c0d1b` 100% |
| Fondo de tarjeta (degradado vertical) | `#38365d` 0% → `#2f2e52` 30% → `#252644` 65% → `#1f1f38` 100% |
| Tonos de tarjeta (según el contenido) | `#4b2f54` (ciruela), `#243152` (azul), `#31223e` (berenjena), `#2c3868` (índigo), `#162623` (verde) |
| Titulares condensados | `#fff9cb` (amarillo pálido) |
| Texto secundario y fechas | `#ccc2f5` (lila) |
| Títulos de noticia | `#e5ddff` (lavanda) |
| Titular "Comprar" | `#ffd4a8` (melocotón) |
| Botón primario (CTA) | fondo `#ffb2c6` (rosa pastel), texto `#0f0c1a` |
| Otros botones pastel | `#ffd4a8` melocotón, `#e6ffa3` lima, `#ffb5c8` rosa |
| Acentos puntuales | `#b8f0ea` menta, `#fee8ea` rosa muy claro |
| Texto en degradado (sinopsis) | `linear-gradient(0deg, #fec497 10%, #e9639b 100%)` (melocotón abajo → rosa arriba) |
| Resplandor atardecer | `radial-gradient(circle, #ffbcb0 0%, #ca89b9 50%, #8b6fb3 100%)` |
| Botón circular de reproducir | `rgba(17,17,23,.2)` + texto `rgba(255,255,255,.9)` |
| Sombra del CTA (resplandor rosa) | `0 2px 53px rgba(255,179,199,.18)`, que sube a `.29` en hover |
| Brillo interior | `inset 0 0 50px rgba(255,189,112,.12)` |
| Brillo de tarjeta enfocada | `drop-shadow(0 0 7px rgba(255,255,255,.16)) drop-shadow(0 16px 56px rgba(50,66,117,.8))` |

> **Diferencia con el prompt:** la web real **no** usa un degradado saturado cobalto → magenta →
> naranja. Usa **pasteles de atardecer** (rosa, melocotón, lila y amarillo pálido) sobre un
> **índigo casi negro**. Los tokens del proyecto siguen la medición; la paleta saturada del
> prompt queda como acento de los degradados grandes (ver `docs/decisiones.md`).

## 3. Tipografía (verificada)

Fuentes propietarias (no se usan): *ArtDeco Regular/Medium/Bold*, *ArtDeco Condensed Bold/Heavy*,
*Rage Italic* y *Helvetica Now*.

| Rol | Fuente medida | Tamaño / interlineado | Peso | Tracking | Caja |
|---|---|---|---|---|---|
| Titular de tarjeta | Condensed Bold | 46.8–61.2 px / 1.0 | 700 | normal | MAYÚSC. |
| Enlace del menú | Condensed Bold | 54 px / 1.0 (móvil 39 px) | 700 | normal | MAYÚSC. |
| Titular de sinopsis | Bold | 64.8 px / 1.1 | 500 | −0.02em (−1.296 px) | mixta |
| Párrafo de sinopsis | Medium | 36 px / 1.1 | 500 | −0.0125em | mixta |
| Titular de sección ("Comprar") | Medium | 28.8 px / 1.2 | 500 | −0.01em | mixta |
| Cuerpo de tarjeta | Medium | 14.4–16.2 px / 1.3–1.4 | 500 | −0.015em | mixta |
| Fechas | Regular | 14.4 px / 1.4 | 400 | −0.015em | mixta |
| Titular de escena ("Tráiler…") | ArtDeco ancha | ≈56 px *(no verificado: medido en la captura)* | 700 | ≈0.2em | MAYÚSC. |
| Barra de anuncio | Ancha | ≈15 px *(no verificado)* | 700 | ≈0.25em | MAYÚSC. |

## 4. Forma

- **Radios**: `1000px` (píldoras, 27 usos), **`25.2px`** (tarjetas, 13 usos), `12.6px` (elementos pequeños).
- **Botones**: píldoras de unos 44–52 px de alto con texto oscuro sobre pastel y flecha `→` a la derecha.
- **Botón circular**: 106 px de diámetro.
- **Tarjetas**: sin borde visible, fondo en degradado vertical, imagen a sangre con máscara radial
  `radial-gradient(100% 200% at -5% 140%, rgba(0,0,0,.28), rgba(0,0,0,.48) 52%, #000 87%)` que
  oscurece la esquina donde va el texto.
- **Ancho de contenido**: 1050–1066 px centrado (≈73% de 1440).

## 5. Movimiento (verificado)

**Curvas y tiempos de la web** (variables `:root`):
`cubic-bezier(.32,.72,0,1)` (salida "expo" suave), `cubic-bezier(.42,0,.58,1)` (ease-in-out),
y duraciones de `.3s` y `.5s`.

| Transición | Valor |
|---|---|
| Hover de botón (color y fondo) | `0.2s ease-in-out` |
| Hover de botón con sombra | `transform, box-shadow, background 0.5s ease-out` |
| Fundidos de capa (`opacity` / `filter` / `background`) | `1s ease-out` |
| Foco (`outline-color`) | `0.15s ease-out` |
| Anillo de carga | `2.15s cubic-bezier(.455,.03,.515,.955)` |

**Animaciones ligadas al scroll:**

| Patrón | Detalle medido |
|---|---|
| Póster fijado que se aleja | `scale 1 → 0.9`, opacidad → 0; los textos inferiores `translateY 0 → −60px` con opacidad → 0 |
| Escena fijada con zoom inverso | Imagen `scale 1.138 → 1.0` a lo largo de ~2 viewports; contenedor `scale 1 → 0.9`; textos con fundido de entrada y salida |
| Parallax dentro de la tarjeta | `<picture>` a `scale ≈1.09` y `translateY −23 → +23 px` mientras la tarjeta cruza el viewport |
| Foco de tarjeta | `filter: drop-shadow(...)` 0 → máximo → 0, con el pico en el centro del viewport; opacidad de la imagen `0.8 → 0.93 → 0.8` |
| Entrada de botones | `scale 0.985 → 1` |
| Medio a pantalla completa | `scale 1 → 1.1` y `brightness 0.2 → 1` |
| Ambiente fijo | opacidad 0 ↔ 1 entre secciones |

Móvil (390 px): misma secuencia. Las escenas fijadas se mantienen, el titular ancho pasa a dos
líneas, las tarjetas van a una columna y el CTA de la cabecera sigue visible.

## 6. Capturas (locales, sin versionar)

`docs/_capturas-referencia/`: `desktop-00…26-y*.png`, `mobile-00…28-y*.png`, `desktop-menu.png`,
`mobile-menu.png` y `audit.json` (volcado completo de la medición).
