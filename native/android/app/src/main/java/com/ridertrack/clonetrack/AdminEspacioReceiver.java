package com.ridertrack.clonetrack;

import android.app.admin.DeviceAdminReceiver;
import android.app.admin.DevicePolicyManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;

/**
 * Administrador del espacio de clonación (profile owner).
 *
 * Android copia este componente al perfil de trabajo al crear el
 * espacio (ACTION_PROVISION_MANAGED_PROFILE con EXTRA_PROVISIONING_
 * DEVICE_ADMIN_COMPONENT_NAME apuntando acá), y la app que lo contiene
 * se convierte en dueña del perfil. Ese es el "súper poder" que nos
 * permite instalar/ocultar apps DENTRO del espacio sin root, con APIs
 * públicas (installExistingPackage / setApplicationHidden).
 *
 * El receptor vive en ambos lados (personal y espacio); el código
 * distingue el lado con DevicePolicyManager.isProfileOwnerApp().
 */
public class AdminEspacioReceiver extends DeviceAdminReceiver {

    /**
     * Se dispara al terminar la creación del perfil, YA corriendo dentro
     * del espacio. Habilitamos el perfil (nace pausado) y abrimos la app
     * en este lado para que el usuario vea la pantalla de clonar.
     */
    @Override
    public void onProfileProvisioningComplete(Context context, Intent intent) {
        DevicePolicyManager dpm = context.getSystemService(DevicePolicyManager.class);
        ComponentName admin = new ComponentName(context, AdminEspacioReceiver.class);
        try {
            dpm.setProfileName(admin, "Espacio CloneTrack");
            dpm.setProfileEnabled(admin);
        } catch (Exception e) {
            // La ROM puede demorar en registrar el admin: el espacio queda
            // creado igual; el usuario lo habilita desde quick settings.
        }
        try {
            Intent abrir = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
            if (abrir != null) {
                abrir.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(abrir);
            }
        } catch (Exception e) {
            /* sin launcher disponible: el usuario abre manual */
        }
    }
}
