import Dialog from '../../components/game/Dialog'
import GameIcon from '../../components/game/GameIcon'
import { MissionList } from './Reports'

interface MissionListDialogProps {
  open: boolean
  onClose: () => void
  onStart: (route: string, id: string) => void
  distanceOf?: (point: { x: number; y: number }) => string
}

/** Alternativa accesible al mapa: todas las misiones en una lista navegable. */
function MissionListDialog({ open, onClose, onStart, distanceOf }: MissionListDialogProps) {
  return (
    <Dialog open={open} bare title="Misiones" onClose={onClose} className="mission-list-dialog">
      <MissionList onStart={onStart} distanceOf={distanceOf} />
      <button type="button" className="g-btn g-btn--ghost pause__back" onClick={onClose}>
        <GameIcon name="close" />
        Cerrar (Esc)
      </button>
    </Dialog>
  )
}

export default MissionListDialog