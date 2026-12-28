#!/usr/bin/env bash
# Arma native/www para la app de prueba: la app completa sin login ni servidor,
# con el mapa nuevo en «Mi recorrido». Los archivos originales no se modifican:
# solo se ajusta la copia que va dentro del APK.
set -euo pipefail
cd "$(dirname "$0")/.."
repo=..
rm -rf www && mkdir -p www/mapa/prototipos
cp -R "$repo/assets" www/assets
# App: todo mapa/ menos lo que no se usa en el teléfono
(cd "$repo/mapa" && tar cf - --exclude=./prototipos --exclude=./tests --exclude=./admin --exclude=./design-lab \
  --exclude='*.md' --exclude=./package.json --exclude=./sw.js .) | (cd www/mapa && tar xf -)
cp "$repo/mapa/prototipos/recorrido-sprites.html" www/mapa/prototipos/
mkdir -p www/mapa/prototipos/mapa-sprites
find "$repo/mapa/prototipos/mapa-sprites" -maxdepth 1 -type f \( -name '*.webp' -o -name 'sprites.json' \) -exec cp {} www/mapa/prototipos/mapa-sprites/ \;
cp prueba/prueba-entry.js www/mapa/
python3 - <<'PY'
from pathlib import Path
idx = Path("www/mapa/index.html"); s = idx.read_text(encoding="utf-8")
old = '<script type="module" src="auth-entry.js"></script>'
assert s.count(old) == 1, "no se encontró auth-entry.js en index.html"
s = s.replace(old, '<script type="module" src="prueba-entry.js"></script>')
s = s.replace("</style>", "#prueba-mapa{display:block;width:100%;border:0;height:900px;margin:8px 0 0;background:transparent}"
              "body.prueba #v-mapa .pcard,body.prueba #v-mapa .sh,body.prueba #v-mapa #path{display:none!important}</style>", 1)
idx.write_text(s, encoding="utf-8")
app = Path("www/mapa/legacy-app.js"); a = app.read_text(encoding="utf-8")
old = 'inicio:"2027-02-01"}'
assert a.count(old) == 1, "no se encontró la fecha de inicio de ene27"
a = a.replace(old, 'inicio:(globalThis.E90_PRUEBA_INICIO||"2027-02-01")}')
# La app de prueba muestra el piloto de técnica (fotogramas y demostraciones en revisión).
pil = 'const TECHNIQUE_PILOT = ["elesfit-90-staging", "elesfit-preview"].includes(firebaseProjectId);'
assert a.count(pil) == 1, "no se encontró TECHNIQUE_PILOT"
app.write_text(a.replace(pil, "const TECHNIQUE_PILOT = true;"), encoding="utf-8")
Path("www/index.html").write_text('<!doctype html><html style="background:#000"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  '<title>ELESFIT</title><body style="background:#000"><script>location.replace("mapa/index.html")</script></body></html>', encoding="utf-8")
PY
grep -q 'prueba-entry.js' www/mapa/index.html
test -f www/mapa/prototipos/mapa-sprites/sprites.json
echo "www listo: $(du -sh www | cut -f1), $(find www -type f | wc -l) archivos"
