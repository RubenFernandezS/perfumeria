using System.ComponentModel.DataAnnotations;
using MySqlConnector;
using WS_EDU.Model;
using Xunit;

namespace WS_EDU.Pruebas;

public class DemoPruebas
{
    // El reinicio borra todas las tablas: nunca debe apuntar a la base real
    [Theory]
    [InlineData("perfumeria", "perfumeria_demo")]
    [InlineData("perfumeria_demo", "perfumeria_demo")]
    public void SoloUsaBasesTerminadasEnDemo(string configurada, string usada)
    {
        var conexion = Demo.Conexion($"server=localhost;database={configurada}");

        Assert.Equal(usada, new MySqlConnectionStringBuilder(conexion).Database);
    }

    [Fact]
    public void LaCuentaDeClienteTieneUnPedidoDeCadaEstado()
    {
        var datos = DemoDatos.Crear(DateTime.UtcNow);
        var cliente = datos.Clientes.Single(c => c.Email == Demo.Cliente).Idcliente;

        var estados = datos.Pedidos.Where(p => p.IdCliente == cliente).Select(p => p.Estado).Distinct().Order();

        Assert.Equal([Pedido.Cancelado, Pedido.Enviado, Pedido.Pendiente], estados);
    }

    [Fact]
    public void CadaPerfumeDelCatalogoEsValidoYTieneSuFoto()
    {
        var perfumes = DemoDatos.Crear(DateTime.UtcNow).Perfumes;

        Assert.Equal(perfumes.Count, perfumes.Select(p => p.Id).Distinct().Count());
        Assert.All(perfumes, p =>
        {
            Validator.ValidateObject(p, new ValidationContext(p), validateAllProperties: true);
            Assert.NotNull(p.Familia);
            Assert.True(File.Exists(Path.Combine(AppContext.BaseDirectory, "fotos", Path.GetFileName(p.RutaImagen)!)));
        });
    }
}
