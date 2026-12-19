// Declaraciones mínimas para librerías sin tipos propios.

// Paquetes de fuentes: solo CSS (import por efecto secundario).
declare module '@fontsource-variable/*'

declare module 'typed.js' {
  export interface TypedOptions {
    strings?: string[]
    loop?: boolean
    typeSpeed?: number
    backSpeed?: number
    backDelay?: number
  }

  export default class Typed {
    constructor(element: string | Element, options: TypedOptions)
    destroy(): void
  }
}
