package com.ridertrack.clonetrack;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

/**
 * 🧬 MainActivity de CloneTrack — el workflow la copia SOBRE la que
 * genera `npx cap add android` (que vive en el paquete appId
 * com.ridertrack.clonetrack). Registro explícito del plugin nativo
 * Clonador, patrón de la documentación de Capacitor para plugins
 * locales (sin npm, sin capacitor.plugins.json).
 */
public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // 🚑 Primero: capturador de crashes nativos (deja traza en
        // files/ultimo_crash.txt si algo vuelve a morir al abrir).
        CapturadorCrash.instalar(this);
        CapturadorCrash.avisarCrashPrevio(this);

        // Registrar plugins nativos ANTES de super.onCreate (docs Capacitor).
        registerPlugin(ClonadorPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
