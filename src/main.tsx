import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Fuentes libres autoalojadas (alternativas a las fuentes propietarias de la referencia).
// El index.css de cada paquete variable carga el eje de peso (wght).
import '@fontsource-variable/big-shoulders-display'
import '@fontsource-variable/figtree'

// Estilos: tokens → base → secciones
import './styles/tokens.css'
import './styles/base.css'
import './styles/header.css'
import './styles/hero.css'
import './styles/sections.css'
import './styles/projects.css'
import './styles/about.css'
import './styles/footer.css'

import App from './App.tsx'

// Al recargar se empieza siempre en Inicio (la restauración del navegador se desactiva en index.html).
window.scrollTo(0, 0)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
