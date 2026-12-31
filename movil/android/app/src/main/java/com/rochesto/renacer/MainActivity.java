package com.rochesto.renacer;

import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
import java.util.Collections;

public class MainActivity extends BridgeActivity {

    // lo máximo que deja reservar Android en cada borde
    private static final int EXCLUSION_DP = 200;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(MetricasPlugin.class); // antes de super: es quien carga el juego
        registerPlugin(CompartirPlugin.class);
        super.onCreate(savedInstanceState);
        if (bridge == null) return;
        final View web = bridge.getWebView();

        // «Atrás» vuelve al menú del juego; desde el menú, deja la app en segundo plano
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                bridge.getWebView().evaluateJavascript("!!(window.R && R.back && R.back())", (handled) -> {
                    if (!"true".equals(handled)) moveTaskToBack(true);
                });
            }
        });

        // abajo se apunta arrastrando hasta los bordes: que el sistema no lo tome por el gesto de volver
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            web.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> {
                int h = Math.round(EXCLUSION_DP * getResources().getDisplayMetrics().density);
                v.setSystemGestureExclusionRects(Collections.singletonList(new Rect(0, Math.max(0, b - t - h), r - l, b - t)));
            });
        }
    }

    // al salir de la app (inicio, llamada, pantalla apagada) la lluvia se queda en pausa y se calla la música
    @Override
    public void onPause() {
        tellGame(true);
        super.onPause();
    }

    @Override
    public void onResume() {
        super.onResume();
        tellGame(false);
    }

    private void tellGame(boolean away) {
        if (bridge != null) bridge.getWebView().evaluateJavascript("window.R && R.away && R.away(" + away + ")", null);
    }
}
