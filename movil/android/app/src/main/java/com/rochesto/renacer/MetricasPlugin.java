package com.rochesto.renacer;

import android.os.Bundle;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.firebase.FirebaseApp;
import com.google.firebase.analytics.FirebaseAnalytics;
import com.google.firebase.analytics.FirebaseAnalytics.ConsentStatus;
import com.google.firebase.analytics.FirebaseAnalytics.ConsentType;
import java.util.EnumMap;
import java.util.Iterator;
import java.util.Map;

// Lleva a Firebase los eventos de js/metricas.js. En el manifiesto todo está apagado hasta que el jugador diga que sí.
@CapacitorPlugin(name = "Metricas")
public class MetricasPlugin extends Plugin {

    // sin google-services.json no hay Firebase, y la app funciona igual
    private boolean configured() {
        return !FirebaseApp.getApps(getContext()).isEmpty();
    }

    @PluginMethod
    public void ready(PluginCall call) {
        call.resolve(new JSObject().put("ready", configured()));
    }

    @PluginMethod
    public void set(PluginCall call) {
        if (configured()) {
            boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
            FirebaseAnalytics fa = FirebaseAnalytics.getInstance(getContext());
            Map<ConsentType, ConsentStatus> consent = new EnumMap<>(ConsentType.class);
            consent.put(ConsentType.ANALYTICS_STORAGE, on ? ConsentStatus.GRANTED : ConsentStatus.DENIED);
            // los de publicidad, siempre que no: el juego no lleva anuncios
            consent.put(ConsentType.AD_STORAGE, ConsentStatus.DENIED);
            consent.put(ConsentType.AD_USER_DATA, ConsentStatus.DENIED);
            consent.put(ConsentType.AD_PERSONALIZATION, ConsentStatus.DENIED);
            fa.setConsent(consent);
            fa.setAnalyticsCollectionEnabled(on);
            if (!on) fa.resetAnalyticsData(); // borra el identificador y lo que quede en el móvil
        }
        call.resolve();
    }

    @PluginMethod
    public void log(PluginCall call) {
        String name = call.getString("name");
        if (name != null && configured()) {
            Bundle b = new Bundle();
            JSObject params = call.getObject("params", new JSObject());
            for (Iterator<String> it = params.keys(); it.hasNext(); ) {
                String k = it.next();
                Object v = params.opt(k);
                if (v instanceof Number) b.putLong(k, ((Number) v).longValue());
                else if (v != null) b.putString(k, v.toString());
            }
            FirebaseAnalytics.getInstance(getContext()).logEvent(name, b);
        }
        call.resolve();
    }
}
