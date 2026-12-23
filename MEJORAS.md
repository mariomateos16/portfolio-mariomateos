# Mejoras pendientes

> Documento heredado de `portfolio-react`. Los pendientes actuales del portafolio-juego están en
> [docs/pendientes.md](docs/pendientes.md).

Fallos heredados del portfolio original, anotados durante la migración 1:1. Este documento recoge
su estado tras el rediseño.

## Resueltos en el rediseño

- ✅ **Instagram** eliminado (a petición del usuario). LinkedIn y GitHub abren en pestaña nueva (`target="_blank"` con
  `rel="noopener noreferrer"`).
- ✅ **Fuente "Nunito" no cargada**: el botón usa la fuente del sistema de diseño (Figtree, autoalojada).
- ✅ **Menú móvil**: se cierra al pulsar un enlace, con Esc y al pasar a escritorio.
- ✅ **`<html lang="es">`** y **`<meta name="description">`** en `index.html`.
- ✅ **Imágenes con `alt`**: foto, capturas de proyectos y logos de tecnologías tienen texto
  descriptivo; las decorativas usan `alt=""` con `aria-hidden`.
- ✅ **Enlaces externos** con `rel="noopener noreferrer"` y aviso para lectores de pantalla.
- ✅ **Logos de Habilidades** ya no son enlaces vacíos.
- ✅ **CSS sin uso**: el CSS antiguo se ha sustituido por completo.
- ✅ **Favicon**: el logo actual (atardecer) en `public/favicon.svg`, con `favicon-32.png` y `apple-touch-icon.png` de respaldo.
- ✅ **Etiquetas de Web SEO y Web GAMER**: HTML, CSS y JavaScript (lenguajes de sus repositorios).
- ✅ **Presentación propia** en "Sobre mí".
- ✅ **Open Graph + Twitter card** con imagen de 1200×630 (`public/og-image.jpg`), `og:url` y URL absoluta (Netlify).

## Pendientes

- **Erratas en los textos** (no se corrigen porque el contenido no se reescribe sin permiso):
  "Apliaciones" y "Aplicacion" ("Fubtolistas" y "Un aplicación" ya corregidas).
- **Contenido con `// TODO`** (se ven con `grep -rn TODO src/data`):
  - Fechas de los certificados de Udemy y OpenWebinars.
