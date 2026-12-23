# Presupuesto de rendimiento, SEO y estabilidad

Umbrales que `npm run audit:perf`, `npm run audit:seo` y `npm run test:e2e` comprueban, y que el
flujo de GitHub Actions (`.github/workflows/auditoria.yml`) hace cumplir en cada pull request.
Los números de Lighthouse están en `scripts/audit/budget.json` (medianas de 3 pasadas).

## Objetivos (Core Web Vitals, usuarios reales)

| Métrica | Objetivo |
|---|---|
| LCP | ≤ 2,5 s |
| INP | ≤ 200 ms |
| CLS | ≤ 0,1 |

Lighthouse móvil simula un 4G lento con la CPU ×4, así que su LCP de laboratorio sale más alto
que el real. El presupuesto de laboratorio deja margen para eso y para el ruido de los runners:
lo que quiere atrapar son regresiones, no medir a los usuarios.

## Lighthouse (laboratorio)

| | Móvil | Escritorio |
|---|---|---|
| Rendimiento (todas las rutas) | ≥ 88 | ≥ 97 |
| Rendimiento `/mapa` | **≥ 74** | **≥ 96** |
| Accesibilidad | 100 | 100 |
| Buenas prácticas | 100 | 100 |
| SEO | 100 | 100 |
| LCP | ≤ 3,5 s | ≤ 1,5 s |
| TBT | ≤ 300 ms (`/mapa` ≤ 700 ms) | ≤ 150 ms (`/mapa` ≤ 250 ms) |
| CLS | ≤ 0,1 | ≤ 0,1 |

Los umbrales de `/mapa` son los de la ronda 2 del mapa 3D: no puede empeorar. La 404 no pasa por
Lighthouse (responde HTTP 404 y Lighthouse no audita páginas de error): la cubren las pruebas e2e
y axe.

## Pesos (gzip)

| Recurso | Límite | Medido |
|---|---|---|
| Chunk de MapLibre | 300 KB | 271 KB |
| Datos de la ciudad, calidad alta | 400 KB | ~167 KB |
| Datos de la ciudad, calidad ligera | 80 KB | ~79 KB |
| `index.js` (arranque) | 100 KB | 90 KB |

`npm run city:check` falla si los datos de la calidad ligera pasan de su límite; el resto de
pesos son de referencia (se miran en la salida de `npm run build`) y no paran el flujo.

## SEO (`npm run audit:seo`)

Falla si alguna ruta no tiene título o descripción propios o si hay dos iguales, si falta un único
`h1`, si hay imágenes sin `alt`, enlaces internos a rutas que no existen o con mayúsculas, si
faltan Open Graph o Twitter Cards completas (imagen 1200 × 630), el manifiesto, los iconos, el
JSON-LD, el `<noscript>` con contenido, `robots.txt` o las cabeceras de seguridad y caché.
Con `SITE_URL` definida exige también `canonical`, `og:url` y `sitemap.xml`.

## Estabilidad (`npm run test:e2e`)

- Ninguna ruta, en frío, deja errores ni avisos en la consola.
- Respuesta a cada pulsación del recorrido completo (Event Timing): peor caso ≤ 200 ms.
- Abrir y cerrar el mapa 30 veces y navegar 50, tras recoger la basura:
  memoria JS < máx(15 MB, +35 %), nodos del DOM < +1500, escuchas < +300,
  ≤ 2 contextos WebGL vivos, ≤ 1 AudioContext, y la segunda mitad no sigue creciendo.
- Guardado corrupto, antiguo, sin cuota o bloqueado: nunca pantalla en blanco.
