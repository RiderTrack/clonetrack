package com.ridertrack.clonetrack;

import android.content.Context;
import android.os.Build;
import android.widget.Toast;

import java.io.File;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * 🚑 CAPTURADOR DE CRASHES — escribe el stacktrace completo a
 * <files-dir>/ultimo_crash.txt antes de que el proceso muera.
 *
 * ¿Por qué? El build b4 se cerraba al abrir en el celular del usuario
 * sin dejar rastro visible. Con esto, si vuelve a pasar:
 *   adb shell run-as com.ridertrack.clonetrack cat files/ultimo_crash.txt
 * o simplemente abrí la app de nuevo: MainActivity detecta el archivo
 * al arrancar y muestra un toast con la causa (y el detalle queda en el
 * archivo para copiarlo).
 *
 * Thread.setDefaultUncaughtExceptionHandler: cadena con el handler previo
 * (el de Android sigue viendo el crash para el sistema).
 */
public final class CapturadorCrash implements Thread.UncaughtExceptionHandler {

    private final Thread.UncaughtExceptionHandler previo = Thread.getDefaultUncaughtExceptionHandler();
    private final Context contexto;

    private CapturadorCrash(Context contexto) {
        this.contexto = contexto.getApplicationContext();
    }

    /** Instala el capturador una sola vez, al crear la Application/Activity. */
    public static void instalar(Context contexto) {
        Thread.setDefaultUncaughtExceptionHandler(new CapturadorCrash(contexto));
    }

    @Override
    public void uncaughtException(Thread hilo, Throwable error) {
        try {
            StringWriter trazas = new StringWriter();
            error.printStackTrace(new PrintWriter(trazas));

            String reporte = "CRASH CloneTrack\n"
                    + "Fecha: " + new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(new Date()) + "\n"
                    + "Android: " + Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")\n"
                    + "Modelo: " + Build.MANUFACTURER + " " + Build.MODEL + "\n"
                    + "Hilo: " + hilo.getName() + "\n\n"
                    + trazas.toString();

            File archivo = new File(contexto.getFilesDir(), "ultimo_crash.txt");
            try (PrintWriter pw = new PrintWriter(archivo, "UTF-8")) {
                pw.print(reporte);
            }
        } catch (Throwable ignored) {
            // Ni siquiera pudimos guardar: no hay nada más seguro que hacer acá.
        } finally {
            // Cadena con el handler del sistema para que Android termine
            // el proceso como corresponde (diálogo de crash, logcat, etc).
            if (previo != null) {
                previo.uncaughtException(hilo, error);
            }
        }
    }

    /** Toast informativo (lo llama MainActivity si detecta crash previo). */
    public static void avisarCrashPrevio(Context contexto) {
        try {
            File archivo = new File(contexto.getFilesDir(), "ultimo_crash.txt");
            if (!archivo.exists()) return;
            Toast.makeText(contexto,
                    "Se guardó el detalle del último cierre inesperado en ultimo_crash.txt",
                    Toast.LENGTH_LONG).show();
        } catch (Throwable ignored) {
        }
    }
}
