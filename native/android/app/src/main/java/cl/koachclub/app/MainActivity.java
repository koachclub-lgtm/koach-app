package cl.koachclub.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugins propios de KOACH (se registran antes de crear el bridge)
        registerPlugin(KoachSaludPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
