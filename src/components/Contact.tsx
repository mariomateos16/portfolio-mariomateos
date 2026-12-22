import { useRef, type Ref } from 'react'
import { site } from '../data/site'
import type { ContactItem, SocialLink } from '../data/types'
import { useReveal } from '../hooks/useReveal'
import Icon from './Icon'
import SocialIcons from './SocialIcons'

interface ContactProps {
  ref?: Ref<HTMLElement>
  items: ContactItem[]
  socials: SocialLink[]
}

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

/** Bloque final de llamada a la acción (equivale al bloque de newsletter de la referencia). */
function Contact({ ref, items, socials }: ContactProps) {
  const scopeRef = useRef<HTMLDivElement>(null)
  useReveal(scopeRef)
  const email = items.find((item) => item.kind === 'email')

  return (
    <section ref={ref} id="contact" className="section contact" tabIndex={-1} aria-labelledby="contact-title" data-ambient="pink">
      <div ref={scopeRef} className="container">
        <div className="contact__box">
          <div className="contact__glow" aria-hidden="true" />
          <h2 id="contact-title" className="title-xl contact__title">
            <span className="mask-line" data-reveal="line">
              <span className="text-gradient">{site.sections.contact.title}</span>
            </span>
          </h2>
          <p className="lead contact__subtitle" data-reveal="up">
            {site.sections.contact.subtitle}
          </p>

          <ul className="contact__items">
            {items.map((item) => (
              <li key={item.href} data-reveal="up">
                <a className="contact__item" href={item.href}>
                  <span className="contact__icon">
                    <Icon name={item.icon} />
                  </span>
                  <span className="contact__text">
                    <span className="contact__kind">{item.kind === 'phone' ? 'Teléfono' : 'Email'}</span>
                    <span className="contact__value">
                      {/* Si no cabe, el email se parte tras la @ y no a mitad de "gmail.com" */}
                      {item.kind === 'email' ? <EmailWithBreak address={item.label} /> : item.label}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className="contact__actions" data-reveal="up">
            {email && (
              <a className="btn btn--primary" href={email.href}>
                Escríbeme
                <Icon name="arrowRight" className="btn__icon btn__icon--move" />
              </a>
            )}
            <SocialIcons links={socials} />
          </div>
        </div>
      </div>
    </section>
  )
}

export default Contact
