#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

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

mkdir -p android/app/src/main/java
cp -R plugin/android/com android/app/src/main/java/

python3 - <<'PY'
from pathlib import Path
import re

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
        source = re.sub(r"(<application\\b)", tag + r"\\n    \\1", source, count=1)

service = ('<service android:name="com.elesfit.reto90.steps.StepCounterService" '
           'android:exported="false" android:foregroundServiceType="health" />')
if "com.elesfit.reto90.steps.StepCounterService" not in source:
    source = source.replace("</application>", "    " + service + "\\n</application>")

manifest.write_text(source)
PY

npx cap sync android
