import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/** Curvas medidas en la referencia (ver docs/referencia-gta-vi.md). */
export const EASE = {
  out: 'power3.out',
  expo: 'expo.out',
  inOut: 'power1.inOut',
} as const

/** Consultas de gsap.matchMedia: las animaciones de scroll solo con movimiento permitido. */
export const MOTION_OK = '(prefers-reduced-motion: no-preference)'
export const MOTION_REDUCED = '(prefers-reduced-motion: reduce)'
export const DESKTOP = '(min-width: 1024px)'

export { gsap, ScrollTrigger, useGSAP }
