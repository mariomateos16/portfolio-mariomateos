import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { play } from '../audio/sfx'
import BrandLogo from '../components/BrandLogo'
import HintBar from '../components/game/HintBar'
import MenuBackdrop from '../components/game/MenuBackdrop'
import MenuList, { type MenuEntry } from '../components/game/MenuList'
import MuteButton from '../components/game/MuteButton'
import Screen from '../components/game/Screen'
import { findCollectible } from '../game/actions'
import { progressOf } from '../game/progress'
import { selectContinueSlot, useGame } from '../game/store'

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
const LOGO_TAPS = 5

/** Menú principal "JUEGO" (captura 01 + 02): columna oscura, logo, opciones con icono. */
function MainMenu() {
  const navigate = useNavigate()
  const continueSlot = useGame(selectContinueSlot)
  const continueSave = useGame((state) => (continueSlot ? state.saves[continueSlot - 1] : null))
  const loadGame = useGame((state) => state.loadGame)
  const [taps, setTaps] = useState(0)
  const konami = useRef(0)

  // Coleccionable del menú: código Konami… o 5 pulsaciones en el logo (ratón, táctil o teclado).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const expected = KONAMI[konami.current]
      konami.current = event.key.toLowerCase() === expected.toLowerCase() ? konami.current + 1 : event.key === KONAMI[0] ? 1 : 0
      if (konami.current === KONAMI.length) {
        konami.current = 0
        findCollectible('menu')
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const items: MenuEntry[] = [
    ...(continueSlot && continueSave
      ? [
          {
            id: 'continue',
            label: 'Continuar',
            icon: 'resume' as const,
            detail: `Partida ${continueSlot} · ${progressOf(continueSave).percent} %`,
            onSelect: () => {
              loadGame(continueSlot)
              play('open')
              navigate('/mapa')
            },
          },
        ]
      : []),
    { id: 'load', label: 'Cargar partida', icon: 'folder', onSelect: () => navigate('/cargar') },
    { id: 'new', label: 'Nueva partida', icon: 'plusSquare', onSelect: () => navigate('/cargar?modo=nueva') },
    { id: 'settings', label: 'Ajustes', icon: 'sliders', onSelect: () => navigate('/ajustes') },
    { id: 'quick', label: 'Modo rápido', icon: 'bolt', detail: 'Portafolio completo', onSelect: () => navigate('/rapido') },
  ]

  return (
    <Screen className="menu-screen" transition="fade" label="Menú principal">
      <MenuBackdrop />
      <div className="menu-panel">
        <button
          type="button"
          className="menu-panel__brand"
          aria-label="Mario Mateos"
          onClick={() => {
            const next = taps + 1
            setTaps(next)
            if (next >= LOGO_TAPS) {
              setTaps(0)
              findCollectible('menu')
            } else play('move')
          }}
        >
          <BrandLogo className="menu-panel__logo" />
          <span className="menu-panel__name">
            Mario
            <br />
            Mateos
          </span>
        </button>

        <h1 className="ui-heading menu-panel__heading" data-stagger>
          Juego
        </h1>
        <MenuList items={items} label="Menú principal" autoFocus className="menu-panel__list" />
        <p className="menu-panel__note" data-stagger>
          Guardado automático
        </p>
      </div>

      <div className="screen-corner">
        <MuteButton />
      </div>
      <HintBar
        className="menu-screen__hints"
        hints={[
          { keys: '↑ ↓', label: 'Mover' },
          { keys: 'Enter', label: 'Seleccionar' },
        ]}
      />
    </Screen>
  )
}

export default MainMenu
