import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { play } from '../audio/sfx'
import Dialog from '../components/game/Dialog'
import GameIcon from '../components/game/GameIcon'
import HintBar from '../components/game/HintBar'
import MenuBackdrop from '../components/game/MenuBackdrop'
import MuteButton from '../components/game/MuteButton'
import Screen from '../components/game/Screen'
import Slot from '../components/game/Slot'
import { locationName, mainMissions, sideMissions } from '../game/missions'
import { progressOf } from '../game/progress'
import { selectContinueSlot, useGame } from '../game/store'
import { SLOT_COUNT, type Save } from '../game/types'
import { useDocumentMeta, useEscape } from '../hooks/useGameHooks'
import { WORLD_H, WORLD_W } from '../map/projection'
import '../styles/slots.css'

const CITY_PREVIEW = `${import.meta.env.BASE_URL}map/preview-city.webp`

type Pending = { kind: 'overwrite' | 'delete'; slot: number } | null

function SavePreview({ slot, save }: { slot: number; save: Save | null }) {
  const progress = progressOf(save)
  return (
    <aside className="save-preview" aria-live="polite" aria-label="Vista previa de la ranura">
      <h2 className="save-preview__title">{save ? `Partida ${slot} (${progress.percent} %)` : `Ranura ${slot}`}</h2>
      <div className="save-preview__art">
        {/* Miniatura generada con `npm run city:preview`: cenital y exactamente del tamaño del mundo */}
        <img className="save-preview__map" src={CITY_PREVIEW} alt="" width={1280} height={800} decoding="async" />
        {[...mainMissions, ...sideMissions].map((mission) => {
          const done = save ? save.completedMissions.includes(mission.id) || save.completedSide.includes(mission.id) : false
          const main = mainMissions.some((item) => item.id === mission.id)
          return (
            <span
              key={mission.id}
              className={`save-preview__dot${main ? ' is-main' : ''}${done ? ' is-done' : ''}`}
              style={{ left: `${(mission.pin.x / WORLD_W) * 100}%`, top: `${(mission.pin.y / WORLD_H) * 100}%` }}
            />
          )
        })}
      </div>
      {save ? (
        <dl className="save-preview__stats">
          <div>
            <dt>Misiones</dt>
            <dd>
              {progress.mains}/{progress.mainsTotal}
            </dd>
          </div>
          <div>
            <dt>Secundarias</dt>
            <dd>
              {progress.sides}/{progress.sidesTotal}
            </dd>
          </div>
          <div>
            <dt>Coleccionables</dt>
            <dd>
              {progress.collectibles}/{progress.collectiblesTotal}
            </dd>
          </div>
        </dl>
      ) : null}
      <p className="save-preview__text">
        {save
          ? `Última visita: ${locationName(save.lastLocation)}.`
          : 'Ranura libre. Empieza aquí una partida nueva: el progreso se guarda solo.'}
      </p>
    </aside>
  )
}

/**
 * Ranuras de partida (captura 03). Un mismo componente para "Cargar partida" y "Nueva partida"
 * (?modo=nueva). 5 ranuras; Supr borra, Esc vuelve.
 */
function SlotsScreen() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const isNew = params.get('modo') === 'nueva'
  const saves = useGame((state) => state.saves)
  const newGame = useGame((state) => state.newGame)
  const loadGame = useGame((state) => state.loadGame)
  const deleteSlot = useGame((state) => state.deleteSlot)
  const initial = useGame(selectContinueSlot) ?? 1
  const [selected, setSelected] = useState(isNew ? (saves.findIndex((save) => !save) + 1 || 1) : initial)
  const [pending, setPending] = useState<Pending>(null)
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  // Foco inicial en la ranura seleccionada: se juega con flechas y Enter desde el primer momento.
  const firstSelected = useRef(selected)
  useEffect(() => {
    refs.current[firstSelected.current - 1]?.focus({ preventScroll: true })
  }, [])

  useDocumentMeta(isNew ? 'Nueva partida' : 'Cargar partida', 'Elige una ranura para jugar al portafolio de Mario Mateos.')

  const back = () => {
    play('back')
    navigate('/')
  }
  useEscape(back, pending === null)

  const startNew = (slot: number) => {
    newGame(slot)
    play('open')
    navigate('/prologo')
  }

  const choose = (slot: number) => {
    const save = saves[slot - 1]
    play('select')
    if (isNew) {
      if (save) setPending({ kind: 'overwrite', slot })
      else startNew(slot)
      return
    }
    if (save) {
      loadGame(slot)
      play('open')
      navigate('/mapa')
    } else startNew(slot)
  }

  const askDelete = (slot: number) => {
    if (!saves[slot - 1]) {
      play('deny')
      return
    }
    setPending({ kind: 'delete', slot })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    let next = 0
    if (event.key === 'ArrowDown') next = (selected % SLOT_COUNT) + 1
    else if (event.key === 'ArrowUp') next = ((selected - 2 + SLOT_COUNT) % SLOT_COUNT) + 1
    else if (event.key === 'Home') next = 1
    else if (event.key === 'End') next = SLOT_COUNT
    else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      askDelete(selected)
      return
    }
    if (!next) return
    event.preventDefault()
    setSelected(next)
    play('move')
    refs.current[next - 1]?.focus()
  }

  const selectedSave = saves[selected - 1] ?? null

  return (
    <Screen className="slots-screen" transition="wipe" label={isNew ? 'Nueva partida' : 'Cargar partida'}>
      <MenuBackdrop variant="save" />
      <header className="slots-screen__head">
        <p className="ui-crumb" data-stagger>
          Juego /
        </p>
        <h1 className="ui-heading" data-stagger>
          {isNew ? 'Nueva partida' : 'Cargar partida'}
        </h1>
      </header>

      <div className="slots-screen__body">
        <div className="slots-screen__list-wrap">
          <ul className="slot-list" role="listbox" aria-label="Ranuras de partida">
            {saves.map((save, index) => (
              <Slot
                key={index}
                slot={index + 1}
                save={save}
                active={selected === index + 1}
                buttonRef={(node) => {
                  refs.current[index] = node
                }}
                onFocusSlot={() => {
                  if (selected !== index + 1) {
                    setSelected(index + 1)
                    play('move')
                  }
                }}
                onChoose={() => choose(index + 1)}
                onKeyDown={onKeyDown}
              />
            ))}
          </ul>
          <p className="slots-screen__page" aria-label="Página 1 de 1">
            1 / 1
          </p>
          {selectedSave && (
            <button type="button" className="g-btn g-btn--ghost slots-screen__delete" onClick={() => askDelete(selected)}>
              <GameIcon name="trash" />
              Borrar partida {selected}
            </button>
          )}
        </div>
        <SavePreview slot={selected} save={selectedSave} />
      </div>

      <div className="screen-corner">
        <MuteButton />
      </div>
      <HintBar
        className="slots-screen__hints"
        hints={[
          { keys: 'Supr', label: 'Borrar' },
          { keys: 'Enter', label: isNew ? 'Empezar aquí' : selectedSave ? 'Cargar' : 'Nueva partida' },
          { keys: 'Esc', label: 'Atrás', onClick: back },
        ]}
      />

      <Dialog
        open={pending?.kind === 'overwrite'}
        title={`¿Sobrescribir la partida ${pending?.slot ?? ''}?`}
        confirmLabel="Empezar de nuevo"
        danger
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending) startNew(pending.slot)
          setPending(null)
        }}
      >
        <p>La ranura ya tiene una partida guardada. Si empiezas una nueva aquí, se perderá su progreso.</p>
      </Dialog>
      <Dialog
        open={pending?.kind === 'delete'}
        title={`¿Borrar la partida ${pending?.slot ?? ''}?`}
        confirmLabel="Borrar"
        danger
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending) deleteSlot(pending.slot)
          play('back')
          setPending(null)
        }}
      >
        <p>Se borrará su progreso. No se puede deshacer.</p>
      </Dialog>
    </Screen>
  )
}

export default SlotsScreen
