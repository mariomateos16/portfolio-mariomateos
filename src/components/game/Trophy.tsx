import { useId } from 'react'

/** Trofeo propio (SVG) con el degradado de logro de tokens.css y el cubo M grabado. */
function Trophy({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={['trophy', className].filter(Boolean).join(' ')} viewBox="0 0 200 220" role="img" aria-label="Trofeo del 100 %">
      <defs>
        <linearGradient id={`tg-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--trophy-from)' }} />
          <stop offset="1" style={{ stopColor: 'var(--trophy-to)' }} />
        </linearGradient>
      </defs>
      <g fill={`url(#tg-${id})`}>
        <path d="M50 20h100v55a50 50 0 0 1-100 0z" />
        <path d="M50 35H25a30 30 0 0 0 30 40v-12a18 18 0 0 1-18-16h13zM150 35h25a30 30 0 0 1-30 40v-12a18 18 0 0 0 18-16h-13z" />
        <path d="M88 122h24v38H88z" />
        <path d="M60 160h80l8 26H52z" />
        <rect x="44" y="186" width="112" height="18" rx="4" />
      </g>
      <path
        d="M100 42 124 56v28l-24 14-24-14V56z M86 83V64l14 10 14-10v19"
        fill="none"
        style={{ stroke: 'var(--ui-select-text)' }}
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  )
}

export default Trophy
