import { useId, useRef, type ReactNode } from 'react'
import type { ProjectShowcase } from '../data/types'
import Icon from './Icon'
import '../styles/showcase.css'

/**
 * Vídeo y capturas de un proyecto que no se puede probar en público (una aplicación privada
 * con usuario y contraseña). Sirve a la tarjeta del portafolio (en un diálogo) y al detalle de
 * la misión del juego (en la página).
 */

interface ShowcaseProps {
  title: string
  showcase: ProjectShowcase
}

export function ShowcaseVideo({ title, showcase }: ShowcaseProps) {
  const { video } = showcase
  const descId = useId()
  return (
    <figure className="showcase__video">
      {/* preload="none": no se descarga nada hasta que se pulsa reproducir */}
      <video
        controls
        playsInline
        preload="none"
        poster={video.poster}
        width={video.width}
        height={video.height}
        aria-label={`Vídeo de ${title}`}
        aria-describedby={descId}
      >
        <source src={video.src} type="video/webm" />
      </video>
      <figcaption id={descId}>{video.description}</figcaption>
    </figure>
  )
}

export function ShowcaseGallery({ title, showcase }: ShowcaseProps) {
  return (
    <ul className="showcase__gallery" aria-label={`Capturas de ${title}`}>
      {showcase.gallery.map(({ image, caption }) => (
        <li key={caption}>
          <figure>
            {/* La captura enlaza a su versión grande, en otra pestaña */}
            <a href={image.src} target="_blank" rel="noopener">
              <img
                src={image.src}
                srcSet={image.srcSet}
                sizes="(min-width: 900px) 440px, 100vw"
                width={image.width}
                height={image.height}
                alt={`${title}. ${caption}`}
                loading="lazy"
                decoding="async"
              />
            </a>
            <figcaption>{caption}</figcaption>
          </figure>
        </li>
      ))}
    </ul>
  )
}

interface ShowcaseDialogButtonProps extends ShowcaseProps {
  className?: string
  children: ReactNode
}

/** Botón que abre el vídeo y las capturas en un diálogo modal (Esc o el aspa lo cierran). */
export function ShowcaseDialogButton({ title, showcase, className, children }: ShowcaseDialogButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const close = () => dialogRef.current?.close()

  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={() => dialogRef.current?.showModal()}>
        {children}
      </button>
      <dialog
        ref={dialogRef}
        className="showcase-dialog"
        aria-labelledby={titleId}
        onClose={() => dialogRef.current?.querySelector('video')?.pause()}
        // Un clic fuera del contenido (en el fondo) también cierra
        onClick={(event) => {
          if (event.target === event.currentTarget) close()
        }}
      >
        <div className="showcase-dialog__inner">
          <header className="showcase-dialog__head">
            <h3 id={titleId} className="showcase-dialog__title">
              {title}
            </h3>
            <button type="button" className="showcase-dialog__close" aria-label="Cerrar" onClick={close}>
              <Icon name="xmark" />
            </button>
          </header>
          <p className="showcase__note">{showcase.note}</p>
          <ShowcaseVideo title={title} showcase={showcase} />
          <ShowcaseGallery title={title} showcase={showcase} />
        </div>
      </dialog>
    </>
  )
}
