import { useNavigate } from 'react-router-dom'
import { play } from '../audio/sfx'
import Hero from '../components/Hero'
import MuteButton from '../components/game/MuteButton'
import { socials } from '../data/socials'
import { useDocumentMeta, useEscape, useTrackLocation } from '../hooks/useGameHooks'
import '../styles/prologue.css'

/**
 * PRÓLOGO: el `layout__home` del portafolio (Hero) sin cambios de reparto — texto a la
 * izquierda (saludo, nombre, texto tipeado, botón y redes) y foto con tilt a la derecha;
 * apilado en móvil. Solo cambia el botón ("Entrar a la ciudad", único camino al mapa: el
 * prólogo es una sola pantalla y no hay nada que saltar).
 * Para cambiar el prólogo, basta con editar este archivo.
 */
function PrologueScreen() {
  const navigate = useNavigate()
  useDocumentMeta('Prólogo', 'Mario Mateos, desarrollador frontend. Empieza la partida y recorre el mapa de mi portafolio.')
  useTrackLocation('/prologo')

  const start = () => {
    play('open')
    navigate('/mapa')
  }
  useEscape(start)

  return (
    <main className="prologue" aria-label="Prólogo">
      <p className="prologue__chapter" aria-hidden="true">
        Prólogo
      </p>
      <div className="screen-corner">
        <MuteButton />
      </div>
      <Hero
        socials={socials}
        introDone
        primaryAction={{ label: 'Entrar a la ciudad', onClick: start }}
      />
    </main>
  )
}

export default PrologueScreen
