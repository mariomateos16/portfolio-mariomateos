import type { Certificate } from './types'

export const certificates: Certificate[] = [
  {
    kind: 'default',
    title: 'IES NUESTRA SEÑORA DE LOS REMEDIOS',
    lines: ['FP Superior Desarrollo de Aplicaciones Web (DAW)', 'Noviembre 2020 - Junio 2023'],
  },
  {
    kind: 'default',
    title: 'UDEMY',
    lines: [
      'Master en maquetación Web Avanzada paso a paso con CSS, Flexbox, CSS Grid Layout, BEM, Responsive y Animaciones',
    ],
  },
  {
    kind: 'default',
    title: 'OpenWebinars',
    lines: [
      'Curso de JavaScript nivel intermedio.',
      'Curso de HTML5 y CSS3.',
      'Curso Responsive Web Design.',
    ],
  },
  {
    kind: 'languages',
    title: 'IDIOMAS',
    languages: [{ lines: ['Español:', 'Nativo'] }, { lines: ['Inglés:', 'B2 Certificado'] }],
  },
]
