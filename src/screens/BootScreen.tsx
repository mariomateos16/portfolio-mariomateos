import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { play } from '../audio/sfx'
import { unlockAudio } from '../audio/synth'
import BrandLogo from '../components/BrandLogo'
import SplashIntro from '../components/SplashIntro'
import { useDocumentMeta } from '../hooks/useGameHooks'
import { shouldShowIntro } from '../lib/intro'
import MainMenu from './MainMenu'
import '../styles/menu.css'

type Phase = 'press' | 'splash' | 'menu'

/**
 * Arranque: "Pulsa para empezar" (desbloquea el audio) → intro del logo → menú principal.
 * La intro solo sale la primera vez por sesión y nunca con movimiento reducido del sistema;
 * en ese caso se entra directo al menú.
 */
function BootScreen() {
  const [phase, setPhase] = useState<Phase>(() => (shouldShowIntro() ? 'press' : 'menu'))
  // La intro sigue montada mientras se desvanece sobre el menú (ella misma se retira).
  const [splash, setSplash] = useState(false)
  const toMenu = useCallback(() => setPhase('menu'), [])

  const begin = useCallback(() => {
    unlockAudio()
    window.setTimeout(() => play('start'), 60)
    setSplash(true)
    setPhase('splash')
  }, [])

  useDocumentMeta(
    'Portfolio | Mario Mateos Web',
    'Mario Mateos, desarrollador frontend: un portafolio que se juega. Menú, mapa y misiones con mis proyectos, habilidades y contacto.',
    { exact: true },
  )

  useEffect(() => {
    if (phase !== 'press') return
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLAnchorElement) return
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        begin()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [phase, begin])

  if (phase === 'press') {
    return (
      <main className="press-start" aria-label="Pantalla de inicio">
        <div className="press-start__brand">
          <BrandLogo className="press-start__logo" />
          <h1 className="press-start__title">Mario Mateos Web</h1>
          {/* Solo el texto es el botón. Sin foco automático (así parpadea en reposo): Enter o
              espacio empiezan desde cualquier sitio y con Tab es la primera parada. */}
          <button type="button" className="press-start__cta" onClick={begin}>
            Pulsa para empezar
          </button>
        </div>
        <Link to="/rapido" className="press-start__quick">
          ¿Con prisa? Ver el portafolio completo
        </Link>
      </main>
    )
  }

  return (
    <>
      {splash && <SplashIntro onDone={toMenu} />}
      {phase === 'menu' && <MainMenu />}
    </>
  )
}

export default BootScreen
