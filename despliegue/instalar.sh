#!/bin/bash
# Instala o actualiza la demostración de la perfumería en ferseg.cloud/perfumeria
# Uso, como root y con los tres .tar.gz en la misma carpeta:  bash instalar.sh
# Los .tar.gz se generan con empaquetar.sh. No toca las otras aplicaciones del servidor.
# La API usa la base edu_demo, que vacía y vuelve a llenar al arrancar y cada 6 horas.
# Si algo falla, vuelve sola a la versión anterior.
set -euo pipefail
cd "$(dirname "$0")"

BASE=edu_demo
ENV=/etc/perfumeria-api.env
API=/opt/perfumeria-api            # fuera de /var/www: nginx no puede publicarla
APP=/var/www/perfumeria
FOTOS=/var/lib/perfumeria-fotos    # fuera de lo que se reemplaza: una actualización no las toca
SERVICIO=perfumeria-api
UNIDAD=/etc/systemd/system/$SERVICIO.service
LIMITE=/etc/nginx/conf.d/perfumeria-limite.conf
CABECERAS=/etc/nginx/snippets/perfumeria-cabeceras.conf
CONF=$(readlink -f /etc/nginx/sites-enabled/ferseg.conf)
R=/root/respaldo-perfumeria/$(date +%Y%m%d-%H%M%S)

[ "$(id -u)" = 0 ] || { echo "Ejecútelo como root"; exit 1; }
# Si otra instalación se cortó de golpe (un apagón), lo bueno es lo que había apartado
for d in $API $APP; do if [ -d $d.anterior ]; then rm -rf $d; mv $d.anterior $d; fi; done
for f in perfumeria-api.tar.gz perfumeria-app.tar.gz perfumeria-fotos.tar.gz nginx-perfumeria.py perfumeria-cabeceras.conf esquema.sql migracion.sql "$CONF" $APP/index.html; do
  [ -f "$f" ] || { echo "Falta $f"; exit 1; }
done

codigo() { curl -s -m 15 -o /dev/null -w '%{http_code}' "https://ferseg.cloud$1" || true; }
api_lista() {
  for i in $(seq 60); do
    curl -fs -m 5 http://127.0.0.1:5001/api/Demo | grep '"activo":true' > /dev/null && return 0   # sin el 0, al recuperar devolvería el error que la causó
    sleep 1
  done
  return 1
}

# Se ejecuta al salir, también con Ctrl+C o si se corta la conexión
recuperar() {
  local salida=$?
  trap '' HUP INT TERM; set +e
  rm -rf $API.nueva $APP.nueva
  [ -n "$CAMBIOS" ] || { echo "No se instaló nada: la tienda sigue como estaba."; exit $salida; }
  echo; echo "La actualización falló. Se vuelve a la versión anterior:"
  systemctl stop $SERVICIO 2>/dev/null
  if [ -d $APP.anterior ]; then rm -rf $APP; mv $APP.anterior $APP; echo "   página"; fi
  if [ "$CAMBIOS" = nginx ]; then
    cp "$R/ferseg.conf" "$CONF"
    if [ -f "$R/perfumeria-limite.conf" ]; then cp "$R/perfumeria-limite.conf" $LIMITE; else rm -f $LIMITE; fi
    if [ -f "$R/perfumeria-cabeceras.conf" ]; then cp "$R/perfumeria-cabeceras.conf" $CABECERAS; else rm -f $CABECERAS; fi
    nginx -t 2>/dev/null && systemctl reload nginx && echo "   nginx"
  fi
  if [ -z "$ANTERIOR" ]; then
    systemctl disable -q --now $SERVICIO 2>/dev/null
    echo "No había una API anterior de este instalador: el servicio quedó apagado. Lo que había está en $R"
    exit 1
  fi
  if [ -d $API.anterior ]; then rm -rf $API; mv $API.anterior $API; fi
  cp "$R/$SERVICIO.service" $UNIDAD; systemctl daemon-reload
  mysql < "$R/tablas.sql" && echo "   tablas"
  systemctl enable -q $SERVICIO; systemctl start $SERVICIO
  if api_lista; then
    echo "   API"
    echo "La versión anterior funciona de nuevo. Nada de la nueva quedó instalado."
  else
    echo "La API anterior tampoco responde. Revísela con: journalctl -u $SERVICIO -n 50   Respaldo: $R"
  fi
  exit 1
}

echo "1. Respaldo en $R"
mkdir -p "$R"; chmod 700 /root/respaldo-perfumeria "$R"
cp "$CONF" "$R/ferseg.conf"
if [ -f $LIMITE ]; then cp $LIMITE "$R/"; fi
if [ -f $CABECERAS ]; then cp $CABECERAS "$R/"; fi
if [ -f $UNIDAD ]; then cp $UNIDAD "$R/"; fi
ANTERIOR=
if [ -d $API ] && [ -f $UNIDAD ] && grep -qs "database=$BASE;" $ENV; then
  ANTERIOR=1
  # Solo las tablas: los datos los vuelve a llenar la API
  mysqldump --no-data --databases --add-drop-database $BASE > "$R/tablas.sql"
fi
# La configuración de nginx se prueba primero en una copia: si no es la esperada, no se toca nada
cp "$CONF" "$R/prueba.conf"; python3 nginx-perfumeria.py "$R/prueba.conf"; rm "$R/prueba.conf"
# Las otras páginas del servidor deben seguir respondiendo igual que ahora
OTRAS="$(codigo /) $(codigo /pos/)"

CAMBIOS=
trap recuperar EXIT
trap 'exit 1' HUP INT TERM

echo "2. Archivos nuevos"
# Se preparan antes de detener nada: un archivo dañado o un disco lleno no apagan la tienda
rm -rf $API.nueva $APP.nueva; mkdir -p $API.nueva $APP.nueva
tar xzf perfumeria-api.tar.gz -C $API.nueva --no-same-owner
chown -R root:root $API.nueva; chmod -R u=rwX,go=rX $API.nueva; chmod 755 $API.nueva/WS-EDU
tar xzf perfumeria-app.tar.gz -C $APP.nueva --no-same-owner
chown -R root:root $APP.nueva; chmod -R u=rwX,go=rX $APP.nueva
[ -f $APP.nueva/index.html ] || { echo "A perfumeria-app.tar.gz le falta index.html"; exit 1; }
CAMBIOS=1

echo "3. Servicio anterior"
# Puede tener otro nombre: se busca por la carpeta desde donde corre
for u in $(grep -ls "$APP/perfumeria-api" /etc/systemd/system/*.service || true); do
  echo "   Se retira $(basename "$u")"
  systemctl disable --now "$(basename "$u")" 2>/dev/null || true
  mv "$u" "$R/"
done
systemctl daemon-reload
systemctl stop $SERVICIO 2>/dev/null || true
if ss -ltn | grep -q ':5001 '; then echo "El puerto 5001 sigue ocupado por otro programa"; exit 1; fi

echo "4. Base de la demostración y claves"
mysql -e "CREATE DATABASE IF NOT EXISTS $BASE CHARACTER SET utf8mb4"
tablas() { mysql -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$BASE' ${1:-}"; }
# esquema.sql BORRA las tablas antes de crearlas: solo se carga en una base de demostración vacía
if [ "$(tablas "AND table_name = 'cliente'")" = 0 ]; then
  [ "$(tablas)" = 0 ] || { echo "$BASE tiene tablas pero le falta cliente: revísela antes de seguir"; exit 1; }
  mysql $BASE < esquema.sql
fi
mysql $BASE < migracion.sql

# Sin .env, o con uno de una instalación anterior que apunta a edu: se rehace con otra contraseña
if ! grep -qs "database=$BASE;" $ENV; then
  if [ -f $ENV ]; then cp $ENV "$R/"; fi
  CLAVE=$(openssl rand -hex 24)
  mysql -e "CREATE USER IF NOT EXISTS 'perfumeria'@'localhost'"
  # La contraseña anterior deja de servir en todas las variantes del usuario
  mysql -N -e "SELECT host FROM mysql.user WHERE user = 'perfumeria'" | while read -r h; do
    mysql -N -e "SHOW GRANTS FOR 'perfumeria'@'$h'" | sed 's/IDENTIFIED.*//' >> "$R/permisos.txt"
    mysql <<SQL
ALTER USER 'perfumeria'@'$h' IDENTIFIED BY '$CLAVE';
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'perfumeria'@'$h';
GRANT SELECT, INSERT, UPDATE, DELETE ON $BASE.* TO 'perfumeria'@'$h';
SQL
  done
  (umask 077; cat > $ENV <<TXT
ASPNETCORE_ENVIRONMENT=Production
ASPNETCORE_URLS=http://127.0.0.1:5001
DOTNET_gcServer=0
Cookie__Ruta=/perfumeria-api
DataProtection__Ruta=/var/lib/perfumeria-api
ConnectionStrings__MySqlConnection="server=localhost;port=3306;database=$BASE;user=perfumeria;password=$CLAVE"
TXT
  )
fi

echo "5. Fotos"
# En la demostración la API no sube ni borra fotos: la carpeta es de root y nginx solo la lee
mkdir -p $FOTOS
# Solo entran las fotos iniciales que falten: las que ya existen no se pisan
tar xzf perfumeria-fotos.tar.gz -C $FOTOS --skip-old-files --no-same-owner
chown -R root:root $FOTOS
chmod u=rwx,go=rx,g-s $FOTOS
find $FOTOS -maxdepth 1 -type f -exec chmod 644 {} +

echo "6. API"
# La anterior queda al lado hasta el final: volver es solo cambiarle el nombre
if [ -d $API ]; then mv $API $API.anterior; fi
mv $API.nueva $API
cat > $UNIDAD <<'TXT'
[Unit]
Description=API de la perfumería (demostración)
After=network.target mysql.service

[Service]
WorkingDirectory=/opt/perfumeria-api
ExecStart=/opt/perfumeria-api/WS-EDU
EnvironmentFile=/etc/perfumeria-api.env
# Aquí y no en el .env: así una actualización también lo recibe
Environment=Demo__Activo=true
Restart=always
RestartSec=5
# Usuario temporal sin privilegios, en lugar de root
DynamicUser=yes
# /var/lib/perfumeria-api: llaves de las sesiones
StateDirectory=perfumeria-api
StateDirectoryMode=0700
ProtectHome=yes
PrivateDevices=yes

[Install]
WantedBy=multi-user.target
TXT
systemctl daemon-reload

systemctl enable -q $SERVICIO
systemctl start $SERVICIO
if ! api_lista; then
  echo "La API nueva no arrancó. Últimos mensajes:"
  # Sin el rastro del código (líneas "at …"), que tapa la causa
  journalctl -u $SERVICIO -n 200 --no-pager -o cat | grep -vE '^\s*(at |---)' | tail -15 || true
  exit 1
fi
echo "   La API responde"

echo "7. Página"
mv $APP $APP.anterior
mv $APP.nueva $APP

echo "8. nginx"
CAMBIOS=nginx
# Los archivos con huella en el nombre nunca cambian; el index y lo demás se revalida,
# así una versión nueva se ve de inmediato
cat > $LIMITE <<'TXT'
limit_req_zone $binary_remote_addr zone=perfumeria:10m rate=10r/s;
map $uri $perfumeria_cache {
    default "no-cache";
    "~^/perfumeria/[^/]+-[0-9A-Z]{8}\.(js|css)$" "public, max-age=31536000, immutable";
}
TXT
mkdir -p /etc/nginx/snippets
cp perfumeria-cabeceras.conf $CABECERAS
python3 nginx-perfumeria.py "$CONF"
nginx -t
systemctl reload nginx

echo "9. Comprobación"
MAL=
revisar() { # dirección y código esperado. Se insiste un poco: nginx acaba de recargar
  local visto
  for i in 1 2 3 4 5; do sleep 1; visto=$(codigo "$1"); if [ "$visto" = "$2" ]; then break; fi; done
  echo "   $visto $1   (debe ser $2${3:-})"
  if [ "$visto" != "$2" ]; then MAL=1; fi
}
revisar / "${OTRAS% *}" ", como antes"
revisar /pos/ "${OTRAS#* }" ", como antes"
for u in /perfumeria/ /perfumeria-api/api/Perfume /perfumeria-api/api/Demo /perfumeria-fotos/yara-frasco.webp; do revisar $u 200; done
revisar /perfumeria-api/api/Cliente 401
if curl -s -m 15 -o /dev/null -D - https://ferseg.cloud/perfumeria/ | grep -i '^content-security-policy:' > /dev/null; then
  echo "   presente: cabecera content-security-policy en /perfumeria/"
else
  echo "   falta: cabecera content-security-policy en /perfumeria/"; MAL=1
fi
[ -z "$MAL" ] || exit 1

trap - EXIT; trap '' HUP INT TERM
if [ -d $API.anterior ]; then mv $API.anterior "$R/api"; fi
mv $APP.anterior "$R/app"
echo "Listo. Es una demostración: los datos se reinician cada 6 horas."
echo "Versión anterior, por si hay que volver: $R"
echo "Bórrela cuando todo esté comprobado."
