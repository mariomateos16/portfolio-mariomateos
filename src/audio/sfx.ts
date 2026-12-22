import { useGame } from '../game/store'
import { playNotes, setMasterVolume, unlockAudio, type Note } from './synth'

/** Efectos del juego. Frecuencias de la escala de Do mayor (sonido "amable", nada estridente). */
const effects = {
  move: [{ freq: 880, dur: 0.05, type: 'triangle', gain: 0.1 }],
  select: [
    { freq: 660, dur: 0.07, type: 'square', gain: 0.06 },
    { freq: 990, at: 0.05, dur: 0.1, type: 'triangle', gain: 0.12 },
  ],
  back: [{ freq: 520, to: 330, dur: 0.14, type: 'triangle', gain: 0.12 }],
  deny: [{ freq: 196, dur: 0.12, type: 'square', gain: 0.05 }],
  open: [
    { freq: 300, to: 900, dur: 0.35, type: 'sine', gain: 0.14 },
    { freq: 1200, at: 0.2, dur: 0.25, type: 'triangle', gain: 0.06 },
  ],
  close: [{ freq: 900, to: 300, dur: 0.3, type: 'sine', gain: 0.12 }],
  start: [
    { freq: 220, to: 440, dur: 0.8, type: 'sine', gain: 0.16 },
    { freq: 660, at: 0.35, dur: 0.6, type: 'triangle', gain: 0.08 },
    { freq: 880, at: 0.55, dur: 0.7, type: 'sine', gain: 0.06 },
  ],
  mission: [
    { freq: 523.25, dur: 0.14 },
    { freq: 659.25, at: 0.09, dur: 0.14 },
    { freq: 783.99, at: 0.18, dur: 0.14 },
    { freq: 1046.5, at: 0.27, dur: 0.5, gain: 0.22 },
  ],
  collectible: [
    { freq: 1567.98, dur: 0.4, type: 'sine', gain: 0.14 },
    { freq: 2093, at: 0.07, dur: 0.55, type: 'sine', gain: 0.12 },
    { freq: 2637, at: 0.14, dur: 0.5, type: 'sine', gain: 0.06 },
  ],
  complete: [
    { freq: 392, dur: 0.16 },
    { freq: 523.25, at: 0.12, dur: 0.16 },
    { freq: 659.25, at: 0.24, dur: 0.16 },
    { freq: 783.99, at: 0.36, dur: 0.2 },
    { freq: 1046.5, at: 0.55, dur: 1, gain: 0.18 },
    { freq: 1318.5, at: 0.55, dur: 1, gain: 0.12 },
    { freq: 523.25, at: 0.55, dur: 1, type: 'sine', gain: 0.12 },
  ],
} satisfies Record<string, Note[]>

export type SfxName = keyof typeof effects

export function play(name: SfxName) {
  const { muted } = useGame.getState().settings
  if (muted) return
  playNotes(effects[name])
}

/** Engancha el volumen al store y desbloquea el audio en la primera interacción. */
export function installAudio() {
  const apply = () => {
    const { muted, volume } = useGame.getState().settings
    setMasterVolume(muted ? 0 : volume)
  }
  apply()
  const unsubscribe = useGame.subscribe(apply)

  // Cada navegador da el "gesto" en un evento distinto (ratón: pointerdown; táctil: pointerup).
  const events = ['pointerdown', 'pointerup', 'keydown'] as const
  const unlock = () => unlockAudio()
  for (const name of events) window.addEventListener(name, unlock, { capture: true })
  return () => {
    unsubscribe()
    for (const name of events) window.removeEventListener(name, unlock, { capture: true })
  }
}
