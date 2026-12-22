# Paleta del mapa (auditoría de las referencias)

Medida con `python scripts/audit-palette.py docs/referencias` (Pillow): paleta dominante por
cuantización *median-cut* (18 colores, % de píxeles) y mediana de zonas de 7×7 px. Los centros de
las zonas están en el propio script. Algunas zonas caen sobre un icono o sobre el HUD; se
descartaron y se repitieron con muestreo píxel a píxel (columna "fuente").

## Medidas

| Elemento | Medido | Fuente (captura, x,y) |
|---|---|---|
| Agua profunda | `#0188b5`, `#0095c1` | 05 (600,560); dominante 12 % |
| Agua somera (turquesa junto a la orilla) | `#47b8d4`, `#00a0cc`, `#46a0be` | 05 dominante; 07 dominante 9 % |
| Agua oscura de canal | `#30687b`, `#196493` | 07 y 05 dominantes (1 %) |
| Calle (relleno, la superficie más clara) | `#cdd0d8`, `#cfcfd9` | 06 dominante 18 %; 07 (700,455) |
| Manzana / acera (más oscura que la calle) | `#acb5ba`, `#acb5bc` | 06 (150,365); 07 (220,520) |
| Borde de calle | `#b4bac2`, `#bec1c9` | 06 y 07 dominantes |
| Autovía (relleno) | `#d5d9d5`, `#dadbd0` | 06 (760,520); 05 (355,100) |
| Autovía (marcas y carriles) | `#cfcbb1`, `#d1ceb5` (crema amarillenta) | 06 (790,480), (735,560) |
| Autovía (mediana) | gris azulado `#9fb1c6` | recorte ampliado de 06 |
| Parque | `#71b09d` | 05 (560,40) |
| Techo de edificio (tipo común) | `#7d96b4`, `#7f97b5` | 06 (465,225); 07 (300,220) |
| Borde iluminado del techo (cara norte) | `#93aed1` | 06 (335,285) |
| Lateral en sombra (cara sur/este) | `#768eaa`, `#778fad` | 06 (345,322), (310,325) |
| Techo claro (casas) | `#97a9c0`, `#98acc5`, `#9fb1c6` | 07 (985,95); 06 dominante 8 % |
| Techo industrial | `#a7a8a3` | 07 (985,470) |
| Círculo de destino (exterior, translúcido) | `#66a8fa` sobre fondo claro | 05 (250,400) |
| Círculo de destino (interior) | `#0083ff` | 05 (320,405) |
| Ruta | `#59dbda` (cian) | 05 (358,215) |
| Pin de misión principal | `#fc7ba9` relleno, `#b75675` sombra, contorno oscuro | 05 (285,285), (296,300) |
| Anillo de selección | `#0fafad` (en 05), blanco (en 06/07) | 05 (262,300) |
| Tooltip | `#3b3b43` translúcido | 06 (780,340) |
| Barra superior | `#30343f` | 06 (900,25) |
| Raíl izquierdo | `#2d313a` | 06 (33,240) |
| Pestaña activa | rosa (texto), `#b7678e` antialias | 06 (545,31) |
| Rombo de novedad | `#ffd55c` | 06 (47,172) |

## Paleta propia del proyecto (tokens `--map-*` y `--hud-*` en `src/styles/tokens.css`)

No se copian los valores tal cual: se toman como guía y se ajustan a la paleta del proyecto
(índigo y rosa). Cambiar estos tokens cambia el mapa sin tocar código: `src/map/style.ts` los lee
con `getComputedStyle`.

| Token | Valor | Uso |
|---|---|---|
| `--map-sea` | `#0a7fb0` | agua profunda |
| `--map-shallow` | `#3fb6d3` | agua somera junto a la costa |
| `--map-foam` | `#bfe9f2` | borde de espuma en la orilla |
| `--map-ground` | `#aab3bd` | manzanas y aceras |
| `--map-street` | `#d0d3dc` | calles |
| `--map-street-edge` | `#b7bdc7` | borde de calle |
| `--map-highway` | `#dcdcd2` | autovía |
| `--map-highway-edge` | `#c9c4a6` | borde y marcas de la autovía |
| `--map-highway-mark` | `#e4d7a4` | marcas de carril |
| `--map-median` | `#9daec4` | mediana |
| `--map-park` | `#78b59f` | parques |
| `--map-sand` | `#e6dcc0` | playa |
| `--map-industrial` | `#a6abb0` | suelo industrial |
| `--map-parking` | `#bcc0c8` | aparcamientos |
| `--map-wood` | `#a99677` | muelles |
| `--map-b-*` | ver tokens | techo de cada tipo de edificio |
| `--map-route` | `#53dbe0` | ruta |
| `--map-target` | `#3f8cff` | círculo de destino |
