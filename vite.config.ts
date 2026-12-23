import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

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

/**
 * Precarga de /mapa (ronda 2, fase 5). index.html es el mismo para todas las rutas, así que se
 * inyecta un script en línea que solo en /mapa añade:
 * - la miniatura (es el LCP) con prioridad alta,
 * - el chunk de MapScreen con sus dependencias y su CSS, y las fuentes del HUD,
 * - tras el primer pintado con contenido (o el evento load), el chunk de MapView3D (MapLibre) y su
 *   worker con prioridad baja, para que no compitan con lo anterior.
 * Los nombres con hash salen del bundle; en desarrollo no hace nada.
 */
function mapPreload(): Plugin {
  return {
    name: 'map-preload',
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
        const screen = closure('src/screens/MapScreen.tsx')
        const deps3d = closure('src/map/MapView3D.tsx')
        const map3d = { js: deps3d.js.filter((file) => !screen.js.includes(file)), css: deps3d.css.filter((file) => !screen.css.includes(file)) }
        // Solo el subconjunto latino: los demás (latin-ext, vietnamita) se piden si hacen falta
        const fonts = assets.filter((asset) => /-latin-wght-.*\.woff2$/.test(asset.fileName)).map((asset) => asset.fileName)
        const worker = assets.find((asset) => asset.fileName.includes('maplibre-gl-worker'))?.fileName
        const links: [string, string, Record<string, string>][] = [
          ['preload', '/map/preview-city.webp', { as: 'image', fetchpriority: 'high' }],
          ...screen.css.map((file): [string, string, Record<string, string>] => ['preload', `/${file}`, { as: 'style' }]),
          ...screen.js.map((file): [string, string, Record<string, string>] => ['modulepreload', `/${file}`, {}]),
          ...fonts.map((file): [string, string, Record<string, string>] => ['preload', `/${file}`, { as: 'font', type: 'font/woff2', crossorigin: '' }]),
        ]
        // MapLibre, después del primer pintado con contenido (como su import() en MapScreen):
        // pedido antes, sus 263 KB compiten con la miniatura y retrasan el LCP en redes lentas.
        const later: [string, string, Record<string, string>][] = [
          ...map3d.css.map((file): [string, string, Record<string, string>] => ['preload', `/${file}`, { as: 'style', fetchpriority: 'low' }]),
          ...map3d.js.map((file): [string, string, Record<string, string>] => ['modulepreload', `/${file}`, { fetchpriority: 'low' }]),
          ...(worker ? [['modulepreload', `/${worker}`, { as: 'worker', fetchpriority: 'low' }] as [string, string, Record<string, string>]] : []),
        ]
        const script = [
          '(function(){',
          'if(!/^\\/mapa\\/?$/.test(location.pathname))return;',
          'var h=document.head;',
          'function add(ls){ls.forEach(function(l){var e=document.createElement("link");e.rel=l[0];e.href=l[1];for(var k in l[2])e.setAttribute(k,l[2][k]);h.appendChild(e)})}',
          `add(${JSON.stringify(links)});`,
          `var later=${JSON.stringify(later)},done=false;`,
          // Hacen falta las dos cosas: el evento load y el primer pintado con contenido
          'var need=2;function go(){if(--need===0&&!done){done=true;setTimeout(function(){add(later)},0)}}',
          'addEventListener("load",go);',
          'try{var o=new PerformanceObserver(function(list){if(list.getEntriesByName("first-contentful-paint").length){o.disconnect();go()}});o.observe({type:"paint",buffered:true})}catch(e){go()}',
          '})()',
        ].join('')
        return {
          html,
          tags: [{ tag: 'script', children: script, injectTo: 'head-prepend' }],
        }
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), mapPreload()],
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
