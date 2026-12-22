/**
 * Coleccionables escondidos (huevos de pascua). No dan nada: son logros.
 * `memory` es el "recuerdo" que se lee al encontrarlo: lo escribe Mario (TODO).
 */
export type CollectibleId = 'menu' | 'mapa' | 'sobre-mi' | 'habilidades' | 'proyectos' | 'contacto'

export interface Collectible {
  id: CollectibleId
  name: string
  /** Pista que se ve en Pausa › Coleccionables mientras no se ha encontrado. */
  hint: string
  /** TODO: texto del recuerdo (null = pendiente de escribir). */
  memory: string | null
}

export const collectibles: Collectible[] = [
  {
    id: 'menu',
    name: 'Cubo del menú',
    hint: 'En el menú principal. Hay quien recuerda un viejo código de los videojuegos… o insiste con el logo.',
    memory: null, // TODO: recuerdo del cubo del menú
  },
  {
    id: 'mapa',
    name: 'Cubo del parque',
    hint: 'En algún parque del mapa, lejos del centro.',
    memory: null, // TODO: recuerdo del cubo del mapa
  },
  {
    id: 'sobre-mi',
    name: 'Cubo de la trayectoria',
    hint: 'En la misión "Sobre mí".',
    memory: null, // TODO: recuerdo del cubo de Sobre mí
  },
  {
    id: 'habilidades',
    name: 'Cubo del inventario',
    hint: 'En la misión "Mis habilidades".',
    memory: null, // TODO: recuerdo del cubo de Habilidades
  },
  {
    id: 'proyectos',
    name: 'Cubo del puerto',
    hint: 'En la misión "Mis proyectos".',
    memory: null, // TODO: recuerdo del cubo de Proyectos
  },
  {
    id: 'contacto',
    name: 'Cubo del buzón',
    hint: 'En la misión "Contacto".',
    memory: null, // TODO: recuerdo del cubo de Contacto
  },
]

export const collectibleById = (id: string) => collectibles.find((item) => item.id === id)
