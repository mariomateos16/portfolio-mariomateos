/**
 * Sintetizador mínimo con Web Audio API: osciladores + envolventes. Sin archivos de sonido,
 * así que no hay licencias de terceros. El contexto se crea en la primera interacción del
 * usuario (política de reproducción automática de los navegadores).
 */
export interface Note {
  /** Hz */
  freq: number
  /** segundos desde el inicio del efecto */
  at?: number
  /** duración en segundos */
  dur: number
  type?: OscillatorType
  /** 0..1, antes del volumen general */
  gain?: number
  /** glissando hasta esta frecuencia */
  to?: number
}

let ctx: AudioContext | null = null
let master: GainNode | null = null
let volume = 0.6

export function unlockAudio() {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return
  // Solo con un gesto real (Esc, por ejemplo, no cuenta para el navegador): sin avisos de autoplay.
  if (navigator.userActivation && !navigator.userActivation.isActive) return
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = volume
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
}

export function setMasterVolume(value: number) {
  volume = value
  if (ctx && master) master.gain.setTargetAtTime(value, ctx.currentTime, 0.015)
}

export function playNotes(notes: Note[]) {
  if (!ctx || !master || ctx.state !== 'running' || volume <= 0) return
  const start = ctx.currentTime + 0.01
  for (const note of notes) {
    const t = start + (note.at ?? 0)
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = note.type ?? 'triangle'
    osc.frequency.setValueAtTime(note.freq, t)
    if (note.to) osc.frequency.exponentialRampToValueAtTime(note.to, t + note.dur)
    const peak = note.gain ?? 0.2
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(peak, t + 0.012)
    env.gain.exponentialRampToValueAtTime(0.0001, t + note.dur)
    osc.connect(env)
    env.connect(master)
    osc.start(t)
    osc.stop(t + note.dur + 0.05)
    osc.onended = () => {
      osc.disconnect()
      env.disconnect()
    }
  }
}
