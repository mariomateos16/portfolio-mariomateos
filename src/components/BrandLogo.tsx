import { useId } from 'react'

interface BrandLogoProps {
  className?: string
  /** Texto accesible. Sin él, el logo es decorativo. */
  title?: string
}

/**
 * Logo (cubo con M) redibujado en SVG a partir de logo.png, para que TODO su color salga de
 * variables CSS: --logo-frame, --logo-tile-from, --logo-tile-to, --logo-glyph, --logo-glow.
 * Coordenadas medidas sobre el PNG original de 512×512.
 */
function BrandLogo({ className, title }: BrandLogoProps) {
  const id = useId().replace(/:/g, '')
  const gradientId = `logo-tile-${id}`
  const glowId = `logo-glow-${id}`

  return (
    <svg
      className={className}
      viewBox="0 0 512 512"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--logo-tile-from)' }} />
          <stop offset="1" style={{ stopColor: 'var(--logo-tile-to)' }} />
        </linearGradient>
        <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="4" result="grown" />
          <feGaussianBlur in="grown" stdDeviation="12" result="blur" />
          <feFlood style={{ floodColor: 'var(--logo-glow)' }} floodOpacity="0.9" />
          <feComposite in2="blur" operator="in" result="glow" />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect width="512" height="512" rx="108" style={{ fill: 'var(--logo-frame)' }} />
      <rect x="20" y="20" width="472" height="472" rx="88" fill={`url(#${gradientId})`} />
      <path
        filter={`url(#${glowId})`}
        fillRule="evenodd"
        style={{ fill: 'var(--logo-glyph)' }}
        d="M256 121 362 182V331L333 348V216L272 251V384L256 394 239 384V251L179 216V348L149 331V182ZM256 152 197 187 256 220 315 187Z"
      />
    </svg>
  )
}

export default BrandLogo
