using Dapper;
using MySqlConnector;
using WS_EDU.Model;

namespace WS_EDU.Datas
{
    /// <summary>Todo lo que queda en la base después de reiniciar la demostración.</summary>
    public record DatosDemo(List<Perfume> Perfumes, List<Address> Direcciones, List<Cliente> Clientes, List<Pedido> Pedidos);

    /// <summary>BORRA todos los datos: solo se registra en el modo demostración.</summary>
    public class DemoRepository
    {
        private const int Intentos = 3;
        private readonly MySQLConfiguration _mysql;

        public DemoRepository(MySQLConfiguration mysql)
        {
            _mysql = mysql;
        }

        /// <param name="cuentas">Correos de las cuentas con las que se puede entrar.</param>
        /// <param name="hashDeAcceso">Recibe el hash actual de una cuenta (nulo si no existe) y devuelve el que queda.</param>
        public async Task Reiniciar(DatosDemo datos, string[] cuentas, Func<string?, string> hashDeAcceso,
            CancellationToken cancelar)
        {
            for (var intento = 1; ; intento++)
            {
                try
                {
                    await Reemplazar(datos, cuentas, hashDeAcceso);
                    return;
                }
                // Un visitante escribiendo a la vez: la transacción se deshace entera y se repite
                catch (MySqlException e) when (intento < Intentos
                    && e.ErrorCode is MySqlErrorCode.LockDeadlock or MySqlErrorCode.LockWaitTimeout)
                {
                    await Task.Delay(TimeSpan.FromSeconds(intento), cancelar);
                }
            }
        }

        /// <summary>
        /// Borra y vuelve a crear en una sola transacción: los visitantes ven los datos de antes o los nuevos,
        /// nunca a medias. Sin TRUNCATE ni ALTER, que confirman por su cuenta y piden más permisos.
        /// </summary>
        private async Task Reemplazar(DatosDemo datos, string[] cuentas, Func<string?, string> hashDeAcceso)
        {
            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();

            // Se lee antes de borrar; el bloqueo además hace esperar a las compras de esas cuentas
            var hashes = (await db.QueryAsync<(string Email, string Contrasenia)>(
                    "SELECT email, contrasenia FROM cliente WHERE email IN @cuentas FOR UPDATE", new { cuentas }, tx))
                .ToDictionary(c => c.Email, c => c.Contrasenia, StringComparer.OrdinalIgnoreCase);
            foreach (var cliente in datos.Clientes.Where(c => cuentas.Contains(c.Email)))
                cliente.Contrasenia = hashDeAcceso(hashes.GetValueOrDefault(cliente.Email));

            // Primero lo que apunta a otras tablas
            await db.ExecuteAsync(
                @"DELETE FROM concepto;
                  DELETE FROM pedido;
                  DELETE FROM imagenes;
                  DELETE FROM cliente;
                  DELETE FROM address;
                  DELETE FROM perfume;", transaction: tx);

            await db.ExecuteAsync(
                @"INSERT INTO address (idAddress, codigoPostal, provincia, canton, distrito, detalles, estado)
                  VALUES (@IdAddress, @CodigoPostal, @Provincia, @Canton, @Distrito, @Detalles, @Estado)",
                datos.Direcciones, tx);
            await db.ExecuteAsync(
                @"INSERT INTO cliente (idcliente, nombre, apellido, email, contrasenia, telefono, idAddress, estado, rol)
                  VALUES (@Idcliente, @Nombre, @Apellido, @Email, @Contrasenia, @Telefono, @IdAddress, @Estado, @Rol)",
                datos.Clientes, tx);
            await db.ExecuteAsync(
                @"INSERT INTO perfume (id, nombre, marca, precioVenta, precioCompra, presentacion, descripcion, iva, genero, stock, rutaImagen, estado,
                                       familia, color, notasSalida, notasFondo)
                  VALUES (@Id, @Nombre, @Marca, @PrecioVenta, @PrecioCompra, @Presentacion, @Descripcion, @Iva, @Genero, @Stock, @RutaImagen, @Estado,
                          @Familia, @Color, @NotasSalida, @NotasFondo)",
                datos.Perfumes, tx);
            await db.ExecuteAsync(
                @"INSERT INTO pedido (idFactura, idCliente, fecha, total, estado)
                  VALUES (@IdFactura, @IdCliente, @Fecha, @Total, @Estado)",
                datos.Pedidos, tx);
            await db.ExecuteAsync(
                @"INSERT INTO concepto (idConcepto, idfactura, cantidad, precioUnitario, subtotal, idPerfume, estado, iva)
                  VALUES (@IdConcepto, @Idfactura, @Cantidad, @PrecioUnitario, @Subtotal, @IdPerfume, @Estado, @Iva)",
                datos.Pedidos.SelectMany(p => p.LstConceptos), tx);

            await tx.CommitAsync();
        }
    }
}
