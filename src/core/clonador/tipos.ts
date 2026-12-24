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

/** Diagnóstico previo a crear el espacio (por qué puede fallar el asistente). */
export interface DiagnosticoEspacio {
  puede: boolean
  enEspacio: boolean
  detalle: string
  motivos: string[]
}

/** Estado general que consume la UI. */
export interface EstadoEspacioUI {
  cargando: boolean
  modo: 'principal' | 'espacio'
  existe: boolean
  puedeCrear: boolean
  catalogo: AppClonable[]
}
