import type { MouseEvent } from 'react'
import { site } from '../data/site'
import type { NavLink, SectionId, SocialLink } from '../data/types'
import BrandLogo from './BrandLogo'
import SocialIcons from './SocialIcons'

interface FooterProps {
  links: NavLink[]
  socials: SocialLink[]
  onNavigate: (id: SectionId) => void
}

/** Footer: logo centrado, redes, enlaces y copyright (como el footer de la referencia). */
function Footer({ links, socials, onNavigate }: FooterProps) {
  const go = (event: MouseEvent<HTMLAnchorElement>, target: SectionId) => {
    event.preventDefault()
    onNavigate(target)
  }

  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <a href="#home" className="site-footer__logo" aria-label="Volver al inicio" onClick={(event) => go(event, 'home')}>
          <BrandLogo className="site-footer__logo-svg" />
        </a>
        <SocialIcons links={socials} className="site-footer__socials" />
        <nav aria-label="Pie de página">
          <ul className="site-footer__links">
            {links.map((link) => (
              <li key={link.target}>
                <a href={`#${link.target}`} onClick={(event) => go(event, link.target)}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="site-footer__copy">{site.copyright}</p>
      </div>
    </footer>
  )
}

export default Footer
