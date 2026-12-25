#!/usr/bin/env python3
"""
🧬 inyectar_nativo.py — integra el código nativo de CloneTrack en el
proyecto Android que genera Capacitor durante el build de GitHub Actions.

Lo llama el workflow DESPUÉS de `npx cap add android` + `cap sync`:

  1. Copia ClonadorPlugin.java, AdminEspacioReceiver.java y MainActivity.java
     al árbol java del appId (com/ridertrack/clonetrack).
  2. Copia politicas_admin.xml a res/xml/.
  3. Inyecta el <receiver> del admin + <queries> al AndroidManifest.xml.
  4. Verifica que MainActivity registre el plugin.

Si algo falta, falla con código != 0 para que el workflow se entere.
"""
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent          # repo raíz
NATIVO = RAIZ / "native" / "android" / "app" / "src" / "main"
ANDROID = RAIZ / "android"
APP = ANDROID / "app" / "src" / "main"
JAVA_DIR = APP / "java" / "com" / "ridertrack" / "clonetrack"

errores: list[str] = []


def copiar(origen: Path, destino: Path) -> None:
    destino.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(origen, destino)
    print(f"  ✅ {destino.relative_to(ANDROID)}")


def main() -> int:
    if not ANDROID.exists():
        print("❌ No existe android/ — ejecutá npx cap add android primero")
        return 1

    print("🧬 Inyectando código nativo CloneTrack…")

    # 1. Java (plugin + admin + MainActivity con registro explícito)
    for nombre in ("ClonadorPlugin.java", "AdminEspacioReceiver.java", "MainActivity.java", "CapturadorCrash.java"):
        origen = NATIVO / "java" / "com" / "ridertrack" / "clonetrack" / nombre
        if not origen.exists():
            errores.append(f"falta {origen}")
            continue
        copiar(origen, JAVA_DIR / nombre)

    # 2. Recursos XML del device admin
    politicas = NATIVO / "res" / "xml" / "politicas_admin.xml"
    if politicas.exists():
        copiar(politicas, APP / "res" / "xml" / "politicas_admin.xml")
    else:
        errores.append("falta politicas_admin.xml")

    # 3. Manifest: receiver + queries
    manifest = APP / "AndroidManifest.xml"
    if not manifest.exists():
        errores.append("no hay AndroidManifest.xml en android/app")
    else:
        texto = manifest.read_text(encoding="utf-8")

        if "AdminEspacioReceiver" not in texto:
            receiver = """    <receiver
        android:name="com.ridertrack.clonetrack.AdminEspacioReceiver"
        android:exported="true"
        android:label="Espacio CloneTrack"
        android:permission="android.permission.BIND_DEVICE_ADMIN">
        <meta-data
            android:name="android.app.device_admin"
            android:resource="@xml/politicas_admin" />
        <intent-filter>
            <action android:name="android.app.action.DEVICE_ADMIN_ENABLED" />
        </intent-filter>
    </receiver>
</application>"""
            texto = texto.replace("</application>", receiver)
            print("  ✅ receiver AdminEspacioReceiver inyectado al manifest")

        if "<queries>" not in texto:
            queries = [
                "com.bcp.innovacxion.yapeapp", "com.whatsapp", "com.whatsapp.w4b",
                "org.telegram.messenger", "com.facebook.katana", "com.facebook.orca",
                "com.instagram.android", "com.zhiliaoapp.musically", "com.twitter.android",
                "com.snapchat.android", "org.thoughtcrime.securesms", "com.discord",
                "com.linkedin.android", "com.google.android.youtube", "com.google.android.gm",
                "com.pinterest", "com.spotify.music",
            ]
            bloque = "<queries>\n" + "\n".join(
                f'        <package android:name="{p}" />' for p in queries
            ) + "\n    </queries>\n"
            # <queries> va como hijo directo de <manifest>, antes de <application>
            texto = texto.replace("<application", bloque + "    <application", 1)
            print(f"  ✅ <queries> con {len(queries)} paquetes inyectados al manifest")

        manifest.write_text(texto, encoding="utf-8")

    # 4. Sanity check del registro del plugin
    main_java = JAVA_DIR / "MainActivity.java"
    if main_java.exists() and "registerPlugin(ClonadorPlugin.class)" not in main_java.read_text(encoding="utf-8"):
        errores.append("MainActivity no registra ClonadorPlugin")

    if errores:
        print("❌ Errores: " + "; ".join(errores))
        return 1
    print("🧬 Inyección nativa completa ✔")
    return 0


if __name__ == "__main__":
    sys.exit(main())
