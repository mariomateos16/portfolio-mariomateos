import appFutbolistas800 from '../assets/img/opt/appfutbolistas-800.webp'
import appFutbolistas1600 from '../assets/img/opt/appfutbolistas-1600.webp'
import webGamer800 from '../assets/img/opt/webgamer-800.webp'
import webGamer1600 from '../assets/img/opt/webgamer-1600.webp'
import webPiratas800 from '../assets/img/opt/webpiratasdelcaribe-800.webp'
import webPiratas1600 from '../assets/img/opt/webpiratasdelcaribe-1600.webp'
import webPokemon800 from '../assets/img/opt/webpokemon-800.webp'
import webPokemon1600 from '../assets/img/opt/webpokemon-1600.webp'
import webSeo800 from '../assets/img/opt/webseo-800.webp'
import webSeo1600 from '../assets/img/opt/webseo-1600.webp'
import ubriAlumnos800 from '../assets/img/opt/ubrigest-alumnos-800.webp'
import ubriAlumnos1600 from '../assets/img/opt/ubrigest-alumnos-1600.webp'
import ubriInicio800 from '../assets/img/opt/ubrigest-inicio-800.webp'
import ubriInicio1600 from '../assets/img/opt/ubrigest-inicio-1600.webp'
import ubriPagos800 from '../assets/img/opt/ubrigest-pagos-800.webp'
import ubriPagos1600 from '../assets/img/opt/ubrigest-pagos-1600.webp'
import ubriPendientes800 from '../assets/img/opt/ubrigest-pendientes-800.webp'
import ubriPendientes1600 from '../assets/img/opt/ubrigest-pendientes-1600.webp'
import ubriVideo from '../assets/video/ubrigest.webm'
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
    // Aplicación privada (gimnasios reales, con usuario y contraseña): sin demo ni código públicos.
    // El vídeo y las capturas son de su modo demostración («Gimnasio Ejemplo», datos ficticios).
    title: 'UbriGest',
    image: img(ubriInicio800, ubriInicio1600, 1600, 900),
    description:
      'Aplicación web para gestionar gimnasios: alumnos, cuotas, cobros, pendientes, bajas e historial, en un panel para los entrenadores. Es multi-gimnasio: una sola aplicación y una sola base de datos, con los datos de cada gimnasio aislados del resto.',
    tags: ['Next.js', 'React', 'TypeScript', 'MUI', 'Supabase'],
    showcase: {
      note: 'Es una aplicación privada: la usan gimnasios con sus alumnos y solo se entra con usuario y contraseña, así que no tiene demo pública. El vídeo y las capturas son de una versión de demostración con datos ficticios.',
      video: {
        src: ubriVideo,
        poster: ubriInicio1600,
        width: 1280,
        height: 720,
        description:
          'Recorrido de unos 50 segundos: inicio de sesión, resumen del gimnasio, búsqueda y filtros de alumnos, ficha de un alumno, cuotas pendientes con su cobro, historial de pagos y configuración.',
      },
      gallery: [
        { image: img(ubriInicio800, ubriInicio1600, 1600, 900), caption: 'Inicio: resumen general del gimnasio' },
        { image: img(ubriAlumnos800, ubriAlumnos1600, 1600, 900), caption: 'Alumnos: búsqueda, filtros y estado de pago' },
        { image: img(ubriPendientes800, ubriPendientes1600, 1600, 900), caption: 'Pendientes: cuotas sin cobrar y recordatorios' },
        { image: img(ubriPagos800, ubriPagos1600, 1600, 900), caption: 'Pagos: historial de cobros registrados' },
      ],
    },
  },
  {
    title: 'Álbum de LaLiga',
    // Antes «App Móvil Fubtolistas»: se conserva su identificador para no perder el progreso guardado.
    slug: 'app-movil-fubtolistas',
    image: img(appFutbolistas800, appFutbolistas1600, 1600, 1000),
    // Montaje centrado (dos móviles): en la tarjeta ancha también se ancla al centro.
    imagePosition: '50% 50%',
    description:
      'Aplicación móvil hecha con Ionic y Angular: un álbum de cromos de LaLiga con los futbolistas de cada equipo, sus goles, asistencias y datos, de la temporada actual y de las cuatro anteriores. Incluye una sección de la liga con los máximos goleadores y asistentes y los últimos campeones. Los futbolistas se guardan en Firebase y se pueden añadir, editar (también su foto) y borrar.',
    tags: ['Ionic', 'Angular', 'Firebase'],
    demoUrl: 'https://app-futbolistasbbva-mariomateosweb.netlify.app/',
    repoUrl: 'https://github.com/mariomateos16/AppFutbolistas',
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
    title: 'Web SEO',
    image: img(webSeo800, webSeo1600, 1600, 775),
    description:
      'Una página web ficticia de lo que sería una agencia seo en el cuál tiene muchas secciones, efectos, y es totalmente responsiva',
    tags: ['HTML', 'CSS', 'JavaScript'],
    demoUrl: 'https://web-seo-mariomateosweb.netlify.app/',
    repoUrl: 'https://github.com/mariomateos16/webSEO',
  },
  {
    title: 'Piratas del Caribe',
    image: img(webPiratas800, webPiratas1600, 1600, 868),
    // Portada centrada (logo y películas): en la tarjeta ancha también se ancla al centro.
    imagePosition: '50% 50%',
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
