import { useEffect, useRef, type CSSProperties, type MouseEvent, type RefObject } from 'react'
import type { NavLink, SectionId, SocialLink } from '../data/types'
import BrandLogo from './BrandLogo'
import Icon from './Icon'

interface MobileMenuProps {
  open: boolean
  links: NavLink[]
  socials: SocialLink[]
  active: SectionId
  returnFocusRef: RefObject<HTMLButtonElement | null>
  onClose: () => void
  onNavigate: (id: SectionId) => void
}

const FOCUSABLE = 'a[href], button:not([disabled])'

/**
 * Menú a pantalla completa (equivale al panel de navegación de la referencia).
 * Teclado: Esc cierra, Tab queda atrapado dentro y el foco vuelve al botón al cerrar.
 */
function MobileMenu({ open, links, socials, active, returnFocusRef, onClose, onNavigate }: MobileMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    const returnTo = returnFocusRef.current
    // Foco inicial en el siguiente fotograma: en el de apertura el panel aún puede estar
    // "visibility: hidden" (transición en curso) y el navegador ignoraría el focus().
    const frame = requestAnimationFrame(() => panel?.querySelector<HTMLElement>('.mobile-menu__link')?.focus())
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !panel) return
      const focusable = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)]
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    // Si la ventana pasa a escritorio con el menú abierto, se cierra.
    const desktop = window.matchMedia('(min-width: 1024px)')
    const onDesktop = (event: MediaQueryListEvent) => event.matches && onClose()

    document.addEventListener('keydown', onKeyDown)
    desktop.addEventListener('change', onDesktop)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('keydown', onKeyDown)
      desktop.removeEventListener('change', onDesktop)
      document.body.style.overflow = ''
      // Devuelve el foco al botón solo si seguía dentro del menú (al navegar, lo recibe la sección).
      const focusInMenu = panel?.contains(document.activeElement) || document.activeElement === document.body
      if (focusInMenu) returnTo?.focus({ preventScroll: true })
    }
  }, [open, onClose, returnFocusRef])

  const go = (event: MouseEvent<HTMLAnchorElement>, target: SectionId) => {
    event.preventDefault()
    onClose()
    onNavigate(target)
  }

  return (
    <div
      ref={panelRef}
      id="mobile-menu"
      className={`mobile-menu${open ? ' is-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Menú de navegación"
      inert={!open}
    >
      <div className="mobile-menu__art" aria-hidden="true">
        <BrandLogo className="mobile-menu__logo" />
      </div>

      <div className="mobile-menu__panel">
        <button type="button" className="mobile-menu__close" onClick={onClose} aria-label="Cerrar menú">
          <Icon name="xmark" />
        </button>

        <nav aria-label="Menú">
          <ul className="mobile-menu__list">
            {links.map((link, index) => (
              <li key={link.target} style={{ '--i': index } as CSSProperties}>
                <a
                  href={`#${link.target}`}
                  className="mobile-menu__link"
                  aria-current={active === link.target ? 'true' : undefined}
                  onClick={(event) => go(event, link.target)}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <ul className="mobile-menu__socials" aria-label="Redes sociales">
          {socials.map((social) => (
            <li key={social.name}>
              <a className="icon-btn" href={social.url} target="_blank" rel="noopener noreferrer" aria-label={social.label}>
                <Icon name={social.icon} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default MobileMenu
