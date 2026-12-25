import { Component, type ErrorInfo, type ReactNode } from 'react'
import { APP } from '@/data/app'

// ═══════════════════════════════════════════════════════════
// 🛡️ ERROR BOUNDARY — red de seguridad anti pantalla blanca.
//
// Sin esto, cualquier excepción durante el render desmonta el
// árbol entero de React y queda la pantalla en blanco (bug real
// de v1.0.1: el catálogo nativo venía envuelto y .filter explotó
// en Clonar). Con esto, la app sigue viva y muestra QUÉ falló,
// con botón para reintentar sin cerrar la app.
// ═══════════════════════════════════════════════════════════

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Traza visible en adb logcat / consola web para diagnóstico.
    console.error('[CloneTrack] Error de render:', error, info.componentStack)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <span className="text-5xl">🛠️</span>
        <h2 className="text-lg font-bold text-neutral-900 dark:text-white">Algo se rompió (pero no se cerró)</h2>
        <p className="max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
          {APP.nombre} detectó un error interno y evitó que la app quedara en blanco. Podés reintentar; si vuelve a pasar,
          el detalle está abajo (envíalo por WhatsApp para reportarlo).
        </p>
        <pre className="max-w-sm overflow-x-auto whitespace-pre-wrap rounded-xl bg-neutral-100 p-3 text-left text-[11px] text-red-600 dark:bg-neutral-800 dark:text-red-400">
          {error.message}
        </pre>
        <button
          onClick={() => this.setState({ error: null })}
          className="rounded-xl bg-acento px-5 py-2.5 text-sm font-semibold text-white transition-transform active:scale-95"
        >
          Reintentar
        </button>
      </div>
    )
  }
}
