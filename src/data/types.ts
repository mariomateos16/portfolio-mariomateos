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

export interface Skill {
  name: string
  image: string
}

export interface ResponsiveImage {
  src: string
  srcSet: string
  width: number
  height: number
}

export interface Project {
  title: string
  image: ResponsiveImage
  description: string
  /** Tecnologías citadas en la propia descripción del proyecto. */
  tags: string[]
  demoUrl: string
  repoUrl: string
}

export interface ContactItem {
  kind: 'phone' | 'email'
  label: string
  href: string
  icon: IconName
}
