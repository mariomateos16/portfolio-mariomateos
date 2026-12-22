import { useState } from 'react'
import Dialog from '../../components/game/Dialog'
import GameIcon from '../../components/game/GameIcon'
import MenuList from '../../components/game/MenuList'
import SettingsPanel from '../../components/game/SettingsPanel'
import { useCurrentSave, useProgress } from '../../hooks/useGameHooks'
import { useGame } from '../../game/store'
import { CollectiblesSection, ProgressSection } from './Reports'

type View = 'root' | 'progress' | 'collectibles' | 'settings'

interface PauseMenuProps {
  open: boolean
  onClose: () => void
  onQuit: () => void
  onQuick: () => void
}

/** Menú de pausa (Esc en el mapa): Progreso, Coleccionables, Ajustes, Guardar y salir. */
function PauseMenu({ open, onClose, onQuit, onQuick }: PauseMenuProps) {
  const [view, setView] = useState<View>('root')
  const save = useCurrentSave()
  const progress = useProgress()
  const isGuest = useGame((state) => state.playingAsGuest)

  const close = () => {
    setView('root')
    onClose()
  }
  const back = () => setView('root')

  const titles: Record<View, string> = {
    root: 'Pausa',
    progress: 'Progreso',
    collectibles: 'Coleccionables',
    settings: 'Ajustes',
  }

  return (
    // key: al cambiar de vista se remonta y el foco va al primer control de la vista nueva.
    <Dialog key={view} open={open} bare title={titles[view]} onClose={view === 'root' ? close : back} className="pause">
      {view === 'root' && (
        <>
          <p className="pause__status">
            {isGuest ? 'Partida de invitado (no se guarda)' : `Partida ${save?.id ?? ''}`} · {progress.percent} %
          </p>
          <MenuList
            label="Menú de pausa"
            autoFocus
            items={[
              { id: 'resume', label: 'Reanudar', icon: 'play', onSelect: close },
              { id: 'progress', label: 'Progreso', icon: 'flag', onSelect: () => setView('progress') },
              { id: 'collectibles', label: 'Coleccionables', icon: 'cube', onSelect: () => setView('collectibles') },
              { id: 'settings', label: 'Ajustes', icon: 'sliders', onSelect: () => setView('settings') },
              { id: 'quick', label: 'Saltar al portafolio completo', icon: 'bolt', onSelect: onQuick },
              {
                id: 'quit',
                label: isGuest ? 'Salir al menú' : 'Guardar y salir al menú',
                icon: 'logout',
                onSelect: onQuit,
              },
            ]}
          />
        </>
      )}

      {view === 'progress' && <ProgressSection />}

      {view === 'collectibles' && <CollectiblesSection />}

      {view === 'settings' && <SettingsPanel />}

      {view !== 'root' && (
        <button type="button" className="g-btn g-btn--ghost pause__back" onClick={back}>
          <GameIcon name="arrowLeft" />
          Volver (Esc)
        </button>
      )}
    </Dialog>
  )
}

export default PauseMenu
