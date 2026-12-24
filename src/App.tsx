import { useEffect, useState } from 'react'
import { TemaProvider } from '@/core/theme/TemaProvider'
import { AuthProvider } from '@/core/auth/useAuth'
import { ToastProvider } from '@/components/ui/Toast'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { Header } from '@/components/layout/Header'
import { BottomNav } from '@/components/layout/BottomNav'
import { InicioView } from '@/views/InicioView'
import { ClonarView } from '@/views/ClonarView'
import { EspacioView } from '@/views/EspacioView'
import { AjustesView } from '@/views/AjustesView'
import { arranqueNativo } from '@/core/natives/plataforma'
import { pedirPermisoNotificaciones } from '@/core/notificaciones/notificaciones'
import type { PestannaId } from '@/types'

// ═══════════════════════════════════════════════════════════
// 🧬 Orquestador CloneTrack — mismo patrón TrackStack:
// providers → pestañas + toasts + arranque nativo.
// Inicio = estado del espacio + actualizador de versión.
// ErrorBoundary: ningún error de render puede dejar la app
// en pantalla blanca (bug v1.0.1 del catálogo nativo).
// ═══════════════════════════════════════════════════════════

export default function App() {
  return (
    <ErrorBoundary>
      <TemaProvider>
        <AuthProvider>
          <ToastProvider>
            <Contenido />
          </ToastProvider>
        </AuthProvider>
      </TemaProvider>
    </ErrorBoundary>
  )
}

function Contenido() {
  const [pestanna, setPestanna] = useState<PestannaId>('inicio')

  useEffect(() => {
    arranqueNativo()
    pedirPermisoNotificaciones()
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-28 pt-5">
        {pestanna === 'inicio' && <InicioView irA={setPestanna} />}
        {pestanna === 'clonar' && <ClonarView />}
        {pestanna === 'espacio' && <EspacioView />}
        {pestanna === 'ajustes' && <AjustesView />}
      </main>
      <BottomNav activa={pestanna} alCambiar={setPestanna} />
    </div>
  )
}
