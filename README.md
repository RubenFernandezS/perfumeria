# Perfumería

[![Pruebas](https://github.com/RubenFernandezS/perfumeria/actions/workflows/pruebas.yml/badge.svg)](https://github.com/RubenFernandezS/perfumeria/actions/workflows/pruebas.yml)

Tienda de perfumes en línea con catálogo, carrito, pedidos y gestión. Es un proyecto de portafolio: funciona de punta a punta, pero no cobra ni entrega nada.

**[Ver la demostración](https://ferseg.cloud/perfumeria/)**. Se entra con un clic, como cliente o como administrador, sin registrarse. Los datos son inventados y vuelven a su estado inicial cada 6 horas.

![Portada: siete frascos, cada uno sobre su propio color](docs/capturas/portada.webp)

## Qué se puede hacer

**Como cliente**

- Recorrer el catálogo por familia de olor, buscar sin preocuparse por las tildes y filtrar por marca. Los filtros quedan en la dirección, así que se pueden compartir y sobreviven a «atrás».
- Ver cada perfume en su propia página, con sus notas y otros que huelen parecido.
- Comprar con el IVA desglosado. El carrito avisa si un precio o las existencias cambiaron.
- Ver sus pedidos y en qué estado van, y cancelar los que no se han enviado.

**Como administrador**

- Ver los pedidos con sus frascos, marcarlos como enviados y deshacerlo.
- Corregir cantidades y precios de un pedido, cancelarlo o eliminarlo; las existencias se ajustan solas. Uno ya enviado no se elimina: se cancela y queda registrado.
- Agregar y editar perfumes con vista previa, y consultar las cuentas de los clientes.

| Catálogo por familia de olor | Página de un perfume |
|---|---|
| ![Catálogo](docs/capturas/catalogo.webp) | ![Página de un perfume](docs/capturas/ficha.webp) |
| **Pedidos** | **Edición con vista previa** |
| ![Lista de pedidos](docs/capturas/gestion-pedidos.webp) | ![Edición de un perfume](docs/capturas/gestion-perfume.webp) |

![Portada, perfume y carrito en el celular](docs/capturas/celular.webp)

## Tecnologías

| Parte | Con qué |
|---|---|
| Página | Angular 22, TypeScript, CSS propio |
| API | ASP.NET Core en .NET 10, Dapper |
| Base de datos | MySQL 8 |
| Servidor | Ubuntu 22.04, nginx, systemd |

```
shopapp/      Página en Angular
shop_api/     API: WS-EDU (controladores), WS-EDU.Datas (consultas), WS-EDU.Model y WS-EDU.Pruebas
despliegue/   Empaquetado, instalador, migración y configuración de nginx
edu-final.sql Tablas de la base
```

## Decisiones que vale la pena mirar

- **El navegador no decide el precio ni las existencias.** El precio sale de la base, y cada compra va en una transacción que solo descuenta si queda suficiente ([`PedidoRepository.cs`](shop_api/WS-EDU.Datas/PedidoRepository.cs)).
- **La sesión no está al alcance de JavaScript.** Va en una cookie `HttpOnly` y `SameSite=Strict`, y deja de valer si cambia la contraseña, el rol o el estado de la cuenta. Los intentos de entrada tienen límite por minuto.
- **La demostración no puede borrar una base real.** La API solo reinicia bases cuyo nombre termina en `_demo`, y lo hace en una transacción: nadie ve los datos a medias ([`DemoRepository.cs`](shop_api/WS-EDU.Datas/DemoRepository.cs)).
- **Cada perfume pone el color de su página.** El color se guarda con el perfume, y la gestión rechaza los que no dejarían leer el texto.
- **Se puede usar con teclado y en pantallas desde 320 px**, con contraste WCAG AA.
- **Una actualización que falla se deshace sola.** Si la API no arranca, nginx rechaza la configuración o se corta la conexión, el instalador vuelve a la versión anterior y comprueba que responda ([`instalar.sh`](despliegue/instalar.sh)).

## Probarlo en su computadora

Necesita el SDK de .NET 10, Node 24.15 o posterior y MySQL 8. Los comandos se ejecutan desde la raíz del proyecto.

1. Cree la base. El nombre debe terminar en `_demo`:

   ```
   mysql -u root -p -e "CREATE DATABASE perfumeria_demo CHARACTER SET utf8mb4"
   mysql -u root -p perfumeria_demo -e "SOURCE edu-final.sql"
   mysql -u root -p perfumeria_demo -e "SOURCE despliegue/migracion.sql"
   ```

2. Configure la API con su usuario y su contraseña de MySQL. Quedan fuera del proyecto:

   ```
   dotnet user-secrets set "ConnectionStrings:MySqlConnection" "server=localhost;database=perfumeria_demo;user=USUARIO;password=CONTRASEÑA" --project shop_api/WS-EDU
   dotnet user-secrets set "Demo:Activo" "true" --project shop_api/WS-EDU
   dotnet user-secrets set "Fotos:Carpeta" "../../despliegue/fotos" --project shop_api/WS-EDU
   ```

3. Inicie la API. Al arrancar llena la base con los datos inventados:

   ```
   dotnet run --project shop_api/WS-EDU
   ```

4. En otra terminal, inicie la página y abra <http://localhost:4200>:

   ```
   cd shopapp
   npm ci
   npm start
   ```

## Pruebas

```
cd shopapp
npm test -- --no-watch

cd ../shop_api
dotnet test
```

- **Página** (Vitest): el carrito guardado en el navegador, el IVA y la pantalla de compra, incluidos los cambios de precio, lo agotado y los rechazos del servidor; y los pedidos, con lo que cada estado permite hacer.
- **API** (xUnit): compras por HTTP contra un MySQL real. Comprueban que nadie pueda alterar el precio, que el último frasco se venda una sola vez, que un pedido rechazado no guarde nada, que cada cliente vea y cancele solo los suyos, y que comprar y cancelar a la vez no descuadre las existencias.

Las de la API usan la conexión del paso 2, pero crean una base propia y la borran al terminar. El usuario de MySQL necesita permiso para crear bases. Detenga antes la API: en Windows no se puede compilar mientras corre.

## Publicarlo

`bash despliegue/empaquetar.sh instalador` genera los archivos y `instalar.sh` los instala como root. El instalador está hecho para el servidor de la demostración: revise las rutas y el dominio antes de usarlo en otro.

---

Las marcas y las fotos de los perfumes pertenecen a sus dueños y se usan solo como ejemplo.
