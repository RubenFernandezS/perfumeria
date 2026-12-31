"""Agrega a la sección /perfumeria-api/ el límite de peticiones, el tamaño de las fotos y la IP real.
No toca ninguna otra sección. Se puede repetir."""
import re
import sys

ruta = sys.argv[1]
texto = open(ruta, encoding="utf-8").read()

if "zone=perfumeria" in texto:
    print("   nginx ya estaba configurado")
    sys.exit()

secciones = re.findall(r"^([ \t]*)location (?:\^~ )?/perfumeria-api/ \{\n(.*?)^\1\}", texto, flags=re.S | re.M)
if len(secciones) != 1:
    sys.exit(f"Se esperaba una sección 'location /perfumeria-api/' y hay {len(secciones)}. No se cambió nada.")
if not re.search(r"proxy_pass\s+http://(localhost|127\.0\.0\.1):5001", secciones[0][1]):
    sys.exit("La sección /perfumeria-api/ no apunta al puerto 5001. No se cambió nada.")

margen, cuerpo = secciones[0]
lineas = ["limit_req zone=perfumeria burst=40 nodelay;", "limit_req_status 429;"]
if "client_max_body_size" not in cuerpo:
    lineas.append("client_max_body_size 8m; # fotos de hasta 5 MB en base64")
if not re.search(r"proxy_set_header\s+X-Forwarded-For\s", cuerpo, flags=re.I):
    lineas.append("proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;")
    # Una sola directiva propia anula las heredadas: se repone la más importante
    if not re.search(r"proxy_set_header\s+Host\s", cuerpo, flags=re.I):
        lineas.append("proxy_set_header Host $host;")
nuevo = "".join(f"{margen}    {linea}\n" for linea in lineas) + cuerpo

open(ruta, "w", encoding="utf-8").write(texto.replace(cuerpo, nuevo, 1))
