import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import HiddenCube from '../../components/game/HiddenCube'
import { site } from '../../data/site'
import { skillCategories, skills } from '../../data/skills'
import type { Skill, SkillCategory } from '../../data/types'
import { sideMissions } from '../../game/missions'
import '../../styles/skills.css'
import MissionLayout from './MissionLayout'

type Tab = 'todas' | SkillCategory

const TABS: { id: Tab; label: string }[] = [{ id: 'todas', label: 'Todas' }, ...skillCategories]
const PANEL_ID = 'skills-tabpanel'

const categoryLabel = (category: SkillCategory) => skillCategories.find((c) => c.id === category)?.label ?? ''

/** Proyectos (misiones secundarias) cuyas tecnologías incluyen la habilidad. */
const usedIn = (skill: Skill) =>
  sideMissions.filter((side) => side.project.tags.some((tag) => tag.toLowerCase() === skill.name.toLowerCase()))

/** Color de la habilidad para el resplandor (variable CSS; sin color, el acento de la misión). */
const glowStyle = (skill: Skill) => (skill.color ? ({ '--skill-color': skill.color } as CSSProperties) : undefined)

/** Misión "Mis habilidades": las tecnologías como el inventario de un juego. */
function SkillsMission() {
  const [tab, setTab] = useState<Tab>('todas')
  const [selectedName, setSelectedName] = useState(skills[0].name)

  const visible = tab === 'todas' ? skills : skills.filter((skill) => skill.category === tab)
  const selected = skills.find((skill) => skill.name === selectedName) ?? skills[0]
  const projects = usedIn(selected)

  const changeTab = (next: Tab) => {
    setTab(next)
    const list = next === 'todas' ? skills : skills.filter((skill) => skill.category === next)
    if (!list.some((skill) => skill.name === selectedName)) setSelectedName(list[0].name)
  }

  return (
    <MissionLayout
      mission="habilidades"
      title={site.sections.skills.title}
      path="/mision/habilidades"
      description="Habilidades de Mario Mateos: tecnologías y herramientas con las que trabaja."
    >
      <section className="g-panel skills-panel" aria-labelledby="skills-title" data-stagger>
        <div className="g-panel__head">
          <h2 id="skills-title" className="g-panel__title">
            Inventario
          </h2>
          <p className="g-panel__meta">
            {visible.length === skills.length ? `${skills.length} tecnologías` : `${visible.length} de ${skills.length}`}
          </p>
        </div>
        <p className="g-panel__lead">{site.sections.skills.subtitle}</p>

        <div className="skills-tabs" role="tablist" aria-label="Categorías de habilidades">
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
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="skills-layout">
          <div id={PANEL_ID} role="tabpanel" aria-labelledby={`skills-tab-${tab}`} className="skills-inventory">
            <ul className="skills-grid" role="listbox" aria-label="Habilidades" aria-orientation="horizontal">
              {skills.map((skill) => {
                const shown = visible.includes(skill)
                const isSelected = skill.name === selected.name
                return (
                  <li
                    key={skill.name}
                    role="option"
                    className="skill-slot"
                    aria-selected={isSelected}
                    hidden={!shown}
                    tabIndex={isSelected ? 0 : -1}
                    style={glowStyle(skill)}
                    onClick={() => setSelectedName(skill.name)}
                  >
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
            <div className="skill-card__glow" aria-hidden="true" />
            <div className="skill-card__content">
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
