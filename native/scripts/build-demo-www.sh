#!/usr/bin/env bash
# Arma native/www para la app de prueba: el mapa del recorrido en modo real, sin login ni servidor.
set -euo pipefail
cd "$(dirname "$0")/.."
src=../mapa/prototipos
rm -rf www && mkdir -p www/mapa-sprites
python3 - "$src/recorrido-sprites.html" www/index.html <<'PY'
import sys
s = open(sys.argv[1], encoding="utf-8").read()
assert s.count("<script>") == 1, "se esperaba un solo <script>"
s = s.replace("<script>", '<script>window.E90_MODO="real";</script>\n<script>', 1)
open(sys.argv[2], "w", encoding="utf-8").write(s)
PY
find "$src/mapa-sprites" -maxdepth 1 -type f \( -name '*.webp' -o -name 'sprites.json' \) -exec cp {} www/mapa-sprites/ \;
test -f www/mapa-sprites/sprites.json
echo "www listo: $(ls www/mapa-sprites | wc -l) archivos de sprites"
