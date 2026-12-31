#!/bin/bash
# Genera perfumeria-api.tar.gz, perfumeria-app.tar.gz y perfumeria-fotos.tar.gz para instalar.sh
# Uso, en Git Bash o Linux:  bash despliegue/empaquetar.sh <carpeta de salida>
set -euo pipefail
[ $# = 1 ] || { echo "Falta la carpeta de salida"; exit 1; }
RAIZ=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$1"; SALIDA=$(cd "$1" && pwd)
TMP=$(mktemp -d "$SALIDA/tmp.XXXX"); trap 'rm -rf "$TMP"' EXIT

# Autocontenida: el servidor no necesita tener .NET 10
cd "$RAIZ/shop_api/WS-EDU"
dotnet publish -c Release -r linux-x64 --self-contained true -o "$TMP/api"
rm -f "$TMP/api/appsettings.Development.json"

cd "$RAIZ/shopapp"
[ -d node_modules ] || npm ci
# Git Bash convertiría /perfumeria/ en una ruta de Windows
MSYS_NO_PATHCONV=1 npx ng build --configuration production --base-href /perfumeria/

tar czf "$SALIDA/perfumeria-api.tar.gz" -C "$TMP/api" .
tar czf "$SALIDA/perfumeria-app.tar.gz" -C "$RAIZ/shopapp/dist/shop-app" .
# Sin la entrada de la carpeta: al extraer no cambia los permisos de la del servidor
(cd "$RAIZ/despliegue/fotos" && tar czf "$SALIDA/perfumeria-fotos.tar.gz" *.webp)
cp "$RAIZ/despliegue/"{instalar.sh,nginx-perfumeria.py,perfumeria-cabeceras.conf,migracion.sql} "$SALIDA/"
# Tablas de la base de la demostración; instalar.sh solo lo carga si está vacía
cp "$RAIZ/edu-final.sql" "$SALIDA/esquema.sql"
ls -lh "$SALIDA"
