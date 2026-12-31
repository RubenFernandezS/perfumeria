#!/bin/bash
# Instala o actualiza la perfumería en ferseg.cloud/perfumeria
# Uso, como root y con los tres .tar.gz en la misma carpeta:  bash instalar.sh
# Los .tar.gz se generan con empaquetar.sh. No toca las otras aplicaciones del servidor.
set -euo pipefail
cd "$(dirname "$0")"

ENV=/etc/perfumeria-api.env
API=/opt/perfumeria-api            # fuera de /var/www: nginx no puede publicarla
APP=/var/www/perfumeria
FOTOS=/var/lib/perfumeria-fotos    # fuera de lo que se reemplaza: una actualización no las toca
SERVICIO=perfumeria-api
UNIDAD=/etc/systemd/system/$SERVICIO.service
LIMITE=/etc/nginx/conf.d/perfumeria-limite.conf
CONF=$(readlink -f /etc/nginx/sites-enabled/ferseg.conf)
R=/root/respaldo-perfumeria/$(date +%Y%m%d-%H%M%S)

[ "$(id -u)" = 0 ] || { echo "Ejecútelo como root"; exit 1; }
for f in perfumeria-api.tar.gz perfumeria-app.tar.gz perfumeria-fotos.tar.gz nginx-perfumeria.py migracion.sql "$CONF" $APP/index.html; do
  [ -f "$f" ] || { echo "Falta $f"; exit 1; }
done

echo "1. Respaldo en $R"
mkdir -p "$R"; chmod 700 /root/respaldo-perfumeria "$R"
cp "$CONF" "$R/ferseg.conf"
if [ -f $LIMITE ]; then cp $LIMITE "$R/"; fi
mysqldump --single-transaction edu > "$R/edu.sql"
# La configuración de nginx se prueba primero en una copia: si no es la esperada, no se toca nada
cp "$CONF" "$R/prueba.conf"; python3 nginx-perfumeria.py "$R/prueba.conf"; rm "$R/prueba.conf"

echo "2. Servicio anterior"
# Puede tener otro nombre: se busca por la carpeta desde donde corre
for u in $(grep -ls "$APP/perfumeria-api" /etc/systemd/system/*.service || true); do
  echo "   Se retira $(basename "$u")"
  systemctl disable --now "$(basename "$u")" 2>/dev/null || true
  mv "$u" "$R/"
done
if [ -f $UNIDAD ]; then cp $UNIDAD "$R/"; fi
systemctl daemon-reload
systemctl stop $SERVICIO 2>/dev/null || true
if ss -ltn | grep -q ':5001 '; then echo "El puerto 5001 sigue ocupado por otro programa"; exit 1; fi

echo "3. Base de datos y claves"
mysql edu < migracion.sql
if [ ! -f $ENV ]; then
  CLAVE=$(openssl rand -hex 24)
  mysql -e "CREATE USER IF NOT EXISTS 'perfumeria'@'localhost'"
  # La contraseña anterior deja de servir en todas las variantes del usuario
  mysql -N -e "SELECT host FROM mysql.user WHERE user = 'perfumeria'" | while read -r h; do
    mysql -N -e "SHOW GRANTS FOR 'perfumeria'@'$h'" | sed 's/IDENTIFIED.*//' >> "$R/permisos.txt"
    mysql <<SQL
ALTER USER 'perfumeria'@'$h' IDENTIFIED BY '$CLAVE';
REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'perfumeria'@'$h';
GRANT SELECT, INSERT, UPDATE, DELETE ON edu.* TO 'perfumeria'@'$h';
SQL
  done
  (umask 077; cat > $ENV <<TXT
ASPNETCORE_ENVIRONMENT=Production
ASPNETCORE_URLS=http://127.0.0.1:5001
DOTNET_gcServer=0
Cookie__Ruta=/perfumeria-api
DataProtection__Ruta=/var/lib/perfumeria-api
ConnectionStrings__MySqlConnection="server=localhost;port=3306;database=edu;user=perfumeria;password=$CLAVE"
TXT
  )
fi

echo "4. Fotos"
# La API escribe por el grupo; nginx solo lee. El grupo se hereda a los archivos nuevos (2775)
getent group perfumeria-fotos >/dev/null || groupadd --system perfumeria-fotos
mkdir -p $FOTOS
chown root:perfumeria-fotos $FOTOS; chmod 2775 $FOTOS
# Solo entran las fotos iniciales que falten: las que ya existen no se pisan
tar xzf perfumeria-fotos.tar.gz -C $FOTOS --skip-old-files --no-same-owner
find $FOTOS -maxdepth 1 -type f -exec chmod 644 {} +

echo "5. API"
rm -rf $API.nueva; mkdir -p $API.nueva
tar xzf perfumeria-api.tar.gz -C $API.nueva --no-same-owner
chown -R root:root $API.nueva; chmod -R u=rwX,go=rX $API.nueva; chmod 755 $API.nueva/WS-EDU
if [ -d $API ]; then mv $API "$R/api"; fi
mv $API.nueva $API
cat > $UNIDAD <<'TXT'
[Unit]
Description=API de la perfumería
After=network.target mysql.service

[Service]
WorkingDirectory=/opt/perfumeria-api
ExecStart=/opt/perfumeria-api/WS-EDU
EnvironmentFile=/etc/perfumeria-api.env
# Aquí y no en el .env: así una actualización también las recibe
Environment=Fotos__Carpeta=/var/lib/perfumeria-fotos
Environment=Fotos__Ruta=/perfumeria-fotos/
Restart=always
RestartSec=5
# Usuario temporal sin privilegios, en lugar de root
DynamicUser=yes
# /var/lib/perfumeria-api: llaves de las sesiones
StateDirectory=perfumeria-api
StateDirectoryMode=0700
# Fotos subidas: el usuario temporal escribe por el grupo, y nginx puede leer lo que crea
SupplementaryGroups=perfumeria-fotos
ReadWritePaths=/var/lib/perfumeria-fotos
UMask=0022
ProtectHome=yes
PrivateDevices=yes

[Install]
WantedBy=multi-user.target
TXT
systemctl daemon-reload

if [ "$(mysql -N edu -e "SELECT COUNT(*) FROM cliente WHERE rol = 'admin' AND contrasenia <> ''")" = 0 ]; then
  echo "   Falta la cuenta administradora. Debe ser el correo de un cliente que ya exista."
  read -rp "   Correo: " CORREO
  read -rsp "   Contraseña nueva (8 caracteres o más; no se ve al escribir): " ADMIN; echo
  (set -a; . $ENV; set +a; cd $API; printf '%s\n' "$ADMIN" | ./WS-EDU clave-admin "$CORREO") ||
    echo "   Quedó sin administrador. Vuelva a ejecutar este script para intentarlo de nuevo."
  unset ADMIN
fi

systemctl enable -q $SERVICIO
systemctl start $SERVICIO
LISTA=
for i in $(seq 60); do
  curl -fs http://127.0.0.1:5001/api/Perfume/Catalogo/Marcas >/dev/null && { LISTA=1; break; }
  sleep 1
done
if [ -z "$LISTA" ]; then
  systemctl disable -q --now $SERVICIO
  echo "La API no arrancó y quedó apagada. La página y nginx siguen como estaban. Últimos mensajes:"
  journalctl -u $SERVICIO -n 25 --no-pager
  exit 1
fi
echo "   La API responde"

echo "6. Página"
rm -rf $APP.nueva; mkdir -p $APP.nueva
tar xzf perfumeria-app.tar.gz -C $APP.nueva --no-same-owner
chown -R root:root $APP.nueva; chmod -R u=rwX,go=rX $APP.nueva
mv $APP "$R/app"   # incluye la API vieja, que estaba dentro
mv $APP.nueva $APP

echo "7. nginx"
echo 'limit_req_zone $binary_remote_addr zone=perfumeria:10m rate=10r/s;' > $LIMITE
if python3 nginx-perfumeria.py "$CONF" && nginx -t; then
  systemctl reload nginx
else
  cp "$R/ferseg.conf" "$CONF"
  if [ -f "$R/perfumeria-limite.conf" ]; then cp "$R/perfumeria-limite.conf" $LIMITE; else rm -f $LIMITE; fi
  echo "nginx rechazó el cambio: se dejó la configuración anterior"
  exit 1
fi
sleep 1

echo "8. Comprobación"
for u in / /pos/ /perfumeria/ /perfumeria-api/api/Perfume /perfumeria-fotos/yara.webp; do
  echo "   $(curl -s -m 15 -o /dev/null -w '%{http_code}' https://ferseg.cloud$u) $u   (debe ser 200)"
done
echo "   $(curl -s -m 15 -o /dev/null -w '%{http_code}' https://ferseg.cloud/perfumeria-api/api/Cliente) /perfumeria-api/api/Cliente   (debe ser 401)"
echo "Listo. Respaldo: $R"
echo "El respaldo contiene las contraseñas viejas y datos de clientes: bórrelo cuando todo esté comprobado."
