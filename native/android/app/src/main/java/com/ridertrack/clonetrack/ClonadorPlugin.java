package com.ridertrack.clonetrack;

import android.app.ActivityManager;
import android.app.admin.DevicePolicyManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.UserManager;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 🧬 Plugin nativo CloneTrack — motor de clonación por perfil de trabajo.
 *
 * Registro: el workflow agrega esta clase a la lista de plugins nativos
 * de Capacitor (android/app/src/main/java/.../MainActivity o registro
 * automático por className en capacitor.plugins.json — acá lo registramos
 * explícito en MainActivity para no depender de la generación).
 *
 * Seguridad: no usa <uses-permission> extra. El perfil de trabajo es la
 * vía nativa de Android; el catálogo se consulta por paquete declarado
 * en <queries> del manifest (inyectado por el workflow), así no
 * necesitamos QUERY_ALL_PACKAGES (restringido en Play).
 */
@CapacitorPlugin(name = "Clonador")
public class ClonadorPlugin extends Plugin {

    // ── Catálogo (debe espejar src/core/clonador/motor.ts) ──────────
    private static final Map<String, String[]> CATALOGO = new LinkedHashMap<>();
    static {
        CATALOGO.put("com.bcp.innovacxion.yapeapp", new String[]{"Yape", "Finanzas"});
        CATALOGO.put("com.whatsapp", new String[]{"WhatsApp", "Mensajería"});
        CATALOGO.put("com.whatsapp.w4b", new String[]{"WhatsApp Business", "Mensajería"});
        CATALOGO.put("org.telegram.messenger", new String[]{"Telegram", "Mensajería"});
        CATALOGO.put("com.facebook.katana", new String[]{"Facebook", "Redes sociales"});
        CATALOGO.put("com.facebook.orca", new String[]{"Messenger", "Mensajería"});
        CATALOGO.put("com.instagram.android", new String[]{"Instagram", "Redes sociales"});
        CATALOGO.put("com.zhiliaoapp.musically", new String[]{"TikTok", "Redes sociales"});
        CATALOGO.put("com.twitter.android", new String[]{"X (Twitter)", "Redes sociales"});
        CATALOGO.put("com.snapchat.android", new String[]{"Snapchat", "Redes sociales"});
        CATALOGO.put("org.thoughtcrime.securesms", new String[]{"Signal", "Mensajería"});
        CATALOGO.put("com.discord", new String[]{"Discord", "Mensajería"});
        CATALOGO.put("com.linkedin.android", new String[]{"LinkedIn", "Redes sociales"});
        CATALOGO.put("com.google.android.youtube", new String[]{"YouTube", "Entretenimiento"});
        CATALOGO.put("com.google.android.gm", new String[]{"Gmail", "Productividad"});
        CATALOGO.put("com.pinterest", new String[]{"Pinterest", "Redes sociales"});
        CATALOGO.put("com.spotify.music", new String[]{"Spotify", "Música"});
    }

    private DevicePolicyManager dpm() {
        return getContext().getSystemService(DevicePolicyManager.class);
    }

    private ComponentName admin() {
        return new ComponentName(getContext(), AdminEspacioReceiver.class);
    }

    private boolean enEspacio() {
        try {
            // isProfileOwnerApp recibe el NOMBRE DE PAQUETE (String): devuelve
            // true cuando nuestra app es dueña del perfil = lado del espacio.
            return dpm().isProfileOwnerApp(getContext().getPackageName());
        } catch (Exception e) {
            return false;
        }
    }

    // ── Métodos expuestos a JS ──────────────────────────────────────

    @PluginMethod
    public void modo(PluginCall call) {
        JSObject r = new JSObject();
        r.put("valor", enEspacio() ? "espacio" : "principal");
        call.resolve(r);
    }

    @PluginMethod
    public void espacioCreado(PluginCall call) {
        JSObject r = new JSObject();
        r.put("valor", espacioExiste());
        call.resolve(r);
    }

    @PluginMethod
    public void puedeCrearEspacio(PluginCall call) {
        JSObject r = new JSObject();
        boolean puede;
        try {
            puede = dpm().isProvisioningAllowed(DevicePolicyManager.ACTION_PROVISION_MANAGED_PROFILE);
        } catch (Exception e) {
            puede = false;
        }
        r.put("valor", puede);
        call.resolve(r);
    }

    /**
     * Diagnóstico del espacio: checks crudos del SISTEMA (feature, RAM,
     * usuarios) + veredicto con código estable. La UI muestra los valores
     * crudos tal cual para que el usuario vea exactamente qué reporta su
     * celular ( pedido: "que la app compruebe FEATURE_MANAGED_USERS e
     * isProvisioningAllowed() y me muestre el resultado en pantalla" ).
     */
    @PluginMethod
    public void diagnosticarEspacio(PluginCall call) {
        Context ctx = getContext();
        JSObject r = new JSObject();

        // ── Checks crudos del sistema ───────────────────────────────
        boolean featureManagedUsers = false;
        try {
            featureManagedUsers = ctx.getPackageManager()
                    .hasSystemFeature(PackageManager.FEATURE_MANAGED_USERS);
        } catch (Exception e) { /* ROM rota: tratamos como no soportado */ }
        boolean provisioningAllowed = false;
        try {
            provisioningAllowed = dpm().isProvisioningAllowed(
                    DevicePolicyManager.ACTION_PROVISION_MANAGED_PROFILE);
        } catch (Exception e) { /* ídem */ }
        boolean lowRam = false;
        try {
            ActivityManager am = ctx.getSystemService(ActivityManager.class);
            lowRam = am != null && am.isLowRamDevice();
        } catch (Exception e) { /* ídem */ }
        boolean multiUsuario = false;
        try {
            // supportsMultipleUsers() es static y API 24+: en SDK viejo ni
            // existe el método (NoSuchMethodError), por eso el guard.
            if (Build.VERSION.SDK_INT >= 24) {
                multiUsuario = UserManager.supportsMultipleUsers();
            }
        } catch (Exception e) { /* ídem */ }

        r.put("featureManagedUsers", featureManagedUsers);
        r.put("provisioningAllowed", provisioningAllowed);
        r.put("lowRamDevice", lowRam);
        r.put("multiUsuario", multiUsuario);
        r.put("enEspacio", enEspacio());
        r.put("androidVersion", Build.VERSION.RELEASE);
        r.put("sdk", Build.VERSION.SDK_INT);
        r.put("modelo", Build.MODEL);
        r.put("fabricante", Build.MANUFACTURER);
        r.put("yaHayOtroPerfil", yaHayOtroPerfil());

        // ── Veredicto con código estable ────────────────────────────
        // El orden importa: cada causa descarta las siguientes.
        String codigoVeredicto;
        String detalle;
        if (enEspacio()) {
            codigoVeredicto = "ya_en_espacio";
            detalle = "Ya estás corriendo DENTRO del espacio de clonación — no hay nada que crear.";
        } else if (!featureManagedUsers) {
            codigoVeredicto = "sin_feature";
            detalle = "Este celular NO declara soporte de perfiles de trabajo (FEATURE_MANAGED_USERS = false). "
                    + (lowRam
                        ? "Tu ROM es Android Go / low-RAM (isLowRamDevice = true): Android deshabilita los perfiles de trabajo en estos equipos por diseño, no es algo que la app pueda activar."
                        : "La ROM (HiOS/Transsion) lo omite o lo bloquea desde apps de terceros.");
        } else if (yaHayOtroPerfil()) {
            codigoVeredicto = "perfil_existente";
            detalle = "Ya existe otro perfil de trabajo en el celular (solo se permite uno). Eliminá ese espacio primero: Ajustes → Cuentas → Perfil de trabajo → Eliminar.";
        } else if (!provisioningAllowed) {
            codigoVeredicto = "provisioning_bloqueado";
            detalle = "El sistema declara la feature pero isProvisioningAllowed() = false: esta ROM bloquea el alta de perfiles desde apps de terceros (o el equipo está administrado por una empresa).";
        } else if (lowRam) {
            codigoVeredicto = "low_ram";
            detalle = "Equipo low-RAM (Android Go): aunque la feature existe, el asistente suele fallar por memoria. Si falla, vas a ver el motivo exacto acá.";
        } else {
            codigoVeredicto = "ok";
            detalle = "Tu celular soporta perfiles de trabajo y el provisioning está habilitado ✅";
        }

        r.put("veredicto", codigoVeredicto);
        r.put("detalle", detalle);
        call.resolve(r);
    }

    /** Abre la pantalla de Ajustes del sistema → Usuarios / Cuentas. */
    @PluginMethod
    public void abrirAjustesUsuarios(PluginCall call) {
        // ACTION_USER_SETTINGS es @hide en el SDK público, así que usamos
        // actions públicas. PRIMARY probada primero; si la ROM no la tiene,
        // caemos a la lista de cuentas.
        String[] acciones = {
                android.provider.Settings.ACTION_SETTINGS,
                "android.settings.USER_SETTINGS",
                android.provider.Settings.ACTION_SYNC_SETTINGS,
        };
        for (String accion : acciones) {
            try {
                Intent i = new Intent(accion);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                call.resolve();
                return;
            } catch (Exception e) {
                /* probar la siguiente */
            }
        }
        call.reject("No se pudo abrir Ajustes de usuarios");
    }

    /** ¿Existe un managed profile del que NO somos dueños? */
    private boolean yaHayOtroPerfil() {
        try {
            UserManager um = getContext().getSystemService(UserManager.class);
            return um != null && um.getUserProfiles().size() > 1 && !enEspacio();
        } catch (Exception e) {
            return false;
        }
    }


    /**
     * Lanza el asistente del SISTEMA para crear el perfil de trabajo.
     * Solo tiene efecto del lado principal; al terminar, Android abre
     * la app dentro del espacio (AdminEspacioReceiver).
     */
    @PluginMethod
    public void crearEspacio(PluginCall call) {
        if (enEspacio()) {
            call.reject("El espacio ya existe (estás corriendo dentro de él)");
            return;
        }
        // Pre-chequeo amigable: si la ROM no lo permite o ya hay otro
        // perfil, ni gastamos al usuario con el asistente que va a
        // fallar con "Comunícate con el administrador de TI".
        boolean featureOk = false;
        try {
            featureOk = getContext().getPackageManager()
                    .hasSystemFeature(PackageManager.FEATURE_MANAGED_USERS);
        } catch (Exception ignore) { }
        if (!featureOk) {
            call.reject("SIN_SOPORTE: Este celular no soporta perfiles de trabajo (FEATURE_MANAGED_USERS = false). "
                    + "No es un error de la app: es una limitación de tu equipo/ROM. Mirá las alternativas sin root en la pantalla de Inicio.");
            return;
        }
        boolean permitido = false;
        try {
            permitido = dpm().isProvisioningAllowed(DevicePolicyManager.ACTION_PROVISION_MANAGED_PROFILE);
        } catch (Exception ignore) { }
        if (!permitido) {
            String extra = yaHayOtroPerfil()
                    ? " Ya existe otro espacio de trabajo en el celular (solo se permite uno) — eliminalo primero (Ajustes → Perfil de trabajo → Eliminar)."
                    : " Tu fabricante bloquea los perfiles de trabajo desde apps de terceros.";
            call.reject("Esta ROM no permite crear el espacio." + extra);
            return;
        }
        try {
            Intent provisioning = new Intent(DevicePolicyManager.ACTION_PROVISION_MANAGED_PROFILE);
            provisioning.putExtra(
                    DevicePolicyManager.EXTRA_PROVISIONING_DEVICE_ADMIN_COMPONENT_NAME,
                    admin()
            );
            provisioning.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(provisioning);
            call.resolve();
        } catch (Exception e) {
            call.reject("No se pudo lanzar el asistente: " + e.getMessage());
        }
    }

    @PluginMethod
    public void catalogo(PluginCall call) {
        JSArray lista = new JSArray();
        boolean existe = espacioExiste();
        boolean dentro = enEspacio();
        PackageManager pm = getContext().getPackageManager();

        for (Map.Entry<String, String[]> e : CATALOGO.entrySet()) {
            String paquete = e.getKey();
            String nombre = e.getValue()[0];
            String categoria = e.getValue()[1];
            String estado;
            if (!existe) {
                estado = "sinEspacio";
            } else if (dentro) {
                boolean instalada = instaladaEnEspacio(paquete);
                boolean oculta = instalada && ocultaEnEspacio(paquete);
                if (oculta) {
                    estado = "oculta";
                } else if (instalada) {
                    estado = "clonada";
                } else {
                    estado = "clonable";
                }
            } else {
                // Lado principal: las apps del catálogo con launcher son
                // clonables (se instalarán desde este usuario al espacio).
                estado = instaladaAfuera(pm, paquete) ? "clonable" : "noInstalada";
            }
            JSObject app = new JSObject();
            app.put("paquete", paquete);
            app.put("nombre", nombre);
            app.put("categoria", categoria);
            app.put("estado", estado);
            lista.put(app);
        }
        JSObject r = new JSObject();
        r.put("catalogo", lista);
        call.resolve(r);
    }

    @PluginMethod
    public void clonar(PluginCall call) {
        String paquete = call.getString("paquete");
        if (paquete == null) {
            call.reject("Falta el paquete");
            return;
        }
        if (!enEspacio()) {
            call.resolve(resultado(false, "sin_espacio",
                    "Cloná desde dentro del espacio (abrí CloneTrack en la pestaña Trabajo del launcher)"));
            return;
        }
        DevicePolicyManager dpm = dpm();
        ComponentName admin = admin();
        try {
            // Si estaba oculta, mostrarla la revive al instante.
            boolean estabaOculta = false;
            try {
                estabaOculta = dpm.setApplicationHidden(admin, paquete, false);
            } catch (Exception ignore) { /* no instalada aún */ }
            boolean yaVisible = estabaOculta || instaladaEnEspacio(paquete);
            if (!yaVisible) {
                // API 28+: devuelve true si quedó instalada, false si el
                // paquete no existe en NINGÚN usuario del dispositivo.
                boolean ok = dpm.installExistingPackage(admin, paquete);
                if (!ok) {
                    call.resolve(resultado(false, "no_instalada",
                            "Instalá la app primero en el celular (Play Store) y volvé a intentar"));
                    return;
                }
            }
            call.resolve(resultado(true, "ok", "Clon instalado en el espacio"));
        } catch (Exception e) {
            call.resolve(resultado(false, "error", "No se pudo clonar: " + e.getMessage()));
        }
    }

    @PluginMethod
    public void eliminarClon(PluginCall call) {
        String paquete = call.getString("paquete");
        if (paquete == null) {
            call.reject("Falta el paquete");
            return;
        }
        if (!enEspacio()) {
            call.reject("Solo se puede eliminar desde dentro del espacio");
            return;
        }
        try {
            boolean ok = dpm().setApplicationHidden(admin(), paquete, true);
            if (ok) {
                call.resolve(resultado(true, "ok", "Clon ocultado (reversible)"));
            } else {
                call.resolve(resultado(false, "error", "La app no estaba en el espacio"));
            }
        } catch (Exception e) {
            call.resolve(resultado(false, "error", "No se pudo eliminar: " + e.getMessage()));
        }
    }

    @PluginMethod
    public void abrirClon(PluginCall call) {
        String paquete = call.getString("paquete");
        if (paquete == null) {
            call.reject("Falta el paquete");
            return;
        }
        // Asegurarse de que no quede oculta antes de abrir.
        if (enEspacio()) {
            try {
                dpm().setApplicationHidden(admin(), paquete, false);
            } catch (Exception ignore) { }
        }
        Intent launch = getContext().getPackageManager().getLaunchIntentForPackage(paquete);
        JSObject r = new JSObject();
        if (launch == null) {
            r.put("valor", false);
            call.resolve(r);
            return;
        }
        try {
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(launch);
            r.put("valor", true);
        } catch (Exception e) {
            r.put("valor", false);
        }
        call.resolve(r);
    }

    @PluginMethod
    public void infoEspacio(PluginCall call) {
        JSObject r = new JSObject();
        boolean existe = espacioExiste();
        int clones = 0;
        if (existe && enEspacio()) {
            for (String paquete : CATALOGO.keySet()) {
                if (instaladaEnEspacio(paquete) && !ocultaEnEspacio(paquete)) clones++;
            }
        }
        r.put("existe", existe);
        r.put("nombre", "Espacio CloneTrack");
        r.put("clones", clones);
        call.resolve(r);
    }

    // ── Internos ────────────────────────────────────────────────────

    /** ¿Existe el perfil de trabajo de nuestra app? (visible desde el lado principal) */
    private boolean espacioExiste() {
        if (enEspacio()) return true;
        try {
            UserManager um = getContext().getSystemService(UserManager.class);
            return um != null && um.getUserProfiles().size() > 1;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean instaladaEnEspacio(String paquete) {
        try {
            getContext().getPackageManager().getPackageInfo(paquete, 0);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean ocultaEnEspacio(String paquete) {
        try {
            return dpm().isApplicationHidden(admin(), paquete);
        } catch (Exception e) {
            return false;
        }
    }

    private boolean instaladaAfuera(PackageManager pm, String paquete) {
        try {
            // getLaunchIntentForPackage devuelve null si la app no existe
            // (o no tiene launcher): alcanza para marcar "clonable".
            return pm.getLaunchIntentForPackage(paquete) != null;
        } catch (Exception e) {
            return false;
        }
    }

    private JSObject resultado(boolean exito, String codigo, String mensaje) {
        JSObject r = new JSObject();
        r.put("exito", exito);
        r.put("codigo", codigo);
        r.put("mensaje", mensaje);
        return r;
    }
}
