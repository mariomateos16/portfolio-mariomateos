/**
 * Misiones del juego. Todo el texto sale de src/data (única fuente de verdad):
 * aquí solo se decide dónde va cada misión en el mapa y con qué icono.
 */
import { projects } from '../data/projects'
import { site } from '../data/site'
import type { Project } from '../data/types'
import type { GameIconName } from '../components/game/gameIcons'

export type MainMissionId = 'sobre-mi' | 'habilidades' | 'proyectos' | 'contacto'

/** Punto en el sistema de coordenadas del mapa (viewBox 0 0 1600 1000). */
export interface MapPoint {
  x: number
  y: number
}

export interface MainMission {
  id: MainMissionId
  title: string
  initial: string
  icon: GameIconName
  route: string
  /** Descripción corta (texto existente en src/data/site.ts). */
  summary: string
  /** Lugar ficticio del mapa (decorado de interfaz). */
  place: string
  pin: MapPoint
}

const about = site.sections.about

export const mainMissions: MainMission[] = [
  {
    id: 'sobre-mi',
    title: 'Sobre mí',
    initial: 'S',
    icon: 'user',
    route: '/mision/sobre-mi',
    summary: `${about.certificates}, ${about.experience.toLowerCase()} e ${about.languages.toLowerCase()}.`,
    place: 'Barrio Origen',
    pin: { x: 430, y: 300 },
  },
  {
    id: 'habilidades',
    title: 'Mis habilidades',
    initial: 'H',
    icon: 'layers',
    route: '/mision/habilidades',
    summary: site.sections.skills.subtitle,
    place: 'Distrito Stack',
    pin: { x: 1150, y: 270 },
  },
  {
    id: 'proyectos',
    title: 'Mis proyectos',
    initial: 'P',
    icon: 'code',
    route: '/mision/proyectos',
    summary: site.sections.projects.subtitle,
    place: 'Puerto Deploy',
    pin: { x: 1060, y: 690 },
  },
  {
    id: 'contacto',
    title: 'Contacto',
    initial: 'C',
    icon: 'mail',
    route: '/mision/contacto',
    summary: site.sections.contact.subtitle,
    place: 'Plaza del Mensaje',
    pin: { x: 360, y: 760 },
  },
]

export const mainMissionById = (id: string) => mainMissions.find((mission) => mission.id === id)

/** "App Móvil Fubtolistas" → "app-movil-fubtolistas" */
export function slugify(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** Recorta un texto largo para la tarjeta del mapa (el texto completo está en la misión). */
export function shorten(text: string, max = 96) {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`
}

export interface SideMission {
  /** slug del proyecto */
  id: string
  title: string
  summary: string
  project: Project
  route: string
  pin: MapPoint
}

const projectsHub = mainMissions[2].pin

/** Una misión secundaria por proyecto, en corro alrededor de "Mis proyectos". */
export const sideMissions: SideMission[] = projects.map((project, index) => {
  const angle = -Math.PI / 2 + (index / projects.length) * Math.PI * 2
  const radius = 150
  return {
    id: slugify(project.title),
    title: project.title,
    summary: shorten(project.description),
    project,
    route: `/mision/proyectos/${slugify(project.title)}`,
    pin: {
      x: Math.round(projectsHub.x + Math.cos(angle) * radius * 1.25),
      y: Math.round(projectsHub.y + Math.sin(angle) * radius),
    },
  }
})

export const sideMissionById = (id: string) => sideMissions.find((mission) => mission.id === id)

/** Tu posición en el mapa (la plaza central). */
export const homePoint: MapPoint = { x: 790, y: 520 }

/** Distancia "de juego": 1 unidad del mapa = 2 m. */
export function distanceLabel(to: MapPoint, from: MapPoint = homePoint) {
  const meters = Math.hypot(to.x - from.x, to.y - from.y) * 2
  return `${(meters / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} km`
}

/** Nombre legible de una ruta del juego (para "Última visita"). */
export function locationName(path: string) {
  if (path.startsWith('/mision/proyectos/')) {
    const side = sideMissionById(path.split('/')[3] ?? '')
    if (side) return side.title
  }
  const main = mainMissions.find((mission) => mission.route === path)
  if (main) return main.title
  if (path === '/prologo') return 'Prólogo'
  if (path === '/completado') return 'Juego completado'
  return 'Mapa'
}
