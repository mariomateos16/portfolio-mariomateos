interface TodoTextProps {
  /** Qué falta (se lista también en docs/pendientes.md). */
  label: string
  /** Lo que se ve en producción mientras falta el dato. */
  fallback?: string
}

/** Marca de dato pendiente: visible en desarrollo, discreta en producción. */
function TodoText({ label, fallback = '' }: TodoTextProps) {
  if (import.meta.env.DEV) return <span className="todo">TODO: {label}</span>
  return fallback ? <span>{fallback}</span> : null
}

export default TodoText
