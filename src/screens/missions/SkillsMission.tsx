import HiddenCube from '../../components/game/HiddenCube'
import { site } from '../../data/site'
import { skills } from '../../data/skills'
import MissionLayout from './MissionLayout'

/** Misión "Mis habilidades": las tecnologías como un inventario. */
function SkillsMission() {
  return (
    <MissionLayout
      mission="habilidades"
      title={site.sections.skills.title}
      path="/mision/habilidades"
      description="Habilidades de Mario Mateos: tecnologías y herramientas con las que trabaja."
    >
      <section className="g-panel" aria-labelledby="skills-title" data-stagger>
        <div className="g-panel__head">
          <h2 id="skills-title" className="g-panel__title">
            Inventario
          </h2>
          <p className="g-panel__meta">{skills.length} tecnologías</p>
        </div>
        <p className="g-panel__lead">{site.sections.skills.subtitle}</p>
        <ul className="inventory">
          {skills.map((skill, index) => (
            <li key={skill.name} className="inventory__slot">
              <img src={skill.image} alt="" width={64} height={64} loading="lazy" decoding="async" />
              <span className="inventory__name">{skill.name}</span>
              {/* El coleccionable se esconde en la esquina del último hueco del inventario. */}
              {index === skills.length - 1 && <HiddenCube id="habilidades" className="inventory__cube" />}
            </li>
          ))}
        </ul>
      </section>
    </MissionLayout>
  )
}

export default SkillsMission
