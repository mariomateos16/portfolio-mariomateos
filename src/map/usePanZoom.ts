import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react'
import { isMotionReduced } from '../hooks/useReducedMotion'
import { gsap } from '../lib/gsap'
import type { MapPoint } from '../game/missions'

export interface View {
  x: number
  y: number
  k: number
}

interface Options {
  width: number
  height: number
  /** Punto que se centra al empezar. */
  focus: MapPoint
}

const MAX_K = 2.6
const DRAG_THRESHOLD = 6
const PAD = 0

/**
 * Zoom y arrastre propios (sin librerías): ratón, rueda, táctil (arrastre y pellizco), botones
 * y teclado. Devuelve la vista {x, y, k}: la capa del mapa se pinta con translate + scale y las
 * chinchetas se colocan en coordenadas de pantalla (x + px·k, y + py·k).
 */
export function usePanZoom(viewportRef: RefObject<HTMLElement | null>, { width, height, focus }: Options) {
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 0 })
  const viewRef = useRef(view)
  const size = useRef({ w: 1, h: 1 })
  const moved = useRef(0)
  const tween = useRef<gsap.core.Tween | null>(null)

  const minK = useCallback(() => Math.min(size.current.w / width, size.current.h / height), [width, height])

  const clamp = useCallback(
    (v: View): View => {
      const { w, h } = size.current
      const k = Math.min(MAX_K, Math.max(minK(), v.k))
      const mw = width * k
      const mh = height * k
      const x = mw <= w ? (w - mw) / 2 : Math.min(PAD, Math.max(w - mw - PAD, v.x))
      const y = mh <= h ? (h - mh) / 2 : Math.min(PAD, Math.max(h - mh - PAD, v.y))
      return { x, y, k }
    },
    [width, height, minK],
  )

  // Topes del zoom (botones + y −). Booleanos aparte: React no repinta si no cambian.
  const [canIn, setCanIn] = useState(true)
  const [canOut, setCanOut] = useState(true)

  const apply = useCallback(
    (v: View) => {
      const next = clamp(v)
      viewRef.current = next
      setView(next)
      setCanIn(next.k < MAX_K * 0.995)
      setCanOut(next.k > minK() * 1.005)
    },
    [clamp, minK],
  )

  const centeredOn = useCallback(
    (point: MapPoint, k: number): View => ({ x: size.current.w / 2 - point.x * k, y: size.current.h / 2 - point.y * k, k }),
    [],
  )

  const animateTo = useCallback(
    (target: View, duration = 0.6, onComplete?: () => void) => {
      tween.current?.kill()
      if (isMotionReduced()) {
        apply(target)
        onComplete?.()
        return
      }
      const proxy = { ...viewRef.current }
      tween.current = gsap.to(proxy, {
        ...target,
        duration,
        ease: 'power3.inOut',
        onUpdate: () => apply(proxy),
        onComplete,
      })
    },
    [apply],
  )

  const zoomAt = useCallback(
    (factor: number, cx: number, cy: number, animate = false) => {
      const { x, y, k } = viewRef.current
      const k2 = Math.min(MAX_K, Math.max(minK(), k * factor))
      const next = { k: k2, x: cx - (cx - x) * (k2 / k), y: cy - (cy - y) * (k2 / k) }
      if (animate) animateTo(clamp(next), 0.35)
      else apply(next)
    },
    [apply, animateTo, clamp, minK],
  )

  /** Vista inicial: escritorio, el mapa cubre la pantalla; móvil, algo más alejado. */
  const initialView = useCallback(() => {
    const { w, h } = size.current
    const cover = Math.max(w / width, h / height)
    const k = w < 700 ? Math.max(minK(), Math.min(cover, 0.58)) : Math.min(cover * 1.02, MAX_K)
    return clamp(centeredOn(focus, k))
  }, [width, height, focus, clamp, centeredOn, minK])

  // Medidas, vista inicial y cambios de tamaño.
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const measure = () => {
      size.current = { w: viewport.clientWidth || 1, h: viewport.clientHeight || 1 }
    }
    measure()
    apply(initialView())
    const observer = new ResizeObserver(() => {
      measure()
      apply(viewRef.current)
    })
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [viewportRef, apply, initialView])

  // Puntero (ratón y táctil, con pellizco) y rueda.
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const pointers = new Map<number, { x: number; y: number }>()
    let pinch: { dist: number; mx: number; my: number } | null = null

    const local = (event: PointerEvent | WheelEvent) => {
      const rect = viewport.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }

    const onMove = (event: PointerEvent) => {
      const previous = pointers.get(event.pointerId)
      if (!previous) return
      const point = local(event)
      pointers.set(event.pointerId, point)
      if (pointers.size === 1) {
        const dx = point.x - previous.x
        const dy = point.y - previous.y
        moved.current += Math.abs(dx) + Math.abs(dy)
        if (moved.current > DRAG_THRESHOLD) {
          viewport.classList.add('is-dragging')
          const v = viewRef.current
          apply({ x: v.x + dx, y: v.y + dy, k: v.k })
        }
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        const dist = Math.hypot(a.x - b.x, a.y - b.y)
        const mx = (a.x + b.x) / 2
        const my = (a.y + b.y) / 2
        moved.current += DRAG_THRESHOLD + 1
        if (pinch) {
          const v = viewRef.current
          apply({ ...v, x: v.x + mx - pinch.mx, y: v.y + my - pinch.my })
          zoomAt(dist / pinch.dist, mx, my)
        }
        pinch = { dist, mx, my }
      }
    }

    const onUp = (event: PointerEvent) => {
      pointers.delete(event.pointerId)
      if (pointers.size < 2) pinch = null
      if (pointers.size === 0) {
        viewport.classList.remove('is-dragging')
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
      }
    }

    const onDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      // Los controles de la interfaz (tarjeta, botones de zoom) no arrastran el mapa.
      if ((event.target as Element).closest('[data-no-pan]')) return
      tween.current?.kill()
      if (pointers.size === 0) {
        moved.current = 0
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onUp)
        window.addEventListener('pointercancel', onUp)
      }
      pointers.set(event.pointerId, local(event))
    }

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      tween.current?.kill()
      const point = local(event)
      zoomAt(Math.exp(-event.deltaY * 0.0015), point.x, point.y)
    }

    viewport.addEventListener('pointerdown', onDown)
    viewport.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      viewport.removeEventListener('pointerdown', onDown)
      viewport.removeEventListener('wheel', onWheel)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      tween.current?.kill()
    }
  }, [viewportRef, apply, zoomAt])

  const zoomBy = useCallback(
    (factor: number) => zoomAt(factor, size.current.w / 2, size.current.h / 2, true),
    [zoomAt],
  )
  const reset = useCallback(() => animateTo(initialView()), [animateTo, initialView])
  const panTo = useCallback(
    (point: MapPoint, k = viewRef.current.k, duration?: number, onComplete?: () => void) =>
      animateTo(k === viewRef.current.k ? clamp(centeredOn(point, k)) : centeredOn(point, k), duration, onComplete),
    [animateTo, clamp, centeredOn],
  )

  /** Si el punto queda fuera de la zona visible, centra el mapa en él. */
  const ensureVisible = useCallback(
    (point: MapPoint) => {
      const { x, y, k } = viewRef.current
      const sx = x + point.x * k
      const sy = y + point.y * k
      const margin = 90
      if (sx < margin || sy < margin || sx > size.current.w - margin || sy > size.current.h - margin) panTo(point)
    },
    [panTo],
  )

  /** Desplaza la vista en píxeles de pantalla (teclado: flechas y WASD). */
  const panBy = useCallback((dx: number, dy: number) => {
    const v = viewRef.current
    apply({ ...v, x: v.x - dx, y: v.y - dy })
  }, [apply])

  /** true si el último gesto fue un arrastre (para no tomarlo como clic en una chincheta). */
  const wasDrag = useCallback(() => moved.current > DRAG_THRESHOLD, [])

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if ((event.target as Element).closest('[data-no-pan]')) return
    const step = 80
    const v = viewRef.current
    const keys: Record<string, () => void> = {
      ArrowLeft: () => apply({ ...v, x: v.x + step }),
      ArrowRight: () => apply({ ...v, x: v.x - step }),
      ArrowUp: () => apply({ ...v, y: v.y + step }),
      ArrowDown: () => apply({ ...v, y: v.y - step }),
      '+': () => zoomBy(1.3),
      '=': () => zoomBy(1.3),
      '-': () => zoomBy(1 / 1.3),
      '0': () => reset(),
    }
    const action = keys[event.key]
    if (!action) return
    event.preventDefault()
    action()
  }

  return { view, zoomBy, reset, panTo, panBy, ensureVisible, wasDrag, onKeyDown, size, canIn, canOut }
}
