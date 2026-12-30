package cl.koachclub.app;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContract;
import androidx.health.connect.client.HealthConnectClient;
import androidx.health.connect.client.HealthConnectFeatures;
import androidx.health.connect.client.PermissionController;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Collections;
import java.util.Set;

/**
 * RUN CLUB · Health Connect: permiso de historial.
 * Sin READ_HEALTH_DATA_HISTORY Android solo deja leer 30 días antes del primer permiso.
 * capacitor-health no lo expone, así que se pide aquí con el mismo contrato de Health Connect.
 * JS: registerPlugin('KoachSalud') → historialDisponible() · pedirHistorial()
 */
@CapacitorPlugin(name = "KoachSalud")
public class KoachSaludPlugin extends Plugin {
    static final String PERMISO_HISTORIAL = "android.permission.health.READ_HEALTH_DATA_HISTORY";

    private ActivityResultLauncher<Set<String>> lanzador;
    private PluginCall pendiente;

    @Override
    public void load() {
        ActivityResultContract<Set<String>, Set<String>> contrato = PermissionController.createRequestPermissionResultContract();
        lanzador = getActivity().registerForActivityResult(contrato, otorgados -> {
            PluginCall call = pendiente;
            pendiente = null;
            if (call == null) return;
            JSObject r = new JSObject();
            r.put("otorgado", otorgados != null && otorgados.contains(PERMISO_HISTORIAL));
            call.resolve(r);
        });
    }

    private boolean disponible() {
        try {
            if (HealthConnectClient.getSdkStatus(getContext()) != HealthConnectClient.SDK_AVAILABLE) return false;
            HealthConnectClient c = HealthConnectClient.getOrCreate(getContext());
            return c.getFeatures().getFeatureStatus(HealthConnectFeatures.FEATURE_READ_HEALTH_DATA_HISTORY)
                    == HealthConnectFeatures.FEATURE_STATUS_AVAILABLE;
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void historialDisponible(PluginCall call) {
        JSObject r = new JSObject();
        r.put("disponible", disponible());
        call.resolve(r);
    }

    @PluginMethod
    public void pedirHistorial(PluginCall call) {
        if (!disponible()) {
            JSObject r = new JSObject();
            r.put("otorgado", false);
            r.put("motivo", "NO_DISPONIBLE");
            call.resolve(r);
            return;
        }
        if (pendiente != null) {
            call.reject("Ya hay una solicitud en curso");
            return;
        }
        pendiente = call;
        try {
            lanzador.launch(Collections.singleton(PERMISO_HISTORIAL));
        } catch (Exception e) {
            pendiente = null;
            call.reject("No se pudo pedir el permiso: " + e.getMessage());
        }
    }
}
