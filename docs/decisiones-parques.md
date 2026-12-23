# Parques que se integran en la ciudad: decisiones

Rama `feat/parques-naturales` (desde `feat/mapa-3d`, etiqueta `pre-parques`). Solo cambia el
generador de la ciudad (`scripts/city/`), sus datos (`src/map/data/`) y el estilo del mapa
(`src/map/style.ts`, `tokens.css`). Unidades de mundo: 1 u = 2 m.

## 1. Diagnóstico (fase 0)

Las referencias 08, 09 y 10 del encargo no están en `docs/referencias/` (allí solo hay de la 01 a
la 07). El diagnóstico sale del código y de las capturas «antes» de `docs/capturas-parques/antes/`,
que muestran los tres fallos descritos.

**Causa raíz** (`scripts/city/generate.ts`, versión `pre-parques`):

1. Los parques son rectángulos fijos (`SPECIALS`, `rect(...)`) que no saben nada de la cuadrícula de
   su barrio. Se calculan como `rectángulo ∩ tierra − avenidas` y se **restan** de todo lo demás.
2. Las manzanas de la cuadrícula se recortan con ese rectángulo (`tiles` incluye `specialsArea`).
   Lo que queda junto al parque son trozos de manzana con un borde que no es calle, y `place()`
   acepta edificios recortados hasta el 45 % de su huella. De ahí los edificios cortados en seco y
   pegados al verde.
3. Las calles de la cuadrícula y las de borde entre barrios se cortan contra el parque
   (`streetArea` y `boundaryArea` excluyen `specialsArea`). Mueren contra el césped en vez de
   rodearlo, y el parque no tiene calle ni acera alrededor.
4. Las avenidas **no** se cortan: se restan del parque. La diagonal del oeste parte el parque del
   suroeste en dos trozos, con una calle de la cuadrícula metida dentro.
5. Los senderos son curvas entre dos puntos al azar del rectángulo que lo contiene, recortadas
   contra el parque. Empiezan y acaban en el borde, donde no hay ninguna calle.
6. Los árboles se siembran en todo el polígono, sin margen, y algunos asoman por el borde. La
   densidad es uniforme y el césped es de un solo tono.

## 2. Línea base (fase 0)

`npm run city:check` sobre la ciudad `pre-parques` (margen de edificios 4 u, árboles a 2,5 u del
borde):

| Parque | Área | Trozos | Edificios dentro o pegados (alta / ligera) | Calles que lo cruzan | Árboles fuera del borde | Extremos de sendero sueltos |
|---|---|---|---|---|---|---|
| Parque Caché | 80 538 m² | 1 | 19 / 19 | — | 18 de 236 | 4 de 4 |
| Parque central (estanque) | 48 241 m² | 1 | 6 / 4 | — | 12 de 141 | 2 de 4 |
| Parque del suroeste (cubo) | 88 071 m² | 2 | 16 / 13 | avenida diagonal y una calle | 25 de 259 | 4 de 8 |

- Build y lint correctos. El proyecto no tiene tests automáticos: la verificación es
  `city:check`, `city -- --check` y las capturas.
- Ciudad ligera: 78,9 KB gzip. Árboles (calidad alta): 863.
- Lighthouse `/mapa` (build de producción servido en local, mediana de 3): **móvil 65 y escritorio
  95**. En este equipo ya no llegaban a los 74 y 96 del encargo antes del cambio, así que el
  criterio es no empeorar respecto a esta medida (±3 de ruido).

## 3. Herramientas añadidas

- `npm run city:check` (`scripts/city-check.mjs` + `scripts/city/check.ts`) comprueba:
  - determinismo (dos ejecuciones dan el mismo sha256), en la completa y en la ligera;
  - que los archivos versionados son los de la semilla;
  - las reglas de los parques, en las dos calidades;
  - el presupuesto: ligera ≤ 79 KB × 1,1 gzip y árboles ≤ 863 × 1,1.

  Sale con código 1 si algo falla.
- `node scripts/park-shots.mjs <carpeta>` fotografía los tres parques en tres zooms (general, medio y
  cercano inclinado) y en las dos calidades. La página de vistas previas acepta `?q=lite`.
