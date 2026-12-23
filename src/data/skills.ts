import angular from '../assets/img/angular.png'
import bootstrap from '../assets/img/bootstrap.png'
import chatgpt from '../assets/img/chatgpt.svg'
import claude from '../assets/img/claude.svg'
import css from '../assets/img/css.png'
import figma from '../assets/img/figma.svg'
import git from '../assets/img/git.svg'
import html from '../assets/img/html.png'
import ionic from '../assets/img/ionic.png'
import js from '../assets/img/js.png'
import react from '../assets/img/react.png'
import tortoisegit from '../assets/img/tortoisegit.svg'
import type { Skill, SkillCategory } from './types'

/** Pestañas de la misión «Mis habilidades», en orden. Solo agrupan: no son niveles. */
export const skillCategories: { id: SkillCategory; label: string }[] = [
  { id: 'fundamentos', label: 'Fundamentos' },
  { id: 'frameworks', label: 'Frameworks' },
  { id: 'herramientas', label: 'Herramientas' },
  { id: 'ia', label: 'IA' },
]

/**
 * `color`: color de marca de cada tecnología (el de su logotipo), para el resplandor.
 * `description`: TODO opcional, por escribir (docs/pendientes.md). Sin ella la ficha no la muestra.
 */
export const skills: Skill[] = [
  { name: 'HTML', image: html, category: 'fundamentos', color: '#e34f26' },
  { name: 'CSS', image: css, category: 'fundamentos', color: '#1572b6' },
  { name: 'JavaScript', image: js, category: 'fundamentos', color: '#f7df1e' },
  { name: 'Bootstrap', image: bootstrap, category: 'frameworks', color: '#7952b3' },
  { name: 'Angular', image: angular, category: 'frameworks', color: '#dd0031' },
  { name: 'React', image: react, category: 'frameworks', color: '#61dafb' },
  { name: 'Ionic', image: ionic, category: 'frameworks', color: '#3880ff' },
  { name: 'Git', image: git, category: 'herramientas', color: '#f05032' },
  { name: 'TortoiseGit', image: tortoisegit, category: 'herramientas', color: '#4c9a3f' },
  { name: 'Figma', image: figma, category: 'herramientas', color: '#a259ff' },
  { name: 'Claude', image: claude, category: 'ia', color: '#d97757' },
  { name: 'ChatGPT', image: chatgpt, category: 'ia', color: '#10a37f' },
]
