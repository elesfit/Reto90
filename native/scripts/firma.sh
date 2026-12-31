#!/usr/bin/env bash
# Firma fija de la app Android. La contraseña llega solo por la variable ELESFIT_ANDROID_CLAVE
# (secreto de GitHub Actions) y nunca se imprime ni se pasa como argumento.
#   firma.sh crear   DIR          crea la clave y la deja cifrada en DIR, con su certificado público y su huella
#   firma.sh firmar  DIR APK OUT  descifra, firma y comprueba que la firma sea la de la huella guardada
set -euo pipefail
umask 077
: "${ELESFIT_ANDROID_CLAVE:?Falta el secreto ELESFIT_ANDROID_CLAVE}"
if [ "$(printf %s "$ELESFIT_ANDROID_CLAVE" | wc -m)" -lt 24 ]; then echo "La contraseña tiene que tener 24 caracteres o más" >&2; exit 1; fi
# keytool solo acepta letras sin acentos ni ñ. El archivo interno usa la huella de la frase; el cifrado de afuera, la frase tal cual.
CLAVE_INTERNA="$(printf %s "$ELESFIT_ANDROID_CLAVE" | openssl dgst -sha256 -r | cut -d' ' -f1)"; export CLAVE_INTERNA
tmp="$(mktemp -d)"; trap 'rm -rf -- "$tmp"' EXIT
cifrar=(-aes-256-cbc -pbkdf2 -iter 1000000 -md sha256 -salt -pass env:ELESFIT_ANDROID_CLAVE)
huella() { openssl x509 -in "$1" -noout -fingerprint -sha256 | cut -d= -f2 | tr -d : | tr 'A-F' 'a-f'; }

case "${1:-}" in
  crear)
    dir="$2"
    # Con otra clave, Android no deja actualizar las apps ya instaladas: nunca se reemplaza.
    if [ -e "$dir/clave.enc" ]; then echo "Ya existe una clave; no se reemplaza" >&2; exit 1; fi
    mkdir -p "$dir"
    keytool -genkeypair -storetype PKCS12 -keystore "$tmp/k" -alias elesfit -keyalg RSA -keysize 4096 -sigalg SHA256withRSA \
      -validity 12000 -dname "CN=ELESFIT" -storepass:env CLAVE_INTERNA 2>/dev/null
    keytool -exportcert -rfc -keystore "$tmp/k" -alias elesfit -storepass:env CLAVE_INTERNA 2>/dev/null > "$dir/certificado.txt"
    openssl enc -e "${cifrar[@]}" -in "$tmp/k" | base64 -w 76 > "$dir/clave.enc"
    huella "$dir/certificado.txt" > "$dir/huella.txt"
    # Comprobación: lo guardado se puede volver a abrir.
    base64 -d "$dir/clave.enc" | openssl enc -d "${cifrar[@]}" | cmp - "$tmp/k"
    chmod 644 "$dir"/*
    echo "Clave creada. Huella: $(cat "$dir/huella.txt")" ;;
  firmar)
    dir="$2"
    base64 -d "$dir/clave.enc" | openssl enc -d "${cifrar[@]}" > "$tmp/k" || { echo "La contraseña no abre la clave guardada" >&2; exit 1; }
    signer="${APKSIGNER:-$(ls -d "${ANDROID_HOME:?}"/build-tools/*/apksigner | sort -V | tail -1)}"
    "$signer" sign --ks "$tmp/k" --ks-type PKCS12 --ks-key-alias elesfit --ks-pass env:CLAVE_INTERNA --out "$4" "$3"
    got="$("$signer" verify --print-certs "$4" | grep -i 'certificate SHA-256' | head -1 | awk '{print $NF}')"
    if [ "$got" != "$(cat "$dir/huella.txt")" ]; then echo "La firma no coincide con la huella guardada" >&2; exit 1; fi
    echo "Firmado con la clave de ELESFIT ($got)" ;;
  *) echo "Uso: firma.sh crear DIR | firmar DIR APK SALIDA" >&2; exit 2 ;;
esac
