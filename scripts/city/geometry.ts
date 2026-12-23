/**
 * Utilidades geométricas del generador de la ciudad (solo en desarrollo, nunca en el bundle).
 * Todo trabaja en unidades de mundo (1 u = 2 m), con y hacia abajo.
 */
import * as pcModule from 'polygon-clipping'
import type { MultiPolygon, Pair, Polygon, Ring } from 'polygon-clipping'

export type { MultiPolygon, Pair, Polygon, Ring }

// polygon-clipping se publica en CommonJS: según quién lo cargue, las funciones llegan en el
// espacio de nombres o en `default`.
type Clip = typeof pcModule
const pc: Clip = (pcModule as unknown as { default?: Clip }).default ?? pcModule

type Geom = Polygon | MultiPolygon

/** Operaciones booleanas a prueba de fallos: ante una geometría degenerada devuelven vacío. */
export function union(...geoms: Geom[]): MultiPolygon {
  const valid = geoms.filter((g) => g.length > 0)
  if (valid.length === 0) return []
  try {
    return pc.union(valid[0], ...valid.slice(1))
  } catch {
    return []
  }
}
export function intersection(a: Geom, ...b: Geom[]): MultiPolygon {
  if (a.length === 0 || b.some((g) => g.length === 0)) return []
  try {
    return pc.intersection(a, ...b)
  } catch {
    return []
  }
}
export function difference(a: Geom, ...b: Geom[]): MultiPolygon {
  if (a.length === 0) return []
  const clips = b.filter((g) => g.length > 0)
  if (clips.length === 0) return isMulti(a) ? a : [a]
  try {
    return pc.difference(a, ...clips)
  } catch {
    return isMulti(a) ? a : [a]
  }
}

function isMulti(g: Geom): g is MultiPolygon {
  return Array.isArray(g[0]?.[0]?.[0])
}

/* ---------------- Azar con semilla ---------------- */

/** mulberry32: PRNG de 32 bits, misma semilla ⇒ misma secuencia. */
export function createRng(seed: number) {
  let s = seed >>> 0
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return {
    next,
    range: (min: number, max: number) => min + next() * (max - min),
    int: (min: number, max: number) => Math.floor(min + next() * (max - min + 1)),
    chance: (p: number) => next() < p,
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)],
  }
}
export type Rng = ReturnType<typeof createRng>

/* ---------------- Básicos ---------------- */

export const dist = (a: Pair, b: Pair) => Math.hypot(a[0] - b[0], a[1] - b[1])

export function rotate([x, y]: Pair, angle: number, [cx, cy]: Pair = [0, 0]): Pair {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const dx = x - cx
  const dy = y - cy
  return [cx + dx * c - dy * s, cy + dx * s + dy * c]
}

/** Cierra un anillo (primer punto repetido al final), como exige GeoJSON. */
export function closeRing(points: Pair[]): Ring {
  const first = points[0]
  const last = points[points.length - 1]
  return first[0] === last[0] && first[1] === last[1] ? points : [...points, first]
}

export function ringArea(ring: Ring) {
  let a = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1])
  return Math.abs(a / 2)
}

export function polygonArea(poly: Polygon) {
  return poly.reduce((sum, ring, index) => sum + (index === 0 ? ringArea(ring) : -ringArea(ring)), 0)
}

export const multiArea = (multi: MultiPolygon) => multi.reduce((sum, poly) => sum + polygonArea(poly), 0)

export function ringCentroid(ring: Ring): Pair {
  let x = 0
  let y = 0
  const n = ring.length - 1
  for (let i = 0; i < n; i++) {
    x += ring[i][0]
    y += ring[i][1]
  }
  return [x / n, y / n]
}

export interface Box {
  x0: number
  y0: number
  x1: number
  y1: number
}

export function bboxOf(points: Pair[]): Box {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const [x, y] of points) {
    if (x < x0) x0 = x
    if (y < y0) y0 = y
    if (x > x1) x1 = x
    if (y > y1) y1 = y
  }
  return { x0, y0, x1, y1 }
}

export const boxesOverlap = (a: Box, b: Box, pad = 0) =>
  a.x0 - pad <= b.x1 && a.x1 + pad >= b.x0 && a.y0 - pad <= b.y1 && a.y1 + pad >= b.y0

export const multiBox = (multi: MultiPolygon) => bboxOf(multi.flatMap((poly) => poly[0]))

export function pointInRing([x, y]: Pair, ring: Ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export const pointInPolygon = (p: Pair, poly: Polygon) => pointInRing(p, poly[0]) && !poly.slice(1).some((hole) => pointInRing(p, hole))
export const pointInMulti = (p: Pair, multi: MultiPolygon) => multi.some((poly) => pointInPolygon(p, poly))

/** Rectángulo girado (centro, ancho, alto, ángulo) como polígono cerrado. */
export function rect(cx: number, cy: number, w: number, h: number, angle = 0): Polygon {
  const corners: Pair[] = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ]
  return [closeRing(corners.map((p) => rotate([p[0] + cx, p[1] + cy], angle, [cx, cy])))]
}

export function ellipse(cx: number, cy: number, rx: number, ry: number, steps = 40, angle = 0): Ring {
  const points: Pair[] = []
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2
    points.push(rotate([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry], angle, [cx, cy]))
  }
  return closeRing(points)
}

/** Curva Catmull-Rom que pasa por los puntos de control. */
export function catmullRom(points: Pair[], samples = 8, closed = false): Pair[] {
  const out: Pair[] = []
  const n = points.length
  const at = (i: number) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))])
  const segments = closed ? n : n - 1
  for (let i = 0; i < segments; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    for (let s = 0; s < samples; s++) {
      const t = s / samples
      const t2 = t * t
      const t3 = t2 * t
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ])
    }
  }
  if (!closed) out.push(points[n - 1])
  return out
}

export function polylineLength(line: Pair[]) {
  let total = 0
  for (let i = 1; i < line.length; i++) total += dist(line[i - 1], line[i])
  return total
}

/** Distancia de un punto a un segmento. */
export function distToSegment(p: Pair, a: Pair, b: Pair) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len2 = dx * dx + dy * dy
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2))
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))
}

export function distToPolyline(p: Pair, line: Pair[]) {
  let best = Infinity
  for (let i = 1; i < line.length; i++) best = Math.min(best, distToSegment(p, line[i - 1], line[i]))
  return best
}

/** Simplificación de Douglas-Peucker (conserva los extremos). */
export function douglasPeucker(points: Pair[], tolerance: number): Pair[] {
  if (points.length <= 2) return points
  let worst = 0
  let index = 0
  for (let i = 1; i < points.length - 1; i++) {
    const d = distToSegment(points[i], points[0], points[points.length - 1])
    if (d > worst) {
      worst = d
      index = i
    }
  }
  if (worst <= tolerance) return [points[0], points[points.length - 1]]
  return [...douglasPeucker(points.slice(0, index + 1), tolerance).slice(0, -1), ...douglasPeucker(points.slice(index), tolerance)]
}

/**
 * Redondea las esquinas de un anillo: cada vértice con giro marcado se sustituye por una curva
 * (Bézier cuadrática) tangente a sus dos lados, de radio `radius` como mucho. Los vértices casi
 * rectos (curvas ya suaves) se dejan como están.
 */
export function roundCorners(ring: Ring, radius: number, steps = 5): Ring {
  const pts = ring.slice(0, -1)
  const n = pts.length
  const out: Pair[] = []
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n]
    const cur = pts[i]
    const next = pts[(i + 1) % n]
    const lenA = dist(prev, cur)
    const lenB = dist(cur, next)
    if (lenA < 1e-9 || lenB < 1e-9) continue
    const a: Pair = [(cur[0] - prev[0]) / lenA, (cur[1] - prev[1]) / lenA]
    const b: Pair = [(next[0] - cur[0]) / lenB, (next[1] - cur[1]) / lenB]
    const turn = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1])))
    if (turn < 0.2) {
      out.push(cur)
      continue
    }
    const t = Math.min(radius * Math.tan(turn / 2), lenA * 0.45, lenB * 0.45)
    const p1: Pair = [cur[0] - a[0] * t, cur[1] - a[1] * t]
    const p2: Pair = [cur[0] + b[0] * t, cur[1] + b[1] * t]
    for (let s = 0; s <= steps; s++) {
      const u = s / steps
      const w0 = (1 - u) * (1 - u)
      const w1 = 2 * (1 - u) * u
      const w2 = u * u
      out.push([w0 * p1[0] + w1 * cur[0] + w2 * p2[0], w0 * p1[1] + w1 * cur[1] + w2 * p2[1]])
    }
  }
  return closeRing(out)
}

/** Polígono "engordado" de una polilínea: rectángulos por tramo + octógonos en las uniones. */
export function bufferLine(line: Pair[], half: number): MultiPolygon {
  const parts: Polygon[] = []
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [bx, by] = line[i]
    const len = Math.hypot(bx - ax, by - ay)
    if (len < 1e-6) continue
    const nx = (-(by - ay) / len) * half
    const ny = ((bx - ax) / len) * half
    parts.push([
      closeRing([
        [ax + nx, ay + ny],
        [bx + nx, by + ny],
        [bx - nx, by - ny],
        [ax - nx, ay - ny],
      ]),
    ])
  }
  // Uniones redondeadas: más lados cuanto más ancho, para que los bordes grandes no se escalonen.
  const steps = Math.min(36, Math.max(8, Math.ceil(half / 2.5)))
  for (const [x, y] of line) parts.push([ellipse(x, y, half, half, steps)])
  return union(...parts)
}

/**
 * Recorta la recta a→b con un multipolígono y devuelve los tramos interiores (par-impar).
 */
export function clipSegment(a: Pair, b: Pair, area: MultiPolygon): [Pair, Pair][] {
  const ts: number[] = [0, 1]
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  for (const poly of area) {
    for (const ring of poly) {
      for (let i = 1; i < ring.length; i++) {
        const [cx, cy] = ring[i - 1]
        const ex = ring[i][0] - cx
        const ey = ring[i][1] - cy
        const den = dx * ey - dy * ex
        if (Math.abs(den) < 1e-12) continue
        const t = ((cx - a[0]) * ey - (cy - a[1]) * ex) / den
        const u = ((cx - a[0]) * dy - (cy - a[1]) * dx) / den
        if (t > 0 && t < 1 && u >= 0 && u <= 1) ts.push(t)
      }
    }
  }
  ts.sort((m, n) => m - n)
  const out: [Pair, Pair][] = []
  for (let i = 1; i < ts.length; i++) {
    const t0 = ts[i - 1]
    const t1 = ts[i]
    if (t1 - t0 < 1e-9) continue
    const mid: Pair = [a[0] + dx * ((t0 + t1) / 2), a[1] + dy * ((t0 + t1) / 2)]
    if (!pointInMulti(mid, area)) continue
    const p0: Pair = [a[0] + dx * t0, a[1] + dy * t0]
    const p1: Pair = [a[0] + dx * t1, a[1] + dy * t1]
    const last = out[out.length - 1]
    if (last && last[1][0] === p0[0] && last[1][1] === p0[1]) last[1] = p1
    else out.push([p0, p1])
  }
  return out
}

/** Recorta una polilínea con un área (tramo a tramo) y une los trozos contiguos. */
export function clipPolyline(line: Pair[], area: MultiPolygon, keepInside = true): Pair[][] {
  const out: Pair[][] = []
  for (let i = 1; i < line.length; i++) {
    const inside = clipSegment(line[i - 1], line[i], area)
    const pieces = keepInside ? inside : complement(line[i - 1], line[i], inside)
    for (const [p0, p1] of pieces) {
      const last = out[out.length - 1]
      const tail = last?.[last.length - 1]
      if (tail && Math.abs(tail[0] - p0[0]) < 1e-9 && Math.abs(tail[1] - p0[1]) < 1e-9) last.push(p1)
      else out.push([p0, p1])
    }
  }
  return out
}

function complement(a: Pair, b: Pair, inside: [Pair, Pair][]): [Pair, Pair][] {
  const out: [Pair, Pair][] = []
  let cursor = a
  for (const [p0, p1] of inside) {
    if (dist(cursor, p0) > 1e-9) out.push([cursor, p0])
    cursor = p1
  }
  if (dist(cursor, b) > 1e-9) out.push([cursor, b])
  return out
}

/** Intersección de dos segmentos (sin contar extremos compartidos exactos). */
export function segmentIntersection(a: Pair, b: Pair, c: Pair, d: Pair): Pair | null {
  const rx = b[0] - a[0]
  const ry = b[1] - a[1]
  const sx = d[0] - c[0]
  const sy = d[1] - c[1]
  const den = rx * sy - ry * sx
  if (Math.abs(den) < 1e-12) return null
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den
  const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den
  if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null
  return [a[0] + t * rx, a[1] + t * ry]
}
