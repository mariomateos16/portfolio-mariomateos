type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number
  cancelIdleCallback?: (id: number) => void
}

/**
 * Resuelve cuando el navegador ha hecho el primer pintado con contenido (`first-contentful-paint`).
 * Sin Paint Timing (o si ya pasó y no queda registro), resuelve enseguida.
 */
function firstContentfulPaint(onDone: () => void): () => void {
  let stopObserver = () => {}
  const loaded = () => {
    if (document.readyState === 'complete') {
      onDone()
      return
    }
    // Además, que haya terminado de cargar lo que pide el documento (miniatura, fuentes, chunks de la
    // pantalla). Si algo se queda colgado y load no llega, a los 4 s se sigue igual.
    let fired = false
    const onLoad = () => {
      if (fired) return
      fired = true
      window.clearTimeout(guard)
      onDone()
    }
    const guard = window.setTimeout(onLoad, 4000)
    window.addEventListener('load', onLoad, { once: true })
    stopObserver = () => {
      window.clearTimeout(guard)
      window.removeEventListener('load', onLoad)
    }
  }
  if (performance.getEntriesByName('first-contentful-paint').length > 0 || typeof PerformanceObserver === 'undefined' || !PerformanceObserver.supportedEntryTypes?.includes('paint')) {
    loaded()
    return () => stopObserver()
  }
  const observer = new PerformanceObserver((list) => {
    if (list.getEntriesByName('first-contentful-paint').length === 0) return
    observer.disconnect()
    loaded()
  })
  observer.observe({ type: 'paint', buffered: true })
  stopObserver = () => observer.disconnect()
  return () => stopObserver()
}

/**
 * Llama a `run` cuando ya hay un primer pintado con contenido y el hilo está ocioso:
 * FCP → rAF (antes del siguiente pintado) → setTimeout 0 (justo después) → requestIdleCallback.
 * `timeout` limita la espera si el hilo nunca queda libre. Safari no tiene requestIdleCallback:
 * allí se usa un setTimeout corto. Devuelve la función para cancelarlo.
 */
export function afterPaint(run: () => void, timeout = 1200): () => void {
  const w = window as IdleWindow
  let frame = 0
  let timer = 0
  let idle = 0
  let cancelled = false
  const stopFcp = firstContentfulPaint(() => {
    if (cancelled) return
    frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        if (cancelled) return
        if (w.requestIdleCallback) idle = w.requestIdleCallback(run, { timeout })
        else timer = window.setTimeout(run, 50)
      }, 0)
    })
  })
  return () => {
    cancelled = true
    stopFcp()
    cancelAnimationFrame(frame)
    window.clearTimeout(timer)
    if (idle) w.cancelIdleCallback?.(idle)
  }
}
