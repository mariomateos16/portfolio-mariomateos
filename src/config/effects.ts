import type { TypedOptions } from 'typed.js'
import type { TiltOptions } from 'vanilla-tilt'
import { typedStrings } from '../data/typedStrings'

export const typedOptions: TypedOptions = {
  strings: typedStrings,
  loop: true,
  typeSpeed: 50,
  backSpeed: 25,
  backDelay: 500,
}

export const tiltOptions: TiltOptions = {
  max: 15,
  // Brillo suave al inclinar la foto, a juego con el resto de la web.
  glare: true,
  'max-glare': 0.25,
  perspective: 1000,
  speed: 600,
}
