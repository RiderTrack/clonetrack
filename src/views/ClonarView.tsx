import { useEffect, useMemo, useState } from 'react'
import { ExternalLink, Loader2, Search, Trash2, TriangleAlert } from 'lucide-react'
import { Boton } from '@/components/ui/Boton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { obtenerMotor } from '@/core/clonador/motor'
import type { AppClonable, EstadoClon } from '@/core/clonador/tipos'
import { vibrar } from '@/core/natives/plataforma'
import { APP } from '@/data/app'

// ═══════════════════════════════════════════════════════════
// 🧬 CLONAR — catálogo de apps con estado en vivo. Cada fila
// muestra el botón según su estado: clonable → Clonar,
// clonada → Abrir/Eliminar, oculta → restaurar clonando de nuevo.
// ═══════════════════════════════════════════════════════════

const AVISO_YAPE =
  'Yape: al clonarlo, abrí la copia e iniciá sesión con el número de tu empresa. Si pide reafiliar el dispositivo, hacelo desde Yape original → Perfil → Mis dispositivos. Apps bancarias: usá solo cuentas propias y legítimas.'

export function ClonarView() {
  const { mostrar } = useToast()
  const [catalogo, setCatalogo] = useState<AppClonable[]>([])
  const [cargando, setCargando] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [clonando, setClonando] = useState<string | null>(null)
  const [espacioExiste, setEspacioExiste] = useState(false)
  const [avisoAbierto, setAvisoAbierto] = useState(false)
  const [appDetalle, setAppDetalle] = useState<AppClonable | null>(null)

  async function cargar() {
    try {
      const motor = obtenerMotor()
      const [cat, existe] = await Promise.all([motor.catalogo(), motor.espacioCreado()])
      setCatalogo(cat)
      setEspacioExiste(existe)
    } catch {
      mostrar('No se pudo cargar el catálogo', 'error')
    } finally {
      setCargando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [])

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    if (!q) return catalogo
    return catalogo.filter((a) => a.nombre.toLowerCase().includes(q) || a.categoria.toLowerCase().includes(q))
  }, [catalogo, busqueda])

  async function clonar(app: AppClonable) {
    vibrar()
    setClonando(app.paquete)
    try {
      const r = await obtenerMotor().clonar(app.paquete)
      if (r.exito) {
        mostrar(`${app.nombre} clonado ✅ — abrilo desde acá o desde el launcher (pestaña Trabajo)`, 'ok', 4200)
      } else if (r.codigo === 'no_instalada') {
        mostrar(`Primero instalá ${app.nombre} desde Play Store en el celular y volvé a intentar`, 'info', 4200)
      } else {
        mostrar(r.mensaje ?? 'No se pudo clonar', 'error', 4200)
      }
      await cargar()
    } finally {
      setClonando(null)
    }
  }

  async function abrir(app: AppClonable) {
    vibrar()
    const ok = await obtenerMotor().abrirClon(app.paquete)
    if (!ok) mostrar(`No se pudo abrir ${app.nombre} (¿se ocultó?)`, 'error')
  }

  async function eliminar(app: AppClonable) {
    vibrar()
    const r = await obtenerMotor().eliminarClon(app.paquete)
    if (r.exito) mostrar(`${app.nombre} salió del espacio (reversible: volvé a clonarlo)`, 'ok', 3600)
    else mostrar(r.mensaje ?? 'No se pudo eliminar', 'error')
    await cargar()
  }

  return (
    <div className="space-y-4 animate-[aparecer_.25s_ease-out]">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 dark:text-white">Clonar apps</h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {espacioExiste ? 'Elegí una app para tener su segunda cuenta' : 'Creá el espacio primero (pestaña Inicio)'}
          </p>
        </div>
        <Boton variante="fantasma" tamano="sm" onClick={() => setAvisoAbierto(true)}>
          <TriangleAlert className="h-4 w-4" /> Aviso
        </Boton>
      </header>

      {/* Buscador */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar app (Yape, WhatsApp…)"
          className="h-11 w-full rounded-xl border border-neutral-300 bg-white pl-9 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-acento focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
        />
      </div>

      {/* Catálogo */}
      {cargando ? (
        <div className="flex items-center justify-center rounded-2xl border border-neutral-200 py-12 dark:border-neutral-800">
          <Loader2 className="h-6 w-6 animate-spin text-acento" />
        </div>
      ) : filtrados.length === 0 ? (
        <EmptyState
          icono={<Search className="h-7 w-7" />}
          titulo="Sin resultados"
          descripcion={`No hay apps que coincidan con "${busqueda}". Probá con otro nombre.`}
        />
      ) : (
        <ul className="space-y-2">
          {filtrados.map((app) => (
            <li key={app.paquete}>
              <FilaApp
                app={app}
                clonando={clonando === app.paquete}
                hayEspacio={espacioExiste}
                alClonar={() => clonar(app)}
                alAbrir={() => abrir(app)}
                alEliminar={() => eliminar(app)}
                alDetalle={() => setAppDetalle(app)}
              />
            </li>
          ))}
        </ul>
      )}

      {/* Aviso Yape / apps bancarias */}
      <Modal abierto={avisoAbierto} onCerrar={() => setAvisoAbierto(false)} titulo="⚠️ Antes de clonar apps bancarias">
        <p className="text-sm text-neutral-600 dark:text-neutral-300">{AVISO_YAPE}</p>
        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
          {APP.nombre} usa APIs nativas de Android (perfil de trabajo). La app clonada es un proceso real del sistema:
          notificaciones, Google Play y Play Integrity tienen la mejor probabilidad de funcionar de todos los métodos
          existentes sin root.
        </p>
      </Modal>

      {/* Detalle de fila */}
      <Modal abierto={appDetalle !== null} onCerrar={() => setAppDetalle(null)} titulo={appDetalle?.nombre}>
        {appDetalle && (
          <div className="space-y-3 text-sm text-neutral-600 dark:text-neutral-300">
            <p>
              <b>Paquete:</b> <code className="rounded bg-neutral-100 px-1 py-0.5 text-xs dark:bg-neutral-800">{appDetalle.paquete}</code>
            </p>
            <p>
              <b>Categoría:</b> {appDetalle.categoria}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              El clon corre dentro del espacio con sus propios datos: perfecta para una segunda cuenta (por ejemplo, Yape
              de tu empresa + Yape personal en el mismo celular).
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}

// ─── Fila de app con estado ─────────────────────────────────────

function FilaApp({
  app,
  clonando,
  hayEspacio,
  alClonar,
  alAbrir,
  alEliminar,
  alDetalle,
}: {
  app: AppClonable
  clonando: boolean
  hayEspacio: boolean
  alClonar: () => void
  alAbrir: () => void
  alEliminar: () => void
  alDetalle: () => void
}) {
  const estado = app.estado
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-3 transition-colors hover:border-acento/50 dark:border-neutral-800 dark:bg-neutral-900">
      <button onClick={alDetalle} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Detalles de ${app.nombre}`}>
        <Avatar nombre={app.nombre} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-neutral-900 dark:text-white">{app.nombre}</span>
          <span className="block truncate text-xs text-neutral-500 dark:text-neutral-400">
            {app.categoria}
            {estado === 'oculta' && ' · oculta (volvé a clonar para restaurar)'}
            {estado === 'noInstalada' && ' · no instalada en el celular'}
          </span>
        </span>
      </button>

      <AccionEstado
        estado={estado}
        clonando={clonando}
        hayEspacio={hayEspacio}
        alClonar={alClonar}
        alAbrir={alAbrir}
        alEliminar={alEliminar}
      />
    </div>
  )
}

function AccionEstado({
  estado,
  clonando,
  hayEspacio,
  alClonar,
  alAbrir,
  alEliminar,
}: {
  estado?: EstadoClon
  clonando: boolean
  hayEspacio: boolean
  alClonar: () => void
  alAbrir: () => void
  alEliminar: () => void
}) {
  if (clonando) {
    return (
      <span className="flex h-9 items-center gap-2 rounded-xl bg-acento/10 px-3 text-xs font-semibold text-acento">
        <Loader2 className="h-4 w-4 animate-spin" /> Clonando…
      </span>
    )
  }
  if (estado === 'clonada') {
    return (
      <span className="flex items-center gap-1">
        <Boton variante="primario" tamano="sm" onClick={alAbrir} icono={<ExternalLink className="h-3.5 w-3.5" />}>
          Abrir
        </Boton>
        <Boton variante="fantasma" tamano="sm" onClick={alEliminar} aria-label="Eliminar clon">
          <Trash2 className="h-4 w-4 text-red-500" />
        </Boton>
      </span>
    )
  }
  if (estado === 'oculta') {
    return (
      <Boton variante="secundario" tamano="sm" onClick={alClonar}>
        Restaurar
      </Boton>
    )
  }
  if (estado === 'noInstalada') {
    return (
      <span className="text-xs text-neutral-400 dark:text-neutral-500">No instalada</span>
    )
  }
  // clonable o sinEspacio
  return (
    <Boton variante="primario" tamano="sm" onClick={alClonar} disabled={!hayEspacio && estado !== 'sinEspacio' ? false : !hayEspacio}>
      Clonar
    </Boton>
  )
}

/** Avatar con inicial y color estable derivado del nombre. */
function Avatar({ nombre }: { nombre: string }) {
  const colores = ['#1E88E5', '#43A047', '#FB8C00', '#8E24AA', '#E53935', '#00897B']
  const h = Math.abs(hash(nombre))
  const color = colores[h % colores.length]
  return (
    <span
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
      style={{ backgroundColor: color }}
      aria-hidden
    >
      {nombre.trim().charAt(0).toUpperCase()}
    </span>
  )
}

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) | 0
  }
  return h
}
