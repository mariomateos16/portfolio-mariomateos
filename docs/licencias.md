# Licencias y origen del material

No se usa ningún material de terceros del juego de referencia (logos, nombres, textos, iconos,
arte, sonidos ni código). Solo se imitan la mecánica visual y la interacción. Las capturas de
`docs/referencias/` son material de consulta del diseño: no se incrustan ni se publican con el sitio.

| Material | Origen | Licencia |
|---|---|---|
| Efectos de sonido | Sintetizados en el navegador con Web Audio (`src/audio/`). No hay archivos de audio. | Propios |
| Ciudad del mapa 3D (`src/map/data/*.geojson`, `public/map/preview-*.webp`) | Generada con `scripts/city/generate.ts` (semilla propia, sin datos del mundo real); miniaturas fotografiadas de ese mismo mapa | Propios |
| Estilo del mapa (`src/map/style.ts`), rótulos y nombres de lugar | Escritos para este proyecto; colores medidos en las referencias y ajustados (`docs/paleta-mapa.md`) | Propios |
| Mapa plano de respaldo (`src/map/CityMapFlat.tsx`), trofeo y cubos | SVG dibujados para este proyecto | Propios |
| Motor del mapa | `maplibre-gl` (MapLibre GL JS) | BSD-3-Clause |
| Utilidades del generador (solo desarrollo) | `polygon-clipping` (MIT), `playwright-core` (Apache-2.0) | MIT / Apache-2.0 |
| Iconos del juego (`src/components/game/gameIcons.ts`) | Trazados de línea dibujados para este proyecto | Propios |
| Iconos del portafolio (`src/components/icons.ts`) | Font Awesome Free 6.1.2 | CC BY 4.0 (iconos) |
| Big Shoulders Display Variable | `@fontsource-variable/big-shoulders-display` | SIL OFL 1.1 |
| Figtree Variable | `@fontsource-variable/figtree` | SIL OFL 1.1 |
| Foto, capturas de proyectos y logo | Material de Mario Mateos | Del autor |
| Logos de tecnologías (Habilidades) | Heredados del portafolio original; marcas de sus dueños, usadas para identificarlas | Marcas registradas de sus propietarios |

Si en el futuro se añaden sonidos en archivo, deben ser CC0 y anotarse en esta tabla con su URL
de origen.
