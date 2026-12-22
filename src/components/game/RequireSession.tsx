import { useEffect, type ReactNode } from 'react'
import { startPlayClock } from '../../game/playClock'
import { selectCurrentSave, useGame } from '../../game/store'

/**
 * Nadie se queda bloqueado por no haber "empezado" el juego: si se entra por un enlace directo
 * sin partida, se crea una sesión de invitado (no ocupa ranura) y se muestra el contenido.
 */
function RequireSession({ children }: { children: ReactNode }) {
  const hasSave = useGame((state) => selectCurrentSave(state) !== null)
  const ensureSession = useGame((state) => state.ensureSession)

  useEffect(() => {
    if (!hasSave) ensureSession()
  }, [hasSave, ensureSession])

  // Tiempo jugado: corre mientras se está en una pantalla de juego.
  useEffect(() => (hasSave ? startPlayClock() : undefined), [hasSave])

  return hasSave ? children : null
}

export default RequireSession
