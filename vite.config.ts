import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { seo } from './vite/seo.ts'

interface ChunkLike {
  type: 'chunk'
  fileName: string
  facadeModuleId: string | null
  isEntry: boolean
  imports: string[]
  viteMetadata?: { importedCss: Set<string> }
}
interface AssetLike {
  type: 'asset'
  fileName: string
  names: string[]
}

type LinkSpec = [string, string, Record<string, string>]

/**
 * Rutas → módulo de su pantalla, leídas de src/screens/screens.ts (única fuente): cada entrada
 * `[/^\/ruta$/, Pantalla]` y su `export const Pantalla = lazyScreen(() => import('./Archivo'))`.
 */
function screenRoutes(): { pattern: string; module: string }[] {
  const source = readFileSync(fileURLToPath(new URL('./src/screens/screens.ts', import.meta.url)), 'utf8')
  const modules = new Map([...source.matchAll(/export const (\w+) = lazyScreen\(\(\) => import\('\.\/([^']+)'\)\)/g)].map((m) => [m[1], `src/screens/${m[2]}.tsx`]))
  const routes = [...source.matchAll(/\[\/(\^[^\n]*?\$)\/, (\w+)\]/g)].map((m) => ({ pattern: m[1], module: modules.get(m[2]) ?? '' }))
  if (routes.length < 10 || routes.some((r) => !r.module)) throw new Error('route-preload: no se pudieron leer las rutas de src/screens/screens.ts')
  return [...routes, { pattern: '', module: modules.get('NotFoundScreen') ?? '' }]
}

/**
 * Precarga por ruta (ronda 2, fase 5, y auditoría de rendimiento). index.html es el mismo para
 * todas las rutas, así que un script en línea mira la ruta y añade, en paralelo con el JS principal
 * (sin esperar a que se ejecute para descubrir el chunk de la pantalla):
 * - el chunk de la pantalla con sus dependencias y su CSS, y las fuentes (subconjunto latino);
 * - en /mapa, además, la miniatura (su LCP) con prioridad alta y, tras el primer pintado con
 *   contenido (o el evento load), el chunk de MapView3D (MapLibre) y su worker con prioridad baja,
 *   para que no compitan con lo anterior.
 * Solo cambia cuándo se piden los archivos, no qué se pinta. En desarrollo no hace nada.
 */
function routePreload(): Plugin {
  return {
    name: 'route-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const bundle = ctx.bundle as Record<string, ChunkLike | AssetLike> | undefined
        if (!bundle) return html
        const chunks = Object.values(bundle).filter((item): item is ChunkLike => item.type === 'chunk')
        const assets = Object.values(bundle).filter((item): item is AssetLike => item.type === 'asset')
        const entry = chunks.find((chunk) => chunk.isEntry)
        const byFile = new Map(chunks.map((chunk) => [chunk.fileName, chunk]))
        const loaded = new Set<string>(entry ? [entry.fileName, ...entry.imports] : [])
        // El chunk de una pantalla y todo lo que importa de forma estática (sin lo que ya trae la entrada)
        const closure = (suffix: string) => {
          const root = chunks.find((chunk) => chunk.facadeModuleId?.replaceAll('\\', '/').endsWith(suffix))
          const js: string[] = []
          const css: string[] = []
          const visit = (file: string) => {
            if (loaded.has(file) || js.includes(file)) return
            const chunk = byFile.get(file)
            if (!chunk) return
            js.push(file)
            for (const sheet of chunk.viteMetadata?.importedCss ?? []) if (!css.includes(sheet)) css.push(sheet)
            chunk.imports.forEach(visit)
          }
          if (root) visit(root.fileName)
          return { js, css }
        }
        // Solo el subconjunto latino: los demás (latin-ext, vietnamita) se piden si hacen falta
        const fonts = assets.filter((asset) => /-latin-wght-.*\.woff2$/.test(asset.fileName)).map((asset) => asset.fileName)
        const fontLinks = fonts.map((file): LinkSpec => ['preload', `/${file}`, { as: 'font', type: 'font/woff2', crossorigin: '' }])
        const screenLinks = (part: { js: string[]; css: string[] }): LinkSpec[] => [
          ...part.css.map((file): LinkSpec => ['preload', `/${file}`, { as: 'style', crossorigin: '' }]),
          ...part.js.map((file): LinkSpec => ['modulepreload', `/${file}`, {}]),
        ]

        // /mapa: como en la ronda 2 (miniatura primero; MapLibre después del primer pintado)
        const screen = closure('src/screens/MapScreen.tsx')
        const deps3d = closure('src/map/MapView3D.tsx')
        const map3d = { js: deps3d.js.filter((file) => !screen.js.includes(file)), css: deps3d.css.filter((file) => !screen.css.includes(file)) }
        const mapLinks: LinkSpec[] = [['preload', '/map/preview-city.webp', { as: 'image', fetchpriority: 'high' }], ...screenLinks(screen), ...fontLinks]
        // MapLibre, después del primer pintado con contenido (como su import() en MapScreen):
        // pedido antes, sus 263 KB compiten con la miniatura y retrasan el LCP en redes lentas.
        const later: LinkSpec[] = [
          ...map3d.css.map((file): LinkSpec => ['preload', `/${file}`, { as: 'style', crossorigin: '', fetchpriority: 'low' }]),
          ...map3d.js.map((file): LinkSpec => ['modulepreload', `/${file}`, { fetchpriority: 'low' }]),
          // El worker de MapLibre no se precarga: Chrome no admite <link rel=modulepreload as=worker>
          // (avisa en consola y lo ignora), así que el enlace no adelantaba nada.
        ]

        // El resto de rutas: su pantalla y las fuentes. Los enlaces se guardan una vez (F) y cada
        // ruta lista sus índices, para que el script no repita los chunks compartidos.
        const files: LinkSpec[] = []
        const indexOf = (link: LinkSpec) => {
          const at = files.findIndex((f) => f[1] === link[1])
          if (at >= 0) return at
          files.push(link)
          return files.length - 1
        }
        // Imagen LCP de las pantallas que la piden por JS: se adelanta a la vez que su chunk
        // (en /cargar, el fondo de la ciudad llegaba después de las fuentes en un 4G lento)
        const lcpImages: Record<string, LinkSpec[]> = {
          'SlotsScreen.tsx': [['preload', '/map/preview-backdrop.webp', { as: 'image', fetchpriority: 'high' }]],
        }
        const imagesFor = (module: string) => Object.entries(lcpImages).find(([file]) => module.endsWith(file))?.[1] ?? []
        const routes = screenRoutes()
          .filter((route) => !route.module.endsWith('MapScreen.tsx'))
          .map((route) => [route.pattern, [...imagesFor(route.module), ...screenLinks(closure(route.module)), ...fontLinks].map(indexOf)] as const)

        const script = [
          '(function(){',
          'var h=document.head,p=location.pathname;',
          'function add(ls){ls.forEach(function(l){var e=document.createElement("link");e.rel=l[0];e.href=l[1];for(var k in l[2])e.setAttribute(k,l[2][k]);h.appendChild(e)})}',
          'if(!/^\\/mapa\\/?$/.test(p)){',
          `var F=${JSON.stringify(files)},R=${JSON.stringify(routes)};`,
          'p=p.length>1?p.replace(/\\/$/,""):p;',
          // La primera que encaje; la última (patrón vacío) es la 404
          'for(var i=0;i<R.length;i++){if(!R[i][0]||new RegExp(R[i][0]).test(p)){add(R[i][1].map(function(j){return F[j]}));break}}',
          'return}',
          `add(${JSON.stringify(mapLinks)});`,
          `var later=${JSON.stringify(later)},done=false;`,
          // Hacen falta las dos cosas: el evento load y el primer pintado con contenido
          'var need=2;function go(){if(--need===0&&!done){done=true;setTimeout(function(){add(later)},0)}}',
          'addEventListener("load",go);',
          'try{var o=new PerformanceObserver(function(list){if(list.getEntriesByName("first-contentful-paint").length){o.disconnect();go()}});o.observe({type:"paint",buffered:true})}catch(e){go()}',
          '})()',
        ].join('')
        // Justo después de <meta charset>: tiene que ir en los primeros 1024 bytes (auditoría,
        // Lighthouse «charset»), y el script lo empujaba más allá si iba al principio de <head>.
        const charset = /<meta charset="[^"]*">/i
        if (charset.test(html)) return html.replace(charset, (tag) => `${tag}\n    <script>${script}</script>`)
        return { html, tags: [{ tag: 'script', children: script, injectTo: 'head-prepend' }] }
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // seo() después de routePreload(): el hash de la CSP tiene que incluir su script en línea
  plugins: [react(), routePreload(), seo()],
  build: {
    // El chunk de MapView3D (MapLibre GL) mide ~1 MB sin comprimir y ~270 KB con gzip: se carga
    // en diferido solo en /mapa y cumple el presupuesto de 300 KB gzip (docs/decisiones.md).
    chunkSizeWarningLimit: 1100,
    rolldownOptions: {
      output: {
        // Los datos de la ciudad salen como .json: casi ningún servidor comprime .geojson
        // (application/geo+json) y pasarían de ~140 KB a ~1 MB por la red.
        assetFileNames: (asset) =>
          asset.names.some((name) => name.endsWith('.geojson')) ? 'assets/[name]-[hash].json' : 'assets/[name]-[hash][extname]',
      },
    },
  },
})
