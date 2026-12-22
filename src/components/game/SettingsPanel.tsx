import { useId, useState } from 'react'
import { play } from '../../audio/sfx'
import { useGame } from '../../game/store'
import { useUi } from '../../game/ui'
import { useSystemReducedMotion } from '../../hooks/useReducedMotion'
import Dialog from './Dialog'

interface ToggleRowProps {
  label: string
  description?: string
  checked: boolean
  onChange: (value: boolean) => void
}

function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  const id = useId()
  return (
    <div className="setting">
      <div className="setting__text">
        <span id={id} className="setting__label">
          {label}
        </span>
        {description && <span className="setting__desc">{description}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        className="switch"
        onClick={() => {
          onChange(!checked)
          play('select')
        }}
      >
        <span className="switch__state">{checked ? 'Sí' : 'No'}</span>
        <span className="switch__track" aria-hidden="true">
          <span className="switch__thumb" />
        </span>
      </button>
    </div>
  )
}

/** Ajustes persistentes: sonido, volumen, reducir movimiento y borrar datos. */
function SettingsPanel() {
  const settings = useGame((state) => state.settings)
  const setSettings = useGame((state) => state.setSettings)
  const resetAll = useGame((state) => state.resetAll)
  const pushToast = useUi((state) => state.pushToast)
  const systemReduced = useSystemReducedMotion()
  const [confirmReset, setConfirmReset] = useState(false)
  const volumeId = useId()

  return (
    <div className="settings">
      <section className="settings__group" aria-labelledby={`${volumeId}-audio`} data-stagger>
        <h2 id={`${volumeId}-audio`} className="settings__title">
          Audio
        </h2>
        <ToggleRow
          label="Sonido"
          description="Efectos de menú y de logros. Nunca hace falta para entender nada."
          checked={!settings.muted}
          onChange={(on) => setSettings({ muted: !on })}
        />
        <div className="setting">
          <div className="setting__text">
            <label htmlFor={volumeId} className="setting__label">
              Volumen
            </label>
            <span className="setting__desc">{Math.round(settings.volume * 100)} %</span>
          </div>
          <input
            id={volumeId}
            className="range"
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(settings.volume * 100)}
            disabled={settings.muted}
            onChange={(event) => setSettings({ volume: Number(event.target.value) / 100 })}
            onPointerUp={() => play('move')}
            onKeyUp={() => play('move')}
          />
        </div>
      </section>

      <section className="settings__group" aria-labelledby={`${volumeId}-motion`} data-stagger>
        <h2 id={`${volumeId}-motion`} className="settings__title">
          Accesibilidad
        </h2>
        <ToggleRow
          label="Reducir movimiento"
          description={
            systemReduced
              ? 'Tu sistema ya pide reducir el movimiento: se respeta siempre.'
              : 'Sin parallax, sin intro y con transiciones mínimas.'
          }
          checked={settings.reduceMotion || systemReduced}
          onChange={(on) => setSettings({ reduceMotion: on })}
        />
      </section>

      <section className="settings__group" aria-labelledby={`${volumeId}-data`} data-stagger>
        <h2 id={`${volumeId}-data`} className="settings__title">
          Datos
        </h2>
        <div className="setting">
          <div className="setting__text">
            <span className="setting__label">Borrar todos los datos</span>
            <span className="setting__desc">Partidas, progreso y ajustes de este navegador.</span>
          </div>
          <button type="button" className="g-btn g-btn--danger" onClick={() => setConfirmReset(true)}>
            Borrar
          </button>
        </div>
      </section>

      <Dialog
        open={confirmReset}
        title="¿Borrar todos los datos?"
        confirmLabel="Borrar todo"
        danger
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          resetAll()
          setConfirmReset(false)
          pushToast({ title: 'Datos borrados', text: 'Partidas y ajustes restablecidos', icon: 'trash', tone: 'info' })
        }}
      >
        <p>Se borrarán las 5 ranuras, el progreso y los ajustes. No se puede deshacer.</p>
      </Dialog>
    </div>
  )
}

export default SettingsPanel
