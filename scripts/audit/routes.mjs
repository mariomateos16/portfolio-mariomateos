// Rutas del juego que se auditan (Lighthouse, SEO, E2E y regresión visual).
// Las de juego no necesitan partida: un enlace directo crea una sesión de invitado (RequireSession).
export const ROUTES = [
  { id: 'inicio', path: '/' },
  { id: 'cargar', path: '/cargar' },
  { id: 'ajustes', path: '/ajustes' },
  { id: 'prologo', path: '/prologo' },
  { id: 'mapa', path: '/mapa' },
  { id: 'sobre-mi', path: '/mision/sobre-mi' },
  { id: 'habilidades', path: '/mision/habilidades' },
  { id: 'proyectos', path: '/mision/proyectos' },
  { id: 'proyecto', path: '/mision/proyectos/ubrigest' },
  { id: 'contacto', path: '/mision/contacto' },
  { id: 'completado', path: '/completado' },
  { id: 'rapido', path: '/rapido' },
  { id: 'no-existe', path: '/zona-que-no-existe' },
]

/** Rutas públicas e indexables (el resto son pantallas de partida). */
export const PUBLIC_ROUTES = ['/', '/rapido']
