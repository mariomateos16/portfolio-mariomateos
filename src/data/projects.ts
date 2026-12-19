import appFutbolistas800 from '../assets/img/opt/appfutbolistas-800.webp'
import appFutbolistas1600 from '../assets/img/opt/appfutbolistas-1600.webp'
import webConversor800 from '../assets/img/opt/webconversor-800.webp'
import webConversor1600 from '../assets/img/opt/webconversor-1600.webp'
import webGamer800 from '../assets/img/opt/webgamer-800.webp'
import webGamer1600 from '../assets/img/opt/webgamer-1600.webp'
import webPiratas800 from '../assets/img/opt/webpiratasdelcaribe-800.webp'
import webPiratas1600 from '../assets/img/opt/webpiratasdelcaribe-1600.webp'
import webPokemon800 from '../assets/img/opt/webpokemon-800.webp'
import webPokemon1600 from '../assets/img/opt/webpokemon-1600.webp'
import webSeo800 from '../assets/img/opt/webseo-800.webp'
import webSeo1600 from '../assets/img/opt/webseo-1600.webp'
import type { Project, ResponsiveImage } from './types'

const img = (small: string, large: string, width: number, height: number): ResponsiveImage => ({
  src: large,
  srcSet: `${small} 800w, ${large} 1600w`,
  width,
  height,
})

/**
 * Los dos primeros proyectos se muestran como tarjetas grandes horizontales.
 * `tags`: tecnologías citadas en la descripción o, si no cita ninguna, los lenguajes de su
 * repositorio en GitHub (sin SCSS/Less, que vienen de una librería incluida en el repo).
 */
export const projects: Project[] = [
  {
    title: 'Web SEO',
    image: img(webSeo800, webSeo1600, 1600, 775),
    description:
      'Una página web ficticia de lo que sería una agencia seo en el cuál tiene muchas secciones, efectos, y es totalmente responsiva',
    tags: ['HTML', 'CSS', 'JavaScript'],
    demoUrl: 'https://web-seo-mariomateosweb.netlify.app/',
    repoUrl: 'https://github.com/mariomateos16/webSEO',
  },
  {
    title: 'Web GAMER',
    image: img(webGamer800, webGamer1600, 1600, 775),
    description:
      'Una maquetación web ficticia de lo que sería una página web dedicada a los videojuegos',
    tags: ['HTML', 'CSS', 'JavaScript'],
    demoUrl: 'https://web-gamer-mariomateosweb.netlify.app/',
    repoUrl: 'https://github.com/mariomateos16/web-gamer',
  },
  {
    title: 'Conversión Moneda',
    image: img(webConversor800, webConversor1600, 1600, 798),
    description:
      'Aplicación sobre conversor de moneda con React integrando una API para obtener tasas de cambio en tiempo real haciendo que sea un proyecto eficiente y funcional.',
    tags: ['React', 'API'],
    demoUrl: 'https://conversor-moneda-mariomateos.netlify.app',
    repoUrl: 'https://github.com/mariomateos16/conversor-moneda',
  },
  {
    title: 'App Móvil Fubtolistas',
    image: img(appFutbolistas800, appFutbolistas1600, 1600, 774),
    description:
      'Un aplicación web móvil hecha con Ionic Angular el cuál puedes ver las estadísticas completas de algunos jugadores de La Liga Española que están almacenados en una base de datos que es Firebase, con la posibilidad de modificar algún registro para tener al jugador totalmente actualizado.',
    tags: ['Ionic', 'Angular', 'Firebase'],
    demoUrl: 'https://app-futbolistasbbva-mariomateosweb.netlify.app/',
    repoUrl: 'https://github.com/mariomateos16/AppFutbolistas',
  },
  {
    title: 'Piratas del Caribe',
    image: img(webPiratas800, webPiratas1600, 1600, 765),
    description:
      'Aplicación web con React + JS centrada en las películas de Piratas del Caribe. Su diseño declarativo resalta, y el uso eficaz de las rutas en React ofrece una navegación fluida, brindando información detallada sobre cada película y algunos de sus personajes.',
    tags: ['React', 'JavaScript'],
    demoUrl: 'https://piratasdelcaribe-movies.netlify.app',
    repoUrl: 'https://github.com/mariomateos16/Peliculas-Piratas-del-Caribe',
  },
  {
    title: 'Pokemon Game',
    image: img(webPokemon800, webPokemon1600, 1600, 793),
    description:
      'Aplicacion web hecha con React sobre juego de memoria de Pokemon, el cual tiene tres modos de dificultad, y todos los pokemons se generan a través de una API.',
    tags: ['React', 'API'],
    demoUrl: 'https://pokemon-game-mariomateosweb.netlify.app/',
    repoUrl: 'https://github.com/mariomateos16/pokemon-game',
  },
]
