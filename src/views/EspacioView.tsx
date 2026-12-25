import { useEffect, useState } from 'react'
import { Copy, ExternalLink, Loader2, PackageOpen, Trash2 } from 'lucide-react'
import { Boton } from '@/components/ui/Boton'
import { EmptyState } from '@/components/ui/EmptyState'
import { useToast } from '@/components/ui/Toast'
import { obtenerMotor } from '@/core/clonador/motor'
import type { AppClonable, InfoEspacio } from '@/core/clonador/tipos'
import { vibrar } from '@/core/natives/plataforma'

// ═══════════════════════════════════════════════════════════
// 📦 MI ESPACIO — los clones activos, con abrir/eliminar y el
// estado del espacio. Desde acá entrás a la segunda cuenta
// de cada app clonada.
// ═══════════════════════════════════════════════════════════

export function EspacioView() {
  const { mostrar } = useToast()
  const [clones, setClones] = useState<AppClonable[]>([])
  const [info, setInfo] = useState<InfoEspacio | null>(null)
  const [cargando, setCargando] = useState(true)

  async function cargar() {
    try {
      const motor = obtenerMotor()
      const [cat, infoEspacio] = await Promise.all([motor.catalogo(), motor.infoEspacio()])
      setClones(cat.filter((a) => a.estado === 'clonada'))
      setInfo(infoEspacio)
    } catch {
      mostrar('No se pudo leer el espacio', 'error')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  async function abrir(app: AppClonable) {
    vibrar()
    const ok = await obtenerMotor().abrirClon(app.paquete)
    if (!ok) mostrar(`No se pudo abrir ${app.nombre}`, 'error')
  }

  async function eliminar(app: AppClonable) {
    vibrar()
    const r = await obtenerMotor().eliminarClon(app.paquete)
    if (r.exito) mostrar(`${app.nombre} salió del espacio`, 'ok')
    else mostrar(r.mensaje ?? 'No se pudo eliminar', 'error')
    await cargar()
  }

  return (
    <div className="space-y-4 animate-[aparecer_.25s_ease-out]">
      <header>
        <h1 className="text-xl font-bold text-neutral-900 dark:text-white">Mi espacio</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {info?.existe
            ? `${info.nombre}: tus clones con cuentas separadas. También aparecen en el launcher (iconos con maletín).`
            : 'Creá el espacio primero desde la pestaña Inicio.'}
        </p>
      </header>

      {cargando ? (
        <div className="flex items-center justify-center rounded-2xl border border-neutral-200 py-12 dark:border-neutral-800">
          <Loader2 className="h-6 w-6 animate-spin text-acento" />
        </div>
      ) : clones.length === 0 ? (
        <EmptyState
          icono={<PackageOpen className="h-7 w-7" />}
          titulo="Sin clones todavía"
          descripcion="Cloná una app (Yape, WhatsApp…) y va a aparecer acá con su propia cuenta."
        />
      ) : (
        <ul className="space-y-2">
          {clones.map((app) => (
            <li key={app.paquete}>
              <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-acento/15 text-acento">
                  <Copy className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-neutral-900 dark:text-white">{app.nombre}</span>
                  <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">{app.categoria} · clonada</span>
                </span>
                <Boton variante="primario" tamano="sm" onClick={() => abrir(app)} icono={<ExternalLink className="h-3.5 w-3.5" />}>
                  Abrir
                </Boton>
                <Boton variante="fantasma" tamano="sm" onClick={() => eliminar(app)} aria-label="Eliminar clon">
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Boton>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Ayuda */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 text-sm text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
        <p className="font-semibold text-neutral-900 dark:text-white">Tips 💡</p>
        <ul className="mt-2 space-y-1.5">
          <li>• Los clones también viven en el launcher, pestaña «Trabajo» (iconos con maletín 🔗).</li>
          <li>• Para pausar todas las cuentas del espacio: quick settings → pausar perfil de trabajo.</li>
          <li>• «Eliminar» oculta el clon de forma reversible — volvé a clonar para restaurarlo con sus datos.</li>
          <li>• Para borrar TODO el espacio: Ajustes → Cuentas → Perfil de trabajo → Eliminar.</li>
        </ul>
      </section>
    </div>
  )
}
