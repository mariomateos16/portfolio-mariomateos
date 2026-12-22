import { play } from '../../audio/sfx'
import { useGame } from '../../game/store'
import GameIcon from './GameIcon'

/** Botón de silencio: siempre visible en menús, HUD y misiones. */
function MuteButton({ className }: { className?: string }) {
  const muted = useGame((state) => state.settings.muted)
  const setSettings = useGame((state) => state.setSettings)
  return (
    <button
      type="button"
      className={['g-icon-btn', className].filter(Boolean).join(' ')}
      aria-pressed={muted}
      aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
      title={muted ? 'Activar sonido' : 'Silenciar sonido'}
      onClick={() => {
        setSettings({ muted: !muted })
        if (muted) window.setTimeout(() => play('select'), 30)
      }}
    >
      <GameIcon name={muted ? 'mute' : 'volume'} />
    </button>
  )
}

export default MuteButton
