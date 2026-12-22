import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { play } from '../../audio/sfx'
import GameIcon from './GameIcon'
import type { GameIconName } from './gameIcons'

export interface MenuEntry {
  id: string
  label: string
  icon?: GameIconName
  /** Texto pequeño a la derecha (p. ej. "Partida 2 · 38 %"). */
  detail?: ReactNode
  disabled?: boolean
  onSelect: () => void
}

interface MenuListProps {
  items: MenuEntry[]
  label: string
  /** Pone el foco en la opción activa al montar. */
  autoFocus?: boolean
  initialId?: string
  onActiveChange?: (id: string) => void
  className?: string
}

/**
 * Lista de menú de juego: flechas ↑/↓ (con vuelta), Inicio/Fin, Enter/Espacio, ratón y táctil.
 * La opción activa lleva la barra blanca en degradado. Foco itinerante (un solo tabIndex=0).
 */
function MenuList({ items, label, autoFocus = false, initialId, onActiveChange, className }: MenuListProps) {
  const enabled = items.filter((item) => !item.disabled)
  const [activeId, setActiveId] = useState(() => initialId ?? enabled[0]?.id ?? '')
  const refs = useRef(new Map<string, HTMLButtonElement>())
  // Si la opción activa desaparece (p. ej. "Continuar" al borrar), se pasa a la primera.
  const current = enabled.some((item) => item.id === activeId) ? activeId : (enabled[0]?.id ?? '')

  // Foco inicial solo al montar (el valor de `current` en ese momento).
  const initialFocus = useRef(autoFocus ? current : '')
  useEffect(() => {
    if (initialFocus.current) refs.current.get(initialFocus.current)?.focus({ preventScroll: true })
  }, [])

  const activate = (id: string, focus: boolean) => {
    if (id === current) return
    setActiveId(id)
    onActiveChange?.(id)
    play('move')
    if (focus) refs.current.get(id)?.focus({ preventScroll: true })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const index = enabled.findIndex((item) => item.id === current)
    let next = -1
    if (event.key === 'ArrowDown') next = (index + 1) % enabled.length
    else if (event.key === 'ArrowUp') next = (index - 1 + enabled.length) % enabled.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = enabled.length - 1
    if (next < 0) return
    event.preventDefault()
    activate(enabled[next].id, true)
  }

  return (
    <ul className={['menu-list', className].filter(Boolean).join(' ')} role="menu" aria-label={label} onKeyDown={onKeyDown}>
      {items.map((item) => {
        const isActive = item.id === current
        return (
          <li key={item.id} role="none">
            <button
              ref={(node) => {
                if (node) refs.current.set(item.id, node)
                else refs.current.delete(item.id)
              }}
              type="button"
              role="menuitem"
              className="menu-item"
              data-active={isActive || undefined}
              aria-disabled={item.disabled || undefined}
              tabIndex={isActive ? 0 : -1}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse' && !item.disabled) activate(item.id, true)
              }}
              onFocus={() => !item.disabled && item.id !== current && setActiveId(item.id)}
              onClick={() => {
                if (item.disabled) {
                  play('deny')
                  return
                }
                setActiveId(item.id)
                play('select')
                item.onSelect()
              }}
            >
              {item.icon && <GameIcon name={item.icon} className="menu-item__icon" />}
              <span className="menu-item__label">{item.label}</span>
              {item.detail && <span className="menu-item__detail">{item.detail}</span>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export default MenuList
