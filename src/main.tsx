import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Fuentes libres autoalojadas: condensada pesada (titulares) y geométrica (cuerpo).
// El index.css de cada paquete variable carga el eje de peso (wght).
import '@fontsource-variable/big-shoulders-display'
import '@fontsource-variable/figtree'

// Estilos comunes: tokens → base → hero (Prólogo y Modo rápido) → interfaz de juego.
// Cada pantalla importa además su propio CSS (va en su chunk).
import './styles/tokens.css'
import './styles/base.css'
import './styles/hero.css'
import './styles/game.css'

import App from './App.tsx'
import { installGlobalErrorHandlers } from './lib/errors'
import { preloadScreen } from './screens/screens'

installGlobalErrorHandlers()

// Primero la pantalla de la ruta (su chunk ya viene precargado desde el HTML en /mapa): así el
// primer render la pinta directamente, sin pasar por el fallback de Suspense (screens.ts).
const root = createRoot(document.getElementById('root')!)
void preloadScreen(window.location.pathname).then(() =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)
