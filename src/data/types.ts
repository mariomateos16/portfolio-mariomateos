import type { IconName } from '../components/icons'

export type SectionId = 'home' | 'skills' | 'projects' | 'about' | 'contact'

export interface NavLink {
  label: string
  /** id del <a> (heredado del original: link-about, …). */
  id?: string
  /** Sección a la que lleva el enlace. */
  target: SectionId
}

export interface SocialLink {
  name: string
  label: string
  url: string
  icon: IconName
}

export interface DefaultCertificate {
  kind: 'default'
  title: string
  /** Cada elemento es una línea del texto original. */
  lines: string[]
}

export interface Language {
  /** p. ej. ['Español:', 'Nativo'] */
  lines: string[]
}

export interface LanguagesCertificate {
  kind: 'languages'
  title: string
  languages: Language[]
}

export type Certificate = DefaultCertificate | LanguagesCertificate

export interface Experience {
  job: string
  company: string
  /** Formato "Mes AAAA - Mes AAAA" o "Mes AAAA - Actualidad". */
  period: string
  /** Cada elemento es una línea del texto original. */
  description: string[]
}

/** Agrupación de las habilidades en la misión del juego (no es un nivel de dominio). */
export type SkillCategory = 'fundamentos' | 'frameworks' | 'herramientas' | 'ia'

export interface Skill {
  name: string
  image: string
  category: SkillCategory
  /** Color de marca de la tecnología (hex), para el resplandor del inventario. */
  color?: string
  /** Descripción corta; si falta, la ficha no muestra ese bloque. */
  description?: string
}

export interface ResponsiveImage {
  src: string
  srcSet: string
  width: number
  height: number
}

/** Vídeo y capturas de un proyecto que no se puede probar en público. */
export interface ProjectShowcase {
  /** Por qué no hay demo pública (se muestra junto al proyecto). */
  note: string
  video: {
    src: string
    poster: string
    width: number
    height: number
    /** Qué se ve en el vídeo, para quien no puede verlo. */
    description: string
  }
  gallery: { image: ResponsiveImage; caption: string }[]
}

export interface Project {
  title: string
  /**
   * Identificador fijo de la misión secundaria (y de su URL). Sin él sale del título; ponerlo al
   * renombrar un proyecto para no perder el progreso guardado ni romper enlaces.
   */
  slug?: string
  image: ResponsiveImage
  /**
   * Punto de anclaje de la imagen cuando la tarjeta la recorta (`object-position`). Sin él, las
   * tarjetas anchas anclan a la izquierda (sirve para capturas de webs) y las demás, al centro.
   */
  imagePosition?: string
  description: string
  /** Tecnologías citadas en la propia descripción del proyecto. */
  tags: string[]
  /** Sin demo ni código públicos (p. ej., una aplicación privada con clientes), se usa `showcase`. */
  demoUrl?: string
  repoUrl?: string
  showcase?: ProjectShowcase
}

export interface ContactItem {
  kind: 'phone' | 'email'
  label: string
  href: string
  icon: IconName
}
