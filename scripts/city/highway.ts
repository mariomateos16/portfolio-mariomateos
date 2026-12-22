/**
 * Paso elevado de la autovía (ronda 2): en vez de líneas pintadas en el suelo, piezas con volumen
 * para fill-extrusion. Cada pieza lleva `p` (qué es), `b` y `h` (base y techo, en metros reales:
 * el estilo no los exagera, así el tablero queda siempre por encima de las calles y por debajo
 * de los edificios medianos).
 *
 *   pillar  pilares a intervalos, del suelo al tablero
 *   deck    tablero (cara lateral oscura)
 *   top     asfalto, un poco más estrecho y por encima: la cara superior clara
 *   barrier pretiles de los bordes y mediana
 *   mark    marcas viales (carriles discontinuos y bordes), apenas por encima del asfalto
 *
 * Las rampas bajan del tablero a la avenida en tramos cortos con altura suavizada (smoothstep).
 */
import { closeRing, dist, douglasPeucker, polylineLength, rect, type MultiPolygon, type Pair, type Polygon } from './geometry'

type Props = Record<string, string | number>
export interface HighwayPiece {
  props: Props
  multi: MultiPolygon
}

/** Techo del tablero (m). Las casas exageradas miden ~11 m: el tablero pasa por encima de las calles. */
export const DECK_TOP = 9
const DECK_THICK = 1.6
const TOP_LIFT = 0.2 // asfalto sobre el tablero
const MARK_LIFT = 0.08 // marcas sobre el asfalto
const BARRIER_H = 1 // pretiles
const PILLAR_STEP = 34 // u entre pilares (68 m)
const RAMP_STEP = 3 // u por tramo de rampa (escalones de ~0,3 m: no se notan)

const r2 = (n: number) => Math.round(n * 100) / 100

/** Polilínea desplazada `d` unidades a la izquierda (normales promediadas: curvas suaves). */
export function offsetPolyline(line: Pair[], d: number): Pair[] {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)]
    const b = line[Math.min(line.length - 1, i + 1)]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [p[0] - ((b[1] - a[1]) / len) * d, p[1] + ((b[0] - a[0]) / len) * d]
  })
}

/** Punto y rumbo a una distancia `s` a lo largo de la polilínea. */
function sampleAt(line: Pair[], s: number): { at: Pair; angle: number } {
  let left = s
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]
    const b = line[i]
    const seg = dist(a, b)
    if (left <= seg || i === line.length - 1) {
      const t = seg === 0 ? 0 : Math.min(1, left / seg)
      return { at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], angle: Math.atan2(b[1] - a[1], b[0] - a[0]) }
    }
    left -= seg
  }
  return { at: line[0], angle: 0 }
}

/** Trozo de polilínea entre las distancias s0 y s1. */
function slice(line: Pair[], s0: number, s1: number): Pair[] {
  const out: Pair[] = [sampleAt(line, s0).at]
  let acc = 0
  for (let i = 1; i < line.length; i++) {
    acc += dist(line[i - 1], line[i])
    if (acc > s0 && acc < s1) out.push(line[i])
  }
  out.push(sampleAt(line, s1).at)
  return out
}

/** Trazos discontinuos de `dash` unidades con huecos de `gap`. */
function dashes(line: Pair[], dash: number, gap: number): Pair[][] {
  const total = polylineLength(line)
  const out: Pair[][] = []
  for (let s = gap / 2; s + dash <= total; s += dash + gap) out.push(slice(line, s, s + dash))
  return out
}

/** Cinta de ancho 2·half alrededor de la polilínea desplazada `off`: un solo anillo, sin uniones redondas. */
function ribbon(line: Pair[], half: number, off = 0): Polygon {
  const left = offsetPolyline(line, off + half)
  const right = offsetPolyline(line, off - half).reverse()
  return [closeRing([...left, ...right])]
}

const smoothstep = (t: number) => t * t * (3 - 2 * t)

/** ¿Cae el punto dentro de la zona visible (con margen)? Fuera no hacen falta pilares. */
const inView = ([x, y]: Pair) => x > -200 && x < 1800 && y > -520 && y < 1520

export function highwayPieces(fullLine: Pair[], highwayHalf: number, ramps: Pair[][], rampHalf: number): HighwayPiece[] {
  // La curva viene muy muestreada (catmull-rom): 0,12 u de error no se ve y quita la mitad de los puntos
  const highwayLine = douglasPeucker(fullLine, 0.12)
  const pieces: HighwayPiece[] = []
  const top = DECK_TOP
  const deckBase = top - DECK_THICK
  const asphalt = top + TOP_LIFT
  const groups = new Map<string, HighwayPiece>()
  const piece = (p: string, multi: MultiPolygon, b: number, h: number) => {
    const key = `${p}|${r2(b)}|${r2(h)}`
    const group = groups.get(key)
    if (group) group.multi.push(...multi)
    else groups.set(key, { props: { p, b: r2(b), h: r2(h) }, multi: [...multi] })
  }

  /* ---------- Tablero principal ---------- */
  const total = polylineLength(highwayLine)
  for (let s = PILLAR_STEP / 2; s < total; s += PILLAR_STEP) {
    const { at, angle } = sampleAt(highwayLine, s)
    if (!inView(at)) continue
    // Pila de puente: un muro estrecho bajo el centro del tablero
    piece('pillar', [rect(at[0], at[1], 2.2, highwayHalf * 1.1, angle)], 0, deckBase)
  }
  piece('deck', [ribbon(highwayLine, highwayHalf)], deckBase, top)
  piece('top', [ribbon(highwayLine, highwayHalf - 0.45)], top, asphalt)
  for (const side of [-1, 1]) {
    piece('barrier', [ribbon(highwayLine, 0.3, side * (highwayHalf - 0.3))], top, top + BARRIER_H)
    // Bordes continuos y carriles discontinuos (8 m de trazo, 16 m de hueco), como las líneas de antes (la mediana ya la marca su pretil)
    piece('mark', [ribbon(highwayLine, 0.22, side * 7.1)], asphalt, asphalt + MARK_LIFT)
    piece('mark', dashes(offsetPolyline(highwayLine, side * 4.2), 4, 8).map((dash) => ribbon([dash[0], dash[dash.length - 1]], 0.22)), asphalt, asphalt + MARK_LIFT)
  }
  piece('barrier', [ribbon(highwayLine, 0.65)], asphalt, asphalt + BARRIER_H * 0.8)

  /* ---------- Rampas: del tablero (inicio) a la avenida (final) ---------- */
  for (const ramp of ramps) {
    const length = polylineLength(ramp)
    const steps = Math.max(4, Math.round(length / RAMP_STEP))
    for (let k = 0; k < steps; k++) {
      const s0 = (k / steps) * length
      const s1 = ((k + 1) / steps) * length
      // Altura en el centro del tramo; los primeros tramos se funden con el tablero
      const h = top * (1 - smoothstep((k + 0.5) / steps))
      const part = slice(ramp, Math.max(0, s0 - 0.4), Math.min(length, s1 + 0.4))
      const lifted = Math.max(0.3, h)
      piece('deck', [ribbon(part, rampHalf)], Math.max(0, lifted - DECK_THICK), lifted)
      piece('top', [ribbon(part, rampHalf - 0.35)], lifted, lifted + TOP_LIFT)
      if (h > 2.5 && k % 6 === 2) {
        const { at, angle } = sampleAt(ramp, (s0 + s1) / 2)
        piece('pillar', [rect(at[0], at[1], 1.6, rampHalf * 1.2, angle)], 0, Math.max(0, lifted - DECK_THICK))
      }
    }
  }
  return [...pieces, ...groups.values()]
}
