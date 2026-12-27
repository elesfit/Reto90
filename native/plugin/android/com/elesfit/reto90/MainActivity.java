package com.elesfit.reto90;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.elesfit.reto90.steps.StepCounterPlugin;

public class MainActivity extends BridgeActivity {
  @Override public void onCreate(Bundle savedInstanceState) {
    registerPlugin(StepCounterPlugin.class);
    super.onCreate(savedInstanceState);
  }
}
