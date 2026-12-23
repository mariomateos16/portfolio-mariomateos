# Regresión visual

**Resultado: sin cambios visuales**, salvo las dos erratas que el enunciado pedía corregir.

## Cómo se ha medido

- **Referencias** (`referencia/`): 72 capturas del juego y 5 del portafolio original, tomadas
  del build anterior a la auditoría (etiqueta `pre-auditoria`) servido con `vite preview`.
- **Estados del juego:** cada ruta y estado principal a 1440 × 900, 768 × 1024 y 390 × 844:
  - pantalla de inicio, menú (con y sin partida), cargar, nueva partida, ajustes y prólogo;
  - mapa (3D, con la lista de misiones y en pausa);
  - las 4 misiones y los 6 proyectos (página completa);
  - completado (también al 100 %), Modo rápido (página completa) y 404.
- **Portafolio original:** inicio (página completa, 3 anchos) y menú móvil (768 y 390).
- Hora fija (23-12-2026 10:00), movimiento reducido, fuentes e imágenes cargadas y el lienzo del
  mapa dibujado antes de cada captura. Dos pasadas seguidas contra el mismo build dieron 72/72 y
  5/5 idénticas: la comparación no tiene ruido.
- **Comparación** con `npm run test:visual` (Playwright `toHaveScreenshot`) contra el build final.
  Se ha pasado dos veces:
  - con la tolerancia normal (0,2 % de píxeles): **72/72** del juego;
  - en modo estricto (`VISUAL_ESTRICTO=1`, **ni un píxel**) para listar cada diferencia.

## Diferencias en modo estricto (todas justificadas)

| Captura | Píxeles distintos (1440 / 768 / 390) | Causa |
|---|---|---|
| `mision-sobre-mi` | 576 / 555 / 330 | Errata corregida: «Apliaciones» → «Aplicaciones» (certificado de DAW) |
| `mision-proyectos` | 2 / 2 / 2 | Errata corregida: la tilde de «Aplicación» en la tarjeta del juego de Pokémon |
| `proyecto-pokemon-game` | 4 / 3 / 4 | La misma tilde, en el detalle del proyecto |
| `rapido` | 547 / 549 / 311 | Las dos erratas, en el Modo rápido |

Las otras **60 capturas son idénticas píxel a píxel**. Las imágenes de diferencias (en rojo) están
en `diferencias/`. Se ha localizado cada grupo de píxeles: caen sobre la línea de texto de esas
palabras (unos 12 px de alto; la palabra corregida desplaza el resto de la línea) o sobre la tilde,
y nada más. La única excepción es **1 píxel** en `rapido` a 390 px, en el borde suavizado del
círculo de GitHub al pie de la página: es ruido de dibujo. El build anterior a la auditoría da ese
mismo píxel distinto contra su propia referencia (comprobado dos veces).

## Después de fusionar `feat/habilidades` (a petición del usuario)

La misión «Mis habilidades» rediseñada (inventario) se fusionó en esta rama después de la
auditoría. Solo cambiaron sus 3 capturas (`mision-habilidades` a 1440, 768 y 390 px), que se
revisaron a ojo y pasaron a ser las nuevas referencias; las otras 69 siguieron dentro de la
tolerancia. Las pruebas e2e (102/102), axe y el SEO pasaron igual; Lighthouse de la misión:
99 en móvil y 100 en escritorio.

## Final con el degradado de «Contacto» (a petición del usuario)

El titular «Juego completado» / «100 % completado» y la barra de progreso del final usan el
degradado del titular «Contacto» del portafolio completo. Se regeneraron las 6 capturas
`completado` y `completado-100`; las otras 66 siguen dentro de la tolerancia.

## Portafolio original (portfolio-react)

No se ha modificado. Sus 5 capturas, repetidas al final en modo estricto: **5/5 idénticas**.

## Para repetirlo

```
npm run build
npm run test:visual                     # contra las referencias (tolerancia 0,2 %)
VISUAL_ESTRICTO=1 npm run test:visual   # ni un píxel
```

Para el original: `VISUAL_TARGET=react BASE_URL=http://localhost:<puerto>` con su build servido.
Las referencias solo se regeneran a propósito (`--update-snapshots`), nunca para que pase una prueba.

## Prólogo con un solo botón (petición del usuario)

«Comenzar» y «Saltar prólogo» hacían lo mismo (los dos llevaban al mapa). Queda un único botón, «Entrar a la ciudad»; se quita «Saltar prólogo». Referencias regeneradas: `prologo-1440`, `prologo-768`, `prologo-390`. El resto de capturas sigue igual (72/72).
