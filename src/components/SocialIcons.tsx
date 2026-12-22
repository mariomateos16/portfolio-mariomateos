import type { SocialLink } from '../data/types'
import Icon from './Icon'

interface SocialIconsProps {
  links: SocialLink[]
  className?: string
}

function SocialIcons({ links, className = '' }: SocialIconsProps) {
  return (
    <ul className={`socials ${className}`} aria-label="Redes sociales">
      {links.map((link) => (
        <li key={link.name}>
          <a className="icon-btn" href={link.url} target="_blank" rel="noopener noreferrer" aria-label={link.label}>
            <Icon name={link.icon} />
          </a>
        </li>
      ))}
    </ul>
  )
}

export default SocialIcons
