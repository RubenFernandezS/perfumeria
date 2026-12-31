using System.Data.Common;
using Dapper;
using MySqlConnector;
using WS_EDU.Model;

namespace WS_EDU.Datas
{
    public class PerfumeRepository : IPerfumeRepository
    {
        private const string Publicas =
            "id, nombre, marca, precioVenta, presentacion, descripcion, iva, genero, stock, rutaImagen, estado, " +
            "familia, color, notasSalida, notasFondo";

        private readonly MySQLConfiguration _mysql;

        public PerfumeRepository(MySQLConfiguration mysql)
        {
            _mysql = mysql;
        }

        public async Task<IEnumerable<Perfume>> GetAllPerfumes()
        {
            await using var db = await _mysql.AbrirAsync();
            return await db.QueryAsync<Perfume>($"SELECT {Publicas}, precioCompra FROM perfume ORDER BY id");
        }

        public async Task<IEnumerable<PerfumePublico>> GetPublicos()
        {
            await using var db = await _mysql.AbrirAsync();
            return await db.QueryAsync<PerfumePublico>($"SELECT {Publicas} FROM perfume WHERE estado = 'Activo' ORDER BY id");
        }

        public async Task<PerfumePublico?> GetPublico(int id)
        {
            await using var db = await _mysql.AbrirAsync();
            return await db.QueryFirstOrDefaultAsync<PerfumePublico>(
                $"SELECT {Publicas} FROM perfume WHERE id = @id AND estado = 'Activo'", new { id });
        }

        public async Task<IEnumerable<string>> GetMarcasAsync()
        {
            await using var db = await _mysql.AbrirAsync();
            return await db.QueryAsync<string>("SELECT DISTINCT marca FROM perfume WHERE estado = 'Activo' ORDER BY marca");
        }

        public async Task<PagedResult<PerfumeCatalogo>> GetPagedAsync(FilterOptions f)
        {
            // 1. WHERE dinámico — solo agrega condiciones si vienen con valor
            var where = new List<string> { "estado = 'Activo'" };
            var param = new DynamicParameters();

            if (!string.IsNullOrWhiteSpace(f.Search))
            {
                where.Add("(nombre LIKE @Search OR marca LIKE @Search)");
                param.Add("Search", $"%{f.Search}%");
            }
            if (!string.IsNullOrWhiteSpace(f.Marca))
            {
                where.Add("marca = @Marca");
                param.Add("Marca", f.Marca);
            }
            if (f.MinPrice.HasValue)
            {
                where.Add("precioVenta >= @MinPrice");
                param.Add("MinPrice", f.MinPrice);
            }
            if (f.MaxPrice.HasValue)
            {
                where.Add("precioVenta <= @MaxPrice");
                param.Add("MaxPrice", f.MaxPrice);
            }
            var whereClause = "WHERE " + string.Join(" AND ", where);

            // 2. ORDER BY — lista cerrada para evitar inyección SQL
            var sortCol = new[] { "nombre", "marca", "precioVenta" }.Contains(f.SortBy) ? f.SortBy : "id";
            var sortOrder = f.SortOrder?.ToLowerInvariant() == "desc" ? "DESC" : "ASC";

            await using var db = await _mysql.AbrirAsync();
            var total = await db.ExecuteScalarAsync<int>($"SELECT COUNT(*) FROM perfume {whereClause}", param);

            param.Add("PageSize", f.PageSize);
            param.Add("Offset", (f.Page - 1) * f.PageSize);
            var data = (await db.QueryAsync<PerfumeCatalogo>(
                $@"SELECT id, nombre, marca, precioVenta, presentacion, descripcion, genero, estado
                   FROM perfume {whereClause}
                   ORDER BY {sortCol} {sortOrder}, id
                   LIMIT @PageSize OFFSET @Offset", param)).ToList();

            // Todas las imágenes de la página en una sola consulta
            if (data.Count > 0)
            {
                var imagenes = (await db.QueryAsync<Imagenes>(
                    "SELECT perfumeId, ruta FROM imagenes WHERE perfumeId IN @ids ORDER BY id",
                    new { ids = data.Select(p => p.Id) })).ToLookup(i => i.PerfumeId, i => i.Ruta);
                foreach (var perfume in data)
                    perfume.Imagenes = imagenes[perfume.Id].ToList();
            }

            return new PagedResult<PerfumeCatalogo>
            {
                Data = data,
                TotalCount = total,
                Page = f.Page,
                PageSize = f.PageSize
            };
        }

        public async Task InsertPerfume(Perfume perfume)
        {
            await using var db = await _mysql.AbrirAsync();
            if (await db.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM perfume WHERE nombre = @Nombre", perfume) > 0)
                throw new ReglaException("Ya existe un perfume con ese nombre");

            await db.ExecuteAsync(
                @"INSERT INTO perfume (nombre, marca, precioVenta, precioCompra, presentacion, descripcion, iva, genero, stock, rutaImagen, estado,
                                       familia, color, notasSalida, notasFondo)
                  VALUES (@Nombre, @Marca, @PrecioVenta, @PrecioCompra, @Presentacion, @Descripcion, @Iva, @Genero, @Stock, @RutaImagen, @Estado,
                          @Familia, @Color, @NotasSalida, @NotasFondo)",
                perfume);
        }

        /// <summary>RutaImagen nula conserva la foto actual.</summary>
        public async Task<(bool Existe, string? FotoSobrante)> UpdatePerfume(Perfume perfume)
        {
            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();
            var anterior = await db.ExecuteScalarAsync<string?>(
                "SELECT rutaImagen FROM perfume WHERE id = @Id FOR UPDATE", perfume, tx);
            if (anterior == null)
                return (false, null);

            await db.ExecuteAsync(
                @"UPDATE perfume
                  SET nombre = @Nombre, marca = @Marca, precioVenta = @PrecioVenta, precioCompra = @PrecioCompra,
                      presentacion = @Presentacion, descripcion = @Descripcion, iva = @Iva, genero = @Genero,
                      stock = @Stock, estado = @Estado, rutaImagen = COALESCE(@RutaImagen, rutaImagen),
                      familia = @Familia, color = @Color, notasSalida = @NotasSalida, notasFondo = @NotasFondo
                  WHERE id = @Id", perfume, tx);
            var sobrante = perfume.RutaImagen == null ? null : await SinUso(db, tx, anterior);
            await tx.CommitAsync();
            return (true, sobrante);
        }

        /// <summary>Si aparece en pedidos, se desactiva para no perder el historial. Mensaje nulo: no existe.</summary>
        public async Task<(string? Mensaje, string? FotoSobrante)> DeletePerfume(int id)
        {
            await using var db = await _mysql.AbrirAsync();
            await using var tx = await db.BeginTransactionAsync();
            var foto = await db.ExecuteScalarAsync<string?>(
                "SELECT rutaImagen FROM perfume WHERE id = @id FOR UPDATE", new { id }, tx);
            if (foto == null)
                return (null, null);

            string mensaje;
            string? sobrante = null; // si queda inactivo conserva su foto
            if (await db.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM concepto WHERE idPerfume = @id", new { id }, tx) > 0)
            {
                await db.ExecuteAsync("UPDATE perfume SET estado = 'Inactivo' WHERE id = @id", new { id }, tx);
                mensaje = "El perfume aparece en pedidos: quedó inactivo";
            }
            else
            {
                await db.ExecuteAsync("DELETE FROM imagenes WHERE perfumeId = @id", new { id }, tx);
                await db.ExecuteAsync("DELETE FROM perfume WHERE id = @id", new { id }, tx);
                mensaje = "Perfume eliminado";
                sobrante = await SinUso(db, tx, foto);
            }
            await tx.CommitAsync();
            return (mensaje, sobrante);
        }

        /// <summary>La ruta, si ningún perfume la usa: las fotos antiguas podían compartirse.</summary>
        private static async Task<string?> SinUso(MySqlConnection db, DbTransaction tx, string ruta) =>
            await db.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM perfume WHERE rutaImagen = @ruta", new { ruta }, tx) == 0
                ? ruta : null;
    }
}
