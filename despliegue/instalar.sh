#!/bin/bash
# Instala o actualiza la demostración de la perfumería en ferseg.cloud/perfumeria
# Uso, como root y con los tres .tar.gz en la misma carpeta:  bash instalar.sh
# Los .tar.gz se generan con empaquetar.sh. No toca las otras aplicaciones del servidor.
# La API usa la base edu_demo, que vacía y vuelve a llenar al arrancar y cada 6 horas.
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
for f in perfumeria-api.tar.gz perfumeria-app.tar.gz perfumeria-fotos.tar.gz nginx-perfumeria.py perfumeria-cabeceras.conf esquema.sql migracion.sql "$CONF" $APP/index.html; do
  [ -f "$f" ] || { echo "Falta $f"; exit 1; }
done

echo "1. Respaldo en $R"
mkdir -p "$R"; chmod 700 /root/respaldo-perfumeria "$R"
cp "$CONF" "$R/ferseg.conf"
if [ -f $LIMITE ]; then cp $LIMITE "$R/"; fi
if [ -f $CABECERAS ]; then cp $CABECERAS "$R/"; fi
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

echo "3. Base de la demostración y claves"
# La base edu, con los datos anteriores, ya no se modifica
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

echo "4. Fotos"
# En la demostración la API no sube ni borra fotos: la carpeta es de root y nginx solo la lee
mkdir -p $FOTOS
# Solo entran las fotos iniciales que falten: las que ya existen no se pisan
tar xzf perfumeria-fotos.tar.gz -C $FOTOS --skip-old-files --no-same-owner
chown -R root:root $FOTOS
chmod u=rwx,go=rx,g-s $FOTOS
find $FOTOS -maxdepth 1 -type f -exec chmod 644 {} +

echo "5. API"
rm -rf $API.nueva; mkdir -p $API.nueva
tar xzf perfumeria-api.tar.gz -C $API.nueva --no-same-owner
chown -R root:root $API.nueva; chmod -R u=rwX,go=rX $API.nueva; chmod 755 $API.nueva/WS-EDU
if [ -d $API ]; then mv $API "$R/api"; fi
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
LISTA=
for i in $(seq 60); do
  curl -fs http://127.0.0.1:5001/api/Demo | grep -q '"activo":true' && { LISTA=1; break; }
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
# Los archivos con huella en el nombre nunca cambian; el index y lo demás se revalida,
# así una versión nueva se ve de inmediato
cat > $LIMITE <<'TXT'
limit_req_zone $binary_remote_addr zone=perfumeria:10m rate=10r/s;
map $uri $perfumeria_cache {
    default "no-cache";
    "~^/perfumeria/[^/]+\.[0-9a-f]{16}\.(js|css)$" "public, max-age=31536000, immutable";
}
TXT
mkdir -p /etc/nginx/snippets
cp perfumeria-cabeceras.conf $CABECERAS
if python3 nginx-perfumeria.py "$CONF" && nginx -t; then
  systemctl reload nginx
else
  cp "$R/ferseg.conf" "$CONF"
  if [ -f "$R/perfumeria-limite.conf" ]; then cp "$R/perfumeria-limite.conf" $LIMITE; else rm -f $LIMITE; fi
  if [ -f "$R/perfumeria-cabeceras.conf" ]; then cp "$R/perfumeria-cabeceras.conf" $CABECERAS; else rm -f $CABECERAS; fi
  echo "nginx rechazó el cambio: se dejó la configuración anterior"
  exit 1
fi
sleep 1

echo "8. Comprobación"
for u in / /pos/ /perfumeria/ /perfumeria-api/api/Perfume /perfumeria-api/api/Demo /perfumeria-fotos/yara.webp; do
  echo "   $(curl -s -m 15 -o /dev/null -w '%{http_code}' https://ferseg.cloud$u) $u   (debe ser 200)"
done
echo "   $(curl -s -m 15 -o /dev/null -w '%{http_code}' https://ferseg.cloud/perfumeria-api/api/Cliente) /perfumeria-api/api/Cliente   (debe ser 401)"
if curl -s -m 15 -o /dev/null -D - https://ferseg.cloud/perfumeria/ | grep -i '^content-security-policy:' > /dev/null; then echo "   presente: cabecera content-security-policy en /perfumeria/"; else echo "   falta: cabecera content-security-policy en /perfumeria/"; fi
echo "Listo. Es una demostración: los datos se reinician cada 6 horas. La base edu no se modificó."
echo "Respaldo: $R"
echo "El respaldo contiene las contraseñas viejas y datos de clientes: bórrelo cuando todo esté comprobado."
