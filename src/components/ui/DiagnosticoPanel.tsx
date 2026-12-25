import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { obtenerMotor } from '@/core/clonador/motor'
import type { DiagnosticoEspacio } from '@/core/clonador/tipos'

// ═══════════════════════════════════════════════════════════
// 🔬 PANEL DE DIAGNÓSTICO — muestra EN PANTALLA los checks
// crudos que reporta el sistema (pedido del usuario: ver el
// resultado de FEATURE_MANAGED_USERS e isProvisioningAllowed),
// con el veredicto del plugin al final. Visible en Ajustes
// siempre, así podés re-visarlo sin depender del estado de Inicio.
// ═══════════════════════════════════════════════════════════

function siNo(v: boolean) {
  return v ? 'SÍ ✅' : 'NO ❌'
}

export function DiagnosticoPanel() {
  const [diag, setDiag] = useState<DiagnosticoEspacio | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    obtenerMotor()
      .diagnosticarEspacio()
      .then((d) => vivo && setDiag(d))
      .catch((e) => vivo && setError(e instanceof Error ? e.message : 'No disponible'))
    return () => {
      vivo = false
    }
  }, [])

  if (error) {
    return <p className="text-sm text-red-500">{error}</p>
  }
  if (!diag) {
    return (
      <div className="flex items-center justify-center py-6">
        <Loader2 className="h-5 w-5 animate-spin text-acento" />
      </div>
    )
  }

  const esWeb = diag.modelo === 'Navegador'
  const filas: Array<{ etiqueta: string; valor: string }> = [
    { etiqueta: 'FEATURE_MANAGED_USERS', valor: esWeb ? '— (demo web)' : siNo(diag.featureManagedUsers) },
    { etiqueta: 'isProvisioningAllowed()', valor: esWeb ? '— (demo web)' : siNo(diag.provisioningAllowed) },
    { etiqueta: 'isLowRamDevice() (Android Go)', valor: esWeb ? '— (demo web)' : siNo(diag.lowRamDevice) },
    { etiqueta: 'supportsMultipleUsers()', valor: esWeb ? '— (demo web)' : siNo(diag.multiUsuario) },
    { etiqueta: '¿Dentro del espacio?', valor: siNo(diag.enEspacio) },
    { etiqueta: '¿Otro perfil existente?', valor: siNo(diag.yaHayOtroPerfil) },
  ]

  return (
    <div className="space-y-3">
      <dl className="space-y-1.5">
        {filas.map((f) => (
          <div key={f.etiqueta} className="flex items-center justify-between gap-3 rounded-lg bg-neutral-50 px-3 py-2 dark:bg-neutral-800/60">
            <dt className="font-mono text-xs text-neutral-600 dark:text-neutral-300">{f.etiqueta}</dt>
            <dd className="text-xs font-semibold text-neutral-900 dark:text-white">{f.valor}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Equipo: {diag.fabricante} {diag.modelo} · Android {diag.androidVersion} (SDK {diag.sdk})
      </p>
      <p
        className={`rounded-xl p-3 text-sm font-medium ${
          diag.veredicto === 'ok'
            ? 'bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-300'
            : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
        }`}
      >
        Veredicto: {diag.detalle}
      </p>
    </div>
  )
}
