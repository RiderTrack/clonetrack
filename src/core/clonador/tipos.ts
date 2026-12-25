// ═══════════════════════════════════════════════════════════
// 🧬 TIPOS DEL CLONADOR — compartidos por UI, motor y plugin.
// ═══════════════════════════════════════════════════════════

/** Estado de una app del catálogo respecto del espacio. */
export type EstadoClon =
  | 'sinEspacio' // el espacio aún no existe
  | 'clonable' // instalada afuera, aún no clonada
  | 'clonada' // ya corre dentro del espacio
  | 'noInstalada' // no existe en el celular (nada que clonar)
  | 'oculta' // clonada pero oculta (eliminada del espacio)

/** Metadatos del espacio de clonación. */
export interface InfoEspacio {
  existe: boolean
  nombre: string
  clones: number
}

/** App del catálogo clonable. */
export interface AppClonable {
  paquete: string
  nombre: string
  categoria: string
  estado?: EstadoClon
}

/** Resultado de clonar/eliminar. */
export interface ResultadoClon {
  exito: boolean
  codigo: 'ok' | 'sin_espacio' | 'no_instalada' | 'error'
  mensaje?: string
}

/**
 * Diagnóstico del espacio: veredicto con código estable + checks crudos
 * del sistema tal cual los reporta el celular (para mostrar EN PANTALLA,
 * como pidió el usuario: FEATURE_MANAGED_USERS e isProvisioningAllowed).
 */
export interface DiagnosticoEspacio {
  /** Veredicto estable — la UI decide el tono y las alternativas según esto. */
  veredicto: 'ok' | 'sin_feature' | 'perfil_existente' | 'provisioning_bloqueado' | 'low_ram' | 'ya_en_espacio'
  /** Explicación en criollo del veredicto. */
  detalle: string
  /** ── Checks crudos ── */
  /** PackageManager.hasSystemFeature("android.software.managed_users") */
  featureManagedUsers: boolean
  /** DevicePolicyManager.isProvisioningAllowed(ACTION_PROVISION_MANAGED_PROFILE) */
  provisioningAllowed: boolean
  /** ActivityManager.isLowRamDevice() — true en Android Go / ro.config.low_ram */
  lowRamDevice: boolean
  /** UserManager.supportsMultipleUsers() (API 24+, false en Go) */
  multiUsuario: boolean
  /** ¿Estamos corriendo dentro del perfil de trabajo? */
  enEspacio: boolean
  /** ¿Ya existe otro managed profile ajeno? */
  yaHayOtroPerfil: boolean
  /** Datos del equipo, para el panel técnico. */
  androidVersion: string
  sdk: number
  modelo: string
  fabricante: string
}

/** Estado general que consume la UI. */
export interface EstadoEspacioUI {
  cargando: boolean
  modo: 'principal' | 'espacio'
  existe: boolean
  puedeCrear: boolean
  catalogo: AppClonable[]
}
