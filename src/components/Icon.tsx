import { icons, type IconName } from './icons'

interface IconProps {
  name: IconName
  className?: string
}

/** Icono SVG decorativo: siempre aria-hidden. El texto accesible lo pone el control que lo contiene. */
function Icon({ name, className }: IconProps) {
  const { viewBox, d } = icons[name]
  return (
    <svg className={className} viewBox={viewBox} fill="currentColor" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  )
}

export default Icon
