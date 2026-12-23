import { Flip } from 'gsap/Flip'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Link } from 'react-router-dom'
import { play } from '../../audio/sfx'
import HiddenCube from '../../components/game/HiddenCube'
import { site } from '../../data/site'
import { skillCategories, skills } from '../../data/skills'
import type { Skill, SkillCategory } from '../../data/types'
import { sideMissions } from '../../game/missions'
import { isCoarsePointer } from '../../hooks/useGameHooks'
import { isMotionReduced, useReducedMotion } from '../../hooks/useReducedMotion'
import { gsap, useGSAP } from '../../lib/gsap'
import '../../styles/skills.css'
import MissionLayout from './MissionLayout'

// Flip solo se registra aquí: no entra en el resto de pantallas.
gsap.registerPlugin(Flip)

type Tab = 'todas' | SkillCategory

const TABS: { id: Tab; label: string }[] = [{ id: 'todas', label: 'Todas' }, ...skillCategories]
const PANEL_ID = 'skills-tabpanel'
/** Pausa mínima entre dos sonidos de "mover" al recorrer la rejilla (ms). */
const MOVE_SOUND_GAP = 90

const categoryLabel = (category: SkillCategory) => skillCategories.find((c) => c.id === category)?.label ?? ''
const skillsOf = (tab: Tab) => (tab === 'todas' ? skills : skills.filter((skill) => skill.category === tab))

/** Proyectos (misiones secundarias) cuyas tecnologías incluyen la habilidad. */
const usedIn = (skill: Skill) =>
  sideMissions.filter((side) => side.project.tags.some((tag) => tag.toLowerCase() === skill.name.toLowerCase()))

/** Color de la habilidad para el resplandor (variable CSS; sin color, el acento de la misión). */
const glowStyle = (skill: Skill) => (skill.color ? ({ '--skill-color': skill.color } as CSSProperties) : undefined)

/** Columnas reales de la rejilla (cambian con el ancho), para las flechas arriba/abajo. */
const columnsOf = (grid: HTMLElement | null) =>
  grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length || 1 : 1

/** Inclinación máxima del icono seleccionado siguiendo al puntero (grados). */
const TILT = 14

/** Misión "Mis habilidades": las tecnologías como el inventario de un juego. */
function SkillsMission() {
  const [tab, setTab] = useState<Tab>('todas')
  const [selectedName, setSelectedName] = useState(skills[0].name)
  // Inspeccionadas en esta visita (cosmético: no va al guardado). La primera ya se ve en la ficha.
  const [inspected, setInspected] = useState<ReadonlySet<string>>(() => new Set([skills[0].name]))
  const reduced = useReducedMotion()
  const panelRef = useRef<HTMLElement>(null)
  const gridRef = useRef<HTMLUListElement>(null)
  const cardContentRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)
  const glowPrevRef = useRef<HTMLDivElement>(null)
  const optionRefs = useRef(new Map<string, HTMLLIElement>())
  const lastMoveSound = useRef(0)
  const refocusGrid = useRef(false)
  const flipState = useRef<Flip.FlipState | null>(null)
  const shownColor = useRef(skills[0].color ?? '')

  const visible = skillsOf(tab)
  const selected = skills.find((skill) => skill.name === selectedName) ?? skills[0]
  const projects = usedIn(selected)

  const select = (name: string, sound: 'move' | 'select' | null) => {
    if (sound === 'select') play('select')
    else if (sound === 'move' && name !== selectedName) {
      const now = performance.now()
      if (now - lastMoveSound.current > MOVE_SOUND_GAP) {
        lastMoveSound.current = now
        play('move')
      }
    }
    setSelectedName(name)
    setInspected((current) => (current.has(name) ? current : new Set(current).add(name)))
  }

  const changeTab = (next: Tab) => {
    if (next === tab) return
    play('move')
    // Si el foco estaba en la rejilla, se pasa a la habilidad seleccionada al terminar de filtrar.
    refocusGrid.current = gridRef.current?.contains(document.activeElement) ?? false
    // FLIP: se mide la rejilla antes de filtrar; la animación se lanza tras el render.
    if (!isMotionReduced()) flipState.current = Flip.getState([...optionRefs.current.values()])
    setTab(next)
    const list = skillsOf(next)
    if (!list.some((skill) => skill.name === selectedName)) select(list[0].name, null)
  }

  const cycleTab = (dir: 1 | -1, focusTab = false) => {
    const index = TABS.findIndex((t) => t.id === tab)
    const next = TABS[(index + dir + TABS.length) % TABS.length].id
    changeTab(next)
    if (focusTab) document.getElementById(`skills-tab-${next}`)?.focus()
  }

  useEffect(() => {
    if (!refocusGrid.current) return
    refocusGrid.current = false
    optionRefs.current.get(selectedName)?.focus()
  }, [tab, selectedName])

  // ---------- Animaciones ----------
  // Entrada: los huecos caen en cascada (de pequeño y borroso a nítido, con un destello de
  // anillo) y un barrido de brillo cruza la cabecera. Total ≤ 0,9 s. fromTo + clearProps.
  useGSAP(
    () => {
      const panel = panelRef.current
      if (!panel || reduced) return
      const slots = gsap.utils.toArray<HTMLElement>('.skill-slot:not([hidden])', panel)
      const rings = gsap.utils.toArray<HTMLElement>('.skill-slot:not([hidden]) .skill-slot__ring', panel)
      const grid = gridRef.current
      grid?.setAttribute('data-animating', '')
      const tl = gsap.timeline({ onComplete: () => grid?.removeAttribute('data-animating') })
      tl.fromTo(
        slots,
        { opacity: 0, scale: 0.6, filter: 'blur(8px)' },
        { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.42, ease: 'back.out(1.6)', stagger: 0.04, clearProps: 'opacity,transform,filter' },
      )
        .fromTo(
          rings,
          { opacity: 0.9, scale: 0.7 },
          { opacity: 0, scale: 1.12, duration: 0.35, ease: 'power2.out', stagger: 0.04, clearProps: 'opacity,transform' },
          0.05,
        )
        .fromTo(
          '.skills-panel__shine',
          { xPercent: -100, opacity: 1 },
          { xPercent: 260, opacity: 0, duration: 0.85, ease: 'power2.inOut', clearProps: 'transform,opacity' },
          0,
        )
    },
    { scope: panelRef, dependencies: [] },
  )

  // Cambio de pestaña: FLIP. Las que siguen se desplazan; las que entran crecen; las que salen
  // se desvanecen y encogen (fuera del flujo, sin saltos).
  useLayoutEffect(() => {
    const state = flipState.current
    flipState.current = null
    if (!state) return
    const grid = gridRef.current
    grid?.setAttribute('data-animating', '')
    const anim = Flip.from(state, {
      targets: [...optionRefs.current.values()],
      duration: 0.45,
      ease: 'power3.inOut',
      absoluteOnLeave: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.35, delay: 0.1, clearProps: 'opacity,transform' }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.7, duration: 0.25 }),
      onComplete: () => grid?.removeAttribute('data-animating'),
    })
    return () => {
      anim.progress(1).kill()
      grid?.removeAttribute('data-animating')
    }
  }, [tab])

  // Ficha: al cambiar de selección, fundido corto con ligero desplazamiento; el resplandor del
  // color anterior se queda debajo mientras aparece el nuevo (cambio de color suave).
  useLayoutEffect(() => {
    const previous = shownColor.current
    shownColor.current = selected.color ?? ''
    // Primera ficha (al montar): sin fundido, ya entra con la tarjeta.
    if (previous === shownColor.current || isMotionReduced()) return
    const prevGlow = glowPrevRef.current
    if (prevGlow) {
      if (previous) prevGlow.style.setProperty('--skill-color', previous)
      else prevGlow.style.removeProperty('--skill-color')
    }
    const tweens = [
      gsap.fromTo(cardContentRef.current, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out', clearProps: 'opacity,transform' }),
      gsap.fromTo(glowRef.current, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.out', clearProps: 'opacity' }),
    ]
    return () => {
      for (const tween of tweens) tween.progress(1).kill()
    }
  }, [selected])

  // Inclinación 3D sutil del icono seleccionado siguiendo al puntero (escritorio, con movimiento).
  const tilt = (event: ReactPointerEvent<HTMLLIElement>) => {
    if (event.pointerType !== 'mouse' || isMotionReduced()) return
    const icon = event.currentTarget.querySelector<HTMLElement>('.skill-slot__icon')
    if (!icon) return
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width - 0.5
    const y = (event.clientY - box.top) / box.height - 0.5
    icon.style.transform = `perspective(320px) rotateX(${(-y * TILT).toFixed(1)}deg) rotateY(${(x * TILT).toFixed(1)}deg)`
  }
  const untilt = (event: ReactPointerEvent<HTMLLIElement>) => {
    event.currentTarget.querySelector<HTMLElement>('.skill-slot__icon')?.style.removeProperty('transform')
  }

  // Q / E cambian de pestaña desde cualquier sitio (como en el mapa). Esc no se toca.
  const cycleRef = useRef(cycleTab)
  useEffect(() => {
    cycleRef.current = cycleTab
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]')) return
      const key = event.key.toLowerCase()
      if (key !== 'q' && key !== 'e') return
      event.preventDefault()
      cycleRef.current(key === 'e' ? 1 : -1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Rejilla: flechas en 2D, Inicio/Fin; Enter/Espacio "seleccionan". El foco sigue a la selección.
  const onGridKey = (event: ReactKeyboardEvent<HTMLUListElement>) => {
    const index = visible.findIndex((skill) => skill.name === selectedName)
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      select(selectedName, 'select')
      return
    }
    const cols = columnsOf(gridRef.current)
    const last = visible.length - 1
    const moves: Record<string, number> = {
      ArrowRight: Math.min(index + 1, last),
      ArrowLeft: Math.max(index - 1, 0),
      ArrowDown: index + cols <= last ? index + cols : index,
      ArrowUp: index - cols >= 0 ? index - cols : index,
      Home: 0,
      End: last,
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    const next = visible[moves[event.key]]
    if (!next) return
    select(next.name, 'move')
    optionRefs.current.get(next.name)?.focus()
  }

  const coarse = isCoarsePointer()

  return (
    <MissionLayout
      mission="habilidades"
      title={site.sections.skills.title}
      path="/mision/habilidades"
      description="Habilidades de Mario Mateos: tecnologías y herramientas con las que trabaja."
    >
      <section ref={panelRef} className="g-panel skills-panel" aria-labelledby="skills-title" data-stagger>
        {/* Barrido de brillo de la entrada */}
        <span className="skills-panel__shine" aria-hidden="true" />
        <div className="g-panel__head">
          <h2 id="skills-title" className="g-panel__title">
            Inventario
          </h2>
          <div className="skills-panel__meta">
            <p className="skills-chip">
              Inspeccionadas {inspected.size}/{skills.length}
            </p>
            <p className="g-panel__meta">
              {visible.length === skills.length ? `${skills.length} tecnologías` : `${visible.length} de ${skills.length}`}
            </p>
          </div>
        </div>
        <p className="g-panel__lead">{site.sections.skills.subtitle}</p>

        <div className="skills-tabs" role="tablist" aria-label="Categorías de habilidades">
          {!coarse && (
            <kbd className="skills-tabs__key" aria-hidden="true">
              Q
            </kbd>
          )}
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`skills-tab-${item.id}`}
              className="skills-tab"
              aria-selected={tab === item.id}
              aria-controls={PANEL_ID}
              tabIndex={tab === item.id ? 0 : -1}
              onClick={() => changeTab(item.id)}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
                event.preventDefault()
                cycleTab(event.key === 'ArrowRight' ? 1 : -1, true)
              }}
            >
              {item.label}
            </button>
          ))}
          {!coarse && (
            <kbd className="skills-tabs__key" aria-hidden="true">
              E
            </kbd>
          )}
        </div>

        <div className="skills-layout">
          <div id={PANEL_ID} role="tabpanel" aria-labelledby={`skills-tab-${tab}`} className="skills-inventory">
            <ul
              ref={gridRef}
              className="skills-grid"
              role="listbox"
              aria-label="Habilidades"
              aria-orientation="horizontal"
              onKeyDown={onGridKey}
            >
              {skills.map((skill) => {
                const shown = visible.includes(skill)
                const isSelected = skill.name === selected.name
                return (
                  <li
                    key={skill.name}
                    ref={(el) => {
                      if (el) optionRefs.current.set(skill.name, el)
                      else optionRefs.current.delete(skill.name)
                    }}
                    role="option"
                    className="skill-slot"
                    aria-selected={isSelected}
                    hidden={!shown}
                    tabIndex={isSelected ? 0 : -1}
                    style={glowStyle(skill)}
                    // Ratón: pasar por encima selecciona. Táctil y lápiz: al tocar (clic). Con
                    // pointermove (no pointerenter) para que filtrar bajo un ratón quieto no
                    // seleccione lo que quede debajo.
                    onPointerMove={(event) => {
                      if (event.pointerType !== 'mouse') return
                      if (skill.name !== selectedName) select(skill.name, 'move')
                      else tilt(event)
                    }}
                    onPointerLeave={untilt}
                    onClick={() => select(skill.name, 'select')}
                  >
                    <span className="skill-slot__ring" aria-hidden="true" />
                    <span className="skill-slot__icon">
                      <img src={skill.image} alt="" width={64} height={64} decoding="async" />
                    </span>
                    <span className="skill-slot__name">{skill.name}</span>
                  </li>
                )
              })}
            </ul>
          </div>

          <aside className="skill-card" aria-label="Ficha de la habilidad" style={glowStyle(selected)}>
            {/* Anuncio breve para lectores de pantalla (la ficha entera sería demasiado). */}
            <p className="sr-only" aria-live="polite">
              {selected.name}, {categoryLabel(selected.category)}
            </p>
            <div ref={glowPrevRef} className="skill-card__glow" aria-hidden="true" />
            <div ref={glowRef} className="skill-card__glow" aria-hidden="true" />
            <div ref={cardContentRef} className="skill-card__content">
              <div className="skill-card__icon">
                <img src={selected.image} alt="" width={96} height={96} decoding="async" />
              </div>
              <p className="skill-card__category">{categoryLabel(selected.category)}</p>
              <h3 className="skill-card__name">{selected.name}</h3>
              {selected.description && <p className="skill-card__desc">{selected.description}</p>}
              {projects.length > 0 && (
                <div className="skill-card__used">
                  <h4 className="skill-card__label">Usada en</h4>
                  <ul>
                    {projects.map((side) => (
                      <li key={side.id}>
                        <Link to={side.route}>{side.title}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            {/* Coleccionable en una posición fija de la tarjeta: no depende del filtro. */}
            <HiddenCube id="habilidades" className="skill-card__cube" />
          </aside>
        </div>
      </section>
    </MissionLayout>
  )
}

export default SkillsMission
