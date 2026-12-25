import type { AppClonable, DiagnosticoEspacio, EstadoClon, InfoEspacio, ResultadoClon } from './tipos'

// ═══════════════════════════════════════════════════════════
// 🧬 MOTOR CLONADOR — interfaz unificada.
//
// En Android (Capacitor) las llamadas viajan al plugin nativo
// ClonadorPlugin (perfil de trabajo de Android). En web degrada
// a un simulador didáctico para probar la UI sin celular.
// ═══════════════════════════════════════════════════════════

export interface MotorClonador {
  /** ¿En qué lado del espacio corro? 'principal' = celular normal. */
  modo(): Promise<'principal' | 'espacio'>
  /** ¿Existe el espacio de clonación? (visible desde el lado principal) */
  espacioCreado(): Promise<boolean>
  /** ¿Esta ROM permite crear el espacio? (provisioning allowed) */
  puedeCrearEspacio(): Promise<boolean>
  /** Diagnóstico completo: puede + motivos + detalle amigable. */
  diagnosticarEspacio(): Promise<DiagnosticoEspacio>
  /** Abre Ajustes del sistema → Usuarios (para borrar perfiles viejos). */
  abrirAjustesUsuarios(): Promise<void>
  /** Lanza el asistente del sistema para crear el espacio. */
  crearEspacio(): Promise<void>
  /** Catálogo con estado de cada app (afuera y adentro del espacio). */
  catalogo(): Promise<AppClonable[]>
  /** Instala [paquete] como clon dentro del espacio. */
  clonar(paquete: string): Promise<ResultadoClon>
  /** Oculta el clon (reversible). */
  eliminarClon(paquete: string): Promise<ResultadoClon>
  /** Abre el clon instalado en el espacio. */
  abrirClon(paquete: string): Promise<boolean>
  /** Metadatos del espacio (nombre, número de clones). */
  infoEspacio(): Promise<InfoEspacio>
}

let motor: MotorClonador | null = null

/** Devuelve el motor según la plataforma (nativo → plugin, web → simulador). */
export function obtenerMotor(): MotorClonador {
  if (motor) return motor
  const esNativo =
    typeof window !== 'undefined' && !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
  motor = esNativo ? new MotorNativo() : new MotorWeb()
  return motor
}

// ─── Motor nativo (puente Capacitor → Java) ────────────────────

class MotorNativo implements MotorClonador {
  // Capacitor inyecta los plugins registrados en Capacitor.Plugins.*
  private get plugin() {
    const cap = (window as unknown as { Capacitor?: { Plugins?: Record<string, unknown> } }).Capacitor
    const p = cap?.Plugins?.['Clonador']
    if (!p) throw new Error('Plugin Clonador no disponible en esta instalación')
    return p as Record<string, (args?: unknown) => Promise<unknown>>
  }

  private async llamar<T>(metodo: string, args?: unknown): Promise<T> {
    return (await this.plugin[metodo](args)) as T
  }

  async modo(): Promise<'principal' | 'espacio'> {
    const r = await this.llamar<{ valor: 'principal' | 'espacio' }>('modo')
    return r.valor
  }
  async espacioCreado(): Promise<boolean> {
    const r = await this.llamar<{ valor: boolean }>('espacioCreado')
    return r.valor
  }
  async puedeCrearEspacio(): Promise<boolean> {
    const r = await this.llamar<{ valor: boolean }>('puedeCrearEspacio')
    return r.valor
  }
  async diagnosticarEspacio(): Promise<DiagnosticoEspacio> {
    // v1.0.3: el plugin devuelve veredicto + checks crudos del equipo.
    const r = await this.llamar<DiagnosticoEspacio>('diagnosticarEspacio')
    if (r && typeof r.veredicto === 'string') return r
    throw new Error('Diagnóstico no disponible en esta versión — actualizá la app')
  }
  async abrirAjustesUsuarios(): Promise<void> {
    await this.llamar('abrirAjustesUsuarios')
  }
  async crearEspacio(): Promise<void> {
    await this.llamar('crearEspacio')
  }
  async catalogo(): Promise<AppClonable[]> {
    // El plugin nativo resuelve con {catalogo: [...]}; el simulador web
    // devuelve el array pelado. Desenvolvé siempre: si llega un objeto,
    // sacá el array interno (bug v1.0.1: tratarlo como array directo
    // explotaba el render de Clonar/Espacio → pantalla blanca).
    const r = await this.llamar<unknown>('catalogo')
    if (Array.isArray(r)) return r as AppClonable[]
    const envuelto = (r as { catalogo?: unknown }).catalogo
    if (Array.isArray(envuelto)) return envuelto as AppClonable[]
    throw new Error('Respuesta de catálogo inválida')
  }
  async clonar(paquete: string): Promise<ResultadoClon> {
    return this.llamar<ResultadoClon>('clonar', { paquete })
  }
  async eliminarClon(paquete: string): Promise<ResultadoClon> {
    return this.llamar<ResultadoClon>('eliminarClon', { paquete })
  }
  async abrirClon(paquete: string): Promise<boolean> {
    const r = await this.llamar<{ valor: boolean }>('abrirClon', { paquete })
    return r.valor
  }
  async infoEspacio(): Promise<InfoEspacio> {
    return this.llamar<InfoEspacio>('infoEspacio')
  }
}

// ─── Motor web (simulador didáctico) ───────────────────────────

/**
 * En el navegador no hay perfiles de trabajo: simulamos el flujo
 * completo (crear espacio, clonar, abrir "en el espacio") para
 * que la UI se pueda desarrollar y probar sin celular.
 */
class MotorWeb implements MotorClonador {
  async modo(): Promise<'principal' | 'espacio'> {
    return 'principal'
  }
  async espacioCreado(): Promise<boolean> {
    return localStorage.getItem('clonetrack_espacio_demo') === '1'
  }
  async puedeCrearEspacio(): Promise<boolean> {
    return true
  }
  async diagnosticarEspacio(): Promise<DiagnosticoEspacio> {
    return {
      veredicto: 'ok',
      detalle: 'Modo demo web: simulación sin celular (acá el navegador siempre "puede").',
      featureManagedUsers: true,
      provisioningAllowed: true,
      lowRamDevice: false,
      multiUsuario: true,
      enEspacio: false,
      yaHayOtroPerfil: false,
      androidVersion: 'web',
      sdk: 0,
      modelo: 'Navegador',
      fabricante: 'Demo',
    }
  }
  async abrirAjustesUsuarios(): Promise<void> {
    /* web: no hay ajustes de usuarios que abrir */
  }
  async crearEspacio(): Promise<void> {
    localStorage.setItem('clonetrack_espacio_demo', '1')
  }
  async catalogo(): Promise<AppClonable[]> {
    if (localStorage.getItem('clonetrack_espacio_demo') !== '1') {
      return CATALOGO_BASE.map((a) => ({ ...a, estado: 'sinEspacio' as EstadoClon }))
    }
    return CATALOGO_BASE.map((a) => {
      const dentro = localStorage.getItem(`clonetrack_clon_${a.paquete}`) === '1'
      return { ...a, estado: dentro ? ('clonada' as EstadoClon) : ('clonable' as EstadoClon) }
    })
  }
  async clonar(paquete: string): Promise<ResultadoClon> {
    if (localStorage.getItem('clonetrack_espacio_demo') !== '1') {
      return { exito: false, codigo: 'sin_espacio', mensaje: 'Primero creá el espacio' }
    }
    localStorage.setItem(`clonetrack_clon_${paquete}`, '1')
    return { exito: true, codigo: 'ok', mensaje: 'Clon instalado (demo web)' }
  }
  async eliminarClon(paquete: string): Promise<ResultadoClon> {
    localStorage.removeItem(`clonetrack_clon_${paquete}`)
    return { exito: true, codigo: 'ok', mensaje: 'Clon eliminado (demo web)' }
  }
  async abrirClon(_paquete: string): Promise<boolean> {
    return false // en demo no hay nada que abrir
  }
  async infoEspacio(): Promise<InfoEspacio> {
    const existe = localStorage.getItem('clonetrack_espacio_demo') === '1'
    const clones = existe
      ? CATALOGO_BASE.filter((a) => localStorage.getItem(`clonetrack_clon_${a.paquete}`) === '1').length
      : 0
    return { existe, nombre: 'Espacio Demo', clones }
  }
}

// ─── Catálogo base (compartido por ambos motores) ──────────────
// El paquete es el id de Play Store (visible en la URL de la app).
// Para agregar una app: sumá la entrada acá Y en el catálogo Java
// (native/android ClonadorPlugin) para que exista en ambos lados.

export const CATALOGO_BASE: AppClonable[] = [
  { paquete: 'com.bcp.innovacxion.yapeapp', nombre: 'Yape', categoria: 'Finanzas' },
  { paquete: 'com.whatsapp', nombre: 'WhatsApp', categoria: 'Mensajería' },
  { paquete: 'com.whatsapp.w4b', nombre: 'WhatsApp Business', categoria: 'Mensajería' },
  { paquete: 'org.telegram.messenger', nombre: 'Telegram', categoria: 'Mensajería' },
  { paquete: 'com.facebook.katana', nombre: 'Facebook', categoria: 'Redes sociales' },
  { paquete: 'com.facebook.orca', nombre: 'Messenger', categoria: 'Mensajería' },
  { paquete: 'com.instagram.android', nombre: 'Instagram', categoria: 'Redes sociales' },
  { paquete: 'com.zhiliaoapp.musically', nombre: 'TikTok', categoria: 'Redes sociales' },
  { paquete: 'com.twitter.android', nombre: 'X (Twitter)', categoria: 'Redes sociales' },
  { paquete: 'com.snapchat.android', nombre: 'Snapchat', categoria: 'Redes sociales' },
  { paquete: 'org.thoughtcrime.securesms', nombre: 'Signal', categoria: 'Mensajería' },
  { paquete: 'com.discord', nombre: 'Discord', categoria: 'Mensajería' },
  { paquete: 'com.linkedin.android', nombre: 'LinkedIn', categoria: 'Redes sociales' },
  { paquete: 'com.google.android.youtube', nombre: 'YouTube', categoria: 'Entretenimiento' },
  { paquete: 'com.google.android.gm', nombre: 'Gmail', categoria: 'Productividad' },
  { paquete: 'com.pinterest', nombre: 'Pinterest', categoria: 'Redes sociales' },
  { paquete: 'com.spotify.music', nombre: 'Spotify', categoria: 'Música' },
]
