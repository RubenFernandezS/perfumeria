using System.Data.Common;
using Dapper;
using MySqlConnector;
using WS_EDU.Model;

namespace WS_EDU.Datas
{
    public class PedidoRepository : IPedidoRepository
    {
        // LEFT JOIN: un pedido no desaparece de la lista aunque falte su cliente
        private const string SelectPedido =
            "SELECT p.idFactura, p.idCliente, p.fecha, p.total, p.estado, CONCAT(c.nombre, ' ', c.apellido) AS nombreCliente " +
            "FROM pedido p LEFT JOIN cliente c ON c.idcliente = p.idCliente ";
        private const string SelectConcepto =
            "SELECT idConcepto, idfactura, cantidad, precioUnitario, subtotal, idPerfume, estado, iva FROM concepto ";

        private readonly MySQLConfiguration _mysql;

        public PedidoRepository(MySQLConfiguration mysql)
        {
            _mysql = mysql;
        }

        public async Task<IEnumerable<Pedido>> GetAllPedidos()
        {
            await using var db = await _mysql.AbrirAsync();
            var pedidos = (await db.QueryAsync<Pedido>(SelectPedido + "ORDER BY idFactura DESC")).ToList();
            return Repartir(await db.QueryAsync<Concepto>(SelectConcepto), pedidos);
        }

        public async Task<IEnumerable<Pedido>> GetPedidosDe(int idCliente)
        {
            await using var db = await _mysql.AbrirAsync();
            var pedidos = (await db.QueryAsync<Pedido>(
                SelectPedido + "WHERE p.idCliente = @idCliente ORDER BY idFactura DESC", new { idCliente })).ToList();
            // Con el nombre y la foto: el perfume pudo salir del catálogo después de la compra
            var conceptos = await db.QueryAsync<Concepto>(
                @"SELECT c.idConcepto, c.idfactura, c.cantidad, c.precioUnitario, c.subtotal, c.idPerfume, c.estado, c.iva,
                         f.nombre, f.rutaImagen, f.color
                  FROM concepto c
                  JOIN pedido p ON p.idFactura = c.idfactura
                  JOIN perfume f ON f.id = c.idPerfume
                  WHERE p.idCliente = @idCliente", new { idCliente });
            return Repartir(conceptos, pedidos);
        }

        public async Task<Pedido?> GetPedido(int id)
        {
            await using var db = await _mysql.AbrirAsync();
            var pedido = await db.QueryFirstOrDefaultAsync<Pedido>(SelectPedido + "WHERE idFactura = @id", new { id });
            if (pedido != null)
                pedido.LstConceptos = (await db.QueryAsync<Concepto>(SelectConcepto + "WHERE idfactura = @id", new { id })).ToList();
            return pedido;
        }

        /// <summary>Pedido, artículos y existencias se guardan juntos o no se guarda nada.</summary>
        public async Task<int> InsertPedido(int idCliente, IEnumerable<ArticuloPedido> articulos)
        {
            // Siempre en el mismo orden, para que dos pedidos simultáneos no se bloqueen entre sí
            var lista = articulos.GroupBy(a => a.IdPerfume)
                .Select(g => new { IdPerfume = g.Key, Cantidad = g.Sum(a => a.Cantidad) })
                .OrderBy(a => a.IdPerfume).ToList();

            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();

            var idFactura = await db.ExecuteScalarAsync<int>(
                @"INSERT INTO pedido (idCliente, fecha, total, estado) VALUES (@idCliente, @fecha, 0, @estado);
                  SELECT LAST_INSERT_ID();",
                new { idCliente, fecha = HoyEnCostaRica(), estado = Pedido.Pendiente }, tx);

            foreach (var articulo in lista)
            {
                await RestarStock(db, tx, articulo.IdPerfume, articulo.Cantidad, soloActivos: true);
                // El precio sale de la base, nunca del navegador. El IVA se guarda: un cambio de tasa no altera ventas viejas
                await db.ExecuteAsync(
                    @"INSERT INTO concepto (idfactura, cantidad, precioUnitario, subtotal, idPerfume, estado, iva)
                      SELECT @idFactura, @Cantidad, precioVenta, precioVenta * @Cantidad, id, 'Activo', iva
                      FROM perfume WHERE id = @IdPerfume",
                    new { idFactura, articulo.Cantidad, articulo.IdPerfume }, tx);
            }

            await RecalcularTotal(db, tx, idFactura);
            await tx.CommitAsync();
            return idFactura;
        }

        public async Task<bool> UpdatePedido(PedidoEdicion pedido)
        {
            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();
            var estado = await BloquearPedido(db, tx, pedido.IdFactura);
            if (estado == null) return false;
            // Quien tenía la pantalla abierta desde antes no lo revive sin querer
            if (estado == Pedido.Cancelado) throw new ReglaException("El pedido está cancelado y ya no se puede cambiar");

            if (pedido.Estado == Pedido.Cancelado && estado == Pedido.Pendiente) await DevolverFrascos(db, tx, pedido.IdFactura);
            await db.ExecuteAsync(
                "UPDATE pedido SET fecha = @Fecha, estado = @Estado WHERE idFactura = @IdFactura",
                new { pedido.IdFactura, Fecha = pedido.Fecha.Date, pedido.Estado }, tx);
            await tx.CommitAsync();
            return true;
        }

        /// <summary>Lo pide el comprador, mientras no se haya enviado.</summary>
        public async Task<bool> CancelarPedido(int id, int idCliente)
        {
            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();
            var estado = await BloquearPedido(db, tx, id, idCliente);
            if (estado == null) return false;
            if (estado == Pedido.Enviado) throw new ReglaException("El pedido ya se envió y no se puede cancelar");
            // Dos clics seguidos no devuelven los frascos dos veces
            if (estado == Pedido.Cancelado) return true;

            await DevolverFrascos(db, tx, id);
            await db.ExecuteAsync("UPDATE pedido SET estado = @Cancelado WHERE idFactura = @id", new { id, Pedido.Cancelado }, tx);
            await tx.CommitAsync();
            return true;
        }

        /// <summary>Uno enviado es una venta: se cancela, para que quede registrado.</summary>
        public async Task<bool> DeletePedido(int id)
        {
            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();
            var estado = await BloquearPedido(db, tx, id);
            if (estado == null) return false;
            if (estado == Pedido.Enviado)
                throw new ReglaException("El pedido ya se envió: cancélelo en lugar de eliminarlo, para que quede registrado");

            // Los de uno cancelado ya volvieron
            if (estado == Pedido.Pendiente) await DevolverFrascos(db, tx, id);
            await db.ExecuteAsync("DELETE FROM concepto WHERE idfactura = @id", new { id }, tx);
            await db.ExecuteAsync("DELETE FROM pedido WHERE idFactura = @id", new { id }, tx);
            await tx.CommitAsync();
            return true;
        }

        public async Task<bool> UpdateConcepto(Concepto concepto)
        {
            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();
            var actual = await BloquearConcepto(db, tx, concepto.IdConcepto);
            if (actual == null) return false;

            var diferencia = concepto.Cantidad - actual.Cantidad;
            if (diferencia > 0) await RestarStock(db, tx, actual.IdPerfume, diferencia, soloActivos: false);
            if (diferencia < 0) await SumarStock(db, tx, actual.IdPerfume, -diferencia);

            await db.ExecuteAsync(
                @"UPDATE concepto
                  SET cantidad = @Cantidad, precioUnitario = @PrecioUnitario, subtotal = @Cantidad * @PrecioUnitario
                  WHERE idConcepto = @IdConcepto",
                new { concepto.IdConcepto, concepto.Cantidad, concepto.PrecioUnitario }, tx);
            await RecalcularTotal(db, tx, actual.Idfactura);
            await tx.CommitAsync();
            return true;
        }

        public async Task<bool> DeleteConcepto(int id)
        {
            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();
            var actual = await BloquearConcepto(db, tx, id);
            if (actual == null) return false;

            await SumarStock(db, tx, actual.IdPerfume, actual.Cantidad);
            await db.ExecuteAsync("DELETE FROM concepto WHERE idConcepto = @id", new { id }, tx);
            await RecalcularTotal(db, tx, actual.Idfactura);
            await tx.CommitAsync();
            return true;
        }

        private static List<Pedido> Repartir(IEnumerable<Concepto> conceptos, List<Pedido> pedidos)
        {
            var porPedido = conceptos.ToLookup(c => c.Idfactura);
            foreach (var pedido in pedidos)
                pedido.LstConceptos = porPedido[pedido.IdFactura].ToList();
            return pedidos;
        }

        private static Task<string?> BloquearPedido(MySqlConnection db, DbTransaction tx, int id, int? idCliente = null) =>
            db.ExecuteScalarAsync<string?>(
                "SELECT estado FROM pedido WHERE idFactura = @id AND (@idCliente IS NULL OR idCliente = @idCliente) FOR UPDATE",
                new { id, idCliente }, tx);

        /// <summary>Bloquea primero el pedido, igual que al borrarlo, y solo deja tocar uno pendiente.</summary>
        private static async Task<Concepto?> BloquearConcepto(MySqlConnection db, DbTransaction tx, int id)
        {
            var idFactura = await db.ExecuteScalarAsync<int?>(
                "SELECT idfactura FROM concepto WHERE idConcepto = @id", new { id }, tx);
            if (idFactura == null) return null;
            var estado = await BloquearPedido(db, tx, idFactura.Value);
            if (estado != Pedido.Pendiente)
                throw new ReglaException($"El pedido está {estado?.ToLowerInvariant()}; sus artículos no se pueden cambiar");
            return await db.QueryFirstOrDefaultAsync<Concepto>(
                SelectConcepto + "WHERE idConcepto = @id FOR UPDATE", new { id }, tx);
        }

        private static async Task RestarStock(MySqlConnection db, DbTransaction tx, int idPerfume, int cantidad, bool soloActivos)
        {
            // La condición va en el UPDATE: dos compras a la vez no pueden dejar existencias negativas
            var filas = await db.ExecuteAsync(
                "UPDATE perfume SET stock = stock - @cantidad WHERE id = @idPerfume AND stock >= @cantidad"
                + (soloActivos ? " AND estado = 'Activo'" : ""), new { idPerfume, cantidad }, tx);
            if (filas == 1) return;

            var nombre = await db.ExecuteScalarAsync<string?>(
                "SELECT nombre FROM perfume WHERE id = @idPerfume", new { idPerfume }, tx);
            throw new ReglaException(nombre == null
                ? "Uno de los perfumes ya no existe"
                : $"No hay suficientes existencias de {nombre}");
        }

        private static async Task DevolverFrascos(MySqlConnection db, DbTransaction tx, int idFactura)
        {
            // Uno por uno y en el mismo orden que la compra: así no se bloquean entre sí
            var conceptos = await db.QueryAsync<Concepto>(
                SelectConcepto + "WHERE idfactura = @idFactura ORDER BY idPerfume", new { idFactura }, tx);
            foreach (var concepto in conceptos) await SumarStock(db, tx, concepto.IdPerfume, concepto.Cantidad);
        }

        private static Task SumarStock(MySqlConnection db, DbTransaction tx, int idPerfume, int cantidad) =>
            db.ExecuteAsync("UPDATE perfume SET stock = stock + @cantidad WHERE id = @idPerfume", new { idPerfume, cantidad }, tx);

        private static Task RecalcularTotal(MySqlConnection db, DbTransaction tx, int idFactura) =>
            db.ExecuteAsync(
                @"UPDATE pedido
                  SET total = (SELECT COALESCE(SUM(subtotal), 0) FROM concepto WHERE idfactura = @idFactura)
                  WHERE idFactura = @idFactura", new { idFactura }, tx);

        private static DateTime HoyEnCostaRica() =>
            TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, TimeZoneInfo.FindSystemTimeZoneById("America/Costa_Rica")).Date;
    }
}
