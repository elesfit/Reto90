#!/usr/bin/env bash
set -euo pipefail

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
cp -R plugin/android/com/elesfit/reto90/steps android/app/src/main/java/com/elesfit/reto90/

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
if "import com.elesfit.reto90.steps.StepCounterPlugin;" not in activity_source:
    activity_source = activity_source.replace(
        "import com.getcapacitor.BridgeActivity;",
        "import com.getcapacitor.BridgeActivity;\nimport com.elesfit.reto90.steps.StepCounterPlugin;",
        1,
    )

if "registerPlugin(StepCounterPlugin.class)" not in activity_source:
    import re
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
    }
""" + activity_source[insert_at:]

if "registerPlugin(StepCounterPlugin.class)" not in activity_source:
    raise SystemExit("StepCounterPlugin no quedó registrado en MainActivity")
main_activity.write_text(activity_source)
PY

# Ícono de la app: el 90 con el EF integrado (no el ícono por defecto)
python3 -c "import PIL" 2>/dev/null || python3 -m pip install --quiet pillow
python3 scripts/android-icons.py

npx cap sync android

capacitor_config="android/app/src/main/assets/capacitor.config.json"
if [ ! -f "$capacitor_config" ]; then
  echo "No se generó capacitor.config.json" >&2
  exit 1
fi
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
