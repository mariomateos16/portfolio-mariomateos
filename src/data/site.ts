/**
 * Textos de interfaz del sitio. Lo que no existía en el portafolio original va marcado con TODO.
 */
export const site = {
  name: 'Mario Mateos',
  brand: 'Mario Mateos WEB',
  greeting: 'Hola!, Me llamo',
  copyright: '© 2024 Mario Mateos WEB',
  /** Manual del juego: la pantalla entre «Pulsa para empezar» y el menú. Único sitio donde se edita. */
  manual: {
    eyebrow: 'Manual del juego',
    title: 'Un juego para conocerme',
    lead: 'Este portafolio se juega: recorres una ciudad y cada misión te cuenta una parte de mí.',
    missionsTitle: 'Misiones principales',
    /** Qué se descubre en cada misión principal (por id de src/game/missions.ts). */
    missions: {
      'sobre-mi': 'Quién soy y mi trayectoria: experiencia laboral, certificados e idiomas.',
      habilidades: 'Las tecnologías y herramientas con las que trabajo.',
      proyectos: 'Los proyectos en los que he trabajado: qué son y con qué los hice.',
      contacto: 'Cómo ponerte en contacto conmigo.',
    },
    howTitle: 'Cómo se juega',
    /** `touch`: el texto en pantallas táctiles (sin teclado), si cambia. */
    steps: [
      { text: 'Elige una misión en el mapa (con un clic o con Tab) y pulsa «Iniciar».', touch: 'Toca una misión en el mapa y pulsa «Iniciar».' },
      { text: 'Q y E cambian entre Mapa, Informe y Progreso. Esc abre la pausa.', touch: 'Las pestañas de arriba cambian entre Mapa, Informe y Progreso. El botón de pausa abre el menú.' },
      { text: 'Completa las misiones principales para terminar el juego. Los proyectos y los cubos escondidos te llevan al 100 %.' },
    ] as { text: string; touch?: string }[],
    saveNote: 'Tu progreso se guarda solo en este navegador.',
    play: 'Jugar',
    quick: '¿Con prisa? Ver el portafolio completo',
  },
  sections: {
    skills: {
      title: 'Habilidades',
      subtitle: 'Tecnologías y herramientas con las que trabajo y tengo conocimientos.',
    },
    projects: {
      title: 'Proyectos',
      subtitle: 'Estos son algunos de mis proyectos hechos con mucho cariño',
    },
    about: {
      title: 'Sobre Mí',
      certificates: 'Certificados',
      experience: 'Experiencia laboral',
      languages: 'Idiomas',
    },
    contact: {
      title: 'Contacto',
      subtitle: 'No dudes en contactar conmigo si tienes alguna duda o propuesta.',
    },
  },
}

/**
 * Presentación de "Sobre mí" (escena fijada, se ilumina palabra a palabra).
 * Basada en la experiencia actual de src/data/experience.ts.
 */
export const synopsis =
  'Soy desarrollador frontend y actualmente trabajo en Calímaco, donde diseño y maqueto interfaces con React ' +
  'e integro APIs para conectar el frontend con el backend. Me gusta construir webs cuidadas, rápidas y fáciles de usar.'
