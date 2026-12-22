/**
 * Rutas por calles: Dijkstra sobre el grafo que exporta el generador (roads-graph.json).
 * Todo en unidades de mundo. El grafo es la componente conexa mayor de calles y avenidas (la
 * autovía no cuenta: sus cruces son pasos elevados).
 */
import graphData from './data/roads-graph.json'
import type { WorldPoint } from './projection'

interface Graph {
  xs: Float64Array
  ys: Float64Array
  /** Lista de adyacencia: para cada nodo, pares [vecino, longitud]. */
  adjacency: [number, number][][]
  edges: [number, number][]
}

let graph: Graph | null = null

function load(): Graph {
  if (graph) return graph
  const { nodes, edges } = graphData as { nodes: number[]; edges: number[] }
  const count = nodes.length / 2
  const xs = new Float64Array(count)
  const ys = new Float64Array(count)
  for (let i = 0; i < count; i++) {
    xs[i] = nodes[i * 2]
    ys[i] = nodes[i * 2 + 1]
  }
  const adjacency: [number, number][][] = Array.from({ length: count }, () => [])
  const pairs: [number, number][] = []
  for (let i = 0; i < edges.length; i += 2) {
    const a = edges[i]
    const b = edges[i + 1]
    const length = Math.hypot(xs[a] - xs[b], ys[a] - ys[b])
    adjacency[a].push([b, length])
    adjacency[b].push([a, length])
    pairs.push([a, b])
  }
  graph = { xs, ys, adjacency, edges: pairs }
  return graph
}

interface Snap {
  edge: [number, number]
  point: WorldPoint
  /** Distancia desde el nodo a del tramo hasta el punto proyectado. */
  along: number
  length: number
}

/** Punto de calle más cercano a p. */
function snap(g: Graph, p: WorldPoint): Snap | null {
  let best: Snap | null = null
  let bestDist = Infinity
  for (const [a, b] of g.edges) {
    const ax = g.xs[a]
    const ay = g.ys[a]
    const dx = g.xs[b] - ax
    const dy = g.ys[b] - ay
    const len2 = dx * dx + dy * dy
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / len2))
    const x = ax + t * dx
    const y = ay + t * dy
    const d = Math.hypot(p.x - x, p.y - y)
    if (d < bestDist) {
      bestDist = d
      const length = Math.sqrt(len2)
      best = { edge: [a, b], point: { x, y }, along: t * length, length }
    }
  }
  return best
}

/** Montículo binario mínimo de [prioridad, nodo]. */
class Heap {
  private items: [number, number][] = []
  get size() {
    return this.items.length
  }
  push(item: [number, number]) {
    const items = this.items
    items.push(item)
    let i = items.length - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (items[parent][0] <= items[i][0]) break
      ;[items[parent], items[i]] = [items[i], items[parent]]
      i = parent
    }
  }
  pop(): [number, number] | undefined {
    const items = this.items
    const top = items[0]
    const last = items.pop()
    if (items.length && last) {
      items[0] = last
      let i = 0
      for (;;) {
        const l = i * 2 + 1
        const r = l + 1
        let m = i
        if (l < items.length && items[l][0] < items[m][0]) m = l
        if (r < items.length && items[r][0] < items[m][0]) m = r
        if (m === i) break
        ;[items[m], items[i]] = [items[i], items[m]]
        i = m
      }
    }
    return top
  }
}

export interface Route {
  points: WorldPoint[]
  /** false: no hay camino por calles y la ruta es una recta. */
  byStreets: boolean
  /** Longitud en unidades de mundo. */
  length: number
}

const lengthOf = (points: WorldPoint[]) => points.reduce((sum, p, i) => (i === 0 ? 0 : sum + Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y)), 0)

/** Ruta más corta por calles desde `from` hasta `to`. */
/** Última ruta calculada: mismos extremos ⇒ mismo objeto (la animación de la ruta no se repite). */
let lastRoute: { key: string; route: Route } | null = null

export function findRoute(from: WorldPoint, to: WorldPoint): Route {
  const key = `${from.x},${from.y}>${to.x},${to.y}`
  if (lastRoute?.key === key) return lastRoute.route
  const route = computeRoute(from, to)
  lastRoute = { key, route }
  return route
}

function computeRoute(from: WorldPoint, to: WorldPoint): Route {
  const straight: Route = { points: [from, to], byStreets: false, length: Math.hypot(to.x - from.x, to.y - from.y) }
  const g = load()
  const start = snap(g, from)
  const end = snap(g, to)
  if (!start || !end) return straight

  // Mismo tramo: no hace falta buscar
  const sameEdge = (start.edge[0] === end.edge[0] && start.edge[1] === end.edge[1]) || (start.edge[0] === end.edge[1] && start.edge[1] === end.edge[0])
  if (sameEdge) {
    const points = [from, start.point, end.point, to]
    return { points, byStreets: true, length: lengthOf(points) }
  }

  // Nodos virtuales: n = inicio, n + 1 = final
  const n = g.xs.length
  const START = n
  const END = n + 1
  const extra = new Map<number, [number, number][]>()
  const link = (a: number, b: number, w: number) => {
    extra.set(a, [...(extra.get(a) ?? []), [b, w]])
    extra.set(b, [...(extra.get(b) ?? []), [a, w]])
  }
  link(START, start.edge[0], start.along)
  link(START, start.edge[1], start.length - start.along)
  link(END, end.edge[0], end.along)
  link(END, end.edge[1], end.length - end.along)

  const distTo = new Float64Array(n + 2).fill(Infinity)
  const prev = new Int32Array(n + 2).fill(-1)
  distTo[START] = 0
  const heap = new Heap()
  heap.push([0, START])
  while (heap.size) {
    const [d, node] = heap.pop() as [number, number]
    if (d > distTo[node]) continue
    if (node === END) break
    const neighbours = node < n ? g.adjacency[node] : []
    for (const list of [neighbours, extra.get(node) ?? []]) {
      for (const [next, w] of list) {
        const nd = d + w
        if (nd < distTo[next]) {
          distTo[next] = nd
          prev[next] = node
          heap.push([nd, next])
        }
      }
    }
  }
  if (!Number.isFinite(distTo[END])) return straight

  const path: WorldPoint[] = []
  for (let node = prev[END]; node !== START && node !== -1; node = prev[node]) path.push({ x: g.xs[node], y: g.ys[node] })
  path.reverse()
  const points = [from, start.point, ...path, end.point, to]
  return { points, byStreets: true, length: lengthOf(points) }
}
