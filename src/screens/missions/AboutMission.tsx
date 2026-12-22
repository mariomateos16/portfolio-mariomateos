import yo from '../../assets/img/opt/yo-400.webp'
import Icon from '../../components/Icon'
import LineBreaks from '../../components/LineBreaks'
import HiddenCube from '../../components/game/HiddenCube'
import { languages, timeline } from '../../data/derived'
import { site, synopsis } from '../../data/site'
import MissionLayout from './MissionLayout'

const about = site.sections.about

/** Misión "Sobre mí": presentación, experiencia, certificados e idiomas (src/data). */
function AboutMission() {
  const experience = timeline.filter((item) => item.kind === 'experience')
  const education = timeline.filter((item) => item.kind === 'education')

  return (
    <MissionLayout
      mission="sobre-mi"
      title={about.title}
      path="/mision/sobre-mi"
      description="Sobre Mario Mateos: presentación, experiencia laboral, certificados e idiomas."
    >
      <section className="g-panel about-intro" data-stagger aria-labelledby="about-intro-title">
        <img className="about-intro__photo" src={yo} alt="Fotografía de Mario Mateos" width={400} height={400} loading="lazy" decoding="async" />
        <div>
          <h2 id="about-intro-title" className="g-panel__title">
            {site.name}
          </h2>
          <p className="about-intro__text">{synopsis}</p>
        </div>
      </section>

      <div className="about-grid">
        <section className="g-panel" data-stagger aria-labelledby="about-exp">
          <h2 id="about-exp" className="g-panel__title">
            <Icon name="briefcase" className="g-panel__title-icon" />
            {about.experience}
          </h2>
          <ol className="log">
            {experience.map((item) => (
              <li key={item.title} className="log__item">
                <p className="log__date">{item.date}</p>
                <h3 className="log__title">{item.title}</h3>
                {item.subtitle && <p className="log__subtitle">{item.subtitle}</p>}
                <p className="log__text">
                  <LineBreaks lines={item.lines} />
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="g-panel" data-stagger aria-labelledby="about-cert">
          <h2 id="about-cert" className="g-panel__title">
            <Icon name="graduationCap" className="g-panel__title-icon" />
            {about.certificates}
          </h2>
          <ol className="log">
            {education.map((item) => (
              <li key={item.title} className="log__item">
                <p className="log__date">{item.date}</p>
                <h3 className="log__title">{item.title}</h3>
                {item.lines.length > 0 && (
                  <p className="log__text">
                    <LineBreaks lines={item.lines} />
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>

        <section className="g-panel about-languages" data-stagger aria-labelledby="about-lang">
          <h2 id="about-lang" className="g-panel__title">
            {about.languages}
          </h2>
          <ul className="stat-list">
            {languages.map((language) => (
              <li key={language.lines.join(' ')}>
                <span>{language.lines[0]}</span>
                <strong>{language.lines.slice(1).join(' ')}</strong>
              </li>
            ))}
          </ul>
          <HiddenCube id="sobre-mi" className="about-languages__cube" />
        </section>
      </div>
    </MissionLayout>
  )
}

export default AboutMission
