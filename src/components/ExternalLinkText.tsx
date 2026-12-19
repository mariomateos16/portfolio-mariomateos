interface ExternalLinkTextProps {
  /** Contexto para lectores de pantalla, p. ej. el nombre del proyecto. */
  context?: string
}

/** Texto solo para lectores de pantalla en enlaces que se abren en pestaña nueva. */
function ExternalLinkText({ context }: ExternalLinkTextProps) {
  return <span className="sr-only">{context ? ` de ${context}` : ''} (se abre en una pestaña nueva)</span>
}

export default ExternalLinkText
