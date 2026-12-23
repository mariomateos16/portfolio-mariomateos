import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { isChunkError } from '../../lib/errors'

interface Props {
  /** Al cambiar (otra ruta), el error se olvida: cada pantalla empieza limpia. */
  resetKey: string
  children: ReactNode
}

interface State {
  error: unknown
  /** Ruta en la que se produjo (al cambiar de ruta, el error se olvida). */
  key: string
}

/**
 * Red de seguridad de cada pantalla: si una falla al pintarse o no se puede descargar su código,
 * en vez de una página en blanco sale un aviso con «Reintentar» y «Menú principal». La partida
 * guardada no se toca. Solo aparece cuando algo va mal: en un recorrido normal no se ve.
 */
class AppErrorBoundary extends Component<Props, State> {
  state: State = { error: null, key: this.props.resetKey }

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey !== state.key ? { error: null, key: props.resetKey } : null
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('[pantalla] Error al pintar la pantalla', error, info.componentStack)
  }

  private retry = () => {
    // El navegador recuerda el import() fallido: hay que recargar para volver a pedirlo
    if (isChunkError(this.state.error)) window.location.reload()
    else this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children
    const chunk = isChunkError(this.state.error)
    return (
      <main className="screen app-error" aria-labelledby="app-error-title">
        <div className="app-error__box" role="alert">
          <p className="ui-crumb">Error /</p>
          <h1 id="app-error-title" className="ui-heading">
            Algo ha fallado
          </h1>
          <p>
            {chunk
              ? 'No se ha podido cargar esta pantalla. Comprueba la conexión o vuelve a intentarlo: la web puede haberse actualizado.'
              : 'Esta pantalla ha tenido un problema. Tu partida guardada sigue intacta.'}
          </p>
          <div className="app-error__actions">
            <button type="button" className="g-btn g-btn--accent" onClick={this.retry}>
              Reintentar
            </button>
            <Link to="/" className="g-btn g-btn--ghost" onClick={() => this.setState({ error: null })}>
              Menú principal
            </Link>
          </div>
        </div>
      </main>
    )
  }
}

/** Para extras (avisos): si fallan, no se pinta nada y el resto sigue. */
export class QuietBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('[avisos] No se pudieron cargar los avisos', error)
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default AppErrorBoundary
