import Icon from '../../components/Icon'
import GameIcon from '../../components/game/GameIcon'
import HiddenCube from '../../components/game/HiddenCube'
import { contactItems } from '../../data/contact'
import { site } from '../../data/site'
import { socials } from '../../data/socials'
import MissionLayout from './MissionLayout'

/** Email con un punto de corte tras la @ (para que no se parta a mitad del dominio). */
function EmailWithBreak({ address }: { address: string }) {
  const at = address.indexOf('@')
  if (at < 0) return address
  return (
    <>
      {address.slice(0, at + 1)}
      <wbr />
      {address.slice(at + 1)}
    </>
  )
}

/** Misión "Contacto": teléfono, email y redes (src/data). */
function ContactMission() {
  const email = contactItems.find((item) => item.kind === 'email')

  return (
    <MissionLayout
      mission="contacto"
      title={site.sections.contact.title}
      path="/mision/contacto"
      description="Contacta con Mario Mateos, desarrollador frontend: teléfono, email, LinkedIn y GitHub."
    >
      <section className="g-panel contact-panel" data-stagger aria-labelledby="contact-title">
        <h2 id="contact-title" className="contact-panel__title">
          <span className="text-gradient">{site.sections.contact.title}</span>
        </h2>
        <p className="g-panel__lead">{site.sections.contact.subtitle}</p>

        <ul className="contact-tiles">
          {contactItems.map((item) => (
            <li key={item.href}>
              <a className="contact-tile" href={item.href}>
                <span className="contact-tile__icon">
                  <Icon name={item.icon} />
                </span>
                <span className="contact-tile__text">
                  <span className="contact-tile__kind">{item.kind === 'phone' ? 'Teléfono' : 'Email'}</span>
                  <span className="contact-tile__value">{item.kind === 'email' ? <EmailWithBreak address={item.label} /> : item.label}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>

        <div className="contact-panel__actions">
          {email && (
            <a className="g-btn g-btn--accent g-btn--lg" href={email.href}>
              <GameIcon name="mail" />
              Escríbeme
            </a>
          )}
          <ul className="contact-socials" aria-label="Redes sociales">
            {socials.map((social) => (
              <li key={social.name}>
                <a className="g-btn g-btn--ghost" href={social.url} target="_blank" rel="noopener noreferrer">
                  <Icon name={social.icon} className="g-icon" />
                  {social.label}
                  <span className="sr-only"> (se abre en una pestaña nueva)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <HiddenCube id="contacto" className="contact-panel__cube" />
      </section>
    </MissionLayout>
  )
}

export default ContactMission
