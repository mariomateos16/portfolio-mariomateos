import { useCallback, useRef, useState, type MouseEvent } from 'react'
import type { NavLink, SectionId, SocialLink } from '../data/types'
import { useHeaderScrolled } from '../hooks/useHeaderScrolled'
import BrandLogo from './BrandLogo'
import Icon from './Icon'
import MobileMenu from './MobileMenu'

interface HeaderProps {
  links: NavLink[]
  socials: SocialLink[]
  active: SectionId
  /** El CTA solo aparece cuando no hay otro primario en pantalla (como en la referencia). */
  showCta: boolean
  onNavigate: (id: SectionId) => void
}

function Header({ links, socials, active, showCta, onNavigate }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const scrolled = useHeaderScrolled()

  const go = (event: MouseEvent<HTMLAnchorElement>, target: SectionId) => {
    event.preventDefault()
    setMenuOpen(false)
    onNavigate(target)
  }

  const classes = ['site-header', scrolled && 'is-scrolled', menuOpen && 'is-menu-open']
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <header className={classes}>
        <div className="site-header__inner">
          <a href="#home" className="site-header__logo" aria-label="Mario Mateos WEB, ir al inicio" onClick={(event) => go(event, 'home')}>
            <BrandLogo className="site-header__logo-svg" />
          </a>

          <nav className="site-nav" aria-label="Principal">
            <ul className="site-nav__list">
              {links.map((link) => (
                <li key={link.target}>
                  <a
                    href={`#${link.target}`}
                    id={link.id}
                    className="site-nav__link"
                    aria-current={active === link.target ? 'true' : undefined}
                    onClick={(event) => go(event, link.target)}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="site-header__actions">
            <a
              href="#contact"
              className={`btn btn--primary btn--sm site-header__cta${showCta ? ' is-visible' : ''}`}
              onClick={(event) => go(event, 'contact')}
            >
              Contacto
              <Icon name="arrowRight" className="btn__icon btn__icon--move" />
            </a>
            <button
              ref={toggleRef}
              type="button"
              className="menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="menu-toggle__bar" />
              <span className="menu-toggle__bar" />
            </button>
          </div>
        </div>
      </header>

      <MobileMenu
        open={menuOpen}
        links={links}
        socials={socials}
        active={active}
        returnFocusRef={toggleRef}
        onClose={closeMenu}
        onNavigate={onNavigate}
      />
    </>
  )
}

export default Header
