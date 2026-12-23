# Parques: antes y después

Capturas de `node scripts/park-shots.mjs` sobre `pre-parques` (antes) y `feat/parques-naturales` (después).
Columnas en calidad alta; la ligera está debajo de cada parque. Archivos en `docs/capturas-parques/`.

## Resultados de `npm run city:check`

| Parque | Área | Trozos | Edificios pegados | Calles que lo cruzan | Árboles fuera | Senderos sueltos |
|---|---|---|---|---|---|---|
| Caché, antes | 80 538 m² | 1 | 19 | — | 18 de 236 | 4 de 4 |
| Caché, después | 96 687 m² | 1 | 0 | — | 0 de 302 | 0 de 5 |
| Central, antes | 48 241 m² | 1 | 6 | — | 12 de 141 | 2 de 4 |
| Central, después | 17 894 m² | 1 | 0 | — | 0 de 55 | 0 de 3 |
| Suroeste, antes | 88 071 m² | 2 | 16 | avenida y una calle | 25 de 259 | 4 de 8 |
| Suroeste, después | 29 897 m² | 1 | 0 | — | 0 de 93 | 0 de 3 |

Determinista en las dos calidades. Ciudad ligera 78,9 → 80,0 KB gzip (máx. 86,9). Árboles 863 → 703.

## Lighthouse `/mapa`

Build de producción servido en local. Las mediciones sueltas en este equipo variaban mucho según la carga
(móvil 53–82 con el mismo build), así que la comparación válida es la **alterna**: los dos builds servidos a la vez
y medidos uno tras otro, 4 rondas.

| | Móvil | Escritorio | FCP / LCP móvil |
|---|---|---|---|
| Antes (`pre-parques`) | 83, 81, 87, 83 (mediana 83) | 99 ×4 | 1,9 s / 3,5 s |
| Después | 82, 81, 81, 81 (mediana 81) | 99 ×4 | 1,9 s / 3,5 s |

FCP, LCP y Speed Index son iguales; la diferencia es el TBT, que en el build «antes» ya oscila entre 163 y 363 ms.
El mapa no carga el GeoJSON de la ciudad durante la medición (solo la vista previa `preview-city.webp`, ahora 1 KB menor).
Primera medida de la fase 0, menos estable: móvil 65 y escritorio 95.

## Parque Caché

| Zoom | Antes | Después |
|---|---|---|
| General (zoom 15,2) | ![antes](capturas-parques/antes/parque-cache-general.jpg) | ![después](capturas-parques/despues/parque-cache-general.jpg) |
| Medio (zoom 16,3) | ![antes](capturas-parques/antes/parque-cache-medio.jpg) | ![después](capturas-parques/despues/parque-cache-medio.jpg) |
| Cercano inclinado (zoom 17,3, 50°) | ![antes](capturas-parques/antes/parque-cache-cercano.jpg) | ![después](capturas-parques/despues/parque-cache-cercano.jpg) |

Calidad ligera:

| Zoom | Antes | Después |
|---|---|---|
| General (zoom 15,2) | ![antes](capturas-parques/antes/parque-cache-general-ligera.jpg) | ![después](capturas-parques/despues/parque-cache-general-ligera.jpg) |
| Medio (zoom 16,3) | ![antes](capturas-parques/antes/parque-cache-medio-ligera.jpg) | ![después](capturas-parques/despues/parque-cache-medio-ligera.jpg) |
| Cercano inclinado (zoom 17,3, 50°) | ![antes](capturas-parques/antes/parque-cache-cercano-ligera.jpg) | ![después](capturas-parques/despues/parque-cache-cercano-ligera.jpg) |

## Parque central (estanque)

| Zoom | Antes | Después |
|---|---|---|
| General (zoom 15,2) | ![antes](capturas-parques/antes/parque-central-general.jpg) | ![después](capturas-parques/despues/parque-central-general.jpg) |
| Medio (zoom 16,3) | ![antes](capturas-parques/antes/parque-central-medio.jpg) | ![después](capturas-parques/despues/parque-central-medio.jpg) |
| Cercano inclinado (zoom 17,3, 50°) | ![antes](capturas-parques/antes/parque-central-cercano.jpg) | ![después](capturas-parques/despues/parque-central-cercano.jpg) |

Calidad ligera:

| Zoom | Antes | Después |
|---|---|---|
| General (zoom 15,2) | ![antes](capturas-parques/antes/parque-central-general-ligera.jpg) | ![después](capturas-parques/despues/parque-central-general-ligera.jpg) |
| Medio (zoom 16,3) | ![antes](capturas-parques/antes/parque-central-medio-ligera.jpg) | ![después](capturas-parques/despues/parque-central-medio-ligera.jpg) |
| Cercano inclinado (zoom 17,3, 50°) | ![antes](capturas-parques/antes/parque-central-cercano-ligera.jpg) | ![después](capturas-parques/despues/parque-central-cercano-ligera.jpg) |

## Parque del suroeste (cubo)

| Zoom | Antes | Después |
|---|---|---|
| General (zoom 15,2) | ![antes](capturas-parques/antes/parque-suroeste-general.jpg) | ![después](capturas-parques/despues/parque-suroeste-general.jpg) |
| Medio (zoom 16,3) | ![antes](capturas-parques/antes/parque-suroeste-medio.jpg) | ![después](capturas-parques/despues/parque-suroeste-medio.jpg) |
| Cercano inclinado (zoom 17,3, 50°) | ![antes](capturas-parques/antes/parque-suroeste-cercano.jpg) | ![después](capturas-parques/despues/parque-suroeste-cercano.jpg) |

Calidad ligera:

| Zoom | Antes | Después |
|---|---|---|
| General (zoom 15,2) | ![antes](capturas-parques/antes/parque-suroeste-general-ligera.jpg) | ![después](capturas-parques/despues/parque-suroeste-general-ligera.jpg) |
| Medio (zoom 16,3) | ![antes](capturas-parques/antes/parque-suroeste-medio-ligera.jpg) | ![después](capturas-parques/despues/parque-suroeste-medio-ligera.jpg) |
| Cercano inclinado (zoom 17,3, 50°) | ![antes](capturas-parques/antes/parque-suroeste-cercano-ligera.jpg) | ![después](capturas-parques/despues/parque-suroeste-cercano-ligera.jpg) |

## Plazoletas: bancos y farolas

Primer plano (zoom 19,2, inclinado 55°) de la plazoleta de cada parque, en calidad alta.

| Parque Caché | Parque central | Parque del suroeste |
|---|---|---|
| ![Caché](capturas-parques/despues/parque-cache-plazoleta.jpg) | ![central](capturas-parques/despues/parque-central-plazoleta.jpg) | ![suroeste](capturas-parques/despues/parque-suroeste-plazoleta.jpg) |

## Vista previa

| Antes | Después |
|---|---|
| ![antes](capturas-parques/antes/preview-city.webp) | ![después](capturas-parques/despues/preview-city.webp) |
