import { APP } from '@/data/app'

// ═══════════════════════════════════════════════════════════
// 🔄 ACTUALIZADOR IN-APP — lee las GitHub Releases del repo y
// avisa cuando hay una versión más nueva que la instalada.
//
// Funcionamiento (patrón "hay una nueva actualización"):
//  1. Al abrir la app (y cada vez que se entra a Inicio) consulta
//     la API pública de GitHub: /repos/{dueño}/{repo}/releases/latest
//  2. Compara la versión remota con APP.version (package.json).
//  3. Si la remota es mayor, muestra el diálogo con el changelog
//     y botón "Descargar actualización" → abre el browser_download_url
//     del APK de la release (descarga directa del navegador).
//
// Por qué GitHub Releases y no Firebase: el repo es público, no
// necesita keys, y las releases de un repo público son links
// directos y permanentes. Cero configuración extra.
// ═══════════════════════════════════════════════════════════

/** Dueño y repo de GitHub donde viven las releases (público). */
export const REPO_GITHUB = 'RiderTrack/clonetrack'

/** Un APK publicado en una release de GitHub. */
export interface ActivoRelease {
  nombre: string
  urlDescarga: string // browser_download_url del .apk
}

/** La última release publicada (lo que necesitamos para actualizar). */
export interface InfoRelease {
  version: string // tag sin la 'v' inicial (ej: '1.0.1')
  titulo: string
  notas: string // changelog
  url: string // página de la release
  apk: ActivoRelease | null
  fecha: string
}

/** Compara '1.10.0' > '1.9.3' correctamente (no como string). */
export function esVersionMayor(a: string, b: string): boolean {
  const na = a.split('.').map((n) => Number.parseInt(n, 10) || 0)
  const nb = b.split('.').map((n) => Number.parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(na.length, nb.length); i++) {
    const d = (na[i] ?? 0) - (nb[i] ?? 0)
    if (d !== 0) return d > 0
  }
  return false
}

/** Consulta la última release del repo. Lanza Error si no hay red. */
export async function buscarUltimaRelease(): Promise<InfoRelease | null> {
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO_GITHUB}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (!r.ok) return null // 404 = aún no hay releases
    const d = (await r.json()) as {
      tag_name?: string
      name?: string
      body?: string
      html_url?: string
      published_at?: string
      assets?: Array<{ name: string; browser_download_url: string; content_type?: string }>
    }
    if (!d.tag_name) return null
    const apk =
      d.assets?.find((a) => a.name.toLowerCase().endsWith('.apk')) ?? null
    return {
      version: d.tag_name.replace(/^v/, ''),
      titulo: d.name ?? d.tag_name,
      notas: d.body ?? '',
      url: d.html_url ?? `https://github.com/${REPO_GITHUB}/releases`,
      apk: apk ? { nombre: apk.name, urlDescarga: apk.browser_download_url } : null,
      fecha: d.published_at ?? '',
    }
  } catch {
    return null // sin internet / rate limit: silencio, la app funciona igual
  }
}

/**
 * ¿Hay actualización disponible? Compara la release remota con la
 * versión de la app instalada (APP.version, desde package.json).
 */
export async function verificarActualizacion(): Promise<{ hay: boolean; release: InfoRelease | null }> {
  const release = await buscarUltimaRelease()
  if (!release) return { hay: false, release: null }
  return { hay: esVersionMayor(release.version, APP.version), release }
}

/** Ignora esta versión hasta la próxima (se guarda por prefijo de app). */
export function ignorarVersion(version: string): void {
  localStorage.setItem(`${APP.prefijoClaves}_actualizacion_ignorada`, version)
}

/** Versión marcada como "no volver a avisar" (o '' si ninguna). */
export function versionIgnorada(): string {
  return localStorage.getItem(`${APP.prefijoClaves}_actualizacion_ignorada`) ?? ''
}
