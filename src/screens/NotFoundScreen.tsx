import { Link } from 'react-router-dom'
import GameIcon from '../components/game/GameIcon'
import Screen from '../components/game/Screen'
import { useDocumentMeta } from '../hooks/useGameHooks'
import '../styles/completed.css'

/** Ruta desconocida: "zona fuera del mapa", con salidas al mapa, al menú y al modo rápido. */
function NotFoundScreen() {
  useDocumentMeta('Zona fuera del mapa', 'Esta página no existe en el portafolio de Mario Mateos.', { noindex: true })
  return (
    <Screen className="lost-screen" label="Página no encontrada">
      <div className="lost">
        <p className="ui-crumb">Error 404 /</p>
        <h1 className="ui-heading">Zona fuera del mapa</h1>
        <p>Esta dirección no lleva a ninguna misión.</p>
        <div className="lost__actions">
          <Link to="/mapa" className="g-btn g-btn--accent">
            <GameIcon name="map" />
            Ir al mapa
          </Link>
          <Link to="/" className="g-btn g-btn--ghost">
            <GameIcon name="home" />
            Menú principal
          </Link>
          <Link to="/rapido" className="g-btn g-btn--ghost">
            <GameIcon name="bolt" />
            Portafolio completo
          </Link>
        </div>
      </div>
    </Screen>
  )
}

export default NotFoundScreen
