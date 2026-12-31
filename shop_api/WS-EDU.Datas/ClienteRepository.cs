using Dapper;
using MySqlConnector;
using WS_EDU.Model;

namespace WS_EDU.Datas
{
    public class ClienteRepository : IClienteRepository
    {
        private const string Columnas =
            "idcliente, nombre, apellido, email, contrasenia, idAddress, telefono, rol, estado";

        private readonly MySQLConfiguration _mysql;

        public ClienteRepository(MySQLConfiguration mysql)
        {
            _mysql = mysql;
        }

        public async Task<IEnumerable<ClienteRespuesta>> GetAllClientes()
        {
            await using var db = await _mysql.AbrirAsync();
            return await db.QueryAsync<ClienteRespuesta, Address, ClienteRespuesta>(
                @"SELECT c.idcliente, c.nombre AS name, c.apellido, c.email, c.telefono, c.estado, c.rol,
                         a.idAddress, a.codigoPostal, a.provincia, a.canton, a.distrito, a.detalles, a.estado
                  FROM cliente c
                  LEFT JOIN address a ON a.idAddress = c.idAddress
                  ORDER BY c.nombre, c.apellido",
                (cliente, address) => { cliente.Address = address; return cliente; },
                splitOn: "idAddress");
        }

        public async Task<Cliente?> GetDetails(int id)
        {
            await using var db = await _mysql.AbrirAsync();
            return await db.QueryFirstOrDefaultAsync<Cliente>(
                $"SELECT {Columnas} FROM cliente WHERE idcliente = @id", new { id });
        }

        public async Task<Cliente?> GetByEmail(string email)
        {
            await using var db = await _mysql.AbrirAsync();
            return await db.QueryFirstOrDefaultAsync<Cliente>(
                $"SELECT {Columnas} FROM cliente WHERE email = @email", new { email });
        }

        public async Task InsertCliente(ClientDTO client, string hash)
        {
            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();
            try
            {
                var idAddress = await db.ExecuteScalarAsync<int>(
                    @"INSERT INTO address (codigoPostal, provincia, canton, distrito, detalles, estado)
                      VALUES (@CodigoPostal, @Provincia, @Canton, @Distrito, @Detalles, 'Activo');
                      SELECT LAST_INSERT_ID();", client.Address, tx);

                // Rol y estado fijos: quien se registra no puede hacerse administrador
                await db.ExecuteAsync(
                    @"INSERT INTO cliente (idcliente, nombre, apellido, email, contrasenia, telefono, idAddress, estado, rol)
                      VALUES (@idcliente, @Name, @Apellido, @Email, @hash, @Telefono, @idAddress, @estado, @rol)",
                    new
                    {
                        client.idcliente, client.Name, client.Apellido, client.Email, hash, client.Telefono,
                        idAddress, estado = Cliente.Activo, rol = Cliente.RolCliente
                    }, tx);
                await tx.CommitAsync();
            }
            catch (MySqlException ex) when (ex.ErrorCode == MySqlErrorCode.DuplicateKeyEntry)
            {
                throw new ReglaException("La cédula o el correo ya están registrados");
            }
        }

        public async Task<bool> UpdateCliente(ClientDTO client, string estado, string rol, string? hash)
        {
            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();
            try
            {
                var idAddress = await db.ExecuteScalarAsync<int?>(
                    "SELECT idAddress FROM cliente WHERE idcliente = @idcliente FOR UPDATE", new { client.idcliente }, tx);
                if (idAddress == null) return false;

                await db.ExecuteAsync(
                    @"UPDATE cliente
                      SET nombre = @Name, apellido = @Apellido, email = @Email, telefono = @Telefono,
                          estado = @estado, rol = @rol, contrasenia = COALESCE(@hash, contrasenia)
                      WHERE idcliente = @idcliente",
                    new { client.idcliente, client.Name, client.Apellido, client.Email, client.Telefono, estado, rol, hash }, tx);
                await db.ExecuteAsync(
                    @"UPDATE address
                      SET codigoPostal = @CodigoPostal, provincia = @Provincia, canton = @Canton,
                          distrito = @Distrito, detalles = @Detalles
                      WHERE idAddress = @idAddress",
                    new
                    {
                        client.Address.CodigoPostal, client.Address.Provincia, client.Address.Canton,
                        client.Address.Distrito, client.Address.Detalles, idAddress
                    }, tx);
                await tx.CommitAsync();
                return true;
            }
            catch (MySqlException ex) when (ex.ErrorCode == MySqlErrorCode.DuplicateKeyEntry)
            {
                throw new ReglaException("Ese correo ya pertenece a otro cliente");
            }
        }

        /// <summary>Con pedidos, el cliente se desactiva para no perder el historial. Null: no existe.</summary>
        public async Task<string?> DeleteCliente(int id)
        {
            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();
            var idAddress = await db.ExecuteScalarAsync<int?>(
                "SELECT idAddress FROM cliente WHERE idcliente = @id FOR UPDATE", new { id }, tx);
            if (idAddress == null) return null;

            string mensaje;
            if (await db.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM pedido WHERE idCliente = @id", new { id }, tx) > 0)
            {
                await db.ExecuteAsync("UPDATE cliente SET estado = 'Inactivo' WHERE idcliente = @id", new { id }, tx);
                mensaje = "El cliente tiene pedidos: quedó inactivo";
            }
            else
            {
                await db.ExecuteAsync("DELETE FROM cliente WHERE idcliente = @id", new { id }, tx);
                await db.ExecuteAsync(
                    @"DELETE FROM address WHERE idAddress = @idAddress
                      AND NOT EXISTS (SELECT 1 FROM cliente WHERE cliente.idAddress = @idAddress)", new { idAddress }, tx);
                mensaje = "Cliente eliminado";
            }
            await tx.CommitAsync();
            return mensaje;
        }

        public async Task UpdateHash(int id, string hash)
        {
            await using var db = await _mysql.AbrirAsync();
            await db.ExecuteAsync("UPDATE cliente SET contrasenia = @hash WHERE idcliente = @id", new { id, hash });
        }

        public async Task<bool> HacerAdmin(string email, string hash)
        {
            await using var db = await _mysql.AbrirAsync();
            return await db.ExecuteAsync(
                "UPDATE cliente SET contrasenia = @hash, rol = 'admin', estado = 'Activo' WHERE email = @email",
                new { email, hash }) == 1;
        }
    }
}
