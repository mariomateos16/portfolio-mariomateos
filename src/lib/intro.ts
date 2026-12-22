import { isMotionReduced } from '../hooks/useReducedMotion'

/** Clave de sessionStorage que marca la intro como vista en esta sesión. */
export const INTRO_KEY = 'intro-vista'

const yaVista = () => {
  try {
    return sessionStorage.getItem(INTRO_KEY) === '1'
  } catch {
    return false
  }
}

const reducirMovimiento = () => isMotionReduced()

/** La intro solo se muestra la primera vez por sesión y nunca con movimiento reducido. */
export const shouldShowIntro = () => !yaVista() && !reducirMovimiento()

/** Marca la intro como vista. */
export const markIntroSeen = () => {
  try {
    sessionStorage.setItem(INTRO_KEY, '1')
  } catch {
    // Sin almacenamiento disponible: la intro volverá a mostrarse, sin más.
  }
}
