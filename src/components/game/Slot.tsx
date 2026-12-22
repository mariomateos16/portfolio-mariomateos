import type { KeyboardEvent } from 'react'
import { progressOf } from '../../game/progress'
import type { Save } from '../../game/types'

const dateFmt = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: '2-digit', year: '2-digit' })
const timeFmt = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

function formatSaveDate(iso: string) {
  const date = new Date(iso)
  return { date: dateFmt.format(date), time: timeFmt.format(date) }
}

interface SlotProps {
  slot: number
  save: Save | null
  active: boolean
  onFocusSlot: () => void
  onChoose: () => void
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void
  buttonRef: (node: HTMLButtonElement | null) => void
}

/** Ranura de partida (captura 03): nombre con % a la izquierda, fecha y hora a la derecha. */
function Slot({ slot, save, active, onFocusSlot, onChoose, onKeyDown, buttonRef }: SlotProps) {
  const stamp = save ? formatSaveDate(save.updatedAt) : null
  const percent = save ? progressOf(save).percent : 0
  return (
    <li role="none">
      <button
        ref={buttonRef}
        type="button"
        role="option"
        aria-selected={active}
        tabIndex={active ? 0 : -1}
        className="slot"
        data-active={active || undefined}
        data-empty={!save || undefined}
        onFocus={onFocusSlot}
        onPointerEnter={(event) => event.pointerType === 'mouse' && onFocusSlot()}
        onClick={onChoose}
        onKeyDown={onKeyDown}
      >
        <span className="slot__name">{save ? `Partida ${slot} (${percent} %)` : 'Ranura vacía'}</span>
        {stamp && (
          <span className="slot__date">
            <time dateTime={save?.updatedAt}>
              {stamp.date}&nbsp;&nbsp;{stamp.time}
            </time>
          </span>
        )}
      </button>
    </li>
  )
}

export default Slot
