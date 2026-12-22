import { gameIcons, type GameIconName } from './gameIcons'

interface GameIconProps {
  name: GameIconName
  className?: string
}

/** Icono decorativo (aria-hidden): el texto accesible lo pone el control que lo contiene. */
function GameIcon({ name, className }: GameIconProps) {
  return (
    <svg
      className={['g-icon', className].filter(Boolean).join(' ')}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={gameIcons[name]} />
    </svg>
  )
}

export default GameIcon
