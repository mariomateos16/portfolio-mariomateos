/**
 * Miniatura de la ciudad (public/map/preview-city.webp) como mapa provisional: mismas coordenadas
 * que el mapa 3D. El encuadre de la foto lo escribe `npm run city:preview` en preview-meta.json
 * (cámara usada y proyección medida con MapLibre). No importa MapLibre: va en el chunk de la
 * pantalla y funciona antes de que llegue el 3D.
 */
import type { MapPoint } from '../game/missions'
import { pxPerUnit } from './camera'
import meta from './data/preview-meta.json'

export const PREVIEW_META = meta
export const PREVIEW_SRC = `${import.meta.env.BASE_URL}map/${meta.image.file}`

/** Cámara cenital (sin inclinación ni giro): centro en unidades de mundo y zoom de MapLibre. */
export interface PreviewCamera {
  center: MapPoint
  zoom: number
}

export interface Box {
  width: number
  height: number
}

/** Punto de mundo → píxel de la imagen original (1280 × 800). */
const toImage = (p: MapPoint) => ({
  x: meta.projection.originX + p.x * meta.projection.scaleX,
  y: meta.projection.originY + p.y * meta.projection.scaleY,
})

/** Píxel de la imagen original → punto de mundo. */
const fromImage = (x: number, y: number): MapPoint => ({
  x: (x - meta.projection.originX) / meta.projection.scaleX,
  y: (y - meta.projection.originY) / meta.projection.scaleY,
})

/** Cámara equivalente a `object-fit: cover` de la imagen en el contenedor. */
export function coverCamera(box: Box): PreviewCamera {
  const k = Math.max(box.width / meta.image.width, box.height / meta.image.height) // px de pantalla por px de imagen
  const unitPx = k * meta.projection.scaleX
  return {
    center: fromImage(meta.image.width / 2, meta.image.height / 2),
    zoom: Math.log2((unitPx * 78271.5) / 2),
  }
}

/**
 * Punto de mundo → posición en el contenedor (px CSS). Sin cámara, la imagen se ajusta con
 * `object-fit: cover`; con cámara, se usa ese centro y zoom (los del mapa 3D al empezar), así la
 * miniatura y el 3D coinciden píxel a píxel en planta.
 */
export function worldToPreviewPixel(point: MapPoint, box: Box, camera: PreviewCamera = coverCamera(box)) {
  const s = pxPerUnit(camera.zoom)
  return { x: box.width / 2 + (point.x - camera.center.x) * s, y: box.height / 2 + (point.y - camera.center.y) * s }
}

/** Posición en el contenedor → punto de mundo (inversa de worldToPreviewPixel). */
export function previewPixelToWorld(x: number, y: number, box: Box, camera: PreviewCamera = coverCamera(box)): MapPoint {
  const s = pxPerUnit(camera.zoom)
  return { x: camera.center.x + (x - box.width / 2) / s, y: camera.center.y + (y - box.height / 2) / s }
}

/** Rectángulo (px CSS) donde dibujar la imagen para esa cámara. */
export function previewImageRect(box: Box, camera: PreviewCamera = coverCamera(box)) {
  const topLeft = worldToPreviewPixel(fromImage(0, 0), box, camera)
  const bottomRight = worldToPreviewPixel(fromImage(meta.image.width, meta.image.height), box, camera)
  return { left: topLeft.x, top: topLeft.y, width: bottomRight.x - topLeft.x, height: bottomRight.y - topLeft.y }
}

export { toImage as worldToPreviewImagePixel }
