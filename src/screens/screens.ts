import { lazy, type ComponentType } from 'react'

type ScreenModule = { default: ComponentType }

/**
 * Pantalla en su propio chunk (React.lazy) que además se puede precargar.
 * Si ya está cargada cuando React la pinta, lazy() recibe un thenable ya resuelto y no suspende:
 * así no se muestra el fallback y React no retiene ~300 ms la revelación del contenido
 * (lo que hace desde la v19 tras mostrar un fallback de Suspense). Ronda 2, fase 5.
 */
function lazyScreen(load: () => Promise<ScreenModule>) {
  let loaded: ScreenModule | null = null
  const preload = () =>
    load().then((module) => {
      loaded = module
      return module
    })
  const Component = lazy(() => {
    const ready = loaded
    if (!ready) return preload()
    // Thenable síncrono: React lo da por resuelto en la misma pasada de render
    const thenable: PromiseLike<ScreenModule> = {
      then: <A = ScreenModule, B = never>(onFulfilled?: ((value: ScreenModule) => A | PromiseLike<A>) | null) =>
        Promise.resolve(onFulfilled ? onFulfilled(ready) : (ready as unknown as A)) as unknown as PromiseLike<A | B>,
    }
    return thenable as Promise<ScreenModule>
  })
  return Object.assign(Component, { preload })
}

export const BootScreen = lazyScreen(() => import('./BootScreen'))
export const SlotsScreen = lazyScreen(() => import('./SlotsScreen'))
export const SettingsScreen = lazyScreen(() => import('./SettingsScreen'))
export const PrologueScreen = lazyScreen(() => import('./PrologueScreen'))
export const MapScreen = lazyScreen(() => import('./MapScreen'))
export const AboutMission = lazyScreen(() => import('./missions/AboutMission'))
export const SkillsMission = lazyScreen(() => import('./missions/SkillsMission'))
export const ProjectsMission = lazyScreen(() => import('./missions/ProjectsMission'))
export const ProjectDetailMission = lazyScreen(() => import('./missions/ProjectDetailMission'))
export const ContactMission = lazyScreen(() => import('./missions/ContactMission'))
export const CompletedScreen = lazyScreen(() => import('./CompletedScreen'))
export const QuickMode = lazyScreen(() => import('./QuickMode'))
export const NotFoundScreen = lazyScreen(() => import('./NotFoundScreen'))

const ROUTES: [RegExp, { preload: () => Promise<ScreenModule> }][] = [
  [/^\/$/, BootScreen],
  [/^\/cargar$/, SlotsScreen],
  [/^\/ajustes$/, SettingsScreen],
  [/^\/prologo$/, PrologueScreen],
  [/^\/mapa$/, MapScreen],
  [/^\/mision\/sobre-mi$/, AboutMission],
  [/^\/mision\/habilidades$/, SkillsMission],
  [/^\/mision\/proyectos$/, ProjectsMission],
  [/^\/mision\/proyectos\/[^/]+$/, ProjectDetailMission],
  [/^\/mision\/contacto$/, ContactMission],
  [/^\/completado$/, CompletedScreen],
  [/^\/rapido$/, QuickMode],
]

/** Carga la pantalla de la ruta inicial antes del primer render (si falla, se resuelve igual). */
export function preloadScreen(pathname: string): Promise<unknown> {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  const screen = ROUTES.find(([pattern]) => pattern.test(path))?.[1] ?? NotFoundScreen
  return screen.preload().catch(() => null)
}
