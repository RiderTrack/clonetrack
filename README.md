# 🧬 CloneTrack

**Cloná tus apps y usá dos cuentas en un solo celular** — Yape empresa + Yape personal, WhatsApp doble, y 15 apps más. Sin root, con el mecanismo nativo de Android (perfil de trabajo), hecho 100% con el esqueleto **TrackStack** (React 19 + Vite 6 + Tailwind 4 + Capacitor 6).

## 📲 Instalación y actualización

1. Descargá el APK de la [última release](https://github.com/RiderTrack/clonetrack/releases/latest).
2. Instalalo (permití "orígenes desconocidos" — es normal para APKs fuera de Play Store).
3. **Las actualizaciones se instalan ENCIMA**: mismo keystore de firma + versionCode incremental → nunca desinstalás nada, tus clones y cuentas quedan intactos.
4. Cuando salga una versión nueva, la app te avisa sola con el diálogo **"hay una nueva actualización"** (lee las releases de este repo al abrir).

## 🧬 Cómo clona

Usa el **perfil de trabajo** de Android (el mecanismo nativo de los "Dual Apps" de fábrica, el mismo que la app FOSS Shelter):

1. Pestaña **Inicio** → *Crear espacio de clonación* → asistente del sistema (una sola vez).
2. La app se reabre DENTRO del espacio → pestaña **Clonar** → elegí la app (Yape primero 😉).
3. `DevicePolicyManager.installExistingPackage()` instala la copia dentro del espacio: proceso real del sistema, con sus propios datos, notificaciones y Google Play.

Ventajas sobre los clonadores tipo Parallel Space: la app clonada es un proceso **real** (mejor probabilidad de pasar Play Integrity en apps bancarias), cero hacks, cero libs de terceros, estable en Android 13–15.

## 🏗️ Arquitectura (patrón TrackStack)

| Capa | Dónde | Qué hace |
|------|-------|----------|
| 🎨 UI | `src/views/` | Inicio (estado + actualizador), Clonar (catálogo), Mi espacio (clones), Ajustes |
| 🧬 Core | `src/core/clonador/` | `motor.ts` (interfaz + motor web de prueba), catálogo espejo del Java |
| 🔄 Actualizador | `src/core/actualizador/` | Lee `releases/latest`, compara semver, diálogo de descarga |
| 📱 Nativo | `native/android/` | `ClonadorPlugin.java` (puente Capacitor), `AdminEspacioReceiver.java` (profile owner) |
| 🔧 Inyector | `scripts/inyectar_nativo.py` | El workflow lo corre tras `cap sync`: copia el nativo e inyecta receiver + `<queries>` al manifest |
| 🏭 CI | `.github/workflows/` | APK firmado con `KEYSTORE_BASE64` (secret) → Release pública automática |

## ⚙️ Mantenimiento

- **Agregar una app al catálogo**: agregá la entrada en `src/core/clonador/motor.ts` (CATALOGO_BASE) Y en `ClonadorPlugin.java` (CATALOGO), y sumá el paquete a `<queries>` en `scripts/inyectar_nativo.py`.
- **Nueva versión**: subí el `version` de `package.json`, commit a `main` → el workflow compila, firma y publica la release `v{version}` nueva. Todos los celulares con la app instalada ven el aviso al abrirla.
- **Keystore**: vive en GitHub Secrets (`KEYSTORE_BASE64`). Si lo perdés, la app deja de actualizarse encima — guardalo también offline (hay copia entregada al dueño del repo).

## ⚠️ Responsabilidad

Uso personal con cuentas legítimas tuyas. Apps bancarias pueden pedir reafiliar el dispositivo tras clonar (Yape: Perfil → Mis dispositivos). No uses esto para fraude ni evasión de controles de seguridad — eso va contra los términos de servicio de cada app.

---

Hecho con 🧱 TrackStack — el esqueleto modular de la familia Track.
