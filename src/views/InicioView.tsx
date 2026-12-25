import { useEffect, useState } from 'react'
import { CheckCircle2, Copy, Download, Info, Loader2, PackageOpen, ShieldCheck, Smartphone, Sparkles, Stethoscope } from 'lucide-react'
import { APP } from '@/data/app'
import { KPI } from '@/components/ui/KPI'
import { Boton } from '@/components/ui/Boton'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { obtenerMotor } from '@/core/clonador/motor'
import type { DiagnosticoEspacio, InfoEspacio } from '@/core/clonador/tipos'
import { verificarActualizacion, ignorarVersion, type InfoRelease } from '@/core/actualizador/actualizador'
import { vibrar } from '@/core/natives/plataforma'
import type { PestannaId } from '@/types'

/** true → "SÍ" en verde, false → "NO" en rojo (para los checks crudos). */
function siNo(v: boolean) {
  return v ? 'SÍ ✅' : 'NO ❌'
}

// ═══════════════════════════════════════════════════════════
// 🏠 INICIO — estado del espacio de clonación + actualizador.
// Reemplaza al DashboardView del esqueleto: los KPIs muestran la
// salud del espacio y el botón principal crea el espacio si no
// existe. Si hay una release más nueva en GitHub, salta el
// diálogo "hay una nueva actualización".
// ═══════════════════════════════════════════════════════════

export function InicioView({ irA }: { irA: (p: PestannaId) => void }) {
  const { mostrar } = useToast()
  const [info, setInfo] = useState<InfoEspacio | null>(null)
  const [modo, setModo] = useState<'principal' | 'espacio'>('principal')
  const [puedeCrear, setPuedeCrear] = useState(false)
  const [diagnostico, setDiagnostico] = useState<DiagnosticoEspacio | null>(null)
  const [creando, setCreando] = useState(false)
  const [release, setRelease] = useState<InfoRelease | null>(null)
  const [verNotas, setVerNotas] = useState(false)
  const [verAlternativas, setVerAlternativas] = useState(false)

  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        const motor = obtenerMotor()
        const [infoEspacio, modoActual, diag] = await Promise.all([
          motor.infoEspacio(),
          motor.modo(),
          motor.diagnosticarEspacio().catch(() => null),
        ])
        if (!vivo) return
        setInfo(infoEspacio)
        setModo(modoActual)
        setDiagnostico(diag)
        // Puede crear solo si el veredicto lo permite (ok = soporte sano).
        setPuedeCrear(!!diag && diag.veredicto === 'ok')
      } catch {
        /* la UI muestra los estados por defecto */
      }
    })()
    return () => {
      vivo = false
    }
  }, [])

  // 🔄 Actualizador: consulta GitHub al entrar a Inicio
  useEffect(() => {
    let vivo = true
    ;(async () => {
      const { hay, release: rel } = await verificarActualizacion()
      if (!vivo || !hay || !rel) return
      setRelease(rel)
      setVerNotas(true)
    })()
    return () => {
      vivo = false
    }
  }, [])

  async function crearEspacio() {
    vibrar()
    // Gate local con el veredicto del diagnóstico: en un equipo sin
    // soporte no gastamos al usuario con el asistente del sistema (que
    // muestra el genérico "Comunícate con el administrador de TI").
    if (diagnostico && diagnostico.veredicto === 'sin_feature') {
      setVerAlternativas(true)
      return
    }
    setCreando(true)
    try {
      await obtenerMotor().crearEspacio()
      // El asistente del sistema toma el control; al volver, la app
      // ya corre dentro del espacio (la Activity se reabre allá).
      mostrar('Seguí los pasos del asistente del sistema', 'info', 3500)
    } catch (e) {
      mostrar(e instanceof Error ? e.message : 'No se pudo crear el espacio', 'error', 4200)
    } finally {
      setCreando(false)
    }
  }

  function descargarActualizacion() {
    if (!release?.apk) {
      window.open(release?.url ?? `https://github.com/RiderTrack/clonetrack/releases`, '_blank')
      return
    }
    window.open(release.apk.urlDescarga, '_blank')
  }

  const cargando = info === null

  return (
    <div className="space-y-4 animate-[aparecer_.25s_ease-out]">
      <header>
        <h1 className="text-xl font-bold text-neutral-900 dark:text-white">Hola 👋</h1>
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {APP.nombre} v{APP.version} — cloná tus apps y usá dos cuentas en un solo celular.
        </p>
      </header>

      {/* KPIs del espacio */}
      <div className="grid grid-cols-2 gap-3">
        <KPI
          icono={<Smartphone className="h-4 w-4" />}
          etiqueta="Lado actual"
          valor={modo === 'espacio' ? 'Dentro del espacio' : 'Celular normal'}
          detalle={modo === 'espacio' ? 'Los clones viven acá' : 'Instalá el espacio para clonar'}
        />
        <KPI
          icono={<Copy className="h-4 w-4" />}
          etiqueta="Clones activos"
          valor={cargando ? '…' : String(info?.clones ?? 0)}
          detalle="apps con segunda cuenta"
        />
      </div>

      {/* Estado del espacio */}
      {cargando ? (
        <div className="flex items-center justify-center rounded-2xl border border-neutral-200 py-10 dark:border-neutral-800">
          <Loader2 className="h-6 w-6 animate-spin text-acento" />
        </div>
      ) : info?.existe ? (
        <div className="rounded-2xl border border-acento/30 bg-acento/10 p-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-acento" />
            <div className="flex-1">
              <p className="font-semibold text-neutral-900 dark:text-white">Espacio activo ✅</p>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
                Abrí la pestaña <b>Clonar</b> para agregar una segunda cuenta de Yape, WhatsApp u otra app. Los clones también
                aparecen en el launcher con el maletín 🔗.
              </p>
            </div>
          </div>
        </div>
      ) : puedeCrear ? (
        <div className="rounded-2xl border-2 border-dashed border-acento/40 bg-acento/5 p-5 text-center">
          <PackageOpen className="mx-auto h-10 w-10 text-acento" />
          <p className="mt-2 font-semibold text-neutral-900 dark:text-white">Todavía no tenés espacio de clonación</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
            Es una burbuja aislada dentro de tu celular: las apps clonadas adentro tienen sus propias cuentas y datos,
            sin mezclarse con las de afuera. Sin root, con APIs nativas de Android.
          </p>
          <Boton variante="primario" tamano="lg" className="mt-4" onClick={crearEspacio} cargando={creando} icono={<Sparkles className="h-4 w-4" />}>
            Crear espacio de clonación
          </Boton>
        </div>
      ) : (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40">
          <p className="flex items-center gap-2 font-semibold text-red-700 dark:text-red-300">
            <Stethoscope className="h-4 w-4" /> No se puede crear el espacio en este celular
          </p>
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
            {diagnostico?.detalle ?? 'El diagnóstico de tu celular no está disponible — actualizá la app.'}
          </p>
          {diagnostico && (
            <div className="mt-3 rounded-xl border border-red-200 bg-white/60 p-3 dark:border-red-900/60 dark:bg-neutral-900/60">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-red-500">
                Diagnóstico del sistema (valores crudos)
              </p>
              <ul className="space-y-1 font-mono text-[11px] text-red-700 dark:text-red-300">
                <li>FEATURE_MANAGED_USERS: {siNo(diagnostico.featureManagedUsers)}</li>
                <li>isProvisioningAllowed(): {siNo(diagnostico.provisioningAllowed)}</li>
                <li>isLowRamDevice (Android Go): {siNo(diagnostico.lowRamDevice)}</li>
                <li>supportsMultipleUsers(): {siNo(diagnostico.multiUsuario)}</li>
                <li>equipo: {diagnostico.fabricante} {diagnostico.modelo} · Android {diagnostico.androidVersion} (SDK {diagnostico.sdk})</li>
              </ul>
            </div>
          )}
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            {diagnostico?.veredicto === 'perfil_existente' && (
              <Boton variante="secundario" onClick={() => obtenerMotor().abrirAjustesUsuarios().catch(() => mostrar('No se pudo abrir Ajustes', 'error'))}>
                Abrir Ajustes → Usuarios
              </Boton>
            )}
            <Boton variante="primario" onClick={() => setVerAlternativas(true)}>
              Ver alternativas sin root
            </Boton>
          </div>
        </div>
      )}

      {/* Guía rápida (didáctica, como el dashboard del esqueleto) */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
        <p className="text-xs font-bold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">Cómo funciona</p>
        <ol className="mt-3 space-y-2 text-sm text-neutral-700 dark:text-neutral-300">
          <li className="flex gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-acento/20 text-[10px] font-bold text-acento">1</span>
            Creás el espacio (asistente del sistema, una sola vez).
          </li>
          <li className="flex gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-acento/20 text-[10px] font-bold text-acento">2</span>
            Clonás Yape, WhatsApp o la app que quieras desde la pestaña Clonar.
          </li>
          <li className="flex gap-2">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-acento/20 text-[10px] font-bold text-acento">3</span>
            Abrís el clon y entrás con tu <b>otra cuenta</b> (número de la empresa, por ejemplo).
          </li>
        </ol>
        <Boton variante="fantasma" tamano="sm" className="mt-3" onClick={() => irA('clonar')} icono={<CheckCircle2 className="h-4 w-4" />}>
          Ir a clonar apps →
        </Boton>
      </section>

      {/* 🔄 Diálogo de actualización disponible */}
      <Modal abierto={verNotas} onCerrar={() => setVerNotas(false)} titulo={`🔄 Nueva actualización: v${release?.version}`}>
        {release && (
          <div className="space-y-3">
            <p className="text-sm text-neutral-600 dark:text-neutral-300">
              Hay una versión más nueva de {APP.nombre}. Descargala e instalala encima: no perdés nada, tus clones y
              cuentas siguen intactos.
            </p>
            {release.notas && (
              <div className="max-h-48 overflow-y-auto rounded-xl bg-neutral-100 p-3 text-xs whitespace-pre-wrap text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                {release.notas}
              </div>
            )}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Boton variante="primario" className="flex-1" onClick={descargarActualizacion} icono={<Download className="h-4 w-4" />}>
                Descargar actualización
              </Boton>
              <Boton
                variante="fantasma"
                onClick={() => {
                  if (release) ignorarVersion(release.version)
                  setVerNotas(false)
                }}
              >
                Recordarme luego
              </Boton>
            </div>
          </div>
        )}
      </Modal>

      {/* 🧭 Alternativas cuando el equipo no soporta perfiles de trabajo */}
      <Modal abierto={verAlternativas} onCerrar={() => setVerAlternativas(false)} titulo="🧭 Alternativas sin root para este celular">
        <div className="space-y-3 text-sm text-neutral-600 dark:text-neutral-300">
          <p>
            <b>Tu celular no soporta perfiles de trabajo</b> (FEATURE_MANAGED_USERS = NO). Eso no se puede cambiar sin
            root: es una decisión del fabricante. Estas son las vías reales para tener dos cuentas:
          </p>
          <div className="rounded-xl bg-neutral-100 p-3 dark:bg-neutral-800">
            <p className="font-semibold text-neutral-900 dark:text-white">1. App Twin de HiOS (nativo, gratis) ⭐</p>
            <p className="mt-1 text-xs">
              Tu TECNO ya trae esta función: <b>Ajustes → App Twin / Aplicación gemela</b>. Clona WhatsApp, Facebook,
              Telegram y más con soporte completo del sistema — notificaciones y Play Integrity funcionan igual que la
              original. Es la mejor opción para apps bancarias tipo Yape (usá siempre cuentas legítimas propias).
            </p>
          </div>
          <div className="rounded-xl bg-neutral-100 p-3 dark:bg-neutral-800">
            <p className="font-semibold text-neutral-900 dark:text-white">2. Contenedor tipo VirtualApp (sin root)</p>
            <p className="mt-1 text-xs">
              Apps como Dual Apps / Parallel Space corren la app dentro de un espacio virtual del mismo usuario.
              <b> Limitaciones:</b> más RAM/CPU (pesado para 4 GB), detección de "ambiente virtual" por apps bancarias
              (algunas se niegan a abrir), sin notificaciones confiables en algunos casos y riesgo de ban en apps que
              detectan el hook. Va bien para redes sociales; para bancos es la peor opción.
            </p>
          </div>
          <div className="rounded-xl bg-neutral-100 p-3 dark:bg-neutral-800">
            <p className="font-semibold text-neutral-900 dark:text-white">3. Virtualización completa (VM) — NO viable acá</p>
            <p className="mt-1 text-xs">
              La virtualización real de Android (AVF/pKVM, y apps tipo VMOS que levantan un Android completo) requiere
              soporte de kernel: los equipos compatibles son Pixel 6/7 en adelante y gamas altas recientes con ARM64
              top. Tu Unisoc T606 con Android Go <b>no puede</b>: VMOS no existe para tu chip sin root, y el T606 no
              tiene pKVM. Descartala.
            </p>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Resumen: para dos cuentas de Yape/WhatsApp en tu TECNO, usá <b>App Twin</b> (nativo del fabricante). CloneTrack
            sigue siendo útil en celulares que sí soportan perfiles (la mayoría de gama media/alta con Android 8+).
          </p>
        </div>
      </Modal>
    </div>
  )
}
