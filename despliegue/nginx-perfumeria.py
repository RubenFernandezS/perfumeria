"""Agrega a nginx lo que necesita la perfumería: en /perfumeria-api/ el límite de peticiones, el tamaño de
las fotos y la IP real; justo antes, la sección que sirve las fotos; y en la sección que sirve la página,
las cabeceras de seguridad y caché. No toca nada más. Se puede repetir."""
import re
import sys

ruta = sys.argv[1]
texto = open(ruta, encoding="utf-8").read()

# Cada parte se revisa por separado: un servidor puede tener el límite y todavía no las fotos
falta_limite = "zone=perfumeria" not in texto
falta_fotos = not re.search(r"^[ \t]*location\s+(?:\^~\s+)?/perfumeria-fotos/", texto, flags=re.M)
falta_cabeceras = "perfumeria-cabeceras.conf" not in texto
if not (falta_limite or falta_fotos or falta_cabeceras):
    print("   nginx ya estaba configurado")
    sys.exit()


# Se busca de nuevo antes de cada cambio: lo agregado mueve las posiciones. Solo se escribe al final
def seccion_api():
    secciones = list(re.finditer(r"^([ \t]*)location (?:\^~ )?/perfumeria-api/ \{\n(.*?)^\1\}", texto, flags=re.S | re.M))
    if len(secciones) != 1:
        sys.exit(f"Se esperaba una sección 'location /perfumeria-api/' y hay {len(secciones)}. No se cambió nada.")
    if not re.search(r"proxy_pass\s+http://(localhost|127\.0\.0\.1):5001", secciones[0].group(2)):
        sys.exit("La sección /perfumeria-api/ no apunta al puerto 5001. No se cambió nada.")
    return secciones[0]


if falta_limite:
    seccion = seccion_api()
    margen, cuerpo = seccion.groups()
    lineas = ["limit_req zone=perfumeria burst=40 nodelay;", "limit_req_status 429;"]
    if "client_max_body_size" not in cuerpo:
        lineas.append("client_max_body_size 8m; # fotos de hasta 5 MB en base64")
    if not re.search(r"proxy_set_header\s+X-Forwarded-For\s", cuerpo, flags=re.I):
        lineas.append("proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;")
        # Una sola directiva propia anula las heredadas: se repone la más importante
        if not re.search(r"proxy_set_header\s+Host\s", cuerpo, flags=re.I):
            lineas.append("proxy_set_header Host $host;")
    agregado = "".join(f"{margen}    {linea}\n" for linea in lineas)
    texto = texto[:seccion.start(2)] + agregado + texto[seccion.start(2):]

if falta_fotos:
    seccion = seccion_api()
    margen = seccion.group(1)
    lineas = [
        "location ^~ /perfumeria-fotos/ {",
        "    alias /var/lib/perfumeria-fotos/;",
        "    # Cada foto nueva tiene otro nombre: el navegador puede guardarla mucho tiempo",
        "    expires 1y;",
        '    add_header Cache-Control "public, immutable";',
        "    add_header X-Content-Type-Options nosniff;",
        "    try_files $uri =404;",
        "}",
    ]
    bloque = "".join(f"{margen}{linea}\n" for linea in lineas) + "\n"
    # Antes de los comentarios de la sección siguiente, para no separarlos de ella
    inicio = re.search(r"(?:^[ \t]*#[^\n]*\n)*\Z", texto[:seccion.start()], flags=re.M).start()
    texto = texto[:inicio] + bloque + texto[inicio:]

if falta_cabeceras:
    patron = r"^([ \t]*)location\s+(?:\^~\s+)?/perfumeria/?\s*\{[ \t]*(?:#[^\n]*)?\n(.*?)^\1\}"
    # Las que solo redirigen no sirven la página: no tienen alias, root ni try_files
    paginas = [s for s in re.finditer(patron, texto, flags=re.S | re.M)
               if re.search(r"(?:^|[;{}])[ \t]*(?:alias|root|try_files)\s", re.sub(r"#.*", "", s.group(2)), flags=re.M)]
    if len(paginas) != 1:
        sys.exit(f"Se esperaba una sección 'location /perfumeria/' que sirva la página y hay {len(paginas)}. No se cambió nada.")
    inicio = paginas[0].start(2)
    texto = texto[:inicio] + f"{paginas[0].group(1)}    include snippets/perfumeria-cabeceras.conf;\n" + texto[inicio:]

open(ruta, "w", encoding="utf-8").write(texto)
