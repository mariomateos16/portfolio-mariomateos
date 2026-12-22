import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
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
