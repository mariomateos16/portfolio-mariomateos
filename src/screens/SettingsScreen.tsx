import { useNavigate } from 'react-router-dom'
import { play } from '../audio/sfx'
import GameIcon from '../components/game/GameIcon'
import HintBar from '../components/game/HintBar'
import MenuBackdrop from '../components/game/MenuBackdrop'
import Screen from '../components/game/Screen'
import SettingsPanel from '../components/game/SettingsPanel'
import { useDocumentMeta, useEscape } from '../hooks/useGameHooks'
import '../styles/menu.css'

function SettingsScreen() {
  const navigate = useNavigate()
  useDocumentMeta('Ajustes', 'Ajustes del portafolio-juego de Mario Mateos: sonido, volumen, reducir movimiento y calidad del mapa.')
  const back = () => {
    play('back')
    navigate('/')
  }
  useEscape(back)

  return (
    <Screen className="menu-screen settings-screen" transition="fade" label="Ajustes">
      <MenuBackdrop />
      <div className="menu-panel menu-panel--wide">
        <p className="ui-crumb" data-stagger>
          Juego /
        </p>
        <h1 className="ui-heading" data-stagger>
          Ajustes
        </h1>
        <SettingsPanel />
        <button type="button" className="g-btn g-btn--ghost settings-screen__back" onClick={back}>
          <GameIcon name="arrowLeft" />
          Volver al menú
        </button>
      </div>
      <HintBar className="menu-screen__hints" hints={[{ keys: 'Esc', label: 'Atrás', onClick: back }]} />
    </Screen>
  )
}

export default SettingsScreen
