#!/usr/bin/env bash
set -euo pipefail

if [ -n "${ELESFIT_STAGING_BETA_END:-}" ] && [ "${ELESFIT_ANDROID_STAGING:-}" != "1" ]; then
  echo "ELESFIT_STAGING_BETA_END no está permitido en el armado de producción" >&2
  exit 1
fi

cd "$(dirname "$0")/.."

# Check the local web shell independently of git before Capacitor copies it.
(cd .. && node scripts/check-secret-boundary.mjs --native-web)

# The repository keeps setup notes in native/android; move them aside while
# Capacitor generates the actual Android project.
if [ ! -d android/app ]; then
  note=""
  if [ -f android/README.md ]; then
    note="$(mktemp)"
    mv android/README.md "$note"
    rmdir android
  fi
  npx cap add android
  if [ -n "$note" ]; then
    mkdir -p android
    mv "$note" android/README.md
  fi
fi

mkdir -p android/app/src/main/java/com/elesfit/reto90
# Copy just the plugin. The generated MainActivity must belong to the
# actual application ID (production and staging have separate namespaces).
cp -R plugin/android/com/elesfit/reto90/steps plugin/android/com/elesfit/reto90/acceso plugin/android/com/elesfit/reto90/avisos android/app/src/main/java/com/elesfit/reto90/

python3 - <<'PY'
from pathlib import Path
import os

manifest = Path("android/app/src/main/AndroidManifest.xml")
if not manifest.exists():
    raise SystemExit("No se encontró AndroidManifest.xml")

source = manifest.read_text()
permissions = [
    "android.permission.ACTIVITY_RECOGNITION",
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_HEALTH",
    "android.permission.POST_NOTIFICATIONS",
    "android.permission.VIBRATE",
]
for permission in permissions:
    tag = f'<uses-permission android:name="{permission}" />'
    if permission not in source:
        source = source.replace("<application", tag + "\n    <application", 1)

service = ('<service android:name="com.elesfit.reto90.steps.StepCounterService" '
           'android:exported="false" android:foregroundServiceType="health" />')
if "com.elesfit.reto90.steps.StepCounterService" not in source:
    source = source.replace("</application>", "    " + service + "\n</application>")

manifest.write_text(source)

# Android solo actualiza una app instalada si este número sube.
version = os.environ.get("ELESFIT_ANDROID_VERSION")
if version:
    import re as _re
    if not version.isdigit() or int(version) < 1:
        raise SystemExit("ELESFIT_ANDROID_VERSION tiene que ser un número entero positivo")
    gradle = Path("android/app/build.gradle")
    text, codes = _re.subn(r"versionCode\s+\d+", f"versionCode {version}", gradle.read_text())
    text, names = _re.subn(r'versionName\s+"[^"]*"', f'versionName "1.{version}"', text)
    if codes != 1 or names != 1:
        raise SystemExit("No se pudo fijar la versión en build.gradle")
    gradle.write_text(text)

# Selector de cuentas de Google del propio Android.
gradle = Path("android/app/build.gradle")
if gradle.exists() and "androidx.credentials:credentials:" not in gradle.read_text():
    import re as _re
    text, hechos = _re.subn(r"(?m)^dependencies\s*\{", lambda m: m.group(0) + """
    implementation "androidx.credentials:credentials:1.3.0"
    implementation "androidx.credentials:credentials-play-services-auth:1.3.0"
    implementation "com.google.android.libraries.identity.googleid:googleid:1.1.1\"""", gradle.read_text(), count=1)
    if hechos != 1:
        raise SystemExit("No se pudieron agregar las dependencias de Google en build.gradle")
    gradle.write_text(text)

# Register the locally copied Java plugin explicitly. Capacitor does not
# discover a source file copied into the app module unless it is registered.
app_id = ("com.elesfit.reto90.prueba" if os.environ.get("ELESFIT_ANDROID_DEMO") == "1"
          else "com.elesfit.reto90.staging" if os.environ.get("ELESFIT_ANDROID_STAGING") == "1" else "com.elesfit.reto90")
main_activity = Path("android/app/src/main/java") / Path(*app_id.split(".")) / "MainActivity.java"
if not main_activity.exists():
    raise SystemExit("MainActivity no coincide con el entorno solicitado; generá un proyecto Android limpio y separado")

activity_source = main_activity.read_text()
if "import com.getcapacitor.BridgeActivity;" not in activity_source:
    raise SystemExit("MainActivity no importa BridgeActivity")
if "import android.os.Bundle;" not in activity_source:
    activity_source = activity_source.replace(
        "import com.getcapacitor.BridgeActivity;",
        "import com.getcapacitor.BridgeActivity;\nimport android.os.Bundle;",
        1,
    )
if "import android.graphics.Color;" not in activity_source:
    activity_source = activity_source.replace(
        "import com.getcapacitor.BridgeActivity;",
        "import com.getcapacitor.BridgeActivity;\nimport android.graphics.Color;",
        1,
    )
if "import com.elesfit.reto90.steps.StepCounterPlugin;" not in activity_source:
    activity_source = activity_source.replace(
        "import com.getcapacitor.BridgeActivity;",
        "import com.getcapacitor.BridgeActivity;\nimport com.elesfit.reto90.steps.StepCounterPlugin;",
        1,
    )
if "import com.elesfit.reto90.acceso.GoogleAccesoPlugin;" not in activity_source:
    activity_source = activity_source.replace(
        "import com.getcapacitor.BridgeActivity;",
        "import com.getcapacitor.BridgeActivity;\nimport com.elesfit.reto90.acceso.Bordes;\nimport com.elesfit.reto90.acceso.GoogleAccesoPlugin;",
        1,
    )

import re
if "registerPlugin(StepCounterPlugin.class)" not in activity_source:
    on_create = re.search(r"(public\s+void\s+onCreate\s*\(\s*Bundle\s+savedInstanceState\s*\)\s*\{)", activity_source)
    if on_create:
        insert_at = on_create.end()
        activity_source = activity_source[:insert_at] + "\n    registerPlugin(StepCounterPlugin.class);" + activity_source[insert_at:]
    else:
        class_open = re.search(r"(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)", activity_source)
        if not class_open:
            raise SystemExit("MainActivity no tiene la estructura BridgeActivity esperada")
        insert_at = class_open.end()
        activity_source = activity_source[:insert_at] + """
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(StepCounterPlugin.class);
        super.onCreate(savedInstanceState);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(Color.BLACK);
        }
    }
""" + activity_source[insert_at:]

if "registerPlugin(GoogleAccesoPlugin.class)" not in activity_source:
    activity_source = activity_source.replace(
        "registerPlugin(StepCounterPlugin.class);",
        "registerPlugin(StepCounterPlugin.class);\n        registerPlugin(GoogleAccesoPlugin.class);",
        1,
    )

if "registerPlugin(AvisosPlugin.class)" not in activity_source:
    activity_source = activity_source.replace(
        "import com.getcapacitor.BridgeActivity;",
        "import com.getcapacitor.BridgeActivity;\nimport com.elesfit.reto90.avisos.AvisosPlugin;",
        1,
    ).replace(
        "registerPlugin(StepCounterPlugin.class);",
        "registerPlugin(StepCounterPlugin.class);\n        registerPlugin(AvisosPlugin.class);",
        1,
    )

# Siempre después de super.onCreate: tocar la ventana antes deja fija la barra de título del sistema.
if "getDecorView().setBackgroundColor(Color.BLACK)" not in activity_source:
    activity_source = re.sub(
        r"(super\.onCreate\s*\(\s*savedInstanceState\s*\)\s*;)",
        r"\1\n        getWindow().getDecorView().setBackgroundColor(Color.BLACK);",
        activity_source,
        count=1,
    )

if "getWebView().setBackgroundColor(Color.BLACK)" not in activity_source:
    super_call = re.search(r"(super\.onCreate\s*\(\s*savedInstanceState\s*\)\s*;)", activity_source)
    if not super_call:
        raise SystemExit("No se encontró super.onCreate(savedInstanceState) en MainActivity")
    insert_at = super_call.end()
    activity_source = (
        activity_source[:insert_at]
        + "\n        if (getBridge() != null && getBridge().getWebView() != null) {"
        + "\n            getBridge().getWebView().setBackgroundColor(Color.BLACK);"
        + "\n        }"
        + activity_source[insert_at:]
    )

if "Bordes.aplicar(" not in activity_source:
    activity_source = activity_source.replace(
        "getBridge().getWebView().setBackgroundColor(Color.BLACK);",
        "getBridge().getWebView().setBackgroundColor(Color.BLACK);\n            Bordes.aplicar(this, getBridge().getWebView());",
        1,
    )
if activity_source.index("getDecorView()") < activity_source.index("super.onCreate"):
    raise SystemExit("La ventana no se puede tocar antes de super.onCreate: aparece la barra de título")
if "registerPlugin(GoogleAccesoPlugin.class)" not in activity_source or "Bordes.aplicar(" not in activity_source:
    raise SystemExit("MainActivity quedó sin el acceso con Google o sin los bordes")
if "registerPlugin(AvisosPlugin.class)" not in activity_source:
    raise SystemExit("AvisosPlugin no quedó registrado en MainActivity")
if "registerPlugin(StepCounterPlugin.class)" not in activity_source:
    raise SystemExit("StepCounterPlugin no quedó registrado en MainActivity")
if "getWebView().setBackgroundColor(Color.BLACK)" not in activity_source:
    raise SystemExit("El fondo negro del WebView no quedó aplicado en MainActivity")
main_activity.write_text(activity_source)
PY

# Ícono y pantalla de carga de Android: EF blanco sobre rojo y carga con el EF sobre negro #000000 sin destello blanco
python3 -c "import PIL" 2>/dev/null || python3 -m pip install --quiet pillow
python3 scripts/android-icons.py
python3 scripts/android-splash.py
python3 scripts/android-avisos.py

npx cap sync android

test -f android/app/src/main/res/drawable/splash.png || {
  echo "No se generó drawable/splash.png" >&2
  exit 1
}
test -f android/app/src/main/res/values-v31/styles.xml || {
  echo "No se generó values-v31/styles.xml" >&2
  exit 1
}

capacitor_config="android/app/src/main/assets/capacitor.config.json"
if [ ! -f "$capacitor_config" ]; then
  echo "No se generó capacitor.config.json" >&2
  exit 1
fi
grep -Fq '"backgroundColor"' "$capacitor_config" || {
  echo "capacitor.config.json no fijó backgroundColor en negro" >&2
  exit 1
}
if [ "${ELESFIT_ANDROID_DEMO:-}" = "1" ]; then
  # App de prueba: no debe apuntar a ninguna URL remota.
  if grep -Fq '"url"' "$capacitor_config"; then
    echo "La app de prueba no debe cargar una URL remota" >&2
    exit 1
  fi
  grep -Eq '"appId"[[:space:]]*:[[:space:]]*"com\.elesfit\.reto90\.prueba"' "$capacitor_config" || {
    echo "La app de prueba debe usar com.elesfit.reto90.prueba" >&2
    exit 1
  }
  test -f android/app/src/main/assets/public/mapa/prototipos/mapa-sprites/sprites.json || {
    echo "La app de prueba no incluye los sprites del mapa" >&2
    exit 1
  }
elif [ "${ELESFIT_ANDROID_STAGING:-}" = "1" ]; then
  grep -Fq "https://elesfit.com.ar/Reto90-staging/mapa/" "$capacitor_config" || {
    echo "El APK de staging no apunta a la ruta web aislada" >&2
    exit 1
  }
  grep -Eq "applicationId[[:space:]]+[\"']com\\.elesfit\\.reto90\\.staging[\"']" android/app/build.gradle || {
    echo "El APK de staging debe tener un applicationId independiente" >&2
    exit 1
  }
  grep -Eq '"appId"[[:space:]]*:[[:space:]]*"com\.elesfit\.reto90\.staging"' "$capacitor_config" || {
    echo "La configuración Capacitor no usa el identificador de staging" >&2
    exit 1
  }
else
  grep -Fq "https://elesfit.com.ar/Reto90/mapa/" "$capacitor_config" || {
    echo "La URL web de producción no coincide con la configuración esperada" >&2
    exit 1
  }
fi
