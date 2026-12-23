/**
 * Errores que no recoge ninguna pantalla (fuera del render de React: eventos, temporizadores,
 * promesas). Se registran en consola y se avisa con un mensaje amable, como mucho uno cada
 * 30 s. Los fallos de pintado de una pantalla los recoge AppErrorBoundary.
 */
import { useUi } from '../game/ui'

const NOTICE_GAP_MS = 30_000
/** Tras recargar por un chunk que no existe, no se vuelve a recargar sola antes de esto. */
const RELOAD_GAP_MS = 60_000
const RELOAD_KEY = 'recarga-por-chunk'

let lastNotice = 0

/** Fallo al traer el chunk de una pantalla (sin conexión o web actualizada mientras se jugaba). */
export function isChunkError(error: unknown) {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error)
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|Unable to preload CSS|ChunkLoadError/i.test(message)
}

/** Ruido conocido que no rompe nada: no merece avisar al jugador. */
function isNoise(reason: unknown) {
  if (reason instanceof DOMException && reason.name === 'AbortError') return true
  const text = reason instanceof Error ? `${reason.name} ${reason.message}` : String(reason ?? '')
  return /ResizeObserver loop|AbortError|The play\(\) request was interrupted|Script error\.?$/i.test(text)
}

function notify() {
  const now = Date.now()
  if (now - lastNotice < NOTICE_GAP_MS) return
  lastNotice = now
  useUi.getState().pushToast({
    title: 'Algo no ha ido bien',
    text: 'Si algo deja de responder, vuelve al menú o recarga la página. Tu partida no se pierde.',
    icon: 'close',
    tone: 'info',
  })
}

/** Una sola recarga automática por minuto (evita bucles si el archivo falta de verdad). */
function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0)
    if (Date.now() - last < RELOAD_GAP_MS) return false
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    return false
  }
  window.location.reload()
  return true
}

export function installGlobalErrorHandlers() {
  window.addEventListener('error', (event) => {
    // Recursos que no cargan (imagen, script): el propio elemento ya lo gestiona
    if (!(event instanceof ErrorEvent) || isNoise(event.error ?? event.message)) return
    console.error('[global] Error sin capturar', event.error ?? event.message)
    notify()
  })
  window.addEventListener('unhandledrejection', (event) => {
    if (isNoise(event.reason)) return
    console.error('[global] Promesa rechazada sin capturar', event.reason)
    notify()
  })
  // Vite avisa cuando no puede precargar un chunk. Con conexión, lo normal es que la web se haya
  // publicado de nuevo y el chunk tenga otro nombre: se recarga una vez. Sin conexión, la pantalla
  // muestra su aviso con «Reintentar» (AppErrorBoundary).
  window.addEventListener('vite:preloadError', (event) => {
    if (navigator.onLine && reloadOnce()) event.preventDefault()
  })
}
