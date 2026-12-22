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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
