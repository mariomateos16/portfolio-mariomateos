import type { NavLink } from './types'

/** Mismo orden que las secciones en la página. */
export const navLinks: NavLink[] = [
  { label: 'Inicio', target: 'home' },
  { label: 'Sobre mí', id: 'link-about', target: 'about' },
  { label: 'Habilidades', id: 'link-skills', target: 'skills' },
  { label: 'Proyectos', id: 'link-projects', target: 'projects' },
  { label: 'Contacto', id: 'link-contact', target: 'contact' },
]
