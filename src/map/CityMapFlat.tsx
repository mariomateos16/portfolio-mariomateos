import { useId, type ReactNode } from 'react'

export const MAP_W = 1600
export const MAP_H = 1000

const fill = (token: string) => ({ fill: `var(${token})` })
const stroke = (token: string) => ({ stroke: `var(${token})` })

interface CityMapFlatProps {
  className?: string
  /** Etiquetas de barrios (se ocultan en miniaturas). */
  labels?: boolean
  children?: ReactNode
}

/**
 * Mapa plano de respaldo (sin WebGL): ciudad ficticia en SVG propio, con manzanas, calles,
 * avenidas, parques, río y bahía. El mapa principal es MapView3D (MapLibre).
 * Ligera a propósito: las calles secundarias son un <pattern> (dos rejillas), no cientos de nodos.
 * Todo el color sale de tokens.css (--map-*).
 */
function CityMapFlat({ className, labels = true, children }: CityMapFlatProps) {
  const id = useId().replace(/:/g, '')
  const gridA = `grid-a-${id}`
  const gridB = `grid-b-${id}`

  return (
    <svg className={className} viewBox={`0 0 ${MAP_W} ${MAP_H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={gridA} width="72" height="54" patternUnits="userSpaceOnUse">
          <rect width="72" height="54" style={fill('--map-block')} />
          <path d="M0 0H72M0 0V54" style={stroke('--map-road')} strokeWidth="7" />
        </pattern>
        <pattern id={gridB} width="62" height="62" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
          <rect width="62" height="62" style={fill('--map-block')} />
          <path d="M0 0H62M0 0V62" style={stroke('--map-road')} strokeWidth="7" />
        </pattern>
      </defs>

      {/* Manzanas y calles */}
      <rect width={MAP_W} height={MAP_H} fill={`url(#${gridA})`} />
      <path d="M1010 0H1600V430L1260 480 1020 380Z" fill={`url(#${gridB})`} />
      <path d="M0 640 260 600 300 1000H0Z" fill={`url(#${gridB})`} />

      {/* Agua: lago, río y bahía */}
      <ellipse cx="170" cy="130" rx="130" ry="72" style={fill('--map-water')} />
      <path
        d="M640-30C615 110 700 210 676 310S560 460 604 566 805 700 948 760 1196 852 1320 900"
        fill="none"
        style={stroke('--map-water')}
        strokeWidth="54"
        strokeLinecap="round"
      />
      <path d="M1600 540C1500 590 1450 690 1385 760S1270 905 1235 1000H1600Z" style={fill('--map-water')} />
      <path d="M1600 700C1540 740 1500 820 1470 1000H1600Z" style={fill('--map-water-deep')} opacity="0.5" />

      {/* Parques */}
      <rect x="250" y="410" width="190" height="120" rx="14" style={fill('--map-park')} />
      <rect x="860" y="70" width="210" height="150" rx="14" style={fill('--map-park')} />
      <rect x="1380" y="50" width="195" height="135" rx="16" style={fill('--map-park')} />
      <rect x="40" y="690" width="150" height="190" rx="14" style={fill('--map-park')} />
      <path d="M690 820h190l40 110H690z" style={fill('--map-park')} />

      {/* Avenidas (pasan por encima del río: puentes) */}
      <g fill="none" strokeLinecap="round">
        <path d="M0 520H1600" style={stroke('--map-avenue')} strokeWidth="18" />
        <path d="M790 0V1000" style={stroke('--map-avenue')} strokeWidth="18" />
        <path d="M-20 880 1620 170" style={stroke('--map-avenue')} strokeWidth="14" />
        <path d="M0 250H1010" style={stroke('--map-road')} strokeWidth="12" />
        <path d="M300 0V1000" style={stroke('--map-road')} strokeWidth="12" />
        <path d="M1200 480V1000" style={stroke('--map-road')} strokeWidth="12" />
        <path d="M790 760H1240" style={stroke('--map-road')} strokeWidth="12" />
      </g>

      {/* Plaza central (tu posición) */}
      <circle cx="790" cy="520" r="62" style={fill('--map-land')} />
      <circle cx="790" cy="520" r="62" fill="none" style={stroke('--map-avenue')} strokeWidth="10" />

      {labels && (
        <g className="city-map__labels" style={fill('--map-label')}>
          <text x="210" y="205">BARRIO ORIGEN</text>
          <text x="1230" y="365">DISTRITO STACK</text>
          <text x="900" y="890">PUERTO DEPLOY</text>
          <text x="150" y="940">PLAZA DEL MENSAJE</text>
          <text x="1445" y="925">BAHÍA PÍXEL</text>
          <text x="1405" y="225">PARQUE CACHÉ</text>
          <text x="745" y="625">CENTRO</text>
          <text x="560" y="170" transform="rotate(-80 560 170)">RÍO COMMIT</text>
        </g>
      )}
      {children}
    </svg>
  )
}

export default CityMapFlat
